# Decapod

Keep project rules, task ownership, and commit-bound verification in Git so coding agents can work safely across sessions. Describe a change, and your agent claims the task in an isolated Git worktree, checks the candidate commit against the repository’s rules, and leaves evidence you can follow in [Darkmatter](/darkmatter/) before publication.

## Quick install

Install Decapod with Homebrew (primary distribution for macOS Apple Silicon/Intel and Linux ARM64/x86_64), then initialize once from the root of your Git repository.

```sh
brew install decapodlabs/tap/decapod && decapod init
```

Secondary install options: Cargo (`cargo binstall decapod && decapod init` or `cargo install decapod --locked && decapod init`) and the [Nix guide](reference/nix.md). The [quickstart](quickstart.md) covers the SQLite prerequisite, setup prompts, and your first governed result.

Open Codex, Claude Code, Cursor, or Antigravity in the initialized repository. Decapod generates `AGENTS.md`, `CLAUDE.md`, `CODEX.md`, and `GEMINI.md` to tell your agent when to check a decision, create a workspace, and validate a commit. Try a task you can verify.

> **You:** Find a broken link in the README, fix it, and show me how you checked the destination.

## Choose your path

- [Start locally](workflows/single-agent.md) and hand a task to another agent without losing the repository record.
- [Coordinate a team](reference/propodus.md) with shared task ownership and repository-bound sessions across machines.
- [Inspect recorded runs](/decapod.html#proof) to see which checks passed for a commit and when earlier evidence became stale.

## Why metacognition?

An agent can generate code quickly and still miss a decision from an earlier session. Decapod gives coding agents, including custom clients, a way to check their assumptions before editing and review evidence before shipping.

1. The agent runs `decapod infer orientation` to recover the task and project context. The embedded [Constitution](concepts/constitution.md) and agent-maintained living specifications describe the project’s rules and intended behavior.
2. The agent uses `decapod govern plan reflect` to [check the plan](concepts/convergence.md). It records decisions, changes, and checks in the repository’s [governance record](reference/governance-artifacts.md) so another agent can follow the work.
3. The agent runs `decapod validate` on the candidate commit. A later commit needs fresh evidence. The [proof guide](concepts/proof.md) explains validation receipts, stale evidence, and recovery.

## Decapod Local and Darkmatter

### Decapod Local

One engineer can use Decapod and Darkmatter locally for free with multiple agents. The default `backend = "local"` uses SQLite and Git, works offline, and requires no account. Local projects include the Constitution, governed plans, isolated worktrees, and proof gates.

### Darkmatter

Choose paid team sharing when people and agents on separate machines need the same repository record. With `backend = "darkmatter"`, Darkmatter manages shared task custody and repository access. Manage organization seats, enrollment, billing, and access policies in [Darkmatter](/darkmatter/). See [shared project setup](reference/cloud-projects.md) or [explore a codebase](/docs/darkmatter/).

## Core documentation

- [Introduction](introduction.md) and [mental model](mental-model.md) explain the responsibilities of the human, agent, kernel, and repository, including the limits of validation.
- [Multi-agent workflows](workflows/multi-agent.md) cover leases, `todo fleet`, and [workspace isolation](workflows/workspace-isolation.md). [External trackers](workflows/external-trackers.md) connect issues to tasks.
- [CLI reference](reference/cli.md), [configuration](configuration.md), and [config.toml](reference/config-toml.md) cover command contracts, `.decapod/config.toml`, and upgrades from earlier versions.
- [Errors and recovery](reference/errors.md) explains what to do when a check fails.
- [Contributing](contributing.md) covers PR rules, local tooling, and voluntary open-source support.
