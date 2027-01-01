# First Investigation: What Shipped, and How Can I Verify It?

Compare two revisions in ABAXI Studio without signing in. Then use a local checkout to look for the source, decision and recorded checks behind a real change.

---

## Step 1: Open the Demo

Open [ABAXI Studio](https://abaxistudio.com/) and leave the local host disconnected. Look for **Disconnected · Exploration Preview** and **Observatory Core (Preview)**. The sample uses demonstration data and needs no sign-in or private repository.

The Mac viewer also has a separate deterministic fixture. Run `darkmatter --fixture` or `darkmatter tui --fixture` and look for `OFFLINE FIXTURE`. Its records describe the example project.

---

## Step 2: Follow One Visible Change to Its Repository and Commit

1. In **Mesh** at HEAD `50000000`, look for **12 modules** and **2 in cycles**. The sample includes `domain/graph` and `domain/metrics`.
2. Open **Spacetime** (`3`). Select **E02 · 2026-02-04 · 20000000**. **Source** shows **Metadata view** and **8 modules · 20000000**. Open **Custody** and note the proof summary.
3. Choose **Return to HEAD**, or select **HEAD** on the **Spacetime** timeline. In **Spacetime**, select **E03 · 2026-03-18 · 30000000**. Look for **10 modules · 30000000** in **Source**.
4. Check **Custody** and choose **Return to HEAD** again. At both historical selections and HEAD the sample shows **Proof 1/3 (2 missing · incomplete)**, **1 stale** and **12 unverified**. At HEAD, **Inspect Governance** opens **Reference Observatory Convergence Plan** with one plan, two claims and three leases. These counts alone cannot establish which check ran on a selected commit or whether it shipped.

On a phone, swipe the bottom row sideways to reach **Source** and **Custody**. Swipe the row above it for evidence counts, revision selections and **Inspect Governance**.

Both historical views say **Dependencies unavailable**. You can see that the module count changed. You cannot date the cycle from those views. **Source** says “File contents, symbols and patches are available in Desktop.”

The separate reference graph fixture uses different IDs. `domain/metrics` is absent at `1000001`. At `2000002`, `domain/graph` points to `domain/metrics`. At `3000003` the return edge completes the cycle, which persists at `4000004` and `5000005`. Use the dates and revision labels above in the browser.

In the local deterministic fixture, look for the following examples in **Custody** or the terminal viewer.

- The fixture shows `DecapodLabs/demo-cockpit` on branch `agent/agent-orion/code_01dm_reconc04-policy-envelope` (HEAD `8f4c2a1d3493`, baseline `refs/heads/main` at `842cb988339a`).
- Task `arch_01dm_topo01` (*Enforce multi-shard tenant-affine routing with fail-closed generation fences*) shows `status: done` and `verification_state: verified` backed by revision-bound proof records.

---

## Step 3: How Incomplete Evidence Appears

Check the recorded revision and the scope of each result. The following examples show where evidence can be missing or incomplete.

| Condition | How Darkmatter Shows It |
|---|---|
| **Claimed without passing proof** | Tasks marked done without passing revision-bound verification appear as `claimed_unverified` (never `verified`). |
| **Stale or later-commit proof** | A passing check on a later commit never retroactively marks an earlier unverified commit as verified. |
| **Missing verification records** | When a repository or fixture omits verification tables (for example, the adapter fixture intentionally omits `task_verification`), look for `Status: missing`. |
| **Unobserved scorecard dimensions** | Dimensions without backing evidence can show `unobserved (0/0)`. |
| **Incomplete scan limits** | If repository analysis hits a file or byte limit, treat the scan as partial. A missing edge cannot establish that two modules are independent. |
| **Contradicted or missing causal telemetry** | A trace can show `CauseUnknown` when records are missing or conflict with the evidence for HEAD. |

---

## Step 4: How the Demo Differs from Opening One Local Repository

| What you can inspect | Signed-out sample | Your own checkout |
|---|---|---|
| Source | Demonstration metadata | Use Git for committed files and diffs. The viewer can show the records it can read. |
| Access | Open the browser sample without an account. | Pairing and account sign-in are separate. The Mac viewer in version 5.6.0 may request **Continue with GitHub**. **Spacetime** and **Custody** can remain locked until access is confirmed. |
| Read-only mode | Inspect the sample without changing a repository. | `--read-only` disables local agent actions. Account and project permissions still apply. |

To open a local project for inspection, run the following from the checkout.

```bash
darkmatter --repo . --read-only
```

If access is unavailable, use the [Git walkthrough](#the-right-to-leave) below.

---

## Check the evidence behind a change

The [Decapod documentation](/docs/decapod/) explains how a repository records intent, checkpoints and verification for a specific commit. Compare the revision in the verification record with the commit you selected in Spacetime. A check on an earlier commit leaves the current revision unverified.

Keep deployment evidence separate. A merged commit shows that the change reached a branch. To confirm that it shipped, look for a deployment record for that revision. If you cannot find one, report the deployment status as unknown.

---

## The right to leave

Changing AI providers should leave you able to inspect what changed, who recorded it, and which checks passed. Committed records remain in your repository after you stop using the viewer. For the full product commitment, see [The right to leave](https://decapodlabs.ai/#right-to-leave) and the [public guide](https://decapodlabs.ai/docs/#right-to-leave).

### Walkthrough: Inspect a failed check after closing the agent session

1. Choose a checkout where the agent recorded a decision and a failed check. Note the full revision and the check name, then close the original agent session.
2. Open the project with `darkmatter --repo . --read-only`. The terminal viewer has a separate command, `darkmatter tui --repo .`. If the viewer asks for GitHub access, use the authorized account or proceed directly to Git. A read-only launch does not unlock a project.
3. Where available, select the commit in **Spacetime** and inspect **Custody**. Look for a verification record that names the same revision and check. A failed command in a run log may have no matching proof row. If the viewer reports incomplete evidence or no results, leave the check unverified there.
4. Close the viewer. In Git, find the recorded change and replace `COMMIT_SHA` with the full revision. The last two commands apply to projects that track these Decapod files.

   ```bash
   git log -n 5 --oneline
   git show COMMIT_SHA
   git show COMMIT_SHA:.decapod/governance.json
   git ls-tree -r COMMIT_SHA -- .decapod/managed/specs
   ```

5. Compare the recorded decision and any failed check in the committed trajectory with the revision you selected. Repeat for a later commit. If only the earlier revision has a result, the later one still needs its own evidence. A clone cannot supply a missing local store or hosted record.

### Data boundaries and supported exports

| Surface | Where it lives | How to inspect without Darkmatter | What it excludes |
|---|---|---|---|
| **Ordinary Git history** | Commits, diffs, branches, `.decapod/governance.json`, and `.decapod/managed/specs/` inside your repository. | Plain `git` (`git log`, `git show`) and any text editor, fully offline. | Uncommitted local drafts and hosted-only team state. |
| **Local Decapod records** | Local repository-scoped custody state on your machine. | Remains on your machine. You can inspect committed governance records separately with Git. | Remote team records and other users' private sessions. |
| **Hosted / team-authorized data** | Shared custody, team permissions and hosted repository history. | Accessible only through team authorization on the hosted service. Existing access, retention, and deletion terms apply unchanged. | Never bundled into a local Git clone automatically. |

**Local read-only exports work offline**

- `darkmatter query --repo . --rev <sha>` writes a deterministic machine-readable observation (`darkmatter.local_query.v1`) for that exact revision to `stdout`. It excludes raw agent chat transcripts, hosted-only team records, and credentials.
- `darkmatter --export-projection --repo . --rev <sha>` writes a deterministic dependency and module projection bundle to `stdout` without starting a server. It carries structural identities and digests and omits raw source code and hosted team history.

### What viewing a record never does

- Viewing a record in Darkmatter or in Git never grants write approval, never imports a model's prior session, and never makes hosted team history available offline.
- Old, absent, or incomplete proof from an earlier or later revision is never promoted to current verification for the commit you are inspecting.
