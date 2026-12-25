# Darkmatter Web Presentation Publication Model

This public repository serves strictly static marketing pages, public documentation, and compiled browser presentation bundles for Darkmatter under `https://decapodlabs.ai`:

- `shared/commercial-ui.css`, `shared/legacy-handoff.js`, and `assets/fonts/*` (self-hosted SIL OFL 1.1 Geist Sans and Geist Mono plus parameter-preserving legacy route handoff)
- `darkmatter/index.html` (the canonical indexable Darkmatter v5.0.0 unified web application mounting `#dm-stage-host`, `#admin-auth-gate`, inline onboarding drawer, and role-aware Settings slide-over drawer)
- `darkmatter/morphogenesis/*` (`darkmatter-superstructure-manifest.json`, `topology_layout.js`, `spatial_query.js`, `reasoning_algebra.js`, `morphogenesis.js`, `webgl2_engine.js`, `superstructure_controller.js`, `preview_adapter.js`, and `superstructure.css` delivering the single-source WebGL2 Cook-Torrance GGX PBR Superstructure runtime)
- `cloud-flow.js`, `admin/darkmatter-superstructure-adapter.js`, `admin/*`, `metrics/*`, `404.html` (browser presentation bundles synced verbatim from clean upstream release builds)
- `pricing/index.html`, `pricing.html`, `pricing.js`, `pricing.css` (canonical indexable public purchasing estimator at `https://decapodlabs.ai/pricing/` with `noindex,nofollow` alias at `pricing.html`, modeling multi-repository Contributor and Observer seats, portable approval briefs, and direct handoff to `/darkmatter/` purchase checkout)
- `cloud/index.html`, `signup/index.html`, `cloud/admin/index.html`, `admin/index.html` (compatibility entrypoints carrying `rel="canonical"` to `https://decapodlabs.ai/darkmatter/` and parameter-preserving handoff via `shared/legacy-handoff.js` while preserving `/trust/index.html` links)

The Darkmatter portal discovers and authenticates through its managed control plane. The first-party device API carries Decapod's signed storage traffic. Authenticated application logic, unit and integration suites, service configuration, and live infrastructure verification stay upstream. The website verifies every published bundle file's SHA-256 digest against the clean upstream revision recorded in `cloud-app-manifest.json` and verifies the shared Superstructure modules against `darkmatter/morphogenesis/darkmatter-superstructure-manifest.json`.

The generated owner metrics page uses the managed control plane for configuration, PKCE sign-in and authenticated metrics requests. Its HTML pins the metrics script through the digest recorded in the same manifest.

The signed-in repository continuation includes a proof review. A contributor can read recorded evidence and its current applicability using an exact attestation ID. The browser artifact includes presentation only and uses the existing managed repository authorization. The proof panel lists unavailable outcome details beside the current proof, including when the proof remains applicable.

In Darkmatter Settings, organization administrators manage Contributor and Overseer seats by repository. The site displays the current role and quote returned by the hosted service. Personal exploration uses repository access already authorized by that service.

The workspace indicates when a repository revision is known and distinguishes unpublished historical observations from a temporarily unavailable response. The web workspace shows the published architecture and directs file-level and symbol-level reading to Desktop when the hosted view has only structural summaries. The release manifest pins the same shared frontend payload at the stable and revision-specific paths. Older revision-specific files remain available for existing sessions.
