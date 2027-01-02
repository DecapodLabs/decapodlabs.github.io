# Security

## First-party account receiver

`tests/publication_provenance_test.ts` requires a clean account release and checks that all nine fresh entry forms have fixed Studio destinations. Only a boolean marker on the normalized account path can resume a scrubbed entry. The cloud alias itself never grants that exception. Query and fragment state stay at the original origin. The typed history marker on the normalized account path prevents dropping a pending action on refresh. Browser state cannot authorize a purchase, repository or team grant. `tests/trust_privacy_contract_test.ts` retains the existing nine guarantees and distinguishes an observed Clack website delivery discrepancy from account behavior.

## Omnigent evidence

The evidence checker reads files under the website root and never fetches document links. It skips hidden files and symlinks. Public CI uses read-only contents permission without persisted checkout credentials. The historical exceptions in tests/support/portable-links.ts require exact paths and content digests. They preserve provenance without treating an unavailable reference as proof.

## Marketplace plugin workflows

The site displays synthetic inputs and builds shell examples from reviewed IDs and operations in `marketplace/first-runs.json`. It does not execute commands. `resolvePluginCardActionState` suppresses install commands for unavailable releases and subscription bundles. Only a server response can establish ownership. The services finder sends no search terms to the network. The pilot replay compares a fixed synthetic report locally. A match cannot establish authorship, passing tests or release approval. If the browser lacks Web Crypto the page shows a static example.

## Local documentation exports

Only regular files in an approved product directory may supply an export. Verify the full file list, byte counts, hashes, product route and revision against the site registry before rendering. Refuse links, unpinned inputs, conflicting source overrides and unexpected editor metadata. Export data cannot enable an editor or select a repository checkout. The published Darkmatter input directory contains only the reviewed export manifest, product manifest, nine guides and three images. Review every file as public content, including metadata that the renderer does not display.

## Services Storefront Fail-Closed Gate, Strict CSP/SRI & Preserved Estate Boundaries (`code_01mb2efaxx6pzgj1`)

- **Fail-Closed Services Checkout & Safe DOM Isolation (`services/catalog.json`, `services/catalog.mjs`, `services/storefront.mjs`, `contact/booking.js`, `services/**/*.html`):** All 12 `/services/` pages enforce strict CSP (`default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; frame-src https://calendar.google.com; connect-src 'self' https://api.decapodlabs.ai; form-action 'self' https://api.decapodlabs.ai; base-uri 'none'`), `<meta name="referrer" content="no-referrer">`, and pinned SHA-384 SRI digests on `services/services.css` and `services/storefront.mjs`. `services/catalog.mjs` and `services/storefront.mjs` forbid `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`/`Function`, keep `live_checkout_enabled: false` fail-closed offline, reject malformed catalog payloads and private fields, never treat redirect query params (`?checkout=success`) as settled payment without authoritative verification, and scrub checkout return query params via `history.replaceState`. `contact/booking.js` strictly allowlists known service slugs and quote IDs before rendering via `textContent`.
- **Preserved Zero-Egress Creator Studio, Privacy & Portal Custody:** `/marketplace/creator/` keeps strict `connect-src 'none'; form-action 'none'` CSP and untouched `creator.mjs` while pinning refreshed SHA-384 SRI on `creator.css`; `/marketplace/` pins refreshed SHA-384 SRI on `storefront.css` and preserves live PKCE S256 OAuth; zero `U+2014` em-dashes, zero selective-disclosure leaks, unchanged Trust & Privacy Contract `1.0.2`, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files remain byte-untouched.

## Unchanged Security, Privacy & Portal Custody Boundaries (`code_01mb2393xkw7e445`)

- **Copy-Only Surface Alignment (`index.html`, `products.html`, `decapod.html`, `main.js`, `research/cases/right-to-leave/index.html`):** Replaces only stale `"Prelaunch"` Marketplace labels with accurate signed-binary commercial descriptions while preserving honest `Coming soon` third-party publishing notices, unchanged CSP/SRI policies, zero `U+2014` em-dashes, zero selective-disclosure leaks, zero Gatekeeper violations, untouched `scripts/check-site.ts` and `.decapod/config.toml`, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files byte-untouched.

## Unified Marketplace Surface Integrity & Preserved Security Boundaries (`feat_01mb1zk1n79c45eh`)

- **Preserved CSP, SHA-384 SRI & Fail-Closed Auth/Catalog Custody (`marketplace/index.html`, `marketplace/storefront.css`, `marketplace/storefront.mjs`, `marketplace/index.json`):** Maintains identical `/marketplace/` CSP (`default-src 'none'; connect-src 'self' https://api.decapodlabs.ai; form-action 'self' https://api.decapodlabs.ai;`), refreshed exact SHA-384 SRI hashes on `storefront.css` and `storefront.mjs`, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage` usage, zero `U+2014` em-dashes, zero selective-disclosure leaks, unchanged S256 PKCE + single-use `login_nonce` verification, unchanged fail-closed `Purchased · Held` and static availability boundaries, unchanged `/marketplace/creator/` `connect-src 'none'` isolation, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files byte-untouched.
- **Accurate Cryptographic vs. Sandbox Capability Representation:** Clearly separates `Shattered Box` (`official.shattered-box`, rotating KMS signing keys and split-authority threshold attestation for cryptographic fingerprint checksums) from `oh-my-sandbox` (`official.oh-my-sandbox`, isolated adversarial sandbox runner with default-deny egress) so security reviewers and buyers never conflate signing-key custody with execution sandboxing.

## Read-Only Live-Origin Synthetic Verification Boundary (`feat_01mb1wq0pew6mt6s`, `#380`)

- **Least-Privilege Workflow & Strictly Read-Only Network Scope (`.github/workflows/marketplace-live-smoke.yml`, `scripts/check-marketplace-live.mjs`):** Runs strictly under `permissions: contents: read`, `persist-credentials: false`, and Deno `--no-remote --no-npm --allow-net=decapodlabs.ai,api.decapodlabs.ai` using `GET` requests with `credentials: 'omit'` and `redirect: 'manual'` on OAuth endpoints; never handles tokens, credentials, cookies, or checkout mutations, never contacts third-party hosts, and never follows external OAuth redirects to third-party origins.
- **Fail-Closed Verification & Preserved Estate Boundaries:** Rejects any SRI digest mismatch, missing SRI attribute, legacy scaffolding regression, `U+2014` em-dash, disabled GitHub auth provider, non-302 auth response, or foreign OAuth redirect host; contains zero unsafe code/DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`/`Function`/`localStorage`/`sessionStorage`), zero selective-disclosure leaks, and leaves `marketplace/`, `scripts/check-site.ts`, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files byte-untouched.

## Fail-Closed Public Docs Edit-Link Allowlist & Proof Profile Reconciliation (`feat_01mb1wq1rz5ec3cv`)

- **Private-Origin Edit-Link Prevention (`scripts/build-docs.ts`, `tests/everyday_prompts_faq_306_test.ts`):** `renderEditor` enforces explicit fail-closed repository allowlisting (`ALLOWED_PUBLIC_EDIT_REPOS` / `isAllowedPublicEditRepo`) permitting only verified public repositories (`DecapodLabs/decapod`, `DecapodLabs/memoria`, `DecapodLabs/decapodlabs.github.io`, `DecapodLabs/darkmatter-releases`), preventing private upstream slugs from ever emitting public `Edit on GitHub` links in rendered `docs/**/*.html`.
- **Reconciled Source Inventory & Unchanged Security Posture (`.decapod/config.toml`):** Updated `[proof.required_profile].reviewed_sources_digest` to match the guarded `scripts/build-docs.ts` source inventory (`sha256:a3d15a998fedd7ba08a0b52db5237287a3883ab9013febd61a2dc83cc2995e6e`) with zero obligation weakening, zero `U+2014` em-dashes, unchanged Trust & Privacy Contract `1.0.2`, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files byte-untouched.

## Live PKCE Nonce Verification, Ephemeral Storage & Fail-Closed Edge Auth (`cicd_01mb0h99eg8jyfxr`)

- **CSRF-Hardened S256 PKCE & Single-Use Nonce Enforcement (`marketplace/storefront.mjs`, `marketplace/index.html`):** Generates 256-bit WebCrypto `code_verifier` and `login_nonce` secrets stored strictly in ephemeral `sessionStorage` with a 15-minute TTL (zero `localStorage`), validates single-use `login_nonce` equality on `?code=` return before calling `POST /auth/v1/token?grant_type=pkce`, immediately strips `code`, `login_nonce`, `auth_code`, `buy`, and `error` parameters via `history.replaceState`, and restricts `return_to` strictly to `https://decapodlabs.ai/marketplace...` (rejecting foreign origins and unknown plugin IDs fail-closed).
- **Authoritative Server Re-Verification & Unchanged Boundaries:** Re-verifies any stored tab session live against `GET /auth/v1/user` (clearing `sessionStorage` immediately on `401`), revokes via `POST /auth/v1/logout` on Sign Out, strictly allowlists Stripe/API checkout redirect hosts (`checkout.stripe.com`, `api.decapodlabs.ai`), keeps zero HTML sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `U+2014` em-dashes, zero selective-disclosure leaks, unchanged `/marketplace/creator/` `connect-src 'none'` isolation, and all 106 SHA-256-pinned `cloud-app-manifest.json` portal files byte-untouched.

## Marketplace GitHub OAuth, Signed Rust Binary Moat & Zero-Egress Creator Boundary (`code_01mb07cwqhr8wmd3`)

- **Scoped API Egress, Fragment Scrubbing & Zero-Egress Creator Isolation (`marketplace/index.html`, `marketplace/creator/index.html`, `marketplace/storefront.mjs`):** `/marketplace/` permits `connect-src 'self' https://api.decapodlabs.ai; form-action 'self' https://api.decapodlabs.ai;` strictly for explicit user-initiated GitHub OAuth sign-in, single-use `#auth_code=` bootstrap token exchange (immediately scrubbed via `history.replaceState` before network use), session refresh/revocation, live authoritative pricing/entitlement reads (`GET /v1/marketplace/storefront/state`), and fail-closed checkout initiation (`POST /v1/marketplace/storefront/checkout`). Anonymous loopback static browsing issues zero external requests, and `/marketplace/creator/` remains strictly `connect-src 'none'; form-action 'none'` with zero network APIs.
- **Fail-Closed Entitlements, Signed Binary Enforcement & Safe DOM Rendering (`marketplace/storefront.mjs`, `tests/marketplace_storefront_appstore_test.ts`):** `normalizeStorefrontState` rejects `authenticated: false` identity spoofs, malformed handles, revoked grants, and foreign `checkout_url` hosts (permitting strictly `checkout.stripe.com` and `api.decapodlabs.ai`), keeping OAuth credentials strictly in memory with zero `localStorage`. `buildGithubStartUrl` encodes validated plugin IDs exclusively inside `/marketplace/?buy=<id>` `return_to` paths and rejects unknown IDs or foreign origins fail-closed. All cards, product-stage schematics, and slide-over drawers render exclusively via safe DOM APIs and static inline SVG `<use href>` with zero HTML sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), exact SHA-384 SRI hashes, zero hardcoded static pricing literals, strict security-hold disabling (`Purchased · Held` disables install and checkout), zero unsigned local sideloads (platform-signed Rust binaries only), and zero selective-disclosure leaks or `U+2014` em-dashes while leaving all 106 SHA-256-pinned portal files in `cloud-app-manifest.json` byte-untouched.

## Zero-Egress SKILL.md Creator Preview & Honest Availability Boundary (`code_01mazrphevg85qyz`)

- **Browser-Enforced Zero-Egress, Stale-Export Invalidation & Strict Untrusted-Text Isolation (`marketplace/creator/index.html`, `marketplace/creator/creator.mjs`, `marketplace/skill-preview.mjs`):** `/marketplace/creator/` enforces `Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'`, `<meta name="referrer" content="no-referrer">`, and exact SHA-384 Subresource Integrity (`integrity="sha384-..."`) on its stylesheet and ES module script. Both `creator.mjs` and `skill-preview.mjs` contain zero network/telemetry/storage APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `localStorage`, `sessionStorage`), zero `eval`/`Function`, and zero HTML sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`), rendering raw `SKILL.md` bytes strictly via `textContent`. Every form edit immediately invalidates cached inspection/draft state and disables both downloads (`invalidatePreview`), while monotonic `state.revision` checks discard stale async digest or file-read results so uninspected or unchecked-rights state can never be exported.
- **Fail-Closed Rejection, Security-Hold Non-Relisting & Non-Authority Enforcement (`marketplace/skill-preview.mjs`, `marketplace/catalog.mjs`, `marketplace/storefront.mjs`):** Rejects multi-file selections, archive/binary/script filenames, invalid UTF-8 bytes, control/bidi characters, executable script fences, shebang lines, active HTML/event handlers, local relative dependency links, undeclared remote URLs, unsupported frontmatter keys (`grants_readiness`, `approved`, `scripts`, etc.), privileged non-read-only capabilities, reserved official namespaces (`decapodlabs`, `official`, etc.), and tampered draft round-trips. Exported `decapod.skill-draft.v1` bundles remain explicitly `local_only: true`, `published: false`, `submitted: false`, `grants_readiness: false`, and `admission_status: "local_draft_unadmitted"`. Held or quarantined revisions immediately leave the eligible catalog (`resolveReleaseAvailability` / `filterEligibleCatalogListings`), stale offers explain temporary unavailability with install and checkout disabled, safe prior versions require independent eligibility plus explicit version choice (never silent downgrade), returning a held revision to review moves strictly to `pending` with zero automatic relisting (`transitionReleaseHoldState`), and private security findings, appeal threads, and owner controls (`FORBIDDEN_PRIVATE_CATALOG_FIELDS`) fail closed and remain strictly absent from static output. Static catalog cards and non-available states (`empty`, `pending`, `unavailable`, `incompatible`, `withdrawn`) enforce `can_install: false` and `can_purchase: false`; samples are never displayed as sales, and all 106 SHA-256-pinned portal files in `cloud-app-manifest.json` remain byte-untouched with zero `U+2014` em-dashes and zero selective-disclosure leaks.

## Reduced Public Implementation-Layout Exposure (`docs_01max1d332ysjdch`)

- **Selective-Disclosure Hygiene (`docs/darkmatter/architecture/index.html`, `docs/search-index.json`, `assets/site-darkmatter-projection.json`):** Removes internal Go package layout paths from Darkmatter architecture documentation, offline search index entries, and homepage structural projections while keeping Trust & Privacy Contract `1.0.2`, zero covert analytics, zero `U+2014` em-dashes, full-estate HTML provenance checks, and all 106 SHA-256-pinned portal files in `cloud-app-manifest.json` byte-untouched.

## Preserved Trust Contract, Selective Disclosure & Portal Custody (`secu_01mawz6jwk42rvt1`)

- **Unchanged Security & Privacy Guarantees (`trust/index.html`, `assurance/index.html`, `gate/index.html`, `index.html`):** Preserves Behavioral Privacy & Trust Contract `1.0.2`, zero third-party analytics, all nine trust invariants, host execution and enforcement boundaries, zero `U+2014` em-dashes, full-estate HTML selective-disclosure compliance, and all 106 SHA-256-pinned portal files in `cloud-app-manifest.json` byte-untouched.

## Full-Estate Selective-Disclosure Coverage Including Exported Web Portal (`docs_01mawtab0ktx03dr`)

- **Zero-Exemption Public Surface Gate (`tests/publication_provenance_test.ts`, `cloud-app-manifest.json`):** Extends the deterministic selective-disclosure scanner in `tests/publication_provenance_test.ts` to cover all 106 manifest-pinned portal files alongside site-owned pages, blocking internal tracker HTML comments, private service/repository markers, private doctrine filenames, and `DO NOT PUBLISH` banners across every published route on `decapodlabs.ai`.
- **Verified Clean Portal Bundle Provenance (`darkmatter/index.html`, `admin/index.html`, `cloud/admin/index.html`, `admin/*.{js,css}`, `signup/signup.js`):** Re-exports the 106-file portal bundle from clean source (`source_clean: true`, `106/106` SHA-256 digests verified) with zero internal tracker comments, zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks, and zero `U+2014` em-dashes.

## Founder-Vocabulary Public Copy Hygiene & Portal Custody (`code_01mawry42q5k73vj`)

- **Selective-Disclosure & Zero-Em-Dash Compliance:** All updated headlines, leads, and living-spec sections contain strictly public product terminology and verifiable proof references with zero private repository markers, zero internal issue numbers, zero fabricated certifications or SLAs, zero third-party analytics, and zero `U+2014` em-dashes, while leaving all 106 SHA-256-pinned portal files in `cloud-app-manifest.json`, `trust/index.html` (contract v1.0.2), and `scripts/check-site.ts` byte-untouched.

## Public Editorial Hygiene & Untouched Signed-Portal Boundary (`fend_01mawr0dt8vvvgc9`)

- **Selective-Disclosure & Confidentiality Compliance (`index.html`, `products.html`, `enterprise/index.html`, `decapod.html`, `research/index.html`, `llms.txt`, `.decapod/managed/specs/*.md`):** All elevated editorial copy and living-spec updates contain strictly public product facts and reproducible proof links with zero private repository references, zero internal tracker identifiers, zero fabricated certifications or SLAs, zero third-party analytics, and zero `U+2014` em-dashes.
- **Immutable Portal & Verification Custody:** Leaves all 106 SHA-256-pinned portal files in `cloud-app-manifest.json`, `trust/index.html` (contract v1.0.2), `scripts/check-site.ts`, and `.decapod/config.toml` byte-untouched, verified by `tests/publication_provenance_test.ts` and `tests/trust_privacy_contract_test.ts`.

## Selective-Disclosure Boundary Enforcement & Public Surface Sanitization (`docs_01maw3s0mc4sqfnn`)

- **Fail-Closed Selective-Disclosure Gate (`tests/publication_provenance_test.ts`, `.github/workflows/docs-publish.yml`):** Scans all non-manifest public `.html`, `.js`, `.css`, `.md`, `llms.txt`, and `scripts/*.ts` files for internal HTML comment tracker/wave references (`(#\d+)`, `Wave \d+`), dynamically constructed private service/repository markers, private doctrine filenames, and `DO NOT PUBLISH` markers, verified against 5 synthetic restricted negative controls and 5 legitimate public technical positive controls (CLI usage, SHA-256 digests, public `DecapodLabs/decapod` links, CSS hex colors, and HTML fragment anchors). Wired directly into `.github/workflows/docs-publish.yml` so generated docs rebuilds cannot re-introduce restricted internals.
- **Sanitized Public Security & Reference Surfaces (`trust/index.html`, `assurance/index.html`, `decapod.html`, `docs/decapod/reference/*`, `llms.txt`):** Preserves Behavioral Privacy & Trust Contract `1.0.2`, zero covert analytics, all 9 trust invariants, and `106/106` `cloud-app-manifest.json` SHA-256 parity while trimming internal edge worker HMAC/byte-cap recipes, privileged database connection details, internal Rust symbol/issue dumps, and provisional 36-table counts to buyer-readable security guarantees and reproducible proof pointers.

## `20261225-darkmatter-153-pricing-polish` 106-File Verbatim Provenance & Workstation Surface Boundary (`cicd_01masrjk5m26446f`)

- **Immutable 106-File Verbatim Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 106 portal files under `asset_release: "20261225-darkmatter-153-pricing-polish"` (`source_revision: "4dc7e3eee715058c5f986737adf8c0c056ee8490"`, `source_clean: true`, `darkmatter-shared-source: "62ede05039c97a69d5c5dd6690887d3312bf35ec"`) pass predecessor-manifest anti-reuse checks and `106/106` SHA-256 verification. All 22 morphogenesis modules (including `workstation_perf.js`, `workstation_shell.js`, `workstation_commands.js`, `terminal_surface.js`, and `browser_surface.js`) and all portal HTML/JS/CSS assets enforce zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero `U+2014` em-dashes, and zero private implementation or commercial confidentiality leaks across published assets and living specs.
- **Unchanged Pre-Auth OAuth, Popover Fallback & Evidence Verification Boundaries (`tests/darkmatter_onboarding_297_298_test.ts`):** Moving preview actions into native Darkmatter `#popover-host-menu` and `#popover-estate` initiates zero automatic OAuth redirects on signed-out preview or single-repo onboarding transitions, retains Popover API fallback (`data-fallback-open="true"`) without `:popover-open` selector errors, preserves fail-closed `#97` evidence JSON verification (`credentials: "omit"`, `cache: "no-store"`, rejecting wrong values and absent fields), and keeps pre-payment GitHub OAuth strictly identity-only (`scope=user:email`) with server-enforced checkout and entitlement authority.

## `20261225-pro-purchase-first-v3` Anti-Cache-Skew & Verbatim Portal Provenance Boundary (`99e9f6456422`, `code_01marbr2mh6wxfgs`)

- **Cache-Distinct 96-File Verbatim Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 96 portal files under `asset_release: "20261225-pro-purchase-first-v3"` (`source_revision: "99e9f645642252b24705d8ca532a6987f9cb7341"`, `source_clean: true`) pass predecessor-manifest anti-reuse checks and `96/96` SHA-256 verification while preserving zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks, zero `localStorage`/`serviceWorker` usage, zero `U+2014` em-dashes, and zero private implementation or backend codename leaks across published assets and living specs.
- **Unchanged Pre-Payment OAuth & Server-Authority Boundaries:** Rotating `?v=20261225-pro-purchase-first-v3` eliminates mixed-version edge cache skew without altering pre-payment identity-only GitHub OAuth (`scope=user:email`), fail-closed catalog quote verification, or server-enforced checkout/entitlement authority.

## `b921507ee` Portal Provenance, No-Duplicate-Purchase Continuity & Public Homebrew Path Boundary (`code_01maqa2c56bc5fq5`)

- **Immutable 96-File Verbatim Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 96 portal files (`source_revision: "b921507eecbc5b91365a7296cb3f0f9073d3f753"`, `source_clean: true`, `asset_release: "20261224-pro-purchase-first-v2"`) are exported verbatim from clean upstream source with `96/96` SHA-256 verification, zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero `U+2014` em-dashes, and zero third-party trackers.
- **Post-Payment No-Duplicate-Checkout & Pre-Auth Boundaries (`cloud-flow.js`, `admin/admin.js`, `signup/signup.js`):** `buildActivationProgression` computes presentation-only stage tracking (`allowDuplicateCheckout: !paymentConfirmed`) and `admin/admin.js` hides checkout retry navigation once server receipts confirm settlement, while granting zero client-side entitlement or authorization authority (all organization provisioning, repository authorization, and seat grants remain server-enforced). Purchase-first admission of `?source=desktop`, `?source=agent`, and `?purchase_contract=darkmatter_pro&source=cli` initiates zero pre-auth Stripe network requests and preserves identity-only pre-payment GitHub OAuth (`scope=user:email`).
- **Narrow Public Homebrew Binary Path Allowlist (`tests/publication_provenance_test.ts`):** `containsRendererSourceLocator` allowlists solely the exact public Apple Silicon Homebrew binary path `/opt/homebrew/bin/darkmatter` published in rebuilt `docs/darkmatter/` pages while preserving fail-closed negative controls rejecting prefixed or arbitrary binary locators.

## 96-File Verbatim Portal Provenance & Public-Only Pricing Catalog Boundary (`20261224-pro-purchase-first-v2`, `bugs_01map2g9y8g4v9ns`)

- **Immutable 96-File Verbatim Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 96 portal files under `asset_release: "20261224-pro-purchase-first-v2"` are exported verbatim from clean upstream revision `9f25ca7f779e811a92627dac9d9f97f8d4856b31` (`source_clean: true`), verified by SHA-256 digest (`96/96`), and preserve zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero `U+2014` em-dashes, and zero third-party trackers.
- **Public-Only Pricing Projection & Non-Auto-Mutation Safeguards (`shared/pricing-catalog.js`, `admin/admin.js`):** `shared/pricing-catalog.js` exposes strictly public standard-tier USD pricing constants and calculation helpers (`pricing_version: "2026_11_18_v6"`) with zero private partner terms, internal price IDs, or secrets. Pre-payment GitHub OAuth remains identity-only (`scope=user:email`, zero `repo` scope), `#dm-purchase-panel` fails closed on quote mismatches before enabling Checkout, and signed-in users who administer existing organizations must make an explicit target choice before any workspace creation or quote request executes.

## 95-File Cache-Distinct Portal Provenance & Public-Only Decapod Labs Estate Boundary (`20261224-decapodlabs-public-estate-274`, `code_01map1d4akm31ppj`)

- **Immutable 95-File Verbatim Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 95 portal files under `asset_release: "20261224-decapodlabs-public-estate-274"` are exported verbatim from clean upstream revision `aad2c35acc471d44cb6f7be683fb67514b78da7b` (`source_clean: true`), pass predecessor-manifest cache-key collision checks (`95/95` verified), and preserve zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and zero third-party trackers.
- **Public-Only Decapod Labs Estate & WebCrypto SHA-256 Enforcement (`darkmatter/preview/decapodlabs-*.json`, `admin/darkmatter-superstructure-adapter.js`):** All nine newly published Decapod Labs snapshots represent exclusively public open-source repositories pinned to exact 40-hex commits, fetched with `credentials: "omit"` and `redirect: "error"`, validated against pinned SHA-256 digests in `admin/darkmatter-superstructure-adapter.js` before JSON decoding, and strictly read-only (granting zero execution, admission, or authenticated workspace authority).

## 86-File Verbatim Portal Bundle Provenance & Read-Only Governance Snapshot Boundary (`code_01manrvjwxfwph73`)

- **Immutable 86-File Verbatim Portal Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 86 portal assets (`source_revision: "6bf412747c850087c7855c3f84f001c171eb2d60"`, `source_clean: true`) are exported verbatim from clean accepted upstream source and verified by SHA-256 digest (`86/86`), preserving zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero `innerHTML`/`localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and zero third-party analytics or trackers.
- **Integrity-Checked Read-Only Governance Previews (`darkmatter/preview/decapodlabs-*.json`, `admin/darkmatter-superstructure-adapter.js`):** Pre-cached snapshots of `DecapodLabs/decapod` (`v0.201.2`), `DecapodLabs/dactyl` (`v0.29.0`), and the non-atomic fleet constellation (`darkmatter.fleet_constellation.v1`) are strictly public open-source observations fetched with `credentials: "omit"` and `redirect: "error"`, bounded in byte size, validated via WebCrypto SHA-256 before JSON parsing, and explicitly marked `read_only: true` and `grants_readiness: false` (granting zero execution, admission, or workspace authority).
- **Confidentiality & Renderer Source-Locator Hygiene (`tests/publication_provenance_test.ts`):** All 7 newly published/updated portal artifacts and all living specs pass automated commercial confidentiality and private-infrastructure redaction checks with zero `#434` leaks; `containsRendererSourceLocator` allowlists only the exact public Homebrew formula path `Formula/darkmatter.rb` while preserving rejection of prefixed or spoofed paths.

## Public Copy Hygiene, Confidentiality Scrub & Portal Integrity (`#334`, `bend_01manp2qnqcb8wr5`)

- **Internal Codename & Model-Name Scrub (`index.html`, `main.js`, `tests/copy_alignment_334_test.ts`):** Retires the undated `#swarms` screenshot carousel and deletes `assets/swarm-{decapod-wog,decapod-p0s,platform-delivery}.webp`, eliminating all residual `Carbon/Hydrogen` alt-text and preventing private backend codename leaks on public landing pages.
- **Honest Qualification Boundaries (`decapod.html`, `llms.txt`):** Aligns `repo.backend = "darkmatter"` with `isolated full-stack qualified` and `hosted rollout gated` status badges without claiming unverified live hosted production parity (`hosted verified` stays explicitly forbidden by automated tests).
- **Untouched Signed Portal & Spec Custody:** Preserves all 83 SHA-256 verified files in `cloud-app-manifest.json`, `assets/site-darkmatter-projection.json`, `scripts/check-site.ts`, and zero-script `/specs/**` pages with exact `specs/specs.css` SHA-256 cache-busting.

## Signed `20261224-pro-purchase-first-funnel` Bundle Provenance & Purchase-First Presentation Boundary (`cicd_01man5qr4x6svfx8`)

- **Immutable 83-File Verbatim Portal Provenance (`cloud-app-manifest.json`, `tests/publication_provenance_test.ts`):** All 83 portal assets under `asset_release: "20261224-pro-purchase-first-funnel"` are copied byte-for-byte from clean upstream revision `14902399e650f0a729b39447c285a4e1dabdd954` (`source_clean: true`), preserving zero inline `<script>` tags, `<meta name="referrer" content="no-referrer">`, zero U+2014 em-dashes, zero third-party analytics/trackers, and strict `https:` origin enforcement in `cloud-flow.js` `sanitizeReturnUrl` and `buildPurchaseHandoffUrl`.
- **Signed-Out Purchase Panel & No-Auto-OAuth Invariant (`darkmatter/index.html`, `admin/admin.js`):** `#dm-purchase-panel` acts strictly as a pre-auth commercial presentation and seat-selection form shown only when explicit commercial purchase intent is present, requiring explicit user action (`#dm-purchase-signin-btn`) to initiate GitHub OAuth and Stripe Checkout while plain `/darkmatter/` keeps the panel hidden with zero automatic redirects and zero client-side billing authority.
- **Public Confidentiality & Zero-Script Spec Hygiene (`index.html`, `main.js`, `enterprise/index.html`, `specs/**`):** Internal backend codenames and disabled 24-month prepaid claims are scrubbed from marketing surfaces (`assets/swarm-platform-delivery.webp`, `PLATFORM DELIVERY`), `/specs/**` remains strictly zero-script with verified CSS SHA-256 cache-busting, and all living specs pass the automated confidentiality gate.

## Fail-Closed Projection States, Epistemic/Confidentiality Hygiene & Scheduling Boundaries (`feat_01mamvybff519p1k`)

- **Fail-Closed Projection Verification & Safe Source Links (`darkmatter-stage.js`, `index.html`):** Failed HTTP fetches or invalid schema/digest payloads transition `#dmProvenanceBlock` to `data-projection-state="failed"` (`Projection unavailable (fail-closed)`) and clear graph state rather than presenting unverified data as live or verified. Module source URLs encode path segments cleanly under `https://github.com/<repository>/tree/<commit_sha>` without injecting raw HTML or external telemetry.
- **Public-Only Research & GATE Redaction Boundary (`gate/index.html`, `gate/gate-social.png`, `research/index.html`, `tests/site_uplift_311_318_test.ts`):** `/gate/` cites solely immutable public GitHub URLs (`omnigent#19237`, `decapod@e58e5f38`, `memoria@22a4c789`, `decapod#2694`), excludes local workstation paths, raw private logs, third-party vendor logos, and private commercial coordination details, and verifies official `assets/logo-b.png` SHA-256 provenance before generating `gate/gate-social.png`.
- **Scheduling Overlay & Portal Custody Boundary (`main.js`, `contact/booking.js`, `cloud-app-manifest.json`):** Clack and wordmark calendar overlay plates are strictly `pointer-events: none` presentation masks over the founder-approved appointment schedule without intercepting user input, storing credentials, or inventing fake availability; native backend booking remains explicitly gated behind `meta[name="decapod-booking-api"]`. All 83 files pinned in `cloud-app-manifest.json`, `scripts/check-site.ts`, and `.decapod/config.toml` remain byte-unchanged.

## Decapod Docs GitHub Sponsors Privacy & CSP Boundary (`#320`, `feat_01mams9xhnff5sn4`)

- **Least-Privilege Embeds & Privacy Hygiene (`scripts/build-docs.ts`, `docs/docs.css`, `docs/website-egress-inventory.md`):** Voluntary GitHub Sponsors embeds are restricted strictly to official `https://github.com/sponsors/DecapodLabs/{button,card}` origins on `/docs/decapod/**` pages only, placed below the fold with `loading="lazy"` and `referrerpolicy="no-referrer"`, with zero third-party `<script>` tags, zero inline `style=` attributes, zero `srcdoc`, and zero elevated `allow=` iframe permissions. All styling lives in same-origin `docs/docs.css` so no CSP policy weakening or `unsafe-inline` exception is introduced.
- **Graceful Frame-Blocked Fallback & Commercial Separation:** Every Decapod docs page renders a plain, script-independent `<a class="docs-sponsor-fallback-link" href="https://github.com/sponsors/DecapodLabs" target="_blank" rel="noopener noreferrer">` link so sponsorship remains reachable when frames are blocked by browser settings, extensions, or CSP. Sponsorship remains strictly separated from Darkmatter pricing, signup, account access, and signed `cloud-app-manifest.json` portal assets (verified by negative controls in `tests/docs_portal_test.ts`, `tests/trust_privacy_contract_test.ts`, and `tests/publication_provenance_test.ts`).

## Falsifiable Darkmatter Spatial Projection & Mobile Drawer Security Boundary (`code_01mamj9yq4qzxwnz`)

- **Fail-Closed Static Projection Verification (`darkmatter-stage.js`, `assets/site-darkmatter-projection.json`):** `darkmatter-stage.js` loads `/assets/site-darkmatter-projection.json` strictly same-origin (`credentials: "omit"`), validates schema version, exporter semver, 40-hex commit/tree SHAs, `sha256:` overview content digest, and component/edge counts via `validateProjectionBundle` before rendering, and updates all inspector and matrix DOM nodes strictly with `textContent` and `createElement` (zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, third-party trackers, or network egress).
- **Public-Only Data & Untouched Portal/Proof Custody:** The published projection bundle contains strictly public repository structural exports (`DecapodLabs/decapodlabs.github.io` and `DecapodLabs/darkmatter` `v5.2.10`), keeps all private architecture, billing internals, and strategy out of public assets and living specs (`tests/publication_provenance_test.ts`), preserves zero third-party analytics (`tests/trust_privacy_contract_test.ts`), keeps `/specs/**` strictly zero-script, and leaves all 81 `cloud-app-manifest.json` signed portal assets and `scripts/check-site.ts` byte-unchanged.

## Unified Documentation Portal Privacy & Static Boundary (`#288`)

All generated pages under `/docs/` (`docs/index.html`, `docs/memoria/**`, `docs/decapod/`, `docs/darkmatter/`) enforce `<meta name="referrer" content="no-referrer">`, self-hosted Geist/Geist Mono fonts, zero third-party CDNs/analytics/beacons, zero inline scripts, and same-origin offline search against `/docs/search-index.json` (`docs/docs.js`). Markdown rendering in `scripts/build-docs.ts` HTML-escapes untrusted text and links, and `tests/docs_portal_test.ts` + `tests/trust_privacy_contract_test.ts` verify zero external trackers and zero links to `.decapod/managed/specs`.

## Downloadable rollback experiment graphics

The rollback download guide has no script, tracker, form, external request or user-derived URL. Its experiment symbols contain standalone geometry. The replay and offline evidence remain independent of the new guide.

## Repository history publication

Publish only the approved 81 browser assets and their manifest. Keep sign-in state and read results out of the static site. A GitHub head identifies a revision. It cannot establish an authorization or make an older check applicable to a new commit. Missing access must remain visible.

## Immutable `20261216-darkmatter-ux-pass11` Bundle Provenance & Role-Aware Control Plane Boundary

- **Immutable 79-File Verbatim Provenance:** All 79 portal assets (including the 18 revision-addressed `a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa` shared Morphogenesis modules) and `cloud-app-manifest.json` are generated deterministically from clean upstream revision `2581cf0c9e281f3a6f850b1f9424d1e21c6ebc21` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` across every portal HTML entrypoint.
- **Role-Aware Control Plane & Zero-Plaintext-Secrets Invariant (`admin/darkmatter-superstructure-adapter.js`, `admin/admin.js`, `darkmatter/morphogenesis/workspace_shell.js`):** All `/org-control-plane` and `/agent-effective-config` interactions are strictly presentation layers over server-verified role, AAL assurance level, and revocation-epoch gates (`cache: "no-store"`). The client adapter rejects/strips plaintext secret fields and secret patterns (`containsControlPlanePlaintextSecret`, `stripControlPlaneSecretFields`), renders tamper-evident mutation audit receipts strictly with `grants_readiness = false`, enforces `min_cohort >= 2` anti-surveillance disclosures, and grants zero client-side authorization or readiness authority.
- **Public-Only Confidentiality & Regression Gate (`tests/publication_provenance_test.ts`, `tests/trust_privacy_contract_test.ts`):** Verifies exact 79/79 SHA-256 digests, `a80599b8d4d25abcf0cb5b1da181cbf7e5c952aa` sub-manifest integrity, zero third-party trackers, zero commercial confidentiality or private renderer source-locator leaks across every published website asset and living spec, and strict preservation of all existing marketing, Layer 3, and `/specs/` routes.

## Public-Only Open Specifications & Zero-Leakage Boundary (`#235`)

- **Strict Public Confidentiality & Zero-Script Posture (`specs/*`, `tests/open_specs_235_test.ts`):** All four `/specs/` HTML documents, `specs/specs.css`, and five JSON Schemas under `specs/schemas/` publish strictly open-source, vendor-neutral contracts for `DecapodLabs/decapod` and `DecapodLabs/dactyl` with zero executable JavaScript (JSON-LD metadata only), `<meta name="referrer" content="no-referrer">`, zero third-party analytics or external script origins, zero U+2014 em-dashes, and automated negative-control tests rejecting internal commercial terms, private backend identifiers, or private repository locators.
- **Integrity & Untouched Portal Boundary:** `specs/specs.css` is pinned by exact SHA-256 hex digest in every `/specs/` page, `scripts/check-site.ts` and `.decapod/config.toml` proof contracts remain untouched, and all 64 compiled portal assets in `cloud-app-manifest.json` remain byte-identical.

## Immutable `20261214-darkmatter-ux-pass2` Bundle Provenance & Ephemeral Browser Commit Boundary

- All 64 portal assets (including the 18 revision-addressed `ba255ec5edc39a167e94035bf3df4e3a8cafdce0` shared Morphogenesis files) and `cloud-app-manifest.json` are copied byte-for-byte verbatim from clean upstream revision `cb58dcab564bd5546c8296be474fe74fb0901708` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` across all portal HTML entrypoints.
- Browser-direct GitHub source and recent commit history hydration execute strictly browser to `https://api.github.com` (`credentials: "omit"`, `redirect: "error"`, 512 KiB bound, bounded ephemeral `githubCommitCache` cleared on `resetProtectedState()` and `purgeRepo()`). Organization switches and repository set mutations reset the cloud adapter cleanly so prior-tenant observations never bleed across views; HTTP `403` rate-limit responses (`X-RateLimit-Remaining: 0`) surface explicit `github_rate_limited` errors rather than triggering re-authentication prompts.
- `tests/publication_provenance_test.ts` pins all 64 SHA-256 digests, verifies the `ba255ec5` sub-manifest hashes, and confirms zero commercial confidentiality or private renderer-locator violations.

## Immutable `20261214-darkmatter-source-auth-fix` Bundle Provenance & Tab-Scoped Browser Source Boundary

- All 64 portal assets (including the 18 revision-addressed `5f34c03101c571db3ca97d9f59b79dd382b17fdd` shared Morphogenesis files) and `cloud-app-manifest.json` are copied byte-for-byte verbatim from clean upstream revision `e45646eb796779a6514a406f555533c811e6eb9e` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` across all portal HTML entrypoints.
- Initial GitHub PKCE sign-in requests allowlisted `scopes=repo` via `cloud-flow.js`, and `admin/admin.js` stores the read-only browser GitHub token strictly in tab-scoped `sessionStorage` (`gh_source_session`, isolated from onboarding state and cleared immediately on sign-out, HTTP `401`, stale consent, or hostile fragment keys). Browser-direct source reads go solely browser to `https://api.github.com` (`credentials: "omit"`, `redirect: "error"`); zero source bytes or provider tokens are ever transmitted to hosted Darkmatter servers, and all Settings organization, repository, seat, and billing mutations remain server-authorized.
- `tests/publication_provenance_test.ts` pins all 64 SHA-256 digests, verifies the `5f34c031` sub-manifest hashes, and confirms zero commercial confidentiality or private renderer-locator violations.

## Immutable `20261214-darkmatter-source-spacetime-custody` Bundle Provenance & Ephemeral Browser Source Boundary

- All 64 portal assets (including the 18 revision-addressed `75bb47184ecd931ba80e64f1620ef4b070492537` shared Morphogenesis files) and `cloud-app-manifest.json` are copied byte-for-byte verbatim from clean upstream revision `518a3ca974a225bced3ebc32a4a7f15962af705d` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` across all portal HTML entrypoints.
- Browser-direct read-only source reads execute strictly from the user's browser to `https://api.github.com` (`credentials: "omit"`, `redirect: "error"`, 512 KiB file bound, 256 KiB / 200-line diff bound) using only in-memory OAuth credentials; zero source bytes or provider tokens are transmitted to hosted Darkmatter servers, and all in-memory GitHub caches clear immediately on sign-out, account switch, or scope revocation.
- `tests/publication_provenance_test.ts` pins all 64 SHA-256 digests, verifies the `75bb4718` sub-manifest hashes, and confirms zero commercial confidentiality or private renderer-locator violations.

## Immutable `20261214-darkmatter-webgl2-cloud-todos` Bundle Provenance & Read-Only Host Boundary

- All 64 portal assets (including the 18 revision-addressed `6662c1825f61ebbd07d07966bc58c9112a16b830` shared Morphogenesis files) and `cloud-app-manifest.json` are copied byte-for-byte verbatim from clean upstream revision `75f4e8083dce4bbea4f7a5db2caa32c303650088` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero unsafe DOM sinks (`innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), zero `localStorage`/`serviceWorker` usage, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` across all portal HTML entrypoints.
- Hosted Cloud sessions retain a strict read-only host posture: WebGL2 accessible fallback rendering, hardened evidence substrate inspection, Amnion guidance/todo handoff, and `#admin-renewal-inventory` billing displays act solely as presentation over server-authorized endpoints without client-side privilege escalation or private source-locator disclosure.
- `tests/publication_provenance_test.ts` pins all 64 SHA-256 digests, verifies the `6662c182` sub-manifest hashes, confirms zero commercial confidentiality or private renderer-locator violations, and preserves deterministic origin-vs-edge SHA-256 parity under `#141`.

## Immutable `20261213-darkmatter-seo-discovery` bundle provenance (#201, #141)

- All 64 portal assets and `cloud-app-manifest.json` are copied byte-for-byte verbatim from clean upstream revision `e12a190d45b723ca5fa94c1e8a2c15c4b830611b` (`source_clean: true`) with zero local hand edits, zero inline `<script>` tags, zero U+2014 em-dashes, and `<meta name="referrer" content="no-referrer">` preserved across all portal HTML entrypoints.
- `tests/publication_provenance_test.ts` pins all 64 SHA-256 digests and verifies that `darkmatter/index.html` places its social metadata before `<link rel="canonical">`, preserving deterministic origin-vs-edge SHA-256 parity under `#141`.

## Walkthrough DOM safety, pre-auth pricing boundary, and strict edge HTML provenance (#206, #207, #201, #141)

- **Zero unsafe DOM sinks & fail-closed evidence verification:** `main.js` updates `#explore-change` and `#teamPriceEstimator` exclusively via `textContent`, `createElement`, and `replaceChildren` (zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `localStorage`, or third-party scripts). Missing or tampered Signal/Twelve Frames evidence JSON degrades to explicit unavailability notices instead of rendering passing verdicts, and missing/malformed `assets/public-pricing.json` omits the estimator cleanly and links to `https://decapodlabs.ai/darkmatter/`.
- **No unauthenticated billing authority:** `#teamPriceEstimator` displays published single-repository list estimates only, does not reserve seats or transfer selections, and directs all team purchases through the single authenticated `https://decapodlabs.ai/darkmatter/` entrypoint.
- **Strict edge HTML transform provenance (`#141`, `tests/seo_discovery_201_test.ts`):** Origin-vs-edge verification accepts only the exact 4-tag Cloudflare `agent:*` metadata block immediately preceding the first `<link >` in `<head>` and fails closed on any arbitrary HTML mutation. Legacy/fixture pages (`whole-system/index.html`, `research/engineering-attention.html`) declare `noindex` and canonical targets.

Generated seat and checkout controls are presentation. Repository access, execution authority, signed payment settlement and revocation are enforced by the hosted service.

In the signed-out exploration, hover or keyboard focus reveals the film control without a provider request. The iframe receives the site origin as referrer and is removed on dismiss or sign-in. Protected contexts do not display the film control.

## Public film embed

The homepage permits a lazy, privacy-enhanced YouTube iframe for the public Darkmatter film. It sends the origin as referrer. Keep third-party scripts out of the host page and the account surfaces. Disclose the player in trust/index.html.

## Darkmatter v3.1 Manifold Normalization Security Boundary (`20261204-cloud-entry-scope`, `propodus@9044f2d2`)

- **Pure Client-Side Normalization & Short-SHA Scrubbing (`admin/admin.js`):** `normalizeCloudManifoldPayloadPure` performs deterministic read-only transformation of authenticated `POST /repo-structural-projection` responses without introducing `innerHTML` writes, persistent token storage, or unverified authority; lineage forwarding passes only explicit `spec_citations` and `exported_contracts` arrays.
- **Immutable 23-File Provenance & Confidentiality Gate:** All 23 published assets are exported verbatim from clean `DecapodLabs/propodus@9044f2d2f322468eee9271a75f79d8492b5b4fcb` (`source_clean: true`), passing SHA-256 verification, zero em-dashes, portable Cloud renderer checks, and the Commercial Confidentiality gate across all website routes and living specs.

## Darkmatter v3.1 System Manifold Security Boundary (`20261204-cloud-entry-scope`, `propodus@933412bd`)

- **Authenticated Read-Only Structural Projections (`admin/admin.js`, `admin/darkmatter-ui.js`):** `fetchManifold` and `fetchManifoldLineage` call `POST /repo-structural-projection` solely inside authenticated PKCE sessions with `cache: "no-store"`, rendering structural components, edges, and revision deltas read-only with zero `innerHTML` injection and zero client-side authority.
- **Immutable 23-File Provenance & Confidentiality Gate:** All 23 published assets are copied verbatim from clean `DecapodLabs/propodus@933412bdbd23dd095697f94a6e41e1531a4ab983` (`source_clean: true`), passing SHA-256 verification, zero em-dashes, portable Cloud renderer checks, and the Commercial Confidentiality gate across all website routes and living specs.

## Freshness Honesty & Scheduled Operational Verification Boundary (`20261204-cloud-entry-scope`, `propodus@119d2270`)

- **Fail-Closed Usage Measurement Honesty (`admin/admin.js`):** Unmeasured, partially reconciled, or stale usage snapshots are classified explicitly via `isUsageSnapshotIncomplete` and `isUsageSnapshotStale` rather than silently rendered as current healthy capacity.
- **Owner-Gated Scheduled Verification & Immutable 23-File Provenance (`metrics/metrics.js`, `metrics/index.html`, `cloud-app-manifest.json`):** Scheduled operational verification status, run history, and recovery commands remain exclusively behind owner PKCE authentication and strict CSP on `/metrics/`. All 23 published assets are copied verbatim from clean `DecapodLabs/propodus@119d22701d63991f1223dccc76e05d78542971ff` (`source_clean: true`), passing SHA-256 verification, zero em-dashes, portable renderer checks, and the Commercial Confidentiality gate.

## Darkmatter v2.1 Observatory & Operations Hub Security Boundary (`20261204-darkmatter-v2-console`, `propodus@afeeb7aa`)

- **Authorized-Only Observatory & Consolidated Settings (`admin/darkmatter-ui.js`, `admin/darkmatter-ui.css`, `admin/admin.js`):** The fullscreen Darkmatter v2.1 observatory under `/cloud/admin/` and `/admin/` is read-only static presentation gated behind GitHub PKCE sign-in and server-authorized organization/repository lists; Personal Preferences remain distinct from admin-only Management controls (`#admin-settings-org-nav`), and superseded `admin/cockpit-ui.*` files are removed.
- **23-File Provenance, Zero Em-Dashes & Confidentiality Gate:** All 23 published assets are copied verbatim from clean `DecapodLabs/propodus@afeeb7aa5608c1ffc96e9bc09d75d853e577d3d7` (`source_clean: true`) and pinned by SHA-256 in `cloud-app-manifest.json`. `tests/publication_provenance_test.ts` aligns with upstream `portal/build-cloud-web.mjs` confidentiality enforcement across all published routes and living specs while blocking private repository slugs and internal operator fields, and `/metrics/` enforces strict CSP (`default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'`) with server-verified owner authorization.

## Read-Only Cockpit & 23-File Provenance Boundary (`20261204-cockpit-admin-ux`, `propodus@7f1e1c07`)

- **Read-Only Cockpit Presentation (`admin/cockpit-ui.js`, `admin/cockpit-ui.css`):** The embedded Cockpit tab under `/cloud/admin/` is read-only static presentation gated behind PKCE sign-in and server-authorized organization/repository context; it introduces zero third-party scripts, zero em-dashes, and zero confidential commercial disclosures.
- **23-File Manifest Integrity & Owner Metrics Gating:** All 23 published assets are copied verbatim from clean `DecapodLabs/propodus@7f1e1c0762d9f80345e3be1a2abe75672a612f32` (`source_clean: true`) and pinned by SHA-256 in `cloud-app-manifest.json`. `/metrics/` remains strictly backend owner-authorized with zero provider credentials embedded in published assets.

## Customer Transition Safety, Headers & Confidentiality (`propodus#477`, `3369faef`, `20261204-initialization-copy`)

- **Fail-Closed Post-Drop & Degraded States:** `classifyCustomerTransition` in `cloud-flow.js`, paired with `signup/signup.js` and `admin/admin.js`, never treats an unconfirmed network drop (`unknown_outcome`) or maintenance/rate-limit failure as authorized success and blocks duplicate submissions (`reconcileRequired`) until server state is reconciled.
- **No-Referrer & No-Store Hygiene:** All 6 Cloud HTML routes (`cloud/index.html`, `pricing.html`, `pricing/index.html`, `signup/index.html`, `cloud/admin/index.html`, `admin/index.html`) declare `<meta name="referrer" content="no-referrer">`, control-plane requests enforce `cache: "no-store"`, and `signup/signup.js` and `admin/admin.js` remove hardcoded fallback project origins from `namespace()`.
- **Permanent Commercial Confidentiality & Provenance Gate:** `tests/publication_provenance_test.ts` pins all 21 SHA-256 digests from clean `DecapodLabs/propodus@3369faeff5b83658b8a8e2728ec687c78a7ad07e`, zero em-dashes, and zero confidential commercial disclosures across all published routes and living specs.

## Cloud Console Polish Confidentiality & Provenance (`propodus#469`, `6418308f`, `20261204-initialization-copy`)

- **Server-Driven Portal Availability Without Confidential Disclosure:** `admin/admin.js` relies strictly on the server boolean `billing_portal_available` to hide/disable `#admin-billing-portal-btn` and renders only a neutral organization-scoped notice on `billing_not_configured` / `billing_portal_conflict`, keeping zero confidential or organization-specific terms in published browser JS.
- **21-File Bundle Integrity:** `cloud-app-manifest.json` pins clean `DecapodLabs/propodus@6418308ff02d9178b0aeeafd6474cacbf4839958` (`source_clean: true`), verified by `tests/publication_provenance_test.ts` (SHA-256 digests, zero em-dashes, and Commercial Confidentiality gate).

## Cloud Console UX Overhaul Provenance & Boundary (`propodus#465`, `ce9fea6b`, `20261204-initialization-copy`)

- **Immutable 21-File Bundle Provenance:** All 21 Cloud web assets are exported verbatim from clean `DecapodLabs/propodus@ce9fea6bb93bfbd78803305442559f9e2b341704` (`source_clean: true`, `asset_release: "20261204-initialization-copy"`) and verified by SHA-256 against `cloud-app-manifest.json`.
- **Auth & Verification Before Billing:** `/cloud/` exposes zero upfront checkout or pricing slider authority; `/signup/` reveals capacity and checkout strictly after authenticated GitHub repository verification; `/cloud/admin/` inline `+ Add user` and `+ Add repository` modals (`#admin-expansion-modal`) dispatch only server-authenticated organization mutations.
- **Zero Em-Dashes, Zero Trackers & Commercial Confidentiality:** `tests/publication_provenance_test.ts` and `tests/trust_privacy_contract_test.ts` verify zero em-dashes, zero commercial confidentiality violations across all website assets and living specs, and zero third-party analytics or external scripts.

## Decapod Cloud Console Bundle Provenance & Confidentiality (`propodus@6d9f9bf3`, `20261204-usage-observation`)

- **Immutable 21-File Provenance:** All 21 Cloud Console and portal assets are copied verbatim from clean `DecapodLabs/propodus@6d9f9bf3ed3c18942a49761f5ab3f6d1465694ad` (`source_clean: true`) and verified by SHA-256 against `cloud-app-manifest.json`.
- **Commercial Confidentiality & Privacy Enforcement:** `tests/publication_provenance_test.ts` enforces zero em-dashes and blocks disclosure of internal commercial terms, infrastructure cost models, capacity reserves, or unapproved implementation terminology across all published HTML, JS, CSS, `llms.txt`, and living specs. `tests/trust_privacy_contract_test.ts` verifies zero third-party analytics or external `<script src>` embeds across all published routes including `cloud/index.html` and `cloud/admin/index.html`.
- **Fail-Closed Client Boundary:** `cloud/admin/index.html`, `admin/admin.js`, and `signup/signup.js` remain presentation-only clients; session checks in `pricing.js` affect CTA copy only, and all organization, billing, and repository authorization stays enforced server-side.

## Live `/pricing` Restoration & Bundle Integrity Boundary (`20261203-billing-live`)

- **Immutable Upstream Bundle Provenance:** All 19 Cloud web assets (`cloud-flow.js`, `pricing.html`, `pricing/index.html`, `pricing.css`, `pricing.js`, `signup/*`, `admin/*`, `metrics/*`, `404.html`, `shared/commercial-ui.css`, `assets/fonts/*`) are generated cleanly from `DecapodLabs/propodus@1989baf4b4d931bd82ae52b222b8c8c3cfc0cb80` (`source_clean: true`, `asset_release: "20261203-billing-live"`) and cryptographically pinned by SHA-256 in `cloud-app-manifest.json`. Local edits to compiled bundle bytes are forbidden so manifest digests and upstream source provenance remain unforgeable.
- **No Unauthenticated Billing Authority:** Restoring public `/pricing` and marketing links re-exposes the illustrative configurator and GitHub PKCE entry point only. No Stripe checkout session, subscription mutation, or billing charge occurs from `/pricing`; all quotes, repository verifications, and checkout redirects remain fail-closed behind authenticated `/signup/` and server-side checks on `https://api.decapodlabs.ai`.
- **Zero-Tracker & Privacy Continuity:** Restoring `/pricing` preserves zero third-party analytics, zero external `<script src>`, zero em-dashes, `<meta name="referrer" content="no-referrer">` on Cloud routes, and `reviewedRoutes` delivered-privacy verification across `/pricing` in `tests/support/delivered-website-privacy.ts`.

## Cloud bundle provenance and credential boundary

`DecapodLabs/decapodlabs.github.io` receives the public browser assets and source provenance in `cloud-app-manifest.json`. The website tests verify SHA-256 file integrity and the existing tracker, font, privacy and credential boundaries. The generated portal obtains configuration from the designated managed project before redirecting to interactive PKCE authorization. Authenticated service effects remain under the managed application's authority.

The owner metrics page allows browser connections to the managed project. The managed service verifies owner authorization before it returns metric results.

## Public Privacy Contract & Zero-Tracker Verification (`tests/trust_privacy_contract_test.ts`)

`tests/trust_privacy_contract_test.ts` enforces that zero third-party analytics, tracking pixels, fingerprinting scripts, or external telemetry beacons exist across all HTML and JS assets in the site, and confirms `trust/index.html` discloses exact product boundaries, Cloudflare Worker relay non-persistence, permanent trust invariants, and revocation channels without leaking private backend configuration.

Public marketing, quickstart documentation, and Cloud pricing contain public static content only; Local is free without signup, and Cloud signup/admin UIs are client-only presentation layers failing closed prior to authenticated session confirmation.

## Authorization
Public reading and local onboarding require no website login. All account, repository, seat, and governance authority is enforced server-side outside this static site. Static presentation renders zero authority on its own.

## Data Classification
Committed HTML, styles and assets are public. Credentials, Auth sessions, private logs, customer data and machine state remain outside Git. No Stripe product, price, merchant setting or operator override is created or changed.

## Threat Model
Static assets and compiled UI presentation bundles carry zero credentials, private keys, or internal operational identifiers; automated provenance and privacy tests check every shipped asset without adding third-party scripts or tracking dependencies.

Generated capability overlays below are obligations rather than evidence of backend runtime state; backend authorization, recovery, and payment checks remain upstream proof gates outside this repository.

## Public evidence and publication boundary

Raw Pi reasoning, tool arguments/results, native session output, Auth material and local machine paths remain private. Only reviewed allowlisted witnesses, exact artifact identities, synthetic fixture metadata, receipts and hashed provenance are exported. Digests establish byte binding, not producer authentication; trusted-host assertions and bounded tool-boundary sampling do not establish a universal OS sandbox. A model alias is not immutable model weights.

Presentation always preserves publication_ready=false and merge_authorized=false. Historical PR admission is labelled separately from current applicability. The actual target advanced after the autonomous run, so the primary PR is now draft and its old proof is inapplicable. The post-creation quarantine probe is a separately labelled operator control, never an agent repair. No original archive/ref or historical PR1 is rewritten.

Static HTML introduces no executable evidence injection, account state, new remote script, credential, checkout or backend. The existing renderer workflow skips old bootstrap initialization when governance already exists, preserving current authored and generated surfaces. Branch protection and kernel checks are separately evidenced; local static checks do not attest deployment or hosted Cloud access.

## Reviewed production evidence and rendering custody

media/launch-production.json pins the independently reviewed immutable event manifest and control digests. The renderer and accepted offline static qualification reject different subjects, altered witness bytes or historical authorization relabelled as current. Seven offline negative controls exercise these failures before every automated rendering. The existing workflow renders the new film into a temporary directory and uploads verified review artifacts; it does not silently rewrite the committed film or borrow the prior website receipt for different movie bytes. Updated public assets require a new governed checkpoint and validation.

## Publication-time evidence readback

The public supplement preserves the actual retained native receipt and unchanged canonical completion created inside the observed publisher invocation, separately from standalone validation and later task-completion records. The offline site gate checks native record/receipt digests, expected-plan/suite binding, exact admitted head/base and the observed publisher interval. This is historical verification with publication_ready=false and merge_authorized=false; it never reauthorizes the changed target.

## Container custody and private snapshots

The website retains its accepted container isolation requirement. A host-only validation correctly fails custody and grants no publication authority. Native workspace preparation uses a private tmpfs database fork; ignored target snapshots and temporary credential environments remain private. Official checksum-verified Linux tools preserve the accepted logical program path and are measured inside the actual proof container. No host environment marker substitutes for container execution, and no container database is copied back as authoritative host state.

## Native publication evidence presentation

The offline presentation gate pins the independently observed T7sSlC native record digest and receipt hash. It compares the publication plan with the Rust-verified standalone plan and checks native suite/plan references, exact subject and publisher timing. Rust typed digests are not generic sorted-JSON digests; this website does not replace the kernel verifier. Two read-only adversarial controls reject an altered execution-output digest with recomputed wrapper hashes and false present authority. The unchanged original native record/receipt and movie assets remain retained. Presentation review is not native publication readiness; accepted verification-source policy still requires independent maintainer acceptance.

## Navigation validation boundary

Resolving links to the actual target document closes both false rejection of accepted root-relative navigation and false acceptance of a fragment that exists only on the referring page. Unsafe protocols, credentials, missing/empty local assets and duplicate target IDs still fail. This source check grants no hosted service, payment, publication or merge authority. The separately accepted verification-source policy remains required before this candidate can earn readiness.

## Explicit maintainer source-policy acceptance

The human maintainer authorized the exact025eee→7482eb verification-source transition in response to the concrete review request. GitHub commitcd2c05dfc70fe01fa374bd62110717fc4761b718 independently confirms only that one config line changed; concurrent accepted BYOA/on-demand invocation copy, Cloud limits/alerts and exact8-percent annual preview changes were preserved at its parent3e4b4ce4. The feature integrates the actual accepted target and retains its pricing bytes exactly. All eight verification-source definitions remain unchanged from reviewed759ba58b. This policy acceptance is separate from candidate proof; fresh full native validation and publication/readback remain mandatory. It is not a post-objective intervention in the archived Pi experiment.

## Stable media inputs and actual transfer-lineage recovery

The existing main-triggered media workflow re-encoded the original teaser at5fd0476f even though its creative source was unchanged. The exact accepted pre-launch teaser is restored. The workflow now compares actual before/head Git objects: copy-only changes retain all film bytes; changed witnesses regenerate only the launch review; shared renderer/font/mascot changes regenerate applicable outputs; unknown history and explicit manual runs regenerate for review. Existing committed evidence/media are always verified, and generated launch revisions remain temporary artifacts. Five actual shell/Git decision cases plus nine evidence controls pass (14 total). No new package or service is introduced.

New-task validation exposed missing commitment lineage for the actually imported launch task after its historical completion. Native federation search found its real decision and observation, but no transferred commitment. A present-time imported commitment was recorded through Decapod, explicitly labelled reconstruction with event/issue/accepted-commit sources; no node was backdated, no missing historic proof manufactured, and no validation outcome waived. The rejected report is retained.

Only the existing workflow and Python evidence-test definitions changed among the eight verification sources. The candidate inventory issha256:4e9f04d9ec00b3c9d93dbc1637340f04436f4a0acc53d7c522fe358c260b0499. Existing command/tool/argument/environment/timeout/coverage declarations are unchanged. Exact target-policy acceptance remains separate; prior7482 acceptance does not authorize this new source inventory. Native complete validation/publication and public teaser-byte readback remain required.

## Live Pi recording and case study

The terminal recording is opt-in and runs while the real Pi process executes. Only reviewed excerpts and native receipt fields are published. Raw tool output, authentication, and private paths are excluded. The first experiment and its stale-proof controls remain separate historical records. Both videos are presentation and never grant publication or merge authority.

## Native Pi terminal recording at /#proofs

Private raw viewports, terminal streams, tool logs and credentials remain private. Opaque pixel masks cover private fields in the public movie, and exported event witnesses omit raw tool arguments, output and reasoning. The observer is read-only. The published recording and case study carry historical observations. They grant neither present PR admission nor merge authorization.

## High-contrast Pi recording and chapter links

Private ANSI bytes and cursor-state captures stay private. The public media uses opaque masks for credentials and private paths, with a distinct OCR review of the redacted footage. The observer correlates each native operation with the captured bash interval and command arguments. The publisher and independent forge readback remain distinct observations.

## Pricing and Authenticated Signup Security Boundary (November 21, 2026)

- **Auth-before-checkout presentation gate**: Public `/pricing` presents live commercial rates ($50/mo, $552/yr) and Local free tier, routing paid enrollment exclusively through PKCE authentication at `https://api.decapodlabs.ai` into `/signup` and never opening Stripe Checkout directly. `/signup` renders zero organization, repository, or billing state prior to valid PKCE authentication.
- **Input, XSS, and redirect validation**: `cloud-flow.js` validates `?repo=owner/repo` strictly against ASCII owner/repo allowlists, `pricing.js` and `signup/signup.js` update DOM exclusively through `textContent` (zero `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), `sanitizeReturnUrl` enforces same-origin HTTPS `/signup` or `/pricing` return targets, and `isAllowedCheckoutUrl` permits only HTTPS Stripe Checkout/Billing hosts.
- **Credential isolation and URL scrubbing**: `signup/signup.js` scrubs all query and fragment parameters immediately via `history.replaceState`, rejects implicit URL fragment tokens (`access_token`, `refresh_token`, `provider_token`), stores active bearer tokens only in per-tab `sessionStorage`, keeps ephemeral provider tokens only in JS memory, and never transmits credentials in URLs or logs.
- **Public-repo confidentiality**: `tests/pricing_signup_test.ts` scans authored website HTML/JS/CSS/TS artifacts and living specs to block Stripe object/secret IDs, private migration filenames, internal RPC symbols, and private backend file paths.

## Browser Asset Release Coherence, Cache Hygiene & Origin Pinning (#70) — November 23, 2026

- **Zero Persistent Cache & `no-store` Enforcement**: No Cloud page uses `localStorage`, `CacheStorage`, or a Service Worker. Discovery (`discoverRuntimeConfig`, `/auth/providers`) and authenticated/quote/checkout/admin `apiRequest` calls enforce `cache: "no-store"`, `credentials: "omit"`, and `redirect: "error"`. Sign-out and `401`/`invalid_token` invalidation clear per-tab `sessionStorage` and in-memory closures (`githubReposCache`, `quoteRequestId`, `enrollRequestId`, form inputs) and notify sibling tabs via zero-PII `BroadcastChannel` (`auth_invalidated`).
- **Fail-Closed Skew Refusal & Anti-Downgrade**: `pricing.js`, `signup/signup.js`, and `admin/admin.js` validate `DecapodCloudFlow.CONTRACT_VERSION === 1`, HTML `<meta name="decapod-flow-contract">`, required DOM anchors, and `initialProfile` origin pins before rendering or calling APIs. Explicit API contract-version mismatches (`decapod-cloud-contract-version` != `1.x` or payload `version !== 1`) fail closed immediately and never silently switch API authority.
- **Deep-Link Scrubbing**: `pricing.js` validates `?repo=` into per-tab `sessionStorage` and immediately scrubs `repo`, `return_to`, `redirect_to`, OAuth callback parameters, and hostile fragment tokens via `history.replaceState` while preserving banner state across asynchronous discovery. `pricing.html` and `pricing/index.html` declare `<meta name="referrer" content="no-referrer">`.

## Organization Admin (`/admin/<org>`) Security Boundary (November 21, 2026)

- **Navigation vs. Authority Separation**: `<org>` path and query locators are treated purely as untrusted navigation hints. `DecapodCloudFlow.resolveAdminOrganization` resolves locators solely against authenticated server `organizations` records to immutable `cloud_org_id` UUIDs, followed by an explicit server-side `account-register` authorization check on that `cloud_org_id` before rendering any workspace panel.
- **Zero-Seat Orthogonality & Repo Data Isolation**: Admin UI never requests or renders repository task, event, or evidence payloads, operating strictly through bounded organization-administration endpoints even when the signed-in admin holds zero paid repository seats.
- **Multi-Org Scope, Abort & Revocation Safety**: Organization switching and sign-out abort active `AbortController` signals, advance monotonic `sessionEpoch` and `renderGeneration` counters, reset all previous-org DOM containers and form inputs, and discard delayed cross-org or post-signout responses. Any `401` (`invalid_token`) clears session storage back to the auth gate and any `403` (`admin_required`, `organization_access_denied`, `admin_revoked`) immediately evicts the revoked org, clears workspace state, and closes the admin workspace.
- **XSS, Redirect & Confidentiality Guardrails**: `admin/admin.js` updates DOM solely via `textContent` and `createElement`/`replaceChildren` (zero `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`), `sanitizeAdminReturnUrl` restricts OAuth returns to HTTPS same-origin `/admin` routes without userinfo or fragments, Stripe Billing Portal URLs are allowlisted identically to Checkout URLs, and `tests/admin_test.ts` enforces public-repo confidentiality across all authored Admin files and living specs.

## Phase 2–4 Concurrency, Provenance Redaction & Degraded Availability Safety (#54, #55, #56, #71, #72) — November 24, 2026

- **No Trust in Stale Client Caches or Cross-Tab Broadcasts**: `pricing.js` fails closed on manifest release mismatches (`20261124-p3`), clears stale `decapod:pricing-meta` / quote caches, and disables Pay on cross-tab intent mismatch, stale re-probe failure, malformed discovery config, `429` rate limit, or network unavailability. `signup/signup.js` treats `BroadcastChannel` checkout events purely as coordination hints to suppress duplicate Checkout sessions and trigger authoritative server `account-status` verification; `backendAuthorized=true` is set strictly from server-verified `status === "active"` and `backend_authorized === true`, never on `pending_timeout` or Browser Back/reload.
- **Support-Safe Correlation References & Bounded Retries (#71)**: `DecapodCloudFlow.extractCorrelationRef` extracts only opaque identifiers (`x-request-id`, `x-correlation-id`, `cf-ray`, `request_id`), explicitly rejecting JWTs, OAuth/API tokens, and PII. `createBoundedPoller` stops immediately on `401`/`403` and honors bounded `Retry-After` on `429`. Lost checkout acknowledgements and `pending_timeout` retain stable `request_id` / `checkout_pending` metadata while explicitly advising against duplicate payment.
- **Provenance Non-Authority & Automated Redaction (#72)**: `tests/provenance_projection_72_test.ts` enforces zero secret/token/PII leaks across all published `evidence/*`, `media/*`, `assets/*.json`, `proof.html`, and `index.html`, verifies deterministic witness/event/receipt digests, rejects tampered/superseded/stale-green references, and ensures projection republishes never rewrite canonical archive receipts.

<!-- decapod:capability-overlay:public-api:start -->

Generated capability obligations: `public-api` is declared for this project. These are decisions and proof requirements, not claims of implemented behavior. Resolve each against project source and tests; record unsupported or non-applicable mechanisms explicitly.

## Public API Security Overlay

### Authentication Requirements
- All public endpoints MUST validate authentication tokens
- Token validation MUST include expiry, revocation, and scope checks
- Anonymous access MUST be explicitly documented and justified

### Input Validation
- All request bodies MUST be validated against schemas
- Reject requests with unknown fields (strict schema validation)
- Size limits MUST be enforced on all request bodies

### Rate Limiting
- Limits and enforcement boundaries MUST be selected for this deployment
- Clustered enforcement behavior MUST be documented when applicable
- Client-visible throttling behavior MUST be part of the contract when applicable
<!-- decapod:capability-overlay:public-api:end -->

<!-- decapod:codebase-contract:start -->

## Codebase Contract Snapshot

- Security/policy/auth surfaces (3): `services/security-governance-integration/index.html`, `tests/trust_privacy_contract_test.ts`, `trust/procurement-packet.js`
<!-- decapod:codebase-contract:end -->

<!-- decapod:codebase-attestation:start -->

## Codebase Attestation

- Repository signal fingerprint: `8e65a4d588ca2c3ff1f1e4b534818594cd090cb581bbd2dcd8b9b37ceb6e0633`
- Significant implementation surfaces: `.github/` (4 files), `README.md/` (1 files), `admin/` (6 files), `cloud-flow.js/` (1 files), `contact/` (1 files), `darkmatter/` (340 files), `darkmatter-stage.js/` (1 files), `docs/` (1 files), `evidence/` (4 files), `main.js/` (1 files), `media/` (6 files), `metrics/` (1 files), `orbit.js/` (1 files), `pricing.js/` (1 files), `scripts/` (11 files), `services/` (17 files), `shared/` (2 files), `signup/` (1 files), `status/` (1 files), `tests/` (40 files), `trust/` (1 files), `whole-system/` (2 files)
- Refreshed from the current codebase by `decapod rpc --op specs.refresh`
<!-- decapod:codebase-attestation:end -->

## Metrics browser boundary

The public metrics assets contain a GitHub-only PKCE sign-in presentation (matching `/admin/`, with no MFA/authenticator code form) and API client. The upstream `propodus-metrics` API authenticates requests live through managed Auth, enforces `@alexhraber` (`github` subject `29316054`) ownership strictly on the backend (rejecting all other accounts with `401`/`403 owner_required`), and accesses providers. Provider credentials and metric values are absent from published assets.

## Coordination film evidence

The proof link contains selected public observations from a disposable repository and exact commit identifiers. It distinguishes illustrated agent windows from recorded execution. Raw session output, user credentials, and machine-local paths stay outside the site.

## Studio edition provenance

The studio edition reuses the recorded Signal proof and explicitly identifies the illustrated agent windows. Its evidence file adds media digests and identifies the official source artwork. Rendering and playback introduce no dependencies on agent accounts or new external services.

The revised film publishes a new media digest and retains the same reviewed run evidence. Its edit introduces no additional captured output.

## Contributor proof presentation

The contributor proof browser bundle uses the managed repository boundary for an authenticated read. It keeps proof out of persistent browser storage and removes it on scope changes and sign-out. It refuses a proof response with unrecognized outcome markers without displaying them.

## Sanitized public security assurance & disclosure boundary (#134)

Public assurance sections on `/trust/`, `/decapod.html#security-assurance`, and `/llms.txt` publish only substantiated, release-pinned, sanitized claims for `Decapod v0.173.0` and `Dactyl v0.23.0`. Private hosted infrastructure details (migration numbers, internal SQL/Edge/Worker topology, project refs, and ops-runner paths) remain strictly excluded. Unqualified zero-telemetry claims and premature hosted production claims are prohibited.

## Documentation source disclosure

`scripts/build-docs.ts` requires site approval for a public editor. Only the site book may select local Markdown. A missing book, missing selected Markdown file or ambiguous route stops the build. A retained HTML chapter must have the expected canonical URL, a public site editor and exactly one search record for that route, product and title. Only the site book may request retention. Imported chapter text can carry separate links, so `tests/publication_provenance_test.ts` also checks the exported guides, search index and site registry for source references before publication.

## Static asset integrity & zero-egress navigation boundary (arch_01m8z4ht88va7b64)

- The new static pages (`products.html`, `decapod.html`, `docs/index.html`) and updated redirects introduce zero third-party scripts, analytics, pixels, or external egress; `decapod.html` uses only first-party `/main.js` and an inline clipboard helper identical to the former `proof.html`.
- All 19 signed Cloud web bundle files pinned in `cloud-app-manifest.json` (`propodus@1989baf4`, `20261203-billing-live`) remain byte-unchanged and verified by `tests/publication_provenance_test.ts`.
- `scripts/check-launch.ts` retains identical cryptographic witness, negative-control, and media verification on `decapod.html` without weakening any check; `.decapod/config.toml` updates only `[proof.required_profile].reviewed_sources_digest` while keeping `reviewed_commands_digest` unchanged.

## Canonical /darkmatter/ handoff & Superstructure asset security (#164, #131)

- `shared/legacy-handoff.js` filters incoming query parameters through a strict allowlist (`ALLOWED_QUERY_PARAMS`), preserves only validated `invitation_secret` fragments, and strips hostile OAuth token fragments (`access_token`, `refresh_token`, `provider_token`) before redirecting legacy `/cloud/`, `/pricing`, `/pricing/`, and `/signup/` routes to `/darkmatter/`.
- All 39 manifested bundle assets (including `admin/darkmatter-superstructure-adapter.js`, `admin/darkmatter-ui.js`, `admin/darkmatter-cloud-parity.js`, `shared/legacy-handoff.js`, and all 11 `darkmatter/morphogenesis/*` modules including `reasoning_program.js`, `design_space.js`, and `split_comparator.js`) contain zero unsafe DOM sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`), zero `localStorage` or `serviceWorker` usage, zero third-party scripts or CDNs, zero U+2014 em-dashes, and pass the commercial confidentiality and private renderer source-locator gates in `tests/publication_provenance_test.ts`.

## Public rollback share links

The replay constructs links from the fixed public experiment and revision and the bounded identifier of the current fixture step. It sends the link to the clipboard or the platform share sheet only after the corresponding user action. The document declares a no-referrer policy, and the replay and its captions use origin-local assets.
