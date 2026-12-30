# Start a local project

Open **Repositories → New project** in a local workspace. Type the outcome or use Amnion dictation, then correct the text. No existing conversation supplies context. An example to try is “Build an offline inventory tool. Record quantity changes and export a CSV. No sign-in. Keep scanning out of the first release.”

The suggested breakdown is a local heuristic. Review the exclusions, set the acceptance checks and name your option. For inventory, try disconnecting the quantity source to see which check loses an input. Undo the experiment before building. A clean preview says nothing about the behavior of running software.

**Review** checks the proposed destination. **Build** creates a new folder under `~/Darkmatter Projects`, a Git baseline and an adjacent `.decapod` Memoria sidecar, then requests work through Pincher using the project's routing settings. The allowed paths are `src`, `tests`, `README.md`, Go module files, npm package and lock files and `pyproject.toml`. Nothing is published. Cloud creation is unavailable here.

Draft text stays in this browser origin's local storage until you clear or replace it. Use **Clear draft** to remove the saved copy. Do not enter credentials. Clearing a draft does not delete a project or cancel an attempt. A changed origin or private browsing session may lose access to this draft.

A local workspace with registration enabled and compatible Decapod and Pincher runtimes is required. A runtime that predates local Memoria can leave setup incomplete. If setup stops, keep the folder for inspection. Never reuse a directory containing someone else's work. If the running agent session predates the new repository, reopen the workspace with that folder and retry the same reviewed request. The host rechecks the initial commit and the selected repository. Check Work for an existing attempt before resubmitting after a disconnect.

**Refresh Git** reads committed changes relative to the creation commit. **Inspect project** opens the live model. A pending branch may have no committed change on the selected head. A dispatch acknowledgement does not verify a behavior or establish a release.

## Agent selection

**Use project routing** respects the project and local routing choices. **Use my configured Pincher model** chooses that provider for this request only. Check the configured provider before submitting. A local project can use a hosted model if you have selected one. If the host reports no routes, configure an agent or choose Pincher. If the host lacks disk space, leave the project intact, inspect Work and retry the unchanged draft once enough space is available.

## Compare two options offline

Describe an inventory tool with a CSV export. In **Option A**, choose **Try cases instead of units**. Expand the warning to see the proposed output, the receiving input and a check for the mismatch. **Fork option** keeps A intact. In **Option B**, choose **Restore units**. Move that step above its prerequisite to see why the order matters. **Undo** restores the prior order.

**Combined** shows shared steps once and flags conflicting edits. It makes no change to a repository. Experiments stay with the draft on this device. They are hypothetical declarations and cannot establish runtime behavior. Select **Original** before reviewing the draft. Editing its fields clears both alternatives. The build request includes only the fields you review.
