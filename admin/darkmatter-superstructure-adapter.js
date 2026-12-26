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

import { createBrowserGitHubWorkspace, openGitHubRepository } from './darkmatter-repository.js?v=20261225-darkmatter-153-pricing-polish';
import {
  compareTrackedContext,
  corroborateTrackedWithDatabase,
  resolveTrackedAssociations,
} from './darkmatter-git-evidence.js?v=20261225-darkmatter-153-pricing-polish';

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

// Compare the published rows with the rows the mesh will actually expose.
// Defaults supplied by normalization cannot prove an edge or a missing list.
function completeEdgeInventory(envelope, overview, manifold) {
  const complete = state => state?.status === 'complete' && state?.partial_coverage === false;
  if (!complete(envelope.completeness) ||
      (overview.completeness != null && !complete(overview.completeness)) ||
      (manifold.completeness != null && !complete(manifold.completeness)) ||
      (overview.organization_id != null && overview.organization_id !== envelope.organization_id) ||
      (overview.project_id != null && overview.project_id !== envelope.project_id) ||
      !envelope.organization_id || !envelope.project_id ||
      overview.commit_sha !== envelope.commit_sha || overview.tree_sha !== envelope.tree_sha ||
      !Array.isArray(overview.components) || !Array.isArray(manifold.components) ||
      !Array.isArray(overview.edges) || !Array.isArray(manifold.edges) ||
      overview.components.length !== manifold.components.length || overview.edges.length !== manifold.edges.length) return false;
  const componentIds = new Set();
  for (const component of manifold.components) {
    const id = stripCompPrefixGlobal(component?.id || component?.canonical_id);
    if (!id || componentIds.has(id) ||
        (component.canonical_id && stripCompPrefixGlobal(component.canonical_id) !== id)) return false;
    componentIds.add(id);
  }
  const rawIds = new Set(overview.components.map(c => stripCompPrefixGlobal(c?.id || c?.canonical_id)));
  if (rawIds.size !== componentIds.size || [...rawIds].some(id => !componentIds.has(id))) return false;
  const endpoint = (...values) => {
    const refs = values.filter(v => v != null);
    if (!refs.length || refs.some(v => typeof v !== 'string')) return null;
    const id = stripCompPrefixGlobal(refs[0]);
    return componentIds.has(id) && refs.every(v => stripCompPrefixGlobal(v) === id) ? id : null;
  };
  const observed = edge => {
    if (!edge || edge.recorded === false) return null;
    const from = endpoint(edge.from, edge.from_canonical_id, edge.source_id);
    const to = endpoint(edge.to, edge.to_canonical_id, edge.target_id);
    const kind = edge.edge_kind || edge.kind;
    if (!from || !to || typeof kind !== 'string' || !kind.trim() || kind.trim().toLowerCase() === 'unknown' ||
        (edge.kind && edge.kind !== kind)) return null;
    return JSON.stringify([from, to, kind]);
  };
  return overview.edges.every((edge, i) => {
    const key = observed(edge);
    return key !== null && key === observed(manifold.edges[i]);
  });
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
      : (prNum ? 'pr_linked_no_checkpoint' : 'unlinked_observed');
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
      tree_sha: r.tree_sha || null,
      task_hint: taskMatch ? taskMatch[0] : null,
      task_ids: [],
      task_id: null,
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
  const verifiedDone = sum.tasks_verified_done === null || sum.tasks_verified_done === undefined
    ? 'null'
    : Number(sum.tasks_verified_done);
  const doneCount = Number(sum.tasks_done || 0);
  const activeAgents = Number(sum.active_agents || 0);
  const unavailableKey = snapshot && Array.isArray(snapshot.unavailable_surfaces)
    ? [...snapshot.unavailable_surfaces].map((s) => String(s || '')).filter(Boolean).sort().join(',')
    : '';
  const decisionEv = snapshot && snapshot.decision_evidence && typeof snapshot.decision_evidence === 'object'
    ? snapshot.decision_evidence
    : null;
  const decisionKey = decisionEv
    ? `${String(decisionEv.schema_version || '')}:${decisionEv.complete === true ? 1 : 0}:${Array.isArray(decisionEv.records) ? decisionEv.records.map((rec) => `${rec?.decision_id || ''}:${rec?.decision || ''}:${rec?.issuer_id || ''}:${rec?.revoked_at || ''}:${rec?.watermark || ''}`).join(';') : ''}`
    : '';
  const truncKey = snapshot && snapshot.pagination && typeof snapshot.pagination === 'object'
    ? `${snapshot.pagination.tasks?.truncated ? 1 : 0}:${snapshot.pagination.events?.truncated ? 1 : 0}:${snapshot.pagination.proofs?.truncated ? 1 : 0}`
    : '';
  const commitSha = String((manifold && (manifold.commit_sha || manifold.selected_rev)) || '');
  const treeSha = String((manifold && manifold.tree_sha) || '');
  const revCount = manifold && Array.isArray(manifold.revisions) ? manifold.revisions.length : 0;
  const compCount = manifold && Array.isArray(manifold.components) ? manifold.components.length : 0;
  const edgeCount = manifold && Array.isArray(manifold.edges) ? manifold.edges.length : 0;
  return `${org}|${r}|${watermark}|${taskCount}:${eventCount}:${doneCount}:${verifiedDone}:${activeAgents}|${unavailableKey}|${truncKey}|${decisionKey}|${commitSha}|${treeSha}|${revCount}:${compCount}:${edgeCount}`;
}

export const CANONICAL_SDLC_SNAPSHOT_SCHEMA = 'darkmatter.sdlc_snapshot.v1';
export const CANONICAL_FLEET_OVERVIEW_SCHEMA = 'darkmatter.fleet_overview.v1';
export const CANONICAL_ORG_ASSURANCE_INDEX_SCHEMA = 'darkmatter.org_assurance_index.v1';
export const CANONICAL_FINOPS_COMPLIANCE_SCHEMA = 'darkmatter.finops_compliance.v1';
export const CANONICAL_ENTERPRISE_IAM_SCHEMA = 'darkmatter.enterprise_iam.v1';
export const CANONICAL_IDENTITY_BROKER_SCHEMA = 'darkmatter.identity_broker.v1';
export const CANONICAL_WARROOM_SESSIONS_SCHEMA = 'darkmatter.warroom_sessions.v1';
export const CANONICAL_WARROOM_SESSION_SCHEMA = 'darkmatter.warroom_session.v1';
export const CANONICAL_SCORECARD_SCHEMA = 'decapod.scorecard.v1';
export const CANONICAL_EXECUTIVE_BRIEFING_SCHEMA = 'darkmatter.executive_briefing.v1';
export const CANONICAL_MARKETPLACE_CATALOG_SCHEMA = 'darkmatter.marketplace_catalog.v1';
export const CANONICAL_MARKETPLACE_WIZARD_SCHEMA = 'darkmatter.marketplace_wizard.v1';
export const CANONICAL_DEPLOYMENT_TOPOLOGY_SCHEMA = 'darkmatter.deployment_topology.v1';
export const CANONICAL_RESIDENCY_SLA_SCHEMA = 'darkmatter.residency_sla.v1';
export const CANONICAL_COUNTERFACTUAL_SIM_SCHEMA = 'darkmatter.counterfactual_simulation.v1';
export const CANONICAL_DILIGENCE_ROOM_SCHEMA = 'darkmatter.diligence_room.v1';
export const CANONICAL_PARTNER_FEDERATION_SCHEMA = 'darkmatter.partner_federation.v1';
export const CANONICAL_FORMAL_PROOF_SCHEMA = 'darkmatter.formal_proof_custody.v1';
export const CANONICAL_PQ_ATTESTATION_SCHEMA = 'darkmatter.pq_attestation.v1';
export const CANONICAL_STRATEGIC_PROGRAM_SCHEMA = 'darkmatter.strategic_program.v1';
export const CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA = 'darkmatter.control_plane_manifest.v1';
export const CANONICAL_CONTROL_PLANE_DOMAIN_SCHEMA = 'darkmatter.control_plane_domain.v1';
export const CANONICAL_CONTROL_PLANE_MUTATION_SCHEMA = 'darkmatter.control_plane_mutation.v1';
export const CANONICAL_CONTROL_PLANE_RECEIPT_SCHEMA = 'darkmatter.control_plane_receipt.v1';
export const CANONICAL_AGENT_EFFECTIVE_CONFIG_SCHEMA = 'decapod.effective-config.v1';
export const CANONICAL_NONINTERACTIVE_AUTH_SCHEMA = 'darkmatter.noninteractive_auth.v1';
export const CONTROL_PLANE_DOMAIN_LABELS = Object.freeze({
  org_seats_billing: 'Organization, Seats & Billing',
  repo_enrollment: 'Repository Enrollment & Placement',
  sdlc_extensions: 'SDLC Connectors, Relays & Webhooks',
  cloud_federation_kms_pq: 'Cloud Federation, KMS/BYOK & PQ Crypto',
  repo_groups_assurance: 'Repo Groups & Assurance Indexes',
  delivery_policy: 'Tri-Mode Delivery Policy & Kill-Switch',
  notifications_intent_bridge: 'ChatOps Notifications & Intent Bridge',
  finops_compliance: 'FinOps Ledger & Compliance Vault',
  inbound_workforce_iam: 'Inbound Workforce IAM, SCIM & JIT',
  outbound_identity_broker: 'Outbound Identity Broker',
  war_room_scorecards_marketplace: 'War-Room, Scorecards & Marketplace',
  topologies_residency_maintenance_diligence_formal: 'Topologies, Residency, SLAs & Formal Strata',
});

export const CONTROL_PLANE_DOMAIN_SPECS = Object.freeze([
  Object.freeze({
    domain_id: 'org_seats',
    hosted_key: 'org_seats_billing',
    title: 'Organization, Seats & Billing',
    category: 'Organization',
    description: 'Organization identity, admin/contributor/observer seats, recovery contacts, renewals, and billing portal handoff.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'invite_admin', label: 'Invite Org Admin', description: 'Issue an Org Admin invitation (AAL2 required).', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'revoke_admin', label: 'Revoke Org Admin', description: 'Revoke an Org Admin grant (AAL2 required).', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'set_recovery_contact', label: 'Set Recovery Contact', description: 'Configure verified organization recovery contact.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'billing_manage', label: 'Manage Billing Posture', description: 'Update hosted billing configuration (AAL2 required).', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'overage_policy', label: 'Update Overage Policy', description: 'Configure organization spending and overage bounds.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'repos_enrollment',
    hosted_key: 'repo_enrollment',
    title: 'Repository Enrollment & Placement',
    category: 'Repositories',
    description: 'Verified repository enrollment, placement posture, proof profile templates, and repository authorization.',
    admin_redacted_for_non_admin: false,
    actions: Object.freeze([
      Object.freeze({ action_id: 'import_policy_template', label: 'Import Policy Template', description: 'Import a signed organization policy template.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'sdlc_connectors',
    hosted_key: 'sdlc_extensions',
    title: 'SDLC Connectors, Relays & Webhooks',
    category: 'Integrations',
    description: 'Zero-egress scanners, SDLC connectors, sdlc_relay transport, and non-secret webhook slot bindings.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'register', label: 'Register SDLC Extension', description: 'Register a non-secret SDLC connector slot.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'upsert_webhook_endpoint', label: 'Configure Webhook Slot', description: 'Bind a non-secret webhook endpoint reference.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'record_sync_state', label: 'Record Relay Sync State', description: 'Update hosted sdlc_relay sync posture.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'cloud_kms_pq',
    hosted_key: 'cloud_federation_kms_pq',
    title: 'Cloud Federation, KMS/BYOK & PQ Crypto',
    category: 'Security',
    description: 'Zero-static-key Cloud OIDC/WIF trust, KMS/BYOK slot references, and FIPS 203/204/205 post-quantum posture.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_outbound_issuer', label: 'Configure OIDC/WIF Issuer', description: 'Configure short-lived federated workload issuer trust.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'issue_golden_key', label: 'Issue Golden Key', description: 'Provision a repository golden key in isolated custody and publish epoch 1.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: true }),
      Object.freeze({ action_id: 'verify_golden_key_target', label: 'Verify Target Protection', description: 'Confirm independent negative-control rejection before marking repository Protected.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: true }),
      Object.freeze({ action_id: 'rotate_golden_key', label: 'Rotate Golden Key', description: 'Atomically publish the next key epoch while preserving prior epoch history.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: true }),
      Object.freeze({ action_id: 'revoke_golden_key', label: 'Revoke Golden Key', description: 'Immediately revoke the active key epoch and block fresh admission.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: true }),
    ]),
  }),
  Object.freeze({
    domain_id: 'repo_groups',
    hosted_key: 'repo_groups_assurance',
    title: 'Repo Groups & Assurance Indexes',
    category: 'Repositories',
    description: 'Multi-repository group boundaries, release trains, and assurance ceiling indexes.',
    admin_redacted_for_non_admin: false,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_group', label: 'Upsert Repository Group', description: 'Create or update a repository group boundary.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'delete_group', label: 'Delete Repository Group', description: 'Remove an existing repository group.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'upsert_group_member', label: 'Add Group Member', description: 'Bind an enrolled repository into a group.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'remove_group_member', label: 'Remove Group Member', description: 'Remove a repository from a group.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'delivery_policy',
    hosted_key: 'delivery_policy',
    title: 'Tri-Mode Delivery Policy & Kill-Switch',
    category: 'Delivery',
    description: 'Tri-mode delivery policy (observe_only, operator_governed_execute, autonomous_hook_delivery) and emergency stop.',
    admin_redacted_for_non_admin: false,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_policy', label: 'Update Delivery Policy', description: 'Configure repository delivery mode and proof gates.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'set_emergency_stop', label: 'Toggle Emergency Stop', description: 'Immediately freeze delivery execution back to observe_only.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'notifications_bridge',
    hosted_key: 'notifications_intent_bridge',
    title: 'ChatOps Notifications & Intent Bridge',
    category: 'Integrations',
    description: 'ChatOps notification routes, ticket intake bridges, and contributor intent bindings.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_notification_route', label: 'Configure Notification Route', description: 'Create or update a ChatOps notification route.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'delete_notification_route', label: 'Delete Notification Route', description: 'Remove an existing ChatOps notification route.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'bind_intent_ticket', label: 'Bind Ticket / Intent Draft', description: 'Bind a repository-scoped ticket or Amnion intent draft.', allowed_roles: ['org_admin', 'contributor'], requires_aal2: false, contributor_allowed: true, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'finops_compliance',
    hosted_key: 'finops_compliance',
    title: 'FinOps Ledger & Compliance Vault',
    category: 'Compliance',
    description: 'FinOps budget metering (k-anonymity floor) and SOC2/ISO-27001/HIPAA/DORA/EU-AI-Act compliance auditor packs.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'record_finops_entry', label: 'Record FinOps Entry', description: 'Record an audited FinOps ledger entry.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'publish_compliance_pack', label: 'Publish Compliance Pack', description: 'Assemble a read-only evidence pack (grants_readiness=false).', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'issue_auditor_grant', label: 'Issue Auditor Grant', description: 'Grant time-bounded read-only auditor vault access.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'revoke_auditor_grant', label: 'Revoke Auditor Grant', description: 'Immediately revoke an active auditor vault grant.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'inbound_iam',
    hosted_key: 'inbound_workforce_iam',
    title: 'Inbound Workforce IAM, SCIM & JIT',
    category: 'Identity',
    description: 'SAML/OIDC workforce IdPs, SCIM instant revocation epochs, directory OUs, RBAC/ABAC/ReBAC, and peer-approved JIT.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_idp_config', label: 'Configure Inbound IdP', description: 'Configure SAML 2.0 or OIDC workforce identity provider.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'upsert_ou', label: 'Manage Directory OU', description: 'Create or update an organizational unit node.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'scim_sync_principal', label: 'Sync SCIM Principal', description: 'Synchronize directory principal membership.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'scim_deprovision_principal', label: 'Deprovision SCIM Principal', description: 'Deprovision principal and advance revocation epoch.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'upsert_authz_policy', label: 'Update Authz Policy', description: 'Update RBAC/ABAC/ReBAC authorization rule.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'request_jit_elevation', label: 'Request Time-Bounded JIT Elevation', description: 'Submit personal time-boxed JIT elevation request.', allowed_roles: ['org_admin', 'contributor'], requires_aal2: false, contributor_allowed: true, hosted_only: false }),
      Object.freeze({ action_id: 'approve_jit_elevation', label: 'Approve JIT Elevation', description: 'Peer-approve a pending JIT elevation request.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'revoke_jit_elevation', label: 'Revoke JIT Elevation', description: 'Revoke an active JIT elevation grant.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'outbound_broker',
    hosted_key: 'outbound_identity_broker',
    title: 'Outbound Identity Broker',
    category: 'Identity',
    description: 'Short-lived OIDC/SPIFFE/X.509 outbound identity broker and delegated non-human agent workload leases.',
    admin_redacted_for_non_admin: true,
    actions: Object.freeze([
      Object.freeze({ action_id: 'upsert_outbound_issuer', label: 'Configure Outbound Issuer', description: 'Configure OIDC/SPIFFE issuer and TTL ceiling.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
      Object.freeze({ action_id: 'issue_workload_identity', label: 'Issue Delegated Agent Lease', description: 'Request a short-lived zero-static-key delegated workload lease.', allowed_roles: ['org_admin', 'contributor'], requires_aal2: false, contributor_allowed: true, hosted_only: false }),
      Object.freeze({ action_id: 'revoke_workload_identity', label: 'Revoke Workload Lease', description: 'Revoke an issued non-human workload identity lease.', allowed_roles: ['org_admin'], requires_aal2: true, contributor_allowed: false, hosted_only: false }),
    ]),
  }),
  Object.freeze({
    domain_id: 'warroom_marketplace',
    hosted_key: 'war_room_scorecards_marketplace',
    title: 'War-Room, Scorecards & Marketplace',
    category: 'Operations',
    description: 'Multiplayer War-Room custody, Maturity Scorecards, and Curated Marketplace zero-static-secret extensions.',
    admin_redacted_for_non_admin: false,
    actions: Object.freeze([]),
  }),
  Object.freeze({
    domain_id: 'topologies_residency',
    hosted_key: 'topologies_residency_maintenance_diligence_formal',
    title: 'Topologies, Residency, SLAs & Formal Strata',
    category: 'Governance',
    description: 'Deployment topology, data residency, SLA/maintenance windows, diligence/partner views, and formal/PQ strata.',
    admin_redacted_for_non_admin: false,
    actions: Object.freeze([]),
  }),
]);

const CONTROL_PLANE_SPEC_BY_ID = new Map(CONTROL_PLANE_DOMAIN_SPECS.map((s) => [s.domain_id, s]));
const CONTROL_PLANE_SPEC_BY_HOSTED_KEY = new Map(CONTROL_PLANE_DOMAIN_SPECS.map((s) => [s.hosted_key, s]));
const CONTROL_PLANE_ACTION_ALIASES = Object.freeze({
  toggle_kill_switch: 'set_emergency_stop',
  update_delivery_policy: 'upsert_policy',
  create_amnion_intent_draft: 'bind_intent_ticket',
  request_personal_agent_lease: 'issue_workload_identity',
  configure_notification_route: 'upsert_notification_route',
  configure_inbound_idp: 'upsert_idp_config',
  manage_directory_ou: 'upsert_ou',
  configure_outbound_broker: 'upsert_outbound_issuer',
  configure_sdlc_connector: 'register',
  manage_webhook_slot: 'upsert_webhook_endpoint',
  configure_cloud_wif: 'upsert_outbound_issuer',
  manage_repo_group: 'upsert_group',
});
const CONTROL_PLANE_SECRET_KEY_SET = Object.freeze(new Set([
  'client_secret', 'idp_client_secret', 'client_secret_kms_ref',
  'webhook_secret', 'signing_secret', 'delivery_signing_key',
  'private_key_pem', 'issuer_private_key', 'spiffe_private_key', 'saml_private_key',
  'auditor_token', 'raw_auditor_token', 'scim_bearer_token', 'oidc_bearer_token',
  'kms_key_uri', 'kms_key_ref', 'byok_kms_arn', 'customer_vault_uri',
  'aws_secret_access_key', 'aws_session_token', 'kubeconfig', 'tfstate', 'terraform_state',
  'slack_webhook_url', 'teams_webhook_url', 'webhook_url',
  'raw_source', 'source_code', 'password', 'api_key', 'secret_key', 'access_token', 'refresh_token',
]));
const CONTROL_PLANE_SECRET_VALUE_RX = /(?:-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|xox[baprs]-[0-9A-Za-z-]{10,}|(?:sk|rk)(?:cs)?_(?:live|test)_[A-Za-z0-9]{12,}|whsec_[A-Za-z0-9]{12,}|postgres(?:ql)?:\/\/[^\s]+|Bearer\s+[A-Za-z0-9._-]{20,})/;

function resolveControlPlaneDomainSpec(domainOrKey) {
  const key = String(domainOrKey || '').trim().toLowerCase();
  return CONTROL_PLANE_SPEC_BY_ID.get(key) || CONTROL_PLANE_SPEC_BY_HOSTED_KEY.get(key) || null;
}

function containsControlPlanePlaintextSecret(value, depth = 0) {
  if (depth > 10 || value === null || value === undefined) return false;
  if (typeof value === 'string') return CONTROL_PLANE_SECRET_VALUE_RX.test(value);
  if (Array.isArray(value)) return value.some((item) => containsControlPlanePlaintextSecret(item, depth + 1));
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const nk = String(k || '').trim().toLowerCase();
      if (CONTROL_PLANE_SECRET_KEY_SET.has(nk)) return true;
      if (CONTROL_PLANE_SECRET_VALUE_RX.test(k) || containsControlPlanePlaintextSecret(v, depth + 1)) return true;
    }
  }
  return false;
}

function stripControlPlaneSecretFields(value, depth = 0) {
  if (depth > 10 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => stripControlPlaneSecretFields(item, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (CONTROL_PLANE_SECRET_KEY_SET.has(String(k || '').trim().toLowerCase())) continue;
      out[k] = stripControlPlaneSecretFields(v, depth + 1);
    }
    return out;
  }
  return value;
}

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

function withoutSourceComments(text) {
  return text.replace(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|`[^`]*`|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,
    (matched, quoted) => quoted || matched.replace(/[^\r\n]/g, ' '),
  );
}

function observedGoImports(text) {
  const packageLine = /^\s*package[ \t]+[a-z_]\w*[ \t]*(?:\r?\n|;)/i.exec(text);
  if (!packageLine) return [];
  let rest = text.slice(packageLine[0].length).trimStart();
  const imports = [];
  for (;;) {
    const declaration = /^import[ \t]*(?:\(([\s\S]*?)\)|([^\r\n;]+))[ \t]*(?:\r?\n|;|$)/.exec(rest);
    if (!declaration) return imports;
    for (const entry of (declaration[1] || declaration[2] || '').split(/[\r\n;]/)) {
      const path = /^[ \t]*(?:(?:[a-z_]\w*|\.)[ \t]+)?"([a-z\d][a-z\d._~/-]*)"[ \t]*$/i.exec(entry);
      if (path) imports.push(path[1]);
    }
    rest = rest.slice(declaration[0].length).trimStart();
  }
}

async function observeGoModule(entry, paths, signal) {
  if (!paths.has('go.mod')) return null;
  const { head, reader } = entry;
  const file = await reader.file(head.sha, head.tree, 'go.mod', { signal });
  if (file?.status !== 'observed' || file.truncated) return null;
  const text = withoutSourceComments(file.content);
  const declared = /^[ \t]*module[ \t]+(?:"([a-z\d][a-z\d._~/-]*)"|([a-z\d][a-z\d._~/-]*))[ \t]*$/im.exec(text);
  const main = declared?.[1] || declared?.[2];
  if (!main) return null;
  const prefix = main + '/';
  const nestedModules = new Set();
  const packageFiles = new Map();
  // A nested go.mod or a requirement on a longer matching module prevents
  // assignment to the root module's directory.
  const shadows = new Set(
    Array.from(text.matchAll(/^[ \t]*(?:require[ \t]+)?([a-z\d][a-z\d._~/-]*)[ \t]+v\d[^\s]*[ \t]*$/gim))
      .map((match) => match[1])
      .filter((module) => module.startsWith(prefix)),
  );
  for (const path of paths) {
    if (path.endsWith('/go.mod')) nestedModules.add(path.slice(0, -'/go.mod'.length));
    if (path.endsWith('.go') && !path.endsWith('_test.go')) {
      const directory = path.split('/').slice(0, -1).join('/');
      const members = packageFiles.get(directory) || [];
      members.push(path);
      packageFiles.set(directory, members);
    }
  }
  const isNested = path => Array.from(nestedModules).some((root) => path === root || path.startsWith(root + '/'));
  return {
    targets(from, requested) {
      if (isNested(from) || !requested.startsWith(prefix) ||
          Array.from(shadows).some((module) => requested === module || requested.startsWith(module + '/'))) return [];
      const directory = requested.slice(prefix.length);
      if (isNested(directory)) return [];
      return packageFiles.get(directory) || [];
    },
  };
}

function compareEncodedPath(left, right) {
  const encoder = new TextEncoder();
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let index = 0;
  while (index < a.length && index < b.length && a[index] === b[index]) index++;
  return index < a.length && index < b.length ? a[index] - b[index] : a.length - b.length;
}

export function createBrowserGitHubAdapter(workspace, getCatalog, getHostMenuActions) {
  const caps = { surface: 'browser_github', transientRepository: true, browserSourceAvailable: true, read_only: true };
  const historyByReader = new WeakMap();

  async function resolve({ repoId, rev, signal } = {}) {
    const entry = repoId ? workspace.resource(repoId) : null;
    if (!entry) return null;
    if (!rev || rev === 'HEAD' || rev === entry.head.sha) return entry;
    return { ...entry, head: await entry.reader.revision(rev, signal) };
  }

  async function readHistory(scope = {}) {
    const entry = await resolve({ ...scope, rev: scope.pinnedHead || scope.rev });
    if (!entry) return null;
    const current = historyByReader.get(entry.reader);
    if (current?.sha === entry.head.sha) return await current.pending;
    const pending = entry.reader.history(entry.head.sha, 1, scope.signal);
    const record = { sha: entry.head.sha, pending };
    historyByReader.set(entry.reader, record);
    try {
      return await pending;
    } catch (error) {
      if (historyByReader.get(entry.reader) === record) historyByReader.delete(entry.reader);
      throw error;
    }
  }

  const epochId = (sha) => 'epoch_gh_' + sha;
  const historyCoverage = Object.freeze({
    status: 'partial',
    basis: 'browser_github',
    contribution_status: 'unavailable',
    disclosure: 'Recent GitHub commits. Hosted governance history is unavailable in this workspace.',
  });

  async function readSource(scope) {
    const entry = await resolve(scope);
    if (!entry || !scope.path) return null;
    const { head, reader } = entry;
    return await reader.file(head.sha, head.tree, scope.path, {
      line: scope.line || 1,
      signal: scope.signal,
    });
  }

  async function readTree(entry, signal) {
    const entries = [];
    const pending = [''];
    let partial = false;
    let scanned = 0;
    while (pending.length && entries.length < 2000 && scanned < 64) {
      scanned++;
      const path = pending.shift();
      const page = await entry.reader.tree(entry.head.tree, { path, signal, limit: 200 });
      partial ||= page.truncated || page.nextOffset != null;
      entries.push(...page.entries);
      if (pending.length + entries.length > 2000) {
        partial = true;
        break;
      }
      for (const item of page.entries) {
        if (item.type === 'tree') pending.push(item.path);
      }
    }
    return { entries, partial: partial || pending.length > 0 };
  }

  async function fetchCodebaseMesh(scope = {}) {
    const entry = await resolve(scope);
    if (!entry) return null;
    const { entries, partial } = await readTree(entry, scope.signal);
    const files = entries.filter((item) => item.type === 'blob');
    const components = new Map();
    const languages = new Set();
    for (const file of files) {
      const id = componentIdForGitHubPath(file.path, null);
      if (!components.has(id)) {
        components.set(id, {
          id,
          canonical_id: 'source_component::' + id,
          label: id,
          layer: 'domain',
          file_count: 0,
          source_bytes: 0,
        });
      }
      const component = components.get(id);
      component.file_count++;
      component.source_bytes += file.size;
      const language = /\.(?:[cm]?js|jsx)$/.test(file.path) ? 'JavaScript' :
        /\.(?:[cm]?ts|tsx)$/.test(file.path) ? 'TypeScript' :
        ({ go: 'Go', rs: 'Rust', py: 'Python', rb: 'Ruby', java: 'Java' })[file.path.split('.').at(-1)];
      if (language) languages.add(language);
    }

    const edges = new Map();
    const paths = new Set(files.map((file) => file.path));
    const module = await observeGoModule(entry, paths, scope.signal);
    const candidates = files.filter((file) => file.size <= 32768 &&
      (/\.[cm]?[jt]sx?$/.test(file.path) || (module && file.path.endsWith('.go'))));
    let analyzed = 0;
    for (const file of candidates.slice(0, 24)) {
      const { reader, head } = entry;
      const source = await reader.file(head.sha, head.tree, file.path, { signal: scope.signal });
      if (source?.status !== 'observed' || source.truncated) continue;
      analyzed++;

      const statements = withoutSourceComments(source.content);
      const go = file.path.endsWith('.go');
      const imports = go ? observedGoImports(statements) : Array.from(
        statements.matchAll(/^\s*import\s+(?:[^;\n]+?\sfrom\s+)?["'](\.[^"']+)["']/gm),
        (match) => match[1],
      );
      for (const requested of imports) {
        let targets;
        if (go) {
          targets = module.targets(file.path, requested);
        } else {
          const parts = file.path.split('/').slice(0, -1);
          let local = true;
          for (const step of requested.split('/')) {
            if (step === '.' || !step) continue;
            if (step === '..') {
              if (!parts.length) { local = false; break; }
              parts.pop();
            } else {
              parts.push(step);
            }
          }
          if (!local) continue;
          const stem = parts.join('/');
          const possible = [stem, stem + '.js', stem + '.ts', stem + '/index.js', stem + '/index.ts'];
          targets = possible.filter((path) => paths.has(path));
          if (targets.length !== 1) continue;
        }
        const componentTargets = new Set(targets.map((path) => componentIdForGitHubPath(path, null)));
        if (componentTargets.size !== 1) continue;
        const from = componentIdForGitHubPath(file.path, null);
        const to = componentTargets.values().next().value;
        if (from === to) continue;
        const edgeKey = JSON.stringify([from, to]);
        if (edges.has(edgeKey)) continue;
        edges.set(edgeKey, {
          id: edgeKey,
          from,
          to,
          from_canonical_id: 'source_component::' + from,
          to_canonical_id: 'source_component::' + to,
          edge_kind: 'import',
          file_path: file.path,
          ...(targets.length === 1 ? { target_file: targets[0] } : {}),
          recorded: true,
        });
      }
    }
    const { head } = entry;
    return {
      schema_version: 'darkmatter.codebase_mesh.v1',
      repository: entry.repo.slug,
      repo_scope: entry.repo.slug,
      default_branch: head.branch || entry.head.branch,
      revision: { sha: head.sha, short_sha: head.sha.slice(0, 7), tree_sha: head.tree, timestamp: head.date, subject: head.title },
      components: Array.from(components.values()),
      edges: Array.from(edges.values()),
      tech_stack: Array.from(languages).sort(),
      coverage: {
        partial_coverage: true,
        tree_partial: partial,
        source_unavailable: false,
        analyzed_source_files: analyzed,
        edge_status: 'partial',
        edge_inventory_complete: false,
      },
    };
  }

  return Object.freeze({
    id: 'browser_github',
    contractVersion: SUPERSTRUCTURE_HOST_CONTRACT,
    ...caps,
    getCapabilities: () => caps,
    getHostMenuActions,
    fetchRepositories: async () => ({ repositories: getCatalog().repositories }),
    fetchConstellation: async () => getCatalog(),
    fetchEcosystem: async () => getCatalog(),
    fetchCodebaseMesh,
    async fetchCodebaseHistory(scope = {}) {
      const entry = await resolve(scope);
      const result = entry ? await readHistory(scope) : null;
      if (!result) return null;
      const commits = [...result.rows].reverse().map((row, index) => ({
        sha: row.sha, short_sha: row.sha.slice(0, 7), tree_sha: row.tree, timestamp: row.date, subject: row.title, index,
      }));
      return {
        repository: entry.repo.slug,
        commits,
        revisions: commits,
        overview_samples: commits,
        pinned_head_sha: result.rows[0]?.sha || '',
        default_branch: entry.head.branch,
        partial_coverage: result.next != null,
      };
    },
    async fetchEpochIndex(scope = {}) {
      const entry = await resolve(scope);
      const result = entry ? await readHistory(scope) : null;
      if (!result) return null;
      const epochs = [...result.rows].reverse().map((row, index) => ({
        epoch_id: epochId(row.sha),
        index,
        label: row.title || row.sha.slice(0, 7),
        sha: row.sha,
        from_sha: row.sha,
        to_sha: row.sha,
        tree_sha: row.tree,
        predecessor_sha: row.parents[0] || null,
        short_sha: row.sha.slice(0, 7),
        date_start: row.date,
        date_end: row.date,
        commit_count: 1,
        epistemic_class: 'browser_github',
      }));
      const contributions = [];
      for (const row of result.rows.slice(0, 4)) {
        try {
          const detail = await entry.reader.commit(row.sha, scope.signal);
          if (detail.tree !== row.tree || !detail.files?.length) continue;
          const files = detail.files.slice(0, 128);
          const paths = Array.from(new Set(files.flatMap((file) =>
            [file.filename, file.previous_filename].filter(Boolean))));
          contributions.push({
            id: epochId(row.sha),
            source_rev: row.sha,
            source_short: row.sha.slice(0, 7),
            source_clock: row.date,
            title: row.title,
            tree_sha: row.tree,
            parent_sha: detail.parents[0] || '',
            commit_count: 1,
            additions: files.reduce((sum, file) => sum + file.additions, 0),
            deletions: files.reduce((sum, file) => sum + file.deletions, 0),
            files_changed: paths,
            files_changed_count: paths.length,
            component_ids: Array.from(new Set(paths.map((path) => componentIdForGitHubPath(path, null)))),
            checkpoint_count: 0,
            epistemic_class: 'unlinked_observed',
          });
        } catch (error) {
          if (error?.name === 'AbortError') throw error;
        }
      }
      return {
        schema_version: 'darkmatter.workspace.epochs.v1',
        repository: entry.repo.slug,
        head_sha: result.rows[0]?.sha || '',
        total_indexed_commits: epochs.length,
        epoch_count: epochs.length,
        epochs,
        contributions,
        coverage: {
          ...historyCoverage,
          contribution_status: contributions.length ? 'observed' : 'unavailable',
        },
      };
    },
    async fetchEpochDetail(scope = {}) {
      const history = await readHistory(scope);
      const row = history?.rows.find((commit) => epochId(commit.sha) === scope.epochId);
      if (!row || (scope.toSha && scope.toSha !== row.sha) || (scope.fromSha && scope.fromSha !== row.sha)) {
        return { error: 'This revision is outside the observed history window.', epoch_id: scope.epochId };
      }
      const mesh = await fetchCodebaseMesh({ ...scope, rev: row.sha });
      if (!mesh || mesh.revision.tree_sha !== row.tree) return null;
      const componentStates = Object.fromEntries(mesh.components.map((component) => [component.id, {
        canonical_id: component.canonical_id,
        status: 'observed_at_epoch',
        files_at_epoch: component.file_count,
      }]));
      return {
        epoch_id: scope.epochId,
        sha: row.sha,
        to_sha: row.sha,
        tree_sha: row.tree,
        architecture_transformation: { component_states: componentStates },
        coverage: historyCoverage,
      };
    },
    fetchFileSource: readSource,
    async fetchTrackedContext({ repoId, sha, treeSha, signal } = {}) {
      const entry = repoId && workspace.resource(repoId);
      if (!entry || !sha || !treeSha) return null;
      const context = await entry.reader.evidence({ sha, tree: treeSha }, signal).readContext();
      if (workspace.resource(repoId)?.reader !== entry.reader) return null;
      return { status: context.status, reason: context.reason, commit_sha: sha, tree_sha: treeSha, context };
    },
    async fetchCommitDiff(scope = {}) {
      const entry = await resolve({ ...scope, rev: scope.sha });
      if (!entry) return null;
      return await entry.reader.diff(entry.head.sha, {
        path: scope.path, parentSha: scope.parentSha, treeSha: entry.head.tree,
        offset: scope.offset, signal: scope.signal,
      });
    },
    async fetchFileSymbols(scope = {}) {
      const source = await readSource(scope);
      if (source?.status !== 'observed') return source;
      return { ...source, symbols: extractSymbolsFromSource(scope.path, source.content) };
    },
    async fetchComponentDetail(scope = {}) {
      const entry = await resolve(scope);
      if (!entry) return null;
      const { entries, partial } = await readTree(entry, scope.signal);
      const after = scope.inventory ? String(scope.after || '') : '';
      const files = entries.filter((item) => item.type === 'blob' &&
        componentIdForGitHubPath(item.path, null) === stripCompPrefixGlobal(scope.compId) &&
        (!scope.exactPath || scope.exactPath === item.path) &&
        (!after || compareEncodedPath(item.path, after) > 0));
      if (scope.inventory) files.sort((a, b) => compareEncodedPath(a.path, b.path));
      const limit = scope.inventory ? 128 : 200;
      const page = files.slice(0, limit).map((file) => ({ ...file, file_path: file.path }));
      return {
        schema_version: 'darkmatter.workspace.component_detail.v1',
        repository: entry.repo.slug,
        repo_scope: entry.repo.slug,
        component_id: scope.compId,
        revision: { sha: entry.head.sha, tree_sha: entry.head.tree },
        files: page,
        truncated: partial || files.length > limit,
        ...(scope.inventory ? {
          inventory: true,
          after,
          next_path: files.length > limit ? page.at(-1).file_path : null,
        } : {}),
      };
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
  const edgeGet = typeof options.edgeGet === 'function'
    ? options.edgeGet
    : null;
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
  const getGitScopeFn = typeof options.getGitScope === 'function'
    ? options.getGitScope
    : null;
  const liveGitRepos = new Map();
  const trackedContextCache = new Map();
  const MAX_TRACKED_CONTEXT_CACHE = 32;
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
  // Capture primitives because the host can mutate its auth context in place.
  let protectedSession;
  function protectedContext() {
    const ctx = getAuthContext() || {};
    const session = ctx.authenticated ? ctx.sessionEpoch ?? null : false;
    if (protectedSession !== undefined && session !== protectedSession) {
      resetProtectedState('session_changed');
    }
    protectedSession = session;
    return ctx;
  }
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
    const ctx = protectedContext();
    const myEpoch = requestEpoch;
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
      const assertCurrentSession = () => {
        if (!protectedContext().authenticated || myEpoch !== requestEpoch || combined.signal?.aborted) {
          telemetry.staleFencedCount += 1;
          throw makeAbortError();
        }
      };
      const orgId = String(fetchOpts.organizationId || (await resolveOrgId(targetRepoId, reqOpts)));
      assertCurrentSession();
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
          assertCurrentSession();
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
            // Compare JSON records independent of object key order. Array order is evidence.
            const recordValue = (row) => JSON.stringify(row, (_, value) =>
              value && typeof value === 'object' && !Array.isArray(value)
                ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
                : value);
            const keys = {
              tasks: t => t?.id,
              events: e => e?.event_id ? JSON.stringify(['id', e.event_id])
                : (e?.seq != null ? JSON.stringify(['seq', e.stream_id, e.seq]) : null),
              knowledge: k => k?.id,
              relations: r => r && JSON.stringify([r.relation_origin, r.edge_type, r.source_kind, r.source_id, r.target_kind, r.target_id]),
              proofs: p => p && JSON.stringify(p.attestation_id ? ['att', p.attestation_id]
                : p.capture_event_id ? ['cap', p.capture_event_id, p.task_id]
                : ['task', p.task_id, p.task_revision, p.fencing_generation, p.candidate_commit, p.state]),
            };
            const surfaces = Object.keys(keys);
            const rows = Object.fromEntries(surfaces.map(name => [name, new Map()]));
            const cursors = new Map();
            const visited = new Map();
            const more = new Set();
            const acceptPage = (page, first) => {
              // A request also returns previews for inactive surfaces. Ignore those rows.
              const active = surfaces.filter(name => first || name === 'proofs' || cursors.has(name));
              for (const name of active) {
                const meta = page?.pagination?.[name];
                if (!first && name !== 'proofs' && (!meta || !Array.isArray(page[name]))) return 'incomplete_page';
                if (meta?.next_cursor && visited.get(name)?.has(meta.next_cursor)) return 'cursor_cycle';
              }
              for (const name of active) {
                const pageKeys = new Set();
                for (const row of Array.isArray(page[name]) ? page[name] : []) {
                  const key = keys[name](row);
                  const previous = rows[name].get(key);
                  if (key == null || !String(key).trim() || pageKeys.has(key) || (previous && recordValue(previous) !== recordValue(row))) {
                    // Neither version may become the projection by arriving first.
                    for (const surface of surfaces) rows[surface].clear();
                    return 'identity_conflict';
                  }
                  pageKeys.add(key);
                  if (!previous) rows[name].set(key, row);
                }
              }
              for (const name of active) {
                if (name === 'proofs') continue;
                const meta = page.pagination[name];
                cursors.delete(name);
                more.delete(name);
                if (meta?.next_cursor) {
                  if (!visited.has(name)) visited.set(name, new Set());
                  visited.get(name).add(meta.next_cursor);
                  cursors.set(name, meta.next_cursor);
                }
                if (meta?.has_more || meta?.truncated) more.add(name);
              }
              return null;
            };
            const baseSource = snap.source && typeof snap.source === 'object' ? snap.source : {};
            const baseWatermark = baseSource.watermark !== undefined && baseSource.watermark !== null ? String(baseSource.watermark) : '';
            const baseClocks = snap.observation_clocks && typeof snap.observation_clocks === 'object' ? snap.observation_clocks : null;
            const maxExtraPages = 10;
            let pageNum = 0;
            let driftReason = acceptPage(snap, true);
            while (!driftReason && pageNum < maxExtraPages && cursors.size) {
              const taskCursor = cursors.get('tasks');
              const eventCursor = cursors.get('events');
              const knowledgeCursor = cursors.get('knowledge');
              const relationsCursor = cursors.get('relations');
              assertCurrentSession();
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
              assertCurrentSession();
              const nextSource = nextPage && nextPage.source && typeof nextPage.source === 'object' ? nextPage.source : {};
              const nextWatermark = nextSource.watermark !== undefined && nextSource.watermark !== null ? String(nextSource.watermark) : '';
              const nextClocks = nextPage && nextPage.observation_clocks && typeof nextPage.observation_clocks === 'object' ? nextPage.observation_clocks : null;
              if ((baseWatermark || nextWatermark) && nextWatermark !== baseWatermark) {
                driftReason = 'watermark_drift';
              } else if (['organization_id', 'repo_id', 'viewer_role'].some(key => baseSource[key] !== nextSource[key])) {
                driftReason = 'scope_drift';
              } else if (['snapshot_id', 'central_generated_at', 'shard_generated_at'].some(key =>
                String(baseClocks?.[key] ?? '') !== String(nextClocks?.[key] ?? ''))) {
                driftReason = 'observation_clock_skew';
              } else {
                driftReason = acceptPage(nextPage, false);
                if (!driftReason) collectDegradedMetadata(nextPage);
              }
            }
            const watermarkDrift = Boolean(driftReason);
            if (driftReason) {
              unavailableSurfaceSet.add('snapshot_pagination');
              degradedReadMap.set(`snapshot_pagination|repo_snapshot|${driftReason}|`, {
                surface: 'snapshot_pagination', relation: 'repo_snapshot', reason: driftReason, pg_code: null,
              });
            }
            const allTasks = [...rows.tasks.values()];
            const allEvents = [...rows.events.values()];
            const allKnowledge = [...rows.knowledge.values()];
            const allRelations = [...rows.relations.values()];
            const allProofs = [...rows.proofs.values()];
            const taskCursor = cursors.get('tasks') || null;
            const eventCursor = cursors.get('events') || null;
            const knowledgeCursor = cursors.get('knowledge') || null;
            const relationsCursor = cursors.get('relations') || null;
            snap.tasks = allTasks;
            snap.events = allEvents;
            snap.knowledge = allKnowledge;
            snap.relations = allRelations;
            snap.proofs = allProofs;
            const totalEvents = Number(snap.summary?.event_count ?? snap.window?.total_events ?? allEvents.length);
            const totalTasks = Number(snap.summary?.tasks_total ?? allTasks.length);
            const totalKnowledge = Number(snap.summary?.knowledge_count ?? allKnowledge.length);
            const rawRelationsTotal = snap.pagination?.relations?.total !== undefined ? snap.pagination.relations.total : snap.summary?.relations_count;
            const totalRelations = rawRelationsTotal === null ? null : Number(rawRelationsTotal ?? allRelations.length);
            const tasksTruncated = watermarkDrift || Boolean(taskCursor) || more.has('tasks') || allTasks.length < totalTasks;
            const eventsTruncated = watermarkDrift || Boolean(eventCursor) || more.has('events') || allEvents.length < totalEvents;
            const knowledgeTruncated = watermarkDrift || Boolean(knowledgeCursor) || more.has('knowledge') || allKnowledge.length < totalKnowledge;
            const relationsTruncated = watermarkDrift || Boolean(relationsCursor) || more.has('relations') || totalRelations === null || allRelations.length < totalRelations;
            const prevProofsPag = snap.pagination.proofs && typeof snap.pagination.proofs === 'object' ? snap.pagination.proofs : null;
            const proofTotal = prevProofsPag && prevProofsPag.total === null
              ? null
              : (prevProofsPag && typeof prevProofsPag.total === 'number'
                ? prevProofsPag.total
                : (snap.summary?.proof_count === null ? null : Number(snap.summary?.proof_count ?? allProofs.length)));
            const proofsTruncated = watermarkDrift || proofTotal === null || allProofs.length < proofTotal;
            snap.pagination = {
              ...snap.pagination,
              tasks: { total: totalTasks, loaded: allTasks.length, has_more: tasksTruncated, truncated: tasksTruncated, next_cursor: taskCursor },
              events: { total: totalEvents, loaded: allEvents.length, has_more: eventsTruncated, truncated: eventsTruncated, next_cursor: eventCursor },
              knowledge: { total: totalKnowledge, loaded: allKnowledge.length, has_more: knowledgeTruncated, truncated: knowledgeTruncated, next_cursor: knowledgeCursor },
              relations: { total: totalRelations, loaded: allRelations.length, has_more: totalRelations === null && !relationsCursor ? null : relationsTruncated, truncated: relationsTruncated, next_cursor: relationsCursor },
              ...(prevProofsPag ? {
                proofs: {
                  ...prevProofsPag,
                  total: proofTotal,
                  loaded: allProofs.length,
                  has_more: proofTotal === null ? null : allProofs.length < proofTotal,
                  truncated: proofsTruncated,
                },
              } : {}),
              ...(watermarkDrift ? {
                watermark_drift: true,
                restart_required: true,
                drift_reason: driftReason,
                completeness: 'partial_restart_required',
              } : {}),
            };
            if (watermarkDrift) {
              snap.watermark_drift = true;
              snap.restart_required = true;
            }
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
          assertCurrentSession();
          if ((latestSeqByKey.get(seqKey) || 0) > mySeq) {
            telemetry.staleFencedCount += 1;
            if (snapshotCache.has(cacheKey)) return snapshotCache.get(cacheKey);
            throw makeAbortError();
          }
          const fp = computeDataFingerprint({ organizationId: orgId, repoId: targetRepoId, snapshot: snap });
          const prevFp = lastFingerprintByKey.get(seqKey);
          if (fetchOpts.forceRefresh !== true && fetchOpts.bypassDedupe !== true && prevFp && prevFp === fp &&
              JSON.stringify(snapshotCache.get(cacheKey)) === JSON.stringify(snap)) {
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
          assertCurrentSession();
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
    const ctx = protectedContext();
    const myEpoch = requestEpoch;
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
        const completeness = selectedEnvelope?.completeness || overviewPayload?.completeness || manifold?.completeness || null;
        const normalized = {
          ...manifold, completeness, published_epoch_chain: chain,
          organization_id: selectedEnvelope.organization_id ?? null,
          project_id: selectedEnvelope.project_id ?? null,
          edge_inventory_complete: completeEdgeInventory(selectedEnvelope, overviewPayload, manifold),
        };
        if (myEpoch === requestEpoch) {
          const fp = computeDataFingerprint({ organizationId: orgId, repoId: targetRepoId, manifold: normalized }) + JSON.stringify(chain) + JSON.stringify(completeness || null);
          const prevFp = lastFingerprintByKey.get(seqKey);
          const existingEntry = manifoldCache.get(cacheKey);
          // Counts are only a prefilter. A corrected projection may have
          // exactly as many rows as the stale observation it replaces.
          if (prevFp && prevFp === fp && existingEntry?.epoch === myEpoch &&
              JSON.stringify(existingEntry.value) === JSON.stringify(normalized)) {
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
    const computeTotals = (entries) => (
      dm && typeof dm.computeHorizonTotals === 'function'
        ? dm.computeHorizonTotals(entries)
        : {
            repositories_total: entries.length,
            telemetry_live_count: entries.filter((r) => r.telemetry_status === 'live').length,
            telemetry_partial_count: entries.filter((r) => r.telemetry_status === 'partial').length,
            telemetry_stale_count: entries.filter((r) => r.telemetry_status === 'stale').length,
            telemetry_unavailable_count: entries.filter((r) => r.telemetry_status === 'unavailable').length,
            has_unknown_telemetry: entries.some((r) => r.telemetry_status && r.telemetry_status !== 'live'),
            last_verified_at: null,
            refresh_available: true,
            quiet_verified_count: entries.filter((r) => r.posture === 'quiet_verified').length,
            active_verified_count: entries.filter((r) => r.posture === 'active_verified').length,
            busy_unproven_count: entries.filter((r) => r.posture === 'busy_unproven').length,
            attention_required_count: entries.filter((r) => r.posture === 'attention_required').length,
            total_verified_done: entries.some((r) => r.tasks_verified_done == null)
              ? null
              : entries.reduce((acc, r) => acc + (r.tasks_verified_done || 0), 0),
            total_claimed_unverified: entries.some((r) => r.tasks_claimed_done == null)
              ? null
              : entries.reduce((acc, r) => acc + (r.tasks_claimed_done || 0), 0),
            total_active_leases: entries.some((r) => r.tasks_active_leased == null)
              ? null
              : entries.reduce((acc, r) => acc + (r.tasks_active_leased || 0), 0),
            total_stale_leases: entries.some((r) => r.tasks_stale_leased == null)
              ? null
              : entries.reduce((acc, r) => acc + (r.tasks_stale_leased || 0), 0),
            total_human_attention: entries.some((r) => r.human_attention_count == null)
              ? null
              : entries.reduce((acc, r) => acc + (r.human_attention_count || 0), 0),
          }
    );
    const deriveEntry = (repo, rawSnap, lastVerifiedAt) => {
      if (dm && typeof dm.deriveHorizonEntry === 'function') {
        return dm.deriveHorizonEntry(repo, rawSnap, { lastVerifiedAt });
      }
      const snap = dm && typeof dm.normalizeSnapshot === 'function' ? dm.normalizeSnapshot(rawSnap) : (rawSnap || {});
      const sum = snap.summary || {};
      const src = snap.source || {};
      const attention = Array.isArray(snap.attention) ? snap.attention : [];
      const freshness = typeof src.freshness === 'string' && src.freshness.trim() ? src.freshness.trim() : 'unavailable';
      const entry = {
        id: repo.id,
        label: repo.label || repo.name || repo.id,
        name: repo.name || repo.label || repo.id,
        mode: src.mode || 'cloud',
        freshness,
        telemetry_status: snap.telemetry_status || (freshness === 'live' ? 'live' : 'unavailable'),
        last_verified_at: snap.last_verified_at || lastVerifiedAt || null,
        refresh_available: true,
        active_agents: sum.active_agents ?? null,
        tasks_open: sum.tasks_open ?? null,
        tasks_in_progress: sum.tasks_in_progress ?? null,
        tasks_blocked: sum.tasks_blocked ?? null,
        tasks_done: sum.tasks_done ?? null,
        tasks_verified_done: sum.tasks_verified_done ?? null,
        tasks_claimed_done: sum.tasks_claimed_done ?? null,
        tasks_active_leased: sum.tasks_active_leased ?? (sum.tasks_active_lease ?? null),
        tasks_stale_leased: sum.tasks_stale_leased ?? (sum.tasks_stale_lease ?? null),
        attention_count: freshness === 'unavailable' ? null : attention.length,
        human_attention_count: freshness === 'unavailable'
          ? null
          : attention.filter((a) => a && a.requires_human_action && a.category !== 'claimed_unverified_gap').length,
        event_count: sum.event_count ?? null,
        watermark: src.watermark ?? null,
      };
      entry.posture = dm && typeof dm.classifyRepoPosture === 'function'
        ? dm.classifyRepoPosture(entry)
        : (entry.telemetry_status === 'live' ? 'quiet_verified' : 'telemetry_unavailable');
      return entry;
    };
    if (repos.length === 0) {
      return {
        repositories: [],
        totals: computeTotals([]),
      };
    }
    const results = new Array(repos.length);
    let nextIdx = 0;
    const concurrency = Math.min(4, repos.length);
    const worker = async () => {
      while (nextIdx < repos.length) {
        const idx = nextIdx++;
        const repo = repos[idx];
        const orgId = String(repo.organization_id || ctx.organizationId || '');
        const priorSnap = orgId ? snapshotCache.get(scopeKey(orgId, repo.id)) : null;
        const priorVerified = priorSnap && (priorSnap.last_verified_at || priorSnap.generated_at) ? (priorSnap.last_verified_at || priorSnap.generated_at) : null;
        try {
          const rawSnap = await fetchSnapshot(repo.id, { signal: fetchOpts.signal });
          results[idx] = deriveEntry(repo, rawSnap, priorVerified);
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          results[idx] = deriveEntry(repo, {
            unavailable: true,
            source: { mode: 'cloud', repository: repo.label || repo.name || repo.id, freshness: 'unavailable', read_only: true },
          }, priorVerified);
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    if (myEpoch !== requestEpoch) throw makeAbortError();
    const entries = results.filter(Boolean);
    return {
      repositories: entries,
      totals: computeTotals(entries),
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
    const {
      rev = '',
      signal,
      watermark,
      treeSha,
      objectId,
      parentSha,
      snapshot: providedSnapshot,
      manifold: providedManifold,
    } = fetchOpts || {};
    const epoch = requestEpoch;
    const unavailable = (reason) => ({
      error: reason,
      decision_coverage: 'unavailable',
      decision_trail: [],
      milestones: [],
      task_ids: [],
      task_hints: [],
    });
    const cleanRev = String(rev || '').trim().toLowerCase();
    const cleanTree = String(treeSha || '').trim().toLowerCase();
    if (cleanRev && !FULL_GIT_SHA.test(cleanRev)) return unavailable('unresolved_revision');
    if (cleanTree && !FULL_GIT_SHA.test(cleanTree)) return unavailable('unresolved_tree');

    const [snap, mf] = await Promise.all([
      providedSnapshot || fetchSnapshot(repoId, { signal, forceRefresh: true, bypassDedupe: true }),
      providedManifold || fetchManifold(repoId, { signal, rev: cleanRev }),
    ]);
    if (signal?.aborted || epoch !== requestEpoch || !getAuthContext()?.authenticated) throw makeAbortError();

    const source = snap && snap.source && typeof snap.source === 'object' ? snap.source : null;
    const mfRev = String((mf && (mf.commit_sha || mf.selected_rev)) || '').trim().toLowerCase();
    const mfTree = String((mf && mf.tree_sha) || '').trim().toLowerCase();
    if (!mf || !source ||
        (cleanRev && mfRev !== cleanRev) ||
        (cleanTree && mfTree !== cleanTree) ||
        (source.repo_id && mf.project_id && source.repo_id !== mf.project_id) ||
        (source.organization_id && mf.organization_id && source.organization_id !== mf.organization_id) ||
        (watermark && source.watermark !== watermark)) {
      return unavailable('observation_mismatch');
    }

    const observation = {
      organization_id: source.organization_id || null,
      repo_id: source.repo_id || null,
      revision_sha: mfRev || null,
      tree_sha: mfTree || null,
      watermark: source.watermark || null,
    };

    const rawSubject = String(fetchOpts.subjectCanonicalId || fetchOpts.subjectId || '').trim();
    // Scoped candidate proofs bound to this exact commit + tree (never withheld/redacted).
    const allProofs = Array.isArray(snap.proofs) ? snap.proofs : [];
    // Check identity before candidate filtering so withheld or conflicting
    // siblings cannot turn a single matching row into an unambiguous witness.
    const attestationCounts = new Map();
    for (const proof of allProofs) {
      const id = proof?.attestation_id;
      if (typeof id === 'string' && id.trim()) attestationCounts.set(id, (attestationCounts.get(id) || 0) + 1);
    }
    const candidateScopedProofs = allProofs.filter((p) =>
      p && typeof p === 'object' &&
      !p.withheld && !p.redacted &&
      FULL_GIT_SHA.test(String(p.candidate_commit || '').toLowerCase()) &&
      String(p.candidate_commit || '').toLowerCase() === mfRev &&
      mfTree && String(p.candidate_tree || '').toLowerCase() === mfTree
    );

    // Bidirectional resolution (#714): backward from commit/diff resolves task_ids strictly via
    // scoped candidate proofs (NEVER via commit message/title hints).
    const candidateTaskIds = Array.from(new Set(
      candidateScopedProofs.map((p) => String(p.task_id || '').trim()).filter(Boolean)
    ));
    let resolvedSubject = rawSubject;
    if ((!resolvedSubject || resolvedSubject.startsWith('commit::')) && candidateTaskIds.length === 1) {
      resolvedSubject = `task::${candidateTaskIds[0]}`;
    }

    const trajectory = parityApi.buildCloudGovernanceTrajectory({
      subjectId: resolvedSubject || rawSubject,
      snapshot: snap,
      manifold: mf,
      repository: source.repository || repoId,
    });
    const task = trajectory.subject_kind === 'task' ? trajectory.subject_canonical_id.slice(6) : '';
    const proofsCompleteViaBatch = snap.pagination?.proofs?.batch_lookup_status === 'complete';
    const partial = Boolean(
      snap.degraded ||
      snap.window?.bounded ||
      snap.pagination?.events?.truncated ||
      snap.pagination?.tasks?.truncated ||
      (snap.pagination?.proofs?.truncated && !proofsCompleteViaBatch)
    );

    const linked = candidateScopedProofs.filter((p) =>
      task && String(p.task_id || '') === task &&
      String(p.candidate_tree || '').toLowerCase() === mfTree
    );

    // Authoritative decision lineage is returned by authenticated snapshot readback only.
    // Neither event payloads, Git commit metadata, seat grants, nor callers can fabricate a commission.
    const decisions = snap.decision_evidence;
    const supported = Boolean(
      decisions &&
      decisions.schema_version === 'decapod.decision_lineage.v1' &&
      decisions.complete === true &&
      Array.isArray(decisions.records)
    );
    const effectiveObjectId = objectId !== undefined ? objectId : (mfRev || null);
    const rows = supported && !partial ? decisions.records.filter((row) => {
      if (!row || typeof row !== 'object') return false;
      const seat = row.eligibility;
      const at = Date.parse(row.issued_at);
      const execution = Date.parse(row.executed_at);
      if (!Number.isFinite(at) || !Number.isFinite(execution)) return false;
      const before = (value) => value == null || execution < Date.parse(value);
      const seatStarts = seat ? Date.parse(seat.starts_at) : NaN;
      const seatEnds = seat && seat.ends_at != null ? Date.parse(seat.ends_at) : null;
      return Boolean(
        task &&
        row.task_id === task &&
        row.decision_id &&
        row.decision === 'granted' &&
        Object.entries(observation).every(([key, value]) => value && row[key] === value) &&
        row.object_id &&
        (effectiveObjectId == null || row.object_id === effectiveObjectId) &&
        (parentSha === undefined || row.parent_sha === parentSha) &&
        (row.parent_sha === '' || row.parent_sha == null || FULL_GIT_SHA.test(String(row.parent_sha))) &&
        row.issuer_id &&
        seat &&
        seat.issuer_id === row.issuer_id &&
        seat.role === 'contributor' &&
        seat.organization_id === row.organization_id &&
        seat.repo_id === row.repo_id &&
        Number.isFinite(seatStarts) &&
        seatStarts <= at &&
        (seatEnds == null || at < seatEnds) &&
        at <= execution &&
        before(row.expires_at) &&
        before(row.revoked_at) &&
        before(row.superseded_at) &&
        row.operation &&
        row.resource &&
        row.instruction_ref &&
        Number.isSafeInteger(Number(row.instruction_version)) && Number(row.instruction_version) >= 1 &&
        /^sha256:[0-9a-f]{64}$/.test(String(row.instruction_digest || '')) &&
        // A binding declaration cannot stand in for an observed attempt.
        (row.execution_basis == null || row.execution_basis === 'observed') &&
        typeof row.attempt_id === 'string' && row.attempt_id.trim() &&
        row.agent_id &&
        row.assignee_id === row.agent_id &&
        attestationCounts.get(row.attestation_id) === 1 &&
        linked.some((p) =>
          p.attestation_id === row.attestation_id &&
          Number(p.task_revision) === Number(row.task_revision) &&
          Number(p.fencing_generation) === Number(row.fencing_generation) &&
          p.attempt_id === row.attempt_id &&
          p.producer_principal === row.agent_id
        )
      );
    }).map((row) => Object.assign({}, row, {
      currently_revoked: row.revoked_at != null,
      reusable_capability: false,
    })) : [];

    const conflict = new Set(rows.map((row) => row.decision_id)).size !== rows.length;
    return {
      ...trajectory,
      ...observation,
      task_ids: candidateTaskIds,
      task_hints: [],
      object_id: !conflict && rows.length ? rows[0].object_id : null,
      parent_sha: !conflict && rows.length ? (rows[0].parent_sha ?? null) : null,
      decision_trail: conflict ? [] : rows,
      decision_coverage: snap.pagination?.drift_reason === 'identity_conflict' ? 'unresolved' : partial
        ? 'partial'
        : (!supported ? 'unavailable' : (conflict ? 'conflicting' : (rows.length ? 'observed' : 'unresolved'))),
      candidate_attestations: linked.map((p) => ({
        attestation_id: p.attestation_id,
        task_revision: p.task_revision,
        fencing_generation: p.fencing_generation,
        producer: p.producer_principal,
        verifier: p.verifier_principal,
        state: p.state,
      })),
    };
  }

  async function fetchProofBatch(repoId, { targets = [], includeDecisions = false, watermark = '', signal } = {}) {
    if (typeof edgePost !== 'function') return { error: 'transport_unavailable', complete: false, proofs: [] };
    const orgId = await resolveOrgId(repoId, { signal });
    if (!orgId || !Array.isArray(targets) || targets.length === 0 || targets.length > 200) {
      return { error: 'invalid_request', complete: false, proofs: [] };
    }
    return await edgePost('repo-proof-batch', {
      version: 1,
      organization_id: orgId,
      project_id: repoId,
      targets,
      ...(includeDecisions ? { include_decisions: true } : {}),
      ...(watermark ? { watermark } : {}),
    }, { signal });
  }

  async function submitAssignmentDecision(repoId, payload = {}, { signal } = {}) {
    if (typeof edgePost !== 'function') throw new Error('transport_unavailable');
    const orgId = await resolveOrgId(repoId, { signal });
    if (!orgId) throw new Error('organization_required');
    return await edgePost('assignment-decisions', Object.assign({}, payload, {
      version: 1,
      organization_id: orgId,
      project_id: repoId,
    }), { signal });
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
    for (const [k, entry] of Array.from(liveGitRepos.entries())) {
      if (k === target || k.endsWith(suffix) || k.includes(containsSeg)) {
        try { entry.repo.close(); } catch (_) { /* ignore */ }
        liveGitRepos.delete(k);
      }
    }
    for (const k of Array.from(trackedContextCache.keys())) {
      if (k.includes(containsSeg) || k.startsWith(`${target}:`)) {
        trackedContextCache.delete(k);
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
    const ctx = protectedContext();
    if (!ctx.authenticated) return null;
    const effectiveOrg = String(orgId || ctx.organizationId || '');
    if (!repoId || !effectiveOrg) return null;
    return snapshotCache.get(scopeKey(effectiveOrg, repoId)) || null;
  }

  function getCachedManifold(repoId, orgId, rev) {
    const ctx = protectedContext();
    if (!ctx.authenticated) return null;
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
    for (const entry of liveGitRepos.values()) {
      try { entry.repo.close(); } catch (_) { /* ignore */ }
    }
    liveGitRepos.clear();
    trackedContextCache.clear();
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
      found?.label,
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

  async function fetchComponentDetail({ repoId, compId, inventory = false, after = '', exactPath = '', rev = 'HEAD', signal } = {}) {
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
    const rawFiles = loaded.tree.filesByComponent.get(cleanCompId) || [];
    const cleanExact = String(exactPath || '').trim();
    let files;
    let truncated = Boolean(loaded.tree.truncated);
    let nextAfter = null;
    if (cleanExact) {
      files = rawFiles.filter((f) => String(f.path || '') === cleanExact);
    } else if (inventory) {
      const sortedFiles = rawFiles.slice().sort((a, b) => String(a.path || '').localeCompare(String(b.path || '')));
      const cursor = String(after || '').trim();
      const filtered = cursor ? sortedFiles.filter((f) => String(f.path || '') > cursor) : sortedFiles;
      files = filtered.slice(0, 200);
      if (filtered.length > 200) {
        truncated = true;
        nextAfter = String(files[files.length - 1]?.path || '');
      }
    } else {
      files = rawFiles.slice(0, 200);
      if (rawFiles.length > 200) truncated = true;
    }
    const repoLabel = mf.repository || String(repoId || '');
    return {
      schema_version: 'darkmatter.workspace.component_detail.v1',
      repository: repoLabel,
      repo_scope: repoLabel,
      revision: { sha: mf.commit_sha, short_sha: mf.commit_sha.slice(0, 7), tree_sha: mf.tree_sha },
      component_id: cleanCompId,
      source_origin: 'browser_github',
      files,
      truncated,
      ...(nextAfter ? { next_after: nextAfter } : {}),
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

  function resolveLiveGitScope(repoId) {
    if (!repoId) return null;
    if (getGitScopeFn) {
      const explicit = getGitScopeFn(repoId);
      if (explicit) return explicit;
    }
    if (!browserSourceEnabled) return null;
    const ctx = getAuthContext() || {};
    if (ctx.authenticated === false) return null;
    const slug = resolveGitHubSlug(repoId);
    if (!slug) return null;
    const orgId = (resolveOrganizationId ? resolveOrganizationId(repoId) : '') || String(ctx.organizationId || '');
    if (!orgId) return null;
    const token = getProviderToken();
    const hasScope = hasRepoScopeFn ? Boolean(hasRepoScopeFn()) : Boolean(token);
    return {
      repoId: String(repoId),
      organizationId: orgId,
      role: viewerRoleOpt === 'overseer' ? 'overseer' : 'contributor',
      slug,
      account: String(ctx.userId || ctx.accountId || 'session'),
      session: Number(ctx.sessionEpoch || requestEpoch),
      token: hasScope && token ? token : null,
    };
  }

  function liveGitScopeSig(scope) {
    if (!scope) return '';
    return JSON.stringify([scope.repoId, scope.organizationId, scope.role, scope.slug, scope.account, scope.session, scope.token ? 1 : 0]);
  }

  function getLiveGitRepo(repoId) {
    const scope = resolveLiveGitScope(repoId);
    if (!scope) return { ok: false, error: sourceUnavailable('source') };
    const key = `${scope.organizationId}:${scope.repoId}`;
    const sig = liveGitScopeSig(scope);
    const existing = liveGitRepos.get(key);
    if (existing && existing.sig === sig && existing.token === scope.token) {
      return { ok: true, repo: existing.repo, scope };
    }
    if (existing) {
      try { existing.repo.close(); } catch (_) { /* ignore */ }
      liveGitRepos.delete(key);
    }
    if (!scope.token) {
      return { ok: false, error: sourceAuthRequired('source', scope.slug, false) };
    }
    try {
      const repo = openGitHubRepository(() => resolveLiveGitScope(repoId), githubFetchFn || globalThis.fetch);
      liveGitRepos.set(key, { sig, token: scope.token, repo });
      return { ok: true, repo, scope };
    } catch (err) {
      return { ok: false, error: mapLiveGitError(err, 'source', scope.slug) };
    }
  }

  function mapLiveGitError(err, capability, slug = '') {
    if (err?.name === 'AbortError') throw err;
    const code = String(err?.code || err?.message || '').toLowerCase();
    if (code === 'session' || code === 'auth_expired') {
      return { ...sourceAuthRequired(capability, slug, true), status: 'auth_expired', reason: 'auth_expired' };
    }
    if (code === 'access' || code === 'access_denied') {
      return { ...sourceAuthRequired(capability, slug, false), status: 'access_denied', reason: 'access_denied' };
    }
    if (code === 'rate' || code === 'rate_limited') {
      return {
        status: 'rate_limited',
        error: 'rate_limited',
        reason: 'rate_limited',
        capability_unavailable: true,
        auth_required: false,
        disclosure: 'GitHub rate limit reached. Try again later.',
      };
    }
    if (code === 'transient' || code === 'provider_unavailable') {
      return {
        status: 'provider_unavailable',
        error: 'provider_unavailable',
        reason: 'provider_unavailable',
        capability_unavailable: true,
        auth_required: false,
        disclosure: 'GitHub is temporarily unavailable. Retry the read.',
      };
    }
    if (code === 'empty' || code === 'empty_repository') {
      return {
        status: 'empty_repository',
        error: 'empty_repository',
        reason: 'empty_repository',
        capability_unavailable: true,
        auth_required: false,
        disclosure: 'No default branch commit is available.',
      };
    }
    if (code === 'size' || code === 'response_too_large') {
      return {
        status: 'response_too_large',
        error: 'response_too_large',
        reason: 'response_too_large',
        capability_unavailable: true,
        auth_required: false,
        disclosure: 'This GitHub response exceeds the browser read limit.',
      };
    }
    if (code === 'not_found') {
      return {
        status: 'not_found',
        error: 'not_found',
        reason: 'not_found',
        auth_required: false,
        disclosure: 'The selected revision or file was not found.',
      };
    }
    if (capability === 'diff' && (code === 'identity' || code === 'identity_mismatch')) {
      return { ...sourceUnavailable('diff'), status: 'identity_mismatch', reason: 'unresolved_comparison' };
    }
    return {
      status: 'identity_mismatch',
      error: 'identity_mismatch',
      reason: code || 'read_failed',
      auth_required: false,
      disclosure: 'GitHub returned a different or incomplete revision.',
    };
  }

  async function fetchRepoHead({ repoId, signal } = {}) {
    const scope = resolveLiveGitScope(repoId);
    if (!scope) return { status: 'unavailable', reason: 'source_unavailable', auth_required: false, disclosure: 'GitHub repository scope is unavailable.' };
    if (!scope.token) {
      return {
        status: 'unavailable',
        reason: 'auth_expired',
        auth_required: true,
        slug: scope.slug,
        disclosure: 'Sign in with GitHub to read the live default branch.',
      };
    }
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) return { status: 'unavailable', ...opened.error };
    try {
      const head = await opened.repo.head(signal);
      return {
        status: 'observed',
        sha: head.sha,
        tree_sha: head.tree,
        branch: head.branch,
        parents: head.parents || [],
        title: head.title || '',
        date: head.date || '',
        slug: opened.scope.slug,
        provenance: 'live_github',
        checked_at: nowMs(),
        stats: opened.repo.stats(),
      };
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      const mapped = mapLiveGitError(err, 'source', opened.scope.slug);
      return { status: 'unavailable', ...mapped, slug: opened.scope.slug };
    }
  }

  async function fetchGitRefs({ repoId, kind = 'branches', page = 1, signal } = {}) {
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) return opened.error;
    try {
      const res = await opened.repo.refs(kind, page, signal);
      return { status: 'observed', kind, page, rows: res.rows, next: res.next, stats: opened.repo.stats() };
    } catch (err) {
      return mapLiveGitError(err, 'source', opened.scope.slug);
    }
  }

  async function fetchGitCommits({ repoId, sha, page = 1, signal } = {}) {
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) return opened.error;
    try {
      const res = await opened.repo.history(sha, page, signal);
      return { status: 'observed', sha, page, rows: res.rows, next: res.next, stats: opened.repo.stats() };
    } catch (err) {
      return mapLiveGitError(err, 'source', opened.scope.slug);
    }
  }

  async function fetchGitCommit({ repoId, sha, signal } = {}) {
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) return opened.error;
    try {
      const commit = await opened.repo.commit(sha, signal);
      return { status: 'observed', ...commit, tree_sha: commit.tree, stats: opened.repo.stats() };
    } catch (err) {
      return mapLiveGitError(err, 'source', opened.scope.slug);
    }
  }

  async function fetchGitTree({ repoId, sha = '', treeSha = '', path = '', offset = 0, limit = 100, signal } = {}) {
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) return opened.error;
    try {
      let resolvedTree = treeSha;
      if (!FULL_GIT_SHA.test(resolvedTree) && FULL_GIT_SHA.test(sha)) {
        const c = await opened.repo.commit(sha, signal);
        resolvedTree = c.tree;
      }
      const res = await opened.repo.tree(resolvedTree, { path, offset, limit, signal });
      return { ...res, sha: sha || '', stats: opened.repo.stats() };
    } catch (err) {
      return mapLiveGitError(err, 'source', opened.scope.slug);
    }
  }

  async function fetchTrackedContext({
    repoId,
    sha = '',
    treeSha = '',
    parentSha = '',
    observedChangedPaths = null,
    componentFilesById = null,
    dbRecords = null,
    signal,
  } = {}) {
    const opened = getLiveGitRepo(repoId);
    if (!opened.ok) {
      return {
        status: 'unavailable',
        reason: opened.error?.reason || 'source_unavailable',
        auth_required: Boolean(opened.error?.auth_required),
        disclosure: opened.error?.disclosure || 'GitHub access is required to read tracked .decapod context.',
      };
    }
    const epoch = requestEpoch;
    try {
      let targetSha = String(sha || '').trim().toLowerCase();
      let targetTree = String(treeSha || '').trim().toLowerCase();
      let targetParent = String(parentSha || '').trim().toLowerCase();
      let commitParents = [];
      let changedPaths = Array.isArray(observedChangedPaths) ? observedChangedPaths : null;
      if (!FULL_GIT_SHA.test(targetSha)) {
        return { status: 'unavailable', reason: 'invalid_revision' };
      }
      if (!FULL_GIT_SHA.test(targetTree) || (!targetParent && changedPaths === null)) {
        const commitMeta = await opened.repo.commit(targetSha, signal);
        if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
        targetTree = commitMeta.tree;
        commitParents = commitMeta.parents || [];
        if (!targetParent && commitParents[0]) targetParent = commitParents[0];
        if (changedPaths === null && Array.isArray(commitMeta.files)) {
          changedPaths = commitMeta.files.map((f) => f.filename);
        }
      }
      const cacheKey = `${opened.scope.organizationId}:${repoId}:${targetSha}:${targetTree}`;
      let context = trackedContextCache.get(cacheKey);
      if (!context) {
        const reader = opened.repo.evidence({ sha: targetSha, tree: targetTree }, signal);
        context = await reader.readContext();
        if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
        if (context && context.status !== 'unavailable') {
          if (trackedContextCache.size >= MAX_TRACKED_CONTEXT_CACHE) {
            trackedContextCache.delete(trackedContextCache.keys().next().value);
          }
          trackedContextCache.set(cacheKey, context);
        }
      }
      let parentContext = null;
      if (FULL_GIT_SHA.test(targetParent)) {
        const parentMeta = await opened.repo.commit(targetParent, signal);
        if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
        const pKey = `${opened.scope.organizationId}:${repoId}:${targetParent}:${parentMeta.tree}`;
        parentContext = trackedContextCache.get(pKey);
        if (!parentContext) {
          const pReader = opened.repo.evidence({ sha: targetParent, tree: parentMeta.tree }, signal);
          parentContext = await pReader.readContext();
          if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
          if (parentContext && parentContext.status !== 'unavailable') {
            if (trackedContextCache.size >= MAX_TRACKED_CONTEXT_CACHE) {
              trackedContextCache.delete(trackedContextCache.keys().next().value);
            }
            trackedContextCache.set(pKey, parentContext);
          }
        }
      }
      const comparison = compareTrackedContext(context, parentContext, {
        parentSha: targetParent,
        observedChangedPaths: changedPaths,
      });
      const associations = resolveTrackedAssociations(context, {
        repoKey: String(repoId),
        treeSha: targetTree,
        observedChangedPaths: changedPaths || [],
        componentFilesById,
      });
      const corroboration = corroborateTrackedWithDatabase(context, dbRecords, {
        repoKey: String(repoId),
        commitSha: targetSha,
        treeSha: targetTree,
        comparison,
      });
      return {
        status: context.status,
        reason: context.reason || null,
        commit_sha: targetSha,
        tree_sha: targetTree,
        parent_sha: targetParent,
        parents: commitParents,
        context,
        comparison,
        associations,
        corroboration,
        stats: opened.repo.stats(),
      };
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      return { status: 'unavailable', ...mapLiveGitError(err, 'source', opened.scope.slug) };
    }
  }

  function resetGitAccess(reason = 'git_access_changed') {
    for (const entry of liveGitRepos.values()) {
      try { entry.repo.close(); } catch (_) { /* ignore */ }
    }
    liveGitRepos.clear();
    trackedContextCache.clear();
    githubTreeCache.clear();
    githubSourceCache.clear();
    githubDiffCache.clear();
    githubSymbolCache.clear();
    githubCommitCache.clear();
    return { reason };
  }

  function getGitReaderStats(repoId) {
    const scope = resolveLiveGitScope(repoId);
    if (!scope) return { requests: 0, bytes: 0, cacheHits: 0 };
    const existing = liveGitRepos.get(`${scope.organizationId}:${scope.repoId}`);
    return existing ? existing.repo.stats() : { requests: 0, bytes: 0, cacheHits: 0 };
  }

  async function fetchFileSource({ repoId, path, rev = 'HEAD', treeSha = '', line = 1, signal } = {}) {
    if (!browserSourceEnabled) return sourceUnavailable('source');
    const cleanRev = String(rev || '').trim().toLowerCase();
    const cleanTree = String(treeSha || '').trim().toLowerCase();
    if (FULL_GIT_SHA.test(cleanRev) && (FULL_GIT_SHA.test(cleanTree) || String(path || '').startsWith('.decapod/'))) {
      const opened = getLiveGitRepo(repoId);
      if (!opened.ok) return opened.error;
      try {
        let resolvedTree = cleanTree;
        if (!FULL_GIT_SHA.test(resolvedTree)) {
          const commitMeta = await opened.repo.commit(cleanRev, signal);
          resolvedTree = commitMeta.tree;
        }
        return await opened.repo.file(cleanRev, resolvedTree, String(path || ''), { line, signal });
      } catch (err) {
        return mapLiveGitError(err, 'source', opened.scope.slug);
      }
    }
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

  // Carry the cursor across hunks and files, but retain only the requested rows.
  function diffWindow(files, offset, limit) {
    let oldLine = 0, newLine = 0, oldPath = '', newPath = '', index = 0;
    const rows = [];
    let cursor;
    for (const file of files) {
      const prior = file.previous_filename || file.filename;
      const from = file.status === 'added' ? '/dev/null' : 'a/' + prior;
      const to = file.status === 'removed' ? '/dev/null' : 'b/' + file.filename;
      const emit = (kind, text, left = null, right = null) => {
        if (index === offset) cursor = { old_line: oldLine, new_line: newLine, old_path: oldPath, new_path: newPath };
        if (index >= offset && rows.length < limit) rows.push({
          index: index + 1, kind, file: file.filename, old_line: left, new_line: right, text,
        });
        index++;
      };
      oldLine = newLine = 0;
      oldPath = newPath = '';
      emit('header', 'diff --git a/' + prior + ' b/' + file.filename);
      emit('meta', '--- ' + from);
      if (file.status !== 'added') oldPath = prior;
      emit('meta', '+++ ' + to);
      if (file.status !== 'removed') newPath = file.filename;
      for (const line of file.patch.split('\n')) {
        if (line.startsWith('@@')) {
          const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
          if (!hunk) return null;
          const left = Number(hunk[1]), right = Number(hunk[2]);
          if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right)) return null;
          emit('hunk', line, left, right);
          oldLine = left;
          newLine = right;
        } else if (line[0] === '+') {
          emit('add', line, null, newLine);
          newLine++;
        } else if (line[0] === '-') {
          emit('del', line, oldLine);
          oldLine++;
        } else if (line[0] === ' ') {
          emit('context', line, oldLine, newLine);
          oldLine++;
          newLine++;
        } else if (!line || line.startsWith('\\ ')) {
          emit('meta', line);
        } else return null;
      }
    }
    return { rows, cursor, total: index };
  }

  async function fetchCommitDiff({ repoId, sha, rev, baseSha = '', parentSha, treeSha = '', path = '', offset = 0, limit = MAX_GITHUB_DIFF_LINES, signal } = {}) {
    const unavailable = () => sourceUnavailable('diff');
    const target = String(sha || rev || '').trim().toLowerCase();
    if (!browserSourceEnabled || !FULL_GIT_SHA.test(target) ||
        !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1 ||
        limit > MAX_GITHUB_DIFF_LINES || offset % limit || typeof path !== 'string') return unavailable();
    const epoch = requestEpoch;
    const explicitTree = String(treeSha || '').trim().toLowerCase();
    const explicitParent = parentSha !== undefined && parentSha !== null ? String(parentSha).trim().toLowerCase() : null;
    const mf = await fetchManifold(repoId, { rev: target, signal });
    const slug = resolveGitHubSlug(repoId, mf);
    if (FULL_GIT_SHA.test(explicitTree) || !mf || mf.commit_sha !== target) {
      // Allow browsing any commit (with or without a published manifold) and selecting any merge parent (#303).
      const opened = getLiveGitRepo(repoId);
      if (opened.ok && epoch === requestEpoch && !signal?.aborted) {
        try {
          const res = await opened.repo.diff(target, {
            parentSha: explicitParent !== null ? explicitParent : (baseSha || null),
            treeSha: FULL_GIT_SHA.test(explicitTree) ? explicitTree : (mf?.commit_sha === target && mf?.tree_sha ? mf.tree_sha : null),
            path,
            offset,
            limit,
            signal,
          });
          if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
          return res;
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          return mapLiveGitError(err, 'diff', opened.scope.slug);
        }
      }
      if (!slug || !mf || mf.commit_sha !== target) return unavailable();
    }
    if (!slug || !mf || mf.commit_sha !== target ||
        (GITHUB_SLUG_RX.test(mf.repository) && mf.repository.toLowerCase() !== slug.toLowerCase()) ||
        epoch !== requestEpoch || signal?.aborted) return unavailable();
    let record;
    {
      // GitHub's raw diff media type has no commit or parent envelope. Read both
      // identity and patch bytes in one bounded, authenticated JSON document.
      const url = `https://api.github.com/repos/${slug}/commits/${target}`;
      const fetched = await fetchGitHubBounded(url, { capability: 'diff', slug, maxBytes: MAX_GITHUB_DIFF_BYTES, signal });
      if (!fetched.ok) return fetched.result;
      if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
      try { record = JSON.parse(fetched.text); } catch (_) { return unavailable(); }
      if (record?.sha !== target || typeof record.url !== 'string' || record.url.toLowerCase() !== url.toLowerCase() ||
          !Array.isArray(record.parents) || record.parents.length > 1 ||
          record.parents.some(p => !FULL_GIT_SHA.test(p?.sha) || p.sha === target) ||
          (baseSha && record.parents[0]?.sha !== baseSha) ||
          (parentSha != null && (record.parents[0]?.sha || '') !== parentSha) ||
          (sha && rev && sha !== rev) || !Array.isArray(record.files) ||
          record.files.some(f => !f || typeof f.filename !== 'string' || !f.filename ||
            (f.previous_filename != null && typeof f.previous_filename !== 'string')) ||
          !FULL_GIT_SHA.test(record.commit?.tree?.sha) ||
          (mf.commit_sha === target && mf.tree_sha && mf.tree_sha !== record.commit.tree.sha)) {
        return { ...unavailable(), reason: 'unresolved_comparison' };
      }
    }
    const files = record.files.filter(f => !path || f.filename === path || f.previous_filename === path);
    if (!files.length) return { ...unavailable(), reason: 'path_unavailable' };
    const available = files.filter(f => typeof f.patch === 'string' && f.patch.startsWith('@@ ') &&
      !/[\r\n]/.test(f.filename) && !/[\r\n]/.test(f.previous_filename || ''));
    if (!available.length) return { ...unavailable(), reason: 'patch_unavailable' };
    const page = diffWindow(available, offset, limit);
    if (!page) return { ...unavailable(), reason: 'malformed_patch' };
    if (!page.cursor) return { ...unavailable(), reason: 'outside_window' };
    const end = offset + page.rows.length;
    const diff = page.rows.map(row => row.text).join('\n');
    const partial = available.length !== files.length || record.files.length >= 300;
    return {
      schema_version: 'darkmatter.workspace.diff.v1',
      sha: record.sha, tree_sha: record.commit.tree.sha,
      parent_sha: record.parents[0]?.sha || '', comparison: record.parents.length ? 'first_parent' : 'root',
      repo_id: repoId, repository: mf.repository || slug, source_origin: 'browser_github',
      url: `https://github.com/${slug}/commit/${record.sha}`,
      base_sha: record.parents[0]?.sha || null,
      comparison_identity: {
        repository: mf.repository || slug, head_sha: target,
        base_sha: record.parents[0]?.sha || null, tree_sha: record.commit.tree.sha,
      },
      lines: page.rows,
      path, offset, diff, patch: diff, total_lines: page.total,
      next_offset: end < page.total ? end : null,
      continuation: end < page.total ? 'offset' : (partial ? 'unsupported' : 'complete'),
      ...page.cursor,
      truncated: end < page.total,
      limit: partial ? 'GitHub returned a bounded patch preview. Additional file content may be unavailable.' : '',
    };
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

  async function fetchGitHubRecentHistory(repoId, mf, { startSha = '', traversalPolicy = 'default', signal } = {}) {
    if (!browserSourceEnabled || !githubFetchFn) return null;
    const token = String(getProviderToken() || '').trim();
    if (!token) return null;
    const slug = resolveGitHubSlug(repoId, mf);
    if (!slug) return null;
    const cleanStart = String(startSha || '').trim().toLowerCase();
    if (cleanStart && !FULL_GIT_SHA.test(cleanStart)) {
      return { error: 'unresolved_revision', unavailable: true };
    }
    const cacheKey = `${String(repoId || '')}:${slug}:${cleanStart || 'default_head'}:${traversalPolicy}:auth${requestEpoch}`;
    const cached = githubCommitCache.get(cacheKey);
    if (cached && cached.epoch === requestEpoch && nowMs() < cached.expiresAt) return cached.value;
    if (cached) githubCommitCache.delete(cacheKey);

    const commitsUrl = cleanStart
      ? `https://api.github.com/repos/${slug}/commits?sha=${encodeURIComponent(cleanStart)}&per_page=30`
      : `https://api.github.com/repos/${slug}/commits?per_page=30`;
    const listRes = await fetchGitHubBounded(
      commitsUrl,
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
      if (FULL_GIT_SHA.test(full)) serverRevBySha.set(full, sr);
    }

    const detailLimit = Math.min(8, rawCommits.length);
    const detailResults = await Promise.all(
      rawCommits.slice(0, detailLimit).map(async (item) => {
        const sha = String(item?.sha || '').trim().toLowerCase();
        if (!FULL_GIT_SHA.test(sha)) return null;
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

    // Track first-parent chain separately from full DAG merge second-parent decoys (#713).
    const firstParentSet = new Set();
    let fpCursor = String(rawCommits[0]?.sha || '').trim().toLowerCase();
    const rawBySha = new Map();
    for (const rc of rawCommits) {
      const s = String(rc?.sha || '').trim().toLowerCase();
      if (FULL_GIT_SHA.test(s)) rawBySha.set(s, rc);
    }
    while (fpCursor && rawBySha.has(fpCursor) && !firstParentSet.has(fpCursor)) {
      firstParentSet.add(fpCursor);
      const rc = rawBySha.get(fpCursor);
      const parents = Array.isArray(rc?.parents) ? rc.parents : [];
      fpCursor = parents.length > 0 ? String(parents[0]?.sha || '').trim().toLowerCase() : '';
    }

    const parsedNewestFirst = [];
    for (let i = 0; i < rawCommits.length; i += 1) {
      const item = rawCommits[i];
      const sha = String(item?.sha || '').trim().toLowerCase();
      if (!FULL_GIT_SHA.test(sha)) continue;
      const shortSha = sha.slice(0, 7);
      const message = String(item?.commit?.message || '');
      const headline = message.split('\n')[0].trim() || `Commit ${shortSha}`;
      const timestamp = String(item?.commit?.author?.date || item?.commit?.committer?.date || '').trim();
      const author = String(item?.author?.login || item?.commit?.author?.name || 'git').trim();
      const parents = Array.isArray(item?.parents)
        ? item.parents.map((p) => String(p?.sha || '').trim().toLowerCase()).filter((s) => FULL_GIT_SHA.test(s))
        : [];
      const prMatch = headline.match(/\(#(\d+)\)/) || message.match(/(?:pull request|PR)\s*#(\d+)/i);
      const prNum = prMatch ? Number(prMatch[1]) : null;
      const checkpointMatches = message.match(/^Decapod-Checkpoint:/gim);
      const checkpointCount = checkpointMatches ? checkpointMatches.length : 0;
      const taskMatch = message.match(/\b(?:todo|feat|bug|bugs|task)_[a-z0-9]+\b/i);

      const detail = i < detailResults.length ? detailResults[i] : null;
      const detailFiles = Array.isArray(detail?.files) ? detail.files : [];
      const filesChanged = [];
      const touchedSet = new Set();
      let additions = detail?.stats && typeof detail.stats.additions === 'number' ? detail.stats.additions : null;
      let deletions = detail?.stats && typeof detail.stats.deletions === 'number' ? detail.stats.deletions : null;
      for (const f of detailFiles.slice(0, 64)) {
        const fname = String(f?.filename || '').trim();
        if (!fname) continue;
        filesChanged.push(fname);
        const cid = componentIdForGitHubPath(fname, knownCompIds);
        if (cid && (knownCompIds.size === 0 || knownCompIds.has(cid))) {
          touchedSet.add(cid);
        }
        if (!detail?.stats) {
          additions = (additions ?? 0) + Number(f?.additions || 0);
          deletions = (deletions ?? 0) + Number(f?.deletions || 0);
        }
      }
      const serverRev = serverRevBySha.get(sha) || null;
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
        : (prNum ? 'pr_linked_no_checkpoint' : 'unlinked_observed');

      parsedNewestFirst.push({
        id: `gh_commit_${shortSha}`,
        source_rev: sha,
        source_short: shortSha,
        source_clock: timestamp,
        parents,
        is_first_parent: firstParentSet.has(sha),
        is_merge_commit: parents.length > 1,
        title: headline,
        author,
        commit_count: 1,
        additions: typeof additions === 'number' && Number.isFinite(additions) ? additions : null,
        deletions: typeof deletions === 'number' && Number.isFinite(deletions) ? deletions : null,
        files_changed_count: detail ? (detailFiles.length || filesChanged.length) : null,
        files_changed: filesChanged,
        component_ids: componentIds,
        checkpoint_count: checkpointCount,
        pr_number: prNum,
        // #714: Never promote commit message text into authoritative task_ids; preserve strictly as task_hint.
        task_ids: [],
        task_hint: taskMatch ? taskMatch[0] : null,
        task_id: null,
        touches_specs: touchesSpecs,
        recorded_checks: Array.isArray(serverRev?.recorded_checks) ? serverRev.recorded_checks.slice(0, 32) : [],
        epistemic_class: epistemicClass,
      });
    }

    if (parsedNewestFirst.length === 0) return null;

    const projSha = String(mf?.commit_sha || '').trim().toLowerCase();
    let commitsAheadOfProjection = null;
    if (FULL_GIT_SHA.test(projSha)) {
      const idx = parsedNewestFirst.findIndex((c) => c.source_rev === projSha);
      if (idx >= 0) commitsAheadOfProjection = idx;
    }

    const partialWindow = rawCommits.length >= 30;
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
      // #713: Bind epoch identity to full endpoint SHAs so branch movement never silently shifts a bucket.
      epochs.push({
        epoch_id: `epoch_gh_${first.source_rev.slice(0, 12)}_${last.source_rev.slice(0, 12)}`,
        index: idx,
        display_ordinal: idx,
        label: `E${String(idx + 1).padStart(2, '0')} · ${lastDate || last.source_short}`,
        date_start: first.source_clock,
        date_end: last.source_clock,
        from_sha: first.source_rev,
        from_short: first.source_short,
        to_sha: last.source_rev,
        to_short: last.source_short,
        start_sha: cleanStart || parsedNewestFirst[0].source_rev,
        traversal_policy: traversalPolicy,
        partial_window: partialWindow,
        commit_count: bucket.length,
        first_parent_commit_count: bucket.filter((c) => c.is_first_parent).length,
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
      start_sha: cleanStart || newest.source_rev,
      pinned_start: Boolean(cleanStart),
      traversal_policy: traversalPolicy,
      partial_window: partialWindow,
      observation_generation: requestEpoch,
      observed_at: new Date(nowMs()).toISOString(),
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

  async function linkContributions(repoId, mf, units, signal) {
    if (!units.length || !mf?.project_id || !mf.organization_id) return units;
    const epoch = requestEpoch;
    let snap;
    try { snap = await fetchSnapshot(repoId, { signal }); }
    catch (err) {
      if (err?.name === 'AbortError' || isRevocationError(err) || epoch !== requestEpoch) throw err;
      return units;
    }
    if (epoch !== requestEpoch || signal?.aborted) throw makeAbortError();
    const scope = snap?.source;
    if (!scope?.watermark || scope.repo_id !== mf.project_id || scope.organization_id !== mf.organization_id) return units;
    const chain = mf.published_epoch_chain;
    const trees = new Map([...(chain?.revisions || []), ...(chain?.retained_observations || [])]
      .map(rev => [rev.sha, rev.tree_sha]));
    const tasks = new Set((snap.tasks || []).map(t => t?.id).filter(Boolean));
    const byAttestation = new Map();
    const candidates = new Map();
    for (const p of snap.proofs || []) {
      if (!p?.attestation_id) continue;
      byAttestation.set(p.attestation_id, byAttestation.has(p.attestation_id) ? null : p);
    }
    for (const p of byAttestation.values()) {
      if (!p || p.redacted || p.withheld || !tasks.has(p.task_id) ||
          !FULL_GIT_SHA.test(p.candidate_commit) || !FULL_GIT_SHA.test(p.candidate_tree) ||
          (p.repo_id && p.repo_id !== scope.repo_id) ||
          (p.organization_id && p.organization_id !== scope.organization_id)) continue;
      const key = p.candidate_commit + ':' + p.candidate_tree;
      if (!candidates.has(key)) candidates.set(key, new Set());
      candidates.get(key).add(p.task_id);
    }
    return units.map(unit => {
      const sha = unit.source_rev;
      const tree = trees.get(sha);
      if (!FULL_GIT_SHA.test(sha) || !FULL_GIT_SHA.test(tree) ||
          (unit.tree_sha && unit.tree_sha !== tree)) return unit;
      const ids = Array.from(candidates.get(sha + ':' + tree) || []).sort();
      if (!ids.length) return unit;
      return { ...unit, tree_sha: tree, task_ids: ids, task_id: ids.length === 1 ? ids[0] : null,
        organization_id: scope.organization_id, governance_watermark: scope.watermark,
        task_link_basis: 'candidate_attestation',
        task_links_partial: Boolean(snap.degraded || snap.window?.bounded || snap.pagination?.tasks?.truncated || snap.pagination?.proofs?.truncated) };
    });
  }


  /** @param {{repoId?: string, pinnedHead?: string, traversalPolicy?: string, signal?: AbortSignal}} [request] */
  async function fetchEpochIndex({ repoId, pinnedHead = '', traversalPolicy = 'default', signal } = {}) {
    const cleanPin = String(pinnedHead || '').trim().toLowerCase();
    if (cleanPin && !FULL_GIT_SHA.test(cleanPin)) {
      return {
        schema_version: 'darkmatter.workspace.epochs.v1',
        repository: String(repoId || ''),
        unavailable: true,
        error: 'unresolved_revision',
        source_free: true,
        head_sha: '',
        head_short: '',
        anchor_sha: '',
        anchor_included: false,
        total_governed_commits_exact: null,
        total_indexed_commits: 0,
        coverage_ratio: null,
        epoch_count: 0,
        epochs: [],
        retained_observations: [],
        contributions: [],
        file_details: {},
        coverage: {
          source_free: true,
          basis: 'unresolved_revision',
          status: 'unavailable',
          contribution_status: 'unavailable',
          disclosure: 'Selected revision could not be resolved to an exact 40-character Git SHA.',
        },
      };
    }
    const { value: mf, status } = await fetchManifoldObservation(repoId, { rev: cleanPin, signal });
    const chain = mf?.published_epoch_chain;
    const revs = chain?.revisions || [];
    const retained = chain?.retained_observations || [];
    const head = revs[revs.length - 1];
    const serverContributions = head ? buildObservedContributions(mf?.revisions) : [];
    const shouldHydrateGitHub = Boolean(
      browserSourceEnabled &&
      String(getProviderToken() || '').trim() &&
      (revs.length < 2 || serverContributions.length === 0),
    );
    const ghHistory = shouldHydrateGitHub
      ? await fetchGitHubRecentHistory(repoId, mf, { startSha: cleanPin, traversalPolicy, signal }).catch(() => null)
      : null;

    if (ghHistory && !ghHistory.error && ghHistory.epochs.length > 0) {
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
        ? 'Recent commit activity window read directly from GitHub in browser memory (separate from published structural projections). Zero source bytes sent to Darkmatter servers.'
        : (mf?.commit_sha
          ? `Recent commit activity window read directly from GitHub in browser memory (${ghHistory.latest_github_short} vs structural projection ${mf.commit_sha.slice(0, 7)}). Structural membership requires an independently published projection. Zero source bytes sent to Darkmatter servers.`
          : 'Recent commit activity window read directly from GitHub in browser memory. Zero source bytes sent to Darkmatter servers.');
      return {
        schema_version: 'darkmatter.workspace.epochs.v1',
        repository: mf?.repository || ghHistory.slug || String(repoId || ''),
        unavailable: false,
        source_free: true,
        selection: {
          repo_id: String(repoId || ''),
          start_sha: ghHistory.start_sha,
          pinned_start: ghHistory.pinned_start,
          traversal_policy: ghHistory.traversal_policy,
          observation_generation: ghHistory.observation_generation,
        },
        head_sha: ghHistory.latest_github_sha,
        head_short: ghHistory.latest_github_short,
        anchor_sha: cleanPin || '',
        anchor_included: Boolean(cleanPin && ghHistory.commits.some((c) => c.source_rev === cleanPin)),
        total_governed_commits_exact: null,
        total_indexed_commits: ghHistory.commits.length,
        coverage_ratio: null,
        epoch_count: ghHistory.epochs.length,
        epochs: ghHistory.epochs.map(({ _commits, ...publicEpoch }) => publicEpoch),
        retained_observations: retainedList,
        contributions: await linkContributions(repoId, mf, mergedContributions, signal),
        file_details: {},
        activity_observation: {
          available: true,
          provenance: 'browser_github_commit_history',
          start_sha: ghHistory.start_sha,
          pinned_start: ghHistory.pinned_start,
          partial_window: ghHistory.partial_window,
          commits_observed: ghHistory.commits.length,
          observed_at: ghHistory.observed_at,
        },
        structural_observation: {
          available: retainedList.length > 0,
          provenance: 'cloud_published_structural_projection',
          observed_revisions: retainedList.map((r) => r.sha),
          head_projection_sha: mf?.commit_sha || null,
        },
        coverage: {
          source_free: true,
          basis: 'browser_github_commit_history',
          status: ghHistory.partial_window ? 'partial' : 'observed',
          partial_window: ghHistory.partial_window,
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
      anchor_sha: cleanPin || '',
      anchor_included: Boolean(cleanPin && revs.some((r) => r.sha === cleanPin)),
      total_governed_commits_exact: null,
      total_indexed_commits: revs.length,
      coverage_ratio: null,
      epoch_count: revs.length,
      epochs: revs.map((rev, idx) => ({
        epoch_id: cloudEpochId(rev),
        index: idx,
        label: cloudEpochLabel(idx, rev),
        tree_sha: rev.tree_sha,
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
      contributions: await linkContributions(repoId, mf, serverContributions, signal),
      file_details: {},
      activity_observation: {
        available: false,
        provenance: 'unavailable',
      },
      structural_observation: {
        available: Boolean(head),
        provenance: 'cloud_published_structural_projection',
        observed_revisions: revs.map((r) => r.sha),
        head_projection_sha: head?.sha || null,
      },
      coverage: epochCoverage(chain?.status || status, {
        missing_predecessors: chain?.missing_predecessors,
        contribution_status: contributionStatus,
      }),
    };
  }

  function buildStructuralComparison({ repoId, epochId, headMf, rev, prevRev, headMesh, atMesh, prevMesh }) {
    const headComps = Array.isArray(headMesh?.components) ? headMesh.components : [];
    const atComps = Array.isArray(atMesh?.components) ? atMesh.components : [];
    const prevComps = Array.isArray(prevMesh?.components) ? prevMesh.components : [];
    const headMap = new Map(headComps.map((c) => [c.id, c]));
    const cur = new Map(atComps.map((c) => [c.id, c]));
    const prev = new Map(prevComps.map((c) => [c.id, c]));
    const atComplete = atMesh?.completeness?.partial_coverage !== true;
    const headComplete = headMesh?.completeness?.partial_coverage !== true;
    const prevComplete = !prevRev || prevMesh?.completeness?.partial_coverage !== true;

    const unionIds = Array.from(new Set([...headMap.keys(), ...cur.keys(), ...prev.keys()])).sort();
    const summary = {
      absent_at_epoch: 0,
      unknown_at_epoch: 0,
      born_in_epoch: 0,
      transformed_in_epoch: 0,
      preexisting_unchanged: 0,
      observed_at_epoch: 0,
      deleted_before_head: 0,
      total_head_components: headComps.length,
      total_epoch_components: atComps.length,
    };
    const componentStates = {};
    for (const cid of unionIds) {
      const h = headMap.get(cid) || null;
      const a = cur.get(cid) || null;
      const p = prev.get(cid) || null;
      let st;
      if (!a) {
        st = atComplete ? 'absent_at_epoch' : 'unknown_at_epoch';
      } else if (prevRev) {
        if (!p) {
          st = prevComplete ? 'born_in_epoch' : 'observed_at_epoch';
        } else if (a.file_count !== p.file_count || a.source_bytes !== p.source_bytes) {
          st = 'transformed_in_epoch';
        } else {
          st = 'preexisting_unchanged';
        }
      } else {
        st = 'observed_at_epoch';
      }
      summary[st] = (summary[st] || 0) + 1;
      if (a && !h && headComplete) {
        summary.deleted_before_head += 1;
      }

      const filesAtEpoch = a ? a.file_count : (atComplete ? 0 : null);
      const bytesAtEpoch = a ? a.source_bytes : (atComplete ? 0 : null);
      const filesAtPrev = prevRev ? (p ? p.file_count : (prevComplete ? 0 : null)) : null;
      const bytesAtPrev = prevRev ? (p ? p.source_bytes : (prevComplete ? 0 : null)) : null;
      const filesAtHead = h ? h.file_count : (headComplete ? 0 : null);
      const bytesAtHead = h ? h.source_bytes : (headComplete ? 0 : null);
      const filesDelta = (filesAtEpoch !== null && filesAtPrev !== null) ? (filesAtEpoch - filesAtPrev) : null;
      const bytesDelta = (bytesAtEpoch !== null && bytesAtPrev !== null) ? (bytesAtEpoch - bytesAtPrev) : null;
      let scaleRatio = null;
      if (!a) {
        scaleRatio = atComplete ? 0 : null;
      } else if (h && typeof a.source_bytes === 'number' && typeof h.source_bytes === 'number' && h.source_bytes > 0) {
        scaleRatio = Number((a.source_bytes / h.source_bytes).toFixed(3));
      }

      componentStates[cid] = {
        canonical_id: (a || h || p)?.canonical_id || `source_component::${cid}`,
        component_id: cid,
        status: st,
        present_at_epoch: a ? true : (atComplete ? false : null),
        present_at_head: h ? true : (headComplete ? false : null),
        deleted_before_head: Boolean(a && !h && headComplete),
        files_at_epoch: filesAtEpoch,
        bytes_at_epoch: bytesAtEpoch,
        files_at_prev: filesAtPrev,
        bytes_at_prev: bytesAtPrev,
        files_at_head: filesAtHead,
        bytes_at_head: bytesAtHead,
        files_delta_from_prev: filesDelta,
        bytes_delta_from_prev: bytesDelta,
        scale_ratio_vs_head: scaleRatio,
        resolved_units_touching: 0,
        checkpoints_touching: 0,
        unlinked_touching: 0,
        attribution_class: st === 'absent_at_epoch' ? 'absent_at_epoch' : (st === 'unknown_at_epoch' ? 'unknown_at_epoch' : 'cloud_published_structural_projection'),
      };
    }

    return {
      schema_version: 'darkmatter.workspace.epoch_arch.v1',
      repo_key: (headMf && headMf.repository) || String(repoId || ''),
      epoch_id: epochId,
      revision_sha: rev.sha,
      revision_short: rev.short_sha || rev.sha.slice(0, 7),
      tree_sha: rev.tree_sha || atMesh?.revision?.tree_sha || null,
      prev_revision_sha: prevRev ? prevRev.sha : null,
      prev_revision_short: prevRev ? (prevRev.short_sha || prevRev.sha.slice(0, 7)) : null,
      head_revision_sha: headMf?.commit_sha || null,
      coverage_mode: 'cloud_published_projections',
      inventory_complete: atComplete && headComplete && prevComplete,
      first_parent_commits_in_epoch: 1,
      full_dag_commits_in_epoch: null,
      summary,
      component_states: componentStates,
      epistemic_disclosure: CLOUD_EPOCH_DISCLOSURE,
    };
  }

  /** @param {{repoId?: string, epochId?: string, pinnedHead?: string, fromSha?: string, toSha?: string, traversalPolicy?: string, signal?: AbortSignal}} [request] */
  async function fetchEpochDetail({ repoId, epochId, pinnedHead = '', fromSha = '', toSha = '', traversalPolicy = 'default', signal } = {}) {
    const cleanPin = String(pinnedHead || '').trim().toLowerCase();
    const cleanFrom = String(fromSha || '').trim().toLowerCase();
    const cleanTo = String(toSha || '').trim().toLowerCase();
    if ((cleanPin && !FULL_GIT_SHA.test(cleanPin)) ||
        (cleanFrom && !FULL_GIT_SHA.test(cleanFrom)) ||
        (cleanTo && !FULL_GIT_SHA.test(cleanTo))) {
      return {
        error: 'unresolved_revision',
        epoch_id: String(epochId || ''),
        source_free: true,
        architecture_transformation: null,
      };
    }
    const { value: headMf, status } = await fetchManifoldObservation(repoId, { rev: cleanPin, signal });
    if (String(epochId || '').startsWith('epoch_gh_') && browserSourceEnabled) {
      const ghStart = cleanPin || cleanTo || '';
      const ghHistory = await fetchGitHubRecentHistory(repoId, headMf, { startSha: ghStart, traversalPolicy, signal }).catch(() => null);
      if (ghHistory?.error) {
        return { error: ghHistory.error, epoch_id: String(epochId || ''), source_free: true, architecture_transformation: null };
      }
      const ghEpoch = ghHistory?.epochs?.find((e) => {
        if (cleanFrom && cleanTo) return e.from_sha === cleanFrom && e.to_sha === cleanTo;
        return e.epoch_id === epochId;
      }) || null;
      if (!ghEpoch) {
        return {
          error: (cleanFrom || cleanTo) ? 'epoch_interval_outside_window' : 'epoch_not_found',
          epoch_id: String(epochId || ''),
          requested_from_sha: cleanFrom || null,
          requested_to_sha: cleanTo || null,
          source_free: true,
          architecture_transformation: null,
          structural_observation: { available: false, status: 'unavailable', reason: 'epoch_not_in_window' },
          coverage: epochCoverage(status),
        };
      }
      if ((cleanFrom && ghEpoch.from_sha !== cleanFrom) || (cleanTo && ghEpoch.to_sha !== cleanTo)) {
        return {
          error: 'epoch_boundary_mismatch',
          epoch_id: String(epochId || ''),
          requested_from_sha: cleanFrom || null,
          requested_to_sha: cleanTo || null,
          observed_from_sha: ghEpoch.from_sha,
          observed_to_sha: ghEpoch.to_sha,
          source_free: true,
          architecture_transformation: null,
        };
      }

      // #713: Check if an independently published structural projection exists for ghEpoch.to_sha.
      // Activity alone MUST NEVER fabricate component membership, sizes, or scale ratios!
      const chain = headMf?.published_epoch_chain;
      const allPublished = [...(chain?.revisions || []), ...(chain?.retained_observations || [])];
      const publishedTarget = allPublished.find((r) => r && r.sha === ghEpoch.to_sha) || null;
      let archTransform = null;
      let structuralObs = {
        available: false,
        status: 'unavailable',
        reason: 'structural_projection_missing_for_revision',
        target_sha: ghEpoch.to_sha,
      };
      if (publishedTarget && headMf && FULL_GIT_SHA.test(String(headMf.commit_sha || ''))) {
        const prevRev = publishedTarget.predecessor_sha
          ? (allPublished.find((r) => r && r.sha === publishedTarget.predecessor_sha) || null)
          : null;
        const headRev = { sha: headMf.commit_sha, tree_sha: headMf.tree_sha };
        const [headMesh, atMesh, prevMesh] = await Promise.all([
          fetchCodebaseMesh({ repoId, rev: headRev.sha, signal }),
          fetchCodebaseMesh({ repoId, rev: publishedTarget.sha, signal }),
          prevRev ? fetchCodebaseMesh({ repoId, rev: prevRev.sha, signal }) : Promise.resolve(null),
        ]);
        const matchesRev = (mesh, r) => mesh?.revision?.sha === r.sha && mesh?.revision?.tree_sha === r.tree_sha;
        if (matchesRev(headMesh, headRev) && matchesRev(atMesh, publishedTarget) && (!prevRev || matchesRev(prevMesh, prevRev))) {
          archTransform = buildStructuralComparison({
            repoId, epochId: ghEpoch.epoch_id, headMf, rev: publishedTarget, prevRev, headMesh, atMesh, prevMesh,
          });
          structuralObs = {
            available: true,
            status: archTransform.inventory_complete ? 'observed' : 'partial',
            provenance: 'cloud_published_structural_projection',
            target_sha: publishedTarget.sha,
            tree_sha: publishedTarget.tree_sha,
          };
        } else {
          structuralObs = {
            available: false,
            status: 'mismatch',
            reason: 'projection_mismatch',
            target_sha: publishedTarget.sha,
          };
        }
      }

      const touchedFiles = Array.from(new Set(
        (ghEpoch._commits || []).flatMap((c) => Array.isArray(c.files_changed) ? c.files_changed : [])
      ));
      const ghDisclosure = archTransform
        ? 'Epoch commit activity read from GitHub in browser memory; structural comparison derived strictly from independently published structural projections.'
        : 'Epoch commit activity read directly from GitHub in browser memory. No published structural projection exists for this revision; component membership, historical sizes, and ratios remain undetermined. Zero source bytes sent to Darkmatter servers.';
      return {
        schema_version: 'darkmatter.workspace.epoch_detail.v1',
        repo_key: (headMf && headMf.repository) || ghHistory.slug || String(repoId || ''),
        epoch_id: ghEpoch.epoch_id,
        index: ghEpoch.index,
        tree_sha: structuralObs.available ? structuralObs.tree_sha : null,
        display_ordinal: ghEpoch.display_ordinal,
        label: ghEpoch.label,
        from_sha: ghEpoch.from_sha,
        from_short: ghEpoch.from_short,
        to_sha: ghEpoch.to_sha,
        to_short: ghEpoch.to_short,
        date_start: ghEpoch.date_start,
        date_end: ghEpoch.date_end,
        total_commits_in_epoch: ghEpoch.commit_count,
        resolved_commits_count: ghEpoch._commits.length,
        bounded_sampled: ghEpoch.partial_window,
        source_free: true,
        contributions: await linkContributions(repoId, headMf, ghEpoch._commits, signal),
        activity_observation: {
          available: true,
          provenance: 'browser_github_commit_history',
          start_sha: ghHistory.start_sha,
          from_sha: ghEpoch.from_sha,
          to_sha: ghEpoch.to_sha,
          traversal_policy: ghHistory.traversal_policy,
          partial_window: ghHistory.partial_window,
          commits_observed: ghEpoch._commits.length,
          first_parent_commits: ghEpoch.first_parent_commit_count,
          full_dag_commits: null,
          touched_components: ghEpoch.component_ids,
          touched_files: touchedFiles,
          observed_at: ghHistory.observed_at,
        },
        structural_observation: structuralObs,
        coverage: {
          source_free: true,
          basis: 'browser_github_commit_history',
          status: ghHistory.partial_window ? 'partial' : 'observed',
          partial_window: ghHistory.partial_window,
          structural_available: Boolean(archTransform),
          contribution_status: ghEpoch._commits.length > 0 ? 'observed' : 'unavailable',
          disclosure: ghDisclosure,
        },
        architecture_transformation: archTransform,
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
    const archTransform = buildStructuralComparison({
      repoId, epochId, headMf, rev, prevRev, headMesh, atMesh, prevMesh,
    });
    const allObservedContributions = buildObservedContributions(headMf.revisions);
    const epochContributions = allObservedContributions.filter((c) => {
      const cRev = String(c.source_rev || '').toLowerCase();
      const target = String(rev.sha || '').toLowerCase();
      return FULL_GIT_SHA.test(cRev) && FULL_GIT_SHA.test(target) && cRev === target;
    });
    return {
      schema_version: 'darkmatter.workspace.epoch_detail.v1',
      repo_key: (headMf && headMf.repository) || String(repoId || ''),
      epoch_id: epochId,
      index: idx,
      label: isRetained ? `Retained · ${rev.short_sha}` : cloudEpochLabel(idx, rev),
      tree_sha: rev.tree_sha,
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
      contributions: await linkContributions(repoId, headMf, epochContributions, signal),
      structural_observation: {
        available: true,
        status: archTransform.inventory_complete ? 'observed' : 'partial',
        provenance: 'cloud_published_structural_projection',
        target_sha: rev.sha,
        tree_sha: rev.tree_sha,
      },
      coverage: epochCoverage(chain.status, {
        missing_predecessors: chain?.missing_predecessors,
        contribution_status: epochContributions.length > 0 ? 'observed' : 'unavailable',
      }),
      architecture_transformation: archTransform,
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
        coverage: { source_unavailable: true, analyzed_source_files: null, total_tree_entries: null, edge_status: 'unavailable', edge_inventory_complete: false },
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
        file_count: Number.isSafeInteger(c.file_count) && c.file_count >= 0 ? c.file_count : null,
        source_bytes: typeof c.committed_bytes === 'number' && Number.isFinite(c.committed_bytes)
          ? c.committed_bytes
          : (typeof c.source_bytes === 'number' && Number.isFinite(c.source_bytes)
            ? c.source_bytes
            : (typeof c.approx_lines === 'number' && Number.isFinite(c.approx_lines) ? c.approx_lines * 40 : null)),
        change_kind: String(c.change_kind || c.status_at_rev || 'unchanged'),
        in_cycle: Boolean(c.in_cycle),
      };
    }) : [];
    const analyzed = Array.isArray(mf.components) && comps.every(c => c.file_count != null)
      ? comps.reduce((sum, c) => sum + c.file_count, 0) : null;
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
      const edgeKind = String(e.edge_kind || e.kind || 'unknown');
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
        edge_inventory_complete: mf.edge_inventory_complete === true,
        analyzed_source_files: Number.isSafeInteger(analyzed) ? analyzed : null,
        total_tree_entries: Number.isSafeInteger(mf.coverage?.total_tree_entries) && mf.coverage.total_tree_entries >= 0
          ? mf.coverage.total_tree_entries : null,
        excluded_binary_files: 0,
        excluded_vendor_files: 0,
        excluded_generated_files: 0,
        edge_status: 'source_free_cloud_projection',
      },
      completeness: mf.completeness || null,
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
    const knowledge = Array.isArray(norm.knowledge) ? norm.knowledge : [];
    const relations = Array.isArray(norm.relations) ? norm.relations : [];
    const VALID_ENDPOINT_KINDS = new Set(['task', 'knowledge_node', 'unknown']);
    const resolveEndpointKind = (declaredKind, origin) => {
      const k = typeof declaredKind === 'string' ? declaredKind.trim() : '';
      if (VALID_ENDPOINT_KINDS.has(k)) return k;
      if (origin === 'tasks.depends_on' || origin === 'tasks.parent_task_id') return 'task';
      if (origin === 'node_edges') return 'knowledge_node';
      return 'unknown';
    };
    const entities = tasks.map((t) => ({
      canonical_id: `task::${String(t.id || '')}`,
      kind: 'task',
      id: String(t.id || ''),
      label: String(t.title || t.id || ''),
      status: String(t.status || 'open'),
      verification_state: String(t.verification_state || 'unverified'),
    }));
    const seenEntityCanonicalIds = new Set(entities.map((e) => e.canonical_id));
    for (const kn of knowledge) {
      if (!kn || typeof kn !== 'object' || !kn.id) continue;
      if (kn.source !== 'nodes') continue;
      const cid = `knowledge_node::${String(kn.id)}`;
      if (seenEntityCanonicalIds.has(cid)) continue;
      seenEntityCanonicalIds.add(cid);
      entities.push({
        canonical_id: cid,
        kind: 'knowledge_node',
        id: String(kn.id),
        label: String(kn.title || kn.id),
        status: String(kn.status || 'active'),
        verification_state: 'advisory',
      });
    }
    return {
      schema_version: 'darkmatter.governance_scene.v1',
      source: Object.assign({ repo_scope: String(repoId || ''), mode: 'cloud', read_only: true }, norm.source || {}),
      telemetry_status: norm.telemetry_status || 'unavailable',
      last_verified_at: norm.last_verified_at || null,
      workspace_state: dm && typeof dm.classifyWorkspaceEmptyState === 'function'
        ? dm.classifyWorkspaceEmptyState({
            snapshot: norm,
            repository: String((norm.source && norm.source.repository) || repoId || ''),
            paidAssigned: true,
            enrolled: true,
          })
        : null,
      observation_clocks: norm.observation_clocks || null,
      pagination: norm.pagination || null,
      entities,
      edges: relations.map((rel, i) => {
        const origin = typeof rel?.relation_origin === 'string' && rel.relation_origin.trim() ? rel.relation_origin.trim() : 'unknown';
        const edgeKind = typeof rel?.edge_type === 'string' && rel.edge_type.trim() ? rel.edge_type.trim() : 'unknown';
        const srcKind = resolveEndpointKind(rel?.source_kind, origin);
        const tgtKind = resolveEndpointKind(rel?.target_kind, origin);
        const srcId = String(rel?.source_id || '').trim();
        const tgtId = String(rel?.target_id || '').trim();
        let authorityClass = 'unknown';
        let relationBasis = 'untyped_relation';
        if (origin === 'tasks.depends_on' && edgeKind === 'depends_on' && srcKind === 'task' && tgtKind === 'task') {
          authorityClass = 'authoritative';
          relationBasis = typeof rel?.relation_basis === 'string' && rel.relation_basis.trim() ? rel.relation_basis.trim() : 'explicit_task_dependency';
        } else if (origin === 'tasks.parent_task_id' && edgeKind === 'parent_of' && srcKind === 'task' && tgtKind === 'task') {
          authorityClass = 'structural_containment';
          relationBasis = typeof rel?.relation_basis === 'string' && rel.relation_basis.trim() ? rel.relation_basis.trim() : 'explicit_task_parent';
        } else if (origin === 'node_edges') {
          authorityClass = 'advisory';
          relationBasis = typeof rel?.relation_basis === 'string' && rel.relation_basis.trim() ? rel.relation_basis.trim() : 'advisory_node_edge';
        }
        return {
          id: `rel-${i}`,
          from_canonical_id: `${srcKind}::${srcId}`,
          to_canonical_id: `${tgtKind}::${tgtId}`,
          source_kind: srcKind,
          target_kind: tgtKind,
          source_id: srcId,
          target_id: tgtId,
          edge_kind: edgeKind,
          relation_origin: origin,
          authority_class: authorityClass,
          relation_basis: relationBasis,
          recorded: Boolean(rel?.recorded),
        };
      }),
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
    const ctx = protectedContext();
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
        tasks_open: r.tasks_open !== undefined ? r.tasks_open : (cat && cat.tasks_open !== undefined ? cat.tasks_open : null),
        active_agent_count: r.active_agents !== undefined ? r.active_agents : (cat && cat.active_agent_count !== undefined ? cat.active_agent_count : null),
        event_count: r.event_count !== undefined ? r.event_count : (cat && cat.event_count !== undefined ? cat.event_count : null),
        updated_at: String(r.last_verified_at || (cat && cat.updated_at) || ''),
        last_verified_at: r.last_verified_at || null,
        freshness: r.freshness || 'unavailable',
        telemetry_status: r.telemetry_status || 'unavailable',
        telemetry_label: r.telemetry_label || '',
        refresh_available: true,
        governed_commit_count: revs.length,
        governance_posture: r.posture || (cat && cat.governance_posture) || 'telemetry_unavailable',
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

  // --- Wave 21 (#698 War-Room, #699 Maturity Scorecards & Briefings, #700 Curated Marketplace) ---
  async function fetchWarRoomSessions(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_WARROOM_SESSIONS_SCHEMA,
      status: 'unavailable',
      read_only: true,
      remote_view_read_only: true,
      can_mutate_local: false,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_repo_writes: true,
      atomic_global_snapshot: false,
      capability_unavailable: true,
      sessions: [],
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = { version: 1, action: 'list_sessions', organization_id: orgId };
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      const res = await edgePost('warroom-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_WARROOM_SESSIONS_SCHEMA,
        grants_readiness: false,
        bypasses_decapod_validate: false,
        zero_repo_writes: true,
        atomic_global_snapshot: false,
        capability_unavailable: false,
        sessions: Array.isArray(res && res.sessions) ? res.sessions : [],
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

  async function fetchWarRoomSession(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const sessionId = String(opts.sessionId || opts.session_id || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_WARROOM_SESSION_SCHEMA,
      status: 'unavailable',
      session_id: sessionId,
      read_only: true,
      remote_view_read_only: true,
      can_mutate_local: false,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_repo_writes: true,
      capability_unavailable: true,
      participants: [],
      timeline: [],
    });
    if (!orgId || !sessionId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = {
        version: 1,
        action: 'get_session',
        organization_id: orgId,
        session_id: sessionId,
      };
      if (Number.isSafeInteger(opts.sinceSeq) && opts.sinceSeq >= 0) payload.since_seq = opts.sinceSeq;
      const res = await edgePost('warroom-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_WARROOM_SESSION_SCHEMA,
        grants_readiness: false,
        bypasses_decapod_validate: false,
        zero_repo_writes: true,
        capability_unavailable: false,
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

  async function createWarRoomSession(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) return { ok: false, error: 'capability_unavailable', grants_readiness: false };
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = {
        version: 1,
        action: 'create_session',
        organization_id: orgId,
        title: String(opts.title || 'Incident War-Room').trim(),
        mode: String(opts.mode || 'incident').trim(),
        severity: String(opts.severity || 'P1').trim(),
      };
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      if (typeof opts.commitSha === 'string' && opts.commitSha.trim()) payload.commit_sha = opts.commitSha.trim();
      if (typeof opts.hashAlg === 'string' && opts.hashAlg.trim()) payload.hash_alg = opts.hashAlg.trim();
      const res = await edgePost('warroom-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({ ok: true }, res || {}, { grants_readiness: false, zero_repo_writes: true });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return { ok: false, error: 'capability_unavailable', grants_readiness: false };
      return { ok: false, error: String((err && err.code) || 'request_failed'), message: String((err && err.message) || 'War-Room session creation failed.'), grants_readiness: false };
    } finally {
      combined.cleanup();
    }
  }

  async function postWarRoomEvent(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const sessionId = String(opts.sessionId || opts.session_id || '').trim();
    if (!orgId || !sessionId) return { ok: false, error: 'capability_unavailable', grants_readiness: false };
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = {
        version: 1,
        action: 'post_event',
        organization_id: orgId,
        session_id: sessionId,
        event_kind: String(opts.eventKind || opts.kind || 'annotation_added').trim(),
        summary: String(opts.summary || '').trim(),
        payload: opts.payload && typeof opts.payload === 'object' ? opts.payload : {},
      };
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      const res = await edgePost('warroom-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({ ok: true }, res || {}, { grants_readiness: false, zero_repo_writes: true });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return { ok: false, error: 'capability_unavailable', grants_readiness: false };
      return { ok: false, error: String((err && err.code) || 'request_failed'), message: String((err && err.message) || 'War-Room event append failed.'), grants_readiness: false };
    } finally {
      combined.cleanup();
    }
  }

  async function fetchScorecardsOverview(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_SCORECARD_SCHEMA,
      status: 'unavailable',
      read_only: true,
      remote_view_read_only: true,
      atomic_global_snapshot: false,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      null_never_zero: true,
      zero_source_code_clutter: true,
      zero_employee_surveillance: true,
      fleet_ceiling_tier: 'unobserved',
      tier_distribution: { failing: 0, unobserved: 0, bronze: 0, silver: 0, gold: 0, platinum: 0 },
      groups: [],
      repos: [],
      capability_unavailable: true,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = { version: 1, action: 'get_overview', organization_id: orgId };
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      if (typeof opts.group === 'string' && opts.group.trim()) payload.group_id = opts.group.trim();
      if (typeof opts.env === 'string' && opts.env.trim()) payload.environment = opts.env.trim();
      const res = await edgePost('scorecards-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_SCORECARD_SCHEMA,
        read_only: true,
        atomic_global_snapshot: false,
        grants_readiness: false,
        null_never_zero: true,
        zero_employee_surveillance: true,
        capability_unavailable: false,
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

  async function fetchScorecardsBriefing(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_EXECUTIVE_BRIEFING_SCHEMA,
      status: 'unavailable',
      title: String(opts.title || 'Executive Technical & Maturity Briefing'),
      audience: String(opts.audience || 'boardroom'),
      read_only: true,
      remote_view_read_only: true,
      secret_free: true,
      zero_source_code_clutter: true,
      zero_employee_surveillance: true,
      null_never_zero: true,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      atomic_global_snapshot: false,
      fleet_ceiling_tier: 'unobserved',
      repos_count: 0,
      groups_count: 0,
      verified_checks_passed: null,
      verified_checks_total: null,
      verified_ratio_label: 'unobserved (0/0)',
      risk_register: [],
      revision_provenance: [],
      markdown: '',
      capability_unavailable: true,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = {
        version: 1,
        action: 'compile_briefing',
        organization_id: orgId,
        audience: String(opts.audience || 'boardroom').trim() || 'boardroom',
      };
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      if (typeof opts.group === 'string' && opts.group.trim()) payload.group_id = opts.group.trim();
      if (typeof opts.title === 'string' && opts.title.trim()) payload.title = opts.title.trim();
      const res = await edgePost('scorecards-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_EXECUTIVE_BRIEFING_SCHEMA,
        secret_free: true,
        zero_source_code_clutter: true,
        zero_employee_surveillance: true,
        grants_readiness: false,
        atomic_global_snapshot: false,
        capability_unavailable: false,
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

  async function fetchMarketplaceCatalog(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_MARKETPLACE_CATALOG_SCHEMA,
      status: 'unavailable',
      read_only: true,
      remote_view_read_only: true,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_static_secrets: true,
      never_mutates_decapod: true,
      total_catalog_count: 0,
      matched_count: 0,
      categories: [],
      extensions: [],
      capability_unavailable: true,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = { version: 1, action: 'list_catalog', organization_id: orgId };
      for (const [k, wire] of [['category', 'category'], ['posture', 'posture'], ['badge', 'badge'], ['q', 'q']]) {
        if (typeof opts[k] === 'string' && opts[k].trim()) payload[wire] = opts[k].trim();
      }
      const res = await edgePost('marketplace-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_MARKETPLACE_CATALOG_SCHEMA,
        grants_readiness: false,
        zero_static_secrets: true,
        never_mutates_decapod: true,
        capability_unavailable: false,
        extensions: Array.isArray(res && res.extensions) ? res.extensions : [],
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

  async function fetchMarketplaceWizard(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const extId = String(opts.extensionId || 'hashicorp-vault').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_MARKETPLACE_WIZARD_SCHEMA,
      status: 'unavailable',
      read_only: true,
      remote_view_read_only: true,
      grants_readiness: false,
      never_mutates_decapod: true,
      never_writes_static_secrets: true,
      extension: { id: extId, name: extId },
      extensions_toml: '',
      provider_policy_template: '',
      capability_unavailable: true,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const payload = {
        version: 1,
        action: 'get_wizard',
        organization_id: orgId,
        extension_id: extId,
      };
      if (typeof opts.org === 'string' && opts.org.trim()) payload.org = opts.org.trim();
      const repoId = String(opts.repoId || opts.project_id || '').trim();
      if (repoId && repoId !== 'all') payload.project_id = repoId;
      if (typeof opts.env === 'string' && opts.env.trim()) payload.env = opts.env.trim();
      const res = await edgePost('marketplace-control', payload, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_MARKETPLACE_WIZARD_SCHEMA,
        grants_readiness: false,
        never_mutates_decapod: true,
        never_writes_static_secrets: true,
        capability_unavailable: false,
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

  async function fetchFinOpsComplianceSummary(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) {
      return {
        schema_version: CANONICAL_FINOPS_COMPLIANCE_SCHEMA,
        status: 'unavailable',
        entries: [],
        packs: [],
        atomic_global_snapshot: false,
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const ledgerReq = {
        version: 1,
        action: 'query_finops_ledger',
        organization_id: orgId,
        ...(typeof opts.billingPeriod === 'string' && opts.billingPeriod.trim() ? { billing_period: opts.billingPeriod.trim() } : {}),
      };
      const [ledger, vault] = await Promise.all([
        edgePost('finops-compliance', ledgerReq, reqOpts),
        edgePost('finops-compliance', {
          version: 1,
          action: 'read_compliance_vault',
          organization_id: orgId,
          ...(typeof opts.frameworkId === 'string' && opts.frameworkId.trim() ? { framework_id: opts.frameworkId.trim() } : {}),
        }, reqOpts),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_FINOPS_COMPLIANCE_SCHEMA,
        status: 'ok',
        organization_id: orgId,
        ledger: Object.assign({}, ledger || {}, { grants_readiness: false, atomic_global_snapshot: false }),
        packs: Array.isArray(vault && vault.packs) ? vault.packs : [],
        atomic_global_snapshot: false,
        grants_readiness: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return {
          schema_version: CANONICAL_FINOPS_COMPLIANCE_SCHEMA,
          status: 'unavailable',
          entries: [],
          packs: [],
          atomic_global_snapshot: false,
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchEnterpriseIAMSummary(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) {
      return {
        schema_version: CANONICAL_ENTERPRISE_IAM_SCHEMA,
        status: 'unavailable',
        idps: [],
        ous: [],
        principals: [],
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [idpsRes, ousRes, principalsRes] = await Promise.all([
        edgePost('enterprise-iam', { version: 1, action: 'list_idp_configs', organization_id: orgId }, reqOpts),
        edgePost('enterprise-iam', { version: 1, action: 'list_ous', organization_id: orgId }, reqOpts),
        edgePost('enterprise-iam', { version: 1, action: 'list_scim_principals', organization_id: orgId }, reqOpts),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_ENTERPRISE_IAM_SCHEMA,
        status: 'ok',
        organization_id: orgId,
        idps: Array.isArray(idpsRes && idpsRes.idps) ? idpsRes.idps : [],
        ous: Array.isArray(ousRes && ousRes.ous) ? ousRes.ous : [],
        principals: Array.isArray(principalsRes && principalsRes.principals) ? principalsRes.principals : [],
        grants_readiness: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return {
          schema_version: CANONICAL_ENTERPRISE_IAM_SCHEMA,
          status: 'unavailable',
          idps: [],
          ous: [],
          principals: [],
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchIdentityBrokerSummary(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) {
      return {
        schema_version: CANONICAL_IDENTITY_BROKER_SCHEMA,
        status: 'unavailable',
        issuers: [],
        leases: [],
        zero_static_keys: true,
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [issuersRes, leasesRes] = await Promise.all([
        edgePost('identity-broker', { version: 1, action: 'list_outbound_issuers', organization_id: orgId }, reqOpts),
        edgePost('identity-broker', { version: 1, action: 'list_workload_identities', organization_id: orgId }, reqOpts),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_IDENTITY_BROKER_SCHEMA,
        status: 'ok',
        organization_id: orgId,
        issuers: Array.isArray(issuersRes && issuersRes.issuers) ? issuersRes.issuers : [],
        leases: Array.isArray(leasesRes && leasesRes.leases) ? leasesRes.leases : [],
        zero_static_keys: true,
        grants_readiness: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return {
          schema_version: CANONICAL_IDENTITY_BROKER_SCHEMA,
          status: 'unavailable',
          issuers: [],
          leases: [],
          zero_static_keys: true,
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchDeploymentTopologies(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_DEPLOYMENT_TOPOLOGY_SCHEMA,
      capability_unavailable: true,
      topologies: [],
      zero_source_code_exposed: true,
      zero_secret_values: true,
      grants_readiness: false,
      atomic_global_snapshot: false,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const res = await edgePost('deployment-topology', {
        version: 1,
        action: 'list_topologies',
        organization_id: orgId,
      }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_DEPLOYMENT_TOPOLOGY_SCHEMA,
        capability_unavailable: false,
        zero_source_code_exposed: true,
        zero_secret_values: true,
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

  async function fetchResidencySla(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_RESIDENCY_SLA_SCHEMA,
      capability_unavailable: true,
      observation_state: 'unobserved',
      attestations: [],
      grants_readiness: false,
      atomic_global_snapshot: false,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const res = await edgePost('residency-sla', {
        version: 1,
        action: 'list_sla_attestations',
        organization_id: orgId,
      }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_RESIDENCY_SLA_SCHEMA,
        capability_unavailable: false,
        observation_state: (res && res.observation_state) || 'unobserved',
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

  async function fetchMaintenanceAndSimulations(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_COUNTERFACTUAL_SIM_SCHEMA,
      capability_unavailable: true,
      programs: [],
      simulations: [],
      authoritative: false,
      mutates_repository: false,
      auto_merged: false,
      grants_readiness: false,
      atomic_global_snapshot: false,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [progRes, simRes] = await Promise.all([
        edgePost('maintenance-sim', { version: 1, action: 'list_maintenance_programs', organization_id: orgId }, reqOpts),
        edgePost('maintenance-sim', { version: 1, action: 'list_counterfactual_simulations', organization_id: orgId }, reqOpts).catch(() => ({ simulations: [] })),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_COUNTERFACTUAL_SIM_SCHEMA,
        capability_unavailable: false,
        programs: Array.isArray(progRes && progRes.programs) ? progRes.programs : [],
        simulations: Array.isArray(simRes && simRes.simulations) ? simRes.simulations : [],
        authoritative: false,
        mutates_repository: false,
        auto_merged: false,
        grants_readiness: false,
        atomic_global_snapshot: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchDiligenceAndPartners(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_DILIGENCE_ROOM_SCHEMA,
      capability_unavailable: true,
      rooms: [],
      grants: [],
      zero_source_code_exposed: true,
      zero_secret_values: true,
      grants_readiness: false,
      atomic_global_snapshot: false,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [roomRes, grantRes] = await Promise.all([
        edgePost('diligence-partner', { version: 1, action: 'list_diligence_rooms', organization_id: orgId }, reqOpts),
        edgePost('diligence-partner', { version: 1, action: 'list_partner_grants', organization_id: orgId }, reqOpts).catch(() => ({ grants: [] })),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_DILIGENCE_ROOM_SCHEMA,
        capability_unavailable: false,
        rooms: Array.isArray(roomRes && roomRes.rooms) ? roomRes.rooms : [],
        grants: Array.isArray(grantRes && grantRes.grants) ? grantRes.grants : [],
        zero_source_code_exposed: true,
        zero_secret_values: true,
        grants_readiness: false,
        atomic_global_snapshot: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchFormalPqPrograms(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => ({
      schema_version: CANONICAL_PQ_ATTESTATION_SCHEMA,
      capability_unavailable: true,
      proofs: [],
      attestations: [],
      programs: [],
      zero_employee_surveillance: true,
      zero_source_code_exposed: true,
      zero_secret_values: true,
      grants_readiness: false,
      atomic_global_snapshot: false,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [proofRes, pqRes, progRes] = await Promise.all([
        edgePost('formal-pq-programs', { version: 1, action: 'list_formal_proofs', organization_id: orgId }, reqOpts).catch(() => ({ proofs: [] })),
        edgePost('formal-pq-programs', { version: 1, action: 'list_pq_attestations', organization_id: orgId }, reqOpts),
        edgePost('formal-pq-programs', { version: 1, action: 'list_strategic_programs', organization_id: orgId }, reqOpts).catch(() => ({ programs: [] })),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_PQ_ATTESTATION_SCHEMA,
        capability_unavailable: false,
        proofs: Array.isArray(proofRes && proofRes.proofs) ? proofRes.proofs : [],
        attestations: Array.isArray(pqRes && pqRes.attestations) ? pqRes.attestations : [],
        programs: Array.isArray(progRes && progRes.programs) ? progRes.programs : [],
        zero_employee_surveillance: true,
        zero_source_code_exposed: true,
        zero_secret_values: true,
        grants_readiness: false,
        atomic_global_snapshot: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  function normalizeControlPlaneReceipt(item, fallback = {}) {
    if (!item || typeof item !== 'object') return null;
    const spec = resolveControlPlaneDomainSpec(item.domain_id || item.domain || fallback.domain_id || fallback.domain);
    const domainId = spec ? spec.domain_id : String(item.domain_id || item.domain || fallback.domain_id || '');
    return {
      schema_version: CANONICAL_CONTROL_PLANE_RECEIPT_SCHEMA,
      receipt_id: String(item.receipt_id || item.id || fallback.receipt_id || 'cp-rcpt-hosted'),
      sequence: Number(item.sequence || item.seq || 0),
      prev_receipt_sha256: String(item.prev_receipt_sha256 || item.previous_hash || ''),
      receipt_sha256: String(item.receipt_sha256 || item.entry_hash || item.request_digest || ''),
      domain_id: domainId,
      hosted_domain: spec ? spec.hosted_key : String(item.domain || ''),
      action_id: String(item.action_id || item.action_name || fallback.action_id || ''),
      actor_principal: String(item.actor_principal || item.actor || fallback.actor_principal || 'cloud-user'),
      actor_role: String(item.actor_role || fallback.actor_role || 'org_admin'),
      actor_aal: String(item.actor_aal || item.aal_level || fallback.actor_aal || 'aal2'),
      decision: String(item.decision || item.outcome || 'applied'),
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_repo_writes: true,
      mutates_decapod_dir: false,
      summary: String(item.summary || `${domainId}/${String(item.action_id || item.action_name || fallback.action_id || 'action')} (${String(item.outcome || item.decision || 'applied')})`),
      recorded_at: String(item.recorded_at || item.created_at || fallback.recorded_at || new Date().toISOString()),
    };
  }

  function normalizeControlPlaneManifestResponse(rawRes, { orgId = '', ctx = {}, unavailable = false } = {}) {
    const raw = rawRes && typeof rawRes === 'object' ? rawRes : {};
    const rawCaller = raw.caller && typeof raw.caller === 'object' ? raw.caller : {};
    const rawRole = String(rawCaller.role || (unavailable ? 'overseer' : 'overseer')).trim().toLowerCase();
    const verifiedRole = rawRole === 'org_admin' || rawRole === 'contributor' || rawRole === 'overseer'
      ? rawRole
      : 'overseer';
    const rawAal = String(rawCaller.aal || 'aal1').trim().toLowerCase();
    const verifiedAal = rawAal === 'aal2' || rawAal === 'aal3' ? rawAal : 'aal1';
    const aal2Satisfied = verifiedAal === 'aal2' || verifiedAal === 'aal3' || Boolean(rawCaller.aal2_verified);
    const isAdmin = verifiedRole === 'org_admin' && !unavailable;
    const isContributor = verifiedRole === 'contributor' && !unavailable;
    const isObserver = verifiedRole === 'overseer' || Boolean(rawCaller.read_only) || unavailable;
    const roleLabel = isAdmin ? 'Org Admin' : (isContributor ? 'Contributor' : 'Observer');
    const cliRole = String(rawCaller.role_alias || (isAdmin ? 'admin' : (isContributor ? 'contributor' : 'observer')));
    const revEpoch = Number(rawCaller.revocation_generation || 0);
    const repoScopes = Array.isArray(ctx.repositories)
      ? ctx.repositories.map((r) => String((r && (r.id || r.project_id || r.repository)) || '')).filter(Boolean)
      : [];

    const caller = Object.assign({
      role: verifiedRole,
      role_alias: cliRole,
      aal: verifiedAal,
      aal2_verified: aal2Satisfied,
      read_only: isObserver,
      revocation_generation: revEpoch,
    }, rawCaller, {
      role: verifiedRole,
      aal: verifiedAal,
      aal2_verified: aal2Satisfied,
      read_only: isObserver,
      revocation_generation: revEpoch,
    });

    const principal = {
      schema_version: 'decapod.principal.v1',
      kind: 'Human',
      subject_id: String(caller.principal || caller.account_id || `cloud-${verifiedRole}`),
      role: verifiedRole,
      role_label: roleLabel,
      cli_role: cliRole,
      aal: verifiedAal,
      aal2_satisfied: aal2Satisfied,
      org_id: String(raw.organization_id || orgId || ''),
      repo_scopes: repoScopes,
      revocation_epoch: revEpoch,
      zero_static_keys: true,
      read_only_locked: isObserver,
    };

    const rawDomainsMap = {};
    if (Array.isArray(raw.domains)) {
      for (const d of raw.domains) {
        if (!d || typeof d !== 'object') continue;
        const spec = resolveControlPlaneDomainSpec(d.domain_id || d.hosted_key);
        if (spec) rawDomainsMap[spec.hosted_key] = d;
      }
    } else if (raw.domains && typeof raw.domains === 'object') {
      for (const [k, v] of Object.entries(raw.domains)) {
        if (v && typeof v === 'object') rawDomainsMap[k] = v;
      }
    }

    const normalizedDomains = CONTROL_PLANE_DOMAIN_SPECS.map((spec) => {
      const hostedDomain = rawDomainsMap[spec.hosted_key] && typeof rawDomainsMap[spec.hosted_key] === 'object'
        ? stripControlPlaneSecretFields(rawDomainsMap[spec.hosted_key])
        : null;
      const present = Boolean(hostedDomain) && !unavailable;
      const filteredActions = (isObserver || !present)
        ? []
        : spec.actions.filter((a) => (isAdmin ? true : Boolean(a.contributor_allowed)));
      const access = present
        ? String(hostedDomain.access || (isAdmin ? 'admin' : (filteredActions.length > 0 ? 'contributor_scoped' : 'read_only')))
        : 'read_only';
      const accessLevel = isObserver
        ? 'read_only'
        : (isAdmin ? 'full_aal2' : (filteredActions.length > 0 ? 'contributor_scoped' : 'read_only'));
      const readOnlyDomain = isObserver || !present || filteredActions.length === 0;
      const effectiveConfig = present
        ? Object.assign({}, hostedDomain, { grants_readiness: false })
        : { status: 'hosted_only_unavailable', organization_id: principal.org_id, grants_readiness: false };
      return {
        domain_id: spec.domain_id,
        hosted_key: spec.hosted_key,
        title: spec.title,
        category: spec.category,
        description: spec.description,
        availability: present ? 'hosted_live' : 'hosted_only_unavailable',
        hosted_only_unavailable: !present,
        access,
        access_level: accessLevel,
        aal2_required_for_mutations: Boolean(hostedDomain && hostedDomain.aal2_required_for_mutations) || (isAdmin && filteredActions.some((a) => a.requires_aal2)),
        read_only: readOnlyDomain,
        admin_fields_redacted: !isAdmin && spec.admin_redacted_for_non_admin,
        source_free: isObserver || !browserSourceEnabled,
        effective_config: effectiveConfig,
        actions: filteredActions.map((a) => Object.assign({}, a)),
        audit_status: { receipt_count: 0, chain_valid: true },
        grants_readiness: false,
      };
    });

    const recentReceipts = Array.isArray(raw.recent_receipts)
      ? raw.recent_receipts.map((r) => normalizeControlPlaneReceipt(r)).filter(Boolean)
      : [];
    const hostedOnlyCount = normalizedDomains.filter((d) => d.hosted_only_unavailable).length;
    const liveCount = normalizedDomains.length - hostedOnlyCount;

    return Object.assign({}, raw, {
      schema_version: CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA,
      status: unavailable ? 'unavailable' : String(raw.status || 'ok'),
      organization_id: principal.org_id,
      generated_at: String(raw.generated_at || new Date().toISOString()),
      runtime_mode: 'cloud_hosted',
      read_only: isObserver,
      remote_view_read_only: isObserver,
      source_free: isObserver || !browserSourceEnabled,
      zero_plaintext_secrets: true,
      zero_static_keys: true,
      zero_secret_verified: true,
      confidentiality_firewall: 'enforced',
      atomic_global_snapshot: false,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_repo_writes: true,
      authority_boundary: 'Hosted Control Plane backed by verified role and AAL2 policy. Zero plaintext secrets exposed; hosted state never grants readiness.',
      caller,
      principal,
      aal2_step_up_required: isAdmin && !aal2Satisfied,
      aal2_step_up_command: 'decapod auth step-up',
      domain_count: normalizedDomains.length,
      hosted_only_count: hostedOnlyCount,
      local_effective_count: liveCount,
      receipt_chain_valid: raw.receipt_chain_valid !== false,
      recent_receipts: recentReceipts,
      capability_matrix: normalizedDomains.map((d) => ({
        domain_id: d.domain_id,
        hosted_key: d.hosted_key,
        title: d.title,
        availability: d.availability,
        hosted_only_unavailable: d.hosted_only_unavailable,
        can_read: true,
        can_mutate: !d.read_only && d.actions.length > 0,
        requires_aal2: d.actions.some((a) => a.requires_aal2),
        action_count: d.actions.length,
        admin_fields_redacted: d.admin_fields_redacted,
      })),
      domains: normalizedDomains,
      domains_map: stripControlPlaneSecretFields(rawDomainsMap),
      ...(unavailable ? { capability_unavailable: true } : {}),
    });
  }

  async function fetchControlPlaneManifest(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const makeUnavailable = () => normalizeControlPlaneManifestResponse({}, { orgId, ctx, unavailable: true });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const query = { organization_id: orgId, action: 'manifest' };
      if (Number.isSafeInteger(opts.expectedRevocationGeneration) && opts.expectedRevocationGeneration >= 0) {
        query.expected_revocation_generation = opts.expectedRevocationGeneration;
      }
      const res = edgeGet
        ? await edgeGet('org-control-plane', query, reqOpts)
        : await edgePost('org-control-plane', { version: 1, ...query }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return normalizeControlPlaneManifestResponse(res, { orgId, ctx, unavailable: false });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 401) {
        onAuthRevoked({ status: 401, code: String((err && err.code) || 'AUTH_REVOKED') });
        throw err;
      }
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchControlPlaneDomain(opts = {}) {
    const manifest = await fetchControlPlaneManifest(opts);
    const spec = resolveControlPlaneDomainSpec(opts.domainId || opts.domain || 'delivery_policy') || CONTROL_PLANE_DOMAIN_SPECS[5];
    const found = (Array.isArray(manifest.domains) ? manifest.domains : []).find((d) => d.domain_id === spec.domain_id)
      || (Array.isArray(manifest.domains) ? manifest.domains[0] : null);
    return {
      schema_version: CANONICAL_CONTROL_PLANE_DOMAIN_SCHEMA,
      generated_at: manifest.generated_at,
      organization_id: manifest.organization_id,
      runtime_mode: manifest.runtime_mode,
      read_only: Boolean(!found || found.read_only || manifest.read_only),
      remote_view_read_only: Boolean(manifest.remote_view_read_only),
      source_free: Boolean(manifest.source_free),
      zero_plaintext_secrets: true,
      zero_secret_verified: true,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      zero_repo_writes: true,
      authority_boundary: manifest.authority_boundary,
      caller: manifest.caller,
      principal: manifest.principal,
      domain: found,
      recent_receipts: Array.isArray(manifest.recent_receipts) ? manifest.recent_receipts : [],
      ...(manifest.capability_unavailable ? { capability_unavailable: true } : {}),
    };
  }

  async function fetchControlPlaneAgentConfig(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    const selectedProjectId = String(opts.projectId || opts.repoId || '').trim();
    const cliSnippets = Object.freeze({
      auth_status: 'decapod auth status --format json',
      auth_whoami: 'decapod auth whoami --format json',
      auth_step_up: 'decapod auth step-up',
      config_effective: 'decapod config effective --format json',
    });
    const makeUnavailable = () => ({
      schema_version: CANONICAL_AGENT_EFFECTIVE_CONFIG_SCHEMA,
      principal_schema_version: 'decapod.principal.v1',
      status: 'unavailable',
      read_only: true,
      remote_view_read_only: true,
      source_free: true,
      backend_mode: 'remote',
      runtime_mode: 'cloud_hosted',
      organization_id: orgId,
      principal: {
        kind: 'Human',
        role: 'overseer',
        role_alias: 'observer',
        aal: 'aal1',
        revocation_epoch: 0,
        revoked: false,
        zero_static_keys: true,
      },
      repository_scope: { selected_repo_id: selectedProjectId || null, repositories: [], group_ids: [] },
      effective_policy: { backend_mode: 'remote', delivery_mode: 'observe_only', emergency_stop: false, zero_static_keys: true },
      cli_snippets: cliSnippets,
      zero_static_keys: true,
      zero_plaintext_secrets: true,
      zero_secret_verified: true,
      grants_readiness: false,
      bypasses_decapod_validate: false,
      capability_unavailable: true,
    });
    if (!orgId) return makeUnavailable();
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const query = { organization_id: orgId };
      if (selectedProjectId) query.project_id = selectedProjectId;
      if (typeof opts.leaseId === 'string' && opts.leaseId.trim()) query.lease_id = opts.leaseId.trim();
      if (Number.isSafeInteger(opts.expectedRevocationGeneration) && opts.expectedRevocationGeneration >= 0) {
        query.expected_revocation_generation = opts.expectedRevocationGeneration;
      }
      if (!edgeGet) return makeUnavailable();
      const res = await edgeGet('agent-effective-config', query, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      const clean = stripControlPlaneSecretFields(res && typeof res === 'object' ? res : {});
      const effRole = String((clean.principal && clean.principal.role) || 'overseer');
      return Object.assign({}, clean, {
        schema_version: CANONICAL_AGENT_EFFECTIVE_CONFIG_SCHEMA,
        read_only: true,
        remote_view_read_only: effRole === 'overseer',
        source_free: effRole === 'overseer' || !browserSourceEnabled,
        backend_mode: 'remote',
        runtime_mode: 'cloud_hosted',
        zero_static_keys: true,
        zero_plaintext_secrets: true,
        zero_secret_verified: true,
        grants_readiness: false,
        bypasses_decapod_validate: false,
        cli_snippets: cliSnippets,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 401) {
        onAuthRevoked({ status: 401, code: String((err && err.code) || 'AUTH_REVOKED') });
        throw err;
      }
      if (status === 404 || status === 501) return makeUnavailable();
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchControlPlaneAuditLog(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId) {
      return {
        schema_version: CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA,
        status: 'unavailable',
        items: [],
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const limit = Number.isSafeInteger(opts.limit) && opts.limit >= 1 && opts.limit <= 200 ? opts.limit : 25;
      const query = { organization_id: orgId, action: 'audit_list', limit };
      const res = edgeGet
        ? await edgeGet('org-control-plane', query, reqOpts)
        : await edgePost('org-control-plane', { version: 1, ...query }, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA,
        items: Array.isArray(res && res.items) ? res.items : [],
        grants_readiness: false,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 404 || status === 501) {
        return {
          schema_version: CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA,
          status: 'unavailable',
          items: [],
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function fetchNonInteractiveAuthPosture(opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(opts.organizationId || ctx.organizationId || '').trim();
    if (!orgId || !edgePost) {
      return {
        schema_version: CANONICAL_NONINTERACTIVE_AUTH_SCHEMA,
        status: 'unavailable',
        grants: [],
        ssh_keys: [],
        grants_readiness: false,
        capability_unavailable: true,
      };
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const [grantsRes, keysRes] = await Promise.all([
        edgePost('noninteractive-auth', { version: 1, action: 'list_grants', organization_id: orgId }, reqOpts),
        edgePost('noninteractive-auth', { version: 1, action: 'list_ssh_keys', organization_id: orgId }, reqOpts),
      ]);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return {
        schema_version: CANONICAL_NONINTERACTIVE_AUTH_SCHEMA,
        status: 'ok',
        organization_id: orgId,
        grants: Array.isArray(grantsRes && grantsRes.items) ? grantsRes.items : [],
        ssh_keys: Array.isArray(keysRes && keysRes.items) ? keysRes.items : [],
        zero_secret_verified: true,
        grants_readiness: false,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0);
      if (status === 401) {
        onAuthRevoked({ status: 401, code: String((err && err.code) || 'AUTH_REVOKED') });
        throw err;
      }
      if (status === 404 || status === 501) {
        return {
          schema_version: CANONICAL_NONINTERACTIVE_AUTH_SCHEMA,
          status: 'unavailable',
          grants: [],
          ssh_keys: [],
          grants_readiness: false,
          capability_unavailable: true,
        };
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function mutateControlPlane(mutationReq = {}, opts = {}) {
    if (frozen) throw makeAbortError();
    const ctx = getAuthContext() || {};
    const orgId = String(mutationReq.organization_id || opts.organizationId || ctx.organizationId || '').trim();
    const spec = resolveControlPlaneDomainSpec(mutationReq.domain || mutationReq.domainId);
    const domain = spec ? spec.hosted_key : String(mutationReq.domain || '').trim().toLowerCase();
    const rawAction = String(mutationReq.mutation_action || mutationReq.action || '').trim().toLowerCase();
    const mutationAction = CONTROL_PLANE_ACTION_ALIASES[rawAction] || rawAction;
    if (!orgId || !domain || !mutationAction) {
      throw new Error('invalid_request');
    }
    if (containsControlPlanePlaintextSecret(mutationReq.payload || {}) || containsControlPlanePlaintextSecret(mutationReq.reason || '')) {
      const secErr = new Error('plaintext_secret_forbidden');
      secErr.status = 400;
      secErr.code = 'PLAINTEXT_SECRET_FORBIDDEN';
      throw secErr;
    }
    const myEpoch = requestEpoch;
    const combined = combineSignals(activeAbortController ? activeAbortController.signal : null, opts.signal || null);
    const reqOpts = combined.signal ? { signal: combined.signal } : {};
    try {
      const body = {
        version: 1,
        action: 'mutate',
        organization_id: orgId,
        domain,
        mutation_action: mutationAction,
        ...(typeof mutationReq.project_id === 'string' && mutationReq.project_id.trim() ? { project_id: mutationReq.project_id.trim() } : {}),
        ...(typeof mutationReq.idempotency_key === 'string' && mutationReq.idempotency_key.trim() ? { idempotency_key: mutationReq.idempotency_key.trim() } : {}),
        ...(mutationReq.payload && typeof mutationReq.payload === 'object' ? { payload: mutationReq.payload } : {}),
      };
      const res = await edgePost('org-control-plane', body, reqOpts);
      if (frozen || myEpoch !== requestEpoch) throw makeAbortError();
      return Object.assign({}, res || {}, {
        schema_version: CANONICAL_CONTROL_PLANE_MANIFEST_SCHEMA,
        grants_readiness: false,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      if (Number((err && err.status) || 0) === 401) {
        onAuthRevoked({ status: 401, code: String((err && err.code) || 'AUTH_REVOKED') });
      }
      throw err;
    } finally {
      combined.cleanup();
    }
  }

  async function postControlPlaneDomainAction({
    repoId = '',
    projectId = '',
    domainId = '',
    action = '',
    reason = '',
    parameters = {},
    role = '',
    idempotencyKey = '',
    organizationId = '',
    signal,
  } = {}) {
    if (frozen) throw makeAbortError();
    if (String(role || '').trim().toLowerCase() === 'overseer') {
      return {
        ok: false,
        status: 403,
        error: 'CONTROL_PLANE_READ_ONLY',
        message: 'Observer (overseer) role is strictly read-only.',
        grants_readiness: false,
      };
    }
    const spec = resolveControlPlaneDomainSpec(domainId);
    if (!spec) {
      return {
        ok: false,
        status: 404,
        error: 'UNKNOWN_CONTROL_PLANE_DOMAIN',
        message: 'Unknown control-plane domain.',
        grants_readiness: false,
      };
    }
    const rawAct = String(action || '').trim().toLowerCase();
    const mappedAction = CONTROL_PLANE_ACTION_ALIASES[rawAct] || rawAct;
    const rawParams = parameters && typeof parameters === 'object' && !Array.isArray(parameters) ? parameters : {};
    if (containsControlPlanePlaintextSecret({ action: rawAct, reason, parameters: rawParams })) {
      return {
        ok: false,
        status: 400,
        error: 'PLAINTEXT_SECRET_FORBIDDEN',
        message: 'Plaintext secrets, tokens, private keys, or credential URIs are blocked fail-closed.',
        grants_readiness: false,
      };
    }
    const payload = Object.assign({}, rawParams);
    if (rawAct === 'toggle_kill_switch' && 'kill_switch_active' in payload && !('emergency_stop' in payload)) {
      payload.emergency_stop = Boolean(payload.kill_switch_active);
      delete payload.kill_switch_active;
    }
    if (rawAct === 'update_delivery_policy' && typeof payload.mode === 'string' && !('delivery_mode' in payload)) {
      payload.delivery_mode = payload.mode;
      delete payload.mode;
    }
    if (reason && !payload.reason) {
      payload.reason = String(reason).slice(0, 512);
    }
    const targetProjectId = String(projectId || repoId || '').trim();
    try {
      const res = await mutateControlPlane({
        organization_id: organizationId,
        domain: spec.hosted_key,
        mutation_action: mappedAction,
        ...(targetProjectId ? { project_id: targetProjectId } : {}),
        ...(idempotencyKey ? { idempotency_key: String(idempotencyKey).trim() } : {}),
        payload,
      }, { organizationId, signal });
      const receipt = normalizeControlPlaneReceipt(
        (res && res.audit_receipt) || {
          domain_id: spec.domain_id,
          action_id: mappedAction,
          outcome: String((res && res.status) || 'applied'),
        },
        { domain_id: spec.domain_id, action_id: mappedAction },
      );
      return {
        ok: true,
        schema_version: CANONICAL_CONTROL_PLANE_MUTATION_SCHEMA,
        status: String((res && res.status) || 'applied'),
        domain_id: spec.domain_id,
        hosted_domain: spec.hosted_key,
        action_id: mappedAction,
        hosted_sync_status: 'applied',
        grants_readiness: false,
        bypasses_decapod_validate: false,
        zero_repo_writes: true,
        mutates_decapod_dir: false,
        receipt,
        audit_receipt: (res && res.audit_receipt) || null,
        result: (res && res.result) || null,
      };
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      const status = Number((err && err.status) || 0) || 400;
      const code = String((err && (err.code || err.message)) || 'CONTROL_PLANE_ERROR');
      return {
        ok: false,
        status,
        error: code,
        message: String((err && err.message) || 'Control-plane mutation refused.'),
        step_up_required: code === 'AAL2_STEP_UP_REQUIRED' || code === 'mfa_step_up_required',
        step_up_command: (code === 'AAL2_STEP_UP_REQUIRED' || code === 'mfa_step_up_required') ? 'decapod auth step-up' : '',
        grants_readiness: false,
      };
    }
  }

  function renderControlPlaneManifestToDrawer(drawerEl, manifest, auditItems = []) {
    if (!drawerEl || typeof drawerEl.querySelector !== 'function') return false;
    const ownerDoc = drawerEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    if (!ownerDoc || typeof ownerDoc.createElement !== 'function') return false;
    const caller = (manifest && manifest.caller && typeof manifest.caller === 'object') ? manifest.caller : {};
    const role = String(caller.role || (manifest && manifest.principal && manifest.principal.role) || 'overseer');
    const aal = String(caller.aal || (manifest && manifest.principal && manifest.principal.aal) || 'aal1');
    const revEpoch = Number(caller.revocation_generation || (manifest && manifest.principal && manifest.principal.revocation_epoch) || 0);
    const domainsMap = (manifest && manifest.domains_map && typeof manifest.domains_map === 'object')
      ? manifest.domains_map
      : (manifest && manifest.domains && !Array.isArray(manifest.domains) && typeof manifest.domains === 'object' ? manifest.domains : {});
    const domainsArr = Array.isArray(manifest && manifest.domains) ? manifest.domains : [];

    const roleBadge = drawerEl.querySelector('#control-plane-role-badge');
    if (roleBadge) roleBadge.textContent = role === 'org_admin' ? 'Org Admin' : (role === 'contributor' ? 'Contributor' : 'Observer (Read-Only)');
    const aalBadge = drawerEl.querySelector('#control-plane-aal-badge');
    if (aalBadge) aalBadge.textContent = aal.toUpperCase();
    const revEl = drawerEl.querySelector('#control-plane-revocation-epoch');
    if (revEl) revEl.textContent = 'Revocation epoch: ' + String(revEpoch);
    const statusEl = drawerEl.querySelector('#control-plane-status');
    if (statusEl) {
      const domainCount = domainsArr.length > 0 ? domainsArr.length : Object.keys(domainsMap).length;
      statusEl.textContent = manifest && manifest.capability_unavailable
        ? 'Control-plane manifest unavailable for this organization.'
        : 'Role-scoped manifest loaded (' + String(domainCount) + ' hosted domains). Zero secrets exposed; hosted state never grants readiness.';
    }

    const listEl = drawerEl.querySelector('#control-plane-domains-list');
    if (listEl && typeof listEl.replaceChildren === 'function') {
      const nodes = [];
      if (domainsArr.length > 0) {
        for (const d of domainsArr) {
          if (!d || typeof d !== 'object') continue;
          const li = ownerDoc.createElement('li');
          const title = ownerDoc.createElement('strong');
          title.textContent = String(d.title || d.domain_id || '');
          const meta = ownerDoc.createElement('span');
          const accessLabel = String(d.access || d.access_level || 'read_only');
          const mutSuffix = d.aal2_required_for_mutations === true ? ' (AAL2 required for mutations)' : '';
          meta.textContent = ' [' + accessLabel + ']' + mutSuffix;
          li.appendChild(title);
          li.appendChild(meta);
          nodes.push(li);
        }
      } else {
        for (const [domainKey, label] of Object.entries(CONTROL_PLANE_DOMAIN_LABELS)) {
          const d = domainsMap[domainKey];
          if (!d || typeof d !== 'object') continue;
          const li = ownerDoc.createElement('li');
          const title = ownerDoc.createElement('strong');
          title.textContent = label;
          const meta = ownerDoc.createElement('span');
          const accessLabel = String(d.access || 'read_only');
          const mutSuffix = d.aal2_required_for_mutations === true ? ' (AAL2 required for mutations)' : '';
          meta.textContent = ' [' + accessLabel + ']' + mutSuffix;
          li.appendChild(title);
          li.appendChild(meta);
          nodes.push(li);
        }
      }
      listEl.replaceChildren(...nodes);
    }

    const auditSection = drawerEl.querySelector('#control-plane-audit-section');
    const auditList = drawerEl.querySelector('#control-plane-audit-list');
    const isAdmin = role === 'org_admin';
    if (auditSection) auditSection.hidden = !isAdmin;
    if (auditList && typeof auditList.replaceChildren === 'function') {
      const auditNodes = [];
      if (isAdmin && Array.isArray(auditItems)) {
        for (const item of auditItems) {
          if (!item || typeof item !== 'object') continue;
          const li = ownerDoc.createElement('li');
          const sp = ownerDoc.createElement('span');
          sp.textContent = String(item.domain || '') + ':' + String(item.action_name || '') + ' (' + String(item.outcome || 'applied') + ' · ' + String(item.aal_level || 'aal2') + ')';
          li.appendChild(sp);
          auditNodes.push(li);
        }
      }
      auditList.replaceChildren(...auditNodes);
    }
    return true;
  }

  async function bindControlPlaneDrawer(drawerEl, opts = {}) {
    const manifest = await fetchControlPlaneManifest(opts);
    let auditItems = [];
    if (manifest && manifest.caller && manifest.caller.role === 'org_admin' && !manifest.capability_unavailable) {
      try {
        const auditRes = await fetchControlPlaneAuditLog(opts);
        auditItems = Array.isArray(auditRes && auditRes.items) ? auditRes.items : [];
      } catch {
        auditItems = [];
      }
    }
    renderControlPlaneManifestToDrawer(drawerEl, manifest, auditItems);
    return { manifest, auditItems };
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
    fetchRepoHead,
    fetchGitRefs,
    fetchGitCommits,
    fetchGitCommit,
    fetchGitTree,
    fetchTrackedContext,
    getGitReaderStats,
    resetGitAccess,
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
    fetchSharedAccessStatus: async ({ repoId, repository = '', signal } = {}) => {
      const ctx = getAuthContext() || {};
      if (typeof ctx.fetchSharedAccessStatus === 'function') {
        return ctx.fetchSharedAccessStatus({ repoId, repository, signal });
      }
      return {
        ok: true,
        repository: String(repository || repoId || '').trim(),
        role: ctx.role || 'observer',
        isAdmin: Boolean(ctx.isAdmin),
        orgFunded: Boolean(ctx.orgFunded),
        priorPurchaser: Boolean(ctx.priorPurchaser),
        promotionalSuppressed: Boolean(ctx.promotionalSuppressed),
        requestStatus: 'idle',
        requestAvailable: typeof ctx.requestContributorAccess === 'function',
      };
    },
    requestContributorAccess: async ({ repoId, repository, requestedRole = 'contributor', organization = '', account = '', signal } = {}) => {
      const ctx = getAuthContext() || {};
      if (typeof ctx.requestContributorAccess === 'function') {
        return ctx.requestContributorAccess({ repoId, repository, requestedRole, organization, account, signal });
      }
      return { ok: false, status: 'unavailable', message: 'Access requests are unavailable right now.' };
    },
    openSeatManagement: async ({ repoId, signal } = {}) => {
      const ctx = getAuthContext() || {};
      if (typeof ctx.openSeatManagement === 'function') {
        return ctx.openSeatManagement({ repoId, signal });
      }
      return { ok: false };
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
        rev: o.rev || o.revision || o.commitSha || '',
        treeSha: o.treeSha || o.tree_sha || '',
        parentSha: o.parentSha !== undefined ? o.parentSha : o.parent_sha,
        objectId: o.objectId !== undefined ? o.objectId : o.object_id,
        watermark: o.watermark || '',
        snapshot: o.snapshot,
        manifold: o.manifold,
        signal: o.signal,
      });
    },
    fetchProofBatch,
    submitAssignmentDecision,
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
    fetchFinOpsComplianceSummary,
    fetchEnterpriseIAMSummary,
    fetchIdentityBrokerSummary,
    fetchWarRoomSessions,
    fetchWarRoomSession,
    createWarRoomSession,
    postWarRoomEvent,
    fetchScorecardsOverview,
    fetchScorecardsBriefing,
    fetchMarketplaceCatalog,
    fetchMarketplaceWizard,
    fetchDeploymentTopologies,
    fetchResidencySla,
    fetchMaintenanceAndSimulations,
    fetchDiligenceAndPartners,
    fetchFormalPqPrograms,
    fetchControlPlaneManifest,
    fetchControlPlaneDomain,
    fetchControlPlaneAgentConfig,
    postControlPlaneDomainAction,
    submitControlPlaneDomainMutation: postControlPlaneDomainAction,
    fetchControlPlaneAuditLog,
    fetchNonInteractiveAuthPosture,
    mutateControlPlane,
    bindControlPlaneDrawer,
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

const DECAPODLABS_CONSTELLATION_ARTIFACT = Object.freeze({
  marker: 'decapodlabs-constellation',
  artifactSha256: '884d441d9ef1fd12d8b08bd5fb747b09a0b5608eaa50aa256738bac05bbfef4a',
  maxBytes: 32 * 1024,
});

const PUBLIC_PREVIEW_CATALOG = Object.freeze([
  RATELIMIT_PREVIEW,
  Object.freeze({
    marker: 'decapodlabs-decapod-v0.201.2',
    repository: 'DecapodLabs/decapod',
    tag: 'v0.201.2',
    tier: 'Core Kernel',
    language: 'rust',
    tagline: 'Deterministic metacognitive governance kernel & proof-gated agent control plane (live cached governance)',
    commit: '024c69f8447de8643626b7e54ae5c0f50a8b764c',
    tree: '5e450315137aa8a07b4ad028f0fed7054272df24',
    artifactSha256: '92806e502750f0fe5895a26b673456a16355d8a4b288d72ad5674ea411f228a2',
    maxBytes: 1536 * 1024,
    components: 52,
    spdx: 'MIT',
    governed: true,
  }),
  Object.freeze({
    marker: 'decapodlabs-dactyl-v0.29.0',
    repository: 'DecapodLabs/dactyl',
    tag: 'v0.29.0',
    tier: 'Substrate',
    language: 'rust',
    tagline: 'Embedded typed ledger, proof receipts & deterministic state engine (live cached governance)',
    commit: '5a69ca24a20546c833ca74e38fde394e849b38cb',
    tree: '135159e407077f9a374e2b3cc593dec63338df51',
    artifactSha256: 'bbdf1f435b217cc40bf51bc7355eabf0cdb5f0920c96053651dd5552b840b614',
    maxBytes: 1024 * 1024,
    components: 33,
    spdx: 'MIT',
    governed: true,
  }),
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

export const PUBLIC_PREVIEW_DECAPODLABS_MARKER = 'decapodlabs-estate';
export const DEFAULT_PUBLIC_PREVIEW_ESTATE = 'decapodlabs';

// Explicit public-only Decapod Labs engineering estate allowlist (#274 / #315).
// Every entry is verified PUBLIC on GitHub and exported verbatim via darkmatter v5.2.10 -export-projection.
// Private repositories are strictly excluded from this allowlist and all public payloads.
export const DECAPODLABS_PREVIEW_CATALOG = Object.freeze([
  Object.freeze({
    marker: 'decapodlabs-darkmatter',
    repository: 'DecapodLabs/darkmatter',
    branch: 'main',
    tag: 'main@03065f23',
    tier: 'Large',
    language: 'go',
    tagline: 'Spatial software observatory, architecture workbench, and revision projection engine',
    commit: '03065f23aa04fda358c802d15f75c8f092920ba8',
    tree: 'dec90f1a04e5b43a264aea42bd0c257a50481f74',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:937054e11693d8b0e7a9ca8b8669e3a34c73082f5940163e461f8aaeec37590a',
    artifactSha256: 'ea8cc665f384264af8ecec0e252371774711cf5ae71d5b806f9c59afb2826e60',
    maxBytes: 524288,
    components: 42,
    edges: 141,
    revisions: 30,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-decapod',
    repository: 'DecapodLabs/decapod',
    branch: 'master',
    tag: 'master@024c69f8',
    tier: 'Large',
    language: 'rust',
    tagline: 'Repo-native metacognitive governance kernel for bounded, proof-backed AI engineering',
    commit: '024c69f8447de8643626b7e54ae5c0f50a8b764c',
    tree: '5e450315137aa8a07b4ad028f0fed7054272df24',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:617b39abacd51b1c7ff85076cc9bdb1ad5454375becb3b8a2c1cb9c6ee1cea86',
    artifactSha256: 'e2733282b73d185e87342360655c1c9ae8680a01cd63bb5af41b2996f34eca30',
    maxBytes: 458752,
    components: 54,
    edges: 78,
    revisions: 30,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-memoria',
    repository: 'DecapodLabs/memoria',
    branch: 'main',
    tag: 'main@bc8d9b23',
    tier: 'Medium',
    language: 'rust',
    tagline: 'Persistent cross-agent architectural memory, knowledge custody, and recall engine',
    commit: 'bc8d9b23449f73bc6315f2d332377a3a6b114424',
    tree: 'da71235feea47430edfb736d9c28302afde51ef3',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:27b69548c5bfd71e0cfc2b886c873e0fd3bd5d4aa015de45e9d2b46587817a14',
    artifactSha256: '2f9d5ac7d117525e8d7cbd8fe61c5aaee9a5dcecf9bf8abf5851023a1a1e1eac',
    maxBytes: 262144,
    components: 27,
    edges: 51,
    revisions: 30,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-pincher',
    repository: 'DecapodLabs/pincher',
    branch: 'main',
    tag: 'main@f9cddd0f',
    tier: 'Medium',
    language: 'rust',
    tagline: 'Rust-first governed agent execution engine integrated with Decapod approvals',
    commit: 'f9cddd0fa7e8ee5fba6795c5f85c1c778953e69e',
    tree: 'e125fa77dc47345e7640dfcd536ae17225819655',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:f52c0d26c952662128f4d3335b9a9e510460d150ebea6516065b0fa8c79a6920',
    artifactSha256: '56d93cc8668d325cbe88e6000521f87978beacf83c0deca03c255d5a7fea57bc',
    maxBytes: 262144,
    components: 23,
    edges: 80,
    revisions: 30,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-amnion',
    repository: 'DecapodLabs/amnion',
    branch: 'main',
    tag: 'main@7d40e867',
    tier: 'Medium',
    language: 'rust',
    tagline: 'Spatial engineering orchestration and human-in-the-loop intent surface',
    commit: '7d40e867512a5781549aebd7bf77d266b398b655',
    tree: 'a674f0ef005272266effe62f87826818423b6502',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:a5f6baa313e96bf225901ba326750bdf878ff43766772f58e6c19e6524e4eaaf',
    artifactSha256: '8ecc9c8c6cd5aba28bd8afafd95ae6a8b61fa35664fe6bbf695fe4fb5422d7bc',
    maxBytes: 327680,
    components: 24,
    edges: 98,
    revisions: 24,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-dactyl',
    repository: 'DecapodLabs/dactyl',
    branch: 'main',
    tag: 'main@5a69ca24',
    tier: 'Medium',
    language: 'rust',
    tagline: 'Interchangeable local SQLite and hosted datastore client bridge for Decapod',
    commit: '5a69ca24a20546c833ca74e38fde394e849b38cb',
    tree: '135159e407077f9a374e2b3cc593dec63338df51',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:8f2677de04ab194b71ad7473f0afdedaca3a4c408ef6641b67b4f49eb7a3f38f',
    artifactSha256: '617ab8eb48411d8e3b37c52f39c9330de84531ccc698341ee6e664025afd5abc',
    maxBytes: 393216,
    components: 33,
    edges: 114,
    revisions: 30,
    spdx: 'MIT',
  }),
  Object.freeze({
    marker: 'decapodlabs-site',
    repository: 'DecapodLabs/decapodlabs.github.io',
    branch: 'main',
    tag: 'main@c10d7f73',
    tier: 'Large',
    language: 'javascript',
    tagline: 'Official Decapod Labs website, unified documentation, and public proof surfaces',
    commit: 'c10d7f7300c16b13001e7f52f51d8574b8b288c6',
    tree: '8536a47285d14fb77998b7e33f5238fe801dcb3d',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:0b25163d5345c5d20dd2fe6b2844918e99bdb23c1f1162851baa38ec7f25190f',
    artifactSha256: '4ffd5f8e05c2704ff14231d50134cabb008dba1008bbf70dd1396971f799da8d',
    maxBytes: 327680,
    components: 53,
    edges: 38,
    revisions: 30,
    spdx: 'NOASSERTION',
  }),
  Object.freeze({
    marker: 'decapodlabs-homebrew-tap',
    repository: 'DecapodLabs/homebrew-tap',
    branch: 'main',
    tag: 'main@b17b2731',
    tier: 'Micro',
    language: 'ruby',
    tagline: 'Official Homebrew distribution formulas for Darkmatter, Decapod, and Memoria',
    commit: 'b17b2731d3559f87f2bb21296c8a1cb6ee22dbae',
    tree: '773c59c13a597337660a4d909d0eeb665d0b9f27',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:bbe29c0ef5167cd570eda2be011cce214b89ac980374dbb6ef02343ad854f43b',
    artifactSha256: '4822dd9f5398c1ccc9fe928a869f8b5bda1465871da48bafe0a1407094674d0d',
    maxBytes: 131072,
    components: 6,
    edges: 1,
    revisions: 30,
    spdx: 'NOASSERTION',
  }),
  Object.freeze({
    marker: 'decapodlabs-accountable-agentic-execution',
    repository: 'DecapodLabs/accountable-agentic-execution',
    branch: 'main',
    tag: 'main@82f84779',
    tier: 'Medium',
    language: 'python',
    tagline: 'Accountable execution primitives and evaluation harness for the Decapod kernel',
    commit: '82f847797161862cbef48183e81aa4cfaa374591',
    tree: 'f3d3bd65e35852f99160714c198b923214bd8ba3',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:23800cfaffcf3858c1dd9b4e01a8c2ddb2d2d4b7c9b86c200259a1353840fe0a',
    artifactSha256: '3243b3636cb8336e9318ebbbd2bea8c653d0c6b7ceb35a11e0b681bc5307b5df',
    maxBytes: 196608,
    components: 27,
    edges: 14,
    revisions: 30,
    spdx: 'MIT',
  }),
]);

// Verified public DecapodLabs repositories that lack analyzable source projections at HEAD.
// Disclosed honestly rather than fabricating synthetic components, metrics, or edges.
export const DECAPODLABS_UNAVAILABLE_PUBLIC_REPOS = Object.freeze([
  Object.freeze({
    repository: 'DecapodLabs/chela',
    branch: 'main',
    commit: '1a5542ff796958f0386248b2e9d01b4d7c0320c9',
    tree: '9e0a1a6dcc811d513cb5591cb75b1306140ed45e',
    producerVersion: 'darkmatter/5.2.10',
    layoutRevision: 'manifold-v3.1',
    overviewContentDigest: 'sha256:afa4f8ba2b43871b139a3eade482e39dbe4fdc5819b4c039ecb5d38b2914fdd7',
    status: 'unavailable',
    reason: 'No analyzable source modules at pinned revision 1a5542ff (LICENSE only; 0 source modules, 0 recorded edges).',
    url: 'https://github.com/DecapodLabs/chela/tree/1a5542ff796958f0386248b2e9d01b4d7c0320c9',
  }),
]);

const DECAPODLABS_PREVIEW_BY_REPO = new Map(DECAPODLABS_PREVIEW_CATALOG.map((item) => [item.repository, item]));
const DECAPODLABS_UNAVAILABLE_BY_REPO = new Map(DECAPODLABS_UNAVAILABLE_PUBLIC_REPOS.map((item) => [item.repository, item]));

export const PUBLIC_PREVIEW_ESTATES = Object.freeze({
  decapodlabs: Object.freeze({
    id: 'decapodlabs',
    adapterId: 'public_decapodlabs_preview',
    label: 'Decapod Labs',
    shortLabel: 'Decapod Labs',
    eyebrow: 'Decapod Labs Public Estate · 9 Repos',
    disclosure: 'Pinned public Decapod Labs repositories exported by darkmatter/5.2.10 (manifold-v3.1). Static modules, recorded edges, and recent commit windows reflect committed public GitHub history; private repositories, live agent execution, and custody remain outside this preview. DecapodLabs/chela (1a5542ff) contains only LICENSE and has no analyzable source projection.',
    defaultEntry: DECAPODLABS_PREVIEW_CATALOG[0],
    catalog: DECAPODLABS_PREVIEW_CATALOG,
    byRepo: DECAPODLABS_PREVIEW_BY_REPO,
    unavailableRepositories: DECAPODLABS_UNAVAILABLE_PUBLIC_REPOS,
    unavailableByRepo: DECAPODLABS_UNAVAILABLE_BY_REPO,
    organizationDisplayNames: Object.freeze({ DecapodLabs: 'Decapod Labs' }),
    upstreamUrl: `https://github.com/${DECAPODLABS_PREVIEW_CATALOG[0].repository}/tree/${DECAPODLABS_PREVIEW_CATALOG[0].commit}`,
    upstreamAriaLabel: `Open ${DECAPODLABS_PREVIEW_CATALOG[0].repository} ${DECAPODLABS_PREVIEW_CATALOG[0].tag} on GitHub`,
  }),
  public: Object.freeze({
    id: 'public',
    adapterId: 'public_ratelimit_preview',
    label: 'Explore other public estates',
    shortLabel: 'Other Public Estates',
    eyebrow: 'Other Public Estates · 18 Public Repos',
    disclosure: 'Pinned public open-source releases across Micro to Mega complexity alongside governed DecapodLabs/decapod & dactyl snapshots. Static imports and symbol links reflect committed upstream source; live agent execution remains outside this preview.',
    defaultEntry: RATELIMIT_PREVIEW,
    catalog: PUBLIC_PREVIEW_CATALOG,
    byRepo: PUBLIC_PREVIEW_BY_REPO,
    unavailableRepositories: Object.freeze([]),
    unavailableByRepo: new Map(),
    organizationDisplayNames: Object.freeze({}),
    upstreamUrl: `https://github.com/${RATELIMIT_PREVIEW.repository}/tree/${RATELIMIT_PREVIEW.commit}`,
    upstreamAriaLabel: `Open ${RATELIMIT_PREVIEW.repository} ${RATELIMIT_PREVIEW.tag} on GitHub`,
  }),
});

export function normalizePublicPreviewEstateId(rawValue, fallback = DEFAULT_PUBLIC_PREVIEW_ESTATE) {
  const s = String(rawValue || '').trim().toLowerCase();
  if (s === 'decapodlabs' || s === 'decapod-labs' || s === 'decapod_labs' || s === 'decapod') {
    return 'decapodlabs';
  }
  if (s === 'public' || s === 'oss' || s === 'other' || s === 'showcase' || s === 'third-party' || s === 'ratelimit') {
    return 'public';
  }
  return fallback === 'public' ? 'public' : 'decapodlabs';
}

export function resolvePublicPreviewEstateForRepo(rawRepoId) {
  const clean = String(rawRepoId || '').trim();
  if (!clean) return null;
  if (DECAPODLABS_PREVIEW_BY_REPO.has(clean) || DECAPODLABS_UNAVAILABLE_BY_REPO.has(clean)) {
    return 'decapodlabs';
  }
  if (PUBLIC_PREVIEW_BY_REPO.has(clean)) {
    return 'public';
  }
  const lower = clean.toLowerCase();
  for (const item of DECAPODLABS_PREVIEW_CATALOG) {
    if (item.repository.toLowerCase() === lower || item.marker === lower) return 'decapodlabs';
  }
  for (const item of DECAPODLABS_UNAVAILABLE_PUBLIC_REPOS) {
    if (item.repository.toLowerCase() === lower) return 'decapodlabs';
  }
  for (const item of PUBLIC_PREVIEW_CATALOG) {
    if (item.repository.toLowerCase() === lower || item.marker === lower) return 'public';
  }
  return null;
}

export function findPublicPreviewEntry(rawRepoId, estateId = '') {
  const clean = String(rawRepoId || '').trim();
  if (!clean) return null;
  const estatesToSearch = estateId && PUBLIC_PREVIEW_ESTATES[estateId]
    ? [PUBLIC_PREVIEW_ESTATES[estateId]]
    : [PUBLIC_PREVIEW_ESTATES.decapodlabs, PUBLIC_PREVIEW_ESTATES.public];
  const lower = clean.toLowerCase();
  for (const est of estatesToSearch) {
    if (est.byRepo.has(clean)) return { estateId: est.id, entry: est.byRepo.get(clean), unavailable: null };
    if (est.unavailableByRepo.has(clean)) return { estateId: est.id, entry: null, unavailable: est.unavailableByRepo.get(clean) };
    for (const item of est.catalog) {
      if (item.repository.toLowerCase() === lower || item.marker === lower) {
        return { estateId: est.id, entry: item, unavailable: null };
      }
    }
    for (const item of est.unavailableRepositories) {
      if (item.repository.toLowerCase() === lower) {
        return { estateId: est.id, entry: null, unavailable: item };
      }
    }
  }
  return null;
}

function buildPublicPreviewEpochIndex(entry, corpus, disclosure) {
  const rawRevs = Array.isArray(corpus?.revisions) ? corpus.revisions : [];
  if (rawRevs.length === 0) return null;
  // Chronological oldest -> newest for epoch bucketing
  const revs = rawRevs.slice().sort((a, b) => Number(a?.index ?? 0) - Number(b?.index ?? 0));
  const bucketSize = Math.max(1, Math.ceil(revs.length / 6));
  const epochs = [];
  for (let start = 0; start < revs.length; start += bucketSize) {
    const slice = revs.slice(start, start + bucketSize);
    const first = slice[0];
    const last = slice[slice.length - 1];
    const idx = epochs.length;
    const compCounts = new Map();
    let filesTouched = 0;
    let prLinked = 0;
    let touchesSpecs = false;
    let touchesGov = false;
    for (const r of slice) {
      filesTouched += Number(r.files_changed || 0);
      if (r.pr_number) prLinked += 1;
      for (const cid of Array.isArray(r.touched_components) ? r.touched_components : []) {
        compCounts.set(cid, (compCounts.get(cid) || 0) + 1);
        if (cid.includes('specs')) touchesSpecs = true;
        if (cid.includes('governance')) touchesGov = true;
      }
    }
    const topComponents = [...compCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([component_id, files_touched]) => ({ component_id, files_touched }));
    const dateStart = String(first.timestamp || '').slice(0, 10);
    const dateEnd = String(last.timestamp || '').slice(0, 10);
    epochs.push({
      epoch_id: `epoch_pub_${String(idx + 1).padStart(2, '0')}_${last.short_sha || entry.commit.slice(0, 8)}`,
      index: idx,
      label: `E${String(idx + 1).padStart(2, '0')} · ${dateEnd || last.short_sha || entry.commit.slice(0, 8)}`,
      date_start: first.timestamp || '',
      date_end: last.timestamp || '',
      from_sha: first.sha || entry.commit,
      from_short: first.short_sha || entry.commit.slice(0, 8),
      to_sha: last.sha || entry.commit,
      to_short: last.short_sha || entry.commit.slice(0, 8),
      commit_count: slice.length,
      checkpoint_count: 0,
      pr_linked_count: prLinked,
      unlinked_count: Math.max(0, slice.length - prLinked),
      authors_count: 1,
      files_touched_count: filesTouched,
      touches_specs: touchesSpecs,
      touches_governance: touchesGov,
      epistemic_class: prLinked > 0 ? 'pr_linked_no_checkpoint' : 'unlinked_observed',
      headline: String(last.subject || `Revision ${last.short_sha || entry.commit.slice(0, 8)}`),
      genesis_subject: String(first.subject || ''),
      contains_anchor: idx === 0,
      top_components: topComponents,
      component_ids: topComponents.map((c) => c.component_id),
      source_clock_span: dateStart && dateEnd ? `${dateStart} .. ${dateEnd}` : '',
      governance_clock_latest: last.timestamp || '',
    });
  }
  const contributions = revs.map((r, i) => ({
    id: `pub_rev_${r.short_sha || i}`,
    source_rev: r.sha || entry.commit,
    source_short: r.short_sha || entry.commit.slice(0, 8),
    source_clock: String(r.timestamp || ''),
    title: String(r.subject || `Commit ${r.short_sha || i + 1}`),
    author: 'public_git_history',
    commit_count: 1,
    additions: Number(r.insertions || 0),
    deletions: Number(r.deletions || 0),
    files_changed_count: Number(r.files_changed || 0),
    files_changed: [],
    component_ids: Array.isArray(r.touched_components) ? r.touched_components : [],
    checkpoint_count: 0,
    pr_number: r.pr_number || null,
    url: r.url || (r.sha ? `https://github.com/${entry.repository}/commit/${r.sha}` : ''),
    touches_specs: Array.isArray(r.touched_components) && r.touched_components.some((c) => c.includes('specs')),
    recorded_checks: [],
    epistemic_class: r.pr_number ? 'pr_linked_no_checkpoint' : 'unlinked_observed',
  }));
  return {
    schema_version: 'darkmatter.workspace.epochs.v1',
    repository: `${entry.repository} ${entry.tag}`,
    repo_scope: entry.repository,
    head_sha: entry.commit,
    head_short: entry.commit.slice(0, 8),
    anchor_sha: revs[0].sha || entry.commit,
    anchor_included: true,
    total_governed_commits_exact: revs.length,
    total_indexed_commits: revs.length,
    coverage_ratio: 1,
    epoch_count: epochs.length,
    epochs,
    contributions,
    file_details: {},
    coverage: {
      status: 'partial',
      source_free: false,
      contribution_status: 'observed',
      disclosure,
    },
  };
}

function createPublicEstatePreview({ estate = DEFAULT_PUBLIC_PREVIEW_ESTATE, hostMenuActions = [], estateSwitchers = null, hostIdentity = null } = {}, versionSuffix) {
  const estateId = normalizePublicPreviewEstateId(estate, DEFAULT_PUBLIC_PREVIEW_ESTATE);
  const estateConfig = PUBLIC_PREVIEW_ESTATES[estateId] || PUBLIC_PREVIEW_ESTATES.decapodlabs;
  const catalog = estateConfig.catalog;
  const byRepo = estateConfig.byRepo;
  const unavailableByRepo = estateConfig.unavailableByRepo;
  const disclosure = estateConfig.disclosure;
  const unavailable = (message) => ({ error: message || 'Only pinned public showcase snapshots are available in this preview.' });
  const resolveEntry = (scope = {}) => {
    const rawId = scope?.repoId;
    if (!rawId || rawId === 'default') return estateConfig.defaultEntry;
    return byRepo.get(rawId) || null;
  };
  const isPinnedFor = (entry, rev) => !rev || rev === 'HEAD' || rev === entry.commit || rev === entry.commit.slice(0, 8);
  const validateScope = (scope = {}) => {
    const rawId = scope?.repoId;
    if (rawId && unavailableByRepo.has(rawId)) {
      return { unavailableEntry: unavailableByRepo.get(rawId) };
    }
    const entry = resolveEntry(scope);
    if (!entry) return null;
    if (!isPinnedFor(entry, scope.rev) || !isPinnedFor(entry, scope.pinnedHead) || scope.compare) return null;
    return { entry };
  };
  const corpusPromises = new Map();
  let fleetConstellationPromise = null;

  function loadFleetConstellation() {
    if (!fleetConstellationPromise) {
      const url = new URL(`../darkmatter/preview/${DECAPODLABS_CONSTELLATION_ARTIFACT.marker}.json${versionSuffix}`, import.meta.url);
      fleetConstellationPromise = (async () => {
        const response = await fetch(url, { credentials: 'omit', redirect: 'error' });
        if (!response.ok || Number(response.headers.get('content-length')) > DECAPODLABS_CONSTELLATION_ARTIFACT.maxBytes) {
          throw new Error('Public fleet constellation snapshot unavailable.');
        }
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > DECAPODLABS_CONSTELLATION_ARTIFACT.maxBytes) {
          throw new Error('Public fleet constellation snapshot exceeds the size limit.');
        }
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const digestHex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
        if (digestHex !== DECAPODLABS_CONSTELLATION_ARTIFACT.artifactSha256) {
          throw new Error('Public fleet constellation snapshot integrity check failed.');
        }
        return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      })().catch((error) => {
        fleetConstellationPromise = null;
        throw error;
      });
    }
    return fleetConstellationPromise;
  }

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
            (entry.producerVersion && corpus.producer_version !== entry.producerVersion) ||
            (entry.layoutRevision && corpus.layout_revision !== entry.layoutRevision) ||
            (entry.overviewContentDigest && corpus.overview_content_digest !== entry.overviewContentDigest) ||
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

  const buildConstellationPayload = () => {
    const orgMap = new Map();
    const repos = catalog.map((entry) => {
      const orgSlug = entry.repository.split('/')[0];
      const orgName = estateConfig.organizationDisplayNames[orgSlug] || orgSlug;
      if (!orgMap.has(orgSlug)) {
        orgMap.set(orgSlug, { id: orgSlug, slug: orgSlug, name: orgName, label: orgName, repo_count: 0 });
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
        organization_name: orgName,
        branch: entry.branch || 'main',
        head_short: entry.commit.slice(0, 8),
        commit_sha: entry.commit,
        tree_sha: entry.tree,
        producer_version: entry.producerVersion || null,
        layout_revision: entry.layoutRevision || null,
        overview_content_digest: entry.overviewContentDigest || null,
        module_count: entry.components,
        edge_count: Number.isFinite(entry.edges) ? entry.edges : null,
        tier: entry.tier,
        language: entry.language,
        description: entry.tagline,
        freshness: 'pinned',
      };
    });
    return {
      estate_id: estateId,
      organizations: [...orgMap.values()],
      repositories: repos,
      unavailable_repositories: estateConfig.unavailableRepositories.map((item) => ({ ...item })),
    };
  };

  const orgCount = new Set(catalog.map((e) => e.repository.split('/')[0])).size;
  const loadEnrichedGovernanceCorpus = async (entry) => {
    const corpus = await loadCorpus(entry);
    if (corpus.scene || corpus.overlay || corpus.metrics) return corpus;
    const governedPeer = PUBLIC_PREVIEW_BY_REPO.get(entry.repository);
    if (governedPeer && governedPeer.governed && governedPeer.marker !== entry.marker &&
        governedPeer.commit === entry.commit && governedPeer.tree === entry.tree) {
      return loadCorpus(governedPeer);
    }
    return corpus;
  };

  return Object.freeze({
    id: estateConfig.adapterId,
    estateId,
    surface: 'signed_out_preview',
    sourceFree: false,
    localExecutionAvailable: false,
    getEstateMetadata: () => ({
      estateId,
      label: estateConfig.label,
      shortLabel: estateConfig.shortLabel,
      eyebrow: estateConfig.eyebrow,
      disclosure,
      repoCount: catalog.length,
      orgCount,
      defaultRepository: estateConfig.defaultEntry.repository,
      upstreamUrl: estateConfig.upstreamUrl,
      upstreamAriaLabel: estateConfig.upstreamAriaLabel,
      unavailableRepositories: estateConfig.unavailableRepositories.map((item) => ({ ...item })),
    }),
    getCapabilities: () => ({
      surface: 'signed_out_preview',
      estateId,
      label: estateId === 'decapodlabs' ? 'Decapod Labs public estate' : 'Pinned public source preview',
      shortLabel: estateConfig.shortLabel,
      detail: disclosure,
      sourceFree: false,
      localExecutionAvailable: false,
      unavailableRepositories: estateConfig.unavailableRepositories.map((item) => ({ ...item })),
    }),
    getHostMenuActions: () => Array.isArray(hostMenuActions) ? [...hostMenuActions] : [],
    getEstateSwitchers: () => Array.isArray(estateSwitchers) ? [...estateSwitchers] : null,
    getHostIdentity: () => (hostIdentity && typeof hostIdentity === 'object' ? { ...hostIdentity } : null),
    fetchHealth: async () => ({
      status: 'ok',
      version: EXPECTED_SUPERSTRUCTURE_VERSION,
      mode: 'preview',
      estate_id: estateId,
      disclosure,
    }),
    fetchRepositories: async () => ({
      estate_id: estateId,
      repositories: catalog.map((entry) => ({
        id: entry.repository,
        repo_key: entry.repository,
        repository: entry.repository,
        name: `${entry.repository} ${entry.tag}`,
        full_name: entry.repository,
        label: `${entry.repository} ${entry.tag}`,
        branch: entry.branch || 'main',
        head_short: entry.commit.slice(0, 8),
        commit_sha: entry.commit,
        tree_sha: entry.tree,
        producer_version: entry.producerVersion || null,
        layout_revision: entry.layoutRevision || null,
        overview_content_digest: entry.overviewContentDigest || null,
        freshness: 'pinned',
        tier: entry.tier,
        language: entry.language,
        description: entry.tagline,
        module_count: entry.components,
        edge_count: Number.isFinite(entry.edges) ? entry.edges : null,
      })),
      unavailable_repositories: estateConfig.unavailableRepositories.map((item) => ({ ...item })),
    }),
    fetchEcosystem: async () => buildConstellationPayload(),
    fetchConstellation: async () => buildConstellationPayload(),
    async fetchCodebaseMesh(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved) return unavailable();
      if (resolved.unavailableEntry) {
        const u = resolved.unavailableEntry;
        return unavailable(`Projection unavailable for ${u.repository} at ${u.commit.slice(0, 8)}: ${u.reason}`);
      }
      const { entry } = resolved;
      const corpus = await loadCorpus(entry);
      const label = `${entry.repository} ${entry.tag}`;
      return {
        ...corpus.mesh,
        schema_version: 'darkmatter.codebase_mesh.v1',
        repository: label,
        repo_scope: entry.repository,
        default_branch: entry.branch || corpus.branch || 'main',
        producer_version: entry.producerVersion || corpus.producer_version || null,
        layout_revision: entry.layoutRevision || corpus.layout_revision || null,
        overview_content_digest: entry.overviewContentDigest || corpus.overview_content_digest || null,
        revision: {
          ...corpus.revision,
          sha: entry.commit,
          short_sha: entry.commit.slice(0, 8),
          tree_sha: entry.tree,
        },
        coverage: { ...corpus.coverage, disclosure },
      };
    },
    async fetchCodebaseHistory(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved) return unavailable();
      if (resolved.unavailableEntry) return unavailable(`Projection unavailable for ${resolved.unavailableEntry.repository} at ${resolved.unavailableEntry.commit.slice(0, 8)}: ${resolved.unavailableEntry.reason}`);
      const { entry } = resolved;
      const corpus = await loadCorpus(entry);
      if (corpus.history) return corpus.history;
      const rawRevs = Array.isArray(corpus.revisions) ? corpus.revisions : [];
      if (rawRevs.length > 0) {
        const commits = rawRevs.map((r, idx) => ({
          index: Number.isFinite(r.index) ? r.index : idx,
          sha: r.sha || entry.commit,
          short_sha: r.short_sha || entry.commit.slice(0, 8),
          is_genesis: idx === 0,
          is_head: r.sha === entry.commit || idx === rawRevs.length - 1,
          governed_count: rawRevs.length,
          timestamp: r.timestamp || '',
          subject: r.subject || '',
          files_changed: Number(r.files_changed || 0),
          insertions: Number(r.insertions || 0),
          deletions: Number(r.deletions || 0),
          touched_components: Array.isArray(r.touched_components) ? r.touched_components : [],
          url: r.url || '',
        }));
        return {
          repository: `${entry.repository} ${entry.tag}`,
          repo_scope: entry.repository,
          pinned_head_sha: entry.commit,
          total_governed_commits: commits.length,
          anchor: {
            anchor_short_sha: commits[0].short_sha,
            basis: 'pinned_public_export_window',
            confidence: 'exact_git_window',
            history_completeness: 'pinned_recent_window',
            governed_commit_count: commits.length,
            pre_decapod_commit_count: 0,
            is_shallow: true,
            disclosure,
          },
          overview_samples: commits,
          commits,
        };
      }
      return { schema_version: 'darkmatter.codebase_history.v1', repository: entry.repository, commits: Array.isArray(corpus.commits) ? corpus.commits : [] };
    },
    async fetchEpochIndex(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved) return unavailable();
      if (resolved.unavailableEntry) return unavailable(`Projection unavailable for ${resolved.unavailableEntry.repository} at ${resolved.unavailableEntry.commit.slice(0, 8)}: ${resolved.unavailableEntry.reason}`);
      const { entry } = resolved;
      const corpus = await loadCorpus(entry);
      if (corpus.epochs) return corpus.epochs;
      if (Array.isArray(corpus.revisions) && corpus.revisions.length > 0) {
        return buildPublicPreviewEpochIndex(entry, corpus, disclosure);
      }
      return { schema_version: 'darkmatter.epoch_index.v1', repository: entry.repository, epochs: [] };
    },
    async fetchFileSource(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry || !scope.path) return unavailable();
      const { entry } = resolved;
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
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry || !scope.path) return unavailable();
      const { entry } = resolved;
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
    async fetchCodebaseOverlay(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadEnrichedGovernanceCorpus(entry);
      return corpus.overlay || { schema_version: 'darkmatter.codebase_overlay.v1', repository: entry.repository, overlays: [] };
    },
    async fetchCodebaseMetrics(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadEnrichedGovernanceCorpus(entry);
      return corpus.metrics || { schema_version: 'darkmatter.codebase_metrics.v1', repository: entry.repository, components: [] };
    },
    async fetchGitCommits(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadCorpus(entry);
      const commits = Array.isArray(corpus.commits) ? corpus.commits : (Array.isArray(corpus.revisions) ? corpus.revisions : []);
      return { repository: entry.repository, commits };
    },
    async fetchGovernanceScene(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadEnrichedGovernanceCorpus(entry);
      if (corpus.scene) return corpus.scene;
      return {
        schema_version: 'darkmatter.scene.v1',
        repository: entry.repository,
        entities: [],
        edges: [],
        events: [],
        read_only: true,
      };
    },
    async fetchLiveActivity(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadEnrichedGovernanceCorpus(entry);
      return corpus.activity || { repository: entry.repository, events: [] };
    },
    async fetchDiscoveryIllumination(scope = {}) {
      const resolved = validateScope(scope);
      if (!resolved || resolved.unavailableEntry) return unavailable();
      const { entry } = resolved;
      const corpus = await loadEnrichedGovernanceCorpus(entry);
      return corpus.discovery || null;
    },
    async fetchFleetConstellation() {
      return loadFleetConstellation();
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

    const previewMeta = typeof document !== 'undefined'
      ? document.querySelector('meta[name="darkmatter-public-preview"]')?.content
      : '';
    const useDecapodLabsDefault = !options.previewModule && previewMeta === PUBLIC_PREVIEW_DECAPODLABS_MARKER;
    const useLegacyPublicDefault = !options.previewModule && previewMeta === RATELIMIT_PREVIEW.marker;
    const usePublicPreview = useDecapodLabsDefault || useLegacyPublicDefault;
    const defaultEstate = useDecapodLabsDefault ? 'decapodlabs' : 'public';

    const runtime = Object.freeze({
      SUPERSTRUCTURE_VERSION: String(controllerMod.SUPERSTRUCTURE_VERSION || EXPECTED_SUPERSTRUCTURE_VERSION),
      SUPERSTRUCTURE_ENGINE_CONTRACT: contract,
      PUBLIC_PREVIEW_ESTATES,
      DEFAULT_PUBLIC_PREVIEW_ESTATE: defaultEstate,
      DECAPODLABS_PREVIEW_CATALOG,
      DECAPODLABS_UNAVAILABLE_PUBLIC_REPOS,
      PUBLIC_PREVIEW_CATALOG,
      normalizePublicPreviewEstateId,
      resolvePublicPreviewEstateForRepo,
      findPublicPreviewEntry,
      mountSuperstructure: controllerMod.mountSuperstructure,
      validateSuperstructureConformance: typeof controllerMod.validateSuperstructureConformance === 'function'
        ? controllerMod.validateSuperstructureConformance
        : undefined,
      createPreviewAdapter: usePublicPreview
        ? (previewOptions = {}) => createPublicEstatePreview({
            ...previewOptions,
            estate: previewOptions?.estate || defaultEstate,
          }, versionSuffix)
        : previewMod.createPreviewAdapter,
      createCloudSourceFreeAdapter,
      createBrowserGitHubWorkspace,
      createBrowserGitHubAdapter,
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
