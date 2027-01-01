# Operations

## First Investigation

Before updating the guide pin, verify all fourteen export files and compare the chapter and section links with the previous revision. After rendering, check both First Investigation addresses, search, signed-out E02 and E03, phone controls and the optional Mac prerequisites. Exercise the documented Git steps on tracked records. Preserve the account release and storefront.

## Shared social preview

Use the same Pillow version as `.github/workflows/site-bootstrap.yml`, with DejaVu Sans Mono and FriBidi available on Linux. Confirm the prior artwork reproduces byte for byte before changing the shared footer. Run `scripts/generate-social.py --skip-bookplates` with Python, review the shared PNG and compare the other three outputs against the accepted revision. Check all 12 website preview cards for retired names. Update the digest in `tests/og_social_brand_test.ts`, update the website references and regenerate the guides. After deployment compare the served card with the accepted bytes for both the current version and the unversioned path.

## ABAXI Studio account release

Use `docs/cloud-app-publication.md` for the 106-file release and rollback sequence. Preserve the current storefront and historic versioned files. Check the public manifest and each served digest, browser reloads, same-origin callback routes and protected cache and indexing headers. Verify clean product, account and cloud addresses separately from isolated checkout, invitation and disclosure recovery. Keep real repository evidence checks in place even when the old public demo opt-in is absent. Record anonymous browser evidence separately from authenticated account access and provider settlement. The public site alone cannot verify either of the latter.

## Omnigent evidence

When updating the reproduction citations, verify each immutable target and its checksums anonymously before changing the study card, essay and discovery guide. Keep the reviewed Memoria source revision in scripts/build-docs.ts and docs/memoria/examples/index.html aligned. The public-evidence workflow runs offline checks on pull requests and main pushes. The scheduled docs publisher also checks regenerated links before committing.

## Unified Services Storefront & Institutional Uplift Qualification (`code_01mb2efaxx6pzgj1`)

- **Dual-Root Static Site Verification & Full 31-Suite Offline Deno Qualification (`scripts/check-site.ts`, `.decapod/config.toml`, `tests/services_storefront_test.ts`, `tests/nav_marketplace_eliteness_test.ts`, `tests/molecular_continuity_test.ts`, `tests/marketplace_storefront_appstore_test.ts`, `tests/research_publications_386_test.ts`):** Verify BOTH Pass 1 (accepted `origin/main` `scripts/check-site.ts`, `sri_verified: 4`) and Pass 2 (candidate `scripts/check-site.ts`, `documents: 30`, `marketplace_first_nav_docs: 16`, `services_offers: 11`, `sri_verified: 28`, `sitemap_urls: 89`) plus all 31 offline Deno test suites (`150/150` passing) with reconciled `[proof.required_profile].reviewed_sources_digest` in `.decapod/config.toml` and zero changes to `cloud-app-manifest.json`'s 106 portal files.
- **Multi-Viewport Browser Visual Audit & Post-Deploy Live Verification:** Verify `/`, `/marketplace/`, `/services/`, and `/services/ai-readiness-assessment/` in real Headless Chrome CDP at `1440x900` and `390x844` confirming `0px` horizontal overflow, `0` console/page errors, and visually inspected screenshots. Qualify through containerized Dual-Root `decapod validate --verbose --format json` (`publication_ready: true`), merge into `main`, close superseded `#383` and `#384`, wait for `pages-build-deployment` + auto-triggered `Marketplace live-origin smoke check`, and verify live HTTP `200` on `/services/`, `/services/ai-readiness-assessment/`, and `/marketplace/`.

## Site-Wide Prelaunch Label Scrub Qualification (`code_01mb2393xkw7e445`)

- **Offline Static, Deno & Gatekeeper Verification (`scripts/check-site.ts`, `tests/marketplace_storefront_appstore_test.ts`):** Verify untouched `scripts/check-site.ts` (Dual-Root Pass 1 + Pass 2 parity), all 28 offline Deno suites (`137/137` passing including the new site-wide zero-Prelaunch regression check), `decapod govern gatekeeper check` (`0` violations), containerized Dual-Root `decapod validate --verbose --format json` (`publication_ready: true`), merge into `main`, `pages-build-deployment` completion, and post-deploy `Marketplace live-origin smoke check`.

## Unified Marketplace Design, Product-Accuracy & Multi-Viewport Qualification (`feat_01mb1zk1n79c45eh`)

- **Zero-Drift Dual-Root Verification & Full 28-Suite Offline Deno Run (`scripts/check-site.ts`, `tests/marketplace_storefront_appstore_test.ts`, `tests/marketplace_preview_371_test.ts`):** Keep `scripts/check-site.ts` and `.decapod/config.toml` byte-untouched so Dual-Root Pass 1 (accepted `origin/main`) and Pass 2 (candidate) evaluate identical rules (`sri_verified: 4`, `marketplace_first_nav_docs: 15`, `javascript_compiled: true`). Verify all 28 offline Deno suites (`136/136` passing) and `decapod govern gatekeeper check` (`0` violations) asserting unified Obsidian + Swiss Gallery Paper tokens, circular `/assets/decapod-labs-mark.svg` emblem, `Shattered Box` KMS key-rotation accuracy (zero sandbox/egress/confinement), distinct `oh-my-sandbox` card/drawer/spotlight presence, and zero legacy/em-dash regressions.
- **Multi-Viewport Visual Render Audit & Post-Deploy Live Smoke Verification:** Capture and visually inspect real Headless Chrome CDP screenshots across desktop (`1440x900` above-the-fold, scrolled grid with balanced horizontal row 3, authenticated `Purchased` + live quote state, Obsidian commerce band + unified footer), tablet (`768x1024`), mobile (`390x844`), and narrow mobile (`320x568`) confirming `0px` horizontal overflow, `0` console/page errors, and `0` external requests on loopback load. Qualify via containerized Dual-Root `decapod validate --verbose --format json` (`publication_ready: true`), merge into `main`, wait for `pages-build-deployment`, and verify live origin via `scripts/check-marketplace-live.mjs`.

## Post-Deploy Live Marketplace Smoke Qualification (`feat_01mb1wq0pew6mt6s`, `#380`)

- **Offline Unit & Negative-Control Qualification (`tests/marketplace_live_smoke_380_test.ts`, `scripts/check-site.ts`):** Verify untouched `scripts/check-site.ts` (Pass 1 + Pass 2 parity) and all 28 offline Deno suites (`134/134` passing), exercising positive end-to-end fixture parity alongside fail-closed negative controls for SRI digest drift, missing `integrity` attributes, legacy `"7 Informational Cards"` / `"0 Published Releases"` / `"/api/auth/github/start"` regressions, `U+2014` em-dash injection, disabled GitHub auth provider, HTTP `500` config, HTTP `404` on `/auth`, and foreign hop-2 OAuth redirect targets.
- **Live-Origin Verification & Governed Proof Contract:** Execute `scripts/check-marketplace-live.mjs` live under both Deno (`--allow-net=decapodlabs.ai,api.decapodlabs.ai`) and Node against `https://decapodlabs.ai` and `https://api.decapodlabs.ai` (`ok: true`, `sri_verified: 4`, `config_ok: true`, two-hop `302 -> /auth/v1/authorize -> 302 -> https://github.com/login/oauth/authorize`), reconcile `.decapod/config.toml` `source_coverage` and `reviewed_sources_digest` for `.github/workflows/marketplace-live-smoke.yml`, and qualify through containerized Dual-Root `decapod validate --verbose --format json` (`publication_ready: true`) prior to PR creation and merge.

## Live PKCE GitHub OAuth Verification & Origin Qualification (`cicd_01mb0h99eg8jyfxr`)

- **Untouched Dual-Root Site Check & Full 26-Suite Offline Deno Qualification (`scripts/check-site.ts`, `tests/marketplace_storefront_appstore_test.ts`, `tests/marketplace_preview_371_test.ts`):** Verify untouched `scripts/check-site.ts` (Pass 1 + Pass 2 parity, updated SHA-384 SRI on `marketplace/storefront.mjs`) and all 26 offline Deno suites (`128/128` passing) covering S256 PKCE secret/challenge generation, canonical `https://api.decapodlabs.ai/auth?provider=github` URL building, `?code=&login_nonce=` and `#auth_code=` callback parsing, `normalizeEdgeMarketplaceState` (active Pro, active/held library items, live catalog offers), and zero `/api/auth/github/start` 404 hrefs in `marketplace/index.html`.
- **Live Origin & Browser Verification:** Confirm `GET https://api.decapodlabs.ai/functions/v1/decapod-onboarding/config?include_auth_providers=true` (`HTTP 200`), `GET https://api.decapodlabs.ai/auth?provider=github&return_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F` (`HTTP 302` -> `https://github.com/login/oauth/authorize`), live CORS preflights, and Headless Chrome CDP verification confirming zero 404 console errors on anonymous load, PKCE redirect generation on Sign-In click, and clean callback query scrubbing. Qualify through containerized Dual-Root `decapod validate --format json` (`publication_ready: true`) before PR creation.

## Marketplace V3 Commerce Storefront, Live API & Dual-Root Verification (`code_01mb07cwqhr8wmd3`)

- **Zero-Drift Dual-Root Static & Full Deno Regression Verification (`scripts/check-site.ts`, `tests/marketplace_preview_371_test.ts`, `tests/marketplace_storefront_appstore_test.ts`):** Keep `scripts/check-site.ts` and `.decapod/config.toml` byte-untouched so Dual-Root Pass 1 (accepted `origin/main`) and Pass 2 (candidate) run the identical site verifier (`18` checked documents, `4` SHA-384 SRI hashes verified, `javascript_compiled: true`). Cover `/v1/marketplace/storefront/state`, `/v1/marketplace/storefront/checkout`, `#auth_code=` fragment parsing, exclusive Decapod plugins terminology, zero visible plumbing/cut/unavailable/preview/raw-ID clutter, and visual stage presence across all 25 Deno suites (`deno test --no-remote --no-npm --allow-read=. --allow-env tests/`, `124/124` passing).
- **Multi-Viewport Real Browser & Visual Screenshot Qualification:** Run real Headless Chrome CDP verification across desktop (`1440x900`), tablet (`768x1024`), mobile (`390x844`), and narrow mobile (`320x568`), confirming `0px` horizontal overflow, above-the-fold first paint (`+ Publish a Decapod plugin` at Y<120px, Featured Drop + Row-1 cards with `Buy now` buttons fully above 900px, Row-2 visual stages peeking cleanly), live `#auth_code=` scrubbing and `?buy=` auto-open, authenticated `@handle` + `Darkmatter Pro · 20% off` + `Purchased` (`decapod ext install`) + `Purchased · Held` + live server pricing, zero unexpected external requests, zero page errors, and full Creator Studio stale-export + paused-digest async-race regression. Visually inspect every captured screenshot prior to commit.
- **Governed Containerized Validation & Human Inspection Gate:** Complete `decapod rpc --op specs.refresh`, canonical spec reviews (`ARCHITECTURE.md`, `INTERFACES.md`, `OPERATIONS.md`, `SECURITY.md`), claims, trajectory, checkpoint, commit, and containerized `decapod validate --format json` (`publication_ready: true`, Dual-Root Pass 1 + Pass 2 passing) before reporting commit and render evidence. No production deployment or public announcement occurs prior to human approval and merge.

When the company symbol changes, compare the website and generated docs icon URLs, test the PNG and ICO fallbacks, and check both the menu and scheduler at phone and desktop sizes. Confirm the published icon bytes separately from repository and profile settings.

## Marketplace Honest Availability & Local Creator Preview Qualification (`code_01mazrphevg85qyz`)

- **Dual-Root Static & Full Regression Qualification (`scripts/check-site.ts`, `.decapod/config.toml`, `tests/marketplace_preview_371_test.ts`):** Reconcile `[proof.required_profile].reviewed_sources_digest` in `.decapod/config.toml` for the additive Marketplace availability, security-hold transition (`available -> held -> pending`, zero auto-relist), creator stale-export invalidation guard, and SRI checks in `scripts/check-site.ts` while preserving `reviewed_commands_digest` and keeping Pass 1 (accepted `origin/main` `scripts/check-site.ts`) and Pass 2 (candidate `scripts/check-site.ts`) both green against the exact same candidate tree. Verify all 24 Deno test suites (`deno test --no-remote --no-npm --allow-read=. --allow-env tests/`, `120/120` passing including security-hold and private-field-absence regressions in `tests/marketplace_preview_371_test.ts`) with all original media assets and all 106 `cloud-app-manifest.json` files byte-untouched.
- **Multi-Viewport Real Browser, Stale-Export Regression & Zero-Egress CDP Verification:** Exercise `/marketplace/` and `/marketplace/creator/` in real Headless Chrome across desktop (`1440x900`), tablet (`768x1024`), mobile (`390x844`), and narrow mobile (`320x568`), confirming `0px` horizontal overflow, `0` console/runtime errors, exact SHA-384 SRI loading, interactive filtering/search, free UTF-8 and `$13.75/mo` (`$2.06` commission / `$11.69` est. share) inspection, immediate export disabling on price edit (`$13.75 -> $1.10`, re-inspect exports `110` cents), rights-checkbox uncheck (re-inspect errors and stays disabled), source edit (re-inspect exports revised text in both `.skill-draft.json` and `SKILL.md`), paused-`crypto.subtle.digest` mid-flight `#versionInput` edit (`2.0.0`, stale async result discarded and fresh inspect exports `2.0.0`), invalid file/archive/XSS rejection with actionable corrections, reset, deterministic `.skill-draft.json` round-trip import and tampered-draft rejection, keyboard Tab navigation, clean `<noscript>` no-JS fallback, and `0` outgoing network requests during all creator preview actions.
- **Governed PR & Post-Deploy Readback Boundary:** Complete `decapod rpc --op specs.refresh`, canonical spec reviews, claims, trajectory, checkpoint, and `decapod validate --format json` (`publication_ready: true` with both Pass 1 and Pass 2 passing) before opening a PR on `DecapodLabs/decapodlabs.github.io`. No production deployment, checkout enablement, publisher activation, or public announcement is authorized prior to human merge and deployed-origin verification.

## Docs/Projection Sanitization & Site Polish Verification (`docs_01max1d332ysjdch`)

- **Offline Static & Full 112-Test Regression Gate:** Verify untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/` (`112/112` passing across all 23 suites, including `tests/docs_portal_test.ts`, `tests/site_uplift_311_318_test.ts`, and `tests/publication_provenance_test.ts`).
- **Governed Validation & Fast-Forward Publication:** Refresh living specs via `decapod rpc --op specs.refresh`, approve plan, record all four canonical spec reviews, record trajectory and checkpoint, commit on the container-registered worktree branch, pass host `decapod validate --format json` (`publication_ready: true`), push fast-forward, open and merge the PR into `main`, and verify the triggered GitHub Pages deployment run.

## Perception Tuning Verification & Governed Publication (`secu_01mawz6jwk42rvt1`)

- **Offline Static & Full 112-Test Regression Verification:** Verify untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/` (`112/112` passing across all 23 suites with zero test modifications).
- **Governed Validation & Fast-Forward Publication:** Refresh living specs via `decapod rpc --op specs.refresh`, approve plan, record all four canonical spec reviews, record trajectory and checkpoint, commit on the container-registered worktree branch, pass host `decapod validate --format json` (`publication_ready: true`), push fast-forward, open and merge the PR into `main`, and verify the triggered GitHub Pages deployment run.

## Scrubbed Portal Bundle Verification & Governed Publication (`docs_01mawtab0ktx03dr`)

- **Portal Export & Offline Verification:** Build and verify the 106-file portal bundle (`106/106` SHA-256 digests, `source_clean: true`), run `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, and run full `deno test --no-remote --no-npm --allow-read=. tests/` with zero portal exemption in `tests/publication_provenance_test.ts`.
- **Governed Validation & Fast-Forward Publication:** Refresh living specs via `decapod rpc --op specs.refresh`, approve plan, record all four canonical spec reviews, record trajectory and checkpoint, commit on the container-registered worktree branch, pass host `decapod validate --format json` (`publication_ready: true`), push fast-forward, open and merge the PR into `main`, and verify the triggered GitHub Pages deployment run.

## Founder-Vocabulary Editorial Elevation Verification & Publication (`code_01mawry42q5k73vj`)

- **Offline Static & Full Regression Suite (`scripts/check-site.ts`, `tests/`):** Verify untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` and `deno test --no-remote --no-npm --allow-read=. tests/` (`109/109` passing across all 23 suites with zero test modifications).
- **Governed Validation & Fast-Forward Merge:** Refresh living specs via `decapod rpc --op specs.refresh`, approve plan, record all four canonical spec reviews (`ARCHITECTURE.md`, `INTERFACES.md`, `OPERATIONS.md`, `SECURITY.md`), record trajectory and checkpoint, commit on the container-registered worktree branch, pass host `decapod validate --format json` (`publication_ready: true`), push fast-forward, open and merge the PR into `main`, and verify the triggered GitHub Pages deployment run.

## Editorial Elevation Verification & Governed Publication (`fend_01mawr0dt8vvvgc9`)

- **Offline Static & Full Regression Qualification (`scripts/check-site.ts`, `tests/`):** Verify untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`17` checked documents, `14` Marketplace-first nav documents, `941` local assets, `237` fragment links, `12` JSON-LD blocks, `75` sitemap URLs) and full `deno test --no-remote --no-npm --allow-read=. tests/` (`109/109` passing across all 23 suites with zero test modifications).
- **Governed Validation & Fast-Forward Publication:** Refresh living specs via `decapod rpc --op specs.refresh`, approve the governed plan, record all four canonical spec reviews (`INTENT.md`, `ARCHITECTURE.md`, `INTERFACES.md`, `OPERATIONS.md`), record trajectory and governance checkpoint, commit on the isolated container-registered workspace branch, pass `decapod validate --format json` (`publication_ready: true`), push fast-forward to `origin`, open and merge the PR into `main`, and confirm live GitHub Pages deployment to `decapodlabs.ai`.

## Selective-Disclosure CI Publication Gate & Proof Reconciliation (`docs_01maw3s0mc4sqfnn`)

- **CI Workflow Enforcement (`.github/workflows/docs-publish.yml`, `.decapod/config.toml`):** Extends the `Verify site and documentation contracts` step in `.github/workflows/docs-publish.yml` to run `tests/publication_provenance_test.ts` alongside `scripts/check-site.ts`, `tests/docs_portal_test.ts`, and `tests/trust_privacy_contract_test.ts` before committing and pushing generated documentation rebuilds to `main`. Reconciles `[proof.required_profile].reviewed_sources_digest` in `.decapod/config.toml` to `sha256:cc77599f5a0e848c699751381bb7edd3d7ebb478492441e462f4fbf0c50140cf` while keeping `reviewed_commands_digest` and `ci_only = true` workflow coverage monotonic.
- **Offline & Containerized Qualification (`scripts/check-site.ts`, `tests/`, `decapod validate`):** Runs `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, full `deno test --no-remote --no-npm --allow-read=. tests/` (`109/109` passing across 23 test files including selective-disclosure negative and positive controls), `decapod rpc --op specs.refresh`, canonical spec reviews, governance checkpoint, and containerized `decapod validate --format json`. Preserves all 106 manifest-pinned portal files in `cloud-app-manifest.json` untouched pending upstream portal re-export.

## Publishing Marketplace metadata

The public site can ship before any release has been approved. Deploy the empty marketplace/catalog.json snapshot while submission and sales are closed. For future listings, publish approved public metadata together with a canonical detail page under /marketplace/plugins/<id>/. Never copy private draft contents, binaries, access keys or owner approval records onto Pages. The catalog cannot sign a plugin or enable purchase. A deployment failure must leave that release unavailable for new installations.

Before publishing a snapshot, confirm publisher attribution and approval for each exact build, match its advertised targets to the compiled release and update availability for withdrawals. Reject the entire projection on invalid records. Check the empty snapshot, malformed releases, missing targets and publisher mismatches with the reviewed site checker. Keep the starter link on the public development tracker until the isolated conformance tools ship.

The current reviewed source inventory covers the added checks in scripts/check-site.ts. The static-source obligation validates the public route and rejects malformed, duplicate, unpublished and misleading entries and missing canonical detail routes. It exercises the empty and populated projections offline. It keeps the existing command, toolchain, network restrictions and release responsibilities intact. When a snapshot fails these checks, keep the previous reviewed snapshot or publish an empty catalog. A distribution recall also requires revocation by the issuing service. Hiding a listing never invalidates an issued signature.

## Wave 2A Lift-and-Shift ETL Cutover to Memoria Sidecar (`#354`, `bend_01mat622sc7s0qfe`)

- **Pre-Flight, Streaming ETL & Fresh-Process Verification (`decapod 0.204.0`):** Run `decapod state status --format json` and `decapod state migrate --dry-run --format json` against clean root `main`, then execute `decapod state migrate --format json` (`106,663,936` bytes `decapod.db`, SHA-256 `d0774d9baadd623c11e1780962467c8e0db1ad6056ea6bf84dc960d929b15b79` -> sibling bare sidecar `/Users/arx/src/decapodlabs.github.io.decapod` at `5,604,634` bytes / `6.5M` on disk, `36/36` tables, `191,643` source rows -> `38,022` exported rows, `153,621` ephemeral broker-read rows / `68,325,608` est. bytes reclaimed, `126` active tasks, `99` archived completed tasks). Confirm fresh-process `decapod state verify --format json` returns `verified_ok: true`, `backup_sha256_intact: true`, `row_count_mismatches: []`, `sha256_mismatches: []`, and all four `live_query_checks` true, restore root `.decapod/config.toml` to keep root checkout 100% clean (`INV-ROOT-ISOLATION`), and retain `.decapod/data/decapod.db.pre-v1-backup` outside Git for non-destructive `decapod state rollback --format json` recovery if ever needed.
- **Fail-Closed Private Sidecar Remote Provisioning (`DecapodLabs/decapodlabs.github.io.decapod`):** Create `DecapodLabs/decapodlabs.github.io.decapod` with `--private` (`isPrivate: true`, `visibility: PRIVATE`), attach `origin`, and immediately push `'refs/decapod/*:refs/decapod/*'` (`38` refs verified on remote via `git ls-remote origin 'refs/decapod/*'`) BEFORE running any subsequent `decapod` CLI operation so `v0.204.0` `fetch_control_refs` (`git fetch --prune`) never prunes local refs against an empty remote. Never commit `.decapod/data/decapod.db`, `.decapod/data/decapod.db.pre-v1-backup`, or host-local Plane 4 `witnesses.db` to either repository.
- **Governed PR & Offline Verification Gate (`.decapod/config.toml`, `scripts/check-site.ts`, `tests/`, `decapod validate`):** Inside an isolated worktree branched from `origin/main` (`1192c023`), declare `[state]` (`backend = "sidecar"`, `suffix = ".decapod"`, `remote_url = "https://github.com/DecapodLabs/decapodlabs.github.io.decapod.git"`, `private_only = true`) while preserving every existing `.decapod/config.toml` key and `[repo].backend = "local"`. Verify untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, full `deno test --no-remote --allow-read=. --allow-env tests/` (`108/108` passing), `decapod rpc --op specs.refresh`, canonical spec reviews, trajectory, governance checkpoint, and `decapod validate --format json` (`publication_ready: true`, `0` blockers, zero `.decapod/data/decapod.db` recreated) before opening and merging the PR closing `#354`.

## `20261225-darkmatter-153-pricing-polish` 106-File Portal Bundle Publication (`cicd_01masrjk5m26446f`)

- **Clean Upstream Build, Anti-Reuse & Manifest Verification (`cloud-app-manifest.json`, `darkmatter/morphogenesis/62ede05039c97a69d5c5dd6690887d3312bf35ec/`):** Build the verbatim 106-file portal bundle from an isolated detached checkout of clean upstream commit `4dc7e3eee715058c5f986737adf8c0c056ee8490` (`source_clean: true`, `asset_release: "20261225-darkmatter-153-pricing-polish"`, shared `DecapodLabs/darkmatter` `#159` revision `62ede05039c97a69d5c5dd6690887d3312bf35ec`), verify `106/106` files against upstream source and `--previous-manifest` from accepted `origin/main` (`b86fda3b9531b79b9ca01b6f96a500356ef5e997`), copy strictly the manifested portal output into the isolated site worktree while retaining prior `darkmatter/morphogenesis/<rev>/` directories and leaving every non-portal site file (including `#356` AI-native copy and `scripts/check-site.ts`) byte-untouched, and re-verify `106/106` SHA-256 digests in place (`source_verified: true`).
- **Offline Static, Full Deno Suite & Governed Publication Gate (`scripts/check-site.ts`, `tests/`, `decapod validate`):** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `872` local assets, `226` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, `javascript_compiled: true`), run the complete 23-file Deno test suite (`deno test --no-remote --allow-read=. --allow-env tests/`, `108/108` passing across provenance, `#274`/`#297`/`#298`, commercial convergence, and `#356` AI-native doctrine suites), refresh managed specs via `decapod rpc --op specs.refresh`, record plan/claims/spec reviews/trajectory/checkpoint evidence, pass `decapod validate --format json` (`publication_ready: true`), open the PR, confirm CI green, and merge onto `main`.

## Human vs. AI-Native Interface Copy Verification & Proof-Profile Reconciliation (`bugs_01mara40wmd7rzja`)

- **Reviewed Proof Contract Reconciliation (`.decapod/config.toml`, `scripts/build-docs.ts`):** Reconcile `[proof.required_profile].reviewed_sources_digest` to `sha256:3e3ebf140d3c3f2a1337b4cf4a636ca7d8b8b44c3b412477bc0273005a61f532` after reviewing all 14 discovered sources (only `scripts/build-docs.ts` changed by 2 lines aligning the Docs Hub `Memoria` and `Decapod` dropdown labels onto agent-operated phrasing; `reviewed_commands_digest` `sha256:c6dc43f5067975e16d24c1bcc4f72fc97a7db1890b7bd0eec5f032aa99e9ac55`, `scripts/check-site.ts`, and all CI-only workflow declarations remain untouched).
- **Offline Static, Doctrine Regression & Governed Publication Gate (`scripts/check-site.ts`, `tests/ai_native_interface_doctrine_test.ts`, `decapod validate`):** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts` (`16` documents, `872` local assets, `226` fragment links, `12` JSON-LD blocks, `74` sitemap URLs, `javascript_compiled: true`), run the full 23-file Deno regression suite (`deno test --no-remote --allow-read=. --allow-env tests/`, `108/108` passing including fail-closed negative controls in `tests/ai_native_interface_doctrine_test.ts` forbidding human-runs-CLI imperatives, `&& decapod init`, `&& memoria --version`, and `U+2014` em-dashes), refresh managed specs via `decapod rpc --op specs.refresh`, record canonical spec reviews and trajectory/checkpoint evidence, and pass `decapod validate --format json` (`publication_ready: true`) prior to PR creation.

## `20261225-pro-purchase-first-v3` Cache-Distinct Portal Rollout (`99e9f6456422`, `code_01marbr2mh6wxfgs`)

- **Clean Upstream Export & Predecessor Anti-Reuse Verification (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** Build the 96-file portal bundle from an isolated detached checkout of clean upstream commit `99e9f645642252b24705d8ca532a6987f9cb7341` (`source_clean: true`), verify `96/96` files with `--verify-source --strict-no-extra-files` and `--previous-manifest` against `origin/main` (`16a63acd8063acd892e9150dbc95bd0c311bf145`), copy strictly the bundle files into the isolated site worktree, and re-verify all `96/96` SHA-256 digests in place.
- **Offline, Governed & Post-Deploy Live Chrome CDP Qualification:** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, full `deno test --no-remote --no-npm --allow-read=. tests/`, `decapod rpc --op specs.refresh`, canonical spec reviews, plan approval, governance checkpoint, and `decapod validate --format json` (`publication_ready: true`). After PR merge and GitHub Pages deployment, confirm `https://decapodlabs.ai/cloud-app-manifest.json` serves `asset_release: "20261225-pro-purchase-first-v3"` and `source_revision: "99e9f645642252b24705d8ca532a6987f9cb7341"`, and run real Headless Chrome CDP verification (`EXPECTED_RELEASE=20261225-pro-purchase-first-v3`) across Web, `/pricing/`, CLI, Desktop, organic `/darkmatter/`, and Mobile (`390x844`) with `0` console/HTTP errors and `0px` horizontal overflow.

## `b921507ee` Portal Activation Continuity & Routing Parity Sync (`code_01maqa2c56bc5fq5`)

- **Clean Upstream Export & Manifest-Only Sync (`cloud-app-manifest.json`, `cloud-flow.js`, `admin/admin.js`, `signup/signup.js`):** Build the canonical 96-file portal bundle from an isolated detached checkout of clean upstream commit `b921507eecbc5b91365a7296cb3f0f9073d3f753` (`source_clean: true`), verify `96/96` files with strict no-extra-files source verification, copy strictly the manifest-listed files and `cloud-app-manifest.json` into the isolated site worktree branched from `origin/main` (`93e64b0ba58072745d783306ba0e1f3b450d3258`) so all non-portal files (`trust/darkmatter-pro-evaluation-brief.md`, rebuilt `docs/**`, `index.html`, `styles.css`, `main.js`, `darkmatter-stage.js`, `scripts/check-site.ts`) stay untouched, and re-verify all `96/96` SHA-256 digests against the upstream source tree.
- **Offline, Governed & Post-Deploy Live Chrome CDP Qualification:** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, full `deno test --no-remote --no-npm --allow-read=.` (100% pass, 0 fail), `decapod rpc --op specs.refresh`, canonical spec reviews/trajectory/claims/checkpoints, and `decapod validate --format json` (`publication_ready: true`). After PR merge and GitHub Pages deployment, confirm `https://decapodlabs.ai/cloud-app-manifest.json` serves `source_revision: "b921507eecbc5b91365a7296cb3f0f9073d3f753"` and execute real headless Chrome CDP verification across all 6 desktop (`1440x900`) and mobile (`390x844`) checkout/routing/brief entrances with `0` console errors and `0` pre-auth Stripe requests (checking edge freshness because `asset_release` stays `20261224-pro-purchase-first-v2`).

## Darkmatter Pro P0 Checkout Bundle Publication (`20261224-pro-purchase-first-v2`, `bugs_01map2g9y8g4v9ns`)

- **Cache-Distinct 96-File Verbatim Portal Export (`cloud-app-manifest.json`, `shared/pricing-catalog.js`):** Export the 96-file portal bundle (`asset_release: "20261224-pro-purchase-first-v2"`, `source_revision: "9f25ca7f779e811a92627dac9d9f97f8d4856b31"`, `source_clean: true`) verbatim into an isolated worktree branched from accepted `origin/main` (`8e91af1d`, PR `#349`), keeping all public marketing, procurement, and hero files untouched and retaining prior `darkmatter/morphogenesis/<rev>/` directories, and verify `96/96` SHA-256 digests and upstream source parity (`source_verified: true`).
- **Offline, Governed & Post-Deploy Live Chrome Qualification (`scripts/check-site.ts`, `tests/`, `decapod validate`):** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, all Deno test suites (`deno test --no-remote --no-npm --allow-read=. tests/`), `decapod rpc --op specs.refresh`, canonical spec reviews/trajectory/checkpoint, and `decapod validate --format json` (`publication_ready: true`) prior to PR creation and merge, then watch GitHub Pages deployment succeed and execute real Chrome CDP Desktop (`1440x900`) and Mobile (`390x844`) verification against live `https://decapodlabs.ai/darkmatter/`.

## Default Public Decapod Labs Estate Bundle Publication (`20261224-decapodlabs-public-estate-274`, `code_01map1d4akm31ppj`)

- **Cache-Distinct Verbatim Portal Export & Predecessor Check (`cloud-app-manifest.json`, `darkmatter/preview/decapodlabs-*.json`):** Export the 95-file portal release (`asset_release: "20261224-decapodlabs-public-estate-274"`, `source_revision: "aad2c35acc471d44cb6f7be683fb67514b78da7b"`, `source_clean: true`) verbatim into an isolated worktree branched from accepted `origin/main` (`a8287509999d1fbfffd310a0b1142372597b56bb`, preserving all `#340`/`#341` public site files untouched), retaining all prior `darkmatter/morphogenesis/<rev>/` directories, and verify `95/95` SHA-256 digests, upstream source parity (`source_verified: true`), and zero cache-key collisions against the predecessor manifest.
- **Full Offline, Rendered & Governed Qualification Gate (`scripts/check-site.ts`, `tests/`, Headless Chrome, `decapod validate`):** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, all 19 Deno test suites (`91/91` passing), headless Chrome rendered desktop (`1440x900`) and mobile (`390x844`, `320x568`) verification on `/darkmatter/`, `decapod rpc --op specs.refresh`, governed plan/claim/spec-review/trajectory/checkpoint updates, and `decapod validate --format json` (`publication_ready: true`) before opening the non-draft PR.

## Hosted Darkmatter Mobile UX & Pre-Cached Governance Estate Publication (`code_01manrvjwxfwph73`)

- **Clean Verbatim Portal Export & Source Verification (`cloud-app-manifest.json`, `darkmatter/preview/decapodlabs-*.json`):** Export the 86-file portal bundle from clean upstream commit `6bf412747c850087c7855c3f84f001c171eb2d60` (`source_clean: true`, `asset_release: "20261224-pro-purchase-first-funnel"`) into an isolated site worktree while retaining all prior revision-addressed `darkmatter/morphogenesis/<rev>/` directories, and verify `86/86` SHA-256 digests and byte-for-byte upstream source parity (`source_verified: true`). Note that because upstream commit `6bf412747c850087c7855c3f84f001c171eb2d60` retained `asset_release: "20261224-pro-purchase-first-funnel"`, operators should confirm post-merge edge cache freshness on `admin/admin.css`, `admin/darkmatter-superstructure-adapter.js`, and `darkmatter/index.html` after GitHub Pages deploys.
- **Full Offline, Rendered & Governed Qualification Gate (`scripts/check-site.ts`, `tests/`, Headless Chrome, `decapod validate`):** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, all 17 Deno test suites (`85/85` passing), Python em-dash and `#434` confidentiality scans (`0` hits), and headless Chrome rendered checks across `1440x900`, `390x844`, and `320x568` (`0px` overflow, `0` overlapping preview pills, `200 OK` on all three `decapodlabs-*.json` governance snapshots, `0` runtime exceptions), followed by `decapod rpc --op specs.refresh`, governance plan/claim/spec-review/trajectory/checkpoint updates, and `decapod validate --format json` (`publication_ready: true`) prior to PR creation.

## Unified Site Funnel & `20261224-pro-purchase-first-funnel` Portal Bundle Publication (`cicd_01man5qr4x6svfx8`)

- **Clean Portal Bundle Sync & Provenance Verification (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** Copy all 83 compiled portal files and `cloud-app-manifest.json` verbatim from clean upstream revision `14902399e650f0a729b39447c285a4e1dabdd954` (`source_clean: true`, `asset_release: "20261224-pro-purchase-first-funnel"`), keeping `pricing.html` marked `noindex,nofollow` while `pricing/index.html` stays canonical and indexable.
- **Full Offline + Browser Qualification Gate (`scripts/check-site.ts`, `tests/`, Headless Chrome CDP):** Reconcile `.decapod/config.toml` `reviewed_sources_digest` (`sha256:c99eb40e6b02e9af03345375d4264ef77cbd187621fb2d231855c93db79e8fa1`) for the expanded 16-document `scripts/check-site.ts` verifier (`pricing/index.html` and `enterprise/index.html` added), verify all 16 Deno test suites (`81/81` passing), run exact-origin Headless Chrome CDP qualification across Desktop (`1440x900`) and Mobile (`390x844`, `320x568`) (`30/30` passing, `0px` horizontal overflow, `0` console/page errors, golden `5x6 = $1,500.00/mo` handoff verified), pass `decapod validate` (`publication_ready: true`), merge upstream backend first before merging `decapodlabs.github.io`, and confirm live GitHub Pages deployment afterward.

## Authoritative Site Projection Re-Export, Multi-State Visual Qualification & GATE Publication (`feat_01mamvybff519p1k`)

- **Re-Exporting & Keeping Static Fallback Parity (`assets/site-darkmatter-projection.json`, `index.html`):** Run `darkmatter --repo <site-repo> --rev <40-hex-sha> --export-projection` to refresh `datasets.site`, update `#dmHudCommit`, `#dmHudCounts`, `#dmHudDigest` (`title` + prefix), `#dmSourceRevLink`, and `#dmCopyExportBtn` in `index.html` directly from the same exported JSON, and verify exact byte parity with `tests/site_uplift_311_318_test.ts`.
- **Rendering `/gate/` Official Social Card (`scripts/generate-gate-social.py`):** Run `uv run --with pillow python3 scripts/generate-gate-social.py` (verifies canonical `assets/logo-b.png` SHA-256 before writing `gate/gate-social.png`) and visually inspect the rendered `1200x630` PNG.
- **Multi-State Browser, Contrast & Container Validation Gate:** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, all 15 Deno test suites (`77/77`), and headless Chrome CDP qualification across `1440x900`, `768x1024`, `390x844`, `320x568`, `200%` zoom, `prefers-reduced-motion: reduce`, no-JS, failed-fetch (HTTP 500 injection), pointer-hover gravitational typography, composited WCAG contrast measurement (`> 7:1`), and the company-branded `Talk to us` drawer + `/contact/` embed, followed by containerized Linux ARM64 `decapod validate --format json` prior to PR creation and post-merge live HTTPS readback.

## Refreshing the Live Homepage Darkmatter Structural Projection & Running Visual Qualification (`code_01mamj9yq4qzxwnz`)

- **Reproducing `assets/site-darkmatter-projection.json`:** Export verbatim projections with the released `darkmatter` binary (`darkmatter --repo <site-repo> --rev <40-hex-sha> --export-projection` and `darkmatter --repo <darkmatter-repo> --rev <40-hex-sha> --export-projection`) and assemble `decapodlabs.site-darkmatter-projection.v1` preserving exact `commit_sha`, `tree_sha`, `overview_content_digest`, `components`, and `edges` without synthetic fabrication.
- **Verification & Visual Qualification Gate:** Run untouched `deno run --no-remote --no-npm --allow-read=. scripts/check-site.ts`, run all 15 Deno suites (`deno test --no-remote --no-npm --allow-read=. tests/`), run headless Chrome CDP checks across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`, `320x568`) verifying `0px` horizontal overflow, header hide/reveal behavior, Matrix and module inspector interactions, and zero JS/console errors, inspect rendered screenshots, then run governed `decapod validate` before PR creation and post-merge live GitHub Pages readback.

## Unified Documentation Build & Publication (`.github/workflows/docs-publish.yml`, `#288`)

- Reconcile `.decapod/config.toml` `reviewed_sources_digest` and `reviewed_commands_digest` for `scripts/build-docs.ts` and `.github/workflows/docs-publish.yml` (`source_coverage` entry `ci_only = true`).
Update the docs hub in `renderHub` and its card summaries in `docs/sources.json`. Check the published portability fragment and case study link after rebuilding. For chapters marked `published`, review the HTML and update search headings, text and snippet from the visible article in the same change.

Edit site Markdown guides in `scripts/decapod-*.md` and review their selection in `scripts/decapod-book.json`. Rebuild the articles and search together, preserve existing fragment links and verify each editor opens the matching site source.

Before adding `public_source` to `docs/sources.json`, confirm that a signed-out reader can open the repository and the documentation files at the configured branch. Remove the entry if visibility changes. Run the offline documentation tests in `.github/workflows/docs-publish.yml` against regenerated pages and search entries before publication.

- `.github/workflows/docs-publish.yml` checks out `DecapodLabs/decapod` (`master`) and `DecapodLabs/memoria` (`main`) with non-cone sparse checkout (`sparse-checkout-cone-mode: false`) covering both `docs` and `Cargo.toml`, alongside other product guides. This guarantees `scripts/build-docs.ts` can read `[package]` or `[workspace.package]` semver versions from `Cargo.toml` on every scheduled run, `workflow_dispatch`, or `repository_dispatch` (`docs-updated`) release cut without requiring manual edits to `docs/docs.json`.
- Run `deno run --no-remote --no-npm --allow-read --allow-write scripts/build-docs.ts --source memoria=../memoria --source decapod=../decapod` to refresh the guide, release badges, chapter index, and shared search. The publisher refreshes the two public checkouts and verifies the pinned Darkmatter export on every run. Confirm that the job summary reports nine Darkmatter guides from the approved revision and that the local project guide appears in search. Products without a checkout or a pin retain their published search entries. If the kernel has no `docs/docs.json`, the fallback chapter list must cover every link in `docs/book/src/SUMMARY.md`. Add newly published chapters to `scripts/decapod-book.json` and `sitemap.xml` before regenerating.
- To adopt or replace an export, review the complete directory for public distribution, including the export manifest. Pages serves the repository root. Obtain the approved product revision and export digest from the release review. Commit the exact directory under `docs-inputs/<product>/` and the matching `reviewed_export` entry in `docs/sources.json` together. Do not copy approval values from an unverified input. Check the generated routes, assets, search index and job summary before promotion.
- A missing or changed file, extra input or stale pin stops publication. Restore the reviewed pair or revert both changes together. Without a pin, retain the published guides and search entries and report that they were not refreshed.
- Verify `scripts/check-site.ts`, `tests/docs_portal_test.ts`, and `tests/trust_privacy_contract_test.ts` (read-only `--allow-read=.`), pass `decapod validate`, merge to `main`, trigger `docs-publish.yml`, and verify live HTTP readback on `https://decapodlabs.ai/docs/`, `https://decapodlabs.ai/docs/decapod/`, and `https://decapodlabs.ai/docs/memoria/`.

## Commercial Uplift & Portal Bundle Publication (`#265`-`#269`)

- Reconcile `.decapod/config.toml` `reviewed_sources_digest` for the extended `scripts/check-site.ts` static-source verifier (which now checks `/assurance/`, `/contact/`, the single-sentence hero contract, and authoritative Darkmatter Pro catalog pricing while keeping `#cloud`, `teamPriceEstimator`, `public-pricing.json`, and stale `$100/$1,104` blocked).
- Export the clean 81-file `20261218-seat-relinquish-735` portal bundle (`source_revision: f959d27ca952a8d232e8c055685cdbe8e4c42f48`, `source_clean: true`, 81/81 SHA-256 verified) while retaining prior `darkmatter/morphogenesis/<rev>/` directories for active clients.
- Verify all 49 Deno tests (`deno test --allow-read --allow-env tests/`) and `scripts/check-site.ts`, pass `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and perform live HTTP/DOM readback across `/`, `/assurance/`, `/contact/`, `/products.html`, `/darkmatter/`, `/admin/`, and `/pricing`.

## Downloadable rollback experiment graphics

Run the read-only Deno suite including `tests/rollback_brand_test.ts` and check the two transparent marks on contrasting surfaces. Confirm the ZIP and JSON digests against the recorded trial before delivery.

## Repository history publication

Preserve the previous live manifest and site revision before publishing 20261217-repository. Deploy the verified browser files together through the existing Pages branch. Retain prior revision-addressed resources. Confirm the Pages build commit and compare canonical and release-keyed responses to the approved manifest, including both on-demand scripts. For rollback, restore the prior verified bundle and matching publication contract together through the same governed process.

## `20261214-darkmatter-ux-pass2` Portal Bundle Release

- Export the clean 64-file `20261214-darkmatter-ux-pass2` bundle (`source_revision: cb58dcab564bd5546c8296be474fe74fb0901708`, `darkmatter-shared-source: ba255ec5edc39a167e94035bf3df4e3a8cafdce0`, `source_clean: true`) verbatim into an isolated site worktree while retaining earlier `darkmatter/morphogenesis/<rev>/` directories (`5f34c031...`, `75bb4718...`, `6662c182...`, `61d5647d...`, `189f781a...`) for in-flight clients.
- Verify all 64 SHA-256 digests against the predecessor manifest (`verify-cloud-web-publication.mjs --dir ... --previous-manifest ... --expected-source-revision cb58dcab564bd5546c8296be474fe74fb0901708`), pass `scripts/check-site.ts` and Cloud provenance/confidentiality checks in `tests/publication_provenance_test.ts`, complete `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and run independent live edge readback (`verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision cb58dcab564bd5546c8296be474fe74fb0901708 --verify-edge-headers`).

## `20261214-darkmatter-source-auth-fix` Portal Bundle Release

- Export the clean 64-file `20261214-darkmatter-source-auth-fix` bundle (`source_revision: e45646eb796779a6514a406f555533c811e6eb9e`, `darkmatter-shared-source: 5f34c03101c571db3ca97d9f59b79dd382b17fdd`, `source_clean: true`) verbatim into an isolated site worktree while retaining earlier `darkmatter/morphogenesis/<rev>/` directories (`75bb4718...`, `6662c182...`, `61d5647d...`, `189f781a...`) for in-flight clients.
- Verify all 64 SHA-256 digests against the predecessor manifest (`verify-cloud-web-publication.mjs --dir ... --previous-manifest ... --expected-source-revision e45646eb796779a6514a406f555533c811e6eb9e`), pass `scripts/check-site.ts` and Cloud provenance/confidentiality checks in `tests/publication_provenance_test.ts`, complete `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and run independent live edge readback (`verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision e45646eb796779a6514a406f555533c811e6eb9e --verify-edge-headers`).

## `20261214-darkmatter-source-spacetime-custody` Portal Bundle Release

- Export the clean 64-file `20261214-darkmatter-source-spacetime-custody` bundle (`source_revision: 518a3ca974a225bced3ebc32a4a7f15962af705d`, `darkmatter-shared-source: 75bb47184ecd931ba80e64f1620ef4b070492537`, `source_clean: true`) verbatim into an isolated site worktree while retaining earlier `darkmatter/morphogenesis/<rev>/` directories for in-flight clients.
- Verify all 64 SHA-256 digests against the predecessor manifest (`verify-cloud-web-publication.mjs --dir ... --previous-manifest ... --expected-source-revision 518a3ca974a225bced3ebc32a4a7f15962af705d`), pass `scripts/check-site.ts` and Cloud provenance/confidentiality checks in `tests/publication_provenance_test.ts`, complete `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and run independent live readback against `https://decapodlabs.ai`.

## `20261214-darkmatter-webgl2-cloud-todos` Portal Bundle Release

- Export the clean 64-file `20261214-darkmatter-webgl2-cloud-todos` bundle (`source_revision: 75f4e8083dce4bbea4f7a5db2caa32c303650088`, `darkmatter-shared-source: 6662c1825f61ebbd07d07966bc58c9112a16b830`, `source_clean: true`) via `portal/build-cloud-web.mjs` verbatim into an isolated `DecapodLabs/decapodlabs.github.io` worktree while retaining earlier `darkmatter/morphogenesis/<rev>/` directories for in-flight clients.
- Verify all 64 SHA-256 digests against the predecessor manifest (`verify-cloud-web-publication.mjs --dir ... --previous-manifest ... --expected-source-revision 75f4e8083dce4bbea4f7a5db2caa32c303650088`), pass `scripts/check-site.ts`, `tests/publication_provenance_test.ts`, `tests/seo_discovery_201_test.ts`, and `tests/trust_privacy_contract_test.ts`, complete containerized `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and run independent live readback against `https://decapodlabs.ai` (`verify-cloud-web-publication.mjs --url https://decapodlabs.ai --expected-source-revision 75f4e8083dce4bbea4f7a5db2caa32c303650088 --verify-edge-headers`).

## `20261213-darkmatter-seo-discovery` portal bundle release (#201, #141)

- Ingest the clean 64-file `20261213-darkmatter-seo-discovery` export (`source_revision: e12a190d45b723ca5fa94c1e8a2c15c4b830611b`, `source_clean: true`) verbatim into `DecapodLabs/decapodlabs.github.io`, verify all 64 SHA-256 digests and `darkmatter/index.html` social metadata via `tests/publication_provenance_test.ts` and containerized `decapod validate`, merge to `main`, wait for GitHub Pages deployment, and verify live `64/64` edge provenance (`--verify-edge-headers`) and canonical crawl health on `https://decapodlabs.ai/`.

For a release that updates the public preview reader, exercise file and symbol inspection after publication. The preview must bind Source to the public corpus repository, file path, and exact revision before showing text. Keep the authenticated structural view free of locally read source material.

For a workspace revision release, accept only the generated browser bundle from the clean accepted upstream tree. Independently match the exact shared frontend and its manifest at the stable and revision-addressed paths. Advance the cache identity only after checking it against the live predecessor. Retain older revision-addressed files so existing clients can finish loading their original release. Confirm the exact Pages build and rerun the public asset verifier after merge.

Build the settings release from the clean accepted upstream revision. Verify the hosted API before publication and then compare every served bundle digest to the generated manifest.

For a Darkmatter preview control release, verify the generated asset manifest against all listed files. Exercise logo activation by pointer and keyboard, contrast during GitHub PKCE, dismissal during exploration, and the on-demand film. Confirm the signed-out source preview and renderer remain on the published v5.0.0 revision.

Publish the nontransactional pricing preview and verified launch film through the existing GitHub Pages main/root setup after exact-candidate governed validation. Rebase onto the latest accepted main and preserve other agents' design changes. Inspect actual Pages publication and all public documents; do not infer deployment from Git alone.

Public Cloud sales presentation (`20261127-uplift`, compiled from `DecapodLabs/propodus` `7e4aba65`) is live on `/pricing`, `/signup`, and `/admin` using compiled static bundles published via `cloud-app-manifest.json`, paired with self-hosted Geist public marketing/proof/trust/rework/clack pages (`#103`, `#104`, `#106`) and root `/decapod/sitemap.xml` + `/decapod/llms.txt` discovery links (`#101`). Backend merchant configuration and webhook processing operate independently of static GitHub Pages deployments.

## Service Level Objectives
No new uptime, support, backup, launch date or recovery commitment is declared.

## Monitoring
Verify homepage navigation, the standalone offering page, the exact quickstart destination, responsive layout and actual disabled Cloud control. Existing media publication remains a separate workflow; it does not attest hosted payments.

## Incident Response
Repair or revert broken static navigation or presentation bundles through governed Git. This static site holds no customer credentials, billing records, or operational secrets.

## Regenerate and publish the launch film

Install the existing pinned renderer dependencies in an isolated Python environment; run python scripts/render-launch.py --evidence evidence/pi-1758-20261117-01 and python scripts/verify-launch.py. Pinned licensed fonts avoid platform font discovery. Record actual FFmpeg/Python versions; encoding bytes can differ between platforms and must be reverified. The source manifest and renderer keep observed events separate from editorial language.

Commit authored specs, native projections, reviewed source inventory and governance checkpoint before normal decapod validate and workspace publish. Preserve the accepted static-source command and CI-only coverage row. Existing main/manual media automation regenerates marketing assets only; it cannot authorize kernel work or hosted purchase. After publication, verify real public HTML, media responses and browser playback. Keep all operational captures and credentials outside Git.

## Container proof execution

The accepted custody policy requires the native prepared Linux container, including a private database snapshot mounted into tmpfs. `.decapod/config.toml` enables `[governance.db_maintenance] enabled = true` (default safe allowlist permitting diagnostics and snapshot `backup`, keeping `owner_repair_enabled = false`) so `decapod workspace ensure --container` can create the private tmpfs snapshot cleanly under Decapod v0.191.0+. Keep `target/` ignored before creating that snapshot. Install the official Linux ARM64 Deno 2.9.8 at the accepted static-source program path; preserve the declared command, arguments, empty environment and timeout. Native proof measures the actual execution binary rather than borrowing a host result. Run validation and publication in the same container custody; export receipts, never import its mutable private database into the host. Existing GitHub credentials are forwarded only through the process environment and remain outside Git. Stop the owned container and remove its snapshot after delivery.

<!-- decapod:capability-overlay:background-processing:start -->

Generated capability obligations: `background-processing` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Background Processing Operations Overlay

### Queue Visibility
- Queue depth, processing rate, and latency MUST be monitored
- If a dead-letter queue exists, define visibility and alerting obligations for it
- Worker health and processing rate metrics required

### Shutdown Behavior
- Graceful shutdown: stop accepting new work, finish current job
- Drain behavior and timeout MUST be selected for the deployment
- Termination and requeue behavior MUST be selected and proven for the deployment

### Worker Health
- Worker liveness and readiness probes
- Queue depth alerts for backpressure detection
- Processing latency percentiles (p50, p95, p99)
<!-- decapod:capability-overlay:background-processing:end -->

<!-- decapod:capability-overlay:persistent-state:start -->

Generated capability obligations: `persistent-state` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Persistent State Operations Overlay

### Backup & Recovery
- Backup scope, schedule, retention, and restore evidence MUST be selected for the project
- Recovery point objectives MUST be explicit project decisions, not assumed values
- Recovery time objectives MUST be explicit project decisions, not assumed values
- Restore verification cadence MUST be recorded with the operational proof plan

### Migration Operations
- All schema changes via migration files
- Migration rollback procedures documented
- Migration downtime and availability effects MUST be declared; zero downtime requires project-specific proof
- Migration health checks and rollback triggers
<!-- decapod:capability-overlay:persistent-state:end -->

<!-- decapod:codebase-contract:start -->

## Codebase Contract Snapshot

- Operational/deployment/workflow surfaces (4): `.github/workflows/docs-publish.yml`, `.github/workflows/marketplace-live-smoke.yml`, `.github/workflows/public-evidence.yml`, `.github/workflows/site-bootstrap.yml`
<!-- decapod:codebase-contract:end -->

<!-- decapod:codebase-attestation:start -->

## Codebase Attestation

- Repository signal fingerprint: `5925023eb76f1b93b8d4bfd3b5a722a18596244db45eadf14d5d65eefad23232`
- Significant implementation surfaces: `.github/` (4 files), `README.md/` (1 files), `admin/` (6 files), `cloud-flow.js/` (1 files), `contact/` (1 files), `darkmatter/` (340 files), `darkmatter-stage.js/` (1 files), `docs/` (1 files), `evidence/` (4 files), `main.js/` (1 files), `media/` (6 files), `metrics/` (1 files), `orbit.js/` (1 files), `pricing.js/` (1 files), `scripts/` (11 files), `services/` (17 files), `shared/` (2 files), `signup/` (1 files), `status/` (1 files), `tests/` (40 files), `trust/` (1 files), `whole-system/` (2 files)
- Refreshed from the current codebase by `decapod rpc --op specs.refresh`
<!-- decapod:codebase-attestation:end -->

## Canonical /darkmatter/ static Pages publication (#164, #131)

- Static GitHub Pages serves `https://decapodlabs.ai/darkmatter/` as the primary Cloud application entrypoint while retaining `/cloud/`, `/pricing`, `/pricing/`, `/signup/`, `/admin/`, and `/cloud/admin/` as `noindex,nofollow` compatibility routes pointing `rel="canonical"` to `https://decapodlabs.ai/darkmatter/`.
- All 39 portal files and `cloud-app-manifest.json` (`asset_release: 20261211-darkmatter-v450-superstructure`, `source_revision: 9c9d9ce945260aad3da8d06b2821e20007a1082a`, `source_clean: true`) are copied byte-for-byte verbatim from clean upstream builds with per-file SHA-256 verification and confirmed live after GitHub Pages deployment succeeds.

## Expanded offline SEO, walkthrough, pricing, and edge-provenance release gates (#201, #205, #206, #207, #141)

- `scripts/check-site.ts` (invoked by `decapod validate` inside the prepared Linux ARM64 container) validates all 12 public HTML documents (unique IDs, local assets, fragment targets, accessibility baseline, JSON-LD syntax, duplicate canonical titles/descriptions), `sitemap.xml` canonical alignment, `robots.txt` directives, `assets/public-pricing.json`, and walkthrough evidence JSON files offline.
- `tests/seo_discovery_201_test.ts` and `tests/product_walkthrough_205_206_207_test.ts` enforce Darkmatter-first navigation, social metadata/assets, `#141` strict edge HTML transform provenance, Signal/Twelve Frames evidence integrity, and pre-auth price parity before GitHub Pages publication and post-deploy live crawl/header verification.
