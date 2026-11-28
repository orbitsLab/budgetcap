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
import { Loader2, UserPlus } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { RegisterState, registerUser } from '@/actions/auth';
import { GoogleIcon } from '@/components/auth/google-icon';
import { setOnboardingCompleted } from '@/lib/auth-client';

const initialState: RegisterState = {};

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="mt-1 text-xs text-destructive">
      {messages[0]}
    </p>
  );
}

/** Accessibility props linking an input to its error message. */
function errorProps(id: string, messages?: string[]) {
  return messages?.length
    ? { 'aria-invalid': true, 'aria-describedby': id }
    : {};
}

export default function RegisterForm({
  googleEnabled,
}: {
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [state, action, isPending] = useActionState(registerUser, initialState);
  const [isGooglePending, startGoogleTransition] = useTransition();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    householdName: '',
  });
  const errors = state?.errors;

  // Controlled values survive the form reset React applies after each action.
  function bind(field: keyof typeof values) {
    return {
      value: values[field],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setValues((prev) => ({ ...prev, [field]: e.target.value })),
    };
  }

  useEffect(() => {
    if (state?.success) {
      setOnboardingCompleted(false);
      toast.add({
        title: 'Account created',
        description: 'Sign in to finish setting up your household.',
      });
      router.push('/auth/signin');
    }
  }, [state, router]);

  function handleGoogleSignUp() {
    startGoogleTransition(async () => {
      await signIn('google', { callbackUrl: '/app/onboarding' });
    });
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl font-semibold">Create account</CardTitle>
        <CardDescription>
          Start with a household and a shared budget.
        </CardDescription>
      </CardHeader>

      {googleEnabled && (
        <>
          {/* Google OAuth button */}
          <div className="px-4 pb-2">
            <Button
              id="google-signup-btn"
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleGoogleSignUp}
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
              or sign up with email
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
            <Label htmlFor="reg-name">Full name</Label>
            <Input
              id="reg-name"
              {...bind('name')}
              {...errorProps('reg-name-error', errors?.name)}
              name="name"
              type="text"
              placeholder="Aarav Sharma"
              autoComplete="name"
              required
            />
            <FieldError id="reg-name-error" messages={errors?.name} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              {...bind('email')}
              {...errorProps('reg-email-error', errors?.email)}
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <FieldError id="reg-email-error" messages={errors?.email} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-password">Password</Label>
            <Input
              id="reg-password"
              {...bind('password')}
              {...errorProps('reg-password-error', errors?.password)}
              name="password"
              type="password"
              placeholder="Min. 6 characters"
              autoComplete="new-password"
              required
              minLength={6}
            />
            <FieldError id="reg-password-error" messages={errors?.password} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-household">Household name</Label>
            <Input
              id="reg-household"
              {...bind('householdName')}
              {...errorProps('reg-household-error', errors?.householdName)}
              name="householdName"
              type="text"
              placeholder="e.g. Sharma Family Budget"
              required
            />
            <FieldError
              id="reg-household-error"
              messages={errors?.householdName}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            id="register-submit-btn"
            type="submit"
            className="w-full"
            disabled={isPending || isGooglePending}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating account…
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                Create account
              </>
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground mt-1">
            Already have an account?{' '}
            <Link
              href="/auth/signin"
              className="font-medium text-accent-foreground hover:underline"
              id="go-to-login-link"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
