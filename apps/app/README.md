# BudgetCap app

The Next.js application. It owns no database connection and talks to the
BudgetCap API over HTTP.

Setup, environment variables, authentication and troubleshooting are documented
in the repository root: [../../README.md](../../README.md).

Quick commands (from the repository root):

```bash
pnpm --filter app dev        # development server on http://localhost:3001
pnpm --filter app build      # production build
pnpm --filter app typecheck  # tsc --noEmit
```
