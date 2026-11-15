import Image from 'next/image';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <div className="flex items-center gap-2.5">
        <Image
          src="/budgetcap-logo.svg"
          alt=""
          width={32}
          height={32}
          className="size-8 object-contain"
        />
        <span className="text-lg font-semibold tracking-tight">BudgetCap</span>
      </div>
      {children}
      <p className="text-xs text-muted-foreground">
        Envelope budgeting for households.
      </p>
    </div>
  );
}
