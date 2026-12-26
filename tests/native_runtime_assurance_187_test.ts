// Source-backed verification for Issue #187, reconciled with the Obsidian & Gallery Paper
// redesign in Issue #246:
// - Retired design choice: legacy `#cloud` comparison/pricing section and its `<h3>Darkmatter</h3>`
//   heading on index.html (intentionally removed in facb1a0 and guarded by scripts/check-site.ts).
// - Retained promises & current destinations: Darkmatter navigation entry, local install path
//   (#quickstart), free-local vs paid-team-sharing separation (hero console footer and #architecture
//   LOCAL AND TEAM ACCESS), standalone CLI v0.183.0 vs released embedded Rust API disclosures,
//   host execution/credential/enforcement boundaries, assurance CSS primitives, decapod.html
//   #native-runtime-matrix and #storage-and-readback, and cross-surface v0.183.0 consistency.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('native_runtime_assurance_187_failed: ' + msg);
};

function assertThrows(fn: () => void, expectedSubstring: string, label: string) {
  let threw = false;
  let message = '';
  try {
    fn();
  } catch (err) {
    threw = true;
    message = err instanceof Error ? err.message : String(err);
  }
  assert(threw, `${label}: expected failure but verifier passed`);
  assert(
    message.includes(expectedSubstring),
    `${label}: expected error containing "${expectedSubstring}", got "${message}"`,
  );
}

const PUBLIC_DECAPOD_REPOS = new Set([
  'decapod',
  'pincher',
  'accountable-agentic-execution',
  'decapodlabs.github.io',
]);

function verifyHomepageNavInstallAndIds(home: string) {
  const header = home.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];
  assert(header, 'index.html has <header> navigation');
  assert(
    header!.includes('href="/#pricing">Pricing</a>') &&
      header!.includes('href="https://decapodlabs.ai/darkmatter/"'),
    'Pricing and Darkmatter navigation entries preserved in <header>',
  );
  const install = home.match(/<div\b[^>]*\bid="quickstart"[^>]*>[\s\S]*?<code\b[^>]*id="installCommand"[^>]*>([^<]+)<\/code>/);
  assert(install?.[1] === 'brew install decapodlabs/tap/darkmatter &amp;&amp; darkmatter',
    'Darkmatter Homebrew primary local install path preserved under #quickstart');
  assert(home.includes('id="installHomebrew"') && home.includes('id="installMemoria"'),
    'Independent Decapod and Memoria local install methods preserved under #quickstart');
  const homeIds = [...home.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert(new Set(homeIds).size === homeIds.length, 'duplicate ID in index.html');
}

function verifyHomepageLocalVsTeamSeparation(home: string) {
  // Retired #cloud pricing/comparison section must remain absent.
  assert(!/id="cloud"|href="\/?#cloud"/.test(home), 'retired #cloud anchor must remain absent from index.html');

  // Current Local-free vs Paid-team-sharing separation in hero console footer.
  assert(
    home.includes('Use Darkmatter and agent-operated Decapod <strong>free locally</strong> with multiple agents.') &&
      home.includes('Paid team access lets people and their agents share the same repository record.'),
    'hero console footer preserves free-local vs paid-team separation',
  );

  // Current Local-free vs Paid-team-sharing separation in #architecture LOCAL AND TEAM ACCESS.
  const arch = home.match(/<section\b[^>]*\bid="architecture"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(arch, 'index.html has #architecture section');
  for (const required of [
    'LOCAL AND TEAM ACCESS',
    'Free local use.',
    'brew install decapodlabs/tap/darkmatter &amp;&amp; darkmatter',
    'brew install DecapodLabs/tap/decapod',
    'Unlimited local repositories and multiple agents offline with no account or signup.',
    'Darkmatter Pro for shared team custody.',
    'href="/#pricing">Darkmatter Pro</a>',
  ]) {
    assert(arch!.includes(required), `index.html#architecture missing local/team separation text: ${required}`);
  }
}

function verifyAssuranceRuntimeDisclosures(assurance: string, home: string) {
  assert(home.includes('href="/assurance/"'), 'index.html links to /assurance/ for release scope and qualification details');
  assert(!home.includes('partial native qualification'), 'index.html moves detailed native qualification caveats to /assurance/');
  assert(!home.includes('openai/codex/issues/65305'), 'index.html moves Codex RFC #65305 to /assurance/');
  assert(!assurance.includes('Supported today · v0.196.1'), 'assurance/index.html must not carry stale hardcoded v0.196.1 badge');
  for (const required of [
    'Supported today · Standalone CLI &amp; RPC',
    'Released API · qualification partial',
    'LibraryRpcRequest',
    'execute_library_rpc',
    'evaluate_prompt_library',
    'Pincher v0.3.1',
    'decapod = "=0.180.4"',
    'DecapodLabs/decapod/issues/2235',
    'DecapodLabs/decapod/issues/2214',
    'Native linkage alone is not proof of authority',
    'no upstream third-party agent vendor ships native embedding',
    'DecapodLabs/decapod/discussions/1556',
    'DecapodLabs/decapod/discussions/2205',
    'openai/codex/issues/65305',
    '/decapod.html#native-runtime-matrix',
  ]) {
    assert(assurance.includes(required), `assurance/index.html missing native runtime disclosure: ${required}`);
  }
}

function verifyAssuranceHostAndEnforcementBoundaries(assurance: string, home: string) {
  assert(home.includes('Neither instruction files nor library linkage alone establish universal mandatory interception'), 'index.html retains material enforcement limitation adjacent to architecture claims');
  for (const required of [
    'HOST EXECUTION, CREDENTIALS &amp; ENFORCEMENT',
    'The host controls execution and access. The kernel cannot grant privileges the host denies.',
    'No model-provider OAuth tokens:',
    'Local governance runs offline with zero signup and requires no model-provider API keys or OAuth tokens.',
    '/trust/index.html',
    'Neither instruction files nor in-process library linkage establish universal mandatory interception',
    'oci_confined',
    'host_mediated',
    '/decapod.html#security-assurance',
  ]) {
    assert(assurance.includes(required), `assurance/index.html missing host/enforcement boundary disclosure: ${required}`);
  }
}

function verifyAssuranceCssPrimitives(css: string) {
  for (const selector of [
    '.assurance-status',
    '.assurance-verified',
    '.assurance-partial',
    '.assurance-blocked',
    '.assurance-unsupported',
    '.decapod-readback-pre',
  ]) {
    assert(css.includes(selector), `styles.css missing required selector: ${selector}`);
  }
}

function verifyDecapodNativeRuntimeMatrix(product: string) {
  const ids = [...product.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert(new Set(ids).size === ids.length, 'duplicate ID in decapod.html');

  const matrix = product.match(/<div\b[^>]*\bid="native-runtime-matrix"[^>]*>[\s\S]*?<div\b[^>]*\bid="storage-and-readback"/)?.[0];
  assert(matrix, 'decapod.html contains #native-runtime-matrix before #storage-and-readback');

  for (const badge of [
    'assurance-verified">verified<',
    'assurance-partial">partial<',
    'assurance-blocked">blocked<',
    'assurance-unsupported">unsupported<',
  ]) {
    assert(matrix!.includes(badge), `#native-runtime-matrix missing status badge: ${badge}`);
  }

  for (const required of [
    'decapod v0.183.0',
    'trust_egress_gate.rs',
    'native_proof_execution.rs',
    'security_guarantee_assurance_1964.rs',
    'LibraryRpcRequest',
    'execute_library_rpc',
    'evaluate_prompt_library',
    'discover_project_library',
    'DecapodLabs/decapod/issues/2232',
    'DecapodLabs/decapod/issues/2236',
    'DecapodLabs/decapod/pull/2234',
    'DecapodLabs/decapod/issues/2214',
    'DecapodLabs/decapod/issues/2235',
    'DecapodLabs/decapod/issues/2121',
    'DecapodLabs/decapod/issues/2145',
    'DecapodLabs/decapod/issues/875',
    'DecapodLabs/decapod/issues/880',
    'DecapodLabs/decapod/issues/2277',
    'DecapodLabs/decapod/issues/2239',
    'DecapodLabs/pincher/releases/tag/v0.3.1',
    'DecapodLabs/pincher/issues/12',
    'DecapodLabs/pincher/issues/14',
    'DecapodLabs/accountable-agentic-execution/issues/20',
    'DecapodLabs/accountable-agentic-execution/issues/22',
    'VALIDATE_WORKER_UNSUPPORTED_PROFILE',
    'Transport microbenchmarks measure transport overhead only',
    'Scoped retrieval byte reduction is not model token savings',
    'Hypothesis/protocol only until observed matched runs exist',
  ]) {
    assert(matrix!.includes(required), `#native-runtime-matrix missing required item: ${required}`);
  }

  // Study F honesty in Research section
  assert(
    product.includes('DecapodLabs/accountable-agentic-execution/issues/20') &&
      product.includes('remains hypothesis/protocol until real matched runs exist'),
    'decapod.html #accountable-agentic-execution must keep Study F explicitly hypothesis/protocol',
  );

  // Every DecapodLabs/<repo> reference inside #native-runtime-matrix must stay within public allowlisted repos.
  for (const match of matrix!.matchAll(/\bDecapodLabs\/([a-zA-Z0-9._-]+)/g)) {
    const repo = match[1].toLowerCase();
    assert(
      PUBLIC_DECAPOD_REPOS.has(repo),
      `#native-runtime-matrix must only reference allowlisted public DecapodLabs repositories, found: ${match[1]}`,
    );
  }

  assert(!/universal mandatory interception is guaranteed/i.test(product), 'must not claim universal mandatory interception');
}

function verifyDecapodStorageAndReadback(product: string) {
  const storage = product.match(/<div\b[^>]*\bid="storage-and-readback"[^>]*>[\s\S]*?<div\b[^>]*\bid="assurance"/)?.[0];
  assert(storage, 'decapod.html contains #storage-and-readback before #assurance');

  for (const required of [
    '01 · Physical storage',
    '02 · Logical engineering-state contract',
    '03 · Authoritative kernel judgments',
    '04 · Supported Intent · Custody · Trajectory · Proof readback',
    '.decapod/data/decapod.db',
    'docs/datastore-v2/logical_contract_v1.json',
    'The 36-table historical inventory is provisional and release-pinned',
    'local_runtime_catalog_verified_remote_postgres_catalog_pending',
    'no new graph database, event store, or fifth invariant',
    'read_only: true',
    'authoritative: false',
    'a view of evidence is never evidence of current applicability',
    'decapod observe timeline --format json',
    'decapod observe validation-plan --format json',
    'decapod action matrix --format json',
    '"history_intact": true',
    '"overall_readiness": "not_proven"',
    '"individual_check_pass_implies_readiness": false',
    'evidence/pi-1758-20261117-01/controls.json',
    'STALE_ACCEPTED_BASE',
    'WORKUNIT_PROOF_STALE',
  ]) {
    assert(storage!.includes(required), `#storage-and-readback missing required item: ${required}`);
  }

  for (const match of storage!.matchAll(/\bDecapodLabs\/([a-zA-Z0-9._-]+)/g)) {
    const repo = match[1].toLowerCase();
    assert(
      PUBLIC_DECAPOD_REPOS.has(repo),
      `#storage-and-readback must only reference allowlisted public DecapodLabs repositories, found: ${match[1]}`,
    );
  }
}

function verifyCrossSurfaceAssuranceConsistency(trust: string, proof: string, llms: string) {
  assert(
    trust.includes('DecapodLabs/decapod/blob/v0.183.0/docs/trust-and-egress-inventory.md') &&
      trust.includes('DecapodLabs/decapod/blob/v0.183.0/docs/security-assurance-matrix.md'),
    'trust/index.html links v0.183.0 trust and security docs',
  );
  assert(proof.includes('v0.183.0 causal execution and native-runtime assurance matrices'), 'proof.html reflects v0.183.0 matrices');

  for (const required of [
    'decapod v0.183.0',
    'Pincher (`v0.3.1`',
    'Decapod #2235',
    'logical_contract_v1.json',
    '36-table inventory is provisional',
    'read_only: true',
    'authoritative: false',
    'accountable-agentic-execution#20',
    'transport microbenchmarks are transport-only',
    'scoped retrieval byte reduction is not model token savings',
    'https://decapodlabs.ai/decapod.html#native-runtime-matrix',
    'DecapodLabs/decapod/blob/v0.183.0/docs/security-assurance-matrix.md',
    'DecapodLabs/decapod/blob/v0.183.0/docs/trust-and-egress-inventory.md',
  ]) {
    assert(llms.includes(required), `llms.txt missing reconciled entry: ${required}`);
  }
}

Deno.test('#187 Homepage preserves Darkmatter navigation, local install path, and unique element IDs', async () => {
  const home = await Deno.readTextFile('index.html');
  verifyHomepageNavInstallAndIds(home);
});

Deno.test('#187 Homepage separates free local use from paid team sharing without retired #cloud markup', async () => {
  const home = await Deno.readTextFile('index.html');
  verifyHomepageLocalVsTeamSeparation(home);
});

Deno.test('#187 / #267 Assurance page discloses standalone CLI, released Rust API, reference-host limits, and matrix link while homepage keeps material qualification', async () => {
  const [home, assurance] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('assurance/index.html'),
  ]);
  verifyAssuranceRuntimeDisclosures(assurance, home);
});

Deno.test('#187 / #267 Assurance page discloses host execution boundary, credential separation, and enforcement limits', async () => {
  const [home, assurance] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('assurance/index.html'),
  ]);
  verifyAssuranceHostAndEnforcementBoundaries(assurance, home);
});

Deno.test('#187 Stylesheet preserves accessible assurance status pills and readback pre styling', async () => {
  const css = await Deno.readTextFile('styles.css');
  verifyAssuranceCssPrimitives(css);
});

Deno.test('#187 Decapod page publishes source-backed native runtime matrix, Study F honesty, and public-repo link boundary', async () => {
  const product = await Deno.readTextFile('decapod.html');
  verifyDecapodNativeRuntimeMatrix(product);
});

Deno.test('#187 Decapod page separates physical storage, logical contract, authoritative judgments, and read-only readback', async () => {
  const product = await Deno.readTextFile('decapod.html');
  verifyDecapodStorageAndReadback(product);
});

Deno.test('#187 Cross-surface docs, Trust Contract, proof redirect, and llms.txt remain consistent with v0.183.0', async () => {
  const [trust, proof, llms] = await Promise.all([
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('proof.html'),
    Deno.readTextFile('llms.txt'),
  ]);
  verifyCrossSurfaceAssuranceConsistency(trust, proof, llms);
});

Deno.test('#187 Negative controls fail cleanly when required destinations, disclosures, or boundaries are removed', async () => {
  const [home, assurance, product] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('assurance/index.html'),
    Deno.readTextFile('decapod.html'),
  ]);

  // Removing Pricing nav destination fails cleanly.
  assertThrows(
    () => verifyHomepageNavInstallAndIds(home.replace('href="/#pricing">Pricing</a>', '')),
    'Pricing and Darkmatter navigation entries preserved',
    'removed Pricing nav link',
  );

  // Re-introducing retired #cloud section fails cleanly.
  assertThrows(
    () => verifyHomepageLocalVsTeamSeparation(home + '<section id="cloud"></section>'),
    'retired #cloud anchor must remain absent',
    'reintroduced #cloud anchor',
  );

  // Removing qualification matrix link fails cleanly.
  assertThrows(
    () => verifyAssuranceRuntimeDisclosures(assurance.replace('/decapod.html#native-runtime-matrix', '/removed'), home),
    '/decapod.html#native-runtime-matrix',
    'removed #native-runtime-matrix link',
  );

  // Removing host execution boundary disclosure fails cleanly.
  assertThrows(
    () =>
      verifyAssuranceHostAndEnforcementBoundaries(
        assurance.replace('The host controls execution and access. The kernel cannot grant privileges the host denies.', ''),
        home,
      ),
    'The host controls execution and access.',
    'removed host execution boundary disclosure',
  );

  // Removing security assurance destination fails cleanly.
  assertThrows(
    () => verifyAssuranceHostAndEnforcementBoundaries(assurance.replace('/decapod.html#security-assurance', '/removed'), home),
    '/decapod.html#security-assurance',
    'removed #security-assurance link',
  );

  // Injecting a non-allowlisted private repository reference in decapod.html fails cleanly.
  assertThrows(
    () =>
      verifyDecapodNativeRuntimeMatrix(
        product.replace(
          'DecapodLabs/decapod/issues/2235',
          'DecapodLabs/decapod/issues/2235 DecapodLabs/internal-private-backend/issues/1',
        ),
      ),
    'allowlisted public DecapodLabs repositories',
    'injected non-allowlisted repo reference',
  );
});
