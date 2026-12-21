# Decapod

Decapod helps coding agents work in your repository. You describe a change. Your agent claims the task, works in an isolated Git worktree, and checks the resulting commit against the repository’s rules. You can review what changed, which checks ran, and what still needs a decision.

## Start in your repository

With Rust and Cargo installed, run these commands from the root of a Git repository.

```sh
cargo install decapod --locked
decapod init
```

If you already use `cargo-binstall`, you can install with `cargo binstall decapod` instead. The [quickstart](quickstart.md) covers the SQLite prerequisite, setup prompts, and your first validated change.

Open Codex, Claude Code, Cursor, or Antigravity in the initialized repository. The instructions created by `decapod init` tell the agent when to call Decapod. Try a small task you can verify.

> **You:** Find a broken link in the README, fix it, and show me how you checked the destination.

## Choose a workflow

- [Work with one agent](workflows/single-agent.md) and hand a task to another agent without losing the repository record.
- [Run agents in parallel](workflows/multi-agent.md) and keep their edits apart with [isolated worktrees](workflows/workspace-isolation.md).
- [Connect an external tracker](workflows/external-trackers.md) to keep an issue linked to the work.

## Understand the result

The [introduction](introduction.md) and [mental model](mental-model.md) explain which decisions belong to you, the agent, and Decapod. Before editing, an agent uses `decapod infer orientation` to recover project context and `decapod govern plan reflect` to [check assumptions](concepts/convergence.md).

When the agent runs `decapod validate`, the result applies to a specific commit. A later commit needs fresh evidence. Read about [proof and validation](concepts/proof.md), [inspect recorded runs](/decapod.html#proof), or [look up a failed check](reference/errors.md).

## Local and shared projects

Local mode uses Git and SQLite on your machine. One engineer can use several agents offline without an account. See [configuration](configuration.md) for repository defaults.

For a team working across machines, [Darkmatter](/docs/darkmatter/) manages shared access, repository enrollment, and seats. Review [what stays local](reference/propodus.md) and [how to set up a shared project](reference/cloud-projects.md) before choosing the hosted backend.

For individual commands and settings, use the [CLI reference](reference/cli.md) and [config.toml reference](reference/config-toml.md).
