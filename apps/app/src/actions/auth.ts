'use server';

import { AuthError } from 'next-auth';
import { z } from 'zod';
import { forwardedForHeaders, signIn, unstable_update } from '@/lib/auth';

const API_URL = process.env.NEST_API_URL ?? 'http://127.0.0.1:8080';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().toLowerCase().pipe(z.email('Invalid email address')),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(32, 'Password can be 32 characters'),
  householdName: z
    .string()
    .min(2, 'Household name must be at least 2 characters'),
});

export type RegisterState = {
  errors?: {
    name?: string[];
    email?: string[];
    password?: string[];
    householdName?: string[];
    _form?: string[];
  };
  success?: boolean;
};

type ApiErrorBody = { message?: string | string[] };

export async function registerUser(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const raw = {
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    householdName: formData.get('householdName'),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  let res: Response;

  try {
    res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await forwardedForHeaders()),
      },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
    });
  } catch {
    return {
      errors: { _form: ['Budget server unreachable. Please try again.'] },
    };
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;

    if (message?.toLowerCase().includes('already registered')) {
      return { errors: { email: ['This email is already registered.'] } };
    }

    return {
      errors: {
        _form: [message ?? 'Registration failed. Please try again.'],
      },
    };
  }

  const data = (await res.json()) as { refreshToken?: string };

  // Registration signs the user in, but the UI sends them to /login. Revoke
  // the throwaway session so it cannot be reused.
  if (data.refreshToken) {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: data.refreshToken }),
      cache: 'no-store',
    }).catch(() => {});
  }

  return { success: true };
}

export type LoginState = {
  errors?: { _form?: string[] };
  success?: boolean;
};

export async function loginUser(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  try {
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === 'CredentialsSignin') {
        return { errors: { _form: ['Invalid email or password.'] } };
      }

      if (error.type === 'CallbackRouteError') {
        // Auth.js wraps the original error as `cause.err`, not `cause`.
        const cause =
          (error.cause as { err?: unknown } | undefined)?.err ?? error.cause;

        return {
          errors: {
            _form: [
              cause instanceof Error
                ? cause.message
                : 'Budget server unreachable. Please try again.',
            ],
          },
        };
      }
    }

    return {
      errors: { _form: ['Something went wrong. Please try again.'] },
    };
  }

  return { success: true };
}

/** Copies an edited display profile into the current NextAuth session. */
export async function syncSessionProfile(
  name: string,
  email: string,
): Promise<void> {
  await unstable_update({ user: { name, email } });
}
