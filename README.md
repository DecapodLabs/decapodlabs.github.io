# Decapod Labs: Official Website

[![🦀 Decapod](https://img.shields.io/badge/🦀%20Decapod-v0.200.0-dc2626)](https://github.com/DecapodLabs/decapod)

This is the official Decapod Labs website, covering agentic metacognition, the local-first Decapod governance kernel, [Research & Writings](https://decapodlabs.ai/research/), and [Clack for macOS](https://decapodlabs.ai/clack/). It is published from the organization-level GitHub Pages repository:

**https://decapodlabs.ai/**

The [Decapod guide](https://decapodlabs.ai/docs/decapod/) uses the shared portal. To refresh it from a sibling checkout, run `deno run --no-remote --no-npm --allow-read --allow-write=docs scripts/build-docs.ts --source decapod=../decapod`. The publisher prefers the product's `docs/docs.json`. For the existing book, `scripts/decapod-book.json` maps chapters under `docs/book/src` to portal routes and `scripts/decapod-overview.md` replaces the theme-specific cover. Edit chapters in [Decapod](https://github.com/DecapodLabs/decapod/tree/master/docs/book/src) and regenerate the HTML and search index together.

[Watch the four Memoria films](https://decapodlabs.ai/films/), including the [45-second handoff](https://decapodlabs.ai/films/#social) and the [technical walkthrough](https://decapodlabs.ai/films/#walkthrough).

## Publication

GitHub Pages: Settings → Pages → **Deploy from a branch** → **main** → **/(root)** → Save.

The canonical public domain is `https://decapodlabs.ai`, configured by `CNAME` on the organization-level GitHub Pages repository. The `decapodlabs.github.io` hostname remains the hosting origin and redirects to the custom domain.

Decapod Local is free forever and works offline without signup; commercial interactive application source, tests, and service orchestration are maintained outside this public repository while this repository publishes static marketing pages, [Research & Writings](https://decapodlabs.ai/research/), the [Clack for macOS](https://decapodlabs.ai/clack/) download & gameplay showcase (linking to the published Apple silicon DMG, SHA-256 checksum, and release notes), and verified compiled browser presentation bundles (`cloud-app-manifest.json`).

## Local development

```sh
python3 -m http.server 8080
# http://localhost:8080
```

The page uses plain HTML/CSS/JavaScript. No package manager, runtime backend, SaaS dependency or JavaScript build chain is required. Animation respects reduced-motion settings. The film plays silently until a visitor explicitly requests audio.

## Design and product intent

Decapod Labs is an engineering infrastructure company. Decapod is an industrial-grade, local-first, daemonless, repo-native **governance kernel and agent interface** invoked autonomously by AI coding agents, never a manual human CLI workflow. People install the binary, state intent to their coding agent (`"use decapod in this repo"`), and review outcomes in ABAXI Studio, Git, and PRs. The homepage emphasizes metacognitive reflection, durable project state, governed scope/authority, and evidence attached to the specific work being delivered.

**The right to leave (`/#right-to-leave`):** A team must be able to replace its AI provider mid-task, or stop using Decapod Labs tools altogether, without losing committed knowledge, governance records, or audit history. Committed `.decapod/governance.json`, living specifications, Git history, and portable Memoria stores stay readable with standard tools (`git`, `jq`, plain text), while uncommitted edits, chat transcripts, active sessions, and hosted-only history remain explicitly bounded and switching providers never transfers write authority. Future site edits must preserve `/#right-to-leave`, `/docs/#right-to-leave`, `/research/cases/right-to-leave/`, and `/trust/#procurement-data`.

The canonical product contract and assurance limits are in [the kernel's README](https://github.com/DecapodLabs/decapod/blob/master/README.md) and [specifications](https://github.com/DecapodLabs/decapod/tree/master/.decapod/managed/specs). Marketing must not imply universal sandboxing, a semantic correctness oracle, or completed hosted-cloud assurance.

**The website owns Decapod's brand media sources.** The original
[renderer](scripts/render-showcase.py), [editable mascot](assets/mascot.svg),
and [render workflow](.github/workflows/site-bootstrap.yml) live here. The
workflow generates the film, GIF, poster, mascot exports and social graphics
into `assets/` and verifies those artifacts before publication.

The [Decapod kernel](https://github.com/DecapodLabs/decapod) vendors a
reviewed subset of the generated files for its README and documentation.
The kernel does not own a second marketing renderer or a separate media
publishing workflow.

## Distribution

- **Homebrew (primary, macOS Apple Silicon/Intel & Linux ARM64/x86_64):**
  - Decapod: `brew install DecapodLabs/tap/decapod`
  - Memoria: `brew install decapodlabs/tap/memoria`
  - Tap repository: [DecapodLabs/homebrew-tap](https://github.com/DecapodLabs/homebrew-tap)
- **ABAXI Studio** opens at [abaxistudio.com](https://abaxistudio.com/). Pair an authorized local host for your repository. Use [account settings](https://abaxistudio.com/#settings) for shared access.
- **Cargo (secondary):** `cargo binstall decapod` or `cargo install decapod --locked`
- **Nix (secondary):** [supported flake](https://github.com/DecapodLabs/decapod/blob/master/flake.nix) with Cachix (`decapod`)

## Governing development record

**Initialized and committed.** The [successful bootstrap run](https://github.com/DecapodLabs/decapodlabs.github.io/actions/runs/43792365844) downloaded the checksum-verified official Decapod v0.148.0 Linux release and executed `decapod init` inside this repository's checked-out workspace. The [generated `.decapod/` governance files](.decapod/) and [agent entrypoints](AGENTS.md) are real CLI output, committed together with the verified original film, mascot, poster and social graphics in [commit ba856780](https://github.com/DecapodLabs/decapodlabs.github.io/commit/ba856780bd1fd52b5821778bb4e06ee303ea0f46).

**Open assurance item:** Decapod also generated a validation workflow, but the GitHub App's token was refused permission to create a new workflow. The [exact generated workflow was preserved for review](docs/decisions/bootstrap/decapod-validate.workflow.txt) and the [installation gap](docs/decisions/0002-workflow-installation-pending.md) is explicitly recorded. Decapod initialization is not evidence of validation passing or of live-site behavior.

The source intent and acceptance criteria are in [the site decision record](docs/decisions/0001-site-intent.md).

See [site intent and acceptance](docs/decisions/0001-site-intent.md).
The film’s single Pi engineering objective was selected by the controller under the human-authorized launch mission. Its separately pinned [provenance disclosure](evidence/pi-1758-20261117-01/objective-provenance.json) distinguishes that selection from direct human prompt authorship, while the actual capture records zero subsequent input and no controller repair.

## Search and agent discovery

Public pages use canonical `https://decapodlabs.ai` URLs. `sitemap.xml` lists seven canonical public entrypoints, including the documentation root; the documentation repository owns its generated chapter pages. `robots.txt` excludes account and transaction routes from cooperative crawling. Existing application `noindex` metadata and server authorization remain separate controls; robots rules alone do not remove a URL from a search index.

`llms.txt` is a concise public agent navigation index, discoverable from the homepage footer and `rel="describedby"` metadata on website-owned public pages. It grants no account authority and makes no indexing or ranking promise. Cloudflare Search for Agents and any content conversion are managed zone features whose operation must be verified independently; no search backend or claim of availability is added by these static files.

SEO changes to `pricing.html`, `pricing/index.html`, signup and account settings in ABAXI Studio, or other files listed in `cloud-app-manifest.json` must be authored and republished from the hosted web portal source. Preserve their published bytes and provenance here.
