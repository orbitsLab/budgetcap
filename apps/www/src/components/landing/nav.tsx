'use client';

import { Button } from '@budgetcap/ui/components/button';
import { ThemeToggle } from '@budgetcap/ui/components/theme-toggle';
import Link from 'next/link';

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-extrabold shadow-sm">
              BC
            </span>
            <span>BudgetCap</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="#features" className="transition hover:text-foreground">
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="transition hover:text-foreground"
            >
              How It Works
            </Link>
            <Link href="#pricing" className="transition hover:text-foreground">
              Pricing
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            render={<a href="http://localhost:3000/login">Sign In</a>}
          />
          <Button
            size="sm"
            render={
              <a href="http://localhost:3000/register">Get Started Free</a>
            }
          />
        </div>
      </div>
    </header>
  );
}
