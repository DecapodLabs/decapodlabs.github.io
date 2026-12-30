# Architecture

Darkmatter embeds its browser workspace in a pure-Go loopback server. It inspects Git repositories and requests read-only project observations from Decapod.

---

## System Overview

```text
+----------------------------------------------------------------------+
|  Darkmatter Binary                                                   |
|                                                                      |
|  +------------------------+      +--------------------------------+  |
|  | Loopback HTTP Server   | ---> | Embedded Browser Workspace     |  |
|  | 127.0.0.1:<port>       |      | Vanilla ES modules (no CDN)    |  |
|  | Strict CSP · no-store  |      | Mesh · Matrix · Spacetime ·    |  |
|  +-----------+------------+      | Source · Custody · Amnion      |  |
|              |                   +--------------------------------+  |
|              v                                                       |
|  +------------------------+      +--------------------------------+  |
|  | Snapshot & Git Manifold| ---> | Read-Only Terminal UI          |  |
|  | - Structural graph     |      | darkmatter tui                 |  |
|  | - Lock-free Git reads  |      | Overview · Capsules · Agents · |  |
|  | - Scoped task reads    |      | Blockers · Specs · Proofs      |  |
|  +-----------+------------+      +--------------------------------+  |
|              |                                                       |
|              v (optional, disabled in --read-only / --fixture)       |
|  +----------------------------------------------------------------+  |
|  | Bundled Runtime & Amnion Bridge                                |  |
|  | SHA-256 verified Pincher · Amnion · Decapod                    |  |
|  +----------------------------------------------------------------+  |
+----------------------------------------------------------------------+
         |                                      |
         v (read-only)                          v (opt-in account)
  Local Git checkout &                  Darkmatter Pro
  Decapod state inspection              (service-enforced permissions)
```

---

## Core Components

### 1. CLI & Loopback Server
- Binds strictly to loopback (`127.0.0.1`, `localhost`, or `::1`) by default and refuses non-loopback addresses unless an explicit, fail-closed `--remote-view-config` is supplied.
- Enforces a strict Content Security Policy and `Cache-Control: no-store` on snapshots and API responses.
- Serves the embedded browser workspace, structural projections, read-only snapshots, and (when enabled) the local Amnion bridge.
- Supports sovereign air-gap execution (`--air-gap`, `--air-gap-bundle`, `--sovereign-region`), disabling online cloud connectors and external update checks.

### 2. Embedded Browser Workspace
- Built with vanilla ES modules and embedded directly into the Go binary, so no runtime Node.js or external CDN dependencies are required to run locally.
- Renders the WebGL2 3D **Mesh**, **Matrix**, **Spacetime**, **Source**, and **Custody** views alongside the **Amnion** prompt/voice overlay.
- Preserves selected revision identity across views so switching between topology, source, and custody never silently mixes evidence from different commits.

### 3. Structural Analysis & Git Manifold
- Reads local Git history without taking Git locks and parses module layouts and import edges across revisions to build the dependency graph and Spacetime strata.
- Exports deterministic, composable structural projection bundles via `darkmatter --export-projection --repo <path> [--rev <sha>]` without starting a server.
- Discloses scan boundaries honestly whenever a repository exceeds file or byte limits.

### 4. Read-Only Custody & Snapshot Projections
- Invokes the verified Decapod component to read a scoped task page. Plain Git remains available without state. A missing runtime, incompatible state format, inaccessible sidecar, interrupted migration or offline cloud project produces a coverage notice. Darkmatter leaves project state unchanged and ignores historical SQLite records.
- Powers both the browser workspace and the terminal UI (`darkmatter tui`) from the same snapshot contract, including deterministic `--fixture` and `--snapshot` replay modes.

### 5. Bundled Runtime & Amnion Bridge
- Verifies bundled `Pincher`, `Amnion`, and `Decapod` binaries against embedded SHA-256 digests (`darkmatter components --json`).
- Automatically disables the local action boundary whenever Darkmatter runs with `--read-only`, `--fixture`, `--snapshot`, or `--remote-view-config`.

### 6. Local vs. Hosted Permission Boundary
- Local Git inspection requires no sign-in. Local state reads use the existing sibling Memoria repository with remote synchronization disabled.
- When signed in to Darkmatter Pro, repository access and Observer vs. Contributor permissions are enforced at the service boundary.
