# Views & 3D Navigation

Darkmatter pairs spatial 3D exploration with exact matrix, timeline, patch, and custody views so you can move from high-level architecture down to a single commit and its proof status.

---

## Flying Through the 3D Mesh

| Action | Control |
|---|---|
| Pan camera (up, left, down, right) | `W`, `A`, `S`, `D` (or `Shift + Drag`) |
| Orbit camera | `Q` / `E`, `Drag`, or two-finger horizontal scroll |
| Zoom in / out | `↑` / `↓`, `+` / `-`, or two-finger vertical scroll (`Shift + Scroll` for fine zoom) |
| Faster / precision movement | Hold `Shift` (fast) or `Z` (precision) |
| Reset 3D camera framing | `R` |
| Return to starting camera position | `Shift + R` |
| Jump to curated 3D camera angles | `Shift + 1`–`5` |
| Browse targets from center outward | `[` / `]` |
| Select target / dismiss overlay | `Enter` / `Esc` |
| Quick-jump to any module or workspace | `/` |
| Switch active view | `1`–`6` |
| Toggle View Layers & Filters | `Shift + V` |
| Cycle label presence (`Full` / `Compact` / `Hover` / `Off`) | `L` |
| Toggle architecture outline | `O` |
| Isolate orgs / repos (constellation) | `F` |
| Inspect selected module in 3D | `⌥ + Arrows` |
| Show view guide & legend | `I` |
| Toggle dark / light theme | `T` |
| Keyboard shortcuts & build ID | `?` |
| Leave full-screen (Mac app) | `Control + Command + F` |

Adjust flight speed and reading speed for your session in **Settings**.

---

## Matrix (`2`) and Spacetime (`3`)

- **Matrix (`2`):** Reveals reciprocal dependencies immediately: two highlighted cells on opposite sides of the diagonal indicate a circular import between two modules within a strongly connected component.
- **Spacetime (`3`):** Steps backward and forward through commits so you can see the exact revision where a dependency or cycle first appeared.

![Matrix highlighting reciprocal imports between graph and metrics](images/matrix.png)

![Spacetime displaying successive revisions of the Observatory Core dependency graph](images/spacetime.png)

---

## Source, Custody & Honest Scan Limits

- **Source:** Inspect the exact import, file tree, and patch that introduced a change at the selected revision.
- **Custody:** See which Decapod task, agent, and verification checks apply to that commit. A passing check on a later commit never retroactively marks an earlier unverified commit as verified, and external CI or runtime observations never establish Decapod proof on their own.
- **Incomplete-scan disclosure:** Darkmatter explicitly tells you when an analysis hit a file or byte limit. If a scan was partial, a missing edge alone is never presented as proof that two modules are independent.

---

## AI-Native Workstation: Composable Shell, Modal Commands, Terminal & Isolated Browser

Darkmatter extends the spatial observatory into a daily-driver engineering workspace without replacing 3D architecture inspection or weakening Decapod governance boundaries:

| Action | Control |
|---|---|
| Open Command Palette (fuzzy search + enabled/disabled reasons) | `Cmd/Ctrl + K`, `:`, or `Cmd + Shift + P` |
| Open compact active-context key guide | `?` |
| Toggle active repository's real PTY terminal | `` ` `` (backtick, in `NORMAL` app navigation context only) |
| Exit Terminal or Isolated Browser focus back to workspace navigation | `Ctrl + Shift + Esc` |
| Toggle Native Isolated Browser surface | `Cmd + Shift + B` |
| Show authorized visible target hints (prefix-free, 200-overlap repo/module disambiguation) | `f` (in repository views) |
| Vim-style target/pane navigation & tab cycling | `j` / `k` / `h` / `l`, `gg` / `G`, `gt` / `gT` |
| Open validated URL or workspace resource | `o` |
| Split active workspace horizontally / toggle focus mode | `Cmd + \` / `z` |
| Open new workspace tab | `Cmd + Shift + T` |
| Search workspace / filter cross-harness sessions & spans | `/` |
| Copy redacted cross-harness session reference (`dm-ref:v1:...`) | `c` |
| Exit overlay/hints/guide and restore exact prior focus | `Esc` |

- **Strict input arbitration & single global listener authority:** One global keyboard authority (`listener_count === 1`) arbitrates shortcuts across QWERTY, AZERTY, and Dvorak layouts. Backtick and single-key navigation commands only fire in `NORMAL` app navigation context and never steal literal characters from terminals, editors, `<input>`/`<textarea>`/`[contenteditable]`, IME/dead-key/AltGr composition, accessibility controls, 3D `WASD`/`QE` flight, native OS/browser shortcuts, or isolated browser pages (with zero keyboard-hijacking script injection into untrusted pages).
- **Focus safety across agent sessions:** Darkmatter reconciles the unambiguous active writer (`activeRecipientSessionId`, `activeSurface`, `modality`, `overlayStack`, `nativeFocusTarget`, and voice push-to-talk) before every terminal/agent input dispatch. Switching visual attention, views, models/sessions, opening popovers, or engaging voice push-to-talk never silently redirects keystrokes to a different terminal or agent session; divergent input is held fail-closed with an explicit handoff confirmation indicator until confirmed.
- **Real repo-scoped PTY:** Backtick launches a persistent shell bound to the active repository's canonical root (`--read-only`, `--fixture`, `--snapshot`, and remote views fail closed). Ordinary local shells are explicitly labeled `Local Human Shell · No Governed Proof` and never mint Decapod verification proof.
- **Opt-in Cross-Harness Execution (`Work -> Execution`):** Reconciles supported local host observations (`Pincher` opt-in read-only files + redacted local dispatch receipts + Decapod verification boundaries) with zero always-on collector. Unknown duration, token, and cost metrics always display as `unknown` (never `$0` or `0`), raw conversations and hidden reasoning are omitted, and observed activity never counts as verified completion.
- **Native isolated browser:** In the packaged macOS `Darkmatter.app`, external web pages run in separate `WKWebView` instances with non-persistent storage, zero Darkmatter IPC handlers, strict denial of Darkmatter's loopback origin and `file:`/`javascript:`/metadata URLs, and automatic system-browser handoff for OAuth and checkout pages.
- **Truthful continuity after restart or OS reboot:** Local native workspaces restore tabs, splits, selected repository, and sanitized browser tabs under exact local user + account + canonical repository identity. After a process restart, previously running terminals reconcile as `interrupted`; after an OS reboot (`kern.boottime` change), they reconcile explicitly as `killed_after_reboot` rather than falsely claiming to be running or silently re-executing commands.
- **0 Hz idle rendering:** When the window is hidden or the 3D scene settles, Darkmatter drops its WebGL2 frame loop to `0 Hz` and resumes instantaneously on pointer, wheel, keyboard, or state activity.

### Known Real Limits

- **Apple silicon packaged focus:** Prebuilt bundled binaries (`Pincher`, `Amnion`, `Decapod`, and `Darkmatter.app`) are verified for `darwin/arm64` (macOS 14+). Intel macOS and Linux require building locally from source with pinned components.
- **No implicit container downgrade on macOS:** Requesting `oci_confined` workloads on macOS requires an active Linux VM runtime (`Podman`, `Docker Desktop`, `Colima`, `OrbStack`, or `Lima`); if stopped, Darkmatter fails closed instead of silently falling back to `host_process`.
- **Non-persistent isolated browser storage:** Isolated browser tabs intentionally use ephemeral storage and strip URL query tokens on journal save; sign-in and checkout flows hand off to your system browser.
- **Automated proof vs. human daily-use evaluation:** Automated qualification suites verify technical contracts on synthetic data only and never constitute human daily-use sign-off or founder adoption.

---

## Offline Fixture & Verification Guarantees

Explore and verify Darkmatter's spatial views, terminal workspace, and bundled runtime integrity against synthetic data without modifying any real repository:

```bash
# Launch the deterministic synthetic workspace (watermarked OFFLINE FIXTURE):
darkmatter --fixture

# Render a deterministic terminal snapshot without starting a server:
darkmatter tui --fixture --once --view proofs --width 120 --height 40

# Query the synthetic fixture as deterministic JSON on stdout:
darkmatter query --fixture --view proofs --limit 20

# Verify bundled Pincher, Amnion, and Decapod SHA-256 digests:
darkmatter components --json
```

- Synthetic fixture runs are always explicitly watermarked (`OFFLINE FIXTURE`, `"fixture": true`) so demonstration data is never confused with live repository truth.
- Automated verification proves technical contracts on synthetic data only and never substitutes for human daily-use observation.
