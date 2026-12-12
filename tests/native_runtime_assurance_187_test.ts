// Source-backed verification for Issue #187: native runtime, reference-host,
// Study F, and physical storage / logical state / authoritative readback reconciliation.
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('native_runtime_assurance_187_failed: ' + msg);
};

Deno.test('#187 Homepage reconciles standalone CLI, released Rust API, reference-host status, and host boundaries', async () => {
  const [home, css] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
  ]);

  // Preserve Darkmatter nav entry, local install path, and Local vs Darkmatter separation
  assert(home.includes('href="https://decapodlabs.ai/darkmatter/">Darkmatter</a>'), 'Darkmatter nav entry preserved');
  assert(home.includes('cargo binstall decapod &amp;&amp; decapod init'), 'existing local install path preserved');
  assert(home.includes('id="cloud"') && home.includes('Decapod Local') && home.includes('<h3>Darkmatter</h3>'), 'Local vs Darkmatter separation preserved');

  const arch = home.match(/<section\b[^>]*\bid="architecture"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(arch, 'index.html has #architecture section');

  for (const required of [
    'Supported today · v0.183.0',
    'Released API · qualification partial',
    'LibraryRpcRequest',
    'execute_library_rpc',
    'evaluate_prompt_library',
    'Pincher v0.3.1',
    'decapod = &quot;=0.180.4&quot;'.replaceAll('&quot;', '"'),
    'DecapodLabs/decapod/issues/2235',
    'DecapodLabs/decapod/issues/2214',
    'Native linkage alone is not proof of authority',
    'no upstream third-party agent vendor ships native embedding',
    '/decapod.html#native-runtime-matrix',
    '/decapod.html#security-assurance',
    'The host remains the execution driver and security boundary',
    'Neither instruction files nor in-process library linkage establish universal mandatory interception',
  ]) {
    assert(arch!.includes(required), `index.html#architecture missing required reconciliation text: ${required}`);
  }

  // Unique IDs check on index.html
  const homeIds = [...home.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert(new Set(homeIds).size === homeIds.length, 'duplicate ID in index.html');

  // CSS defines accessible status pills and readback pre block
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
});

Deno.test('#187 Decapod page publishes source-backed native runtime matrix, Study F boundaries, and storage/readback separation', async () => {
  const product = await Deno.readTextFile('decapod.html');

  // Unique IDs check on decapod.html
  const ids = [...product.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert(new Set(ids).size === ids.length, 'duplicate ID in decapod.html');

  const matrix = product.match(/<div\b[^>]*\bid="native-runtime-matrix"[^>]*>[\s\S]*?<div\b[^>]*\bid="storage-and-readback"/)?.[0];
  assert(matrix, 'decapod.html contains #native-runtime-matrix before #storage-and-readback');

  // All 4 qualification statuses must be present and explicit
  for (const badge of [
    'assurance-verified">verified<',
    'assurance-partial">partial<',
    'assurance-blocked">blocked<',
    'assurance-unsupported">unsupported<',
  ]) {
    assert(matrix!.includes(badge), `#native-runtime-matrix missing status badge: ${badge}`);
  }

  // Required versions, trackers, tests, and non-equivalences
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

  // Study F honesty in Research section
  assert(
    product.includes('DecapodLabs/accountable-agentic-execution/issues/20') &&
      product.includes('remains hypothesis/protocol until real matched runs exist'),
    'decapod.html #accountable-agentic-execution must keep Study F explicitly hypothesis/protocol',
  );

  // Negative controls: no private backend name or universal enforcement / vendor adoption claims
  assert(!/\bpropodus\b/i.test(matrix! + storage!), 'marketing assurance copy must not disclose private backend repo names');
  assert(!/universal mandatory interception is guaranteed/i.test(product), 'must not claim universal mandatory interception');
});

Deno.test('#187 Cross-surface docs, Trust Contract, proof redirect, and llms.txt remain consistent with v0.183.0', async () => {
  const [trust, proof, llms] = await Promise.all([
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('proof.html'),
    Deno.readTextFile('llms.txt'),
  ]);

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
});
