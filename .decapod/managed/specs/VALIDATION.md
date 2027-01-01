# Validation

## Marketplace membership checks

The static site check compares all eight informational plugin cards with one advertised homepage membership. Each access key must match the established eligibility of that plugin. The six promotional slots must display the same 20% offer with the same plan name. The test in `tests/marketplace_access_test.ts` exercises each published name and rejects a changed tier, changed discount, missing card or duplicate. This checks the presentation only. The catalog and account service still decide availability and authorization.

## Portable evidence and continuity

Readers must be able to check the published Omnigent qualification from a clean machine. The research page, essay and machine-readable guide link the versioned bundle and both qualification reports to the same reviewed commits. The documentation renderer resolves Memoria benchmark and test citations outside its published chapters against the reviewed tree. Chapter links use the same punctuation rules as rendered headings.

The offline site check scans public text for workstation paths and verifies the documentation and research pages' local links and fragments before documentation publication. The public evidence workflow runs on every pull request and main push. Two byte-identical historical exports preserve unavailable temporary references documented in `docs/provenance-projections.md`. A different file or digest receives no exception. The offline check cannot attest remote availability, hosted agents, or deployed bytes.

## Private-Origin Docs Edit-Link Guard & Permanent Human-CLI-Strip Regression Verification (`feat_01mb1wq1rz5ec3cv`)

- **Guard 1 (`scripts/build-docs.ts`, `tests/everyday_prompts_faq_306_test.ts`):** `renderEditor` enforces explicit `ALLOWED_PUBLIC_EDIT_REPOS` (`isAllowedPublicEditRepo`) fail-closed allowlisting (`DecapodLabs/decapod`, `DecapodLabs/memoria`, `DecapodLabs/decapodlabs.github.io`, `DecapodLabs/darkmatter-releases`) so upstream private-repo slugs can never emit public `Edit on GitHub` links; automated estate test scans all rendered `docs/**/*.html` confirming zero private-origin edit or source-tree links.
- **Guard 2 (`tests/everyday_prompts_faq_306_test.ts`):** Permanently verifies that all 7 human-facing Decapod pages (`decapod.html`, `docs/decapod/quickstart/index.html`, `docs/decapod/{index,introduction,mental-model}/index.html`, `docs/decapod/workflows/{single-agent,multi-agent}/index.html`) contain zero `<pre>` blocks instructing humans to run `decapod govern`, `decapod todo`, `decapod validate`, `decapod workspace`, or `decapod init`, and zero `U+2014` em-dashes.
- **Full Estate & Governed Qualification:** Verified via `scripts/check-site.ts`, full `deno test --no-remote --no-npm --allow-read=. tests/`, untouched 106-file `cloud-app-manifest.json`, and `decapod validate --format json` (`publication_ready: true`).

## Restored Pre-`#347` Constellation Scale + Quaternion Flick/Toss, Amoeba Hover, 5-Step Hero & Pincher/Amnion 3x2 Verification (`fend_01mapc0c9cpybpbt`)

- **Static Source & Full Deno Test Suite:** Verified untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `846` local assets, `212` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, JS compiled) and `deno test --no-remote --no-npm --allow-read=. tests/` (`98 passed | 0 failed` across 20 test files), including updated `tests/darkmatter_marble_trackball_test.ts`, `tests/copy_alignment_334_test.ts`, `tests/craftsman_ui_ux_test.ts`, `tests/product_walkthrough_205_206_207_test.ts`, and `tests/site_uplift_311_318_test.ts` validating exact pre-`#347` constellation spread (`520x300` desktop / `290x240` mobile), zero marble shell/graticule, full 360-degree quaternion drag/inertia/grab-brake/reduced-motion laws, removed `#dmTitleGravityCanvas`, confined orange/blue `computeAmoebaForceField` push/pull deformation and reduced-motion freeze, exact 5-step hero DOM flow, 3-button hero row with WCAG AA `5.75:1` `.btn-dm-pro` (`#b83a14` on `#ffffff`), 6-card symmetric 3x2 `#components` grid + `products.html` Amnion & Pincher entries with official Pincher icons, `?v=20261225-amoeba` cache-bust tokens, and zero `U+2014` em-dashes.
- **Real Headless Chrome CDP Visual & Physics Audit (`1440x900` desktop & `390x844` mobile, PNGs visually inspected):**
  - Desktop hero at rest (`1440x900`, `0px` overflow, `0` console errors): `#dmMonumentPlane` `y=78..197` (`bg: rgba(0,0,0,0)`, `border: 0px`, `shadow: none`, `hasGravityCanvas: false`), `#dmHeroCopybarWrap` `y=211..267` (`14px` gap), wide-open center constellation `y=267..621` (`354px` open window, `53` nodes / `38` edges, `trackballRadius = 360`), `.dm-hero-inner` `y=621..832` (bottom ~30%), 3-button row with burnt-orange `Darkmatter Pro ($50/mo) ->` (`rgb(184, 58, 20)` / `rgb(255, 255, 255)`), `#dmScrollCue` `y=843..887` (`11px` gap below buttons, `13px` above fold).
  - Active pointer hover on `"Darkmatter"` (`#dmMonumentWord`): verified animated dueling orange/blue amoeba clipped strictly inside the letterforms (`o1` shifted `(346.87, 79.26) -> (330.49, 93.68)` and `b1` shifted `(262.82, 41.96) -> (284.21, 16.54)` over `700ms` inside `r = 140.6px`), zero background ring/box/spill, `hoveredId === null` suppressing background node highlight behind the letters, and dragging directly from `"Darkmatter"` rotated the 3D constellation with `selection === ""`.
  - Diagonal flick/toss + grab-brake + inspector + wheel scroll: fast diagonal flick launched ballistic coasting (`spinSpeed = 0.995 -> 0.338` over `220ms`, quaternion rotated `[0.955, 0.128, -0.267, -0.009] -> [0.600, -0.238, -0.747, 0.161]`, `selection === ""`), grab-brake stopped instantly (`spinSpeed = 0`), hold-pause-release stayed stopped (`0`), clicking a node opened `#dmInspector` (`research/cases`), and wheel scroll moved `window.scrollY = 650`.
  - `#components` 3x2 grid (`6` equal `395px` cards: Row 1 `top=356, cmdTop=537`; Row 2 `top=658, cmdTop=861`; all 6 icons loaded including Pincher claw), `/products.html` (`6` dock pills, `#amnion` & `#pincher` revealed at `opacity: 1` with `256x256` Pincher claw WebP decoded cleanly), and Mobile `390x844` (`0px` overflow, `#dmMonumentPlane` `y=106..153`, copybar `y=163..219`, `327px` open center window, `.dm-hero-inner` `y=546..784`, `#dmScrollCue` `y=792..836`).
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh`, record canonical `review-spec` dispositions, claims, trajectory, and cumulative checkpoint, commit cleanly on the isolated branch, pass `decapod validate --format json` (`publication_ready: true`), and open a non-draft PR preserving human merge authority.

## Darkmatter Pro Procurement Evaluation Packet & Multi-Viewport UX Verification (`code_01mapc4xza9cnqmc`)

- **Static Source & Complete Deno Test Suite:** Verified untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `854` local assets, `211` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, JS compiled) and `deno test --no-remote --no-npm --allow-read=.` (`102 passed | 0 failed` across 21 test files), including `tests/procurement_packet_test.ts` validating brief-to-site parity for Darkmatter Pro pricing/terms/subprocessors/role-separation/enterprise-review posture, negative controls forbidding fabricated certifications/SLAs/prepaid-24m ads/internal codenames/em-dashes, CSP-compliant UI hooks across `/trust/`, `/enterprise/`, and `/contact/`, unit tests for `trust/procurement-packet.js` (same-origin `.md` path allowlist, clipboard API + `execCommand` fallback, print `<details>` expand/restore), and CSS print/focus/split-grid invariants.
- **Real Headless Chrome Multi-Viewport & Print Audit (`1440x900`, `1280x800`, `768x1024`, `390x844`, plus `@media print` PDFs):** Verified all 16 route x viewport combinations across `/trust/`, `/enterprise/`, `/status/`, and `/contact/` served from the isolated worktree: `0px` horizontal overflow across `16/16` renders, `0` JS/console errors, `0` failed local asset requests, `0` broken images, `16/16` visible unoccluded footers, interactive `Copy Brief (Markdown)` copying all `14,554` bytes with live status confirmation on both `/trust/` and `/enterprise/`, visual inspection of repaired `/trust/#incident-accountability` `.trust-split-grid` and packet bars on desktop and mobile, and visual inspection of black-on-white `Page.printToPDF` outputs for `/trust/` and `/enterprise/` (`navDisplay: "none"`, `actionsDisplay: "none"`, `bodyBg: rgb(255, 255, 255)`, `bodyColor: rgb(17, 17, 17)`).
- **Governed Qualification & Post-Merge Live Pages Verification:** Refresh projections via `decapod rpc --op specs.refresh`, bind canonical `review-spec` dispositions, update claims/trajectory/checkpoint, verify `decapod validate --format json` (`publication_ready: true`), merge after green GitHub Actions CI, and confirm live `HTTP 200` on `https://decapodlabs.ai/trust/darkmatter-pro-evaluation-brief.md`, `/trust/`, and `/enterprise/`.

## Zoomed-Out 3D Darkmatter Marble & Omni-Directional Quaternion Trackball Verification (`code_01mapaavt6tecdsv`)

- **Static Source & Full Deno Test Suite:** Verified untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `836` local assets, `210` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, JS compiled) and `deno test --no-remote --no-npm --allow-read=. tests/` (`98 passed | 0 failed` across 20 test files), including `tests/darkmatter_marble_trackball_test.ts` proving exact pointer-locked drag sign conventions across all cardinal, diagonal, and inverted-pole orientations, unconstrained 360-degree vertical/compound revolutions preserving `|q| = 1` with zero NaN or gimbal lock, monotonic frame-rate-independent exponential toss damping (`30fps` vs `120fps` parity), `prefers-reduced-motion: reduce` toss suppression, zeroed grab-brake velocity, spherical shell distribution for both `site` and `darkmatter` datasets, `?v=20261225-marble` cache-bust tokens, grab/grabbing CSS ergonomics, and zero `U+2014` em-dashes.
- **Real Headless Chrome CDP Verification (`1440x900` desktop & `390x844` mobile):** Served the worktree over loopback HTTP and verified live Chrome renders and input dispatch:
  - Desktop at rest (`1440x900`): `marbleRadius = 270`, `53` nodes / `38` edges (`site`), `0px` horizontal overflow, transparent `#dmMonumentPlane` and `.dm-hero-inner` (`rgba(0, 0, 0, 0)`), `cursor: grab`, absent `#dmProvenanceBlock`, `0` console errors, `0` failed local requests.
  - Diagonal up-right drag + hold-pause-release: rotated `0.8501 rad` (`48.71 deg`), front point moved `+157.49` right (`+X`) and `-120.92` up (`-Y`), `.is-dragging` active during drag, `spinSpeed = 0` after `130ms` hold-pause release, `window.getSelection().toString() === ""`.
  - Fast Google-Earth toss + `300ms` ballistic coast + grab-brake: launched at `3.49 rad/s` around diagonal axis `[-0.6, -0.8, 0]`, continued smoothly coasting `0.8803 rad` (`50.44 deg`) over `300ms` (decayed to `1.95 rad/s`) with `""` text selection, and dropped immediately to `spinSpeed = 0` on subsequent `mousePressed` grab.
  - Dataset toggle (`darkmatter`: `39` nodes / `134` edges), real click on front-facing `.decapod/governance` opening `#dmInspector` with exact `c10d7f73` GitHub link, native wheel scroll (`scrollY = 1080`, `scrollProgress = 1`, `header.nav.is-dm-revealed = true`), and mobile `390x844` (`marbleRadius = 105.3`, `0px` overflow, `touch-action: pan-y`).
- **Governed Qualification:** Refresh spec projections via `decapod rpc --op specs.refresh`, record canonical `review-spec` dispositions, trajectory evidence, claims, and cumulative checkpoint, commit cleanly on the isolated branch, pass `decapod validate --format json` (`publication_ready: true`), and open a non-draft PR preserving human merge authority.

## Public Copy & Product-Identity Alignment (`#334`, `bend_01manp2qnqcb8wr5`)

- **Static Source & Full Deno Test Suite:** Verified untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `827` local assets, `209` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, JS compiled) and `deno test --no-remote --no-npm --allow-read=. tests/` (`85 passed | 0 failed`, including new `tests/copy_alignment_334_test.ts` and updated `tests/publication_provenance_test.ts`), verifying canonical `repo.backend = "darkmatter"` with zero `repo.backend = "cloud"` or false `hosted verified` claims, aligned `"Terminal UI for governed agent work"` Amnion copy across all 82+ site/docs HTML pages, `scripts/build-docs.ts`, `main.js`, and `llms.txt`, preserved screen-1 Darkmatter monumental order with single metacognitive autonomy sentence, retired undated `#swarms` carousel and deleted `assets/swarm-*.webp` files replaced by versioned public proof links, zero U+2014 em-dashes, zero internal codename or `Carbon/Hydrogen` leaks, and untouched `assets/site-darkmatter-projection.json` and `cloud-app-manifest.json`.
- **Governed Qualification & Post-Merge Live Readback:** Refresh spec projections via `decapod rpc --op specs.refresh`, bind canonical `review-spec` dispositions, record claims/trajectory and cumulative checkpoint, commit on the isolated branch, pass containerized `decapod validate --format json` (`publication_ready: true`, `fail_count: 0`, `blockers: []`), merge PR closing `#334` after green CI, verify `pages-build-deployment` and `Render media`, and confirm live HTTPS readback on `https://decapodlabs.ai/` and `https://decapodlabs.ai/decapod.html`.

## Responsive GitHub Sponsors Embeds on Decapod Documentation Pages (`#320`, `feat_01mams9xhnff5sn4`)

- **Static Source & Full Deno Test Suite:** Verified untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`14` documents, `700` local assets, `173` fragment links, `11` JSON-LD blocks, `72` sitemap URLs, JS compiled) and `deno test --no-remote --no-npm --allow-read=. tests/` (`75 passed | 0 failed`), including the new `#320` test in `tests/docs_portal_test.ts` validating `resolveDecapodSponsorVariant` and `renderDecapodSponsor`, exact single-embed placement across all 34 Decapod pages (`2` cards on overview and contributing, `32` buttons on all remaining pages, `0` duplicates, unique HTML IDs), `loading="lazy"` + `referrerpolicy="no-referrer"`, zero inline `style=`/`allow=`/`srcdoc`, accessible fallback link presence, non-Decapod/commercial isolation negative controls, responsive CSS contract, zero U+2014 em-dashes, and zero third-party trackers.
- **Real Headless Chrome Layout, Theme & Frames-Blocked Verification:** Served the worktree over loopback HTTP and inspected live headless Google Chrome renders across desktop (`1440x900` light and dark OS color schemes) and mobile (`375x812` and `320x700`) for `/docs/decapod/`, `/docs/decapod/contributing/`, `/docs/decapod/reference/cli/`, and negative control `/docs/memoria/`, plus CDP `Network.setBlockedURLs` (`https://github.com/sponsors/*`) frames-blocked runs: `0px` horizontal overflow (`scrollWidth === innerWidth`) across all 11 cases, zero horizontal clipping, light-theme iframe alignment under dark OS preference via `color-scheme: light`, and visible reachable fallback links when frames are blocked. Post-merge live GitHub Pages deployment remains separate from local loopback verification.
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh`, reconcile `.decapod/config.toml` `reviewed_sources_digest` if required by `scripts/build-docs.ts` changes, record canonical `review-spec` dispositions, update claims/duties/trajectory, stage and record a cumulative checkpoint, commit on the isolated branch, and pass plain `decapod validate` against `origin/main` before PR creation.

## Cohesive Design System, P0 Booking, Status, Benchmarks & Cross-Template Proof (`#311`-`#318`)

- **Static Source & Fragment Contract (`deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`):** Verified `19` canonical documents, `772` local assets, `205` fragment links, `16` JSON-LD blocks, `72` sitemap URLs, compiled JS, and `4` fragment-resolution negative controls.
- **Full Deno Regression & Qualification Suite (`deno test --no-remote --no-npm --allow-read=. tests/`):** `65 passed | 0 failed`, including `tests/site_uplift_311_318_test.ts` (booking provider allowlist, DST timezone formatting, double-submit guard, credential rejection, unconfigured fail-closed zero-fake-calendar default; 5-state status classifier; verbatim rollback and `pi-1758-20261117-01` data oracles; art performance budgets; approved copy retention), zero U+2014 em-dashes across all HTML/JS/CSS/docs/`llms.txt`, zero third-party analytics/trackers, and intact `cloud-app-manifest.json` bundle digests.
- **Real-Browser & Live Endpoint Verification:** Rendered desktop (`1440px`) and mobile (`390px`) candidate pages via headless Google Chrome over loopback HTTP and verified live read-only `HTTP 200` + `access-control-allow-origin: https://decapodlabs.ai` on `https://api.decapodlabs.ai/functions/v1/decapod-onboarding/{healthz,readyz,config}`. Production discovery-call booking remains deliberately unconfigured until the founder approves and configures the actual scheduling provider URL and availability windows.

## Browser release `20261217-convergence` Publication & Live Verification

- **Immutable 81-File Bundle & Manifest Verification:** Copy the verified 81-file `20261217-convergence` bundle from clean revision `eb22eadd474fb8b591d0fc09301bcccd118ddfca` (`source_clean: true`), verify all 81 SHA-256 digests against `cloud-app-manifest.json` and the previous `20261217-git-integrity` manifest (`81/81` files, `79` text checked, `2` binary fonts checked), and confirm matching `?v=20261217-convergence` imports across portal HTML entrypoints, `admin/admin.js`, `admin/darkmatter-repository.js`, and `tests/publication_provenance_test.ts`.
- **Static Source, Provenance, Confidentiality & Zero-Em-Dash Suite:** Run unchanged `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests`, confirming `40 passed | 0 failed | 0 skipped`, zero U+2014 em-dashes across published web assets, and zero public confidentiality violations.
- **Governed Qualification & Post-Merge Live Production Verification:** Refresh spec projections (`decapod rpc --op specs.refresh`), record all 4 canonical `review-spec` dispositions, plan approval, claims, trajectory checks, and cumulative checkpoint, pass plain `decapod validate --format json` (`publication_ready: true`, `fail_count: 0`, `blockers: []`) against `origin/main` before opening the PR. After merging to `main` and GitHub Pages deployment succeeds, verify live `https://decapodlabs.ai` manifest and all 81 served SHA-256 bytes plus real Google Chrome CDP checks across viewports `320`, `390`, `768`, and `1440` on `https://decapodlabs.ai/darkmatter/` verifying `<meta name="decapod-asset-release" content="20261217-convergence">`, signed-out Demo/Film/Access popover hover/pin/keyboard/touch/disposal lifecycles, zero `Runtime.exceptionThrown`, and zero `console.error`.

## Browser release `20261217-git-integrity` Publication & Live Readback Verification

- **Immutable 81-File Bundle & Manifest Verification:** Export clean `20261217-git-integrity` bundle from upstream `c10c50bc94f7c9312abd9d3ce6df85fd7ef5af00` (`source_clean: true`), verify all 81 SHA-256 digests in `cloud-app-manifest.json`, and verify matching `?v=20261217-git-integrity` imports across portal HTML documents, `admin/admin.js`, `admin/darkmatter-repository.js`, and `admin/darkmatter-superstructure-adapter.js`.
- **Static Source, Provenance, Confidentiality & Zero-Em-Dash Suite:** Run unchanged `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests`, confirming all site tests pass with zero failures, zero U+2014 em-dashes, and zero public/private confidentiality violations.
- **Governed Qualification & Post-Merge Live Readback:** Refresh projections (`decapod rpc --op specs.refresh`), record canonical `review-spec` dispositions, plan approval, claims, trajectory, and cumulative checkpoint, pass plain `decapod validate --format json` (`publication_ready: true`, `fail_count: 0`, `blockers: []`) against `origin/main` before opening the PR, and verify live `HTTP 200`, headers, `<meta name="decapod-asset-release" content="20261217-git-integrity">`, `cloud-app-manifest.json`, and exact served SHA-256 bytes on `https://decapodlabs.ai/darkmatter/` after GitHub Pages deployment. Static site verification and anonymous Pages readback remain distinct from signed-in live repository acceptance.

## Website Regression Test Reconciliation Verification (`#246`)

- **Reconciled Test Suite (`tests/native_runtime_assurance_187_test.ts`, `tests/product_walkthrough_205_206_207_test.ts`):** Run `deno test --no-remote --no-npm --allow-read=. tests` with zero failures and zero skips (`40 passed, 0 failed`), replacing the four pre-existing redesign-drift failures with 20 focused `Deno.test` cases across `#187` (9 tests) and `#205`-`#207` (11 tests) alongside all existing open-specs, provenance, SEO, privacy, and trust tests.
- **Unchanged Static Site Contract (`scripts/check-site.ts`):** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` unchanged (`12` documents, `408` local assets, `117` fragment links, `9` JSON-LD blocks, `16` sitemap URLs, `javascript_compiled: true`), preserving all guards forbidding `assets/public-pricing.json`, `#cloud`, `teamPriceEstimator`, retired `#explore-change` / `twelve-frames-walkthrough` anchors, and public list price leaks.
- **Behavior, Synthetic Fallback & Executable Negative Controls:** Exercise `main.js` install-method switching across all four methods (`Cargo binstall`, `Cargo source`, `Nix + Cachix`, `Darkmatter Brew`) and clipboard/selection fallback; validate retained `assets/decapod-two-agents-studio-v2-evidence.json` and `assets/darkmatter-v5.0.0-evidence.json` against positive, missing, and tampered inputs; validate `DecapodSiteWalkthrough.{validatePublicPricing, calculateTeamEstimate}` strictly on in-memory synthetic placeholder fixtures (positive math, invalid count rejection, null/malformed `unavailable: true` omission); and run executable negative controls proving mutated copies with removed destinations (`<header>` Darkmatter link, `/decapod.html#native-runtime-matrix`, `/decapod.html#security-assurance`, `/decapod.html#proof`, `decapod.html#proof` target, `#installBrew`, two-agent evidence link), removed disclosures (`The host controls execution and access.`, `It remained unmerged.`, `prefers-reduced-motion`), reordered product cards, injected `autoplay`, re-introduced `#cloud` / `#explore-change`, injected synthetic currency-per-period leaks, or non-allowlisted `DecapodLabs/<repo>` links throw cleanly.
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh`, record spec reviews, trajectory, claims, and cumulative checkpoint, commit the exact candidate, and pass `decapod validate --format json` against `origin/main` before opening the PR.

## Repository history publication

For 20261217-repository, verify the exact 81-file inventory, each digest and the release keys of the repository viewer and its evidence reader. Run the complete site tests and static source check, then qualify the exact candidate with Decapod. After publication, verify the served manifest and asset bytes. Static tests do not establish signed-in access for a particular account.

## Darkmatter Pass 11 Publication & Live Readback Verification (`20261216-darkmatter-ux-pass11`)

- **Immutable 79-File Bundle & Manifest Verification:** Run `verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 2581cf0c9e281f3a6f850b1f9424d1e21c6ebc21 --previous-manifest <pass10-manifest>` verifying `79/79` exact SHA-256 digests (`text_content_checked: 77`, `binary_structure_checked: 2`), distinct `asset_release: "20261216-darkmatter-ux-pass11"`, and coherent versioned asset query strings across all portal HTML entrypoints.
- **Static Source, Provenance, Confidentiality & Zero-Em-Dash Suite:** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/publication_provenance_test.ts tests/trust_privacy_contract_test.ts tests/website_delivered_privacy_test.ts tests/open_specs_235_test.ts tests/seo_discovery_201_test.ts tests/provenance_projection_72_test.ts`, verifying 100% SHA-256 parity across `cloud-app-manifest.json` and `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json`, `#drawer-control-plane` / `/org-control-plane` / `/agent-effective-config` / `exactDependencyGraph` Pass 11 contract bindings, zero U+2014 em-dashes across every published web asset, zero commercial confidentiality or private renderer source-locator leaks across all website assets and living specs, and preserved Layer 3 (`tiai.html`, `decapod.html`, `trwa.html`, `llms.txt`, `sitemap.xml`) and `/specs/` pages.
- **Governed Qualification & Post-Merge Live Readback:** Refresh spec projections (`decapod rpc --op specs.refresh`), record canonical `review-spec` dispositions, claims, trajectory, and cumulative checkpoint, pass plain `decapod validate --format json` (`status: "ok"`, `publication_ready: true`, `fail_count: 0`, `blockers: []`) against `origin/main` prior to PR creation, wait for GitHub Pages deployment on `main`, and verify `HTTP 200 OK` plus exact SHA-256 readback on `https://decapodlabs.ai/darkmatter/` (`darkmatter/index.html`, `cloud-app-manifest.json`, `darkmatter-superstructure-manifest.json`, `workspace_shell.js`, `workspace_substrate.js`, `darkmatter-superstructure-adapter.js`).

## Open Specifications & Schema Verification (`#235`)

- **Static Source & Sitemap Contract (`scripts/check-site.ts`):** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` unchanged (preserving `.decapod/config.toml` reviewed command/source digests), verifying all 12 core checked documents, local asset links (including `/specs/`), fragment links, JSON-LD blocks, and all 15 `sitemap.xml` canonical URLs (including the 4 new `/specs/` pages).
- **Dedicated Specification, Schema, Privacy & Confidentiality Suite (`tests/open_specs_235_test.ts` + site regression tests):** Run `deno test --no-remote --no-npm --allow-read=. tests/open_specs_235_test.ts tests/trust_privacy_contract_test.ts tests/seo_discovery_201_test.ts tests/provenance_projection_72_test.ts tests/website_delivered_privacy_test.ts` plus `tests/publication_provenance_test.ts` confidentiality/em-dash/manifest gates, verifying exact SHA-256 parity between `specs/specs.css` and all four `?v=<sha256>` links, zero duplicate IDs, zero inline/external executable scripts, valid Draft 2020-12 JSON Schemas enforcing normative invariants, zero U+2014 em-dashes across every added/modified asset, strict public-only confidentiality with negative controls, and untouched 64/64 `cloud-app-manifest.json` provenance.
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh --params '{}'`, record canonical `decapod govern plan review-spec` dispositions, record trajectory and checkpoint, commit the exact candidate, and pass plain `decapod validate` against `origin/main` before PR creation.

## Darkmatter on YouTube

Check the title, embed ID, metadata, responsive frame and absence of any subtext with media/twelve/player_test.py. Exercise playback in the actual YouTube iframe with keyboard and touch and verify both local films.

### Archived Twelve Frames

Validate the 48-second cut against the two source trees and decoded media. The 60 fps captures must retain the twelve-frame difference at 48 kHz. A clock log alone cannot establish the glint or strike. Check the versioned poster, captions and MP4, verify the first VideoObject, and exercise the shared player at mobile and desktop widths. Keep the existing intro and two-agent links usable. The archived film describes the v5 prerelease, and room-scale imagery represents a future direction. Run evidence is scoped to the captured film engine. Publication follows the verified product rollout.

## Native Runtime, Reference-Host & Readback Assurance Verification (`#187`)

- **Static Source & Regression Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (verifying 4 documents, 71 local assets, 16 fragment links, JS compilation, and launch evidence controls) and `deno test --no-remote --no-npm --allow-read=. tests/` (`16/16` passing across `tests/native_runtime_assurance_187_test.ts`, `tests/publication_provenance_test.ts`, `tests/trust_privacy_contract_test.ts`, `tests/provenance_projection_72_test.ts`, and `tests/website_delivered_privacy_test.ts`), covering exact `v0.183.0` / `Pincher v0.3.1` / `logical_contract_v1.json` provenance, all four `verified`/`partial`/`blocked`/`unsupported` matrix statuses, Study F measurement non-equivalences, zero U+2014 em-dashes, commercial confidentiality across public assets and living specs, and unique HTML IDs.
- **Live `v0.183.0` Readback & Headless Browser Checks:** Verified `decapod observe timeline --format json`, `decapod observe validation-plan --format json`, `decapod observe pr-manifest --format json`, and `decapod action matrix --format json` directly against released `Decapod v0.183.0` (`read_only: true`, `authoritative: false`, `overall_readiness: "not_proven"`, `individual_check_pass_implies_readiness: false`). Verified headless Google Chrome (`1440x900` desktop and `390x844` mobile) with zero console errors, `0px` horizontal overflow on `/#architecture`, and mobile-safe wrapping of long hash/enum code tokens on `/decapod.html#native-runtime-matrix` and `/decapod.html#storage-and-readback`.
- **Governed Qualification:** Refresh spec projections via `decapod rpc --op specs.refresh --params '{}'`, commit every modified and refreshed file 1-by-1 with `Decapod-Checkpoint` trailers, record all 4 canonical `decapod govern plan review-spec` dispositions (`ARCHITECTURE.md` and `INTERFACES.md` `updated`; `OPERATIONS.md` and `SECURITY.md` `unchanged-with-reason`), verify `decapod govern artifacts verify-checkpoints --base-branch origin/main`, and pass plain `decapod validate` on the exact committed candidate against `origin/main` before PR creation.

## Cross-Task Evolving Context Verification (`#132`)

- **Live CLI Ground-Truth Verification (`Decapod v0.183.0`):** Executed the three-agent (`agent-a`, `agent-b`, `agent-c`) isolated-worktree walkthrough directly against released `Decapod v0.183.0` in a disposable local repository, verifying `decapod data knowledge add` (`action: inserted`), `decapod data knowledge search`, `--on-conflict supersede --supersedes` (`action: superseded`), `decapod data knowledge show` preserving `"status": "superseded"`, `decapod decide` separation (`data knowledge add --kind decision` refused), `decapod data federation` trust/approval policy gates, and read-only `decapod observe context-provenance --format json`.
- **Static Source, Provenance, Confidentiality & Negative-Control Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/` (`14/14` passing), including `'Decapod page explains cross-task evolving context with verified CLI/RPC boundaries (#132)'` asserting all verified CLI snippets, explicit `local verified` / `not demonstrated` / `planned` badges, four visitor comprehension boundaries, responsive `@media (max-width: 820px)` rules, `llms.txt` indexing, zero false `hosted verified` claims, zero raw SQLite/SQL usage recipes, zero em-dashes, and zero commercial confidentiality violations.
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh`, commit every changed file independently with matching `Decapod-Checkpoint` trailers, record all 4 canonical `decapod govern plan review-spec` entries, verify `decapod govern artifacts verify-checkpoints --base-branch origin/main`, and pass plain `decapod validate` on the exact committed candidate against `origin/main` before opening the PR.

## Top-Navigation `Darkmatter` Button Verification (`code_01m94ts23gwhjgxj`)

- **Static Source & Provenance Checks:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/publication_provenance_test.ts tests/trust_privacy_contract_test.ts` (`8/8` passing, verifying 24-file `cloud-app-manifest.json` SHA-256 provenance, zero U+2014 em-dashes, commercial confidentiality gate, and `/trust/index.html` disclosures).
- **Exact Site-Wide Link Audit:** Verify `git grep -n 'nav-pricing' -- '*.html'` shows `<a class="nav-pricing" href="https://decapodlabs.ai/darkmatter/">Darkmatter</a>` on all 9 pages (`index.html`, `decapod.html`, `products.html`, `clack/index.html`, `tbop.html`, `tecr.html`, `teea.html`, `trwa.html`, `trust/index.html`).
- **Governed Qualification:** Refresh projections via `decapod rpc --op specs.refresh`, checkpoint and commit the exact candidate, pass plain `decapod validate` against `origin/main`, open and merge the PR, and verify live `https://decapodlabs.ai` after GitHub Pages deployment.

## Architecture Narrative & Visual Verification (`#153`)

- **Static Source & Hygiene Checks:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (verifying 4 documents, 70 local assets, 15 fragment links, JS compilation, and launch evidence controls) and `deno test --no-remote --no-npm --allow-read=. tests/publication_provenance_test.ts tests/trust_privacy_contract_test.ts tests/provenance_projection_72_test.ts` (11/11 passing, including zero U+2014 em-dashes and the commercial confidentiality gate across public assets and living specs).
- **Real Headless Chrome 2x Retina Visual Inspection:** Serve the isolated worktree locally on an ephemeral `127.0.0.1` port and capture 2x DPR screenshots via Chrome DevTools Protocol at `1440x900` desktop and `390x844` mobile across `#architecture`, `.arch-modes`, and `.boundary-grid`, verifying `0px` horizontal overflow (`scrollWidth === innerWidth`), matched 48px desktop topology strip height, clean vertical mobile topology flow, WCAG AA+ badge and link contrast, and unbroken heading hierarchy (`h2` -> `h3` -> `h4`).
- **Governed Qualification:** Refresh spec projections via `decapod rpc --op specs.refresh`, commit every modified file independently with `Decapod-Checkpoint` trailers, and pass plain `decapod validate` on the exact committed candidate against `origin/main` prior to PR creation.

## Darkmatter v3.1 Manifold Normalization Verification (`20261204-cloud-entry-scope`, `propodus@9044f2d2`)

- **Bundle & Live URL Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 9044f2d2f322468eee9271a75f79d8492b5b4fcb` (`23/23` PASS) pre-merge, and verify live `https://decapodlabs.ai` (`23/23` exact SHA-256 match including `admin/admin.js?v=20261204-cloud-entry-scope` and `cloud-app-manifest.json`) post-merge after `pages-build-deployment` succeeds.
- **Site, Provenance & Confidentiality Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 13 tests: 23-file SHA-256 provenance (`asset_release === "20261204-cloud-entry-scope"`), `normalizeCloudManifoldPayloadPure`, `spec_citations`, and `exported_contracts` in `admin/admin.js`, zero em-dashes, portable Cloud renderer check, and Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## Darkmatter v3.1 System Manifold Verification (`20261204-cloud-entry-scope`, `propodus@933412bd`)

- **Bundle & Live URL Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 933412bdbd23dd095697f94a6e41e1531a4ab983` (`23/23` PASS) pre-merge, and verify live versioned URLs (`admin/admin.js?v=20261204-cloud-entry-scope`, `admin/darkmatter-ui.css?v=20261204-cloud-entry-scope`, `admin/darkmatter-ui.js?v=20261204-cloud-entry-scope`), live `cloud-app-manifest.json`, and all 23 live origin digests post-merge after `pages-build-deployment` succeeds.
- **Site, Provenance & Confidentiality Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 13 tests: 23-file SHA-256 provenance (`asset_release === "20261204-cloud-entry-scope"`), Darkmatter v3.1 System Manifold UI (`System Manifold`, `renderManifoldLens`, `renderManifoldAssemblyView`) and `repo-structural-projection` wiring (`normalizeCloudManifoldPayload`, `fetchManifold`, `fetchManifoldLineage`), zero em-dashes, portable Cloud renderer check, and Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## Admin Freshness Honesty & Scheduled Operational Verification (`20261204-cloud-entry-scope`, `propodus@119d2270`)

- **Bundle & Live URL Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 119d22701d63991f1223dccc76e05d78542971ff` (`23/23` PASS) pre-merge, and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision 119d22701d63991f1223dccc76e05d78542971ff` (`23/23` PASS) post-merge after `pages-build-deployment` succeeds.
- **Site, Provenance & Confidentiality Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 13 tests: 23-file SHA-256 provenance (`asset_release === "20261204-cloud-entry-scope"`), admin usage freshness helpers (`formatMeasurementAge`, `isUsageSnapshotIncomplete`, `measurement_coverage`, `reconciled_at`), `/metrics/` Scheduled Operational Verification metrics (`schedule_status`, `missed_executions`, `usage_reconciliation_freshness`, `billing_reconciliation`), `signup/signup.js` `project_details` compatibility, zero em-dashes, portable Cloud renderer check, and Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## Darkmatter v2.1 Console & Operations Hub Verification (`20261204-darkmatter-v2-console`, `propodus@afeeb7aa`)

- **Bundle & Live URL Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision afeeb7aa5608c1ffc96e9bc09d75d853e577d3d7` (`23/23` PASS) pre-merge, and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision afeeb7aa5608c1ffc96e9bc09d75d853e577d3d7` (`23/23` PASS) plus live HTTP 200 checks on `/metrics/` assets and headless browser inspection of `https://decapodlabs.ai/cloud/admin/` and `https://decapodlabs.ai/metrics/` post-merge after `pages-build-deployment` succeeds.
- **Site, Provenance & Confidentiality Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 12 tests: 23-file SHA-256 provenance (`asset_release === "20261204-darkmatter-v2-console"`, including `admin/darkmatter-ui.css` and `admin/darkmatter-ui.js` and absence of superseded `admin/cockpit-ui.*`), fullscreen Darkmatter v2.1 observatory + consolidated Settings shell + Light/Dark toggle, `/metrics/` Operations Hub views, byte-identical legacy route aliases, zero em-dashes, and Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## 23-File Cockpit & Admin UX Publication Verification (`20261204-cockpit-admin-ux`, `propodus@7f1e1c07`)

- **Bundle & Live URL Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 7f1e1c0762d9f80345e3be1a2abe75672a612f32` (`23/23` PASS) pre-merge and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision 7f1e1c0762d9f80345e3be1a2abe75672a612f32` (`23/23` PASS) post-merge after `pages-build-deployment` succeeds.
- **Site, Provenance & Confidentiality Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 12 tests: 23-file SHA-256 provenance (`asset_release === "20261204-cockpit-admin-ux"`, including `admin/cockpit-ui.css` and `admin/cockpit-ui.js`), 4-tab `/cloud/admin/` + `/admin/` Cockpit mount, `No seats` status and `Drop repository` controls, byte-identical legacy route aliases, zero em-dashes, and Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR (`Refs #164`).

## Customer Transition Continuity & Website #164 Verification (`propodus#477`, `3369faef`, `20261204-initialization-copy`)

- **Bundle & Live URL Verification:** Run `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 3369faeff5b83658b8a8e2728ec687c78a7ad07e` pre-merge and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision 3369faeff5b83658b8a8e2728ec687c78a7ad07e` post-merge (`21/21` verified, inspecting response headers and Cloudflare edge transforms).
- **Site, Provenance & Website #164 Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 11 tests: 21-file SHA-256 provenance, byte-identical legacy route aliases (`/pricing/`, `/pricing.html`, `/admin/`), `<meta name="referrer" content="no-referrer">` and `cache: "no-store"` hygiene, `classifyCustomerTransition` degraded/maintenance/capacity-limit/payment-pending/unknown-outcome recovery states in `cloud-flow.js`/`signup/signup.js`/`admin/admin.js`, zero em-dashes, and Commercial Confidentiality gate across all routes and living specs.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## Cloud Console Polish Verification (`propodus#469`, `6418308f`, `20261204-initialization-copy`)

- **Bundle & Live Publication Verification:** Verify `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 6418308ff02d9178b0aeeafd6474cacbf4839958` pre-merge and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision 6418308ff02d9178b0aeeafd6474cacbf4839958` post-merge (`21/21` verified).
- **Site & Provenance Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 11 tests including the `800 MiB`/seat write-volume allowance in `signup/signup.js` and `admin/admin.js`, `billing_portal_available === false` gating in `admin/admin.js`, zero em-dashes, and the Commercial Confidentiality gate.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before opening and merging the PR.

## Cloud Console UX Overhaul Verification (`propodus#465`, `ce9fea6b`, `20261204-initialization-copy`)

- **Upstream & Live Publication Verification:** Run `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision ce9fea6bb93bfbd78803305442559f9e2b341704` before PR creation and `node portal/verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision ce9fea6bb93bfbd78803305442559f9e2b341704` after merge to confirm all `21/21` files match live on `https://decapodlabs.ai`.
- **Site, Provenance & UX Regression Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` verifying all 11 tests: 21-file SHA-256 provenance, calm `/cloud/` sign-in without upfront pricing slider wall, post-verify multi-repo `/signup/`, 3-tab `/cloud/admin/` with inline `+ Add user` and `+ Add repository` modals, zero em-dashes, Commercial Confidentiality gate, Trust Contract `v1.0.2`, and delivered privacy controls.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main`, verify GitHub CI/Pages checks pass, merge PR, and read back live `https://decapodlabs.ai`.

## Signed 21-File Decapod Cloud Console Verification (`propodus@6d9f9bf3`, `20261204-usage-observation`)

- **Upstream Bundle Verification:** `node portal/verify-cloud-web-publication.mjs --dir <worktree> --expected-source-revision 6d9f9bf3ed3c18942a49761f5ab3f6d1465694ad` verifies `asset_release: "20261204-usage-observation"`, `source_clean: true`, and `21/21` SHA-256 digests (`text_content_checked: 19`, `binary_structure_checked: 2`).
- **Site & Provenance Test Suite:** `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read --allow-net --allow-run --allow-env tests/` pass all 11 tests including `Published Cloud web bundle matches cloud-app-manifest.json digests and provenance`, `Zero em-dashes`, `Commercial confidentiality gate across all published website assets and living specs`, `trust_privacy_contract_test.ts`, `provenance_projection_72_test.ts`, and `website_delivered_privacy_test.ts`.
- **Governed Qualification:** Run plain `decapod validate` on the exact frozen committed HEAD against `origin/main` before pushing and opening the PR; live deployment readback on `https://decapodlabs.ai/cloud/` and `https://decapodlabs.ai/cloud/admin/` follows PR merge.

## Live `/pricing` Restoration & `20261203-billing-live` Verification (December 3, 2026)

- **Cloud Bundle Publication Verification:** Run `node portal/verify-cloud-web-publication.mjs --dir <worktree>` from the clean `DecapodLabs/propodus@1989baf4b4d931bd82ae52b222b8c8c3cfc0cb80` build and verify `cloud-app-manifest.json` reports `asset_release: "20261203-billing-live"`, `source_clean: true`, and 19/19 matching SHA-256 file digests.
- **Static Source & Provenance Test Suite:** Run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read=.` covering:
  - `tests/publication_provenance_test.ts`: pins `asset_release === "20261203-billing-live"`, verifies all 19 SHA-256 manifest digests, asserts live V9 `$50`/`$552` pricing, `400 MiB` / `4 GiB` / `default-OFF` entitlements, `Decapod Local` free-forever copy, absence of `noindex,nofollow` redirect shells or `V10` placeholders on `pricing.html` and `pricing/index.html`, and enforces zero em-dashes across every published `.html`, `.js`, `.css`, and `llms.txt` file.
  - `tests/trust_privacy_contract_test.ts`: confirms zero third-party trackers/analytics, Trust Contract `v1.0.2` invariants, and `/trust/index.html` footer continuity across all pages including `pricing.html` and `pricing/index.html`.
  - `tests/provenance_projection_72_test.ts` and `tests/website_delivered_privacy_test.ts`: confirm immutable historical proof projections and delivered privacy inspection guards (`reviewedRoutes` includes `/pricing`).
- **Governed Qualification:** Run plain `decapod validate` on the exact committed candidate against `origin/main` without modifying `.github/workflows/site-bootstrap.yml` or `.decapod/config.toml` proof contracts. Static validation qualifies presentation and bundle integrity only; live Stripe Checkout and hosted billing acceptance remain upstream proof boundaries.

Run required decapod validate against the exact committed candidate and accepted site main before PR publication. Stage authored work, record a cumulative checkpoint before the commit, and maintain living specs. A rebase changes candidate identity and requires renewed qualification. Do not substitute a shadow build or fabricate receipts.

## Proof Surfaces
The first-adoption repo.pr-readiness.v1 profile declares a Deno static-source command that compiles the actual homepage and pricing browser scripts and checks all four public HTML documents for duplicate IDs, local assets, fragment targets, unsafe URLs and accessibility metadata. The existing main/manual media workflow remains explicitly ci_only, not locally passed. The historically uninstalled generated validation workflow remains an assurance limitation documented in docs/decisions/0002-workflow-installation-pending.md.

## Evidence Artifacts
Retain candidate/target identifiers and Decapod readiness proof. Use actual browser inspection at desktop and mobile sizes for visible content, overflow and disabled control behavior, then verify real published documents. Static proof does not establish hosted payment or cloud operation readiness.

## Promotion Gates
Governed validation qualifies static site publication, script compilation, trust/privacy contracts, and compiled Cloud presentation manifest integrity (`tests/publication_provenance_test.ts`). Hosted backend authorization and payment acceptance are verified separately in the upstream service repository.

## Regression Guardrails
Preserve accepted hero/capabilities/closing, Cargo/Nix instructions, film controls, reduced-motion behavior, brand assets and workflow permissions. Keep exact quickstart navigation, free/no-signup local wording, planned Cloud benefits and disabled purchase status. No brittle test merely repeats marketing copy; browser review checks real interaction/layout.

## Launch acceptance verification

The existing mandatory static-source command now also verifies safe witness byte digests, original objective, event source bindings, actual failed engineering check, complete fresh native success, exact independent forge head/base, false authority flags and actual movie/caption hashes. It remains offline and requires only the accepted Deno execution contract. Kernel regression tests remain Rust-only and independent of marketing/media services.

Manual live acceptance additionally verifies actual encoded H264/AAC media,56/12-second durations,1920x1080/1280x720/1080x1920 dimensions, non-silent original audio, WebVTT timing, poster and actual browser playback/seeking/captions at desktop/mobile sizes with reduced motion. Final public URL readback is separate from the passing local preview. No Cloud segment is shown without authenticated hosted authorization evidence.

## Native publication evidence presentation

The offline presentation gate pins the independently observed T7sSlC native record digest and receipt hash. It compares the publication plan with the Rust-verified standalone plan and checks native suite/plan references, exact subject and publisher timing. Rust typed digests are not generic sorted-JSON digests; this website does not replace the kernel verifier. Two read-only adversarial controls reject an altered execution-output digest with recomputed wrapper hashes and false present authority. The unchanged original native record/receipt and movie assets remain retained. Presentation review is not native publication readiness; accepted verification-source policy still requires independent maintainer acceptance.

## Launch objective authorship

The controller selected the single Pi task under the human-authorized mission; direct human authorship of that prompt is not attested. The separately pinned retrospective objective-provenance disclosure preserves the original runtime/capture/manifest bytes. Rendered language says ONE ENGINEERING OBJECTIVE, and both presentation guards reject a substituted authorship claim. This correction requires rerendered media, source inventory review and fresh native admission; prior film/validation bytes cannot authorize it.

## Accepted navigation regression and source-policy transition

On integrating accepted mainecd713c4, actual Deno execution reproduced missing_fragment_target for Pricing navigation to homepage anchors. The checker was repaired to resolve URLs from the referring document and inspect the resolved target IDs. Two positive and two negative resolution controls now pass along with all four real documents,58 local references,12 fragments and the real167-event evidence/media accuracy checks. Actual Chrome155 desktop1440x1000 and mobile390x844 playback decoded the unchanged56-second films, loaded all8 captions, sought to32 seconds and found no overflow or page errors under reduced-motion preferences. These presentation checks do not substitute for full native validation or public Pages readback. The eight-source candidate inventory is sha256:7482eb071e87380ec683e8a29188e8345a7539f49b65a890ab84f92b4842e630; the prior ad3 proposal is superseded and no maintainer policy approval is assumed.

## Explicit maintainer source-policy acceptance

The human maintainer authorized the exact025eee→7482eb verification-source transition in response to the concrete review request. GitHub commitcd2c05dfc70fe01fa374bd62110717fc4761b718 independently confirms only that one config line changed; concurrent accepted BYOA/on-demand invocation copy, Cloud limits/alerts and exact8-percent annual preview changes were preserved at its parent3e4b4ce4. The feature integrates the actual accepted target and retains its pricing bytes exactly. All eight verification-source definitions remain unchanged from reviewed759ba58b. This policy acceptance is separate from candidate proof; fresh full native validation and publication/readback remain mandatory. It is not a post-objective intervention in the archived Pi experiment.

## Latest accepted buyer-copy target

Fresh native validation at a1df097d rejected STALE_ACCEPTED_BASE before adapter preparation when main advanced to f51d8e5b002bb65aef0b3330098cb7158d858bb7. That commit changes pricing.html buyer-facing copy only. This merge preserves it exactly; policy7482 and all eight verification sources are unchanged. The rejected report remains archived and a fresh validation is required for the new head.

## Original teaser preservation after launch rendering

The existing main/manual workflow at44284325426 successfully regenerated and verified all new launch cuts in temporary review output. Its unchanged original-teaser step also re-encoded assets/decapod-showcase.mp4 and committed that result at5fd0476f. Preserve the accepted pre-launch teaser byte-for-byte from the admitted e4f72085 source, while retaining the new launch films, all24 independently verified public files and latest accepted marketing/pricing. This scoped asset restoration does not change any of the eight verification-source definitions, command contract or accepted policy7482. It does not trigger the path-filtered renderer. Full native proof and actual served teaser digest must be checked again before this preservation task is complete.

## Stable media inputs and actual transfer-lineage recovery

The existing main-triggered media workflow re-encoded the original teaser at5fd0476f even though its creative source was unchanged. The exact accepted pre-launch teaser is restored. The workflow now compares actual before/head Git objects: copy-only changes retain all film bytes; changed witnesses regenerate only the launch review; shared renderer/font/mascot changes regenerate applicable outputs; unknown history and explicit manual runs regenerate for review. Existing committed evidence/media are always verified, and generated launch revisions remain temporary artifacts. Five actual shell/Git decision cases plus nine evidence controls pass (14 total). No new package or service is introduced.

New-task validation exposed missing commitment lineage for the actually imported launch task after its historical completion. Native federation search found its real decision and observation, but no transferred commitment. A present-time imported commitment was recorded through Decapod, explicitly labelled reconstruction with event/issue/accepted-commit sources; no node was backdated, no missing historic proof manufactured, and no validation outcome waived. The rejected report is retained.

Only the existing workflow and Python evidence-test definitions changed among the eight verification sources. The candidate inventory issha256:4e9f04d9ec00b3c9d93dbc1637340f04436f4a0acc53d7c522fe358c260b0499. Existing command/tool/argument/environment/timeout/coverage declarations are unchanged. Exact target-policy acceptance remains separate; prior7482 acceptance does not authorize this new source inventory. Native complete validation/publication and public teaser-byte readback remain required.

## Maintainer acceptance of the media source policy

The maintainer explicitly approved the exact inventory pin and the use of the existing SSH identity for the scoped workflow branch push. GitHub main commit `0a3de12e1024529ee6122b945b0d5cdaf4a5e506` changes one config line. This candidate integrates that accepted policy and still requires complete native validation, publication readback, and independent deployed-media verification.

## Live Pi recording and case study

On the second successful recorded run, Pi executed 33 tools in 367.768 seconds with zero follow-up inputs. The authorization check rejected dfc10cc9, then Pi read the actual assertion, edited src/access.cjs and earned fresh matching PR #4 admission at a402d49d / ada3eb89. The observer matched all 131 events. Real desktop/mobile previews played and sought both videos, loaded all captions, and followed the case study and social links. FFmpeg verified all five encodes and exact original audio packets for the three case-study variants. Fourteen offline tests and the actual Deno presentation guard passed. Full native validation still requires separate acceptance of the exact candidate source inventory.

## Native Pi terminal recording at /#proofs

Recording pi-1758-tui-05 contains 2,193 distinct terminal frames and 142 independently correlated events for 35 real Pi tool calls with zero follow-up input. The required check rejects candidate 3240002405a3e59cf10167528bb2199c40509007. Fresh evidence binds fixture PR #6 to head 4cea13d000edb911c60e2e857301bb50c4479872 and base ada3eb89c3707801a5b86265dccc899fdabe5e1c, independently matched on GitHub. The case study keeps all original scene durations and encoded soundtrack bytes. Local media decoding and desktop/mobile playback include captions and the actual terminal capture. Public Pages verification follows native website validation and merge.

## Accepted native TUI verification source policy

The site owner authorized publication of the actual Pi TUI at /#proofs. The accepted target at 6862ce73ff3ddadd23c8eaa25e4b0bddc0ad89a7 pins the eight reviewed verification sources for the real capture and case study. The native admission result still requires a fresh check of this exact candidate and GitHub readback.

## Proof recording delivery size

Decapod denied website readiness for the initial 22.8 MB proof MP4 with the snapshot Git output limit. The publishable movie encodes the same masked 1440 × 924 compositor frames with H.264 rate control. Timing, captions, case study, accepted inventory, and artifact identity evidence are unchanged. Decapod binds fresh website readiness to the final encoded bytes.

## High-contrast Pi recording and chapter links

The fresh Pi run made 43 real tool calls with one objective and zero follow-up inputs. The observer correlates 173 events. The rejected candidate ed086de6691d92da623febfaa6b411514828440e failed the real authorization assertion. Decapod and independent forge readback bind final PR #7 to the repaired commit and target. The offline gate validates the chronological clip ranges, matching receipt and release hashes. The maintainer-authorized accepted target pins the exact updated verification-source inventory at 6c85173a811c3670e5c18b0baabb7a80f009608d.

<!-- decapod:capability-overlay:background-processing:start -->

Generated capability obligations: `background-processing` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Background Processing Validation Overlay

### Duplicate Delivery Tests
- Test repeated delivery against the declared duplicate-handling semantics, including side effects and limitations
- Idempotency key verification
- Verify the declared delivery guarantee; do not claim exactly-once behavior without proof

### Retry Tests
- Configured retry/backoff policy verified
- Configured retry bound or unbounded policy verified
- Poison-work handling verified when the project declares it

### Shutdown Tests
- Graceful drain on signal
- In-flight job completion or safe requeue
- Verify the declared durability and loss boundary on forced termination; record unsupported guarantees
<!-- decapod:capability-overlay:background-processing:end -->

<!-- decapod:capability-overlay:persistent-state:start -->

Generated capability obligations: `persistent-state` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Persistent State Validation Overlay

### Migration Proof Command
- Configure `repo.migration_validation.command` and its arguments as the executable migration proof; file presence is not proof
- The configured command MUST define its working directory, timeout, expected exit code, and evidence output

### Migration Tests
- All migrations MUST have integration tests
- Rollback procedures MUST be tested
- Data integrity checks post-migration

### Persistence Integration Tests
- Repository abstraction tested against real database
- Transaction boundary tests
- Concurrency conflict tests
- Data integrity validation after recovery
<!-- decapod:capability-overlay:persistent-state:end -->

<!-- decapod:capability-overlay:public-api:start -->

Generated capability obligations: `public-api` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Public API Validation Overlay

### Contract Tests
- All public endpoints MUST have contract tests
- Request/response schema validation on every request
- Compatibility regression tests for each version

### Security Tests
- Authentication bypass tests
- Malformed input handling tests
- Rate limit enforcement tests
- Token expiry/revocation tests
<!-- decapod:capability-overlay:public-api:end -->

<!-- decapod:codebase-contract:start -->

## Codebase Contract Snapshot

- CI workflows (4): `.github/workflows/docs-publish.yml`, `.github/workflows/marketplace-live-smoke.yml`, `.github/workflows/public-evidence.yml`, `.github/workflows/site-bootstrap.yml`
- Integration test targets (0): none detected
<!-- decapod:codebase-contract:end -->

<!-- decapod:codebase-attestation:start -->

## Codebase Attestation

- Repository signal fingerprint: `04863e15c646000474e99b32611b624b967b6e1aebde142bd8e0136e5483910f`
- Significant implementation surfaces: `.github/` (4 files), `README.md/` (1 files), `admin/` (6 files), `cloud-flow.js/` (1 files), `contact/` (1 files), `darkmatter/` (340 files), `darkmatter-stage.js/` (1 files), `docs/` (1 files), `evidence/` (4 files), `main.js/` (1 files), `media/` (6 files), `metrics/` (1 files), `orbit.js/` (1 files), `pricing.js/` (1 files), `scripts/` (11 files), `services/` (17 files), `shared/` (2 files), `signup/` (1 files), `status/` (1 files), `tests/` (40 files), `trust/` (1 files), `whole-system/` (2 files)
- Refreshed from the current codebase by `decapod rpc --op specs.refresh`
<!-- decapod:codebase-attestation:end -->

## Metrics artifact proof

Verify every digest in the generated Cloud web manifest against the staged public directory and compare production readback to the corresponding Propodus-built bytes. The owner's signed-in query is a separate live acceptance check.

The existing proof inventory was stale against the accepted site source. The refreshed declaration measures the current nine proof sources. Every source digest was compared with the accepted branch, and the command and execution declarations remain identical.

The final generated metrics stylesheet was checked at phone and desktop widths. The source-bound manifest verifies the same stylesheet included in the browser proof.

## Coordination film verification

Inspect the encoded duration and audio track, compare the published asset digests with the evidence file, and check desktop and mobile playback, seeking, and captions. The underlying Signal run rejected conflicting custody, rejected completion without proof, failed the written test, validated the integrated commit, created and merged the exact pull request, and recorded historical completion.

The homepage versions its changed stylesheet and script with the film release so previously cached playback code cannot mute the native player.

## Two film playback proof

Check that the original player and its source remain in place, that the wider Studio film opens with audible playback from its own control, and that the two films do not play audio over one another. Verify the encoded 1080p master, original stereo audio, caption track, evidence digests, and both desktop and phone layouts.

The studio revision verifies connector onset immediately before and after window entrances and connector endpoints while the windows move. Verify the new mix and encoded stream, then check production sound-on playback, captions and the restored introduction.

## Security assurance & Trust Contract v1.0.2 verification (#134)

`scripts/check-site.ts` and the four Deno test suites (`tests/trust_privacy_contract_test.ts`, `tests/publication_provenance_test.ts`, `tests/provenance_projection_72_test.ts`, `tests/website_delivered_privacy_test.ts`) verify `decapod-trust-contract-version="1.0.2"`, zero third-party analytics/pixels, zero em-dashes across all HTML/JS/CSS/`llms.txt` assets, immutable historical `0.148.8` Pi archive hashes, and clean `decapod validate` readiness before PR publication.

## Product IA consolidation & launch-proof relocation verification (arch_01m8z4ht88va7b64)

- `scripts/check-launch.ts` verifies the exact same Pi proof video (`assets/decapod-proof.mp4`), 3 strictly increasing `#proofVideo` chapter seek timestamps, `#proof` and `#case-study` sections, and GitHub PR #7 link on `decapod.html` after moving `#proofs` off `index.html`.
- `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --allow-read=.` (10/10 passing, including zero U+2014 em-dashes, intact `cloud-app-manifest.json` SHA-256 digests, `#72` provenance/redaction checks on `decapod.html`/`products.html`/`proof.html`/`index.html`, and Trust footer verification on `products.html` and `decapod.html`) plus an exhaustive 13-page link/fragment/ID check establish full static verification.
- Because `scripts/check-launch.ts` is covered by `[proof.required_profile].reviewed_sources_digest`, `.decapod/config.toml` records the refreshed `inventory_digest` (`sha256:1ee449bc15c4c8adb72b1e3f49645223082eedb6dec8cceb6638b57a81c5056d`) with `reviewed_commands_digest` unchanged (`sha256:aba12a3b46bf0a2e263126afc595f0afed5d63bc65b89d2f287e975209e8f8ee`), preserving the exact `ACCEPTED_REPOSITORY_CONTRACT_CHANGED` transition ID for maintainer policy transition approval.

## Verify the published Admin entry paths

Verify both supported Admin paths against the same accepted release and confirm all 21 digest-bound public assets before recording delivery.

## Verify current Cloud usage presentation

Verify the entire digest-bound browser bundle, both Admin page families and the exact approved browser release.

## Verify current contributor admission presentation

Verify the entire digest-bound browser bundle, the contributor entry, both Admin page families and the exact approved browser release.

## Verify the initialization copy feedback release

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Verify the Cloud onboarding browser release

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Cloud renderer provenance

Publication accepts the product label and portable local renderer assets. The publication verifier rejects source repository locators across the browser bundle, public site, and its own test source using synthetic examples.

## Verify the Cloud Console entry release

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Verify the Cloud Console release identity

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Verify the Cloud Console release identity

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Verify the operator rate browser release

Verify the entire digest-bound browser bundle, the Signup entry, both Admin page families and the exact approved browser release.

## Canonical Darkmatter v4.5.0 unified publication (20261211-darkmatter-v450-superstructure)

The public manifest (`cloud-app-manifest.json`), `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json`, and `tests/publication_provenance_test.ts` bind all 39 browser artifacts to `9c9d9ce945260aad3da8d06b2821e20007a1082a` under `asset_release: 20261211-darkmatter-v450-superstructure`, verifying exact SHA-256 digests across all 11 Superstructure modules (including `reasoning_program.js`, `design_space.js`, and `split_comparator.js`), `darkmatter.superstructure.webgl2.pbr.v1` (`cook_torrance_ggx_pbr_superstructure`), v4.5.0 capabilities (`design_space_pareto_prism`, `structural_sensitivity_lens`, `counterfactual_sandbox`, `analytical_program_dag`, `dual_scissor_split_comparator`), version `4.5.0` across `admin/darkmatter-ui.js` and `admin/darkmatter-superstructure-adapter.js`, indexable `darkmatter/index.html` with hidden `#admin-auth-gate` and persistent `#dm-stage-host`, parameter-preserving `shared/legacy-handoff.js` routes on `/cloud/`, `/pricing`, `/pricing/`, and `/signup/`, canonical first-party CTA links preserving Decapod Local `#quickstart` and `/trust/index.html`, zero em-dashes, zero unsafe DOM sinks, and commercial confidentiality across all website assets and living specs. The accepted `scripts/check-site.ts` contract validates all 4 static documents without altering `.decapod/config.toml`, while `tests/publication_provenance_test.ts`, `tests/trust_privacy_contract_test.ts`, and `tests/support/delivered-website-privacy.ts` verify `darkmatter/index.html`, zero inline scripts, unique IDs, and `/darkmatter/` privacy coverage.
