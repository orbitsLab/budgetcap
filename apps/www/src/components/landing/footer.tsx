import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-border/60 py-12 text-sm text-muted-foreground">
      <div className="container max-w-6xl px-4 sm:px-8 mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs">
            BC
          </span>
          <span className="font-semibold text-foreground">BudgetCap</span>
          <span>
            © {new Date().getFullYear()} OrbitLabs. All rights reserved.
          </span>
        </div>

        <div className="flex items-center gap-6">
          <Link href="#features" className="hover:text-foreground transition">
            Features
          </Link>
          <Link href="#pricing" className="hover:text-foreground transition">
            Pricing
          </Link>
          <a
            href="http://localhost:3000/support"
            className="hover:text-foreground transition"
          >
            Help & Support
          </a>
        </div>
      </div>
    </footer>
  );
}
