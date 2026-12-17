// All object routes are relative to the authorized repository. Keep this reader
// local to a single selected revision and cancel its signal on session changes.
// Private document contents stay in authorized browser memory and are never copied
// into hosted projections, telemetry, or persistent storage.
const MAX_ROWS = 8192;
const MAX_TREES = 24;
const MAX_BYTES = 256 * 1024;
const MAX_TEXT = 240;
const gitId = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validPath = (path) =>
  typeof path === 'string' && path.length > 0 && path.length <= 512 &&
  !/[\\\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(path) &&
  path.split('/').every((part) => part && part !== '..' && part !== '.');

function kindOf(path) {
  if (path === '.decapod/governance.json') return 'governance';
  if (path.endsWith('/.manifest.json')) return 'manifest';
  if (/\.md$/i.test(path)) return 'document';
  if (/\.json(l)?$/i.test(path)) return 'record';
  if (/\.toml$/i.test(path)) return 'configuration';
  return 'other';
}

class EvidenceError extends Error {}
function reject(reason) {
  throw new EvidenceError(reason);
}

function isOversizeError(error) {
  const code = String(error?.code || error?.message || '').toLowerCase();
  return code === 'size' || code === 'response_too_large';
}

function mapTransportReason(error) {
  const code = String(error?.code || error?.message || '').toLowerCase();
  if (code === 'rate' || code === 'rate_limited') return 'rate_limited';
  if (code === 'session' || code === 'auth_expired') return 'auth_expired';
  if (code === 'session_expired') return 'session_expired';
  if (code === 'access' || code === 'access_denied') return 'access_denied';
  if (code === 'transient' || code === 'provider_unavailable') return 'provider_unavailable';
  if (code === 'size' || code === 'response_too_large') return 'response_too_large';
  if (code === 'not_found') return 'not_found';
  if (code === 'empty') return 'empty_repository';
  if (code === 'identity') return 'identity_mismatch';
  return 'read_failed';
}

function clip(value, max = MAX_TEXT) {
  if (typeof value !== 'string') return '';
  const clean = value.replace(/[\p{Cc}]+/gu, ' ').trim();
  return clean.length > max ? clean.slice(0, max - 1) + '\u2026' : clean;
}

function stringList(raw, { maxItems = 40, maxLen = MAX_TEXT, pathsOnly = false } = {}) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const val = pathsOnly ? item.trim().replace(/^\.\//, '') : clip(item, maxLen);
    if (!val || (pathsOnly && !validPath(val)) || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
    if (out.length >= maxItems) break;
  }
  return out;
}

// Match Decapod identifiers and a closed vocabulary for structural-only inspect().
const TASK_ID =
  /^(?:todo|code|feat|bugs|test|docs|cicd|fend|bend|perf|refa|secu|arch|ops|task)_01[0-9a-hjkmnp-tv-z]{14}(?:[0-9a-hjkmnp-tv-z]{10})?$/i;
const RUN_ID = /^(?:branch|run|trajectory)_01[0-9a-hjkmnp-tv-z]{24}$/i;
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const CHECKS = new Set([
  'deno', 'go', 'go-test', 'go-vet', 'cargo', 'rustfmt', 'clippy', 'npm', 'node',
  'build', 'portal', 'test', 'lint', 'format', 'postgres', 'edge', 'browser',
  'browser-baseline', 'contribution-binding', 'diff-regression', 'selected-tree',
  'publication-bundle-currency', 'decapod-validate', 'validation', 'unit', 'integration',
]);
const HEADINGS = [
  'Intent', 'Architecture', 'Interfaces', 'Validation', 'Security', 'Operations',
  'Semantics', 'Governance', 'Scope', 'Evidence', 'Constraints', 'Acceptance criteria',
  'Risks', 'Decapod',
];
const TABLES = [
  'context', 'custody', 'governance', 'init', 'proof', 'proof.commands',
  'proof.repository_contract', 'proof.required_profile', 'repo', 'tracker',
  'security', 'workspace',
];
const SECTIONS = [
  'plan', 'trajectory', 'intents', 'claims', 'checkpoints', 'proofs', 'checks',
  'tasks', 'custody', 'events', 'baseline', 'change', 'sections', 'files', 'tiers',
  'policy', 'records', 'rules', 'attestations', 'specs', 'requirements',
];

const SHA256_HEX = /^[0-9a-f]{64}$/;
const CLAIM_STATUSES = new Set([
  'supported',
  'verified',
  'pending',
  'open',
  'refuted',
  'rejected',
  'disputed',
  'withdrawn',
  'unverified',
  'partial',
]);
const SPEC_NAMES = new Set([
  'README.md',
  'INTENT.md',
  'ARCHITECTURE.md',
  'INTERFACES.md',
  'VALIDATION.md',
  'SEMANTICS.md',
  'OPERATIONS.md',
  'SECURITY.md',
]);
const REVIEW_STATUSES = new Set(['approved', 'reviewed', 'pending', 'rejected', 'stale', 'current']);

function safeRepoFileRefs(list, max = 100) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const p = typeof raw === 'string'
      ? raw.trim()
      : (object(raw) && typeof raw.path === 'string' ? raw.path.trim() : '');
    if (!p || p.length > 256 || !validPath(p) || p.startsWith('/')) continue;
    if (seen.has(p)) continue;
    seen.add(p);
    out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

function collectTaskIds(ids, task) {
  const list = new Set();
  for (const id of [task, ...(Array.isArray(ids) ? ids : [])]) {
    if (typeof id === 'string' && TASK_ID.test(id)) list.add(id);
    if (list.size === 5) break;
  }
  return [...list];
}

function taskIds(add, ids, task) {
  const list = collectTaskIds(ids, task);
  if (list.length) add('Task IDs', list.join(', '));
}

// Structural-only parser for inspect(path): zero free-form content leaves this path,
// and an unchanged governance blob carried forward from a parent commit
// never receives fresh execution or architecture credit.
function describe(entry, text, context = {}) {
  const facts = [];
  const add = (label, value) => facts.push({ label, value: String(value) });
  const inheritanceStatus = context.inheritanceStatus || 'unknown';
  const inheritedFromParent = inheritanceStatus === 'inherited_from_parent'
    ? true
    : (inheritanceStatus === 'changed_in_commit' ? false : null);
  const baseCitation = {
    commitSha: context.commitSha || null,
    parentShas: Array.isArray(context.parentShas) ? [...context.parentShas] : [],
    treeSha: context.treeSha || null,
    path: entry.path,
    blobSha: entry.sha,
    kind: entry.kind,
    schema: null,
    inherited_from_parent: inheritedFromParent,
    inheritance_status: inheritanceStatus,
    parent_blob_sha: gitId(context.parentBlobSha) ? context.parentBlobSha : null,
    fresh_execution_credit: false,
    fresh_architecture_credit: false,
  };
  if (inheritedFromParent === true) {
    add('Revision freshness', 'inherited_from_parent');
  }

  const lines = text.split(/\r?\n/);
  if (entry.kind === 'document' || entry.kind === 'configuration') {
    const markdown = entry.kind === 'document';
    const seen = new Set();
    let release = null;
    let fingerprint = null;
    for (const line of lines) {
      const match = markdown ? /^#{1,6}\s+(.+?)\s*$/.exec(line) : /^\s*\[{1,2}([\w.-]+)\]{1,2}\s*$/.exec(line);
      if (match) seen.add(match[1].toLowerCase());
      if (markdown) {
        const relMatch = /^<!--\s*decapod-release:\s*(\d{1,4}\.\d{1,4}\.\d{1,4})\s*-->$/.exec(line.trim());
        if (relMatch && VERSION.test(relMatch[1])) release = relMatch[1];
        const fpMatch = /^<!--\s*decapod-fingerprint:\s*([0-9a-f]{64})\s*-->$/.exec(line.trim());
        if (fpMatch && SHA256_HEX.test(fpMatch[1])) fingerprint = fpMatch[1];
      }
    }
    const names = (markdown ? HEADINGS : TABLES).filter((key) => seen.has(key.toLowerCase()));
    if (names.length) add(markdown ? 'Recognized headings' : 'Recognized tables', names.join(', '));
    const lineCount = lines.length - Number(!lines.at(-1));
    const sectionCount = lines.filter((line) => entry.kind === 'document' ? /^#{1,6} /.test(line) : /^\s*\[[^\]]+\]/.test(line)).length;
    add('Lines', lineCount);
    add(entry.kind === 'document' ? 'Heading lines' : 'Section headers', sectionCount);
    return {
      status: 'observed',
      facts,
      citation: {
        ...baseCitation,
        schema: markdown ? 'decapod.spec_document.v1' : 'decapod.config_toml.v1',
        recognized_sections: names,
        line_count: lineCount,
        section_count: sectionCount,
        ...(release ? { decapod_release: release } : {}),
        ...(fingerprint ? { decapod_fingerprint: fingerprint } : {}),
      },
    };
  }
  if (/\.jsonl$/i.test(entry.path)) {
    const rows = lines.filter((line) => line.trim());
    if (!rows.every((line) => object(JSON.parse(line)))) reject('invalid_document');
    add('Object records', rows.length);
    return {
      status: 'observed',
      facts,
      citation: { ...baseCitation, schema: 'decapod.jsonl.v1', record_count: rows.length },
    };
  }
  const doc = JSON.parse(text);
  if (!object(doc)) reject('invalid_document');
  const version = doc.schema_version;
  const unsupported = { status: 'unsupported', reason: 'unknown_schema', facts: [], citation: baseCitation };
  if (entry.kind === 'manifest') {
    if (!['1.0.0', '1.1.0'].includes(version)) return unsupported;
    if (!Array.isArray(doc.files)) reject('invalid_document');
    add('Manifest schema', version);
    add('Manifest entries', doc.files.length);
    if (Array.isArray(doc.entrypoints)) add('Entrypoints', doc.entrypoints.length);
    const release = typeof doc.decapod_release === 'string' && VERSION.test(doc.decapod_release)
      ? doc.decapod_release
      : null;
    if (release) add('Release', release);
    return {
      status: 'observed',
      facts,
      citation: {
        ...baseCitation,
        schema: version,
        manifest_entries: doc.files.length,
        entrypoints: Array.isArray(doc.entrypoints) ? doc.entrypoints.length : 0,
        decapod_release: release,
      },
    };
  }
  const governance = entry.kind === 'governance';
  if (governance && version !== '1.0.0') return unsupported;
  const plan = governance ? doc.sections?.plan : /\/plan\.json$/i.test(entry.path) ? doc : null;
  const trajectory = governance ? doc.sections?.trajectory : /\/trajectory\.json$/i.test(entry.path) ? doc : null;
  if (!governance && !plan && !trajectory) {
    const sections = SECTIONS.filter((key) => Object.hasOwn(doc, key));
    if (typeof version === 'string' && VERSION.test(version)) add('Record schema', version);
    if (sections.length) add('Recognized fields', sections.join(', '));
    const foundTasks = collectTaskIds(doc.todo_ids, doc.task_id);
    if (foundTasks.length) add('Task IDs', foundTasks.join(', '));
    return facts.length
      ? {
          status: 'observed',
          facts,
          citation: {
            ...baseCitation,
            schema: typeof version === 'string' && VERSION.test(version) ? version : null,
            recognized_fields: sections,
            task_ids: foundTasks,
          },
        }
      : unsupported;
  }
  if (!governance && !['1.0.0', '1.1.0'].includes(version)) return unsupported;
  const foundTaskIds = collectTaskIds(plan?.todo_ids, trajectory?.task_id);
  if (foundTaskIds.length) add('Task IDs', foundTaskIds.join(', '));
  let partial = false;
  let baseCommit = null;
  const claimsByStatus = {};
  let claimsTotal = 0;
  let checkpointsTotal = 0;
  const checkpointCommits = [];
  let specReviewsTotal = 0;
  const specReviewEntries = [];

  if (governance) {
    add('Governance schema', version);
    if (gitId(doc.change?.base_commit)) {
      baseCommit = doc.change.base_commit;
      add('Recorded base', baseCommit);
    }
    if (object(doc.claims)) {
      const claimValues = Object.values(doc.claims);
      claimsTotal = claimValues.length;
      add('Claims', claimsTotal);
      for (const claim of claimValues) {
        const st = object(claim) && typeof claim.status === 'string' ? claim.status.trim().toLowerCase() : '';
        const bucket = CLAIM_STATUSES.has(st) ? st : 'unknown';
        claimsByStatus[bucket] = (claimsByStatus[bucket] || 0) + 1;
      }
    } else partial = true;
    if (Array.isArray(doc.checkpoints)) {
      checkpointsTotal = doc.checkpoints.length;
      add('Checkpoints', checkpointsTotal);
      for (const cp of doc.checkpoints) {
        if (object(cp) && gitId(cp.commit_sha) && checkpointCommits.length < 32) {
          checkpointCommits.push(cp.commit_sha);
        }
      }
    } else partial = true;
    if (object(doc.intents)) add('Intent records', Object.keys(doc.intents).length);
    const rawSpecReviews = object(doc.spec_reviews)
      ? Object.entries(doc.spec_reviews)
      : (object(plan?.spec_reviews) ? Object.entries(plan.spec_reviews) : []);
    for (const [rawSpecKey, rawReview] of rawSpecReviews) {
      const baseName = String(rawSpecKey || '').split('/').at(-1) || '';
      if (!SPEC_NAMES.has(baseName)) continue;
      specReviewsTotal += 1;
      const revStatus = object(rawReview) && typeof rawReview.status === 'string'
        ? rawReview.status.trim().toLowerCase()
        : '';
      specReviewEntries.push({
        spec: baseName,
        status: REVIEW_STATUSES.has(revStatus) ? revStatus : 'unknown',
      });
    }
    if (specReviewsTotal > 0) add('Spec reviews', specReviewsTotal);
    if (!object(plan) || !object(trajectory)) partial = true;
  }

  let planState = null;
  if (plan) {
    if (['DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETE', 'COMPLETED', 'BLOCKED', 'REJECTED'].includes(plan.state)) {
      planState = plan.state;
      add('Plan state', plan.state);
    } else partial = true;
    if (Array.isArray(plan.todo_ids)) add('Task references', plan.todo_ids.length);
  }

  let runId = null;
  let checksSummary = null;
  let modifiedFiles = [];
  let inspectedFiles = [];
  if (trajectory) {
    if (typeof trajectory.run_id === 'string' && RUN_ID.test(trajectory.run_id)) {
      runId = trajectory.run_id;
      add('Run ID', runId);
    }
    if (Array.isArray(trajectory.checks)) {
      const passed = trajectory.checks.filter((check) => check?.status === 'passed').length;
      const failed = trajectory.checks.filter((check) => check?.status === 'failed').length;
      const other = trajectory.checks.length - passed - failed;
      add('Recorded checks', trajectory.checks.length);
      add('Passed checks', passed);
      add('Failed checks', failed);
      add('Other or unknown outcomes', other);
      let shown = 0;
      const recognized = [];
      for (const check of trajectory.checks) {
        if (
          !CHECKS.has(check?.name) ||
          !['passed', 'failed', 'skipped', 'partial', 'unavailable'].includes(check.status)
        ) continue;
        recognized.push({ name: check.name, status: check.status });
        if (shown < 6) {
          add('Recorded check ' + (++shown), check.name + ' · ' + check.status);
        }
      }
      checksSummary = {
        total: trajectory.checks.length,
        passed,
        failed,
        other,
        recognized,
      };
    } else partial = true;
    if (Array.isArray(trajectory.custody?.events)) add('Custody events', trajectory.custody.events.length);
    if (Array.isArray(trajectory.modified_files)) {
      modifiedFiles = safeRepoFileRefs(trajectory.modified_files);
      add('Modified file references', trajectory.modified_files.length);
    }
    if (Array.isArray(trajectory.inspected_files)) {
      inspectedFiles = safeRepoFileRefs(trajectory.inspected_files);
      add('Inspected file references', trajectory.inspected_files.length);
    }
  }

  const citation = {
    ...baseCitation,
    schema: version,
    base_commit: baseCommit,
    plan_state: planState,
    task_ids: foundTaskIds,
    run_id: runId,
    modified_files: modifiedFiles,
    inspected_files: inspectedFiles,
    claims: { total: claimsTotal, by_status: claimsByStatus },
    checkpoints: { total: checkpointsTotal, commit_shas: checkpointCommits },
    checks: checksSummary,
    spec_reviews: { total: specReviewsTotal, entries: specReviewEntries },
  };
  return partial
    ? { status: 'partial', reason: 'incomplete_document', facts, citation }
    : { status: 'observed', facts, citation };
}

function classifyCheckCoverage(check) {
  const scope = clip(
    check?.input_scope || check?.scope || check?.target || check?.subject || '',
    160,
  );
  const kindRaw = String(check?.coverage_kind || check?.input_coverage || '').toLowerCase();
  if (kindRaw === 'batch' || kindRaw === 'set' || /\b(?:batch|suite|set|all|shard)\b/i.test(scope)) {
    return { coverage_kind: 'batch', input_scope: scope || 'batch' };
  }
  if (kindRaw === 'individual' || (scope && validPath(scope))) {
    return { coverage_kind: 'individual', input_scope: scope };
  }
  if (scope || check?.input_hash || check?.input_digest) {
    return { coverage_kind: scope ? 'individual' : 'unknown', input_scope: scope };
  }
  return { coverage_kind: 'unknown', input_scope: '' };
}

function parseGovernanceDocument(doc, entry, legacySupplement = {}) {
  const version = typeof doc?.schema_version === 'string' ? doc.schema_version : '';
  const isCanonical = entry.path === '.decapod/governance.json';
  if (isCanonical && version !== '1.0.0') {
    return { status: 'unsupported', reason: 'unknown_schema', schema_version: version };
  }
  const cite = (locator) => ({
    source_path: entry.path,
    blob_sha: entry.sha,
    locator,
    schema_version: version || 'unknown',
  });
  const plan = isCanonical
    ? (object(doc.sections?.plan) ? doc.sections.plan : legacySupplement.plan)
    : legacySupplement.plan;
  const trajectory = isCanonical
    ? (object(doc.sections?.trajectory) ? doc.sections.trajectory : legacySupplement.trajectory)
    : legacySupplement.trajectory;
  const rawClaims = isCanonical
    ? (object(doc.claims) ? doc.claims : (object(doc.sections?.claims) ? doc.sections.claims : legacySupplement.claims))
    : legacySupplement.claims;
  const rawCheckpoints = isCanonical
    ? (Array.isArray(doc.checkpoints) ? doc.checkpoints : legacySupplement.checkpoints)
    : legacySupplement.checkpoints;

  const intentId = clip(
    trajectory?.intent_id || plan?.intent_id ||
      (object(doc.intents) ? Object.keys(doc.intents)[0] : '') || '',
    120,
  );
  const intentObj = intentId && object(doc.intents?.[intentId]) ? doc.intents[intentId] : null;
  const originalIntent = clip(
    trajectory?.original_intent || intentObj?.original_intent || plan?.intent || plan?.title || '',
    320,
  );
  const derivedIntent = clip(
    trajectory?.derived_intent || intentObj?.derived_intent || plan?.summary || '',
    320,
  );

  const planState = ['DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETE', 'COMPLETED', 'BLOCKED', 'REJECTED']
    .includes(plan?.state)
    ? plan.state
    : 'UNKNOWN';

  const boundaries = stringList(
    [
      ...(Array.isArray(plan?.boundaries) ? plan.boundaries : []),
      ...(Array.isArray(trajectory?.boundaries) ? trajectory.boundaries : []),
    ],
    { maxItems: 24 },
  );

  const rawScopes = [];
  for (const src of [plan?.scope, plan?.repo_scope, trajectory?.repo_scope, trajectory?.scope]) {
    if (typeof src === 'string') {
      for (const piece of src.split(',')) {
        const trimmed = piece.trim();
        if (trimmed && trimmed !== 'root') rawScopes.push(trimmed);
      }
    } else if (Array.isArray(src)) {
      for (const piece of src) {
        if (typeof piece !== 'string') continue;
        for (const sub of piece.split(',')) {
          const trimmed = sub.trim();
          if (trimmed && trimmed !== 'root') rawScopes.push(trimmed);
        }
      }
    }
  }
  const declaredScope = [...new Set(rawScopes.map((s) => clip(s, 180)).filter(Boolean))].slice(0, 40);

  const todoIds = [];
  const seenTodos = new Set();
  for (const id of [
    trajectory?.task_id,
    ...(Array.isArray(plan?.todo_ids) ? plan.todo_ids : []),
    ...(Array.isArray(doc.todo_ids) ? doc.todo_ids : []),
  ]) {
    if (typeof id === 'string' && id.trim() && !seenTodos.has(id.trim())) {
      seenTodos.add(id.trim());
      todoIds.push(clip(id.trim(), 96));
      if (todoIds.length >= 24) break;
    }
  }

  const modifiedFiles = stringList(trajectory?.modified_files, { maxItems: 120, pathsOnly: true });
  const inspectedFiles = stringList(trajectory?.inspected_files, { maxItems: 120, pathsOnly: true });
  const modifiedSet = new Set(modifiedFiles);
  const inspectedOnlyFiles = inspectedFiles.filter((p) => !modifiedSet.has(p));

  const specReviews = [];
  if (Array.isArray(plan?.spec_reviews)) {
    for (let i = 0; i < plan.spec_reviews.length && specReviews.length < 32; i++) {
      const rev = plan.spec_reviews[i];
      if (!object(rev)) continue;
      const specPath = typeof rev.path === 'string' ? rev.path.trim().replace(/^\.\//, '') : '';
      if (!validPath(specPath)) continue;
      specReviews.push({
        path: specPath,
        disposition: clip(String(rev.disposition || 'unknown'), 48),
        reason: clip(String(rev.reason || ''), 280),
        reviewed_code_fingerprint: clip(String(rev.reviewed_code_fingerprint || ''), 80),
        reviewed_diff_fingerprint: clip(String(rev.reviewed_diff_fingerprint || ''), 80),
        spec_material_hash: clip(String(rev.spec_material_hash || ''), 80),
        citation: cite(`#/sections/plan/spec_reviews/${i}`),
      });
    }
  }

  const claims = [];
  if (object(rawClaims)) {
    for (const [id, item] of Object.entries(rawClaims)) {
      if (!object(item) || claims.length >= 40) continue;
      claims.push({
        id: clip(id, 96),
        statement: clip(String(item.statement || ''), 300),
        falsifier: clip(String(item.falsifier || ''), 260),
        status: clip(String(item.status || 'open'), 40),
        proof_refs: stringList(item.proof_refs, { maxItems: 12 }),
        citation: cite(`#/claims/${id}`),
      });
    }
  } else if (Array.isArray(rawClaims)) {
    for (let i = 0; i < rawClaims.length && claims.length < 40; i++) {
      const item = rawClaims[i];
      if (!object(item)) continue;
      const id = clip(String(item.id || `claim_${i}`), 96);
      claims.push({
        id,
        statement: clip(String(item.statement || ''), 300),
        falsifier: clip(String(item.falsifier || ''), 260),
        status: clip(String(item.status || 'open'), 40),
        proof_refs: stringList(item.proof_refs, { maxItems: 12 }),
        citation: cite(`#/claims/${i}`),
      });
    }
  }

  const checkpoints = [];
  if (Array.isArray(rawCheckpoints)) {
    for (let i = 0; i < rawCheckpoints.length && checkpoints.length < 40; i++) {
      const cp = rawCheckpoints[i];
      if (!object(cp)) continue;
      checkpoints.push({
        id: clip(String(cp.id || `checkpoint_${i}`), 96),
        summary: clip(String(cp.summary || ''), 280),
        commit_sha: gitId(cp.commit_sha) ? cp.commit_sha : (gitId(cp.head_sha) ? cp.head_sha : ''),
        proof_refs: stringList(cp.proof_refs, { maxItems: 12 }),
        citation: cite(`#/checkpoints/${i}`),
      });
    }
  }

  // Preserve every recorded check entry without collapsing failed siblings or repeated hashes.
  const checks = [];
  if (Array.isArray(trajectory?.checks)) {
    for (let i = 0; i < trajectory.checks.length && checks.length < 64; i++) {
      const ck = trajectory.checks[i];
      if (!object(ck)) continue;
      const cov = classifyCheckCoverage(ck);
      checks.push({
        index: i,
        name: clip(String(ck.name || ck.id || `check_${i}`), 96),
        status: clip(String(ck.status || 'unknown').toLowerCase(), 32),
        run_id: clip(String(ck.run_id || trajectory?.run_id || ''), 96),
        input_scope: cov.input_scope,
        coverage_kind: cov.coverage_kind,
        input_hash: clip(String(ck.input_hash || ck.input_digest || ''), 80),
        output_hash: clip(String(ck.output_hash || ck.output_digest || ''), 80),
        proof_refs: stringList(ck.proof_refs, { maxItems: 8 }),
        provenance: 'recorded_in_git',
        citation: cite(`#/sections/trajectory/checks/${i}`),
      });
    }
  }

  const custodyEvents = [];
  if (Array.isArray(trajectory?.custody?.events)) {
    for (let i = 0; i < trajectory.custody.events.length && custodyEvents.length < 48; i++) {
      const ev = trajectory.custody.events[i];
      if (!object(ev)) continue;
      custodyEvents.push({
        kind: clip(String(ev.kind || ev.event_type || 'event'), 64),
        actor: clip(String(ev.actor || ev.agent_id || ''), 80),
        task_id: clip(String(ev.task_id || trajectory?.task_id || ''), 80),
        decision_id: clip(String(ev.decision_id || ''), 80),
        ts: clip(String(ev.ts || ev.timestamp || ''), 48),
        provenance: 'recorded_in_git',
        citation: cite(`#/sections/trajectory/custody/events/${i}`),
      });
    }
  }

  const partial = !object(plan) || !object(trajectory);
  return {
    status: partial ? 'partial' : 'observed',
    reason: partial ? 'incomplete_document' : null,
    schema_version: version || 'unknown',
    governance_path: entry.path,
    governance_blob_sha: entry.sha,
    recorded_base: gitId(doc.change?.base_commit) ? doc.change.base_commit : '',
    intent: {
      id: intentId,
      original_intent: originalIntent,
      derived_intent: derivedIntent,
      citation: cite('#/sections/trajectory/original_intent'),
    },
    plan: {
      state: planState,
      boundaries,
      scope: declaredScope,
      todo_ids: todoIds,
      citation: cite('#/sections/plan'),
    },
    trajectory: {
      run_id: clip(String(trajectory?.run_id || ''), 96),
      task_id: clip(String(trajectory?.task_id || ''), 96),
      modified_files: modifiedFiles,
      inspected_files: inspectedFiles,
      inspected_only_files: inspectedOnlyFiles,
      unresolved_assumptions: stringList(trajectory?.unresolved_assumptions, { maxItems: 16 }),
      shortcut_risk_signals: stringList(trajectory?.shortcut_risk_signals, { maxItems: 16 }),
      checks,
      custody_events: custodyEvents,
      citation: cite('#/sections/trajectory'),
    },
    spec_reviews: specReviews,
    claims,
    checkpoints,
  };
}

function stableSig(value) {
  return JSON.stringify(value ?? null);
}

/**
 * Compare tracked `.decapod` context at the selected commit against a specific parent commit.
 * Parent-specific for merge commits; explicitly marks carried-forward unchanged blobs as
 * `inherited` and `stale_for_revision` when code or tree changed.
 * @param {any} current
 * @param {any} parent
 * @param {{ parentSha?: string, observedChangedPaths?: string[] | null }} [options]
 */
export function compareTrackedContext(current, parent, options = {}) {
  const { parentSha = '', observedChangedPaths = null } = options;
  const facets = ['intent', 'boundaries', 'plan_state', 'claims', 'checkpoints', 'spec_reviews', 'modified_files'];
  /** @type {Record<string, string>} */
  const changes = {
    intent: 'unknown',
    boundaries: 'unknown',
    plan_state: 'unknown',
    claims: 'unknown',
    checkpoints: 'unknown',
    spec_reviews: 'unknown',
    modified_files: 'unknown',
  };
  if (!current || current.status === 'unavailable' || current.status === 'unsupported') {
    for (const f of facets) changes[f] = 'unknown';
    return {
      parent_sha: parentSha || '',
      carried_forward_unchanged: false,
      applicability: 'unknown',
      applicability_reason: current?.reason || 'Tracked context unavailable for selected revision.',
      facets: changes,
    };
  }
  const curHasGov = Boolean(current.governance_blob_sha);
  if (!parentSha) {
    for (const f of facets) changes[f] = curHasGov ? 'first_observed' : 'unknown';
    return {
      parent_sha: '',
      carried_forward_unchanged: false,
      applicability: curHasGov ? 'applicable_recorded' : 'missing_complete',
      applicability_reason: curHasGov
        ? 'Root revision: tracked governance first observed here (recorded text, not verified execution).'
        : 'No tracked .decapod governance document at root revision.',
      facets: changes,
    };
  }
  if (!parent || parent.status === 'unavailable' || parent.status === 'unsupported' || parent.status === 'partial') {
    for (const f of facets) changes[f] = 'unknown';
    return {
      parent_sha: parentSha,
      carried_forward_unchanged: false,
      applicability: curHasGov ? 'unknown' : 'missing_complete',
      applicability_reason: 'Parent tracked context is unavailable or incomplete; inheritance cannot be determined.',
      facets: changes,
    };
  }
  const parHasGov = Boolean(parent.governance_blob_sha);
  if (!curHasGov && !parHasGov) {
    for (const f of facets) changes[f] = 'unknown';
    return {
      parent_sha: parentSha,
      carried_forward_unchanged: false,
      applicability: 'missing_complete',
      applicability_reason: 'No tracked .decapod governance document in selected commit or parent.',
      facets: changes,
    };
  }
  if (!curHasGov && parHasGov) {
    for (const f of facets) changes[f] = 'deleted';
    return {
      parent_sha: parentSha,
      carried_forward_unchanged: false,
      applicability: 'deleted',
      applicability_reason: `Tracked governance document removed relative to parent ${parentSha.slice(0, 8)}.`,
      facets: changes,
    };
  }
  if (curHasGov && !parHasGov) {
    for (const f of facets) changes[f] = 'first_observed';
    return {
      parent_sha: parentSha,
      carried_forward_unchanged: false,
      applicability: 'applicable_recorded',
      applicability_reason: `Tracked governance first introduced relative to parent ${parentSha.slice(0, 8)} (recorded text, not independent proof).`,
      facets: changes,
    };
  }

  const sameBlob = current.governance_blob_sha === parent.governance_blob_sha &&
    current.governance_path === parent.governance_path;
  const nonDecapodChanged = Array.isArray(observedChangedPaths)
    ? observedChangedPaths.some((p) => typeof p === 'string' && !p.startsWith('.decapod/'))
    : (Boolean(current.treeSha && parent.treeSha && current.treeSha !== parent.treeSha));

  if (sameBlob) {
    for (const f of facets) changes[f] = 'inherited';
    return {
      parent_sha: parentSha,
      carried_forward_unchanged: true,
      applicability: nonDecapodChanged ? 'stale_for_revision' : 'inherited',
      applicability_reason: nonDecapodChanged
        ? `Governance blob ${current.governance_blob_sha.slice(0, 8)} carried forward unchanged from parent ${parentSha.slice(0, 8)} while repository files changed; earlier checks and reviews cannot automatically verify this commit.`
        : `Governance blob ${current.governance_blob_sha.slice(0, 8)} carried forward unchanged from parent ${parentSha.slice(0, 8)}.`,
      facets: changes,
    };
  }

  const extractors = {
    intent: (c) => [c.intent?.id, c.intent?.original_intent, c.intent?.derived_intent],
    boundaries: (c) => c.plan?.boundaries || [],
    plan_state: (c) => c.plan?.state || '',
    claims: (c) => (c.claims || []).map((x) => [x.id, x.statement, x.falsifier, x.status, x.proof_refs]),
    checkpoints: (c) => (c.checkpoints || []).map((x) => [x.id, x.summary, x.commit_sha]),
    spec_reviews: (c) => (c.spec_reviews || []).map((x) => [
      x.path, x.disposition, x.reason, x.reviewed_code_fingerprint, x.reviewed_diff_fingerprint, x.spec_material_hash,
    ]),
    modified_files: (c) => c.trajectory?.modified_files || [],
  };
  for (const f of facets) {
    const a = extractors[f](current);
    const b = extractors[f](parent);
    const aEmpty = Array.isArray(a) ? a.every((v) => !v || (Array.isArray(v) && !v.length)) : !a;
    const bEmpty = Array.isArray(b) ? b.every((v) => !v || (Array.isArray(v) && !v.length)) : !b;
    if (aEmpty && bEmpty) changes[f] = 'unknown';
    else if (aEmpty && !bEmpty) changes[f] = 'deleted';
    else if (!aEmpty && bEmpty) changes[f] = 'first_observed';
    else changes[f] = stableSig(a) === stableSig(b) ? 'inherited' : 'changed';
  }
  return {
    parent_sha: parentSha,
    carried_forward_unchanged: false,
    applicability: 'applicable_recorded',
    applicability_reason: `Tracked governance updated relative to parent ${parentSha.slice(0, 8)} (recorded in Git; verification requires independent bound evidence).`,
    facets: changes,
  };
}

/**
 * Resolve recorded modified/inspected paths, declared scope, observed Git changes,
 * and spec reviews strictly against the selected repository and tree without inflating
 * static import counts or cycle analysis.
 * @param {any} context
 * @param {{ repoKey?: string, treeSha?: string, observedChangedPaths?: string[], componentFilesById?: Map<string, string[]> | null }} [options]
 */
export function resolveTrackedAssociations(context, options = {}) {
  const { repoKey = '', treeSha = '', observedChangedPaths = [], componentFilesById = null } = options;
  const modified = context?.trajectory?.modified_files || [];
  const inspectedOnly = context?.trajectory?.inspected_only_files || [];
  const declaredScope = context?.plan?.scope || [];
  const observedChanges = stringList(observedChangedPaths, { maxItems: 200, pathsOnly: true });
  const hasModel = componentFilesById && typeof componentFilesById.entries === 'function' && componentFilesById.size > 0;

  const pathToComps = new Map();
  if (hasModel) {
    for (const [compId, files] of componentFilesById.entries()) {
      for (const fp of files || []) {
        if (typeof fp !== 'string') continue;
        const clean = fp.replace(/^\.\//, '');
        if (!pathToComps.has(clean)) pathToComps.set(clean, new Set());
        pathToComps.get(clean).add(compId);
      }
    }
  }

  const resolveList = (paths) => {
    const matchedComponents = new Set();
    const unresolved = [];
    for (const p of paths) {
      const comps = pathToComps.get(p);
      if (comps && comps.size) {
        for (const c of comps) matchedComponents.add(c);
      } else {
        unresolved.push(p);
      }
    }
    return { components: [...matchedComponents].sort(), unresolved };
  };

  const modifiedRes = resolveList(modified);
  const inspectedRes = resolveList(inspectedOnly);
  const observedRes = resolveList(observedChanges);
  const affectedComponents = [
    ...new Set([...modifiedRes.components, ...observedRes.components]),
  ].sort();

  const modifiedSet = new Set(modified);
  const observedSet = new Set(observedChanges);
  const unrecordedGitChanges = observedChanges.filter((p) => !p.startsWith('.decapod/') && !modifiedSet.has(p));
  const unverifiedRecordedChanges = observedChanges.length
    ? modified.filter((p) => !p.startsWith('.decapod/') && !observedSet.has(p))
    : [];

  return {
    repo_key: repoKey,
    tree_sha: treeSha,
    model_available: Boolean(hasModel),
    declared_scope: declaredScope,
    observed_git_changes: observedChanges,
    recorded_modified: modified,
    inspected_only: inspectedOnly,
    affected_components: affectedComponents,
    inspected_only_components: inspectedRes.components.filter((c) => !affectedComponents.includes(c)),
    unresolved_paths: [
      ...new Set([...modifiedRes.unresolved, ...inspectedRes.unresolved, ...observedRes.unresolved]),
    ],
    unrecorded_git_changes: unrecordedGitChanges,
    unverified_recorded_changes: unverifiedRecordedChanges,
    spec_reviews: (context?.spec_reviews || []).map((sr) => ({
      ...sr,
      affected_components: sr.disposition === 'updated' ? affectedComponents : [],
    })),
    affects_import_counts: false,
    affects_cycle_analysis: false,
  };
}

/**
 * Join tracked Git records with separately authorized database records only on
 * matching repository scope and non-ambiguous identities. Never upgrades recorded
 * Git text to verified authorization or execution.
 * @param {any} tracked
 * @param {any} dbRecords
 * @param {{ repoKey?: string, commitSha?: string, treeSha?: string, comparison?: any }} [options]
 */
export function corroborateTrackedWithDatabase(tracked, dbRecords, options = {}) {
  const { repoKey = '', commitSha = '', treeSha = '', comparison = null } = options;
  const dbAvail = dbRecords && dbRecords.status === 'observed';
  const dbRepoMatch = !dbRecords?.repo_key || !repoKey || dbRecords.repo_key === repoKey;
  const dbTasks = dbAvail && dbRepoMatch && Array.isArray(dbRecords.tasks) ? dbRecords.tasks : [];
  const dbChecks = dbAvail && dbRepoMatch && Array.isArray(dbRecords.checks) ? dbRecords.checks : [];
  const trackedTodos = tracked?.plan?.todo_ids || [];
  const trackedChecks = tracked?.trajectory?.checks || [];
  const stale = comparison?.applicability === 'stale_for_revision';

  const tasksById = new Map();
  const ambiguousTaskIds = new Set();
  for (const t of dbTasks) {
    const id = String(t?.id || t?.task_id || '');
    if (!id) continue;
    if (tasksById.has(id)) ambiguousTaskIds.add(id);
    else tasksById.set(id, t);
  }

  const taskJoins = [];
  const seenTask = new Set();
  for (const id of trackedTodos) {
    seenTask.add(id);
    if (!dbAvail || !dbRepoMatch) {
      taskJoins.push({
        task_id: id,
        relation: stale ? 'inherited_stale' : 'tracked_only',
        reason: !dbRepoMatch ? 'Database scope belongs to another repository.' : 'Recorded in Git; no authorized database match available.',
      });
    } else if (ambiguousTaskIds.has(id)) {
      taskJoins.push({
        task_id: id,
        relation: 'unknown',
        reason: 'Ambiguous task ID in database records; link withheld.',
      });
    } else if (tasksById.has(id)) {
      const dbTask = tasksById.get(id);
      const dbSha = String(dbTask.commit_sha || dbTask.source_rev || '');
      const shaMismatch = Boolean(gitId(dbSha) && gitId(commitSha) && dbSha !== commitSha);
      const treeMismatch = Boolean(gitId(dbTask.tree_sha) && gitId(treeSha) && dbTask.tree_sha !== treeSha);
      if (shaMismatch || treeMismatch) {
        taskJoins.push({
          task_id: id,
          relation: 'contradictory',
          reason: `Database task bound to different revision (${(dbSha || dbTask.tree_sha || '').slice(0, 8)}).`,
          database_record: dbTask,
        });
      } else {
        taskJoins.push({
          task_id: id,
          relation: stale ? 'inherited_stale' : 'corroborated',
          reason: stale
            ? 'Task ID exists in database, but tracked Git governance was carried forward unchanged.'
            : 'Task ID matches authorized database record (authorization still governed separately by database custody).',
          database_record: dbTask,
        });
      }
    } else {
      taskJoins.push({
        task_id: id,
        relation: stale ? 'inherited_stale' : 'tracked_only',
        reason: 'Recorded in Git only; absent from database read.',
      });
    }
  }
  for (const [id, dbTask] of tasksById.entries()) {
    if (seenTask.has(id)) continue;
    taskJoins.push({
      task_id: id,
      relation: 'database_only',
      reason: 'Present in authorized database custody; not referenced in tracked Git governance at this commit.',
      database_record: dbTask,
    });
  }

  const hasTrackedFailed = trackedChecks.some((c) => c.status === 'failed');
  const hasDbFailed = dbChecks.some((c) => String(c?.status || '').toLowerCase() === 'failed');
  const hasTrackedPassed = trackedChecks.some((c) => c.status === 'passed');
  const hasDbPassed = dbChecks.some((c) => String(c?.status || '').toLowerCase() === 'passed');

  let overall = 'unknown';
  if (!tracked || tracked.status === 'unavailable') {
    overall = dbAvail && dbRepoMatch && (dbTasks.length || dbChecks.length) ? 'database_only' : (tracked?.reason || 'unknown');
  } else if (stale) {
    overall = 'inherited_stale';
  } else if ((hasTrackedPassed && hasDbFailed) || (hasTrackedFailed && hasDbPassed) || taskJoins.some((j) => j.relation === 'contradictory')) {
    overall = 'contradictory';
  } else if (dbAvail && dbRepoMatch && taskJoins.some((j) => j.relation === 'corroborated')) {
    overall = 'corroborated';
  } else if (tracked.governance_blob_sha) {
    overall = 'tracked_only';
  } else if (dbAvail && dbRepoMatch && (dbTasks.length || dbChecks.length)) {
    overall = 'database_only';
  }

  return {
    overall,
    tracked_availability: tracked?.status || 'unavailable',
    database_availability: !dbRepoMatch ? 'mismatched_repo' : (dbRecords?.status || 'unavailable'),
    task_joins: taskJoins,
    tracked_checks: trackedChecks,
    database_checks: dbChecks,
    has_failed_sibling: hasTrackedFailed || hasDbFailed,
  };
}

async function decodeBlob(blob, entry) {
  if (
    blob?.sha !== entry.sha || blob.size !== entry.size || blob.encoding !== 'base64' ||
    typeof blob.content !== 'string' || blob.content.length > MAX_BYTES * 2
  ) reject('blob_mismatch');
  const bytes = Uint8Array.from(atob(blob.content), (c) => c.charCodeAt(0));
  if (bytes.length !== entry.size) reject('blob_mismatch');
  // A provider response can echo an expected object ID but carry different bytes.
  const header = new TextEncoder().encode('blob ' + bytes.length + '\0');
  const raw = new Uint8Array(header.length + bytes.length);
  raw.set(header);
  raw.set(bytes, header.length);
  const hash = await crypto.subtle.digest('SHA-1', raw);
  const actual = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  if (actual !== entry.sha) reject('blob_mismatch');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function createGitEvidenceReader(options) {
  const {
    read,
    commitSha,
    treeSha,
    parentShas,
    parentBlobShas,
    repository = '',
    signal,
    getStats = null,
  } = options || {};
  const initialParents = Array.isArray(parentShas) ? parentShas.filter(gitId) : [];
  const scope = {
    commitSha,
    treeSha,
    parentShas: [...initialParents],
    ...(typeof repository === 'string' && repository ? { repository } : {}),
  };
  const selected = new Map();
  const decodedCache = new Map();
  let inventory;
  let contextPromise;
  let localRequests = 0;
  let currentDecapodDirSha = null;
  let parentDecapodLookup;
  const parentTreeCache = new Map();

  const check = () => {
    if (signal?.aborted) throw new DOMException('Selection cancelled', 'AbortError');
  };
  async function get(route) {
    check();
    localRequests++;
    const result = await read(route, { signal });
    check();
    return result;
  }
  async function tree(sha, recursive = false) {
    const data = await get('git/trees/' + sha + (recursive ? '?recursive=1' : ''));
    if (data?.sha !== sha || !Array.isArray(data.tree) || typeof data.truncated !== 'boolean') {
      reject('tree_mismatch');
    }
    return data;
  }
  async function cachedTree(sha) {
    if (parentTreeCache.has(sha)) return await parentTreeCache.get(sha);
    const p = tree(sha, false);
    parentTreeCache.set(sha, p);
    try {
      return await p;
    } catch (error) {
      parentTreeCache.delete(sha);
      throw error;
    }
  }
  async function loadParentDecapodDir() {
    if (parentDecapodLookup !== undefined) return await parentDecapodLookup;
    const firstParent = scope.parentShas[0];
    if (!gitId(firstParent)) return { status: 'root_commit', dirSha: null };
    parentDecapodLookup = (async () => {
      try {
        const parentCommit = await get('git/commits/' + firstParent);
        const parentTreeSha = parentCommit?.sha === firstParent && gitId(parentCommit?.tree?.sha)
          ? parentCommit.tree.sha
          : null;
        if (!parentTreeSha) return { status: 'unknown', dirSha: null };
        const parentRoot = await cachedTree(parentTreeSha);
        if (parentRoot.truncated || parentRoot.tree.length > MAX_ROWS) {
          return { status: 'unknown', dirSha: null };
        }
        const matches = parentRoot.tree.filter((row) => row?.path === '.decapod');
        if (!matches.length) return { status: 'absent', dirSha: null };
        const dir = matches[0];
        if (matches.length !== 1 || dir.type !== 'tree' || dir.mode !== '040000' || !gitId(dir.sha)) {
          return { status: 'unknown', dirSha: null };
        }
        return { status: 'found', dirSha: dir.sha };
      } catch (error) {
        if (error?.name === 'AbortError') throw error;
        return { status: 'unknown', dirSha: null };
      }
    })();
    return await parentDecapodLookup;
  }
  async function resolveParentInheritance(item) {
    if (parentBlobShas) {
      const provided = parentBlobShas instanceof Map
        ? parentBlobShas.get(item.path)
        : (object(parentBlobShas) && Object.hasOwn(parentBlobShas, item.path) ? parentBlobShas[item.path] : undefined);
      if (provided !== undefined) {
        if (gitId(provided)) {
          return {
            inheritanceStatus: provided === item.sha ? 'inherited_from_parent' : 'changed_in_commit',
            parentBlobSha: provided,
          };
        }
        if (provided === null) {
          return { inheritanceStatus: 'changed_in_commit', parentBlobSha: null };
        }
      }
    }
    if (!scope.parentShas.length) {
      return { inheritanceStatus: 'root_commit', parentBlobSha: null };
    }
    const isGovernanceOrSpec = item.kind === 'governance' ||
      (item.kind === 'document' && item.path.startsWith('.decapod/managed/specs/'));
    if (!isGovernanceOrSpec) {
      return { inheritanceStatus: 'unknown', parentBlobSha: null };
    }
    const parentDir = await loadParentDecapodDir();
    if (parentDir.status === 'absent') {
      return { inheritanceStatus: 'changed_in_commit', parentBlobSha: null };
    }
    if (parentDir.status !== 'found' || !gitId(parentDir.dirSha)) {
      return { inheritanceStatus: 'unknown', parentBlobSha: null };
    }
    if (currentDecapodDirSha && parentDir.dirSha === currentDecapodDirSha) {
      return { inheritanceStatus: 'inherited_from_parent', parentBlobSha: item.sha };
    }
    const segments = item.path.split('/').slice(1);
    if (!segments.length || segments.length > 12) {
      return { inheritanceStatus: 'unknown', parentBlobSha: null };
    }
    let curTreeSha = parentDir.dirSha;
    for (let idx = 0; idx < segments.length; idx++) {
      let tData;
      try {
        tData = await cachedTree(curTreeSha);
      } catch (error) {
        if (error?.name === 'AbortError') throw error;
        return { inheritanceStatus: 'unknown', parentBlobSha: null };
      }
      if (tData.truncated || tData.tree.length > MAX_ROWS) {
        return { inheritanceStatus: 'unknown', parentBlobSha: null };
      }
      const seg = segments[idx];
      const match = tData.tree.find((row) => row?.path === seg);
      if (!match) {
        return { inheritanceStatus: 'changed_in_commit', parentBlobSha: null };
      }
      const isLast = idx === segments.length - 1;
      if (isLast) {
        if (match.type === 'blob' && gitId(match.sha)) {
          return {
            inheritanceStatus: match.sha === item.sha ? 'inherited_from_parent' : 'changed_in_commit',
            parentBlobSha: match.sha,
          };
        }
        return { inheritanceStatus: 'changed_in_commit', parentBlobSha: null };
      }
      if (match.type !== 'tree' || match.mode !== '040000' || !gitId(match.sha)) {
        return { inheritanceStatus: 'changed_in_commit', parentBlobSha: null };
      }
      curTreeSha = match.sha;
    }
    return { inheritanceStatus: 'unknown', parentBlobSha: null };
  }
  async function discover() {
    if (!gitId(commitSha) || !gitId(treeSha)) reject('invalid_revision');
    const commit = await get('git/commits/' + commitSha);
    if (commit?.sha !== commitSha || commit.tree?.sha !== treeSha) reject('commit_mismatch');
    if (Array.isArray(commit.parents)) {
      const verifiedParents = commit.parents.map((p) => p?.sha).filter(gitId);
      if (verifiedParents.length || !scope.parentShas.length) {
        scope.parentShas = verifiedParents;
      }
    }
    const root = await tree(treeSha);
    if (root.truncated || root.tree.length > MAX_ROWS) {
      return {
        status: 'partial',
        reason: 'root_incomplete',
        entries: [],
        unseenSubtrees: ['.'],
        coverage: {
          completeness: 'partial',
          unseen_paths_unknown: true,
          fallback_used: false,
          trees_read: 1,
          max_trees: MAX_TREES,
          max_rows: MAX_ROWS,
        },
      };
    }
    const matches = root.tree.filter((row) => row?.path === '.decapod');
    if (!matches.length) {
      return {
        status: 'absent',
        entries: [],
        coverage: {
          completeness: 'complete',
          unseen_paths_unknown: false,
          fallback_used: false,
          trees_read: 1,
          max_trees: MAX_TREES,
          max_rows: MAX_ROWS,
        },
      };
    }
    const dir = matches[0];
    if (matches.length !== 1 || dir.type !== 'tree' || dir.mode !== '040000' || !gitId(dir.sha)) {
      reject('invalid_directory');
    }
    currentDecapodDirSha = dir.sha;
    let recursive = null;
    let fallback = false;
    try {
      recursive = await tree(dir.sha, true);
      fallback = recursive.truncated || recursive.tree.length > MAX_ROWS;
    } catch (error) {
      check();
      if (error?.name === 'AbortError') throw error;
      if (isOversizeError(error)) {
        fallback = true;
      } else {
        throw error;
      }
    }
    const queue = [{ sha: dir.sha, prefix: '.decapod' }];
    const paths = new Map();
    const unseenSubtrees = [];
    let remaining = MAX_ROWS;
    let partial = false;
    let treesRead = 0;
    for (let i = 0; i < queue.length && i < MAX_TREES && remaining > 0; i++) {
      const { sha, prefix } = queue[i];
      let data;
      try {
        data = fallback ? await tree(sha) : recursive;
      } catch (error) {
        check();
        if (error?.name === 'AbortError') throw error;
        if (fallback && i > 0 && isOversizeError(error)) {
          partial = true;
          unseenSubtrees.push(prefix);
          continue;
        }
        throw error;
      }
      treesRead += 1;
      if (data.truncated || data.tree.length > remaining) {
        partial = true;
        unseenSubtrees.push(prefix);
      }
      for (const row of data.tree.slice(0, remaining)) {
        remaining--;
        if (!validPath(row?.path) || (fallback && row.path.includes('/'))) {
          partial = true;
          continue;
        }
        const path = prefix + '/' + row.path;
        if (!validPath(path) || !gitId(row.sha) || paths.has(path)) {
          partial = true;
          paths.set(path, null);
          continue;
        }
        if (row.type === 'tree' && row.mode === '040000') {
          paths.set(path, 'tree');
          if (fallback) {
            if (queue.length < MAX_TREES) queue.push({ sha: row.sha, prefix: path });
            else {
              partial = true;
              unseenSubtrees.push(path);
            }
          }
        } else if (
          row.type === 'blob' && ['100644', '100755'].includes(row.mode) &&
          Number.isSafeInteger(row.size) && row.size >= 0
        ) {
          paths.set(path, { path, sha: row.sha, size: row.size, kind: kindOf(path) });
        } else {
          partial = true;
          paths.set(path, null);
        }
      }
      if (!remaining && i + 1 < queue.length) {
        partial = true;
        for (let k = i + 1; k < queue.length; k++) unseenSubtrees.push(queue[k].prefix);
      }
    }
    if (treesRead < queue.length) {
      partial = true;
      for (let k = treesRead; k < queue.length; k++) unseenSubtrees.push(queue[k].prefix);
    }
    if (queue.length > MAX_TREES) {
      partial = true;
      for (let k = MAX_TREES; k < queue.length; k++) unseenSubtrees.push(queue[k].prefix);
    }
    const entries = [];
    for (const item of paths.values()) {
      if (!object(item)) continue;
      let parent = item.path.slice(0, item.path.lastIndexOf('/'));
      while (parent !== '.decapod' && paths.get(parent) === 'tree') {
        parent = parent.slice(0, parent.lastIndexOf('/'));
      }
      if (parent !== '.decapod') {
        partial = true;
        continue;
      }
      entries.push(item);
    }
    entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    const coverage = {
      completeness: partial ? 'partial' : 'complete',
      unseen_paths_unknown: partial,
      fallback_used: fallback,
      trees_read: treesRead,
      max_trees: MAX_TREES,
      max_rows: MAX_ROWS,
    };
    return partial
      ? { status: 'partial', reason: 'incomplete_inventory', entries, unseenSubtrees: [...new Set(unseenSubtrees)], coverage }
      : { status: 'observed', entries, coverage };
  }
  function failure(error) {
    check();
    if (error?.name === 'AbortError') throw error;
    const reason = error instanceof EvidenceError ? error.message : mapTransportReason(error);
    return { status: 'unavailable', reason };
  }
  async function readVerifiedBlobText(item) {
    if (item.size > MAX_BYTES) return { ok: false, status: 'unsupported', reason: 'document_too_large' };
    if (decodedCache.has(item.sha)) return { ok: true, text: decodedCache.get(item.sha) };
    const text = await decodeBlob(await get('git/blobs/' + item.sha), item);
    check();
    decodedCache.set(item.sha, text);
    return { ok: true, text };
  }

  return {
    stats() {
      const upstream = typeof getStats === 'function' ? getStats() : null;
      return {
        requests: upstream ? upstream.requests : localRequests,
        bytes: upstream ? upstream.bytes : 0,
        cacheHits: upstream ? upstream.cacheHits : 0,
        readerRequests: localRequests,
      };
    },
    async list({ offset = 0, limit = 30 } = {}) {
      check();
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1) {
        return { ...scope, parentShas: [...scope.parentShas], status: 'unavailable', reason: 'invalid_page', entries: [], nextOffset: null };
      }
      try {
        inventory ??= discover();
        const result = await inventory;
        check();
        const page = result.entries.slice(offset, offset + Math.min(limit, 100));
        for (const item of page) selected.set(item.path, item);
        const end = offset + page.length;
        return {
          ...scope,
          parentShas: [...scope.parentShas],
          ...result,
          entries: page.map((item) => ({ ...item })),
          nextOffset: end < result.entries.length ? end : null,
        };
      } catch (error) {
        inventory = undefined;
        return { ...scope, parentShas: [...scope.parentShas], ...failure(error), entries: [], nextOffset: null };
      }
    },
    async inspect(path) {
      check();
      const item = selected.get(path);
      if (!item) {
        return {
          ...scope,
          parentShas: [...scope.parentShas],
          status: 'unavailable',
          reason: 'unlisted_path',
          facts: [],
        };
      }
      const base = {
        ...scope,
        parentShas: [...scope.parentShas],
        ...item,
        blobSha: item.sha,
        facts: [],
      };
      if (item.size > MAX_BYTES || item.kind === 'other') {
        return {
          ...base,
          status: 'unsupported',
          reason: item.size > MAX_BYTES ? 'document_too_large' : 'unsupported_file',
        };
      }
      try {
        const inheritance = await resolveParentInheritance(item);
        const blobRes = await readVerifiedBlobText(item);
        if (!blobRes.ok) return { ...base, status: blobRes.status, reason: blobRes.reason };
        return {
          ...base,
          ...describe(item, blobRes.text, {
            commitSha: scope.commitSha,
            parentShas: scope.parentShas,
            treeSha: scope.treeSha,
            inheritanceStatus: inheritance.inheritanceStatus,
            parentBlobSha: inheritance.parentBlobSha,
          }),
        };
      } catch (error) {
        return { ...base, ...failure(error) };
      }
    },
    async readContext() {
      check();
      contextPromise ??= (async () => {
        try {
          inventory ??= discover();
          const inv = await inventory;
          check();
          const all = inv.entries || [];
          const byPath = new Map(all.map((e) => [e.path, e]));
          const specs = all
            .filter((e) => e.path.startsWith('.decapod/managed/specs/') && /\.md$/i.test(e.path))
            .map((e) => ({ path: e.path, sha: e.sha, size: e.size }));
          const canonical = byPath.get('.decapod/governance.json') || null;
          const legacyPlan = byPath.get('.decapod/governance/plan.json') || null;
          const legacyTraj = byPath.get('.decapod/governance/trajectory.json') || null;
          const legacyClaims = byPath.get('.decapod/governance/claims.json') || null;
          const manifestEntry = byPath.get('.decapod/managed/.manifest.json') || null;
          const hasLegacy = Boolean(legacyPlan || legacyTraj || legacyClaims);

          let manifest = null;
          if (manifestEntry && manifestEntry.size <= MAX_BYTES) {
            try {
              const mRes = await readVerifiedBlobText(manifestEntry);
              if (mRes.ok) {
                const parsed = JSON.parse(mRes.text);
                if (object(parsed) && ['1.0.0', '1.1.0'].includes(parsed.schema_version)) {
                  manifest = {
                    schema_version: parsed.schema_version,
                    decapod_release: typeof parsed.decapod_release === 'string' && VERSION.test(parsed.decapod_release)
                      ? parsed.decapod_release
                      : '',
                    files_count: Array.isArray(parsed.files) ? parsed.files.length : 0,
                    entrypoints_count: Array.isArray(parsed.entrypoints) ? parsed.entrypoints.length : 0,
                    source_path: manifestEntry.path,
                    blob_sha: manifestEntry.sha,
                  };
                }
              }
            } catch {
              // Manifest parse failure never hides governance records.
            }
          }

          if (inv.status === 'absent') {
            return {
              ...scope,
              status: 'absent',
              reason: 'missing_decapod_dir',
              representation: 'absent',
              governance_path: '',
              governance_blob_sha: '',
              specs: [],
              manifest: null,
              inventory_status: inv.status,
              unseen_subtrees: [],
            };
          }

          if (canonical) {
            const cRes = await readVerifiedBlobText(canonical);
            if (!cRes.ok) {
              return {
                ...scope,
                status: cRes.status,
                reason: cRes.reason,
                representation: 'canonical',
                governance_path: canonical.path,
                governance_blob_sha: canonical.sha,
                specs,
                manifest,
                inventory_status: inv.status,
                unseen_subtrees: inv.unseenSubtrees || [],
              };
            }
            const parsedDoc = JSON.parse(cRes.text);
            if (!object(parsedDoc)) reject('invalid_document');
            const interpreted = parseGovernanceDocument(parsedDoc, canonical);
            const finalStatus = interpreted.status === 'observed' && inv.status === 'partial'
              ? 'partial'
              : interpreted.status;
            return {
              ...scope,
              ...interpreted,
              status: finalStatus,
              reason: interpreted.reason || (inv.status === 'partial' ? inv.reason : null),
              representation: hasLegacy ? 'canonical_with_legacy' : 'canonical',
              specs,
              manifest,
              inventory_status: inv.status,
              unseen_subtrees: inv.unseenSubtrees || [],
            };
          }

          if (hasLegacy) {
            const legacySupplement = {};
            let primaryEntry = legacyPlan || legacyTraj || legacyClaims;
            for (const [key, entry] of [['plan', legacyPlan], ['trajectory', legacyTraj], ['claims', legacyClaims]]) {
              if (!entry) continue;
              const lRes = await readVerifiedBlobText(entry);
              if (!lRes.ok) continue;
              const parsed = JSON.parse(lRes.text);
              if (object(parsed)) {
                legacySupplement[key] = parsed;
                if (key === 'plan') primaryEntry = entry;
              }
            }
            const interpreted = parseGovernanceDocument(
              { schema_version: primaryEntry ? (legacySupplement.plan?.schema_version || '1.0.0') : '1.0.0' },
              primaryEntry,
              legacySupplement,
            );
            return {
              ...scope,
              ...interpreted,
              status: interpreted.status === 'observed' && inv.status === 'partial' ? 'partial' : interpreted.status,
              reason: interpreted.reason || (inv.status === 'partial' ? inv.reason : null),
              representation: 'legacy',
              specs,
              manifest,
              inventory_status: inv.status,
              unseen_subtrees: inv.unseenSubtrees || [],
            };
          }

          return {
            ...scope,
            status: inv.status === 'partial' ? 'partial' : 'absent',
            reason: inv.status === 'partial' ? inv.reason : 'missing_governance_document',
            representation: inv.status === 'partial' ? 'partial' : 'absent',
            governance_path: '',
            governance_blob_sha: '',
            specs,
            manifest,
            inventory_status: inv.status,
            unseen_subtrees: inv.unseenSubtrees || [],
          };
        } catch (error) {
          contextPromise = undefined;
          return { ...scope, ...failure(error), representation: 'unavailable', specs: [], manifest: null };
        }
      })();
      return await contextPromise;
    },
  };
}
