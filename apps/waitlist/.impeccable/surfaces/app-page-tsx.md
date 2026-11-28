---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

# Surface Brief: BudgetCap Waitlist (`apps/waitlist/app/page.tsx`)

- **Mode:** Persuade
- **Audience:** Households and families seeking calm, intentional control over everyday spending and shared cashflow.
- **Job & Action:** Understand BudgetCap's envelope-budgeting + modern fintech offer in seconds and join the early-access waitlist with an email address.
- **Constraints:** Minimal single-screen email capture only (no extra sections). Light/daylight canvas with BudgetCap emerald accent. Top half uses `@aceternity/cloud-shader-demo` (`CloudShader`); bottom half uses `@aceternity/background-cubes-grid-demo` (`BackgroundCubesGrid`).

## Direction contract

- **THESIS:** A split-horizon daylight atmosphere where drifting cloud cover above and an interactive isometric cube ledger below meet at a calm horizon, framing a single-screen household waitlist capture without marketing clutter or stacked feature cards.
- **OWN-WORLD:** Daylight sky gradient (`#5b9bd5` to `#eef5f2`) with warm cream clouds (`#fbf8f2`) in the upper 50vh, melting across a soft horizon mist into a warm stone isometric cube grid (`#fafaf9` / `#e7e5e4` / `#d6d3d1`) with BudgetCap emerald (`#10b981` / `#058d57`) ripple glow in the lower 50vh; crisp `#111827` ink, `#058d57` primary action, and a tactile pill-shaped email capture bar.
- **STORY:** A visitor immediately sees the BudgetCap mark, a direct headline ("Stop wondering where your money went. Tell it where to go."), one concise sentence on household envelope budgeting + fintech tools, and a working email signup form with instant validation and confirmation state.
- **FIRST VIEWPORT:** Full-bleed `100dvh` (`min-h-screen`) single-screen composition: top 50% `CloudShader`, bottom 50% `BackgroundCubesGrid`, bridged by a soft horizon fade; centered single-column focal stack anchored at the horizon line with the BudgetCap mark + wordmark, balanced `clamp(2rem, 4.4vw, 3.75rem)` headline, concise supporting line, and an integrated email input + "Join Waitlist" pill form, plus a quiet inline confirmation/error region.
- **FORM:** Pinned split-horizon daylight world (`CloudShader` top half + `BackgroundCubesGrid` bottom half, light canvas with BudgetCap emerald accent); position 1 (user/brief-pinned). seed:4a512c9c02fc0c09.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
