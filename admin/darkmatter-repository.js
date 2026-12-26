// Browser-direct GitHub observations are independent of the published mesh and database.
import { createGitEvidenceReader } from './darkmatter-git-evidence.js?v=20261225-darkmatter-153-pricing-polish';

const SHA = /^[a-f0-9]{40}$/;
const PAGE = 30;
const JSON_LIMIT = 2 * 1024 * 1024;
const FILE_LIMIT = 512 * 1024;
const MAX_CACHE_ENTRIES = 96;
const MAX_CACHE_BYTES = 4 * 1024 * 1024;
const MAX_TREE_DEPTH = 12;
const DIFF_PAGE = 200;
const GITHUB_ORIGIN = 'https://api.github.com';
const REPOSITORY_SLUG = /^[\w.-]+\/[\w.-]+$/;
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

const governedPath = (path) =>
  String(path).split('/').some((part) => part.toLowerCase() === '.decapod');

function validRepositorySlug(slug) {
  return typeof slug === 'string' && slug.length <= 256 &&
    REPOSITORY_SLUG.test(slug) && !slug.split('/').some((part) => /^\.+$/.test(part));
}

async function requestGitHub(fetcher, url, token, signal) {
  if (signal.aborted) abort();
  try {
    const response = await fetcher(url, {
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token },
    });
    if (signal.aborted) abort();
    if (response.url && response.url !== url) failure('identity');
    return response;
  } catch (error) {
    if (signal.aborted || error?.name === 'AbortError') abort();
    if (error instanceof GitHubReadError) throw error;
    failure('transient');
  }
}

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

function completeTextPatch(file) {
  if (!Number.isSafeInteger(file.additions) || !Number.isSafeInteger(file.deletions)) return false;
  let oldRemaining = 0;
  let newRemaining = 0;
  let additions = 0;
  let deletions = 0;
  let hasHunk = false;
  const lines = file.patch.split('\n');
  if (lines.at(-1) === '') lines.pop();
  for (const line of lines) {
    if (line.startsWith('@@ ')) {
      if (oldRemaining !== 0 || newRemaining !== 0) return false;
      const counts = /^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/.exec(line);
      if (!counts) return false;
      oldRemaining = counts[1] === undefined ? 1 : Number(counts[1]);
      newRemaining = counts[2] === undefined ? 1 : Number(counts[2]);
      if (!Number.isSafeInteger(oldRemaining) || !Number.isSafeInteger(newRemaining)) return false;
      hasHunk = true;
    } else if (!hasHunk) {
      return false;
    } else if (line.startsWith(' ')) {
      oldRemaining--;
      newRemaining--;
    } else if (line.startsWith('+')) {
      additions++;
      newRemaining--;
    } else if (line.startsWith('-')) {
      deletions++;
      oldRemaining--;
    } else if (line !== '\\ No newline at end of file') {
      return false;
    }
    if (oldRemaining < 0 || newRemaining < 0) return false;
  }
  return hasHunk && oldRemaining === 0 && newRemaining === 0 &&
    additions === file.additions && deletions === file.deletions;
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
  const { slug, repoId, organizationId, role, token, browserOnly, githubId } = scope;
  if (!repoId || !organizationId || !validRepositorySlug(slug)) failure('access');
  if (browserOnly ? !Number.isSafeInteger(githubId) || githubId <= 0 : role !== 'contributor') failure('access');
  if (!token) failure('session');
  const root = GITHUB_ORIGIN + '/repos/' + slug;
  const stop = new AbortController();

  // Immutable-only cache scoped strictly to this openGitHubRepository instance.
  const immutableCache = new Map();
  const observedRevisions = new Map();
  function observe({ sha, tree }) {
    if (observedRevisions.has(sha) && observedRevisions.get(sha) !== tree) failure('identity');
    observedRevisions.set(sha, tree);
  }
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
    if (signal?.aborted) abort();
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
    const response = await requestGitHub(fetcher, url, token, combined);
    check();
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

  async function checkExplorationTree(sha, signal) {
    if (!browserOnly) return;
    if (!SHA.test(sha)) failure('identity');
    const rootTree = await read('git/trees/' + sha, signal);
    if (rootTree?.sha !== sha || !Array.isArray(rootTree.tree)) failure('identity');
    if (rootTree.truncated) failure('size');
    const directories = rootTree.tree.filter((item) => governedPath(item?.path));
    if (!directories.length) return false;
    const [dir] = directories;
    if (directories.length !== 1 || dir.path !== '.decapod' || dir.type !== 'tree' ||
      dir.mode !== '040000' || !SHA.test(dir.sha) || dir.sha === sha) failure('governed');
    return true;
  }

  async function checkPatchTrees(commit, signal) {
    const parents = await Promise.all(commit.parents.map((sha) => revision(sha, signal)));
    const pending = new Set([commit.tree, ...parents.map((parent) => parent.tree)]);
    const inspected = new Set();
    while (pending.size) {
      if (inspected.size >= 64) failure('size');
      const treeSha = pending.values().next().value;
      pending.delete(treeSha);
      inspected.add(treeSha);
      const data = await read('git/trees/' + treeSha, signal);
      if (data?.sha !== treeSha || !Array.isArray(data.tree)) failure('identity');
      if (data.truncated) failure('size');
      for (const entry of data.tree) {
        if (!validPath(entry?.path) || entry.path.includes('/') || !SHA.test(entry.sha)) failure('identity');
        if (governedPath(entry.path)) failure('governed');
        if (entry.type === 'tree' && !inspected.has(entry.sha)) pending.add(entry.sha);
      }
    }
  }

  async function revision(sha, signal) {
    if (!SHA.test(sha)) failure('identity');
    const row = await read('git/commits/' + sha, signal);
    if (row?.sha !== sha || !SHA.test(row.tree?.sha) || !Array.isArray(row.parents) ||
      row.parents.some((parent) => !SHA.test(parent?.sha))) failure('identity');
    if (browserOnly && observedRevisions.has(sha) && observedRevisions.get(sha) !== row.tree.sha) failure('identity');
    await checkExplorationTree(row.tree.sha, signal);
    return {
      sha,
      tree: row.tree.sha,
      parents: row.parents.map((parent) => parent.sha),
      title: String(row.message || '').split('\n')[0].slice(0, 160),
      date: String(row.committer?.date || '').slice(0, 10),
    };
  }

  async function verifiedPatch(sha, signal, expected = null) {
    let verified = expected;
    if (browserOnly && !verified) {
      if (!observedRevisions.has(sha)) failure('identity');
      verified = await revision(sha, signal);
    }
    if (verified) await checkPatchTrees(verified, signal);
    const raw = await read('commits/' + sha, signal);
    const parsed = parse(raw, sha);
    if (verified && (parsed.tree !== verified.tree ||
        JSON.stringify(parsed.parents) !== JSON.stringify(verified.parents))) failure('identity');
    return { raw, parsed };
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
      observedRevisions.clear();
      cachedBytes = 0;
    },
    async head(signal) {
      const info = await read('', signal);
      const branch = info?.default_branch;
      if (info?.full_name?.toLowerCase() !== slug.toLowerCase() || (browserOnly && info.id !== githubId)) failure('identity');
      if (!branch || typeof branch !== 'string' || /^\.+$/.test(branch)) failure('empty');
      const ref = await read('branches/' + encodeURIComponent(branch), signal);
      if (ref?.name !== branch) failure('identity');
      const head = parse(ref.commit);
      const tracked = await checkExplorationTree(head.tree, signal);
      if (browserOnly) {
        observe(head);
        head.tracked = tracked;
      }
      return { ...head, branch };
    },
    async revision(sha, signal) {
      if (browserOnly && !observedRevisions.has(sha)) failure('identity');
      return await revision(sha, signal);
    },
    async commit(sha, signal) {
      if (!SHA.test(sha)) failure('identity');
      const { raw, parsed } = await verifiedPatch(sha, signal);
      const files = Array.isArray(raw.files)
        ? raw.files
          .filter((f) => f && typeof f.filename === 'string' && validPath(f.filename) &&
            (!browserOnly || (!governedPath(f.filename) && !governedPath(f.previous_filename || '') &&
              typeof f.patch === 'string' && completeTextPatch(f))))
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
      if (!SHA.test(sha) || (browserOnly && !observedRevisions.has(sha))) failure('identity');
      const result = await pageOf('commits', page, signal, sha);
      if (browserOnly) {
        for (const row of result.rows) observe(row);
      }
      return result;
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
      if (browserOnly && !Array.from(observedRevisions.values()).includes(treeSha)) failure('identity');
      if (browserOnly && governedPath(clean)) failure('governed');
      await checkExplorationTree(treeSha, signal);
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
        if (!validPath(fullPath) || (browserOnly && governedPath(fullPath))) continue;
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
      if (browserOnly && observedRevisions.get(sha) !== treeSha) failure('identity');
      if (browserOnly && governedPath(path)) failure('governed');
      await checkExplorationTree(treeSha, signal);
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
      let browserRevision = null;
      if (browserOnly) {
        if (!observedRevisions.has(sha)) failure('identity');
        if (path && (!validPath(path) || governedPath(path))) {
          return { error: 'Select an ordinary source file to inspect its change.', reason: 'path_unavailable' };
        }
        browserRevision = await revision(sha, signal);
        if (parentSha != null && parentSha !== (browserRevision.parents[0] || '')) {
          return { error: 'Only the first parent comparison is available here.', reason: 'unresolved_comparison' };
        }
        if (treeSha && treeSha !== browserRevision.tree) failure('identity');
      }
      const { raw: commitRaw, parsed } = await verifiedPatch(sha, signal, browserRevision);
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
      if (browserOnly) {
        const exactPatch = available.length === files.length && available.every((file) =>
          validPath(file.filename) && !governedPath(file.filename) &&
          (!file.previous_filename || (validPath(file.previous_filename) && !governedPath(file.previous_filename))) &&
          completeTextPatch(file));
        const exactWindow = path ? available.length === 1 : rawFiles.length === available.length && rawFiles.length < 300;
        if (!exactPatch || !exactWindow) {
          return { error: 'GitHub did not supply the full text patch for this comparison.', reason: 'patch_unavailable' };
        }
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
      const { sha, tree } = record;
      if (browserOnly && (!observedRevisions.has(sha) || observedRevisions.get(sha) !== tree)) failure('identity');
      const reader = createGitEvidenceReader({
        commitSha: sha,
        treeSha: tree,
        parentShas: !browserOnly && Array.isArray(record.parents) ? record.parents : [],
        repository: slug,
        signal,
        getStats,
        read: (route) => {
          if (!/^git\/(commits|trees|blobs)\/[a-f0-9]{40}(\?recursive=1)?$/.test(route)) failure('identity');
          return read(route, signal);
        },
      });
      if (!browserOnly) return reader;
      // Only expose the bounded projection. Even cached evidence needs a live identity check.
      return Object.freeze({
        list() { failure('governed'); },
        inspect() { failure('governed'); },
        async readContext() {
          const info = await read('', signal);
          if (info?.id !== githubId || info.full_name?.toLowerCase() !== slug.toLowerCase()) failure('identity');
          await checkExplorationTree(tree, signal);
          const context = await reader.readContext();
          check();
          if (signal?.aborted) abort();
          return context;
        },
      });
    },
  };
}

// Repository slots and reader identities live for precisely one account's page lifetime.
export function createBrowserGitHubWorkspace(getAccount, fetcher = globalThis.fetch) {
  const slots = new Map();
  const listeners = new Set();
  let generation = new AbortController();
  let owner = null;

  function entries() {
    return Array.from(slots.values(), ({ repo, state }) => ({ ...repo, state }));
  }

  function announce() {
    for (const listener of listeners) listener();
  }

  function clear() {
    generation.abort();
    generation = new AbortController();
    for (const slot of slots.values()) slot.reader.close();
    const changed = slots.size > 0;
    slots.clear();
    owner = null;
    if (changed) announce();
  }

  function currentAccount() {
    const account = getAccount();
    if (owner && owner !== account?.id) clear();
    if (!account?.id || !account.token) failure('session');
    owner = account.id;
    return account;
  }

  function metadata(row) {
    const { id, full_name: slug } = row || {};
    if (!Number.isSafeInteger(id) || id <= 0 || !validRepositorySlug(slug)) failure('identity');
    return { id: 'github:' + id, githubId: id, slug, label: slug };
  }

  return {
    entries,
    clear,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    resource(id) {
      currentAccount();
      const slot = slots.get(id);
      return slot?.state === 'ready' ? { repo: slot.repo, reader: slot.reader, head: slot.head } : null;
    },
    remove(id) {
      const slot = slots.get(id);
      if (!slot) return false;
      slots.delete(id);
      slot.reader.close();
      announce();
      return true;
    },
    async list({ page = 1, signal } = {}) {
      const account = currentAccount();
      if (!Number.isSafeInteger(page) || page < 1) failure('page');
      const combined = AbortSignal.any([generation.signal, AbortSignal.timeout(15000), ...(signal ? [signal] : [])]);
      const url = GITHUB_ORIGIN + '/user/repos?visibility=all&affiliation=owner,collaborator,organization_member&per_page=100&page=' + page;
      const response = await requestGitHub(fetcher, url, account.token, combined);
      const { data } = await boundedJson(response, combined);
      const now = getAccount();
      if (combined.aborted || now?.id !== account.id || now.token !== account.token) abort();
      if (!Array.isArray(data) || data.length > 100) failure('identity');
      const repositories = Array.from(new Map(data.map((row) => {
        const repo = metadata(row);
        return [repo.id, repo];
      })).values());
      return {
        repositories,
        next: repositories.length && /\brel="next"/.test(response.headers.get('link') || '') ? page + 1 : null,
      };
    },
    async open(candidate) {
      const account = currentAccount();
      const repo = metadata({ id: candidate?.githubId, full_name: candidate?.slug });
      const existing = slots.get(repo.id);
      if (existing) return await existing.pending;

      const scope = {
        slug: repo.slug,
        repoId: repo.id,
        organizationId: 'github:' + repo.slug.split('/')[0].toLowerCase(),
        githubId: repo.githubId,
        browserOnly: true,
        accountId: account.id,
        token: account.token,
      };
      const boundScope = () => {
        const live = getAccount();
        return live?.id === account.id && live.token === account.token ? scope : null;
      };
      const reader = openGitHubRepository(boundScope, fetcher);
      const slot = { repo, reader, state: 'pending', head: null, pending: null };
      slots.set(repo.id, slot);
      slot.pending = (async () => {
        try {
          const head = await reader.head();
          if (slots.get(repo.id) !== slot || !boundScope()) abort();
          for (const [id, previous] of slots) {
            if (id !== repo.id && previous.repo.slug.toLowerCase() === repo.slug.toLowerCase()) {
              slots.delete(id);
              previous.reader.close();
            }
          }
          slot.head = head;
          slot.state = 'ready';
          announce();
          return { ...repo, state: 'ready' };
        } catch (error) {
          if (slots.get(repo.id) === slot) {
            slots.delete(repo.id);
            reader.close();
            announce();
          }
          throw error;
        }
      })();
      announce();
      return await slot.pending;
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
