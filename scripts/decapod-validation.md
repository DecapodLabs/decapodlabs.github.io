# Supabase consumer validation

Select `repo.backend = "local"` for offline use or `"darkmatter"` for hosted tasks. Follow [ABAXI Studio sign-in and task access](decapod-task-access.md) to verify repository access. Project setup needs no database URL or copied credential.

## Package and implementation prerequisites

Use the Rust version and registry dependencies in the [release manifest](https://github.com/DecapodLabs/decapod/blob/master/Cargo.toml). Run the [dependency policy tests](https://github.com/DecapodLabs/decapod/blob/master/tests/release_dependency_policy.rs) against the candidate lockfile. If a dependency is unavailable, report the missing prerequisite and preserve the release checks.

## Proof ownership

The client must demonstrate sign-in, session recovery, secret redaction and an authorized repository task read. The service owns account readiness and repository authorization. Verify both allowed and denied operations. Record the exact candidate and environment for each result.

## Ownership and permissions

Git retains repository plans, specifications and proof. Shared tasks and their events use the configured backend. The service resolves identity and grants for each request. Supplying a repository name cannot confer permission.

## Separate evidence profiles

Report local client tests, native service checks and hosted account acceptance separately. Explicit client tests cover only the endpoint they exercise. If a managed CLI fixture is unavailable, report the hosted check as unavailable. A preflight refusal cannot establish a successful hosted run.

## Protected fixture contract

Use an isolated test account and disposable repository approved for the profile. Keep credentials and connection strings out of Git, logs and test output. Check that access outside the assigned scope is denied. Stop when required fixture inputs are missing.

<div aria-hidden="true"><span id="postgresql-and-supavisor-connection-modes"></span></div>

## PostgreSQL and Pooled Connection Boundaries

Record whether a check used a direct connection or a pool. Check session-dependent behavior on the connection mode that the application actually uses. Report any untested mode explicitly.

### Hosted vs. Local Disposable Verification Boundary

A disposable PostgreSQL instance can demonstrate database behavior under local conditions. Hosted acceptance requires a separate run through the intended service with an authorized account, a successful task read and a denied access case.
