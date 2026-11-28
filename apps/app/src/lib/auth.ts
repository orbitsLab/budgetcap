import { headers } from 'next/headers';
import NextAuth, { type User } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { z } from 'zod';

const API_URL = process.env.NEST_API_URL ?? 'http://127.0.0.1:8080';

const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

/** Carries the caller's address to the API for per-client rate limiting. */
export async function forwardedForHeaders(): Promise<Record<string, string>> {
  const forwardedFor = (await headers()).get('x-forwarded-for');
  return forwardedFor ? { 'x-forwarded-for': forwardedFor } : {};
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(6).max(32),
});

/** Tokens and household returned by the API's login and OAuth exchange. */
type ApiAuthResponse = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: { id: string; name: string | null; email: string };
  householdId: string | null;
};

/** Token fields carried by the NextAuth JWT. */
type ApiTokenFields = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

/** Flat user shape the credentials provider returns from `authorize`. */
type CredentialsUser = ApiTokenFields & {
  id: string;
  name: string | null;
  email: string;
  householdId: string | null;
};

/**
 * Authenticates against the API. Returns `null` for bad credentials and throws
 * for every other failure so the login action can show a distinct message.
 */
async function loginWithApi(
  email: string,
  password: string,
): Promise<ApiAuthResponse | null> {
  let res: Response;

  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await forwardedForHeaders()),
      },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    });
  } catch {
    throw new Error('Budget server unreachable. Please try again.');
  }

  if (res.status === 401) return null;
  if (res.status === 429) {
    throw new Error('Too many sign-in attempts. Wait a minute and try again.');
  }
  if (!res.ok) {
    throw new Error('Budget server unreachable. Please try again.');
  }

  return res.json() as Promise<ApiAuthResponse>;
}

/**
 * Exchanges a Google-verified email for API tokens. The API only accepts the
 * request when the shared secret matches.
 */
async function exchangeGoogleIdentity(
  email: string,
  name?: string,
): Promise<ApiAuthResponse> {
  let res: Response;

  try {
    res = await fetch(`${API_URL}/api/auth/oauth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-oauth-secret': process.env.OAUTH_EXCHANGE_SECRET ?? '',
        ...(await forwardedForHeaders()),
      },
      body: JSON.stringify({ email, name }),
      cache: 'no-store',
    });
  } catch {
    throw new Error('Could not sign in with Google. Please try again.');
  }

  if (!res.ok) {
    throw new Error('Could not sign in with Google. Please try again.');
  }

  return res.json() as Promise<ApiAuthResponse>;
}

type TokenRecord = Record<string, unknown>;

type ProviderUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
};

type SessionUpdate = {
  apiAccessToken?: unknown;
  apiRefreshToken?: unknown;
  apiAccessTokenExpires?: unknown;
  user?: { name?: unknown; email?: unknown };
};

/** Copies a fresh API token pair onto the NextAuth JWT. */
function copyTokens(token: TokenRecord, data: ApiTokenFields): void {
  token.apiAccessToken = data.accessToken;
  token.apiRefreshToken = data.refreshToken;
  token.apiAccessTokenExpires = Date.now() + data.expiresIn * 1000;
}

/** Applies a credentials sign-in result to the JWT. */
function applyCredentialsToken(
  token: TokenRecord,
  user: User & CredentialsUser,
): void {
  token.id = user.id;
  token.name = user.name;
  token.email = user.email;
  token.householdId = user.householdId;
  copyTokens(token, user);
}

/** Exchanges a Google identity for API tokens and applies them to the JWT. */
async function applyGoogleToken(
  token: TokenRecord,
  user: ProviderUser | undefined,
  profile: unknown,
): Promise<void> {
  if (!user?.email) {
    throw new Error('Google account has no email address');
  }

  const verified =
    (profile as { email_verified?: boolean } | undefined)?.email_verified ===
    true;

  if (!verified) {
    throw new Error('Google account email is not verified');
  }

  const data = await exchangeGoogleIdentity(user.email, user.name ?? undefined);

  token.id = data.user.id;
  token.name = data.user.name;
  token.email = data.user.email;
  token.householdId = data.householdId;
  copyTokens(token, data);
}

/** Applies an `unstable_update` payload to the JWT. */
function applySessionUpdate(
  token: TokenRecord,
  session: SessionUpdate,
): TokenRecord {
  if (typeof session.apiAccessToken === 'string') {
    token.apiAccessToken = session.apiAccessToken;
    token.apiRefreshToken = session.apiRefreshToken;
    token.apiAccessTokenExpires = session.apiAccessTokenExpires;
  }
  if (typeof session.user?.name === 'string') {
    token.name = session.user.name;
  }
  if (typeof session.user?.email === 'string') {
    token.email = session.user.email;
  }
  return token;
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/signin',
  },
  callbacks: {
    async jwt({ token, user, account, profile, trigger, session }) {
      if (trigger === 'update' && session) {
        return applySessionUpdate(token, session);
      }

      if (account?.provider === 'credentials' && user) {
        applyCredentialsToken(token, user as User & CredentialsUser);
      }

      if (account?.provider === 'google') {
        await applyGoogleToken(token, user, profile);
      }

      return token;
    },
    session({ session, token }) {
      session.user.id = (token.id as string | undefined) ?? '';
      session.user.name = token.name ?? null;
      session.user.email = token.email ?? '';
      session.householdId = (token.householdId as string | null) ?? null;
      return session;
    },
  },
  events: {
    async signOut(message) {
      if (!('token' in message) || !message.token?.apiRefreshToken) return;

      try {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            refreshToken: message.token.apiRefreshToken,
          }),
          cache: 'no-store',
        });
      } catch {
        // The cookie is cleared regardless; an unrevoked token expires on its own.
      }
    },
  },
  providers: [
    ...(googleEnabled
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID ?? '',
            clientSecret: process.env.AUTH_GOOGLE_SECRET ?? '',
          }),
        ]
      : []),
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const data = await loginWithApi(email, password);
        if (!data) return null;

        return {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresIn: data.expiresIn,
          householdId: data.householdId,
        } satisfies User & CredentialsUser;
      },
    }),
  ],
});
