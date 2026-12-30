# CLI Reference & Troubleshooting

## Primary CLI Flags

| Flag | Description |
|---|---|
| `--repo <path>` | Focus a specific local repository checkout. |
| `--repos <csv>` | Comma-separated list of local repository paths to inspect together. |
| `--scan <dir>` | Scan immediate child directories for Git checkouts (defaults to the saved Mac project folder or `~/src`). |
| `--scan-dirs <csv>` | Comma-separated directories to scan (env: `DARKMATTER_SCAN_DIRS`). |
| `--fixture` | Serve the built-in deterministic demonstration fixture (watermarked `OFFLINE FIXTURE`). |
| `--snapshot <file>` | Replay a saved read-only JSON snapshot file (env: `DARKMATTER_SNAPSHOT`). |
| `--read-only` | Disable the scoped local Amnion/Pincher action boundary and serve strictly read-only observation. |
| `--air-gap` | Enforce Sovereign Air-Gap mode (zero external network egress, disables online cloud connectors and update checks; env: `DARKMATTER_AIR_GAP`). |
| `--air-gap-bundle <path>` | Path to an offline sync archive/manifest for SHA-256 verification in air-gap mode (env: `DARKMATTER_AIR_GAP_BUNDLE`). |
| `--sovereign-region <id>` | Explicit regional residency badge for Sovereign Air-Gap mode (env: `DARKMATTER_SOVEREIGN_REGION`). |
| `--group <file>` | Path to a `decapod.federation.group.v1` JSON manifest for Company Constellation view (env: `DARKMATTER_GROUP_MANIFEST`). |
| `--remote-view-config <file>` | Path to a `darkmatter.remote_view.v1` JSON config enabling opt-in fail-closed remote authenticated read-only view. |
| `--addr <host:port>` | Loopback listen address (default `127.0.0.1:3000`). Non-loopback binds are refused unless enabled by `--remote-view-config`. |
| `--port <n>` | Loopback port override (binds `127.0.0.1:<n>`). |
| `--browser` | Open the loopback URL in the default browser instead of the native macOS desktop window. |
| `--no-open` | Serve loopback HTTP only without launching the native desktop window or browser. |
| `--export-projection` | Compute a composable structural projection bundle JSON for accepted HEAD to stdout and exit (strictly read-only, no server). |
| `--rev <sha>` | Target accepted Git revision for `--export-projection` (defaults to accepted default-branch HEAD). |
| `--version` | Print the installed Darkmatter version and bundled component provenance, then exit. |

---

## Subcommands

### `darkmatter components [--json]`
Inspect bundled `Pincher`, `Amnion`, and `Decapod` availability, versions, licenses, and SHA-256 verification status.

### `darkmatter amnion [--repo <path>]`
Launch the bundled Amnion terminal interface scoped to a local repository checkout.

### `darkmatter tui [flags]`
Open the read-only terminal workspace. Accepts at most one source flag (`--repo <path>`, `--fixture`, or `--snapshot <file>`), plus:
- `--view <name|1-6>`: Initial view (`overview`, `capsules`, `agents`, `blockers`, `specs`, or `proofs`).
- `--once`: Render a single deterministic frame to stdout and exit.
- `--width <n>` / `--height <n>`: Override terminal dimensions for deterministic rendering.

### `darkmatter query [flags]`
Run a strictly read-only local repository or fixture observation query with deterministic machine-readable JSON (`darkmatter.local_query.v1`) on `stdout` and all diagnostics/warnings separated onto `stderr`. Works offline even on plain Git checkouts without Decapod configuration, makes zero network requests, and never modifies the checkout.

- `--repo <path>`: Local Git checkout to inspect (mutually exclusive with `--fixture`).
- `--fixture`: Query the built-in synthetic demonstration fixture (explicitly marked `"fixture": true`).
- `--rev <sha>`: Explicit Git revision (defaults to accepted default-branch `HEAD`; resolves to full 40-hex commit and tree SHAs).
- `--view <name>`: Observation slice: `summary`, `components`, `dependencies`, `governance`, `proofs`, or `all` (default `all`).
- `--component <id>`: For a local repository, pass an exact local ID or its canonical ID from the same revision. Either form selects the same incoming and outgoing dependency records. An unknown ID exits with code 4 and an ambiguous one exits with code 2.
- `--limit <n>`: Bound each returned collection (`1..200`, default `50`), reporting exact totals and truncation flags.
- `--require-session`: Require a valid local GitHub sign-in session (`--session-file` / `DARKMATTER_CLOUD_SESSION_FILE`). Fresh unauthenticated sessions exit with code `5` and emit zero project data.

**Exit codes:** `0` success, `1` read error, `2` invalid flags/path/revision syntax, `3` ambiguous revision abbreviation, `4` revision or component not found, `5` unauthenticated session (`--require-session`).

```bash
# Offline query on a checkout with or without .decapod/
darkmatter query --repo /path/to/repo --rev HEAD --limit 50

# Synthetic fixture query (structured JSON on stdout, fixture notice on stderr)
darkmatter query --fixture --view proofs --limit 20
```

### `darkmatter flightpath <subcommand> [flags]`

Create, validate and revise portable `darkmatter.flight_path.v1` architecture tours from the terminal. Inspect a pinned local checkout or use `--fixture` offline. Discovery reads the repository without running its code. Commands return JSON on `stdout` by default and diagnostics on `stderr`. Use `--out` with `compose` to save the route to a file.

- `discover` lists modules, static connections, files, symbols and test definitions at a pinned revision. Static connections do not establish cause.
- `compose` creates an editable, validated route and shot list from `--request <file.json>`. Use `--generate` for the built-in tour generator.
- `stop-insert`, `stop-update`, `stop-move` and `stop-remove` edit stops while preserving stable IDs and hand-edited `human_note` fields.
- `validate` checks size, nesting, duration, coordinates, permissions and pinned Git objects. It rejects executable payloads.
- `outline` prints the shot list as JSON (`--format json`) or plain text (`--format text`) before playback.
- `revise` applies structured operations (`--ops`) or a natural-language request such as `--directive "Keep my second stop, show the test first and give that line five more seconds"`.

Try the built-in fixture offline.

```sh
darkmatter flightpath discover --fixture --limit 10
```

**Exit codes:** `0` success, `1` I/O or internal error, `2` invalid input or validation rejection, `3` partial draft (budget exceeded or unobserved gaps), `4` repository, revision or stop not found, `5` forbidden target.

---

## Fixture Replay & Release Verification

### Deterministic Offline Fixture Replay
Run Darkmatter against its built-in synthetic dataset without touching any local repository or making network requests:

```bash
# Interactive synthetic workspace (watermarked OFFLINE FIXTURE):
darkmatter --fixture

# Single deterministic terminal frame to stdout:
darkmatter tui --fixture --once --view proofs --width 120 --height 40

# Structured JSON fixture query on stdout:
darkmatter query --fixture --view proofs --limit 20
```

All fixture records remain explicitly marked (`"fixture": true`) so synthetic demonstration outputs are never confused with live repository truth.

### Installed Release & Component Verification
Verify the installed binary version and confirm that bundled `Pincher`, `Amnion`, and `Decapod` components match their embedded SHA-256 digests:

```bash
darkmatter --version
darkmatter components --json
```

Signed release archives and `SHA256SUMS` checksums are published at [DecapodLabs/darkmatter-releases](https://github.com/DecapodLabs/darkmatter-releases/releases).

---

## Troubleshooting & Recovery Paths

### Missing or unverified bundled components
Run `darkmatter components --json` and confirm `Pincher`, `Amnion`, and `Decapod` each report `available` and `verified`. If an upgrade was interrupted, reinstall or upgrade via Homebrew:
```bash
brew upgrade decapodlabs/tap/darkmatter
```

### Offline, expired session, or revoked remote scope
- **Local repositories:** Local Git and Decapod project inspection continues working completely offline (`--air-gap` blocks external cloud routes with HTTP `403 unsupported_in_air_gap` while keeping local snapshots, diffs, and cross-harness read-only inspection functional).
- **Expired or revoked hosted/remote-view token:** Darkmatter fails closed (`401` on expired/revoked tokens, `403` on out-of-scope repositories) and never falls back to stale cached authority or exposes other repositories. Re-authenticate via **Settings -> Darkmatter Pro & Billing** (or replace the `--remote-view-config` bearer token) to recover access cleanly.
- **Restart or OS reboot continuity:** After restarting Darkmatter, prior workstation session tokens return `401` until the UI mints a fresh loopback session token. Previously running terminal sessions reconcile truthfully as `interrupted` (or `killed_after_reboot` when `kern.boottime` changes) with `implicit_rerun_blocked: true`; open a fresh shell explicitly rather than expecting automatic command re-execution.

### Wrong project directory scanned on launch
Click the top-right gear icon (or press `⌘,`), choose **Choose project folder…**, and select your preferred source directory, or launch explicitly with `darkmatter --repo /path/to/repo`.

### Loopback bind refused
Darkmatter binds strictly to `127.0.0.1`, `localhost`, or `::1` by default. Pass `--addr 127.0.0.1:<port>` or `--port <port>`, or configure an explicit `--remote-view-config` if you intend to expose an authenticated read-only view.

### Air-gapped or custom launches skip updates
Automatic update checks are intentionally disabled when running with `--air-gap`, custom builds, or fixed-port launches. Upgrade manually with `brew upgrade decapodlabs/tap/darkmatter`.

### Reporting a Bug
Keep private project data out of your report. Include the following details.

- Your `darkmatter --version` output
- Active view (`Mesh`, `Matrix`, `Spacetime`, `Source`, `Custody`, or `TUI`)
- Window/viewport size
- A minimal reproduction, preferably using `--fixture`

## Project state coverage

Use `darkmatter components --verify-runtime` to identify a bundled runtime. Read a known task with `darkmatter query --repo /path/to/project --view governance` to check actual state access. Version strings alone cannot establish access. A live read needs a compatible Decapod component supporting `state inspect`. Without that capability Darkmatter can still inspect Git history. It leaves prior stores untouched.

If a known task is missing, check whether the project opened at the intended revision. An unavailable runtime or incomplete page can leave tasks unobserved. Preserve the existing project and sidecar while you check the runtime. Avoid initializing a new store to make the message disappear.
