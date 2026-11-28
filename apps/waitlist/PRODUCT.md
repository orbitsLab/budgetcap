# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Households and families seeking calm, intentional control over everyday spending and shared cashflow.

## Product Purpose

BudgetCap is an envelope-budgeting and modern fintech application that helps households tell their money where to go instead of wondering where it went. The waitlist (`apps/waitlist`) captures early-access signups from prospective households ahead of launch.

## Positioning

Combines time-tested envelope budgeting with modern fintech tools—virtual cards, instant transfers, smart spending heatmaps, and multi-currency tracking (INR, USD, EUR, GBP)—in a calm, household-ready experience.

## Operating Context

Minimal single-screen waitlist capture experience at `apps/waitlist`, part of the BudgetCap web monorepo alongside `apps/www` (marketing site) and `apps/app` (authenticated app).

## Capabilities and Constraints

- Single-screen email capture only (no extra sections).
- Built on Next.js 16, React 19, and Tailwind CSS v4.
- Uses `@aceternity/cloud-shader-demo` on the top half of the page and `@aceternity/background-cubes-grid-demo` on the bottom half of the page.
- Light/daylight canvas with BudgetCap's emerald accent.

## Brand Commitments

- Brand name: BudgetCap.
- Primary accent: BudgetCap emerald (`oklch(0.6959 0.1491 162.4796)` / `#10b981` range).
- Light/daylight canvas.

## Evidence on Hand

- Product positioning and logo (`apps/www/public/budgetcap-logo.svg`, `apps/www/src/app/icon.svg`) in the sibling `apps/www` app.
- Waitlist signup currently has no backend endpoint wired in `apps/waitlist`; form submission should handle validation, loading, and confirmation states cleanly on the client without fabricating fake queue numbers or customer counts.

## Product Principles

- Calm clarity over financial anxiety.
- Immediate comprehension and single-action focus on the waitlist screen.
- Honest representation without fabricated social proof or metrics.
