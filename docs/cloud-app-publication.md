# Decapod Cloud Web Presentation Publication Model

This public repository serves strictly static marketing pages, public documentation, and compiled browser presentation bundles for Decapod Cloud under `https://decapodlabs.ai`:

- `shared/commercial-ui.css` and `assets/fonts/*` (self-hosted SIL OFL 1.1 Geist Sans and Geist Mono)
- `pricing.html`, `pricing/index.html`, `pricing.css`, `pricing.js` (public Decapod Cloud purchasing & Decapod Local free option)
- `cloud-flow.js`, `signup/*`, `admin/*`, `metrics/*`, `404.html` (browser presentation bundles synced cleanly from upstream release builds)

The Cloud portal discovers and authenticates through its managed control plane. The first-party device API carries Decapod's signed storage traffic. Authenticated application logic, unit and integration suites, service configuration, and live infrastructure verification stay upstream. The website verifies the public bundle's SHA-256 digests against the clean upstream revision recorded in `cloud-app-manifest.json`.

The generated owner metrics page uses the managed control plane for configuration, PKCE sign-in and authenticated metrics requests. Its HTML pins the metrics script through the digest recorded in the same manifest.

The signed-in repository continuation includes a proof review. A contributor can read recorded evidence and its current applicability using an exact attestation ID. The browser artifact includes presentation only and uses the existing managed repository authorization. The proof panel lists unavailable outcome details beside the current proof, including when the proof remains applicable.
