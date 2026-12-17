// All object routes are relative to the authorized repository. Keep this reader
// local to a single selected revision and cancel its signal on session changes.
const MAX_ROWS = 8192;
const MAX_TREES = 24;
const MAX_BYTES = 256 * 1024;
const gitId = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validPath = (path) =>
  typeof path === 'string' && path.length <= 512 &&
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

// Match Decapod identifiers and a closed vocabulary. User-defined check names,
// document headings, JSON keys and TOML table names can all contain secrets.
const TASK_ID =
  /^(?:todo|code|feat|bugs|test|docs|cicd|fend|bend|perf|refa|secu|arch|ops|task)_01[0-9a-hjkmnp-tv-z]{14}(?:[0-9a-hjkmnp-tv-z]{10})?$/i;
const RUN_ID = /^(?:branch|run|trajectory)_01[0-9a-hjkmnp-tv-z]{24}$/i;
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const CHECKS = new Set([
  'deno',
  'go',
  'go-test',
  'go-vet',
  'cargo',
  'rustfmt',
  'clippy',
  'npm',
  'node',
  'build',
  'portal',
  'test',
  'lint',
  'format',
  'postgres',
  'edge',
  'browser',
  'browser-baseline',
  'contribution-binding',
  'diff-regression',
  'selected-tree',
  'publication-bundle-currency',
  'decapod-validate',
  'validation',
  'unit',
  'integration',
]);
const HEADINGS = [
  'Intent',
  'Architecture',
  'Interfaces',
  'Validation',
  'Security',
  'Operations',
  'Semantics',
  'Governance',
  'Scope',
  'Evidence',
  'Constraints',
  'Acceptance criteria',
  'Risks',
  'Decapod',
];
const TABLES = [
  'context',
  'custody',
  'governance',
  'init',
  'proof',
  'proof.commands',
  'proof.repository_contract',
  'proof.required_profile',
  'repo',
  'tracker',
  'security',
  'workspace',
];
const SECTIONS = [
  'plan',
  'trajectory',
  'intents',
  'claims',
  'checkpoints',
  'proofs',
  'checks',
  'tasks',
  'custody',
  'events',
  'baseline',
  'change',
  'sections',
  'files',
  'tiers',
  'policy',
  'records',
  'rules',
  'attestations',
  'specs',
  'requirements',
];

function taskIds(add, ids, task) {
  const list = new Set();
  for (const id of [task, ...(Array.isArray(ids) ? ids : [])]) {
    if (typeof id === 'string' && TASK_ID.test(id)) list.add(id);
    if (list.size === 5) break;
  }
  if (list.size) add('Task IDs', [...list].join(', '));
}

// Only structural observations leave the parser. In particular, a recorded
// plan state says nothing about the identity or authority of an executor.
function describe(entry, text) {
  const facts = [];
  const add = (label, value) => facts.push({ label, value: String(value) });
  const lines = text.split(/\r?\n/);
  if (entry.kind === 'document' || entry.kind === 'configuration') {
    const markdown = entry.kind === 'document';
    const seen = new Set();
    for (const line of lines) {
      const match = markdown ? /^#{1,6}\s+(.+?)\s*$/.exec(line) : /^\s*\[{1,2}([\w.-]+)\]{1,2}\s*$/.exec(line);
      if (match) seen.add(match[1].toLowerCase());
    }
    const names = (markdown ? HEADINGS : TABLES).filter((key) => seen.has(key.toLowerCase()));
    if (names.length) add(markdown ? 'Recognized headings' : 'Recognized tables', names.join(', '));
    add('Lines', lines.length - Number(!lines.at(-1)));
    add(
      entry.kind === 'document' ? 'Heading lines' : 'Section headers',
      lines.filter((line) => entry.kind === 'document' ? /^#{1,6} /.test(line) : /^\s*\[[^\]]+\]/.test(line))
        .length,
    );
    return { status: 'observed', facts };
  }
  if (/\.jsonl$/i.test(entry.path)) {
    const rows = lines.filter((line) => line.trim());
    if (!rows.every((line) => object(JSON.parse(line)))) reject('invalid_document');
    add('Object records', rows.length);
    return { status: 'observed', facts };
  }
  const doc = JSON.parse(text);
  if (!object(doc)) reject('invalid_document');
  const version = doc.schema_version;
  const unsupported = { status: 'unsupported', reason: 'unknown_schema', facts: [] };
  if (entry.kind === 'manifest') {
    if (!['1.0.0', '1.1.0'].includes(version)) return unsupported;
    if (!Array.isArray(doc.files)) reject('invalid_document');
    add('Manifest schema', version);
    add('Manifest entries', doc.files.length);
    if (Array.isArray(doc.entrypoints)) add('Entrypoints', doc.entrypoints.length);
    if (typeof doc.decapod_release === 'string' && VERSION.test(doc.decapod_release)) {
      add('Release', doc.decapod_release);
    }
    return { status: 'observed', facts };
  }
  const governance = entry.kind === 'governance';
  if (governance && version !== '1.0.0') return unsupported;
  const plan = governance ? doc.sections?.plan : /\/plan\.json$/i.test(entry.path) ? doc : null;
  const trajectory = governance ? doc.sections?.trajectory : /\/trajectory\.json$/i.test(entry.path) ? doc : null;
  if (!governance && !plan && !trajectory) {
    const sections = SECTIONS.filter((key) => Object.hasOwn(doc, key));
    if (typeof version === 'string' && VERSION.test(version)) add('Record schema', version);
    if (sections.length) add('Recognized fields', sections.join(', '));
    taskIds(add, doc.todo_ids, doc.task_id);
    return facts.length ? { status: 'observed', facts } : unsupported;
  }
  if (!governance && !['1.0.0', '1.1.0'].includes(version)) return unsupported;
  taskIds(add, plan?.todo_ids, trajectory?.task_id);
  let partial = false;
  if (governance) {
    add('Governance schema', version);
    if (gitId(doc.change?.base_commit)) add('Recorded base', doc.change.base_commit);
    if (object(doc.claims)) add('Claims', Object.keys(doc.claims).length);
    else partial = true;
    if (Array.isArray(doc.checkpoints)) add('Checkpoints', doc.checkpoints.length);
    else partial = true;
    if (object(doc.intents)) add('Intent records', Object.keys(doc.intents).length);
    if (!object(plan) || !object(trajectory)) partial = true;
  }
  if (plan) {
    if (['DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETE', 'COMPLETED', 'BLOCKED', 'REJECTED'].includes(plan.state)) {
      add('Plan state', plan.state);
    } else partial = true;
    if (Array.isArray(plan.todo_ids)) add('Task references', plan.todo_ids.length);
  }
  if (trajectory) {
    if (typeof trajectory.run_id === 'string' && RUN_ID.test(trajectory.run_id)) add('Run ID', trajectory.run_id);
    if (Array.isArray(trajectory.checks)) {
      const passed = trajectory.checks.filter((check) => check?.status === 'passed').length;
      const failed = trajectory.checks.filter((check) => check?.status === 'failed').length;
      add('Recorded checks', trajectory.checks.length);
      add('Passed checks', passed);
      add('Failed checks', failed);
      add('Other or unknown outcomes', trajectory.checks.length - passed - failed);
      let shown = 0;
      for (const check of trajectory.checks) {
        if (
          !CHECKS.has(check?.name) ||
          !['passed', 'failed', 'skipped', 'partial', 'unavailable'].includes(check.status)
        ) continue;
        add('Recorded check ' + (++shown), check.name + ' · ' + check.status);
        if (shown === 6) break;
      }
    } else partial = true;
    if (Array.isArray(trajectory.custody?.events)) add('Custody events', trajectory.custody.events.length);
    if (Array.isArray(trajectory.modified_files)) add('Modified file references', trajectory.modified_files.length);
  }
  return partial ? { status: 'partial', reason: 'incomplete_document', facts } : { status: 'observed', facts };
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

export function createGitEvidenceReader({ read, commitSha, treeSha, signal }) {
  const scope = { commitSha, treeSha };
  const selected = new Map();
  let inventory;
  const check = () => {
    if (signal?.aborted) throw new DOMException('Selection cancelled', 'AbortError');
  };
  async function get(route) {
    check();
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
  async function discover() {
    if (!gitId(commitSha) || !gitId(treeSha)) reject('invalid_revision');
    const commit = await get('git/commits/' + commitSha);
    if (commit?.sha !== commitSha || commit.tree?.sha !== treeSha) reject('commit_mismatch');
    const root = await tree(treeSha);
    if (root.truncated || root.tree.length > MAX_ROWS) {
      return { status: 'partial', reason: 'root_incomplete', entries: [] };
    }
    const matches = root.tree.filter((row) => row?.path === '.decapod');
    if (!matches.length) return { status: 'absent', entries: [] };
    const dir = matches[0];
    if (matches.length !== 1 || dir.type !== 'tree' || dir.mode !== '040000' || !gitId(dir.sha)) {
      reject('invalid_directory');
    }
    const recursive = await tree(dir.sha, true);
    const fallback = recursive.truncated || recursive.tree.length > MAX_ROWS;
    const queue = [{ sha: dir.sha, prefix: '.decapod' }];
    const paths = new Map();
    let remaining = MAX_ROWS;
    let partial = false;
    for (let i = 0; i < queue.length && i < MAX_TREES && remaining > 0; i++) {
      const { sha, prefix } = queue[i];
      const data = fallback ? await tree(sha) : recursive;
      if (data.truncated || data.tree.length > remaining) partial = true;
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
            else partial = true;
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
      if (!remaining && i + 1 < queue.length) partial = true;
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
    return partial
      ? { status: 'partial', reason: 'incomplete_inventory', entries }
      : { status: 'observed', entries };
  }
  function failure(error) {
    check();
    if (error?.name === 'AbortError') throw error;
    return { status: 'unavailable', reason: error instanceof EvidenceError ? error.message : 'read_failed' };
  }
  return {
    async list({ offset = 0, limit = 30 } = {}) {
      check();
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1) {
        return { ...scope, status: 'unavailable', reason: 'invalid_page', entries: [], nextOffset: null };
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
          ...result,
          entries: page.map((item) => ({ ...item })),
          nextOffset: end < result.entries.length ? end : null,
        };
      } catch (error) {
        inventory = undefined;
        return { ...scope, ...failure(error), entries: [], nextOffset: null };
      }
    },
    async inspect(path) {
      check();
      const item = selected.get(path);
      if (!item) return { ...scope, status: 'unavailable', reason: 'unlisted_path', facts: [] };
      const base = { ...scope, ...item, facts: [] };
      if (item.size > MAX_BYTES || item.kind === 'other') {
        return {
          ...base,
          status: 'unsupported',
          reason: item.size > MAX_BYTES ? 'document_too_large' : 'unsupported_file',
        };
      }
      try {
        const text = await decodeBlob(await get('git/blobs/' + item.sha), item);
        check();
        return { ...base, ...describe(item, text) };
      } catch (error) {
        return { ...base, ...failure(error) };
      }
    },
  };
}
