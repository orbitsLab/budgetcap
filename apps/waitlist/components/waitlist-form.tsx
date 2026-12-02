'use client';

import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { cn } from '@/lib/utils';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
      setStatus('error');
      setErrorMessage('Enter a valid email address, like name@domain.com.');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    await new Promise((resolve) => setTimeout(resolve, 450));

    setSubmittedEmail(trimmed);
    setStatus('success');
    setEmail('');
  }

  if (status === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-md rounded-2xl border border-[#04784a]/20 bg-[#ecfdf5]/90 px-5 py-4 text-left shadow-sm"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-[#04784a]"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#111827]">
              You&apos;re on the list!
            </p>
            <p className="mt-1 text-sm text-[#374151]">
              We&apos;ll send an early-access invite to{' '}
              <span className="font-medium text-[#111827]">
                {submittedEmail}
              </span>{' '}
              as soon as BudgetCap is ready for you.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus('idle');
                setSubmittedEmail('');
              }}
              className="mt-2.5 text-xs font-medium text-[#04784a] underline underline-offset-4 hover:text-[#035e3a] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#04784a]"
            >
              Add another email
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isError = status === 'error';
  const isSubmitting = status === 'submitting';

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-md">
      <label htmlFor="waitlist-email" className="sr-only">
        Email address
      </label>
      <div
        className={cn(
          'flex flex-col items-center gap-3 sm:flex-row sm:gap-2 sm:rounded-full sm:border sm:bg-white/95 sm:p-1.5 sm:shadow-[0_2px_12px_rgba(17,24,39,0.06)] sm:transition-colors',
          isError
            ? 'sm:border-[#dc2626] sm:ring-2 sm:ring-[#dc2626]/15'
            : 'sm:border-black/12 sm:focus-within:border-[#04784a] sm:focus-within:ring-2 sm:focus-within:ring-[#04784a]/20',
        )}
      >
        <input
          id="waitlist-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          disabled={isSubmitting}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (isError) {
              setStatus('idle');
              setErrorMessage('');
            }
          }}
          placeholder="you@household.com"
          aria-invalid={isError}
          aria-describedby={isError ? 'waitlist-email-error' : undefined}
          className={cn(
            'h-12 w-full min-w-0 rounded-full border bg-white/95 px-5 text-sm text-[#111827] shadow-[0_2px_12px_rgba(17,24,39,0.06)] transition-colors placeholder:text-[#6b7280] focus:outline-none disabled:opacity-60 sm:h-11 sm:flex-1 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-4 sm:shadow-none',
            isError
              ? 'border-[#dc2626] ring-2 ring-[#dc2626]/15 sm:ring-0'
              : 'border-black/12 focus:border-[#04784a] focus:ring-2 focus:ring-[#04784a]/20 sm:focus:ring-0',
          )}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          aria-label={isSubmitting ? 'Joining waitlist' : 'Join waitlist'}
          className="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#04784a] text-sm font-medium text-white shadow-[0_6px_18px_-4px_rgba(4,120,74,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] transition-colors hover:bg-[#035e3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#04784a] disabled:cursor-not-allowed disabled:opacity-70 sm:h-11 sm:w-auto sm:px-6 sm:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Joining...</span>
            </>
          ) : (
            <>
              <span className="sr-only sm:not-sr-only">Join waitlist</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      {isError ? (
        <p
          id="waitlist-email-error"
          role="alert"
          className="mt-2 px-2 text-center text-xs font-medium text-[#dc2626] sm:text-left"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
