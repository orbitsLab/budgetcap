# Design System — BudgetCap Waitlist (`apps/waitlist`)

## Visual World

**Split-Horizon Daylight** — A calm, single-screen daylight atmosphere where a WebGL cloud sky (`CloudShader`) occupies the upper 50% of the viewport and an interactive isometric cube grid (`BackgroundCubesGrid`) occupies the lower 50%, bridged by a soft `#fafaf9` horizon mist.

## Palette & Surfaces

- **Ground / Cubes Top:** `#fafaf9` (warm stone-50)
- **Cubes Shading:** `#e7e5e4` (left face), `#d6d3d1` (right face)
- **Cubes Ripple Glow:** `#31cc8f` (BudgetCap emerald glow)
- **Sky Gradient:** `#6aa8dc` (top) to `#edf4f1` (bottom) with `#fbf8f2` clouds
- **Foreground Panel:** `rgba(255, 255, 255, 0.82)` with `backdrop-blur-md`, `1px solid rgba(0, 0, 0, 0.07)` border, and `0 24px 64px -16px rgba(15, 23, 42, 0.12)` shadow
- **Primary Ink:** `#111827`
- **Secondary Ink:** `#374151` / `#4b5563`
- **Primary Action (Emerald):** `#04784a` (hover `#035e3a`) with `#ffffff` text
- **Error / Validation:** `#dc2626`
- **Success Surface:** `#ecfdf5` with `#04784a` icon and text

## Typography

- **Sans:** `Geist` (`--font-geist-sans`)
- **Mono:** `Geist Mono` (`--font-geist-mono`)
- **Display Headline:** `clamp(2rem, 4.5vw, 3.35rem)`, weight `600`, line-height `1.08`, tracking `-0.035em`, `text-balance`
- **Body Copy:** `clamp(1rem, 1.5vw, 1.125rem)`, weight `400`, line-height `1.6`, `text-pretty`

## Browser Surfaces

- Text selection (`::selection`): `#04784a` background with `#ffffff` text
- Input caret (`caret-color`): `#04784a`
- Focus ring (`focus-visible`): `2px solid #04784a` with `2px` offset
