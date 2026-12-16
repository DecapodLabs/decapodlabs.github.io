/*
 * Darkmatter Cloud Source-Free Superstructure Adapter (#483 / #614).
 *
 * Binds the real shared WebGL2 Cook-Torrance GGX PBR Superstructure controller
 * (darkmatter.superstructure.host.v1 / darkmatter.superstructure.webgl2.pbr.v1)
 * to Propodus source-free Cloud endpoints (/repo-snapshot, /repo-structural-projection)
 * and DarkmatterCloudParity without ever touching raw source or local execution.
 * v5.0.0: also hosts the shared Spatial Workspace (workspace_*.js) with published
 * projection epochs and explicit source-unavailable disclosures for source, diff, and symbols.
 */

export const SUPERSTRUCTURE_HOST_CONTRACT = 'darkmatter.superstructure.host.v1';
export const EXPECTED_SUPERSTRUCTURE_VERSION = '5.0.0';
export const CLOUD_SOURCE_UNAVAILABLE_DISCLOSURE = 'Source unavailable on Darkmatter: this source-free surface never stores or transmits file contents, commit patches, or symbol indexes. Open the repository in local Darkmatter Desktop to read source, diffs, and symbols.';
export const EXPECTED_ENGINE_CONTRACT = Object.freeze({
  engine_id: 'darkmatter.superstructure.webgl2.pbr.v1',
  renderer_family: 'cook_torrance_ggx_pbr_superstructure',
});

const FORBIDDEN_LEGACY_ENGINE_RX = /mineral[_ -]?manifold|legacy[_ -]?v4\.?3|flat[_ -]?hexagon/i;
const REVOCATION_ERROR_CODES = new Set([
  'contributor_seat_required',
  'authorization_denied',
  'organization_access_denied',
  'admin_required',
  'admin_revoked',
  'invalid_token',
  'sign_in_required',
  'forbidden',
]);

function makeAbortError() {
  const err = new Error('aborted');
  err.name = 'AbortError';
  return err;
}

function combineSignals(sigA, sigB) {
  if (!sigA) return { signal: sigB || null, cleanup() {} };
  if (!sigB) return { signal: sigA, cleanup() {} };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return { signal: AbortSignal.any([sigA, sigB]), cleanup() {} };
  }
  if (typeof AbortController !== 'function') return { signal: sigB, cleanup() {} };
  const ctrl = new AbortController();
  const onAbort = () => {
    try { ctrl.abort(); } catch (_) { /* ignore */ }
  };
  if (sigA.aborted || sigB.aborted) {
    onAbort();
    return { signal: ctrl.signal, cleanup() {} };
  }
  sigA.addEventListener('abort', onAbort, { once: true });
  sigB.addEventListener('abort', onAbort, { once: true });
  return {
    signal: ctrl.signal,
    cleanup() {
      try { sigA.removeEventListener('abort', onAbort); } catch (_) { /* ignore */ }
      try { sigB.removeEventListener('abort', onAbort); } catch (_) { /* ignore */ }
    },
  };
}

const FULL_GIT_SHA = /^[0-9a-f]{40}$/;
const GITHUB_SLUG_RX = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const SHORT_GIT_SHA_RX = /^[0-9a-f]{7,40}$/;
const MAX_GITHUB_SOURCE_BYTES = 512 * 1024;
const MAX_GITHUB_DIFF_BYTES = 256 * 1024;
const MAX_GITHUB_TREE_BYTES = 8 * 1024 * 1024;
const MAX_GITHUB_DIFF_LINES = 200;

function stripCompPrefixGlobal(rawId) {
  const s = String(rawId || '').trim();
  return s.startsWith('source_component::') ? s.slice('source_component::'.length) : s;
}

function classifyRustCoreSubsystem(filename) {
  const low = String(filename || '').toLowerCase();
  const base = low.endsWith('.rs') ? low.slice(0, -3) : low;
  if (base === 'backend' || base === 'storage' || base === 'db' || base.startsWith('db_') || base.includes('sqlite') || base.includes('store')) {
    return 'storage';
  }
  if (base.startsWith('dactyl')) return 'dactyl';
  if (base.startsWith('cloud_') || base === 'propodus') return 'cloud';
  if (base === 'workspace' || base === 'broker' || base === 'group_broker' || base.startsWith('custody') || base === 'authoring' || base.includes('confinement')) {
    return 'custody';
  }
  if (base.startsWith('derived_release')) return 'release';
  if (base.includes('authority') || base === 'auth' || base === 'action_admission' || base === 'effective_grant' || base === 'assurance' || base === 'completion_evidence') {
    return 'authority';
  }
  if (base.startsWith('context_') || base.startsWith('capsule_') || base.startsWith('constitution_')) {
    return 'context';
  }
  return '';
}

function componentIdForGitHubPath(filePath, knownCompIds) {
  const clean = String(filePath || '')
    .trim()
    .replace(/^"+|"+$/g, '')
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '');
  const resolveRootComponent = () => {
    if (knownCompIds && knownCompIds.size > 0) {
      if (knownCompIds.has('repo/root')) return 'repo/root';
      if (knownCompIds.has('root')) return 'root';
      if (knownCompIds.has('.')) return '.';
      if (knownCompIds.size === 1) return Array.from(knownCompIds)[0];
    }
    return 'repo/root';
  };
  if (!clean || clean === '.') return resolveRootComponent();
  const parts = clean.split('/').filter(Boolean);
  if (parts.length <= 1) return resolveRootComponent();
  const top = parts[0];
  const second = parts[1];
  let derived = '';
  switch (top) {
    case '.decapod':
      derived = (parts.length >= 3 && second === 'managed' && parts[2] === 'specs')
        ? '.decapod/managed/specs'
        : '.decapod/governance';
      break;
    case '.github':
      derived = '.github/workflows';
      break;
    case 'supabase':
      if (parts.length >= 4 && second === 'functions') derived = `${top}/${second}/${parts[2]}`;
      else if (parts.length >= 3) derived = `${top}/${second}`;
      else derived = `${top}/config`;
      break;
    case 'portal':
      if (parts.length >= 4 && second === 'app') derived = `${top}/${second}/${parts[2]}`;
      else if (parts.length >= 3 && second === 'app') derived = `${top}/${second}`;
      else derived = top;
      break;
    case 'internal':
    case 'pkg':
    case 'cmd':
    case 'api':
    case 'bindings':
    case 'Sources':
      if (parts.length >= 4 && (parts[2] === 'schema' || parts[2] === 'migrations' || parts[2] === 'sql')) {
        derived = `${top}/${second}/${parts[2]}`;
      } else if (parts.length >= 3) {
        derived = `${top}/${second}`;
      } else {
        derived = top;
      }
      break;
    case 'src':
      if (parts.length >= 4) {
        if (parts[2] === 'core' && parts.length === 4 && parts[3].endsWith('.rs')) {
          const sub = classifyRustCoreSubsystem(parts[3]);
          if (sub) {
            derived = `src/${second}/core/${sub}`;
            break;
          }
        }
        derived = `src/${second}/${parts[2]}`;
      } else if (parts.length === 3) {
        derived = `src/${second}`;
      } else if (parts.length === 2 && second.endsWith('.rs')) {
        const stem = second.slice(0, -3);
        derived = (stem && stem !== 'lib' && stem !== 'main' && stem !== 'mod') ? `src/${stem}` : 'src/core';
      } else {
        derived = 'src/core';
      }
      break;
    case 'tests':
    case 'Tests':
      derived = (parts.length >= 3 && !second.includes('.')) ? `${top.toLowerCase()}/${second}` : 'tests';
      break;
    case 'migrations':
    case 'contracts':
    case 'web':
    case 'packaging':
    case 'deploy':
    case 'scripts':
    case 'tools':
    case 'linux':
      derived = top;
      break;
    case 'docs':
      derived = (parts.length >= 3 && !second.includes('.')) ? `docs/${second}` : 'docs';
      break;
    default:
      derived = (parts.length >= 3 && !second.includes('.')) ? `${top}/${second}` : top;
      break;
  }
  if (knownCompIds && knownCompIds.size > 0) {
    if (knownCompIds.has(derived)) return derived;
    // Fall back to deepest prefix match among observed manifold component IDs.
    let best = '';
    for (const cid of knownCompIds) {
      if (cid === clean || clean.startsWith(`${cid}/`)) {
        if (cid.length > best.length) best = cid;
      }
    }
    if (best) return best;
    // External repositories may expose root-relative or stripped-prefix component IDs.
    const strippedTop = parts.length >= 2 && (top === 'src' || top === 'lib' || top === 'packages' || top === 'apps')
      ? parts.slice(1).join('/')
      : '';
    if (strippedTop) {
      let bestStripped = '';
      for (const cid of knownCompIds) {
        if (cid === strippedTop || strippedTop.startsWith(`${cid}/`) || cid === parts[1]) {
          if (cid.length > bestStripped.length) bestStripped = cid;
        }
      }
      if (bestStripped) return bestStripped;
    }
    if (knownCompIds.has(top)) return top;
    if (parts.length <= 2 && knownCompIds.has('repo/root')) return 'repo/root';
  }
  return derived;
}

function encodeGitHubRepoPath(relPath) {
  const raw = String(relPath || '').trim();
  if (!raw || raw.startsWith('/') || raw.includes('\\') || raw.includes('\0') || raw.includes('?') || raw.includes('#')) {
    return '';
  }
  const segs = raw.split('/');
  if (segs.some((s) => !s || s === '.' || s === '..')) return '';
  return segs.map((s) => encodeURIComponent(s)).join('/');
}

function extractSymbolsFromSource(filePath, content) {
  const ext = String(filePath || '').split('.').pop()?.toLowerCase() || '';
  const lines = String(content || '').split('\n');
  const symbols = [];
  const seen = new Set();
  const pushSym = (name, kind, line, exported) => {
    const clean = String(name || '').trim();
    if (!clean || clean.length < 2 || symbols.length >= 64) return;
    const key = `${kind}:${clean}:${line}`;
    if (seen.has(key)) return;
    seen.add(key);
    symbols.push({ name: clean, kind, line, exported: Boolean(exported) });
  };
  for (let i = 0; i < lines.length && symbols.length < 64; i += 1) {
    const ln = lines[i];
    const lineNo = i + 1;
    let m;
    if (ext === 'go') {
      if ((m = ln.match(/^func\s+(?:\([^)]+\)\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/))) {
        pushSym(m[1], 'func', lineNo, /^[A-Z]/.test(m[1]));
      } else if ((m = ln.match(/^type\s+([A-Za-z_][A-Za-z0-9_]*)\s+(struct|interface|\S+)/))) {
        pushSym(m[1], m[2] === 'interface' ? 'interface' : 'type', lineNo, /^[A-Z]/.test(m[1]));
      }
    } else if (ext === 'js' || ext === 'mjs' || ext === 'cjs' || ext === 'ts' || ext === 'tsx' || ext === 'jsx') {
      if ((m = ln.match(/^\s*(export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/))) {
        pushSym(m[2], 'function', lineNo, Boolean(m[1]));
      } else if ((m = ln.match(/^\s*(export\s+(?:default\s+)?)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)/))) {
        pushSym(m[2], 'class', lineNo, Boolean(m[1]));
      } else if ((m = ln.match(/^\s*(export\s+)(?:interface|type)\s+([A-Za-z_$][A-Za-z0-9_$]*)/))) {
        pushSym(m[2], 'type', lineNo, true);
      } else if ((m = ln.match(/^\s*(export\s+)(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/))) {
        pushSym(m[2], 'const', lineNo, true);
      }
    } else if (ext === 'rs') {
      if ((m = ln.match(/^\s*(pub(?:\([^)]*\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|type|mod)\s+([A-Za-z_][A-Za-z0-9_]*)/))) {
        pushSym(m[3], m[2], lineNo, Boolean(m[1]));
      }
    } else if (ext === 'py') {
      if ((m = ln.match(/^(?:async\s+)?(def|class)\s+([A-Za-z_][A-Za-z0-9_]*)/))) {
        pushSym(m[2], m[1] === 'class' ? 'class' : 'function', lineNo, !m[2].startsWith('_'));
      }
    } else if (ext === 'sql') {
      if ((m = ln.match(/^\s*CREATE\s+(?:OR\s+REPLACE\s+)?(TABLE|FUNCTION|VIEW|TYPE)\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([A-Za-z_][A-Za-z0-9_]*)/i))) {
        pushSym(m[2], m[1].toLowerCase(), lineNo, true);
      }
    } else if (ext === 'md') {
      if ((m = ln.match(/^#{1,3}\s+(.+?)\s*$/))) {
        pushSym(m[1].slice(0, 64), 'section', lineNo, true);
      }
    }
  }
  return symbols;
}

function buildObservedContributions(rawRevisions) {
  if (!Array.isArray(rawRevisions) || rawRevisions.length === 0) return [];
  const out = [];
  for (let i = 0; i < rawRevisions.length; i += 1) {
    const r = rawRevisions[i];
    if (!r || typeof r !== 'object') continue;
    const touched = Array.isArray(r.touched_components)
      ? r.touched_components.map((c) => stripCompPrefixGlobal(c)).filter(Boolean)
      : [];
    if (touched.length === 0) continue;
    const hasObservedMeta = Boolean(
      r.derived_intent ||
      r.pr_number ||
      Number(r.files_changed || 0) > 0 ||
      Number(r.insertions || 0) > 0 ||
      Number(r.deletions || 0) > 0,
    );
    if (!hasObservedMeta) continue;
    const shortSha = String(r.short_sha || (typeof r.sha === 'string' ? r.sha.slice(0, 7) : '')).trim();
    const fullSha = String(r.sha || shortSha).trim();
    const prNum = Number.isFinite(Number(r.pr_number)) && Number(r.pr_number) > 0 ? Number(r.pr_number) : null;
    const title = String(r.derived_intent || r.subject || (prNum ? `PR #${prNum}` : `Revision ${shortSha || i + 1}`)).trim();
    const taskMatch = title.match(/\b(?:todo|bugs|task)_[a-z0-9]+\b/i);
    const touchesSpecs = touched.some((c) => c === '.decapod/managed/specs' || c.includes('specs'));
    const checkpointCount = Number.isFinite(Number(r.checkpoint_count)) ? Math.max(0, Number(r.checkpoint_count)) : 0;
    const epistemicClass = checkpointCount > 0
      ? 'checkpoint_trailer_observed'
      : ((prNum || taskMatch) ? 'pr_linked_no_checkpoint' : 'unlinked_observed');
    out.push({
      id: `cloud_rev_${shortSha || i}`,
      source_rev: fullSha,
      source_short: shortSha || fullSha.slice(0, 7),
      source_clock: String(r.timestamp || r.committed_at || ''),
      title,
      author: String(r.author || 'projected_history'),
      commit_count: 1,
      additions: Number(r.insertions || 0),
      deletions: Number(r.deletions || 0),
      files_changed_count: Number(r.files_changed || 0),
      files_changed: Array.isArray(r.files) ? r.files.slice(0, 64) : [],
      component_ids: touched,
      checkpoint_count: checkpointCount,
      pr_number: prNum,
      task_id: taskMatch ? taskMatch[0] : null,
      touches_specs: touchesSpecs,
      recorded_checks: Array.isArray(r.recorded_checks) ? r.recorded_checks.slice(0, 32) : [],
      epistemic_class: epistemicClass,
    });
  }
  return out;
}

function isRevocationError(err) {
  if (!err || typeof err !== 'object') return false;
  if (err.status === 401 || err.status === 403) return true;
  const code = String(err.code || err.message || '').trim().toLowerCase();
  return REVOCATION_ERROR_CODES.has(code);
}

/**
 * Strict engine conformance check (#151 / reopened #483).
 * Rejects any relabeled legacy v4.3 Mineral Manifold or non-PBR engine.
 */
export function validateSuperstructureEngineContract(contract, diagnostics = null) {
  if (!contract || typeof contract !== 'object' || Array.isArray(contract)) {
    throw new Error('superstructure_conformance_failed:missing_engine_contract');
  }
  const serialized = JSON.stringify(contract) + (diagnostics ? JSON.stringify(diagnostics) : '');
  if (FORBIDDEN_LEGACY_ENGINE_RX.test(serialized)) {
    throw new Error('superstructure_conformance_failed:legacy_mineral_manifold_rejected');
  }
  if (contract.engine_id !== EXPECTED_ENGINE_CONTRACT.engine_id) {
    throw new Error(`superstructure_conformance_failed:unexpected_engine_id:${String(contract.engine_id || '')}`);
  }
  if (contract.renderer_family !== EXPECTED_ENGINE_CONTRACT.renderer_family) {
    throw new Error(`superstructure_conformance_failed:unexpected_renderer_family:${String(contract.renderer_family || '')}`);
  }
  if (diagnostics && typeof diagnostics === 'object') {
    if (diagnostics.legacyMineralManifold === true || diagnostics.renderer_family && diagnostics.renderer_family !== EXPECTED_ENGINE_CONTRACT.renderer_family) {
      throw new Error('superstructure_conformance_failed:diagnostics_mismatch');
    }
  }
  return true;
}

export function computeDataFingerprint({ repoId, organizationId, snapshot, manifold } = {}) {
  const org = String(organizationId || '');
  const r = String(repoId || '');
  const watermark = String((snapshot && snapshot.source && snapshot.source.watermark) || '');
  const taskCount = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks.length : 0;
  const eventCount = snapshot && Array.isArray(snapshot.events) ? snapshot.events.length : 0;
  const sum = (snapshot && snapshot.summary && typeof snapshot.summary === 'object') ? snapshot.summary : {};
  const verifiedDone = Number(sum.tasks_verified_done || 0);
  const doneCount = Number(sum.tasks_done || 0);
  const activeAgents = Number(sum.active_agents || 0);
  const unavailableKey = snapshot && Array.isArray(snapshot.unavailable_surfaces)
    ? [...snapshot.unavailable_surfaces].map((s) => String(s || '')).filter(Boolean).sort().join(',')
    : '';
  const commitSha = String((manifold && (manifold.commit_sha || manifold.selected_rev)) || '');
  const treeSha = String((manifold && manifold.tree_sha) || '');
  const revCount = manifold && Array.isArray(manifold.revisions) ? manifold.revisions.length : 0;
  const compCount = manifold && Array.isArray(manifold.components) ? manifold.components.length : 0;
  const edgeCount = manifold && Array.isArray(manifold.edges) ? manifold.edges.length : 0;
  return `${org}|${r}|${watermark}|${taskCount}:${eventCount}:${doneCount}:${verifiedDone}:${activeAgents}|${unavailableKey}|${commitSha}|${treeSha}|${revCount}:${compCount}:${edgeCount}`;
}

export const CANONICAL_SDLC_SNAPSHOT_SCHEMA = 'darkmatter.sdlc_snapshot.v1';
export const CANONICAL_FLEET_OVERVIEW_SCHEMA = 'darkmatter.fleet_overview.v1';
export const CANONICAL_ORG_ASSURANCE_INDEX_SCHEMA = 'darkmatter.org_assurance_index.v1';

/**
 * Spatially binds hosted darkmatter.sdlc_snapshot.v1 observations, topology
 * bindings, and signal rollups onto a darkmatter.manifold.v1 projection without
 * ever altering verification readiness truth (grants_readiness is always false).
 */
export function bindSdlcSnapshotToManifold(manifold, sdlcSnapshot) {
  if (!manifold || typeof manifold !== 'object') return manifold;
  const snap = sdlcSnapshot && typeof sdlcSnapshot === 'object' ? sdlcSnapshot : null;
  if (!snap) return manifold;

  const observations = Array.isArray(snap.observations) ? snap.observations : [];
  const topology = Array.isArray(snap.topology_bindings) ? snap.topology_bindings : [];
  const rollups = Array.isArray(snap.signal_rollups) ? snap.signal_rollups : [];
  const degradedExtensions = Array.isArray(snap.degraded_extensions) ? snap.degraded_extensions : [];
  const unavailableSurfaces = Array.isArray(snap.unavailable_surfaces) ? snap.unavailable_surfaces : [];
  const degradedReads = Array.isArray(snap.degraded_reads) ? snap.degraded_reads : [];
  const headCommit = String(manifold.commit_sha || manifold.selected_rev || '').trim().toLowerCase();

  const comps = Array.isArray(manifold.components) ? manifold.components : [];
  const compIds = new Set(comps.map((c) => stripCompPrefixGlobal((c && (c.id || c.canonical_id)) || '')).filter(Boolean));
  const byComponent = new Map();
  const pushCompSignal = (compId, entry) => {
    if (!compId) return;
    if (!byComponent.has(compId)) byComponent.set(compId, []);
    const bucket = byComponent.get(compId);
    if (bucket.length < 32) bucket.push(entry);
  };

  for (const tb of topology) {
    if (!tb || typeof tb !== 'object') continue;
    const hintPath = String((tb.payload && (tb.payload.component_id || tb.payload.path)) || tb.binding_key || '');
    const compId = compIds.has(hintPath) ? hintPath : componentIdForGitHubPath(hintPath, compIds);
    pushCompSignal(compId, {
      kind: 'topology',
      extension_id: String(tb.extension_id || ''),
      binding_key: String(tb.binding_key || ''),
      binding_kind: String(tb.binding_kind || ''),
      environment: tb.environment || null,
      commit_sha: tb.commit_sha || null,
      hash_alg: tb.hash_alg || 'sha1',
      branch: tb.branch || null,
      tag: tb.tag || null,
      trust_class: String(tb.trust_class || 'producer_asserted'),
      grants_readiness: false,
    });
  }

  for (const obs of observations) {
    if (!obs || typeof obs !== 'object') continue;
    const hintPath = String((obs.payload && (obs.payload.component_id || obs.payload.path || obs.payload.service)) || '');
    const compId = hintPath
      ? (compIds.has(hintPath) ? hintPath : componentIdForGitHubPath(hintPath, compIds))
      : (compIds.has('repo/root') ? 'repo/root' : (Array.from(compIds)[0] || 'repo/root'));
    pushCompSignal(compId, {
      kind: 'observation',
      extension_id: String(obs.extension_id || ''),
      extension_kind: String(obs.extension_kind || ''),
      observation_id: String(obs.observation_id || ''),
      status: String(obs.status || 'observed'),
      commit_sha: String(obs.commit_sha || ''),
      hash_alg: String(obs.hash_alg || 'sha1'),
      branch: obs.branch || null,
      tag: obs.tag || null,
      matches_head: Boolean(headCommit && String(obs.commit_sha || '').toLowerCase() === headCommit),
      trust_class: String(obs.trust_class || 'producer_asserted'),
      grants_readiness: false,
    });
  }

  const boundComponents = comps.map((c) => {
    const cid = stripCompPrefixGlobal((c && (c.id || c.canonical_id)) || '');
    const signals = byComponent.get(cid) || [];
    if (signals.length === 0) return c;
    return Object.assign({}, c, {
      sdlc_signals: signals,
      sdlc_grants_readiness: false,
    });
  });

  return Object.assign({}, manifold, {
    components: boundComponents,
    sdlc_overlay: {
      schema_version: CANONICAL_SDLC_SNAPSHOT_SCHEMA,
      read_only: true,
      grants_readiness: false,
      capability_unavailable: snap.capability_unavailable === true,
      freshness: String((snap.source && snap.source.freshness) || (snap.capability_unavailable ? 'unavailable' : 'live')),
      extension_count: Array.isArray(snap.extensions) ? snap.extensions.length : 0,
      observation_count: observations.length,
      topology_count: topology.length,
      rollup_count: rollups.length,
      unavailable_surfaces: unavailableSurfaces,
      degraded_reads: degradedReads,
      degraded_extensions: degradedExtensions,
      anchored_head_observations: observations.filter((o) => headCommit && String(o.commit_sha || '').toLowerCase() === headCommit).length,
    },
  });
}

export function createCloudSourceFreeAdapter(options = {}) {
  const getAuthContext = typeof options.getAuthContext === 'function'
    ? options.getAuthContext
    : () => ({ authenticated: false, organizationId: '', repositories: [] });
  const edgePost = typeof options.edgePost === 'function'
    ? options.edgePost
    : () => Promise.reject(new Error('edge_post_unavailable'));
  const onAuthRevoked = typeof options.onAuthRevoked === 'function'
    ? options.onAuthRevoked
    : () => {};
  const getHostMenuActions = typeof options.getHostMenuActions === 'function'
    ? options.getHostMenuActions
    : () => [];
  const resolveOrganizationId = typeof options.resolveOrganizationId === 'function'
    ? options.resolveOrganizationId
    : null;
  const viewerRoleOpt = String(options.viewerRole || '').trim().toLowerCase();
  // Overseers default to enableBrowserGitHubSource = false unless explicitly forced (#690).
  const browserSourceEnabled = viewerRoleOpt === 'overseer'
    ? (options.enableBrowserGitHubSource === true && options.forceOverseerBrowserSource === true)
    : options.enableBrowserGitHubSource === true;
  const getProviderToken = typeof options.getProviderToken === 'function'
    ? options.getProviderToken
    : () => null;
  const hasRepoScopeFn = typeof options.hasRepoScope === 'function'
    ? options.hasRepoScope
    : null;
  const requestSourceAuthorizationFn = typeof options.requestSourceAuthorization === 'function'
    ? options.requestSourceAuthorization
    : null;
  const githubFetchFn = typeof options.githubFetch === 'function'
    ? options.githubFetch
    : (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function'
      ? (url, init) => globalThis.fetch(url, init)
      : null);
  const parityApi = options.parityApi || (typeof globalThis !== 'undefined' ? globalThis.DarkmatterCloudParity : null);
  const normalizeManifoldFn = typeof options.normalizeManifold === 'function'
    ? options.normalizeManifold
    : (repoId, latestResp, overviewPayload, deltaPayload, opts, reposList) => {
        const adminApp = typeof globalThis !== 'undefined' ? globalThis.DecapodAdminApp : null;
        if (adminApp && typeof adminApp.normalizeCloudManifoldPayload === 'function') {
          return adminApp.normalizeCloudManifoldPayload(repoId, latestResp, overviewPayload, deltaPayload, opts, reposList);
        }
        return overviewPayload ? Object.assign({}, overviewPayload, {
          schema_version: 'darkmatter.manifold.v1',
          read_only: true,
          commit_sha: String((latestResp && latestResp.commit_sha) || ''),
          tree_sha: String((latestResp && latestResp.tree_sha) || ''),
        }) : null;
      };

  const manifoldCacheTtlMs = (typeof options.manifoldCacheTtlMs === 'number' && Number.isFinite(options.manifoldCacheTtlMs) && options.manifoldCacheTtlMs >= 0)
    ? options.manifoldCacheTtlMs
    : 5000;
  const nowMs = typeof options.nowMs === 'function' ? options.nowMs : () => Date.now();
  let requestEpoch = 1;
  let requestSeq = 0;
  let frozen = false;
  let activeAbortController = typeof AbortController === 'function' ? new AbortController() : null;
  const inFlightRequests = new Map();
  const structuralProjectionMeta = new Map();
  const snapshotCache = new Map();
  const sdlcSnapshotCache = new Map();
  const manifoldCache = new Map();
  const githubTreeCache = new Map();
  const githubSourceCache = new Map();
  const githubDiffCache = new Map();
  const githubSymbolCache = new Map();
  const githubCommitCache = new Map();
  const lastFingerprintByKey = new Map();
  const latestSeqByKey = new Map();
  let lastPushedFingerprint = '';
  const telemetry = {
    coalescedReadCount: 0,
    deduplicatedObservationCount: 0,
    staleFencedCount: 0,
  };
  const connectionState = {
    status: 'live',
    consecutiveFailures: 0,
    retryAfterMs: 0,
    lastVerifiedAt: null,
    lastErrorCode: null,
  };
  let investigationStore = (parityApi && typeof parityApi.createSessionInvestigationStore === 'function')
    ? parityApi.createSessionInvestigationStore()
    : null;

  function scopeKey(orgId, repoId, suffix) {
    const base = `${String(orgId || '')}:${String(repoId || '')}`;
    return suffix ? `${base}:${String(suffix)}` : base;
  }

  function recordTransientFailure(err) {
    connectionState.consecutiveFailures += 1;
    const retryAfterSec = err && Number.isFinite(err.retryAfterSec) ? Number(err.retryAfterSec) : 0;
    const expMs = Math.min(30000, 1000 * Math.pow(2, Math.min(5, connectionState.consecutiveFailures - 1)));
    connectionState.retryAfterMs = Math.max(expMs, retryAfterSec * 1000);
    connectionState.status = 'reconnecting';
    connectionState.lastErrorCode = String((err && (err.code || err.message)) || 'transient_unavailable');
  }

  function recordObservationSuccess() {
    connectionState.status = 'live';
    connectionState.consecutiveFailures = 0;
    connectionState.retryAfterMs = 0;
    connectionState.lastErrorCode = null;
    connectionState.lastVerifiedAt = new Date().toISOString();
  }

  const capabilityBoundary = (parityApi && parityApi.HOSTED_CAPABILITY_BOUNDARY) ||
    'Darkmatter on the web provides source-free structural and governance inspection only; local execution, filesystem access, and provider model runs remain in local Darkmatter.';

  const capabilities = Object.freeze({
    local_execution_available: false,
    local_filesystem_available: false,
    provider_model_execution_available: false,
    source_free: true,
    browser_source_available: browserSourceEnabled,
    read_only: true,
    capability_boundary: capabilityBoundary,
  });

  function currentAbortSignal() {
    return activeAbortController ? activeAbortController.signal : null;
  }

  function handleRevocation(err, meta) {
    if (!isRevocationError(err)) return;
    resetProtectedState(String(err.code || err.message || 'auth_revoked'));
    try {
      onAuthRevoked(Object.assign({
        status: err.status || 403,
        code: String(err.code || err.message || 'authorization_denied'),
      }, meta || {}));
    } catch (_) { /* ignore */ }
  }

  async function resolveOrgId(repoId, reqOpts) {
    const ctx = getAuthContext() || {};
    const target = String(repoId || '').trim();
    const allRepos = [
      ...(Array.isArray(ctx.allRepositories) ? ctx.allRepositories : []),
      ...(Array.isArray(ctx.repositories) ? ctx.repositories : []),
    ];
    if (target) {
      const found = allRepos.find((r) => r && (
        r.id === target || r.project_id === target || r.repo_id === target || r.repo_key === target
      ));
      const foundOrg = found && (found.cloud_org_id || found.organization_id);
      if (foundOrg) return String(foundOrg);
    }
    if (ctx.organizationId) return String(ctx.organizationId);
    if (resolveOrganizationId) {
      const resolved = await resolveOrganizationId(repoId, reqOpts);
      if (resolved) return String(resolved);
    }
    return '';
  }

  function deduplicateInFlight(key, factory) {
    if (inFlightRequests.has(key)) {
      telemetry.coalescedReadCount += 1;
      return inFlightRequests.get(key);
    }
    const promise = Promise.resolve()
      .then(factory)
      .finally(() => {
        if (inFlightRequests.get(key) === promise) {
          inFlightRequests.delete(key);
        }
      });
    inFlightRequests.set(key, promise);
    return promise;
  }

  async function fetchSnapshot(repoId, fetchOpts = {}) {
    const myEpoch = requestEpoch;
    const ctx = getAuthContext() || {};
    if (!ctx.authenticated) {
      throw makeAbortError();
    }
    const targetRepoId = String(repoId || '');
    if (!targetRepoId) {
      return {
        schema_version: 'darkmatter.snapshot.v1',
        generated_at: new Date().toISOString(),
        source: {
          mode: 'cloud',
          repository: String(ctx.organizationLabel || 'Darkmatter'),
          freshness: 'live',
          watermark: '0',
          read_only: true,
          notice: 'Connect a repository to observe live agent activity.',
        },
        summary: {},
        tasks: [],
        events: [],
        agents: [],
        workspaces: [],
        proofs: [],
        knowledge: [],
        relations: [],
      };
    }

    const combined = combineSignals(currentAbortSignal(), fetchOpts.signal || null);
    try {
      const reqOpts = { sessionEpoch: ctx.sessionEpoch, signal: combined.signal };
      const orgId = String(fetchOpts.organizationId || (await resolveOrgId(targetRepoId, reqOpts)));
      if (myEpoch !== requestEpoch || (combined.signal && combined.signal.aborted)) {
        telemetry.staleFencedCount += 1;
        throw makeAbortError();
      }
      if (!orgId) throw new Error('repository_not_found');

      const cacheKey = scopeKey(orgId, targetRepoId);
      if (frozen && fetchOpts.forceRefresh !== true && fetchOpts.bypassDedupe !== true && snapshotCache.has(cacheKey)) {
        telemetry.deduplicatedObservationCount += 1;
        return snapshotCache.get(cacheKey);
      }

      const dedupeKey = `snap:${myEpoch}:${cacheKey}`;
      const runFetch = async () => {
        const mySeq = ++requestSeq;
        const seqKey = `snap:${cacheKey}`;
        latestSeqByKey.set(seqKey, mySeq);
        try {
          const firstPage = await edgePost('repo-snapshot', {
            version: 1,
            organization_id: orgId,
            project_id: targetRepoId,
            task_limit: 500,
            event_limit: 500,
          }, reqOpts);
          const snap = firstPage && typeof firstPage === 'object' ? { ...firstPage } : firstPage;
          const unavailableSurfaceSet = new Set();
          const degradedReadMap = new Map();
          const collectDegradedMetadata = (page) => {
            if (!page || typeof page !== 'object') return;
            if (Array.isArray(page.unavailable_surfaces)) {
              for (const s of page.unavailable_surfaces) {
                const clean = String(s || '').trim();
                if (clean) unavailableSurfaceSet.add(clean);
              }
            }
            if (Array.isArray(page.degraded_reads)) {
              for (const entry of page.degraded_reads) {
                if (!entry || typeof entry !== 'object') continue;
                const surface = String(entry.surface || '').trim();
                const relation = String(entry.relation || '').trim();
                const reason = String(entry.reason || 'read_failed').trim();
                const pgCode = entry.pg_code ? String(entry.pg_code).trim() : null;
                if (surface) unavailableSurfaceSet.add(surface);
                const key = `${surface}|${relation}|${reason}|${pgCode || ''}`;
                if (!degradedReadMap.has(key)) {
                  degradedReadMap.set(key, { surface, relation, reason, pg_code: pgCode });
                }
              }
            }
          };
          collectDegradedMetadata(snap);
          // Follow bounded server keyset cursors when supported (migration 108+ and shard parity),
          // preserving strict backward compatibility with pre-108 servers that omit `pagination.*.next_cursor`.
          if (snap && snap.pagination && typeof snap.pagination === 'object') {
            const mergeUnique = (existing, incoming, keyFn) => {
              const out = Array.isArray(existing) ? [...existing] : [];
              const seen = new Set(out.map(keyFn));
              for (const item of Array.isArray(incoming) ? incoming : []) {
                const k = keyFn(item);
                if (!seen.has(k)) {
                  seen.add(k);
                  out.push(item);
                }
              }
              return out;
            };
            const maxExtraPages = 10;
            let pageNum = 0;
            let taskCursor = snap.pagination.tasks?.next_cursor || null;
            let eventCursor = snap.pagination.events?.next_cursor || null;
            let knowledgeCursor = snap.pagination.knowledge?.next_cursor || null;
            let relationsCursor = snap.pagination.relations?.next_cursor || null;
            let tasksHasMore = Boolean(snap.pagination.tasks?.has_more || snap.pagination.tasks?.truncated || taskCursor);
            let eventsHasMore = Boolean(snap.pagination.events?.has_more || snap.pagination.events?.truncated || eventCursor);
            let knowledgeHasMore = Boolean(snap.pagination.knowledge?.has_more || snap.pagination.knowledge?.truncated || knowledgeCursor);
            let relationsHasMore = Boolean(snap.pagination.relations?.has_more || snap.pagination.relations?.truncated || relationsCursor);
            let allTasks = Array.isArray(snap.tasks) ? [...snap.tasks] : [];
            let allEvents = Array.isArray(snap.events) ? [...snap.events] : [];
            let allKnowledge = Array.isArray(snap.knowledge) ? [...snap.knowledge] : [];
            let allRelations = Array.isArray(snap.relations) ? [...snap.relations] : [];
            while (pageNum < maxExtraPages && (taskCursor || eventCursor || knowledgeCursor || relationsCursor)) {
              if (myEpoch !== requestEpoch || (combined.signal && combined.signal.aborted)) {
                telemetry.staleFencedCount += 1;
                throw makeAbortError();
              }
              pageNum += 1;
              const pageBody = {
                version: 1,
                organization_id: orgId,
                project_id: targetRepoId,
                task_limit: taskCursor ? 500 : 1,
                event_limit: eventCursor ? 500 : 1,
                knowledge_limit: knowledgeCursor ? 500 : 1,
                relations_limit: relationsCursor ? 500 : 1,
              };
              if (taskCursor) pageBody.task_cursor = taskCursor;
              if (eventCursor) pageBody.event_cursor = eventCursor;
              if (knowledgeCursor) pageBody.knowledge_cursor = knowledgeCursor;
              if (relationsCursor) pageBody.relations_cursor = relationsCursor;
              const nextPage = await edgePost('repo-snapshot', pageBody, reqOpts);
              collectDegradedMetadata(nextPage);
              if (taskCursor) {
                allTasks = mergeUnique(allTasks, nextPage?.tasks, (t) => String(t?.id || ''));
                taskCursor = nextPage?.pagination?.tasks?.next_cursor || null;
                tasksHasMore = Boolean(nextPage?.pagination?.tasks?.has_more || nextPage?.pagination?.tasks?.truncated || taskCursor);
              }
              if (eventCursor) {
                allEvents = mergeUnique(allEvents, nextPage?.events, (e) => String(e?.event_id || e?.seq || ''));
                eventCursor = nextPage?.pagination?.events?.next_cursor || null;
                eventsHasMore = Boolean(nextPage?.pagination?.events?.has_more || nextPage?.pagination?.events?.truncated || eventCursor);
              }
              if (knowledgeCursor) {
                allKnowledge = mergeUnique(allKnowledge, nextPage?.knowledge, (k) => String(k?.id || ''));
                knowledgeCursor = nextPage?.pagination?.knowledge?.next_cursor || null;
                knowledgeHasMore = Boolean(nextPage?.pagination?.knowledge?.has_more || nextPage?.pagination?.knowledge?.truncated || knowledgeCursor);
              }
              if (relationsCursor) {
                allRelations = mergeUnique(allRelations, nextPage?.relations, (r) => `${r?.edge_type || ''}|${r?.source_id || ''}|${r?.target_id || ''}`);
                relationsCursor = nextPage?.pagination?.relations?.next_cursor || null;
                relationsHasMore = Boolean(nextPage?.pagination?.relations?.has_more || nextPage?.pagination?.relations?.truncated || relationsCursor);
              }
            }
            snap.tasks = allTasks;
            snap.events = allEvents;
            snap.knowledge = allKnowledge;
            snap.relations = allRelations;
            const totalEvents = Number(snap.summary?.event_count ?? snap.window?.total_events ?? allEvents.length);
            const totalTasks = Number(snap.summary?.tasks_total ?? allTasks.length);
            const totalKnowledge = Number(snap.summary?.knowledge_count ?? allKnowledge.length);
            const totalRelations = Number(snap.summary?.relations_count ?? allRelations.length);
            const tasksTruncated = Boolean(taskCursor) || tasksHasMore || allTasks.length < totalTasks;
            const eventsTruncated = Boolean(eventCursor) || eventsHasMore || allEvents.length < totalEvents;
            const knowledgeTruncated = Boolean(knowledgeCursor) || knowledgeHasMore || allKnowledge.length < totalKnowledge;
            const relationsTruncated = Boolean(relationsCursor) || relationsHasMore || allRelations.length < totalRelations;
            snap.pagination = {
              ...snap.pagination,
              tasks: { total: totalTasks, loaded: allTasks.length, has_more: tasksTruncated, truncated: tasksTruncated, next_cursor: taskCursor },
              events: { total: totalEvents, loaded: allEvents.length, has_more: eventsTruncated, truncated: eventsTruncated, next_cursor: eventCursor },
              knowledge: { total: totalKnowledge, loaded: allKnowledge.length, has_more: knowledgeTruncated, truncated: knowledgeTruncated, next_cursor: knowledgeCursor },
              relations: { total: totalRelations, loaded: allRelations.length, has_more: relationsTruncated, truncated: relationsTruncated, next_cursor: relationsCursor },
            };
            if (snap.window && typeof snap.window === 'object') {
              snap.window = {
                ...snap.window,
                observed_events: allEvents.length,
                total_events: totalEvents,
                bounded: eventsTruncated,
              };
            }
          } else if (snap && typeof snap === 'object') {
            const tasksArr = Array.isArray(snap.tasks) ? snap.tasks : [];
            const eventsArr = Array.isArray(snap.events) ? snap.events : [];
            const knowledgeArr = Array.isArray(snap.knowledge) ? snap.knowledge : [];
            const relationsArr = Array.isArray(snap.relations) ? snap.relations : [];
            const totalTasks = Number(snap.summary?.tasks_total ?? tasksArr.length);
            const totalEvents = Number(snap.summary?.event_count ?? snap.window?.total_events ?? eventsArr.length);
            const totalKnowledge = Number(snap.summary?.knowledge_count ?? knowledgeArr.length);
            const totalRelations = Number(snap.summary?.relations_count ?? relationsArr.length);
            snap.pagination = {
              tasks: { total: totalTasks, loaded: tasksArr.length, has_more: tasksArr.length < totalTasks, truncated: tasksArr.length < totalTasks, next_cursor: null },
              events: { total: totalEvents, loaded: eventsArr.length, has_more: eventsArr.length < totalEvents, truncated: eventsArr.length < totalEvents, next_cursor: null },
              knowledge: { total: totalKnowledge, loaded: knowledgeArr.length, has_more: knowledgeArr.length < totalKnowledge, truncated: knowledgeArr.length < totalKnowledge, next_cursor: null },
              relations: { total: totalRelations, loaded: relationsArr.length, has_more: relationsArr.length < totalRelations, truncated: relationsArr.length < totalRelations, next_cursor: null },
            };
          }
          if (snap && typeof snap === 'object') {
            const unavailableSurfaces = Array.from(unavailableSurfaceSet).sort();
            const degradedReads = Array.from(degradedReadMap.values());
            if (unavailableSurfaces.length > 0 || degradedReads.length > 0) {
              snap.unavailable_surfaces = unavailableSurfaces;
              snap.degraded_reads = degradedReads;
              snap.degraded = true;
              if (snap.source && typeof snap.source === 'object') {
                const notice = snap.source.notice
                  ? String(snap.source.notice)
                  : `Partial snapshot: unavailable surfaces (${unavailableSurfaces.join(', ')}).`;
                snap.source = {
                  ...snap.source,
                  freshness: 'degraded',
                  degraded_surfaces: unavailableSurfaces,
                  notice,
                };
              }
            }
          }
          if (myEpoch !== requestEpoch || (combined.signal && combined.signal.aborted)) {
            telemetry.staleFencedCount += 1;
            throw makeAbortError();
          }
          if ((latestSeqByKey.get(seqKey) || 0) > mySeq) {
            telemetry.staleFencedCount += 1;
            if (snapshotCache.has(cacheKey)) return snapshotCache.get(cacheKey);
            throw makeAbortError();
          }
          const fp = computeDataFingerprint({ organizationId: orgId, repoId: targetRepoId, snapshot: snap });
          const prevFp = lastFingerprintByKey.get(seqKey);
          if (prevFp && prevFp === fp && snapshotCache.has(cacheKey)) {
            telemetry.deduplicatedObservationCount += 1;
            recordObservationSuccess();
            return snapshotCache.get(cacheKey);
          }
          lastFingerprintByKey.set(seqKey, fp);
          snapshotCache.set(cacheKey, snap);
          recordObservationSuccess();
          return snap;
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          if (isRevocationError(err)) {
            handleRevocation(err, { repoId: targetRepoId, orgId, source: 'repo-snapshot' });
          } else {
            recordTransientFailure(err);
          }
          throw err;
        }
      };

      return fetchOpts.bypassDedupe === true ? await runFetch() : await deduplicateInFlight(dedupeKey, runFetch);
    } finally {
      combined.cleanup();
    }
  }

  async function fetchManifold(repoId, fetchOpts = {}) {
    return (await fetchManifoldObservation(repoId, fetchOpts)).value;
  }

  async function fetchManifoldObservation(repoId, fetchOpts = {}) {
    const unobserved = { status: 'transport_unavailable', value: null };
    const observed = (value) => ({ status: 'observed', value });
    const myEpoch = requestEpoch;
    const ctx = getAuthContext() || {};
    if (!ctx.authenticated) {
      throw makeAbortError();
    }
    const targetRepoId = String(repoId || '');
    if (!targetRepoId || targetRepoId === '__horizon__') return unobserved;

    const revInput = typeof fetchOpts.rev === 'string' ? fetchOpts.rev.trim().toLowerCase() : '';
    const requestedRev = revInput === 'head' ? '' : revInput;
    if (requestedRev && !/^[0-9a-f]{7,40}$/.test(requestedRev)) return unobserved;
    const requestedCompare = typeof fetchOpts.compare === 'string' ? fetchOpts.compare.trim().toLowerCase() : '';
    const forceRefresh = fetchOpts.forceRefresh === true;
    const callerSignal = fetchOpts.signal || null;
    if (callerSignal && callerSignal.aborted) {
      throw makeAbortError();
    }

    const combined = combineSignals(currentAbortSignal(), callerSignal);
    try {
      const resolveOpts = { sessionEpoch: ctx.sessionEpoch, signal: combined.signal };
      const orgId = String(fetchOpts.organizationId || (await resolveOrgId(targetRepoId, resolveOpts)));
      if (myEpoch !== requestEpoch || (combined.signal && combined.signal.aborted)) {
        telemetry.staleFencedCount += 1;
        throw makeAbortError();
      }
      if (!orgId) return unobserved;

      const revSegment = requestedRev || 'latest';
      const compareSegment = requestedCompare ? `:${requestedCompare}` : '';
      const cacheKey = `${orgId}:${targetRepoId}:${revSegment}${compareSegment}`;
      const latestCacheKey = `${orgId}:${targetRepoId}:latest`;
      const now = nowMs();

      if (frozen && !forceRefresh && fetchOpts.bypassDedupe !== true) {
        const frozenEntry = manifoldCache.get(cacheKey);
        if (frozenEntry && frozenEntry.epoch === myEpoch && frozenEntry.value) {
          telemetry.deduplicatedObservationCount += 1;
          return observed(frozenEntry.value);
        }
      }

      if (!forceRefresh && manifoldCacheTtlMs > 0) {
        const directCached = manifoldCache.get(cacheKey);
        if (directCached && directCached.epoch === myEpoch && now < directCached.expiresAt) {
          telemetry.deduplicatedObservationCount += 1;
          return observed(directCached.value);
        }
        if (directCached && (directCached.epoch !== myEpoch || now >= directCached.expiresAt)) {
          manifoldCache.delete(cacheKey);
        }
        if (FULL_GIT_SHA.test(requestedRev) && !requestedCompare) {
          const latestCached = manifoldCache.get(latestCacheKey);
          if (latestCached && latestCached.epoch === myEpoch && now < latestCached.expiresAt && latestCached.value) {
            const latestSha = String(latestCached.value.commit_sha || latestCached.value.selected_rev || '').toLowerCase();
            if (latestSha === requestedRev) {
              telemetry.deduplicatedObservationCount += 1;
              return observed(latestCached.value);
            }
          }
        }
      }

      const sharedSignal = currentAbortSignal();
      const sharedReqOpts = { sessionEpoch: ctx.sessionEpoch, signal: sharedSignal };
      const dedupeKey = `mf:${myEpoch}:${cacheKey}`;

      const runManifoldFetch = async () => {
        const mySeq = ++requestSeq;
        const seqKey = `mf:${cacheKey}`;
        latestSeqByKey.set(seqKey, mySeq);
        let latestResp;
        try {
          latestResp = await edgePost('repo-structural-projection', {
            version: 1,
            organization_id: orgId,
            project_id: targetRepoId,
            action: 'latest',
          }, sharedReqOpts);
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          if (isRevocationError(err)) {
            handleRevocation(err, { repoId: targetRepoId, orgId, source: 'repo-structural-projection' });
            throw err;
          }
          recordTransientFailure(err);
          return unobserved;
        }
        if (myEpoch !== requestEpoch || (sharedSignal && sharedSignal.aborted)) {
          telemetry.staleFencedCount += 1;
          throw makeAbortError();
        }
        if ((latestSeqByKey.get(seqKey) || 0) > mySeq) {
          telemetry.staleFencedCount += 1;
          const existing = manifoldCache.get(cacheKey);
          return existing ? observed(existing.value) : unobserved;
        }
        if (!latestResp || latestResp.status !== 'ok' || !latestResp.overview) {
          structuralProjectionMeta.delete(scopeKey(orgId, targetRepoId));
          // The RPC returns canonical scope IDs, which can differ from request
          // aliases. Only its explicit absence result represents publication state.
          return latestResp?.status === 'not_published' && latestResp.overview === null &&
            latestResp.organization_id && latestResp.project_id
            ? { status: 'not_published', value: null }
            : unobserved;
        }

        let activeCommit = String(latestResp.commit_sha || '');
        let activeTree = String(latestResp.tree_sha || '');
        if (!FULL_GIT_SHA.test(activeCommit) || !FULL_GIT_SHA.test(activeTree)) return unobserved;

        let overviewPayload = latestResp.overview;
        let selectedEnvelope = latestResp;
        const availableUnits = Array.isArray(latestResp.available_units) ? latestResp.available_units : [];
        let availableRevs = Array.isArray(latestResp.available_revisions) ? [...latestResp.available_revisions] : [];
        let revCursor = typeof latestResp.next_revisions_cursor === 'string' && latestResp.next_revisions_cursor
          ? latestResp.next_revisions_cursor
          : null;
        let revPages = 0;
        const maxRevPages = 10;
        const seenRevShas = new Set(availableRevs.map((r) => String(r?.commit_sha || '').toLowerCase()).filter(Boolean));
        while (revCursor && revPages < maxRevPages) {
          if (myEpoch !== requestEpoch || (sharedSignal && sharedSignal.aborted)) {
            telemetry.staleFencedCount += 1;
            throw makeAbortError();
          }
          revPages += 1;
          try {
            const moreResp = await edgePost('repo-structural-projection', {
              version: 1,
              organization_id: orgId,
              project_id: targetRepoId,
              action: 'latest',
              revisions_cursor: revCursor,
              revisions_limit: 200,
            }, sharedReqOpts);
            const extraRevs = Array.isArray(moreResp?.available_revisions) ? moreResp.available_revisions : [];
            for (const row of extraRevs) {
              const sha = String(row?.commit_sha || '').toLowerCase();
              if (sha && !seenRevShas.has(sha)) {
                seenRevShas.add(sha);
                availableRevs.push(row);
              }
            }
            revCursor = typeof moreResp?.next_revisions_cursor === 'string' && moreResp.next_revisions_cursor
              ? moreResp.next_revisions_cursor
              : null;
          } catch (err) {
            if (err && err.name === 'AbortError') throw err;
            break;
          }
        }
        const totalRevisionsReported = Number.isFinite(Number(latestResp.total_revisions))
          ? Number(latestResp.total_revisions)
          : availableRevs.length;
        const revisionsTruncated = Boolean(revCursor) || availableRevs.length < totalRevisionsReported;
        let deltaPayload = null;
        const matchesUnit = (unit, kind, key, commit, tree) =>
          unit && unit.status === 'ok' && unit.payload &&
          latestResp.organization_id && unit.organization_id === latestResp.organization_id &&
          latestResp.project_id && unit.project_id === latestResp.project_id &&
          unit.unit_kind === kind && unit.unit_key === key &&
          unit.commit_sha === commit && unit.tree_sha === tree;

        if (requestedRev) {
          const candidates = new Map([[activeCommit, activeTree]]);
          for (const revision of availableRevs) {
            if (!revision || !FULL_GIT_SHA.test(revision.commit_sha) || !FULL_GIT_SHA.test(revision.tree_sha)) continue;
            const previousTree = candidates.get(revision.commit_sha);
            candidates.set(revision.commit_sha, previousTree === undefined || previousTree === revision.tree_sha ? revision.tree_sha : '');
          }
          const matches = [...candidates].filter(([commit]) => commit.startsWith(requestedRev));
          if (matches.length === 0) {
            return latestResp.organization_id && latestResp.project_id
              ? { status: 'unpublished_revision', value: null }
              : unobserved;
          }
          if (matches.length !== 1 || !matches[0][1]) return unobserved;
          const [[commit, tree]] = matches;
          if (commit !== activeCommit) {
            try {
              const historical = await edgePost('repo-structural-projection', {
                version: 1,
                organization_id: orgId,
                project_id: targetRepoId,
                action: 'unit',
                unit_kind: 'overview',
                commit_sha: commit,
                unit_key: 'overview',
                expected_tree_sha: tree,
              }, sharedReqOpts);
              if (!matchesUnit(historical, 'overview', 'overview', commit, tree)) return unobserved;
              activeCommit = commit;
              activeTree = tree;
              selectedEnvelope = historical;
              overviewPayload = historical.payload;
            } catch (err) {
              if (err && err.name === 'AbortError') throw err;
              if (isRevocationError(err)) {
                handleRevocation(err, { repoId: targetRepoId, orgId, source: 'repo-structural-projection' });
                throw err;
              }
              return unobserved;
            }
          }
        }

        const deltaMeta = availableUnits.find((u) =>
          u && u.unit_kind === 'delta' && String(u.commit_sha || '').toLowerCase() === activeCommit.toLowerCase()
        );
        if (deltaMeta && deltaMeta.unit_key) {
          try {
            const deltaResp = await edgePost('repo-structural-projection', {
              version: 1,
              organization_id: orgId,
              project_id: targetRepoId,
              action: 'unit',
              unit_kind: 'delta',
              commit_sha: activeCommit,
              unit_key: deltaMeta.unit_key,
              expected_tree_sha: activeTree,
            }, sharedReqOpts);
            if (matchesUnit(deltaResp, 'delta', deltaMeta.unit_key, activeCommit, activeTree)) {
              deltaPayload = deltaResp.payload;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') throw err;
            if (isRevocationError(err)) {
              handleRevocation(err, { repoId: targetRepoId, orgId, source: 'repo-structural-projection' });
              throw err;
            }
          }
        }

        if (myEpoch !== requestEpoch || (sharedSignal && sharedSignal.aborted)) {
          telemetry.staleFencedCount += 1;
          throw makeAbortError();
        }
        if ((latestSeqByKey.get(seqKey) || 0) > mySeq) {
          telemetry.staleFencedCount += 1;
          const existing = manifoldCache.get(cacheKey);
          return existing ? observed(existing.value) : unobserved;
        }

        structuralProjectionMeta.set(scopeKey(orgId, targetRepoId), {
          orgId,
          commit_sha: activeCommit,
          tree_sha: activeTree,
          available_units: availableUnits,
          available_revisions: availableRevs,
        });
        const selected = Object.assign({}, selectedEnvelope, { available_units: availableUnits, available_revisions: availableRevs });
        const selectedOpts = Object.assign({}, fetchOpts, { rev: activeCommit });
        const repos = Array.isArray(ctx.repositories) ? ctx.repositories : [];
        const manifold = normalizeManifoldFn(targetRepoId, selected, overviewPayload, deltaPayload, selectedOpts, repos);
        if (!manifold || manifold.commit_sha !== activeCommit || manifold.tree_sha !== activeTree) return unobserved;
        const chain = publishedProjectionChain(selectedEnvelope, availableRevs, overviewPayload.revisions, {
          pinned: Boolean(requestedRev),
          truncated: revisionsTruncated,
          paginated: latestResp.total_revisions !== undefined && latestResp.total_revisions !== null,
        });
        const normalized = { ...manifold, published_epoch_chain: chain };
        if (myEpoch === requestEpoch) {
          const fp = computeDataFingerprint({ organizationId: orgId, repoId: targetRepoId, manifold: normalized }) + JSON.stringify(chain);
          const prevFp = lastFingerprintByKey.get(seqKey);
          const existingEntry = manifoldCache.get(cacheKey);
          if (prevFp && prevFp === fp && existingEntry && existingEntry.epoch === myEpoch && existingEntry.value) {
            telemetry.deduplicatedObservationCount += 1;
            if (manifoldCacheTtlMs > 0) {
              existingEntry.expiresAt = nowMs() + manifoldCacheTtlMs;
            }
            recordObservationSuccess();
            return observed(existingEntry.value);
          }
          lastFingerprintByKey.set(seqKey, fp);
          if (manifoldCacheTtlMs > 0) {
            manifoldCache.set(cacheKey, {
              value: normalized,
              expiresAt: nowMs() + manifoldCacheTtlMs,
              epoch: myEpoch,
            });
          }
          recordObservationSuccess();
        }
        return observed(normalized);
      };

      const result = (forceRefresh || fetchOpts.bypassDedupe === true)
        ? await runManifoldFetch()
        : await deduplicateInFlight(dedupeKey, runManifoldFetch);
      if (myEpoch !== requestEpoch || (callerSignal && callerSignal.aborted)) {
        throw makeAbortError();
      }
      return result;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchManifoldLineage(repoId, fetchOpts = {}) {
    const myEpoch = requestEpoch;
    const ctx = getAuthContext() || {};
    const compId = typeof fetchOpts.component === 'string' ? fetchOpts.component.trim() : '';
    const resolvedOrgId = String(fetchOpts.organizationId || ctx.organizationId || '');
    let meta = resolvedOrgId ? structuralProjectionMeta.get(scopeKey(resolvedOrgId, repoId)) : null;
    if (!meta && repoId) {
      for (const [k, v] of structuralProjectionMeta.entries()) {
        if (k.endsWith(`:${String(repoId)}`)) {
          meta = v;
          break;
        }
      }
    }
    if (!ctx.authenticated || !repoId || !compId || !meta || !meta.commit_sha || !meta.tree_sha) {
      return null;
    }
    const combined = combineSignals(currentAbortSignal(), fetchOpts.signal || null);
    try {
      const compResp = await edgePost('repo-structural-projection', {
        version: 1,
        organization_id: meta.orgId,
        project_id: repoId,
        action: 'unit',
        unit_kind: 'component',
        commit_sha: meta.commit_sha,
        unit_key: compId,
        expected_tree_sha: meta.tree_sha,
      }, { sessionEpoch: ctx.sessionEpoch, signal: combined.signal });
      if (myEpoch !== requestEpoch || !compResp || compResp.status !== 'ok' || !compResp.payload) {
        return null;
      }
      const p = compResp.payload;
      const lineagePage = Array.isArray(p.lineage_page)
        ? p.lineage_page.map((r, idx) => {
            const rSha = String((r && (r.sha || r.short_sha)) || '');
            return Object.assign({}, r, {
              sha: rSha,
              short_sha: String((r && r.short_sha) || rSha.slice(0, 7)),
              index: typeof (r && r.index) === 'number' ? r.index : idx,
            });
          })
        : [];
      return {
        component_id: compId,
        component: p.component || null,
        architectural_role: p.architectural_role || '',
        spec_citations: Array.isArray(p.spec_citations) ? p.spec_citations : [],
        sub_modules: Array.isArray(p.sub_modules) ? p.sub_modules : [],
        exported_contracts: Array.isArray(p.exported_contracts) ? p.exported_contracts : [],
        upstream_edges: Array.isArray(p.upstream_edges) ? p.upstream_edges : [],
        downstream_edges: Array.isArray(p.downstream_edges) ? p.downstream_edges : [],
        total_transforms: Number(p.total_transforms) || 0,
        revisions: lineagePage,
        next_cursor: p.next_cursor || '',
        originated_waves: Array.isArray(p.originated_waves) ? p.originated_waves : [],
        absorbed_waves: Array.isArray(p.absorbed_waves) ? p.absorbed_waves : [],
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      if (isRevocationError(err)) {
        handleRevocation(err, { repoId, orgId: meta.orgId, source: 'repo-structural-projection' });
        throw err;
      }
      return null;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchHorizon(fetchOpts = {}) {
    const myEpoch = requestEpoch;
    const ctx = getAuthContext() || {};
    const repos = Array.isArray(ctx.repositories) ? ctx.repositories : [];
    const dm = typeof globalThis !== 'undefined' ? globalThis.Darkmatter : null;
    const normalizeSnap = (raw) => (dm && typeof dm.normalizeSnapshot === 'function' ? dm.normalizeSnapshot(raw) : (raw || {}));
    const classifyPosture = (entry) => (dm && typeof dm.classifyRepoPosture === 'function' ? dm.classifyRepoPosture(entry) : 'quiet_verified');
    if (repos.length === 0) {
      return {
        repositories: [],
        totals: {
          repositories_total: 0,
          quiet_verified_count: 0,
          active_verified_count: 0,
          busy_unproven_count: 0,
          attention_required_count: 0,
          total_verified_done: 0,
          total_claimed_unverified: 0,
          total_active_leases: 0,
          total_stale_leases: 0,
          total_human_attention: 0,
        },
      };
    }
    const results = new Array(repos.length);
    let nextIdx = 0;
    const concurrency = Math.min(4, repos.length);
    const worker = async () => {
      while (nextIdx < repos.length) {
        const idx = nextIdx++;
        const repo = repos[idx];
        try {
          const rawSnap = await fetchSnapshot(repo.id, { signal: fetchOpts.signal });
          const snap = normalizeSnap(rawSnap);
          const sum = snap.summary || {};
          const src = snap.source || {};
          const attention = Array.isArray(snap.attention) ? snap.attention : [];
          const entry = {
            id: repo.id,
            label: repo.label || repo.name || repo.id,
            name: repo.name || repo.label || repo.id,
            mode: src.mode || 'cloud',
            freshness: src.freshness || 'live',
            active_agents: Number(sum.active_agents || 0),
            tasks_open: Number(sum.tasks_open || 0),
            tasks_in_progress: Number(sum.tasks_in_progress || 0),
            tasks_blocked: Number(sum.tasks_blocked || 0),
            tasks_done: Number(sum.tasks_done || 0),
            tasks_verified_done: Number(sum.tasks_verified_done || 0),
            tasks_claimed_done: Number(sum.tasks_claimed_done || 0),
            tasks_active_leased: Number(sum.tasks_active_leased || 0),
            tasks_stale_leased: Number(sum.tasks_stale_leased || 0),
            attention_count: attention.length,
            human_attention_count: attention.filter((a) => a && a.requires_human_action && a.category !== 'claimed_unverified_gap').length,
            event_count: Number(sum.event_count || 0),
            watermark: src.watermark || '0',
          };
          entry.posture = classifyPosture(entry);
          results[idx] = entry;
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          results[idx] = {
            id: repo.id,
            label: repo.label || repo.name || repo.id,
            name: repo.name || repo.label || repo.id,
            mode: 'cloud',
            freshness: 'disconnected',
            posture: 'quiet_verified',
            watermark: '0',
          };
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    if (myEpoch !== requestEpoch) throw makeAbortError();
    const entries = results.filter(Boolean);
    return {
      repositories: entries,
      totals: {
        repositories_total: entries.length,
        quiet_verified_count: entries.filter((r) => r.posture === 'quiet_verified').length,
        active_verified_count: entries.filter((r) => r.posture === 'active_verified').length,
        busy_unproven_count: entries.filter((r) => r.posture === 'busy_unproven').length,
        attention_required_count: entries.filter((r) => r.posture === 'attention_required').length,
        total_verified_done: entries.reduce((acc, r) => acc + (r.tasks_verified_done || 0), 0),
        total_claimed_unverified: entries.reduce((acc, r) => acc + (r.tasks_claimed_done || 0), 0),
        total_active_leases: entries.reduce((acc, r) => acc + (r.tasks_active_leased || 0), 0),
        total_stale_leases: entries.reduce((acc, r) => acc + (r.tasks_stale_leased || 0), 0),
        total_human_attention: entries.reduce((acc, r) => acc + (r.human_attention_count || 0), 0),
      },
    };
  }

  async function fetchQuantitativeMetrics(repoId, fetchOpts = {}) {
    if (!parityApi || typeof parityApi.computeCloudQuantitativeMetrics !== 'function') return null;
    const snap = fetchOpts.snapshot || await fetchSnapshot(repoId, { signal: fetchOpts.signal });
    const mf = fetchOpts.manifold || await fetchManifold(repoId, { rev: fetchOpts.rev, signal: fetchOpts.signal });
    const cmpMf = fetchOpts.compareRev
      ? await fetchManifold(repoId, { rev: fetchOpts.compareRev, signal: fetchOpts.signal })
      : null;
    return parityApi.computeCloudQuantitativeMetrics({
      manifold: mf,
      compareManifold: cmpMf,
      snapshot: snap,
      repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId,
    });
  }

  async function evaluateReasoning(repoId, req = {}) {
    if (!parityApi || typeof parityApi.evaluateCloudReasoning !== 'function') return null;
    const snap = req.snapshot || await fetchSnapshot(repoId, { signal: req.signal });
    const mf = req.manifold || await fetchManifold(repoId, { rev: req.rev, signal: req.signal });
    const cmpMf = req.compareRev
      ? await fetchManifold(repoId, { rev: req.compareRev, signal: req.signal })
      : null;
    return parityApi.evaluateCloudReasoning({
      expr: req.expr,
      stratum: req.stratum,
      manifold: mf,
      compareManifold: cmpMf,
      snapshot: snap,
      metrics: req.metrics,
      repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId,
    });
  }

  async function fetchComponentTrajectory(repoId, fetchOpts = {}) {
    if (!parityApi || typeof parityApi.buildCloudComponentTrajectory !== 'function') return null;
    const snap = fetchOpts.snapshot || await fetchSnapshot(repoId, { signal: fetchOpts.signal });
    const mf = fetchOpts.manifold || await fetchManifold(repoId, { signal: fetchOpts.signal });
    const compId = fetchOpts.component ? String(fetchOpts.component).trim() : '';
    const lin = compId ? await fetchManifoldLineage(repoId, { component: compId, signal: fetchOpts.signal }) : null;
    return parityApi.buildCloudComponentTrajectory({
      componentId: compId,
      manifold: mf,
      lineage: lin,
      snapshot: snap,
      repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId,
    });
  }

  async function fetchGovernanceTrajectory(repoId, fetchOpts = {}) {
    if (!parityApi || typeof parityApi.buildCloudGovernanceTrajectory !== 'function') return null;
    const snap = fetchOpts.snapshot || await fetchSnapshot(repoId, { signal: fetchOpts.signal });
    const mf = fetchOpts.manifold || await fetchManifold(repoId, { signal: fetchOpts.signal });
    return parityApi.buildCloudGovernanceTrajectory({
      subjectId: fetchOpts.subjectCanonicalId || fetchOpts.subjectId,
      snapshot: snap,
      manifold: mf,
      repository: (snap && snap.source && snap.source.repository) || repoId,
    });
  }

  async function answerSpatialQuestion(repoId, req = {}) {
    if (!parityApi || typeof parityApi.answerCloudSpatialQuestion !== 'function') return null;
    const snap = req.snapshot || await fetchSnapshot(repoId, { signal: req.signal });
    const mf = req.manifold || await fetchManifold(repoId, { signal: req.signal });
    const cmpMf = req.compareRev
      ? await fetchManifold(repoId, { rev: req.compareRev, signal: req.signal })
      : null;
    return parityApi.answerCloudSpatialQuestion({
      questionId: req.questionId,
      canonicalId: req.canonicalId,
      spatialState: req.spatialState,
      manifold: mf,
      compareManifold: cmpMf,
      snapshot: snap,
      metrics: req.metrics,
      repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId,
    });
  }

  // Zero unrouted repo-reentry network requests in Darkmatter on the web (#614).
  async function fetchReentry() {
    return {
      schema_version: 'decapod.observe-supervisory.v1',
      status: 'unavailable',
      observation_status: 'incomplete_observation',
      unavailable: true,
      reason: 'Supervisory re-entry observation is unavailable in Darkmatter on the web.',
    };
  }

  const investigations = {
    list() {
      return investigationStore ? investigationStore.list() : [];
    },
    save(saveOpts = {}) {
      if (!investigationStore) return null;
      const ctx = getAuthContext() || {};
      return investigationStore.save(Object.assign({}, saveOpts, {
        organization_id: saveOpts.organization_id || ctx.organizationId || '',
      }));
    },
    remove(id) {
      return investigationStore ? investigationStore.remove(id) : false;
    },
    exportJSON(id) {
      return investigationStore ? investigationStore.exportJSON(id) : '';
    },
    importJSON(jsonText) {
      return investigationStore ? investigationStore.importJSON(jsonText) : null;
    },
    // Mandatory live server-side contributor seat re-verification on EVERY reopen!
    async reopen(idOrInvestigation, reopenOpts = {}) {
      if (!parityApi || typeof parityApi.reopenCloudInvestigation !== 'function') {
        return { status: 'authorization_refused', authorized: false, error_code: 'parity_unavailable' };
      }
      const rawInv = typeof idOrInvestigation === 'string' && investigationStore
        ? investigationStore.get(idOrInvestigation)
        : idOrInvestigation;
      return await parityApi.reopenCloudInvestigation(rawInv, async (inv) => {
        const targetRepoId = inv.project_id || inv.repository;
        const targetOrgId = inv.organization_id || await resolveOrgId(targetRepoId, { signal: reopenOpts.signal });
        if (!targetOrgId) {
          const err = new Error('authorization_denied');
          err.code = 'authorization_denied';
          throw err;
        }
        // Always perform a fresh uncached repo-snapshot call to enforce live seat/membership check.
        const liveSnap = await fetchSnapshot(targetRepoId, {
          organizationId: targetOrgId,
          signal: reopenOpts.signal,
          bypassDedupe: true,
        });
        const liveMf = await fetchManifold(targetRepoId, {
          organizationId: targetOrgId,
          rev: inv.rev || undefined,
          signal: reopenOpts.signal,
          forceRefresh: true,
        });
        const liveCmp = inv.compare_rev
          ? await fetchManifold(targetRepoId, {
              organizationId: targetOrgId,
              rev: inv.compare_rev,
              signal: reopenOpts.signal,
              forceRefresh: true,
            })
          : null;
        return {
          authorized: true,
          snapshot: liveSnap,
          manifold: liveMf,
          compareManifold: liveCmp,
        };
      });
    },
  };

  function diffAndPushUpdate(handle, payload = {}) {
    const fp = computeDataFingerprint(payload);
    if (fp && fp === lastPushedFingerprint) {
      telemetry.deduplicatedObservationCount += 1;
      return { updated: false, skipped: true, fingerprint: fp };
    }
    lastPushedFingerprint = fp;
    if (handle && typeof handle.updateAdapterData === 'function') {
      handle.updateAdapterData(payload);
      return { updated: true, skipped: false, fingerprint: fp };
    }
    return { updated: false, skipped: false, fingerprint: fp };
  }

  function purgeRepo(repoId, reason = 'repo_revoked') {
    const target = String(repoId || '');
    if (!target) return 0;
    let removed = 0;
    const suffix = `:${target}`;
    const containsSeg = `:${target}:`;
    for (const k of Array.from(snapshotCache.keys())) {
      if (k === target || k.endsWith(suffix) || k.includes(containsSeg)) {
        snapshotCache.delete(k);
        removed += 1;
      }
    }
    for (const k of Array.from(manifoldCache.keys())) {
      if (k === target || k.endsWith(suffix) || k.includes(containsSeg)) {
        manifoldCache.delete(k);
        removed += 1;
      }
    }
    for (const k of Array.from(structuralProjectionMeta.keys())) {
      if (k === target || k.endsWith(suffix) || k.includes(containsSeg)) {
        structuralProjectionMeta.delete(k);
      }
    }
    for (const k of Array.from(lastFingerprintByKey.keys())) {
      if (k.endsWith(suffix) || k.includes(containsSeg)) {
        lastFingerprintByKey.delete(k);
      }
    }
    for (const k of Array.from(latestSeqByKey.keys())) {
      if (k.endsWith(suffix) || k.includes(containsSeg)) {
        latestSeqByKey.set(k, ++requestSeq);
      }
    }
    for (const k of Array.from(inFlightRequests.keys())) {
      if (k.endsWith(suffix) || k.includes(containsSeg)) {
        inFlightRequests.delete(k);
      }
    }
    const repoPrefix = `${target}:`;
    for (const cache of [githubTreeCache, githubSourceCache, githubDiffCache, githubSymbolCache, githubCommitCache, sdlcSnapshotCache]) {
      for (const k of Array.from(cache.keys())) {
        if (k === target || k.startsWith(repoPrefix)) {
          cache.delete(k);
          removed += 1;
        }
      }
    }
    lastPushedFingerprint = '';
    return { removed, reason };
  }

  function setFrozen(nextFrozen) {
    frozen = Boolean(nextFrozen);
    return frozen;
  }

  function isFrozen() {
    return frozen;
  }

  function getCachedSnapshot(repoId, orgId) {
    const ctx = getAuthContext() || {};
    const effectiveOrg = String(orgId || ctx.organizationId || '');
    if (!repoId || !effectiveOrg) return null;
    return snapshotCache.get(scopeKey(effectiveOrg, repoId)) || null;
  }

  function getCachedManifold(repoId, orgId, rev) {
    const ctx = getAuthContext() || {};
    const effectiveOrg = String(orgId || ctx.organizationId || '');
    if (!repoId || !effectiveOrg) return null;
    const entry = manifoldCache.get(scopeKey(effectiveOrg, repoId, rev || 'latest'));
    return entry && entry.value ? entry.value : null;
  }

  function getConnectionState() {
    return Object.assign({}, connectionState);
  }

  function resetProtectedState(reason = 'session_cleared') {
    requestEpoch += 1;
    requestSeq += 1;
    frozen = false;
    if (activeAbortController) {
      try { activeAbortController.abort(); } catch (_) { /* ignore */ }
    }
    activeAbortController = typeof AbortController === 'function' ? new AbortController() : null;
    inFlightRequests.clear();
    structuralProjectionMeta.clear();
    snapshotCache.clear();
    sdlcSnapshotCache.clear();
    manifoldCache.clear();
    githubTreeCache.clear();
    githubSourceCache.clear();
    githubDiffCache.clear();
    githubSymbolCache.clear();
    githubCommitCache.clear();
    lastFingerprintByKey.clear();
    latestSeqByKey.clear();
    lastPushedFingerprint = '';
    connectionState.status = 'live';
    connectionState.consecutiveFailures = 0;
    connectionState.retryAfterMs = 0;
    connectionState.lastVerifiedAt = null;
    connectionState.lastErrorCode = null;
    investigationStore = (parityApi && typeof parityApi.createSessionInvestigationStore === 'function')
      ? parityApi.createSessionInvestigationStore()
      : null;
    return { clearedEpoch: requestEpoch, reason };
  }

  // --- v5.0.0 Spatial Workspace host surface ---
  // Cloud/backend endpoints remain strictly source-free: raw source, patches, and symbols
  // are never uploaded to or proxied by Darkmatter servers. When enableBrowserGitHubSource is
  // explicitly enabled by the browser host, read-only source reads execute directly from
  // the user's browser to api.github.com and stay strictly in ephemeral in-memory caches.
  function sourceUnavailable(capability) {
    return {
      schema_version: 'darkmatter.workspace.capability_unavailable.v1',
      error: 'source_unavailable',
      capability_unavailable: true,
      capability,
      source_free: true,
      browser_source_available: browserSourceEnabled,
      surface: 'cloud_hosted',
      local_desktop_required: !browserSourceEnabled,
      disclosure: CLOUD_SOURCE_UNAVAILABLE_DISCLOSURE,
    };
  }

  function sourceAuthRequired(capability, slug, expired = false) {
    return {
      schema_version: 'darkmatter.workspace.capability_unavailable.v1',
      error: 'source_auth_required',
      capability_unavailable: true,
      auth_required: true,
      capability,
      source_free: true,
      browser_source_available: true,
      surface: 'cloud_hosted',
      github_repository: slug || '',
      disclosure: expired
        ? 'Your GitHub session needs a quick refresh to read this private repository.'
        : 'Refresh your GitHub session to read source for this private repository.',
    };
  }

  function resolveGitHubSlug(repoId, mf) {
    const ctx = getAuthContext() || {};
    const repos = [
      ...(Array.isArray(ctx.allRepositories) ? ctx.allRepositories : []),
      ...(Array.isArray(ctx.repositories) ? ctx.repositories : []),
    ];
    const target = String(repoId || '').trim();
    const found = repos.find((r) => r && (
      r.id === target || r.project_id === target || r.repo_id === target || r.repo_key === target ||
      r.name === target || r.github_slug === target
    ));
    const candidates = [
      found?.github_slug,
      found?.repository,
      found?.slug,
      found?.name,
      mf?.repository,
      target,
    ];
    for (const raw of candidates) {
      const clean = String(raw || '').replace(/^github:/i, '').trim();
      if (GITHUB_SLUG_RX.test(clean)) return clean;
    }
    const owner = String(found?.organization_slug || found?.organization_name || ctx.organizationLabel || '').trim();
    const shortName = String(found?.name || '').trim();
    if (owner && shortName && !shortName.includes('/')) {
      const combinedSlug = `${owner}/${shortName}`;
      if (GITHUB_SLUG_RX.test(combinedSlug)) return combinedSlug;
    }
    return '';
  }

  async function fetchGitHubBounded(url, { accept, capability, slug, maxBytes, allowBinary = false, signal } = {}) {
    if (!browserSourceEnabled || !githubFetchFn) {
      return { ok: false, result: sourceUnavailable(capability || 'source') };
    }
    const myEpoch = requestEpoch;
    const token = String(getProviderToken() || '').trim();
    const headers = {
      Accept: accept || 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const combined = combineSignals(currentAbortSignal(), signal || null);
    try {
      const resp = await githubFetchFn(url, {
        method: 'GET',
        credentials: 'omit',
        redirect: 'error',
        headers,
        signal: combined.signal || undefined,
      });
      if (myEpoch !== requestEpoch) throw makeAbortError();
      if (!resp) {
        return { ok: false, result: sourceUnavailable(capability || 'source') };
      }
      if (resp.status === 403 && String(resp.headers?.get?.('x-ratelimit-remaining') || '').trim() === '0') {
        return {
          ok: false,
          result: {
            schema_version: 'darkmatter.workspace.capability_unavailable.v1',
            error: 'github_rate_limited',
            capability_unavailable: true,
            rate_limited: true,
            capability: capability || 'source',
            source_free: true,
            browser_source_available: true,
            surface: 'cloud_hosted',
            disclosure: 'GitHub API rate limit reached for this browser session. Wait a few minutes and retry.',
          },
        };
      }
      if (resp.status === 401 || resp.status === 403) {
        const ssoHeader = String(resp.headers?.get?.('x-github-sso') || '').trim();
        return { ok: false, result: sourceAuthRequired(capability || 'source', slug, Boolean(token) || Boolean(ssoHeader)) };
      }
      if (resp.status === 404) {
        const ssoHeader = String(resp.headers?.get?.('x-github-sso') || '').trim();
        const rawOAuthScopes = resp.headers?.get?.('x-oauth-scopes');
        const oauthScopes = typeof rawOAuthScopes === 'string'
          ? rawOAuthScopes.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
          : null;
        const missingRepoScope = Boolean(
          (oauthScopes !== null && !oauthScopes.includes('repo')) ||
          (oauthScopes === null && hasRepoScopeFn && !hasRepoScopeFn()),
        );
        if (!token || ssoHeader || missingRepoScope) {
          return { ok: false, result: sourceAuthRequired(capability || 'source', slug, Boolean(ssoHeader)) };
        }
        return {
          ok: false,
          result: {
            schema_version: 'darkmatter.workspace.capability_unavailable.v1',
            error: 'source_not_found',
            capability_unavailable: true,
            capability: capability || 'source',
            source_free: true,
            browser_source_available: true,
            surface: 'cloud_hosted',
            disclosure: 'Requested file, tree, or revision was not found on GitHub.',
          },
        };
      }
      if (!resp.ok) {
        return {
          ok: false,
          result: {
            schema_version: 'darkmatter.workspace.capability_unavailable.v1',
            error: 'source_fetch_failed',
            capability_unavailable: true,
            capability: capability || 'source',
            status: resp.status,
            source_free: true,
            browser_source_available: true,
            surface: 'cloud_hosted',
            disclosure: `GitHub returned HTTP ${resp.status} while reading repository source.`,
          },
        };
      }
      const clHeader = Number(resp.headers?.get?.('content-length') || 0);
      if (maxBytes && Number.isFinite(clHeader) && clHeader > maxBytes) {
        return {
          ok: false,
          result: {
            schema_version: 'darkmatter.workspace.capability_unavailable.v1',
            error: 'source_too_large',
            capability_unavailable: true,
            capability: capability || 'source',
            source_free: true,
            browser_source_available: true,
            surface: 'cloud_hosted',
            disclosure: 'File exceeds the browser read-only source size limit.',
          },
        };
      }
      const buf = await resp.arrayBuffer();
      if (myEpoch !== requestEpoch) throw makeAbortError();
      if (maxBytes && buf.byteLength > maxBytes) {
        return {
          ok: false,
          result: {
            schema_version: 'darkmatter.workspace.capability_unavailable.v1',
            error: 'source_too_large',
            capability_unavailable: true,
            capability: capability || 'source',
            source_free: true,
            browser_source_available: true,
            surface: 'cloud_hosted',
            disclosure: 'File exceeds the browser read-only source size limit.',
          },
        };
      }
      const bytes = new Uint8Array(buf);
      if (!allowBinary) {
        const probeLen = Math.min(bytes.byteLength, 8192);
        for (let i = 0; i < probeLen; i += 1) {
          if (bytes[i] === 0) {
            return {
              ok: false,
              result: {
                schema_version: 'darkmatter.workspace.capability_unavailable.v1',
                error: 'binary_file_unsupported',
                capability_unavailable: true,
                capability: capability || 'source',
                source_free: true,
                browser_source_available: true,
                surface: 'cloud_hosted',
                disclosure: 'Binary files cannot be displayed in the text source inspector.',
              },
            };
          }
        }
      }
      const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      return { ok: true, text, bytesLength: bytes.byteLength };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      return {
        ok: false,
        result: {
          schema_version: 'darkmatter.workspace.capability_unavailable.v1',
          error: 'source_network_error',
          capability_unavailable: true,
          capability: capability || 'source',
          source_free: true,
          browser_source_available: true,
          surface: 'cloud_hosted',
          disclosure: 'Browser could not reach GitHub API to read repository source.',
        },
      };
    } finally {
      combined.cleanup();
    }
  }

  async function loadGitHubTreeForManifold(repoId, mf, signal) {
    const slug = resolveGitHubSlug(repoId, mf);
    if (!slug || !mf?.tree_sha) {
      return { ok: false, result: sourceUnavailable('source') };
    }
    const cacheKey = `${String(repoId || slug)}:${mf.tree_sha}`;
    const cached = githubTreeCache.get(cacheKey);
    if (cached && cached.epoch === requestEpoch) {
      return { ok: true, tree: cached, slug };
    }
    const url = `https://api.github.com/repos/${slug}/git/trees/${encodeURIComponent(mf.tree_sha)}?recursive=1`;
    const fetched = await fetchGitHubBounded(url, {
      accept: 'application/vnd.github+json',
      capability: 'source',
      slug,
      maxBytes: MAX_GITHUB_TREE_BYTES,
      signal,
    });
    if (!fetched.ok) return fetched;
    let parsed;
    try {
      parsed = JSON.parse(fetched.text);
    } catch (_) {
      return { ok: false, result: sourceUnavailable('source') };
    }
    const entries = Array.isArray(parsed?.tree) ? parsed.tree : [];
    const knownCompIds = new Set(
      (Array.isArray(mf.components) ? mf.components : [])
        .map((c) => stripCompPrefixGlobal(c?.id || c?.canonical_id || ''))
        .filter(Boolean),
    );
    const filesByComponent = new Map();
    const allFiles = new Set();
    for (const item of entries) {
      if (!item || item.type !== 'blob' || typeof item.path !== 'string') continue;
      const p = item.path.trim();
      if (!p) continue;
      allFiles.add(p);
      const cid = componentIdForGitHubPath(p, knownCompIds);
      if (!filesByComponent.has(cid)) filesByComponent.set(cid, []);
      filesByComponent.get(cid).push({
        file_path: p,
        path: p,
        size: Number(item.size || 0),
        lines: Math.max(1, Math.round(Number(item.size || 0) / 38)),
      });
    }
    for (const list of filesByComponent.values()) {
      list.sort((a, b) => {
        const aTest = /(?:_test\.|\.test\.|\.spec\.)/i.test(a.path) ? 1 : 0;
        const bTest = /(?:_test\.|\.test\.|\.spec\.)/i.test(b.path) ? 1 : 0;
        if (aTest !== bTest) return aTest - bTest;
        return a.path.localeCompare(b.path);
      });
    }
    const treeRecord = {
      epoch: requestEpoch,
      filesByComponent,
      allFiles,
      truncated: Boolean(parsed?.truncated),
    };
    githubTreeCache.set(cacheKey, treeRecord);
    return { ok: true, tree: treeRecord, slug };
  }

  async function fetchComponentDetail({ repoId, compId, rev = 'HEAD', signal } = {}) {
    if (!browserSourceEnabled) return sourceUnavailable('source');
    const cleanCompId = stripCompPrefixGlobal(compId);
    if (!cleanCompId) return sourceUnavailable('source');
    const requestedRev = rev && rev !== 'HEAD' ? String(rev).trim() : '';
    let mf = await fetchManifold(repoId, { rev: requestedRev, signal });
    if (!mf && requestedRev) {
      mf = await fetchManifold(repoId, { rev: '', signal });
    }
    if (!mf || !mf.commit_sha || !mf.tree_sha) {
      return { error: 'projection_unavailable', component_id: cleanCompId, source_free: true };
    }
    const loaded = await loadGitHubTreeForManifold(repoId, mf, signal);
    if (!loaded.ok) return loaded.result;
    const files = (loaded.tree.filesByComponent.get(cleanCompId) || []).slice(0, 200);
    const repoLabel = mf.repository || String(repoId || '');
    return {
      schema_version: 'darkmatter.workspace.component_detail.v1',
      repository: repoLabel,
      repo_scope: repoLabel,
      revision: { sha: mf.commit_sha, short_sha: mf.commit_sha.slice(0, 7) },
      component_id: cleanCompId,
      source_origin: 'browser_github',
      files,
      truncated: loaded.tree.truncated,
    };
  }

  async function loadRawGitHubFile({ repoId, path, rev = 'HEAD', capability = 'source', signal } = {}) {
    const relPath = String(path || '').trim();
    const encodedPath = encodeGitHubRepoPath(relPath);
    if (!encodedPath) {
      return { ok: false, result: sourceUnavailable(capability) };
    }
    const requestedRev = rev && rev !== 'HEAD' ? String(rev).trim() : '';
    let mf = await fetchManifold(repoId, { rev: requestedRev, signal });
    if (!mf && requestedRev) {
      mf = await fetchManifold(repoId, { rev: '', signal });
    }
    const resolvedRev = (FULL_GIT_SHA.test(requestedRev) ? requestedRev : '') || (mf && mf.commit_sha) || '';
    const slug = resolveGitHubSlug(repoId, mf);
    if (!slug || !resolvedRev) {
      return { ok: false, result: sourceUnavailable(capability) };
    }
    const repoLabel = (mf && mf.repository) || String(repoId || '');
    const cacheKey = `${String(repoId || slug)}:${resolvedRev}:${relPath}`;
    const cached = githubSourceCache.get(cacheKey);
    if (cached && cached.epoch === requestEpoch) {
      return { ok: true, file: cached, slug, resolvedRev, repoLabel, encodedPath, relPath };
    }
    const url = `https://api.github.com/repos/${slug}/contents/${encodedPath}?ref=${encodeURIComponent(resolvedRev)}`;
    const fetched = await fetchGitHubBounded(url, {
      accept: 'application/vnd.github.raw+json',
      capability,
      slug,
      maxBytes: MAX_GITHUB_SOURCE_BYTES,
      signal,
    });
    if (!fetched.ok) return fetched;
    const lines = fetched.text.replace(/\n$/, '').split('\n');
    const record = {
      epoch: requestEpoch,
      content: fetched.text,
      lines,
      totalLines: lines.length,
    };
    githubSourceCache.set(cacheKey, record);
    return { ok: true, file: record, slug, resolvedRev, repoLabel, encodedPath, relPath };
  }

  async function fetchFileSource({ repoId, path, rev = 'HEAD', line = 1, signal } = {}) {
    if (!browserSourceEnabled) return sourceUnavailable('source');
    const loaded = await loadRawGitHubFile({ repoId, path, rev, capability: 'source', signal });
    if (!loaded.ok) return loaded.result;
    const { file, slug, resolvedRev, repoLabel, encodedPath, relPath } = loaded;
    const requested = Number(line);
    const focus = Number.isSafeInteger(requested) ? Math.max(1, Math.min(file.totalLines, requested)) : 1;
    const start = Math.max(1, focus - 150);
    const end = Math.min(file.totalLines, focus + 249);
    return {
      schema_version: 'darkmatter.workspace.source.v1',
      repository: repoLabel,
      path: relPath,
      revision: resolvedRev,
      source_origin: 'browser_github',
      url: `https://github.com/${slug}/blob/${resolvedRev}/${encodedPath}`,
      content: file.lines.slice(start - 1, end).join('\n'),
      start_line: start,
      focus_line: focus,
      total_lines: file.totalLines,
      truncated: start > 1 || end < file.totalLines,
    };
  }

  async function fetchCommitDiff({ repoId, sha, rev, signal } = {}) {
    if (!browserSourceEnabled) return sourceUnavailable('diff');
    const targetSha = String(sha || rev || '').trim().toLowerCase();
    if (!SHORT_GIT_SHA_RX.test(targetSha)) return sourceUnavailable('diff');
    const mf = await fetchManifold(repoId, { signal });
    const slug = resolveGitHubSlug(repoId, mf);
    if (!slug) return sourceUnavailable('diff');
    const repoLabel = (mf && mf.repository) || String(repoId || '');
    const cacheKey = `${String(repoId || slug)}:${targetSha}`;
    const cached = githubDiffCache.get(cacheKey);
    if (cached && cached.epoch === requestEpoch) {
      return Object.assign({ repository: repoLabel }, cached.payload);
    }
    const url = `https://api.github.com/repos/${slug}/commits/${encodeURIComponent(targetSha)}`;
    const fetched = await fetchGitHubBounded(url, {
      accept: 'application/vnd.github.diff',
      capability: 'diff',
      slug,
      maxBytes: MAX_GITHUB_DIFF_BYTES,
      signal,
    });
    if (!fetched.ok) return fetched.result;
    const allLines = fetched.text.split('\n');
    const truncated = allLines.length > MAX_GITHUB_DIFF_LINES;
    const boundedDiff = allLines.slice(0, MAX_GITHUB_DIFF_LINES).join('\n');
    const payload = {
      schema_version: 'darkmatter.workspace.diff.v1',
      sha: targetSha,
      source_origin: 'browser_github',
      url: `https://github.com/${slug}/commit/${targetSha}`,
      diff: boundedDiff,
      patch: boundedDiff,
      total_lines: allLines.length,
      truncated,
    };
    githubDiffCache.set(cacheKey, { epoch: requestEpoch, payload });
    return Object.assign({ repository: repoLabel }, payload);
  }

  async function fetchFileSymbols({ repoId, path, rev = 'HEAD', signal } = {}) {
    if (!browserSourceEnabled) return sourceUnavailable('symbols');
    const loaded = await loadRawGitHubFile({ repoId, path, rev, capability: 'symbols', signal });
    if (!loaded.ok) return loaded.result;
    const { file, slug, resolvedRev, repoLabel, encodedPath, relPath } = loaded;
    const cacheKey = `${String(repoId || slug)}:${resolvedRev}:${relPath}`;
    const cached = githubSymbolCache.get(cacheKey);
    const symbols = (cached && cached.epoch === requestEpoch)
      ? cached.symbols
      : extractSymbolsFromSource(relPath, file.content);
    if (!cached || cached.epoch !== requestEpoch) {
      githubSymbolCache.set(cacheKey, { epoch: requestEpoch, symbols });
    }
    return {
      schema_version: 'darkmatter.workspace.symbols.v1',
      repository: repoLabel,
      path: relPath,
      revision: resolvedRev,
      source_origin: 'browser_github',
      url: `https://github.com/${slug}/blob/${resolvedRev}/${encodedPath}`,
      loc: file.totalLines,
      symbols,
    };
  }

  function publishedProjectionChain(selected, inventory, metadata, { pinned = false, truncated = false, paginated = false } = {}) {
    const entries = new Map();
    const maxEntries = paginated ? 2000 : 50;
    let partial = truncated || (!paginated && inventory.length >= 50) || inventory.length > maxEntries;
    for (const row of inventory.slice(0, maxEntries)) {
      if (!FULL_GIT_SHA.test(row?.commit_sha) || !FULL_GIT_SHA.test(row?.tree_sha)) {
        partial = true;
        continue;
      }
      if (entries.has(row.commit_sha)) {
        const previous = entries.get(row.commit_sha);
        if (!previous || previous.tree_sha !== row.tree_sha || previous.predecessor_sha !== row.predecessor_sha) {
          entries.set(row.commit_sha, null);
          partial = true;
        }
        continue;
      }
      entries.set(row.commit_sha, row);
    }

    const inventoryHead = entries.get(selected.commit_sha);
    const headConflict = entries.has(selected.commit_sha) &&
      (!inventoryHead || inventoryHead.tree_sha !== selected.tree_sha ||
        (Object.hasOwn(selected, 'predecessor_sha') && inventoryHead.predecessor_sha !== selected.predecessor_sha));
    const head = {
      commit_sha: selected.commit_sha,
      tree_sha: selected.tree_sha,
      published_at: selected.published_at || inventoryHead?.published_at || '',
      predecessor_sha: headConflict ? undefined : (Object.hasOwn(selected, 'predecessor_sha')
        ? selected.predecessor_sha : inventoryHead?.predecessor_sha),
    };
    entries.set(head.commit_sha, head);
    const newestFirst = [head];
    const seen = new Set([head.commit_sha]);
    const cycleNodes = new Set();
    const missingPredecessors = [];
    while (newestFirst[newestFirst.length - 1].predecessor_sha !== null) {
      const predecessor = newestFirst[newestFirst.length - 1].predecessor_sha;
      if (!FULL_GIT_SHA.test(predecessor) || !entries.get(predecessor)) {
        if (FULL_GIT_SHA.test(predecessor) && !entries.has(predecessor)) {
          missingPredecessors.push(predecessor);
        }
        partial = true;
        break;
      }
      if (seen.has(predecessor)) {
        for (const item of newestFirst) cycleNodes.add(item.commit_sha);
        cycleNodes.add(predecessor);
        newestFirst.length = 1;
        partial = true;
        break;
      }
      seen.add(predecessor);
      newestFirst.push(entries.get(predecessor));
    }
    partial ||= newestFirst.length !== entries.size;
    const raw = Array.isArray(metadata) ? metadata : [];
    const formatRevision = (row) => {
      const commitLow = String(row.commit_sha || '').toLowerCase();
      let matches = raw.filter((r) => r?.sha === row.commit_sha && r.tree_sha === row.tree_sha);
      if (matches.length === 0) {
        matches = raw.filter((r) =>
          typeof r?.sha === 'string' &&
          r.sha.toLowerCase() === commitLow &&
          (!r.tree_sha || r.tree_sha === row.tree_sha),
        );
      }
      if (matches.length === 0) {
        matches = raw.filter((r) => {
          const shortVal = String(r?.short_sha || '').trim().toLowerCase();
          return SHORT_GIT_SHA_RX.test(shortVal) && commitLow.startsWith(shortVal);
        });
      }
      const detail = matches.length === 1 ? matches[0] : null;
      const touched = Array.isArray(detail?.touched_components)
        ? detail.touched_components.map((c) => stripCompPrefixGlobal(c)).filter(Boolean)
        : [];
      const prNum = Number.isFinite(Number(detail?.pr_number)) && Number(detail?.pr_number) > 0
        ? Number(detail.pr_number)
        : null;
      return {
        sha: row.commit_sha,
        tree_sha: row.tree_sha,
        predecessor_sha: row.predecessor_sha,
        short_sha: row.commit_sha.slice(0, 7),
        timestamp: String(detail?.timestamp || detail?.committed_at || row.published_at || ''),
        subject: String(detail?.subject || detail?.derived_intent || (prNum ? `PR #${prNum}` : '') || 'Published structural projection'),
        touched_components: touched,
        pr_number: prNum,
      };
    };
    const revisions = newestFirst.reverse().map(formatRevision);
    const connectedShas = new Set(revisions.map((r) => r.sha));
    const retainedObservations = [];
    if (!pinned) {
      const validDetached = new Map();
      for (const [sha, row] of entries) {
        if (!row || connectedShas.has(sha) || cycleNodes.has(sha)) continue;
        // Verify this detached entry is acyclic, non-conflicting, and not a descendant of head.
        const visited = new Set([sha]);
        let cur = row;
        let valid = true;
        while (cur && cur.predecessor_sha !== null && cur.predecessor_sha !== undefined) {
          const pred = cur.predecessor_sha;
          if (!FULL_GIT_SHA.test(pred)) break;
          if (pred === head.commit_sha || connectedShas.has(pred) || cycleNodes.has(pred)) {
            valid = false;
            break;
          }
          if (visited.has(pred)) {
            valid = false;
            break;
          }
          if (entries.has(pred) && !entries.get(pred)) {
            valid = false;
            break;
          }
          const next = entries.get(pred);
          if (!next) break;
          visited.add(pred);
          cur = next;
        }
        if (valid) validDetached.set(sha, row);
      }
      // Order valid detached chains oldest-first within each chain without inventing parent edges.
      const emitted = new Set();
      const emitChain = (sha) => {
        if (emitted.has(sha) || !validDetached.has(sha)) return;
        const row = validDetached.get(sha);
        if (row.predecessor_sha && validDetached.has(row.predecessor_sha)) {
          emitChain(row.predecessor_sha);
        }
        emitted.add(sha);
        retainedObservations.push(formatRevision(row));
      };
      for (const sha of validDetached.keys()) {
        emitChain(sha);
      }
    }
    return {
      status: partial ? 'partial' : 'observed',
      revisions,
      retained_observations: retainedObservations,
      missing_predecessors: missingPredecessors,
    };
  }

  function cloudEpochId(rev) {
    return `epoch_cloud_${rev.sha}`;
  }

  function cloudEpochLabel(idx, rev) {
    const day = rev.timestamp ? rev.timestamp.slice(0, 10) : 'undated';
    return `E${String(idx + 1).padStart(2, '0')} · ${day}`;
  }

  const CLOUD_EPOCH_DISCLOSURE = 'Darkmatter epochs are the published source-free structural projections for this repository, not full commit-level Git history. Full-history epochs require local Darkmatter Desktop.';

  function epochCoverage(status, extra = {}) {
    const missingPreds = Array.isArray(extra?.missing_predecessors) ? extra.missing_predecessors.filter(Boolean) : [];
    const notice = {
      not_published: 'No structural projection has been published for this repository yet.',
      unpublished_revision: 'No structural projection has been published for the pinned revision.',
      transport_unavailable: 'The structural projection could not be read. Try again when the hosted connection is available.',
      partial: missingPreds.length > 0
        ? `Partial history: predecessor ${missingPreds[0].slice(0, 7)} has no published overview. Retained older observations remain inspectable without invented parent edges.`
        : 'Partial history: some published revisions are outside the available predecessor chain without invented parent edges.',
      observed: '',
    }[status];
    return {
      source_free: true,
      basis: 'cloud_published_structural_projection',
      status,
      contribution_status: extra?.contribution_status === 'observed' ? 'observed' : 'unavailable',
      ...(missingPreds.length > 0 ? { missing_predecessors: missingPreds } : {}),
      disclosure: [notice, CLOUD_EPOCH_DISCLOSURE].filter(Boolean).join(' '),
    };
  }

  async function fetchGitHubRecentHistory(repoId, mf, { signal } = {}) {
    if (!browserSourceEnabled || !githubFetchFn) return null;
    const token = String(getProviderToken() || '').trim();
    if (!token) return null;
    const slug = resolveGitHubSlug(repoId, mf);
    if (!slug) return null;
    const cacheKey = `${String(repoId || '')}:${slug}`;
    const cached = githubCommitCache.get(cacheKey);
    if (cached && cached.epoch === requestEpoch && nowMs() < cached.expiresAt) return cached.value;
    if (cached) githubCommitCache.delete(cacheKey);

    const listRes = await fetchGitHubBounded(
      `https://api.github.com/repos/${slug}/commits?per_page=30`,
      { capability: 'epochs', slug, maxBytes: 512 * 1024, signal },
    );
    if (!listRes.ok) return null;
    let rawCommits;
    try {
      rawCommits = JSON.parse(listRes.text);
    } catch (_) {
      return null;
    }
    if (!Array.isArray(rawCommits) || rawCommits.length === 0) return null;

    const knownCompIds = new Set(
      (Array.isArray(mf?.components) ? mf.components : [])
        .map((c) => stripCompPrefixGlobal(c?.id || c?.canonical_id || ''))
        .filter(Boolean),
    );
    const serverRevBySha = new Map();
    for (const sr of (Array.isArray(mf?.revisions) ? mf.revisions : [])) {
      if (!sr || typeof sr !== 'object') continue;
      const full = String(sr.sha || '').trim().toLowerCase();
      const short = String(sr.short_sha || full.slice(0, 7)).trim().toLowerCase();
      if (full) serverRevBySha.set(full, sr);
      if (short) serverRevBySha.set(short, sr);
    }

    const detailLimit = Math.min(8, rawCommits.length);
    const detailResults = await Promise.all(
      rawCommits.slice(0, detailLimit).map(async (item) => {
        const sha = String(item?.sha || '').trim();
        if (!sha || !/^[0-9a-f]{7,40}$/i.test(sha)) return null;
        try {
          const dRes = await fetchGitHubBounded(
            `https://api.github.com/repos/${slug}/commits/${encodeURIComponent(sha)}`,
            { capability: 'commit_diff', slug, maxBytes: 512 * 1024, signal },
          );
          if (!dRes.ok) return null;
          const parsed = JSON.parse(dRes.text);
          return parsed && typeof parsed === 'object' ? parsed : null;
        } catch (_) {
          return null;
        }
      }),
    );

    const parsedNewestFirst = [];
    for (let i = 0; i < rawCommits.length; i += 1) {
      const item = rawCommits[i];
      const sha = String(item?.sha || '').trim();
      if (!sha) continue;
      const shortSha = sha.slice(0, 7);
      const message = String(item?.commit?.message || '');
      const headline = message.split('\n')[0].trim() || `Commit ${shortSha}`;
      const timestamp = String(item?.commit?.author?.date || item?.commit?.committer?.date || '').trim();
      const author = String(item?.author?.login || item?.commit?.author?.name || 'git').trim();
      const prMatch = headline.match(/\(#(\d+)\)/) || message.match(/(?:pull request|PR)\s*#(\d+)/i);
      const prNum = prMatch ? Number(prMatch[1]) : null;
      const checkpointMatches = message.match(/^Decapod-Checkpoint:/gim);
      const checkpointCount = checkpointMatches ? checkpointMatches.length : 0;
      const taskMatch = message.match(/\b(?:todo|feat|bug|bugs|task)_[a-z0-9]+\b/i);

      const detail = i < detailResults.length ? detailResults[i] : null;
      const detailFiles = Array.isArray(detail?.files) ? detail.files : [];
      const filesChanged = [];
      const touchedSet = new Set();
      let additions = Number(detail?.stats?.additions || 0);
      let deletions = Number(detail?.stats?.deletions || 0);
      for (const f of detailFiles.slice(0, 64)) {
        const fname = String(f?.filename || '').trim();
        if (!fname) continue;
        filesChanged.push(fname);
        const cid = componentIdForGitHubPath(fname, knownCompIds);
        if (cid && (knownCompIds.size === 0 || knownCompIds.has(cid))) {
          touchedSet.add(cid);
        }
        if (!detail?.stats) {
          additions += Number(f?.additions || 0);
          deletions += Number(f?.deletions || 0);
        }
      }
      const serverRev = serverRevBySha.get(sha.toLowerCase()) || serverRevBySha.get(shortSha.toLowerCase()) || null;
      if (touchedSet.size === 0 && serverRev && Array.isArray(serverRev.touched_components)) {
        for (const tc of serverRev.touched_components) {
          const clean = stripCompPrefixGlobal(tc);
          if (clean) touchedSet.add(clean);
        }
      }
      const componentIds = Array.from(touchedSet);
      const touchesSpecs = filesChanged.some((p) => p.includes('.decapod/managed/specs')) ||
        componentIds.some((c) => c === '.decapod/managed/specs' || c.includes('specs'));
      const epistemicClass = checkpointCount > 0
        ? 'checkpoint_trailer_observed'
        : ((prNum || taskMatch) ? 'pr_linked_no_checkpoint' : 'unlinked_observed');

      parsedNewestFirst.push({
        id: `gh_commit_${shortSha}`,
        source_rev: sha,
        source_short: shortSha,
        source_clock: timestamp,
        title: headline,
        author,
        commit_count: 1,
        additions: Number.isFinite(additions) ? additions : 0,
        deletions: Number.isFinite(deletions) ? deletions : 0,
        files_changed_count: detailFiles.length || filesChanged.length,
        files_changed: filesChanged,
        component_ids: componentIds,
        checkpoint_count: checkpointCount,
        pr_number: prNum,
        task_id: taskMatch ? taskMatch[0] : null,
        touches_specs: touchesSpecs,
        recorded_checks: Array.isArray(serverRev?.recorded_checks) ? serverRev.recorded_checks.slice(0, 32) : [],
        epistemic_class: epistemicClass,
      });
    }

    if (parsedNewestFirst.length === 0) return null;

    const projSha = String(mf?.commit_sha || '').trim().toLowerCase();
    let commitsAheadOfProjection = null;
    if (projSha) {
      const idx = parsedNewestFirst.findIndex((c) =>
        c.source_rev.toLowerCase() === projSha ||
        c.source_rev.toLowerCase().startsWith(projSha) ||
        projSha.startsWith(c.source_rev.toLowerCase()),
      );
      if (idx >= 0) commitsAheadOfProjection = idx;
    }

    const chronological = parsedNewestFirst.slice().reverse();
    const bucketTarget = Math.min(10, chronological.length);
    const epochs = [];
    for (let b = 0; b < bucketTarget; b += 1) {
      const start = Math.floor((b * chronological.length) / bucketTarget);
      const end = Math.floor(((b + 1) * chronological.length) / bucketTarget);
      const bucket = chronological.slice(start, Math.max(start + 1, end));
      if (bucket.length === 0) continue;
      const first = bucket[0];
      const last = bucket[bucket.length - 1];
      const compCounts = new Map();
      let prCount = 0;
      for (const c of bucket) {
        if (c.pr_number) prCount += 1;
        for (const cid of c.component_ids) {
          compCounts.set(cid, (compCounts.get(cid) || 0) + 1);
        }
      }
      const rankedComps = Array.from(compCounts.entries())
        .sort((a, z) => (z[1] - a[1]) || a[0].localeCompare(z[0]))
        .map((pair) => pair[0]);
      const firstDate = first.source_clock ? first.source_clock.slice(0, 10) : '';
      const lastDate = last.source_clock ? last.source_clock.slice(0, 10) : '';
      const idx = epochs.length;
      epochs.push({
        epoch_id: `epoch_gh_${String(idx + 1).padStart(2, '0')}_${last.source_short}`,
        index: idx,
        label: `E${String(idx + 1).padStart(2, '0')} · ${lastDate || last.source_short}`,
        date_start: first.source_clock,
        date_end: last.source_clock,
        from_sha: first.source_rev,
        from_short: first.source_short,
        to_sha: last.source_rev,
        to_short: last.source_short,
        commit_count: bucket.length,
        epistemic_class: 'browser_github_commit_history',
        headline: last.title,
        contains_anchor: false,
        top_components: rankedComps.slice(0, 5),
        component_ids: rankedComps,
        pr_linked_count: prCount,
        source_clock_span: firstDate && lastDate && firstDate !== lastDate ? `${firstDate} .. ${lastDate}` : (lastDate || firstDate),
        _commits: bucket.slice().reverse(),
      });
    }

    const newest = parsedNewestFirst[0];
    const record = {
      slug,
      latest_github_sha: newest.source_rev,
      latest_github_short: newest.source_short,
      commits_ahead_of_projection: commitsAheadOfProjection,
      commits: chronological,
      contributions: parsedNewestFirst,
      epochs,
    };
    if (githubCommitCache.size >= 24) {
      const oldestKey = githubCommitCache.keys().next().value;
      if (oldestKey !== undefined) githubCommitCache.delete(oldestKey);
    }
    githubCommitCache.set(cacheKey, {
      epoch: requestEpoch,
      expiresAt: nowMs() + 5 * 60 * 1000,
      value: record,
    });
    return record;
  }

  /** @param {{repoId?: string, pinnedHead?: string, signal?: AbortSignal}} [request] */
  async function fetchEpochIndex({ repoId, pinnedHead = '', signal } = {}) {
    const { value: mf, status } = await fetchManifoldObservation(repoId, { rev: pinnedHead, signal });
    const chain = mf?.published_epoch_chain;
    const revs = chain?.revisions || [];
    const retained = chain?.retained_observations || [];
    const head = revs[revs.length - 1];
    const serverContributions = head ? buildObservedContributions(mf?.revisions) : [];
    const shouldHydrateGitHub = Boolean(
      browserSourceEnabled &&
      !pinnedHead &&
      String(getProviderToken() || '').trim() &&
      (revs.length < 2 || serverContributions.length === 0),
    );
    const ghHistory = shouldHydrateGitHub
      ? await fetchGitHubRecentHistory(repoId, mf, { signal }).catch(() => null)
      : null;

    if (ghHistory && ghHistory.epochs.length > 0) {
      const mergedContributions = serverContributions.length > 0 ? serverContributions : ghHistory.contributions;
      const retainedBySha = new Map();
      for (const rev of [...revs, ...retained]) {
        if (rev && rev.sha && !retainedBySha.has(rev.sha)) {
          retainedBySha.set(rev.sha, rev);
        }
      }
      const retainedList = Array.from(retainedBySha.values()).map((rev, idx) => ({
        epoch_id: cloudEpochId(rev),
        index: idx,
        label: `Retained · ${rev.short_sha}`,
        sha: rev.sha,
        to_sha: rev.sha,
        short_sha: rev.short_sha,
        tree_sha: rev.tree_sha,
        predecessor_sha: rev.predecessor_sha ?? null,
        date_start: rev.timestamp,
        date_end: rev.timestamp,
        epistemic_class: 'cloud_published_structural_projection',
        headline: rev.subject,
        top_components: Array.isArray(rev.touched_components) ? rev.touched_components.slice(0, 5) : [],
        component_ids: Array.isArray(rev.touched_components) ? rev.touched_components : [],
      }));
      const aheadNote = ghHistory.commits_ahead_of_projection === 0
        ? 'Recent commit epochs and file attribution read directly from GitHub in browser memory. Zero source bytes sent to Darkmatter servers.'
        : (mf?.commit_sha
          ? `Recent commit epochs read directly from GitHub in browser memory (HEAD ${ghHistory.latest_github_short} is ahead of structural projection ${mf.commit_sha.slice(0, 7)}). Zero source bytes sent to Darkmatter servers.`
          : 'Recent commit epochs read directly from GitHub in browser memory. Zero source bytes sent to Darkmatter servers.');
      return {
        schema_version: 'darkmatter.workspace.epochs.v1',
        repository: mf?.repository || ghHistory.slug || String(repoId || ''),
        unavailable: false,
        source_free: true,
        head_sha: ghHistory.latest_github_sha,
        head_short: ghHistory.latest_github_short,
        anchor_sha: '',
        anchor_included: false,
        total_governed_commits_exact: null,
        total_indexed_commits: ghHistory.commits.length,
        coverage_ratio: null,
        epoch_count: ghHistory.epochs.length,
        epochs: ghHistory.epochs.map(({ _commits, ...publicEpoch }) => publicEpoch),
        retained_observations: retainedList,
        contributions: mergedContributions,
        file_details: {},
        coverage: {
          source_free: true,
          basis: 'browser_github_commit_history',
          status: 'observed',
          contribution_status: mergedContributions.length > 0 ? 'observed' : 'unavailable',
          latest_github_sha: ghHistory.latest_github_sha,
          commits_ahead_of_projection: ghHistory.commits_ahead_of_projection,
          disclosure: aheadNote,
        },
      };
    }

    const contributionStatus = serverContributions.length > 0 ? 'observed' : 'unavailable';
    return {
      schema_version: 'darkmatter.workspace.epochs.v1',
      repository: mf?.repository || String(repoId || ''),
      unavailable: !head,
      source_free: true,
      head_sha: head?.sha || '',
      head_short: head?.short_sha || '',
      anchor_sha: '',
      anchor_included: false,
      total_governed_commits_exact: null,
      total_indexed_commits: revs.length,
      coverage_ratio: null,
      epoch_count: revs.length,
      epochs: revs.map((rev, idx) => ({
        epoch_id: cloudEpochId(rev),
        index: idx,
        label: cloudEpochLabel(idx, rev),
        date_start: rev.timestamp,
        date_end: rev.timestamp,
        from_sha: rev.sha,
        from_short: rev.short_sha,
        to_sha: rev.sha,
        to_short: rev.short_sha,
        commit_count: 1,
        epistemic_class: 'cloud_published_structural_projection',
        headline: rev.subject,
        contains_anchor: false,
        top_components: Array.isArray(rev.touched_components) ? rev.touched_components.slice(0, 5) : [],
        component_ids: Array.isArray(rev.touched_components) ? rev.touched_components : [],
        pr_linked_count: rev.pr_number ? 1 : 0,
        source_clock_span: rev.timestamp ? rev.timestamp.slice(0, 10) : '',
      })),
      retained_observations: retained.map((rev, idx) => ({
        epoch_id: cloudEpochId(rev),
        index: idx,
        label: `Retained · ${rev.short_sha}`,
        sha: rev.sha,
        to_sha: rev.sha,
        short_sha: rev.short_sha,
        tree_sha: rev.tree_sha,
        predecessor_sha: rev.predecessor_sha ?? null,
        date_start: rev.timestamp,
        date_end: rev.timestamp,
        epistemic_class: 'cloud_published_structural_projection',
        headline: rev.subject,
        top_components: Array.isArray(rev.touched_components) ? rev.touched_components.slice(0, 5) : [],
        component_ids: Array.isArray(rev.touched_components) ? rev.touched_components : [],
      })),
      contributions: serverContributions,
      file_details: {},
      coverage: epochCoverage(chain?.status || status, {
        missing_predecessors: chain?.missing_predecessors,
        contribution_status: contributionStatus,
      }),
    };
  }

  /** @param {{repoId?: string, epochId?: string, pinnedHead?: string, signal?: AbortSignal}} [request] */
  async function fetchEpochDetail({ repoId, epochId, pinnedHead = '', signal } = {}) {
    const { value: headMf, status } = await fetchManifoldObservation(repoId, { rev: pinnedHead, signal });
    if (String(epochId || '').startsWith('epoch_gh_') && browserSourceEnabled) {
      const ghHistory = await fetchGitHubRecentHistory(repoId, headMf, { signal }).catch(() => null);
      const ghEpoch = ghHistory?.epochs?.find((e) => e.epoch_id === epochId) || null;
      if (!ghEpoch) {
        return { error: 'epoch_not_found', epoch_id: String(epochId || ''), source_free: true, coverage: epochCoverage(status) };
      }
      const touchedSet = new Set(ghEpoch.component_ids || []);
      const comps = Array.isArray(headMf?.components) ? headMf.components : [];
      const summary = {
        absent_at_epoch: 0,
        born_in_epoch: 0,
        transformed_in_epoch: 0,
        preexisting_unchanged: 0,
        observed_at_epoch: 0,
        total_head_components: comps.length,
      };
      const componentStates = {};
      for (const c of comps) {
        const cid = stripCompPrefixGlobal(c.id || c.canonical_id || '');
        if (!cid) continue;
        const touchingUnits = (ghEpoch._commits || []).filter((u) => (u.component_ids || []).includes(cid));
        const st = touchedSet.has(cid) ? 'transformed_in_epoch' : 'observed_at_epoch';
        summary[st] += 1;
        const fCount = Number(c.file_count || 1);
        const sBytes = Number(c.committed_bytes || c.source_bytes || (Number(c.approx_lines || 0) * 40) || 1000);
        componentStates[cid] = {
          canonical_id: `source_component::${cid}`,
          component_id: cid,
          status: st,
          files_at_epoch: fCount,
          bytes_at_epoch: sBytes,
          files_at_prev: null,
          bytes_at_prev: null,
          files_at_head: fCount,
          bytes_at_head: sBytes,
          files_delta_from_prev: null,
          bytes_delta_from_prev: null,
          scale_ratio_vs_head: 1,
          resolved_units_touching: touchingUnits.length,
          checkpoints_touching: touchingUnits.reduce((sum, u) => sum + Number(u.checkpoint_count || 0), 0),
          unlinked_touching: touchingUnits.filter((u) => u.epistemic_class === 'unlinked_observed').length,
          attribution_class: 'browser_github_commit_history',
        };
      }
      const ghDisclosure = 'Epoch commit activity read directly from GitHub in browser memory. Zero source bytes sent to Darkmatter servers.';
      return {
        schema_version: 'darkmatter.workspace.epoch_detail.v1',
        repo_key: (headMf && headMf.repository) || ghHistory.slug || String(repoId || ''),
        epoch_id: ghEpoch.epoch_id,
        index: ghEpoch.index,
        label: ghEpoch.label,
        from_sha: ghEpoch.from_sha,
        from_short: ghEpoch.from_short,
        to_sha: ghEpoch.to_sha,
        to_short: ghEpoch.to_short,
        date_start: ghEpoch.date_start,
        date_end: ghEpoch.date_end,
        total_commits_in_epoch: ghEpoch.commit_count,
        resolved_commits_count: ghEpoch._commits.length,
        bounded_sampled: false,
        source_free: true,
        contributions: ghEpoch._commits,
        coverage: {
          source_free: true,
          basis: 'browser_github_commit_history',
          status: 'observed',
          contribution_status: ghEpoch._commits.length > 0 ? 'observed' : 'unavailable',
          disclosure: ghDisclosure,
        },
        architecture_transformation: {
          schema_version: 'darkmatter.workspace.epoch_arch.v1',
          repo_key: (headMf && headMf.repository) || ghHistory.slug || String(repoId || ''),
          epoch_id: ghEpoch.epoch_id,
          revision_sha: ghEpoch.to_sha,
          revision_short: ghEpoch.to_short,
          prev_revision_sha: null,
          prev_revision_short: null,
          coverage_mode: 'browser_github_commit_history',
          first_parent_commits_in_epoch: ghEpoch.commit_count,
          full_dag_commits_in_epoch: ghEpoch.commit_count,
          summary,
          component_states: componentStates,
          epistemic_disclosure: ghDisclosure,
        },
        coverage_disclosure: ghDisclosure,
      };
    }
    if (!headMf) return { error: 'projection_unavailable', epoch_id: String(epochId || ''),
      source_free: true, coverage: epochCoverage(status) };
    const chain = headMf.published_epoch_chain;
    const revs = chain?.revisions || [];
    const retained = chain?.retained_observations || [];
    let idx = revs.findIndex((rev) => cloudEpochId(rev) === epochId);
    let rev = idx >= 0 ? revs[idx] : null;
    let isRetained = false;
    if (!rev) {
      const rIdx = retained.findIndex((item) => cloudEpochId(item) === epochId);
      if (rIdx >= 0) {
        idx = rIdx;
        rev = retained[rIdx];
        isRetained = true;
      }
    }
    if (!rev) return { error: 'epoch_not_found', epoch_id: String(epochId || ''),
      source_free: true, coverage: epochCoverage(chain.status, { missing_predecessors: chain?.missing_predecessors }) };
    const allKnown = isRetained ? retained : revs;
    const prevRev = rev.predecessor_sha ? (allKnown.find(({ sha }) => sha === rev.predecessor_sha) || null) : null;
    const headRev = { sha: headMf.commit_sha, tree_sha: headMf.tree_sha };
    const [headMesh, atMesh, prevMesh] = await Promise.all([
      fetchCodebaseMesh({ repoId, rev: headRev.sha, signal }),
      fetchCodebaseMesh({ repoId, rev: rev.sha, signal }),
      prevRev ? fetchCodebaseMesh({ repoId, rev: prevRev.sha, signal }) : Promise.resolve(null),
    ]);
    const matchesRevision = (mesh, revision) =>
      mesh?.revision?.sha === revision.sha && mesh.revision.tree_sha === revision.tree_sha;
    if (!matchesRevision(headMesh, headRev) || !matchesRevision(atMesh, rev) ||
        (prevRev && !matchesRevision(prevMesh, prevRev))) {
      return { error: 'projection_unavailable', epoch_id: epochId, source_free: true,
        coverage: epochCoverage('transport_unavailable') };
    }
    const headComps = headMesh.components;
    const cur = new Map(atMesh.components.map((c) => [c.id, c]));
    const prev = new Map((prevMesh ? prevMesh.components : []).map((c) => [c.id, c]));
    const summary = { absent_at_epoch: 0, born_in_epoch: 0, transformed_in_epoch: 0, preexisting_unchanged: 0, observed_at_epoch: 0, total_head_components: headComps.length };
    const componentStates = {};
    for (const h of headComps) {
      const a = cur.get(h.id);
      const p = prev.get(h.id);
      let status = prevRev ? 'preexisting_unchanged' : 'observed_at_epoch';
      if (!a) status = 'absent_at_epoch';
      else if (prevRev && !p) status = 'born_in_epoch';
      else if (p && (a.file_count !== p.file_count || a.source_bytes !== p.source_bytes)) status = 'transformed_in_epoch';
      summary[status] += 1;
      componentStates[h.id] = {
        canonical_id: h.canonical_id,
        component_id: h.id,
        status,
        files_at_epoch: a ? a.file_count : 0,
        bytes_at_epoch: a ? a.source_bytes : 0,
        files_at_prev: prevRev ? (p?.file_count ?? 0) : null,
        bytes_at_prev: prevRev ? (p?.source_bytes ?? 0) : null,
        files_at_head: h.file_count,
        bytes_at_head: h.source_bytes,
        files_delta_from_prev: prevRev ? (a?.file_count ?? 0) - (p?.file_count ?? 0) : null,
        bytes_delta_from_prev: prevRev ? (a?.source_bytes ?? 0) - (p?.source_bytes ?? 0) : null,
        scale_ratio_vs_head: a ? Math.min(1.35, Math.max(0.32, Number((a.source_bytes / Math.max(1, h.source_bytes)).toFixed(3)))) : 0,
        resolved_units_touching: 0,
        checkpoints_touching: 0,
        unlinked_touching: 0,
        attribution_class: status === 'absent_at_epoch' ? 'absent_at_epoch' : 'cloud_published_structural_projection',
      };
    }
    const allObservedContributions = buildObservedContributions(headMf.revisions);
    const epochContributions = allObservedContributions.filter((c) => {
      const cRev = String(c.source_rev || '').toLowerCase();
      const cShort = String(c.source_short || '').toLowerCase();
      const target = String(rev.sha || '').toLowerCase();
      return (cRev && target.startsWith(cRev)) || (cShort && target.startsWith(cShort));
    });
    return {
      schema_version: 'darkmatter.workspace.epoch_detail.v1',
      repo_key: (headMf && headMf.repository) || String(repoId || ''),
      epoch_id: epochId,
      index: idx,
      label: isRetained ? `Retained · ${rev.short_sha}` : cloudEpochLabel(idx, rev),
      from_sha: rev.sha,
      from_short: rev.short_sha,
      to_sha: rev.sha,
      to_short: rev.short_sha,
      date_start: rev.timestamp,
      date_end: rev.timestamp,
      total_commits_in_epoch: 1,
      resolved_commits_count: 1,
      bounded_sampled: false,
      source_free: true,
      contributions: epochContributions,
      coverage: epochCoverage(chain.status, {
        missing_predecessors: chain?.missing_predecessors,
        contribution_status: epochContributions.length > 0 ? 'observed' : 'unavailable',
      }),
      architecture_transformation: {
        schema_version: 'darkmatter.workspace.epoch_arch.v1',
        repo_key: (headMf && headMf.repository) || String(repoId || ''),
        epoch_id: epochId,
        revision_sha: rev.sha,
        revision_short: rev.short_sha,
        prev_revision_sha: prevRev ? prevRev.sha : null,
        prev_revision_short: prevRev ? prevRev.short_sha : null,
        coverage_mode: 'cloud_published_projections',
        first_parent_commits_in_epoch: 1,
        full_dag_commits_in_epoch: 1,
        summary,
        component_states: componentStates,
        epistemic_disclosure: CLOUD_EPOCH_DISCLOSURE,
      },
      coverage_disclosure: CLOUD_EPOCH_DISCLOSURE,
    };
  }

  function getCapabilities() {
    return {
      surface: 'cloud_hosted',
      label: browserSourceEnabled ? 'Darkmatter · Read-Only' : 'Darkmatter · Source-Free Read-Only',
      shortLabel: 'Darkmatter',
      detail: capabilityBoundary,
      sourceFree: true,
      browserSourceAvailable: browserSourceEnabled,
      browser_source_available: browserSourceEnabled,
      source_unavailable_disclosure: CLOUD_SOURCE_UNAVAILABLE_DISCLOSURE,
      workspace_epoch_basis: 'cloud_published_structural_projection',
      localExecutionAvailable: false,
      local_execution_available: false,
      local_filesystem_available: false,
      local_git_history_available: false,
      provider_model_execution_available: false,
      read_only: true,
      capability_boundary: capabilityBoundary,
      amnionStatus: 'hosted_inspection_only',
      cloudStatus: 'authenticated_cloud',
      classicViewHref: null,
      canInitializeRepo: false,
    };
  }

  async function fetchHealth() {
    return {
      status: 'ok',
      version: EXPECTED_SUPERSTRUCTURE_VERSION,
      mode: 'cloud',
      source_free: true,
      local_execution_available: false,
      amnion_enabled: true,
      cloud_connect_enabled: false,
      disclosure: capabilityBoundary,
    };
  }

  async function fetchRepositories() {
    const ctx = getAuthContext() || {};
    const repos = Array.isArray(ctx.repositories) ? ctx.repositories : [];
    return {
      repositories: repos.map((r) => ({
        id: String(r.id || r.project_id || ''),
        name: String(r.name || r.label || r.id || ''),
        label: String(r.label || r.name || r.id || ''),
        organization_id: r.organization_id || ctx.organizationId || '',
      })),
    };
  }

  async function fetchCodebaseHistory({ repoId, signal } = {}) {
    const mf = await fetchManifold(repoId, { signal });
    const revs = mf && Array.isArray(mf.revisions) ? mf.revisions : [];
    const availRevs = mf && Array.isArray(mf.available_revisions) ? mf.available_revisions : [];
    const recordedSnapshotCount = availRevs.filter((r) => r && typeof r.commit_sha === 'string' && r.commit_sha.trim()).length;
    const headSha = (mf && (mf.commit_sha || mf.selected_rev)) || (revs.length ? revs[revs.length - 1].sha : '');
    return {
      repository: (mf && mf.repository) || String(repoId || ''),
      pinned_head_sha: headSha,
      total_governed_commits: revs.length,
      recorded_snapshot_count: recordedSnapshotCount,
      anchor: {
        anchor_short_sha: revs.length ? String(revs[0].short_sha || revs[0].sha || '').slice(0, 7) : '',
        basis: 'cloud_published_structural_projection',
        confidence: 'source_free_projection',
        history_completeness: revs.length > 0 ? 'bounded_published_revisions' : 'unavailable',
        governed_commit_count: revs.length,
        pre_decapod_commit_count: 0,
        is_shallow: true,
        disclosure: capabilityBoundary,
      },
      overview_samples: revs,
      commits: revs,
    };
  }

  async function fetchCodebaseMesh({ repoId, rev = 'HEAD', compare = '', signal } = {}) {
    const requestedRev = rev && rev !== 'HEAD' ? rev : '';
    const mf = await fetchManifold(repoId, { rev: requestedRev, compare, signal });
    if (!mf) {
      return {
        schema_version: 'darkmatter.codebase_mesh.v1',
        generated_at: new Date().toISOString(),
        repository: String(repoId || ''),
        repo_scope: String(repoId || ''),
        default_branch: 'main',
        revision: { sha: '', short_sha: '', index: 0, timestamp: '', subject: 'Projection not yet published' },
        compare_revision: null,
        coverage: { source_unavailable: true, analyzed_source_files: 0, total_tree_entries: 0, edge_status: 'unavailable' },
        components: [],
        edges: [],
      };
    }
    const revs = Array.isArray(mf.revisions) ? mf.revisions : [];
    const activeRevObj = Object.assign({
      short_sha: mf.commit_sha.slice(0, 7),
      index: Math.max(0, revs.length - 1),
      timestamp: mf.generated_at || '',
      subject: '',
    }, revs.find((r) => r && r.sha === mf.commit_sha), {
      sha: mf.commit_sha,
      tree_sha: mf.tree_sha,
    });
    const normalizeCanonicalCompId = (rawId) => {
      const s = String(rawId || '').trim();
      if (!s) return '';
      return s.startsWith('source_component::') ? s : `source_component::${s}`;
    };
    const stripCompPrefix = (rawId) => {
      const s = String(rawId || '').trim();
      return s.startsWith('source_component::') ? s.slice('source_component::'.length) : s;
    };
    const comps = Array.isArray(mf.components) ? mf.components.map((c) => {
      const compId = stripCompPrefix(c.id || c.canonical_id || '');
      const canonicalId = c.canonical_id && String(c.canonical_id).trim()
        ? normalizeCanonicalCompId(c.canonical_id)
        : normalizeCanonicalCompId(compId);
      return {
        id: compId,
        canonical_id: canonicalId,
        label: String(c.label || c.name || compId || ''),
        name: String(c.name || compId || ''),
        slug: String(c.slug || c.name || compId || ''),
        layer: String(c.layer || 'domain'),
        language: String(c.language || 'unknown'),
        file_count: Number(c.file_count || 1),
        source_bytes: Number(c.committed_bytes || c.source_bytes || (Number(c.approx_lines || 0) * 40) || 1000),
        change_kind: String(c.change_kind || c.status_at_rev || 'unchanged'),
        in_cycle: Boolean(c.in_cycle),
      };
    }) : [];
    const compCanonicalById = new Map();
    for (const comp of comps) {
      if (comp.id) compCanonicalById.set(comp.id, comp.canonical_id);
      if (comp.canonical_id) compCanonicalById.set(comp.canonical_id, comp.canonical_id);
    }
    const resolveEdgeEndpointCanonicalId = (rawRef) => {
      const ref = String(rawRef || '').trim();
      if (!ref) return '';
      return compCanonicalById.get(ref) ||
        compCanonicalById.get(stripCompPrefix(ref)) ||
        normalizeCanonicalCompId(ref);
    };
    const edges = Array.isArray(mf.edges) ? mf.edges.map((e, i) => {
      const edgeId = String(e.edge_id || e.id || `edge-${i}`);
      const rawFrom = String(e.from || e.from_canonical_id || '').trim();
      const rawTo = String(e.to || e.to_canonical_id || '').trim();
      const fromId = stripCompPrefix(rawFrom);
      const toId = stripCompPrefix(rawTo);
      const fromCanonicalId = resolveEdgeEndpointCanonicalId(e.from_canonical_id || rawFrom);
      const toCanonicalId = resolveEdgeEndpointCanonicalId(e.to_canonical_id || rawTo);
      const edgeKind = String(e.edge_kind || e.kind || 'import');
      return {
        edge_id: edgeId,
        from_canonical_id: fromCanonicalId,
        to_canonical_id: toCanonicalId,
        edge_kind: edgeKind,
        basis: String(e.basis || (edgeKind === 'spec_ref' ? 'spec_reference' : 'explicit_fk')),
        in_cycle: Boolean(e.in_cycle),
        change_kind: String(e.change_kind || 'unchanged'),
        evidence_refs: Array.isArray(e.evidence_refs) ? e.evidence_refs : [],
        id: edgeId,
        from: fromId,
        to: toId,
        kind: edgeKind,
        weight: Number(e.weight || 1),
      };
    }) : [];
    return {
      schema_version: 'darkmatter.codebase_mesh.v1',
      generated_at: mf.generated_at || new Date().toISOString(),
      repository: mf.repository || String(repoId || ''),
      repo_scope: mf.repository || String(repoId || ''),
      default_branch: mf.default_branch || 'main',
      revision: activeRevObj,
      compare_revision: compare ? (revs.find((r) => r && (r.sha === compare || r.short_sha === compare)) || null) : null,
      coverage: {
        analyzed_source_files: comps.reduce((acc, c) => acc + c.file_count, 0),
        total_tree_entries: comps.reduce((acc, c) => acc + c.file_count, 0),
        excluded_binary_files: 0,
        excluded_vendor_files: 0,
        excluded_generated_files: 0,
        edge_status: 'source_free_cloud_projection',
      },
      components: comps,
      edges,
    };
  }

  async function fetchCodebaseOverlay({ repoId, rev = 'HEAD', signal } = {}) {
    const [snap, mf] = await Promise.all([
      fetchSnapshot(repoId, { signal }),
      fetchManifold(repoId, { rev: rev && rev !== 'HEAD' ? rev : '', signal }),
    ]);
    const metrics = parityApi && typeof parityApi.computeCloudQuantitativeMetrics === 'function'
      ? parityApi.computeCloudQuantitativeMetrics({ manifold: mf, snapshot: snap, repository: repoId })
      : null;
    const revSha = (mf && (mf.commit_sha || mf.selected_rev)) || '';
    const comps = mf && Array.isArray(mf.components) ? mf.components : [];
    const edges = mf && Array.isArray(mf.edges) ? mf.edges : [];
    const correspondences = mf && Array.isArray(mf.correspondences) ? mf.correspondences : [];
    const tasks = snap && Array.isArray(snap.tasks) ? snap.tasks : [];
    const taskById = new Map();
    for (const t of tasks) {
      if (t && t.id) taskById.set(String(t.id), t);
    }
    const compIds = new Set(comps.map((c) => stripCompPrefixGlobal(c.id || c.canonical_id || '')).filter(Boolean));
    const compToTasks = new Map();
    const compToSpecs = new Map();
    const addLink = (map, key, val) => {
      if (!key || !val) return;
      if (!map.has(key)) map.set(key, new Set());
      map.get(key).add(val);
    };
    for (const corr of correspondences) {
      if (!corr) continue;
      const cid = stripCompPrefixGlobal(corr.component_id || corr.component || '');
      const tid = String(corr.task_id || corr.subject_id || corr.governance_id || '').trim();
      if (cid && tid && compIds.has(cid)) {
        addLink(compToTasks, cid, tid);
      }
    }
    for (const t of tasks) {
      if (!t || !t.id) continue;
      const rawHints = [t.scope, t.dir_path, t.component]
        .flatMap((h) => String(h || '').split(','))
        .map((h) => h.trim())
        .filter(Boolean);
      for (const rawHint of rawHints) {
        const mappedComp = componentIdForGitHubPath(rawHint, compIds);
        if (mappedComp && compIds.has(mappedComp)) {
          addLink(compToTasks, mappedComp, String(t.id));
        }
        const hint = rawHint.toLowerCase();
        for (const c of comps) {
          const cid = stripCompPrefixGlobal(c.id || c.canonical_id || '');
          const slug = String(c.slug || c.name || cid).toLowerCase();
          const cidLow = cid.toLowerCase();
          if (hint === cidLow || hint === slug || (cidLow.length >= 3 && hint.includes(cidLow)) || (slug.length >= 3 && hint.includes(slug))) {
            addLink(compToTasks, cid, String(t.id));
          }
        }
      }
    }
    for (const c of comps) {
      const cid = stripCompPrefixGlobal(c.id || c.canonical_id || '');
      if (Array.isArray(c.spec_citations)) {
        for (const sp of c.spec_citations) {
          const clean = String(sp || '').trim();
          if (clean) addLink(compToSpecs, cid, clean);
        }
      }
    }
    for (const e of edges) {
      if (!e) continue;
      const kind = String(e.edge_kind || e.kind || '');
      if (kind !== 'spec_ref') continue;
      const fromId = stripCompPrefixGlobal(e.from || e.from_canonical_id || '');
      const toId = stripCompPrefixGlobal(e.to || e.to_canonical_id || '');
      const refs = Array.isArray(e.evidence_refs) ? e.evidence_refs.map((r) => String(r || '').trim()).filter(Boolean) : [];
      const fromIsSpec = fromId.includes('specs') || fromId.startsWith('.decapod');
      const targetComp = fromIsSpec ? toId : fromId;
      const specLabel = refs.length > 0 ? refs : [fromIsSpec ? fromId : toId];
      if (targetComp && compIds.has(targetComp)) {
        for (const sp of specLabel) addLink(compToSpecs, targetComp, sp);
      }
    }
    const verifiedSet = new Set((metrics && metrics.four_reality && metrics.four_reality.verified_current && metrics.four_reality.verified_current.entity_ids) || []);
    const staleSet = new Set((metrics && metrics.four_reality && metrics.four_reality.proven_stale && metrics.four_reality.proven_stale.entity_ids) || []);
    const bindings = comps.map((c) => {
      const rawId = stripCompPrefixGlobal(c.id || c.canonical_id || '');
      const cid = `source_component::${rawId}`;
      const linkedTasks = Array.from(compToTasks.get(rawId) || []).sort();
      const linkedSpecs = Array.from(compToSpecs.get(rawId) || []).sort();
      let blockerCount = 0;
      for (const tid of linkedTasks) {
        const task = taskById.get(tid);
        if (task && String(task.status || '').toLowerCase() === 'blocked') blockerCount += 1;
      }
      const proofStatus = verifiedSet.has(cid) ? 'verified' : (staleSet.has(cid) ? 'stale' : 'unverified');
      const bindingStatus = proofStatus === 'verified'
        ? 'verified'
        : (proofStatus === 'stale' ? 'stale' : ((linkedTasks.length > 0 || linkedSpecs.length > 0) ? 'bound' : 'observed'));
      return {
        component_id: rawId,
        revision_sha: revSha,
        status: bindingStatus,
        proof_status: proofStatus,
        linked_tasks: linkedTasks,
        linked_specs: linkedSpecs,
        task_count: linkedTasks.length,
        blocker_count: blockerCount,
      };
    });
    bindings.sort((a, b) => {
      const scoreA = (a.linked_tasks.length * 3) + (a.linked_specs.length * 2) + (a.proof_status === 'verified' ? 4 : 0);
      const scoreB = (b.linked_tasks.length * 3) + (b.linked_specs.length * 2) + (b.proof_status === 'verified' ? 4 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.component_id.localeCompare(b.component_id);
    });
    return {
      status: mf ? 'observed' : 'unavailable',
      revision_sha: revSha,
      coverage: {
        binding_status: mf ? 'observed' : 'unavailable',
        source_free: true,
        task_count_total: tasks.length,
      },
      bindings,
    };
  }

  async function fetchCodebaseMetrics({ repoId, rev = 'HEAD', compare = '', signal } = {}) {
    return await fetchQuantitativeMetrics(repoId, {
      rev: rev && rev !== 'HEAD' ? rev : '',
      compareRev: compare || '',
      signal,
    });
  }

  async function fetchCodebaseTrajectory({ repoId, compId, component, signal } = {}) {
    return await fetchComponentTrajectory(repoId, {
      component: compId || component || '',
      signal,
    });
  }

  async function fetchGovernanceScene({ repoId, signal } = {}) {
    const snap = await fetchSnapshot(repoId, { signal });
    const dm = typeof globalThis !== 'undefined' ? globalThis.Darkmatter : null;
    const norm = dm && typeof dm.normalizeSnapshot === 'function' ? dm.normalizeSnapshot(snap) : (snap || {});
    const tasks = Array.isArray(norm.tasks) ? norm.tasks : [];
    const relations = Array.isArray(norm.relations) ? norm.relations : [];
    return {
      schema_version: 'darkmatter.governance_scene.v1',
      source: Object.assign({ repo_scope: String(repoId || ''), mode: 'cloud', read_only: true }, norm.source || {}),
      entities: tasks.map((t) => ({
        canonical_id: `task::${String(t.id || '')}`,
        kind: 'task',
        id: String(t.id || ''),
        label: String(t.title || t.id || ''),
        status: String(t.status || 'open'),
        verification_state: String(t.verification_state || 'unverified'),
      })),
      edges: relations.map((rel, i) => ({
        id: `rel-${i}`,
        from_canonical_id: `task::${String(rel.source_id || '')}`,
        to_canonical_id: `task::${String(rel.target_id || '')}`,
        edge_kind: String(rel.edge_type || 'depends_on'),
      })),
      snapshot: norm,
    };
  }

  async function loadAuthorizedMultiRepoProjections(requestedRepoIds, signal) {
    const ctx = getAuthContext() || {};
    const authRepos = Array.isArray(ctx.repositories) ? ctx.repositories : [];
    let targetRepos = authRepos;
    if (Array.isArray(requestedRepoIds) && requestedRepoIds.length > 0) {
      const requestedSet = new Set(requestedRepoIds.map((id) => String(id || '').trim()).filter(Boolean));
      targetRepos = authRepos.filter((r) => {
        const rid = String((r && (r.id || r.project_id)) || '').trim();
        const rname = String((r && (r.name || r.label)) || '').trim();
        return requestedSet.has(rid) || (rname && requestedSet.has(rname));
      });
    }
    const bounded = targetRepos.slice(0, 8);
    const out = new Array(bounded.length);
    let nextIdx = 0;
    const concurrency = Math.min(4, bounded.length);
    const worker = async () => {
      while (nextIdx < bounded.length) {
        const idx = nextIdx++;
        const repo = bounded[idx];
        const rid = String((repo && (repo.id || repo.project_id)) || '').trim();
        const rname = String((repo && (repo.name || repo.label || rid)) || 'repository');
        if (!rid) {
          out[idx] = { repo, repoId: '', name: rname, manifold: null };
          continue;
        }
        try {
          const mf = await fetchManifold(rid, {
            organizationId: repo.organization_id || ctx.organizationId || undefined,
            signal,
          });
          out[idx] = { repo, repoId: rid, name: rname, manifold: mf || null };
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          out[idx] = { repo, repoId: rid, name: rname, manifold: null };
        }
      }
    };
    if (concurrency > 0) {
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
    }
    return out.filter(Boolean);
  }

  function extractRecordedCrossRepoEdges(repoProjections) {
    const knownByKey = new Map();
    for (const item of repoProjections) {
      if (!item || !item.repoId) continue;
      knownByKey.set(item.repoId, item.repoId);
      if (item.name) knownByKey.set(item.name, item.repoId);
      if (item.manifold && item.manifold.repository) {
        knownByKey.set(String(item.manifold.repository), item.repoId);
      }
    }
    const seen = new Set();
    const edges = [];
    for (const item of repoProjections) {
      const mf = item && item.manifold;
      if (!mf) continue;
      const rawCross = Array.isArray(mf.cross_repo_edges) ? mf.cross_repo_edges : [];
      for (const e of rawCross) {
        const fromRepo = knownByKey.get(String((e && (e.from_repo || e.from || item.repoId)) || '')) || item.repoId;
        const toRepo = knownByKey.get(String((e && (e.to_repo || e.to)) || '')) || '';
        if (!fromRepo || !toRepo || fromRepo === toRepo) continue;
        const kind = String((e && (e.edge_kind || e.kind)) || 'authorized_projection_link');
        const dedupeKey = `${fromRepo}->${toRepo}:${kind}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        edges.push({
          edge_id: String((e && (e.edge_id || e.id)) || `cross:${fromRepo}->${toRepo}:${edges.length}`),
          from_repo: fromRepo,
          to_repo: toRepo,
          from: fromRepo,
          to: toRepo,
          kind,
          edge_kind: kind,
          label: String((e && e.label) || kind),
        });
      }
    }
    return edges;
  }

  async function fetchEcosystem(opts = {}) {
    const ctx = getAuthContext() || {};
    const allRepos = Array.isArray(ctx.allRepositories) && ctx.allRepositories.length > 0
      ? ctx.allRepositories
      : (Array.isArray(ctx.repositories) ? ctx.repositories : []);
    const allOrgs = Array.isArray(ctx.allOrganizations) ? ctx.allOrganizations : [];
    const activeOrgId = String(ctx.organizationId || '');
    const activeOrgLabel = String(ctx.organizationLabel || '');

    // Scalable O(N) multi-org constellation path for large workspaces (> 12 repos or catalog-only refresh):
    // avoids an N+1 RPC storm across 500+ repositories while enriching every repo from live cached telemetry.
    if (opts.catalogOnly === true || allRepos.length > 12) {
      const repositories = allRepos.map((r) => {
        const repoId = String(r.id || r.repo_id || r.project_id || '');
        const orgId = String(r.cloud_org_id || r.organization_id || activeOrgId || '');
        const key = scopeKey(orgId, repoId);
        const mfEntry = manifoldCache.get(`${orgId}:${repoId}:latest`) || null;
        const cachedMf = (mfEntry && mfEntry.epoch === requestEpoch && mfEntry.value) ? mfEntry.value : null;
        const cachedSnap = snapshotCache.get(key) || null;
        const meta = structuralProjectionMeta.get(key) || null;
        const headSha = String(
          (cachedMf && (cachedMf.commit_sha || cachedMf.selected_rev))
          || (meta && (meta.commit_sha || meta.head_sha))
          || r.head_sha
          || ''
        );
        const comps = cachedMf && Array.isArray(cachedMf.components) ? cachedMf.components : [];
        const mfEdges = cachedMf && Array.isArray(cachedMf.edges) ? cachedMf.edges : [];
        const snapSummary = cachedSnap && cachedSnap.summary ? cachedSnap.summary : null;
        return {
          id: repoId,
          repo_id: repoId,
          name: r.name || r.label || repoId,
          label: r.label || r.name || repoId,
          github_slug: r.github_slug || '',
          organization_id: String(r.organization_id || r.cloud_org_id || activeOrgId || 'org'),
          cloud_org_id: String(r.cloud_org_id || r.organization_id || activeOrgId || ''),
          organization_slug: String(r.organization_slug || r.org_slug || activeOrgLabel || 'workspace'),
          organization_name: String(r.organization_name || r.org_name || r.organization_slug || activeOrgLabel || 'Workspace'),
          branch: String((cachedMf && cachedMf.default_branch) || r.branch || 'main'),
          head_sha: headSha,
          head_short_sha: headSha ? headSha.slice(0, 8) : (r.head_short_sha || ''),
          module_count: comps.length || Number(r.module_count || 0),
          edge_count: mfEdges.length || Number(r.edge_count || 0),
          tasks_open: snapSummary ? Number(snapSummary.tasks_open || 0) : Number(r.tasks_open || 0),
          active_agent_count: snapSummary ? Number(snapSummary.active_agents || 0) : Number(r.active_agent_count || 0),
          event_count: snapSummary ? Number(snapSummary.event_count || 0) : Number(r.event_count || 0),
          updated_at: String((cachedSnap && cachedSnap.generated_at) || r.updated_at || ''),
          governance_posture: r.governance_posture || r.posture || 'quiet_verified',
          projection_status: cachedMf ? 'observed_projection' : (r.projection_status || 'catalog_ready'),
          region_silhouettes: [],
        };
      });
      return {
        generated_at: new Date().toISOString(),
        organizations: allOrgs,
        repositories,
        edges: [],
        cross_repo_edges: [],
      };
    }

    const [hz, projections] = await Promise.all([
      fetchHorizon(opts),
      loadAuthorizedMultiRepoProjections(null, opts.signal),
    ]);
    const projById = new Map();
    for (const p of projections) {
      if (p && p.repoId) projById.set(p.repoId, p.manifold);
    }
    const catalogById = new Map();
    for (const r of allRepos) {
      const id = String(r && (r.id || r.repo_id || r.project_id) || '');
      if (id) catalogById.set(id, r);
    }
    const crossEdges = extractRecordedCrossRepoEdges(projections);
    const seenIds = new Set();
    const repositories = (hz.repositories || []).map((r) => {
      seenIds.add(r.id);
      const mf = projById.get(r.id) || null;
      const cat = catalogById.get(r.id) || null;
      const headSha = String((mf && (mf.commit_sha || mf.selected_rev)) || (cat && cat.head_sha) || '');
      const comps = mf && Array.isArray(mf.components) ? mf.components : [];
      const mfEdges = mf && Array.isArray(mf.edges) ? mf.edges : [];
      const revs = mf && Array.isArray(mf.revisions) ? mf.revisions : [];
      return {
        id: r.id,
        repo_id: r.id,
        name: r.name || r.label || r.id,
        label: r.label || r.name || r.id,
        github_slug: (cat && cat.github_slug) || '',
        organization_id: String((cat && (cat.organization_id || cat.cloud_org_id)) || activeOrgId || 'org'),
        cloud_org_id: String((cat && (cat.cloud_org_id || cat.organization_id)) || activeOrgId || ''),
        organization_slug: String((cat && cat.organization_slug) || activeOrgLabel || 'workspace'),
        organization_name: String((cat && cat.organization_name) || activeOrgLabel || 'Workspace'),
        branch: String((mf && mf.default_branch) || (cat && cat.branch) || 'main'),
        head_sha: headSha,
        head_short_sha: headSha ? headSha.slice(0, 8) : 'unpub',
        module_count: comps.length || Number(r.gravity_mass || (cat && cat.module_count) || 0),
        edge_count: mfEdges.length || Number((cat && cat.edge_count) || 0),
        tasks_open: Number(r.tasks_open || (cat && cat.tasks_open) || 0),
        active_agent_count: Number(r.active_agents || (cat && cat.active_agent_count) || 0),
        event_count: Number(r.event_count || (cat && cat.event_count) || 0),
        updated_at: String((cat && cat.updated_at) || ''),
        governed_commit_count: revs.length,
        governance_posture: r.posture || (cat && cat.governance_posture) || 'quiet_verified',
        projection_status: mf ? 'observed_projection' : 'projection_unpublished',
        region_silhouettes: [],
      };
    });
    // Include accessible repos from other organizations so the Constellation always spans every org the user belongs to.
    for (const r of allRepos) {
      const repoId = String(r && (r.id || r.repo_id || r.project_id) || '');
      if (!repoId || seenIds.has(repoId)) continue;
      seenIds.add(repoId);
      repositories.push({
        id: repoId,
        repo_id: repoId,
        name: r.name || r.label || repoId,
        label: r.label || r.name || repoId,
        github_slug: r.github_slug || '',
        organization_id: String(r.organization_id || r.cloud_org_id || 'org'),
        cloud_org_id: String(r.cloud_org_id || r.organization_id || ''),
        organization_slug: String(r.organization_slug || 'workspace'),
        organization_name: String(r.organization_name || r.organization_slug || 'Workspace'),
        branch: String(r.branch || 'main'),
        head_sha: String(r.head_sha || ''),
        head_short_sha: r.head_sha ? String(r.head_sha).slice(0, 8) : '',
        module_count: Number(r.module_count || 0),
        edge_count: Number(r.edge_count || 0),
        tasks_open: Number(r.tasks_open || 0),
        active_agent_count: Number(r.active_agent_count || 0),
        event_count: Number(r.event_count || 0),
        updated_at: String(r.updated_at || ''),
        governed_commit_count: 0,
        governance_posture: r.governance_posture || 'quiet_verified',
        projection_status: 'catalog_ready',
        region_silhouettes: [],
      });
    }
    return {
      generated_at: new Date().toISOString(),
      organizations: allOrgs,
      repositories,
      edges: crossEdges,
      cross_repo_edges: crossEdges,
    };
  }

  async function fetchFusion({ repos, signal } = {}) {
    const projections = await loadAuthorizedMultiRepoProjections(repos, signal);
    const watermarks = projections.map((p) => {
      const mf = p.manifold;
      const headSha = String((mf && (mf.commit_sha || mf.selected_rev)) || '');
      const comps = mf && Array.isArray(mf.components) ? mf.components : [];
      const mfEdges = mf && Array.isArray(mf.edges) ? mf.edges : [];
      return {
        repo_id: p.repoId,
        name: p.name,
        branch: String((mf && mf.default_branch) || 'main'),
        head_sha: headSha,
        head_short_sha: headSha ? headSha.slice(0, 8) : 'unpub',
        module_count: comps.length,
        edge_count: mfEdges.length,
        status: mf ? 'observed_projection' : 'projection_unpublished',
      };
    });
    const edges = extractRecordedCrossRepoEdges(projections);
    return {
      schema_version: 'darkmatter.cross_repo_fusion.v1',
      read_only: true,
      scope: 'cloud_bounded',
      atomic_global_snapshot: false,
      watermarks,
      edges,
      drift_count: 0,
      disclosure: watermarks.length >= 2
        ? 'Authorized multi-repo source-free projection fusion across connected organization repositories; non-atomic per-repository watermarks and zero raw source upload.'
        : 'Connect two or more authorized repositories in this organization to inspect multi-repo structural fusion. Non-atomic per-repository watermarks and zero raw source upload.',
    };
  }

  async function evaluateTemporalDrift({ repoId, fromRev = '', toRev = 'HEAD', signal } = {}) {
    const mf = await fetchManifold(repoId, { signal });
    const ctx = getAuthContext() || {};
    const resolvedOrgId = String(ctx.organizationId || '');
    let meta = resolvedOrgId ? structuralProjectionMeta.get(scopeKey(resolvedOrgId, repoId)) : null;
    if (!meta && repoId) {
      for (const [k, v] of structuralProjectionMeta.entries()) {
        if (k.endsWith(`:${String(repoId)}`)) {
          meta = v;
          break;
        }
      }
    }
    const rawAvail = (mf && Array.isArray(mf.available_revisions) && mf.available_revisions.length > 0)
      ? mf.available_revisions
      : (meta && Array.isArray(meta.available_revisions) ? meta.available_revisions : []);
    const recordedShas = [];
    const seenShas = new Set();
    for (const r of rawAvail) {
      const sha = String((r && (r.commit_sha || r.sha)) || '').trim().toLowerCase();
      if (sha && !seenShas.has(sha)) {
        seenShas.add(sha);
        recordedShas.push(sha);
      }
    }
    if (recordedShas.length < 2) {
      return {
        schema_version: 'darkmatter.temporal_pareto_drift.v1',
        unavailable: true,
        read_only: true,
        scope: 'cloud_bounded',
        recorded_snapshots: recordedShas.length,
        local_git_required: true,
        disclosure: 'Temporal Pareto Drift requires at least 2 recorded hosted structural projection snapshots for this repository. Arbitrary commit-level Git temporal drift requires local Desktop Darkmatter.',
      };
    }
    const matchesRecorded = (revStr) => {
      const norm = String(revStr || '').trim().toLowerCase();
      if (!norm || norm === 'head') return true;
      return recordedShas.some((s) => s === norm || s.startsWith(norm));
    };
    if (!matchesRecorded(fromRev) || !matchesRecorded(toRev)) {
      return {
        schema_version: 'darkmatter.temporal_pareto_drift.v1',
        unavailable: true,
        read_only: true,
        scope: 'cloud_bounded',
        recorded_snapshots: recordedShas.length,
        local_git_required: true,
        disclosure: 'Selected commit pair is not recorded as separate hosted structural projection snapshots. Arbitrary commit-level Git temporal drift requires local Desktop Darkmatter.',
      };
    }
    // Both endpoints are backed by recorded hosted structural projection snapshots:
    // return null so superstructure_controller runs deterministic client-side drift
    // across both fetched source-free meshes and attaches cloud_revision_disclosure.
    return null;
  }

  async function fetchSdlcSnapshot(repoId, opts = {}) {
    if (frozen) throw makeAbortError();
    const targetRepoId = String(repoId || '').trim();
    const ctx = getAuthContext() || {};
    const orgId = String(
      opts.organizationId ||
      (resolveOrganizationId ? resolveOrganizationId(targetRepoId, ctx) : '') ||
      ctx.organizationId ||
      '',
    ).trim();
    if (!targetRepoId || !orgId) {
      return {
        schema_version: CANONICAL_SDLC_SNAPSHOT_SCHEMA,
        capability_unavailable: true,
        read_only: true,
        grants_readiness: false,
        source: { mode: 'cloud', repository: targetRepoId, freshness: 'unavailable', read_only: true, grants_readiness: false },
        unavailable_surfaces: ['sdlc_snapshot'],
        degraded_reads: [{ surface: 'sdlc_snapshot', reason: 'capability_unavailable' }],
        degraded_extensions: [],
        extensions: [],
        sync_states: [],
        topology_bindings: [],
        observations: [],
        signal_rollups: [],
      };
    }

    const myEpoch = requestEpoch;
    const maxPages = Math.max(1, Math.min(10, Number(opts.maxPages) || 5));
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};

    const baseFilter = {};
    for (const k of ['extension_id', 'extension_kind', 'commit_sha', 'hash_alg', 'branch', 'tag', 'bucket_granularity', 'signal_key', 'environment']) {
      if (typeof opts[k] === 'string' && opts[k].trim()) baseFilter[k] = opts[k].trim();
    }
    const obsLimit = Math.max(1, Math.min(100, Number(opts.observationLimit) || 50));
    const rollupLimit = Math.max(1, Math.min(200, Number(opts.rollupLimit) || 100));
    const topoLimit = Math.max(1, Math.min(200, Number(opts.topologyLimit) || 100));

    const makeUnavailableEnvelope = (reasonCode) => ({
      schema_version: CANONICAL_SDLC_SNAPSHOT_SCHEMA,
      capability_unavailable: true,
      read_only: true,
      grants_readiness: false,
      source: {
        mode: 'cloud',
        repository: targetRepoId,
        freshness: 'unavailable',
        read_only: true,
        grants_readiness: false,
      },
      pagination: {
        observations: { total: 0, loaded: 0, has_more: false, truncated: false, next_cursor: null },
        rollups: { total: 0, loaded: 0, has_more: false, truncated: false, next_cursor: null },
        topology: { total: 0, loaded: 0, has_more: false, truncated: false, next_cursor: null },
      },
      unavailable_surfaces: ['sdlc_snapshot'],
      degraded_reads: [{ surface: 'sdlc_snapshot', reason: reasonCode || 'capability_unavailable' }],
      degraded_extensions: [],
      extensions: [],
      sync_states: [],
      topology_bindings: [],
      observations: [],
      signal_rollups: [],
    });

    try {
      const firstBody = Object.assign({
        version: 1,
        organization_id: orgId,
        project_id: targetRepoId,
        observation_limit: obsLimit,
        rollup_limit: rollupLimit,
        topology_limit: topoLimit,
      }, baseFilter);
      if (typeof opts.observationCursor === 'string' && opts.observationCursor.trim()) {
        firstBody.observation_cursor = opts.observationCursor.trim();
      }
      if (typeof opts.rollupCursor === 'string' && opts.rollupCursor.trim()) {
        firstBody.rollup_cursor = opts.rollupCursor.trim();
      }

      let firstPage;
      try {
        firstPage = await edgePost('repo-sdlc-snapshot', firstBody, reqOpts);
      } catch (err) {
        if (myEpoch !== requestEpoch || frozen || (combined.signal && combined.signal.aborted)) {
          throw makeAbortError();
        }
        if (isRevocationError(err)) {
          handleRevocation(err, { repoId: targetRepoId, orgId, source: 'repo-sdlc-snapshot' });
          throw err;
        }
        const status = Number(err && err.status);
        const code = String((err && (err.code || err.message)) || '').trim().toLowerCase();
        if (status === 404 || status === 501 || code === 'not_found' || code === 'unsupported_rpc' || code === 'capability_unavailable') {
          return makeUnavailableEnvelope('capability_unavailable');
        }
        throw err;
      }

      if (myEpoch !== requestEpoch || frozen || (combined.signal && combined.signal.aborted)) {
        throw makeAbortError();
      }
      if (!firstPage || typeof firstPage !== 'object') {
        return makeUnavailableEnvelope('capability_unavailable');
      }

      const obsSeen = new Set();
      const mergedObs = [];
      const addObs = (list) => {
        if (!Array.isArray(list)) return;
        for (const item of list) {
          if (!item || typeof item !== 'object') continue;
          const k = `${String(item.extension_id || '')}\0${String(item.observation_id || '')}`;
          if (obsSeen.has(k)) continue;
          obsSeen.add(k);
          mergedObs.push(Object.assign({}, item, { grants_readiness: false }));
        }
      };

      const rollupSeen = new Set();
      const mergedRollups = [];
      const addRollups = (list) => {
        if (!Array.isArray(list)) return;
        for (const item of list) {
          if (!item || typeof item !== 'object') continue;
          const k = `${String(item.extension_id || '')}\0${String(item.signal_key || '')}\0${String(item.bucket_granularity || '')}\0${String(item.bucket_start || '')}`;
          if (rollupSeen.has(k)) continue;
          rollupSeen.add(k);
          mergedRollups.push(Object.assign({}, item, { grants_readiness: false }));
        }
      };

      addObs(firstPage.observations);
      addRollups(firstPage.signal_rollups);

      let obsCursor = firstPage.pagination && firstPage.pagination.observations && firstPage.pagination.observations.has_more
        ? firstPage.pagination.observations.next_cursor
        : null;
      let rollupCursor = firstPage.pagination && firstPage.pagination.rollups && firstPage.pagination.rollups.has_more
        ? firstPage.pagination.rollups.next_cursor
        : null;
      let obsHasMore = Boolean(obsCursor);
      let rollupHasMore = Boolean(rollupCursor);
      const unavailableSet = new Set(Array.isArray(firstPage.unavailable_surfaces) ? firstPage.unavailable_surfaces : []);
      const degradedReads = Array.isArray(firstPage.degraded_reads) ? firstPage.degraded_reads.slice() : [];
      const degradedExtensions = Array.isArray(firstPage.degraded_extensions) ? firstPage.degraded_extensions.slice() : [];

      for (let page = 1; page < maxPages && (obsCursor || rollupCursor); page += 1) {
        if (myEpoch !== requestEpoch || frozen || (combined.signal && combined.signal.aborted)) {
          throw makeAbortError();
        }
        const nextBody = Object.assign({
          version: 1,
          organization_id: orgId,
          project_id: targetRepoId,
          observation_limit: obsLimit,
          rollup_limit: rollupLimit,
          topology_limit: 1,
        }, baseFilter);
        if (obsCursor) nextBody.observation_cursor = obsCursor;
        if (rollupCursor) nextBody.rollup_cursor = rollupCursor;
        const nextPage = await edgePost('repo-sdlc-snapshot', nextBody, reqOpts);
        if (myEpoch !== requestEpoch || frozen || (combined.signal && combined.signal.aborted)) {
          throw makeAbortError();
        }
        if (!nextPage || typeof nextPage !== 'object') break;
        if (obsCursor) {
          addObs(nextPage.observations);
          const nextObsCursor = nextPage.pagination && nextPage.pagination.observations && nextPage.pagination.observations.has_more
            ? nextPage.pagination.observations.next_cursor
            : null;
          obsCursor = nextObsCursor && nextObsCursor !== obsCursor ? nextObsCursor : null;
          obsHasMore = Boolean(obsCursor);
        }
        if (rollupCursor) {
          addRollups(nextPage.signal_rollups);
          const nextRollupCursor = nextPage.pagination && nextPage.pagination.rollups && nextPage.pagination.rollups.has_more
            ? nextPage.pagination.rollups.next_cursor
            : null;
          rollupCursor = nextRollupCursor && nextRollupCursor !== rollupCursor ? nextRollupCursor : null;
          rollupHasMore = Boolean(rollupCursor);
        }
        if (Array.isArray(nextPage.unavailable_surfaces)) {
          for (const s of nextPage.unavailable_surfaces) unavailableSet.add(s);
        }
        if (Array.isArray(nextPage.degraded_reads)) {
          for (const dr of nextPage.degraded_reads) degradedReads.push(dr);
        }
      }

      const topoList = Array.isArray(firstPage.topology_bindings)
        ? firstPage.topology_bindings.map((t) => Object.assign({}, t, { grants_readiness: false }))
        : [];
      const unavailableSurfaces = Array.from(unavailableSet).sort();
      const result = {
        schema_version: CANONICAL_SDLC_SNAPSHOT_SCHEMA,
        generated_at: String(firstPage.generated_at || new Date().toISOString()),
        capability_unavailable: false,
        read_only: true,
        grants_readiness: false,
        source: Object.assign({
          mode: 'cloud',
          repository: targetRepoId,
          freshness: (unavailableSurfaces.length > 0 || degradedExtensions.length > 0) ? 'degraded' : 'live',
          read_only: true,
          grants_readiness: false,
        }, firstPage.source || {}),
        pagination: {
          observations: {
            total: Number((firstPage.pagination && firstPage.pagination.observations && firstPage.pagination.observations.total) || mergedObs.length),
            loaded: mergedObs.length,
            has_more: obsHasMore,
            truncated: obsHasMore,
            next_cursor: obsCursor,
          },
          rollups: {
            total: Number((firstPage.pagination && firstPage.pagination.rollups && firstPage.pagination.rollups.total) || mergedRollups.length),
            loaded: mergedRollups.length,
            has_more: rollupHasMore,
            truncated: rollupHasMore,
            next_cursor: rollupCursor,
          },
          topology: (firstPage.pagination && firstPage.pagination.topology) || {
            total: topoList.length,
            loaded: topoList.length,
            has_more: false,
            truncated: false,
            next_cursor: null,
          },
        },
        unavailable_surfaces: unavailableSurfaces,
        degraded_reads: degradedReads,
        degraded_extensions: degradedExtensions,
        extensions: Array.isArray(firstPage.extensions) ? firstPage.extensions : [],
        sync_states: Array.isArray(firstPage.sync_states) ? firstPage.sync_states : [],
        topology_bindings: topoList,
        observations: mergedObs,
        signal_rollups: mergedRollups,
      };
      sdlcSnapshotCache.set(scopeKey(orgId, targetRepoId), result);
      return result;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchFleetOverview(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = (reason) => ({
      schema_version: CANONICAL_FLEET_OVERVIEW_SCHEMA,
      capability_unavailable: true,
      read_only: true,
      grants_readiness: false,
      atomic_global_snapshot: false,
      freshness: 'unavailable',
      unavailable_shards: [{ shard_scope: 'org_primary', status: 'unavailable', reason }],
      viewer_authorized_repo_count: 0,
      authorized_repositories: [],
      groups: [],
      members: [],
    });
    if (!orgId) return makeUnavailable('organization_required');
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = { version: 1, organization_id: orgId };
      if (typeof opts.mode === 'string' && opts.mode.trim()) payload.mode = opts.mode.trim().toLowerCase();
      if (typeof opts.groupId === 'string' && opts.groupId.trim()) payload.group_id = opts.groupId.trim();
      if (typeof opts.projectId === 'string' && opts.projectId.trim()) payload.project_id = opts.projectId.trim();
      if (Number.isSafeInteger(opts.limit) && opts.limit >= 1 && opts.limit <= 200) payload.limit = opts.limit;
      if (typeof opts.cursor === 'string' && opts.cursor.trim()) payload.cursor = opts.cursor.trim();
      const res = await edgePost('fleet-overview', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_FLEET_OVERVIEW_SCHEMA,
        capability_unavailable: false,
        read_only: true,
        grants_readiness: false,
        atomic_global_snapshot: false,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return makeUnavailable('capability_unavailable');
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchOrgAssuranceIndex(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_ORG_ASSURANCE_INDEX_SCHEMA,
      capability_unavailable: true,
      read_only: true,
      grants_readiness: false,
      atomic_global_snapshot: false,
      summary: {
        authorized_row_count: 0,
        stale_dr_count: 0,
        pq_hndl_high_or_critical_count: 0,
        legal_hold_count: 0,
        exact_numerator_sum: null,
        exact_denominator_sum: null,
      },
      items: [],
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = { version: 1, action: 'query', organization_id: orgId };
      for (const [optKey, wireKey] of [
        ['indexKind', 'index_kind'], ['subjectKey', 'subject_key'], ['secondaryKey', 'secondary_key'],
        ['severity', 'severity'], ['freshnessState', 'freshness_state'], ['environment', 'environment'],
        ['commitSha', 'commit_sha'], ['branch', 'branch'], ['tag', 'tag'], ['cursor', 'cursor'],
      ]) {
        if (typeof opts[optKey] === 'string' && opts[optKey].trim()) payload[wireKey] = opts[optKey].trim();
      }
      if (typeof opts.staleDrOnly === 'boolean') payload.stale_dr_only = opts.staleDrOnly;
      if (Number.isSafeInteger(opts.limit) && opts.limit >= 1 && opts.limit <= 200) payload.limit = opts.limit;
      const res = await edgePost('org-assurance-index', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_ORG_ASSURANCE_INDEX_SCHEMA,
        capability_unavailable: false,
        read_only: true,
        grants_readiness: false,
        atomic_global_snapshot: false,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchDeliveryPolicy(repoId, opts = {}) {
    if (frozen) throw makeAbortError();
    const argObj = repoId && typeof repoId === 'object' ? repoId : null;
    const effectiveOpts = argObj ? Object.assign({}, argObj, opts) : opts;
    const targetRepoId = String(argObj ? (argObj.repoId || argObj.project_id || '') : (repoId || '')).trim();
    const ctx = getAuthContext() || {};
    const orgId = String(effectiveOpts.organizationId || ctx.organizationId || '').trim();
    if (!orgId || !targetRepoId) {
      return {
        status: 'default_observe_only',
        delivery_mode: 'observe_only',
        emergency_stop: false,
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, effectiveOpts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const res = await edgePost('delivery-control', {
        version: 1,
        action: 'get_policy',
        organization_id: orgId,
        project_id: targetRepoId,
        environment: String(effectiveOpts.environment || 'production').trim() || 'production',
      }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, { grants_readiness: false });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return {
          status: 'default_observe_only',
          delivery_mode: 'observe_only',
          emergency_stop: false,
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchNotificationRoutes(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) {
      return { status: 'unavailable', routes: [], grants_readiness: false, capability_unavailable: true };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const res = await edgePost('notifications-bridge', {
        version: 1,
        action: 'list_notification_routes',
        organization_id: orgId,
      }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, { grants_readiness: false });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return { status: 'unavailable', routes: [], grants_readiness: false, capability_unavailable: true };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function runSpatialQuery({ question, questionId, repoId, rev = 'HEAD', stratum = 'code_graph', canonicalId, spatialState, signal } = {}) {
    const qId = questionId || question || 'Q1';
    const ans = await answerSpatialQuestion(repoId, {
      questionId: qId,
      canonicalId: canonicalId || '',
      spatialState: spatialState || { perspective: 'codebase', rev, stratum },
      signal,
    });
    if (!ans) return null;
    return Object.assign({}, ans, {
      question_id: ans.question_id || qId,
      title: ans.title || qId,
      stratum,
      disclosure: capabilityBoundary,
      summary: ans.answer || ans.summary || '',
    });
  }

  return Object.freeze({
    id: 'cloud_source_free',
    surface: 'cloud_hosted',
    contractVersion: SUPERSTRUCTURE_HOST_CONTRACT,
    mode: 'cloud',
    sourceFree: true,
    browserSourceAvailable: browserSourceEnabled,
    localExecutionAvailable: false,
    capabilities,
    getCapabilities,
    fetchEpochIndex,
    fetchEpochDetail,
    ...(browserSourceEnabled ? { fetchComponentDetail } : {}),
    ...(browserSourceEnabled && requestSourceAuthorizationFn ? { requestSourceAuthorization: requestSourceAuthorizationFn } : {}),
    fetchFileSource,
    fetchCommitDiff,
    fetchFileSymbols,
    getHostMenuActions: () => getHostMenuActions(),
    getRepositories: () => {
      const ctx = getAuthContext() || {};
      return Array.isArray(ctx.repositories) ? ctx.repositories.slice() : [];
    },
    getGovernanceDecisions: (repoId) => {
      const ctx = getAuthContext() || {};
      return typeof ctx.getGovernanceDecisions === 'function' ? ctx.getGovernanceDecisions(repoId) : [];
    },
    submitGovernanceDecision: (item, action, reason) => {
      const ctx = getAuthContext() || {};
      return typeof ctx.submitGovernanceDecision === 'function'
        ? ctx.submitGovernanceDecision(item, action, reason)
        : Promise.reject(new Error('governance_submit_unavailable'));
    },
    fetchHealth,
    fetchRepositories,
    fetchCodebaseHistory,
    fetchCodebaseMesh,
    fetchCodebaseOverlay,
    fetchCodebaseMetrics,
    fetchCodebaseTrajectory,
    fetchGovernanceScene,
    fetchGovernanceTrajectory: (arg, legacyOpts) => {
      if (typeof arg === 'string') return fetchGovernanceTrajectory(arg, legacyOpts);
      const o = arg || {};
      return fetchGovernanceTrajectory(o.repoId || '', {
        subjectCanonicalId: o.canonicalId || o.subjectCanonicalId || o.subjectId,
        signal: o.signal,
      });
    },
    fetchSupervisoryReentry: fetchReentry,
    fetchEcosystem,
    fetchFusion,
    evaluateTemporalDrift,
    runSpatialQuery,
    fetchSnapshot,
    fetchSdlcSnapshot,
    fetchFleetOverview,
    fetchOrgAssuranceIndex,
    fetchDeliveryPolicy,
    fetchNotificationRoutes,
    bindSdlcSnapshotToManifold,
    fetchManifold,
    fetchManifoldLineage,
    fetchHorizon,
    fetchQuantitativeMetrics,
    evaluateReasoning: (arg, legacyReq) => {
      if (typeof arg === 'string') return evaluateReasoning(arg, legacyReq);
      const o = arg || {};
      return evaluateReasoning(o.repoId || '', o);
    },
    fetchComponentTrajectory,
    answerSpatialQuestion,
    fetchReentry,
    investigations,
    subscribeEvents: () => () => {},
    diffAndPushUpdate,
    purgeRepo,
    setFrozen,
    isFrozen,
    getCachedSnapshot,
    getCachedManifold,
    getConnectionState,
    resetProtectedState,
    getDiagnostics: () => ({
      requestEpoch,
      requestSeq,
      frozen,
      inFlightCount: inFlightRequests.size,
      lastPushedFingerprint,
      cachedSnapshots: snapshotCache.size,
      cachedManifolds: manifoldCache.size,
      coalescedReadCount: telemetry.coalescedReadCount,
      deduplicatedObservationCount: telemetry.deduplicatedObservationCount,
      staleFencedCount: telemetry.staleFencedCount,
      connectionState: Object.assign({}, connectionState),
    }),
  });
}

const RATELIMIT_PREVIEW = Object.freeze({
  marker: 'ratelimit-v0.3.1',
  repository: 'uber-go/ratelimit',
  tag: 'v0.3.1',
  tier: 'Micro',
  language: 'go',
  tagline: 'Leaky-bucket rate limiter',
  commit: '61eed72d6bdef7c5f51be1c7ae7c824750f53efe',
  tree: '3c7110a11bb58aecd7f8e103075269b406b0e8be',
  artifactSha256: '9d5408b24689c59d418e9b7ede815ad042dc12eb3931fa82dcca3b0e96bb628a',
  maxBytes: 128 * 1024,
  components: 7,
  spdx: 'MIT',
  files: Object.freeze([
    'ratelimit.go', 'limiter_atomic.go', 'limiter_atomic_int64.go', 'limiter_mutexbased.go',
    'ratelimit_test.go', 'ratelimit_bench_test.go', 'example_test.go',
  ]),
});

const PUBLIC_PREVIEW_CATALOG = Object.freeze([
  RATELIMIT_PREVIEW,
  Object.freeze({
    marker: 'zap-v1.28.0',
    repository: 'uber-go/zap',
    tag: 'v1.28.0',
    tier: 'Medium',
    language: 'go',
    tagline: 'Blazing-fast, structured, leveled logging in Go',
    commit: '5b81b37b81b8e2ed447a6f57991e372ee4fa5c8f',
    tree: '21f2eb1f9477605c73f529cdff7228662e29bb87',
    artifactSha256: '88dd5d77a8bf7db075710f6b797447a44808975759769d7415a5218a7376226f',
    maxBytes: 262144,
    components: 18,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'fx-v1.24.0',
    repository: 'uber-go/fx',
    tag: 'v1.24.0',
    tier: 'Medium',
    language: 'go',
    tagline: 'Dependency injection application framework for Go',
    commit: '443b55a9f03efcacafac0b7777d5c91425cf2c35',
    tree: 'd0b85269f288a22001709419258f31e37743ab1f',
    artifactSha256: 'c4a730586ae2790a7a872839f7280275746523776c4b5c33f412cd3f96f803e1',
    maxBytes: 262144,
    components: 16,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'httprouter-v1.3.0',
    repository: 'julienschmidt/httprouter',
    tag: 'v1.3.0',
    tier: 'Small',
    language: 'go',
    tagline: 'Zero-allocation radix-tree HTTP request router',
    commit: '4eec211fa4e8df74ed978dc5681612131854144f',
    tree: 'c8950c7056b5534ef5f54832bdecaa179ac3099b',
    artifactSha256: 'dc3ca8e7fcab81a38f01c6c0a184fb0c99d17b7f41ce85591f464791d408f3da',
    maxBytes: 131072,
    components: 6,
    spdx: 'BSD-3-Clause',
  }),
  Object.freeze({
    marker: 'express-4.21.2',
    repository: 'expressjs/express',
    tag: '4.21.2',
    tier: 'Compact',
    language: 'javascript',
    tagline: 'Minimalist Node.js HTTP middleware & routing framework',
    commit: '1faf228935aa0a13111f92c28ee795be64ce3f0f',
    tree: 'd713ae63b79490e083adf66e5bc434e249ddeece',
    artifactSha256: '47453a2f8ad6835951d55e651cbe3ed60e15e85aa7d7bd6b5a640efd51c7ebef',
    maxBytes: 131072,
    components: 12,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'raft-v1.7.1',
    repository: 'hashicorp/raft',
    tag: 'v1.7.1',
    tier: 'Mid',
    language: 'go',
    tagline: 'Distributed Raft consensus state machine & log replication',
    commit: '42d34464b2d203e389e11ed6d43db698792c0604',
    tree: '90cd95b83653eb6f7a74933905d3bb7f1548f606',
    artifactSha256: '6821635362b8ef6e0b19791acec62936b5a54ee9ae72f8dbe0e8dc3796e6d235',
    maxBytes: 458752,
    components: 18,
    spdx: 'MPL-2.0',
  }),
  Object.freeze({
    marker: 'hcl-v2.25.0',
    repository: 'hashicorp/hcl',
    tag: 'v2.25.0',
    tier: 'Medium',
    language: 'go',
    tagline: 'Structured configuration language toolkit & expression evaluator',
    commit: '00057cf06d7b38a3f89e6e54d622eee98322b314',
    tree: 'd959bee909af502fe97ce3e718ad82d58a103374',
    artifactSha256: '0fddbfe0a5253198970bc458e8c96ec468dc4611df212dd7c796c791285adc72',
    maxBytes: 262144,
    components: 18,
    spdx: 'MPL-2.0',
  }),
  Object.freeze({
    marker: 'terraform-v1.17.3',
    repository: 'hashicorp/terraform',
    tag: 'v1.17.3',
    tier: 'Mega',
    language: 'go',
    tagline: 'Declarative infrastructure-as-code graph planner & state engine',
    commit: 'ae1d170d0a48b0b5f70666c43d6d190c9ca49b55',
    tree: 'fa158a7ab7057cae8ae9d8aea48f33f78825967d',
    artifactSha256: '1a07bcdfdbc8bd8151c9febc3a1aea64929bb728c570ba1ff5a9a069546b5e54',
    maxBytes: 720896,
    components: 24,
    spdx: 'BSL-1.1',
  }),
  Object.freeze({
    marker: 'fastapi-0.115.6',
    repository: 'fastapi/fastapi',
    tag: '0.115.6',
    tier: 'Mid',
    language: 'python',
    tagline: 'Modern async Python API framework, DI & OpenAPI schema engine',
    commit: 'bb8c2a64981d3e806575a445115f29eddf014c77',
    tree: '1bc16b08e75cf61a8617fe76314cb12e786c6dfd',
    artifactSha256: 'fe6c01c577ddc311585e78cf5ad1b27924d25c47b87eb117c2e9786b820bd706',
    maxBytes: 131072,
    components: 17,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'axum-v0.7.9',
    repository: 'tokio-rs/axum',
    tag: 'axum-v0.7.9',
    tier: 'Mid',
    language: 'rust',
    tagline: 'Modular Rust async web framework built on Tokio & Tower',
    commit: '9983bc1da460becd3a0f08c513d610411e84dd43',
    tree: '81bf1523d557ad0c2af0f42c4a8071325c12cc92',
    artifactSha256: '2a0847f1ce761cf539413cf185914a4498d6451541715494cba4f9e9bf8e6d11',
    maxBytes: 131072,
    components: 14,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'redis-7.4.2',
    repository: 'redis/redis',
    tag: '7.4.2',
    tier: 'Large',
    language: 'c',
    tagline: 'High-performance C in-memory data engine, persistence & cluster',
    commit: 'a0a6f23d997b024689ba157916837f493a593a34',
    tree: '9b5488d436d4a4a0f127ff6e80f7c2e45343b4d8',
    artifactSha256: 'cf326468f530256e4dbfd906dea4968aef3bf20e6bd84aaafb48f4e9f6f61e3c',
    maxBytes: 720896,
    components: 24,
    spdx: 'NOASSERTION',
  }),
  Object.freeze({
    marker: 'prometheus-v3.1.0',
    repository: 'prometheus/prometheus',
    tag: 'v3.1.0',
    tier: 'Large',
    language: 'go',
    tagline: 'Cloud-native TSDB, PromQL query engine, scraper & alert rules',
    commit: '7086161a93b262aa0949dbf2aba15a5a7b13e0a3',
    tree: '4de8a35982358c25c068dd67dc3b38b886fb9ce9',
    artifactSha256: 'c220dbfad53f891f72ed2a10f6c12942e3b1a93ddb555186eba884ee05870e80',
    maxBytes: 393216,
    components: 22,
    spdx: 'Apache-2.0',
  }),
  Object.freeze({
    marker: 'go-1.23.4',
    repository: 'golang/go',
    tag: 'go1.23.4',
    tier: 'Mega',
    language: 'go',
    tagline: 'Go language runtime, compiler, toolchain & core standard library',
    commit: '194de8fbfaf4c3ed54e1a3c1b14fc67a830b8d95',
    tree: 'cde752c9cafd6314b74dbd489bc038bdedf674cb',
    artifactSha256: 'f42821825bb3b585b37d205b823ac96e60926252d01069dc0d5c4d35623b423e',
    maxBytes: 393216,
    components: 24,
    spdx: 'BSD-3-Clause',
  }),
  Object.freeze({
    marker: 'kubernetes-v1.32.0',
    repository: 'kubernetes/kubernetes',
    tag: 'v1.32.0',
    tier: 'Mega',
    language: 'go',
    tagline: 'Production container orchestration control plane & node runtime',
    commit: '70d3cc986aa8221cd1dfb1121852688902d3bf53',
    tree: '195abcc8a74b362b88fc76b0ee676a3354e4937e',
    artifactSha256: '8c0c25c475c59e34bb69802449beed556e851827e3eb96c5bacd3684d15813d0',
    maxBytes: 262144,
    components: 24,
    spdx: 'Apache-2.0',
  }),
  Object.freeze({
    marker: 'apimachinery-v0.32.0',
    repository: 'kubernetes/apimachinery',
    tag: 'v0.32.0',
    tier: 'Large',
    language: 'go',
    tagline: 'Kubernetes API schema, runtime codecs, watch & meta machinery',
    commit: '59e9003f02d6f0c8fff53719a7a0604ec82ee9a9',
    tree: '3e6332d5c4b8724be862d9be0fc5c9fd1a39cd75',
    artifactSha256: '1f12edc427bd45a66916f89288c3ace7e16c65ccb6a4617626c0edf17eba3332',
    maxBytes: 458752,
    components: 22,
    spdx: 'Apache-2.0',
  }),
  Object.freeze({
    marker: 'client-go-v0.32.0',
    repository: 'kubernetes/client-go',
    tag: 'v0.32.0',
    tier: 'Large',
    language: 'go',
    tagline: 'Official Kubernetes Go client, informers, discovery & rest transport',
    commit: '0d554618e21a4605cafd4264a685b916d2c024e9',
    tree: '90521337d9efd7da87b4cd39a2a2199339126313',
    artifactSha256: '0291f5a43e9f20bf1e20011be9c977faba94992340eabb71207ee6afc4e66c48',
    maxBytes: 393216,
    components: 22,
    spdx: 'Apache-2.0',
  }),
]);

const PUBLIC_PREVIEW_BY_REPO = new Map(PUBLIC_PREVIEW_CATALOG.map((item) => [item.repository, item]));

function createPublicRatelimitPreview({ hostMenuActions = [] } = {}, versionSuffix) {
  const disclosure = 'Pinned public open-source releases across Micro to Mega complexity. Static imports and symbol links reflect committed upstream source; history, custody, and execution are unavailable in this preview.';
  const unavailable = () => ({ error: 'Only pinned public showcase snapshots are available in this preview.' });
  const resolveEntry = (scope = {}) => {
    const rawId = scope?.repoId;
    if (!rawId || rawId === 'default') return RATELIMIT_PREVIEW;
    return PUBLIC_PREVIEW_BY_REPO.get(rawId) || null;
  };
  const isPinnedFor = (entry, rev) => !rev || rev === 'HEAD' || rev === entry.commit || rev === entry.commit.slice(0, 8);
  const validateScope = (scope = {}) => {
    const entry = resolveEntry(scope);
    if (!entry) return null;
    if (!isPinnedFor(entry, scope.rev) || !isPinnedFor(entry, scope.pinnedHead) || scope.compare) return null;
    return entry;
  };
  const corpusPromises = new Map();

  function loadCorpus(entry) {
    if (!corpusPromises.has(entry.marker)) {
      const url = new URL(`../darkmatter/preview/${entry.marker}.json${versionSuffix}`, import.meta.url);
      const limit = entry.maxBytes || 512 * 1024;
      const pending = (async () => {
        const response = await fetch(url, { credentials: 'omit', redirect: 'error' });
        if (!response.ok || Number(response.headers.get('content-length')) > limit) {
          throw new Error('Public preview snapshot unavailable.');
        }
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > limit) throw new Error('Public preview snapshot exceeds the size limit.');
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const digestHex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
        if (digestHex !== entry.artifactSha256) throw new Error('Public preview snapshot integrity check failed.');
        const corpus = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        const expectedFiles = Array.isArray(entry.files) ? entry.files : null;
        if (corpus.repository !== entry.repository || corpus.tag !== entry.tag || corpus.commit !== entry.commit || corpus.tree !== entry.tree ||
            !Array.isArray(corpus.mesh?.components) || !Array.isArray(corpus.mesh?.edges) ||
            !corpus.files || typeof corpus.files !== 'object' ||
            (expectedFiles && (Object.keys(corpus.files).length !== expectedFiles.length ||
              expectedFiles.some((path) => typeof corpus.files[path]?.content !== 'string' || !Array.isArray(corpus.files[path].symbols))))) {
          throw new Error('Public preview snapshot identity mismatch.');
        }
        return corpus;
      })().catch((error) => {
        corpusPromises.delete(entry.marker);
        throw error;
      });
      corpusPromises.set(entry.marker, pending);
    }
    return corpusPromises.get(entry.marker);
  }

  return Object.freeze({
    id: 'public_ratelimit_preview',
    surface: 'signed_out_preview',
    sourceFree: false,
    localExecutionAvailable: false,
    getCapabilities: () => ({
      surface: 'signed_out_preview',
      label: 'Pinned public source preview',
      shortLabel: 'Public Preview',
      detail: disclosure,
      sourceFree: false,
      localExecutionAvailable: false,
    }),
    getHostMenuActions: () => Array.isArray(hostMenuActions) ? [...hostMenuActions] : [],
    fetchHealth: async () => ({ status: 'ok', version: EXPECTED_SUPERSTRUCTURE_VERSION, mode: 'preview', disclosure }),
    fetchRepositories: async () => ({
      repositories: PUBLIC_PREVIEW_CATALOG.map((entry) => ({
        id: entry.repository,
        repo_key: entry.repository,
        repository: entry.repository,
        name: `${entry.repository} ${entry.tag}`,
        full_name: entry.repository,
        label: `${entry.repository} ${entry.tag}`,
        head_short: entry.commit.slice(0, 8),
        freshness: 'pinned',
        tier: entry.tier,
        language: entry.language,
        description: entry.tagline,
        module_count: entry.components,
      })),
    }),
    fetchEcosystem: async () => {
      const orgMap = new Map();
      const repos = PUBLIC_PREVIEW_CATALOG.map((entry) => {
        const orgSlug = entry.repository.split('/')[0];
        if (!orgMap.has(orgSlug)) {
          orgMap.set(orgSlug, { id: orgSlug, slug: orgSlug, name: orgSlug, label: orgSlug, repo_count: 0 });
        }
        orgMap.get(orgSlug).repo_count += 1;
        return {
          id: entry.repository,
          repo_key: entry.repository,
          repository: entry.repository,
          name: `${entry.repository} ${entry.tag}`,
          full_name: entry.repository,
          label: `${entry.repository} ${entry.tag}`,
          organization_id: orgSlug,
          organization_slug: orgSlug,
          organization_name: orgSlug,
          head_short: entry.commit.slice(0, 8),
          module_count: entry.components,
          tier: entry.tier,
          language: entry.language,
          freshness: 'pinned',
        };
      });
      return {
        organizations: [...orgMap.values()],
        repositories: repos,
      };
    },
    fetchConstellation: async () => {
      const orgMap = new Map();
      const repos = PUBLIC_PREVIEW_CATALOG.map((entry) => {
        const orgSlug = entry.repository.split('/')[0];
        if (!orgMap.has(orgSlug)) {
          orgMap.set(orgSlug, { id: orgSlug, slug: orgSlug, name: orgSlug, label: orgSlug, repo_count: 0 });
        }
        orgMap.get(orgSlug).repo_count += 1;
        return {
          id: entry.repository,
          repo_key: entry.repository,
          repository: entry.repository,
          name: `${entry.repository} ${entry.tag}`,
          full_name: entry.repository,
          label: `${entry.repository} ${entry.tag}`,
          organization_id: orgSlug,
          organization_slug: orgSlug,
          organization_name: orgSlug,
          head_short: entry.commit.slice(0, 8),
          module_count: entry.components,
          tier: entry.tier,
          language: entry.language,
          freshness: 'pinned',
        };
      });
      return {
        organizations: [...orgMap.values()],
        repositories: repos,
      };
    },
    async fetchCodebaseMesh(scope = {}) {
      const entry = validateScope(scope);
      if (!entry) return unavailable();
      const corpus = await loadCorpus(entry);
      const label = `${entry.repository} ${entry.tag}`;
      return {
        ...corpus.mesh,
        schema_version: 'darkmatter.codebase_mesh.v1',
        repository: label,
        repo_scope: entry.repository,
        revision: { ...corpus.revision, sha: entry.commit, short_sha: entry.commit.slice(0, 8) },
        coverage: { ...corpus.coverage, disclosure },
      };
    },
    async fetchFileSource(scope = {}) {
      const entry = validateScope(scope);
      if (!entry || !scope.path) return unavailable();
      const corpus = await loadCorpus(entry);
      const file = corpus.files?.[scope.path];
      if (!file || typeof file.content !== 'string') return unavailable();
      const label = `${entry.repository} ${entry.tag}`;
      const sourceURL = `https://github.com/${entry.repository}/blob/${entry.commit}/`;
      const lines = file.content.replace(/\n$/, '').split('\n');
      const requested = Number(scope.line);
      const focus = Number.isSafeInteger(requested) ? Math.max(1, Math.min(lines.length, requested)) : 1;
      const start = Math.max(1, focus - 110);
      const end = Math.min(lines.length, focus + 109);
      return {
        schema_version: 'darkmatter.workspace.source.v1',
        repository: label,
        path: scope.path,
        revision: entry.commit,
        url: file.url || (sourceURL + scope.path),
        content: lines.slice(start - 1, end).join('\n'),
        start_line: start,
        focus_line: focus,
        total_lines: lines.length,
        truncated: start > 1 || end < lines.length,
      };
    },
    async fetchFileSymbols(scope = {}) {
      const entry = validateScope(scope);
      if (!entry || !scope.path) return unavailable();
      const corpus = await loadCorpus(entry);
      const file = corpus.files?.[scope.path];
      if (!file || !Array.isArray(file.symbols)) return unavailable();
      const label = `${entry.repository} ${entry.tag}`;
      const sourceURL = `https://github.com/${entry.repository}/blob/${entry.commit}/`;
      return {
        schema_version: 'darkmatter.workspace.symbols.v1',
        repository: label,
        path: scope.path,
        revision: entry.commit,
        url: file.url || (sourceURL + scope.path),
        loc: file.loc,
        symbols: file.symbols.slice(0, 32),
      };
    },
  });
}

let cachedRuntimePromise = null;

/**
 * Loads the real shared WebGL2 Cook-Torrance GGX PBR Superstructure bundle
 * from /darkmatter/morphogenesis/, verifies strict #151/#483
 * engine conformance, and attaches globalThis.DarkmatterSuperstructure.
 */
export async function loadSharedSuperstructureBundle(options = {}) {
  if (cachedRuntimePromise && options.forceReload !== true) {
    return cachedRuntimePromise;
  }
  const loader = async () => {
    const flow = typeof globalThis !== 'undefined' ? globalThis.DecapodCloudFlow : null;
    const versionSuffix = (typeof window !== 'undefined' && flow && flow.ASSET_RELEASE)
      ? `?v=${encodeURIComponent(flow.ASSET_RELEASE)}`
      : '';
    const sharedSource = typeof document === 'undefined' ? '' :
      document.querySelector('meta[name="darkmatter-shared-source"]')?.content;
    if (sharedSource !== undefined && sharedSource !== '' && !/^[a-f0-9]{40}$/.test(sharedSource)) {
      throw new Error('superstructure_conformance_failed:invalid_shared_source');
    }
    const sharedRoot = sharedSource ? `../darkmatter/morphogenesis/${sharedSource}/` : '../darkmatter/morphogenesis/';
    const controllerMod = options.controllerModule ||
      await import(`${sharedRoot}superstructure_controller.js`);
    const previewMod = options.previewModule ||
      await import(`${sharedRoot}preview_adapter.js`);

    const contract = controllerMod.SUPERSTRUCTURE_ENGINE_CONTRACT;
    validateSuperstructureEngineContract(contract);
    if (typeof controllerMod.mountSuperstructure !== 'function') {
      throw new Error('superstructure_conformance_failed:missing_mountSuperstructure');
    }
    if (typeof previewMod.createPreviewAdapter !== 'function') {
      throw new Error('superstructure_conformance_failed:missing_createPreviewAdapter');
    }

    const usePublicPreview = !options.previewModule && typeof document !== 'undefined' &&
      document.querySelector('meta[name="darkmatter-public-preview"]')?.content === RATELIMIT_PREVIEW.marker;

    const runtime = Object.freeze({
      SUPERSTRUCTURE_VERSION: String(controllerMod.SUPERSTRUCTURE_VERSION || EXPECTED_SUPERSTRUCTURE_VERSION),
      SUPERSTRUCTURE_ENGINE_CONTRACT: contract,
      mountSuperstructure: controllerMod.mountSuperstructure,
      validateSuperstructureConformance: typeof controllerMod.validateSuperstructureConformance === 'function'
        ? controllerMod.validateSuperstructureConformance
        : undefined,
      createPreviewAdapter: usePublicPreview
        ? (previewOptions) => createPublicRatelimitPreview(previewOptions, versionSuffix)
        : previewMod.createPreviewAdapter,
      createCloudSourceFreeAdapter,
      bindSdlcSnapshotToManifold,
      validateSuperstructureEngineContract,
      computeDataFingerprint,
      computeTopologyLayout: typeof controllerMod.computeTopologyLayout === 'function'
        ? controllerMod.computeTopologyLayout
        : undefined,
    });

    if (typeof globalThis !== 'undefined') {
      globalThis.DarkmatterSuperstructure = runtime;
      if (typeof window !== 'undefined' && typeof CustomEvent === 'function' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('decapod:superstructure-ready', { detail: { version: runtime.SUPERSTRUCTURE_VERSION } }));
      }
    }
    return runtime;
  };
  cachedRuntimePromise = loader().catch((err) => {
    cachedRuntimePromise = null;
    throw err;
  });
  return cachedRuntimePromise;
}

// Auto-load the real shared WebGL2 PBR Superstructure bundle in browser environments.
if (typeof window !== 'undefined' && typeof document !== 'undefined' &&
    (document.getElementById('dm-stage-host') || document.getElementById('admin-darkmatter-mount'))) {
  loadSharedSuperstructureBundle().catch(() => {
    // Fail closed: admin.js observes absence of globalThis.DarkmatterSuperstructure and never falls back to legacy v4.3.
  });
}
