# Decapod Labs Architectural Art Direction & Design System (#318)

## 1. Visual Thesis
Decapod Labs pairs deep **Obsidian Cinema** (`#07080a` / `#0c0e13`) on atmospheric marketing, enterprise, benchmark, status, and contact surfaces with **Gallery Paper** (`#fafaf8`) on high-density technical documentation and long-form essays. One selective **Precision Vermilion** (`#e54826`) calibration datum anchors brand continuity across marketing, documentation, and Darkmatter without generic neon gradients or ornamental chrome.

## 2. Core Tokens (`styles.css` + `docs/docs.css`)
- **Grounds:** `--obsidian: #07080a`, `--obsidian-surface: #0e1015`, `--obsidian-elevated: #151821`, `--paper: #fafaf8`.
- **Structural hairlines:** `--obsidian-border: rgba(255, 255, 255, 0.09)`, `--obsidian-border-strong: rgba(255, 255, 255, 0.16)`, `--border: rgba(11, 13, 17, 0.09)`.
- **Typography:** Self-hosted `Geist` (display & editorial sans) and `Geist Mono` (commands, metric ticks, SHAs, status badges) under SIL OFL 1.1 (`/assets/fonts/`). Zero external font CDNs.
- **Buttons & Focus:** Crisp architectural rectangular buttons (`2px` precision radius), high-contrast ivory primary on obsidian, hairline ghost secondary, `2px solid var(--orange-bright)` `:focus-visible` outlines with `3px` offset, and full `prefers-reduced-motion: reduce` support.
- **Zero U+2014 em-dashes:** All HTML, CSS, JS, and `llms.txt` assets enforce zero em-dashes (`publication_provenance_test.ts`).

## 3. Shared Primitives
- `.dl-cinematic-hero`: Full-bleed responsive `<picture>` architectural backdrop dissolving cleanly via `.dl-hero-scrim` into `#07080a`, never blocking interactive controls or causing layout shift (`width`/`height` declared).
- `.dl-arch-diagram`: 3-stage vector-and-prose architecture strip (`01 / 02 / 03`).
- `.dl-metric-strip`, `.dl-chart-card`, `.dl-bar-list`, `.dl-data-table`: Accessible numeric data graphics paired with semantic `<table>` fallbacks.
- `.dl-booking-shell`: Narrow, fail-closed discovery-call booking container (`/contact/`).
- `.dl-status-banner` & `.dl-status-list`: Five-state operational indicator (`operational`, `degraded`, `outage`, `stale`, `unavailable`) using icon + text + ARIA live region.
- `.dl-footer-wordmark`: Subtle architectural dot-grid Decapod Labs footer signature.

## 4. Original Asset Provenance & Performance Budget (`assets/art/`)
All 3 photographic plates are 100% original Decapod Labs commissioned artwork created specifically for this release (zero third-party stock, zero borrowed logos/compositions):

| Asset | Purpose | WebP Size | JPEG Fallback |
| --- | --- | --- | --- |
| `assets/art/hero-observatory-1920.{webp,jpg}` (`960` mobile) | Homepage obsidian basalt observatory hero with vermilion datum horizon | 37 KB (9.3 KB mobile) | 242 KB (68 KB mobile) |
| `assets/art/strata-architecture-1600.{webp,jpg}` (`960` mobile) | Enterprise page precision obsidian & titanium strata with vermilion inlay | 67 KB (24 KB mobile) | 263 KB (106 KB mobile) |
| `assets/art/obsidian-relief-1600.{webp,jpg}` | Subtle dark fluted basalt relief shared across Products & Darkmatter convergence | 7.9 KB | 121 KB |
