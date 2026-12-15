# Architecture

## Darkmatter Pass 3 Cohesive Settings, Top-Center Preview Dock, Zero-Black-Flash UI & 500-Repo Constellation Bundle (`20261214-darkmatter-ux-pass3`)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `eaa714d918e7ed49ef5fab2a29c449b17c0f9f9c` (`asset_release: "20261214-darkmatter-ux-pass3"`, `source_clean: true`) and advances the shared v5.0.0 Morphogenesis frontend to `source_commit: "8b311c22dc2876d937d279cbd92cc1daef722d16"`:
- **Versioned Shared Frontend Continuity (`darkmatter/morphogenesis/8b311c22dc2876d937d279cbd92cc1daef722d16/`):** Publishes the 18 revision-addressed shared files (`darkmatter-superstructure-manifest.json` plus all 17 allowlisted renderer and workspace modules) alongside the matching stable `darkmatter/morphogenesis/` paths while retaining earlier revision directories (`ba255ec5...`, `5f34c031...`, `75bb4718...`, `6662c182...`, `61d5647d...`, `189f781a...`) so active browser tabs finish loading without skew.
- **Top-Center Pre-Sign-In Play + Sign in Dock, Hover-to-Thumbnail Film & Icon-Only Top-Right Bar (`admin/admin.{css,js}`, `darkmatter/index.html`, `workspace_shell.js`, `workspace.css`):** Pairs the Play button and Sign in trigger side by side at the top center of the pre-sign-in landing page with centered popovers and responsive clearance; hovering the Play button opens the video thumbnail pane without clicking (`rel=0`, zero autoplay); explicitly themes `.dm-access-secondary` (`Cancel sign-in`); replaces top-right word buttons with 15x15 SVG iconography (cog for Settings, sun/moon for Light/Dark, outline list, bookmark, compare, help); anchors the Outline drawer on the right beneath its button; and removes the colliding top-left HUD mode pill.
- **Cohesive Embedded Settings, Zero-Black-Flash Rendering, Working Shortcuts & 500-Repo Multi-Org Constellation (`admin/admin.{css,js}`, `admin/darkmatter-superstructure-adapter.js`, `workspace_mesh3d.js`, `workspace_substrate.js`, `workspace_shell.js`):** Embeds Connect org/repo, Add repository, Add Contributor, and Add Overseer inline inside `.settings-content` via `#admin-settings-subview-host`; normalizes Install and Agent Prompt copy-snippet boxes onto `.dm-snippet-box`; synchronizes Light/Dark appearance bidirectionally; repaints WebGL2 synchronously inside `resize()` and floats `#inspector-panel` without reflowing `.stage-grid` so overlays never flash black; fixes `hasOpenHostModal()` so all keyboard shortcuts work reliably; and adds continuous zoom into the 500-repo/multi-org 3D Galaxy Constellation with the sleek Isolator (`F` / `Shift+click`), sign-in constellation landing, and bounded live delta pulses without touching any marketing page, `sitemap.xml`, `robots.txt`, or `llms.txt`.

## Darkmatter Pass 2 Cohesive Design System, 3D Craft & Live GitHub Commit History Bundle (`20261214-darkmatter-ux-pass2`)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `cb58dcab564bd5546c8296be474fe74fb0901708` (`asset_release: "20261214-darkmatter-ux-pass2"`, `source_clean: true`) and advances the shared v5.0.0 Morphogenesis frontend to `source_commit: "ba255ec5edc39a167e94035bf3df4e3a8cafdce0"`:
- **Versioned Shared Frontend Continuity (`darkmatter/morphogenesis/ba255ec5edc39a167e94035bf3df4e3a8cafdce0/`):** Publishes the 18 revision-addressed shared files (`darkmatter-superstructure-manifest.json` plus all 17 allowlisted renderer and workspace modules) alongside the matching stable `darkmatter/morphogenesis/` paths while retaining earlier revision directories (`5f34c031...`, `75bb4718...`, `6662c182...`, `61d5647d...`, `189f781a...`) so active browser tabs finish loading without skew.
- **Unified Obsidian & Gallery Alabaster Settings Design System (`admin/admin.css`, `darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`):** Aligns Settings, Onboarding, Expansion, and Confirmation modals onto Darkmatter's Obsidian (`#070b13`, `#0d1423`, `#45d3c5`) and Gallery Alabaster (`#f5f2ea`, `#faf8f3`, `#0e7c7b`) palette with translucent glass drawers, optical teal glass `.ds-btn-primary`, borderless `.ds-btn-ghost`, restored `#admin-repo-detail-capacity` and `#admin-assign-seat-role` inside Repositories, and inline `#admin-limits-disclosure` inside Billing & Usage.
- **Single-Engine 3D Craft, Workflow Isolation & Browser-Direct Commit History (`workspace_mesh3d.js`, `workspace_shell.js`, `workspace_planar.js`, `superstructure_controller.js`, `admin/admin.js`, `admin/darkmatter-superstructure-adapter.js`):** Eliminates duplicate legacy WebGL2 startup when the v5 workspace is primary, adds chamfered 3D component geometry and smooth `uVeilClear` hover veil animation, isolates workspace hotkeys behind `hasOpenHostModal()`, resets the cloud adapter cleanly on organization switch and repository add/drop, adds z-ordered `Escape` and backdrop dismissal for host overlays, humanizes Billing & Usage labels, and hydrates live Spacetime epochs and Custody contributions directly from GitHub in browser memory without touching any marketing page, `sitemap.xml`, `robots.txt`, or `llms.txt`.

## Darkmatter Unified Auth Source Access, Settings Drawer & Spatial UX Overhaul Bundle (`20261214-darkmatter-source-auth-fix`)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `e45646eb796779a6514a406f555533c811e6eb9e` (`asset_release: "20261214-darkmatter-source-auth-fix"`, `source_clean: true`) and advances the shared v5.0.0 Morphogenesis frontend to `source_commit: "5f34c03101c571db3ca97d9f59b79dd382b17fdd"`:
- **Versioned Shared Frontend Continuity (`darkmatter/morphogenesis/5f34c03101c571db3ca97d9f59b79dd382b17fdd/`):** Publishes the 18 revision-addressed shared files (`darkmatter-superstructure-manifest.json` plus all 17 allowlisted renderer and workspace modules) alongside the matching stable `darkmatter/morphogenesis/` paths while retaining earlier revision directories (`75bb4718...`, `6662c182...`, `61d5647d...`, `189f781a...`) so active browser tabs finish loading without skew.
- **Seamless Sign-In Source Access & Multi-Org Settings (`cloud-flow.js`, `admin/admin.js`, `admin/darkmatter-superstructure-adapter.js`, `admin/admin.css`, `darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`):** Requests allowlisted `scopes=repo` automatically during initial GitHub PKCE sign-in, preserves the tab-scoped GitHub token (`gh_source_session` in `sessionStorage`) across reloads with fail-closed cleanup on sign-out/401/hostile fragments, wires multi-org onboarding (`verifyOnboardingRepos`) and the Settings slide-over drawer (`#btn-host-menu`, `#admin-drawer-org-switcher`, `+ Connect org / repo`, `#admin-capacity-plan-box` overage planning and threshold jump) while restoring active repository selection across OAuth returns.
- **Closed Hover-Transparent 3D Formation Envelopes & Noise Reduction (`workspace_mesh3d.js`, `workspace_shell.js`, `superstructure_controller.js`, `workspace_amnion.js`, `workspace_planar.js`, `workspace_substrate.js`, `workspace.css`):** Replaces open-bottom 3D mesh half-domes with closed bottom-to-top superellipsoid manifolds (`addFormationShell`) and hover interior transparency reveal (`veilClear` in `SHELL_FS`), hides the permanent bottom-left `#capability-banner` and default QA conformance pill, simplifies Amnion and Inspector presentation (collapsible `<details class="insp-details">`), and removes internal issue tags without touching any marketing page, `sitemap.xml`, `robots.txt`, or `llms.txt`.

## Darkmatter Browser-Direct Source, Spacetime & Custody Parity Bundle (`20261214-darkmatter-source-spacetime-custody`)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `518a3ca974a225bced3ebc32a4a7f15962af705d` (`asset_release: "20261214-darkmatter-source-spacetime-custody"`, `source_clean: true`) and advances the shared v5.0.0 Morphogenesis frontend to `source_commit: "75bb47184ecd931ba80e64f1620ef4b070492537"`:
- **Versioned Shared Frontend Continuity (`darkmatter/morphogenesis/75bb47184ecd931ba80e64f1620ef4b070492537/`):** Publishes the 18 revision-addressed shared files (`darkmatter-superstructure-manifest.json` plus all 17 allowlisted renderer and workspace modules) alongside the matching stable `darkmatter/morphogenesis/` paths while retaining earlier revision directories (`6662c182...`, `61d5647d...`, `189f781a...`) so active browser tabs finish loading without skew.
- **Browser-Direct Read-Only Source, Spacetime & Custody (`admin/darkmatter-superstructure-adapter.js`, `admin/admin.js`, `workspace_substrate.js`, `workspace_planar.js`, `workspace_mesh3d.js`):** Separates backend `sourceFree: true` from optional browser-direct read-only GitHub reads (`browserSourceAvailable`), renders `observed_at_epoch`, single-epoch `indexed_idle` datum nodes, and retained observations in Spacetime, projects real `short_sha`/timestamp/component epoch metadata, and populates Custody overlay bindings and observed contribution records without altering any marketing page, `sitemap.xml`, `robots.txt`, or `llms.txt`.

## Darkmatter WebGL2 Fallback, Evidence Substrate & Admin Renewals Bundle (`20261214-darkmatter-webgl2-cloud-todos`)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `75f4e8083dce4bbea4f7a5db2caa32c303650088` (`asset_release: "20261214-darkmatter-webgl2-cloud-todos"`, `source_clean: true`) and advances the shared v5.0.0 Morphogenesis frontend to `source_commit: "6662c1825f61ebbd07d07966bc58c9112a16b830"`:
- **Versioned Shared Frontend Continuity (`darkmatter/morphogenesis/6662c1825f61ebbd07d07966bc58c9112a16b830/`):** Publishes the 18 revision-addressed shared files (`darkmatter-superstructure-manifest.json` plus all 17 allowlisted renderer and workspace modules) alongside the matching stable `darkmatter/morphogenesis/` paths while retaining earlier revision directories (`189f781a...`, `61d5647d...`) so active browser tabs finish loading without skew.
- **Accessible WebGL2 Degradation & Host Posture (`workspace_mesh3d.js`, `workspace_shell.js`, `workspace_substrate.js`, `workspace_amnion.js`, `superstructure_controller.js`):** Replaces blank-canvas WebGL2 failures with a keyboard-accessible fallback surface and structured diagnostics (`webgl2_unavailable`, `fallbackReason`), enforces read-only host posture in Cloud sessions, hardens evidence substrate normalization, and wires Amnion Cloud todo handoff (`submitDecapodTodoFromAmnion`) strictly as presentation over server-authorized APIs.
- **Admin Billing Renewal Inventory & Marketing Isolation (`admin/admin.{js,css}`, `darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`, `metrics/metrics.js`):** Renders `#admin-renewal-inventory` from server-supplied billing data while leaving all nine canonical marketing documents, `sitemap.xml`, `robots.txt`, and `llms.txt` untouched.

## Unified Obsidian Masthead & Metacognition Sub-Site Architecture (`20261214-metacog`)

All nine website-owned canonical HTML pages and stylesheets (`?v=20261214-metacog`) now share one unified Obsidian-cover-to-Gallery-Paper architectural pattern without adding runtime dependencies, external scripts, or touching any of the 64 `cloud-app-manifest.json` compiled portal files:
- **Homepage & CLI Switcher (`index.html`, `main.js`, `styles.css`):** `.hero-stage` introduces `.hero-kicker`, vermilion `Metacognition` display typography, `.hero-trace-wrap` (`CLOSED-LOOP METACOGNITION`), and a fourth `installBrew` (`Darkmatter Brew`) option in `main.js` (`installMeta.brew`) copying `brew install decapodlabs/tap/darkmatter && darkmatter` alongside `Cargo binstall`, `Cargo source`, and `Nix + Cachix`. `#architecture` distinguishes single-user multi-agent local runs (Homebrew Darkmatter + Amnion `initialize decapod` or standalone `decapod init`) from multi-user shared repository databases accessed through the Darkmatter web app, with zero `"Jira"` or internal infrastructure names disclosed.
- **Decapod Monograph (`decapod.html`, `styles.css`):** Opens with `.nav-obsidian` and `.decapod-cover` (`Externalized metacognition. Verify the work.` + 4-chapter `.decapod-chapter-index`) above a full-bleed sticky `.decapod-jump-nav` rail. All four chapters (`#thesis`, `#proof`, `#evolving-context`, `#research`) render via seamless `1px` hairline matrices, horizontal-rule tables, obsidian `.launch-proof` and `.research-paper-panel` stages, and a collapsed-by-default `.decapod-disclosure` for historical PR #2 probes while preserving every `#187`, `#132`, and `check-launch.ts` DOM ID and verification string verbatim.
- **Products, Trust & Founder Essays (`products.html`, `trust/index.html`, `trust/trust.css`, `trwa.html`, `teea.html`, `tbop.html`, `tecr.html`, `tecr.css`):** All four founder essays pair `.nav-obsidian` and `.letter-masthead` (`#07080a` architectural grid) with gallery-paper serif typography (`.letter-body` preserved verbatim) and an obsidian `.letter-next` reading module. `trust/index.html` and `products.html` adopt matching obsidian covers and hairline matrices while preserving every Trust Contract `1.0.2` disclosure and `products.html`'s Darkmatter / Decapod / Clack triptych.

## Obsidian & Gallery Paper Architectural Design System (`20261214-obsidian`)

All nine website-owned canonical HTML documents (`index.html`, `products.html`, `decapod.html`, `clack/index.html`, `trust/index.html`, `trwa.html`, `teea.html`, `tbop.html`, `tecr.html`) and stylesheets (`styles.css`, `tecr.css`, `trust/trust.css`, `clack/clack.css`) share a unified `?v=20261214-obsidian` static design system built on self-hosted `Geist` and `Geist Mono`, cinema-obsidian (`#07080a`) stages, Swiss gallery paper (`#fafaf8` / `#ffffff`) reading surfaces, hairline matrix grids, and a static five-column architectural footer (retiring `site-footer-pinned`):
- **Homepage Flow (`index.html`, `styles.css`, `main.js`):** Opens on the obsidian `.hero-stage` (`#quickstart` CLI switcher and copy control, three-step governance loop) and transitions seamlessly into `#darkmatter-film` (displaying strictly `h2#darkmatterHeading` `"Darkmatter"` and the `youtube-nocookie.com` iframe beneath it). Below the cinema fold, gallery-paper bands present `#film` (`assets/decapod-showcase.mp4`), `#two-agents-film` (`assets/decapod-two-agents-studio-v2.mp4`), `#architecture` (four-layer `.flow-stack`, `.arch-compare-matrix` reconciling `v0.183.0` standalone CLI/RPC and embedded Rust library / `Pincher v0.3.1` status, `.boundary-columns`, `.work-examples`, and `.pillar-band`), `#features` (`.capability-matrix-top` + `.capability-matrix` covering all 14 repo-native capabilities), `#swarms` (`[data-swarm-carousel]` over the three Ghostty terminal captures), and `.closing-stage`.
- **Sub-Site Alignment (`products.html`, `decapod.html`, `clack/index.html`, `trust/index.html`, `trwa.html`, `teea.html`, `tbop.html`, `tecr.html`):** All canonical pages share the five-item single-row `<header class="nav">` (`Architecture`, `Features`, `Products` dropdown ordered `Darkmatter`, `Decapod`, `Clack`, `Docs`, `Darkmatter`, plus `GitHub`) and the static `.footer-monument` footer linking `/trust/index.html`. `products.html` presents Darkmatter, Decapod, and Clack as a unified hairline three-column triptych; `decapod.html` promotes `.decapod-jump-nav` outside `.decapod-hero` for continuous sticky section navigation; `clack/index.html` retains its deep-sea `#071920` / `#9ef0d2` palette; and the four founder essays share refined `tecr.css` typography and cross-essay `Continue Reading` links.
- **Fail-Closed Verifier & Untouched Cloud Boundary (`scripts/check-site.ts`, `llms.txt`, `tests/seo_discovery_201_test.ts`):** `assets/public-pricing.json` and `assets/darkmatter-v5.0.0.webp` are deleted from the repository. `scripts/check-site.ts` fails closed on `unexpected_public_pricing_asset`, `forbidden_public_pricing_leak`, and `forbidden_explore_change_reference` across `index.html`, `products.html`, and `llms.txt`. All 64 `cloud-app-manifest.json`-pinned assets (including `darkmatter/*`, `admin/*`, `cloud/*`, `pricing*`, `signup/*`, `metrics/*`, and `404.html`) remain byte-identical and untouched.

## Darkmatter discovery bundle distribution (`20261213-darkmatter-seo-discovery`, #201, #141)

`cloud-app-manifest.json` pins 64 compiled static portal assets exported verbatim from clean upstream revision `e12a190d45b723ca5fa94c1e8a2c15c4b830611b` (`asset_release: "20261213-darkmatter-seo-discovery"`, `source_clean: true`), adding Open Graph and Twitter social discovery metadata to `darkmatter/index.html` and stamping the cohesive release identifier across all 9 portal HTML documents, `cloud-flow.js`, and `pricing.js` while leaving the shared 17-file v5.0.0 renderer and `ratelimit-v0.3.1` preview unchanged.

## Darkmatter-first acquisition, static walkthrough, and public price boundary (#205, #206, #207, #201)

`index.html`, `products.html`, `styles.css`, and `main.js` compose the public acquisition layer while keeping all compiled Darkmatter portal assets (`cloud-app-manifest.json`) strictly read-only from upstream exports:
- **Opening experience & product directory (`#205`, `#201`):** `index.html` leads with post-agent change inspection (`Your agent finished. What changed?`), linking directly into `#explore-change` and `https://decapodlabs.ai/darkmatter/` alongside the account-free `#quickstart` local install block. `products.html` and the shared `Products` dropdown across all 9 canonical pages place Darkmatter first, followed by Decapod and Clack.
- **No-account evidence walkthrough (`#206`):** `#explore-change` renders static HTML + `<noscript>` fallbacks enhanced by `main.js` (`globalThis.DecapodSiteWalkthrough`) reading `assets/decapod-two-agents-studio-v2-evidence.json` (Signal) and `assets/darkmatter-v5.0.0-evidence.json` (Twelve Frames) fail-closed with zero unsafe DOM sinks.
- **No public pricing surface on marketing pages:** The `#cloud` section, pre-auth pricing estimator (`#teamPriceEstimator`), and JSON-LD paid seat offers have been removed from all public marketing pages (`index.html`, `products.html`, `llms.txt`). `scripts/check-site.ts` fails closed if public pricing figures or `#cloud` links reappear in marketing documents and transitions the verifier so the follow-up PR deletes `assets/public-pricing.json` cleanly under accepted-base Pass 1 verification.

The generated Settings UI presents Contributor and Overseer seats by repository. The hosted service owns role assignments and the spatial workspace remains the primary interface.

Portal host controls remain outside the canonical shared renderer. The portal routes the brand action into the existing v5 repository chooser and mounts the public film iframe only for a signed-out activation.

## Darkmatter sign-in and team plans

The deployed v5 renderer and sample remain pinned. Account pages, handoff routes and scripts are regenerated together from the same committed upstream source and verified against cloud-app-manifest.json.

## Darkmatter on YouTube

index.html embeds the Darkmatter video through youtube-nocookie.com. styles.css reserves responsive space. main.js observes the iframe to keep the fixed footer off the player. The local films use separate HTML video controls.

## Native Runtime, Reference-Host & Readback Assurance Surfaces (`#187`)

Static presentation across `index.html`, `decapod.html`, `trust/index.html`, `proof.html`, `styles.css`, and `llms.txt` reconciles public architecture and assurance boundaries against released `Decapod v0.183.0`, `Dactyl v0.26.0`, and `Pincher v0.3.1` artifacts without adding backend logic, new pages, or commercial changes:
- **Homepage Packaging & Host Execution Boundary (`index.html#architecture`, `styles.css?v=20261210-native-assurance-187`):** Preserves the four-layer operating model, Darkmatter top-nav entry, `cargo binstall decapod && decapod init` quickstart, and Local vs. Cloud offerings while updating `.arch-modes` to separate supported standalone CLI/RPC (`v0.183.0`) from the released embedded Rust library API (`LibraryRpcRequest`, `execute_library_rpc`, `evaluate_prompt_library`) and reference-host observations (`Pincher v0.3.1`, pinned `decapod = "=0.180.4"`). Explicitly states that the host remains the execution driver and security boundary, native linkage is not proof of authority or mandatory interception, `#2235`/`#2214` remain open, and no upstream third-party vendor ships native embedding.
- **Product Assurance & Qualification Matrices (`decapod.html#security-assurance`, `#native-runtime-matrix`, `#storage-and-readback`):** Upgrades the causal execution baseline to `Decapod v0.183.0` and `Dactyl v0.26.0` (preserving historical `v0.173.0`/`v0.23.0` control records), introduces the source-backed `verified`/`partial`/`blocked`/`unsupported` qualification matrix styled by `.assurance-status` variants in `styles.css`, states Study F (`accountable-agentic-execution#20`/`#22`) hypothesis/protocol and measurement non-equivalences, and separates physical storage (`.decapod/data/decapod.db` and supported hosted profiles), release-pinned provisional 36-table logical inventory (`docs/datastore-v2/logical_contract_v1.json`, `#2277`), and non-authoritative `decapod observe *` readback (`read_only: true`, `authoritative: false`, `#2239`) with an exact-source `v0.183.0` history-vs-applicability example and `.decapod-readback-pre` mobile-safe wrapping.

## Cross-Task Evolving Context Presentation (`decapod.html#evolving-context`, `#132`)

`decapod.html#evolving-context` (styled by `styles.css?v=20261210-evolving-context`) extends the existing static Decapod product page with a purely static editorial and technical walkthrough between `#proof` and `#research` without introducing any operational graph explorer, frontend application, runtime backend, or changes to `cloud-app-manifest.json` routes:
- **Static Editorial & Flow Architecture (`.context-flow-diagram`, `.context-qa-grid`, `.context-cli-pre`, `.context-status-badge`):** Renders a responsive 4-step context-evolution diagram (desktop grid collapsing to single-column vertical flow at `max-width: 820px`), a verified 3-agent `Decapod v0.183.0` CLI/RPC walkthrough using `.decapod-proof-arc`, four comprehension boundary cards (shared vs. isolated, contradiction/supersession, non-proof graph edges), an engineering-state authority table, and a backend qualification table carrying explicit `local verified`, `not demonstrated`, and `planned` status badges.
- **Repository-Owned Relational Index & Strict Entrypoint Framing:** Describes `.decapod/data/decapod.db` as a relational, graph-shaped index over governed history linked to the released `v0.183.0` `docs/datastore-v2/logical_contract_v1.json` contract (`23` typed directed multigraph relationships across `5` canonical paths, `specified_pending_hosted_parity` for read-side Cloud observation) and `dactyl-db v0.26.0`, while keeping all agent access strictly on `decapod` CLI / `decapod rpc` and preserving Decapod's mdBook source boundary in `DecapodLabs/decapod`.

## Darkmatter v4.0.0 & `/darkmatter/` Static Publication (`20261208-darkmatter-v40`, `propodus@6680f3a6`)

`cloud-app-manifest.json` pins 24 SHA-256-verified static assets exported verbatim from clean `DecapodLabs/propodus@6680f3a6053dbaa51a8911674d55a7ebea6593bf` (`asset_release: "20261208-darkmatter-v40"`, `source_clean: true`), upgrading `admin/darkmatter-ui.js` (`VERSION = '4.0.0'`) and `admin/darkmatter-ui.css` to the Darkmatter v4.0.0 spatial Manifold and calm Horizon design system while stamping the `20261208-darkmatter-v40` cache identity across `darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`, `cloud-flow.js`, `pricing.js`, `cloud/index.html`, `pricing.html`, `pricing/index.html`, `signup/index.html`, `metrics/index.html`, and `404.html`. All authentication, billing, and repository authorization remain strictly server-side, with local-only Go Pro and Amnion controls suppressed in hosted read-only Cloud mode.

## Darkmatter v3.2.0 & `/darkmatter/` Static Publication (`20261205-darkmatter-v32`, `propodus@3712fab7`)

`cloud-app-manifest.json` pins 24 hashed static assets exported verbatim from clean `DecapodLabs/propodus@3712fab74e83602e8fe491449b0f5bfcac2fca2c` (`asset_release: "20261205-darkmatter-v32"`, `source_clean: true`), adding `darkmatter/index.html` (byte-identical to `admin/index.html` and `cloud/admin/index.html`), upgrading `admin/darkmatter-ui.js` and `admin/darkmatter-ui.css` to Darkmatter `3.2.0`, extending `cloud-flow.js` and `admin/admin.js` for `/darkmatter/` org routing and allowlisted `/admin/` OAuth callback return to `/darkmatter/`, and routing post-signup/payment activation (`signup/signup.js`) and signed-in `/cloud/` entry (`pricing.js`) to `/darkmatter/` while keeping all authentication, billing, and repository authorization strictly server-side.

## Homepage Governance Role & Packaging Architecture Section (`#153`)

`index.html#architecture` (styled by `styles.css?v=20261205-architecture-153`) extends the existing `.section-band.is-paper` operating-model section with three tightly scoped, static presentation elements while preserving all existing hero quickstart commands (`cargo binstall decapod && decapod init`), videos (`#film`, `#two-agents-film`), navigation, footer links, and document IDs:
- **Four-Layer Operating Model (`.flow-grid` / `.flow-diagram`):** Separates responsibilities across engineer intent (`Your idea`), coding-agent execution (`Your coding agents`), governance adjudication (`Decapod kernel`: `Intent · Custody · Trajectory · Proof`), and versioned storage/checks (`Repository & CI`: `.decapod/`, Git worktrees, verification checks).
- **Current vs. Intended Native Integration (`.arch-modes`, `.arch-compare-grid`, `.arch-topology`, `.arch-proposals`):** Places `Standalone executable (current)` (`Shipped today` badge) beside `Native runtime module (intended)` (`Proposed architecture` badge) with matching single-row desktop and stacked vertical mobile topology strips, followed by links to public proposals (`DecapodLabs/decapod` Discussions `#1556` and `#2205`, Codex RFC `#65305`) explicitly qualified as non-binding engineering proposals rather than upstream vendor commitments.
- **Post-Dispatch & Credential Boundaries (`.boundary-grid`, `.boundary-card`):** Pairs the post-dispatch coordination boundary (agent-facing TODO/custody vs. optional external trackers) with model-execution separation, zero model-provider OAuth token requirements for local governance (linking `#cloud` and `/trust/index.html`), and honest enforcement limits linking `/decapod.html#proof`. `llms.txt` mirrors these exact boundaries for agent consumers.

## Darkmatter v3.1 Manifold Normalization Update (`20261204-cloud-entry-scope`, `propodus@9044f2d2`)

`cloud-app-manifest.json` pins 23 hashed static assets exported verbatim from clean `DecapodLabs/propodus@9044f2d2f322468eee9271a75f79d8492b5b4fcb` (`asset_release: "20261204-cloud-entry-scope"`, `source_clean: true`), updating `admin/admin.js` with `normalizeCloudManifoldPayloadPure` so live `manifold.overview.v1` and `manifold.revision_delta.v1` structural projections normalize active components, full 40-character SHAs, delta status/metadata, short-SHA scrubbing, and `spec_citations`/`exported_contracts` lineage entries without changing the static GitHub Pages presentation boundary.

## Darkmatter v3.1 System Manifold Distribution (`20261204-cloud-entry-scope`, `propodus@933412bd`)

`cloud-app-manifest.json` pins 23 hashed static assets exported verbatim from clean `DecapodLabs/propodus@933412bdbd23dd095697f94a6e41e1531a4ab983` (`asset_release: "20261204-cloud-entry-scope"`, `source_clean: true`), upgrading `admin/darkmatter-ui.js` and `admin/darkmatter-ui.css` to the Darkmatter v3.1 `System Manifold` observatory (`renderManifoldLens`, `renderManifoldAssemblyView`, component and collision inspector panels) and updating `admin/admin.js` (`normalizeCloudManifoldPayload`, `fetchManifold`, `fetchManifoldLineage`) to request structural projections via authenticated `POST /repo-structural-projection` calls while preserving the static presentation boundary on GitHub Pages.

## Admin Freshness Honesty & Scheduled Operational Verification Distribution (`20261204-cloud-entry-scope`, `propodus@119d2270`)

`cloud-app-manifest.json` pins 23 hashed static assets exported verbatim from clean `DecapodLabs/propodus@119d22701d63991f1223dccc76e05d78542971ff` (`asset_release: "20261204-cloud-entry-scope"`, `source_clean: true`), refreshing `admin/admin.js` (measurement age and coverage honesty via `formatMeasurementAge`, `isUsageSnapshotIncomplete`, `reconciled_at`, and `measurement_coverage`), `metrics/metrics.js` and `metrics/index.html` (Scheduled Operational Verification panel reporting schedule status, missed runs, usage reconciliation freshness, and billing reconciliation lag under SHA-256 query versioning), and `signup/signup.js` (`accountSnapshot.project_details` compatibility fallback) while keeping all metering, scheduled verification runs, and authorization strictly server-side.

## Darkmatter v2.1 Cloud Console & Operations Hub Distribution (`20261204-darkmatter-v2-console`, `propodus@afeeb7aa`)

`cloud-app-manifest.json` pins 23 hashed static assets exported verbatim from clean `DecapodLabs/propodus@afeeb7aa5608c1ffc96e9bc09d75d853e577d3d7` (`asset_release: "20261204-darkmatter-v2-console"`, `source_clean: true`), replacing superseded `admin/cockpit-ui.css` and `admin/cockpit-ui.js` with `admin/darkmatter-ui.css` and `admin/darkmatter-ui.js` mounted inside `#admin-darkmatter-mount` under `/cloud/admin/` and its byte-identical `/admin/` alias. The console splits into the primary fullscreen Darkmatter observatory (`#tab-panel-darkmatter`) with authorized-only repository selector, Organization Horizon scope, and Light/Dark appearance toggle (`#admin-theme-toggle-btn`), plus the consolidated Settings shell (`#admin-settings-view`) separating Personal Preferences (`#tab-btn-preferences`) from admin-only Management (`#tab-btn-repositories`, `#tab-btn-billing`, `#tab-btn-settings`). `/metrics/` ships the `#491` Operations Hub presentation (`metrics/index.html`, `metrics/metrics.css`, `metrics/metrics.js`) while keeping authentication, observatory reads, seat/repository mutations, and operations telemetry authorization strictly server-side.

## 23-File Cockpit & Admin UX Bundle (`20261204-cockpit-admin-ux`, `propodus@7f1e1c07`)

`cloud-app-manifest.json` expands from 21 to 23 hashed static assets exported verbatim from clean `DecapodLabs/propodus@7f1e1c0762d9f80345e3be1a2abe75672a612f32` (`asset_release: "20261204-cockpit-admin-ux"`, `source_clean: true`), adding `admin/cockpit-ui.css` and `admin/cockpit-ui.js` mounted inside `#admin-cockpit-mount` under `/cloud/admin/` and its byte-identical `/admin/` alias. All 16 updated/added Cloud Web and `/metrics/` presentation files share `?v=20261204-cockpit-admin-ux` cache busting while keeping authentication, read-only cockpit queries, repository drop/seat revocation, and operations metrics authorization strictly server-side.

## Customer Transition Continuity & Alias Parity (`propodus#477`, `3369faef`, `20261204-initialization-copy`)

`cloud-app-manifest.json` pins clean `DecapodLabs/propodus@3369faeff5b83658b8a8e2728ec687c78a7ad07e` (`asset_release: "20261204-initialization-copy"`, `source_clean: true`), updating `cloud-flow.js` (`classifyCustomerTransition`, `extractRetryAfterSeconds`, `computeRetryDelayMs`), `signup/signup.js` (degraded/maintenance/capacity-limit/payment-pending/unknown-outcome state rendering via `showDegradedApiState`), and `admin/admin.js` (transition classification, `placement_generation_stale` handling, `reconcileRequired` post-drop guard, and removal of hardcoded project-origin fallbacks). Canonical routes `/cloud/` and `/cloud/admin/` share exact SHA-256 bytes with legacy aliases `/pricing/`, `/pricing.html`, and `/admin/` without redirect loops.

## Cloud Console Polish Bundle (`propodus#469`, `6418308f`, `20261204-initialization-copy`)

`cloud-app-manifest.json` updates the signed 21-file bundle provenance to clean `DecapodLabs/propodus@6418308ff02d9178b0aeeafd6474cacbf4839958` (`asset_release: "20261204-initialization-copy"`, `source_clean: true`), refreshing `signup/signup.js` (`updateSignupCapacityDisplay` keeping all 4 capacity figures synchronized across selection and quote updates) and `admin/admin.js` (displaying `+800 MiB write volume` per added seat in inline expansion modals and honoring server-returned `billing_portal_available` without adding client-side policy exceptions).

## Cloud Console UX Overhaul Bundle Distribution (`propodus#465`, `ce9fea6b`, `20261204-initialization-copy`)

`cloud-app-manifest.json` pins the 21 compiled Cloud web assets exported verbatim from clean `DecapodLabs/propodus@ce9fea6bb93bfbd78803305442559f9e2b341704` (`asset_release: "20261204-initialization-copy"`, `source_clean: true`):
- **Calm Entry, Post-Verify Onboarding & 3-Tab Console:** `cloud/index.html` (mirrored to `pricing/index.html` and `pricing.html`) pairs with `pricing.css` and `pricing.js` to route sign-in and repository setup without an upfront pricing wall; `signup/index.html`, `signup/signup.css`, and `signup/signup.js` implement single-screen multi-repository verification before showing capacity and checkout; `cloud/admin/index.html` (mirrored to `admin/index.html`), `admin/admin.css`, and `admin/admin.js` provide the 3-tab Console (`Repositories`, `Billing`, `Settings`) with inline `+ Add user` and `+ Add repository` modals (`#admin-expansion-modal`).
- **Static Distribution Boundary:** GitHub Pages distributes only the verified static presentation bundle without hand edits; all authentication, repository verification, billing quotes, capacity expansion, and workspace controls remain enforced server-side.

## Signed 21-File Decapod Cloud Console Distribution (`propodus@6d9f9bf3`, `20261204-usage-observation`)

`cloud-app-manifest.json` pins the 21 compiled Decapod Cloud browser assets generated verbatim from clean `DecapodLabs/propodus@6d9f9bf3ed3c18942a49761f5ab3f6d1465694ad` (`asset_release: "20261204-usage-observation"`, `source_clean: true`):
- **Dual-Route Console & Plans Presentation:** `cloud/index.html` mirrors `pricing/index.html` and `pricing.html`; `cloud/admin/index.html` mirrors `admin/index.html`, backed by `admin/admin.css`, `admin/admin.js`, `signup/index.html`, `signup/signup.css`, `signup/signup.js`, `pricing.js`, `cloud-flow.js`, `shared/commercial-ui.css`, `metrics/*`, `404.html`, and self-hosted Geist fonts.
- **Static Presentation Boundary:** GitHub Pages distributes only the compiled static presentation bundle without hand edits. Session detection in `pricing.js` only updates button labeling; all identity verification, workspace access control, usage observation, and billing operations remain exclusively under the upstream managed API.

## Live V9 `/pricing` & `20261203-billing-live` Publication Architecture

The static GitHub Pages distribution keeps marketing presentation (`index.html`, `clack/index.html`, `proof.html`, `research/index.html`, `trust/index.html`, `tecr.html`, `trwa.html`, `teea.html`, `tbop.html`, `offerings.html`, `robots.txt`, `sitemap.xml`, `llms.txt`) strictly separated from the compiled Cloud web bundle (`cloud-app-manifest.json`, 19 hashed assets from `DecapodLabs/propodus@1989baf4b4d931bd82ae52b222b8c8c3cfc0cb80`, `asset_release: "20261203-billing-live"`, `source_clean: true`).

- **Marketing to Cloud Handoff:** All 9 shared-chrome marketing pages expose the `.nav-pricing` header chip and footer `Pricing →` link targeting `https://decapodlabs.ai/pricing`, `index.html#cloud` mirrors the live V9 `$50/mo` (`$552/yr`) per human-repository assignment terms and per-unit entitlements (`400 MiB` storage, `4 GiB` egress, `400k` monthly write ops, default-OFF paid overages), and `offerings.html` redirects cleanly to `https://decapodlabs.ai/pricing`.
- **Cloud Presentation Boundary:** `pricing.html`, `pricing/index.html`, `pricing.js`, `signup/index.html`, `signup/signup.js`, `admin/index.html`, `metrics/index.html`, `404.html`, and `cloud-flow.js` are consumed verbatim from the verified Propodus build without local hand-editing. Client-side controls in `pricing.js` calculate illustrative estimates only; authoritative quoting, GitHub PKCE sign-in, organization/repository verification, and Stripe Checkout sessions remain exclusively under the upstream managed Cloud API (`https://api.decapodlabs.ai`).

## Delegation narrative and research publishing

`index.html#architecture` introduces the shared intent, custody, trajectory, and proof contract through a working engineer’s delegated task. The case study at `proof.html` supplies an observed failure and correction for readers who want the evidence. The thesis block and research collection link to the four founder essays. All four share the static navigation, self-hosted assets, and essay typography in `tecr.css`. The research collection uses the same `research-essay-card` markup for each essay, in two columns on desktop and one at widths of 780 pixels or less. The case study links to `teea.html` alongside its existing evidence, and the old engineering-attention path leads readers to the updated essay. The canonical mdBook remains the product reference. The marketing site remains a publication surface with no authority to issue work, approve decisions, or produce completion receipts.

## Cloud browser bundle ingestion

The 19 Cloud browser assets listed in `cloud-app-manifest.json` come from the clean Propodus build identified in the manifest. The website verifies every published file and the shared asset release. Pricing, Signup, and Admin discover their managed browser control plane through the generated `cloud-flow.js`.

The generated owner metrics page uses the same managed project for configuration, browser sign-in and the authorized metrics query.

The `clack/index.html` header `.brand` references `/assets/logo-b.png?v=20261127-uplift`, and its in-page lazy illustration uses `logo-c.png`.

## Static search and agent discovery

`robots.txt` (disallowing `/pricing*`, `/offerings.html`, `/writing`, and authenticated routes), `sitemap.xml` (with `<lastmod>2026-11-28</lastmod>` across all 7 canonical public entrypoints including `/research/`, with `/pricing` and `/writing/` excluded), and `llms.txt` (linking `/research/` and `https://decapodlabs.ai/decapod/concepts/convergence.html`) are static GitHub Pages assets. Website-owned HTML (`index.html`, `research/index.html`, `clack/index.html`, `tecr.html`, `proof.html`, `trust/index.html`, `offerings.html`, plus `writing/index.html` redirecting to `/research/index.html`) pins `?v=20261128-research`, shares the 8-item single-row `<nav class="nav-links">` (`Architecture`, `Features`, `Showcase`, `Thesis`, `Proof`, `Research`, `Docs`, `Clack`), uses `https://decapodlabs.ai` canonical/social metadata (`og:locale=en_US`, OpenGraph, Twitter Cards, `rel="describedby"` + `rel="alternate"` `/llms.txt`), and embeds valid `application/ld+json` schemas (`Organization`, `WebSite`, `SoftwareApplication` for Decapod & Clack, `VideoObject`, `CollectionPage` on `/research/`, `TechArticle`, and `WebPage`) without fabricated reviews, performance claims, or a search action. `index.html` opens directly into `Metacognition for coding agents.` with `.hero-loop`, renames `#research` to `#thesis` (preserving `#research` alias), strips forensic boilerplate from `#proofs` while keeping `check-launch.ts` invariants, and `styles.css` styles `.research-*` layouts cleanly across `1440×900` and `390×844` (`0px` overflow).

The `/decapod/` chapter content is generated by `DecapodLabs/decapod`; commercial files listed by `cloud-app-manifest.json` are compiled from Propodus and are not rewritten here. Cloudflare-managed retrieval and Markdown conversion remain external zone configuration, not a parallel website application.

## Signed Cloud Web Artifact Distribution (`docs/cloud-app-publication.md`, `cloud-app-manifest.json`)

Compiled Decapod Cloud web presentation assets (`cloud-flow.js`, `pricing/*`, `signup/*`, `admin/*`, `404.html`, `shared/commercial-ui.css`, `assets/fonts/*`) are stamped into this repository together with `cloud-app-manifest.json` (`asset_release: 20261128-no-slop`, `source_revision: 0f60f8c7824be7edcc9c53105b3e16900b8bb691`, `source_clean: true`, warm homepage `#fff9f0`/`#17131a`/`#f05b37` tokens paired with self-hosted Geist typography, and SHA-256 digests verified by `tests/publication_provenance_test.ts` and `portal/verify-cloud-web-publication.mjs`). Upstream Propodus PR #294 (`20261128-no-slop`, atop PR #292 `20261128-hide-pricing`) eliminates all em-dashes and en-dashes across `portal/app/` and replaces `utilization` with `usage`, while preserving the `noindex,nofollow` `/pricing` redirect shells, verified SCM customer-organization filtering, and fail-closed `usageObservation` Admin states. All 8 non-Propodus website HTML pages bump `?v=20261128-noslop`, rewrite every em-dash cleanly, remove `no-ai-slop` banned words and decorative mid-sentence bolding, and pass the new deterministic zero-em-dash test in `tests/publication_provenance_test.ts`.

## IA Polish, Writing Hub, Clack Showcase & Discovery (`#103`, `#104`, `#106`, `#101`)

- `docs/design-system/content-recovery-inventory.md`, `docs/design-system/positioning-and-design-contract.md`, and `docs/design-system/first-use-research-script.md` reflect the `Architecture -> Features -> Showcase (Clack + Swarms) -> Research` scroll progression, single-row 8-link nav (`<= 1060px` horizontal strip), `→` vs `↗` arrow convention, explicit Expert Review vs Untested Hypotheses (`H1–H7`) inventory, and cross-repo ownership boundaries (`decapodlabs.github.io`, `DecapodLabs/decapod` `/decapod/`, and `DecapodLabs/propodus` `cloud-app-manifest.json`).
- `styles.css`, `index.html`, and `main.js` (`?v=20261128-clack2`) use self-hosted `Geist-Variable.woff2` and `GeistMono-Variable.woff2` (`/assets/fonts/`), zero Google Fonts requests, `prefers-reduced-motion` playback guards on both `#filmVideo` and `#clackTrailerVideo`, the single-row sticky header (`Architecture`, `Features`, `Showcase`, `Research`, `Writing`, `Docs`, `Clack`, `Pricing`, `GitHub ↗`), `#architecture` with PR #109 examples & 4 core cards, `#features` with all 14 visible capability cards (zero `<details>`), `#showcase` featuring the bespoke deep-sea Clack Showcase Theater (`.clack-stage` bounded to `max-height: clamp(250px, 39vh, 355px)` on desktop so video, pills, and bottom CTA deck fit above the pinned footer, wrapping `.clack-stage-tabs` cleanly below `680px` so all 3 tabs stay visible on `390px`, enforcing `CLACK_START = 3.35` with poster reveal and custom `ended` loop in `main.js` to skip the `0..3.3s` intro cleanly without URL `#t=` fragment checks failing `check-site.ts`, 4 `data-clack-seek` live scene pills `3.35`/`5.8`/`18.3`/`21.8`, and 3-mode `role="tablist"` switching across Gameplay Trailer `0:27`, `/clack/agents-mode.webp`, and `/clack/siltwick.webp` with zero duplicate photos) followed by `#swarms`, `#research`, `#cloud`, contextual bottom `#proofs`, sleek pinned footer (`10px 0` desktop, `8px 0` mobile), and `.writing-*` hub styles.
- `writing/index.html`, `proof.html`, `trust/index.html`, `trust/trust.css`, `tecr.html`, `tecr.css`, `offerings.html`, and `clack/index.html` share `?v=20261128-clack2` chrome, syncing the single-row 8-link `<header class="nav">` and `Writing`/`Clack` footer while preserving `proof.html` as `Observed Autonomous Execution: Case Study & Evaluation Record`, verbatim Rework essay with `← All Writing` back-link, Trust `v1.0.1` delivered-privacy invariants, and `Clack-0.11.2-macOS-arm64.dmg` download integrity.
- `robots.txt`, `sitemap.xml` (including `/writing/`), and `llms.txt` advertise public pages and live `/decapod/sitemap.xml` and `/decapod/llms.txt` documentation discovery endpoints.

## Privacy & Trust Contract Surface (`trust/index.html`, `trust/trust.css`, `tests/trust_privacy_contract_test.ts`)

`trust/index.html` is a static semantic HTML page styled with `styles.css` and `trust/trust.css` using the existing Decapod Labs typography and palette, with zero third-party scripts, tracking pixels, or analytics beacons. `tests/trust_privacy_contract_test.ts` scans every `.html` and `.js` asset in the repository to fail closed on third-party trackers, external `<script src>` embeds, fingerprinting scripts, missing contract metadata/disclosures, or missing footer links.

Cloudflare’s host-scoped Configuration Rule disables Web Analytics browser injection for Decapod routes, with the Clack path explicitly outside the rule. Network Error Logging is an independent edge feature. `docs/website-egress-inventory.md` records origins and payload categories. `tests/support/delivered-website-privacy.ts` verifies actual delivered HTML and response headers independently from source checks.

GitHub Pages serves a static homepage and a dedicated pricing.html preview. Existing styles.css supplies branding and responsive layout; main.js retains film controls and install-selection/copy behavior on the homepage. pricing.js updates illustrative assignment, discount and resource-capacity controls locally; no application server or payment authority is introduced. offerings.html redirects to pricing.html. Website-owned media generation extends the existing renderer and main/manual workflow with verified real-agent launch assets.

## Direction
Keep this site purely static. Backend business logic, Auth, permissions, billing, and hosted database authority live outside this public repository.

## Current Facts
The homepage has only a navigation link and highlighted Local + Cloud entry added to its accepted content. The standalone offering page uses existing wordmark/assets/fonts and shared CSS. It exposes no checkout link or price. Local's Get started links point at the exact published quickstart; Cloud's button is native-disabled.

## Topology
```text
Visitor -> GitHub Pages -> homepage -> pricing.html -> Decapod quickstart.
Decapod Cloud is commercially live with public pricing and authenticated signup presentation bundles.
```

## Execution Path
The browser renders semantic HTML and shared CSS. Local navigation opens documentation. The disabled Cloud button has no handler, form or target. Existing homepage film/install behavior is unchanged.

## Concurrency and Runtime Model
Visitors have independent static documents. There is no shared account state, queue, worker, database transaction or browser payment state here.

## Deployment Topology
Existing branch-based GitHub Pages publication serves accepted main. Media rendering is a distinct main/manual workflow, not proof of hosted cloud readiness. No new host or domain is purchased.

## Data and Contracts
Git owns public website content, brand media, and compiled Cloud presentation bundles. The Cloud backend owns customer accounts, assignments, subscriptions, payment reconciliation, and hosted records.

## Delivery Plan
Rebase PR4 onto current site main, preserve other design changes, qualify the final informational preview through Decapod, publish it, and verify actual served content. Open the documentation entry as a coordinated PR in Decapod.

## Risks and Mitigations
Present accurate published pricing ($50/mo, $552/yr) alongside compact Local free positioning without unreleased placeholders, internal runbooks, or proprietary backend logic.

## Evidence-backed media architecture

Rust Decapod owns observation and authority separation. This repository owns the sanitized immutable event data, editorial mapping, Python/FFmpeg rendering and static presentation. scripts/render-launch.py imports the existing showcase renderer for mascot, fonts and motion helpers; assets/fonts pins licensed Lato source and digests. There is no model inference or kernel admission inside the renderer.

The render manifest binds actual movie/caption digests, event identifiers, timing and separately labelled editorial text. scripts/verify-launch.py decodes actual H264/AAC files and verifies dimensions, duration, audio, captions, fast-start containers and poster. The accepted offline Deno static-source command includes scripts/check-launch.ts, rejecting changed source witnesses, mismatched observed facts and media bytes without invoking inference, network, Python or FFmpeg.

index.html retains its teaser and adds a native controlled video with responsive source selection, poster, optional caption track and evidence links. proof.html provides inspectable scope and limitations. The existing main/manual media workflow regenerates the film and verifies encoded media. Existing initialized governance is preserved; the historical bootstrap installer runs only when project configuration is absent.

## Current accepted presentation integration

Accepted mainecd713c4 supplies the persistent responsive header, homepage Constitution copy, corrected footer logo and pricing preview with concealed dollar prices, repository/contributor controls and annual savings. Those accepted pricing and logo bytes are preserved exactly. The evidence-backed film is an additive homepage section beside the retained original teaser; its styles are scoped to launch/proof presentation. No application backend or Cloud enrollment authority is introduced.

## Explicit maintainer source-policy acceptance

The human maintainer authorized the exact025eee→7482eb verification-source transition in response to the concrete review request. GitHub commitcd2c05dfc70fe01fa374bd62110717fc4761b718 independently confirms only that one config line changed; concurrent accepted BYOA/on-demand invocation copy, Cloud limits/alerts and exact8-percent annual preview changes were preserved at its parent3e4b4ce4. The feature integrates the actual accepted target and retains its pricing bytes exactly. All eight verification-source definitions remain unchanged from reviewed759ba58b. This policy acceptance is separate from candidate proof; fresh full native validation and publication/readback remain mandatory. It is not a post-objective intervention in the archived Pi experiment.

## Stable media inputs and actual transfer-lineage recovery

The existing main-triggered media workflow re-encoded the original teaser at5fd0476f even though its creative source was unchanged. The exact accepted pre-launch teaser is restored. The workflow now compares actual before/head Git objects: copy-only changes retain all film bytes; changed witnesses regenerate only the launch review; shared renderer/font/mascot changes regenerate applicable outputs; unknown history and explicit manual runs regenerate for review. Existing committed evidence/media are always verified, and generated launch revisions remain temporary artifacts. Five actual shell/Git decision cases plus nine evidence controls pass (14 total). No new package or service is introduced.

New-task validation exposed missing commitment lineage for the actually imported launch task after its historical completion. Native federation search found its real decision and observation, but no transferred commitment. A present-time imported commitment was recorded through Decapod, explicitly labelled reconstruction with event/issue/accepted-commit sources; no node was backdated, no missing historic proof manufactured, and no validation outcome waived. The rejected report is retained.

Only the existing workflow and Python evidence-test definitions changed among the eight verification sources. The candidate inventory issha256:4e9f04d9ec00b3c9d93dbc1637340f04436f4a0acc53d7c522fe358c260b0499. Existing command/tool/argument/environment/timeout/coverage declarations are unchanged. Exact target-policy acceptance remains separate; prior7482 acceptance does not authorize this new source inventory. Native complete validation/publication and public teaser-byte readback remain required.

## Live Pi recording and case study

The homepage proof section plays the actual-run terminal recording with native controls and responsive sources. A separate evidence page plays the unchanged 56-second case-study edit, now tied to the same observed run. Both are static, website-owned media. The case-study renderer reuses the exact encoded soundtrack from the reviewed Git revision and uses the existing logo-b.png on its closing frame.

## Native Pi terminal recording at /#proofs

The homepage proof section at /#proofs plays a native Pi terminal recording. Its capture came from the live ANSI stream through a headless browser compositor with an expanded tool viewport. The separate 56-second case study uses the same observed run, original encoded audio and supplied logo-b.png. Both are static website assets. The existing teaser remains intact.

## High-contrast Pi recording and chapter links

The proof player uses a crisp 1920 × 1160 rendering of a timed real Pi PTY stream. Its 2:30 edit preserves the actual prompt, rejected validation, autonomous repair, fresh checks and exact PR admission. The matching case-study cuts retain the previous timing, soundtrack and logo. Static chapter links and captions support browser playback.

## Waystead homepage case study and hierarchy (November 18, 2026)

This is a static presentation change in `index.html` and `styles.css`: hero and teaser film → kernel value and features → Waystead game-development use case → capability catalog and active-agent screenshots → architecture → lower-page recorded proof → installation and closing. The case study is semantic HTML with responsive CSS and a typography/stack illustration, not fabricated gameplay media. Its engine stack is grounded in Waystead's maintained project README and `experiments/webgpu/README.md` (private source, no public source link).

The Godot game remains the simulation authority; WebGPU/WASM and Electron describe an experimental desktop deployment path, not a proved production renderer. The site adds no JavaScript, API, trackers, new runtime dependencies, or private repository assets. Reordering preserves existing IDs, video sources, chapter seek controls and carousel hooks. Publication requires Decapod validation and public GitHub Pages readback.

<!-- decapod:capability-overlay:persistent-state:start -->

Generated capability obligations: `persistent-state` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Persistent State Architecture Overlay

### State Ownership
- Each entity type MUST have a designated state owner
- State ownership boundaries MUST be explicitly documented
- Cross-boundary state access MUST go through defined interfaces

### Transaction Boundaries
- Multi-entity mutation atomicity and partial-failure treatment MUST be documented and proven for the selected store
- Transaction boundaries MUST be documented in ARCHITECTURE.md
- Document compensation or other partial-failure treatment if distributed operations exist

### Storage Abstraction
- Storage ownership, consistency behavior, and access boundaries MUST be explicit
- Portability or swappable implementations are project decisions, not universal requirements
- Migration and rollback treatment MUST match the selected storage technology
<!-- decapod:capability-overlay:persistent-state:end -->

<!-- decapod:codebase-contract:start -->

## Codebase Contract Snapshot

- Core modules (0): none detected
- Plugin/extension modules (0): none detected
- Build manifests (0): none detected
<!-- decapod:codebase-contract:end -->

<!-- decapod:codebase-attestation:start -->

## Codebase Attestation

- Repository signal fingerprint: `254d9297e14b0427c4c7dd1a29897464d0cea3c01406fb86a2b5313981999dbf`
- Significant implementation surfaces: `.github/` (1 files), `README.md/` (1 files), `admin/` (4 files), `cloud-flow.js/` (1 files), `darkmatter/` (120 files), `evidence/` (4 files), `main.js/` (1 files), `media/` (6 files), `metrics/` (1 files), `pricing.js/` (1 files), `scripts/` (8 files), `shared/` (1 files), `signup/` (1 files), `tests/` (8 files), `whole-system/` (2 files)
- Refreshed from the current codebase by `decapod rpc --op specs.refresh`
<!-- decapod:codebase-attestation:end -->

## Browser Asset Release Coherence & API Skew Compatibility (#70) — November 23, 2026

All Cloud-enabled HTML entrypoints (`pricing.html`, `pricing/index.html`, `signup/index.html`, `admin/index.html`) pin a unified release tag (`20261126-geist`) alongside `<meta name="decapod-flow-contract" content="1">` and `<meta name="decapod-asset-release" content="20261126-geist">`. `cloud-flow.js` exposes `ASSET_RELEASE`, `CONTRACT_VERSION = 1`, `isSupportedApiContractVersion`, `readDocumentContractMeta`, `checkPageCoherence`, `scrubSensitiveLocation`, and ephemeral `createCoherenceChannel` (`BroadcastChannel("decapod-cloud-coherence")`, zero `localStorage`, zero `CacheStorage`, zero Service Worker).

`pricing.js`, `signup/signup.js`, and `admin/admin.js` run self-contained contract and DOM-anchor coherence checks before initializing UI gates or making API requests, failing closed whenever `DecapodCloudFlow` is missing, skewed (`CONTRACT_VERSION !== 1`), or paired with incompatible HTML. `discoverRuntimeConfig` enforces `cache: "no-store"` and refuses silent fallback on explicit API contract-version mismatches (`version !== 1` or `decapod-cloud-contract-version` != `1.x`). Manifest provenance is verified by `tests/publication_provenance_test.ts`, with internal compatibility/header tests hosted in the upstream commercial repository.

## Phase 2 Browser Concurrency & Workflow Consistency Hardening (#54, #55, #56) — November 24, 2026

1. **Pricing Manifest Coherence & Cross-Tab Intent Coordination (`pricing.js`)**: Enforces release manifest coherence (`20261126-geist`) vs `<meta name="decapod-asset-release">`, clears stale cached UI state without trusting stale `live_sale_enabled` or quote values, handles stale-quote recovery via fresh `discoverRuntimeConfig` (`cache: "no-store"`), suppresses duplicate Pay clicks with `payInFlight` and `pageshow` bfcache reset, and detects cross-tab repository/cadence/checkout mismatches via `BroadcastChannel("decapod-cloud-coherence")`.
2. **Admin Request Epoch, `AbortController` & Conflict/Revocation Guards (`admin/admin.js`, #55)**: Binds session-level (`sessionEpoch`, `sessionAbortController`) and org-level (`renderGeneration`, `orgAbortController`) monotonic guards into `apiRequest`, `loadAuthenticatedAccount`, `processIncomingUrlAndSession`, `activateOrganization`, and all section loaders so switching organizations or signing out immediately aborts in-flight HTTP calls and discards late out-of-order responses. Concurrent `409` revision conflicts across `org-admins`, `org-recovery`, `resource-limits`, and `billing-overage-policy` surface conflict notices and re-fetch authoritative server revisions without auto-overwriting; `403` revocations (`admin_required`, `organization_access_denied`, `admin_revoked`) evict the revoked org from `adminOrgs`, clear sensitive workspace projections/inputs, and fail closed to `admin-denied-panel`.
3. **Signup Idempotency, Two-Tab Checkout Coordination & Bounded Reconciliation (`signup/signup.js`, `cloud-flow.js`, #56)**: Enforces in-flight locks (`enrollInFlight`, `quoteInFlight`, `checkoutInFlight`, `busy`) and persistent per-tab stable `request_id` keys (`enroll_req`, `checkout_req`) across retries, aborts stale view-scoped quote/status requests on repo switch or sign-out, coordinates active Checkout and return reconciliation across tabs via `BroadcastChannel("decapod-cloud-coherence")` (never trusting broadcasts as authorization), preserves `checkout_pending` across URL-scrubbed reloads and clears aborted back-navigations cleanly, tolerates transient `503`/lost-ack failures in `createBoundedPoller`, and enforces `pending_timeout` with `backendAuthorized=false`.

## Phase 3 & Phase 4: Provenance Projections (#72) and Presentation Integrity
1. **Reproducible, Redacted, Non-Authoritative Proof Projections (`docs/provenance-projections.md`, `tests/provenance_projection_72_test.ts`, #72)**: Inventories all published proof/case-study/evidence artifacts (`index.html#proofs`, `proof.html`, `media/launch-production.json`, `assets/decapod-*-render.json`, `evidence/pi-1758-*`), binds deterministic event and publication digests against redacted source receipts, enforces `publication_ready=false` / `merge_authorized=false` / `current_admission_applicable=false` on expired historical demonstrations, scans all published proof files against token/secret/PII leaks, and documents how projections are republished without rewriting immutable canonical archive commits (`3c6c373ea703144a2a096e7c3ad6b17c45fcdc38`).
2. **Degraded Availability Handling & Support Correlation (`cloud-flow.js`, `pricing.js`, `signup/signup.js`, `admin/admin.js`)**: Uses coherent Geist commercial release tag `20261126-geist` across all four Cloud HTML entrypoints (`pricing.html`, `pricing/index.html`, `signup/index.html`, `admin/index.html`), adds safe correlation refs and `Retry-After` handling, and surfaces clear actionable retry states without duplicate payment prompts. Internal availability SLOs and synthetic probes are maintained upstream outside this public repository.

## Public showcase gallery and first application

The homepage adds a named `#showcase` section linked from the sticky navigation and hero; Waystead is its first specific application. The case study remains editorial and static, using actual development-build screenshots under `assets/waystead-*.webp`. `main.js` owns isolated carousel controls with keyboard, arrow, dot, and touch interactions, no automatic playback or new dependencies. The existing swarm carousel, Pi proof footage, mobile header and import-free GitHub Pages deployment remain intact. A post-install callout emphasizes natural-language agent instructions. Acceptance requires existing-site static validation plus loaded image asset checks and manual cross-device layout inspection.

## Homepage structure and runtime (November 18, 2026)

The single `index.html` remains GitHub Pages static HTML: hero with the existing `main.js` Cargo/Nix install/copy controls and a lightweight action prompt, teaser, Showcase group (Waystead introduction with six screenshot states plus the startup engineering swarm), Features group (four principle cards and the 14-capability catalog), Architecture with mental-model link, secondary Pi proof, closing and footer. Existing fragment aliases are retained for `#install`, `#kernel`, `#capabilities`, and `#proof`. The screenshot `assets/waystead-waterside.webp` was derived from the user's actual captured Godot runtime, not generated marketing art. A six-item carousel is controlled by the existing `main.js` logic; no JS dependencies are introduced. Validate image presence, hash references, browser interactions and responsive hero layout before release.

## Source-grounded showcase design and desktop hero sizing

The Homepage Showcase continues to contain two independent applications under the same `#showcase` anchor: Waystead's game-engineering case and the three recorded startup-software agent swarms. The Waystead display composes the existing in-game waterside image with two user-supplied static image files, `assets/waystead-logo.png` and `assets/abaxi-logo.png`, stored directly in Git; text remains semantic HTML. CSS scopes the case layout, tonal hierarchy and responsive image placement without new runtime dependencies. The Waystead development carousel contains seven images and retains its arrow, dot, keyboard, touch and full-resolution controls.

At desktop widths, the landing hero tightens its typographic scale, whitespace and mascot size to keep the already-working copyable Cargo/Nix quickstart visible without browser zoom. Mobile remains a stacked layout. No runtime or governance behavior changes; a local-source audit does not replace exact-candidate Decapod validation or external GitHub Pages readback.

## Seven-slide image gallery and illustrated application art — November 19, 2026
Static site assets `assets/waystead-key-art.webp`, `assets/waystead-wordmark-transparent.webp` and `assets/waystead-inventory.webp` are part of this change. The first is a clearly labeled conceptual illustration, the second a transparent identity asset, and the third an actual in-game screenshot. The founder-provided playable waterside image is moved to seventh/last in the screenshot carousel. `main.js` maps each slide and caption to its matching image, with a derived count instead of an assumed six. Public hero copy explicitly includes coordinated agents on the same machine. No additional runtime, hosted service, model API or payment dependency is introduced. Publication still requires governed validation and live-site readback.

## P0 Pricing and Authenticated Signup Client Architecture — November 21, 2026
Static GitHub Pages hosting serves `pricing/index.html` at `/pricing` (preserving `pricing.html`), `signup/index.html` at `/signup`, shared classic script `cloud-flow.js`, `pricing.js`, and `signup/signup.js`. Root-relative asset paths keep `/pricing` and `/signup` functional with or without trailing slashes.

1. **Shared Pure Flow Layer (`cloud-flow.js`)**: Exposes `DecapodCloudFlow` with strict `parseRepoSlug` / `parseRepoSearch`, same-origin `sanitizeReturnUrl` / `parseSafeReturnParam`, `buildAuthAuthorizeUrl`, `isAllowedCheckoutUrl`, `validateSessionRecord`, `classifyAccessState`, `createBoundedPoller`, and `discoverRuntimeConfig` targeting the public gateway `https://api.decapodlabs.ai`.
2. **Public Pricing (`pricing/index.html`, `pricing.html`, `pricing.js`, `pricing.css`)**: Leads with Decapod Cloud (`$50` monthly / `$552` annual with volume discounts), retains a compact `Decapod Local — Free forever` option, displays validated `?repo=` intent via `#pricing-repo-banner` (`textContent` only), and routes Cloud purchases through PKCE auth initiation into `/signup`.
3. **Authenticated Signup (`signup/index.html`, `signup/signup.js`, `signup/signup.css`)**: `DecapodSignupApp.createSignupController` scrubs URL callback parameters/fragments immediately via `history.replaceState`, rejects implicit fragment tokens, holds bearer session metadata only in `sessionStorage` and ephemeral provider tokens only in JS memory, verifies GitHub org/repo ownership and multi-repo selection, invokes Checkout when enabled, and displays return-to-CLI instructions once server authorization confirms `backend_authorized=true`.
4. **Verification (`scripts/check-site.ts`, `tests/publication_provenance_test.ts`)**: `scripts/check-site.ts` preserves the accepted repository proof contract unchanged, while `tests/publication_provenance_test.ts` and `tests/trust_privacy_contract_test.ts` verify bundle manifest SHA-256 provenance, absence of pre-launch placeholders or internal operational files, and DOM/privacy safety.

## Authenticated `/admin/<org>` Organization Admin Architecture
GitHub Pages serves `admin/index.html` at `/admin/` alongside `admin/admin.css`, `admin/admin.js`, `shared/commercial-ui.css`, self-hosted Geist fonts, and shared `cloud-flow.js`, supporting `/admin/?org=<org>` and edge `/admin/<org>` subpaths.

1. **Route Parsing & Canonical Org Resolution (`cloud-flow.js`)**: `parseOrgSlug`, `parseAdminRoute`, `isAllowedAdminPathname`, `buildAdminBrowserPath`, `sanitizeAdminReturnUrl`, `buildAdminAuthAuthorizeUrl`, `listAdminOrganizations`, and `resolveAdminOrganization` enforce single-segment slug/UUID syntax, reject traversal/XSS/conflicting path-vs-query inputs, resolve `<org>` locators against server-returned `organizations`, and fail closed on unaffiliated, non-admin, or ambiguous entries.
2. **Scoped Admin Controller (`admin/admin.js`, `admin/index.html`, `admin/admin.css`)**: `DecapodAdminApp.createAdminController` scrubs URL callback parameters and fragment tokens immediately, blocks API calls prior to PKCE verification, enforces generation-guarded org-switcher isolation, handles `401`/`403` revocations immediately, and exposes 6 commercial tabs (Overview, Repositories & Seats, Members & Invitations, Policies & Limits, Devices & Recovery, Billing & Plan) plus Billing Portal handoff.

## Clack distribution page

GitHub Pages serves `clack/index.html`, its scoped stylesheet, a native 30-second 1280×720 24 fps H.264/AAC hero’s-journey gameplay trailer (`clack/clack-gameplay-trailer.mp4` encoded with `faststart`), its WebP poster (`clack/clack-gameplay-poster.webp`), synchronized WebVTT captions (`clack/gameplay-trailer.vtt`), and a native Agents Mode screenshot from the same origin. `clack/index.html` references the trailer MP4, poster, WebVTT track, and fallback download link with a matching `?v=31` cache-busting query string. The trailer sequences humble starter homes, copper mining, early combat, and the Kelp Lantern ahead of the midpoint Staff Shop Sunclaw Scepter upgrade, followed by airborne Tidehex, upgraded homes, and the Imperial Dome victory, ending on a studio closing card bearing “code with the crabs” and the Decapod Labs wordmark. The copy and download action live in the hero markup in `clack/index.html`. The hero uses the shared `assets/mascot.svg` in its lead line. The scoped `clack/clack.css` scales the mascot with the type and keeps it beside “crabs” if the lead wraps. The screenshot in `clack/agents-mode.webp` shows the shipped app with a sample project and conversation. Distribution of new builds uses public GitHub Releases on `DecapodLabs/decapodlabs.github.io`. The Clack release publisher verifies the stable source disk image and checksum, stages their fixed-name copies on a draft mirror release, and marks that release latest after both uploads are verified. GitHub resolves the static page’s latest-release links at request time. The versioned files already served under `clack/downloads/` remain available for existing direct links. Each content page uses the same static header link order. Shared rules in `styles.css` render a one-pixel underline on current non-Pricing destinations and a filled pill on current Pricing. The homepage’s `main.js` sets the location marker for its section links on initial load and when the URL fragment changes. Clack and Rework declare their page markers in their static documents. The Clack page uses the shared footer in normal document flow, leaving the install section fully visible on narrow screens. The page-level `.clack-site` scope in `clack/clack.css` supplies the same ink token to the content, sticky header, and shared footer. The header uses an opaque fill that stays consistent during scrolling. The page reuses the transparent dark-surface and white wordmarks from the shared assets directory. The header and install marks use their original alpha, and the install credit uses a responsive inline flex row. Shared CSS sizes the header and footer images and supplies the GitHub link hover treatment on Rework.

## Static metrics publication

The `metrics/` browser assets are built in Propodus. The public website publishes the generated files and their source revision and digests in `cloud-app-manifest.json`.

## Homepage coordination film

The existing introductory film section renders `assets/decapod-two-agents.mp4` and its poster below the hero. Browser-native media controls provide playback, audio, seek, fullscreen, and captions at both narrow and wide widths. The previous film-specific JavaScript controller is removed. The published evidence file ties the illustration to observed CLI, RPC, native test, and GitHub outcomes.

## Studio film presentation

The introduction and the wider two-agent feature in `index.html` use the same `.homepage-film-player` structure. The shared handler in `main.js` starts either film from its poster, transfers keyboard focus to the native player, and pauses the other film. Each video declares native controls and defers loading its stream until playback. The feature keeps its Clack poster and separate media URL.

The studio film revision ties each connector to the entrance and moving edge of its corresponding window. The worktree detail uses the same entrance ordering for its two boxes.

## Signup activation approval

The static site publishes the reviewed Cloud web bundle. The signup controller in `signup/signup.js` receives the typed activation result and maps an approval requirement to a support message.

## Contributor proof presentation

The published signup bundle includes contributor proof review in the ready repository view. The public Pages artifact holds only the presentation. The managed backend owns repository authorization and the evidence projection.

## Release-pinned security assurance presentation (#134)

`trust/index.html` (`decapod-trust-contract-version` `1.0.2`), `decapod.html` (`#security-assurance`), and `llms.txt` remain pure static assets with zero third-party scripts or em-dashes. Public claims reference official release tags and verified SHA-256 digests for `Decapod v0.173.0` and `Dactyl v0.23.0` without embedding private Propodus schema, routing, or operator details.

## Consolidated product and documentation routing architecture (arch_01m8z4ht88va7b64)

- `styles.css` defines a zero-JS CSS hover/focus-within dropdown (`.nav-dropdown`, `.nav-dropdown-menu`) under `Products` plus dedicated layout classes for `.products-page` and `.decapod-page`, with dark-surface dropdown overrides in `clack/index.html`.
- `index.html` renders the streamlined landing sequence (`#film`, `#two-agents-film`, `#architecture`, `#features`, `#swarms`, `#cloud`, closing) without `#clack-showcase`, `#thesis`, or `#proofs`.
- `products.html` presents the two-product hub (`#decapod` -> `/decapod.html`, `#clack` -> `/clack/index.html`).
- `decapod.html` hosts `#thesis`, `#proof` (native Pi TUI `#proofVideo` with `[data-proof-seek]` chapters via `main.js`, `#case-study`, `#recorded-run`, `#stale-probes`, `#security-assurance`, `#assurance`), and `#research` (`#accountable-agentic-execution`, `#tecr`, `#writings`).
- `docs/index.html`, `proof.html`, `research/index.html`, and `writing/index.html` serve static HTTP-200 meta-refresh redirects with canonical links and accessible fallback links, while `cloud-app-manifest.json` and all 19 signed Cloud web bundle files remain unmodified.

## Canonical Darkmatter v4.5.0 unified Superstructure bundle architecture (#164, #131)

- `darkmatter/index.html` is the canonical indexable Decapod Cloud shell (zero `noindex,nofollow`, `rel="canonical"` to `https://decapodlabs.ai/darkmatter/`), mounting a persistent full-viewport `#dm-stage-host` and `#admin-darkmatter-mount` with `#admin-auth-gate`, `#dm-onboarding-drawer`, and `#admin-settings-drawer` hidden by default until session state resolves. Legacy `/admin/` (`admin/index.html`) and `/cloud/admin/` (`cloud/admin/index.html`) remain byte-identical `noindex,nofollow` compatibility shells pointing `rel="canonical"` to `https://decapodlabs.ai/darkmatter/`.
- `darkmatter/morphogenesis/*` (`darkmatter-superstructure-manifest.json`, `topology_layout.js`, `spatial_query.js`, `reasoning_algebra.js`, `reasoning_program.js`, `design_space.js`, `split_comparator.js`, `morphogenesis.js`, `webgl2_engine.js`, `superstructure_controller.js`, `preview_adapter.js`, and `superstructure.css`) ships the single-source Darkmatter v4.5.0 WebGL2 Cook-Torrance GGX PBR Superstructure runtime (`darkmatter.superstructure.webgl2.pbr.v1`, `cook_torrance_ggx_pbr_superstructure`), adding analytical program DAGs (`reasoning_program.js`), Pareto design-space exploration and counterfactual sensitivity lenses (`design_space.js`), and dual-scissor split comparison (`split_comparator.js`). `admin/darkmatter-superstructure-adapter.js` (`darkmatter.superstructure.host.v1`, `EXPECTED_SUPERSTRUCTURE_VERSION = '4.5.0'`) and `admin/darkmatter-ui.js` (`VERSION = "4.5.0"`) bridge the shared runtime onto source-free Cloud endpoints while `admin/darkmatter-cloud-parity.js` preserves deterministic quantitative metrics and bounded reasoning parity.
- `cloud/index.html`, `pricing.html`, `pricing/index.html`, and `signup/index.html` serve `noindex,nofollow` compatibility pages with `rel="canonical"` to `https://decapodlabs.ai/darkmatter/`, zero meta-refresh tags, and `shared/legacy-handoff.js` (`DecapodLegacyHandoff`) to preserve allowed OAuth, checkout, invitation, and CLI query/fragment handoff parameters while stripping hostile OAuth token fragments (`access_token`, `refresh_token`, `provider_token`).
- `cloud-app-manifest.json` binds all 39 published portal assets to SHA-256 digests under `20261211-darkmatter-v450-superstructure` (`source_revision: 9c9d9ce945260aad3da8d06b2821e20007a1082a`, `source_clean: true`), while `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json` independently pins all 11 shared Superstructure modules (`darkmatter_version: 4.5.0`).

## Darkmatter inbox availability

The website serves the release-versioned, digest-bound Darkmatter package. Its governance inbox reports availability independently of returned decisions.
