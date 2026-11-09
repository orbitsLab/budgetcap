import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { decode } from 'next-auth/jwt';
import { unstable_update } from '@/lib/auth';

const API_URL = process.env.NEST_API_URL ?? 'http://127.0.0.1:8080';
const ACCESS_SKEW_MS = 30_000;
const GRACE_MS = 60_000;
const SESSION_COOKIES = [
  '__Secure-authjs.session-token',
  'authjs.session-token',
] as const;

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpires: number;
};

type RefreshResult =
  | { ok: true; tokens: TokenPair }
  | { ok: false; invalid: boolean };

const inflight = new Map<string, Promise<RefreshResult>>();
const recent = new Map<string, { tokens: TokenPair; expiresAt: number }>();

/**
 * Reads and decrypts the NextAuth JWT. Only this server-side route can see the
 * API credentials; the browser only holds the encrypted cookie.
 */
async function readSessionToken(): Promise<Record<string, unknown> | null> {
  const jar = await cookies();

  for (const name of SESSION_COOKIES) {
    const raw = jar.get(name)?.value;
    if (!raw) continue;

    const token = await decode({
      token: raw,
      secret: process.env.AUTH_SECRET ?? '',
      salt: name,
    });

    if (token) return token;
  }

  return null;
}

/** Rotates a refresh token against the API. */
async function callRefresh(refreshToken: string): Promise<RefreshResult> {
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      return { ok: false, invalid: true };
    }

    if (!res.ok) {
      return { ok: false, invalid: false };
    }

    const data = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    };

    return {
      ok: true,
      tokens: {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        accessTokenExpires: Date.now() + data.expiresIn * 1000,
      },
    };
  } catch {
    return { ok: false, invalid: false };
  }
}

/**
 * Returns a usable token pair. Concurrent requests with the same refresh token
 * share one rotation. A 60-second cache lets requests that still carry the
 * pre-rotation cookie reuse the new pair instead of tripping the API's reuse
 * detection.
 */
function refresh(refreshToken: string): Promise<RefreshResult> {
  const cached = recent.get(refreshToken);
  if (cached) {
    if (cached.expiresAt > Date.now()) {
      return Promise.resolve({ ok: true, tokens: cached.tokens });
    }
    recent.delete(refreshToken);
  }

  const existing = inflight.get(refreshToken);
  if (existing) return existing;

  const promise = callRefresh(refreshToken)
    .then((result) => {
      if (result.ok) {
        recent.set(refreshToken, {
          tokens: result.tokens,
          expiresAt: Date.now() + GRACE_MS,
        });
      }
      return result;
    })
    .finally(() => {
      inflight.delete(refreshToken);
    });

  inflight.set(refreshToken, promise);
  return promise;
}

/** Writes a rotated pair back into the encrypted NextAuth cookie. */
async function persist(tokens: TokenPair): Promise<boolean> {
  try {
    await unstable_update({
      apiAccessToken: tokens.accessToken,
      apiRefreshToken: tokens.refreshToken,
      apiAccessTokenExpires: tokens.accessTokenExpires,
    });
    return true;
  } catch {
    return false;
  }
}

/** Clears the session when the API rejects the refresh token. */
async function reject(): Promise<Response> {
  const jar = await cookies();
  for (const name of SESSION_COOKIES) jar.delete(name);
  return Response.json({ message: 'Session expired' }, { status: 401 });
}

function unavailable(): Response {
  return Response.json(
    { message: 'Authentication service unavailable' },
    { status: 503 },
  );
}

/** Forwards one request to the API with the bearer token. */
async function forward(
  req: NextRequest,
  path: string[],
  accessToken: string,
  body: ArrayBuffer | undefined,
): Promise<Response> {
  const target = new URL(`${API_URL}/api/${path.join('/')}`);
  target.search = req.nextUrl.search;

  const headers = new Headers();
  const hasBody = body !== undefined && body.byteLength > 0;
  if (hasBody) {
    const contentType = req.headers.get('content-type');
    if (contentType) headers.set('content-type', contentType);
  }
  const accept = req.headers.get('accept');
  if (accept) headers.set('accept', accept);
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);
  headers.set('authorization', `Bearer ${accessToken}`);

  const res = await fetch(target, {
    method: req.method,
    headers,
    body: hasBody ? body : undefined,
    cache: 'no-store',
    redirect: 'manual',
  });

  const outHeaders = new Headers();
  for (const name of ['content-type', 'content-disposition', 'cache-control']) {
    const value = res.headers.get(name);
    if (value) outHeaders.set(name, value);
  }

  return new Response(res.body, { status: res.status, headers: outHeaders });
}

/** Rotates the refresh token and persists the replacement pair. */
async function rotate(
  refreshToken: string,
): Promise<
  { ok: true; accessToken: string } | { ok: false; response: Response }
> {
  const result = await refresh(refreshToken);

  if (!result.ok) {
    return {
      ok: false,
      response: result.invalid ? await reject() : unavailable(),
    };
  }

  if (!(await persist(result.tokens))) {
    return { ok: false, response: unavailable() };
  }

  return { ok: true, accessToken: result.tokens.accessToken };
}

async function proxy(req: NextRequest, path: string[]): Promise<Response> {
  if (path.some((segment) => segment === '..')) {
    return Response.json({ message: 'Invalid path' }, { status: 400 });
  }

  const token = await readSessionToken();
  if (!token || typeof token.apiAccessToken !== 'string') {
    return reject();
  }

  const refreshToken =
    typeof token.apiRefreshToken === 'string'
      ? token.apiRefreshToken
      : undefined;
  const expires =
    typeof token.apiAccessTokenExpires === 'number'
      ? token.apiAccessTokenExpires
      : 0;

  // A Request body can only be read once; buffer it so the retry can resend it.
  const body =
    req.method === 'GET' || req.method === 'HEAD'
      ? undefined
      : await req.arrayBuffer();

  let accessToken = token.apiAccessToken;

  if (refreshToken && expires - Date.now() < ACCESS_SKEW_MS) {
    const rotated = await rotate(refreshToken);
    if (!rotated.ok) return rotated.response;
    accessToken = rotated.accessToken;
  }

  let res = await forward(req, path, accessToken, body);

  if (res.status === 401 && refreshToken) {
    const rotated = await rotate(refreshToken);
    if (!rotated.ok) return rotated.response;
    accessToken = rotated.accessToken;
    res = await forward(req, path, accessToken, body);
  }

  return res;
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: RouteContext) {
  return proxy(req, (await ctx.params).path);
}

export async function POST(req: NextRequest, ctx: RouteContext) {
  return proxy(req, (await ctx.params).path);
}

export async function PUT(req: NextRequest, ctx: RouteContext) {
  return proxy(req, (await ctx.params).path);
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  return proxy(req, (await ctx.params).path);
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  return proxy(req, (await ctx.params).path);
}
