# ABAXI Studio Pro: Procurement & Technical Evaluation Brief

- **Product:** ABAXI Studio Pro by Decapod Labs (built on the Decapod local-first governance kernel and Memoria Git-backed memory)
- **Contracting Entity:** Decapod Labs (`https://decapodlabs.ai`)
- **Trust & Privacy Contract Version:** `1.0.2` (Effective `2026-12-03`)
- **Canonical Web Reference:** `https://decapodlabs.ai/trust/#procurement`
- **Account-Free Budget Estimator:** `https://decapodlabs.ai/pricing/`
- **Live Sanitized Service Readiness:** `https://decapodlabs.ai/status/`
- **Direct Contact & Architecture Review:** `https://decapodlabs.ai/contact/`

> **Scope & Truthfulness Notice:** This brief summarizes published self-serve commercial terms, technical architecture, data boundaries, declared subprocessors, and operational posture for ABAXI Studio Pro. Decapod Labs does **not** claim third-party certifications (SOC 2, ISO 27001, HIPAA, FedRAMP) or contractual uptime SLAs on self-serve plans. Custom contracts, tax forms, security questionnaires, and dedicated commitments are explicitly marked below as requiring enterprise review, founder decision, and written agreement.

---

## 1. Contracting Entity & Contact Channels

- **Contracting Entity:** Decapod Labs (`https://decapodlabs.ai`). Formal legal registration documents, W-9 / tax documentation, vendor onboarding forms, and executed order forms are provided on request during enterprise review.
- **Procurement, Architecture & Rollout Review:** Schedule a 30-minute walkthrough or initiate enterprise review via `https://decapodlabs.ai/contact/`.
- **Guided First-Repository Setup:** Free guided setup is included for your first ABAXI Studio Pro shared repository (`https://decapodlabs.ai/contact/#guided-setup`).
- **Private Security & Privacy Disclosures:** `https://github.com/DecapodLabs/decapod/security/advisories/new`
- **Public Engineering Questions & Issue Tracking:** `https://github.com/DecapodLabs/decapod/discussions` and `https://github.com/DecapodLabs/decapod/issues`
- **Account-Free Budget Modeling:** `https://decapodlabs.ai/pricing/` (no account creation and no GitHub/GitLab authorization required).

---

## 2. Commercial Terms, Pricing & Billing Mechanics

### Published Catalog Rates (USD, Before Applicable Tax)

| Offering / Seat Role | Monthly Rate | Annual Rate (8% Savings) | Scope & Boundary |
| --- | --- | --- | --- |
| **ABAXI Studio Local (Free Local / OSS)** | `$0` forever | `$0` forever | Unlimited local repositories, offline-capable (`--read-only`, `--air-gap`, TUI), MIT / Apache-2.0 open-source kernel components, no signup required |
| **ABAXI Studio Pro: Contributor** | `$50/mo` | `$552/yr` | Per person, per enrolled repository (`human x repository`); minimum 1 Contributor per enrolled repository |
| **ABAXI Studio Pro: Observer / Operator** | `$20/mo` | `$220.80/yr` | Per person, per enrolled repository (`human x repository`); read-only organizational visibility |
| **Coding Agents & Developer Machines** | `$0` | `$0` | Zero per-agent fees and zero per-device fees across Codex, Claude Code, Cursor, Antigravity, Pi, and other compatible agents |
| **Guided First-Repository Setup** | `$0` (included) | `$0` (included) | Opt-in hands-on setup for your first ABAXI Studio Pro shared repository (`https://decapodlabs.ai/contact/#guided-setup`) |

### Purchasing, Renewal, Cancellation & Payment Rules

- **Billing Unit:** `human x repository` (billed per assigned person on each explicitly enrolled repository). Unenrolled repositories remain free and local.
- **Authoritative Quote:** The public estimator at `https://decapodlabs.ai/pricing/` is provided for account-free internal budgeting. The authenticated server-side quote presented at Stripe checkout is authoritative.
- **Paid Overages OFF by Default:** Paid overages default to **OFF** (`$0` automatic overage spend). Enabling overage metering requires explicit billing-admin consent and a finite spending cap (Trust Invariant 04).
- **Billing Cadences:** Self-serve billing is available on monthly or annual (8% savings) cycles. Self-serve 24-month commitments are **not offered** and are disabled.
- **Cancellation & Renewal:** Self-serve subscriptions auto-renew monthly or annually until canceled in ABAXI Studio Billing. Cancellation stops renewal at the end of the current paid billing period.
- **Invoices & Payment Methods:** Self-serve checkout, payment methods, receipts, and invoices are handled through Stripe. Purchase orders (POs), net payment terms, and custom order forms or Master Services Agreements (MSAs) require enterprise review and written agreement.
- **Supported Jurisdictions:** Available in Stripe-supported jurisdictions subject to applicable export control and sanctions laws. Custom tax handling, regional invoicing, or regional data residency requires enterprise review and written agreement.

---

## 3. Separation of Duties: Role & Permission Boundaries

ABAXI Studio separates commercial purchasing authority from engineering repository administration so procurement, finance, and engineering teams never require excessive privileges.

| Role | Primary Responsibilities | Explicit Permission Boundary |
| --- | --- | --- |
| **CTO / Technical Evaluator** | Reviews architecture, trust disclosures, and team budgets via `https://decapodlabs.ai/pricing/` | Requires zero account creation and zero GitHub/GitLab repository authorization |
| **Procurement / Finance / Billing Admin** | Manages subscriptions, invoices, payment methods, and seat capacity in ABAXI Studio Billing | Needs **zero GitHub repository admin privileges**; billing authority grants no source-code write access |
| **GitHub Repository Admin** | Verifies repository ownership and explicitly enrolls selected repositories into shared custody | Repository admin status does **not** automatically grant organization financial or billing authority |
| **Organization Admin** | Manages organization settings, member roles, and governance policy in the console | Console and billing management requires **no unnecessary paid Contributor seats** |
| **Contributor (`$50/mo` or `$552/yr`)** | Claims shared tasks, records decisions, and submits commit-bound proof on enrolled repositories | Scoped strictly to enrolled repositories; minimum 1 Contributor per enrolled repository |
| **Observer / Operator (`$20/mo` or `$220.80/yr`)** | Read-only organizational visibility into shared repository work, decisions, and evidence | Cannot claim tasks, mutate governance state, or acquire billing authority |

---

## 4. Data Handling, Portability, Retention & Declared Subprocessors

### Source Code & Credential Boundaries

- **Source Code Stays Local:** ABAXI Studio Pro does **not** upload your source code tree. Hosted storage holds repository-scoped governance records, tasks, decisions, trajectories, and proof metadata for explicitly enrolled repositories.
- **Model Keys Never Stored:** Coding agent model credentials stay on your host machine. Your chosen model provider sees only the context you permit under your own external boundary.
- **Local & Hosted Portability:** A Git clone includes committed specifications and `.decapod/governance.json`. Preserve separate local state stores and backups. A clone excludes hosted history and does not transfer account access. Ask about export availability or request deletion at `https://decapodlabs.ai/contact/`.
- **Retention & Deletion:** Sensitive payloads can be redacted and garbage-collected without falsifying immutable structural audit digests (Trust Invariant 03: explicit lifecycle separation). Custom retention schedules, contractual deletion certificates, and Data Processing Addenda (DPAs) require enterprise review and written agreement.

### Declared Hosting & Infrastructure Subprocessors

Every outbound destination is documented in `/trust/#egress-table` and enforced by automated CI egress tests:

1. **Cloudflare (`https://api.decapodlabs.ai` & edge static delivery):** Stateless Cloudflare Worker API gateway forwarding requests to the primary Supabase backend. Binds **zero Worker KV, D1, R2, or Cache API persistence**, logs zero request bodies, JWTs, DPoP keys, or webhook secrets, strips caller proxy-spoofing headers (`X-Forwarded-Host`, `Forwarded`), signs bounded HMAC-SHA256 route attestation headers for DPoP URI verification, enforces `redirect: manual`, executes no database queries, and fails closed (`404`/`503`) on unknown or traversal paths. Cloudflare may emit standard browser Network Error Logging (`NEL`) headers for transport diagnostics, separate from analytics and API logs.
2. **Supabase (Hosted Auth, Tenant-RLS PostgreSQL & Edge Functions):** Primary hosted datastore and API backend enforcing tenant-scoped PostgreSQL Row-Level Security (RLS) and RFC 9449 DPoP replay protection for enrolled repositories.
3. **Stripe (`https://api.stripe.com`):** Processes self-serve billing checkout, customer portal, invoicing, and explicitly opted-in bounded overage metering using restricted mode-bound keys and a merchant/product firewall.
4. **GitHub (`https://github.com`, `https://api.github.com`) & Optional GitLab (`https://gitlab.com`):** User-authorized OAuth PKCE identity and repository permission verification. GitLab is disabled by default unless enabled on the server. Provider OAuth tokens are used once in memory and never persisted; HTTPS and no-redirect are enforced.

### Zero Covert Collection & Telemetry Boundary

- **Zero Third-Party Analytics or Tracking:** Zero analytics SDKs, zero ad networks, zero tracking pixels, and zero browser fingerprinting across `decapodlabs.ai`, documentation, Decapod Local CLI, Dactyl, Clack, and ABAXI Studio. This guarantee covers signup and account settings in ABAXI Studio.
- **Delivery discrepancy.** Cloudflare still inserts its Web Analytics script on the Clack website (`/clack` and `/clack/*`) despite the website guarantee. See [website hosting details](https://decapodlabs.ai/trust/#website-privacy).
- **Local CLI Default:** Decapod Local CLI has no background daemon, no heartbeat, no crash reporter, and no default usage telemetry.
- **Embedded Media Disclosure:** The homepage serves video directly and account pages embed no video player. The film gallery uses YouTube's privacy-enhanced player (`youtube-nocookie.com`). When a frame loads, the browser contacts YouTube for playback, captions and fullscreen controls.

---

## 5. Security Architecture, Operational Status & Incident Response

### Implemented Security Controls & Permanent Trust Invariants (`v1.0.2`)

- **Transport & Authentication:** HTTPS-only transport, verified JWTs, RFC 9449 DPoP device-bound keys with replay protection, and AAL2 MFA step-up for sensitive changes.
- **Authorization & Isolation:** Fail-closed boundaries with tenant-scoped PostgreSQL RLS, strict origin-bound credential isolation (provider tokens bound to origin, billing keys pinned to Stripe, no routine admin DB keys), and identity sovereignty (GitHub, Google, and GitLab accounts never auto-merge without live confirmation).
- **Immediate Self-Service Revocation:** Revoking a device key, active session, or repository grant takes immediate effect in ABAXI Studio or via CLI; refresh-token reuse revokes the session family.
- **Integrity & Verification:** SHA-256 release checksums, signed commits, AES-256-GCM verified backups, operational log scrubbing (credentials, tokens, emails, and DSNs scrubbed before logging), and automated fail-closed egress CI gates.
- **Change-Control Guarantee:** Removing or weakening any of the nine permanent trust invariants on `https://decapodlabs.ai/trust/` requires an explicit contract version increment and changelog entry; updates never silently broaden collection.

### Operational Status, Support & Incident Response

- **Live Sanitized Readiness:** Inspect live public probes (`/healthz`, `/readyz`, `/config`) at `https://decapodlabs.ai/status/` or directly from any terminal:
  ```bash
  curl -fsS https://api.decapodlabs.ai/functions/v1/decapod-onboarding/readyz
  ```
- **Honest Status Classification:** Distinguishes *Operational*, *Degraded*, *Service Disruption*, *Observation Stale*, and *Status Unavailable* with zero fabricated uptime percentages. Unreachable probes never report healthy.
- **Offline Local Independence:** Decapod Local and ABAXI Studio Local operate offline on your own machine independently of hosted cloud availability.
- **Incident Response:** Report private security or privacy concerns via `https://github.com/DecapodLabs/decapod/security/advisories/new`. Token or egress anomalies trigger immediate key rotation, fail-closed fencing, and commit-bound verification.
- **Supporting Technical References:**
  - Trust & Egress Inventory (`Decapod v0.183.0`): `https://github.com/DecapodLabs/decapod/blob/v0.183.0/docs/trust-and-egress-inventory.md`
  - Security Assurance Matrix (`Decapod v0.183.0`): `https://github.com/DecapodLabs/decapod/blob/v0.183.0/docs/security-assurance-matrix.md`
  - Website Egress Inventory: `https://github.com/DecapodLabs/decapodlabs.github.io/blob/main/docs/website-egress-inventory.md`
  - Assurance & Release Scope: `https://decapodlabs.ai/assurance/`
  - Recorded Benchmarks & Evaluations: `https://decapodlabs.ai/research/benchmarks/`

---

## 6. Requires Enterprise Review / Founder Decision / Written Agreement

The following items are **not** included in standard self-serve ABAXI Studio Pro plans and explicitly require enterprise review, founder decision, and a mutually executed written agreement before commitment. Initiate review at `https://decapodlabs.ai/contact/`:

| Topic | Current Self-Serve Posture | Enterprise Review Path |
| --- | --- | --- |
| **Legal Registration & Tax Forms (W-9 / Vendor Onboarding)** | Not published as a self-serve download | Provided on request during enterprise review |
| **Custom Legal Agreements (MSA, Order Forms, DPA)** | Standard self-serve Stripe checkout terms only | Subject to enterprise review, founder approval, and written agreement |
| **Purchase Orders & Net Payment Terms** | Stripe self-serve checkout and invoicing only | POs and Net 30/60 terms require written enterprise agreement |
| **Custom Retention, Deletion Certification & Data Residency** | Standard hosted lifecycle and export/deletion requests | Custom retention windows, regional residency, or dedicated tenancy require enterprise review and written agreement |
| **Compliance Attestations (SOC 2, ISO 27001, HIPAA, FedRAMP)** | **Not claimed** on self-serve plans | Custom security questionnaires and formal attestation timelines require enterprise review |
| **Contractual Uptime SLAs & Custom Support Tiers** | No contractual uptime SLA on self-serve plans; free guided first-repo setup included | Contractual uptime SLAs and dedicated support/response tiers require written enterprise agreement |
