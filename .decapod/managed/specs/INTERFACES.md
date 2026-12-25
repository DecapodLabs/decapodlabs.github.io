# Interfaces

## Public Copy & Product-Identity Alignment (`#334`, `bend_01manp2qnqcb8wr5`)

- **`GET /decapod.html#evolving-context-scope` (`styles.css?v=20261225-334`, `main.js?v=20261225-334`):** Documents `repo.backend = "local"` (`local verified`) alongside canonical `repo.backend = "darkmatter"` (`decapod init --backend darkmatter`, `isolated full-stack qualified` and `hosted rollout gated`), removing stale `repo.backend = "cloud"` while preserving all `v0.183.0` walkthrough snippets and non-guarantee disclosures.
- **Site-Wide Amnion Navigation & Component Copy (`GET /`, `GET /decapod.html`, `GET /products.html`, `GET /docs/**`, `GET /specs/**`, `GET /llms.txt`, `main.js?v=20261225-334`, `scripts/build-docs.ts`):** Standardizes every `Products` dropdown, `Cmd+K` palette entry, mobile navigation drawer entry, `#components` Amnion card, and `llms.txt` product summary on `"Terminal UI for governed agent work"` (citing `https://github.com/DecapodLabs/amnion` and distinguishing Amnion's non-model-loop terminal UI from Darkmatter's `⌘A` voice input).
- **`GET /#swarms` & `GET /research/#evidence-ladder` (`index.html`, `research/index.html`, `llms.txt`):** Replaces the retired undated screenshot carousel (`data-swarm-carousel` and `assets/swarm-*.webp`) with `.swarm-proof-grid` linking `/decapod.html#proof` (`Decapod v0.183.0`, `pi-1758-tui-06` / `pi-1758-20261117-01`), `/gate/` (`2026-12-24`, `Decapod 0.199.0 + Omnigent 0.27.0`, `e58e5f38` / `22a4c789`), `/research/`, and `/research/benchmarks/`, keeping `#swarms` anchor compatibility intact with zero `Carbon/Hydrogen` or internal codename text.
- **Preserved Immutable Contracts:** `assets/site-darkmatter-projection.json`, `cloud-app-manifest.json` (83/83 SHA-256 portal files), `scripts/check-site.ts`, `/specs/**` zero-script SHA-256 CSS pinning, and `index.html` screen-1 ordering (`#dmMonumentPlane` -> `.dm-hero-inner` -> single `"Decapod gives agents metacognitive autonomy."` -> `#features` -> `#components` -> `#swarms` -> `#memoria`) remain byte-intact.

## Unified Darkmatter Pro Commercial Funnel, Mobile Nav & Portal Release `20261224-pro-purchase-first-funnel` (`cicd_01man5qr4x6svfx8`)

- **Canonical Web Purchase-Intent Target (`index.html`, `products.html`, `enterprise/index.html`, `contact/index.html`, `research/index.html`, `main.js?v=20261224-pro1`):** All site-owned Darkmatter Pro CTAs (homepage `#pricing` and `.closing-stage`, `products.html` `#darkmatter`, `enterprise/index.html` hero, `contact/index.html` `#bookingFallbackPanel`, `research/index.html` `.research-colophon`, `main.js` `#dlTalkCalendarDrawer`, `Cmd+K` palette, and `#dlMobileNavDrawer`) link directly to `https://decapodlabs.ai/darkmatter/?intent=onboard&purchase_contract=darkmatter_pro&source=web&seats=1&billing=month` alongside relative `/pricing/` estimator links (`Estimate team cost` / `Pricing & Purchasing Estimator`).
- **Signed Portal Bundle `20261224-pro-purchase-first-funnel` (`GET /cloud-app-manifest.json`, `/darkmatter/`, `/pricing/`, `/pricing.html`, `/cloud-flow.js`, `/shared/legacy-handoff.js`):** Pins 83 compiled portal files (`source_revision: 14902399e650f0a729b39447c285a4e1dabdd954`, `source_clean: true`). `GET /darkmatter/?intent=onboard&purchase_contract=darkmatter_pro&...` renders `#dm-purchase-panel` immediately for signed-out buyers with seat/cadence controls, commercial disclosures, and `#dm-purchase-signin-btn` (`Continue with GitHub to Checkout ->`), while plain `GET /darkmatter/` keeps `#dm-purchase-panel` hidden with zero automatic OAuth redirect. `GET /pricing/` exposes `#pricing-nav-toggle` / `#pricing-nav-drawer` on mobile viewports, keeps `pricing.html` marked `noindex,nofollow` with canonical `https://decapodlabs.ai/pricing/`, and hands off golden `5 repos x 6 Contributors = $1,500.00 / mo` cleanly to `/darkmatter/`. `cloud-flow.js` and `shared/legacy-handoff.js` accept `desktop`, `web`, `pricing`, `cli`, `admin`, `agent`, and `web_upsell` sources and canonicalize legacy desktop aliases fail-closed.
- **Top-Nav `Pricing` Surface (`trust/index.html`, `decapod.html`, `tbop.html`, `tecr.html`, `teea.html`, `trwa.html`, `tiai.html`, `clack/index.html`, `ltaw/index.html`, `specs/**`):** Exposes `<a class="nav-pricing" href="/pricing/">Pricing</a>` in `nav[aria-label="Site navigation"]` while preserving `index.html`'s `<a class="nav-pricing" href="/#pricing">Pricing</a>`, `Products` dropdown ordering, and zero-script `/specs/**` boundaries.
- **Public Discovery, Asset Hygiene & Static Gate (`assets/swarm-platform-delivery.webp`, `llms.txt`, `docs/cloud-app-publication.md`, `scripts/check-site.ts`, `tests/commercial_convergence_test.ts`, `tests/publication_provenance_test.ts`):** Replaces the internal-codename swarm asset path/labels with `assets/swarm-platform-delivery.webp` and `PLATFORM DELIVERY`, indexes `https://decapodlabs.ai/pricing/` and `https://decapodlabs.ai/trust/#procurement` in `llms.txt`, documents `/pricing/` accurately in `docs/cloud-app-publication.md`, and verifies 16 static documents (`829` local assets, `207` fragment links, `74` sitemap URLs) in `scripts/check-site.ts`, `81/81` Deno tests, and `30/30` Headless Chrome CDP desktop+mobile checks (`1440x900`, `390x844`, `320x568`).

## Darkmatter Pro Commercial Experience Convergence (`cicd_01man1h6xndftdn4`)

- **Purchase-Intent Contract (`cloud-flow.js`, `shared/legacy-handoff.js`, `admin/admin.js`):** `DecapodCloudFlow` exports `parseObserverParam`, `parsePurchaseContractParam`, `parsePurchaseIntent`, and `buildPurchaseHandoffUrl` alongside updated `parseSourceParam` (`desktop`, `web`, `pricing`, `cli`, `admin`, `agent`), `parseSeatParam` (`seats` / `contributors`), `parseBillingParam` (`billing` / `cadence` normalized to `month` | `year`), `parseRepoSearch` (`repo` / `repository`), and `buildDarkmatterHandoffTarget`. `admin/admin.js` hydrates `incomingOnboardingIntent` via `flow.parsePurchaseIntent` and persists it in `sessionStorage` (`decapod:pending-purchase-intent`) across auth redirect, reload, and `checkout=canceled`.
- **Public Purchasing Estimator (`GET /pricing/`, `pricing/index.html`, `pricing.html`, `pricing.js`, `pricing.css`, `sitemap.xml`, `cloud-app-manifest.json`):** `DecapodPurchasingEstimator` exports `calculateEstimate`, `formatEstimateMarkdown`, `formatEstimatePlainText`, `buildCheckoutHandoffUrl`, and `hydrateStateFromSearch`. `/pricing/` is indexable and listed in `sitemap.xml` (`74` URLs); `/pricing.html` serves the same estimator with `noindex,nofollow` canonicalized to `https://decapodlabs.ai/pricing/`. All 83 digests in `cloud-app-manifest.json` are refreshed to match exact SHA-256 bytes.
- **Enterprise Procurement & Trust Brief (`GET /trust/`, `trust/index.html`):** Adds `#procurement` (`#procurement-entity`, `#procurement-terms`, `#procurement-data`, `#procurement-subprocessors`) and `#permission-boundaries` role matrix while preserving all existing contract v1.0.2 metadata, 9 permanent trust invariants, and zero third-party analytics guarantees.
- **Verification Surface:** Verified by untouched `scripts/check-site.ts` (`731` local assets, `185` fragment links, `74` sitemap URLs) and all 16 Deno test suites (`81/81` passing including `tests/commercial_convergence_test.ts`).

## Monumental Hero, Pinned Projection States, `/gate/` Route, Evidence Ladder & Clack-Masked Scheduler (`feat_01mamvybff519p1k`)

- **`GET /` (`index.html`, `styles.css?v=20261224-dm2`, `darkmatter-stage.js?v=20261224-dm2`, `main.js?v=20261224-dm2`):** Exposes `#dmMonumentPlane` (`DARKMATTER BY DECAPOD LABS` / `Darkmatter` / `Know your software.`) with `#dmTitleGravityCanvas` above the unchanged `.dm-hero-inner` conversion panel, `#dmProvenanceBlock[data-projection-state]` (`static_fallback` | `loading` | `verified` | `failed`), `#dmSourceRevLink`, `#dmCopyExportBtn`, `#dmInspectorSourceLink`, and `.dm-first-outcome-rail` inside `#quickstart`.
- **`GET /assets/site-darkmatter-projection.json`:** Updated verbatim `darkmatter/5.2.10` structural projection bundle pinning `DecapodLabs/decapodlabs.github.io` @ `c10d7f7300c16b13001e7f52f51d8574b8b288c6` (`53` components, `38` edges, `sha256:1ed64caf5f5f3768b972c5f096f1b707c76c1d50af187d2e1d28996613df2b3f`) and `DecapodLabs/darkmatter` `v5.2.10` (`39` components, `134` edges). `DecapodDarkmatterStage` exports `computeGravitationalTitleField`, `buildModuleSourceUrl`, and `evaluateProjectionViewState`.
- **`GET /gate/` (`gate/index.html`, `gate/gate-social.png`):** Canonical founder research essay (`https://decapodlabs.ai/gate/`) with article-specific Open Graph/Twitter card (`1200x630` PNG rendered via `scripts/generate-gate-social.py`), JSON-LD `TechArticle`, immutable Omnigent qualification links (`e58e5f38`, `22a4c789`, `#2694`), and discovery integration across `/research/`, `/decapod.html`, `sitemap.xml` (`73` URLs), `llms.txt`, and `Cmd+K`.
- **`GET /research/` (`research/index.html`):** Adds `#evidence-ladder` exposing Tiers A through E (`Released Behavior`, `Internal Dogfood`, `Synthetic Controls`, `Cross-Host Evaluations`, and `Independent Customer Outcomes` honestly omitted until substantiated) plus featured `/gate/` entry.
- **`#dlTalkCalendarDrawer` & `GET /contact/` (`main.js`, `contact/booking.js`, `contact/index.html`):** Preserves `<meta name="decapod-booking-provider">` and `DecapodBookingSurface`, removes visible Google branding chrome, mounts scaled Clack mascot and official `logo-b.png` overlay masks (`.dl-cal-mask-clack`, `.dl-cal-mask-brand`, `.dl-cal-mask-footer`), and supports native backend scheduling via `meta[name="decapod-booking-api"]`.

## Decapod Documentation GitHub Sponsors Surface (`#320`, `feat_01mams9xhnff5sn4`)

- **Builder Exports (`scripts/build-docs.ts`):** Exports `DECAPOD_SPONSOR_URL` (`"https://github.com/sponsors/DecapodLabs"`), `DECAPOD_SPONSOR_BUTTON_SRC` (`"https://github.com/sponsors/DecapodLabs/button"`), `DECAPOD_SPONSOR_CARD_SRC` (`"https://github.com/sponsors/DecapodLabs/card"`), `resolveDecapodSponsorVariant(product: string, slug: string): "card" | "button" | null`, and `renderDecapodSponsor(variant): string`. Advances docs stylesheet query version to `docs/docs.css?v=20261224-docs-sponsors-v1`.
- **Overview & Contributing Card Surface (`GET /docs/decapod/`, `GET /docs/decapod/contributing/`):** Renders `<aside class="docs-sponsor docs-sponsor-card" aria-labelledby="docs-sponsor-heading">` containing one `<iframe class="docs-sponsor-frame docs-sponsor-frame-card" src="https://github.com/sponsors/DecapodLabs/card" title="Sponsor DecapodLabs" height="225" width="600" loading="lazy" referrerpolicy="no-referrer">` plus a plain accessible `<a class="docs-sponsor-fallback-link" href="https://github.com/sponsors/DecapodLabs" target="_blank" rel="noopener noreferrer">` fallback link, with zero button iframe duplication.
- **Reference, Concept, Workflow & Start-Here Button Surface (`GET /docs/decapod/<slug>/` for all other 32 Decapod pages):** Renders `<aside class="docs-sponsor docs-sponsor-bar" aria-label="Sponsor DecapodLabs">` containing one `<iframe class="docs-sponsor-frame docs-sponsor-frame-button" src="https://github.com/sponsors/DecapodLabs/button" title="Sponsor DecapodLabs" height="32" width="114" loading="lazy" referrerpolicy="no-referrer">` paired with the same plain accessible fallback link, with zero card iframe duplication.
- **Commercial & Product Isolation:** `/docs/`, `/docs/memoria/**`, `/docs/darkmatter/**`, `/darkmatter/`, `/pricing`, `/pricing/`, and `/signup/` emit zero GitHub Sponsors iframes; `docs/website-egress-inventory.md` documents the voluntary below-fold iframe destination alongside user frame-blocking controls.

## Portal Brand Bundle `20261224-portal-brand-assurance-1020` & Full-Site Brand Invariant Contract (`code_01mamqywvrwpz8jd`)

- **`GET /cloud-app-manifest.json`:** Pins `version: 1`, `product: "decapod-cloud-web"`, `contract_version: 1`, `asset_release: "20261224-portal-brand-assurance-1020"`, `source_revision: "6a882c8af99269066cbe6f57a402897448c58488"`, `source_clean: true`, and exact SHA-256 digests across all 83 published portal files (now including `assets/logo-b.png` and `assets/icons/darkmatter-mark.webp` matching `assets/brand-provenance.json`).
- **`GET /404.html` & `GET /metrics/`:** Serve official `/assets/logo-b.png` (`420x140`) in header and primary cards with zero `/assets/mascot.png`, zero typeset `DECAPOD LABS` brand spans, zero improvised CSS `.mark`/`.gate-mark` rules, and `img-src 'self'` declared in `/metrics/`'s CSP.
- **`GET /darkmatter/`, `/admin/`, `/cloud/admin/`, `/cloud/`, `/pricing`, `/pricing/`, `/signup/`:** Advance `<meta name="decapod-asset-release" content="20261224-portal-brand-assurance-1020">` and versioned asset URLs coherently, serve official `/assets/icons/darkmatter-mark.webp` in `#admin-brand-link` and handoff headers (plus `/assets/logo-b.png` on legacy handoffs) with zero `/assets/mascot.png` on Darkmatter routes.
- **Verification Surface:** Verified by signed source bundle verification (`83/83` files, `79` text, `4` binary, `source_verified: true`), untouched `scripts/check-site.ts`, all 15 Deno test suites (including tightened `tests/brand_invariant_317_318_test.ts` portal brand assertions and 83-file `tests/publication_provenance_test.ts`), and `decapod validate`.

## Darkmatter by Decapod Labs Spatial Entrance, Projection Bundle & Site-Wide Mobile Drawer Contract (`code_01mamj9yq4qzxwnz`)

- **`GET /assets/site-darkmatter-projection.json`:** Public `decapodlabs.site-darkmatter-projection.v1` JSON payload exported by `darkmatter/5.2.10` (`source_schema: "darkmatter.structural_projection.bundle.v1"`), exposing verified `commit_sha`, `tree_sha`, `overview_content_digest`, `reproduce_command`, `components`, and recorded `edges` for `site` (`DecapodLabs/decapodlabs.github.io`) and `darkmatter` (`DecapodLabs/darkmatter` `v5.2.10`).
- **`GET /darkmatter-stage.js?v=20261224-dm1` (`globalThis.DecapodDarkmatterStage`):** Exposes pure verification and motion helpers (`validateProjectionBundle`, `computeExpansionTransform`, `computeHeaderRevealState`, `classifyModuleColor`), binds `#dmSpatialCanvas`, `#dmHudBar` (`[data-dm-dataset]`, `[data-dm-view]`), `#dmInspector`, `#dmMatrixOverlay`, and `.has-dm-stage > header.nav.is-dm-revealed` on `index.html`.
- **`GET /` (`index.html`), `/products.html`, `/enterprise/`, `/llms.txt`:** Present **Darkmatter by Decapod Labs (Know your software.)** with primary Darkmatter install (`brew install decapodlabs/tap/darkmatter && darkmatter`, direct Apple Silicon release archive link), secondary browser workspace (`https://decapodlabs.ai/darkmatter/`), verbatim single-occurrence `"Decapod gives agents metacognitive autonomy."` hero lead, unified `#features` obsidian three-capability showcase, `#pricing` Darkmatter Local (`$0`) vs Darkmatter Pro (`$50/mo` / `$552/yr` Contributor; `$20/mo` / `$220.80/yr` Observer / Operator), Darkmatter-first `#quickstart` (`#installBrew`, `#installHomebrew`, `#installMemoria`, `#installBinstall`, `#installCargo`, `#installNix`), explicit `#components` map (`Darkmatter`, `Decapod`, `Memoria`, `Amnion`, `Clack`), and standalone `#memoria` below `#components`.
- **Site-Wide Mobile Navigation & Cache-Busted Assets (`styles.css?v=20261224-dm1`, `main.js?v=20261224-dm1`):** Served across all interactive site-owned routes (including `/contact/`), mounting `#dlMobileNavBtn` and `#dlMobileNavDrawer` at `<= 960px` while leaving zero-script `/specs/**`, `scripts/check-site.ts`, and all 81 `cloud-app-manifest.json` portal assets unchanged.
- **Verification Surface:** Verified by untouched `scripts/check-site.ts`, all 15 Deno test suites (`73/73` passing including projection positive/negative controls, cosmic expansion math, header reveal thresholds, component mapping, and zero em-dash/confidentiality gates), and real headless Chrome CDP rendering across `1440x900`, `768x1024`, `390x844`, and `320x568` (`0px` horizontal overflow, `0` JS/console errors).

## Epistemic Disclosure & Release Baseline Copy Contract (`bugs_01makjmv3q6ppv4m`)

- **`GET /films/` & `GET /`:** `#walkthrough` displays `"The demo uses Memoria 0.1.1."` and `5:13` duration consistently across both `films/index.html` and `index.html`; `#announcing-darkmatter` visibly discloses `"Working sample dramatization."` matching JSON-LD; `#live-nine-agents` visibly discloses `"Dec 23, 2026 live engineering session."`.
- **`GET /docs/decapod/` (`scripts/build-docs.ts`, `scripts/decapod-overview.md`):** Renders clean `<title>`, Open Graph/Twitter metadata, and `.docs-sidebar-tagline` (`"Keep coding agents aligned with repo rules and commit-bound proof."`) across all 33 Decapod documentation pages without the glued secondary tagline suffix.
- **`GET /decapod.html`:** Identifies `#security-assurance` as `"Assurance matrix baseline Decapod v0.183.0 (current CLI release: v0.201.0)"` while retaining all `v0.183.0` release links and SHA-256 digests.
- **`GET /enterprise/`:** Frames pre-enrollment evidence honestly as `"Review recorded evaluations and published benchmark protocols"` while leaving all published Darkmatter Pro pricing, zero-em-dash rules, `scripts/check-site.ts`, and `cloud-app-manifest.json` unchanged.

## Brand Provenance Manifest, Re-Rendered Media Assets, Docs Portal & Films Gallery Contracts (`bugs_01makbq3ehgecdzx`)

- **`GET /assets/brand-provenance.json`:** Public machine-readable provenance manifest (`schema_version: "1.0.0"`) cataloging 16 canonical brand assets (`assets/logo-{a,b,c}.png`, `assets/mascot-github-avatar.png`, `assets/mascot.{png,svg}`, and `assets/icons/{decapod,darkmatter-mark,memoria,amnion,clack}.{webp,png}`) with exact git blob SHA-1, SHA-256, pixel dimensions, surface polarity, and usage rules; verified by `tests/brand_invariant_317_318_test.ts`. Removed unreferenced `assets/crab-mark.svg`.
- **Updated Re-Rendered Media Assets (`GET /assets/social-preview.png`, `GET /assets/decapod-poster.png`, `GET /assets/decapod-showcase.mp4`, `GET /assets/decapod-showcase.gif`):** Regenerated directly from provenance-verified `assets/logo-b.png` and `assets/mascot-github-avatar.png` / `assets/mascot.png` via `scripts/generate-social.py` and `scripts/render-showcase.py` (`1200x630` Obsidian social card and `1920x1080` / `6.900s` H.264+AAC showcase film, 15fps animated GIF, and Obsidian closing poster). `media/twelve/edit.py` exposes `build_end_card(width, height, scale)` compositing verified `assets/icons/darkmatter-mark.png` and `assets/logo-b.png`.
- **Unified Docs Portal Surface (`GET /docs/`, `/docs/decapod/`, `/docs/memoria/`, `/docs/darkmatter/`, `docs/docs.css?v=20261224-docs-brand-v2`):** Regenerated 57-page portal (`16` Memoria `v0.2.0`, `33` Decapod `v0.201.0`, `8` Darkmatter `macOS + Web + TUI`) with five-icon `Products` dropdown (including `Amnion`), `For teams`, `Talk to us`, official footer `logo-b.png` lockup, updated brand-compliant mirrored Darkmatter documentation hero banner (`sha256:c9722c6b2daf1200f65466db1bbc3d9a703ba3f2bd71395efbdb520410d61346`), plain-English capability-first hub heading (`"Guides and reference for Decapod Labs tools."`) and Decapod overview/tagline, zero U+2014 em-dashes, and preserved Homebrew-first installation ordering.
- **Editorial Marketing Pages (`GET /`, `/enterprise/`, `/decapod.html`, `/products.html`, `/clack/`, `/research/rollback/brand/`):** Preserve `"Decapod gives agents metacognitive autonomy."` once in `index.html`, `"Know your software."`, and all Darkmatter Pro pricing (`$50/mo`, `$552/yr`, `$20/mo`, `$220.80/yr`); remove undated crates.io download count and uncited 2027 LLM security-spend forecast; lead eyebrows with plain-English capability; align `clack/index.html` header wordmark query string to `?v=20261214-metacog`; and include official footer wordmark on `/research/rollback/brand/`.
- **YouTube Obsidian Cinema Gallery (`GET /films/`):** Preserves permanent anchors `#investor`, `#walkthrough`, `#flagship`, and `#social` alongside `#six-seconds`, `#announcing-darkmatter`, `#intro`, `#skills-wrong-abstraction`, `#infrastructure-short`, `#live-nine-agents`, and `#four-labs-demo`; embeds 10 verified `youtube-nocookie.com/embed/<id>?rel=0&cc_load_policy=1` videos without autoplay or MP4/VTT download links; retains native `<video>` playback with default captions for `#flagship`; carries official header and footer `logo-b.png` wordmarks; and removes six redundant raw files (`films/{investor,walkthrough,social}.{mp4,vtt}`).
- **Verification Surface:** Verified by untouched `scripts/check-site.ts` (`670` local assets, `163` fragments, `72` sitemap URLs), all 15 Deno test suites (`72/72` passing including `tests/brand_invariant_317_318_test.ts`), media stream/frame checks, and visual inspection of regenerated images and headless Chrome screenshots.

## Compact Zero-Scroll Calendar Drawer & `/contact/` Embed Contract (`code_01makbxb5bjb35j4`)

- **Cache-Busted Interactive Assets (`styles.css?v=20261224-cal2`, `main.js?v=20261224-cal2`, `contact/booking.js?v=20261224-cal2`):** Updated across all 21 interactive HTML pages (`index.html`, `products.html`, `decapod.html`, `contact/index.html`, `enterprise/index.html`, `status/index.html`, `assurance/index.html`, `trust/index.html`, `clack/index.html`, `films/index.html`, `research/**`, and all 6 founder essays) while leaving `/specs/**` strictly zero-script at `/styles.css?v=20261214-metacog` and all 81 `cloud-app-manifest.json` portal assets unchanged.
- **In-Place `Talk to us` Dialog (`#dlTalkCalendarDrawer`, `main.js`, `styles.css`):** Exposes `#dlTalkDrawerTitle` (`30-min Founder Call`), uninverted `/assets/founder-alex-raber.webp` avatar, 1-line subtitle (`Governance, 2027 security remediation & Darkmatter Pro`), `.dl-talk-tz`, `.dl-talk-pro-cta` (`https://decapodlabs.ai/darkmatter/`), `.dl-talk-ext` (`https://calendar.app.google/2L9E96tMC2EVGoQR8`), `.dl-talk-close`, and `#dlTalkFrameWrap` running `syncTalkFrameScale()` over the live uncropped Google Appointment Schedule (`?gv=true`).
- **Contact Booking Embed (`GET /contact/#discovery-call`, `contact/booking.js`, `styles.css`):** Preserves `DecapodBookingSurface` (`validateProviderUrl`, `formatSlotInTimezone`, `validateBookingContextInput`, `createSubmissionGuard`, `evaluateBookingSurfaceState`, `initBrowserBookingSurface`) and synchronizes `--dl-cal-scale` via `syncEmbedScale()` inside `#bookingEmbedHost.is-gcal` with zero negative-margin cropping, verified by `scripts/check-site.ts`, all 14 Deno test suites (`68/68` passing), and headless Chrome CDP inspections at `1440x900` and `1280x800`.

## Darkmatter #136 Portal Bundle & Manifest Contract (`20261224-darkmatter-observatory-136`, `fend_01maka8nf9t4yhyv`)

- **`GET /cloud-app-manifest.json`:** Pins `version: 1`, `product: "decapod-cloud-web"`, `contract_version: 1`, `asset_release: "20261224-darkmatter-observatory-136"`, `source_revision: "f9bbfd226f5ce5f2fb31ba065e5ffda3d07f2b7a"`, `source_clean: true`, and exact SHA-256 digests across all 81 published static portal assets.
- **`GET /darkmatter/` (`darkmatter/index.html`) & compatibility aliases (`admin/index.html`, `cloud/admin/index.html`):** Emit `<meta name="decapod-asset-release" content="20261224-darkmatter-observatory-136">` and `<meta name="darkmatter-shared-source" content="8cf166eb6ad750fe2cc0d4c35d70832c3e647131">`, load versioned `/darkmatter/morphogenesis/8cf166eb6ad750fe2cc0d4c35d70832c3e647131/{superstructure,workspace}.css?v=20261224-darkmatter-observatory-136` and `/admin/admin.{css,js}?v=20261224-darkmatter-observatory-136&amp;preview=film-dock`, expose `#control-plane-collaboration-section` (`#control-plane-collaboration-spaces-list`, active plane grants, and live revocation status) inside `#drawer-control-plane`, and preserve Open Graph/Twitter tags, `<meta name="referrer" content="no-referrer">`, zero inline `<script>` tags, and all signed-out `#dm-preview-*` controls.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/8cf166eb6ad750fe2cc0d4c35d70832c3e647131/darkmatter-superstructure-manifest.json`:** Pin `darkmatter_version: "5.0.0"`, `source_commit: "8cf166eb6ad750fe2cc0d4c35d70832c3e647131"`, and exact SHA-256 digests and byte lengths for all 17 allowlisted shared renderer and spatial workspace modules (including `TRAJECTORY_REPLAY_SCHEMA`, `createTrajectoryReplayController`, `mountTrajectoryReplayPanel`, `KNOWLEDGE_INSPECTION_SCHEMA`, and Electric Observatory Blue `workspace.css` / `superstructure.css`).
- **Sibling Versioned Routes & Provenance Gate (`cloud/index.html`, `pricing.html`, `pricing/index.html`, `pricing.js`, `signup/index.html`, `metrics/index.html`, `404.html`, `cloud-flow.js`, `tests/publication_provenance_test.ts`):** Advance all cache-busted asset query strings (`?v=20261224-darkmatter-observatory-136`) and release metadata coherently across the 81-file bundle, verified by `scripts/check-site.ts` and all 14 Deno test suites (`67/67` passing, including `tests/publication_provenance_test.ts` digest, zero-em-dash, and confidentiality checks).

## Obsidian Calendar Concierge, Self-Hosted Founder Portrait & Security Remediation Copy (`cicd_01mak5xns0b1tsf6`)

- **`GET /assets/founder-alex-raber.{webp,jpg}`:** Self-hosted `256x256` founder portrait rendered via `.dl-founder-avatar` across `#dlTalkCalendarDrawer` (`main.js`), `contact/index.html`, `research/index.html`, `decapod.html`, `index.html`, `films/index.html`, and all 6 founder essays (`ltaw/index.html`, `trwa.html`, `teea.html`, `tbop.html`, `tecr.html`, `tiai.html`).
- **Cache-Busted Assets (`styles.css?v=20261223-cal`, `main.js?v=20261223-cal`, `tecr.css?v=20261223-cal`, `contact/booking.js?v=20261223-cal`):** Served across interactive pages while preserving `/specs/**` strictly zero-script with `/styles.css?v=20261214-metacog` and exact SHA-256 `specs/specs.css`.
- **Booking Surfaces (`#dlTalkCalendarDrawer` & `GET /contact/#discovery-call`):** Expose the dark-skinned live Google Calendar embed (`is-gcal` / `is-loaded`) with native founder dossier and direct fallback (`https://calendar.app.google/2L9E96tMC2EVGoQR8`); `/enterprise/` and `#dlTalkCalendarDrawer` articulate coding plus 2027 security research and remediation governance under one commit-bound proof plane.

## Site-Wide Editorial Polish, Cmd+K Command Palette, Reading Filament & Monograph Routes (`docs_01mak30z0atp6mj4`)

- **Cache-Busted Shared Assets (`styles.css?v=20261223-taste`, `main.js?v=20261223-taste`, `tecr.css?v=20261223-taste`, `trust/trust.css?v=20261223-taste`, `clack/clack.css?v=20261223-taste`):** Served across `index.html`, `products.html`, `decapod.html`, `enterprise/index.html`, `contact/index.html`, `status/index.html`, `assurance/index.html`, `clack/index.html`, `trust/index.html`, `films/index.html`, `research/**`, and all 6 founder essays (`ltaw/index.html`, `trwa.html`, `teea.html`, `tbop.html`, `tecr.html`, `tiai.html`). `/specs/**` remains strictly zero-script with `specs/specs.css?v=8546040475515a4353863c50d75046e4ae760f1b49333ee4bb367b112df90a4b` and `/styles.css?v=20261214-metacog`.
- **`Cmd+K` Command Palette (`#dlCmdDialog`, `.dl-cmd-footer-trigger`, `main.js`):** Accessible via `Cmd+K` / `Ctrl+K` anywhere on interactive routes or the footer `Jump · Cmd+K` button; filters and jumps to all products, essays, research studies, docs, `Start Darkmatter Pro ($50/mo)`, and `Book 30-min call (Google Meet)` (opening `#dlTalkCalendarDrawer` in place).
- **Reading Progress Filament (`#dlReadProgress`, `main.js`, `styles.css`):** Passive 1.5px vermilion hairline anchored beneath the sticky header on reading pages (`research`, `rollback`, `trust`, `tecr` essays), hidden under `prefers-reduced-motion: reduce`.
- **Upgraded Research, Rollback & Films Routes (`GET /research/`, `GET /research/rollback/`, `GET /research/rollback/brand/`, `GET /films/`):** Preserve all canonical IDs (`#research`, `#benchmarkSuiteHeading`, `#rollbackStudy`, `#recordedCase`, `#reportsHeading`, `#essaysHeading`, `#company`, `#shareHeading`, `#ink`, `#cards`, `#flagship`, `#investor`, `#social`, `#walkthrough`), direct `download` links, and fixture SHA-256 digests (`tests/rollback_share_test.ts`, `tests/rollback_brand_test.ts`, `tests/site_uplift_311_318_test.ts`) with decorative `01`/`02`/`03`/`04` prefixes removed across public navigation and section headers.

## Unified Five-Product Dropdown, Live Google Calendar Booking & Darkmatter Pro Funnel (`apis_01mak0bjc9985azb`)

- **Shared `Products` Dropdown (`index.html`, `products.html`, `decapod.html`, `clack/index.html`, `enterprise/index.html`, `contact/index.html`, `status/index.html`, `assurance/index.html`, `research/**`):** Exposes all five products in canonical order (`Memoria`, `Darkmatter`, `Decapod`, `Clack`, `Amnion` -> `/docs/darkmatter/amnion-and-tui/`) with `28x28` icons and `styles.css?v=20261223-brand` + `main.js?v=20261223-brand` (zero scripts added to `/specs/`).
- **In-Place `Talk to us` Booking Dialog (`#dlTalkCalendarDrawer`, `main.js`, `GET /contact/`):** Intercepts non-modified primary clicks on `Talk to us` links outside `/contact/` to open `#dlTalkCalendarDrawer` (`role="dialog"`, `aria-modal="true"`, Escape & backdrop dismiss) embedding `https://calendar.google.com/calendar/appointments/schedules/AcZssZ3UB_EkS1OHgkKCKw5lHN1I_A1AJp6u6R6jOw0MPBPFNP1ac2_cFV0bbK32nRgcpTVsj-blyxaK?gv=true` with direct link `https://calendar.app.google/2L9E96tMC2EVGoQR8` and `/contact/#guided-setup` / `https://decapodlabs.ai/darkmatter/` actions; `contact/index.html` binds the same founder-approved schedule via `<meta name="decapod-booking-provider">`.
- **Conversion Funnel Controls (`index.html`, `products.html`, `enterprise/index.html`):** Exposes `.hero-funnel-strip` (`$50/mo per user x repo · Contributor`, `$20/mo Observer`, direct `https://decapodlabs.ai/darkmatter/` link), `.btn-dm-blue` Darkmatter CTAs, Decapod orange `Explore Decapod` CTA, and high-contrast `.dl-btn-primary` buttons on `/enterprise/`.

## Product Icon Assets, Navigation Dropdown Icons & Pricing Row Contract (`code_01majye4kr7dktfw`)

- **`GET /assets/icons/{darkmatter-mark,decapod,clack,memoria,amnion}.{webp,png}` & `/assets/icons/memoria-stage.webp`:** Public self-hosted product icon endpoints served directly from GitHub Pages with `<picture>` WebP-first delivery and PNG fallback (`styles.css?v=20261223-icons`).
- **`GET /products.html`:** Renders `58x58` squircle icons inside `.product-hub-icon-frame` for `#darkmatter`, `#decapod`, `#clack`, and `#memoria-product`, surfaces the `20x20` Amnion monolith icon inside `.dl-amnion-inline`, upgrades `#memoria-product` visual framing to `.product-visual-screen.is-memoria-stage`, and renders `.product-tier-price-pro` with indivisible `.tier-rate` spans (`$50/mo Contributor` and `$20/mo Observer`) preserving all required seat and free-local disclosure strings (`tests/product_walkthrough_205_206_207_test.ts`, `tests/site_uplift_311_318_test.ts`).
- **`GET /`, `GET /decapod.html`, `GET /clack/index.html`:** Surface `28x28` `.nav-product-icon` marks inside `.nav-dropdown-menu` using `<span>`-only wrappers (`.nav-dropdown-copy`) preserving canonical Darkmatter-first ordering and regex hygiene; `/clack/index.html` links `/clack/icon.png?v=20261223-icons` with `.clack-install-icon`.

## Products Gallery, Site-Wide Machined Copy Bars & Kinetic Runtime (`cicd_01majw8808cfewjq`)

- **`GET /products.html` (`styles.css?v=20261223-kinetic`, `main.js?v=20261223-kinetic`):** Exposes `#productsHeroHeading`, `#productsManifoldCanvas`, chapter dock links (`#darkmatter`, `#decapod`, `#clack`, `#memoria-product`), interactive `[data-dl-copybar]` install bars for Darkmatter (`brew install decapodlabs/tap/darkmatter && darkmatter`), Decapod (`Homebrew`, `Cargo binstall`, `Cargo`, `Nix`), and Memoria (`Homebrew`, `Nix`), Clack Siltwick showcase (`/clack/siltwick.webp`), and guided setup finale (`.products-concierge`) while preserving every required free-local and Darkmatter Pro contract disclosure (`tests/product_walkthrough_205_206_207_test.ts`, `tests/site_uplift_311_318_test.ts`).
- **Site-Wide Copy-Bar Attributes (`main.js`, `styles.css`, `index.html`, `status/index.html`, `assurance/index.html`, `decapod.html`):** Standardizes `[data-dl-copybar]`, `[data-dl-copy-tab]` (`data-dl-cmd`, `data-dl-note`), `[data-dl-copy-code]`, `[data-dl-copy-btn]`, and `[data-dl-copy-label]`, while preserving `#quickstart` IDs (`#installHomebrew`..`#installNix`, `#installCommand`, `#copyBtn` `'Copy'`/`'Copied ✓'`/`'Select text'`, `#copyStatus`, `#installSource`) and auto-enhancing `<pre.context-cli-pre>` / `<pre.dl-code-block>` into `.dl-code-chrome` without injecting scripts into zero-script `/specs/` pages.
- **Unified Docs Copy Bars (`docs/docs.css`, `docs/docs.js`):** Retains `.docs-code-block` and `.docs-copy-btn` contracts (`tests/docs_portal_test.ts`) while upgrading all rendered `/docs/` code blocks to machined obsidian styling with inline SVG copy/check icons and `.is-copied` state feedback.

## Public Commercial, Status, Enterprise & Technical Evaluation Routes (`#311`-`#318`)

- **`GET /contact/` & `contact/booking.js` (`DecapodBookingSurface`):** Exposes `#discovery-call`, `#bookingSurface`, `#bookingTimezone`, `#bookingStateNotice`, `#bookingEmbedHost`, `#bookingFallbackPanel`, `#guided-setup`, and `#channels`, plus pure JS API `validateProviderUrl`, `formatSlotInTimezone`, `validateBookingContextInput`, `createSubmissionGuard`, and `evaluateBookingSurfaceState`.
- **`GET /status/` & `status/status.js` (`DecapodStatusSurface`):** Exposes `#statusBanner`, `#statusLabel`, `#statusSummary`, `#statusObservedAt`, `#statusComponentList`, and `#statusRefreshBtn`, plus pure classifier `classifyProbeSet` and live CORS-readback `runLiveStatusCheck` targeting `api.decapodlabs.ai/functions/v1/decapod-onboarding/{healthz,readyz,config}`.
- **`GET /enterprise/`:** Canonical team adoption route with 3-stage adoption diagram, Free Local vs. Darkmatter Pro vs. Bounded Guided Setup comparison table, and direct `Talk to us` / `Open Darkmatter` routes.
- **`GET /research/benchmarks/` & `GET /research/cases/authorization-repair/`:** Reusable technical benchmark and engineering case-study templates backed directly by `/research/rollback/recorded.json` and `/evidence/pi-1758-20261117-01/{controls,created-not-admitted,manifest}.json`.
- **Shared Navigation, Discovery & Docs (`index.html`, `products.html`, `research/index.html`, `sitemap.xml`, `llms.txt`, `scripts/check-site.ts`, `docs/docs.css`, `scripts/build-docs.ts`):** Exposes consistent `For teams`, `Talk to us`, `Benchmarks & Evaluations`, and `System Status` links across 19 checked documents (`72` sitemap URLs).

## Homebrew-first install surfaces (`docs_01majae4s8k30ge8`)

- **`GET /` (`index.html#quickstart`, `main.js?v=20261223-homebrew-first`, `styles.css?v=20261223-homebrew-first`):** Exposes five ordered install controls (`#installHomebrew`, `#installBrew`, `#installBinstall`, `#installCargo`, `#installNix`) with `#installHomebrew` active by default, `#installCommand` initialized to `brew install decapodlabs/tap/decapod && decapod init`, `#installSource` linking `https://github.com/DecapodLabs/homebrew-tap`, and JSON-LD `downloadUrl` pointing to `https://github.com/DecapodLabs/homebrew-tap`.
- **Public product, assurance, discovery, and docs surfaces (`decapod.html`, `products.html`, `assurance/index.html`, `llms.txt`, `README.md`, `scripts/decapod-overview.md`, `docs/decapod/`, `docs/decapod/quickstart/`, `docs/decapod/reference/nix/`, `docs/memoria/installation/`, `docs/memoria/limitations-and-troubleshooting/`, `docs/search-index.json`, `docs/decisions/0005-wordmark-and-install-options.md`):** Present Homebrew first (`brew install decapodlabs/tap/decapod`, `brew install decapodlabs/tap/memoria`, `brew install decapodlabs/tap/darkmatter`) with Cargo and Nix secondary.
- **Verification (`tests/product_walkthrough_205_206_207_test.ts`, `tests/native_runtime_assurance_187_test.ts`, `tests/docs_portal_test.ts`, `scripts/check-site.ts`):** Verify `#installHomebrew` first/default state, exact 5-tab ordering, interactive switching across all five methods, clipboard and fallback selection, Homebrew-before-Cargo ordering in Decapod and Memoria docs, and static asset/link integrity.

## Memoria film links

The public /films/ document keeps four permanent anchors for external links. Each section offers on-demand MP4 playback, a cover and English WebVTT captions. The technical README links to #walkthrough. Native controls work without JavaScript. Only one player runs at a time when scripting is enabled. Source recordings, session records and production archives remain private.

## Snapshot session refresh

Serve the versioned browser assets and `cloud-app-manifest.json` together. The release keeps contract version 1 and the existing routes. Check every generated file against the accepted manifest and compare live resource URLs after the Pages build.

## Decapod book migration

The Decapod guide at /docs/decapod/ exposes 32 routes including /docs/decapod/reference/nix/. The 31 pages from the old sitemap retain their heading fragments, including the custom landing page IDs and repeated hyphens. /docs/decapod/llms.txt lists the unified chapter URLs and search covers the complete chapter prose. Quickstart keeps the installation and handoff fragments. CLI links with #task-tracking resolve alongside #task-tracking-alias-t. The overview edit link points to this site and chapter edits point to Decapod master. tests/docs_portal_test.ts verifies local chapter links and search coverage.

## Context governance at handoff (#264)

The public link /decapod.html#thesisHeading takes a reader from the homepage to the handoff example. Preserve this fragment and distinguish local agent access from shared repository custody and host-specific enforcement.

## Observed-Behavior Memoria Guide Refresh (`GET /docs/memoria/`, `#142`–`#144`, `#288`)

- Rebuilt `docs/memoria/**` and `docs/search-index.json` (53 indexed pages across Memoria 14, Decapod 31, Darkmatter 8) from `DecapodLabs/memoria` `main`, reconciling `docs/memoria/installation/` and `docs/memoria/limitations-and-troubleshooting/` with the live verified `decapodlabs/tap/memoria` Homebrew formula (`brew install decapodlabs/tap/memoria`), `memoria-ai v0.1.0` crates.io package, `v0.1.0` GitHub Release binaries, and live private-template recall proof.

## Unified Product Documentation Portal (`GET /docs/`, `/docs/memoria/`, `/docs/decapod/`, `/docs/darkmatter/`, `#288`)

- **Canonical routes:** `GET /docs/` (Unified Docs Hub), `GET /docs/memoria/` (15 guides consumed from `DecapodLabs/memoria/docs/docs.json`), `GET /docs/decapod/` (33 guides from the book and portal overview, currently rendered at `v0.200.0`), and `GET /docs/darkmatter/` (8 guides + images consumed from `DecapodLabs/darkmatter/docs/docs.json`), totaling 56 indexed pages in `/docs/search-index.json`. Legacy `/decapod/` continues to resolve without breaking existing URLs.
- **Reproducible build pipeline (`scripts/build-docs.ts`, `docs/sources.json`, `.github/workflows/docs-publish.yml`):** Zero-dependency Deno 2.9.8 static generator consuming repository-owned `docs/docs.json` manifests, `Cargo.toml` release versions (`[package]` or `[workspace.package]` via `extractCargoVersion` / `resolveProductBadge`), and Markdown sources from each product repo (`--source <product>=<path>`), rendering accessible Obsidian/Gallery Paper HTML with self-hosted Geist/Geist Mono fonts, product switcher, scoped offline search (`/docs/search-index.json`, `docs/docs.js`), copyable code blocks, conversational dialogue callouts, deep-link heading anchors, mobile menu drawer, and direct Edit-on-GitHub links to the owning repository. `docs-publish.yml` sparse-checks out both `docs` and `Cargo.toml` for Rust repositories (`DecapodLabs/decapod`, `DecapodLabs/memoria`) with `sparse-checkout-cone-mode: false` so every release cut updates rendered badges automatically without manual manifest edits.
- **Verification (`tests/docs_portal_test.ts`, `scripts/check-site.ts`):** Enforces canonical metadata, accessibility baseline, `Cargo.toml` badge overrides and non-Rust `manifest.badge` fallback via injectable `BuildIo`, zero external CDNs/analytics, zero links to `.decapod/managed/specs`, and valid search-index routes.
- **Homepage integration (`index.html`):** Updates the Memoria spotlight `Read the docs` link to `/docs/memoria/`.

## Darkmatter Signed-Out Orientation & Optional `#97` Investigation (`GET /darkmatter/`, `#274`, `propodus@fe311628`)

- **`GET /darkmatter/` (`darkmatter/index.html`, `admin/admin.css`, `admin/admin.js`):** Exposes dismissible `#dm-preview-orientation-bar`, optional read-only `#dm-preview-investigation-popover` (linking `/assets/decapod-two-agents-studio-v2-evidence.json` and `/decapod.html#proof`, with `#dm-preview-investigation-return-btn` and `#dm-preview-investigation-own-btn`), and `#dm-preview-demo-investigate-btn` inside `#dm-preview-demo-popover`, while preserving `#dm-preview-demo-dock`, `#dm-preview-film-dock`, `#admin-auth-gate`, and all 16 live open-source estate snapshots (`darkmatter/preview/*.json`).
- **`GET /cloud-app-manifest.json`:** Pins `asset_release: "20261218-seat-relinquish-735"`, `source_revision: "fe311628b24c1ab2c75a66c8867cb89b680f6796"`, `source_clean: true`, and exact SHA-256 digests across all 81 published files verified by `tests/publication_provenance_test.ts` and `tests/darkmatter_ux_274_test.ts`.

## Memoria Homepage Spotlight & Support Action (`GET /`, `index.html`, `d394c63`)

- **`GET /` (`index.html`, `#memoria-title`):** Renders the Memoria spotlight paragraphs (`"Your second brain, stored in a private Git repo. Save a link in one chat client and find it months later in another."` and `"You just have to remember enough to ask the question."`) above `.hero-actions` containing `Read the docs` (`https://github.com/DecapodLabs/memoria/tree/main/docs`) and `Support Memoria` (`https://buy.stripe.com/9B65kD9ws16ogDxb7483C00`). All existing document IDs, navigation links, stylesheets, and compiled Darkmatter portal assets remain unchanged.

## Portal Bundle `20261218-seat-relinquish-735` (`source_revision: e45151d9`, Darkmatter `747c6223`)

- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261218-seat-relinquish-735"`, `source_revision: "e45151d9ec8c82baed34e3c482d1e3bf099589f3"`, `source_clean: true`, and exact SHA-256 digests for all 81 published files.
- **`GET /darkmatter/` & `/admin/`**: Stamp `<meta name="darkmatter-shared-source" content="747c6223e6e4dc50683e607cdab35f06b02ca713">` and load versioned shared assets from `/darkmatter/morphogenesis/747c6223e6e4dc50683e607cdab35f06b02ca713/`.

## Portal Bundle `20261218-seat-relinquish-735` (`source_revision: 0f65d623`, Darkmatter `354b1be8`)

- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261218-seat-relinquish-735"`, `source_revision: "0f65d623a94c764ae69e59d12a7f2a564ae968f2"`, `source_clean: true`, and exact SHA-256 digests for all 81 published files.
- **`GET /darkmatter/` & `/admin/`**: Stamp `<meta name="darkmatter-shared-source" content="354b1be8a5d84632cf5922c1a49d928961a4da71">` and load versioned shared assets from `/darkmatter/morphogenesis/354b1be8a5d84632cf5922c1a49d928961a4da71/`.

## Commercial Uplift Routes, Pricing & Portal Bundle (`#265`-`#269`)

- **`GET /` (`index.html`)**: Preserves the single visible hero sentence `"Decapod gives agents metacognitive autonomy."`, adds the `Products` dropdown (`Darkmatter`, `Decapod`, `Clack`) and `Pricing` (`/#pricing`) header links, publishes the `#pricing` section with authoritative Darkmatter Pro catalog figures (`$50/mo`, `$552/yr`, `$20/mo`, `$220.80/yr`, `Contributor`, `Observer / Operator`, `Free Local`, `Free guided setup`, and `24-Month Prepaid` 17.2% upfront disclosure), and links `/assurance/` and `/contact/`.
- **`GET /assurance/` (`assurance/index.html`)**: Dedicated qualification and assurance disclosure route carrying the standalone CLI (`v0.183.0`), released embedded Rust API, reference-host limits, host execution boundary, credential separation, and enforcement boundary details linked from `index.html` and `products.html`.
- **`GET /contact/` (`contact/index.html`)**: Dedicated public contact and support route linking verified GitHub Discussions, GitHub Issues, Darkmatter (`/darkmatter/`), and GitHub Security Advisories without unverified emails or calendar links.
- **`GET /cloud-app-manifest.json` & `/darkmatter/` / `/admin/`**: Publishes the 81-file `20261218-seat-relinquish-735` compiled portal bundle (`source_revision: f959d27ca952a8d232e8c055685cdbe8e4c42f48`, `source_clean: true`) unifying `24-Month Prepaid`, `Observer / Operator`, and `#dm-pro-upsell-settings` pricing across `/admin/` and `/darkmatter/`.

## Homepage entry and install controls

The first hero paragraph in `index.html` keeps the published autonomy statement immediately beside its explanation. The hero opens Darkmatter or the local quickstart. Products and Research are available through navigation. The installer keeps its source link beside the four method choices.

## Downloadable rollback experiment graphics

The rollback article offers two accessible tray SVGs, square and wide PNGs, a silent MP4 and a VTT track through its artwork link. The black SVG is for a light surface and the white SVG is for a dark one. All six downloads work without scripts.

## Darkmatter product card

The Darkmatter card in `products.html` describes planned seats per person and repository. The first purchase for each shared repository includes a Contributor who can record work. Additional seats can be Contributors or read-only Observers. The page links to the workspace without initiating billing or connecting a repository.

## Browser release `20261218-darkmatter-consent` Portal & Manifest Contract

- `cloud-app-manifest.json` records `asset_release: "20261218-darkmatter-consent"`, `source_revision: "856964cc99f64d135f3b0a76a1aa3243a309f85d"`, `source_clean: true`, and SHA-256 digests for all 81 published static portal assets.
- `darkmatter/index.html`, `admin/index.html`, and `cloud/admin/index.html` stamp `<meta name="darkmatter-shared-source" content="9f46624cb7897cce2861b28ce92eb7531b240f55">` and load versioned CSS/JS assets from `/darkmatter/morphogenesis/9f46624cb7897cce2861b28ce92eb7531b240f55/`.

## Browser release `20261217-convergence` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261217-convergence">` and `<meta name="darkmatter-shared-source" content="a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa">`, load `/admin/admin.js?v=20261217-convergence&amp;preview=film-dock`, `/admin/darkmatter-repository.js?v=20261217-convergence`, `/admin/darkmatter-git-evidence.js?v=20261217-convergence`, `/admin/darkmatter-cloud-parity.js?v=20261217-convergence`, `/admin/darkmatter-ui.js?v=20261217-convergence`, and `/admin/darkmatter-superstructure-adapter.js?v=20261217-convergence`, while preserving Open Graph/Twitter metadata, `no-referrer`, and zero inline `<script>` tags.
- **Signed-Out Preview Popover & Browser Reader Contracts (`admin/admin.js`, `admin/darkmatter-cloud-parity.js`, `admin/darkmatter-git-evidence.js`, `admin/darkmatter-repository.js`, `admin/darkmatter-superstructure-adapter.js`)**: Expose the `#dm-preview-demo-popover`, `#dm-preview-film-popover`, and `#dm-preview-access-popover` hover/pin/keyboard/touch/disposal lifecycle, separate non-blocking trajectory relations from blocking dependencies, preserve multi-page proof/watermark integrity, and maintain bounded GitHub retrieval and inheritance handling.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261217-convergence"`, `source_revision: "eb22eadd474fb8b591d0fc09301bcccd118ddfca"`, `source_clean: true`, and exact SHA-256 digests across all 81 published files verified by `tests/publication_provenance_test.ts`.

## Browser release `20261217-git-integrity` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261217-git-integrity">` and `<meta name="darkmatter-shared-source" content="a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa">`, load `/admin/admin.js?v=20261217-git-integrity&amp;preview=film-dock`, `/admin/darkmatter-repository.js?v=20261217-git-integrity`, `/admin/darkmatter-git-evidence.js?v=20261217-git-integrity`, and `/admin/darkmatter-superstructure-adapter.js?v=20261217-git-integrity`, while preserving Open Graph/Twitter metadata, `no-referrer`, and zero inline `<script>` tags.
- **`admin/darkmatter-repository.js`, `admin/darkmatter-git-evidence.js`, `admin/darkmatter-superstructure-adapter.js`**: Preserve the existing signed-in repository header and history viewer while exposing additive commit/tree/file/multi-parent-diff/tracked-context/cache-stats/reset reader methods, explicit `partial` (`unseenSubtrees`) coverage reporting, and retryable transient 5xx handling without forcing GitHub re-authorization.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261217-git-integrity"`, `source_revision: "c10c50bc94f7c9312abd9d3ce6df85fd7ef5af00"`, `source_clean: true`, and exact SHA-256 digests across all 81 published files verified by `tests/publication_provenance_test.ts`.

## Reconciled Public Website & `main.js` Verification Contracts (`#246`)

- **Homepage & Products Public Destinations (`index.html`, `products.html`, `decapod.html`, `pricing.html`, `styles.css`):** `<header>` navigation (`/#architecture`, `/#features`, `/products.html`, `https://decapodlabs.ai/docs/`, `https://decapodlabs.ai/darkmatter/`, `https://github.com/DecapodLabs/decapod`), `#quickstart` local install controls (`#installBinstall`, `#installCargo`, `#installNix`, `#installBrew`, `#installCommand`, `#copyBtn`, `#copyStatus`, `#installSource`), `#architecture` runtime/host-boundary disclosures and `.work-examples` recorded Pi repair linking `/decapod.html#proof`, `#two-agents-film` linking `assets/decapod-two-agents-studio-v2-evidence.json`, `products.html` card order (`#darkmatter` -> `#decapod` -> `#clack`), and `pricing.html` `noindex,nofollow` canonical handoff to `https://decapodlabs.ai/darkmatter/`.
- **`main.js` Runtime & `globalThis.DecapodSiteWalkthrough` Helpers:** Offline behavioral coverage for `selectInstall()` across all four local install methods plus `#copyBtn` clipboard and selection fallback, and pure helper verification of `validateSignalEvidence`, `evaluateSignalChoice`, `validateTwelveFramesEvidence` against retained JSON assets (`assets/decapod-two-agents-studio-v2-evidence.json`, `assets/darkmatter-v5.0.0-evidence.json`) plus `validatePublicPricing` and `calculateTeamEstimate` strictly against in-memory synthetic placeholder fixtures while asserting `assets/public-pricing.json` stays absent.

## Repository history publication

The 20261217-repository browser release adds admin/darkmatter-repository.js and admin/darkmatter-git-evidence.js. Both imports use the same release key as the entry page. The signed-in repository header shows the GitHub branch tip. The history view identifies the published architecture separately. Branches, tags and full commit identifiers provide entry points to the tracked .decapod inventory at a selected revision.

## Darkmatter `20261216-darkmatter-ux-pass11` Portal, Role-Aware Control Plane & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261216-darkmatter-ux-pass11">` and `<meta name="darkmatter-shared-source" content="a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa">`, load versioned `/darkmatter/morphogenesis/a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa/{superstructure,workspace}.css?v=20261216-darkmatter-ux-pass11` and `/admin/admin.{css,js}?v=20261216-darkmatter-ux-pass11&amp;preview=film-dock`, expose `#tab-btn-control-plane`, `#drawer-control-plane` (`#control-plane-refresh-btn`, `#control-plane-role-badge`, `#control-plane-aal-badge`, `#control-plane-revocation-epoch`, `#control-plane-domains-list`, `#control-plane-audit-list`), and governance disclosure panels (`#org-finops-iam-broker-panel`, `#org-warroom-scorecards-marketplace-panel`, `#org-pinnacle-governance-panel`), while preserving Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`admin/darkmatter-superstructure-adapter.js` & `admin/admin.js`**: Bind authenticated read/write control-plane operations strictly to `/org-control-plane` and `/agent-effective-config` (`CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA`, `CANONICAL_CONTROL_PLANE_DOMAIN_SCHEMA`, `CANONICAL_CONTROL_PLANE_MUTATION_SCHEMA`, `CANONICAL_CONTROL_PLANE_RECEIPT_SCHEMA`, `CANONICAL_AGENT_EFFECTIVE_CONFIG_SCHEMA`) with client-side plaintext secret rejection/stripping (`containsControlPlanePlaintextSecret`, `stripControlPlaneSecretFields`) and `cache: "no-store"`.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa"`, and exact SHA-256 digests/byte counts for all 17 allowlisted shared renderer and workspace modules including `#drawer-control-plane` (`workspace_shell.js`), `exactDependencyGraph` (`workspace_substrate.js`), exact-revision comparison/Spacetime/Custody inspection (`workspace_planar.js`, `workspace_mesh3d.js`, `preview_adapter.js`), and `workspace.css`.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261216-darkmatter-ux-pass11"`, `source_revision: "2581cf0c9e281f3a6f850b1f9424d1e21c6ebc21"`, `source_clean: true`, and exact SHA-256 digests across all 79 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261215-darkmatter-ux-pass9` Portal, Multi-Repo Demo & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261215-darkmatter-ux-pass9">` and `<meta name="darkmatter-shared-source" content="4e6f58d80071bb91003220ba7074de68556387eb">`, land signed-out preview on `All` (Galaxy Constellation) + `Mesh`, expose `#dm-preview-demo-dock` / `#dm-preview-demo-popover` beneath Play + Sign in with direct GitHub sign-in and local install triggers, and preserve Open Graph/Twitter metadata, `no-referrer`, and zero inline `<script>` tags.
- **`GET /darkmatter/preview/*.json` (16 SHA-256-Pinned Open-Source Snapshots)**: Serves 16 curated open-source releases across 10 orgs including 3-repo galaxies for `uber-go` (`ratelimit`, `zap`, `fx`), `hashicorp` (`raft`, `hcl`, `terraform`), and `kubernetes` (`kubernetes`, `apimachinery`, `client-go`), fetched lazily with `credentials: "omit"` and SHA-256 verification.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261215-darkmatter-ux-pass9"`, `source_revision: "8d3e8ffbb7c570feb2626a830371f3dd51cef93b"`, `source_clean: true`, and exact SHA-256 digests across all 79 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

Settings shows repository role, available seats and purchase terms from the hosted Darkmatter service. Pending payment leaves the current access state in place.

## Darkmatter `20261215-darkmatter-ux-pass8` Portal, Showcase & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261215-darkmatter-ux-pass8">` and `<meta name="darkmatter-shared-source" content="4e6f58d80071bb91003220ba7074de68556387eb">`, load versioned `/darkmatter/morphogenesis/4e6f58d80071bb91003220ba7074de68556387eb/{superstructure,workspace}.css?v=20261215-darkmatter-ux-pass8` and `/admin/admin.css?v=20261215-darkmatter-ux-pass8&amp;preview=film-dock`, unify encircled rotating `×` close controls across `.settings-close-btn`, `#dm-onboard-close-btn`, `#admin-exp-close-btn`, and `.dm-preview-film-bar button`, and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/preview/*.json` (10 SHA-256-Pinned Open-Source Snapshots)**: Serves `ratelimit-v0.3.1.json` (default boot) plus 9 lazily fetched snapshots (`httprouter-v1.3.0.json`, `express-4.21.2.json`, `raft-v1.7.1.json`, `fastapi-0.115.6.json`, `axum-v0.7.9.json`, `redis-7.4.2.json`, `prometheus-v3.1.0.json`, `go-1.23.4.json`, `kubernetes-v1.32.0.json`), exposed via `fetchRepositories()` and `fetchEcosystem()` in `admin/darkmatter-superstructure-adapter.js` with `credentials: "omit"` and SHA-256 verification.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/4e6f58d80071bb91003220ba7074de68556387eb/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "4e6f58d80071bb91003220ba7074de68556387eb"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including Pass 7 view layers (`#popover-view-layers`) and Pass 8 camera presets (`#camera-preset-pill`), label presence (`Full | Compact | Hover | Off`), explorable lens-bar popover (`#popover-lens-explorer`), and unified rotating close buttons.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261215-darkmatter-ux-pass8"`, `source_revision: "b45797ac7683767e775ba87260e5c575c265de5a"`, `source_clean: true`, and exact SHA-256 digests across all 73 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Open Specifications & Schema Public Routes (`#235`)

- **`GET /specs/` (`specs/index.html`)**: Canonical Open Specifications Hub (`https://decapodlabs.ai/specs/`, `CollectionPage` JSON-LD) linking all three deep-dive specifications, five non-negotiable kernel invariants, the Shipped Today vs. Horizon 1-4 maturity table, and the Draft 2020-12 JSON Schema registry.
- **`GET /specs/extension-sdk/` (`specs/extension-sdk/index.html`)**: Canonical Universal Extension SDK & Target Infrastructure Specification (`https://decapodlabs.ai/specs/extension-sdk/`, `TechArticle` JSON-LD) covering `decapod.extension-manifest.v1`, `decapod.infra.provider.v1`, `wasm32-wasip2` and `decapod.plugin.rpc.v1` carriers, default-deny egress, `decapod.secret.ref.v1` ephemeral leases, `decapod.infra.graph.v1`, tri-mode delivery governance, deterministic `ObservationCoverage` receipts, and `decapod ext verify`.
- **`GET /specs/causal-inquisition/` (`specs/causal-inquisition/index.html`)**: Canonical Causal Inquisition & Commit-Throughline Specification (`https://decapodlabs.ai/specs/causal-inquisition/`, `TechArticle` JSON-LD) covering dual SHA-1/SHA-256 `(repo_id, commit_sha, hash_alg, branch, tag)` identity, 22-entity 6-stratum `decapod.causal-graph.v1`, the 5 native zero-write Inquisitions (`impact`, `coverage`, `root_cause`, `delivery_chain`, `handoff`), zero-fabrication abstention semantics, `decapod.intent.intake.v1`, and `decapod.federation.group.v1`.
- **`GET /specs/crypto-agility/` (`specs/crypto-agility/index.html`)**: Canonical Post-Quantum Crypto-Agility, CBOM & Merkle Compliance Packs Specification (`https://decapodlabs.ai/specs/crypto-agility/`, `TechArticle` JSON-LD) covering `decapod.crypto-agility.v1`, NIST FIPS 203/204/205 hybrid custody, dual Git hash anchors, `decapod.cbom.v1`, and offline-verifiable `decapod.compliance_pack.v1`.
- **`GET /specs/specs.css?v=32dd863ab662e752ff85199127215c7991d12e14ea69b231ba1632ac16c62002` & `GET /specs/schemas/*.schema.json`**: SHA-256-versioned static stylesheet and five machine-readable Draft 2020-12 JSON Schemas.
- **Discovery & Hub Continuity (`sitemap.xml`, `llms.txt`, `index.html`, `decapod.html`, `products.html`, `trust/index.html`)**: All four canonical `/specs/` URLs are registered in `sitemap.xml` (`lastmod: 2026-12-15`) and `llms.txt` (alongside all five schema URLs) and linked from site footers and `decapod.html` while keeping `docs/index.html` (`noindex,follow` -> `/decapod/`) and all 64 `cloud-app-manifest.json` assets unchanged.

## Darkmatter `20261215-darkmatter-ux-pass6` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261215-darkmatter-ux-pass6">` and `<meta name="darkmatter-shared-source" content="d6bf7433d51476fb77bf27fcb1c231de5927cd90">`, load versioned `/darkmatter/morphogenesis/d6bf7433d51476fb77bf27fcb1c231de5927cd90/{superstructure,workspace}.css?v=20261215-darkmatter-ux-pass6` and `/admin/admin.css?v=20261215-darkmatter-ux-pass6&amp;preview=film-dock`, expose `#admin-repo-search-wrap` / `#admin-repo-filter-input` for organizations with `> 6` repos, hide floating preview pills beneath active Darkmatter modals, and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/d6bf7433d51476fb77bf27fcb1c231de5927cd90/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "d6bf7433d51476fb77bf27fcb1c231de5927cd90"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including bottom-right View Guide (`i`) + sonar update beacon, module-to-module mesh ribbons, clickable HUD labels & plain-English tags, 60 FPS hover spotlighting, 4-tile KPI Inspector, and syntax-highlighted Source reader.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261215-darkmatter-ux-pass6"`, `source_revision: "c8c95b5bf3e7587a4817e7326d63873335051282"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261215-darkmatter-ux-pass5` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261215-darkmatter-ux-pass5">` and `<meta name="darkmatter-shared-source" content="1232b116ef8775da7e54714dba4c776fb4dc66c3">`, load versioned `/darkmatter/morphogenesis/1232b116ef8775da7e54714dba4c776fb4dc66c3/{superstructure,workspace}.css?v=20261215-darkmatter-ux-pass5` and `/admin/admin.css?v=20261215-darkmatter-ux-pass5&amp;preview=film-dock`, add cohesive specular glass highlights and motion micro-interactions (gated under `prefers-reduced-motion: reduce`), and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/1232b116ef8775da7e54714dba4c776fb4dc66c3/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "1232b116ef8775da7e54714dba4c776fb4dc66c3"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including volumetric additive optical glow shaders, spiral galaxies & dual-gimbal beacons, 3D cutaway Metrics plinth, milled glass Matrix DSM, interactive Spacetime scrubber, Custody vault astrolabe, beveled Mesh monoliths, real fallback coupling totals, and untruncated single-line HUD pills.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261215-darkmatter-ux-pass5"`, `source_revision: "791d2965c35910a09072898d1b3ddd4ddfc26d98"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-ux-pass4` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-ux-pass4">` and `<meta name="darkmatter-shared-source" content="303d14758f21edd2dcd86305f51d799211c82240">`, load versioned `/darkmatter/morphogenesis/303d14758f21edd2dcd86305f51d799211c82240/{superstructure,workspace}.css?v=20261214-darkmatter-ux-pass4`, expose top-right `.settings-close-btn#admin-back-to-darkmatter-btn` (`✕`, dropping `← Back to Darkmatter`), expose the `Audit` tab (`#tab-btn-audit`, `#tab-panel-audit`, `#admin-audit-revoked-approvals-list`, `#admin-audit-revoked-admins-list`) with deduplicated active Access and explicit unused-seat labels, and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/303d14758f21edd2dcd86305f51d799211c82240/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "303d14758f21edd2dcd86305f51d799211c82240"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including 360°-rotatable 3D spatial mutations for `Metrics`, `Matrix`, `Spacetime`, and `Custody` (`workspace_mesh3d.js`, `workspace_shell.js`, `workspace_substrate.js`, `workspace.css`) and spherical orbital beacons (`addOrbitalBeacon`).
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-ux-pass4"`, `source_revision: "82007fa16eea78c241b74b581bd44e07c0b23d1f"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-ux-pass3` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-ux-pass3">` and `<meta name="darkmatter-shared-source" content="8b311c22dc2876d937d279cbd92cc1daef722d16">`, load versioned `/darkmatter/morphogenesis/8b311c22dc2876d937d279cbd92cc1daef722d16/{superstructure,workspace}.css?v=20261214-darkmatter-ux-pass3`, pair `#dm-preview-film-dock` and `#admin-auth-gate` at top-center with hover-to-thumbnail video (`rel=0`, zero autoplay), normalize `.dm-snippet-box` copy snippets across Install and Settings, embed Settings add-org/repo/user workflows inline in `#admin-settings-subview-host`, and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/8b311c22dc2876d937d279cbd92cc1daef722d16/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "8b311c22dc2876d937d279cbd92cc1daef722d16"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including 500-repo Galaxy Constellation + Isolator (`workspace_mesh3d.js`, `workspace_substrate.js`), synchronous WebGL2 resize repaint (`workspace_mesh3d.js`), icon-only top-right toolbar + right-aligned Outline + hardened `hasOpenHostModal()` shortcuts (`workspace_shell.js`), and bidirectional theme sync (`superstructure_controller.js`).
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-ux-pass3"`, `source_revision: "eaa714d918e7ed49ef5fab2a29c449b17c0f9f9c"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-ux-pass2` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-ux-pass2">` and `<meta name="darkmatter-shared-source" content="ba255ec5edc39a167e94035bf3df4e3a8cafdce0">`, load versioned `/darkmatter/morphogenesis/ba255ec5edc39a167e94035bf3df4e3a8cafdce0/{superstructure,workspace}.css?v=20261214-darkmatter-ux-pass2`, keep `#admin-repo-detail-capacity` and `#admin-assign-seat-role` inside Repositories and `#admin-limits-disclosure` inline inside Billing & Usage, support z-ordered `Escape`/backdrop dismissal, and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/ba255ec5edc39a167e94035bf3df4e3a8cafdce0/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "ba255ec5edc39a167e94035bf3df4e3a8cafdce0"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including single-engine WebGL2 isolation (`superstructure_controller.js`), beveled geometry and uniform `uVeilClear` hover veil (`workspace_mesh3d.js`), Spotlight quick-jump and `hasOpenHostModal()` keyboard isolation (`workspace_shell.js`), and cached Field raster rendering (`workspace_planar.js`).
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-ux-pass2"`, `source_revision: "cb58dcab564bd5546c8296be474fe74fb0901708"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-source-auth-fix` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-source-auth-fix">` and `<meta name="darkmatter-shared-source" content="5f34c03101c571db3ca97d9f59b79dd382b17fdd">`, load versioned `/darkmatter/morphogenesis/5f34c03101c571db3ca97d9f59b79dd382b17fdd/{superstructure,workspace}.css?v=20261214-darkmatter-source-auth-fix`, expose Settings drawer organization switcher (`#admin-drawer-org-switcher`, `#admin-drawer-org-select`) and Billing capacity/overage planning (`#admin-capacity-plan-box`, `#admin-capacity-scale-btn`, `#admin-open-thresholds-btn`), and preserve Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/5f34c03101c571db3ca97d9f59b79dd382b17fdd/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "5f34c03101c571db3ca97d9f59b79dd382b17fdd"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including restrained host Settings menu (`#btn-host-menu` / `#popover-host-menu`), closed hover-transparent 3D Mesh manifolds (`workspace_mesh3d.js`), and quieted spatial chrome (`workspace_shell.js`, `workspace.css`).
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-source-auth-fix"`, `source_revision: "e45646eb796779a6514a406f555533c811e6eb9e"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-source-spacetime-custody` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-source-spacetime-custody">` and `<meta name="darkmatter-shared-source" content="75bb47184ecd931ba80e64f1620ef4b070492537">`, load versioned `/darkmatter/morphogenesis/75bb47184ecd931ba80e64f1620ef4b070492537/{superstructure,workspace}.css?v=20261214-darkmatter-source-spacetime-custody`, and preserve all Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/75bb47184ecd931ba80e64f1620ef4b070492537/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "75bb47184ecd931ba80e64f1620ef4b070492537"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-source-spacetime-custody"`, `source_revision: "518a3ca974a225bced3ebc32a4a7f15962af705d"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `20261214-darkmatter-webgl2-cloud-todos` Portal & Manifest Contract

- **`GET /darkmatter/` (`darkmatter/index.html`) & legacy aliases (`admin/index.html`, `cloud/admin/index.html`)**: Serve `<meta name="decapod-asset-release" content="20261214-darkmatter-webgl2-cloud-todos">` and `<meta name="darkmatter-shared-source" content="6662c1825f61ebbd07d07966bc58c9112a16b830">`, load versioned `/darkmatter/morphogenesis/6662c1825f61ebbd07d07966bc58c9112a16b830/{superstructure,workspace}.css?v=20261214-darkmatter-webgl2-cloud-todos`, expose `#admin-renewal-inventory` (`#admin-renewal-heading`, `#admin-renewal-status`, `#admin-renewal-items`), and preserve all Open Graph/Twitter metadata before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, `<meta name="referrer" content="no-referrer">`, and zero inline `<script>` tags.
- **`GET /darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` & `/darkmatter/morphogenesis/6662c1825f61ebbd07d07966bc58c9112a16b830/darkmatter-superstructure-manifest.json`**: Pin `darkmatter_version: "5.0.0"`, `source_commit: "6662c1825f61ebbd07d07966bc58c9112a16b830"`, and SHA-256 digests/byte counts for all 17 shared renderer and workspace files including WebGL2 fallback (`workspace_mesh3d.js`) and Amnion handoff (`workspace_amnion.js`, `workspace_shell.js`).
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261214-darkmatter-webgl2-cloud-todos"`, `source_revision: "75f4e8083dce4bbea4f7a5db2caa32c303650088"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts` and `verify-cloud-web-publication.mjs`.

## Darkmatter `/darkmatter/` discovery metadata & manifest contract (`20261213-darkmatter-seo-discovery`, #201, #141)

- **`GET /darkmatter/` (`darkmatter/index.html`)**: Serves `<meta name="decapod-asset-release" content="20261213-darkmatter-seo-discovery">` and dedicated Open Graph + Twitter Card metadata (`https://decapodlabs.ai/assets/darkmatter-v5.0.0-whole-system.webp`) before `<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">`, preserving `<meta name="referrer" content="no-referrer">`, the signed-out `ratelimit-v0.3.1` preview, and zero inline scripts.
- **`GET /cloud-app-manifest.json`**: Pins `asset_release: "20261213-darkmatter-seo-discovery"`, `source_revision: "e12a190d45b723ca5fa94c1e8a2c15c4b830611b"`, `source_clean: true`, and exact SHA-256 digests across all 64 files verified by `tests/publication_provenance_test.ts`.

## Darkmatter sign-in and team plans

All first-party entry points continue to route to /darkmatter/. Preserve the legacy /cloud/ compatibility paths, #cloud anchor and machine-readable product ID. The visible team plan and account flow use Darkmatter.

## Darkmatter on YouTube

The Watch Darkmatter hero link targets #darkmatter-film. The native YouTube iframe and the first VideoObject identify W18x8oClXEk. Keep all controls inside the player with no extra copy underneath. The other two films retain the local shared player.

## Darkmatter v5 workspace entry

The logo opens the v5 repository chooser in the current stage. Sign-in opens a compact panel that dismisses on Escape or an outside click. The trigger yields to the contextual inspector and workspace drawers. The upper-left film control opens the public YouTube film on deliberate activation.

`/darkmatter/` publishes the generated v5 Cloud portal and its source-free sample workspace. The public bundle manifest binds the generated files to the upstream source revision. Its shared frontend manifest records the 17 canonical renderer and workspace files that Desktop and Cloud use. Compact access controls keep GitHub, Desktop installation, Docs, Trust, and the upstream example beside the full-height stage. The public v5 forms release uses the same recorded-layer geometry and accessible tree as the shared workspace. The canonical signed-out preview opens the pinned MIT-licensed uber-go/ratelimit v0.3.1 source through one audited public data asset. Authenticated hosted workspaces retain the source-free boundary. Both modes load the v5 spatial renderer and all nested imports through the shared source revision path. The 64-file portal bundle includes 18 matching compatibility paths for the shared files and their manifest.

## Native Runtime, Assurance Matrix & Readback Public Interfaces (`#187`)

- **`GET /` (`index.html`, `styles.css?v=20261210-native-assurance-187`)**: Preserves all existing document IDs, Darkmatter navigation link, install tabs, and `#cloud` offerings while linking `#architecture` directly to `/decapod.html#native-runtime-matrix` and `/decapod.html#security-assurance`.
- **`GET /decapod.html`**: Adds public anchors `#native-runtime-matrix` (`#nativeRuntimeMatrixHeading`) and `#storage-and-readback` (`#storageReadbackHeading`) inside `#proof` alongside updated `#security-assurance` (`Decapod v0.183.0` and `Dactyl v0.26.0` archive/doc links plus historical `v0.173.0`/`v0.23.0` digests) and Study F (`accountable-agentic-execution#20`/`#22`) status in `#accountable-agentic-execution`, preserving every existing anchor and leaving `#evolving-context` boundary space unobstructed.
- **`GET /trust/` (`trust/index.html`) & `GET /proof.html`**: Sync `trust-and-egress-inventory.md` and `security-assurance-matrix.md` references to `DecapodLabs/decapod@v0.183.0` while preserving Trust Contract `v1.0.2` (`2026-12-03`) invariants and `/decapod.html#proof` redirect continuity.
- **`GET /llms.txt`**: Mirrors the `v0.183.0` standalone CLI/RPC vs. released Rust library API vs. Pincher `v0.3.1` reference-host separation, indexes `https://decapodlabs.ai/decapod.html#native-runtime-matrix`, links `v0.183.0` security/egress docs, documents Study F measurement non-equivalences, and records physical storage vs. provisional release-pinned 36-table logical inventory vs. non-authoritative `decapod observe *` readback.

## Cross-Task Evolving Context Public Surfaces (`#132`)

- **`GET /decapod.html#evolving-context` (`decapod.html`, `styles.css?v=20261210-evolving-context`)**: Preserves all existing product anchors (`#thesis`, `#proof`, `#proofs`, `#causal-story`, `#evaluation-method`, `#case-study`, `#recorded-run`, `#stale-probes`, `#security-assurance`, `#assurance`, `#research`, `#accountable-agentic-execution`, `#tecr`, `#writings`), adds jump-nav pill `<a class="decapod-jump-pill" href="#evolving-context">03 · Evolving Context</a>` (renumbering `#research` to `04 · Research & Essays`), and publishes `#evolving-context`, `#evolving-context-example`, `#evolving-context-boundaries`, `#evolving-context-authority`, and `#evolving-context-scope` with documented `Decapod v0.183.0` CLI/RPC commands (`decapod data knowledge add|search|show`, `decapod data federation`, `decapod decide`, `decapod obligation`, `decapod infer orientation`, `decapod observe context-provenance`, `decapod validate`), explicit status badges (`local verified`, `not demonstrated`, `planned`), and canonical release/documentation links.
- **`GET /llms.txt`**: Indexes `[Cross-task evolving context](https://decapodlabs.ai/decapod.html#evolving-context)` and `[Logical engineering-state contract (v0.183.0)](https://github.com/DecapodLabs/decapod/blob/v0.183.0/docs/datastore-v2/logical_contract_v1.json)` with accurate `local verified` vs. `not demonstrated` / `planned` hosted Cloud qualification boundaries.

## Darkmatter v4.0.0 Publication Interfaces (`20261208-darkmatter-v40`, `propodus@6680f3a6`)

- **`GET /darkmatter/` (`darkmatter/index.html`), `GET /admin/` (`admin/index.html`), `GET /cloud/admin/` (`cloud/admin/index.html`)**: Byte-identical Darkmatter `4.0.0` Cloud entry loading `/admin/darkmatter-ui.css?v=20261208-darkmatter-v40` and `/admin/darkmatter-ui.js?v=20261208-darkmatter-v40` (`const VERSION = '4.0.0'`, classic frozen UMD `window.Darkmatter` exposing `mount`, `VERSION`, `normalizeSnapshot`, `classifyRepoPosture`). Preserves unified Sign-in and Sign-up + Pay onboarding, local vs paid setup pane, `/darkmatter/` PKCE callback return via `/admin/`, Cloud Horizon fan-out (`__horizon__`), zero-seat selector guards, and suppressed local-only controls.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261208-darkmatter-v40"`, `source_revision: "6680f3a6053dbaa51a8911674d55a7ebea6593bf"`, `source_clean: true`, and exact SHA-256 digests for all 24 published files verified by `tests/publication_provenance_test.ts`.
- **`GET /signup/`, `GET /cloud/`, `GET /pricing/`, `GET /pricing.html`, `GET /metrics/`, `GET /404.html`**: Stamp `<meta name="decapod-asset-release" content="20261208-darkmatter-v40">` and matching `?v=20261208-darkmatter-v40` asset query strings (with digest-pinned `/metrics/` assets).

## `/darkmatter/` Local vs Paid Cloud Onboarding Bundle (`20261205-darkmatter-v32`, `propodus@1a389964`, `#186`)

- **`GET /darkmatter/` (`darkmatter/index.html`), `GET /admin/` (`admin/index.html`), `GET /cloud/admin/` (`cloud/admin/index.html`)**: Updated from clean merged Propodus `1a389964dcfd4d621933ed3769cbd092f2313d66` (`#526`) via `portal/build-cloud-web.mjs`. Presents `#admin-auth-setup-pane` cleanly beneath sign-in (`560px` desktop shell) separating **Run it locally (free, account-free)** (`brew install decapodlabs/tap/darkmatter && darkmatter` on Apple Silicon + copyable `initialize decapod in ~/path/to/project` prompt for `⌘J` or any coding agent, noting external CLIs need `decapod` on `PATH`) from **Paid Cloud Setup** (`1) Sign up`, `2) Add repos & users`, `3) Initialize Decapod & connect to Cloud`), while preserving atomic hide-on-auth and zero inline scripts/third-party requests.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261205-darkmatter-v32"`, `source_revision: "1a389964dcfd4d621933ed3769cbd092f2313d66"`, `source_clean: true`, and exact SHA-256 digests for all 24 files.
- **Commercial Confidentiality & Renderer Locator Gate (`tests/publication_provenance_test.ts`)**: Preserves strict rejection of private repository locators (`<org>/darkmatter`) while explicitly allowing the official public Homebrew tap formula `decapodlabs/tap/darkmatter` alongside `https://decapodlabs.ai/darkmatter`.

## Top-Navigation `Darkmatter` Pill Link (`code_01m94ts23gwhjgxj`)

- **Site-wide `.nav-pricing` button (`index.html`, `decapod.html`, `products.html`, `clack/index.html`, `tbop.html`, `tecr.html`, `teea.html`, `trwa.html`, `trust/index.html`)**: Renders `<a class="nav-pricing" href="https://decapodlabs.ai/darkmatter/">Darkmatter</a>` across every marketing, documentation, essay, Clack, and Trust & Privacy page without altering `/cloud/`, `/pricing`, or any `cloud-app-manifest.json` pinned Cloud Web bundle asset.

## Darkmatter v3.2.0 & `/darkmatter/` Interfaces (`20261205-darkmatter-v32`, `propodus@3712fab7`)

- **`GET /darkmatter/` (`darkmatter/index.html`), `GET /admin/` (`admin/index.html`), `GET /cloud/admin/` (`cloud/admin/index.html`)**: Byte-identical Darkmatter `3.2.0` Cloud entry loading `/admin/darkmatter-ui.css?v=20261205-darkmatter-v32` and `/admin/darkmatter-ui.js?v=20261205-darkmatter-v32`, presenting both `Continue with GitHub` sign-in (`#admin-auth-github`) and `Sign up & connect repositories ->` (`#admin-auth-signup-btn` -> `/signup/`) on the unauthenticated gate, with PKCE callback handoff through `/admin/` straight back into `/darkmatter/`.
- **`GET /signup/`, `GET /cloud/`, `GET /pricing/`, `GET /pricing.html`, `GET /404.html`**: Pin `<meta name="decapod-asset-release" content="20261205-darkmatter-v32">`, link to `/darkmatter/index.html`, and route completed signup/payment and signed-in Cloud sessions directly to `/darkmatter/`.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261205-darkmatter-v32"`, `source_revision: "3712fab74e83602e8fe491449b0f5bfcac2fca2c"`, `source_clean: true`, and exact SHA-256 digests for all 24 files.

## Homepage Architecture & Agent Index Surfaces (`#153`)

- **`GET /` (`index.html`, `styles.css?v=20261205-architecture-153`)**: Preserves all existing document IDs (`#quickstart`, `#install`, `#film`, `#two-agents-film`, `#architecture`, `#kernel`, `#flowHeading`, `#features`, `#capabilities`, `#swarms`, `#cloud`) and adds `#archModesHeading` inside `#architecture` with semantic heading progression (`h2` -> `h3` -> `h4`), accessible `aria-label` topology descriptions, zero third-party scripts, and responsive breakpoints (`<= 960px` single-column grids, `<= 540px` vertical topology stack).
- **`GET /llms.txt`**: Summarizes the post-dispatch coordination boundary, current standalone executable vs. proposed native runtime embedding architecture (`#1556`, `#2205`, `#65305`), zero model-provider OAuth token requirement for local governance, and honest enforcement boundaries consistent with `index.html#architecture`.

## Darkmatter v3.1 Manifold Normalization Interfaces (`20261204-cloud-entry-scope`, `propodus@9044f2d2`)

- **`GET /cloud/admin/` & `GET /admin/` (`admin/admin.js`)**: `normalizeCloudManifoldPayload` delegates to `normalizeCloudManifoldPayloadPure` to adapt `manifold.overview.v1` and `manifold.revision_delta.v1` responses from `POST /repo-structural-projection`, preserving active components, full 40-character revision SHAs, delta status/metadata, short-SHA scrubbing, and `spec_citations`/`exported_contracts` lineage forwarding.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-cloud-entry-scope"`, `source_revision: "9044f2d2f322468eee9271a75f79d8492b5b4fcb"`, `source_clean: true`, and exact SHA-256 digests for all 23 files (including updated `admin/admin.js` digest `ad157f4981d3...`).

## Darkmatter v3.1 System Manifold Interfaces (`20261204-cloud-entry-scope`, `propodus@933412bd`)

- **`GET /cloud/admin/` & `GET /admin/` (`admin/admin.js`, `admin/darkmatter-ui.js`, `admin/darkmatter-ui.css`)**: Exposes the Darkmatter v3.1 `System Manifold` view (`renderManifoldLens`, `renderManifoldAssemblyView`, `renderManifoldComponentInspectorBody`, `renderManifoldCollisionInspectorBody`) fed by `fetchManifold`, `fetchManifoldLineage`, and `normalizeCloudManifoldPayload` calling `POST /repo-structural-projection` with `cache: "no-store"` under authenticated GitHub PKCE sessions.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-cloud-entry-scope"`, `source_revision: "933412bdbd23dd095697f94a6e41e1531a4ab983"`, `source_clean: true`, and exact SHA-256 digests for all 23 files (including updated `admin/admin.js`, `admin/darkmatter-ui.css`, and `admin/darkmatter-ui.js`).

## Admin Freshness Honesty & Scheduled Operational Verification Interfaces (`20261204-cloud-entry-scope`, `propodus@119d2270`)

- **`GET /cloud/admin/` & `GET /admin/` (`admin/admin.js`)**: Consumes server-supplied `reconciled_at`, `measurement_age_seconds`, `freshness`, and `measurement_coverage` (`repositories_funded`, `repositories_reconciled`) via `formatMeasurementAge`, `isUsageSnapshotIncomplete`, `isUsageSnapshotStale`, and `deriveUsageObservation` to surface `unmeasured`, `partial_coverage`, and `stale` usage states transparently.
- **`GET /metrics/` (`metrics/index.html`, `metrics/metrics.js`)**: Renders the Scheduled Operational Verification panel displaying `schedule_status`, `missed_executions`, `runs_last_24h`, `failed_runs_last_24h`, `usage_reconciliation_freshness`, `billing_reconciliation` lag/gate/drift, recent run table, and recovery commands with SHA-256 cache-busted `metrics.js?v=a7697f0c...`.
- **`GET /signup/` (`signup/signup.js`)**: Reads `accountSnapshot.project_details` with fallback to `accountSnapshot.projects` for CLI/API response compatibility.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-cloud-entry-scope"`, `source_revision: "119d22701d63991f1223dccc76e05d78542971ff"`, `source_clean: true`, and exact SHA-256 digests for all 23 files.

## Darkmatter v2.1 Console & Operations Hub Interfaces (`20261204-darkmatter-v2-console`, `propodus@afeeb7aa`)

- **`GET /cloud/admin/` (`cloud/admin/index.html`) and `GET /admin/` (`admin/index.html`)**: Byte-identical Darkmatter v2.1 Cloud Console loading `/admin/darkmatter-ui.css?v=20261204-darkmatter-v2-console` and `/admin/darkmatter-ui.js?v=20261204-darkmatter-v2-console` into `#admin-darkmatter-mount` (`#tab-btn-darkmatter`, `#tab-panel-darkmatter`), exposing the topbar Light/Dark appearance toggle (`#admin-theme-toggle-btn`, `#admin-theme-toggle-label`), consolidated Settings shell (`#admin-open-settings-btn`, `#admin-settings-view`, `#admin-back-to-darkmatter-btn`, `#tab-btn-preferences`, `#tab-btn-repositories`, `#tab-btn-billing`, `#tab-btn-settings`), authorized-only repository selector with Organization Horizon scope, `No seats` status (`#admin-repo-detail-status`), inline `Drop repository` (`#admin-drop-repo-btn`), and inline `+ Add user` / `+ Add repository` modals (`#admin-expansion-modal`). Superseded `admin/cockpit-ui.css` and `admin/cockpit-ui.js` are removed.
- **`GET /cloud/`, `/pricing/`, `/pricing.html`, `/signup/`, `/404.html`**: Preserve byte-identical legacy alias parity (`cloud/index.html === pricing.html === pricing/index.html`) and pin `<meta name="decapod-asset-release" content="20261204-darkmatter-v2-console">` alongside `<meta name="referrer" content="no-referrer">`.
- **`GET /metrics/` (`metrics/index.html`, `metrics/metrics.css`, `metrics/metrics.js`)**: Serves the owner-authenticated `#491` Operations Hub (`data-view="overview"`, `capacity`, `health`, `edge`, `database`, `tenant`), time-window selectors (`1h`, `24h`, `7d`), organization filter (`#tenant-search`), and `20261204-darkmatter-v2-console` release metadata with SHA-256 cache query versions on `metrics.css` and `metrics.js`.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-darkmatter-v2-console"`, `source_revision: "afeeb7aa5608c1ffc96e9bc09d75d853e577d3d7"`, `source_clean: true`, and exact SHA-256 digests for all 23 files.

## 23-File Cockpit, Admin Drop & Metrics Interfaces (`20261204-cockpit-admin-ux`, `propodus@7f1e1c07`)

- **`GET /cloud/admin/` (`cloud/admin/index.html`) and `GET /admin/` (`admin/index.html`)**: Byte-identical 4-tab Cloud Console (`#tab-btn-cockpit`, `#tab-btn-repositories`, `#tab-btn-billing`, `#tab-btn-settings`) loading `/admin/cockpit-ui.css?v=20261204-cockpit-admin-ux` and `/admin/cockpit-ui.js?v=20261204-cockpit-admin-ux` into `#admin-cockpit-mount`, exposing `No seats` status (`#admin-repo-detail-status`), inline `Drop repository` (`#admin-drop-repo-btn`, `#admin-drop-repo-notice`), and inline `+ Add user` / `+ Add repository` expansion modals.
- **`GET /cloud/`, `/pricing/`, `/pricing.html`, `/signup/`, `/404.html`**: Preserve byte-identical legacy alias parity (`cloud/index.html === pricing.html === pricing/index.html`) and pin `<meta name="decapod-asset-release" content="20261204-cockpit-admin-ux">` alongside `<meta name="referrer" content="no-referrer">`.
- **`GET /metrics/` (`metrics/index.html`, `metrics/metrics.css`, `metrics/metrics.js`)**: Refreshes the owner-authenticated metrics presentation with organization search controls and `20261204-cockpit-admin-ux` release metadata.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-cockpit-admin-ux"`, `source_revision: "7f1e1c0762d9f80345e3be1a2abe75672a612f32"`, `source_clean: true`, and exact SHA-256 digests for all 23 files.

## Customer Transition Continuity & Route Alias Interfaces (`propodus#477`, `3369faef`, `20261204-initialization-copy`)

- **`cloud-flow.js`**: Exposes `DecapodCloudFlow.classifyCustomerTransition`, `extractRetryAfterSeconds`, and `computeRetryDelayMs`, normalizing customer-facing transitions (`capacity_limit`, `payment_pending`, `service_maintenance`, `unknown_outcome`, and rate-limit retry delays) with `cache: "no-store"` control-plane requests.
- **`GET /cloud/`, `/pricing/`, `/pricing.html`, `/cloud/admin/`, `/admin/`**: Legacy aliases serve byte-identical HTML to their canonical `/cloud/` and `/cloud/admin/` documents with `<meta name="referrer" content="no-referrer">` and zero redirect loops.
- **`signup/signup.js` & `admin/admin.js`**: Surface structured degraded, maintenance, capacity-limit, payment-pending, and post-drop unknown-outcome recovery panels (`showDegradedApiState`, `classifyErr`, `reconcileRequired`, `placement_generation_stale`) while preserving authorized workspace context.
- **`GET /cloud-app-manifest.json`**: Pins `source_revision: "3369faeff5b83658b8a8e2728ec687c78a7ad07e"`, `asset_release: "20261204-initialization-copy"`, `source_clean: true`, and exact SHA-256 digests for all 21 files.

## Cloud Console Polish Interfaces (`propodus#469`, `6418308f`, `20261204-initialization-copy`)

- **`GET /signup/` (`signup/signup.js`)**: `updateSignupCapacityDisplay(totalSeats)` updates `#signup-cap-storage` (`400 MiB`/seat), `#signup-cap-transfer` (`4 GiB`/seat), `#signup-cap-writes` (`400,000`/seat), and `#signup-cap-write-vol` (`800 MiB`/seat) whenever seat totals or server quotes update.
- **`GET /cloud/admin/` (`admin/admin.js`)**: The inline `+ Add user` / `+ Add repository` expansion modal displays all four capacity allowances including `+800 MiB write volume` per added seat. `#admin-billing-portal-btn` hides and disables when the server returns `billing_portal_available: false`, and surfaces `"External payment portal is not available for this organization."` on `billing_not_configured` / `billing_portal_conflict`.
- **`GET /cloud-app-manifest.json`**: Pins `source_revision: "6418308ff02d9178b0aeeafd6474cacbf4839958"`, `asset_release: "20261204-initialization-copy"`, `source_clean: true`, and all 21 SHA-256 file digests.

## Cloud Console UX Overhaul Interfaces (`propodus#465`, `ce9fea6b`, `20261204-initialization-copy`)

- **`GET /cloud/` (`cloud/index.html`), `GET /pricing` (`pricing/index.html`), `GET /pricing.html`**: Serve the calm Decapod Cloud entry (`#cloud-pay-cta` `Sign in with GitHub`, `#cloud-setup-cta` `Connect repositories`, `/cloud/admin/index.html` Console link, three capability cards, and `Decapod Local` CLI strip) with `<meta name="decapod-asset-release" content="20261204-initialization-copy">` and no upfront pricing slider wall.
- **`GET /signup/` (`signup/index.html`)**: Exposes single-screen multi-repository verification (`#repo-input.repo-multi-input`, `#verify-repo-btn`) with post-verify-only organization capacity and checkout disclosures.
- **`GET /cloud/admin/` (`cloud/admin/index.html`) and `GET /admin/` (`admin/index.html`)**: Expose the 3-tab Cloud Console (`#tab-btn-repositories`, `#tab-btn-billing`, `#tab-btn-settings`) and in-console expansion modal (`#admin-expansion-modal`) triggered by `+ Add user` (`#admin-open-add-user-btn`, `#admin-repo-add-capacity-btn`) and `+ Add repository` (`#admin-open-add-repo-btn`, `#admin-empty-add-repo-btn`, `#admin-billing-add-repo-btn`) without redirecting back to `/signup/`.
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-initialization-copy"`, `source_revision: "ce9fea6bb93bfbd78803305442559f9e2b341704"`, `source_clean: true`, and exact SHA-256 digests for all 21 public Cloud web files.

## Decapod Cloud Console & 21-File Bundle Interfaces (`propodus@6d9f9bf3`, `20261204-usage-observation`)

- **`GET /cloud/` (`cloud/index.html`), `GET /pricing` (`pricing/index.html`), `GET /pricing.html`**: Serve the live Decapod Cloud plans and pricing configurator (`asset_release: "20261204-usage-observation"`). `pricing.js` displays `"Open Decapod Cloud Console"` when a valid per-tab session exists for the configured control-plane origin and `"Sign in with GitHub"` otherwise.
- **`GET /cloud/admin/` (`cloud/admin/index.html`) and `GET /admin/` (`admin/index.html`)**: Serve the **Decapod Cloud Console** (`<title>Decapod Cloud Console · Decapod Labs</title>`) with primary navigation links to Docs, Plans (`/cloud/index.html`), Console (`/cloud/admin/index.html`), Trust, and GitHub.
- **`GET /signup/` (`signup/index.html`)**: Ready state exposes the copyable `"Connect your repository"` snippet (`#ready-init-code`: `initialize decapod backend cloud`, `#ready-copy-init-btn`) and routes `#ready-admin-link` to `/cloud/admin/` (`Open Decapod Cloud Console`).
- **`GET /cloud-app-manifest.json`**: Reports `version: 1`, `product: "decapod-cloud-web"`, `asset_release: "20261204-usage-observation"`, `source_revision: "6d9f9bf3ed3c18942a49761f5ab3f6d1465694ad"`, `source_clean: true`, and exact SHA-256 digests for all 21 public Cloud web files.

## Live V9 `/pricing` & Discovery Interfaces (`20261203-billing-live`)

- **`GET /pricing` (`pricing/index.html`) and `GET /pricing.html` (`pricing.html`)**: Serve the live V9 Decapod Cloud pricing configurator (`$50/month` monthly or `$552/year` annual per human-repository unit, 8% annual discount, volume tiers up to 20% combined cap, per-unit included capacity of `400 MiB` retained storage / `4 GiB` monthly egress / `400k` monthly write ops, default-OFF paid overages, and `Decapod Local` Free forever comparison) with `<meta name="decapod-asset-release" content="20261203-billing-live">` and zero `noindex,nofollow` redirect shell or em-dashes.
- **`GET /offerings.html`**: Redirects (`0; url=https://decapodlabs.ai/pricing`, `noindex,follow`, canonical `https://decapodlabs.ai/pricing`) directly to the public pricing page.
- **Shared Navigation & Footer Contract**: All 9 marketing pages (`index.html`, `clack/index.html`, `proof.html`, `research/index.html`, `trust/index.html`, `tecr.html`, `trwa.html`, `teea.html`, `tbop.html`) include `<a class="nav-pricing" href="https://decapodlabs.ai/pricing">Pricing</a>` in `<nav class="nav-links">` and `<a href="https://decapodlabs.ai/pricing">Pricing →</a>` in `<div class="footer-links">`. `trust/index.html` links self-service revocation directly to `/admin/`.
- **Discovery Surfaces (`robots.txt`, `sitemap.xml`, `llms.txt`)**: `robots.txt` permits crawling of `/pricing`, `/pricing.html`, and `/offerings.html` while keeping authenticated/transactional routes (`/admin`, `/signup`, `/auth`, `/callback`, `/checkout`, `/billing`), `/writing`, and `/.decapod/` disallowed. `sitemap.xml` includes `https://decapodlabs.ai/pricing` (`<lastmod>2026-12-03</lastmod>`) alongside all public marketing, research, essay, proof, and docs routes. `llms.txt` lists `[Pricing](https://decapodlabs.ai/pricing)` under `

## Products`.
- **Delivered Privacy Monitoring (`tests/support/delivered-website-privacy.ts`)**: Re-includes `/pricing` in `reviewedRoutes` alongside `/`, `/proof.html`, `/trust/`, `/signup/`, `/admin/`, `/tecr.html`, `/decapod/`, and `/decapod/quickstart.html`.

## Founder essay URLs and metadata

GitHub Pages serves the essays at `/trwa` and `/teea`. The canonical documents are `/trwa.html` and `/teea.html`, matching the existing TBOP and TECR routes. The former `/research/engineering-attention.html` points to `/teea.html` through an HTML refresh with a fallback link. Visible dates and TechArticle metadata identify December 1, 2026 for TRWA and November 30, 2026 for TEEA. TEEA separately records December 1, 2026 as its modification date. The research collection lists TRWA, TEEA, TBOP, and TECR in that order, and `sitemap.xml` and `llms.txt` list the canonical URLs for the two new entries. The existing homepage `#architecture`, `#thesis`, and `#research` anchors remain available.

## Cloud bundle release contract

`GET /metrics/` serves the generated owner sign-in page with asset query
versions equal to the corresponding CSS and JavaScript SHA-256 values in
`cloud-app-manifest.json`. GitHub Pages distributes the accepted Propodus
bundle; the manifest records the clean upstream source revision. The page
starts PKCE authorization through the managed project and receives the
sign-in callback at `/metrics/`.

- `GET /cloud-app-manifest.json` reports the asset release, exact upstream source revision, clean-build status and a SHA-256 digest for each of the 19 files. The portal HTML entrypoints carry the same release marker and corresponding cache versions.
- The generated portal uses the designated managed project for browser discovery and PKCE authorization.
- `GET /admin/` exposes the Repositories tab GitHub contributor approval controls from PR #291; `GET /pricing` and `GET /pricing.html` remain `noindex,nofollow` meta-refresh shells to `/`.

## Public discovery, editorial & bundle interfaces (`?v=20261128-noslop`, `20261128-no-slop`)

- `GET /robots.txt` publishes cooperative crawl exclusions for account/authentication/transaction paths plus `/pricing`, `/pricing.html`, `/offerings.html`, and `/writing`, alongside absolute sitemap URLs (`/sitemap.xml` and `/decapod/sitemap.xml`).
- `GET /sitemap.xml` returns 7 canonical HTTPS public entrypoints (`/`, `/clack/`, `/trust/`, `/research/`, `/tecr.html`, `/proof.html`, `/decapod/`) with `<lastmod>2026-11-28</lastmod>`, excluding `/pricing` and `/writing/`.
- `GET /research/` (`research/index.html`) serves the dedicated Research & Writings hub (featured *Accountable Agentic Execution* 4-primitive summary & links, *The End of Continuous Rework* card -> `/tecr.html`, and 2×2 writings/studies grid) with `CollectionPage` JSON-LD and `/trust/index.html` footer verified by `tests/trust_privacy_contract_test.ts`. `GET /writing/` (`writing/index.html`) redirects cleanly (`noindex,follow`, `0; url=/research/index.html`).
- Shared 8-item `<nav class="nav-links">` across all website pages: `Architecture` (`/#architecture`), `Features` (`/#features`), `Showcase` (`/#showcase`), `Thesis` (`/#thesis`, preserving `#research` alias), `Proof` (`/proof.html`), `Research` (`/research/index.html`), `Docs` (`https://decapodlabs.ai/decapod/`), and `Clack` (`/clack/index.html`), paired with matching footer links (`Docs →`, `Proof`, `Research`, `Trust & Privacy →`, `Clack`, `GitHub ↗`, `For agents`).
- `GET /llms.txt` frames Decapod as metacognition and repo-native governance for AI coding agents, linking `/research/` and `https://decapodlabs.ai/decapod/concepts/convergence.html`. All 6 public pages expose valid schema.org `application/ld+json`, `og:locale=en_US`, Twitter Cards (`og:image:alt` and `twitter:image:alt` free of banned `harness` wording), and `?v=20261128-noslop`, alongside the signed `20261128-no-slop` Cloud bundle (`0f60f8c7824be7edcc9c53105b3e16900b8bb691`, `16/16` SHA-256 verified) and the deterministic zero-em-dash test in `tests/publication_provenance_test.ts`.

## Hidden `/pricing` Redirect & Published Cloud Bundle Manifest (`cloud-app-manifest.json`, `20261128-hide-pricing`)

- **`pricing.html`, `pricing/index.html`, and `offerings.html`**: Temporarily hidden behind `noindex,nofollow` redirect shells (`<meta http-equiv="refresh" content="0; url=/">` on `pricing.html`/`pricing/index.html` with `/trust/index.html` footer preserved and zero `$50`/`$552`/Stripe/slider markup; `0; url=https://decapodlabs.ai/` on `offerings.html`). `pricing.js` remains intact in Git and verified by `scripts/check-site.ts` for fast restoration once Stripe recovery finishes.
- **`cloud-app-manifest.json`**: Exposes SHA-256 digests (`files`), clean upstream source revision (`3e08f72077e657c23212ec5f93cea7936d4a7009`, `source_clean: true`), and `asset_release: "20261128-hide-pricing"` verified offline by `tests/publication_provenance_test.ts` and `portal/verify-cloud-web-publication.mjs`.
- **Shared Public Navigation, Clack Showcase Theater, Writing Hub, Pinned Footer & Discovery Interfaces (`styles.css`, `main.js`, `writing/index.html`, `robots.txt`, `sitemap.xml`, `llms.txt`):** Public static pages (`index.html`, `writing/index.html`, `proof.html`, `trust/index.html`, `tecr.html`, `offerings.html`, `clack/index.html`) load `?v=20261128-nopricing` chrome, share the unified single-row `.nav` sticky 7-link header (`Architecture`, `Features`, `Showcase`, `Research`, `Writing`, `Docs`, `Clack`, `GitHub ↗` with `Pricing` removed, horizontal single-row scroll strip at `<= 1060px`), consistent `→` internal/first-party vs `↗` external link arrows, and trimmed `.site-footer-pinned > .footer` bar (`Docs →`, `Evaluation` -> `/proof.html`, `Trust &amp; Privacy →` -> `/trust/index.html`, `Writing` -> `/writing/index.html`, `Clack` -> `/clack/index.html`, `GitHub ↗`, `For agents` -> `/llms.txt`), self-hosted Geist typography, and zero external font CDN links. The hero local install card links `Quickstart →`, `Explore Clack →`, and `Crates.io ↗`, and `#cloud` links Decapod Cloud to `https://decapodlabs.ai/decapod/reference/cloud-projects.html` (`Read Cloud docs →`) without `$50`/`$552` pricing. Inside `index.html#clack-showcase`, `[data-clack-stage]` exposes an ARIA `role="tablist"` (flex-wrapped below `680px` so all 3 tabs remain fully visible on `390px` screens) switching between `#clack-panel-trailer` (`#clackTrailerVideo` playing `/clack/clack-gameplay-trailer.mp4` strictly from `CLACK_START = 3.35s` with poster backdrop + `.is-ready` fade-in and custom `ended` loop to `3.35s`, `0:27` badge, `/clack/gameplay-trailer.vtt` captions, `data-clack-seek` chapter pills at `3.35` / `5.8` / `18.3` / `21.8` synced via `timeupdate`, `#clackSoundBtn` restarting at `3.35s`, and `#clackPlayBtn`), `#clack-panel-agents` (`/clack/agents-mode.webp`), and `#clack-panel-siltwick` (`/clack/siltwick.webp`), bounded to `max-height: clamp(250px, 39vh, 355px)` on desktop so the entire stage and deck (`Explore Clack →` `/clack/index.html` and `Clack-0.11.2-macOS-arm64.dmg`) sit cleanly above the pinned footer. `robots.txt` disallows `/pricing`, `/pricing.html`, and `/offerings.html` and declares `Sitemap: https://decapodlabs.ai/decapod/sitemap.xml` alongside `/sitemap.xml` (which omits `/pricing` and includes `/writing/`), and `llms.txt` omits `/pricing` while linking `/writing/` and `https://decapodlabs.ai/decapod/llms.txt`. All homepage `#architecture`, `#kernel`, `#features`, `#capabilities`, `#showcase`, `#clack-showcase`, `#swarms`, `#research`, `#cloud`, `#proofs`, and `#quickstart` section targets resolve directly without closed `<details>` drawers.
- **`admin/*`, `pricing/*`, `signup/*` & `404.html` Presentation Surface (Propodus PR #292, `20261128-hide-pricing`)**: Cloud pages omit all `Pricing` and `View plans` links while preserving Signup's centered `720px` PKCE flow, Admin's `#add-repo-link` inside `.ds-header-actions` and fail-closed `usageObservation` state machine fenced by org/session/render generation, and `/trust/index.html` footer links.

## Behavioral Privacy & Trust Contract Interface (`/trust/index.html`)

- **Version Metadata:** `<meta name="decapod-trust-contract-version" content="1.0.1">` and `<meta name="decapod-trust-effective-date" content="2026-11-27">` plus visible contract metadata, change-control guarantee, and changelog section.
- **Public hosting disclosure:** `/trust/#website-privacy` describes the browser analytics control and separate transport reporting policy. The delivered-response check requires the known Cloudflare HTTPS report origin when reporting headers are present, and rejects analytics injection into successful public HTML responses.
- **Footer Navigation:** All primary site pages (`index.html`, `pricing.html`, `pricing/index.html`, `signup/index.html`, `clack/index.html`, `tecr.html`, `admin/index.html`, `trust/index.html`) include `<a href="/trust/index.html">Trust &amp; Privacy ↗</a>` inside `.footer-grid`.

index.html links to pricing.html from navigation and its highlighted hero entry. The dedicated document loads shared commercial Geist styling (`shared/commercial-ui.css`, `pricing.css`), self-hosted Geist fonts (`assets/fonts/*`), and `pricing.js` displaying live $50/mo and $552/yr Cloud rates alongside the compact Decapod Local free tier. Get started links for Local point to `https://decapodlabs.github.io/decapod/quickstart.html`.

## Inbound Contracts
Public GET requests return static documents/assets. Existing homepage fragment and media/install controls remain intact. A future purchase integration requires a separate reviewed change and service acceptance.

## Outbound Dependencies
Local onboarding uses the exact public quickstart URL. Documentation, GitHub and existing public font links remain ordinary navigation/assets. The pricing preview calls no Auth, checkout or payment API.

## Data Ownership
This repository owns public presentation and brand media. The Cloud API owns identity, organizations, stable repositories, assigned seats, subscriptions, and hosted Decapod state.

## Failure Semantics
An unavailable documentation link does not create an account, charge, grant, retry or backend fallback. Cloud remains visibly unavailable. Existing film/clipboard failure behavior is unchanged.

## Launch film and evidence interface

The source contract is decapod.agent-acceptance.v1, exported read-only by the Rust observer. Public sibling witnesses bind actual model requests, host execution, native check plans/observations/receipts and independent Git/GitHub identities by SHA-256. They do not import publication authority. Controls have decapod.post-run-controls.v1 with explicit controller ownership, real rejection codes and separate historical/current applicability.

The renderer requires an actually correlated autonomous arc and rejects missing controls or changed witness digests. Its decapod.launch-render.v1 output declares editorial scene text and source IDs alongside actual MP4/VTT hashes. Main and vertical durations are56 seconds; social is12. Native HTML video controls supply play/pause, mute, seek, fullscreen and optional captions, with playsinline, preload=none and no autoplay. Every narrative sentence is already visible for sound-off comprehension. No Cloud authorization call is introduced.

## Publication proof inspection links

proof.html links directly to the actual retained publication-time native receipt, unchanged canonical completion record and historical readback wrapper in the evidence directory. Readers can distinguish these from the standalone validation shown before publication in the film. The supplement exposes digest and subject verification without importing live admission or merge authority.

## Reproduction source link

The public evidence README links directly to the immutable fixture archive capture-tools directory. Those opt-in experiment adapters remain separately identified as portable derivatives; the website does not claim to host a second executable observer or silently substitute their bytes for the original run.

## Native publication evidence presentation

The offline presentation gate pins the independently observed T7sSlC native record digest and receipt hash. It compares the publication plan with the Rust-verified standalone plan and checks native suite/plan references, exact subject and publisher timing. Rust typed digests are not generic sorted-JSON digests; this website does not replace the kernel verifier. Two read-only adversarial controls reject an altered execution-output digest with recomputed wrapper hashes and false present authority. The unchanged original native record/receipt and movie assets remain retained. Presentation review is not native publication readiness; accepted verification-source policy still requires independent maintainer acceptance.

## Launch objective authorship

The controller selected the single Pi task under the human-authorized mission; direct human authorship of that prompt is not attested. The separately pinned retrospective objective-provenance disclosure preserves the original runtime/capture/manifest bytes. Rendered language says ONE ENGINEERING OBJECTIVE, and both presentation guards reject a substituted authorship claim. This correction requires rerendered media, source inventory review and fresh native admission; prior film/validation bytes cannot authorize it.

## Cross-document navigation contract

The static-source checker resolves every reference relative to its referring document. A root-relative /#kernel link from pricing.html targets index.html; #main targets pricing.html itself. Fragment existence is checked against the resolved target document, not the referring page. Four controls cover both valid cases and swapped-document false positives. Accepted pricing now conceals actual currency amounts and provides repository/contributor volume and annual-savings previews; all purchasing remains disabled.

## Explicit maintainer source-policy acceptance

The human maintainer authorized the exact025eee→7482eb verification-source transition in response to the concrete review request. GitHub commitcd2c05dfc70fe01fa374bd62110717fc4761b718 independently confirms only that one config line changed; concurrent accepted BYOA/on-demand invocation copy, Cloud limits/alerts and exact8-percent annual preview changes were preserved at its parent3e4b4ce4. The feature integrates the actual accepted target and retains its pricing bytes exactly. All eight verification-source definitions remain unchanged from reviewed759ba58b. This policy acceptance is separate from candidate proof; fresh full native validation and publication/readback remain mandatory. It is not a post-objective intervention in the archived Pi experiment.

## Stable media inputs and actual transfer-lineage recovery

The existing main-triggered media workflow re-encoded the original teaser at5fd0476f even though its creative source was unchanged. The exact accepted pre-launch teaser is restored. The workflow now compares actual before/head Git objects: copy-only changes retain all film bytes; changed witnesses regenerate only the launch review; shared renderer/font/mascot changes regenerate applicable outputs; unknown history and explicit manual runs regenerate for review. Existing committed evidence/media are always verified, and generated launch revisions remain temporary artifacts. Five actual shell/Git decision cases plus nine evidence controls pass (14 total). No new package or service is introduced.

New-task validation exposed missing commitment lineage for the actually imported launch task after its historical completion. Native federation search found its real decision and observation, but no transferred commitment. A present-time imported commitment was recorded through Decapod, explicitly labelled reconstruction with event/issue/accepted-commit sources; no node was backdated, no missing historic proof manufactured, and no validation outcome waived. The rejected report is retained.

Only the existing workflow and Python evidence-test definitions changed among the eight verification sources. The candidate inventory issha256:4e9f04d9ec00b3c9d93dbc1637340f04436f4a0acc53d7c522fe358c260b0499. Existing command/tool/argument/environment/timeout/coverage declarations are unchanged. Exact target-policy acceptance remains separate; prior7482 acceptance does not authorize this new source inventory. Native complete validation/publication and public teaser-byte readback remain required.

## Live Pi recording and case study

The proof renderer accepts reviewed decapod.pi-terminal-excerpts.v1 data with actual tool starts, returned results, Pi and Decapod versions, capture offsets, and exact published head and base. Desktop and mobile H.264 outputs share ten WebVTT cues. The case-study variants preserve 56/12/56-second timing and the original audio tracks. The homepage links to the case study, recorded evidence, and the independently matched PR.

## Native Pi terminal recording at /#proofs

The proof uses one 1440 × 924 H.264 recording with native playback, ten WebVTT descriptions and a captured poster. The viewer can use fullscreen on a phone. The capture metadata, frame ledger, evidence and linked PR expose the same independently observed head and accepted base. The offline presentation guard checks the native witness chain and exact reviewed media bytes. The media workflow verifies the live footage by digest and renders the case-study cuts from the approved manifest.

## High-contrast Pi recording and chapter links

The proof ledger binds visible terminal states to ordered byte offsets and the selected original-speed footage ranges. Three accessible chapter links point to failure, fresh validation and publication. The proof page and case study use the same observed fixture PR #7, with head a063de9040c458204eace1929d1e8536ad048a88 and accepted base ada3eb89c3707801a5b86265dccc899fdabe5e1c.

## Public `/pricing` and Authenticated `/signup` Route Interfaces (November 21, 2026)

- **Inbound Browser Routes**:
  - `GET /pricing` (`pricing/index.html`) and `GET /pricing.html` (`pricing.html`): Publicly readable plan comparison and team estimator accepting optional `?repo=<percent-encoded-owner%2Frepo>`. Rejects invalid/hostile `?repo=` or `?return_to=` values without DOM HTML injection.
  - `GET /signup` (`signup/index.html`): Authenticated Cloud purchasing sub-application (`noindex,nofollow`, `referrer=no-referrer`). Accepts optional `?repo=<owner%2Frepo>` preselection intent and OAuth PKCE callback parameters (`?code=...&login_nonce=...`), immediately scrubbing query and fragment state via `history.replaceState` and rejecting URL fragment tokens (`access_token`, `refresh_token`, `provider_token`).
- **Outbound Managed Auth & Edge Onboarding Interfaces**:
  - Runtime discovery probes public discovery configuration on `https://api.decapodlabs.ai` and validates public gateway configuration.
  - Unauthenticated sign-in initiates PKCE S256 via `https://api.decapodlabs.ai/auth` (or discovered `/functions/v1/decapod-onboarding/auth`) with strictly same-origin validated `return_to` (`/signup`).
  - Authenticated `/signup` communicates exclusively via HTTPS (`redirect: 'error'`, `credentials: 'omit'`) with `/auth/v1/token?grant_type=pkce`, `/auth/v1/user`, `/auth/v1/user/identities/authorize`, `/auth/v1/authorize`, and `/functions/v1/decapod-onboarding/{account-register,account-status,repository-enroll,billing-manage,billing-quote,billing-checkout}`, plus read-only `https://api.github.com/{user,user/orgs,user/repos}` when an in-memory GitHub provider token is present.
  - Stripe Checkout redirects are accepted only for `https:` URLs on `checkout.stripe.com`, `invoice.stripe.com`, or `billing.stripe.com`, strictly after server-side quote generation; client slider math never authorizes quotes or charges.
- **Failure & State Semantics**:
  - Public `/pricing` renders Cloud-first pricing controls ($50/mo, $552/yr) and initiates PKCE authentication toward `/signup`.
  - `/signup` fails closed on `billing_not_configured` / `live_sale_disabled`, `organization_already_enrolled`, `repository_already_enrolled`, `admin_approval_required`, `code_host_link_required`, `provider_link_stepup_required`, and bounded `pending_fulfillment` polling (12 checks max before manual retry), unlocking CLI-ready instructions only when server `account-status` returns `backend_authorized: true`.

## Release-Coherent Discovery, Deep-Link Scrubbing & Multi-Tab Coherence (#70, #54, #55, #56) — November 24, 2026

- **Static Asset & Contract Headers**: `pricing.html`, `pricing/index.html`, `signup/index.html`, and `admin/index.html` declare `decapod-flow-contract=1`, `decapod-asset-release=20261124-p3`, `referrer=no-referrer`, and `?v=20261124-p3` on `cloud-flow.js`, `pricing.js`, `signup/signup.js`, and `admin/admin.js`.
- **Discovery & Edge Contract Verification**: `DecapodCloudFlow.discoverRuntimeStatus` / `discoverRuntimeConfig` probes `/functions/v1/decapod-onboarding/config?include_auth_providers=true` and `/auth/providers` with `cache: "no-store"`, checks `decapod-cloud-contract-version` (`1.x`) and payload `version === 1` (`schema === "dactyl_api"`), conservatively intersects provider flags, distinguishes `unavailable` / `rate_limited` / `invalid` / `incompatible`, and refuses untrusted `apiOrigin`, `authBaseUrl`, or `project_origin` without silent fallback on malformed `200` configs.
- **Cross-Tab Coherence Channel & Idempotent Request Contracts**: `DecapodCloudFlow.createCoherenceChannel` supports `tab_hello`, `release_skew`, `auth_invalidated`, `intent_sync`, and checkout coordination events (`checkout_started`, `checkout_returned`, `fulfillment_status`) with zero tokens/PII. `signup/signup.js` passes stable `request_id` values on `repository-enroll`, `billing-quote`, and `billing-checkout` (retaining `checkoutRequestId` across `429`/`5xx`/lost-ack retries); `admin/admin.js` passes `expected_revision` on `org-admins`, `org-recovery`, `resource-limits`, and `billing-overage-policy`, re-fetches authoritative state on `409` conflicts, and separates `5xx`/`429` verification outages from `403` admin revocations.
- **Publication & Trust Receipt Interfaces (`tests/publication_provenance_test.ts`, `tests/trust_privacy_contract_test.ts`)**: Verify SHA-256 manifest fidelity for release `20261126-geist`, absence of pre-launch placeholders or internal operational files, strict no-tracker privacy posture, and valid public footer trust links.

## Authenticated `/admin/<org>` Organization Admin Route Interfaces (November 21, 2026)

- **Inbound Browser Routes**:
  - `GET /admin/` (`admin/index.html`, supporting `/admin/?org=<org>` natively on GitHub Pages and `/admin/<org>` via clean subpath routing): Authenticated organization-scoped Admin UI (`noindex,nofollow`, `referrer=no-referrer`). Accepts optional OAuth PKCE callback parameters (`?code=...&login_nonce=...`), immediately scrubbing query and fragment state via `history.replaceState` and failing closed on malformed routes or fragment tokens.
- **Outbound Managed Auth & Admin Edge Interfaces**:
  - Reuses `DecapodCloudFlow.discoverRuntimeConfig` (`https://api.decapodlabs.ai`) and initiates PKCE S256 sign-in via `buildAdminAuthAuthorizeUrl` with same-origin validated `return_to` (`/admin/`).
  - After PKCE authentication and server-side `account-register` verification for the resolved immutable `cloud_org_id`, communicates over HTTPS (`redirect: 'error'`, `credentials: 'omit'`) with `/functions/v1/decapod-onboarding/{account-register,account-status,repository-enroll,billing-manage,billing-portal,billing-overage-policy,resource-limits,device-keys,device-revoke,org-admins,org-recovery,policy-templates}`.
  - Never calls repository governance-data query/batch endpoints (`/decapod/<org>/<repo>/{query,batch}`, `cloud-query`, `cloud-batch`).
- **Failure & Isolation Semantics**:
  - Unaffiliated, non-admin, ambiguous, and malformed `<org>` routes render no organization data and dispatch zero org-scoped API requests; switching organizations increments `renderGeneration`, wipes prior-org DOM state before loading, and drops stale out-of-order responses; `401` clears session state to the auth gate and `403 admin_required` immediately closes the active admin workspace. Stripe Billing Portal redirects are accepted only on HTTPS `billing.stripe.com`, `checkout.stripe.com`, or `invoice.stripe.com`.
- **Cloud Bundle Manifest Pin (`cloud-app-manifest.json`)**: `asset_release = "20261216-darkmatter-ux-pass11"`, `source_revision = "2581cf0c9e281f3a6f850b1f9424d1e21c6ebc21"`, `darkmatter-shared-source = "a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa"`, `file_count = 79`.

<!-- decapod:capability-overlay:public-api:start -->

Generated capability obligations: `public-api` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Public API Capability Overlay

### API Contract Requirements
- All public endpoints MUST define explicit request/response schemas
- Versioning strategy MUST be documented (URL path or header-based)
- All public endpoints MUST implement idempotency for mutating operations
- Rate limiting and pagination MUST be implemented for list endpoints

### Compatibility Guarantees
- Backward-compatible changes ONLY within a version
- Breaking changes require new version (v1, v2, etc.)
- Deprecation and removal policy MUST be selected for this project and proven against its consumers

### Security Requirements
- All public endpoints MUST implement authentication
- Abuse-control enforcement point MUST be a documented project decision
- Input validation MUST reject malformed requests with typed errors
<!-- decapod:capability-overlay:public-api:end -->

<!-- decapod:codebase-contract:start -->

## Codebase Contract Snapshot

- CLI/RPC/protocol surfaces (0): none detected
- Manifest authority path: `.decapod/managed/.manifest.json`
<!-- decapod:codebase-contract:end -->

<!-- decapod:codebase-attestation:start -->

## Codebase Attestation

- Repository signal fingerprint: `fbb12a08a8c75fcefabf71b85b88b58b66b643b76d053ece518716ba19739cd9`
- Significant implementation surfaces: `.github/` (2 files), `README.md/` (1 files), `admin/` (6 files), `cloud-flow.js/` (1 files), `contact/` (1 files), `darkmatter/` (315 files), `darkmatter-stage.js/` (1 files), `docs/` (1 files), `evidence/` (4 files), `main.js/` (1 files), `media/` (6 files), `metrics/` (1 files), `orbit.js/` (1 files), `pricing.js/` (1 files), `scripts/` (10 files), `shared/` (1 files), `signup/` (1 files), `status/` (1 files), `tests/` (18 files), `whole-system/` (2 files)
- Refreshed from the current codebase by `decapod rpc --op specs.refresh`
<!-- decapod:codebase-attestation:end -->

## Clack download

The canonical Clack page is `/clack/`. The shared navigation links to the equivalent static index at `/clack/index.html` so the existing source verifier can check the target file. Download for Mac links to `https://github.com/DecapodLabs/decapodlabs.github.io/releases/latest/download/Clack-macOS-arm64.dmg`. The SHA-256 link appends `.sha256` to that URL. Both are direct public links usable without JavaScript or a GitHub login. Latest release points to that repository’s `/releases/latest` page for the version and installer details. The public repository’s latest release must designate a stable Clack mirror tagged `clack-vX.Y.Z` with both fixed-name assets. The landing page lists the architecture and minimum macOS version.

The hero pairs “code with the crabs” with the repository’s crab mascot, then displays “a new way to work and play” ahead of Download for Mac. The mascot is decorative and has empty alt text so assistive technology reads the tagline without repeating the illustration. The hero’s trailer link jumps to `#clack-trailer`, whose `<video>` element serves `/clack/clack-gameplay-trailer.mp4?v=31`, `/clack/clack-gameplay-poster.webp?v=31`, and opt-in English captions at `/clack/gameplay-trailer.vtt?v=31` matching the hero’s-journey timeline and closing “code with the crabs” card. The Agents Mode example lives at `#agents`. That section provides the example request and its review flow as text and links the screenshot to its full-size image. Clack and Rework mark their own header links with `aria-current="page"`. On the homepage, `#showcase`, `#features`, and `#architecture` select their corresponding header link with `aria-current="location"`. Loading the bare homepage or a different fragment leaves those links unselected. On `/clack/`, the header home link displays the transparent `assets/logo-c.png` and the footer home link displays `assets/logo-b.png`. Rework’s GitHub header link uses the shared pointer-hover shadow. The Install Clack section links to the Labs homepage with an inline “Powered by” label and `assets/logo-c.png`. The footer retains the shared links and uses Clack’s dark ink background, muted copyright text, and seaglass hover and keyboard-focus styles.

## Operations entry

`/metrics/` is the private operations console entry and GitHub OAuth PKCE return page (matching `/admin/`, with no authenticator code prompt). Explicit controls request time-series metrics and read-only database diagnostics from the first-party API, which admits only `@alexhraber` (`github` subject `29316054`) on the backend.

## Coordination film playback

The homepage film requires a play gesture and exposes an English caption track. Its full-width player retains the 16:9 display ratio. The original stereo score uses cues for key events, and the visual narrative remains understandable with audio muted.

## Two film entry points

`/#film` opens the original introduction. `/#two-agents-film` opens the 88-second branded film with its English captions and linked run evidence. Both use a labeled poster play button and native pause, seek, volume, and fullscreen controls. A play gesture loads the selected stream and pauses the other film. English captions for the feature are selectable in the native controls.

The fixed footer clears the featured frame while the viewer is in view and returns as the reader scrolls away.

The 88-second studio film uses a continuous original stereo score. The revised media and its evidence have distinct URLs so the featured player loads the new cut on its first visit.

## Signup activation approval

When signup receives `activation_requires_operator`, the page tells the administrator to contact Decapod Cloud support for approval. A successful activation still leads to the return-to-terminal view.

## Contributor proof presentation

The repository continuation includes an optional proof disclosure keyed by exact attestation ID for an authorized contributor. It shows recorded assurance and current applicability separately. Its outcome scope lists the four unavailable registered fields.

## Security assurance & Trust Contract v1.0.2 interfaces (#134)

- `/trust/index.html` exposes `decapod-trust-contract-version="1.0.2"` and `decapod-trust-effective-date="2026-12-03"` with scoped local-first disclosure (`Default-local, no default telemetry or analytics.`) and links to `docs/trust-and-egress-inventory.md` and `docs/security-assurance-matrix.md`.
- `/decapod.html#security-assurance` publishes the five-level `BoundaryQualification` table (`observed_oci_isolation`, `observed_host_mediated`, `cooperative_adapter_only`, `simulated_profile`, `unmediated_bypass`), release SHA-256 pins, and explicit qualification scope while keeping `#stale-probes` and `#assurance` historical records intact.
- `/llms.txt` indexes `/products.html`, `/decapod.html`, `/docs/`, the `v0.173.0` Security Assurance Matrix, Trust and Egress Inventory, and Trust Contract `v1.0.2`.

## Public navigation, product hub & redirect interfaces (arch_01m8z4ht88va7b64)

- All marketing pages (`index.html`, `products.html`, `decapod.html`, `clack/index.html`, `trust/index.html`, `tecr.html`, `trwa.html`, `teea.html`, `tbop.html`) expose the identical 5-item `<nav class="nav-links">`: `Architecture` (`/#architecture`), `Features` (`/#features`), `Products` (`/products.html` with zero-JS dropdown to `/decapod.html` and `/clack/index.html`), `Docs` (`https://decapodlabs.ai/docs/`), and `Pricing` (`https://decapodlabs.ai/pricing`).
- Backward-compatible static redirect endpoints resolve without 404s: `/docs/` -> `https://decapodlabs.ai/decapod/`, `/proof.html` -> `/decapod.html#proof`, `/research/index.html` -> `/decapod.html#research`, and `/writing/index.html` -> `/decapod.html#research`.
- `sitemap.xml` lists canonical `/products.html` and `/decapod.html` URLs in place of redirected `/proof.html` and `/research/`.

## Cloud Admin address cleanup

The generated Admin browser code preserves the canonical or compatibility page family when it removes unauthorized query or fragment data.

## Verified Cloud usage and readiness

Admin presents usage health only for valid measured counts and verified limits. Temporary organization unavailability remains a distinct, customer-safe state.

## Verified contributor admission visibility

The scoped contributor evidence panel shows current proof applicability and kernel admission as separate facts.

## Verified initialization copy feedback

Admin and Signup acknowledge a clipboard write only after browser confirmation. A denied or unavailable clipboard leaves the displayed prompt selectable.

## Thesis navigation

The homepage Thesis fragment opens the Decapod product Thesis. Its four founder essays form two desktop rows and a single column on narrow screens. The Economics of Engineering Attention is fourth and remains listed under Foundational Essays.

## Cloud onboarding browser release

Signup and both Admin routes use one verified browser release and its digest manifest.

## Signed-in Cloud Console entry

The bare Cloud entry opens the Console when it recognizes an existing verified browser session. Explicit onboarding links retain their destination. The Cloud routes share a digest-bound browser release.

## Cloud Console release cache identity

The accepted Console, Signup, and Metrics artifacts share a distinct browser cache key. The 23-file bundle matches the independently verified source manifest.

## Cloud Console release cache identity

The accepted Console, Signup, and Metrics artifacts share a distinct browser cache key. The 24-file bundle matches the independently verified source manifest.

## Operator rate browser release

The Metrics browser bundle shows the amount with its billing unit where the operator receives an available rate. The exact accepted 24-file release receives a new browser key.

## Canonical Darkmatter v4.5.0 unified publication interface (#164, #131)

The 39-file manifest (`cloud-app-manifest.json`) publishes `asset_release: 20261211-darkmatter-v450-superstructure` (`source_revision: 9c9d9ce945260aad3da8d06b2821e20007a1082a`, `source_clean: true`) across `/darkmatter/`, `/darkmatter/morphogenesis/*` (including `reasoning_program.js`, `design_space.js`, and `split_comparator.js`), `/admin/`, `/cloud/admin/`, `/cloud/`, `/pricing/`, `/signup/`, `/metrics/`, `/shared/legacy-handoff.js`, and `/404.html`. `darkmatter/morphogenesis/webgl2_engine.js` exports `darkmatter.superstructure.webgl2.pbr.v1` (`cook_torrance_ggx_pbr_superstructure`), `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` declares `darkmatter_version: 4.5.0` with `design_space_pareto_prism`, `structural_sensitivity_lens`, `counterfactual_sandbox`, `analytical_program_dag`, and `dual_scissor_split_comparator` capabilities, `admin/darkmatter-superstructure-adapter.js` exports `darkmatter.superstructure.host.v1` (`EXPECTED_SUPERSTRUCTURE_VERSION = '4.5.0'`), `admin/darkmatter-ui.js` exports `VERSION = "4.5.0"` and `darkmatter.presentation.v1`, and `shared/legacy-handoff.js` exports `globalThis.DecapodLegacyHandoff` (`buildDarkmatterHandoffTarget`, `executeLegacyHandoff`) to forward allowed query parameters and `invitation_secret` fragments to `/darkmatter/` while rejecting hostile token fragments. All first-party website Cloud CTAs, footers, `offerings.html`, `sitemap.xml`, and `llms.txt` route directly to `https://decapodlabs.ai/darkmatter/` while preserving Decapod Local `#quickstart` and `/trust/index.html` links.

## Darkmatter inbox availability

Darkmatter retains the existing public URLs, scoped account controls and refresh behavior. Partial decision observations carry a visible availability status.

## Darkmatter bounded retrieval and unpublished-revision Spacetime truth

The published 64-file `decapod-cloud-web` bundle (`cloud-app-manifest.json`, `source_revision: c6d687f764d007efcfc83de6ff1fc10faf794361`, `source_clean: true`) updates `admin/darkmatter-superstructure-adapter.js` to request explicit bounded `task_limit: 500` and `event_limit: 500` windows on initial repository snapshots and traverse keyset pagination cursors (`pagination.*.next_cursor` and `next_revisions_cursor`) automatically whenever emitted by the API while remaining backward-compatible with earlier endpoints. `darkmatter/morphogenesis/workspace_substrate.js`, `darkmatter/morphogenesis/workspace_planar.js`, and `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` (both canonical and versioned under `darkmatter/morphogenesis/61d5647d6eb1f6e3511a806a813a14dcca4679d3/`) classify unpublished pinned revisions distinctly as `unpublished_revision`, preserve retained structural observations without fabricating synthetic predecessor edges, and surface partial-ancestry coverage honestly.

## Public walkthrough, pricing estimator, SEO regression, and edge provenance interfaces (#205, #206, #207, #201, #141)

- **Homepage interactive walkthrough & estimator (`index.html`, `main.js`, `styles.css`, `assets/public-pricing.json`):** `main.js` exposes `globalThis.DecapodSiteWalkthrough` (`validateSignalEvidence`, `evaluateSignalChoice`, `validateTwelveFramesEvidence`, `validatePublicPricing`, `calculateTeamEstimate`) using zero unsafe DOM sinks (`textContent`/`createElement`/`replaceChildren` only). `#explore-change` binds Signal evidence (`assets/decapod-two-agents-studio-v2-evidence.json`) and Twelve Frames evidence (`assets/darkmatter-v5.0.0-evidence.json`) fail-closed; `#teamPriceEstimator` reads `assets/public-pricing.json` (`schema: decapod.public-pricing.v1`, `$50`/mo, `$552`/yr, 8% annual discount, 1-repo default) and omits the estimate cleanly if authoritative price data is unavailable.
- **Canonical discovery, link hygiene, and edge provenance gates (`scripts/check-site.ts`, `tests/seo_discovery_201_test.ts`, `tests/product_walkthrough_205_206_207_test.ts`, `products.html`, `llms.txt`, `sitemap.xml`):** `scripts/check-site.ts` validates 12 public HTML documents (unique IDs, local assets, fragment links, JSON-LD syntax, duplicate canonical titles/descriptions), `sitemap.xml` canonical alignment, `robots.txt` directives, and public pricing/evidence JSON files offline. `tests/seo_discovery_201_test.ts` enforces Darkmatter-first navigation, social metadata/assets, index-safe legacy stubs (`whole-system/index.html`, `research/engineering-attention.html`), and `#141` strict 4-tag edge search-discovery transform verification against `cloud-app-manifest.json`.

## Public research and install routes

- `GET /research/` returns a browsable canonical collection with Open Graph and Twitter metadata. The index and its public links render with JavaScript disabled. Its share buttons use only `https://decapodlabs.ai/research/`.
- `/#quickstart` and `/#install` retain the install console and its four choices. `/decapod.html#proof` and `/decapod.html#research` still lead to the detailed source material. `/writing/` and `/research/engineering-attention.html` keep their existing destinations.
- The signed-out application retains `/darkmatter/` and the independently published bundle. Site navigation, `sitemap.xml`, and `llms.txt` surface the new research collection.

## Synthetic rollback article and public step links

`GET /research/rollback/` serves the canonical article. The sitemap lists it once. The raw JSON and offline ZIP retain the independently reviewed bytes. The hosted replay keeps the three static policy outcomes when scripts are disabled.

The hosted replay accepts a fragment with exactly `experiment=last-rollback`, `revision` equal to the recorded fixture build and `step` identifying an allowed order, policy and one-based step in that build. For example, `east-stale-4` opens the first failed restore in the east-first run. The link, clipboard, manual selection and Web Share use the same canonical URL. Opening another approved fragment or moving through browser history restores the requested step and its share link together. Empty fragments open the first step. Invalid or extra fields open the first step and show that the requested step was unavailable.

## Hosted Darkmatter local-auth handoff and shared-frontend bundle (`255f3fe1`)

- **Published cloud bundle (`cloud-app-manifest.json`, `admin/admin.js`, `darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`):** Built cleanly from upstream revision `255f3fe10261290beceeeb10d94f420b671c033b` (`81` files, `source_clean: true`), carrying `computeLocalAuthHandoff(search)` in `admin/admin.js` to forward validated `?dm_local=<port>.<state>&code=...` local desktop OAuth callbacks back to `http://127.0.0.1:<port>/api/v1/cloud/auth/callback` before hosted PKCE exchange, plus hosted profile sync after GitHub sign-in.
- **Shared-frontend pin (`darkmatter/morphogenesis/147ceba7be48e36568bd92708ca7dab5c64e5dca/`):** Updates the versioned Darkmatter shared-frontend assets and `darkmatter-superstructure-manifest.json` to `147ceba7be48e36568bd92708ca7dab5c64e5dca`, including the `syncAccountSurfaces()` recursion fix in `workspace_shell.js`.

## Unified documentation portal — Memoria xkcd quickstart publication (`#288`, `DecapodLabs/memoria#129–#131`)

- **Published Memoria docs (`docs/memoria/`, `docs/search-index.json`):** Rebuilt `/docs/memoria/` (14 pages, including `/docs/memoria/xkcd-quickstart/`) from pinned `DecapodLabs/memoria` `main` (`bf2998c9b55b7aba93139169f40d3db79891c6ce`, PRs `#140`, `#141`, `#145` — covering `#129`–`#133`).
- **Placeholder & search preservation:** `scripts/build-docs.ts` HTML-escapes literal angle-bracket placeholders (`<github-org>/memoria`) so both DOM rendering and `docs.js` clipboard copy preserve literal `<github-org>/memoria`.
- **Direct landing link:** `/docs/memoria/index.html` links directly to `/docs/memoria/xkcd-quickstart/` in the hero/body, sidebar, and next-page pager, with zero links to `.decapod/managed/specs`.

## Public `/darkmatter/` Onboarding & Evidence Verification Contracts (`#297`, `#298`, `#272`)
- **Signed-out onboarding controls (`darkmatter/index.html`, `admin/admin.js`)**: `#dm-preview-investigation-own-btn` targets `#dm-preview-access-popover`; `#dm-preview-access-return-demo-btn` closes the access popover and returns focus to the demo preview; `data-fallback-open="true"` mirrors open state when native Popover API is absent.
- **Evidence verification contract (`#298`)**: `verifyInvestigationEvidenceOnce` validates `schema === "decapod.two-agents-film.evidence.v1"` and exact required proof fields before displaying verified status, never caching transient network failures as verified.
- **Regression tests**: `tests/darkmatter_onboarding_297_298_test.ts` (5 tests) and `tests/publication_provenance_test.ts` (6 tests, including commercial confidentiality and zero-em-dash gates) guard these contracts.
