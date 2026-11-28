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
              You&apos;re on the early-access list
            </p>
            <p className="mt-1 text-sm text-[#374151]">
              We&apos;ll send your household invite to{' '}
              <span className="font-medium text-[#111827]">
                {submittedEmail}
              </span>
              .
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
          'flex flex-col gap-2 rounded-2xl border bg-white/95 p-1.5 shadow-[0_2px_12px_rgba(17,24,39,0.06)] transition-colors sm:flex-row sm:items-center sm:rounded-full',
          isError
            ? 'border-[#dc2626] ring-2 ring-[#dc2626]/15'
            : 'border-black/12 focus-within:border-[#04784a] focus-within:ring-2 focus-within:ring-[#04784a]/20',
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
          className="h-11 min-w-0 flex-1 bg-transparent px-4 text-sm text-[#111827] placeholder:text-[#6b7280] focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#04784a] px-6 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-colors hover:bg-[#035e3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#04784a] disabled:cursor-not-allowed disabled:opacity-70 sm:rounded-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Joining...</span>
            </>
          ) : (
            <>
              <span>Join waitlist</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      {isError ? (
        <p
          id="waitlist-email-error"
          role="alert"
          className="mt-2 px-2 text-left text-xs font-medium text-[#dc2626]"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
