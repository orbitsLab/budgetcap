'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { toast } from '@budgetcap/ui/components/toast';
import { Loader2, LogIn } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { LoginState, loginUser } from '@/actions/auth';
import { GoogleIcon } from '@/components/auth/google-icon';
import { api } from '@/lib/api';
import { saveSessionProfile, setOnboardingCompleted } from '@/lib/auth-client';

const initialState: LoginState = {};

/** Returns `url` when it is a same-site path, otherwise `null`. */
function safeCallbackUrl(url?: string): string | null {
  if (!url?.startsWith('/')) return null;
  return url.startsWith('//') || url.startsWith('/\\') ? null : url;
}

export default function LoginForm({
  authError,
  callbackUrl,
  googleEnabled,
}: {
  authError?: string;
  callbackUrl?: string;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [state, action, isPending] = useActionState(loginUser, initialState);
  const [isGooglePending, startGoogleTransition] = useTransition();

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  useEffect(() => {
    if (!state?.success) return;

    let cancelled = false;

    async function routeAfterLogin() {
      let householdId: string | null = null;

      try {
        const session = await fetch('/api/auth/session').then((res) =>
          res.ok ? res.json() : null,
        );
        householdId = (session?.householdId as string | null) ?? null;
        // Replace any household cached by a previous user before pages query it.
        if (session?.user?.id && session.user.email) {
          saveSessionProfile({
            user: {
              id: session.user.id,
              name: session.user.name ?? null,
              email: session.user.email,
            },
            householdId,
          });
        }
      } catch {
        // No session data; fall through to onboarding.
      }

      if (householdId) {
        let hasAccounts = true;

        try {
          const accounts = await api.get<unknown[]>(
            `/api/households/${householdId}/accounts`,
          );
          hasAccounts = accounts.length > 0;
        } catch {
          // Keep dashboard as the safe destination when the check fails.
        }

        if (!cancelled) {
          if (hasAccounts) setOnboardingCompleted(true);
          router.push(
            hasAccounts
              ? (safeCallbackUrl(callbackUrl) ?? '/app/dashboard')
              : '/app/onboarding',
          );
          router.refresh();
        }
        return;
      }

      if (!cancelled) {
        router.push('/app/onboarding');
        router.refresh();
      }
    }

    void routeAfterLogin();
    return () => {
      cancelled = true;
    };
  }, [state, router, callbackUrl]);

  useEffect(() => {
    if (!googleEnabled || !authError) return;
    toast.add({
      title: 'Sign-in failed',
      description: 'Could not sign in with Google. Please try again.',
    });
  }, [authError, googleEnabled]);

  function handleGoogleSignIn() {
    startGoogleTransition(async () => {
      await signIn('google', { callbackUrl: '/app/onboarding' });
    });
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl font-semibold">Sign in</CardTitle>
        <CardDescription>Use your BudgetCap account.</CardDescription>
      </CardHeader>

      {googleEnabled && (
        <>
          {/* Google OAuth button */}
          <div className="px-4 pb-2">
            <Button
              id="google-signin-btn"
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleGoogleSignIn}
              disabled={isGooglePending || isPending}
            >
              {isGooglePending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              Continue with Google
            </Button>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground font-medium">
              or continue with email
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>
        </>
      )}

      <form action={action} className="flex flex-col gap-4">
        <CardContent className="space-y-4">
          {state?.errors?._form && (
            <div
              role="alert"
              className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive"
            >
              {state.errors._form[0]}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              required
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            id="login-submit-btn"
            type="submit"
            className="w-full"
            disabled={isPending || isGooglePending}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                <LogIn className="size-4" />
                Sign in
              </>
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground mt-1">
            Don&apos;t have an account?{' '}
            <Link
              href="/auth/signup"
              className="font-medium text-accent-foreground hover:underline"
              id="go-to-register-link"
            >
              Create one
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
