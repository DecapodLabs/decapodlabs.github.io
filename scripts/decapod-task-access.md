# ABAXI Studio sign-in and task access

Use `repo.backend = "local"` for offline work without an account. Use [your account](https://abaxistudio.com/#settings) for shared task access. See [Cloud project routing](cloud-projects.md) for repository selection.

## Agent setup and headless continuation

Your coding agent runs `decapod init --backend darkmatter` in the target repository. Share the sign-in link with the person who will authorize the account. On a headless machine, the agent runs `decapod cloud login` every two seconds for up to five minutes while the person completes browser sign-in. Each invocation polls once. Preserve the saved flow if sign-in is still pending.

Setup succeeds after account completion and an authorized read of repository tasks. A browser redirect alone cannot confirm access. The `--proof` option prepares configuration only.

## Recovery and private custody

`decapod cloud status` inspects saved state offline. A saved ready session still needs a current service decision. Use `decapod cloud login` to recheck. Follow the reported instructions for an expired handoff or uncertain exchange. When a fresh sign-in is required, run `decapod cloud login --restart`. Never replay a one-time exchange.

Keep credentials in private machine storage. Linked worktrees share the main checkout's session for the selected origin and repository. Separate clones need their own sign-in.

## Cloud task boundary

Git keeps the reviewed project rules and proof. ABAXI Studio coordinates shared tasks and events. If a creation response is lost, follow [Resuming cloud todo creation](cloud-todo-recovery.md) with the original operation identity. Signing in again does not replay a task change.

## Identity and service-owned authority

The service checks repository permissions for each operation. A successful read cannot authorize a claim or completion. Treat `action_required` as an unresolved account step and `repository_denied` as an explicit denial. Neither outcome permits work to proceed under that account.

## Implementation and evidence boundaries

A local session check, a successful connection and an authorized task read answer different questions. See [Supabase consumer validation](supabase-validation.md) for the evidence required in each environment.

## Local SQLite maintenance

For local projects, use `decapod data db verify` to check the database. Back up to an approved location with `decapod data db backup --destination PATH` before recovery. Use `decapod data db recover --preserve-original-at PATH` with a separate path in the database directory to retain the original. A cloud failure never switches the project to SQLite.
