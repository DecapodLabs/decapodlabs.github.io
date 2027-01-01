# Decapod

**Humans do not interface with Decapod.** Keep project rules, task ownership, and commit-bound verification in Git through an industrial-grade agent interface and autonomous governance kernel driver. You install Decapod, describe a change to your coding agent, and your agent autonomously claims the task in an isolated Git worktree, verifies the candidate commit against repository rules, and leaves evidence you can inspect in [ABAXI Studio](https://abaxistudio.com/), Git, or your pull request.

[The right to leave](/docs/#right-to-leave) explains which records travel with a Git clone, which require the original workspace or authorized service, and what a provider switch cannot recover.

## Quick install

Install Decapod with Homebrew (primary distribution for macOS Apple Silicon/Intel and Linux ARM64/x86_64) so your coding agents can drive it automatically. Humans never run `decapod` subcommands manually.

```sh
brew install decapodlabs/tap/decapod
```

Secondary install options: Cargo (`cargo binstall decapod` or `cargo install decapod --locked`) and the [Nix guide](/docs/decapod/reference/nix/). The [quickstart](quickstart.md) covers the SQLite prerequisite, telling your agent `use decapod in this repo`, and reviewing your first governed result.

Open Codex, Claude Code, Cursor, or Antigravity in your repository and tell your agent `use decapod in this repo`. Your agent initializes the repository entrypoints (`AGENTS.md`, `CLAUDE.md`, `CODEX.md`, and `GEMINI.md`) and drives the kernel autonomously at every decision, workspace, and validation boundary. Try a task you can verify:

> **You:** Find a broken link in the README, fix it, and show me how you checked the destination.

## Choose your path

- [Start locally](workflows/single-agent.md) and hand a task to another agent without losing the repository record.
- [Coordinate a team](reference/propodus.md) with shared task ownership and repository-bound sessions across machines.
- [Inspect recorded runs](/decapod.html#proof) to see which checks passed for a commit and when earlier evidence became stale.

## Why metacognition?

An agent can generate code quickly and still miss a decision from an earlier session. Decapod gives coding agents, including custom clients, an autonomous kernel driver to check their assumptions before editing and verify evidence before shipping.

1. **Orientation before edits:** Your agent queries the kernel to recover the task, embedded [Constitution](/docs/decapod/concepts/constitution/), and living specifications before modifying source files.
2. **Bounded reflection & custody:** Your agent checks its plan against repository rules ([closed-loop convergence](/docs/decapod/concepts/convergence/)) and records decisions, changes, and checks in the [governance record](/docs/decapod/reference/governance-artifacts/) so any replacement agent can follow the work.
3. **Commit-bound proof:** Your agent validates the exact candidate commit against the accepted target base. A later commit requires fresh evidence. The [proof guide](/docs/decapod/concepts/proof/) explains validation receipts, stale evidence, and recovery.

## Decapod Local and ABAXI Studio

### Decapod Local

One engineer can use Decapod and ABAXI Studio locally for free with multiple agents. The default `backend = "local"` uses SQLite and Git, works offline, and requires no account. Local projects include the Constitution, governed plans, isolated worktrees, and proof gates.

### ABAXI Studio

Choose paid team sharing when people and agents on separate machines need the same repository record. With `backend = "darkmatter"`, ABAXI Studio manages shared task custody and repository access. Manage organization seats, enrollment, billing, and access policies in [your account](https://abaxistudio.com/#settings). See [shared project setup](reference/cloud-projects.md) or [explore a codebase](/docs/abaxi-studio/).

## Core documentation

- [Introduction](introduction.md) and [mental model](mental-model.md) explain the responsibilities of the human, agent, kernel, and repository, including the limits of validation.
- [Multi-agent workflows](workflows/multi-agent.md) cover leases, `todo fleet`, and [workspace isolation](workflows/workspace-isolation.md). [External trackers](workflows/external-trackers.md) connect issues to tasks.
- [CLI reference](reference/cli.md), [configuration](configuration.md), and [config.toml](reference/config-toml.md) cover command contracts, `.decapod/config.toml`, and upgrades from earlier versions.
- [Errors and recovery](reference/errors.md) explains what to do when a check fails.
- [Contributing](contributing.md) covers PR rules, local tooling, and voluntary open-source support.
