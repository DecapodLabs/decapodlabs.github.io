# First Investigation: What Shipped, and How Can I Verify It?

Use the public demo to answer **"What shipped, and how can I verify it?"** You’ll follow a visible change down to its repository, commit, and verification record, see how incomplete evidence appears, and then switch to a local repository of your own.

All examples below use Darkmatter's built-in public fixtures (`Observatory Core (Preview)` and the deterministic `--fixture` dataset). No account or private repository is required.

---

## Step 1: Open the Demo

Choose either entry point:

- **In your browser:** Open [decapodlabs.ai/darkmatter/](https://decapodlabs.ai/darkmatter/) (no sign-in required). The signed-out browser preview opens an interactive public open-source preview (**`uber-go/ratelimit` `v0.3.1`**, plus switchable public open-source previews), alongside the embedded **Preview · Reference Architecture (Non-Customer)** dataset (**Observatory Core (Preview)** with `12` modules, `18` links, and one circular dependency, and **Telemetry Mesh (Preview)**) referenced in the step-by-step walkthrough below.
- **Locally with the Mac app or CLI:** Launch the built-in deterministic fixture:
  ```bash
  darkmatter --fixture
  ```
  Or inspect the same deterministic fixture in your terminal:
  ```bash
  darkmatter tui --fixture
  ```

Both modes watermark the session clearly (`Preview · Reference Architecture` in the browser preview; `OFFLINE FIXTURE` in `--fixture` mode) so demonstration data is never confused with live repository truth.

---

## Step 2: Follow One Visible Change to Its Repository and Commit

In **Observatory Core (Preview)**:

1. **Spot the anomaly in Mesh (`1`):** Look at the two highlighted modules in the `domain` layer: `domain/graph` and `domain/metrics`. Follow the directed edge from `domain/graph` to `domain/metrics`, then follow the return edge from `domain/metrics` back to `domain/graph`.
2. **Confirm the reciprocal dependency in Matrix (`2`):** Press `2` (or select **Matrix**). Two highlighted cells sit symmetrically across the diagonal for `domain/graph` and `domain/metrics`, confirming a circular import within a strongly connected component.
3. **Pinpoint the exact commit in Spacetime (`3`):** Press `3` (or select **Spacetime**) and step backward through the reference commits:
   - At revision `1000001` (`chore(preview): initialize reference kernel and storage boundaries`) and `2000002` (`feat(preview): add domain scheduler and verification contract`), no cycle exists between `domain/graph` and `domain/metrics`.
   - At revision `3000003` (`feat(preview): wire HTTP interface gateway and projection cache`), the reciprocal dependency between `domain/graph` and `domain/metrics` first appears and remains present through HEAD `5000005` (`feat(preview): verify reference architecture proofs across all layers`).
4. **Inspect the files in Source:** Click a module or commit to open **Source**, where you can inspect the exact files, imports, and patch context for the selected revision.
5. **Check the evidence in Custody:** Open **Custody** (or run `darkmatter tui --fixture` and switch to **Proofs** with `6`) to see which task, agent, and verification checks apply to that exact revision.

In the local deterministic fixture (`darkmatter --fixture` / `darkmatter tui --fixture`), you can inspect the same chain in **Custody** and the **TUI**:
- **Repository & branch:** `DecapodLabs/demo-cockpit` on `agent/agent-orion/code_01dm_reconc04-policy-envelope` (HEAD `8f4c2a1d3493`, baseline `refs/heads/main` at `842cb988339a`).
- **Completed, verified work:** Task `arch_01dm_topo01` (*Enforce multi-shard tenant-affine routing with fail-closed generation fences*) shows `status: done` and `verification_state: verified` backed by revision-bound proof records.

---

## Step 3: How Incomplete Evidence Appears

Darkmatter never hides missing proof or upgrades a claim into a verified outcome. When evidence is partial, stale, or absent, it surfaces explicitly:

| Condition | How Darkmatter Shows It |
|---|---|
| **Claimed without passing proof** | Tasks marked done without passing revision-bound verification appear as `claimed_unverified` (never `verified`). |
| **Stale or later-commit proof** | A passing check on a later commit never retroactively marks an earlier unverified commit as verified. |
| **Missing verification records** | When a repository or fixture omits verification tables (for example, the adapter fixture intentionally omits `task_verification`), Darkmatter reports `Status: missing` explicitly rather than showing a green check. |
| **Unobserved scorecard dimensions** | Dimensions without backing evidence render as `unobserved (0/0)` rather than fabricating a passing ratio. |
| **Incomplete scan limits** | If repository analysis hits a file or byte limit, Darkmatter discloses the partial scan; a missing dependency edge is never presented as proof that two modules are independent. |
| **Contradicted or missing causal telemetry** | Read-only causal backtraces abstain honestly as `CauseUnknown` when telemetry is missing or contradicted by exact-HEAD proof. |

---

## Step 4: How the Demo Differs from Opening One Local Repository

| Dimension | Public Demo (`decapodlabs.ai/darkmatter/` or `--fixture`) | One Local Repository (`darkmatter --repo .`) |
|---|---|---|
| **Data source** | Built-in non-customer reference architecture (`Preview`) or deterministic `OFFLINE FIXTURE`. | Your live local Git history and available Decapod task observations. |
| **Account required** | None. | None. |
| **Repository mutations** | Zero (strictly read-only fixture). | Zero by default for inspection; pass `--read-only` to also disable local Amnion/Pincher actions. |
| **Amnion interaction** | Read-only reference queries against the preview dataset. | Full local Amnion bridge (`C` / `⌘C` / `V` / `⌘V` / `⌘A`) scoped to your checkout, unless `--read-only` is set. |
| **Switching to your own repo** | Click **Continue with GitHub** in the browser, or install locally and run `darkmatter --repo /path/to/repo`. | Already pointed at your checkout; use `--repos` or `--scan` to add additional local repositories. |

To run the same investigation on your own repository right now:

```bash
cd /path/to/your-repo
darkmatter --repo . --read-only
```

Or in your terminal:

```bash
darkmatter tui --repo .
```

---

## Check the evidence behind a change

The [Decapod documentation](/docs/decapod/) explains how a repository records intent, checkpoints and verification for a specific commit. Compare the revision in the verification record with the commit you selected in Spacetime. A check on an earlier commit leaves the current revision unverified.

Keep deployment evidence separate. A merged commit shows that the change reached a branch. To confirm that it shipped, look for a deployment record for that revision. If you cannot find one, report the deployment status as unknown.

---

## The right to leave

Changing AI providers should leave you able to inspect what changed, who recorded it, and which checks passed. The same boundary applies if you stop using Darkmatter itself: your repository remains the durable record. For the full product commitment, see [The right to leave](https://decapodlabs.ai/#right-to-leave) and the [public guide](https://decapodlabs.ai/docs/#right-to-leave).

### Walkthrough: Inspect a failed check after closing the agent session

1. **Start from a local repository with a change and a recorded failed check:** Work in a local Git checkout where an agent recorded a change and a failing verification check (if you are using Decapod with a coding agent, tell your agent `"use decapod in this repo"` rather than running governance commands yourself).
2. **Close the original agent session:** Exit the coding agent or switch to a different model or provider completely. No live chat thread or provider session is required to continue.
3. **Inspect the revision, decision, and failed check in Darkmatter:** Open the checkout strictly read-only:
   ```bash
   darkmatter --repo . --read-only
   ```
   Or in your terminal:
   ```bash
   darkmatter tui --repo .
   ```
   Select the commit in **Spacetime (`3`)**, inspect the diff in **Source**, and open **Custody** (or **Proofs** in the TUI) to see the exact revision, recorded decision, and failed check status.
4. **Inspect the same source and committed records without Darkmatter:** Close Darkmatter and read the exact same files directly from your repository with plain Git and any editor:
   ```bash
   git log -n 5 --oneline
   git show <commit-sha>
   ```
   Then inspect the tracked governance record in `.decapod/governance.json` and the committed living specifications in `.decapod/managed/specs/` directly in your checkout. Every committed claim, trajectory record, and specification lives in ordinary files under version control.

### Data boundaries and supported exports

| Surface | Where it lives | How to inspect without Darkmatter | What it excludes |
|---|---|---|---|
| **Ordinary Git history** | Commits, diffs, branches, `.decapod/governance.json`, and `.decapod/managed/specs/` inside your repository. | Plain `git` (`git log`, `git show`) and any text editor, fully offline. | Uncommitted local drafts and hosted-only team state. |
| **Local Decapod records** | Local repository-scoped custody state on your machine. | Remains on your machine separate from Git history unless committed to tracked governance files; tell your coding agent `"use decapod in this repo"` to continue governed work. | Remote team records and other users' private sessions. |
| **Hosted / team-authorized data** | Darkmatter Pro shared custody, team seat roles, and hosted repository history. | Accessible only through team authorization on the hosted service. Existing access, retention, and deletion terms apply unchanged. | Never bundled into a local Git clone automatically. |

**Supported local exports (read-only, offline):**
- **Revision-bound observation JSON:** `darkmatter query --repo . --rev <sha>` writes a deterministic machine-readable observation (`darkmatter.local_query.v1`) for that exact revision to `stdout`. It excludes raw agent chat transcripts, hosted-only team records, and credentials.
- **Structural projection bundle:** `darkmatter --export-projection --repo . --rev <sha>` writes a deterministic dependency and module projection bundle to `stdout` without starting a server. It carries structural identities and digests and omits raw source code and hosted team history.

### What viewing a record never does

- **No implicit authority transfer:** Viewing a record in Darkmatter or in Git never grants write approval, never imports a model's prior session, and never makes hosted team history available offline.
- **No retroactive verification:** Old, absent, or incomplete proof from an earlier or later revision is never promoted to current verification for the commit you are inspecting.
