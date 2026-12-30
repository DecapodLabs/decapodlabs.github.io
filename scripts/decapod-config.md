# Configuration Reference

Commit project policy in `.decapod/config.toml`. Keep account credentials outside the repository.

## The [init] Section

These settings control what `decapod init` maintains.

| Key | Type | Default | Purpose |
| --- | --- | --- | --- |
| `specs` | bool | `true` | Scaffold living specs under `.decapod/managed/specs/`. |
| `diagram_style` | enum | `"ascii"` | Use `"ascii"` or `"mermaid"` for architecture diagrams. |
| `entrypoints` | list | Built-in list | Select agent instructions such as `AGENTS.md` and `CLAUDE.md`. |

## The [repo] Section

| Key | Type | Default | Purpose |
| --- | --- | --- | --- |
| `product_name` | string | Unset | Give the canonical product name. |
| `product_summary` | string | Unset | Describe what the product does. |
| `architecture_direction` | string | Unset | Describe the intended architecture. |
| `product_type` | string | Unset | Classify the product, such as a CLI, library or service. |
| `done_criteria` | string | Unset | Define completion requirements for all work. |
| `primary_languages` | list | `[]` | List the main programming languages. |
| `detected_surfaces` | list | `[]` | Record detected interfaces such as Cargo or npm. |
| `external_tracker` | bool | `false` | Require external issue references. |
| `container_workspaces` | bool | `true` | Use container isolation for worktrees. |
| `backend` | enum | `"local"` | Select Decapod Local or `"darkmatter"` for shared tasks. The compatibility value `"cloud"` also selects Darkmatter. |

Local SQLite works offline without an account. For shared tasks, Decapod derives repository identity from the GitHub origin. See [Darkmatter sign-in and task access](decapod-task-access.md).

## Schema Versioning

Set `schema_version` at the root, before any TOML section. Preserve the version supported by your installed release.

```toml
schema_version = "1.0.0"

[repo]
backend = "local"
```

## Exceptional RBAC operations

The service checks repository grants for privileged actions. Accepting a reviewed historical gap with `decapod todo journal checkpoint` requires `todo.journal.repair`. Other gaps still block recovery.

Run `decapod validate` to collect proof. An exception requires `validate.bypass` and a reason. A bypass produces an audit event with `proof_ready=false` and `publication_ready=false`. Publication still requires passing evidence.

## Laya post-proof readiness

The default `[laya]` mode is `"disabled"`. Enabled modes assess current deterministic proof using the reviewed `model_manifest_digest`. Advisory mode records the result and preserves proof if assessment is unavailable. Required mode also needs an affirmative assessment for readiness.
