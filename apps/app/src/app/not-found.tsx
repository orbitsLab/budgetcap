import { Button } from '@budgetcap/ui/components/button';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found | BudgetCap',
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <Image
        src="/budgetcap-logo.svg"
        alt=""
        width={40}
        height={40}
        className="size-10 object-contain"
      />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          This page doesn&apos;t exist
        </h1>
        <p className="text-sm text-muted-foreground text-pretty">
          The link may be old or mistyped. Your budget is safe.
        </p>
      </div>
      <Button nativeButton={false} render={<Link href="/app/dashboard" />}>
        Back to overview
      </Button>
    </div>
  );
}
