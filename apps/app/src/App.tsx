import { Button } from '@budgetcap/ui/components/button';
import { ThemeToggle } from '@budgetcap/ui/components/theme-toggle';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Search,
  Settings,
  Target,
  TrendingUp,
  Users,
  WalletCards,
} from '@budgetcap/ui/icons';

const navItems = [
  [LayoutDashboard, 'Overview'],
  [WalletCards, 'Accounts'],
  [ReceiptText, 'Transactions'],
  [Target, 'Budget'],
  [TrendingUp, 'Reports'],
] as const;

const transactions = [
  ['Green Market', 'Groceries', 'Today, 10:24 AM', '-$82.40'],
  ['Acme Studio', 'Income', 'Yesterday, 4:30 PM', '+$2,850.00'],
  ['North Energy', 'Utilities', 'Aug 10, 9:12 AM', '-$124.80'],
  ['Metro Pass', 'Transport', 'Aug 9, 8:04 AM', '-$48.00'],
] as const;

const monthlySpending = [
  ['Sep', 48],
  ['Oct', 66],
  ['Nov', 42],
  ['Dec', 79],
  ['Jan', 58],
  ['Feb', 88],
  ['Mar', 63],
  ['Apr', 72],
  ['May', 54],
  ['Jun', 82],
  ['Jul', 68],
  ['Aug', 76],
] as const;

function App() {
  return (
    <div className="min-h-svh bg-muted/30 text-foreground lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-border bg-sidebar lg:flex lg:flex-col">
        <div className="flex h-18 items-center gap-2.5 border-b border-border px-5 font-semibold">
          <img
            src="/budgetcap-logo.svg"
            alt=""
            width="30"
            height="36"
            className="h-9 w-auto object-contain"
          />
          <span className="text-lg tracking-tight">BudgetCap</span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map(([Icon, label], index) => (
            <button
              key={label}
              type="button"
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${index === 0 ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground'}`}
            >
              <Icon className="size-4.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <div className="border-t border-border p-3">
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <Settings className="size-4.5" aria-hidden="true" />
            Settings
          </button>
          <div className="mt-2 flex items-center gap-3 rounded-xl bg-muted/70 p-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/20 text-sm font-semibold text-primary-foreground">
              AK
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">Alex Kumar</p>
              <p className="truncate text-xs text-muted-foreground">
                Personal plan
              </p>
            </div>
            <MoreHorizontal
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex h-18 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <img
              src="/budgetcap-logo.svg"
              alt=""
              width="30"
              height="36"
              className="h-9 w-auto object-contain"
            />
            <span className="font-semibold">BudgetCap</span>
          </div>
          <div className="relative hidden w-full max-w-sm md:block">
            <Search
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              aria-label="Search"
              placeholder="Search transactions..."
              className="h-10 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:ring-3 focus:ring-ring/40"
            />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" size="icon" aria-label="Notifications">
              <Bell aria-hidden="true" />
            </Button>
            <Button>
              <Plus aria-hidden="true" />
              Add transaction
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Wednesday, August 12
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                Good evening, Alex
              </h1>
              <p className="mt-2 text-muted-foreground">
                Here is how your money looks today.
              </p>
            </div>
            <Button variant="outline">
              August 2026 <ChevronDown aria-hidden="true" />
            </Button>
          </div>

          <section className="mt-7 grid gap-4 md:grid-cols-3">
            <article className="overflow-hidden rounded-2xl border border-primary/30 bg-primary p-6 text-primary-foreground shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium opacity-80">
                  Net balance
                </span>
                <WalletCards className="size-5 opacity-75" aria-hidden="true" />
              </div>
              <p className="mt-4 text-4xl font-semibold tracking-tight">
                $12,840.60
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm">
                <span className="rounded-full bg-background/50 px-2 py-1 font-semibold">
                  +8.2%
                </span>
                <span className="opacity-75">from last month</span>
              </div>
            </article>
            <article className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Income</span>
                <span className="grid size-9 place-items-center rounded-full bg-primary/15 text-primary-foreground">
                  <ArrowDownLeft className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight">
                $8,450.00
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                <span className="font-medium text-primary-foreground">
                  +$620
                </span>{' '}
                this month
              </p>
            </article>
            <article className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Spent</span>
                <span className="grid size-9 place-items-center rounded-full bg-destructive/10 text-destructive">
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight">
                $4,182.30
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                <span className="font-medium text-destructive">$318 left</span>{' '}
                in flexible spend
              </p>
            </article>
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-[1.45fr_0.85fr]">
            <article className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Spending overview</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Compared with your monthly plan
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="More spending options"
                >
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </div>
              <div className="mt-8 flex h-56 items-end gap-2 sm:gap-4">
                {monthlySpending.map(([month, height]) => (
                  <div key={month} className="flex h-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-md ${month === 'Aug' ? 'bg-primary' : 'bg-primary/25'}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between text-xs text-muted-foreground">
                {[
                  'Sep',
                  'Oct',
                  'Nov',
                  'Dec',
                  'Jan',
                  'Feb',
                  'Mar',
                  'Apr',
                  'May',
                  'Jun',
                  'Jul',
                  'Aug',
                ].map((month) => (
                  <span key={month}>{month}</span>
                ))}
              </div>
            </article>
            <article className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Budget health</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    August progress
                  </p>
                </div>
                <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                  Healthy
                </span>
              </div>
              <div className="mx-auto mt-8 grid size-40 place-items-center rounded-full bg-[conic-gradient(var(--primary)_0_74%,var(--muted)_74%_100%)]">
                <div className="grid size-29 place-items-center rounded-full bg-card text-center">
                  <div>
                    <p className="text-3xl font-semibold">74%</p>
                    <p className="text-xs text-muted-foreground">used</p>
                  </div>
                </div>
              </div>
              <div className="mt-7 space-y-4">
                {[
                  ['Needs', '$2,640', '72%'],
                  ['Wants', '$1,082', '54%'],
                  ['Savings', '$1,200', '80%'],
                ].map(([label, value, progress]) => (
                  <div key={label}>
                    <div className="flex justify-between text-sm">
                      <span>{label}</span>
                      <span className="font-medium">{value}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: progress }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-[1.45fr_0.85fr]">
            <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div className="flex items-center justify-between border-b border-border p-5 sm:px-6">
                <div>
                  <h2 className="font-semibold">Recent transactions</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your latest account activity
                  </p>
                </div>
                <Button variant="ghost">View all</Button>
              </div>
              <div className="divide-y divide-border">
                {transactions.map(([name, category, date, amount]) => (
                  <div
                    key={`${name}-${date}`}
                    className="flex items-center gap-3 px-5 py-4 sm:px-6"
                  >
                    <div
                      className={`grid size-10 shrink-0 place-items-center rounded-xl ${amount.startsWith('+') ? 'bg-primary/15 text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      {amount.startsWith('+') ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <CreditCard className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {category} · {date}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-semibold ${amount.startsWith('+') ? 'text-primary-foreground' : ''}`}
                    >
                      {amount}
                    </span>
                  </div>
                ))}
              </div>
            </article>
            <article className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Savings goals</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Keep the momentum going
                  </p>
                </div>
                <Users
                  className="size-5 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-6 space-y-5">
                {[
                  ['Emergency fund', '$8,400 of $12,000', '70%'],
                  ['Japan trip', '$2,150 of $4,000', '54%'],
                  ['New laptop', '$980 of $1,500', '65%'],
                ].map(([label, value, progress]) => (
                  <div key={label}>
                    <div className="flex justify-between gap-3">
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-xs text-muted-foreground">
                        {value}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: progress }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="outline" className="mt-7 w-full">
                <Plus aria-hidden="true" />
                New goal
              </Button>
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
