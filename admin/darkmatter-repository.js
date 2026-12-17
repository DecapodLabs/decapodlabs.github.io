// Browser-direct GitHub observations are independent of the published mesh and database.
import { createGitEvidenceReader } from './darkmatter-git-evidence.js?v=20261217-convergence';

const SHA = /^[a-f0-9]{40}$/;
const PAGE = 30;
const JSON_LIMIT = 2 * 1024 * 1024;
const FILE_LIMIT = 512 * 1024;
const MAX_CACHE_ENTRIES = 96;
const MAX_CACHE_BYTES = 4 * 1024 * 1024;
const MAX_TREE_DEPTH = 12;
const DIFF_PAGE = 200;
const OVERSIZED_SENTINEL = Object.freeze({ __oversized: true });

class GitHubReadError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const failure = (code) => {
  throw new GitHubReadError(code);
};
const abort = () => {
  throw new DOMException('Repository changed', 'AbortError');
};

const validPath = (path) =>
  typeof path === 'string' && path.length > 0 && path.length <= 512 &&
  !/[\\\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(path) &&
  path.split('/').every((part) => part && part !== '..' && part !== '.');

async function boundedJson(response, signal) {
  if (!response.ok) {
    if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0') failure('rate');
    if (response.status === 401) failure('session');
    if (response.status === 404) failure('not_found');
    if (response.status === 409) failure('empty');
    if (response.status >= 500) failure('transient');
    failure('access');
  }
  const declared = Number(response.headers.get('content-length'));
  if (!response.body || (Number.isFinite(declared) && declared > JSON_LIMIT)) failure('size');
  const stream = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, text = '';
  try {
    while (true) {
      let chunk;
      try {
        chunk = await stream.read();
      } catch (error) {
        if (error?.name === 'AbortError' || signal.aborted) abort();
        failure('transient');
      }
      const { value, done } = chunk;
      if (signal.aborted) abort();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > JSON_LIMIT) failure('size');
      text += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(text + decoder.decode()), bytes };
  } catch (error) {
    if (error instanceof GitHubReadError || error?.name === 'AbortError') throw error;
    failure('identity');
  } finally {
    await stream.cancel().catch(() => {});
  }
}

async function verifyGitBlobUtf8(blob, expectedSha, expectedSize) {
  if (
    blob?.sha !== expectedSha ||
    blob?.encoding !== 'base64' ||
    typeof blob?.content !== 'string' ||
    (Number.isSafeInteger(expectedSize) && blob.size !== expectedSize)
  ) failure('identity');
  if (blob.size > FILE_LIMIT) failure('size');
  const cleanB64 = blob.content.replace(/\s+/g, '');
  const rawBin = atob(cleanB64);
  const bytes = new Uint8Array(rawBin.length);
  for (let i = 0; i < rawBin.length; i++) bytes[i] = rawBin.charCodeAt(i);
  if (Number.isSafeInteger(expectedSize) && bytes.length !== expectedSize) failure('identity');
  if (bytes.length > FILE_LIMIT) failure('size');
  // Verify exact Git blob SHA-1 to reject swapped or tampered payload bytes.
  const header = new TextEncoder().encode('blob ' + bytes.length + '\0');
  const full = new Uint8Array(header.length + bytes.length);
  full.set(header);
  full.set(bytes, header.length);
  const digest = await crypto.subtle.digest('SHA-1', full);
  const actualSha = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  if (actualSha !== expectedSha) failure('identity');
  // Reject binary payloads containing NUL bytes.
  for (let i = 0; i < Math.min(bytes.length, 8192); i++) {
    if (bytes[i] === 0) failure('binary');
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    failure('binary');
  }
}

function diffWindow(files, offset, limit) {
  let oldLine = 0, newLine = 0, oldPath = '', newPath = '', index = 0;
  const rows = [];
  let cursor = null;
  for (const file of files) {
    const prior = file.previous_filename || file.filename;
    const from = file.status === 'added' ? '/dev/null' : 'a/' + prior;
    const to = file.status === 'removed' ? '/dev/null' : 'b/' + file.filename;
    const emit = (kind, text, left = null, right = null) => {
      if (index === offset) {
        cursor = { old_line: oldLine, new_line: newLine, old_path: oldPath, new_path: newPath };
      }
      if (index >= offset && rows.length < limit) {
        rows.push({
          index: index + 1,
          kind,
          file: file.filename,
          old_line: left,
          new_line: right,
          text,
        });
      }
      index++;
    };
    oldLine = newLine = 0;
    oldPath = newPath = '';
    emit('header', `diff --git a/${prior} b/${file.filename}`);
    if (file.status === 'renamed') {
      emit('header', `rename from ${prior}`);
      emit('header', `rename to ${file.filename}`);
    }
    emit('header', `--- ${from}`);
    emit('header', `+++ ${to}`);
    oldPath = file.status === 'added' ? '' : prior;
    newPath = file.status === 'removed' ? '' : file.filename;
    const patchLines = String(file.patch || '').split('\n');
    for (const line of patchLines) {
      if (line.startsWith('@@ ')) {
        const m = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
        if (!m) return null;
        oldLine = Number(m[1]);
        newLine = Number(m[2]);
        emit('hunk', line);
      } else if (line.startsWith('+')) {
        emit('add', line, null, newLine++);
      } else if (line.startsWith('-')) {
        emit('del', line, oldLine++, null);
      } else if (line.startsWith(' ')) {
        emit('ctx', line, oldLine++, newLine++);
      } else if (line.startsWith('\\')) {
        emit('meta', line);
      }
    }
  }
  return { rows, total: index, cursor };
}

export function openGitHubRepository(getScope, fetcher = globalThis.fetch) {
  const scope = { ...getScope() };
  const { slug, repoId, organizationId, role, token } = scope;
  if (
    !repoId || !organizationId || role !== 'contributor' ||
    !/^[\w.-]+\/[\w.-]+$/.test(slug) || slug.split('/').some((s) => /^\.+$/.test(s))
  ) failure('access');
  if (!token) failure('session');
  const root = 'https://api.github.com/repos/' + slug;
  const stop = new AbortController();

  // Immutable-only cache scoped strictly to this openGitHubRepository instance.
  const immutableCache = new Map();
  let cachedBytes = 0;
  let totalRequests = 0;
  let totalBytes = 0;
  let totalCacheHits = 0;

  function cacheGet(key) {
    if (!immutableCache.has(key)) return null;
    const hit = immutableCache.get(key);
    immutableCache.delete(key);
    immutableCache.set(key, hit);
    totalCacheHits++;
    return hit.value;
  }

  function cacheSet(key, value, bytes) {
    if (bytes > FILE_LIMIT) return;
    if (immutableCache.has(key)) {
      cachedBytes -= immutableCache.get(key).bytes;
      immutableCache.delete(key);
    }
    while (
      immutableCache.size >= MAX_CACHE_ENTRIES ||
      (cachedBytes + bytes > MAX_CACHE_BYTES && immutableCache.size > 0)
    ) {
      const oldestKey = immutableCache.keys().next().value;
      cachedBytes -= immutableCache.get(oldestKey).bytes;
      immutableCache.delete(oldestKey);
    }
    immutableCache.set(key, { value, bytes });
    cachedBytes += bytes;
  }

  function isImmutableRoute(route) {
    return /^git\/(commits|trees|blobs)\/[a-f0-9]{40}(\?recursive=1)?$/.test(route) ||
      /^commits\/[a-f0-9]{40}$/.test(route) ||
      /^compare\/[a-f0-9]{40}\.\.\.[a-f0-9]{40}$/.test(route);
  }

  function check() {
    const now = getScope();
    if (stop.signal.aborted || !now || Object.keys(scope).some((key) => now[key] !== scope[key])) {
      immutableCache.clear();
      cachedBytes = 0;
      abort();
    }
  }

  async function read(route, signal, paginated = false) {
    check();
    const canCache = !paginated && isImmutableRoute(route);
    if (canCache) {
      const cached = cacheGet(route);
      if (cached === OVERSIZED_SENTINEL) failure('size');
      if (cached !== null) return cached;
    }
    const timeout = AbortSignal.timeout(15000);
    const combined = AbortSignal.any([stop.signal, timeout, ...(signal ? [signal] : [])]);
    if (combined.aborted) abort();
    const url = root + (route ? '/' + route : '');
    totalRequests++;
    let response;
    try {
      response = await fetcher(url, {
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: combined,
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token },
      });
    } catch (error) {
      if (combined.aborted || error?.name === 'AbortError') abort();
      failure('transient');
    }
    check();
    if (response.url && response.url !== url) failure('identity');
    let parsed;
    try {
      parsed = await boundedJson(response, combined);
    } catch (error) {
      if (canCache && (error?.code === 'size' || error?.message === 'size')) {
        cacheSet(route, OVERSIZED_SENTINEL, 64);
      }
      throw error;
    }
    const { data, bytes } = parsed;
    totalBytes += bytes;
    check();
    if (canCache) cacheSet(route, data, bytes);
    // Never forward credentials to a URL supplied in a Link header.
    if (paginated) return { data, more: /\brel="next"/.test(response.headers.get('link') || '') };
    return data;
  }

  function parse(row, expected) {
    const sha = row?.sha, tree = row?.commit?.tree?.sha;
    if (
      !SHA.test(sha) || !SHA.test(tree) || (expected && sha !== expected) ||
      row.url?.toLowerCase() !== (root + '/commits/' + sha).toLowerCase()
    ) failure('identity');
    const parents = Array.isArray(row.parents)
      ? row.parents.map((p) => p?.sha).filter((p) => SHA.test(p) && p !== sha)
      : [];
    if (Array.isArray(row.parents) && parents.length !== row.parents.length) failure('identity');
    return {
      sha,
      tree,
      parents,
      title: String(row.commit.message || '').split('\n')[0].slice(0, 160),
      date: String(row.commit.committer?.date || '').slice(0, 10),
    };
  }

  async function pageOf(resource, page, signal, sha) {
    if (!Number.isSafeInteger(page) || page < 1) failure('page');
    const query = (sha ? 'sha=' + sha + '&' : '') + 'per_page=' + PAGE + '&page=' + page;
    const { data, more } = await read(resource + '?' + query, signal, true);
    if (!Array.isArray(data) || data.length > PAGE) failure('identity');
    const rows = data.map((row, index) => {
      if (sha) return parse(row, page === 1 && index === 0 ? sha : null);
      if (typeof row?.name !== 'string' || !row.name || !SHA.test(row.commit?.sha)) failure('identity');
      return { name: row.name, sha: row.commit.sha };
    });
    if (sha && page === 1 && !rows.length) failure('identity');
    if (new Set(rows.map((r) => sha ? r.sha : r.name)).size !== rows.length) failure('identity');
    return { rows, next: more && rows.length ? page + 1 : null };
  }

  async function resolveTreeNode(rootTreeSha, relPath, signal) {
    if (!SHA.test(rootTreeSha)) failure('identity');
    const clean = relPath ? String(relPath).replace(/^\/+|\/+$/g, '') : '';
    if (!clean) return { sha: rootTreeSha, type: 'tree', path: '' };
    if (!validPath(clean)) failure('identity');
    const parts = clean.split('/');
    if (parts.length > MAX_TREE_DEPTH) failure('size');
    let curTree = rootTreeSha;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const data = await read('git/trees/' + curTree, signal);
      if (data?.sha !== curTree || !Array.isArray(data.tree)) failure('identity');
      const match = data.tree.find((row) => row?.path === part);
      if (!match) {
        if (data.truncated) return { status: 'partial', reason: 'tree_truncated', path: clean };
        return { status: 'not_found', reason: 'path_not_found', path: clean };
      }
      if (!SHA.test(match.sha)) failure('identity');
      if (i < parts.length - 1) {
        if (match.type !== 'tree' || match.mode !== '040000') {
          return { status: 'not_found', reason: 'not_a_directory', path: clean };
        }
        curTree = match.sha;
      } else {
        return {
          status: 'observed',
          type: match.type,
          mode: match.mode,
          sha: match.sha,
          size: match.size,
          path: clean,
        };
      }
    }
    return { status: 'not_found', reason: 'path_not_found', path: clean };
  }

  const getStats = () => ({ requests: totalRequests, bytes: totalBytes, cacheHits: totalCacheHits });

  return {
    scope: Object.freeze({ slug, repoId, organizationId }),
    stats: getStats,
    close() {
      stop.abort();
      immutableCache.clear();
      cachedBytes = 0;
    },
    async head(signal) {
      const info = await read('', signal);
      const branch = info?.default_branch;
      if (info?.full_name?.toLowerCase() !== slug.toLowerCase()) failure('identity');
      if (!branch || typeof branch !== 'string' || /^\.+$/.test(branch)) failure('empty');
      const ref = await read('branches/' + encodeURIComponent(branch), signal);
      if (ref?.name !== branch) failure('identity');
      return { ...parse(ref.commit), branch };
    },
    async commit(sha, signal) {
      if (!SHA.test(sha)) failure('identity');
      const raw = await read('commits/' + sha, signal);
      const parsed = parse(raw, sha);
      const files = Array.isArray(raw.files)
        ? raw.files
          .filter((f) => f && typeof f.filename === 'string' && validPath(f.filename))
          .map((f) => ({
            filename: f.filename,
            previous_filename: typeof f.previous_filename === 'string' && validPath(f.previous_filename)
              ? f.previous_filename
              : '',
            status: String(f.status || ''),
            additions: Number(f.additions) || 0,
            deletions: Number(f.deletions) || 0,
          }))
        : [];
      return { ...parsed, files };
    },
    async history(sha, page, signal) {
      if (!SHA.test(sha)) failure('identity');
      return await pageOf('commits', page, signal, sha);
    },
    async refs(kind, page, signal) {
      if (kind !== 'tags' && kind !== 'branches') failure('identity');
      return await pageOf(kind, page, signal);
    },
    async tree(treeSha, { path = '', offset = 0, limit = 100, signal } = {}) {
      if (!SHA.test(treeSha) || !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1) {
        failure('page');
      }
      const clean = path ? String(path).replace(/^\/+|\/+$/g, '') : '';
      const node = clean ? await resolveTreeNode(treeSha, clean, signal) : { status: 'observed', type: 'tree', sha: treeSha };
      if (node.status && node.status !== 'observed') {
        return { treeSha, path: clean, status: node.status, reason: node.reason, entries: [], nextOffset: null, truncated: node.status === 'partial' };
      }
      if (node.type !== 'tree') {
        return { treeSha, path: clean, status: 'not_found', reason: 'not_a_directory', entries: [], nextOffset: null, truncated: false };
      }
      const data = await read('git/trees/' + node.sha, signal);
      if (data?.sha !== node.sha || !Array.isArray(data.tree)) failure('identity');
      const all = [];
      for (const row of data.tree) {
        if (!validPath(row?.path) || row.path.includes('/') || !SHA.test(row?.sha)) continue;
        const fullPath = clean ? clean + '/' + row.path : row.path;
        if (!validPath(fullPath)) continue;
        if (row.type === 'tree' && row.mode === '040000') {
          all.push({ path: fullPath, name: row.path, type: 'tree', mode: row.mode, sha: row.sha, size: 0 });
        } else if (row.type === 'blob' && ['100644', '100755'].includes(row.mode)) {
          all.push({ path: fullPath, name: row.path, type: 'blob', mode: row.mode, sha: row.sha, size: Number(row.size) || 0 });
        }
      }
      all.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      });
      const bounded = Math.min(limit, 200);
      const entries = all.slice(offset, offset + bounded);
      const end = offset + entries.length;
      return {
        treeSha,
        path: clean,
        status: data.truncated ? 'partial' : 'observed',
        reason: data.truncated ? 'tree_truncated' : null,
        entries,
        total: all.length,
        nextOffset: end < all.length ? end : null,
        truncated: Boolean(data.truncated),
      };
    },
    async file(sha, treeSha, path, { line = 1, signal } = {}) {
      if (!SHA.test(sha) || !SHA.test(treeSha) || !validPath(path)) failure('identity');
      const node = await resolveTreeNode(treeSha, path, signal);
      if (node.status !== 'observed') {
        return {
          status: node.status,
          reason: node.reason,
          error: node.status === 'partial'
            ? 'Repository tree was truncated before resolving this path at ' + sha.slice(0, 8) + '.'
            : 'File "' + path + '" does not exist at commit ' + sha.slice(0, 8) + '.',
        };
      }
      if (node.type !== 'blob' || !['100644', '100755'].includes(node.mode)) {
        return {
          status: 'unsupported',
          reason: 'unsupported_entry',
          error: 'Path "' + path + '" is not a regular readable file at ' + sha.slice(0, 8) + '.',
        };
      }
      if (node.size > FILE_LIMIT) {
        return {
          status: 'unsupported',
          reason: 'file_too_large',
          error: 'File "' + path + '" exceeds the 512 KiB browser read limit at ' + sha.slice(0, 8) + '.',
        };
      }
      const blob = await read('git/blobs/' + node.sha, signal);
      let text;
      try {
        text = await verifyGitBlobUtf8(blob, node.sha, node.size);
      } catch (error) {
        if (error?.code === 'binary' || error?.message === 'binary') {
          return {
            status: 'unsupported',
            reason: 'binary_file',
            error: 'File "' + path + '" is binary or non-UTF-8 and cannot be displayed as text.',
          };
        }
        throw error;
      }
      const lines = text.split('\n');
      const total = lines.length;
      const requested = Number(line);
      const focus = Number.isSafeInteger(requested) ? Math.max(1, Math.min(total, requested)) : 1;
      const start = Math.max(1, focus - 150);
      const end = Math.min(total, focus + 249);
      return {
        status: 'observed',
        schema_version: 'darkmatter.workspace.source.v1',
        repository: slug,
        path,
        revision: sha,
        tree_sha: treeSha,
        blob_sha: node.sha,
        source_origin: 'browser_github',
        url: `https://github.com/${slug}/blob/${sha}/${path.split('/').map(encodeURIComponent).join('/')}`,
        content: lines.slice(start - 1, end).join('\n'),
        start_line: start,
        focus_line: focus,
        total_lines: total,
        truncated: start > 1 || end < total,
      };
    },
    /**
     * @param {string} sha
     * @param {{ parentSha?: string | null, treeSha?: string | null, path?: string, offset?: number, limit?: number, signal?: AbortSignal }} [options]
     */
    async diff(sha, options = {}) {
      const { parentSha = null, treeSha = null, path = '', offset = 0, limit = DIFF_PAGE, signal } = options;
      if (
        !SHA.test(sha) || !Number.isSafeInteger(offset) || offset < 0 ||
        !Number.isSafeInteger(limit) || limit < 1 || limit > DIFF_PAGE || offset % limit !== 0 ||
        typeof path !== 'string'
      ) failure('page');
      const commitRaw = await read('commits/' + sha, signal);
      const parsed = parse(commitRaw, sha);
      if (treeSha && parsed.tree !== treeSha) failure('identity');
      if (parentSha !== null && parentSha !== '' && (!SHA.test(parentSha) || !parsed.parents.includes(parentSha))) {
        failure('identity');
      }
      const selectedParent = parentSha === null ? (parsed.parents[0] || '') : parentSha;
      let rawFiles;
      let comparison;
      if (!parsed.parents.length) {
        if (selectedParent !== '') failure('identity');
        rawFiles = Array.isArray(commitRaw.files) ? commitRaw.files : [];
        comparison = 'root';
      } else if (selectedParent === parsed.parents[0] && parsed.parents.length === 1) {
        rawFiles = Array.isArray(commitRaw.files) ? commitRaw.files : [];
        comparison = 'first_parent';
      } else {
        // Explicit parent comparison (supports selecting any parent of a merge commit).
        const cmp = await read('compare/' + selectedParent + '...' + sha, signal);
        if (
          cmp?.base_commit?.sha !== selectedParent ||
          !Array.isArray(cmp?.commits) ||
          cmp.commits.at(-1)?.sha !== sha ||
          cmp.commits.at(-1)?.commit?.tree?.sha !== parsed.tree ||
          !Array.isArray(cmp?.files)
        ) failure('identity');
        rawFiles = cmp.files;
        comparison = selectedParent === parsed.parents[0] ? 'first_parent' : 'parent';
      }
      const files = rawFiles.filter((f) =>
        f && typeof f.filename === 'string' && f.filename &&
        (!path || f.filename === path || f.previous_filename === path)
      );
      if (!files.length) {
        return { error: 'Requested path has no diff in this comparison.', reason: 'path_unavailable' };
      }
      const available = files.filter((f) =>
        typeof f.patch === 'string' && f.patch.startsWith('@@ ') &&
        !/[\r\n]/.test(f.filename) && !/[\r\n]/.test(f.previous_filename || '')
      );
      if (!available.length) {
        return { error: 'GitHub did not supply a text patch for this change (binary or oversized).', reason: 'patch_unavailable' };
      }
      const page = diffWindow(available, offset, limit);
      if (!page) return { error: 'Malformed patch hunk header.', reason: 'malformed_patch' };
      if (!page.cursor) return { error: 'Requested offset is outside this patch.', reason: 'outside_window' };
      const end = offset + page.rows.length;
      const diffText = page.rows.map((row) => row.text).join('\n');
      const partial = available.length !== files.length || rawFiles.length >= 300;
      return {
        schema_version: 'darkmatter.workspace.diff.v1',
        sha: parsed.sha,
        tree_sha: parsed.tree,
        parent_sha: selectedParent,
        parents: parsed.parents,
        comparison,
        repo_id: repoId,
        repository: slug,
        source_origin: 'browser_github',
        url: `https://github.com/${slug}/commit/${parsed.sha}`,
        base_sha: selectedParent || null,
        comparison_identity: {
          repository: slug,
          head_sha: parsed.sha,
          base_sha: selectedParent || null,
          tree_sha: parsed.tree,
        },
        changed_files: rawFiles
          .filter((f) => f && typeof f.filename === 'string' && validPath(f.filename))
          .map((f) => ({
            path: f.filename,
            previous_path: typeof f.previous_filename === 'string' ? f.previous_filename : '',
            status: String(f.status || ''),
          })),
        lines: page.rows,
        path,
        offset,
        diff: diffText,
        patch: diffText,
        total_lines: page.total,
        next_offset: end < page.total ? end : null,
        continuation: end < page.total ? 'offset' : (partial ? 'unsupported' : 'complete'),
        ...page.cursor,
        truncated: end < page.total,
        limit: partial ? 'GitHub returned a bounded patch preview. Additional file content may be unavailable.' : '',
      };
    },
    evidence(record, signal) {
      return createGitEvidenceReader({
        commitSha: record.sha,
        treeSha: record.tree,
        parentShas: Array.isArray(record?.parents) ? record.parents : [],
        repository: slug,
        signal,
        getStats,
        read: (route) => {
          if (!/^git\/(commits|trees|blobs)\/[a-f0-9]{40}(\?recursive=1)?$/.test(route)) failure('identity');
          return read(route, signal);
        },
      });
    },
  };
}

const problems = {
  session_expired: 'GitHub sign-in is required or expired. Authorize GitHub to read this repository.',
  session: 'GitHub sign-in is required or expired. Authorize GitHub to read this repository.',
  access_denied: 'GitHub denied access to this repository for the signed-in account.',
  access: 'GitHub denied access to this repository for the signed-in account.',
  rate_limited: 'GitHub rate limit reached. Wait and retry.',
  rate: 'GitHub rate limit reached. Wait and retry.',
  provider_unavailable: 'GitHub is temporarily unavailable. Retry without reauthorizing.',
  transient: 'GitHub is temporarily unavailable. Retry without reauthorizing.',
  not_found: 'Requested GitHub object was not found at this revision.',
  empty: 'No default branch commit is available.',
  response_too_large: 'This GitHub response exceeds the browser read limit.',
  size: 'This GitHub response exceeds the browser read limit.',
  identity: 'GitHub returned a different or incomplete revision.',
};

export function mountGitRepository({ root, store, getScope }) {
  const estate = root.querySelector('#btn-estate');
  const app = estate?.closest('.workspace-app');
  if (!app) return;
  const el = (tag, text = '', name = '') => {
    const node = root.ownerDocument.createElement(tag);
    node.textContent = text;
    node.className = name;
    return node;
  };
  function button(text, action, name) {
    const node = el('button', text, name);
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  const dialog = el('dialog', '', 'git-browser');
  dialog.setAttribute('aria-label', 'GitHub repository');
  const title = el('strong');
  const toolbar = el('div', '', 'git-tools');
  const published = el('div', '', 'git-published');
  const controls = el('div', '', 'git-tools');
  const content = el('section');
  content.setAttribute('aria-live', 'polite');
  const trigger = button('', () => {
    sync();
    if (!scope) return;
    dialog.showModal();
    showPublished();
    if (head) history(head.sha, head.branch);
  }, 'crumb-btn mono git-trigger');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.hidden = true;
  toolbar.append(title, button('Refresh', refresh), button('Close', () => dialog.close()));
  dialog.append(toolbar, published, controls, content);
  app.append(dialog);
  estate.after(trigger);
  // Do not let workspace shortcuts change the selected pane underneath the dialog.
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onclose = () => {
    if (!dialog.open) {
      cancelPage();
      if (head) content.replaceChildren();
    }
  };

  let scope, repo, head, page, request, expires, checked = 0;
  const selection = () => store.scaleMode === 'repo' ? getScope(store.repoKey) : null;
  const same = (next) =>
    next === scope || (next && scope && Object.keys(scope).every((k) => scope[k] === next[k]));
  function cancelPage() {
    page?.abort();
    page = null;
  }
  function clear() {
    clearTimeout(expires);
    cancelPage();
    request?.abort();
    repo?.close();
    request = repo = head = null;
    title.textContent = '';
    trigger.title = '';
    controls.replaceChildren();
    content.replaceChildren();
    published.replaceChildren();
  }
  function sync() {
    const next = selection();
    if (same(next)) {
      if (scope && dialog.open) showPublished();
      return;
    }
    dialog.close();
    clear();
    scope = next;
    trigger.hidden = !scope;
    trigger.textContent = '';
    estate.classList.toggle('git-bound', !!scope);
    if (scope) refresh();
  }
  function showPublished() {
    const model = !store.loading && store.model?.repoKey === store.repoKey ? store.model : null;
    const sha = model?.raw?.mesh?.revision?.sha;
    const selected = store.getPaneSourceBasis?.(store.activePaneId)?.revision;
    published.replaceChildren(el('div', 'Published architecture · ' + (SHA.test(sha) ? sha : 'unavailable')));
    if (SHA.test(selected) && selected !== sha) {
      published.append(el('div', 'Selected revision · ' + selected));
    }
    if (head) {
      published.prepend(el('div', 'GitHub · ' + head.branch + ' · ' + head.sha));
      for (const rev of new Set([selected, sha])) {
        if (SHA.test(rev) && rev !== head.sha) {
          published.append(button('Inspect ' + rev.slice(0, 8), () => history(rev, rev.slice(0, 8))));
        }
      }
    }
  }
  function problem(error) {
    const code = error?.code || error?.message;
    const authError = ['session', 'access', 'session_expired', 'access_denied'].includes(code);
    if (authError) {
      repo?.close();
      head = null;
      trigger.textContent = 'GitHub unavailable';
      trigger.title = '';
      controls.replaceChildren();
      showPublished();
    }
    const reason = problems[code] || 'GitHub is unavailable. Retry the read.';
    content.replaceChildren(el('p', reason));
    if (authError && store.canAuthorizeSource?.()) {
      content.append(button('Authorize GitHub', () => store.requestSourceAuthorization()));
    }
  }
  async function refresh() {
    if (!same(selection())) return sync();
    clear();
    if (!scope) return;
    if (scope.token && scope.until) expires = setTimeout(sync, Math.max(1, scope.until - Date.now() + 1));
    title.textContent = scope.slug;
    trigger.textContent = 'GitHub …';
    showPublished();
    const job = request = new AbortController();
    checked = Date.now();
    try {
      repo = openGitHubRepository(selection);
      const result = await repo.head(job.signal);
      if (job.signal.aborted || !same(selection())) return;
      head = result;
      trigger.textContent = 'GitHub · ' + head.sha.slice(0, 8);
      trigger.title = scope.slug + ' · ' + head.branch + ' · ' + head.sha + ' · checked ' +
        new Date().toLocaleTimeString();
      showPublished();
      const form = el('form');
      const input = el('input');
      input.placeholder = 'Full commit SHA';
      input.setAttribute('aria-label', input.placeholder);
      input.required = true;
      input.pattern = '[a-fA-F0-9]{40}';
      form.onsubmit = (e) => {
        e.preventDefault();
        const sha = input.value.toLowerCase();
        history(sha, sha.slice(0, 8));
      };
      form.append(input, el('button', 'Go'));
      controls.append(
        button('Commits', () => history(head.sha, head.branch)),
        button('Branches', () => refs('branches')),
        button('Tags', () => refs('tags')),
        button('.decapod', () => files(head, () => history(head.sha, head.branch))),
        form,
      );
      if (dialog.open) history(head.sha, head.branch);
    } catch (error) {
      if (job.signal.aborted || !same(selection())) return;
      trigger.textContent = 'GitHub unavailable';
      problem(error);
    }
  }
  async function display(load, render) {
    cancelPage();
    const job = page = new AbortController();
    content.replaceChildren(el('p', 'Reading GitHub…'));
    try {
      const result = await load(job.signal);
      if (job.signal.aborted || !same(selection())) return;
      content.replaceChildren();
      content.scrollTop = 0;
      render(result);
    } catch (error) {
      if (!job.signal.aborted && same(selection())) problem(error);
    }
  }
  function pageLinks(index, next, navigate) {
    const nav = el('div', '', 'git-tools');
    if (index > 1) nav.append(button('Previous', () => navigate(index - 1)));
    nav.append(el('span', 'Page ' + index));
    if (next) nav.append(button('Next', () => navigate(next)));
    content.append(nav);
  }
  function refs(kind, index = 1) {
    display((signal) => repo.refs(kind, index, signal), ({ rows, next }) => {
      for (const r of rows) {
        content.append(button(r.name + ' · ' + r.sha.slice(0, 8), () => history(r.sha, r.name), 'git-row'));
      }
      if (!rows.length) content.append(el('p', 'No more ' + kind));
      pageLinks(index, next, (n) => refs(kind, n));
    });
  }
  function history(sha, name, index = 1) {
    display((signal) => repo.history(sha, index, signal), ({ rows, next }) => {
      content.append(
        el('p', name + ' · ' + sha.slice(0, 8) + ' · Select a commit to inspect tracked .decapod files.'),
      );
      for (const r of rows) {
        const row = button('', () => files(r, () => history(sha, name, index)), 'git-row');
        row.append(el('code', r.sha.slice(0, 8)), el('span', r.title), el('time', r.date));
        row.title = r.sha;
        content.append(row);
      }
      if (!rows.length) content.append(el('p', 'No more commits'));
      pageLinks(index, next, (n) => history(sha, name, n));
    });
  }
  function files(record, back) {
    display(async (signal) => {
      const reader = repo.evidence(record, signal);
      return { reader, inventory: await reader.list() };
    }, ({ reader, inventory }) => {
      const job = page;
      let read = 0;
      async function show(offset, result) {
        const current = ++read;
        try {
          result ??= await reader.list({ offset });
          if (current !== read || job.signal.aborted || !same(selection())) return;
          content.replaceChildren(
            button('Back to commits', back),
            el('p', 'Tracked .decapod · ' + record.sha),
            el('p', 'Git files only. Database evidence stays attached to its published revision.'),
          );
          content.append(el('p', result.status + (result.reason ? ' · ' + result.reason : '')));
          if (Array.isArray(result.unseenSubtrees) && result.unseenSubtrees.length > 0) {
            content.append(el('p', 'Partial traversal (unseen subtrees not absent): ' + result.unseenSubtrees.slice(0, 4).join(', ')));
          }
          for (const item of result.entries) {
            const row = el('details');
            row.append(el('summary', item.path));
            row.ontoggle = async () => {
              if (!row.open || row.childElementCount > 1 || job.signal.aborted) return;
              const detail = el('div', 'Reading…');
              row.append(detail);
              try {
                const fact = await reader.inspect(item.path);
                if (job.signal.aborted || !same(selection())) return;
                detail.replaceChildren(
                  el('code', item.sha),
                  el('div', fact.status + (fact.reason ? ' · ' + fact.reason : '')),
                );
                for (const pair of fact.facts) detail.append(el('div', pair.label + ' · ' + pair.value));
              } catch {
                detail.textContent = 'Read unavailable';
              }
            };
            content.append(row);
          }
          pageLinks(
            offset / PAGE + 1,
            result.nextOffset == null ? null : result.nextOffset / PAGE + 1,
            (n) => show((n - 1) * PAGE),
          );
        } catch (error) {
          if (!job.signal.aborted && same(selection())) problem(error);
        }
      }
      show(0, inventory);
    });
  }
  function focus() {
    if (!same(selection())) sync();
    else if (scope && !dialog.open && Date.now() - checked >= 60000) refresh();
  }
  const unsubscribe = store.subscribe(sync);
  globalThis.addEventListener('focus', focus);
  sync();
  return {
    sync,
    dispose() {
      unsubscribe();
      globalThis.removeEventListener('focus', focus);
      dialog.close();
      clear();
      dialog.remove();
      trigger.remove();
      estate.classList.remove('git-bound');
    },
  };
}
