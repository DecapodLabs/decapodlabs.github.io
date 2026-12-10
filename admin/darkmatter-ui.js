// Decapod Cloud - Darkmatter v4.4.0 Intelligence Superstructure, Intrinsic Mineral Manifold, Codebase & Governance Perspectives, and Contextual Amnion.
(function (root) {
  "use strict";

const VERSION = '4.4.0';
const HOSTED_CAPABILITY_BOUNDARY = 'Read-only Cloud observation; local agent execution unavailable in hosted browser.';
const MORPHOGENESIS_PERSPECTIVES = Object.freeze(['codebase', 'governance']);
const PRESENTATION_CONTRACT_VERSION = 'darkmatter.presentation.v1';
const MORPHOGENESIS_MODES = Object.freeze(['mesh', 'voxel', 'decompose', 'schematic', 'structure']);
const MORPHOGENESIS_SLICE_AXES = Object.freeze(['off', 'x', 'y', 'z']);
const MORPHOGENESIS_QUALITIES = Object.freeze(['high', 'balanced', 'low', 'fallback_2d']);

const SVG_NS = 'http://www.w3.org/2000/svg';
const HORIZON_OPTION_VALUE = '__horizon__';

const MORPH_STAGES = Object.freeze([
  { id: 'seed', index: 0, code: '01', title: 'SEED', subtitle: 'Intent · Specs · Policy', color: '#a78bfa', rgb: [0.655, 0.545, 0.980], x: -4.2 },
  { id: 'root', index: 1, code: '02', title: 'ROOT', subtitle: 'Obligations · Decisions · Knowledge', color: '#818cf8', rgb: [0.506, 0.549, 0.973], x: -1.4 },
  { id: 'growth', index: 2, code: '03', title: 'GROWTH', subtitle: 'Tasks · Custody · Agents', color: '#38bdf8', rgb: [0.220, 0.741, 0.973], x: 1.4 },
  { id: 'canopy', index: 3, code: '04', title: 'CANOPY', subtitle: 'Proofs · Source Components', color: '#10b981', rgb: [0.063, 0.725, 0.506], x: 4.2 },
]);

const MORPH_AUTHORITY_GRAMMAR = Object.freeze({
  authoritative_operational: {
    shape: 'hexagon', polyhedron: 'hex_prism', stroke: 'solid', glyph: '⬡',
    label: 'Authoritative Operational', color: '#38bdf8', rgb: [0.220, 0.741, 0.973],
  },
  immutable_history: {
    shape: 'octagon', polyhedron: 'oct_gem', stroke: 'double', glyph: '◈',
    label: 'Immutable History', color: '#818cf8', rgb: [0.506, 0.549, 0.973],
  },
  artifact_ref: {
    shape: 'square', polyhedron: 'chamfer_cube', stroke: 'solid', glyph: '▣',
    label: 'Tracked Artifact Ref', color: '#10b981', rgb: [0.063, 0.725, 0.506],
  },
  authored_input: {
    shape: 'rounded_square', polyhedron: 'rhombic_tablet', stroke: 'dashed', glyph: '§',
    label: 'Authored Input', color: '#a78bfa', rgb: [0.655, 0.545, 0.980],
  },
  assertion: {
    shape: 'diamond', polyhedron: 'octahedron', stroke: 'dashed', glyph: '◇',
    label: 'Assertion / Claim', color: '#f59e0b', rgb: [0.961, 0.620, 0.043],
  },
  advisory_knowledge: {
    shape: 'circle', polyhedron: 'icosphere', stroke: 'dotted', glyph: '◌',
    label: 'Advisory Knowledge', color: '#94a3b8', rgb: [0.580, 0.639, 0.722],
  },
  derived_cache: {
    shape: 'triangle', polyhedron: 'tri_prism', stroke: 'dashed', glyph: '≈',
    label: 'Derived Projection', color: '#fb923c', rgb: [0.984, 0.573, 0.235],
  },
  service_metadata: {
    shape: 'circle', polyhedron: 'icosphere', stroke: 'dotted', glyph: '◦',
    label: 'Service Metadata', color: '#64748b', rgb: [0.392, 0.455, 0.545],
  },
});

const MORPH_EPISTEMIC_GRAMMAR = Object.freeze({
  verified: { glyph: '✓', label: 'Verified (Head-Bound)', color: '#10b981', rgb: [0.063, 0.725, 0.506], tone: 'emerald' },
  pending_consent: { glyph: '!', label: 'Pending Consent', color: '#f43f5e', rgb: [0.957, 0.247, 0.369], tone: 'rose' },
  contradictory: { glyph: '⚡', label: 'Contradictory Evidence', color: '#f43f5e', rgb: [0.957, 0.247, 0.369], tone: 'rose' },
  stale: { glyph: '△', label: 'Stale / Superseded', color: '#f59e0b', rgb: [0.961, 0.620, 0.043], tone: 'amber' },
  in_progress: { glyph: '◉', label: 'Active Operational', color: '#38bdf8', rgb: [0.220, 0.741, 0.973], tone: 'cyan' },
  unresolved: { glyph: '?', label: 'Unverified / Open', color: '#eab308', rgb: [0.918, 0.702, 0.031], tone: 'amber' },
  advisory: { glyph: '◌', label: 'Advisory Only', color: '#94a3b8', rgb: [0.580, 0.639, 0.722], tone: 'slate' },
  derived: { glyph: '≈', label: 'Derived Projection', color: '#fb923c', rgb: [0.984, 0.573, 0.235], tone: 'amber' },
});

const MORPH_EDGE_GRAMMAR = Object.freeze({
  explicit_fk: { dash: [], width: 2.0, label: 'Explicit FK', color: '#38bdf8', rgb: [0.220, 0.741, 0.973] },
  validated_ref: { dash: [7, 3], width: 1.9, label: 'Validated Ref', color: '#10b981', rgb: [0.063, 0.725, 0.506] },
  witnessed_effect: { dash: [], width: 2.2, label: 'Witnessed Effect', color: '#22d3ee', rgb: [0.133, 0.827, 0.933] },
  recorded_assertion: { dash: [5, 5], width: 1.6, label: 'Recorded Assertion', color: '#f59e0b', rgb: [0.961, 0.620, 0.043] },
  inferred_ref: { dash: [2, 4], width: 1.3, label: 'Advisory Ref', color: '#94a3b8', rgb: [0.580, 0.639, 0.722] },
  potential_consequence: { dash: [6, 3, 2, 3], width: 1.5, label: 'Potential Consequence', color: '#a78bfa', rgb: [0.655, 0.545, 0.980] },
});

const MORPH_REENTRY_GRAMMAR = Object.freeze({
  actionable_human_dependency: { glyph: '!', label: 'Actionable Human Dependency', color: '#f43f5e', rgb: [0.957, 0.247, 0.369], tone: 'rose' },
  invalidated_proof: { glyph: '△', label: 'Invalidated / Stale Proof', color: '#fb923c', rgb: [0.984, 0.573, 0.235], tone: 'amber' },
  material_decision: { glyph: '◈', label: 'Material Decision Delta', color: '#818cf8', rgb: [0.506, 0.549, 0.973], tone: 'violet' },
  obligation_delta: { glyph: '⬡', label: 'Obligation Delta', color: '#f59e0b', rgb: [0.961, 0.620, 0.043], tone: 'amber' },
  quiet: { glyph: '+', label: 'Quiet Verified Evolution', color: '#10b981', rgb: [0.063, 0.725, 0.506], tone: 'emerald' },
});

const MORPH_VOXEL_BUCKETS = Object.freeze([
  { id: 'authoritative_operational', label: 'Authoritative', color: '#38bdf8', rgb: [0.220, 0.741, 0.973], match: (a) => a === 'authoritative_operational' },
  { id: 'artifact_ref', label: 'Proof & Source', color: '#10b981', rgb: [0.063, 0.725, 0.506], match: (a) => a === 'artifact_ref' },
  { id: 'authored_input', label: 'Specs & Claims', color: '#a78bfa', rgb: [0.655, 0.545, 0.980], match: (a) => a === 'authored_input' || a === 'assertion' },
  { id: 'immutable_history', label: 'History', color: '#818cf8', rgb: [0.506, 0.549, 0.973], match: (a) => a === 'immutable_history' },
  { id: 'advisory_derived', label: 'Advisory & Derived', color: '#94a3b8', rgb: [0.580, 0.639, 0.722], match: (a) => a === 'advisory_knowledge' || a === 'derived_cache' || a === 'service_metadata' },
]);

const STRATA_META = [
  { id: 'surface', num: '01', label: 'SURFACE', desc: 'CLI, Web UI, Entrypoints' },
  { id: 'interface', num: '02', label: 'INTERFACE', desc: 'APIs, Contracts, Routing' },
  { id: 'domain', num: '03', label: 'DOMAIN', desc: 'Core Engines & Logic' },
  { id: 'data', num: '04', label: 'DATA', desc: 'Storage, Schemas, Migrations' },
  { id: 'governance', num: '05', label: 'GOVERNANCE', desc: 'Specs, Policies, Proof Rules' },
  { id: 'verification', num: '06', label: 'VERIFICATION', desc: 'Tests, Harnesses, Audits' },
];

const LENSES = [
  { id: 'morphogenesis', label: 'Specimen', subtitle: 'Intrinsic Mineral Manifold 3D specimen with Codebase and Governance perspectives, topological layout, and Contextual Amnion' },
  { id: 'manifold', label: 'Manifold', subtitle: 'Spatially continuous software architecture, temporal transformation, and 4-layer causal ramifications' },
  { id: 'evolution', label: 'Evolution', subtitle: 'Semantic-zoom Evolution Canvas: gravity wells, custody tethers, proof phases, and causal ribbons' },
  { id: 'work', label: 'Work', subtitle: '4-column empirical board (Open, Active Lease, Claimed / Blocked, Verified Done) and dense list' },
  { id: 'pulse', label: 'Pulse', subtitle: '3-tier evolution stream, velocity sparkline, and sequence time-travel scrubber' },
  { id: 'topology', label: 'Topology', subtitle: 'Repository base, workspace custody bindings, task DAG, and proof gates' },
  { id: 'proofs', label: 'Proofs', subtitle: 'Verified vs claimed-only validation artifacts and assurance classes' },
  { id: 'context', label: 'Context', subtitle: 'Institutional memory constellation: commitments, decisions, observations, and obligations' },
];

function createEl(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function createSvg(doc, tag, attrs = {}, text) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function clearNode(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function initialsOf(name) {
  const clean = String(name || 'DM').replace(/^agent[-_]/i, '').trim();
  const base = clean.includes('/') ? clean.split('/').pop() : clean;
  const parts = base.split(/[-_.\s]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase() || 'DM';
}

function formatSpan(secs) {
  if (secs < 3600) return Math.floor(secs / 60) + 'm';
  if (secs < 86400) return Math.floor(secs / 3600) + 'h';
  return Math.floor(secs / 86400) + 'd';
}

function formatRelTime(iso) {
  if (!iso) return '-';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return String(iso);
  const diffSec = Math.round((Date.now() - t) / 1000);
  if (diffSec < 0) return 'in ' + formatSpan(-diffSec);
  if (diffSec < 60) return diffSec + 's ago';
  return formatSpan(diffSec) + ' ago';
}

function truncateText(s, max) {
  const str = String(s || '');
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

function formatCountShort(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 10000) return Math.round(num / 1000) + 'k';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return String(num);
}

// Restrained empirical semantic tones: emerald = verified, amber = claimed/stale, rose = failed/blocked, neutral everywhere else.
function statusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'verified':
    case 'active':
    case 'active_lease':
    case 'live':
    case 'accepted':
    case 'enforced':
    case 'quiet_verified':
    case 'active_verified':
    case 'met':
      return 'emerald';
    case 'claimed_unverified':
    case 'busy_unproven':
    case 'pending':
    case 'stale':
    case 'stale_lease':
    case 'stale_proof':
    case 'degraded':
    case 'idle':
    case 'risk_zone':
      return 'amber';
    case 'blocked':
    case 'failed':
    case 'disconnected':
    case 'attention_required':
      return 'rose';
    default:
      return 'neutral';
  }
}

function stableHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function classifyRepoPosture(r) {
  if (!r || r.freshness === 'disconnected') return 'disconnected';
  if ((r.tasks_blocked || 0) > 0 || (r.human_attention_count || 0) > 0) return 'attention_required';
  const hasVerified = (r.tasks_verified_done || 0) > 0;
  const hasClaimed = (r.tasks_claimed_done || 0) > 0;
  const hasActive = (r.tasks_active_leased || 0) > 0 || (r.active_agents || 0) > 0 || (r.tasks_in_progress || 0) > 0;
  if (hasClaimed && !hasVerified) return 'busy_unproven';
  if (hasActive) {
    if (hasVerified && !hasClaimed) return 'active_verified';
    return 'busy_unproven';
  }
  if (hasVerified && !hasClaimed) return 'quiet_verified';
  return 'idle_unproven';
}

function deriveRepoDimensions(r) {
  if (r && r.dimensions && r.dimensions.activity) return r.dimensions;
  const hasActive = (r && ((r.tasks_active_leased || 0) > 0 || (r.active_agents || 0) > 0 || (r.tasks_in_progress || 0) > 0));
  const hasVerified = (r && (r.tasks_verified_done || 0) > 0);
  const hasClaimed = (r && (r.tasks_claimed_done || 0) > 0);
  const humanAttn = (r && (r.human_attention_count || 0)) || 0;
  const autoAttn = (r && r.attention_breakdown && r.attention_breakdown.automated_remediation) || 0;
  let assurance = 'unproven';
  if ((r && (r.tasks_blocked || 0) > 0) || humanAttn > 0) assurance = 'failed';
  else if (hasVerified && !hasClaimed) assurance = 'verified';
  else if (hasVerified && hasClaimed) assurance = 'partial';
  let attention = 'none';
  if (humanAttn > 0) attention = 'human_required';
  else if (autoAttn > 0 || hasClaimed) attention = 'automated_remediation';
  else if (r && (r.tasks_stale_leased || 0) > 0) attention = 'stale';
  return {
    activity: hasActive ? 'active' : 'quiet',
    assurance,
    attention,
    freshness: (r && r.freshness) || 'live',
  };
}

function postureMeta(posture) {
  switch (posture) {
    case 'quiet_verified':
      return { label: '✓ Quiet Verified', tone: 'emerald' };
    case 'active_verified':
      return { label: '◉ Active Verified', tone: 'emerald' };
    case 'busy_unproven':
      return { label: '⚠ Busy Unproven', tone: 'amber' };
    case 'attention_required':
      return { label: '✕ Attention Required', tone: 'rose' };
    case 'disconnected':
      return { label: '⊘ Disconnected', tone: 'rose' };
    default:
      return { label: '○ Idle Unproven', tone: 'neutral' };
  }
}

function phaseMeta(phase, status) {
  switch (phase) {
    case 'verified':
      return { label: '✓ Verified', tone: 'emerald', shape: 'circle_check' };
    case 'claimed_unverified':
      return { label: '! Claimed-Only', tone: 'amber', shape: 'hexagon_warn' };
    case 'stale_proof':
      return { label: '◌ Stale Proof', tone: 'amber', shape: 'double_slate' };
    case 'failed':
      return { label: '✕ Failed / Blocked', tone: 'rose', shape: 'diamond_cross' };
    default:
      if (status === 'in_progress') {
        return { label: '◎ In Progress', tone: 'neutral', shape: 'double_active' };
      }
      return { label: '○ Open', tone: 'neutral', shape: 'hollow_circle' };
  }
}

function isSeatRequiredPayload(raw) {
  if (!raw || typeof raw !== 'object') return false;
  const code = String(raw.error || raw.code || (raw.source && raw.source.freshness) || '').toLowerCase();
  return code === 'seat_required' || code === 'contributor_seat_required' || code === 'payment_required';
}

function isSeatRequiredError(err) {
  if (!err) return false;
  const code = String(err.code || err.error || '').toLowerCase();
  const msg = String(err.message || '').toLowerCase();
  return err.status === 402 || code === 'seat_required' || code === 'contributor_seat_required' || msg.includes('seat_required') || msg.includes('contributor_seat_required');
}

function synthesizeClientEvolution(tasks, knowledge, proofs, workspaces, relations, summary, generatedAt) {
  const neighbors = new Map();
  const edgeCount = new Map();
  const addEdge = (a, b) => {
    if (!a || !b) return;
    if (!neighbors.has(a)) neighbors.set(a, []);
    if (!neighbors.has(b)) neighbors.set(b, []);
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
    edgeCount.set(a, (edgeCount.get(a) || 0) + 1);
    edgeCount.set(b, (edgeCount.get(b) || 0) + 1);
  };
  for (const r of relations) addEdge(r.from_id, r.to_id);

  const knowledgeById = new Map(knowledge.map((k) => [k.id, k]));
  const proofsByTarget = new Map();
  for (const p of proofs) {
    if (!p.target_ref) continue;
    if (!proofsByTarget.has(p.target_ref)) proofsByTarget.set(p.target_ref, []);
    proofsByTarget.get(p.target_ref).push(p);
  }
  const wsByTask = new Map();
  for (const w of workspaces) {
    if (!w.task_id) continue;
    if (!wsByTask.has(w.task_id)) wsByTask.set(w.task_id, []);
    wsByTask.get(w.task_id).push(w);
  }
  const childrenByParent = new Map();
  for (const t of tasks) {
    if (t.parent_task_id) {
      if (!childrenByParent.has(t.parent_task_id)) childrenByParent.set(t.parent_task_id, []);
      childrenByParent.get(t.parent_task_id).push(t);
    }
  }

  const wells = [];
  const seen = new Set();
  for (const t of tasks) {
    if (wells.length >= 16) break;
    if (t.parent_task_id && tasks.length > 6) continue;
    if (seen.has(t.id)) continue;
    seen.add(t.id);

    const children = childrenByParent.get(t.id) || [];
    const taskIds = [t.id, ...children.map((c) => c.id)];
    const decIds = [];
    const obsIds = [];
    for (const nb of (neighbors.get(t.id) || [])) {
      const k = knowledgeById.get(nb);
      if (k) {
        if (k.kind === 'decision') decIds.push(k.id);
        else if (k.kind === 'observation' || k.kind === 'knowledge') obsIds.push(k.id);
      }
    }
    const taskProofs = proofsByTarget.get(t.id) || [];
    let phase = t.verification_state || 'unverified';
    if (taskProofs.some((p) => p.status === 'failed')) phase = 'failed';
    else if (taskProofs.some((p) => p.status === 'stale')) phase = 'stale_proof';
    else if (phase !== 'verified' && (t.status === 'done' || t.status === 'closed')) phase = 'claimed_unverified';
    if (t.status === 'blocked' && phase === 'unverified') phase = 'failed';

    const taskWs = wsByTask.get(t.id) || [];
    let custody = 'unclaimed';
    if (t.lease_state === 'active') custody = 'active_lease';
    else if (t.lease_state === 'stale') custody = 'stale_lease';
    else if (taskWs.some((w) => w.status === 'active')) custody = 'active_lease';
    else if (taskWs.some((w) => w.status === 'retired')) custody = 'retired_custody';

    const activeAgents = taskWs.filter((w) => w.status === 'active' && w.owner).map((w) => w.owner);
    if (activeAgents.length === 0 && t.lease_state === 'active' && t.assigned_to) {
      activeAgents.push(t.assigned_to);
    }

    wells.push({
      id: t.id,
      kind: 'root_task',
      title: t.title,
      status: t.status,
      verification_phase: phase,
      custody_state: custody,
      task_ids: taskIds,
      decision_ids: decIds,
      observation_ids: obsIds,
      proof_ids: taskProofs.map((p) => p.id),
      active_agent_ids: activeAgents,
      workspace_ids: taskWs.map((w) => w.id),
      recorded_edge_count: (edgeCount.get(t.id) || 0) + (t.depends_on ? t.depends_on.length : 0) + (t.blocks ? t.blocks.length : 0),
      child_count: children.length,
      updated_at: t.updated_at || '',
    });
  }

  for (const k of knowledge) {
    if (wells.length >= 20) break;
    if (k.kind !== 'commitment' && k.kind !== 'obligation') continue;
    if (seen.has(k.id)) continue;
    seen.add(k.id);
    wells.push({
      id: k.id,
      kind: k.kind,
      title: k.title,
      status: k.status || 'active',
      verification_phase: (k.status === 'met' || k.status === 'verified') ? 'verified' : 'unverified',
      custody_state: 'unclaimed',
      task_ids: [],
      decision_ids: [],
      observation_ids: [],
      proof_ids: [],
      active_agent_ids: [],
      workspace_ids: [],
      recorded_edge_count: edgeCount.get(k.id) || 0,
      child_count: 0,
      updated_at: k.updated_at || '',
    });
  }

  const attention = [];
  for (const p of proofs) {
    if (p.status === 'failed') {
      attention.push({
        id: 'att:failed:' + p.id,
        category: 'failed_proof',
        severity: 'high',
        requires_human_action: true,
        autonomous_repair_possible: true,
        title: 'Failed verification proof: ' + (p.target_ref || p.id),
        explanation: p.summary || 'Verification proof recorded a failure.',
        outcome_id: p.target_ref || p.id,
        provenance_ids: [p.id, p.target_ref].filter(Boolean),
        recorded_at: p.recorded_at || generatedAt,
      });
    }
  }
  for (const t of tasks) {
    if (t.status === 'blocked') {
      attention.push({
        id: 'att:blocked:' + t.id,
        category: 'blocked_chain',
        severity: 'high',
        requires_human_action: true,
        autonomous_repair_possible: false,
        title: 'Blocked work item: ' + t.title,
        explanation: 'Task is blocked awaiting dependency resolution or operator decision.',
        outcome_id: t.id,
        provenance_ids: [t.id, ...(t.depends_on || [])],
        recorded_at: t.updated_at || generatedAt,
      });
    }
  }
  if ((summary.tasks_claimed_done || 0) > 0) {
    const sample = tasks.filter((t) => (t.status === 'done' || t.status === 'closed') && t.verification_state !== 'verified').slice(0, 8).map((t) => t.id);
    attention.push({
      id: 'att:claimed_unverified_gap',
      category: 'claimed_unverified_gap',
      severity: 'high',
      requires_human_action: true,
      autonomous_repair_possible: true,
      title: `${summary.tasks_claimed_done} completed tasks are claimed-only (unverified)`,
      explanation: 'Completed tasks without passing verification proof are never displayed as verified.',
      outcome_id: sample[0] || '',
      provenance_ids: sample,
      recorded_at: generatedAt,
    });
  }
  if ((summary.tasks_stale_leased || 0) > 0) {
    const sample = tasks.filter((t) => t.lease_state === 'stale').slice(0, 8).map((t) => t.id);
    attention.push({
      id: 'att:stale_leases',
      category: 'stale_lease',
      severity: 'medium',
      requires_human_action: false,
      autonomous_repair_possible: true,
      title: `${summary.tasks_stale_leased} open tasks hold expired leases`,
      explanation: 'Expired leases can be reclaimed autonomously without human escalation.',
      outcome_id: sample[0] || '',
      provenance_ids: sample,
      recorded_at: generatedAt,
    });
  }
  return { wells, attention };
}

function normalizeSnapshot(raw) {
  const src = (raw && typeof raw === 'object' && raw.source) ? raw.source : {};
  const tasks = Array.isArray(raw && raw.tasks) ? raw.tasks : [];
  const events = Array.isArray(raw && raw.events) ? raw.events : [];
  const agents = Array.isArray(raw && raw.agents) ? raw.agents : [];
  const workspaces = Array.isArray(raw && raw.workspaces) ? raw.workspaces : [];
  const proofs = Array.isArray(raw && raw.proofs) ? raw.proofs : [];
  const knowledge = Array.isArray(raw && raw.knowledge) ? raw.knowledge : [];
  const relations = Array.isArray(raw && raw.relations) ? raw.relations : [];
  const doneTasks = tasks.filter((t) => t.status === 'done' || t.status === 'closed');
  const rawSummary = (raw && typeof raw === 'object' && raw.summary) ? raw.summary : {};
  const summary = {
    tasks_total: rawSummary.tasks_total ?? tasks.length,
    tasks_open: rawSummary.tasks_open ?? tasks.filter((t) => t.status === 'open').length,
    tasks_in_progress: rawSummary.tasks_in_progress ?? tasks.filter((t) => t.status === 'in_progress').length,
    tasks_blocked: rawSummary.tasks_blocked ?? tasks.filter((t) => t.status === 'blocked').length,
    tasks_done: rawSummary.tasks_done ?? doneTasks.length,
    tasks_verified_done: rawSummary.tasks_verified_done ?? doneTasks.filter((t) => t.verification_state === 'verified').length,
    tasks_claimed_done: rawSummary.tasks_claimed_done ?? doneTasks.filter((t) => t.verification_state !== 'verified').length,
    tasks_active_leased: rawSummary.tasks_active_leased ?? tasks.filter((t) => t.lease_state === 'active').length,
    tasks_stale_leased: rawSummary.tasks_stale_leased ?? tasks.filter((t) => t.lease_state === 'stale').length,
    active_agents: rawSummary.active_agents ?? agents.filter((a) => a.status === 'active').length,
    active_workspaces: rawSummary.active_workspaces ?? workspaces.filter((w) => w.status === 'active').length,
    proof_count: rawSummary.proof_count ?? proofs.length,
    knowledge_count: rawSummary.knowledge_count ?? knowledge.length,
    event_count: rawSummary.event_count ?? events.length,
    milestones_count: rawSummary.milestones_count ?? events.filter((e) => !e.tier || e.tier === 'milestone').length,
    activity_buckets: Array.isArray(rawSummary.activity_buckets) ? rawSummary.activity_buckets : [],
  };
  const generatedAt = (raw && raw.generated_at) || new Date().toISOString();

  let windowBounds = raw && raw.window && typeof raw.window === 'object' ? raw.window : null;
  if (!windowBounds) {
    const seqs = events.map((e) => Number(e.seq || 0)).filter((n) => n > 0);
    windowBounds = {
      observed_events: events.length,
      total_events: Math.max(events.length, summary.event_count || 0),
      min_seq: seqs.length ? Math.min(...seqs) : 0,
      max_seq: seqs.length ? Math.max(...seqs) : 0,
      bounded: (summary.event_count || 0) > events.length,
    };
  }

  let gravityWells = Array.isArray(raw && raw.gravity_wells) ? raw.gravity_wells : null;
  let attention = Array.isArray(raw && raw.attention) ? raw.attention : null;
  if (gravityWells === null || attention === null) {
    const synth = synthesizeClientEvolution(tasks, knowledge, proofs, workspaces, relations, summary, generatedAt);
    if (gravityWells === null) gravityWells = synth.wells;
    if (attention === null) attention = synth.attention;
  }

  return {
    schema_version: (raw && raw.schema_version) || 'darkmatter.snapshot.v1',
    generated_at: generatedAt,
    source: {
      mode: src.mode || 'disconnected',
      repository: src.repository || 'unconnected',
      branch: src.branch || '',
      head_sha: src.head_sha || '',
      freshness: src.freshness || 'disconnected',
      watermark: src.watermark || '0',
      read_only: src.read_only !== false,
      notice: src.notice || '',
      viewer_role: src.viewer_role || '',
    },
    summary,
    window: windowBounds,
    tasks,
    events,
    agents,
    workspaces,
    proofs,
    knowledge,
    relations,
    gravity_wells: gravityWells,
    attention,
  };
}

function resolveInitialTheme(optTheme, win) {
  if (optTheme === 'light' || optTheme === 'dark') return optTheme;
  if (optTheme === 'auto' && win && typeof win.matchMedia === 'function') {
    try {
      return win.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    } catch (_) {
      return 'dark';
    }
  }
  return 'dark';
}

function formatFieldLabel(key) {
  return String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildRuntimeCapabilities(opts) {
  const o = opts || {};
  const isCloud = o.mode === 'cloud' || o.surface === 'cloud_hosted';
  const webglActive = Boolean(o.webglActive);
  const reentryStatus = o.reentryStatus === 'available' ? 'available' : 'unavailable';
  const govConsentStatus = o.governanceConsentAvailable ? 'available' : 'unavailable';

  if (isCloud) {
    return {
      contract_version: PRESENTATION_CONTRACT_VERSION,
      surface: 'cloud_hosted',
      capabilities: {
        gpu_3d_specimen: {
          status: webglActive ? 'available' : 'fallback_2d',
          label: webglActive ? 'Intrinsic Mineral Manifold (WebGL2)' : '2D Canvas Fallback',
          detail: webglActive
            ? 'WebGL2 GLSL ES 3.00 topology-driven Intrinsic Mineral Manifold with sculpted shells, braided silk conduits, and GPU ID picking.'
            : 'WebGL2 unavailable or 2D fallback selected; deterministic 2D Canvas renderer active.',
        },
        canonical_evidence_inspection: {
          status: 'available',
          label: 'Canonical Evidence Inspection',
          detail: 'Inspect authorized tasks, workspaces, proofs, knowledge, events, relations, and published structural manifold.',
        },
        temporal_exploration: {
          status: 'available',
          label: 'Temporal Exploration',
          detail: 'Stream-local event scrubber and Freeze/Live observation controls.',
        },
        supervisory_reentry: {
          status: reentryStatus,
          label: 'Supervisory Re-entry Delta',
          detail: reentryStatus === 'available'
            ? 'Authenticated supervisory re-entry observation active for this repository.'
            : 'Supervisory re-entry observation unavailable on this endpoint; incomplete observation explicitly disclosed.',
        },
        amnion_contextual_inspection: {
          status: 'available',
          label: 'Contextual Amnion Inspection (Q1-Q8)',
          detail: 'Anchored to the active SubjectRef and spatial context envelope for deterministic Q1-Q8 analysis and provenance.',
        },
        quantitative_metrics: {
          status: 'available',
          label: 'Quantitative Intelligence (16 Metrics & 4-Reality)',
          detail: 'Dual-stratum code_graph vs full_graph topological metrics, 6-state 4-Reality Discrepancy Tensor, and A/B structural differential.',
        },
        spatial_reasoning_algebra: {
          status: 'available',
          label: 'Composable Spatial Reasoning Algebra',
          detail: 'Bounded 7-atom, 6-operator spatial reasoning with deterministic SHA-256 expr_digest and zero-LLM Amnion readout.',
        },
        local_first_investigations: {
          status: 'available',
          label: 'Local-First Investigations (Export/Import)',
          detail: 'Session-scoped investigation replay with user-controlled JSON export/import and live Cloud seat re-verification on every reopen.',
        },
        architectural_governance_spacetime: {
          status: 'available',
          label: 'Architectural & Governance Spacetime',
          detail: 'Independent source commit and governance event stream axes with explicit unavailable-history disclosure when Cloud lacks shallow/deep history.',
        },
        amnion_governance_consent: {
          status: 'available' === govConsentStatus ? 'available' : 'unavailable',
          label: 'Cloud Governance Consent',
          detail: govConsentStatus === 'available'
            ? 'Pending governance consent decisions can be reviewed and decided from this authenticated session.'
            : 'No pending governance consent decisions currently exposed on this session.',
        },
        amnion_local_execution: {
          status: 'unavailable_in_hosted_cloud',
          label: 'Local Execution',
          detail: HOSTED_CAPABILITY_BOUNDARY,
        },
        local_filesystem_access: {
          status: 'unavailable_in_hosted_cloud',
          label: 'Local Filesystem & Symbol Extraction',
          detail: 'Decapod Cloud is source-free and read-only; raw git checkouts, source blobs, and symbol-level extraction are unavailable in hosted browser.',
        },
        provider_model_execution: {
          status: 'unavailable_in_hosted_cloud',
          label: 'Provider Model Execution',
          detail: 'Provider API keys and local model execution remain isolated outside hosted Cloud.',
        },
      },
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
  }

  const localAmnion = Boolean(o.amnionExecutionAvailable);
  return {
    contract_version: PRESENTATION_CONTRACT_VERSION,
    surface: 'desktop_local',
    capabilities: {
      gpu_3d_specimen: {
        status: webglActive ? 'available' : 'fallback_2d',
        label: webglActive ? 'GPU 3D Specimen (WebGL2)' : '2D Canvas Fallback',
        detail: webglActive ? 'WebGL2 GLSL ES 3.00 specimen active.' : 'Deterministic 2D Canvas renderer active.',
      },
      canonical_evidence_inspection: {
        status: 'available',
        label: 'Canonical Evidence Inspection',
        detail: 'Local canonical repository state and proof inspection.',
      },
      temporal_exploration: {
        status: 'available',
        label: 'Temporal Exploration',
        detail: 'Stream-local event scrubber and Freeze/Live observation controls.',
      },
      supervisory_reentry: {
        status: reentryStatus,
        label: 'Supervisory Re-entry Delta',
        detail: reentryStatus === 'available' ? 'Supervisory re-entry observation active.' : 'Supervisory re-entry observation unavailable.',
      },
      amnion_contextual_inspection: {
        status: 'available',
        label: 'Contextual Amnion Inspection',
        detail: 'Anchored to the selected SubjectRef.',
      },
      amnion_governance_consent: {
        status: govConsentStatus,
        label: 'Governance Consent',
        detail: govConsentStatus === 'available' ? 'Governance consent decisions available.' : 'No pending governance consent decisions.',
      },
      amnion_local_execution: {
        status: localAmnion ? 'available' : 'unavailable',
        label: 'Local Execution',
        detail: localAmnion ? 'Local workspace execution available.' : 'Local execution adapter not mounted.',
      },
      local_filesystem_access: {
        status: 'available',
        label: 'Local Filesystem Access',
        detail: 'Local repository filesystem accessible on this machine.',
      },
      provider_model_execution: {
        status: localAmnion ? 'available' : 'unavailable',
        label: 'Provider Model Execution',
        detail: localAmnion ? 'Local provider execution available.' : 'Provider execution not configured.',
      },
    },
  };
}

function createSubjectRef(scene, entity) {
  if (!entity || !entity.canonical_id) return null;
  const src = (scene && scene.source) || {};
  const rev = entity.revision || src.head_sha || src.watermark || 'observed';
  const coverage = entity.coverage || (scene && scene.coverage && scene.coverage.status) || 'observed';
  const freshness = entity.freshness || src.freshness || 'live';
  return {
    repo_scope: entity.repo_scope || src.repository || 'repository',
    tenant_scope: src.tenant_scope || (src.mode === 'cloud' ? 'decapod_cloud' : 'local'),
    entity_kind: entity.kind || 'entity',
    entity_id: entity.id || entity.canonical_id,
    canonical_id: entity.canonical_id,
    revision: String(rev),
    authority_class: entity.authority_class || 'service_metadata',
    coverage: String(coverage),
    freshness: String(freshness),
    provenance: entity.provenance || { carrier: src.mode === 'cloud' ? 'cloud_snapshot' : 'local_snapshot', source_location: src.repository || '' },
    selection_only: true,
  };
}

function classifyProofApplicability(entity, headSha) {
  if (!entity) return 'not_applicable';
  const auth = entity.authority_class || '';
  if (auth === 'advisory_knowledge' || auth === 'service_metadata' || auth === 'derived_cache') {
    return 'advisory_non_binding';
  }
  const st = String(entity.status || '').toLowerCase();
  const ver = String(entity.verification_state || '').toLowerCase();
  const cand = String(entity.candidate_sha || '');
  if (ver === 'verified' || st === 'verified' || st === 'passed' || st === 'verified_done') {
    if (cand && headSha && !String(headSha).startsWith(cand.slice(0, 7)) && !cand.startsWith(String(headSha).slice(0, 7))) {
      return 'stale_or_superseded';
    }
    return 'candidate_bound_verified';
  }
  if (ver === 'stale' || st === 'stale' || st === 'expired' || st === 'superseded' || st === 'failed' || st === 'contradictory') {
    return 'stale_or_superseded';
  }
  if (entity.kind === 'task' || entity.kind === 'workspace' || entity.kind === 'proof' || entity.kind === 'governance_decision') {
    return 'unverified_operational';
  }
  return 'not_applicable';
}


// ============================================================================
// Darkmatter v4.3.0 Deterministic Topology-Driven Multiscale 3D Layout Engine
// ============================================================================
// Deterministic Topology-Driven Multiscale 3D Specimen Layout Engine .
// Pure ES module, zero external dependencies.
// Derives 100% of 3D specimen form from observed typed connectivity and explicit
// containment, NEVER from hardcoded schema rings, selection, hover, or status markers.

const TOPOLOGY_LAYOUT_VERSION = 'darkmatter.topology-layout.v1';

const EDGE_BASIS_WEIGHTS = Object.freeze({
  explicit_fk: 3.0,
  witnessed_effect: 3.0,
  validated_ref: 2.5,
  recorded_assertion: 1.4,
  inferred_ref: 0.7,
  potential_consequence: 0.4,
});

function cmpAscii(a, b) {
  const sa = String(a ?? '');
  const sb = String(b ?? '');
  return sa < sb ? -1 : (sa > sb ? 1 : 0);
}

function fnv1a32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hashUnit(str) {
  return fnv1a32(str) / 4294967295;
}

function hashUnitSphere(key) {
  const u = hashUnit(key + ':u') * 2 - 1;
  const theta = hashUnit(key + ':t') * Math.PI * 2;
  const r = Math.sqrt(Math.max(0, 1 - u * u));
  return [r * Math.cos(theta), u, r * Math.sin(theta)];
}

function vecAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vecSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vecScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vecDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vecCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function vecLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vecNorm(a, fallback = [0, 1, 0]) {
  const l = Math.hypot(a[0], a[1], a[2]);
  if (l < 1e-9) return [...fallback];
  return [a[0] / l, a[1] / l, a[2] / l];
}

function edgeWeight(basis) {
  return EDGE_BASIS_WEIGHTS[basis] ?? 0.7;
}

function aggregateCoverage(entities) {
  if (!entities || entities.length === 0) return 'missing';
  let hasDenied = false;
  let hasTruncated = false;
  let hasPartial = false;
  let hasMissing = false;
  for (const e of entities) {
    const cov = String(e.coverage || 'observed').toLowerCase();
    if (cov === 'denied') hasDenied = true;
    else if (cov === 'truncated') hasTruncated = true;
    else if (cov === 'partial' || cov === 'stale') hasPartial = true;
    else if (cov === 'missing' || cov === 'excluded') hasMissing = true;
  }
  if (hasDenied) return 'partial';
  if (hasTruncated) return 'truncated';
  if (hasPartial) return 'partial';
  if (hasMissing) return 'missing';
  return 'observed';
}

function cleanLabelText(str, maxLen = 28) {
  const s = String(str || '').replace(/\s+/g, ' ').trim();
  if (!s) return 'Region';
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 1) + '…';
}

function extractPathPrefix(loc) {
  const s = String(loc || '').trim().replace(/^\/+|\/+$/g, '');
  if (!s || !s.includes('/')) return '';
  const parts = s.split('/').filter(Boolean);
  if (parts.length >= 2) {
    if (parts[0] === '.decapod') return 'Living Specs';
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0] || '';
}

function deriveHonestLabel(memberIds, entityById, degreeMap, groupingBasis, subComponentCount = 1) {
  if (groupingBasis === 'unlinked_observations') {
    return 'Unlinked Observations';
  }
  const members = memberIds.map((id) => entityById.get(id)).filter(Boolean);
  if (members.length === 0) return 'Empty Territory';

  // If this region aggregates multiple small disconnected components, label honestly from dominant kinds
  if (groupingBasis === 'disconnected_component' && subComponentCount > 1) {
    const kindCounts = new Map();
    for (const m of members) {
      const k = m.key?.kind || 'record';
      kindCounts.set(k, (kindCounts.get(k) || 0) + 1);
    }
    const topKind = Array.from(kindCounts.entries()).sort((a, b) => (b[1] - a[1]) || cmpAscii(a[0], b[0]))[0]?.[0] || 'record';
    if (topKind === 'federation_node') return 'Federation Islands';
    if (topKind === 'task' || topKind === 'authoring_binding' || topKind === 'task_verification') {
      return 'Task & Custody';
    }
    return 'Detached Clusters';
  }

  // Prefer highest-degree source_component or living_spec hub if present
  const sortedByDeg = [...members].sort((a, b) => {
    const da = degreeMap.get(a.canonical_id) || 0;
    const db = degreeMap.get(b.canonical_id) || 0;
    const kindBoost = (ent) => {
      const k = ent.key?.kind || '';
      if (k === 'source_component') return 3.0;
      if (k === 'living_spec') return 2.2;
      if (k === 'agent') return 1.8;
      if (k === 'obligation' || k === 'decision') return 1.5;
      return 1.0;
    };
    const sa = (da + 0.5) * kindBoost(a);
    const sb = (db + 0.5) * kindBoost(b);
    if (Math.abs(sb - sa) > 1e-6) return sb - sa;
    return cmpAscii(a.canonical_id, b.canonical_id);
  });

  // Check if members share a strong source path prefix
  const prefixCounts = new Map();
  for (const m of members) {
    if (m.key?.kind === 'source_component') {
      const p = extractPathPrefix(m.label || m.provenance?.source_location);
      if (p) prefixCounts.set(p, (prefixCounts.get(p) || 0) + 1);
    }
  }
  const topPrefix = Array.from(prefixCounts.entries()).sort((a, b) => (b[1] - a[1]) || cmpAscii(a[0], b[0]))[0];
  const hub = sortedByDeg[0];
  if (hub && hub.key?.kind === 'source_component' && hub.label) {
    return cleanLabelText(hub.label, 26);
  }
  if (topPrefix && topPrefix[1] >= 2) {
    return cleanLabelText(topPrefix[0], 26);
  }
  if (hub && hub.key?.kind === 'agent' && hub.label) {
    return cleanLabelText(hub.label, 24);
  }
  if (hub && hub.label) {
    return cleanLabelText(hub.label, 26);
  }
  return cleanLabelText(hub?.key?.id || members[0].canonical_id, 24);
}

// ============================================================================
// Exact Iterative Tarjan Strongly Connected Components (Cycles)
// ============================================================================

function computeTarjanSCCs(sortedIds, outAdj) {
  let index = 0;
  const indices = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const stack = [];
  const sccs = [];

  for (const root of sortedIds) {
    if (indices.has(root)) continue;
    const callStack = [{ v: root, edgeIdx: 0 }];
    indices.set(root, index);
    lowlink.set(root, index);
    index++;
    stack.push(root);
    onStack.add(root);

    while (callStack.length > 0) {
      const frame = callStack[callStack.length - 1];
      const v = frame.v;
      const neighbors = outAdj.get(v) || [];
      if (frame.edgeIdx < neighbors.length) {
        const w = neighbors[frame.edgeIdx++];
        if (!indices.has(w)) {
          indices.set(w, index);
          lowlink.set(w, index);
          index++;
          stack.push(w);
          onStack.add(w);
          callStack.push({ v: w, edgeIdx: 0 });
        } else if (onStack.has(w)) {
          lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
        }
      } else {
        callStack.pop();
        if (callStack.length > 0) {
          const parent = callStack[callStack.length - 1].v;
          lowlink.set(parent, Math.min(lowlink.get(parent), lowlink.get(v)));
        }
        if (lowlink.get(v) === indices.get(v)) {
          const comp = [];
          while (true) {
            const w = stack.pop();
            onStack.delete(w);
            comp.push(w);
            if (w === v) break;
          }
          comp.sort(cmpAscii);
          const hasSelfLoop = comp.length === 1 && (outAdj.get(comp[0]) || []).includes(comp[0]);
          if (comp.length >= 2 || hasSelfLoop) {
            sccs.push({
              id: `scc:${comp[0]}`,
              members: comp,
            });
          }
        }
      }
    }
  }
  sccs.sort((a, b) => (b.members.length - a.members.length) || cmpAscii(a.id, b.id));
  return sccs;
}

// ============================================================================
// Deterministic Weighted Modularity Community Partitioning (Louvain-like)
// ============================================================================

function partitionWeightedCommunities(compIds, weightedAdj, targetMin = 2, targetMax = 7) {
  const n = compIds.length;
  if (n < 12) return [compIds];

  // Compute total undirected edge weight 2m
  const nodeStrength = new Map();
  let twoM = 0;
  for (const id of compIds) {
    let s = 0;
    const nbrs = weightedAdj.get(id) || [];
    for (const nb of nbrs) s += nb.w;
    nodeStrength.set(id, s);
    twoM += s;
  }
  if (twoM <= 1e-9) return [compIds];

  // Deterministic initial community: every node starts in its own community keyed by canonical_id
  const commOf = new Map();
  const commTot = new Map();
  for (const id of compIds) {
    commOf.set(id, id);
    commTot.set(id, nodeStrength.get(id) || 0);
  }

  // Resolution parameter tuned to yield 3..6 clean architectural regions on real 50..120 node cores
  const gamma = n > 60 ? 1.15 : 1.05;

  for (let pass = 0; pass < 14; pass++) {
    let moved = 0;
    for (const u of compIds) {
      const ki = nodeStrength.get(u) || 0;
      if (ki <= 0) continue;
      const curComm = commOf.get(u);
      commTot.set(curComm, (commTot.get(curComm) || 0) - ki);

      const weightToComm = new Map();
      for (const nb of weightedAdj.get(u) || []) {
        if (nb.to === u) continue;
        const c = commOf.get(nb.to);
        weightToComm.set(c, (weightToComm.get(c) || 0) + nb.w);
      }

      let bestComm = curComm;
      let bestGain = (weightToComm.get(curComm) || 0) - gamma * ((commTot.get(curComm) || 0) * ki) / twoM;

      const candidates = Array.from(weightToComm.keys()).sort(cmpAscii);
      for (const cand of candidates) {
        const kiIn = weightToComm.get(cand) || 0;
        const sigmaTot = commTot.get(cand) || 0;
        const gain = kiIn - gamma * (sigmaTot * ki) / twoM;
        if (gain > bestGain + 1e-9 || (Math.abs(gain - bestGain) <= 1e-9 && cmpAscii(cand, bestComm) < 0)) {
          bestGain = gain;
          bestComm = cand;
        }
      }

      commOf.set(u, bestComm);
      commTot.set(bestComm, (commTot.get(bestComm) || 0) + ki);
      if (bestComm !== curComm) moved++;
    }
    if (moved === 0) break;
  }

  // Gather communities
  const buckets = new Map();
  for (const id of compIds) {
    const c = commOf.get(id);
    if (!buckets.has(c)) buckets.set(c, []);
    buckets.get(c).push(id);
  }
  let groups = Array.from(buckets.values()).map((g) => g.sort(cmpAscii));

  // Merge tiny fragments (< 4 nodes) or excess communities (> targetMax) into strongest-connected neighbor
  const findGroupIdx = (id) => groups.findIndex((g) => g.includes(id));
  while (groups.length > targetMin) {
    groups.sort((a, b) => (b.length - a.length) || cmpAscii(a[0], b[0]));
    const smallestIdx = groups.length - 1;
    const smallest = groups[smallestIdx];
    if (smallest.length >= 5 && groups.length <= targetMax) break;

    let bestTarget = -1;
    let bestWeight = -1;
    const smallSet = new Set(smallest);
    for (let gi = 0; gi < groups.length - 1; gi++) {
      const targetSet = new Set(groups[gi]);
      let wSum = 0;
      for (const u of smallSet) {
        for (const nb of weightedAdj.get(u) || []) {
          if (targetSet.has(nb.to)) wSum += nb.w;
        }
      }
      if (wSum > bestWeight + 1e-9 || (Math.abs(wSum - bestWeight) <= 1e-9 && bestTarget >= 0 && groups[gi].length < groups[bestTarget].length)) {
        bestWeight = wSum;
        bestTarget = gi;
      }
    }
    if (bestTarget < 0) break;
    groups[bestTarget] = [...groups[bestTarget], ...smallest].sort(cmpAscii);
    groups.splice(smallestIdx, 1);
  }
  void findGroupIdx;

  // If modularity left everything in 1 giant community (> 28 nodes), perform 1 deterministic Fiedler spectral bisection
  if (groups.length === 1 && n >= 24) {
    const bisected = spectralBisectComponent(compIds, weightedAdj);
    if (bisected.length === 2 && bisected[0].length >= 5 && bisected[1].length >= 5) {
      groups = bisected;
    }
  }

  groups.sort((a, b) => (b.length - a.length) || cmpAscii(a[0], b[0]));
  return groups;
}

function spectralBisectComponent(compIds, weightedAdj) {
  const n = compIds.length;
  const idxMap = new Map(compIds.map((id, i) => [id, i]));
  const deg = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (const nb of weightedAdj.get(compIds[i]) || []) {
      if (idxMap.has(nb.to) && nb.to !== compIds[i]) s += nb.w;
    }
    deg[i] = Math.max(1e-6, s);
  }
  // Power iteration for 2nd eigenvector of normalized adjacency (orthogonal to sqrt(deg))
  const v0 = new Float64Array(n);
  let n0 = 0;
  for (let i = 0; i < n; i++) { v0[i] = Math.sqrt(deg[i]); n0 += v0[i] * v0[i]; }
  n0 = Math.sqrt(n0) || 1;
  for (let i = 0; i < n; i++) v0[i] /= n0;

  let v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = hashUnit(compIds[i] + ':fiedler') - 0.5;
  for (let iter = 0; iter < 30; iter++) {
    // Project out v0
    let dot = 0;
    for (let i = 0; i < n; i++) dot += v[i] * v0[i];
    for (let i = 0; i < n; i++) v[i] -= dot * v0[i];

    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0.5 * v[i];
      const invSqrtDi = 1 / Math.sqrt(deg[i]);
      for (const nb of weightedAdj.get(compIds[i]) || []) {
        const j = idxMap.get(nb.to);
        if (j === undefined || j === i) continue;
        acc += 0.5 * nb.w * invSqrtDi / Math.sqrt(deg[j]) * v[j];
      }
      next[i] = acc;
    }
    let norm = 0;
    for (let i = 0; i < n; i++) norm += next[i] * next[i];
    norm = Math.sqrt(norm) || 1;
    for (let i = 0; i < n; i++) v[i] = next[i] / norm;
  }

  // Sign-canonicalize by lowest canonical_id
  if (v[0] < 0) {
    for (let i = 0; i < n; i++) v[i] = -v[i];
  }
  const order = compIds.map((id, i) => ({ id, val: v[i] })).sort((a, b) => (a.val - b.val) || cmpAscii(a.id, b.id));
  const split = Math.floor(n / 2);
  return [
    order.slice(0, split).map((o) => o.id).sort(cmpAscii),
    order.slice(split).map((o) => o.id).sort(cmpAscii),
  ];
}

// ============================================================================
// 3D Covariance PCA (Principal Axes + Bounding Ellipsoid Radii)
// ============================================================================

function compute3DCovarianceAxes(points, minRadius = 0.35) {
  if (!points || points.length === 0) {
    return {
      centroid: [0, 0, 0],
      axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      radii: [minRadius, minRadius, minRadius],
    };
  }

  let cx = 0, cy = 0, cz = 0;
  for (const p of points) { cx += p[0]; cy += p[1]; cz += p[2]; }
  const n = points.length;
  cx /= n; cy /= n; cz /= n;

  // 3x3 symmetric covariance matrix
  let c00 = 0, c01 = 0, c02 = 0, c11 = 0, c12 = 0, c22 = 0;
  for (const p of points) {
    const dx = p[0] - cx, dy = p[1] - cy, dz = p[2] - cz;
    c00 += dx * dx; c01 += dx * dy; c02 += dx * dz;
    c11 += dy * dy; c12 += dy * dz; c22 += dz * dz;
  }
  const invN = 1 / Math.max(1, n);
  c00 *= invN; c01 *= invN; c02 *= invN;
  c11 *= invN; c12 *= invN; c22 *= invN;

  const matMul = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[1] * v[0] + m[3] * v[1] + m[4] * v[2],
    m[2] * v[0] + m[4] * v[1] + m[5] * v[2],
  ];

  // Deterministic power iteration with Hotelling deflation for top 2 eigenvectors
  const M1 = [c00 + 1e-5, c01, c02, c11 + 2e-5, c12, c22 + 3e-5];
  let e0 = vecNorm([1.0, 0.37, 0.19]);
  for (let k = 0; k < 24; k++) e0 = vecNorm(matMul(M1, e0), [1, 0, 0]);
  const lam0 = Math.max(0, vecDot(e0, matMul(M1, e0)));

  const M2 = [
    M1[0] - lam0 * e0[0] * e0[0],
    M1[1] - lam0 * e0[0] * e0[1],
    M1[2] - lam0 * e0[0] * e0[2],
    M1[3] - lam0 * e0[1] * e0[1],
    M1[4] - lam0 * e0[1] * e0[2],
    M1[5] - lam0 * e0[2] * e0[2],
  ];
  let e1 = vecNorm(Math.abs(e0[1]) < 0.8 ? vecCross(e0, [0, 1, 0]) : vecCross(e0, [1, 0, 0]));
  for (let k = 0; k < 24; k++) {
    let nxt = matMul(M2, e1);
    const d = vecDot(nxt, e0);
    nxt = vecSub(nxt, vecScale(e0, d));
    e1 = vecNorm(nxt, e1);
  }
  const e2 = vecNorm(vecCross(e0, e1), [0, 0, 1]);

  // Compute actual max extent along each principal axis (plus gentle organic skin padding)
  let r0 = 0, r1 = 0, r2 = 0;
  for (const p of points) {
    const d = [p[0] - cx, p[1] - cy, p[2] - cz];
    r0 = Math.max(r0, Math.abs(vecDot(d, e0)));
    r1 = Math.max(r1, Math.abs(vecDot(d, e1)));
    r2 = Math.max(r2, Math.abs(vecDot(d, e2)));
  }

  return {
    centroid: [cx, cy, cz],
    axes: [e0, e1, e2],
    radii: [
      Math.max(minRadius, r0 * 1.10 + 0.14),
      Math.max(minRadius * 0.82, r1 * 1.10 + 0.12),
      Math.max(minRadius * 0.82, r2 * 1.10 + 0.12),
    ],
  };
}

// ============================================================================
// Deterministic Bounded 3D Stress-Majorization (Kamada-Kawai / SMACOF)
// ============================================================================

function computeShortestPathMatrix(ids, adjMap) {
  const n = ids.length;
  const idxOf = new Map(ids.map((id, i) => [id, i]));
  const dist = new Float32Array(n * n);
  dist.fill(n + 2);

  const queue = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    dist[s * n + s] = 0;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    while (head < tail) {
      const u = queue[head++];
      const du = dist[s * n + u];
      for (const nb of adjMap.get(ids[u]) || []) {
        const v = idxOf.get(nb.to);
        if (v === undefined) continue;
        if (dist[s * n + v] > du + 1) {
          dist[s * n + v] = du + 1;
          queue[tail++] = v;
        }
      }
    }
  }
  return dist;
}

function layoutSubgraphStress3D(ids, adjMap, directedFlow, sccByNode, targetRadius, regionAnchorSeed) {
  const n = ids.length;
  const pos = new Map();
  if (n === 0) return pos;
  if (n === 1) {
    pos.set(ids[0], [0, 0, 0]);
    return pos;
  }

  // Group SCC members for sculptural tilted 3D ring formation
  const sccGroups = new Map();
  for (const id of ids) {
    const scc = sccByNode.get(id);
    if (scc && scc.members.length >= 2) {
      if (!sccGroups.has(scc.id)) sccGroups.set(scc.id, []);
      sccGroups.get(scc.id).push(id);
    }
  }

  // Pure single-cycle subgraph (every node belongs to the same SCC >= 3)
  if (sccGroups.size === 1) {
    const [sccId, members] = Array.from(sccGroups.entries())[0];
    if (members.length === n) {
      const r = Math.max(0.45, targetRadius * 0.72);
      const tiltX = 0.42 + (hashUnit(sccId + ':tx') - 0.5) * 0.28;
      const tiltZ = -0.26 + (hashUnit(sccId + ':tz') - 0.5) * 0.24;
      const ctX = Math.cos(tiltX), stX = Math.sin(tiltX);
      const ctZ = Math.cos(tiltZ), stZ = Math.sin(tiltZ);
      members.forEach((id, k) => {
        const ang = (k / n) * Math.PI * 2;
        const x0 = Math.cos(ang) * r;
        const z0 = Math.sin(ang) * r;
        const y1 = -z0 * stX;
        const z1 = z0 * ctX;
        const x2 = x0 * ctZ - y1 * stZ;
        const y2 = x0 * stZ + y1 * ctZ;
        pos.set(id, [x2, y2, z1]);
      });
      return pos;
    }
  }

  // Deterministic anchor-seeded initial 3D coordinates biased gently by directed topological flow
  const coords = new Array(n);
  const degreeLocal = new Float64Array(n);
  const idSet = new Set(ids);
  for (let i = 0; i < n; i++) {
    let d = 0;
    for (const nb of adjMap.get(ids[i]) || []) {
      if (idSet.has(nb.to) && nb.to !== ids[i]) d += nb.w;
    }
    degreeLocal[i] = d;
    const sp = hashUnitSphere(ids[i] + ':init:' + regionAnchorSeed);
    const flow = directedFlow.get(ids[i]) || 0;
    const rInit = d > 0 ? (0.45 + 0.55 / Math.sqrt(1 + d * 0.3)) : 0.85;
    coords[i] = [
      sp[0] * rInit * 0.8 + flow * 0.55,
      sp[1] * rInit * 0.65 + flow * 0.28,
      sp[2] * rInit * 0.8,
    ];
  }

  // Exact graph shortest-path 3D stress majorization for <= 140 nodes (fast & topology-faithful!)
  if (n <= 140) {
    const spDist = computeShortestPathMatrix(ids, adjMap);
    let maxFiniteD = 1;
    for (let i = 0; i < n * n; i++) {
      if (spDist[i] < n && spDist[i] > maxFiniteD) maxFiniteD = spDist[i];
    }
    const disconnectedDist = Math.min(maxFiniteD + 1.4, 4.5);
    const idealStep = targetRadius / Math.max(1.2, Math.min(maxFiniteD * 0.55, 3.2));

    const iterations = n <= 36 ? 44 : 26;
    for (let iter = 0; iter < iterations; iter++) {
      const next = new Array(n);
      for (let i = 0; i < n; i++) {
        let sx = 0, sy = 0, sz = 0, wSum = 0;
        const pi = coords[i];
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const dGraph = spDist[i * n + j] < n ? spDist[i * n + j] : disconnectedDist;
          const dIdeal = dGraph * idealStep;
          const wij = 1.0 / (dIdeal * dIdeal + 0.04);
          const pj = coords[j];
          const dx = pi[0] - pj[0];
          const dy = pi[1] - pj[1];
          const dz = pi[2] - pj[2];
          const cur = Math.hypot(dx, dy, dz);
          if (cur > 1e-6) {
            const scale = dIdeal / cur;
            sx += wij * (pj[0] + dx * scale);
            sy += wij * (pj[1] + dy * scale);
            sz += wij * (pj[2] + dz * scale);
          } else {
            const eps = hashUnitSphere(ids[i] + ':' + ids[j]);
            sx += wij * (pj[0] + eps[0] * dIdeal);
            sy += wij * (pj[1] + eps[1] * dIdeal);
            sz += wij * (pj[2] + eps[2] * dIdeal);
          }
          wSum += wij;
        }
        // Subtle directed topological flow alignment along X-Y diagonal (never schema stratum!)
        const flow = directedFlow.get(ids[i]) || 0;
        const flowPull = 0.08 * wSum;
        sx += flowPull * (flow * targetRadius * 0.68);
        sy += flowPull * (flow * targetRadius * 0.24);
        wSum += flowPull;

        if (wSum > 0) {
          next[i] = [sx / wSum, sy / wSum, sz / wSum];
        } else {
          next[i] = pi;
        }
      }
      for (let i = 0; i < n; i++) coords[i] = next[i];
    }
  } else {
    // Fast bounded spring-repulsion for very large subgraphs (>140 nodes)
    const idxOf = new Map(ids.map((id, i) => [id, i]));
    for (let iter = 0; iter < 24; iter++) {
      const forces = Array.from({ length: n }, () => [0, 0, 0]);
      const step = 0.22 * (1 - iter / 30);
      for (let i = 0; i < n; i++) {
        for (const nb of adjMap.get(ids[i]) || []) {
          const j = idxOf.get(nb.to);
          if (j === undefined || j <= i) continue;
          const d = vecSub(coords[j], coords[i]);
          const dist = Math.max(0.05, vecLen(d));
          const ideal = 0.34;
          const f = (dist - ideal) * 0.22 * Math.min(2.5, nb.w);
          const dir = vecScale(d, f / dist);
          forces[i][0] += dir[0]; forces[i][1] += dir[1]; forces[i][2] += dir[2];
          forces[j][0] -= dir[0]; forces[j][1] -= dir[1]; forces[j][2] -= dir[2];
        }
      }
      for (let i = 0; i < n; i++) {
        coords[i][0] += forces[i][0] * step;
        coords[i][1] += forces[i][1] * step;
        coords[i][2] += forces[i][2] * step;
      }
    }
  }

  // Sculpt any internal SCC cycles (>= 3 nodes) into unmistakable tilted 3D rings around their centroid
  const idxOf = new Map(ids.map((id, i) => [id, i]));
  for (const [sccId, members] of sccGroups.entries()) {
    if (members.length < 3) continue;
    let mx = 0, my = 0, mz = 0;
    for (const id of members) {
      const p = coords[idxOf.get(id)];
      mx += p[0]; my += p[1]; mz += p[2];
    }
    mx /= members.length; my /= members.length; mz /= members.length;
    const ringR = Math.min(targetRadius * 0.52, Math.max(0.24, 0.14 * Math.sqrt(members.length)));
    const tilt = 0.48 + (hashUnit(sccId + ':tilt') - 0.5) * 0.3;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    members.forEach((id, k) => {
      const ang = (k / members.length) * Math.PI * 2;
      const rx = Math.cos(ang) * ringR;
      const rz = Math.sin(ang) * ringR;
      const cur = coords[idxOf.get(id)];
      const target = [mx + rx, my + rz * st, mz + rz * ct];
      coords[idxOf.get(id)] = [
        cur[0] * 0.22 + target[0] * 0.78,
        cur[1] * 0.22 + target[1] * 0.78,
        cur[2] * 0.22 + target[2] * 0.78,
      ];
    });
  }

  // Center and gently fit inside targetRadius while preserving true aspect ratio (chains stay elongated!)
  let cx = 0, cy = 0, cz = 0;
  for (const p of coords) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= n; cy /= n; cz /= n;
  let maxR = 0.001;
  for (const p of coords) {
    p[0] -= cx; p[1] -= cy; p[2] -= cz;
    const r = Math.hypot(p[0], p[1], p[2]);
    if (r > maxR) maxR = r;
  }
  const fitScale = maxR > targetRadius ? (targetRadius / maxR) : Math.min(1.35, targetRadius / Math.max(0.35, maxR));
  for (let i = 0; i < n; i++) {
    pos.set(ids[i], [
      coords[i][0] * fitScale,
      coords[i][1] * fitScale,
      coords[i][2] * fitScale,
    ]);
  }
  return pos;
}

// ============================================================================
// Main Entrypoint: computeTopologyLayout(scene)
// ============================================================================

function computeTopologyLayout(scene) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawEntities = Array.isArray(scene?.entities) ? scene.entities : [];
  const rawEdges = Array.isArray(scene?.edges) ? scene.edges : [];

  // 1. Strict Canonicalization (order-independent, zero non-topological inputs)
  const entityMap = new Map();
  for (const e of rawEntities) {
    if (!e || !e.canonical_id) continue;
    if (!entityMap.has(e.canonical_id)) entityMap.set(e.canonical_id, e);
  }
  const sortedIds = Array.from(entityMap.keys()).sort(cmpAscii);
  const sortedEntities = sortedIds.map((id) => entityMap.get(id));

  const canonicalEdges = rawEdges
    .filter((ed) => ed && ed.from_canonical_id && ed.to_canonical_id)
    .map((ed) => ({
      edge_id: String(ed.edge_id || ''),
      from_canonical_id: String(ed.from_canonical_id),
      to_canonical_id: String(ed.to_canonical_id),
      edge_kind: String(ed.edge_kind || 'relation'),
      basis: String(ed.basis || 'inferred_ref'),
      in_cycle: Boolean(ed.in_cycle),
      raw: ed,
    }))
    .sort((a, b) =>
      cmpAscii(a.from_canonical_id, b.from_canonical_id)
      || cmpAscii(a.to_canonical_id, b.to_canonical_id)
      || cmpAscii(a.edge_kind, b.edge_kind)
      || cmpAscii(a.basis, b.basis)
      || cmpAscii(a.edge_id, b.edge_id)
    );

  const resolvedEdges = [];
  const unresolvedEdges = [];
  const outAdj = new Map(sortedIds.map((id) => [id, []]));
  const inAdj = new Map(sortedIds.map((id) => [id, []]));
  const weightedAdj = new Map(sortedIds.map((id) => [id, []]));
  const degreeMap = new Map(sortedIds.map((id) => [id, 0]));
  const selfLoopSet = new Set();

  for (const ed of canonicalEdges) {
    const hasFrom = entityMap.has(ed.from_canonical_id);
    const hasTo = entityMap.has(ed.to_canonical_id);
    if (!hasFrom || !hasTo) {
      unresolvedEdges.push(ed.raw);
      continue;
    }
    resolvedEdges.push(ed);
    outAdj.get(ed.from_canonical_id).push(ed.to_canonical_id);
    inAdj.get(ed.to_canonical_id).push(ed.from_canonical_id);
    if (ed.from_canonical_id === ed.to_canonical_id) {
      selfLoopSet.add(ed.from_canonical_id);
    } else {
      const w = edgeWeight(ed.basis);
      weightedAdj.get(ed.from_canonical_id).push({ to: ed.to_canonical_id, w, basis: ed.basis });
      weightedAdj.get(ed.to_canonical_id).push({ to: ed.from_canonical_id, w, basis: ed.basis });
    }
    degreeMap.set(ed.from_canonical_id, (degreeMap.get(ed.from_canonical_id) || 0) + 1);
    degreeMap.set(ed.to_canonical_id, (degreeMap.get(ed.to_canonical_id) || 0) + 1);
  }

  // Deterministic sorted adjacency lists
  for (const id of sortedIds) {
    outAdj.get(id).sort(cmpAscii);
    inAdj.get(id).sort(cmpAscii);
    weightedAdj.get(id).sort((a, b) => cmpAscii(a.to, b.to) || (b.w - a.w));
  }

  if (sortedIds.length === 0) {
      return {
        version: TOPOLOGY_LAYOUT_VERSION,
        positions: new Map(),
        nodes: [],
        regions: [],
        neighborhoods: [],
        sccs: [],
        macroBundles: [],
        mesoBundles: [],
        resolvedEdges: [],
        unresolvedEdges,
        componentCount: 0,
        connectedComponentCount: 0,
        unlinkedCount: 0,
        bounds: { center: [0, 0, 0], radius: 3.0, connectedRadius: 2.5 },
        layoutMs: 0,
      };
  }

  // 2. Exact Connected Components (Undirected BFS)
  const visited = new Set();
  const components = [];
  for (const id of sortedIds) {
    if (visited.has(id)) continue;
    const members = [];
    const queue = [id];
    visited.add(id);
    while (queue.length > 0) {
      const u = queue.shift();
      members.push(u);
      for (const nb of weightedAdj.get(u) || []) {
        if (!visited.has(nb.to)) {
          visited.add(nb.to);
          queue.push(nb.to);
        }
      }
    }
    members.sort(cmpAscii);
    const hasLink = members.length >= 2 || selfLoopSet.has(members[0]);
    components.push({
      id: `comp:${members[0]}`,
      members,
      isUnlinked: !hasLink,
    });
  }
  components.sort((a, b) => (b.members.length - a.members.length) || cmpAscii(a.id, b.id));

  // 3. Exact Tarjan Strongly Connected Components (Directed Cycles)
  const sccs = computeTarjanSCCs(sortedIds, outAdj);
  const sccByNode = new Map();
  for (const scc of sccs) {
    for (const id of scc.members) sccByNode.set(id, scc);
  }

  // 4. Directed Topological Flow (upstream drivers -> downstream consumers, purely from edges)
  const directedFlow = new Map();
  for (const id of sortedIds) {
    const od = (outAdj.get(id) || []).length;
    const ind = (inAdj.get(id) || []).length;
    directedFlow.set(id, (od - ind) / (od + ind + 1));
  }
  for (let pass = 0; pass < 3; pass++) {
    const nextFlow = new Map();
    for (const id of sortedIds) {
      const base = directedFlow.get(id) || 0;
      let acc = base * 0.55;
      let cnt = 0.55;
      for (const u of inAdj.get(id) || []) { acc += ((directedFlow.get(u) || 0) - 0.18) * 0.22; cnt += 0.22; }
      for (const v of outAdj.get(id) || []) { acc += ((directedFlow.get(v) || 0) + 0.18) * 0.22; cnt += 0.22; }
      nextFlow.set(id, Math.max(-1, Math.min(1, acc / cnt)));
    }
    for (const [k, v] of nextFlow.entries()) directedFlow.set(k, v);
  }

  // 5. Form Honest Macro Regions (Modularity Communities + Disconnected Islands + Unlinked Constellation)
  const unlinkedIds = [];
  const connectedComps = [];
  for (const c of components) {
    if (c.isUnlinked) unlinkedIds.push(c.members[0]);
    else connectedComps.push(c);
  }

  const rawRegions = [];

  // Partition large connected components (>= 14 nodes) via weighted modularity
  const smallComps = [];
  let directIslandCount = 0;
  for (const comp of connectedComps) {
    if (comp.members.length >= 14) {
      const comms = partitionWeightedCommunities(comp.members, weightedAdj, 2, 6);
      for (const commIds of comms) {
        rawRegions.push({
          groupingBasis: comms.length > 1 ? 'modularity_community' : 'connected_component',
          componentId: comp.id,
          memberIds: commIds,
          subComponents: [commIds],
          isPrimaryCore: comp === connectedComps[0],
        });
      }
    } else if (comp.members.length >= 5 && directIslandCount < 6) {
      // Medium disconnected archipelago islands become distinct Macro Regions!
      directIslandCount++;
      rawRegions.push({
        groupingBasis: 'disconnected_component',
        componentId: comp.id,
        memberIds: comp.members,
        subComponents: [comp.members],
        isPrimaryCore: false,
      });
    } else {
      smallComps.push(comp);
    }
  }

  // Small disconnected components (2..4 nodes, or overflow medium islands):
  // Keep each separate when <= 6 total (clean synthetic graphs!), otherwise group by dominant domain kind
  // while keeping each internal mini-component intact as its own subComponent (never falsely bridged!).
  if (smallComps.length > 0 && smallComps.length <= 6) {
    for (const comp of smallComps) {
      rawRegions.push({
        groupingBasis: 'disconnected_component',
        componentId: comp.id,
        memberIds: comp.members,
        subComponents: [comp.members],
        isPrimaryCore: false,
      });
    }
  } else if (smallComps.length > 6) {
    const byDomain = new Map();
    for (const comp of smallComps) {
      const hasFed = comp.members.some((id) => entityMap.get(id)?.key?.kind === 'federation_node');
      const hasSrc = comp.members.some((id) => entityMap.get(id)?.key?.kind === 'source_component');
      const bucketKey = hasSrc ? 'source_islands' : (hasFed ? 'federation_islands' : 'task_islands');
      if (!byDomain.has(bucketKey)) byDomain.set(bucketKey, []);
      byDomain.get(bucketKey).push(comp);
    }
    const domainKeys = Array.from(byDomain.keys()).sort(cmpAscii);
    for (const dk of domainKeys) {
      const compsInDomain = byDomain.get(dk);
      const memberIds = compsInDomain.flatMap((c) => c.members).sort(cmpAscii);
      rawRegions.push({
        groupingBasis: 'disconnected_component',
        componentId: `island_group:${dk}`,
        memberIds,
        subComponents: compsInDomain.map((c) => c.members),
        isPrimaryCore: false,
      });
    }
  }

  if (unlinkedIds.length > 0) {
    unlinkedIds.sort(cmpAscii);
    rawRegions.push({
      groupingBasis: 'unlinked_observations',
      componentId: 'comp:unlinked',
      memberIds: unlinkedIds,
      subComponents: [unlinkedIds],
      isPrimaryCore: false,
      isUnlinked: true,
    });
  }

  // Assign deterministic stable anchor IDs & metadata to every Macro Region
  const regions = rawRegions.map((rr) => {
    const membersSortedByHub = [...rr.memberIds].sort((a, b) => {
      const da = degreeMap.get(a) || 0;
      const db = degreeMap.get(b) || 0;
      if (db !== da) return db - da;
      return cmpAscii(a, b);
    });
    const anchorId = rr.isUnlinked ? 'unlinked_observations' : membersSortedByHub[0];
    const id = `region:${anchorId}`;
    const label = deriveHonestLabel(rr.memberIds, entityMap, degreeMap, rr.groupingBasis, rr.subComponents.length);
    const radius = rr.isUnlinked
      ? 0.72
      : Math.max(0.50, Math.min(1.48, 0.38 + 0.27 * Math.cbrt(rr.memberIds.length)));
    return {
      id,
      anchorId,
      label,
      groupingBasis: rr.groupingBasis,
      componentId: rr.componentId,
      isPrimaryCore: Boolean(rr.isPrimaryCore),
      isUnlinked: Boolean(rr.isUnlinked),
      subComponents: rr.subComponents,
      constituentIds: rr.memberIds,
      constituentCount: rr.memberIds.length,
      internalEdgeCount: 0,
      externalEdgeCount: 0,
      edgeBasisCounts: {},
      coverage: aggregateCoverage(rr.memberIds.map((mid) => entityMap.get(mid))),
      centroid: [0, 0, 0],
      radius,
      covAxes: null,
    };
  });

  // Sort regions deterministically (primary core first, then connected islands by size/anchor, unlinked last)
  regions.sort((a, b) => {
    if (a.isUnlinked !== b.isUnlinked) return a.isUnlinked ? 1 : -1;
    if (a.isPrimaryCore !== b.isPrimaryCore) return a.isPrimaryCore ? -1 : 1;
    if (b.constituentCount !== a.constituentCount) return b.constituentCount - a.constituentCount;
    return cmpAscii(a.id, b.id);
  });

  const regionOfNode = new Map();
  const regionById = new Map();
  for (const reg of regions) {
    regionById.set(reg.id, reg);
    for (const id of reg.constituentIds) regionOfNode.set(id, reg.id);
  }

  // Count internal/external edges & basis breakdown per region + build inter-region adjacency
  const interRegionWeights = new Map();
  for (const ed of resolvedEdges) {
    const rA = regionOfNode.get(ed.from_canonical_id);
    const rB = regionOfNode.get(ed.to_canonical_id);
    if (!rA || !rB) continue;
    const regA = regionById.get(rA);
    const regB = regionById.get(rB);
    if (rA === rB) {
      regA.internalEdgeCount++;
      regA.edgeBasisCounts[ed.basis] = (regA.edgeBasisCounts[ed.basis] || 0) + 1;
    } else {
      regA.externalEdgeCount++;
      regB.externalEdgeCount++;
      regA.edgeBasisCounts[ed.basis] = (regA.edgeBasisCounts[ed.basis] || 0) + 1;
      regB.edgeBasisCounts[ed.basis] = (regB.edgeBasisCounts[ed.basis] || 0) + 1;
      const pairKey = cmpAscii(rA, rB) < 0 ? `${rA}||${rB}` : `${rB}||${rA}`;
      interRegionWeights.set(pairKey, (interRegionWeights.get(pairKey) || 0) + edgeWeight(ed.basis));
    }
  }

  // 6. Macro 3D Territory Placement (Spectral + Anchor-Stabilized Stress + Disconnected Separation)
  const coreRegions = regions.filter((r) => r.isPrimaryCore && !r.isUnlinked);
  const islandRegions = regions.filter((r) => !r.isPrimaryCore && !r.isUnlinked);
  const unlinkedRegion = regions.find((r) => r.isUnlinked) || null;

  // 6a. Place primary core regions via anchor-stabilized 3D spectral + stress relaxation
  if (coreRegions.length === 1) {
    coreRegions[0].centroid = [0, 0.08, 0];
  } else if (coreRegions.length > 1) {
    const m = coreRegions.length;
    const regAdj = new Map(coreRegions.map((r) => [r.id, []]));
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) {
        const a = coreRegions[i].id;
        const b = coreRegions[j].id;
        const pk = cmpAscii(a, b) < 0 ? `${a}||${b}` : `${b}||${a}`;
        const w = interRegionWeights.get(pk) || 0;
        if (w > 0) {
          regAdj.get(a).push({ to: b, w });
          regAdj.get(b).push({ to: a, w });
        }
      }
    }

    // Deterministic anchor-hash base positions (guarantees localized edit stability!)
    const anchorPos = coreRegions.map((r) => {
      const dir = hashUnitSphere(r.anchorId + ':macro_core');
      return [dir[0] * 1.95, dir[1] * 1.25, dir[2] * 1.85];
    });
    const cur = anchorPos.map((p) => [...p]);

    // Bounded stress + non-overlap repulsion with gentle anchor regularization
    for (let iter = 0; iter < 48; iter++) {
      const disp = Array.from({ length: m }, () => [0, 0, 0]);
      for (let i = 0; i < m; i++) {
        for (let j = i + 1; j < m; j++) {
          const d = vecSub(cur[j], cur[i]);
          let dist = vecLen(d);
          if (dist < 1e-4) {
            const eps = hashUnitSphere(coreRegions[i].anchorId + ':' + coreRegions[j].anchorId);
            d[0] = eps[0] * 0.1; d[1] = eps[1] * 0.1; d[2] = eps[2] * 0.1;
            dist = 0.1;
          }
          const a = coreRegions[i].id;
          const b = coreRegions[j].id;
          const pk = cmpAscii(a, b) < 0 ? `${a}||${b}` : `${b}||${a}`;
          const w = interRegionWeights.get(pk) || 0;
          const minSep = (coreRegions[i].radius + coreRegions[j].radius) * 1.18;
          const ideal = w > 0
            ? Math.max(minSep, minSep + 0.55 / Math.sqrt(1 + w * 0.25))
            : minSep * 1.38;

          const force = (dist - ideal) * (w > 0 ? 0.24 : 0.08);
          // Hard smooth non-overlap push
          const push = dist < minSep ? -(minSep - dist) * 0.65 : 0;
          const net = (force + push) / dist;
          disp[i][0] += d[0] * net; disp[i][1] += d[1] * net; disp[i][2] += d[2] * net;
          disp[j][0] -= d[0] * net; disp[j][1] -= d[1] * net; disp[j][2] -= d[2] * net;
        }
        // Soft anchor tether preserves global frame stability under local edits
        disp[i][0] += (anchorPos[i][0] - cur[i][0]) * 0.09;
        disp[i][1] += (anchorPos[i][1] - cur[i][1]) * 0.09;
        disp[i][2] += (anchorPos[i][2] - cur[i][2]) * 0.09;
      }
      const damp = 0.38 * (1 - iter / 75);
      for (let i = 0; i < m; i++) {
        cur[i][0] += disp[i][0] * damp;
        cur[i][1] += disp[i][1] * damp;
        cur[i][2] += disp[i][2] * damp;
      }
    }
    // Center primary core cleanly around origin
    let mx = 0, my = 0, mz = 0;
    for (const p of cur) { mx += p[0]; my += p[1]; mz += p[2]; }
    mx /= m; my /= m; mz /= m;
    for (let i = 0; i < m; i++) {
      coreRegions[i].centroid = [cur[i][0] - mx, cur[i][1] - my, cur[i][2] - mz];
    }
  }

  // Measure core bounding radius so disconnected islands sit cleanly separated (>= 1.6x avg radius)
  let coreExtent = 0;
  for (const r of coreRegions) {
    const ext = vecLen(r.centroid) + r.radius;
    if (ext > coreExtent) coreExtent = ext;
  }

  // 6b. Place disconnected archipelago islands in crisp 3D negative space around the core
  // Deterministic anchor-hash angular bearings keep unrelated islands completely stable under local edits!
  if (islandRegions.length > 0) {
    if (coreRegions.length === 0) {
      if (islandRegions.length === 1) {
        // Single connected component (e.g. Genesis anchor!) centers cleanly at origin
        islandRegions[0].centroid = [0, 0.06, 0];
      } else {
        // Purely disconnected graph (e.g. 2 disconnected cliques!) -> place cleanly separated around origin
        const avgR = islandRegions.reduce((s, r) => s + r.radius, 0) / islandRegions.length;
        const orbitR = islandRegions.length === 2
          ? Math.max(1.85, avgR * 1.95)
          : Math.max(2.1, avgR * (1.55 + 0.32 * islandRegions.length));
        islandRegions.forEach((reg, idx) => {
          const ang = (idx / islandRegions.length) * Math.PI * 2 + (hashUnit(reg.anchorId + ':isl') - 0.5) * 0.25;
          const elev = (hashUnit(reg.anchorId + ':el') - 0.5) * (islandRegions.length <= 2 ? 0.35 : 1.15);
          reg.centroid = [Math.cos(ang) * orbitR, elev, Math.sin(ang) * orbitR];
        });
      }
    } else {
      const baseOrbit = Math.max(2.15, coreExtent + 0.72);
      // Place each island deterministically from its anchor hash, then resolve island-island collisions
      const islPos = islandRegions.map((reg, idx) => {
        const ang = hashUnit(reg.anchorId + ':az') * Math.PI * 2;
        const tierBoost = reg.subComponents.length > 1 ? 0.46 : (idx % 2 === 0 ? 0.0 : 0.28);
        const rOrbit = baseOrbit + reg.radius * 0.58 + tierBoost;
        const elev = (hashUnit(reg.anchorId + ':ey') - 0.5) * 1.45;
        return [Math.cos(ang) * rOrbit, elev, Math.sin(ang) * rOrbit];
      });
      for (let iter = 0; iter < 32; iter++) {
        for (let i = 0; i < islandRegions.length; i++) {
          for (let j = i + 1; j < islandRegions.length; j++) {
            const d = vecSub(islPos[j], islPos[i]);
            const dist = Math.max(0.05, vecLen(d));
            const minSep = (islandRegions[i].radius + islandRegions[j].radius) * 1.42;
            if (dist < minSep) {
              const push = (minSep - dist) * 0.45 / dist;
              islPos[i][0] -= d[0] * push; islPos[i][1] -= d[1] * push * 0.5; islPos[i][2] -= d[2] * push;
              islPos[j][0] += d[0] * push; islPos[j][1] += d[1] * push * 0.5; islPos[j][2] += d[2] * push;
            }
          }
          // Keep outside core perimeter
          const distCore = vecLen(islPos[i]);
          const minCore = coreExtent + islandRegions[i].radius * 1.08 + 0.42;
          if (distCore < minCore && distCore > 1e-5) {
            const sc = minCore / distCore;
            islPos[i][0] *= sc; islPos[i][1] *= sc; islPos[i][2] *= sc;
          }
        }
      }
      islandRegions.forEach((reg, idx) => {
        reg.centroid = islPos[idx];
      });
    }
  }

  // 7. Nested Meso Neighborhoods + Micro Entity 3D Coordinates
  const positions = new Map();
  const neighborhoods = [];
  const neighborhoodOfNode = new Map();

  for (const reg of regions) {
    if (reg.isUnlinked) continue;

    if (reg.subComponents.length > 1) {
      // Satellite territory containing multiple intact disconnected mini-components (never falsely bridged!)
      const subs = [...reg.subComponents].sort((a, b) => (b.length - a.length) || cmpAscii(a[0], b[0]));
      const subCount = subs.length;
      const spreadR = Math.max(0.75, reg.radius * 0.92);

      // Group mini-components into clean Meso Neighborhoods (up to 6 neighborhoods per satellite territory)
      const nbBucketCount = Math.min(6, Math.max(2, Math.ceil(subCount / 14)));
      const nbBuckets = Array.from({ length: nbBucketCount }, () => []);

      subs.forEach((compMembers, cIdx) => {
        // Fibonacci golden-sphere distribution inside the satellite territory
        const y = 1 - (2 * (cIdx + 0.5)) / Math.max(1, subCount);
        const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
        const phi = cIdx * 2.3999632297 + hashUnit(reg.anchorId + ':sat') * Math.PI * 2;
        const shellR = spreadR * (0.42 + 0.58 * Math.cbrt((cIdx + 1) / subCount));
        const subCenter = [
          reg.centroid[0] + Math.cos(phi) * rSlice * shellR,
          reg.centroid[1] + y * shellR * 0.65,
          reg.centroid[2] + Math.sin(phi) * rSlice * shellR,
        ];

        const localPos = layoutSubgraphStress3D(compMembers, weightedAdj, directedFlow, sccByNode, 0.16, compMembers[0]);
        for (const id of compMembers) {
          const lp = localPos.get(id) || [0, 0, 0];
          positions.set(id, [subCenter[0] + lp[0], subCenter[1] + lp[1], subCenter[2] + lp[2]]);
        }
        nbBuckets[cIdx % nbBucketCount].push(...compMembers);
      });

      nbBuckets.forEach((bIds, bIdx) => {
        if (bIds.length === 0) return;
        bIds.sort(cmpAscii);
        const nbId = `nb:${reg.anchorId}:${bIdx}`;
        const pts = bIds.map((id) => positions.get(id));
        const cov = compute3DCovarianceAxes(pts, 0.24);
        neighborhoods.push({
          id: nbId,
          regionId: reg.id,
          label: deriveHonestLabel(bIds, entityMap, degreeMap, 'disconnected_component', 1),
          groupingBasis: 'disconnected_island',
          constituentIds: bIds,
          constituentCount: bIds.length,
          centroid: cov.centroid,
          covAxes: cov,
          coverage: aggregateCoverage(bIds.map((mid) => entityMap.get(mid))),
        });
        for (const id of bIds) neighborhoodOfNode.set(id, nbId);
      });
    } else {
      // Single coherent community or disconnected island: full 3D stress majorization + local Meso sub-clusters
      const localPos = layoutSubgraphStress3D(
        reg.constituentIds,
        weightedAdj,
        directedFlow,
        sccByNode,
        reg.radius * 0.92,
        reg.anchorId,
      );
      for (const id of reg.constituentIds) {
        const lp = localPos.get(id) || [0, 0, 0];
        positions.set(id, [
          reg.centroid[0] + lp[0],
          reg.centroid[1] + lp[1],
          reg.centroid[2] + lp[2],
        ]);
      }

      // Partition into Meso Neighborhoods (3..12 entities around local hubs / SCCs)
      const nbGroups = buildMesoNeighborhoods(reg.constituentIds, weightedAdj, sccByNode, degreeMap);
      nbGroups.forEach((grp) => {
        const nbAnchor = [...grp.members].sort((a, b) => ((degreeMap.get(b) || 0) - (degreeMap.get(a) || 0)) || cmpAscii(a, b))[0];
        const nbId = `nb:${reg.anchorId}:${nbAnchor}`;
        const pts = grp.members.map((id) => positions.get(id));
        const cov = compute3DCovarianceAxes(pts, 0.22);
        neighborhoods.push({
          id: nbId,
          regionId: reg.id,
          label: deriveHonestLabel(grp.members, entityMap, degreeMap, grp.basis, 1),
          groupingBasis: grp.basis,
          constituentIds: grp.members,
          constituentCount: grp.members.length,
          centroid: cov.centroid,
          covAxes: cov,
          coverage: aggregateCoverage(grp.members.map((mid) => entityMap.get(mid))),
        });
        for (const id of grp.members) neighborhoodOfNode.set(id, nbId);
      });
    }
  }

  // Measure connected specimen outer radius for unlinked constellation placement
  let connectedMaxR = 2.0;
  for (const [id, p] of positions.entries()) {
    void id;
    const r = Math.hypot(p[0], p[2]);
    if (r > connectedMaxR) connectedMaxR = r;
  }

  // 7b. Place degree-0 Unlinked Observations in an honest, spacious peripheral constellation ribbon
  if (unlinkedRegion) {
    const uIds = unlinkedRegion.constituentIds;
    const innerR = Math.max(2.95, connectedMaxR + 0.68);
    const outerR = innerR + 0.78;
    // Sub-group by kind so unlinked agents, federation nodes, tasks, risk zones form legible quiet arcs
    const byKind = new Map();
    for (const id of uIds) {
      const k = entityMap.get(id)?.key?.kind || 'other';
      if (!byKind.has(k)) byKind.set(k, []);
      byKind.get(k).push(id);
    }
    const kindEntries = Array.from(byKind.entries()).sort((a, b) => (b[1].length - a[1].length) || cmpAscii(a[0], b[0]));
    let cursor = 0;
    const totalU = uIds.length;
    for (const [kind, kIds] of kindEntries) {
      const nbId = `nb:unlinked:${kind}`;
      const pts = [];
      for (let i = 0; i < kIds.length; i++) {
        const id = kIds[i];
        const frac = (cursor + 0.5) / Math.max(1, totalU);
        cursor++;
        const ang = frac * Math.PI * 2;
        const radialBand = innerR + hashUnit(id + ':ur') * (outerR - innerR);
        const yWave = Math.sin(ang * 2.0) * 0.24 + (hashUnit(id + ':uy') - 0.5) * 0.42 - 0.65;
        const pt = [Math.cos(ang) * radialBand, yWave, Math.sin(ang) * radialBand];
        positions.set(id, pt);
        pts.push(pt);
      }
      const cov = compute3DCovarianceAxes(pts, 0.28);
      neighborhoods.push({
        id: nbId,
        regionId: unlinkedRegion.id,
        label: `Unlinked ${kind.replace(/_/g, ' ')}`,
        groupingBasis: 'unlinked_observations',
        constituentIds: kIds,
        constituentCount: kIds.length,
        centroid: cov.centroid,
        covAxes: cov,
        coverage: aggregateCoverage(kIds.map((mid) => entityMap.get(mid))),
      });
      for (const id of kIds) neighborhoodOfNode.set(id, nbId);
    }
    // Anchor unlinked region callout cleanly on the front-right rim of the peripheral constellation
    unlinkedRegion.centroid = [innerR * 0.78, -0.65, innerR * 0.62];
    unlinkedRegion.radius = outerR;
  }

  // 8. Recompute exact 3D PCA Covariance Axes for every Macro Region from final node positions
  for (const reg of regions) {
    const pts = reg.constituentIds.map((id) => positions.get(id)).filter(Boolean);
    const cov = compute3DCovarianceAxes(pts, 0.36);
    reg.covAxes = cov;
    if (!reg.isUnlinked) {
      reg.centroid = cov.centroid;
      reg.radius = Math.max(cov.radii[0], cov.radii[1], cov.radii[2]);
    }
  }

  // 9. Compute Holten-Style 3D Hierarchical Edge Bundles (Macro Inter-Region + Meso Inter-Neighborhood)
  const macroBundleMap = new Map();
  const mesoBundleMap = new Map();

  for (const ed of resolvedEdges) {
    const pA = positions.get(ed.from_canonical_id);
    const pB = positions.get(ed.to_canonical_id);
    if (!pA || !pB) continue;

    const rA = regionOfNode.get(ed.from_canonical_id);
    const rB = regionOfNode.get(ed.to_canonical_id);
    const isSccEdge = Boolean(
      sccByNode.has(ed.from_canonical_id)
      && sccByNode.get(ed.from_canonical_id) === sccByNode.get(ed.to_canonical_id)
    );

    if (rA && rB && rA !== rB) {
      const key = `${rA}||${rB}||${ed.basis}||${isSccEdge ? '1' : '0'}`;
      let b = macroBundleMap.get(key);
      if (!b) {
        b = {
          bundleId: `mb:${rA}:${rB}:${ed.basis}:${isSccEdge ? 'cyc' : 'dir'}`,
          fromRegionId: rA,
          toRegionId: rB,
          basis: ed.basis,
          inCycle: isSccEdge,
          edgeIds: [],
          edges: [],
          sumFrom: [0, 0, 0],
          sumTo: [0, 0, 0],
        };
        macroBundleMap.set(key, b);
      }
      b.edgeIds.push(ed.edge_id);
      b.edges.push(ed);
      b.sumFrom[0] += pA[0]; b.sumFrom[1] += pA[1]; b.sumFrom[2] += pA[2];
      b.sumTo[0] += pB[0]; b.sumTo[1] += pB[1]; b.sumTo[2] += pB[2];
    }

    const nA = neighborhoodOfNode.get(ed.from_canonical_id);
    const nB = neighborhoodOfNode.get(ed.to_canonical_id);
    if (nA && nB && nA !== nB) {
      const key = `${nA}||${nB}||${ed.basis}||${isSccEdge ? '1' : '0'}`;
      let b = mesoBundleMap.get(key);
      if (!b) {
        b = {
          bundleId: `nb_edge:${nA}:${nB}:${ed.basis}:${isSccEdge ? 'cyc' : 'dir'}`,
          fromNeighborhoodId: nA,
          toNeighborhoodId: nB,
          fromRegionId: rA,
          toRegionId: rB,
          basis: ed.basis,
          inCycle: isSccEdge,
          edgeIds: [],
          edges: [],
          sumFrom: [0, 0, 0],
          sumTo: [0, 0, 0],
        };
        mesoBundleMap.set(key, b);
      }
      b.edgeIds.push(ed.edge_id);
      b.edges.push(ed);
      b.sumFrom[0] += pA[0]; b.sumFrom[1] += pA[1]; b.sumFrom[2] += pA[2];
      b.sumTo[0] += pB[0]; b.sumTo[1] += pB[1]; b.sumTo[2] += pB[2];
    }
  }

  const basisOrder = ['explicit_fk', 'witnessed_effect', 'validated_ref', 'recorded_assertion', 'inferred_ref', 'potential_consequence'];
  function finalizeBundle(raw, p0, p1) {
    const diff = vecSub(p1, p0);
    const dist = Math.max(0.05, vecLen(diff));
    const mid = vecScale(vecAdd(p0, p1), 0.5);
    const dirNorm = vecScale(diff, 1 / dist);
    const upRef = Math.abs(dirNorm[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const side = vecNorm(vecCross(dirNorm, upRef));
    const archDir = vecNorm(vecCross(side, dirNorm));
    const bIdx = Math.max(0, basisOrder.indexOf(raw.basis));
    const braidOffset = (bIdx - 2.2) * Math.min(0.14, dist * 0.055);
    const archAmt = Math.min(0.75, dist * 0.24) + (raw.inCycle ? 0.18 : 0);

    const c1 = [
      p0[0] + diff[0] * 0.32 + archDir[0] * archAmt + side[0] * braidOffset + mid[0] * 0.06,
      p0[1] + diff[1] * 0.32 + archDir[1] * archAmt + side[1] * braidOffset + mid[1] * 0.06,
      p0[2] + diff[2] * 0.32 + archDir[2] * archAmt + side[2] * braidOffset + mid[2] * 0.06,
    ];
    const c2 = [
      p0[0] + diff[0] * 0.68 + archDir[0] * archAmt + side[0] * braidOffset + mid[0] * 0.06,
      p0[1] + diff[1] * 0.68 + archDir[1] * archAmt + side[1] * braidOffset + mid[1] * 0.06,
      p0[2] + diff[2] * 0.68 + archDir[2] * archAmt + side[2] * braidOffset + mid[2] * 0.06,
    ];
    return {
      bundleId: raw.bundleId,
      fromRegionId: raw.fromRegionId,
      toRegionId: raw.toRegionId,
      fromNeighborhoodId: raw.fromNeighborhoodId || null,
      toNeighborhoodId: raw.toNeighborhoodId || null,
      basis: raw.basis,
      inCycle: raw.inCycle,
      edgeIds: raw.edgeIds,
      edgeCount: raw.edgeIds.length,
      representativeEdge: raw.edges[0]?.raw || null,
      controlPoints: [p0, c1, c2, p1],
    };
  }

  const macroBundles = Array.from(macroBundleMap.values())
    .sort((a, b) => (b.edgeIds.length - a.edgeIds.length) || cmpAscii(a.bundleId, b.bundleId))
    .map((b) => {
      const rA = regionById.get(b.fromRegionId);
      const rB = regionById.get(b.toRegionId);
      const cnt = Math.max(1, b.edgeIds.length);
      const avgFrom = [b.sumFrom[0] / cnt, b.sumFrom[1] / cnt, b.sumFrom[2] / cnt];
      const avgTo = [b.sumTo[0] / cnt, b.sumTo[1] / cnt, b.sumTo[2] / cnt];
      // Anchor smoothly between region centroid and actual incident endpoint average
      const p0 = rA ? vecAdd(vecScale(rA.centroid, 0.55), vecScale(avgFrom, 0.45)) : avgFrom;
      const p1 = rB ? vecAdd(vecScale(rB.centroid, 0.55), vecScale(avgTo, 0.45)) : avgTo;
      return finalizeBundle(b, p0, p1);
    });

  const nbById = new Map(neighborhoods.map((nb) => [nb.id, nb]));
  const mesoBundles = Array.from(mesoBundleMap.values())
    .sort((a, b) => (b.edgeIds.length - a.edgeIds.length) || cmpAscii(a.bundleId, b.bundleId))
    .map((b) => {
      const nA = nbById.get(b.fromNeighborhoodId);
      const nB = nbById.get(b.toNeighborhoodId);
      const cnt = Math.max(1, b.edgeIds.length);
      const avgFrom = [b.sumFrom[0] / cnt, b.sumFrom[1] / cnt, b.sumFrom[2] / cnt];
      const avgTo = [b.sumTo[0] / cnt, b.sumTo[1] / cnt, b.sumTo[2] / cnt];
      const p0 = nA ? vecAdd(vecScale(nA.centroid, 0.4), vecScale(avgFrom, 0.6)) : avgFrom;
      const p1 = nB ? vecAdd(vecScale(nB.centroid, 0.4), vecScale(avgTo, 0.6)) : avgTo;
      return finalizeBundle(b, p0, p1);
    });

  // 10. Assemble Final Node Descriptors
  const nodes = sortedEntities.map((entity) => {
    const cid = entity.canonical_id;
    const pos = positions.get(cid) || [0, 0, 0];
    const regId = regionOfNode.get(cid) || null;
    const nbId = neighborhoodOfNode.get(cid) || null;
    const reg = regId ? regionById.get(regId) : null;
    const scc = sccByNode.get(cid) || null;
    const deg = degreeMap.get(cid) || 0;
    return {
      canonicalId: cid,
      entity,
      pos,
      degree: deg,
      topoFlow: directedFlow.get(cid) || 0,
      regionId: regId,
      neighborhoodId: nbId,
      componentId: reg?.componentId || null,
      isUnlinked: Boolean(reg?.isUnlinked),
      sccId: scc ? scc.id : null,
      sccSize: scc ? scc.members.length : 0,
      inTopologicalCycle: Boolean(scc),
    };
  });

  // Compute overall studio framing bounds
  let allMaxR = connectedMaxR;
  for (const p of positions.values()) {
    const r = Math.hypot(p[0], p[1], p[2]);
    if (r > allMaxR) allMaxR = r;
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    version: TOPOLOGY_LAYOUT_VERSION,
    positions,
    nodes,
    regions,
    neighborhoods,
    sccs,
    macroBundles,
    mesoBundles,
    resolvedEdges: resolvedEdges.map((e) => e.raw),
    unresolvedEdges,
    componentCount: components.length,
    connectedComponentCount: connectedComps.length,
    unlinkedCount: unlinkedIds.length,
    bounds: {
      center: [0, 0, 0],
      radius: Math.max(2.2, allMaxR),
      connectedRadius: Math.max(1.8, connectedMaxR),
    },
    layoutMs: Math.round((t1 - t0) * 100) / 100,
  };
}

function buildMesoNeighborhoods(memberIds, weightedAdj, sccByNode, degreeMap) {
  if (memberIds.length <= 7) {
    const hasScc = memberIds.some((id) => sccByNode.has(id));
    return [{ members: [...memberIds].sort(cmpAscii), basis: hasScc ? 'scc_cycle_ring' : 'local_hub_neighborhood' }];
  }
  const memberSet = new Set(memberIds);
  const assigned = new Set();
  const groups = [];

  // 1. Keep any internal SCC (>= 3 members inside this region) intact as its own cycle neighborhood
  const localSccs = new Map();
  for (const id of memberIds) {
    const scc = sccByNode.get(id);
    if (scc && scc.members.length >= 3) {
      if (!localSccs.has(scc.id)) localSccs.set(scc.id, []);
      localSccs.get(scc.id).push(id);
    }
  }
  for (const [, sMembers] of Array.from(localSccs.entries()).sort((a, b) => cmpAscii(a[0], b[0]))) {
    if (sMembers.length >= 3) {
      sMembers.sort(cmpAscii);
      groups.push({ members: sMembers, basis: 'scc_cycle_ring' });
      for (const id of sMembers) assigned.add(id);
    }
  }

  // 2. Seed neighborhoods around highest-degree remaining local hubs
  const remaining = memberIds.filter((id) => !assigned.has(id)).sort((a, b) => {
    const da = degreeMap.get(a) || 0;
    const db = degreeMap.get(b) || 0;
    return (db - da) || cmpAscii(a, b);
  });

  const targetCount = Math.max(2, Math.min(5, Math.ceil(remaining.length / 8)));
  const seeds = [];
  for (const cand of remaining) {
    if (seeds.length >= targetCount) break;
    // Prefer seeds not directly adjacent to existing seeds when possible
    const adjToSeed = (weightedAdj.get(cand) || []).some((nb) => seeds.includes(nb.to));
    if (!adjToSeed || seeds.length === 0) seeds.push(cand);
  }
  for (const cand of remaining) {
    if (seeds.length >= targetCount) break;
    if (!seeds.includes(cand)) seeds.push(cand);
  }

  if (seeds.length === 0) return groups;

  // Deterministic multi-source BFS assignment from seeds
  const owner = new Map();
  const queue = [];
  for (const s of seeds) {
    owner.set(s, s);
    queue.push(s);
  }
  while (queue.length > 0) {
    const u = queue.shift();
    const own = owner.get(u);
    for (const nb of weightedAdj.get(u) || []) {
      if (!memberSet.has(nb.to) || assigned.has(nb.to) || owner.has(nb.to)) continue;
      owner.set(nb.to, own);
      queue.push(nb.to);
    }
  }
  for (const id of remaining) {
    if (!owner.has(id)) owner.set(id, seeds[0]);
  }

  const bySeed = new Map(seeds.map((s) => [s, []]));
  for (const id of remaining) {
    bySeed.get(owner.get(id)).push(id);
  }
  for (const s of seeds) {
    const list = bySeed.get(s);
    if (list && list.length > 0) {
      list.sort(cmpAscii);
      groups.push({ members: list, basis: 'local_hub_neighborhood' });
    }
  }
  return groups;
}


// ============================================================================
// Darkmatter v4.3.0 Intrinsic Mineral Manifold WebGL2 Specimen Engine
// ============================================================================
// Hardware-Accelerated WebGL2 (GLSL ES 3.00) Multiscale 3D Specimen Engine .
// Supports TWO topology-driven visual directions:
//   - Direction A: 'mineral_manifold' (Organic Mineral Filaments & Sculpted Tissue)
//   - Direction B: 'crystalline_volume' (Crystalline Volumetric Architecture & Stratified Lattice)
// Zero external runtime dependencies. Runs natively on macOS WKWebView and Chrome/Safari Metal/ANGLE.

const WEBGL2_ENGINE_VERSION = 'darkmatter.webgl2.v1';

const VISUAL_DESIGNS = Object.freeze({
  mineral_manifold: {
    id: 'mineral_manifold',
    label: 'Mineral Manifold',
    shortLabel: 'Mineral',
    description: 'Organic translucent mineral membranes, braided silk conduits, and finely proportioned jewel polyhedra.',
  },
  crystalline_volume: {
    id: 'crystalline_volume',
    label: 'Crystalline Volume',
    shortLabel: 'Crystalline',
    description: 'Topology-conforming frosted-glass micro-voxel architecture, nested chambers, and architectural bridge conduits.',
  },
});

const QUALITY_PRESETS = Object.freeze({
  high: { id: 'high', label: 'High', maxDpr: 2.0, maxEdges: 320, tubeSegs: 14, radialSegs: 8, maxBgCrystals: 640 },
  balanced: { id: 'balanced', label: 'Balanced', maxDpr: 1.5, maxEdges: 200, tubeSegs: 10, radialSegs: 6, maxBgCrystals: 360 },
  low: { id: 'low', label: 'Low', maxDpr: 1.0, maxEdges: 110, tubeSegs: 8, radialSegs: 5, maxBgCrystals: 180 },
  '2d': { id: '2d', label: '2D Fallback', maxDpr: 1.5, maxEdges: 0, tubeSegs: 0, radialSegs: 0, maxBgCrystals: 0 },
});

const VOXEL_MEASURES = Object.freeze([
  { id: 'entity_density', label: 'Entity Density', desc: 'Derived spatial count of observed entities per topology cell (not proof assurance).' },
  { id: 'event_activity', label: 'Event Activity', desc: 'Derived recorded event intensity linked to entities in each cell (not proof assurance).' },
  { id: 'proof_coverage', label: 'Proof Coverage', desc: 'Derived ratio of currently head-verified records per cell (summary only; inspect records for proof).' },
  { id: 'epistemic_risk', label: 'Epistemic Risk', desc: 'Derived density of stale, contradictory, cyclic, or flagged records per cell.' },
]);

// Retained strictly as optional analytical overlay metadata (NEVER dictates 3D layout coordinates!).
const STRATUM_LEVELS = Object.freeze([
  { id: 'seed', index: 0, code: '01', title: 'SEED', y: -2.0, ringR: 2.55, color: [0.655, 0.565, 0.910], hex: '#a790e8' },
  { id: 'root', index: 1, code: '02', title: 'ROOT', y: -0.75, ringR: 3.15, color: [0.545, 0.620, 0.890], hex: '#8b9ee3' },
  { id: 'growth', index: 2, code: '03', title: 'GROWTH', y: 0.55, ringR: 3.45, color: [0.460, 0.745, 0.895], hex: '#75bee4' },
  { id: 'living_object', index: 3, code: '04', title: 'CANOPY', y: 1.85, ringR: 3.25, color: [0.295, 0.780, 0.615], hex: '#4bc79d' },
]);

const AUTHORITY_POLYHEDRON_MAP = Object.freeze({
  canonical_record: 'hex_prism',
  authoritative_operational: 'hex_prism',
  immutable_history: 'hex_prism',
  artifact_ref: 'beveled_cube',
  authored_input: 'chamfered_slate',
  assertion: 'octahedron',
  advisory_knowledge: 'geodesic_icosphere',
  derived_cache: 'tetrahedron',
  service_metadata: 'precision_sphere',
});

const POLYHEDRON_TYPES = Object.freeze([
  'hex_prism',
  'beveled_cube',
  'chamfered_slate',
  'octahedron',
  'geodesic_icosphere',
  'tetrahedron',
  'precision_sphere',
]);

// ============================================================================
// Pure 3D Vector & Column-Major 4x4 Matrix Math (Zero Dependencies)
// ============================================================================

function vec3(x = 0, y = 0, z = 0) { return [x, y, z]; }
function vec3Add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vec3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vec3Scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vec3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vec3Cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function vec3Len(a) { return Math.hypot(a[0], a[1], a[2]); }
function vec3Norm(a) {
  const l = Math.hypot(a[0], a[1], a[2]);
  if (l < 1e-8) return [0, 1, 0];
  return [a[0] / l, a[1] / l, a[2] / l];
}

function mat4Identity() {
  const m = new Float32Array(16);
  m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
  return m;
}

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(Math.max(0.05, fovRad) * 0.5);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(1e-4, aspect);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4Ortho(left, right, bottom, top, near, far) {
  const lr = 1.0 / (left - right);
  const bt = 1.0 / (bottom - top);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = -2 * lr;
  out[5] = -2 * bt;
  out[10] = 2 * nf;
  out[12] = (left + right) * lr;
  out[13] = (top + bottom) * bt;
  out[14] = (far + near) * nf;
  out[15] = 1;
  return out;
}

function mat4LookAt(eye, target, up = [0, 1, 0]) {
  const zAxis = vec3Norm(vec3Sub(eye, target));
  let xAxis = vec3Cross(up, zAxis);
  if (vec3Len(xAxis) < 1e-6) {
    xAxis = vec3Cross([0, 0, 1], zAxis);
  }
  xAxis = vec3Norm(xAxis);
  const yAxis = vec3Cross(zAxis, xAxis);

  const out = new Float32Array(16);
  out[0] = xAxis[0]; out[1] = yAxis[0]; out[2] = zAxis[0]; out[3] = 0;
  out[4] = xAxis[1]; out[5] = yAxis[1]; out[6] = zAxis[1]; out[7] = 0;
  out[8] = xAxis[2]; out[9] = yAxis[2]; out[10] = zAxis[2]; out[11] = 0;
  out[12] = -vec3Dot(xAxis, eye);
  out[13] = -vec3Dot(yAxis, eye);
  out[14] = -vec3Dot(zAxis, eye);
  out[15] = 1;
  return out;
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4 + 0];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function mat4Invert(m) {
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-10) return null;
  det = 1.0 / det;

  const out = new Float32Array(16);
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

function projectWorldToScreen(worldPos, viewProj, width, height) {
  const x = worldPos[0], y = worldPos[1], z = worldPos[2];
  const cx = viewProj[0] * x + viewProj[4] * y + viewProj[8] * z + viewProj[12];
  const cy = viewProj[1] * x + viewProj[5] * y + viewProj[9] * z + viewProj[13];
  const cz = viewProj[2] * x + viewProj[6] * y + viewProj[10] * z + viewProj[14];
  const cw = viewProj[3] * x + viewProj[7] * y + viewProj[11] * z + viewProj[15];
  if (Math.abs(cw) < 1e-6 || cw <= 0) {
    return { x: -9999, y: -9999, ndcZ: 2, visible: false, w: cw };
  }
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;
  return {
    x: (ndcX * 0.5 + 0.5) * width,
    y: (0.5 - ndcY * 0.5) * height,
    ndcZ,
    visible: ndcZ >= -1 && ndcZ <= 1 && ndcX >= -1.2 && ndcX <= 1.2 && ndcY >= -1.2 && ndcY <= 1.2,
    w: cw,
  };
}

function unprojectRay(cssX, cssY, width, height, invViewProj) {
  if (!invViewProj) return null;
  const ndcX = (cssX / Math.max(1, width)) * 2 - 1;
  const ndcY = 1 - (cssY / Math.max(1, height)) * 2;
  function mulPoint(nx, ny, nz) {
    const x = invViewProj[0] * nx + invViewProj[4] * ny + invViewProj[8] * nz + invViewProj[12];
    const y = invViewProj[1] * nx + invViewProj[5] * ny + invViewProj[9] * nz + invViewProj[13];
    const z = invViewProj[2] * nx + invViewProj[6] * ny + invViewProj[10] * nz + invViewProj[14];
    const w = invViewProj[3] * nx + invViewProj[7] * ny + invViewProj[11] * nz + invViewProj[15];
    const invW = Math.abs(w) > 1e-7 ? 1 / w : 1;
    return [x * invW, y * invW, z * invW];
  }
  const nearPt = mulPoint(ndcX, ndcY, -1);
  const farPt = mulPoint(ndcX, ndcY, 1);
  return { origin: nearPt, direction: vec3Norm(vec3Sub(farPt, nearPt)) };
}

function computeClipPlane(sliceAxis, slicePos) {
  const pos = Number.isFinite(slicePos) ? slicePos : 0;
  if (sliceAxis === 'x') return [-1, 0, 0, pos];
  if (sliceAxis === 'y') return [0, -1, 0, pos];
  if (sliceAxis === 'z') return [0, 0, -1, pos];
  return [0, 0, 0, 1000];
}

function isPointClipped(worldPos, sliceAxis, slicePos) {
  if (!sliceAxis || sliceAxis === 'off') return false;
  const p = computeClipPlane(sliceAxis, slicePos);
  return (worldPos[0] * p[0] + worldPos[1] * p[1] + worldPos[2] * p[2] + p[3]) < 0;
}

function computeExplodedWorldPos(basePos, stratumIndex, explode) {
  const e = Math.max(0, Math.min(1, Number.isFinite(explode) ? explode : 0));
  if (e < 1e-5) return [basePos[0], basePos[1], basePos[2]];
  const dy = (stratumIndex - 1.5) * 0.56 * e;
  const radialBoost = 1.0 + 0.14 * e;
  return [basePos[0] * radialBoost, basePos[1] + dy, basePos[2] * radialBoost];
}

function computeSemanticZoomWeights(zoomRatio) {
  const z = Number.isFinite(zoomRatio) ? zoomRatio : 1.0;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const macro = clamp01((1.62 - z) / 0.62);
  const mesoIn = clamp01((z - 1.14) / 0.42);
  const mesoOut = clamp01((2.65 - z) / 0.72);
  const meso = mesoIn * mesoOut;
  const micro = clamp01((z - 1.55) / 0.55);
  const symbols = clamp01((z - 2.45) / 0.60);
  const level = z < 1.24 ? 'macro' : (z < 1.88 ? 'meso' : (z < 2.85 ? 'micro' : 'symbols'));
  return { level, zoomRatio: z, macro, meso, micro, symbols };
}

// ============================================================================
// Procedural 3D Geometry Builders (Indexed Float32Array Positions + Normals)
// ============================================================================

function buildFlatMesh(triangles) {
  const positions = new Float32Array(triangles.length * 9);
  const normals = new Float32Array(triangles.length * 9);
  const indices = new Uint16Array(triangles.length * 3);
  for (let i = 0; i < triangles.length; i++) {
    const [a, b, c] = triangles[i];
    const n = vec3Norm(vec3Cross(vec3Sub(b, a), vec3Sub(c, a)));
    for (let k = 0; k < 3; k++) {
      const p = triangles[i][k];
      const base = (i * 3 + k) * 3;
      positions[base + 0] = p[0];
      positions[base + 1] = p[1];
      positions[base + 2] = p[2];
      normals[base + 0] = n[0];
      normals[base + 1] = n[1];
      normals[base + 2] = n[2];
      indices[i * 3 + k] = i * 3 + k;
    }
  }
  return { positions, normals, indices, triangleCount: triangles.length };
}

function addQuad(tris, a, b, c, d) {
  tris.push([a, b, c], [a, c, d]);
}

function buildHexPrismGeometry() {
  const tris = [];
  const sides = 6;
  const rOuter = 1.0, rCap = 0.72, yMid = 0.72, yTip = 1.12;
  const ring = (r, y) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return pts;
  };
  const botCap = ring(rCap, -yTip), botMid = ring(rOuter, -yMid);
  const topMid = ring(rOuter, yMid), topCap = ring(rCap, yTip);
  const topCenter = [0, yTip, 0], botCenter = [0, -yTip, 0];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    addQuad(tris, botMid[i], topMid[i], topMid[j], botMid[j]);
    addQuad(tris, topMid[i], topCap[i], topCap[j], topMid[j]);
    addQuad(tris, botCap[i], botMid[i], botMid[j], botCap[j]);
    tris.push([topCenter, topCap[j], topCap[i]]);
    tris.push([botCenter, botCap[i], botCap[j]]);
  }
  return buildFlatMesh(tris);
}

function buildBeveledCubeGeometry(sx = 0.92, sy = 0.92, sz = 0.92, bevel = 0.22) {
  const tris = [];
  const ix = sx * (1 - bevel), iy = sy * (1 - bevel), iz = sz * (1 - bevel);
  addQuad(tris, [-ix, -iy, sz], [ix, -iy, sz], [ix, iy, sz], [-ix, iy, sz]);
  addQuad(tris, [ix, -iy, -sz], [-ix, -iy, -sz], [-ix, iy, -sz], [ix, iy, -sz]);
  addQuad(tris, [sx, -iy, iz], [sx, -iy, -iz], [sx, iy, -iz], [sx, iy, iz]);
  addQuad(tris, [-sx, -iy, -iz], [-sx, -iy, iz], [-sx, iy, iz], [-sx, iy, -iz]);
  addQuad(tris, [-ix, sy, iz], [ix, sy, iz], [ix, sy, -iz], [-ix, sy, -iz]);
  addQuad(tris, [-ix, -sy, -iz], [ix, -sy, -iz], [ix, -sy, iz], [-ix, -sy, iz]);
  // 12 edge chamfers
  addQuad(tris, [ix, -iy, sz], [sx, -iy, iz], [sx, iy, iz], [ix, iy, sz]);
  addQuad(tris, [-sx, -iy, iz], [-ix, -iy, sz], [-ix, iy, sz], [-sx, iy, iz]);
  addQuad(tris, [sx, -iy, -iz], [ix, -iy, -sz], [ix, iy, -sz], [sx, iy, -iz]);
  addQuad(tris, [-ix, -iy, -sz], [-sx, -iy, -iz], [-sx, iy, -iz], [-ix, iy, -sz]);
  addQuad(tris, [-ix, iy, sz], [ix, iy, sz], [ix, sy, iz], [-ix, sy, iz]);
  addQuad(tris, [ix, iy, -sz], [-ix, iy, -sz], [-ix, sy, -iz], [ix, sy, -iz]);
  addQuad(tris, [sx, iy, iz], [sx, iy, -iz], [ix, sy, -iz], [ix, sy, iz]);
  addQuad(tris, [-sx, iy, -iz], [-sx, iy, iz], [-ix, sy, iz], [-ix, sy, -iz]);
  addQuad(tris, [ix, -iy, sz], [-ix, -iy, sz], [-ix, -sy, iz], [ix, -sy, iz]);
  addQuad(tris, [-ix, -iy, -sz], [ix, -iy, -sz], [ix, -sy, -iz], [-ix, -sy, -iz]);
  addQuad(tris, [sx, -iy, -iz], [sx, -iy, iz], [ix, -sy, iz], [ix, -sy, -iz]);
  addQuad(tris, [-sx, -iy, iz], [-sx, -iy, -iz], [-ix, -sy, -iz], [-ix, -sy, iz]);
  // 8 corner triangular facets
  tris.push([[ix, iy, sz], [sx, iy, iz], [ix, sy, iz]]);
  tris.push([[-sx, iy, iz], [-ix, iy, sz], [-ix, sy, iz]]);
  tris.push([[sx, iy, -iz], [ix, iy, -sz], [ix, sy, -iz]]);
  tris.push([[-ix, iy, -sz], [-sx, iy, -iz], [-ix, sy, -iz]]);
  tris.push([[sx, -iy, iz], [ix, -iy, sz], [ix, -sy, iz]]);
  tris.push([[-ix, -iy, sz], [-sx, -iy, iz], [-ix, -sy, iz]]);
  tris.push([[ix, -iy, -sz], [sx, -iy, -iz], [ix, -sy, -iz]]);
  tris.push([[-sx, -iy, -iz], [-ix, -iy, -sz], [-ix, -sy, -iz]]);
  return buildFlatMesh(tris);
}

function buildChamferedSlateGeometry() {
  return buildBeveledCubeGeometry(1.12, 0.44, 0.88, 0.24);
}

function buildOctahedronGeometry() {
  const t = [0, 1.15, 0], b = [0, -1.15, 0];
  const e0 = [1.0, 0, 0], e1 = [0, 0, -1.0], e2 = [-1.0, 0, 0], e3 = [0, 0, 1.0];
  return buildFlatMesh([
    [t, e3, e0], [t, e0, e1], [t, e1, e2], [t, e2, e3],
    [b, e0, e3], [b, e1, e0], [b, e2, e1], [b, e3, e2],
  ]);
}

function buildTetrahedronGeometry() {
  const s = 1.05;
  const v0 = vec3Scale(vec3Norm([1, 1, 1]), s);
  const v1 = vec3Scale(vec3Norm([-1, -1, 1]), s);
  const v2 = vec3Scale(vec3Norm([-1, 1, -1]), s);
  const v3 = vec3Scale(vec3Norm([1, -1, -1]), s);
  return buildFlatMesh([
    [v0, v2, v1], [v0, v1, v3], [v0, v3, v2], [v1, v2, v3],
  ]);
}

function createSubdividedIcosahedron(subdivisions = 1) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map((v) => vec3Norm(v));
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let s = 0; s < subdivisions; s++) {
    const midCache = new Map();
    const getMid = (i0, i1) => {
      const k = i0 < i1 ? `${i0}:${i1}` : `${i1}:${i0}`;
      if (midCache.has(k)) return midCache.get(k);
      const v = vec3Norm(vec3Add(verts[i0], verts[i1]));
      const idx = verts.length;
      verts.push(v);
      midCache.set(k, idx);
      return idx;
    };
    const next = [];
    for (const [a, b, c] of faces) {
      const ab = getMid(a, b), bc = getMid(b, c), ca = getMid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  return { verts, faces };
}

function buildGeodesicIcosphereGeometry(subdivisions = 1) {
  const { verts, faces } = createSubdividedIcosahedron(subdivisions);
  return buildFlatMesh(faces.map(([a, b, c]) => [verts[a], verts[b], verts[c]]));
}

// Smooth vertex-normal geodesic sphere for organic Fresnel membranes (Direction A)
function buildSmoothGeodesicSphereGeometry(subdivisions = 3) {
  const { verts, faces } = createSubdividedIcosahedron(subdivisions);
  const positions = new Float32Array(verts.length * 3);
  const normals = new Float32Array(verts.length * 3);
  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];
    positions[i * 3 + 0] = v[0]; positions[i * 3 + 1] = v[1]; positions[i * 3 + 2] = v[2];
    normals[i * 3 + 0] = v[0]; normals[i * 3 + 1] = v[1]; normals[i * 3 + 2] = v[2];
  }
  const indices = new Uint16Array(faces.length * 3);
  for (let i = 0; i < faces.length; i++) {
    indices[i * 3 + 0] = faces[i][0];
    indices[i * 3 + 1] = faces[i][1];
    indices[i * 3 + 2] = faces[i][2];
  }
  return { positions, normals, indices, triangleCount: faces.length };
}

function buildPrecisionSphereGeometry(latSegs = 12, lonSegs = 18) {
  const positions = [], normals = [], indices = [];
  for (let lat = 0; lat <= latSegs; lat++) {
    const theta = (lat / latSegs) * Math.PI;
    const st = Math.sin(theta), ct = Math.cos(theta);
    for (let lon = 0; lon <= lonSegs; lon++) {
      const phi = (lon / lonSegs) * Math.PI * 2;
      const nx = st * Math.cos(phi), ny = ct, nz = st * Math.sin(phi);
      positions.push(nx, ny, nz);
      normals.push(nx, ny, nz);
    }
  }
  const stride = lonSegs + 1;
  for (let lat = 0; lat < latSegs; lat++) {
    for (let lon = 0; lon < lonSegs; lon++) {
      const a = lat * stride + lon;
      const b = a + stride;
      indices.push(a, a + 1, b);
      indices.push(b, a + 1, b + 1);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    triangleCount: indices.length / 3,
  };
}

function buildTorusGeometry(majorR = 1.0, minorR = 0.036, majorSegs = 40, minorSegs = 10) {
  const positions = [], normals = [], indices = [];
  for (let i = 0; i <= majorSegs; i++) {
    const u = (i / majorSegs) * Math.PI * 2;
    const cosU = Math.cos(u), sinU = Math.sin(u);
    for (let j = 0; j <= minorSegs; j++) {
      const v = (j / minorSegs) * Math.PI * 2;
      const cosV = Math.cos(v), sinV = Math.sin(v);
      const r = majorR + minorR * cosV;
      positions.push(r * cosU, minorR * sinV, r * sinU);
      normals.push(cosV * cosU, sinV, cosV * sinU);
    }
  }
  const stride = minorSegs + 1;
  for (let i = 0; i < majorSegs; i++) {
    for (let j = 0; j < minorSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    triangleCount: indices.length / 3,
  };
}

function buildCylinderGeometry(radiusTop = 0.025, radiusBot = 0.025, segs = 12) {
  const positions = [], normals = [], indices = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    positions.push(ca * radiusBot, -0.5, sa * radiusBot);
    normals.push(ca, 0, sa);
    positions.push(ca * radiusTop, 0.5, sa * radiusTop);
    normals.push(ca, 0, sa);
  }
  for (let i = 0; i < segs; i++) {
    const k = i * 2;
    indices.push(k, k + 1, k + 2);
    indices.push(k + 2, k + 1, k + 3);
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    triangleCount: indices.length / 3,
  };
}

// Layered beveled hexagonal lamina plate for stratified multi-file architectural modules
function buildLaminaPlateGeometry() {
  const tris = [];
  const sides = 6;
  const rOuter = 1.08, rBevel = 0.94, yMid = 0.08, yTop = 0.14;
  const ring = (r, y) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return pts;
  };
  const bCap = ring(rBevel, -yTop), bMid = ring(rOuter, -yMid);
  const tMid = ring(rOuter, yMid), tCap = ring(rBevel, yTop);
  const topC = [0, yTop, 0], botC = [0, -yTop, 0];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    addQuad(tris, bMid[i], tMid[i], tMid[j], bMid[j]);
    addQuad(tris, tMid[i], tCap[i], tCap[j], tMid[j]);
    addQuad(tris, bCap[i], bMid[i], bMid[j], bCap[j]);
    tris.push([topC, tCap[j], tCap[i]]);
    tris.push([botC, bCap[i], bCap[j]]);
  }
  return buildFlatMesh(tris);
}

// Delicate anodized hexagonal interface crown collar resting atop interface-exposing modules
function buildCrownCollarGeometry(innerR = 0.86, outerR = 1.12, halfH = 0.09) {
  const tris = [];
  const sides = 6;
  const ring = (r, y) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return pts;
  };
  const oBot = ring(outerR, -halfH), oTop = ring(outerR, halfH);
  const iBot = ring(innerR, -halfH), iTop = ring(innerR, halfH);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    addQuad(tris, oBot[i], oTop[i], oTop[j], oBot[j]);
    addQuad(tris, iTop[i], iBot[i], iBot[j], iTop[j]);
    addQuad(tris, oTop[i], iTop[i], iTop[j], oTop[j]);
    addQuad(tris, iBot[i], oBot[i], oBot[j], iBot[j]);
  }
  return buildFlatMesh(tris);
}

// Sculpted, topology-conformed 3D organic mineral cluster formation (replaces uniform oval bubbles!).
// Deforms a high-resolution geodesic mineral shell radially via smooth RBF support toward actual
// constituent node 3D positions & byte-masses: blades for chains, ridged outcrops for dense hubs,
// carved annular rings for SCC cycles, and faceted shards for small clusters.
function buildIntrinsicClusterMesh(memberNodes, regionMeta = {}, subdivisions = 3) {
  const { verts, faces } = createSubdividedIcosahedron(subdivisions);
  const cov = regionMeta.covAxes || {
    centroid: regionMeta.centroid || [0, 0, 0],
    axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    radii: [regionMeta.radius || 0.6, regionMeta.radius || 0.6, regionMeta.radius || 0.6],
  };
  const cx = cov.centroid[0], cy = cov.centroid[1], cz = cov.centroid[2];
  const [a0, a1, a2] = cov.axes;
  const [r0, r1, r2] = cov.radii;
  const seed = hashSeedNum(String(regionMeta.id || 'cluster'));

  const pts = [];
  let sccCount = 0;
  for (const m of memberNodes || []) {
    if (!m || !m.pos) continue;
    const rx = m.pos[0] - cx, ry = m.pos[1] - cy, rz = m.pos[2] - cz;
    const bytes = Number(m.entity?.fields?.source_bytes || 0);
    const deg = Number(m.degree || 0);
    const mass = Math.log2(1 + bytes / 1024 + deg * 0.7);
    const pad = Math.max(0.14, Math.min(0.36, 0.14 + mass * 0.032));
    if (m.inTopologicalCycle && m.sccSize >= 2) sccCount++;
    pts.push({ p: [rx, ry, rz], len: Math.hypot(rx, ry, rz), pad, mass });
  }

  const isCycle = regionMeta.groupingBasis === 'scc_cycle_ring' || (pts.length >= 3 && sccCount / pts.length >= 0.5);
  const isSmallShard = pts.length <= 4;
  const aspectRatio = r0 / Math.max(0.18, r1);
  const isElongated = aspectRatio >= 1.55;
  const spread = isSmallShard ? 0.36 : (isElongated ? 0.44 : 0.52);
  const invTwoSigma2 = 1.0 / (2.0 * spread * spread);
  const baseMinR = Math.max(0.18, Math.min(r0, r1, r2) * (isSmallShard ? 0.42 : 0.34));

  const deformed = new Array(verts.length);
  for (let i = 0; i < verts.length; i++) {
    const d = verts[i]; // unit direction
    let rad = baseMinR;

    if (pts.length === 0) {
      rad = Math.max(0.28, r0 * 0.72);
    } else {
      // Smooth LogSumExp directional support over constituent node lobes
      let maxLobe = baseMinR;
      const lobes = new Float32Array(pts.length);
      for (let k = 0; k < pts.length; k++) {
        const pt = pts[k];
        const proj = pt.p[0] * d[0] + pt.p[1] * d[1] + pt.p[2] * d[2];
        const perpSq = Math.max(0, pt.len * pt.len - Math.max(0, proj) * Math.max(0, proj));
        const align = pt.len > 1e-4 ? (proj / pt.len) : 1.0;
        const reach = Math.max(0, proj) * Math.exp(-perpSq * invTwoSigma2)
          + pt.pad * (0.42 + 0.58 * Math.exp(-Math.max(0, 1.0 - align) * (isSmallShard ? 3.8 : 2.3)));
        lobes[k] = reach;
        if (reach > maxLobe) maxLobe = reach;
      }
      const beta = isSmallShard ? 7.5 : (isElongated ? 5.8 : 4.6);
      let sumExp = 0;
      for (let k = 0; k < pts.length; k++) {
        sumExp += Math.exp((lobes[k] - maxLobe) * beta);
      }
      rad = Math.max(baseMinR, maxLobe + Math.log(Math.max(1e-6, sumExp / Math.max(1, pts.length * 0.38))) / beta);

      // Keep silhouette tightly sculpted (never bloated soap bubble)
      const capR = Math.max(r0, r1, r2) * 1.18 + 0.16;
      if (rad > capR) rad = capR;
    }

    // Topological shape character sculpting:
    const dA0 = d[0] * a0[0] + d[1] * a0[1] + d[2] * a0[2];
    const dA1 = d[0] * a1[0] + d[1] * a1[1] + d[2] * a1[2];
    const dA2 = d[0] * a2[0] + d[1] * a2[1] + d[2] * a2[2];

    if (isCycle) {
      // Carved annular mineral ring: pinch along cycle plane normal a2, flare gently along ring equator
      const polarPinch = 1.0 - 0.50 * (dA2 * dA2);
      const equatorCrest = 1.0 + 0.10 * (1.0 - dA2 * dA2);
      rad *= Math.max(0.32, polarPinch * equatorCrest);
    } else if (isSmallShard) {
      // Faceted crystalline mineral shard bevels
      const facet = 1.0 - 0.09 * Math.abs(Math.sin(dA0 * 3.0 + seed)) - 0.07 * Math.abs(Math.cos(dA1 * 3.0 - seed));
      rad *= Math.max(0.68, facet);
    } else {
      // Sculpted geological ridge strata & anisotropic outcrop cresting
      const ridge = 0.048 * Math.sin(dA0 * 4.6 + seed) * Math.cos(dA1 * 3.7 - seed * 0.65)
        + 0.032 * Math.cos(dA2 * 5.2 + dA0 * 2.4 + seed * 0.3);
      rad *= (1.0 + ridge);
    }

    if (!Number.isFinite(rad) || rad < 0.08) rad = 0.12;
    deformed[i] = [d[0] * rad, d[1] * rad, d[2] * rad];
  }

  // Accumulate area-weighted outward smooth vertex normals
  const positions = new Float32Array(verts.length * 3);
  const normals = new Float32Array(verts.length * 3);
  for (let i = 0; i < verts.length; i++) {
    positions[i * 3 + 0] = deformed[i][0];
    positions[i * 3 + 1] = deformed[i][1];
    positions[i * 3 + 2] = deformed[i][2];
  }

  const indices = new Uint16Array(faces.length * 3);
  for (let i = 0; i < faces.length; i++) {
    const [i0, i1, i2] = faces[i];
    indices[i * 3 + 0] = i0;
    indices[i * 3 + 1] = i1;
    indices[i * 3 + 2] = i2;

    const p0 = deformed[i0], p1 = deformed[i1], p2 = deformed[i2];
    const e1 = vec3Sub(p1, p0);
    const e2 = vec3Sub(p2, p0);
    const fn = vec3Cross(e1, e2);
    normals[i0 * 3 + 0] += fn[0]; normals[i0 * 3 + 1] += fn[1]; normals[i0 * 3 + 2] += fn[2];
    normals[i1 * 3 + 0] += fn[0]; normals[i1 * 3 + 1] += fn[1]; normals[i1 * 3 + 2] += fn[2];
    normals[i2 * 3 + 0] += fn[0]; normals[i2 * 3 + 1] += fn[1]; normals[i2 * 3 + 2] += fn[2];
  }

  for (let i = 0; i < verts.length; i++) {
    const nx = normals[i * 3 + 0], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2];
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-7 && Number.isFinite(l)) {
      normals[i * 3 + 0] = nx / l;
      normals[i * 3 + 1] = ny / l;
      normals[i * 3 + 2] = nz / l;
    } else {
      normals[i * 3 + 0] = verts[i][0];
      normals[i * 3 + 1] = verts[i][1];
      normals[i * 3 + 2] = verts[i][2];
    }
  }

  return {
    positions,
    normals,
    indices,
    triangleCount: faces.length,
    shapeKind: isCycle ? 'annular_ring' : (isSmallShard ? 'crystal_shard' : (isElongated ? 'mineral_blade' : 'ridged_outcrop')),
  };
}

// Pure deterministic 3D unfolding layout for Micro (Files) and Deep Micro (Symbols) around a module anchor.
function buildComponentDetail3DLayout(anchorPos, detailPayload, moduleScale = 0.10) {
  const filesOut = [];
  const symbolsOut = [];
  const fileEdgesOut = [];
  const symbolEdgesOut = [];
  if (!anchorPos || !detailPayload || !Array.isArray(detailPayload.files) || detailPayload.files.length === 0) {
    return { files: filesOut, symbols: symbolsOut, fileEdges: fileEdgesOut, symbolEdges: symbolEdgesOut };
  }

  const files = detailPayload.files.slice(0, 28);
  const n = files.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const baseOrbit = Math.max(0.36, moduleScale * 4.2 + Math.sqrt(n) * 0.11);
  const filePosByPath = new Map();

  for (let i = 0; i < n; i++) {
    const f = files[i];
    const frac = n === 1 ? 0.5 : (i + 0.5) / n;
    const r = n === 1 ? 0.24 : baseOrbit * (0.48 + 0.52 * Math.sqrt(frac));
    const theta = i * goldenAngle + 0.35;
    const elev = Math.sin(i * 1.618) * 0.22 * baseOrbit;
    const pos = [
      anchorPos[0] + Math.cos(theta) * r,
      anchorPos[1] + elev,
      anchorPos[2] + Math.sin(theta) * r,
    ];
    const byteLog = Math.log2(1 + Math.max(64, Number(f.committed_bytes || 0)) / 256);
    const sx = Math.max(0.036, Math.min(0.088, 0.034 + byteLog * 0.008));
    const sy = Math.max(0.022, Math.min(0.078, 0.020 + byteLog * 0.009));
    const sz = sx * 0.78;
    filePosByPath.set(f.file_path, pos);
    filesOut.push({
      file: f,
      pos,
      scale: [sx, sy, sz],
      rotY: -theta,
    });

    // Unfold declared symbols in a crisp crystalline halo around their owning file tablet
    const syms = Array.isArray(f.symbols) ? f.symbols.slice(0, 14) : [];
    const sn = syms.length;
    const symOrbit = Math.max(0.11, sx * 2.15 + Math.sqrt(sn) * 0.028);
    for (let j = 0; j < sn; j++) {
      const s = syms[j];
      const ang = (j / Math.max(1, sn)) * Math.PI * 2 + theta * 0.5;
      const syOff = ((j % 3) - 1) * 0.038;
      const sPos = [
        pos[0] + Math.cos(ang) * symOrbit,
        pos[1] + syOff,
        pos[2] + Math.sin(ang) * symOrbit,
      ];
      let poly = 'octahedron';
      if (s.kind === 'struct' || s.kind === 'class' || s.kind === 'enum') poly = 'hex_prism';
      else if (s.kind === 'interface' || s.kind === 'trait') poly = 'beveled_cube';
      else if (s.kind === 'heading') poly = 'chamfered_slate';
      else if (s.kind === 'const' || s.kind === 'type' || s.kind === 'mod') poly = 'tetrahedron';
      const isExported = s.visibility === 'public' || s.visibility === 'exported';
      const sScale = isExported ? 0.024 : 0.017;
      symbolsOut.push({
        symbol: s,
        file: f,
        pos: sPos,
        scale: [sScale, sScale, sScale],
        rotY: ang,
        polyhedron: poly,
        isExported,
      });
    }
  }

  const symPosById = new Map(symbolsOut.map((s) => [s.symbol.id, s.pos]));
  for (const fe of detailPayload.file_edges || []) {
    const a = filePosByPath.get(fe.from_file);
    const b = filePosByPath.get(fe.to_file);
    if (a && b) fileEdgesOut.push({ edge: fe, from: a, to: b });
  }
  for (const se of detailPayload.symbol_edges || []) {
    const a = symPosById.get(se.from_symbol_id);
    const b = symPosById.get(se.to_symbol_id);
    if (a && b) symbolEdgesOut.push({ edge: se, from: a, to: b });
  }

  return { files: filesOut, symbols: symbolsOut, fileEdges: fileEdgesOut, symbolEdges: symbolEdgesOut };
}

// Smooth non-authoritative morph interpolation between two measured snapshots (disabled under reducedMotion).
function computeSnapshotMorphFrame(prevPlaced, nextPlaced, rawProgress, reducedMotion = false) {
  const t = reducedMotion ? 1.0 : Math.max(0, Math.min(1, Number(rawProgress) || 0));
  // Cubic ease-out
  const ease = 1 - Math.pow(1 - t, 3);
  const nodes = new Map();
  const ghosts = [];

  for (const [cid, nextRec] of nextPlaced.entries()) {
    const prevRec = prevPlaced?.get(cid);
    const ck = String(nextRec.entity?.fields?.change_kind || 'unchanged');
    if (prevRec && ease < 0.999) {
      const pos = [
        prevRec.pos[0] + (nextRec.pos[0] - prevRec.pos[0]) * ease,
        prevRec.pos[1] + (nextRec.pos[1] - prevRec.pos[1]) * ease,
        prevRec.pos[2] + (nextRec.pos[2] - prevRec.pos[2]) * ease,
      ];
      const shimmer = ck === 'modified' ? Math.sin(t * Math.PI) : 0;
      nodes.set(cid, { pos, scaleFactor: 1.0, alphaFactor: 1.0, morphState: ck === 'modified' ? 'modified' : 'steady', shimmer });
    } else if (!prevRec && prevPlaced && prevPlaced.size > 0 && ease < 0.999) {
      // Newly added module crystallizes cleanly in jade!
      nodes.set(cid, {
        pos: nextRec.pos,
        scaleFactor: 0.12 + 0.88 * ease,
        alphaFactor: 0.15 + 0.85 * ease,
        morphState: 'added',
        shimmer: Math.sin(t * Math.PI),
      });
    } else {
      nodes.set(cid, { pos: nextRec.pos, scaleFactor: 1.0, alphaFactor: 1.0, morphState: 'steady', shimmer: 0 });
    }
  }

  if (prevPlaced && ease < 0.999) {
    for (const [cid, prevRec] of prevPlaced.entries()) {
      if (!nextPlaced.has(cid)) {
        ghosts.push({
          rec: prevRec,
          pos: prevRec.pos,
          scaleFactor: Math.max(0.08, 1.0 - ease * 0.90),
          alphaFactor: Math.max(0, 1.0 - ease),
        });
      }
    }
  }

  return { progress: t, ease, complete: t >= 1.0, nonAuthoritative: true, nodes, ghosts };
}

function buildAllAuthorityGeometries() {
  return {
    hex_prism: buildHexPrismGeometry(),
    beveled_cube: buildBeveledCubeGeometry(0.88, 0.88, 0.88, 0.24),
    chamfered_slate: buildChamferedSlateGeometry(),
    octahedron: buildOctahedronGeometry(),
    geodesic_icosphere: buildGeodesicIcosphereGeometry(1),
    tetrahedron: buildTetrahedronGeometry(),
    precision_sphere: buildPrecisionSphereGeometry(12, 18),
  };
}

// ============================================================================
// 3D Swept Bezier Tapered Filaments & Bundled Conduits
// ============================================================================

function evalCubicBezier(p0, c1, c2, p1, t) {
  const u = 1 - t;
  const u2 = u * u, u3 = u2 * u;
  const t2 = t * t, t3 = t2 * t;
  return [
    u3 * p0[0] + 3 * u2 * t * c1[0] + 3 * u * t2 * c2[0] + t3 * p1[0],
    u3 * p0[1] + 3 * u2 * t * c1[1] + 3 * u * t2 * c2[1] + t3 * p1[1],
    u3 * p0[2] + 3 * u2 * t * c1[2] + 3 * u * t2 * c2[2] + t3 * p1[2],
  ];
}

function evalCubicBezierTangent(p0, c1, c2, p1, t) {
  const u = 1 - t;
  const dx = 3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p1[0] - c2[0]);
  const dy = 3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p1[1] - c2[1]);
  const dz = 3 * u * u * (c1[2] - p0[2]) + 6 * u * t * (c2[2] - c1[2]) + 3 * t * t * (p1[2] - c2[2]);
  return vec3Norm([dx, dy, dz]);
}

function buildSweptBezierTubesMesh(edgeDefs, { tubeSegs = 12, radialSegs = 7 } = {}) {
  const positions = [], normals = [], colors = [], emissives = [], pickIds = [], strataInfo = [], indices = [];
  let vertexCursor = 0;

  function pushTubeCurve(p0, c1, c2, p1, radius, col, emis, pickId, fromS, toS, tStart, tEnd, segs, addArrow, taperWaist, taperDirection) {
    const pts = [];
    const tangents = [];
    for (let i = 0; i <= segs; i++) {
      const t = tStart + (tEnd - tStart) * (i / segs);
      pts.push({ p: evalCubicBezier(p0, c1, c2, p1, t), t });
      tangents.push(evalCubicBezierTangent(p0, c1, c2, p1, t));
    }
    const t0 = tangents[0];
    let normal = Math.abs(t0[1]) < 0.9 ? vec3Norm(vec3Cross(t0, [0, 1, 0])) : vec3Norm(vec3Cross(t0, [1, 0, 0]));
    let binormal = vec3Norm(vec3Cross(t0, normal));
    const ringBase = vertexCursor;

    for (let i = 0; i <= segs; i++) {
      const ti = tangents[i];
      if (i > 0) {
        const dotTN = vec3Dot(normal, ti);
        normal = vec3Norm(vec3Sub(normal, vec3Scale(ti, dotTN)));
        binormal = vec3Norm(vec3Cross(ti, normal));
      }
      const { p, t } = pts[i];
      const uMid = Math.abs(t - 0.5) * 2.0;
      let rad = radius;
      if (taperDirection) {
        // Organic directional taper: thicker at provider source (t=0) -> slender at consumer destination (t=1)
        const dirScale = 1.32 * (1.0 - t) + 0.52 * t;
        const waist = taperWaist ? (0.82 + 0.22 * Math.pow(uMid, 1.5)) : 1.0;
        rad = radius * dirScale * waist;
      } else if (taperWaist) {
        rad = radius * (0.62 + 0.54 * Math.pow(uMid, 1.7));
      }
      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = normal[0] * ca + binormal[0] * sa;
        const ny = normal[1] * ca + binormal[1] * sa;
        const nz = normal[2] * ca + binormal[2] * sa;
        positions.push(p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad);
        normals.push(nx, ny, nz);
        colors.push(col[0], col[1], col[2], col[3]);
        emissives.push(emis);
        pickIds.push(pickId);
        strataInfo.push(fromS, toS, t);
        vertexCursor++;
      }
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = ringBase + i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b);
        indices.push(b, a + 1, b + 1);
      }
    }

    if (addArrow) {
      const tArrow = 0.82;
      const tipPos = evalCubicBezier(p0, c1, c2, p1, Math.min(0.94, tArrow + 0.065));
      const baseCenter = evalCubicBezier(p0, c1, c2, p1, tArrow);
      const dir = evalCubicBezierTangent(p0, c1, c2, p1, tArrow);
      const aNorm = Math.abs(dir[1]) < 0.9 ? vec3Norm(vec3Cross(dir, [0, 1, 0])) : vec3Norm(vec3Cross(dir, [1, 0, 0]));
      const aBinorm = vec3Norm(vec3Cross(dir, aNorm));
      const coneR = radius * 1.55; // Whisper-fine architectural arrow tip, never bulky spears
      const coneBase = vertexCursor;

      positions.push(tipPos[0], tipPos[1], tipPos[2]);
      normals.push(dir[0], dir[1], dir[2]);
      colors.push(col[0], col[1], col[2], Math.min(1, col[3] * 1.15));
      emissives.push(Math.min(1.0, emis + 0.18));
      pickIds.push(pickId);
      strataInfo.push(fromS, toS, tArrow + 0.04);
      vertexCursor++;

      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const rx = aNorm[0] * ca + aBinorm[0] * sa;
        const ry = aNorm[1] * ca + aBinorm[1] * sa;
        const rz = aNorm[2] * ca + aBinorm[2] * sa;
        const sn = vec3Norm([rx * 0.85 + dir[0] * 0.52, ry * 0.85 + dir[1] * 0.52, rz * 0.85 + dir[2] * 0.52]);
        positions.push(baseCenter[0] + rx * coneR, baseCenter[1] + ry * coneR, baseCenter[2] + rz * coneR);
        normals.push(sn[0], sn[1], sn[2]);
        colors.push(col[0], col[1], col[2], Math.min(1, col[3] * 1.1));
        emissives.push(Math.min(1.0, emis + 0.12));
        pickIds.push(pickId);
        strataInfo.push(fromS, toS, tArrow);
        vertexCursor++;
      }
      for (let j = 0; j < radialSegs; j++) {
        indices.push(coneBase, coneBase + 1 + j + 1, coneBase + 1 + j);
      }
    }
  }

  for (const ed of edgeDefs) {
    const { from, to, c1: explicitC1, c2: explicitC2, radius, color, emissive, pickId, fromStratum, toStratum, style, bowSign, addArrow, taperWaist, taperDirection } = ed;
    const diff = vec3Sub(to, from);
    const dist = vec3Len(diff);
    if (dist < 1e-4) continue;

    let c1 = explicitC1;
    let c2 = explicitC2;
    if (!c1 || !c2) {
      const mid = vec3Scale(vec3Add(from, to), 0.5);
      const radialDir = vec3Norm([mid[0], 0.25, mid[2]]);
      const bowAmt = Math.min(0.65, dist * 0.22) * (bowSign || 1);
      c1 = [
        from[0] + diff[0] * 0.28 + radialDir[0] * bowAmt * 0.65,
        from[1] + diff[1] * 0.24 + 0.12 * (bowSign || 1),
        from[2] + diff[2] * 0.28 + radialDir[2] * bowAmt * 0.65,
      ];
      c2 = [
        from[0] + diff[0] * 0.72 + radialDir[0] * bowAmt * 0.65,
        from[1] + diff[1] * 0.76 + 0.12 * (bowSign || 1),
        from[2] + diff[2] * 0.72 + radialDir[2] * bowAmt * 0.65,
      ];
    }

    const useDirTaper = taperDirection !== undefined ? Boolean(taperDirection) : true;
    const showArrow = addArrow !== undefined ? Boolean(addArrow) : false;
    if (style === 'double_rail') {
      const perp = vec3Norm(vec3Cross(diff, [0, 1, 0]));
      const off = vec3Scale(perp, radius * 1.45);
      pushTubeCurve(vec3Add(from, off), vec3Add(c1, off), vec3Add(c2, off), vec3Add(to, off), radius * 0.68, color, emissive, pickId, fromStratum ?? 1.5, toStratum ?? 1.5, 0.03, 0.97, tubeSegs, showArrow, taperWaist, useDirTaper);
      pushTubeCurve(vec3Sub(from, off), vec3Sub(c1, off), vec3Sub(c2, off), vec3Sub(to, off), radius * 0.68, color, emissive, pickId, fromStratum ?? 1.5, toStratum ?? 1.5, 0.03, 0.97, tubeSegs, false, taperWaist, useDirTaper);
    } else if (style === 'segmented') {
      const dashes = 4;
      for (let d = 0; d < dashes; d++) {
        const ts = 0.04 + (d / dashes) * 0.90;
        const te = Math.min(0.96, ts + (0.62 / dashes) * 0.90);
        pushTubeCurve(from, c1, c2, to, radius, color, emissive, pickId, fromStratum ?? 1.5, toStratum ?? 1.5, ts, te, Math.max(3, Math.floor(tubeSegs / 3)), showArrow && d === dashes - 1, false, useDirTaper);
      }
    } else {
      pushTubeCurve(from, c1, c2, to, radius, color, emissive, pickId, fromStratum ?? 1.5, toStratum ?? 1.5, 0.03, 0.97, tubeSegs, showArrow, taperWaist, useDirTaper);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    emissives: new Float32Array(emissives),
    pickIds: new Float32Array(pickIds),
    strataInfo: new Float32Array(strataInfo),
    indices: new Uint32Array(indices),
    triangleCount: indices.length / 3,
  };
}

// ============================================================================
// Restrained Mineral Palette & Epistemic Classification
// ============================================================================

function hexToRgb01(hex) {
  const s = String(hex || '#7dd3fc').replace('#', '');
  if (s.length !== 6) return [0.49, 0.83, 0.99];
  return [
    parseInt(s.slice(0, 2), 16) / 255,
    parseInt(s.slice(2, 4), 16) / 255,
    parseInt(s.slice(4, 6), 16) / 255,
  ];
}

function classifyProofPosture(entity) {
  const f = entity?.fields || {};
  const app = String(f.proof_applicability || '').toLowerCase();
  const st = String(entity?.epistemic_state || '').toLowerCase();
  const flags = Array.isArray(entity?.epistemic_flags) ? entity.epistemic_flags : [];

  if (entity?.in_cycle || flags.includes('contradictory') || flags.includes('mismatched_fence') || flags.includes('revoked') || st === 'failed' || st === 'denied' || st === 'contradictory') {
    return 'error';
  }
  if (app === 'currently_applicable' || app === 'current_verified' || st === 'verified') {
    return 'verified';
  }
  if (app === 'historical_only' || app === 'stale_candidate' || app === 'unverified' || st === 'stale' || st === 'expired' || st === 'claimed_unverified' || flags.includes('stale') || flags.includes('unverified')) {
    return 'stale';
  }
  return 'neutral';
}

// Restrained studio mineral materials (cool titanium, frosted slate, warm silver-stone, smoked pewter)
function authorityColorRgb(authority) {
  switch (authority) {
    case 'canonical_record':
    case 'authoritative_operational': return [0.765, 0.816, 0.878]; // brushed titanium
    case 'immutable_history': return [0.604, 0.659, 0.741];         // smoked pewter
    case 'artifact_ref': return [0.690, 0.765, 0.835];              // cool platinum-slate
    case 'authored_input': return [0.824, 0.816, 0.792];            // warm alabaster stone
    case 'assertion': return [0.760, 0.725, 0.655];                 // muted warm limestone
    case 'advisory_knowledge': return [0.510, 0.573, 0.659];        // matte graphite-silver
    case 'derived_cache': return [0.576, 0.643, 0.725];             // frosted quartz
    default: return [0.490, 0.553, 0.635];                          // slate stone
  }
}

function edgeStyleForBasis(basis, inCycle) {
  if (inCycle) {
    return { color: [0.902, 0.290, 0.408, 0.82], radius: 0.015, emissive: 0.36, style: 'solid' };
  }
  switch (basis) {
    case 'explicit_fk':
      return { color: [0.645, 0.780, 0.895, 0.68], radius: 0.013, emissive: 0.16, style: 'solid' };
    case 'validated_ref':
      return { color: [0.345, 0.765, 0.625, 0.70], radius: 0.012, emissive: 0.18, style: 'solid' };
    case 'witnessed_effect':
      return { color: [0.655, 0.898, 0.960, 0.86], radius: 0.012, emissive: 0.38, style: 'double_rail' };
    case 'recorded_assertion':
      return { color: [0.875, 0.665, 0.275, 0.66], radius: 0.010, emissive: 0.16, style: 'segmented' };
    case 'potential_consequence':
      return { color: [0.685, 0.620, 0.855, 0.38], radius: 0.008, emissive: 0.10, style: 'solid' };
    case 'inferred_ref':
    default:
      return { color: [0.580, 0.645, 0.735, 0.34], radius: 0.007, emissive: 0.06, style: 'filament' };
  }
}

// ============================================================================
// Topology-Driven 3D Layout Bridge & Volumetric / Decompose Builders
// ============================================================================

// Strictly topology-driven: NEVER reads selectedId or markerMap for coordinates!
function buildSpecimen3DLayout(scene, degreeMap, markerMap, selectedId, maxFocalPerStratum = 24) {
  void degreeMap;
  void markerMap;
  void selectedId;
  void maxFocalPerStratum;

  const topology = computeTopologyLayout(scene);
  const placed = new Map();
  const list = [];

  for (const node of topology.nodes) {
    const e = node.entity;
    const st = STRATUM_LEVELS.find((s) => s.id === e.stratum) || STRATUM_LEVELS[2];
    const deg = node.degree;
    const isConnected = !node.isUnlinked;
    // Finely proportioned jewel-like specimen sizes (never chunky toy blocks!)
    const scale = isConnected
      ? Math.max(0.044, Math.min(0.102, 0.046 + Math.log2(1 + deg) * 0.0135 + (e.key?.kind === 'source_component' ? 0.012 : 0)))
      : 0.025;
    const rotY = Math.atan2(node.pos[2], node.pos[0]);
    const rec = {
      entity: e,
      stratum: st,
      stratumIndex: st.index,
      pos: node.pos,
      scale,
      rotY,
      isFocal: isConnected,
      isUnlinked: node.isUnlinked,
      degree: deg,
      regionId: node.regionId,
      neighborhoodId: node.neighborhoodId,
      componentId: node.componentId,
      sccId: node.sccId,
      sccSize: node.sccSize,
      inTopologicalCycle: node.inTopologicalCycle,
      polyhedron: AUTHORITY_POLYHEDRON_MAP[e.authority] || 'precision_sphere',
      proofPosture: classifyProofPosture(e),
      baseColor: authorityColorRgb(e.authority),
    };
    placed.set(e.canonical_id, rec);
    list.push(rec);
  }

  return { placed, list, topology };
}

// Topology-conforming 3D Voxel Lattice (quantized directly from actual 3D topology coordinates!)
function build3DVoxelLattice(scene, layoutList, measureId = 'entity_density') {
  const cells = new Map();
  const eventCounts = new Map();
  for (const ev of scene?.events || []) {
    if (ev.subject_id) eventCounts.set(ev.subject_id, (eventCounts.get(ev.subject_id) || 0) + 1);
  }

  const gridSize = 0.56;
  for (const rec of layoutList) {
    const gx = Math.round(rec.pos[0] / gridSize);
    const gy = Math.round(rec.pos[1] / gridSize);
    const gz = Math.round(rec.pos[2] / gridSize);
    const key = `${gx}:${gy}:${gz}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = {
        key,
        gx, gy, gz,
        stratumIndex: rec.stratumIndex,
        stratum: rec.stratum,
        regionId: rec.regionId,
        isUnlinked: Boolean(rec.isUnlinked),
        pos: [gx * gridSize, gy * gridSize, gz * gridSize],
        members: [],
        verified: 0,
        risk: 0,
        events: 0,
      };
      cells.set(key, cell);
    }
    cell.members.push(rec.entity);
    if (rec.proofPosture === 'verified') cell.verified++;
    const hasSevere = rec.inTopologicalCycle && rec.sccSize >= 2;
    if (hasSevere || rec.proofPosture === 'stale' || rec.entity.epistemic_flags?.includes('mismatched_fence')) cell.risk++;
    cell.events += eventCounts.get(rec.entity.key?.id) || 0;
  }

  let maxVal = 1;
  const out = [];
  for (const cell of cells.values()) {
    let val = 0;
    if (measureId === 'entity_density') val = cell.members.length;
    else if (measureId === 'event_activity') val = cell.events + cell.members.length * 0.25;
    else if (measureId === 'proof_coverage') val = cell.members.length > 0 ? cell.verified / cell.members.length : 0;
    else if (measureId === 'epistemic_risk') val = cell.risk;
    cell.rawValue = val;
    if (val > maxVal) maxVal = val;
    out.push(cell);
  }

  for (const cell of out) {
    const norm = measureId === 'proof_coverage'
      ? Math.max(0.08, Math.min(1.0, cell.rawValue))
      : Math.max(0.10, Math.min(1.0, Math.log2(1 + cell.rawValue) / Math.log2(1 + maxVal)));
    cell.intensity = norm;
    if (measureId === 'proof_coverage') {
      cell.color = cell.verified > 0 ? [0.204, 0.827, 0.600] : [0.560, 0.635, 0.725];
    } else if (measureId === 'epistemic_risk') {
      cell.color = cell.risk > 0 ? [0.902, 0.290, 0.408] : [0.460, 0.540, 0.640];
    } else if (measureId === 'event_activity') {
      cell.color = [0.490, 0.827, 0.988];
    } else {
      cell.color = cell.isUnlinked ? [0.45, 0.51, 0.60] : [0.64, 0.74, 0.85];
    }
  }
  return out;
}

// Direction B: Topology-Conforming Micro-Voxel Architectural Sculpture
function buildTopologyCrystallineVoxels(topology, layoutPlaced, regionPickIds) {
  const voxels = [];
  if (!topology || !topology.regions) return voxels;

  const pitch = 0.24;
  for (const reg of topology.regions) {
    if (reg.isUnlinked) continue;
    const regPick = regionPickIds.get(reg.id) || 0;
    const cellMap = new Map();

    for (const cid of reg.constituentIds) {
      const rec = layoutPlaced.get(cid);
      if (!rec) continue;
      const gx = Math.round(rec.pos[0] / pitch);
      const gy = Math.round(rec.pos[1] / pitch);
      const gz = Math.round(rec.pos[2] / pitch);
      const key = `${gx}:${gy}:${gz}`;
      let c = cellMap.get(key);
      if (!c) {
        c = { gx, gy, gz, count: 0, degreeSum: 0, verified: 0, stale: 0, severeCycle: 0 };
        cellMap.set(key, c);
      }
      c.count++;
      c.degreeSum += rec.degree || 0;
      if (rec.proofPosture === 'verified') c.verified++;
      if (rec.proofPosture === 'stale') c.stale++;
      if ((rec.inTopologicalCycle && rec.sccSize >= 2) || rec.entity.epistemic_flags?.includes('source_dependency_cycle') || rec.entity.epistemic_flags?.includes('mismatched_fence')) {
        c.severeCycle++;
      }
    }

    // Add subtle architectural plinth/crown micro-voxels around dense hubs so cores form sculpted faceted spires!
    const baseEntries = Array.from(cellMap.values());
    for (const cell of baseEntries) {
      const mass = Math.log2(1 + cell.count + cell.degreeSum * 0.28);
      const tierCount = reg.isPrimaryCore ? Math.min(3, Math.max(1, Math.round(mass * 0.65))) : (mass > 1.8 ? 2 : 1);
      for (let tier = 0; tier < tierCount; tier++) {
        const yOff = tier * pitch * 0.92;
        const shrink = 1.0 - tier * 0.14;
        const baseW = pitch * (0.86 + Math.min(0.28, mass * 0.08)) * shrink;
        const baseH = pitch * (0.78 + Math.min(0.65, mass * 0.18)) * shrink;

        let col = reg.isPrimaryCore
          ? [0.68, 0.76, 0.86]
          : [0.58, 0.65, 0.74];
        let emis = reg.isPrimaryCore ? 0.14 + tier * 0.06 : 0.09;
        if (cell.severeCycle > 0) {
          col = [0.85, 0.36, 0.46];
          emis = 0.28;
        } else if (cell.verified > 0) {
          col = [0.32, 0.78, 0.62];
          emis = 0.24;
        } else if (cell.stale > 0 && reg.isPrimaryCore) {
          col = [0.82, 0.67, 0.38];
          emis = 0.16;
        }

        voxels.push({
          pos: [cell.gx * pitch, cell.gy * pitch + yOff, cell.gz * pitch],
          scale: [baseW, baseH, baseW],
          rotY: 0,
          color: [col[0], col[1], col[2], reg.isPrimaryCore ? 0.46 : 0.34],
          emissive: emis,
          stratumIndex: 1.5,
          selected: false,
          pickId: regPick,
          regionId: reg.id,
        });
      }
    }
  }
  return voxels;
}

// Compute 3D Glass Chamber Monoliths (supports both legacy stratum drilldown & topology regions)
function build3DDecomposeChambers(scene, layoutList, decomposePath = []) {
  const chambers = [];
  const entityPlacements = new Map();

  if (decomposePath.length === 0) {
    const positions = [
      [-2.15, -1.25, 1.35],
      [2.15, -0.45, 1.35],
      [-2.15, 0.45, -1.35],
      [2.15, 1.25, -1.35],
    ];
    for (const st of STRATUM_LEVELS) {
      const members = layoutList.filter((r) => r.stratum.id === st.id);
      const center = positions[st.index];
      const w = 2.65, h = 1.45, d = 2.15;
      chambers.push({
        id: `chamber:${st.id}`,
        drillPath: [st.id],
        title: `${st.code} ${st.title}`,
        subtitle: `${members.length} records`,
        stratumIndex: st.index,
        center,
        size: [w, h, d],
        color: st.color,
        members,
      });
      const shown = members.slice(0, 18);
      const cols = Math.max(2, Math.ceil(Math.sqrt(shown.length)));
      shown.forEach((rec, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rows = Math.max(1, Math.ceil(shown.length / cols));
        const fx = cols <= 1 ? 0 : (col / (cols - 1) - 0.5) * (w * 0.72);
        const fz = rows <= 1 ? 0 : (row / (rows - 1) - 0.5) * (d * 0.68);
        const fy = ((idx % 3) - 1) * (h * 0.22);
        entityPlacements.set(rec.entity.canonical_id, {
          ...rec,
          pos: [center[0] + fx, center[1] + fy, center[2] + fz],
          scale: Math.min(0.11, rec.scale * 1.1),
          isFocal: true,
        });
      });
    }
  } else {
    const stratumId = decomposePath[0];
    const kindFilter = decomposePath[1] || null;
    const st = STRATUM_LEVELS.find((s) => s.id === stratumId) || STRATUM_LEVELS[0];
    const members = layoutList.filter((r) => r.stratum.id === st.id && (!kindFilter || r.entity.key?.kind === kindFilter));
    const byKind = new Map();
    for (const m of members) {
      const k = m.entity.key?.kind || 'other';
      if (!byKind.has(k)) byKind.set(k, []);
      byKind.get(k).push(m);
    }
    const groups = Array.from(byKind.entries()).sort((a, b) => b[1].length - a[1].length);
    const cols = Math.max(1, Math.ceil(Math.sqrt(groups.length)));
    const rows = Math.max(1, Math.ceil(groups.length / cols));
    groups.forEach(([kind, list], gIdx) => {
      const gx = gIdx % cols, gz = Math.floor(gIdx / cols);
      const cx = (gx - (cols - 1) / 2) * 2.8, cz = (gz - (rows - 1) / 2) * 2.4, cy = 0;
      const w = kindFilter ? 4.4 : 2.35, h = kindFilter ? 2.2 : 1.35, d = kindFilter ? 3.4 : 1.95;
      chambers.push({
        id: `chamber:${st.id}:${kind}`,
        drillPath: [st.id, kind],
        title: kind,
        subtitle: `${list.length} in ${st.title}`,
        stratumIndex: st.index,
        center: [cx, cy, cz],
        size: [w, h, d],
        color: st.color,
        members: list,
      });
      const shown = list.slice(0, kindFilter ? 48 : 14);
      const ic = Math.max(2, Math.ceil(Math.sqrt(shown.length)));
      const ir = Math.max(1, Math.ceil(shown.length / ic));
      shown.forEach((rec, idx) => {
        const c = idx % ic, r = Math.floor(idx / ic);
        const fx = ic <= 1 ? 0 : (c / (ic - 1) - 0.5) * (w * 0.72);
        const fz = ir <= 1 ? 0 : (r / (ir - 1) - 0.5) * (d * 0.68);
        const fy = ((idx % 3) - 1) * (h * 0.22);
        entityPlacements.set(rec.entity.canonical_id, {
          ...rec,
          pos: [cx + fx, cy + fy, cz + fz],
          scale: Math.min(0.12, rec.scale * 1.15),
          isFocal: true,
        });
      });
    });
  }
  return { chambers, entityPlacements };
}

// ============================================================================
// GLSL ES 3.00 Shaders (Studio Void, Mineral Glass, Organic Membranes, Tubes)
// ============================================================================

const BG_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.9999, 1.0);
}
`;

const BG_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uBgCenter;
uniform vec3 uBgEdge;
uniform vec3 uBgGlow;
uniform float uLightTheme;
out vec4 fragColor;
void main() {
  vec2 d = vUv - vec2(0.50, 0.46);
  d.x *= 1.18;
  float r = length(d);
  vec3 col = mix(uBgCenter, uBgEdge, smoothstep(0.0, 0.95, r));
  // Subtle gallery softbox zenith lift (never loud neon!)
  vec2 topD = vUv - vec2(0.55, 0.78);
  float softbox = exp(-dot(topD, topD) * 3.8);
  col += uBgGlow * softbox * (uLightTheme > 0.5 ? 0.04 : 0.075);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += grain * (1.0 / 255.0);
  fragColor = vec4(col, 1.0);
}
`;

// Instanced Lit 3D Polyhedra & Micro-Voxel Architecture Shader
const INSTANCED_LIT_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aInstPos;
layout(location = 3) in vec3 aInstScale;
layout(location = 4) in float aInstRotY;
layout(location = 5) in vec4 aInstColor;
layout(location = 6) in vec4 aInstMeta; // x=emissive, y=stratumIdx, z=selectedFlag, w=pickId

uniform mat4 uViewProj;
uniform float uExplode;
uniform vec4 uClipPlane;
uniform float uTime;
uniform float uReducedMotion;

out vec3 vWorldPos;
out vec3 vNormal;
out vec4 vColor;
out float vEmissive;
out float vSelected;
out float vClipDist;

void main() {
  float rot = aInstRotY + (uReducedMotion > 0.5 ? 0.0 : uTime * 0.045 * (aInstMeta.z > 0.5 ? 2.2 : 0.25));
  float c = cos(rot);
  float s = sin(rot);
  vec3 scaled = aPosition * aInstScale;
  vec3 rotated = vec3(scaled.x * c - scaled.z * s, scaled.y, scaled.x * s + scaled.z * c);
  vec3 rNorm = normalize(vec3(aNormal.x * c - aNormal.z * s, aNormal.y, aNormal.x * s + aNormal.z * c));

  float sIdx = aInstMeta.y;
  float dy = (sIdx - 1.5) * 0.56 * uExplode;
  float radBoost = 1.0 + 0.14 * uExplode;
  vec3 worldCenter = vec3(aInstPos.x * radBoost, aInstPos.y + dy, aInstPos.z * radBoost);
  vec3 worldPos = worldCenter + rotated;

  vWorldPos = worldPos;
  vNormal = rNorm;
  vColor = aInstColor;
  vEmissive = aInstMeta.x;
  vSelected = aInstMeta.z;
  vClipDist = dot(worldPos, uClipPlane.xyz) + uClipPlane.w;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

// Sculpted Intrinsic Organic Mineral Cluster Shader (Topology-Conformed RBF Surface)
const MEMBRANE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;

uniform mat4 uViewProj;
uniform vec3 uCenter;
uniform float uScale;
uniform float uOrganicSeed;
uniform vec4 uClipPlane;

out vec3 vWorldPos;
out vec3 vLocalPos;
out vec3 vNormal;
out float vClipDist;
out float vStrata;

void main() {
  vec3 localPos = aPosition * uScale;
  vec3 worldPos = uCenter + localPos;

  vWorldPos = worldPos;
  vLocalPos = localPos;
  vNormal = normalize(aNormal);
  vClipDist = dot(worldPos, uClipPlane.xyz) + uClipPlane.w;
  vStrata = sin(localPos.y * 13.5 + uOrganicSeed) * 0.5 + 0.5;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const MEMBRANE_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vLocalPos;
in vec3 vNormal;
in float vClipDist;
in float vStrata;

uniform vec3 uCamPos;
uniform vec4 uColor;
uniform float uOpacityScale;
uniform float uClipEnabled;
uniform float uLightTheme;
uniform float uCoreMode; // 0 = sculpted anisotropic mineral shell, 1 = inner mineral depth core

out vec4 fragColor;

void main() {
  if (uClipEnabled > 0.5 && vClipDist < 0.0) discard;

  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 Lkey = normalize(vec3(0.50, 0.84, 0.52));
  vec3 Lrim = normalize(vec3(-0.72, 0.38, -0.58));

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  // Crisp anisotropic mineral Fresnel (grazing contour highlights, crystal-clear interior)
  float fresnel = pow(1.0 - ndv, uCoreMode > 0.5 ? 2.1 : 2.85);
  float diff = max(dot(N, Lkey), 0.0);
  float rimDiff = max(dot(N, Lrim), 0.0);

  // Subtle anisotropic brushed highlight along sculpted mineral ridges
  vec3 T = normalize(cross(N, vec3(0.0, 1.0, 0.01)));
  vec3 H = normalize(Lkey + V);
  float tDotH = dot(T, H);
  float anisoSpec = pow(max(0.0, sqrt(max(0.0, 1.0 - tDotH * tDotH))), 42.0) * max(dot(N, H), 0.0);
  float crispSpec = pow(max(dot(N, H), 0.0), 72.0);

  vec3 base = uColor.rgb;
  vec3 rimHighlight = uLightTheme > 0.5
    ? mix(base * 0.48, vec3(0.20, 0.36, 0.56), 0.52)
    : mix(base, vec3(0.84, 0.92, 0.99), 0.58);

  // Subtle geological mineral micro-band modulation (never plastic soap bubble!)
  float bandMod = 0.93 + 0.14 * vStrata;
  vec3 col = base * bandMod * (0.28 + 0.56 * diff + 0.24 * rimDiff);
  col += rimHighlight * fresnel * (uLightTheme > 0.5 ? 0.62 : 0.96);
  col += vec3(0.94, 0.97, 1.0) * (anisoSpec * 0.22 + crispSpec * 0.34) * (uLightTheme > 0.5 ? 0.72 : 1.0);

  float alpha;
  if (uCoreMode > 0.5) {
    // Ultra-subtle inner depth mass: tapers cleanly toward edges
    alpha = uColor.a * uOpacityScale * (0.34 + 0.42 * ndv);
  } else {
    // Low-opacity interior depth falloff + crisp mineral silhouette rim
    alpha = uColor.a * uOpacityScale * (0.065 + fresnel * 1.42 + anisoSpec * 0.18 + crispSpec * 0.26);
  }

  if (uClipEnabled > 0.5) {
    float cutBand = 1.0 - smoothstep(0.0, 0.065, abs(vClipDist));
    col = mix(col, vec3(0.75, 0.94, 1.0), cutBand * 0.88);
    alpha = max(alpha, cutBand * 0.84);
  }

  fragColor = vec4(col, clamp(alpha, 0.0, 0.74));
}
`;

const MEMBRANE_PICK_FRAG = `#version 300 es
precision highp float;
in float vClipDist;
uniform float uClipEnabled;
uniform float uPickId;
out vec4 fragColor;
void main() {
  if (uClipEnabled > 0.5 && vClipDist < 0.0) discard;
  uint id = uint(uPickId + 0.5);
  if (id == 0u) discard;
  fragColor = vec4(float(id & 255u) / 255.0, float((id >> 8u) & 255u) / 255.0, float((id >> 16u) & 255u) / 255.0, 1.0);
}
`;

const LIT_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec4 vColor;
in float vEmissive;
in float vSelected;
in float vClipDist;

uniform vec3 uCamPos;
uniform float uClipEnabled;
uniform float uXRay;
uniform float uLightTheme;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uGlassMode; // 0 = mineral solid, 1 = frosted volumetric/chamber, 2 = crystalline micro-voxel
uniform float uOpacityScale;

out vec4 fragColor;

void main() {
  if (uClipEnabled > 0.5 && vClipDist < 0.0) discard;

  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vWorldPos);

  // Refined 3-point gallery studio lighting
  vec3 Lkey = normalize(vec3(0.52, 0.85, 0.48));
  vec3 Lrim = normalize(vec3(-0.72, 0.36, -0.60));
  vec3 Lfill = normalize(vec3(-0.24, -0.55, 0.78));

  float diffKey = max(dot(N, Lkey), 0.0);
  float diffRim = max(dot(N, Lrim), 0.0);
  float diffFill = max(dot(N, Lfill), 0.0);

  vec3 Hkey = normalize(Lkey + V);
  float specPow = uGlassMode > 1.5 ? 64.0 : 44.0;
  float specKey = pow(max(dot(N, Hkey), 0.0), specPow);
  vec3 Hrim = normalize(Lrim + V);
  float specRim = pow(max(dot(N, Hrim), 0.0), 28.0);

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.6);

  vec3 skyCol = uLightTheme > 0.5 ? vec3(0.96, 0.97, 0.99) : vec3(0.22, 0.28, 0.38);
  vec3 gndCol = uLightTheme > 0.5 ? vec3(0.78, 0.81, 0.86) : vec3(0.06, 0.08, 0.12);
  vec3 hemi = mix(gndCol, skyCol, N.y * 0.5 + 0.5);

  vec3 keyTint = uLightTheme > 0.5 ? vec3(1.0, 0.99, 0.97) : vec3(0.95, 0.97, 1.0);
  vec3 rimTint = uLightTheme > 0.5 ? vec3(0.32, 0.52, 0.78) : vec3(0.62, 0.78, 0.96);
  vec3 fillTint = uLightTheme > 0.5 ? vec3(0.88, 0.86, 0.83) : vec3(0.28, 0.30, 0.38);

  vec3 base = vColor.rgb;
  if (uLightTheme > 0.5 && uGlassMode < 0.5) {
    // Deepen mineral titanium/slate slightly on alabaster light backdrop for museum-grade contrast
    base = mix(base * 0.62, base, vEmissive * 0.8);
  }

  vec3 lit = base * (hemi * (uLightTheme > 0.5 ? 0.54 : 0.48)
    + keyTint * diffKey * 0.84
    + rimTint * diffRim * 0.28
    + fillTint * diffFill * 0.22);

  lit += keyTint * specKey * (uGlassMode > 1.5 ? 0.68 : (uLightTheme > 0.5 ? 0.36 : 0.48));
  lit += rimTint * specRim * 0.20;
  lit += mix(base, rimTint, 0.52) * fresnel * (uLightTheme > 0.5 ? 0.22 : 0.46);
  lit += base * vEmissive * (uLightTheme > 0.5 ? 0.25 : 0.52);

  if (vSelected > 0.5) {
    lit += vec3(0.49, 0.83, 0.99) * (0.28 + 0.42 * fresnel);
  }

  // Surgical luminous cross-section cut rim
  float cutBand = 0.0;
  if (uClipEnabled > 0.5) {
    cutBand = 1.0 - smoothstep(0.0, 0.065, abs(vClipDist));
    lit = mix(lit, vec3(0.76, 0.96, 1.0), cutBand * 0.92);
  }

  float camDist = length(uCamPos - vWorldPos);
  float fogAmt = 1.0 - exp(-max(0.0, camDist - 10.5) * uFogDensity);
  lit = mix(lit, uFogColor, clamp(fogAmt, 0.0, 0.45));

  float alpha = vColor.a * uOpacityScale;
  if (uGlassMode > 1.5) {
    // Direction B: Frosted crystalline micro-voxel with crisp bevel sheen
    float topCap = max(0.0, N.y) * 0.26;
    alpha = clamp(alpha * (0.42 + fresnel * 0.85 + topCap + specKey * 0.35), 0.03, 0.88);
  } else if (uGlassMode > 0.5) {
    // Translucent glass chamber / volumetric shell
    float topBoost = max(0.0, N.y) * 0.18;
    alpha = clamp(alpha * (0.36 + fresnel * 0.86 + topBoost), 0.04, 0.84);
  } else if (uXRay > 0.5 && vSelected < 0.5 && vEmissive < 0.45) {
    alpha = clamp(mix(0.10, 0.54, fresnel) * uOpacityScale, 0.06, 0.60);
    lit = mix(lit, rimTint * 1.12, fresnel * 0.42);
  }
  if (cutBand > 0.05) {
    alpha = max(alpha, 0.92);
  }

  fragColor = vec4(lit, alpha);
}
`;

const INSTANCED_PICK_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aInstPos;
layout(location = 3) in vec3 aInstScale;
layout(location = 4) in float aInstRotY;
layout(location = 5) in vec4 aInstColor;
layout(location = 6) in vec4 aInstMeta;

uniform mat4 uViewProj;
uniform float uExplode;
uniform vec4 uClipPlane;
uniform float uTime;
uniform float uReducedMotion;

out float vPickId;
out float vClipDist;

void main() {
  float rot = aInstRotY + (uReducedMotion > 0.5 ? 0.0 : uTime * 0.045 * (aInstMeta.z > 0.5 ? 2.2 : 0.25));
  float c = cos(rot);
  float s = sin(rot);
  vec3 scaled = aPosition * aInstScale;
  vec3 rotated = vec3(scaled.x * c - scaled.z * s, scaled.y, scaled.x * s + scaled.z * c);

  float sIdx = aInstMeta.y;
  float dy = (sIdx - 1.5) * 0.56 * uExplode;
  float radBoost = 1.0 + 0.14 * uExplode;
  vec3 worldCenter = vec3(aInstPos.x * radBoost, aInstPos.y + dy, aInstPos.z * radBoost);
  vec3 worldPos = worldCenter + rotated;

  vPickId = aInstMeta.w;
  vClipDist = dot(worldPos, uClipPlane.xyz) + uClipPlane.w;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const PICK_FRAG = `#version 300 es
precision highp float;
in float vPickId;
in float vClipDist;
uniform float uClipEnabled;
out vec4 fragColor;
void main() {
  if (uClipEnabled > 0.5 && vClipDist < 0.0) discard;
  uint id = uint(vPickId + 0.5);
  if (id == 0u) discard;
  float r = float(id & 255u) / 255.0;
  float g = float((id >> 8u) & 255u) / 255.0;
  float b = float((id >> 16u) & 255u) / 255.0;
  fragColor = vec4(r, g, b, 1.0);
}
`;

const TUBE_LIT_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in float aEmissive;
layout(location = 4) in float aPickId;
layout(location = 5) in vec3 aStrataInfo;

uniform mat4 uViewProj;
uniform float uExplode;
uniform vec4 uClipPlane;

out vec3 vWorldPos;
out vec3 vNormal;
out vec4 vColor;
out float vEmissive;
out float vSelected;
out float vClipDist;
out float vPickId;

void main() {
  float sInterp = mix(aStrataInfo.x, aStrataInfo.y, aStrataInfo.z);
  float dy = (sInterp - 1.5) * 0.56 * uExplode;
  float radBoost = 1.0 + 0.14 * uExplode;
  vec3 worldPos = vec3(aPosition.x * radBoost, aPosition.y + dy, aPosition.z * radBoost);

  vWorldPos = worldPos;
  vNormal = normalize(aNormal);
  vColor = aColor;
  vEmissive = aEmissive;
  vSelected = 0.0;
  vPickId = aPickId;
  vClipDist = dot(worldPos, uClipPlane.xyz) + uClipPlane.w;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const SLICE_QUAD_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aUv;
uniform mat4 uViewProj;
uniform int uSliceAxis;
uniform float uSlicePos;
uniform float uSliceSpan;
out vec2 vUv;
void main() {
  vUv = aUv;
  vec2 p = (aUv * 2.0 - 1.0) * uSliceSpan;
  vec3 wp = vec3(0.0);
  if (uSliceAxis == 1) wp = vec3(uSlicePos, p.y * 0.72, p.x);
  else if (uSliceAxis == 2) wp = vec3(p.x, uSlicePos, p.y);
  else wp = vec3(p.x, p.y * 0.72, uSlicePos);
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

const SLICE_QUAD_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec2 d = min(vUv, 1.0 - vUv);
  float edge = min(d.x, d.y);
  float border = 1.0 - smoothstep(0.0, 0.012, edge);
  vec2 grid = abs(fract(vUv * 12.0 - 0.5) - 0.5);
  float gLine = 1.0 - smoothstep(0.0, 0.028, min(grid.x, grid.y));
  vec3 col = mix(vec3(0.49, 0.83, 0.99), vec3(0.88, 0.97, 1.0), border);
  float alpha = 0.045 + gLine * 0.055 + border * 0.55;
  fragColor = vec4(col, alpha);
}
`;

// ============================================================================
// WebGL2 Scientific Engine Controller
// ============================================================================

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || 'unknown shader error';
    gl.deleteShader(sh);
    throw new Error(`GLSL compile error: ${log}`);
  }
  return sh;
}

function linkProgram(gl, vSrc, fSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'unknown link error';
    gl.deleteProgram(prog);
    throw new Error(`GLSL link error: ${log}`);
  }
  return prog;
}

function hashSeedNum(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 100.0;
}

class WebGL2SpecimenEngine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.onContextLost = opts.onContextLost || null;
    this.onContextRestored = opts.onContextRestored || null;
    this.gl = null;
    this.supported = false;
    this.contextLost = false;
    this.glRenderer = 'unavailable';
    this.glVendor = '';
    this.maxSamples = 0;

    this.baseDistance = 12.2;
    this.cam = {
      yaw: 0.54,
      pitch: 0.38,
      distance: 12.2,
      target: [0, 0, 0],
      targetYaw: 0.54,
      targetPitch: 0.38,
      targetDistance: 12.2,
      targetFocus: [0, 0, 0],
      projection: 'perspective',
    };

    this.state = {
      design: VISUAL_DESIGNS[opts.design] ? opts.design : 'mineral_manifold',
      mode: 'mesh', // 'mesh' | 'voxel' | 'decompose'
      quality: 'high',
      theme: 'dark',
      xray: false,
      stratumTint: false, // Optional overlay ONLY, never moves coordinates!
      explode: 0.0,
      targetExplode: 0.0,
      sliceAxis: 'off',
      slicePos: 0.0,
      voxelMeasure: 'entity_density',
      reducedMotion: false,
      selectedCanonicalId: null,
      selectedRegionId: null,
      hoveredCanonicalId: null,
      isolatedCanonicalId: null,
      decomposePath: [],
      drawerOpenOffset: 0,
    };

    this.viewport = { w: 1280, h: 780, dpr: 1 };
    this.viewProj = mat4Identity();
    this.invViewProj = mat4Identity();
    this.eyePos = [7, 5, 9];

    this.pickRegistry = new Map();
    this.topology = null;
    this.layoutPlaced = new Map();
    this.layoutList = [];
    this.chambers = [];
    this.voxelCells = [];
    this.macroMembranes = [];
    this.mesoMembranes = [];

    this.telemetry = {
      backend: 'webgl2',
      glRenderer: 'unavailable',
      fps: 0,
      frameTimesMs: [],
      frameTimeP50Ms: 0,
      frameTimeP95Ms: 0,
      drawCalls: 0,
      triangles: 0,
      instances: 0,
      layoutMs: 0,
      lastFrameAt: 0,
    };

    this.programs = {};
    this.geoms = {};
    this.instancedMeshes = {};
    this.symbolInstancedMeshes = {};
    this.laminaInstanced = null;
    this.crownInstanced = null;
    this.fileInstanced = null;
    this.macroTubeMesh = null;
    this.microTubeMesh = null;
    this.detailFileTubeMesh = null;
    this.detailSymbolTubeMesh = null;
    this.haloInstanced = null;
    this.voxelInstanced = null;
    this.crystalVoxelInstanced = null;
    this.mesoChamberInstanced = null;
    this.chamberInstanced = null;
    this.membraneVao = null;
    this.membraneIndexCount = 0;
    this.membraneTriCount = 0;
    this._sculptedHandles = [];
    this.sliceVao = null;
    this.pickFbo = null;
    this.pickTex = null;
    this.pickDepth = null;
    this.pickW = 0;
    this.pickH = 0;
    this.pickDirty = true;

    this._scene = null;
    this._cachedLayout = null;
    this._prevLayoutPlaced = null;
    this._morphActive = false;
    this._morphStartMs = 0;
    this._morphDurationMs = 380;
    this._activeDetail = null; // { canonicalId, detail, layout }
    this._selectedFilePath = null;
    this._selectedSymbolId = null;
    this._degreeMap = new Map();
    this._markerMap = new Map();
    this._neighborsById = new Map();
    this._activeHorizonSet = null;
    this._time = 0;
    this._lastTs = 0;

    this._bindContextEvents();
    this._initGL();
  }

  _resetGpuHandles() {
    this.programs = {};
    this.geoms = {};
    this.instancedMeshes = {};
    this.symbolInstancedMeshes = {};
    this.laminaInstanced = null;
    this.crownInstanced = null;
    this.fileInstanced = null;
    this.macroTubeMesh = null;
    this.microTubeMesh = null;
    this.detailFileTubeMesh = null;
    this.detailSymbolTubeMesh = null;
    this.haloInstanced = null;
    this.voxelInstanced = null;
    this.crystalVoxelInstanced = null;
    this.mesoChamberInstanced = null;
    this.chamberInstanced = null;
    this.membraneVao = null;
    this.membraneIndexCount = 0;
    this.membraneTriCount = 0;
    this._sculptedHandles = [];
    this.macroMembranes = [];
    this.mesoMembranes = [];
    this.sliceVao = null;
    this.pickFbo = null;
    this.pickTex = null;
    this.pickDepth = null;
    this.pickW = 0;
    this.pickH = 0;
    this.pickDirty = true;
  }

  _bindContextEvents() {
    if (!this.canvas) return;
    this._handleContextLost = (ev) => {
      ev.preventDefault();
      this.contextLost = true;
      this.supported = false;
      this._resetGpuHandles();
      this.telemetry.backend = '2d_fallback_context_lost';
      if (this.onContextLost) this.onContextLost(ev);
    };
    this._handleContextRestored = () => {
      this.contextLost = false;
      this._resetGpuHandles();
      this._initGL();
      if (this.supported) {
        if (typeof this.resize === 'function' && this.viewport) {
          this.resize(this.viewport.w, this.viewport.h, this.viewport.dpr);
        }
        if (this._scene) this.rebuildGeometry();
      }
      if (this.onContextRestored) this.onContextRestored();
    };
    this.canvas.addEventListener('webglcontextlost', this._handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._handleContextRestored, false);
  }

  _initGL() {
    if (!this.canvas) return;
    let gl = null;
    try {
      gl = this.canvas.getContext('webgl2', {
        antialias: true,
        alpha: false,
        depth: true,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch (_) {
      gl = null;
    }
    if (!gl) {
      this.supported = false;
      this.gl = null;
      this.telemetry.backend = '2d_fallback';
      return;
    }

    this.gl = gl;
    this.supported = true;
    this.telemetry.backend = 'webgl2';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.glRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER) || 'WebGL2');
    this.glVendor = dbg ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL)) : String(gl.getParameter(gl.VENDOR) || '');
    this.maxSamples = Number(gl.getParameter(gl.MAX_SAMPLES) || 0);
    this.telemetry.glRenderer = this.glRenderer;

    try {
      this.programs = {
        bg: linkProgram(gl, BG_VERT, BG_FRAG),
        instLit: linkProgram(gl, INSTANCED_LIT_VERT, LIT_FRAG),
        instPick: linkProgram(gl, INSTANCED_PICK_VERT, PICK_FRAG),
        tubeLit: linkProgram(gl, TUBE_LIT_VERT, LIT_FRAG),
        tubePick: linkProgram(gl, TUBE_LIT_VERT, PICK_FRAG),
        membraneLit: linkProgram(gl, MEMBRANE_VERT, MEMBRANE_FRAG),
        membranePick: linkProgram(gl, MEMBRANE_VERT, MEMBRANE_PICK_FRAG),
        sliceQuad: linkProgram(gl, SLICE_QUAD_VERT, SLICE_QUAD_FRAG),
      };

      const rawPoly = buildAllAuthorityGeometries();
      this.geoms = {
        ...rawPoly,
        torus: buildTorusGeometry(1.0, 0.026, 40, 10),
        laminaPlate: buildLaminaPlateGeometry(),
        crownCollar: buildCrownCollarGeometry(0.84, 1.12, 0.085),
        fileTablet: buildBeveledCubeGeometry(1.05, 0.56, 0.82, 0.20),
        voxelCube: buildBeveledCubeGeometry(0.47, 0.47, 0.47, 0.18),
        chamberBox: buildBeveledCubeGeometry(0.5, 0.5, 0.5, 0.06),
        smoothSphere: buildSmoothGeodesicSphereGeometry(3),
      };

      for (const type of POLYHEDRON_TYPES) {
        this.instancedMeshes[type] = this._createInstancedMeshHandle(this.geoms[type]);
        this.symbolInstancedMeshes[type] = this._createInstancedMeshHandle(this.geoms[type]);
      }
      this.laminaInstanced = this._createInstancedMeshHandle(this.geoms.laminaPlate);
      this.crownInstanced = this._createInstancedMeshHandle(this.geoms.crownCollar);
      this.fileInstanced = this._createInstancedMeshHandle(this.geoms.fileTablet);
      this.haloInstanced = this._createInstancedMeshHandle(this.geoms.torus);
      this.voxelInstanced = this._createInstancedMeshHandle(this.geoms.voxelCube);
      this.crystalVoxelInstanced = this._createInstancedMeshHandle(this.geoms.voxelCube);
      this.mesoChamberInstanced = this._createInstancedMeshHandle(this.geoms.chamberBox);
      this.chamberInstanced = this._createInstancedMeshHandle(this.geoms.chamberBox);

      this._createMembraneVao(this.geoms.smoothSphere);
      this._createSliceQuadVao();
      this._createEmptyVao();
    } catch (err) {
      this.supported = false;
      this.telemetry.backend = '2d_fallback_init_error';
      this.telemetry.initError = String(err?.message || err);
    }
  }

  _createEmptyVao() { this.emptyVao = this.gl.createVertexArray(); }

  _createMembraneVao(geom) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nb);
    gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.membraneVao = vao;
    this.membraneIndexCount = geom.indices.length;
    this.membraneTriCount = geom.triangleCount;
  }

  _createSculptedClusterHandle(geom) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = [];

    const pb = gl.createBuffer();
    buffers.push(pb);
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nb = gl.createBuffer();
    buffers.push(nb);
    gl.bindBuffer(gl.ARRAY_BUFFER, nb);
    gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    buffers.push(ib);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    const handle = { vao, buffers, indexCount: geom.indices.length, triangleCount: geom.triangleCount, shapeKind: geom.shapeKind };
    this._sculptedHandles.push(handle);
    return handle;
  }

  _disposeSculptedClusters() {
    if (!this.gl) { this._sculptedHandles = []; return; }
    const gl = this.gl;
    for (const h of this._sculptedHandles) {
      try {
        gl.deleteVertexArray(h.vao);
        for (const b of h.buffers) gl.deleteBuffer(b);
      } catch (_) {}
    }
    this._sculptedHandles = [];
  }

  _createSliceQuadVao() {
    const gl = this.gl;
    const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.sliceVao = vao;
  }

  _createInstancedMeshHandle(geom) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

    const instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    const stride = 15 * 4;
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0); gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 3 * 4); gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 6 * 4); gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 7 * 4); gl.vertexAttribDivisor(5, 1);
    gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, stride, 11 * 4); gl.vertexAttribDivisor(6, 1);
    gl.bindVertexArray(null);
    return { vao, instBuf, indexCount: geom.indices.length, triangleCount: geom.triangleCount, instanceCount: 0 };
  }

  _uploadInstances(handle, rows) {
    if (!this.gl || !handle) return;
    const gl = this.gl;
    const count = rows.length;
    handle.instanceCount = count;
    if (count === 0) return;
    const data = new Float32Array(count * 15);
    for (let i = 0; i < count; i++) {
      const r = rows[i];
      const o = i * 15;
      data[o + 0] = r.pos[0]; data[o + 1] = r.pos[1]; data[o + 2] = r.pos[2];
      data[o + 3] = r.scale[0]; data[o + 4] = r.scale[1]; data[o + 5] = r.scale[2];
      data[o + 6] = r.rotY || 0;
      data[o + 7] = r.color[0]; data[o + 8] = r.color[1]; data[o + 9] = r.color[2]; data[o + 10] = r.color[3];
      data[o + 11] = r.emissive || 0;
      data[o + 12] = r.stratumIndex ?? 1.5;
      data[o + 13] = r.selected ? 1.0 : 0.0;
      data[o + 14] = r.pickId || 0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, handle.instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  }

  _ensurePickFbo(w, h) {
    if (!this.gl) return;
    const gl = this.gl;
    const pw = Math.max(64, Math.min(1600, Math.round(w)));
    const ph = Math.max(64, Math.min(1200, Math.round(h)));
    if (this.pickFbo && this.pickW === pw && this.pickH === ph) return;
    if (this.pickFbo) gl.deleteFramebuffer(this.pickFbo);
    if (this.pickTex) gl.deleteTexture(this.pickTex);
    if (this.pickDepth) gl.deleteRenderbuffer(this.pickDepth);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, pw, ph);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.pickFbo = fbo; this.pickTex = tex; this.pickDepth = depth;
    this.pickW = pw; this.pickH = ph;
    this.pickDirty = true;
  }

  resize(width, height, deviceDpr = 1) {
    const preset = QUALITY_PRESETS[this.state.quality] || QUALITY_PRESETS.high;
    const dpr = Math.min(Math.max(1, deviceDpr), preset.maxDpr);
    const w = Math.max(320, Math.round(width));
    const h = Math.max(240, Math.round(height));
    this.viewport = { w, h, dpr };
    if (this.canvas) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = '100%';
      this.canvas.style.height = '100%';
    }
    if (this.supported) this._ensurePickFbo(w, h);
    this.pickDirty = true;
  }

  setScene(scene, { degreeMap, markerMap, neighborsById, activeHorizonSet, refitCamera = false, animateMorph = false } = {}) {
    const prevScene = this._scene;
    const prevPlaced = this._cachedLayout?.placed || null;
    const sameRepo = Boolean(
      prevScene && scene
      && prevScene.source?.repo_scope
      && prevScene.source.repo_scope === scene.source?.repo_scope
      && prevScene.source?.mode === scene.source?.mode,
    );
    const isNewScene = this._scene !== scene || !this._cachedLayout;
    this._scene = scene;
    this._degreeMap = degreeMap || new Map();
    this._markerMap = markerMap || new Map();
    this._neighborsById = neighborsById || new Map();
    this._activeHorizonSet = activeHorizonSet || null;

    if (isNewScene) {
      // Compute pure topology-driven 3D layout ONCE per scene snapshot (zero non-topological drift!)
      this._cachedLayout = buildSpecimen3DLayout(scene);
      this.topology = this._cachedLayout.topology;
      this.telemetry.layoutMs = this.topology?.layoutMs || 0;
      const connR = this.topology?.bounds?.connectedRadius || 3.4;
      this.baseDistance = Math.max(8.2, Math.min(20.5, connR * 2.15 + 1.8));
      if (refitCamera || this._time < 0.25) {
        this.resetCamera(true);
      }
      if (animateMorph && sameRepo && prevPlaced && prevPlaced.size > 0 && !this.state.reducedMotion) {
        this._prevLayoutPlaced = prevPlaced;
        this._morphActive = true;
        this._morphStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      } else {
        this._prevLayoutPlaced = null;
        this._morphActive = false;
      }
      if (!sameRepo) {
        this._activeDetail = null;
        this._selectedFilePath = null;
        this._selectedSymbolId = null;
      }
    }
    this.rebuildGeometry();
  }

  setComponentDetail(canonicalId, detailPayload, { selectedFilePath = null, selectedSymbolId = null } = {}) {
    if (!canonicalId || !detailPayload) {
      this._activeDetail = null;
      this._selectedFilePath = null;
      this._selectedSymbolId = null;
      if (this._scene) this.rebuildGeometry();
      return null;
    }
    const rec = this.layoutPlaced.get(canonicalId) || this._cachedLayout?.placed?.get(canonicalId);
    if (!rec) return null;
    const layout = buildComponentDetail3DLayout(rec.pos, detailPayload, rec.scale);
    this._activeDetail = { canonicalId, detail: detailPayload, layout, anchorPos: rec.pos };
    this._selectedFilePath = selectedFilePath;
    this._selectedSymbolId = selectedSymbolId;
    if (this._scene) this.rebuildGeometry();
    return layout;
  }

  setSelectedDetailTarget(filePath, symbolId) {
    this._selectedFilePath = filePath || null;
    this._selectedSymbolId = symbolId || null;
    if (this._scene) this.rebuildGeometry();
  }

  findNearestModuleToFocus() {
    if (!this.layoutList || this.layoutList.length === 0) return null;
    if (this.state.selectedCanonicalId && this.layoutPlaced.has(this.state.selectedCanonicalId)) {
      const sel = this.layoutPlaced.get(this.state.selectedCanonicalId);
      if (sel?.entity?.key?.kind === 'source_component') return sel;
    }
    const tgt = this.cam.target;
    let best = null;
    let bestD = Infinity;
    for (const rec of this.layoutList) {
      if (rec.entity?.key?.kind !== 'source_component') continue;
      const d = Math.hypot(rec.pos[0] - tgt[0], rec.pos[1] - tgt[1], rec.pos[2] - tgt[2]);
      if (d < bestD) { bestD = d; best = rec; }
    }
    return best;
  }

  updateState(partial) {
    let needRebuild = false;
    const rebuildKeys = [
      'design', 'mode', 'quality', 'stratumTint',
      'selectedCanonicalId', 'selectedRegionId', 'hoveredCanonicalId',
      'isolatedCanonicalId', 'voxelMeasure', 'decomposePath',
    ];
    for (const [k, v] of Object.entries(partial || {})) {
      if (k === 'explode') {
        this.state.targetExplode = Math.max(0, Math.min(1, Number(v) || 0));
        if (this.state.reducedMotion) this.state.explode = this.state.targetExplode;
      } else if (k === 'projection') {
        this.cam.projection = v === 'orthographic' ? 'orthographic' : 'perspective';
      } else if (k === 'design') {
        const nextD = VISUAL_DESIGNS[v] ? v : 'mineral_manifold';
        if (this.state.design !== nextD) {
          this.state.design = nextD;
          needRebuild = true;
        }
      } else {
        if (rebuildKeys.includes(k) && this.state[k] !== v) needRebuild = true;
        this.state[k] = v;
      }
    }
    if (partial && 'quality' in partial) {
      this.resize(this.viewport.w, this.viewport.h, window.devicePixelRatio || 1);
    }
    if (needRebuild && this._scene) this.rebuildGeometry();
    this.pickDirty = true;
  }

  orbitBy(dYaw, dPitch) {
    this.cam.targetYaw += dYaw;
    this.cam.targetPitch = Math.max(-1.25, Math.min(1.25, this.cam.targetPitch + dPitch));
    if (this.state.reducedMotion) {
      this.cam.yaw = this.cam.targetYaw;
      this.cam.pitch = this.cam.targetPitch;
    }
    this.pickDirty = true;
  }

  panBy(dxCss, dyCss) {
    const scale = (this.cam.targetDistance / Math.max(300, this.viewport.h)) * 1.15;
    const cy = Math.cos(this.cam.yaw);
    const sy = Math.sin(this.cam.yaw);
    const right = [cy, 0, -sy];
    const limit = Math.max(9, (this.topology?.bounds?.radius || 6) * 1.3);
    this.cam.targetFocus = [
      Math.max(-limit, Math.min(limit, this.cam.targetFocus[0] - right[0] * dxCss * scale)),
      Math.max(-limit * 0.7, Math.min(limit * 0.7, this.cam.targetFocus[1] + dyCss * scale)),
      Math.max(-limit, Math.min(limit, this.cam.targetFocus[2] - right[2] * dxCss * scale)),
    ];
    if (this.state.reducedMotion) this.cam.target = [...this.cam.targetFocus];
    this.pickDirty = true;
  }

  zoomBy(factor) {
    const minDist = 1.05;
    const maxDist = Math.max(26.0, this.baseDistance * 2.4);
    this.cam.targetDistance = Math.max(minDist, Math.min(maxDist, this.cam.targetDistance / factor));
    if (this.state.reducedMotion) this.cam.distance = this.cam.targetDistance;
    this.pickDirty = true;
  }

  focusOnWorldPoint(pt, distance = 5.4) {
    this.cam.targetFocus = [pt[0], pt[1], pt[2]];
    this.cam.targetDistance = Math.max(1.1, Math.min(24.0, distance));
    if (this.state.reducedMotion) {
      this.cam.target = [...this.cam.targetFocus];
      this.cam.distance = this.cam.targetDistance;
    }
    this.pickDirty = true;
  }

  focusOnRegion(regionId) {
    const reg = (this.topology?.regions || []).find((r) => r.id === regionId);
    if (!reg) return false;
    const dist = Math.max(3.4, Math.min(9.5, reg.radius * 3.15 + 1.2));
    this.focusOnWorldPoint(reg.centroid, dist);
    return true;
  }

  focusOnCanonicalId(canonicalId, distance = 3.2) {
    const rec = this.layoutPlaced.get(canonicalId);
    if (!rec) return false;
    const wp = computeExplodedWorldPos(rec.pos, rec.stratumIndex, this.state.explode);
    this.focusOnWorldPoint(wp, distance);
    return true;
  }

  setCameraImmediate({ yaw, pitch, distance, target, projection } = {}) {
    if (Number.isFinite(yaw)) { this.cam.yaw = yaw; this.cam.targetYaw = yaw; }
    if (Number.isFinite(pitch)) { this.cam.pitch = pitch; this.cam.targetPitch = pitch; }
    if (Number.isFinite(distance)) { this.cam.distance = distance; this.cam.targetDistance = distance; }
    if (Array.isArray(target) && target.length === 3) {
      this.cam.target = [...target];
      this.cam.targetFocus = [...target];
    }
    if (projection === 'perspective' || projection === 'orthographic') {
      this.cam.projection = projection;
    }
    this.pickDirty = true;
  }

  resetCamera(immediate = false) {
    this.cam.targetYaw = 0.54;
    this.cam.targetPitch = 0.38;
    this.cam.targetDistance = this.baseDistance;
    this.cam.targetFocus = [0, 0, 0];
    if (immediate || this.state.reducedMotion) {
      this.cam.yaw = this.cam.targetYaw;
      this.cam.pitch = this.cam.targetPitch;
      this.cam.distance = this.cam.targetDistance;
      this.cam.target = [...this.cam.targetFocus];
    }
    this.pickDirty = true;
  }

  getZoomRatio() {
    return this.baseDistance / Math.max(1.05, this.cam.distance);
  }

  getSemanticLOD() {
    return computeSemanticZoomWeights(this.getZoomRatio());
  }

  rebuildGeometry() {
    if (!this._scene || !this.supported || !this._cachedLayout) return;
    const preset = QUALITY_PRESETS[this.state.quality] || QUALITY_PRESETS.high;
    const baseLayout = this._cachedLayout;
    const topology = baseLayout.topology;
    this.topology = topology;

    this.pickRegistry.clear();
    let nextPickId = 1;

    let activePlaced = baseLayout.placed;
    let activeList = baseLayout.list;
    this.chambers = [];
    this.voxelCells = [];

    if (this.state.mode === 'decompose') {
      const dec = build3DDecomposeChambers(this._scene, baseLayout.list, this.state.decomposePath);
      this.chambers = dec.chambers;
      activePlaced = dec.entityPlacements;
      activeList = Array.from(dec.entityPlacements.values());
    } else if (this.state.mode === 'voxel') {
      this.voxelCells = build3DVoxelLattice(this._scene, baseLayout.list, this.state.voxelMeasure);
    }

    this.layoutPlaced = activePlaced;
    this.layoutList = activeList;

    // Register pick IDs for every Macro Region
    const regionPickIds = new Map();
    for (const reg of topology.regions || []) {
      const pickId = nextPickId++;
      regionPickIds.set(reg.id, pickId);
      this.pickRegistry.set(pickId, {
        kind: 'region',
        regionId: reg.id,
        region: reg,
        label: reg.label,
        meta: `${reg.constituentCount} records · ${reg.groupingBasis.replace(/_/g, ' ')}`,
      });
    }

    // Build Sculpted Intrinsic Organic Mineral Cluster Formations (replaces uniform ellipsoids!)
    this._disposeSculptedClusters();
    this.macroMembranes = [];
    this.mesoMembranes = [];
    const selectedRegionId = this.state.selectedRegionId;
    const selectedId = this.state.selectedCanonicalId;
    const hoveredId = this.state.hoveredCanonicalId;
    const isolatedId = this.state.isolatedCanonicalId;
    const focusId = hoveredId || selectedId;

    const paletteCore = [
      [0.56, 0.72, 0.86], // cool titanium-blue mineral
      [0.50, 0.74, 0.78], // frosted mineral teal
      [0.64, 0.69, 0.85], // silver periwinkle-slate
      [0.52, 0.76, 0.68], // muted botanical quartz
      [0.68, 0.72, 0.79], // warm platinum slate
    ];

    if (this.state.mode !== 'decompose') {
      let coreIdx = 0;
      for (const reg of topology.regions || []) {
        if (reg.isUnlinked || !reg.covAxes) continue;
        const memberRecs = reg.constituentIds.map((id) => activePlaced.get(id)).filter(Boolean);
        const hasSevereCycle = memberRecs.some((r) =>
          (r.inTopologicalCycle && r.sccSize >= 2) || r.entity.epistemic_flags?.includes('source_dependency_cycle'),
        );
        let tint;
        if (reg.isPrimaryCore) {
          tint = paletteCore[coreIdx % paletteCore.length];
          coreIdx++;
        } else {
          tint = [0.55, 0.62, 0.72];
        }
        if (hasSevereCycle && reg.isPrimaryCore) {
          tint = [tint[0] * 0.74 + 0.24, tint[1] * 0.76 + 0.08, tint[2] * 0.76 + 0.12];
        }
        const isSelReg = selectedRegionId === reg.id;
        if (isSelReg) {
          tint = [0.49, 0.83, 0.99];
        }
        const sculptedGeom = buildIntrinsicClusterMesh(memberRecs, reg, 3);
        const handle = this._createSculptedClusterHandle(sculptedGeom);
        this.macroMembranes.push({
          region: reg,
          center: reg.covAxes.centroid,
          handle,
          shapeKind: sculptedGeom.shapeKind,
          seed: hashSeedNum(reg.id),
          isPrimaryCore: Boolean(reg.isPrimaryCore),
          color: [tint[0], tint[1], tint[2], isSelReg ? 0.36 : (reg.isPrimaryCore ? 0.28 : 0.16)],
          coreColor: [tint[0] * 0.84, tint[1] * 0.88, tint[2] * 0.94, reg.isPrimaryCore ? 0.11 : 0.0],
          pickId: regionPickIds.get(reg.id) || 0,
        });
      }

      // Sculpted Meso Neighborhood Mineral Sub-formations (revealed cleanly at Meso zoom!)
      const mesoChamberRows = [];
      for (const nb of topology.neighborhoods || []) {
        if (nb.groupingBasis === 'unlinked_observations' || !nb.covAxes || nb.constituentCount < 3) continue;
        const nbRecs = nb.constituentIds.map((id) => activePlaced.get(id)).filter(Boolean);
        const isCyc = nb.groupingBasis === 'scc_cycle_ring';
        const tint = isCyc ? [0.88, 0.34, 0.44] : [0.64, 0.78, 0.90];
        const sculptedNb = buildIntrinsicClusterMesh(nbRecs, nb, 2);
        const nbHandle = this._createSculptedClusterHandle(sculptedNb);
        this.mesoMembranes.push({
          nb,
          center: nb.covAxes.centroid,
          handle: nbHandle,
          seed: hashSeedNum(nb.id),
          color: [tint[0], tint[1], tint[2], 0.19],
        });
        const [a0] = nb.covAxes.axes;
        const [r0, r1, r2] = nb.covAxes.radii;
        mesoChamberRows.push({
          pos: nb.covAxes.centroid,
          scale: [r0 * 1.55, r1 * 1.45, r2 * 1.55],
          rotY: Math.atan2(a0[2], a0[0]),
          color: [tint[0], tint[1], tint[2], 0.18],
          emissive: 0.16,
          stratumIndex: 1.5,
          selected: false,
          pickId: regionPickIds.get(nb.regionId) || 0,
        });
      }
      this._uploadInstances(this.mesoChamberInstanced, mesoChamberRows);

      // Direction B retained for compatibility if explicitly requested via query param
      if (this.state.design === 'crystalline_volume') {
        const crystalRows = buildTopologyCrystallineVoxels(topology, activePlaced, regionPickIds);
        this._uploadInstances(this.crystalVoxelInstanced, crystalRows);
      } else {
        this._uploadInstances(this.crystalVoxelInstanced, []);
      }
    } else {
      this._uploadInstances(this.mesoChamberInstanced, []);
      this._uploadInstances(this.crystalVoxelInstanced, []);
    }

    // Focus / Lineage Highlight Sets
    const lineageNodes = new Set();
    const lineageEdges = new Set();
    if (focusId) {
      lineageNodes.add(focusId);
      for (const n of this._neighborsById.get(focusId) || []) {
        lineageNodes.add(n.otherID);
        lineageEdges.add(n.edge.edge_id);
      }
    }
    const isolatedNodes = new Set();
    if (isolatedId) {
      isolatedNodes.add(isolatedId);
      for (const n of this._neighborsById.get(isolatedId) || []) isolatedNodes.add(n.otherID);
    }

    // Group entities by authority polyhedron type + build intrinsic byte-height, lamina stacks, & interface crown collars!
    const buckets = {};
    for (const type of POLYHEDRON_TYPES) buckets[type] = [];
    const laminaRows = [];
    const crownRows = [];
    const haloRows = [];
    this._baseEntityDescriptors = [];

    let unlinkedShown = 0;
    for (const rec of activeList) {
      if (rec.isUnlinked && rec.entity.canonical_id !== selectedId && rec.entity.canonical_id !== hoveredId) {
        if (unlinkedShown >= preset.maxBgCrystals) continue;
        unlinkedShown++;
      }

      const e = rec.entity;
      const isSelected = e.canonical_id === selectedId;
      const isHovered = e.canonical_id === hoveredId;
      const inRegionSel = !selectedRegionId || rec.regionId === selectedRegionId;
      const inLineage = !focusId || lineageNodes.has(e.canonical_id);
      const inIsolated = !isolatedId || isolatedNodes.has(e.canonical_id);
      const inHorizon = !this._activeHorizonSet || this._activeHorizonSet.size === 0 || this._activeHorizonSet.has(e.key?.id) || isSelected;

      const pickId = nextPickId++;
      this.pickRegistry.set(pickId, {
        kind: 'entity',
        canonicalId: e.canonical_id,
        entity: e,
        regionId: rec.regionId,
        label: e.label || e.key?.id,
        meta: `${e.key?.kind || 'record'} · ${rec.proofPosture}`,
      });

      let alpha = rec.isUnlinked ? 0.42 : 0.96;
      if (!inIsolated) alpha *= 0.14;
      else if (focusId && !inLineage) alpha *= 0.24;
      else if (selectedRegionId && !inRegionSel) alpha *= 0.28;
      if (!inHorizon) alpha *= 0.22;
      if (this.state.mode === 'voxel' && !isSelected && !isHovered) alpha *= 0.36;

      // Restrained Mineral Base + Optional Stratum Tint + Pinpoint Epistemic Accents ONLY
      let col = this.state.stratumTint ? [...rec.stratum.color] : [...rec.baseColor];
      let emis = rec.isUnlinked ? 0.04 : 0.12;

      const flags = Array.isArray(e.epistemic_flags) ? e.epistemic_flags : [];
      const isGenuineCycleOrFault =
        (rec.inTopologicalCycle && rec.sccSize >= 2)
        || flags.includes('source_dependency_cycle')
        || flags.includes('mismatched_fence')
        || flags.includes('contradictory')
        || flags.includes('revoked')
        || ['failed', 'denied', 'contradictory'].includes(String(e.epistemic_state || '').toLowerCase());

      if (rec.proofPosture === 'verified') {
        col = [0.204, 0.827, 0.600]; // quiet botanical jade
        emis = 0.26;
      } else if (isGenuineCycleOrFault) {
        col = [0.902, 0.290, 0.408]; // refined carmine-rose
        emis = 0.34;
      } else if (rec.proofPosture === 'stale' && !rec.isUnlinked && e.key?.kind !== 'agent') {
        col = [0.886, 0.659, 0.235]; // warm muted amber on genuine stale/unverified proofs
        emis = 0.22;
      }

      if (isSelected || isHovered) {
        col = [0.490, 0.827, 0.988]; // soft ice-blue active focus
        emis = 0.56;
        alpha = 1.0;
      }

      // Intrinsically meaningful module architectural form:
      // - Height encodes log2(1 + committed_source_bytes)
      // - Multi-file modules (file_count >= 2) render as stratified beveled lamina stacks (clamp 2..6 plates)
      // - Interface-exposing modules carry a delicate anodized crown collar!
      const s = rec.scale * (isSelected ? 1.28 : (isHovered ? 1.15 : 1.0));
      const flds = e.fields || {};
      const srcBytes = Number(flds.source_bytes || 0);
      const fileCount = Number(flds.file_count || 0);
      const ifaceCount = Array.isArray(flds.interfaces) ? flds.interfaces.length : 0;
      const isCodeMod = e.key?.kind === 'source_component' && srcBytes > 0;
      const byteHeightMult = isCodeMod
        ? Math.max(0.82, Math.min(2.45, 0.72 + Math.log2(1 + srcBytes / 512) * 0.26))
        : 1.0;
      const scaleVec = [s, s * byteHeightMult, s];
      const laminaCount = isCodeMod && fileCount >= 2 ? Math.max(2, Math.min(6, Math.round(Math.log2(1 + fileCount) * 1.45))) : 0;

      this._baseEntityDescriptors.push({
        canonicalId: e.canonical_id,
        polyhedron: rec.polyhedron,
        pos: rec.pos,
        scaleVec,
        baseRadius: s,
        rotY: rec.rotY,
        color: [col[0], col[1], col[2], alpha],
        emissive: emis,
        stratumIndex: rec.stratumIndex,
        selected: isSelected || isHovered,
        pickId,
        laminaCount,
        ifaceCount,
      });

      if (laminaCount >= 2 && !rec.isUnlinked) {
        const stackTotalH = scaleVec[1] * 1.46;
        const plateH = (stackTotalH / laminaCount) * 0.58;
        for (let li = 0; li < laminaCount; li++) {
          const frac = (li / (laminaCount - 1)) - 0.5;
          const taper = 1.04 - Math.abs(frac) * 0.12;
          laminaRows.push({
            pos: [rec.pos[0], rec.pos[1] + frac * stackTotalH, rec.pos[2]],
            scale: [s * taper, Math.max(0.015, plateH), s * taper],
            rotY: rec.rotY + li * 0.08,
            color: [col[0] * (0.90 + 0.12 * (li / laminaCount)), col[1] * (0.90 + 0.12 * (li / laminaCount)), col[2] * (0.92 + 0.10 * (li / laminaCount)), alpha],
            emissive: emis + (li === laminaCount - 1 ? 0.06 : 0.0),
            stratumIndex: rec.stratumIndex,
            selected: isSelected || isHovered,
            pickId,
          });
        }
      } else {
        buckets[rec.polyhedron].push({
          pos: rec.pos,
          scale: scaleVec,
          rotY: rec.rotY,
          color: [col[0], col[1], col[2], alpha],
          emissive: emis,
          stratumIndex: rec.stratumIndex,
          selected: isSelected || isHovered,
          pickId,
        });
      }

      if (ifaceCount > 0 && !rec.isUnlinked) {
        const crownY = rec.pos[1] + scaleVec[1] * (laminaCount >= 2 ? 0.88 : 1.06);
        const crownR = s * Math.min(1.24, 0.98 + ifaceCount * 0.04);
        crownRows.push({
          pos: [rec.pos[0], crownY, rec.pos[2]],
          scale: [crownR, s * 0.34, crownR],
          rotY: rec.rotY,
          color: isSelected ? [0.68, 0.92, 1.0, 0.96] : [0.80, 0.89, 0.98, alpha * 0.88],
          emissive: isSelected ? 0.62 : 0.28,
          stratumIndex: rec.stratumIndex,
          selected: isSelected || isHovered,
          pickId,
        });
      }

      // Whisper-quiet pinpoint 3D halos ONLY for verified proofs, active selection, or supervisory markers (NO Saturn spam!)
      const marker = this._markerMap.get(e.canonical_id);
      if (!rec.isUnlinked && rec.proofPosture === 'verified') {
        haloRows.push({
          pos: rec.pos,
          scale: [s * 1.55, s * 1.55, s * 1.55],
          rotY: rec.rotY,
          color: [0.204, 0.827, 0.600, alpha * 0.72],
          emissive: 0.45,
          stratumIndex: rec.stratumIndex,
          selected: isSelected,
          pickId: 0,
        });
      }
      if (marker && !rec.isUnlinked) {
        const mc = hexToRgb01(marker.color);
        haloRows.push({
          pos: rec.pos,
          scale: [s * 1.85, s * 1.85, s * 1.85],
          rotY: rec.rotY,
          color: [mc[0], mc[1], mc[2], 0.84],
          emissive: 0.62,
          stratumIndex: rec.stratumIndex,
          selected: true,
          pickId: 0,
        });
      }
      if (isSelected) {
        haloRows.push({
          pos: rec.pos,
          scale: [s * 2.15, s * 2.15, s * 2.15],
          rotY: 0,
          color: [0.490, 0.827, 0.988, 0.92],
          emissive: 0.72,
          stratumIndex: rec.stratumIndex,
          selected: true,
          pickId: 0,
        });
      }
    }

    for (const type of POLYHEDRON_TYPES) {
      this._uploadInstances(this.instancedMeshes[type], buckets[type]);
    }
    this._uploadInstances(this.laminaInstanced, laminaRows);
    this._uploadInstances(this.crownInstanced, crownRows);
    this._uploadInstances(this.haloInstanced, haloRows);

    // Build Micro (Committed Source Files) & Deep Micro (Declared Symbols) 3D instances when active!
    const fileRows = [];
    const symBuckets = {};
    for (const type of POLYHEDRON_TYPES) symBuckets[type] = [];
    const detailFileEdgeDefs = [];
    const detailSymEdgeDefs = [];

    if (this._activeDetail && this._activeDetail.layout && this.state.mode === 'mesh') {
      const det = this._activeDetail.detail;
      const dLay = this._activeDetail.layout;
      const compCid = this._activeDetail.canonicalId;
      const anchor = this._activeDetail.anchorPos;

      for (const fItem of dLay.files) {
        const f = fItem.file;
        const isSelFile = this._selectedFilePath === f.file_path;
        const pickId = nextPickId++;
        this.pickRegistry.set(pickId, {
          kind: 'file',
          canonicalId: compCid,
          componentId: det.component_id,
          filePath: f.file_path,
          file: f,
          detail: det,
          worldPos: fItem.pos,
          label: f.base_name,
          meta: `${f.language} · ${f.committed_bytes} B · ${(f.symbols || []).length} symbols`,
        });
        const baseC = isSelFile
          ? [0.49, 0.85, 0.99, 0.98]
          : (f.supported ? [0.76, 0.84, 0.92, 0.92] : [0.56, 0.62, 0.70, 0.66]);
        fileRows.push({
          pos: fItem.pos,
          scale: isSelFile ? [fItem.scale[0] * 1.24, fItem.scale[1] * 1.24, fItem.scale[2] * 1.24] : fItem.scale,
          rotY: fItem.rotY,
          color: baseC,
          emissive: isSelFile ? 0.56 : 0.18,
          stratumIndex: 1.5,
          selected: isSelFile,
          pickId,
        });
        // Fine radial tether from owning module to each committed file
        detailFileEdgeDefs.push({
          from: anchor,
          to: fItem.pos,
          radius: 0.0032,
          color: [0.58, 0.72, 0.86, 0.30],
          emissive: 0.10,
          pickId: 0,
          fromStratum: 1.5,
          toStratum: 1.5,
          style: 'filament',
          addArrow: false,
          taperDirection: true,
        });
      }

      for (const fe of dLay.fileEdges) {
        detailFileEdgeDefs.push({
          from: fe.from,
          to: fe.to,
          radius: 0.0048,
          color: [0.42, 0.80, 0.74, 0.74],
          emissive: 0.24,
          pickId: 0,
          fromStratum: 1.5,
          toStratum: 1.5,
          style: 'solid',
          addArrow: false,
          taperDirection: true,
        });
      }

      for (const sItem of dLay.symbols) {
        const s = sItem.symbol;
        const isSelSym = this._selectedSymbolId === s.id;
        const pickId = nextPickId++;
        this.pickRegistry.set(pickId, {
          kind: 'symbol',
          canonicalId: compCid,
          componentId: det.component_id,
          filePath: s.file_path,
          symbolId: s.id,
          symbol: s,
          file: sItem.file,
          detail: det,
          worldPos: sItem.pos,
          label: `${s.kind} ${s.name}`,
          meta: `${s.file_path}:${s.line} · ${s.visibility}`,
        });
        let sCol = [0.74, 0.82, 0.90, 0.94];
        let sEmis = 0.20;
        if (s.kind === 'trait' || s.kind === 'interface') { sCol = [0.44, 0.84, 0.80, 0.96]; sEmis = 0.32; }
        else if (s.kind === 'struct' || s.kind === 'class' || s.kind === 'enum') { sCol = [0.78, 0.85, 0.95, 0.96]; sEmis = 0.26; }
        else if (s.kind === 'heading') { sCol = [0.85, 0.78, 0.62, 0.92]; sEmis = 0.22; }
        else if (s.visibility === 'public' || s.visibility === 'exported') { sCol = [0.64, 0.80, 0.94, 0.94]; sEmis = 0.24; }
        if (isSelSym) { sCol = [0.49, 0.88, 1.0, 1.0]; sEmis = 0.64; }
        symBuckets[sItem.polyhedron].push({
          pos: sItem.pos,
          scale: isSelSym ? [sItem.scale[0] * 1.45, sItem.scale[1] * 1.45, sItem.scale[2] * 1.45] : sItem.scale,
          rotY: sItem.rotY,
          color: sCol,
          emissive: sEmis,
          stratumIndex: 1.5,
          selected: isSelSym,
          pickId,
        });
      }

      for (const se of dLay.symbolEdges) {
        const isDecl = se.edge.basis === 'static_syntax_declaration';
        detailSymEdgeDefs.push({
          from: se.from,
          to: se.to,
          radius: isDecl ? 0.0036 : 0.0028,
          color: isDecl ? [0.56, 0.88, 0.98, 0.82] : [0.38, 0.82, 0.66, 0.72],
          emissive: isDecl ? 0.36 : 0.24,
          pickId: 0,
          fromStratum: 1.5,
          toStratum: 1.5,
          style: 'solid',
          addArrow: false,
          taperDirection: true,
        });
      }
    }

    this._uploadInstances(this.fileInstanced, fileRows);
    for (const type of POLYHEDRON_TYPES) {
      this._uploadInstances(this.symbolInstancedMeshes[type], symBuckets[type]);
    }
    this.detailFileTubeMesh = this._replaceTubeMesh(
      this.detailFileTubeMesh,
      buildSweptBezierTubesMesh(detailFileEdgeDefs, { tubeSegs: 8, radialSegs: 5 }),
    );
    this.detailSymbolTubeMesh = this._replaceTubeMesh(
      this.detailSymbolTubeMesh,
      buildSweptBezierTubesMesh(detailSymEdgeDefs, { tubeSegs: 8, radialSegs: 5 }),
    );

    // Volumetric Mode Cells (topology-conforming)
    const voxelRows = [];
    if (this.state.mode === 'voxel') {
      for (const cell of this.voxelCells) {
        const pickId = nextPickId++;
        const rep = cell.members[0] || null;
        this.pickRegistry.set(pickId, {
          kind: 'voxel',
          canonicalId: rep?.canonical_id || null,
          entity: rep,
          cell,
          label: `Volumetric Cell (${cell.members.length} records)`,
          meta: `${this.state.voxelMeasure} · ${cell.verified} verified · ${cell.risk} flagged`,
        });
        const hScale = 0.28 + cell.intensity * 0.78;
        const wScale = 0.36 + cell.intensity * 0.34;
        voxelRows.push({
          pos: [cell.pos[0], cell.pos[1] + (hScale - 0.3) * 0.14, cell.pos[2]],
          scale: [wScale, hScale, wScale],
          rotY: 0,
          color: [cell.color[0], cell.color[1], cell.color[2], 0.26 + cell.intensity * 0.42],
          emissive: 0.18 + cell.intensity * 0.32,
          stratumIndex: cell.stratumIndex,
          selected: Boolean(selectedId && cell.members.some((m) => m.canonical_id === selectedId)),
          pickId,
        });
      }
    }
    this._uploadInstances(this.voxelInstanced, voxelRows);

    // Decompose Glass Chambers
    const chamberRows = [];
    if (this.state.mode === 'decompose') {
      for (const ch of this.chambers) {
        const pickId = nextPickId++;
        this.pickRegistry.set(pickId, {
          kind: 'chamber',
          chamber: ch,
          drillPath: ch.drillPath,
          label: `Chamber: ${ch.title}`,
          meta: `${ch.subtitle} · click to fly into chamber`,
        });
        chamberRows.push({
          pos: ch.center,
          scale: ch.size,
          rotY: 0,
          color: [ch.color[0], ch.color[1], ch.color[2], 0.18],
          emissive: 0.18,
          stratumIndex: this.state.decomposePath.length === 0 ? ch.stratumIndex : 1.5,
          selected: false,
          pickId,
        });
      }
    }
    this._uploadInstances(this.chamberInstanced, chamberRows);

    // 1. Macro Bundled 3D Tapered Conduits (Holten-style braided inter-region bundles!)
    const macroDefs = [];
    if (this.state.mode !== 'decompose') {
      for (const b of topology.macroBundles || []) {
        const pickId = nextPickId++;
        const rFrom = topology.regions.find((r) => r.id === b.fromRegionId);
        const rTo = topology.regions.find((r) => r.id === b.toRegionId);
        this.pickRegistry.set(pickId, {
          kind: 'bundle',
          bundleId: b.bundleId,
          bundle: b,
          fromCanonicalId: b.representativeEdge?.from_canonical_id || null,
          label: `${rFrom?.label || 'Region'} -> ${rTo?.label || 'Region'} (${b.edgeCount})`,
          meta: `${b.basis} · ${b.edgeCount} canonical relations`,
        });
        const st = edgeStyleForBasis(b.basis, b.inCycle);
        const rad = 0.011 + 0.0075 * Math.log2(1 + b.edgeCount);
        const col = [...st.color];
        if (selectedRegionId && b.fromRegionId !== selectedRegionId && b.toRegionId !== selectedRegionId) {
          col[3] *= 0.25;
        }
        macroDefs.push({
          from: b.controlPoints[0],
          c1: b.controlPoints[1],
          c2: b.controlPoints[2],
          to: b.controlPoints[3],
          radius: rad,
          color: col,
          emissive: st.emissive,
          pickId,
          fromStratum: 1.5,
          toStratum: 1.5,
          style: st.style === 'segmented' ? 'solid' : st.style,
          addArrow: false,
          taperWaist: true,
          taperDirection: true,
        });
      }
    }
    this.macroTubeMesh = this._replaceTubeMesh(
      this.macroTubeMesh,
      buildSweptBezierTubesMesh(macroDefs, { tubeSegs: preset.tubeSegs, radialSegs: preset.radialSegs }),
    );

    // 2. Meso / Micro Internal & Lineage Filaments (fine silky 3D strands!)
    const microDefs = [];
    const edges = topology.resolvedEdges || [];
    let ambientCount = 0;
    const maxEdges = this.state.mode === 'voxel' ? Math.floor(preset.maxEdges * 0.4) : preset.maxEdges;

    for (let i = 0; i < edges.length; i++) {
      const ed = edges[i];
      if (ed.from_canonical_id === ed.to_canonical_id) continue; // skip self-loops as tubes
      const a = activePlaced.get(ed.from_canonical_id);
      const b = activePlaced.get(ed.to_canonical_id);
      if (!a || !b) continue;

      const inLineage = focusId && lineageEdges.has(ed.edge_id);
      const inIso = !isolatedId || (isolatedNodes.has(ed.from_canonical_id) && isolatedNodes.has(ed.to_canonical_id));
      if (!inIso) continue;
      const sameRegion = a.regionId && a.regionId === b.regionId;
      const isGenuineSccEdge = Boolean(a.inTopologicalCycle && b.inTopologicalCycle && a.sccId === b.sccId && a.sccSize >= 2);
      if (!inLineage && !isGenuineSccEdge) {
        // Prioritize internal region filaments & primary core skeleton (inter-region already carried by macroBundles!)
        if (!sameRegion && this.state.mode !== 'decompose') continue;
        if (ambientCount >= maxEdges) continue;
        ambientCount++;
      }

      const pickId = nextPickId++;
      this.pickRegistry.set(pickId, {
        kind: 'edge',
        edgeId: ed.edge_id,
        edge: ed,
        fromCanonicalId: ed.from_canonical_id,
        toCanonicalId: ed.to_canonical_id,
        label: `${ed.edge_kind || 'relation'} (${ed.basis || 'ref'})`,
        meta: `${a.entity.label || ed.from_canonical_id} -> ${b.entity.label || ed.to_canonical_id}`,
      });

      const st = edgeStyleForBasis(ed.basis, isGenuineSccEdge);
      const col = [...st.color];
      let rad = st.radius * 0.68;
      let emis = st.emissive;

      if (inLineage) {
        col[0] = 0.54; col[1] = 0.84; col[2] = 0.99; col[3] = 0.86;
        rad = Math.max(0.0055, Math.min(0.0085, rad * 1.05));
        emis = 0.42;
      } else if (focusId) {
        col[3] *= 0.16;
      } else if (selectedRegionId && a.regionId !== selectedRegionId && b.regionId !== selectedRegionId) {
        col[3] *= 0.18;
      }

      microDefs.push({
        from: a.pos,
        to: b.pos,
        radius: rad,
        color: col,
        emissive: emis,
        pickId,
        fromStratum: this.state.mode === 'decompose' && this.state.decomposePath.length > 0 ? 1.5 : a.stratumIndex,
        toStratum: this.state.mode === 'decompose' && this.state.decomposePath.length > 0 ? 1.5 : b.stratumIndex,
        style: inLineage ? 'solid' : st.style,
        bowSign: (i % 2 === 0 ? 1 : -1),
        addArrow: false,
        taperWaist: false,
        taperDirection: true,
      });
    }
    this.microTubeMesh = this._replaceTubeMesh(
      this.microTubeMesh,
      buildSweptBezierTubesMesh(microDefs, { tubeSegs: Math.max(8, preset.tubeSegs - 2), radialSegs: Math.max(5, preset.radialSegs - 2) }),
    );
    this.pickDirty = true;
  }

  _replaceTubeMesh(oldHandle, mesh) {
    const gl = this.gl;
    if (!gl) return null;
    if (oldHandle) {
      gl.deleteVertexArray(oldHandle.vao);
      for (const b of oldHandle.buffers) gl.deleteBuffer(b);
    }
    if (!mesh || mesh.indices.length === 0) return null;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = [];
    const bindAttr = (loc, arr, size) => {
      const buf = gl.createBuffer();
      buffers.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    bindAttr(0, mesh.positions, 3);
    bindAttr(1, mesh.normals, 3);
    bindAttr(2, mesh.colors, 4);
    bindAttr(3, mesh.emissives, 1);
    bindAttr(4, mesh.pickIds, 1);
    bindAttr(5, mesh.strataInfo, 3);
    const idxBuf = gl.createBuffer();
    buffers.push(idxBuf);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, buffers, indexCount: mesh.indices.length, triangleCount: mesh.triangleCount };
  }

  _updateCameraMatrices(dtSec) {
    const damp = this.state.reducedMotion ? 1.0 : (1.0 - Math.exp(-dtSec * 12.0));
    this.cam.yaw += (this.cam.targetYaw - this.cam.yaw) * damp;
    this.cam.pitch += (this.cam.targetPitch - this.cam.pitch) * damp;
    this.cam.distance += (this.cam.targetDistance - this.cam.distance) * damp;
    for (let i = 0; i < 3; i++) {
      this.cam.target[i] += (this.cam.targetFocus[i] - this.cam.target[i]) * damp;
    }
    this.state.explode += (this.state.targetExplode - this.state.explode) * damp;

    const cp = Math.cos(this.cam.pitch), sp = Math.sin(this.cam.pitch);
    const cy = Math.cos(this.cam.yaw), sy = Math.sin(this.cam.yaw);

    const drawerShiftWorld = this.state.drawerOpenOffset > 0
      ? (this.state.drawerOpenOffset / Math.max(400, this.viewport.w)) * this.cam.distance * 0.40
      : 0;
    const rightVec = [cy, 0, -sy];
    const focus = [
      this.cam.target[0] + rightVec[0] * drawerShiftWorld,
      this.cam.target[1],
      this.cam.target[2] + rightVec[2] * drawerShiftWorld,
    ];

    this.eyePos = [
      focus[0] + this.cam.distance * cp * sy,
      focus[1] + this.cam.distance * sp,
      focus[2] + this.cam.distance * cp * cy,
    ];

    const aspect = this.viewport.w / Math.max(1, this.viewport.h);
    const view = mat4LookAt(this.eyePos, focus, [0, 1, 0]);
    let proj;
    if (this.cam.projection === 'orthographic') {
      const halfH = this.cam.distance * 0.42;
      const halfW = halfH * aspect;
      proj = mat4Ortho(-halfW, halfW, -halfH, halfH, 0.1, 120.0);
    } else {
      proj = mat4Perspective((40 * Math.PI) / 180, aspect, 0.1, 120.0);
    }
    this.viewProj = mat4Multiply(proj, view);
    this.invViewProj = mat4Invert(this.viewProj) || mat4Identity();
  }

  _setLitUniforms(prog, glassMode = 0.0, opacityScale = 1.0) {
    const gl = this.gl;
    const isLight = this.state.theme === 'light' ? 1.0 : 0.0;
    const isCryst = this.state.design === 'crystalline_volume';
    const clip = computeClipPlane(this.state.sliceAxis, this.state.slicePos);
    const clipOn = this.state.sliceAxis !== 'off' ? 1.0 : 0.0;

    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uViewProj'), false, this.viewProj);
    gl.uniform1f(gl.getUniformLocation(prog, 'uExplode'), this.state.explode);
    gl.uniform4f(gl.getUniformLocation(prog, 'uClipPlane'), clip[0], clip[1], clip[2], clip[3]);
    gl.uniform1f(gl.getUniformLocation(prog, 'uClipEnabled'), clipOn);
    gl.uniform3f(gl.getUniformLocation(prog, 'uCamPos'), this.eyePos[0], this.eyePos[1], this.eyePos[2]);
    gl.uniform1f(gl.getUniformLocation(prog, 'uXRay'), this.state.xray ? 1.0 : 0.0);
    gl.uniform1f(gl.getUniformLocation(prog, 'uLightTheme'), isLight);
    if (isLight > 0.5) {
      if (isCryst) gl.uniform3f(gl.getUniformLocation(prog, 'uFogColor'), 0.941, 0.949, 0.961);
      else gl.uniform3f(gl.getUniformLocation(prog, 'uFogColor'), 0.957, 0.965, 0.976);
      gl.uniform1f(gl.getUniformLocation(prog, 'uFogDensity'), 0.025);
    } else {
      if (isCryst) gl.uniform3f(gl.getUniformLocation(prog, 'uFogColor'), 0.035, 0.043, 0.063);
      else gl.uniform3f(gl.getUniformLocation(prog, 'uFogColor'), 0.024, 0.031, 0.051);
      gl.uniform1f(gl.getUniformLocation(prog, 'uFogDensity'), 0.032);
    }
    gl.uniform1f(gl.getUniformLocation(prog, 'uGlassMode'), glassMode);
    gl.uniform1f(gl.getUniformLocation(prog, 'uOpacityScale'), opacityScale);

    const tLoc = gl.getUniformLocation(prog, 'uTime');
    if (tLoc) gl.uniform1f(tLoc, this._time);
    const rLoc = gl.getUniformLocation(prog, 'uReducedMotion');
    if (rLoc) gl.uniform1f(rLoc, this.state.reducedMotion ? 1.0 : 0.0);
  }

  _applyMorphInstances(morphFrame) {
    if (!morphFrame || !this._baseEntityDescriptors) return;
    const buckets = {};
    for (const type of POLYHEDRON_TYPES) buckets[type] = [];
    const laminaRows = [];
    const crownRows = [];

    for (const d of this._baseEntityDescriptors) {
      const m = morphFrame.nodes.get(d.canonicalId);
      const pos = m ? m.pos : d.pos;
      const sf = m ? m.scaleFactor : 1.0;
      const af = m ? m.alphaFactor : 1.0;
      const col = [...d.color];
      let emis = d.emissive;
      col[3] *= af;
      if (m && m.morphState === 'added' && m.shimmer > 0.01) {
        // Crystallize cleanly in botanical jade
        col[0] = col[0] * (1 - m.shimmer) + 0.204 * m.shimmer;
        col[1] = col[1] * (1 - m.shimmer) + 0.855 * m.shimmer;
        col[2] = col[2] * (1 - m.shimmer) + 0.620 * m.shimmer;
        emis += m.shimmer * 0.42;
      } else if (m && m.morphState === 'modified' && m.shimmer > 0.01) {
        // Shimmer softly in warm ochre
        col[0] = col[0] * (1 - m.shimmer * 0.6) + 0.905 * (m.shimmer * 0.6);
        col[1] = col[1] * (1 - m.shimmer * 0.6) + 0.690 * (m.shimmer * 0.6);
        col[2] = col[2] * (1 - m.shimmer * 0.6) + 0.280 * (m.shimmer * 0.6);
        emis += m.shimmer * 0.34;
      }

      const sx = d.scaleVec[0] * sf;
      const sy = d.scaleVec[1] * sf;
      const sz = d.scaleVec[2] * sf;

      if (d.laminaCount >= 2) {
        const stackTotalH = sy * 1.46;
        const plateH = (stackTotalH / d.laminaCount) * 0.58;
        for (let li = 0; li < d.laminaCount; li++) {
          const frac = (li / (d.laminaCount - 1)) - 0.5;
          const taper = 1.04 - Math.abs(frac) * 0.12;
          laminaRows.push({
            pos: [pos[0], pos[1] + frac * stackTotalH, pos[2]],
            scale: [sx * taper, Math.max(0.014, plateH), sz * taper],
            rotY: d.rotY + li * 0.08,
            color: col,
            emissive: emis,
            stratumIndex: d.stratumIndex,
            selected: d.selected,
            pickId: d.pickId,
          });
        }
      } else {
        buckets[d.polyhedron].push({
          pos,
          scale: [sx, sy, sz],
          rotY: d.rotY,
          color: col,
          emissive: emis,
          stratumIndex: d.stratumIndex,
          selected: d.selected,
          pickId: d.pickId,
        });
      }

      if (d.ifaceCount > 0) {
        const crownR = sx * Math.min(1.24, 0.98 + d.ifaceCount * 0.04);
        crownRows.push({
          pos: [pos[0], pos[1] + sy * (d.laminaCount >= 2 ? 0.88 : 1.06), pos[2]],
          scale: [crownR, sx * 0.34, crownR],
          rotY: d.rotY,
          color: [0.80, 0.89, 0.98, col[3] * 0.88],
          emissive: 0.28 + (m?.shimmer || 0) * 0.25,
          stratumIndex: d.stratumIndex,
          selected: d.selected,
          pickId: d.pickId,
        });
      }
    }

    // Removed modules fade cleanly out during non-authoritative morph transition
    for (const g of morphFrame.ghosts || []) {
      const r = g.rec;
      const gs = r.scale * g.scaleFactor;
      buckets[r.polyhedron].push({
        pos: g.pos,
        scale: [gs, gs, gs],
        rotY: r.rotY,
        color: [0.82, 0.38, 0.48, g.alphaFactor * 0.62],
        emissive: 0.16,
        stratumIndex: r.stratumIndex,
        selected: false,
        pickId: 0,
      });
    }

    for (const type of POLYHEDRON_TYPES) {
      this._uploadInstances(this.instancedMeshes[type], buckets[type]);
    }
    this._uploadInstances(this.laminaInstanced, laminaRows);
    this._uploadInstances(this.crownInstanced, crownRows);
  }

  _drawMembraneList(list, opacityScale, coreMode) {
    if (!list || list.length === 0 || opacityScale <= 0.01) return { dc: 0, tris: 0 };
    const gl = this.gl;
    const prog = this.programs.membraneLit;
    const clip = computeClipPlane(this.state.sliceAxis, this.state.slicePos);
    const clipOn = this.state.sliceAxis !== 'off' ? 1.0 : 0.0;
    const isLight = this.state.theme === 'light' ? 1.0 : 0.0;

    gl.useProgram(prog);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uViewProj'), false, this.viewProj);
    gl.uniform3f(gl.getUniformLocation(prog, 'uCamPos'), this.eyePos[0], this.eyePos[1], this.eyePos[2]);
    gl.uniform4f(gl.getUniformLocation(prog, 'uClipPlane'), clip[0], clip[1], clip[2], clip[3]);
    gl.uniform1f(gl.getUniformLocation(prog, 'uClipEnabled'), clipOn);
    gl.uniform1f(gl.getUniformLocation(prog, 'uLightTheme'), isLight);
    gl.uniform1f(gl.getUniformLocation(prog, 'uOpacityScale'), opacityScale);
    gl.uniform1f(gl.getUniformLocation(prog, 'uCoreMode'), coreMode);

    const locCenter = gl.getUniformLocation(prog, 'uCenter');
    const locScale = gl.getUniformLocation(prog, 'uScale');
    const locSeed = gl.getUniformLocation(prog, 'uOrganicSeed');
    const locCol = gl.getUniformLocation(prog, 'uColor');

    let dc = 0, tris = 0;
    for (const m of list) {
      if (!m.handle) continue;
      const col = coreMode > 0.5 ? (m.coreColor || m.color) : m.color;
      if (coreMode > 0.5 && col[3] <= 0.005) continue;
      gl.bindVertexArray(m.handle.vao);
      gl.uniform3f(locCenter, m.center[0], m.center[1], m.center[2]);
      gl.uniform1f(locScale, coreMode > 0.5 ? 0.56 : 1.0);
      gl.uniform1f(locSeed, m.seed);
      gl.uniform4f(locCol, col[0], col[1], col[2], col[3]);

      gl.cullFace(gl.FRONT);
      gl.drawElements(gl.TRIANGLES, m.handle.indexCount, gl.UNSIGNED_SHORT, 0);
      gl.cullFace(gl.BACK);
      gl.drawElements(gl.TRIANGLES, m.handle.indexCount, gl.UNSIGNED_SHORT, 0);
      dc += 2;
      tris += m.handle.triangleCount * 2;
    }
    return { dc, tris };
  }

  renderFrame(timestampMs = performance.now()) {
    if (!this.supported || !this.gl || this.contextLost) return null;
    const t0 = performance.now();
    const dtSec = this._lastTs > 0 ? Math.min(0.05, Math.max(0.001, (timestampMs - this._lastTs) / 1000)) : 0.016;
    this._lastTs = timestampMs;
    if (!this.state.reducedMotion) this._time += dtSec;

    this._updateCameraMatrices(dtSec);
    if (this._morphActive && this._prevLayoutPlaced && this._cachedLayout?.placed) {
      const elapsedMorph = (typeof performance !== 'undefined' ? performance.now() : timestampMs) - this._morphStartMs;
      const prog = this.state.reducedMotion ? 1.0 : Math.min(1.0, Math.max(0.0, elapsedMorph / this._morphDurationMs));
      const mf = computeSnapshotMorphFrame(this._prevLayoutPlaced, this._cachedLayout.placed, prog, this.state.reducedMotion);
      this._applyMorphInstances(mf);
      if (mf.complete) {
        this._morphActive = false;
        this._prevLayoutPlaced = null;
        this.pickDirty = true;
      }
    }
    const lod = this.getSemanticLOD();
    const isLight = this.state.theme === 'light';
    const isCryst = this.state.design === 'crystalline_volume';

    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearDepth(1.0);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    let drawCalls = 0, triangles = 0, instances = 0;

    // 1. Refined Studio Void Backdrop (velvet obsidian / museum alabaster / gallery graphite)
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.programs.bg);
    if (isLight) {
      if (isCryst) {
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgCenter'), 0.961, 0.965, 0.973);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgEdge'), 0.898, 0.910, 0.929);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgGlow'), 0.72, 0.80, 0.90);
      } else {
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgCenter'), 0.969, 0.973, 0.980);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgEdge'), 0.914, 0.925, 0.945);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgGlow'), 0.76, 0.83, 0.92);
      }
      gl.uniform1f(gl.getUniformLocation(this.programs.bg, 'uLightTheme'), 1.0);
    } else {
      if (isCryst) {
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgCenter'), 0.045, 0.054, 0.078);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgEdge'), 0.022, 0.027, 0.042);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgGlow'), 0.36, 0.48, 0.68);
      } else {
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgCenter'), 0.032, 0.042, 0.066);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgEdge'), 0.014, 0.018, 0.032);
        gl.uniform3f(gl.getUniformLocation(this.programs.bg, 'uBgGlow'), 0.30, 0.44, 0.62);
      }
      gl.uniform1f(gl.getUniformLocation(this.programs.bg, 'uLightTheme'), 0.0);
    }
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawCalls++; triangles += 1;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 2. Finely Proportioned Jewel Authority Polyhedra
    gl.depthMask(!this.state.xray);
    if (this.state.sliceAxis === 'off' && !this.state.xray) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    } else {
      gl.disable(gl.CULL_FACE);
    }
    // At Macro zoom in Crystalline Volume, gently dial back inner nodes slightly so faceted voxel architecture leads
    const nodeOpacity = isCryst && this.state.mode === 'mesh'
      ? (0.58 + 0.42 * Math.max(lod.meso, lod.micro))
      : 1.0;
    gl.useProgram(this.programs.instLit);
    this._setLitUniforms(this.programs.instLit, 0.0, nodeOpacity);

    for (const type of POLYHEDRON_TYPES) {
      const h = this.instancedMeshes[type];
      if (!h || h.instanceCount === 0) continue;
      gl.bindVertexArray(h.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, h.indexCount, gl.UNSIGNED_SHORT, 0, h.instanceCount);
      drawCalls++;
      triangles += h.triangleCount * h.instanceCount;
      instances += h.instanceCount;
    }

    // 2b. Stratified Crystalline Lamina Stacks & Anodized Interface Crown Collars
    for (const extraH of [this.laminaInstanced, this.crownInstanced]) {
      if (!extraH || extraH.instanceCount === 0) continue;
      gl.bindVertexArray(extraH.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, extraH.indexCount, gl.UNSIGNED_SHORT, 0, extraH.instanceCount);
      drawCalls++;
      triangles += extraH.triangleCount * extraH.instanceCount;
      instances += extraH.instanceCount;
    }

    // 2c. Micro Zoom (Committed Source Files) & Deep Micro Zoom (Declared Symbols + Static References)
    if (this.state.mode === 'mesh' && this._activeDetail) {
      const fileVis = Math.max(lod.micro, this._selectedFilePath || this._selectedSymbolId ? 0.92 : 0.0);
      if (fileVis > 0.05 && this.fileInstanced && this.fileInstanced.instanceCount > 0) {
        this._setLitUniforms(this.programs.instLit, 0.0, Math.min(1.0, fileVis * 1.15));
        gl.bindVertexArray(this.fileInstanced.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, this.fileInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.fileInstanced.instanceCount);
        drawCalls++;
        triangles += this.fileInstanced.triangleCount * this.fileInstanced.instanceCount;
        instances += this.fileInstanced.instanceCount;
      }

      const symVis = Math.max(lod.symbols, this._selectedFilePath || this._selectedSymbolId ? 0.95 : 0.0);
      if (symVis > 0.05) {
        this._setLitUniforms(this.programs.instLit, 0.0, Math.min(1.0, symVis * 1.15));
        for (const type of POLYHEDRON_TYPES) {
          const sh = this.symbolInstancedMeshes[type];
          if (!sh || sh.instanceCount === 0) continue;
          gl.bindVertexArray(sh.vao);
          gl.drawElementsInstanced(gl.TRIANGLES, sh.indexCount, gl.UNSIGNED_SHORT, 0, sh.instanceCount);
          drawCalls++;
          triangles += sh.triangleCount * sh.instanceCount;
          instances += sh.instanceCount;
        }
      }
      this._setLitUniforms(this.programs.instLit, 0.0, nodeOpacity);
    }

    // 3. Pinpoint Verified / Selection / Supervisory Halos
    if (this.haloInstanced && this.haloInstanced.instanceCount > 0) {
      gl.disable(gl.CULL_FACE);
      gl.depthMask(true);
      gl.bindVertexArray(this.haloInstanced.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.haloInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.haloInstanced.instanceCount);
      drawCalls++;
      triangles += this.haloInstanced.triangleCount * this.haloInstanced.instanceCount;
      instances += this.haloInstanced.instanceCount;
    }

    // 4. Braided 3D Silk Conduits (Macro Bundles + Meso/Micro Internal Filaments)
    gl.useProgram(this.programs.tubeLit);
    gl.disable(gl.CULL_FACE);
    if (this.macroTubeMesh && this.macroTubeMesh.indexCount > 0 && this.state.mode !== 'decompose') {
      const microFade = 1.0 - Math.max(lod.micro, lod.symbols) * 0.80;
      const macroTubeAlpha = Math.max(0.04, (0.22 + 0.78 * Math.max(lod.macro, lod.meso * 0.7)) * microFade);
      this._setLitUniforms(this.programs.tubeLit, 0.0, macroTubeAlpha);
      gl.depthMask(false);
      gl.bindVertexArray(this.macroTubeMesh.vao);
      gl.drawElements(gl.TRIANGLES, this.macroTubeMesh.indexCount, gl.UNSIGNED_INT, 0);
      drawCalls++;
      triangles += this.macroTubeMesh.triangleCount;
    }
    if (this.microTubeMesh && this.microTubeMesh.indexCount > 0) {
      const symFade = 1.0 - lod.symbols * 0.65;
      const microTubeAlpha = (this.state.selectedCanonicalId
        ? 0.90
        : (0.44 + 0.56 * Math.max(lod.meso, lod.micro))) * symFade;
      this._setLitUniforms(this.programs.tubeLit, 0.0, microTubeAlpha);
      gl.depthMask(!this.state.xray && lod.micro > 0.45);
      gl.bindVertexArray(this.microTubeMesh.vao);
      gl.drawElements(gl.TRIANGLES, this.microTubeMesh.indexCount, gl.UNSIGNED_INT, 0);
      drawCalls++;
      triangles += this.microTubeMesh.triangleCount;
    }
    if (this.state.mode === 'mesh' && this._activeDetail) {
      const fileVis = Math.max(lod.micro, this._selectedFilePath || this._selectedSymbolId ? 0.92 : 0.0);
      if (fileVis > 0.05 && this.detailFileTubeMesh && this.detailFileTubeMesh.indexCount > 0) {
        this._setLitUniforms(this.programs.tubeLit, 0.0, Math.min(1.0, fileVis));
        gl.depthMask(false);
        gl.bindVertexArray(this.detailFileTubeMesh.vao);
        gl.drawElements(gl.TRIANGLES, this.detailFileTubeMesh.indexCount, gl.UNSIGNED_INT, 0);
        drawCalls++;
        triangles += this.detailFileTubeMesh.triangleCount;
      }
      const symVis = Math.max(lod.symbols, this._selectedFilePath || this._selectedSymbolId ? 0.95 : 0.0);
      if (symVis > 0.05 && this.detailSymbolTubeMesh && this.detailSymbolTubeMesh.indexCount > 0) {
        this._setLitUniforms(this.programs.tubeLit, 0.0, Math.min(1.0, symVis));
        gl.depthMask(false);
        gl.bindVertexArray(this.detailSymbolTubeMesh.vao);
        gl.drawElements(gl.TRIANGLES, this.detailSymbolTubeMesh.indexCount, gl.UNSIGNED_INT, 0);
        drawCalls++;
        triangles += this.detailSymbolTubeMesh.triangleCount;
      }
    }

    // 5. Visual Direction Macro/Meso Sculptural Architecture
    if (this.state.mode === 'mesh') {
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);

      if (!isCryst) {
        // Mineral Manifold: Sculpted Topology-Conformed Organic Mineral Formations (ZERO oval soap-bubbles!)
        const coreAlpha = lod.macro * 0.72;
        if (coreAlpha > 0.03) {
          const rCore = this._drawMembraneList(this.macroMembranes, coreAlpha, 1.0);
          drawCalls += rCore.dc; triangles += rCore.tris;
        }
        // Smooth LOD dissolution: 1.0 at Macro -> 0.34 at Meso -> 0.06 at Micro/Symbols
        const outerAlpha = 0.05 + 0.95 * lod.macro + 0.22 * lod.meso;
        const rOut = this._drawMembraneList(this.macroMembranes, outerAlpha, 0.0);
        drawCalls += rOut.dc; triangles += rOut.tris;

        // Meso sculpted mineral sub-formations appear smoothly at Meso zoom and fade out at Micro!
        if (lod.meso > 0.08 && this.mesoMembranes.length > 0) {
          const rMeso = this._drawMembraneList(this.mesoMembranes, lod.meso * 0.72, 0.0);
          drawCalls += rMeso.dc; triangles += rMeso.tris;
        }
      } else {
        // DIRECTION B: Crystalline Volume - Topology-Conforming Frosted Micro-Voxel Sculptures + Nested Meso Glass Chambers
        if (this.crystalVoxelInstanced && this.crystalVoxelInstanced.instanceCount > 0) {
          // Outer crystalline skin dissolves smoothly on zoom: 0.95 at Macro -> 0.34 at Meso -> 0.08 at Micro!
          const crystAlpha = 0.08 + 0.88 * lod.macro + 0.22 * lod.meso;
          gl.useProgram(this.programs.instLit);
          this._setLitUniforms(this.programs.instLit, 2.0, crystAlpha);
          gl.bindVertexArray(this.crystalVoxelInstanced.vao);
          gl.cullFace(gl.FRONT);
          gl.drawElementsInstanced(gl.TRIANGLES, this.crystalVoxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.crystalVoxelInstanced.instanceCount);
          gl.cullFace(gl.BACK);
          gl.drawElementsInstanced(gl.TRIANGLES, this.crystalVoxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.crystalVoxelInstanced.instanceCount);
          drawCalls += 2;
          triangles += this.crystalVoxelInstanced.triangleCount * this.crystalVoxelInstanced.instanceCount * 2;
          instances += this.crystalVoxelInstanced.instanceCount;
        }
        if (lod.meso > 0.08 && this.mesoChamberInstanced && this.mesoChamberInstanced.instanceCount > 0) {
          gl.useProgram(this.programs.instLit);
          this._setLitUniforms(this.programs.instLit, 1.0, lod.meso * 0.75);
          gl.bindVertexArray(this.mesoChamberInstanced.vao);
          gl.cullFace(gl.FRONT);
          gl.drawElementsInstanced(gl.TRIANGLES, this.mesoChamberInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.mesoChamberInstanced.instanceCount);
          gl.cullFace(gl.BACK);
          gl.drawElementsInstanced(gl.TRIANGLES, this.mesoChamberInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.mesoChamberInstanced.instanceCount);
          drawCalls += 2;
          triangles += this.mesoChamberInstanced.triangleCount * this.mesoChamberInstanced.instanceCount * 2;
          instances += this.mesoChamberInstanced.instanceCount;
        }
      }
    } else if (this.state.mode === 'voxel' && this.voxelInstanced && this.voxelInstanced.instanceCount > 0) {
      gl.useProgram(this.programs.instLit);
      this._setLitUniforms(this.programs.instLit, 2.0, 0.92);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(this.voxelInstanced.vao);
      gl.cullFace(gl.FRONT);
      gl.drawElementsInstanced(gl.TRIANGLES, this.voxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.voxelInstanced.instanceCount);
      gl.cullFace(gl.BACK);
      gl.drawElementsInstanced(gl.TRIANGLES, this.voxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.voxelInstanced.instanceCount);
      drawCalls += 2;
      triangles += this.voxelInstanced.triangleCount * this.voxelInstanced.instanceCount * 2;
      instances += this.voxelInstanced.instanceCount;
    } else if (this.state.mode === 'decompose' && this.chamberInstanced && this.chamberInstanced.instanceCount > 0) {
      gl.useProgram(this.programs.instLit);
      this._setLitUniforms(this.programs.instLit, 1.0, 0.95);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(this.chamberInstanced.vao);
      gl.cullFace(gl.FRONT);
      gl.drawElementsInstanced(gl.TRIANGLES, this.chamberInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.chamberInstanced.instanceCount);
      gl.cullFace(gl.BACK);
      gl.drawElementsInstanced(gl.TRIANGLES, this.chamberInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.chamberInstanced.instanceCount);
      drawCalls += 2;
      triangles += this.chamberInstanced.triangleCount * this.chamberInstanced.instanceCount * 2;
      instances += this.chamberInstanced.instanceCount;
    }

    // 6. Active Cross-Section Cutting Plane Frame
    if (this.state.sliceAxis !== 'off') {
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.programs.sliceQuad);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.programs.sliceQuad, 'uViewProj'), false, this.viewProj);
      const axisInt = this.state.sliceAxis === 'x' ? 1 : (this.state.sliceAxis === 'y' ? 2 : 3);
      gl.uniform1i(gl.getUniformLocation(this.programs.sliceQuad, 'uSliceAxis'), axisInt);
      gl.uniform1f(gl.getUniformLocation(this.programs.sliceQuad, 'uSlicePos'), this.state.slicePos);
      gl.uniform1f(gl.getUniformLocation(this.programs.sliceQuad, 'uSliceSpan'), Math.max(4.0, (this.topology?.bounds?.connectedRadius || 3.8) * 1.12));
      gl.bindVertexArray(this.sliceVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      drawCalls++; triangles += 2;
    }

    gl.depthMask(true);
    gl.bindVertexArray(null);

    const elapsed = performance.now() - t0;
    const ft = this.telemetry.frameTimesMs;
    ft.push(Math.round(elapsed * 100) / 100);
    if (ft.length > 120) ft.shift();
    const sorted = [...ft].sort((a, b) => a - b);
    this.telemetry.frameTimeP50Ms = sorted[Math.floor(sorted.length * 0.5)] || 0;
    this.telemetry.frameTimeP95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0;
    this.telemetry.fps = dtSec > 0 ? Math.round(1 / dtSec) : 60;
    this.telemetry.drawCalls = drawCalls;
    this.telemetry.triangles = Math.round(triangles);
    this.telemetry.instances = instances;
    this.telemetry.lastFrameAt = timestampMs;

    return {
      viewProj: this.viewProj,
      explode: this.state.explode,
      sliceAxis: this.state.sliceAxis,
      slicePos: this.state.slicePos,
      layoutList: this.layoutList,
      topology: this.topology,
      lod,
      activeDetail: this._activeDetail,
      morphActive: this._morphActive,
      chambers: this.chambers,
      telemetry: this.telemetry,
    };
  }

  _renderPickPass() {
    if (!this.supported || !this.gl || !this.pickFbo || this.contextLost) return;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
    gl.viewport(0, 0, this.pickW, this.pickH);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 1);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const clip = computeClipPlane(this.state.sliceAxis, this.state.slicePos);
    const clipOn = this.state.sliceAxis !== 'off' ? 1.0 : 0.0;
    const lod = this.getSemanticLOD();

    // 1. Entities always win direct clicks
    gl.useProgram(this.programs.instPick);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.programs.instPick, 'uViewProj'), false, this.viewProj);
    gl.uniform1f(gl.getUniformLocation(this.programs.instPick, 'uExplode'), this.state.explode);
    gl.uniform4f(gl.getUniformLocation(this.programs.instPick, 'uClipPlane'), clip[0], clip[1], clip[2], clip[3]);
    gl.uniform1f(gl.getUniformLocation(this.programs.instPick, 'uClipEnabled'), clipOn);
    gl.uniform1f(gl.getUniformLocation(this.programs.instPick, 'uTime'), this._time);
    gl.uniform1f(gl.getUniformLocation(this.programs.instPick, 'uReducedMotion'), this.state.reducedMotion ? 1.0 : 0.0);

    for (const type of POLYHEDRON_TYPES) {
      const h = this.instancedMeshes[type];
      if (!h || h.instanceCount === 0) continue;
      gl.bindVertexArray(h.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, h.indexCount, gl.UNSIGNED_SHORT, 0, h.instanceCount);
    }
    for (const extraH of [this.laminaInstanced, this.crownInstanced]) {
      if (!extraH || extraH.instanceCount === 0) continue;
      gl.bindVertexArray(extraH.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, extraH.indexCount, gl.UNSIGNED_SHORT, 0, extraH.instanceCount);
    }
    if (this.state.mode === 'mesh' && this._activeDetail) {
      if (Math.max(lod.micro, this._selectedFilePath || this._selectedSymbolId ? 1 : 0) > 0.08 && this.fileInstanced?.instanceCount > 0) {
        gl.bindVertexArray(this.fileInstanced.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, this.fileInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.fileInstanced.instanceCount);
      }
      if (Math.max(lod.symbols, this._selectedFilePath || this._selectedSymbolId ? 1 : 0) > 0.08) {
        for (const type of POLYHEDRON_TYPES) {
          const sh = this.symbolInstancedMeshes[type];
          if (!sh || sh.instanceCount === 0) continue;
          gl.bindVertexArray(sh.vao);
          gl.drawElementsInstanced(gl.TRIANGLES, sh.indexCount, gl.UNSIGNED_SHORT, 0, sh.instanceCount);
        }
      }
    }

    // 2. Macro & Micro Tubes (pickable bundles & relations)
    gl.useProgram(this.programs.tubePick);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.programs.tubePick, 'uViewProj'), false, this.viewProj);
    gl.uniform1f(gl.getUniformLocation(this.programs.tubePick, 'uExplode'), this.state.explode);
    gl.uniform4f(gl.getUniformLocation(this.programs.tubePick, 'uClipPlane'), clip[0], clip[1], clip[2], clip[3]);
    gl.uniform1f(gl.getUniformLocation(this.programs.tubePick, 'uClipEnabled'), clipOn);
    for (const tm of [this.macroTubeMesh, this.microTubeMesh]) {
      if (!tm || tm.indexCount === 0) continue;
      gl.bindVertexArray(tm.vao);
      gl.drawElements(gl.TRIANGLES, tm.indexCount, gl.UNSIGNED_INT, 0);
    }

    // 3. Macro Region Membranes / Crystalline Voxels / Voxels / Chambers (behind entities via polygon offset!)
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(4.0, 4.0);
    if (this.state.mode === 'mesh' && lod.macro > 0.15) {
      if (this.state.design === 'crystalline_volume' && this.crystalVoxelInstanced?.instanceCount > 0) {
        gl.useProgram(this.programs.instPick);
        gl.bindVertexArray(this.crystalVoxelInstanced.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, this.crystalVoxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.crystalVoxelInstanced.instanceCount);
      } else if (this.macroMembranes.length > 0) {
        const prog = this.programs.membranePick;
        gl.useProgram(prog);
        gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uViewProj'), false, this.viewProj);
        gl.uniform4f(gl.getUniformLocation(prog, 'uClipPlane'), clip[0], clip[1], clip[2], clip[3]);
        gl.uniform1f(gl.getUniformLocation(prog, 'uClipEnabled'), clipOn);
        const locCenter = gl.getUniformLocation(prog, 'uCenter');
        const locScale = gl.getUniformLocation(prog, 'uScale');
        const locSeed = gl.getUniformLocation(prog, 'uOrganicSeed');
        const locPick = gl.getUniformLocation(prog, 'uPickId');
        for (const m of this.macroMembranes) {
          if (!m.handle) continue;
          gl.bindVertexArray(m.handle.vao);
          gl.uniform3f(locCenter, m.center[0], m.center[1], m.center[2]);
          gl.uniform1f(locScale, 1.0);
          gl.uniform1f(locSeed, m.seed);
          gl.uniform1f(locPick, m.pickId);
          gl.drawElements(gl.TRIANGLES, m.handle.indexCount, gl.UNSIGNED_SHORT, 0);
        }
      }
    } else if (this.state.mode === 'voxel' && this.voxelInstanced?.instanceCount > 0) {
      gl.useProgram(this.programs.instPick);
      gl.bindVertexArray(this.voxelInstanced.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.voxelInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.voxelInstanced.instanceCount);
    } else if (this.state.mode === 'decompose' && this.chamberInstanced?.instanceCount > 0) {
      gl.useProgram(this.programs.instPick);
      gl.bindVertexArray(this.chamberInstanced.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.chamberInstanced.indexCount, gl.UNSIGNED_SHORT, 0, this.chamberInstanced.instanceCount);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.pickDirty = false;
  }

  pickAt(cssX, cssY) {
    if (!this.supported || !this.gl || !this.pickFbo || this.contextLost) return null;
    if (this.pickDirty) this._renderPickPass();
    const gl = this.gl;
    const px = Math.round((cssX / Math.max(1, this.viewport.w)) * this.pickW);
    const py = Math.round((1.0 - cssY / Math.max(1, this.viewport.h)) * this.pickH);
    if (px < 0 || py < 0 || px >= this.pickW || py >= this.pickH) return null;

    const pixel = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const id = pixel[0] + (pixel[1] << 8) + (pixel[2] << 16);
    if (id === 0) return null;
    return this.pickRegistry.get(id) || null;
  }

  simulateContextLossForTest() {
    this.contextLost = true;
    this.supported = false;
    this.telemetry.backend = '2d_fallback_context_lost';
    if (this.onContextLost) this.onContextLost({ type: 'webglcontextlost', simulated: true });
    return true;
  }

  dispose() {
    if (this.canvas && this._handleContextLost) {
      this.canvas.removeEventListener('webglcontextlost', this._handleContextLost, false);
      this.canvas.removeEventListener('webglcontextrestored', this._handleContextRestored, false);
    }
    if (this.gl) {
      try {
        this._disposeSculptedClusters();
        if (this.pickFbo) this.gl.deleteFramebuffer(this.pickFbo);
        if (this.pickTex) this.gl.deleteTexture(this.pickTex);
        if (this.pickDepth) this.gl.deleteRenderbuffer(this.pickDepth);
      } catch (_) {}
    }
    this.gl = null;
    this.supported = false;
  }
}


function inferStageIndexForLayer(layer, kind) {
  const l = String(layer || '').toLowerCase();
  const k = String(kind || '').toLowerCase();
  if (l === 'governance' || k === 'repository_intent' || k === 'spec' || k === 'claim') return 0;
  if (l === 'interface' || k === 'decision' || k === 'governance_decision' || k === 'event' || k === 'knowledge') return 1;
  if (l === 'domain' || l === 'data' || k === 'task' || k === 'workspace' || k === 'agent') return 2;
  return 3;
}

function stratumIdFromStageIndex(idx) {
  if (idx === 0) return 'seed';
  if (idx === 1) return 'root';
  if (idx === 2) return 'growth';
  return 'living_object';
}

function buildMorphVoxelField(entities) {
  const counts = {};
  for (const e of entities) {
    const sIdx = e.stageIndex || 0;
    let bIdx = 4;
    for (let i = 0; i < MORPH_VOXEL_BUCKETS.length; i++) {
      if (MORPH_VOXEL_BUCKETS[i].match(e.authority_class)) {
        bIdx = i;
        break;
      }
    }
    const key = sIdx + ':' + bIdx;
    counts[key] = (counts[key] || 0) + 1;
  }
  const cells = [];
  for (let sIdx = 0; sIdx < MORPH_STAGES.length; sIdx++) {
    const stage = MORPH_STAGES[sIdx];
    for (let bIdx = 0; bIdx < MORPH_VOXEL_BUCKETS.length; bIdx++) {
      const bucket = MORPH_VOXEL_BUCKETS[bIdx];
      const count = counts[sIdx + ':' + bIdx] || 0;
      const layers = Math.max(1, Math.min(6, count === 0 ? 1 : count));
      const baseZ = (bIdx - 2) * 0.92;
      for (let ly = 0; ly < layers; ly++) {
        cells.push({
          stageIndex: sIdx,
          bucketIndex: bIdx,
          x: stage.x,
          y: -1.15 + ly * 0.56,
          z: baseZ,
          scaleX: count > 0 ? 0.68 : 0.34,
          scaleY: count > 0 ? 0.44 : 0.12,
          scaleZ: count > 0 ? 0.68 : 0.34,
          alpha: count > 0 ? (0.48 + Math.min(0.42, ly * 0.08)) : 0.14,
          color: bucket.color,
          rgb: bucket.rgb,
          count,
          measureLabel: 'Topology Cell Density',
          stageTitle: stage.code + ' ' + stage.title,
          bucketLabel: bucket.label,
        });
      }
    }
  }
  return cells;
}

function cloudSnapshotToScene(rawSnapshot, manifold, opts) {
  const o = opts || {};
  const snap = normalizeSnapshot(rawSnapshot || {});
  const src = snap.source || {};
  const repoScope = o.repoId || src.repository || 'repository';
  const headSha = (manifold && manifold.selected_rev) || src.head_sha || '';
  const allEvents = (snap.events || []).slice().sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
  const maxSeq = allEvents.length > 0 ? (Number(allEvents[allEvents.length - 1].seq) || allEvents.length) : 0;
  const minSeq = allEvents.length > 0 ? (Number(allEvents[0].seq) || 1) : 0;
  const activeSeq = typeof o.scrubSeq === 'number' && o.scrubSeq > 0 ? Math.min(maxSeq || o.scrubSeq, o.scrubSeq) : null;
  const visibleEvents = activeSeq !== null ? allEvents.filter((ev, idx) => (Number(ev.seq) || (idx + 1)) <= activeSeq) : allEvents;

  const mfComponents = (manifold && Array.isArray(manifold.components)) ? manifold.components : [];
  const mfEdges = (manifold && Array.isArray(manifold.edges)) ? manifold.edges : [];
  const hasCodebaseProjection = mfComponents.length > 0;

  const requestedPerspective = (o.perspective === 'codebase' || o.perspective === 'governance') ? o.perspective : 'auto';
  let activePerspective = 'governance';
  let perspectiveFallbackNotice = '';
  if (requestedPerspective === 'governance') {
    activePerspective = 'governance';
  } else if (hasCodebaseProjection) {
    activePerspective = 'codebase';
  } else {
    activePerspective = 'governance';
    perspectiveFallbackNotice = 'Source-free structural projection not yet published for this repository - viewing Governance specimen';
  }

  const publishedRevisionsCount = hasCodebaseProjection
    ? Math.max(
        1,
        (Array.isArray(manifold.available_revisions) ? manifold.available_revisions.length : 0)
        || (manifold.window && Number(manifold.window.observed_revisions))
        || (Array.isArray(manifold.revisions) ? manifold.revisions.length : 0)
        || 1
      )
    : 0;
  const historicalCoverageNote = hasCodebaseProjection
    ? ('Cloud projection covers ' + publishedRevisionsCount + ' published accepted revision' + (publishedRevisionsCount === 1 ? '' : 's') + '; full commit-by-commit tree history & symbol-level inspection run locally in Darkmatter Desktop.')
    : 'Cloud projection covers 0 published accepted revisions; full commit-by-commit tree history & symbol-level inspection run locally in Darkmatter Desktop.';

  const reentry = o.reentry || null;
  const reentryMarkersById = new Map();
  if (reentry && reentry.status === 'ok' && Array.isArray(reentry.markers)) {
    for (const m of reentry.markers) {
      if (m && m.canonical_id) reentryMarkersById.set(String(m.canonical_id), m);
      if (m && m.entity_id) reentryMarkersById.set(String(m.entity_id), m);
    }
  }

  const entities = [];
  const byId = new Map();
  const stageBuckets = [[], [], [], []];

  function mapEpistemicStateForEngine(badge, status, verState) {
    if (badge === 'verified' || verState === 'verified' || status === 'verified' || status === 'passed') return 'verified';
    if (badge === 'contradictory' || badge === 'pending_consent' || status === 'failed' || status === 'blocked') return 'failed';
    if (badge === 'stale' || status === 'stale') return 'stale';
    if (badge === 'unresolved') return 'claimed_unverified';
    return 'observed';
  }

  function addEntity(spec) {
    if (!spec || !spec.canonical_id || byId.has(spec.canonical_id)) return null;
    const stageIdx = Math.max(0, Math.min(3, Number(spec.stageIndex) || 0));
    const auth = MORPH_AUTHORITY_GRAMMAR[spec.authority_class] ? spec.authority_class : 'service_metadata';
    const reentryHit = reentryMarkersById.get(spec.canonical_id) || reentryMarkersById.get(spec.id) || null;
    const epBadge = spec.epistemic_badge || 'advisory';
    const epState = mapEpistemicStateForEngine(epBadge, spec.status || 'observed', spec.verification_state || '');
    const epFlags = Array.isArray(spec.epistemic_flags) ? spec.epistemic_flags.slice() : [];
    if (epBadge === 'pending_consent' && !epFlags.includes('contradictory')) epFlags.push('contradictory');
    const ent = {
      canonical_id: spec.canonical_id,
      id: spec.id || spec.canonical_id,
      key: { kind: spec.engineKind || spec.kind || 'entity', id: spec.id || spec.canonical_id },
      label: spec.title || spec.id || spec.canonical_id,
      kind: spec.kind || 'entity',
      title: spec.title || spec.id || spec.canonical_id,
      subtitle: spec.subtitle || '',
      stageIndex: stageIdx,
      stageId: MORPH_STAGES[stageIdx].id,
      stratum: stratumIdFromStageIndex(stageIdx),
      authority: spec.engineAuthority || auth,
      authority_class: auth,
      status: spec.status || 'observed',
      verification_state: spec.verification_state || '',
      candidate_sha: spec.candidate_sha || headSha || '',
      epistemic_badge: epBadge,
      epistemic_state: epState,
      epistemic_flags: epFlags,
      in_cycle: Boolean(spec.in_cycle),
      revision: spec.revision || headSha || src.watermark || 'observed',
      coverage: spec.coverage || 'observed',
      freshness: src.freshness || 'live',
      repo_scope: repoScope,
      provenance: spec.provenance || { carrier: src.mode === 'cloud' ? 'cloud_repo_snapshot' : 'local_snapshot', source_location: spec.source_location || repoScope },
      reentry_marker: reentryHit ? String(reentryHit.kind || reentryHit.marker || 'material_decision') : (spec.reentry_marker || ''),
      reentry_detail: reentryHit ? String(reentryHit.summary || reentryHit.reason || '') : '',
      fields: Object.assign({}, spec.fields || {}),
      raw: spec.raw || null,
      x: 0,
      y: 0,
      z: 0,
      radius: spec.radius || 0.36,
    };
    ent.proof_applicability = classifyProofApplicability(ent, headSha);
    if (!ent.fields.proof_applicability) {
      if (ent.proof_applicability === 'candidate_bound_verified') ent.fields.proof_applicability = 'currently_applicable';
      else if (ent.proof_applicability === 'stale_or_superseded') ent.fields.proof_applicability = 'stale_candidate';
    }
    entities.push(ent);
    byId.set(ent.canonical_id, ent);
    if (ent.id && !byId.has(ent.id)) byId.set(ent.id, ent);
    stageBuckets[stageIdx].push(ent);
    return ent;
  }

  const edges = [];
  const edgeKeys = new Set();
  function addEdge(fromKey, toKey, basis, label, extra) {
    const fromEnt = byId.get(fromKey);
    const toEnt = byId.get(toKey);
    if (!fromEnt || !toEnt || fromEnt.canonical_id === toEnt.canonical_id) return;
    const normBasis = MORPH_EDGE_GRAMMAR[basis] ? basis : 'inferred_ref';
    const key = fromEnt.canonical_id + '->' + toEnt.canonical_id + ':' + normBasis + ':' + (label || '');
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    const edgeId = 'edge:' + fromEnt.canonical_id + ':' + toEnt.canonical_id + ':' + normBasis + ':' + (label || 'rel');
    edges.push({
      id: edgeId,
      edge_id: edgeId,
      from: fromEnt.canonical_id,
      to: toEnt.canonical_id,
      from_canonical_id: fromEnt.canonical_id,
      to_canonical_id: toEnt.canonical_id,
      edge_kind: label || normBasis,
      basis: normBasis,
      in_cycle: Boolean(extra && extra.in_cycle),
      label: label || normBasis,
    });
  }

  const govDecisions = Array.isArray(o.governanceDecisions) ? o.governanceDecisions : [];
  const proofs = Array.isArray(snap.proofs) ? snap.proofs : [];

  if (activePerspective === 'codebase' && hasCodebaseProjection) {
    // CODEBASE PERSPECTIVE: Pure source-free structural projection (darkmatter.structural_projection.v1)
    const verifiedProofTargets = new Set();
    for (const p of proofs) {
      const pst = String((p && p.status) || '').toLowerCase();
      if ((pst === 'verified' || pst === 'passed') && p && p.target_ref) {
        verifiedProofTargets.add(String(p.target_ref));
      }
    }

    for (let i = 0; i < mfComponents.length; i++) {
      const c = mfComponents[i] || {};
      if (c.present_at_rev === false) continue;
      const cid = String(c.id || c.name || c.slug || ('comp-' + (i + 1)));
      const humanTitle = (c.name && !String(c.name).startsWith('cmp_'))
        ? String(c.name)
        : ((c.id && !String(c.id).startsWith('cmp_')) ? String(c.id) : String(c.slug || cid));
      const layer = String(c.layer || 'domain').toLowerCase();
      const fileCount = Math.max(1, Number(c.file_count || 1));
      const mass = Math.max(0.5, Number(c.mass || 1.2));
      const approxLines = Number(c.approx_lines || 0);
      const sourceBytes = Number(c.source_bytes || c.approx_bytes || 0)
        || Math.round((approxLines > 0 ? approxLines : (mass * 240 + fileCount * 85)) * 38);
      const explicitIfaces = Array.isArray(c.exported_contracts) && c.exported_contracts.length > 0
        ? c.exported_contracts
        : (Array.isArray(c.interfaces) && c.interfaces.length > 0
          ? c.interfaces
          : ((layer === 'interface' || layer === 'surface') ? [layer + '_contract'] : []));

      let authClass = 'artifact_ref';
      let engAuth = 'artifact_ref';
      if (layer === 'governance') { authClass = 'authored_input'; engAuth = 'authored_input'; }
      else if (layer === 'verification') { authClass = 'authoritative_operational'; engAuth = 'canonical_record'; }
      else if (layer === 'data') { authClass = 'immutable_history'; engAuth = 'immutable_history'; }
      else if (layer === 'interface') { authClass = 'authoritative_operational'; engAuth = 'authoritative_operational'; }

      const statusAtRev = String(c.status_at_rev || 'unchanged').toLowerCase();
      const hasVerified = verifiedProofTargets.has(cid) || verifiedProofTargets.has(humanTitle);
      const isHotChurn = Number(c.churn_heat || 0) >= 0.72;
      let epBadge = 'derived';
      let verState = '';
      if (hasVerified || statusAtRev === 'added') {
        epBadge = 'verified';
        verState = hasVerified ? 'verified' : '';
      } else if (statusAtRev === 'modified' || isHotChurn) {
        epBadge = 'in_progress';
      }

      addEntity({
        canonical_id: 'component:' + cid,
        id: cid,
        kind: 'source_component',
        engineKind: 'source_component',
        title: humanTitle,
        subtitle: layer + (c.language ? ' · ' + c.language : '') + ' · ' + fileCount + ' file' + (fileCount === 1 ? '' : 's'),
        stageIndex: inferStageIndexForLayer(layer, 'source_component'),
        authority_class: authClass,
        engineAuthority: engAuth,
        status: statusAtRev === 'unchanged' ? 'published' : statusAtRev,
        verification_state: verState,
        candidate_sha: String((manifold && manifold.selected_rev) || headSha || ''),
        epistemic_badge: epBadge,
        coverage: (manifold && manifold.completeness && manifold.completeness.partial_coverage) ? 'partial' : 'observed',
        source_location: humanTitle,
        provenance: { carrier: 'cloud_structural_projection', source_location: humanTitle, primary_key: cid },
        fields: {
          source_bytes: sourceBytes,
          file_count: fileCount,
          interfaces: explicitIfaces,
          layer,
          language: String(c.language || ''),
          mass,
          stability_score: Number(c.stability_score ?? 0.8),
          churn_heat: Number(c.churn_heat ?? 0.1),
          transform_count: Number(c.transform_count ?? 0),
          change_kind: statusAtRev,
        },
        raw: c,
      });
    }

    for (const me of mfEdges) {
      if (!me) continue;
      const basis = me.recorded ? 'validated_ref' : (me.kind === 'import' || me.kind === 'calls' ? 'explicit_fk' : 'potential_consequence');
      addEdge('component:' + String(me.from || ''), 'component:' + String(me.to || ''), basis, String(me.kind || 'import'), { in_cycle: Boolean(me.in_cycle) });
    }
  } else {
    // GOVERNANCE PERSPECTIVE: Canonical repository intent, specs, decisions, custody tasks, workspaces, agents, proofs
    const rootSeedId = 'seed:' + repoScope;
    addEntity({
      canonical_id: rootSeedId,
      id: rootSeedId,
      kind: 'repository_intent',
      engineKind: 'living_spec',
      title: repoScope,
      subtitle: 'Governed repository boundary · ' + (src.branch || 'main'),
      stageIndex: 0,
      authority_class: 'authored_input',
      engineAuthority: 'authored_input',
      status: src.freshness === 'live' ? 'active' : (src.freshness || 'observed'),
      epistemic_badge: (snap.summary && snap.summary.proof_count > 0) ? 'verified' : 'advisory',
      radius: 0.44,
      raw: { repository: repoScope, branch: src.branch || 'main', head_sha: headSha, mode: src.mode || 'cloud', read_only: true },
    });

    const knowledgeItems = Array.isArray(snap.knowledge) ? snap.knowledge : [];
    for (let i = 0; i < knowledgeItems.length; i++) {
      const k = knowledgeItems[i] || {};
      const kid = String(k.id || k.knowledge_id || ('know-' + (i + 1)));
      const kKind = String(k.kind || k.type || 'knowledge').toLowerCase();
      const isSeed = kKind === 'intent' || kKind === 'spec' || kKind === 'policy' || kKind === 'claim' || kKind === 'commitment';
      addEntity({
        canonical_id: 'knowledge:' + kid,
        id: kid,
        kind: isSeed ? (kKind === 'claim' ? 'claim' : 'spec') : (kKind === 'decision' ? 'decision' : 'knowledge'),
        engineKind: isSeed ? 'living_spec' : (kKind === 'decision' ? 'decision' : 'obligation'),
        title: String(k.title || k.summary || kid),
        subtitle: String(k.kind || 'knowledge') + (k.status ? ' · ' + k.status : ''),
        stageIndex: isSeed ? 0 : 1,
        authority_class: isSeed ? (kKind === 'claim' ? 'assertion' : 'authored_input') : (kKind === 'decision' ? 'immutable_history' : 'advisory_knowledge'),
        status: String(k.status || 'accepted'),
        epistemic_badge: kKind === 'decision' ? 'verified' : (kKind === 'claim' ? 'unresolved' : 'advisory'),
        provenance: { carrier: 'cloud_knowledge', source_location: repoScope, primary_key: kid },
        raw: k,
      });
    }

    for (let i = 0; i < govDecisions.length; i++) {
      const gd = govDecisions[i] || {};
      const gid = String(gd.request_id || ('gov-' + (i + 1)));
      addEntity({
        canonical_id: 'governance:' + gid,
        id: gid,
        kind: 'governance_decision',
        engineKind: 'decision',
        title: String(gd.summary || gd.title || 'Governance Consent Request'),
        subtitle: String(gd.action_kind || 'consent') + ' · ' + String(gd.status || 'pending'),
        stageIndex: 1,
        authority_class: 'immutable_history',
        status: String(gd.status || 'pending'),
        candidate_sha: String(gd.candidate_commit_sha || ''),
        epistemic_badge: String(gd.status || 'pending') === 'pending' ? 'pending_consent' : 'verified',
        reentry_marker: String(gd.status || 'pending') === 'pending' ? 'actionable_human_dependency' : '',
        radius: 0.41,
        provenance: { carrier: 'cloud_governance_consent', source_location: gd.project_id || repoScope, primary_key: gid },
        raw: gd,
      });
    }

    const milestoneEvents = visibleEvents.slice(-8);
    for (let i = 0; i < milestoneEvents.length; i++) {
      const ev = milestoneEvents[i] || {};
      const eid = String(ev.event_id || ev.id || ('ev-' + (ev.seq || (i + 1))));
      addEntity({
        canonical_id: 'event:' + eid,
        id: eid,
        kind: 'event',
        engineKind: 'event',
        title: String(ev.summary || ev.kind || eid),
        subtitle: 'seq:' + String(ev.seq || (i + 1)) + (ev.actor ? ' · ' + ev.actor : ''),
        stageIndex: 1,
        authority_class: 'immutable_history',
        status: String(ev.tier || 'milestone'),
        epistemic_badge: String(ev.kind || '').includes('verified') ? 'verified' : 'advisory',
        radius: 0.30,
        provenance: { carrier: 'cloud_event_stream', source_location: repoScope, primary_key: eid },
        raw: ev,
      });
    }

    const tasks = Array.isArray(snap.tasks) ? snap.tasks : [];
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i] || {};
      const tid = String(t.id || t.task_id || ('task-' + (i + 1)));
      const st = String(t.status || 'open').toLowerCase();
      const ver = String(t.verification_state || '').toLowerCase();
      let badge = 'in_progress';
      if (ver === 'verified' || st === 'verified_done' || st === 'done') badge = 'verified';
      else if (st === 'blocked' || st === 'failed') badge = 'contradictory';
      else if (t.lease_state === 'stale' || ver === 'stale') badge = 'stale';
      else if (st === 'open') badge = 'unresolved';
      addEntity({
        canonical_id: 'task:' + tid,
        id: tid,
        kind: 'task',
        engineKind: 'task',
        title: String(t.title || tid),
        subtitle: st + (t.owner || t.assigned_to ? ' · ' + (t.owner || t.assigned_to) : ''),
        stageIndex: 2,
        authority_class: 'authoritative_operational',
        status: st,
        verification_state: ver,
        epistemic_badge: badge,
        radius: 0.40,
        provenance: { carrier: 'cloud_tasks', source_location: repoScope, primary_key: tid },
        raw: t,
      });
    }

    const workspaces = Array.isArray(snap.workspaces) ? snap.workspaces : [];
    for (let i = 0; i < workspaces.length; i++) {
      const w = workspaces[i] || {};
      const wid = String(w.id || w.workspace_id || ('ws-' + (i + 1)));
      addEntity({
        canonical_id: 'workspace:' + wid,
        id: wid,
        kind: 'workspace',
        engineKind: 'authoring_binding',
        title: String(w.branch || wid),
        subtitle: 'workspace · ' + String(w.status || 'active') + (w.owner ? ' · ' + w.owner : ''),
        stageIndex: 2,
        authority_class: 'authoritative_operational',
        status: String(w.status || 'active'),
        epistemic_badge: String(w.status || '').toLowerCase() === 'stale' ? 'stale' : 'in_progress',
        radius: 0.34,
        provenance: { carrier: 'cloud_workspaces', source_location: repoScope, primary_key: wid },
        raw: w,
      });
    }

    const agents = Array.isArray(snap.agents) ? snap.agents : [];
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i] || {};
      const aid = String(a.agent_id || a.id || a.name || ('agent-' + (i + 1)));
      addEntity({
        canonical_id: 'agent:' + aid,
        id: aid,
        kind: 'agent',
        engineKind: 'agent',
        title: String(a.name || aid),
        subtitle: 'agent · ' + String(a.status || 'active'),
        stageIndex: 2,
        authority_class: 'service_metadata',
        status: String(a.status || 'active'),
        epistemic_badge: 'in_progress',
        radius: 0.29,
        provenance: { carrier: 'cloud_agents', source_location: repoScope, primary_key: aid },
        raw: a,
      });
    }

    for (let i = 0; i < proofs.length; i++) {
      const p = proofs[i] || {};
      const pid = String(p.id || p.proof_id || ('proof-' + (i + 1)));
      const pst = String(p.status || 'verified').toLowerCase();
      addEntity({
        canonical_id: 'proof:' + pid,
        id: pid,
        kind: 'proof',
        engineKind: 'task_verification',
        title: String(p.kind || p.summary || pid),
        subtitle: pst + (p.target_ref ? ' · ' + p.target_ref : ''),
        stageIndex: 3,
        authority_class: 'artifact_ref',
        status: pst,
        verification_state: pst,
        candidate_sha: String(p.candidate_sha || p.commit_sha || headSha || ''),
        epistemic_badge: (pst === 'verified' || pst === 'passed') ? 'verified' : (pst === 'stale' ? 'stale' : 'contradictory'),
        radius: 0.39,
        provenance: { carrier: 'cloud_proofs', source_location: repoScope, primary_key: pid },
        raw: p,
      });
    }

    const rels = Array.isArray(snap.relations) ? snap.relations : [];
    for (const r of rels) {
      if (!r) continue;
      const f = String(r.from || r.source || r.from_id || '');
      const t = String(r.to || r.target || r.to_id || '');
      const basis = String(r.basis || r.kind || 'explicit_fk');
      addEdge(f, t, basis === 'inferred' ? 'inferred_ref' : 'explicit_fk', String(r.kind || 'relation'));
    }

    for (const w of workspaces) {
      const wid = 'workspace:' + String(w.id || w.workspace_id || '');
      if (w.task_id) addEdge('task:' + String(w.task_id), wid, 'witnessed_effect', 'custody_binding');
    }
    for (const a of agents) {
      const aid = 'agent:' + String(a.agent_id || a.id || a.name || '');
      if (a.current_task) addEdge(aid, 'task:' + String(a.current_task), 'witnessed_effect', 'active_lease');
    }
    for (const p of proofs) {
      const pid = 'proof:' + String(p.id || p.proof_id || '');
      if (p.target_ref) {
        addEdge('task:' + String(p.target_ref), pid, 'validated_ref', 'proof_verifies');
        addEdge(String(p.target_ref), pid, 'validated_ref', 'proof_verifies');
      }
    }
    for (const ent of stageBuckets[1]) {
      addEdge(rootSeedId, ent.canonical_id, 'recorded_assertion', 'governs');
    }
    for (const ent of stageBuckets[2]) {
      if (ent.kind === 'task') {
        const parentAnchor = stageBuckets[1][0] ? stageBuckets[1][0].canonical_id : rootSeedId;
        addEdge(parentAnchor, ent.canonical_id, 'explicit_fk', 'scopes');
      }
    }
  }

  // Deterministic Topology-Driven Multiscale 3D Layout (0.0 permutation & selection/hover/marker drift!)
  const topology = computeTopologyLayout({ entities, edges });
  const nodeMetaById = new Map();
  for (const n of topology.nodes) {
    nodeMetaById.set(n.canonicalId, n);
  }
  for (const ent of entities) {
    const n = nodeMetaById.get(ent.canonical_id);
    if (n && n.pos) {
      ent.x = n.pos[0];
      ent.y = n.pos[1];
      ent.z = n.pos[2];
      ent.regionId = n.regionId || null;
      ent.neighborhoodId = n.neighborhoodId || null;
      ent.degree = n.degree || 0;
      ent.inTopologicalCycle = Boolean(n.inTopologicalCycle);
      ent.sccId = n.sccId || null;
      ent.sccSize = n.sccSize || 0;
    }
  }

  // 4-bucket Epistemic Summary
  const epistemicSummary = {
    verified_head_bound: 0,
    actionable_attention: 0,
    in_progress_operational: 0,
    advisory_and_derived: 0,
  };
  for (const e of entities) {
    if (e.epistemic_badge === 'verified' && e.proof_applicability === 'candidate_bound_verified') {
      epistemicSummary.verified_head_bound += 1;
    } else if (
      e.epistemic_badge === 'contradictory' ||
      e.epistemic_badge === 'stale' ||
      e.epistemic_badge === 'pending_consent' ||
      e.inTopologicalCycle ||
      e.reentry_marker === 'actionable_human_dependency' ||
      e.reentry_marker === 'invalidated_proof'
    ) {
      epistemicSummary.actionable_attention += 1;
    } else if (e.authority_class === 'authoritative_operational') {
      epistemicSummary.in_progress_operational += 1;
    } else {
      epistemicSummary.advisory_and_derived += 1;
    }
  }

  const observedDomains = ['tasks', 'workspaces', 'proofs', 'knowledge', 'events', 'relations'];
  if (hasCodebaseProjection) observedDomains.push('structural_projection');
  if (govDecisions.length > 0) observedDomains.push('governance_decisions');
  if (reentry && reentry.status === 'ok') observedDomains.push('supervisory_reentry');

  const unavailableDomains = [
    {
      id: 'source_files',
      label: 'Source Files & Symbol Extraction',
      reason: 'Decapod Cloud is source-free and read-only; source blobs and symbol-level inspection remain local in Darkmatter Desktop.',
    },
    {
      id: 'machine_private_custody',
      label: 'Machine-Private Custody',
      reason: 'Uncommitted worktree state, local execution, and provider keys stay isolated on your machine.',
    },
  ];
  if (!reentry || reentry.status !== 'ok') {
    unavailableDomains.push({
      id: 'supervisory_reentry',
      label: 'Supervisory Re-entry Delta',
      reason: (reentry && reentry.reason) || 'Supervisory re-entry observation is not yet active on this Cloud repository.',
    });
  }

  const scene = {
    schema_version: 'darkmatter.morphogenesis.cloud.v2',
    presentation_contract: PRESENTATION_CONTRACT_VERSION,
    perspective: activePerspective,
    has_codebase_projection: hasCodebaseProjection,
    perspective_fallback_notice: perspectiveFallbackNotice,
    published_revisions_count: publishedRevisionsCount,
    observed_at: snap.generated_at || new Date().toISOString(),
    source: {
      mode: src.mode || 'cloud',
      repository: repoScope,
      repo_scope: repoScope,
      tenant_scope: src.mode === 'cloud' ? 'decapod_cloud' : 'local',
      branch: src.branch || 'main',
      head_sha: headSha,
      watermark: src.watermark || '',
      freshness: src.freshness || 'live',
      read_only: true,
    },
    entities,
    edges,
    events: allEvents,
    topology,
    stages: MORPH_STAGES,
    epistemic_summary: epistemicSummary,
    voxel_field: buildMorphVoxelField(entities),
    coverage: {
      status: src.mode === 'cloud' ? 'cloud_source_free_partial' : 'local_observed',
      partial_coverage: src.mode === 'cloud',
      published_revisions_count: publishedRevisionsCount,
      historical_coverage_note: historicalCoverageNote,
      observed_domains: observedDomains,
      unavailable_domains: unavailableDomains,
      head_sha: headSha,
    },
    timeline: {
      events: allEvents,
      revisions: (manifold && Array.isArray(manifold.revisions)) ? manifold.revisions : [],
      selected_rev: (manifold && manifold.selected_rev) || headSha || '',
      visible_count: visibleEvents.length,
      min_seq: minSeq,
      max_seq: maxSeq,
      active_seq: activeSeq,
    },
    reentry: reentry || { status: 'unavailable', observation_status: 'incomplete_observation', unavailable: true },
  };

  for (const ent of scene.entities) {
    ent.subject_ref = createSubjectRef(scene, ent);
  }
  return scene;
}

function createMorphogenesisRenderer(canvas, hudCanvas, opts) {
  const o = opts || {};
  let destroyed = false;
  let engine = null;
  let webglAvailable = false;
  let contextLost = false;
  let lastScene = null;
  let lastViewState = null;
  let lastTheme = 'dark';
  let lastFrameInfo = null;
  let projectedHitCache = [];
  let entityByIdCache = new Map();

  function mapQualityToEngine(q) {
    if (q === 'fallback_2d' || q === '2d') return '2d';
    if (q === 'low' || q === 'balanced' || q === 'high') return q;
    return 'high';
  }

  function buildNeighborsMap(scene) {
    const map = new Map();
    for (const ed of (scene && scene.edges) || []) {
      const a = ed.from_canonical_id || ed.from;
      const b = ed.to_canonical_id || ed.to;
      if (!a || !b) continue;
      if (!map.has(a)) map.set(a, []);
      if (!map.has(b)) map.set(b, []);
      map.get(a).push({ otherID: b, edge: ed });
      map.get(b).push({ otherID: a, edge: ed });
    }
    return map;
  }

  function buildMarkerMap(scene) {
    const map = new Map();
    for (const ent of (scene && scene.entities) || []) {
      if (ent.reentry_marker) {
        const rg = MORPH_REENTRY_GRAMMAR[ent.reentry_marker] || MORPH_REENTRY_GRAMMAR.material_decision;
        map.set(ent.canonical_id, { kind: ent.reentry_marker, color: rg.color });
      }
    }
    return map;
  }

  if (canvas && o.initialQuality !== 'fallback_2d') {
    try {
      engine = new WebGL2SpecimenEngine(canvas, {
        design: 'mineral_manifold',
        onContextLost() {
          contextLost = true;
          webglAvailable = false;
          if (typeof o.onWebGLStatusChange === 'function') {
            o.onWebGLStatusChange({ webglActive: false, contextLost: true });
          }
          if (lastScene && lastViewState) renderFrame(lastScene, lastViewState, lastTheme);
        },
        onContextRestored() {
          contextLost = false;
          webglAvailable = Boolean(engine && engine.supported);
          if (typeof o.onWebGLStatusChange === 'function') {
            o.onWebGLStatusChange({ webglActive: webglAvailable, contextLost: !webglAvailable });
          }
          if (lastScene && lastViewState) renderFrame(lastScene, lastViewState, lastTheme);
        },
      });
      webglAvailable = Boolean(engine && engine.supported);
    } catch (_) {
      engine = null;
      webglAvailable = false;
    }
  }

  if (typeof o.onWebGLStatusChange === 'function') {
    o.onWebGLStatusChange({ webglActive: webglAvailable, contextLost: false });
  }

  function drawHudOverlay(scene, vs, viewProj, cssW, cssH, dpr, theme, lodInfo) {
    if (!hudCanvas || typeof hudCanvas.getContext !== 'function') return;
    const ctx = hudCanvas.getContext('2d');
    if (!ctx) return;
    const bw = Math.max(1, Math.round(cssW * dpr));
    const bh = Math.max(1, Math.round(cssH * dpr));
    if (hudCanvas.width !== bw || hudCanvas.height !== bh) {
      hudCanvas.width = bw;
      hudCanvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const isLight = theme === 'light';
    const pillBg = isLight ? 'rgba(248, 250, 252, 0.86)' : 'rgba(10, 14, 24, 0.72)';
    const pillBorder = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(148, 163, 184, 0.20)';
    const textPrimary = isLight ? '#0f172a' : '#e6edf7';
    const textMuted = isLight ? '#475569' : '#94a3b8';

    const topology = (engine && engine.topology) || (scene && scene.topology) || null;
    const placedBoxes = [];

    function tryPlaceBox(x, y, w, h, force) {
      if (!force) {
        for (const b of placedBoxes) {
          if (x < b.x + b.w + 6 && x + w + 6 > b.x && y < b.y + b.h + 6 && y + h + 6 > b.y) {
            return false;
          }
        }
      }
      placedBoxes.push({ x, y, w, h });
      return true;
    }

    // 1. Projected Entity Hit Cache + Focused / Hovered Specimen Callout Pill (placed FIRST so region labels never collide!)
    projectedHitCache = [];
    const entities = (scene && scene.entities) || [];
    const explodeAmt = vs.explode ? 1.0 : 0.0;
    const focusCandidates = [];
    const focusedTitles = new Set();

    for (const ent of entities) {
      const basePos = [ent.x || 0, ent.y || 0, ent.z || 0];
      const wp = computeExplodedWorldPos(basePos, ent.stageIndex ?? 1.5, explodeAmt);
      const pt = projectWorldToScreen(wp, viewProj, cssW, cssH);
      if (!pt.visible) continue;
      projectedHitCache.push({ entity: ent, sx: pt.x, sy: pt.y, r: 18, depth: pt.ndcZ });
      const isSel = ent.canonical_id === vs.selectedId;
      const isHov = ent.canonical_id === vs.hoveredId;
      if (isSel || isHov) {
        focusCandidates.push({ ent, pt, isSel, isHov });
        focusedTitles.add(truncateText(ent.title || ent.label || ent.canonical_id, 24));
      }
    }

    for (const { ent, pt, isSel } of focusCandidates) {
      if (pt.x < 42 || pt.x > cssW - 42 || pt.y < 36 || pt.y > cssH - 54) continue;
      const txt = truncateText(ent.title || ent.label || ent.canonical_id, 30);
      ctx.font = '600 11px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
      const tw = ctx.measureText(txt).width;
      const pw = tw + 22;
      const ph = 22;
      const rx = Math.max(12, Math.min(cssW - pw - 12, pt.x - pw * 0.5));
      const ry = Math.max(46, pt.y - 34);
      tryPlaceBox(rx, ry, pw, ph, true);

      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(12, 18, 30, 0.92)';
      ctx.strokeStyle = isSel ? '#38bdf8' : pillBorder;
      ctx.lineWidth = isSel ? 1.4 : 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, pw, ph, 7);
      else ctx.rect(rx, ry, pw, ph);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSel ? '#38bdf8' : '#10b981';
      ctx.beginPath();
      ctx.arc(rx + 9, ry + ph * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = textPrimary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, rx + 16, ry + ph * 0.5 + 0.5);
    }

    // 2. Subtle Macro / Meso Topology Region Callouts (placed cleanly above mineral crests with zero overlap!)
    const lod = lodInfo || { level: 'macro', macro: 1, meso: 0, micro: 0 };
    if (topology && Array.isArray(topology.regions) && vs.mode !== 'voxel' && lod.micro < 0.72) {
      const regAlpha = Math.max(0.25, Math.min(0.95, lod.macro * 0.92 + lod.meso * 0.45));
      for (const reg of topology.regions.slice(0, 9)) {
        if (!reg.centroid) continue;
        const lbl = truncateText(reg.label || 'Region', 24);
        const crestPos = [reg.centroid[0], reg.centroid[1] + Math.min(0.85, (reg.radius || 0.6) * 0.52), reg.centroid[2]];
        const pt = projectWorldToScreen(crestPos, viewProj, cssW, cssH);
        if (!pt.visible || pt.x < 56 || pt.x > cssW - 56 || pt.y < 54 || pt.y > cssH - 68) continue;
        const cntTxt = String(reg.constituentCount || 0);
        ctx.font = '500 10.5px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
        const tw = ctx.measureText(lbl).width;
        ctx.font = '500 9.5px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
        const cw = ctx.measureText(cntTxt).width;
        const pw = tw + cw + 22;
        const ph = 20;
        const rx = pt.x - pw * 0.5;
        let ry = pt.y - ph * 0.5 - 18;
        if (!tryPlaceBox(rx, ry, pw, ph, false)) {
          ry = pt.y - ph * 0.5 - 46;
          if (!tryPlaceBox(rx, ry, pw, ph, false)) continue;
        }

        ctx.save();
        ctx.globalAlpha = reg.isUnlinked ? regAlpha * 0.62 : regAlpha;
        ctx.fillStyle = pillBg;
        ctx.strokeStyle = pillBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, pw, ph, 10);
        else ctx.rect(rx, ry, pw, ph);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = textPrimary;
        ctx.font = '500 10.5px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, rx + 9, ry + ph * 0.5 + 0.5);

        ctx.fillStyle = textMuted;
        ctx.font = '500 9.5px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(cntTxt, rx + 14 + tw, ry + ph * 0.5 + 0.5);
        ctx.restore();
      }
    }

    // 3. Active Surgical Slice Indicator
    if (vs.sliceAxis && vs.sliceAxis !== 'off') {
      const sliceLabel = 'SLICE ' + vs.sliceAxis.toUpperCase() + ' · ' + Math.round((vs.sliceOffset || 0) * 100) + '%';
      ctx.font = '600 10px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      const sw = ctx.measureText(sliceLabel).width + 18;
      const sy = cssH - 64;
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(8,22,36,0.86)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(16, sy, sw, 22, 6);
      else ctx.rect(16, sy, sw, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0369a1' : '#7dd3fc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sliceLabel, 25, sy + 11.5);
    }
  }

  function renderFallback2D(scene, vs, cssW, cssH, dpr, theme) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bw = Math.max(1, Math.round(cssW * dpr));
    const bh = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isLight = theme === 'light';
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.44, 30, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    if (isLight) {
      bgGrad.addColorStop(0, '#f7f8fa');
      bgGrad.addColorStop(1, '#e9edf3');
    } else {
      bgGrad.addColorStop(0, '#090d16');
      bgGrad.addColorStop(1, '#04060b');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const yaw = Number.isFinite(vs.yaw) ? vs.yaw : 0.54;
    const pitch = Math.max(-1.2, Math.min(1.2, Number.isFinite(vs.pitch) ? vs.pitch : 0.38));
    const dist = Math.max(2.0, Math.min(26.0, Number.isFinite(vs.distance) ? vs.distance : 11.2));
    const focus = [vs.panX || 0, vs.panY || 0, 0];
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const eye = [focus[0] + dist * cp * sy, focus[1] + dist * sp, focus[2] + dist * cp * cy];
    const aspect = cssW / Math.max(1, cssH);
    const view = mat4LookAt(eye, focus, [0, 1, 0]);
    const proj = vs.mode === 'schematic'
      ? mat4Ortho(-dist * 0.42 * aspect, dist * 0.42 * aspect, -dist * 0.42, dist * 0.42, 0.1, 120)
      : mat4Perspective((40 * Math.PI) / 180, aspect, 0.1, 120);
    const vp = mat4Multiply(proj, view);

    const topology = scene.topology || computeTopologyLayout(scene);
    const explodeAmt = vs.explode ? 1.0 : 0.0;
    const sliceBound = Math.max(2.6, (topology.bounds && topology.bounds.connectedRadius ? topology.bounds.connectedRadius : 3.2) * 0.95);
    const slicePos = (vs.sliceOffset || 0) * sliceBound;

    // 1. Subtle Organic Region Halos in 2D Fallback
    for (const reg of topology.regions || []) {
      if (reg.isUnlinked || !reg.centroid) continue;
      const pt = projectWorldToScreen(reg.centroid, vp, cssW, cssH);
      if (!pt.visible) continue;
      const rPx = Math.max(22, Math.min(120, ((reg.radius || 0.7) / Math.max(2, dist)) * cssH * 0.95));
      ctx.save();
      ctx.fillStyle = isLight ? 'rgba(71, 85, 105, 0.06)' : 'rgba(120, 165, 205, 0.08)';
      ctx.strokeStyle = isLight ? 'rgba(71, 85, 105, 0.18)' : 'rgba(148, 185, 220, 0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Macro Braided Conduits & Internal Edges
    const posById = new Map();
    for (const ent of scene.entities || []) {
      posById.set(ent.canonical_id, computeExplodedWorldPos([ent.x || 0, ent.y || 0, ent.z || 0], ent.stageIndex ?? 1.5, explodeAmt));
    }
    for (const edge of scene.edges || []) {
      const a3 = posById.get(edge.from_canonical_id || edge.from);
      const b3 = posById.get(edge.to_canonical_id || edge.to);
      if (!a3 || !b3) continue;
      if (isPointClipped(a3, vs.sliceAxis, slicePos) || isPointClipped(b3, vs.sliceAxis, slicePos)) continue;
      const a = projectWorldToScreen(a3, vp, cssW, cssH);
      const b = projectWorldToScreen(b3, vp, cssW, cssH);
      if (!a.visible || !b.visible) continue;
      const st = edgeStyleForBasis(edge.basis, edge.in_cycle);
      ctx.strokeStyle = 'rgba(' + Math.round(st.color[0] * 255) + ',' + Math.round(st.color[1] * 255) + ',' + Math.round(st.color[2] * 255) + ',' + (vs.xray ? 0.28 : st.color[3] * 0.75) + ')';
      ctx.lineWidth = Math.max(1, st.radius * 120);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 16, b.x, b.y);
      ctx.stroke();
    }

    // 3. Depth-sorted Mineral Specimen Nodes
    const items = [];
    for (const ent of scene.entities || []) {
      const p3 = posById.get(ent.canonical_id);
      if (!p3 || isPointClipped(p3, vs.sliceAxis, slicePos)) continue;
      const pt = projectWorldToScreen(p3, vp, cssW, cssH);
      if (pt.visible) items.push({ ent, pt });
    }
    items.sort((a, b) => b.pt.ndcZ - a.pt.ndcZ);
    for (const { ent, pt } of items) {
      const posture = classifyProofPosture(ent);
      let rgb = authorityColorRgb(ent.authority || ent.authority_class);
      if (posture === 'verified') rgb = [0.204, 0.827, 0.600];
      else if (posture === 'error' || ent.inTopologicalCycle) rgb = [0.902, 0.290, 0.408];
      else if (posture === 'stale') rgb = [0.886, 0.659, 0.235];
      if (ent.canonical_id === vs.selectedId) rgb = [0.490, 0.827, 0.988];
      const r = Math.max(4.5, Math.min(14, 5.5 + Math.log2(1 + (ent.degree || 0)) * 2.2));
      ctx.fillStyle = 'rgb(' + Math.round(rgb[0] * 255) + ',' + Math.round(rgb[1] * 255) + ',' + Math.round(rgb[2] * 255) + ')';
      ctx.globalAlpha = vs.xray ? 0.42 : 0.92;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (ent.canonical_id === vs.selectedId) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawHudOverlay(scene, vs, vp, cssW, cssH, dpr, theme, computeSemanticZoomWeights(11.2 / Math.max(1.2, dist)));
  }

  function renderFrame(scene, vs, theme) {
    if (destroyed || !scene) return null;
    const isNewScene = lastScene !== scene;
    lastScene = scene;
    lastViewState = vs;
    lastTheme = theme || 'dark';

    entityByIdCache = new Map();
    for (const ent of scene.entities || []) {
      entityByIdCache.set(ent.canonical_id, ent);
    }

    const hostEl = (canvas && canvas.parentElement) || canvas;
    const rect = hostEl && typeof hostEl.getBoundingClientRect === 'function'
      ? hostEl.getBoundingClientRect()
      : { width: 1120, height: 680 };
    const cssW = Math.max(320, Math.round(rect.width || 1120));
    const cssH = Math.max(240, Math.round(rect.height || 680));
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio) : 1;

    if (engine && engine.supported && !contextLost && vs.quality !== 'fallback_2d') {
      engine.resize(cssW, cssH, dpr);
      const engineMode = vs.mode === 'voxel' ? 'voxel' : (vs.mode === 'decompose' ? 'decompose' : 'mesh');
      const engineProj = vs.mode === 'schematic' ? 'orthographic' : 'perspective';
      const topoRadius = (scene.topology && scene.topology.bounds && scene.topology.bounds.connectedRadius) || 3.2;
      const slicePos = (vs.sliceOffset || 0) * Math.max(2.6, topoRadius * 0.95);

      if (isNewScene) {
        engine.setScene(scene, {
          markerMap: buildMarkerMap(scene),
          neighborsById: buildNeighborsMap(scene),
          refitCamera: Boolean(vs.refitCamera),
        });
      }

      engine.updateState({
        design: 'mineral_manifold',
        mode: engineMode,
        projection: engineProj,
        quality: mapQualityToEngine(vs.quality),
        theme: lastTheme,
        xray: Boolean(vs.xray),
        stratumTint: Boolean(vs.stratumTint),
        explode: vs.explode ? 1.0 : 0.0,
        sliceAxis: vs.sliceAxis || 'off',
        slicePos,
        reducedMotion: true,
        selectedCanonicalId: vs.selectedId || null,
        hoveredCanonicalId: vs.hoveredId || null,
      });

      const baseDist = engine.baseDistance || 11.2;
      const camDist = Number.isFinite(vs.distance) ? vs.distance : baseDist;
      engine.setCameraImmediate({
        yaw: Number.isFinite(vs.yaw) ? vs.yaw : 0.54,
        pitch: Number.isFinite(vs.pitch) ? vs.pitch : 0.38,
        distance: camDist,
        target: [vs.panX || 0, vs.panY || 0, 0],
        projection: engineProj,
      });

      const info = engine.renderFrame();
      lastFrameInfo = info;
      if (info && info.viewProj) {
        drawHudOverlay(scene, vs, info.viewProj, cssW, cssH, engine.viewport.dpr || dpr, lastTheme, info.lod);
      }
      return info;
    }

    renderFallback2D(scene, vs, cssW, cssH, dpr, lastTheme);
    const baseDist = 11.2;
    const dist = Number.isFinite(vs.distance) ? vs.distance : baseDist;
    lastFrameInfo = { lod: computeSemanticZoomWeights(baseDist / Math.max(1.2, dist)) };
    return lastFrameInfo;
  }

  function pickAt(cssX, cssY) {
    if (!lastScene || !lastViewState) return null;
    if (engine && engine.supported && !contextLost && lastViewState.quality !== 'fallback_2d') {
      const hit = engine.pickAt(cssX, cssY);
      if (hit) {
        if (hit.kind === 'entity' && hit.canonicalId) {
          return entityByIdCache.get(hit.canonicalId) || hit.entity || null;
        }
        if (hit.kind === 'region' && hit.region && Array.isArray(hit.region.constituentIds) && hit.region.constituentIds.length > 0) {
          const anchor = entityByIdCache.get(hit.region.anchorId) || entityByIdCache.get(hit.region.constituentIds[0]);
          if (anchor) return anchor;
        }
      }
    }
    let best = null;
    let bestDist = Infinity;
    for (const h of projectedHitCache) {
      const d = Math.hypot(h.sx - cssX, h.sy - cssY);
      if (d <= h.r && d < bestDist) {
        best = h.entity;
        bestDist = d;
      }
    }
    return best;
  }

  return {
    isWebGL2Active() {
      return Boolean(engine && engine.supported && !contextLost);
    },
    getBaseDistance() {
      return (engine && engine.baseDistance) ? engine.baseDistance : 11.2;
    },
    getLOD() {
      return (lastFrameInfo && lastFrameInfo.lod) || { level: 'macro', zoomRatio: 1 };
    },
    renderFrame,
    pickAt,
    destroy() {
      destroyed = true;
      if (engine) {
        try { engine.dispose(); } catch (_) {}
        engine = null;
      }
    },
  };
}

/**
 * Mounts the read-only Darkmatter v4.3.0 analytical instrument inside `container`.
 *
 * Returns { refresh(), refreshManifold(), refreshReentry(), setRepository(repoId), setRepositories(list), setHorizon(h), setZoomLevel(z, wellId?), setLens(id), setMorphMode(m), setMorphSlice(axis, off), setMorphXRay(on), setMorphExplode(on), setMorphQuality(q), setInspectorTab(tab), selectEntity(id), setTheme(t), toggleAmnion(open?), getRuntimeCapabilities(), getScene(), getState(), unmount() }.
 */
function mountDarkmatter(container, options = {}) {
  if (!container) {
    throw new Error('Darkmatter.mount requires a target container element');
  }
  const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('Darkmatter.mount requires a DOM document');
  }
  const win = doc.defaultView;

  const hasManifoldProvider = typeof options.fetchManifold === 'function' || Boolean(options.manifold);
  const resolvedInitialLens = options.initialLens
    ? String(options.initialLens)
    : (options.mode === 'cloud' ? 'morphogenesis' : (hasManifoldProvider ? 'manifold' : 'morphogenesis'));
  const hasLocalAmnionAdapter = Boolean(options.amnion && typeof options.amnion.mountPanel === 'function' && options.mode !== 'cloud');
  const resolvedAmnionAvailable = options.mode === 'cloud' ? true : hasLocalAmnionAdapter;

  const state = {
    unmounted: false,
    title: options.title || 'Darkmatter',
    mode: options.mode || 'local',
    theme: resolveInitialTheme(options.theme, win),
    repositories: Array.isArray(options.repositories) ? options.repositories.slice() : [],
    horizon: options.horizon || null,
    selectedRepoId: options.selectedRepoId || (Array.isArray(options.repositories) && options.repositories[0] ? options.repositories[0].id : ''),
    lens: resolvedInitialLens,
    zoomLevel: typeof options.initialZoomLevel === 'number' ? options.initialZoomLevel : 1,
    selectedWellId: '',
    horizonView: options.initialHorizonView || ((typeof options.fetchAssembly === 'function' || options.assembly) ? 'estate' : 'cards'),
    attentionOpen: false,
    attentionFilter: 'all',
    showInferredEdges: false,
    frozen: false,
    compareMode: 'off',
    // Interactive Pan/Zoom camera for Evolution Canvas SVG
    camZoom: 1,
    camPanX: 0,
    camPanY: 0,
    // System Manifold v4.0 spatial engineering state
    manifoldAvailable: hasManifoldProvider,
    manifoldData: options.manifold || null,
    manifoldLoading: hasManifoldProvider && !options.manifold,
    manifoldError: null,
    manifoldView: ['network', 'matrix', 'territory', 'lineage', 'strata'].includes(options.initialManifoldView) ? options.initialManifoldView : 'network',
    manifoldPerspective: ['accepted', 'emerging', 'proposed'].includes(options.initialPerspective) ? options.initialPerspective : 'accepted',
    manifoldFilterOpen: false,
    manifoldSignalsOpen: false,
    manifoldTimelineOpen: false,
    territoryMetric: 'approx_lines',
    manifoldRev: options.initialRev || '',
    manifoldCompareMode: Boolean(options.initialCompareRev),
    manifoldCompareRev: options.initialCompareRev || '',
    manifoldLimit: 80,
    manifoldCursor: '',
    manifoldSelectedComponent: options.initialIsolate || options.initialInspectComponent || '',
    manifoldIsolated: options.initialIsolate || '',
    manifoldLayerSlice: options.initialLayer || '',
    manifoldSearch: '',
    manifoldDirectoryOpen: false,
    manifoldShowAllEdges: false,
    manifoldShowPotential: true,
    manifoldCamZoom: 1,
    manifoldCamPanX: 0,
    manifoldCamPanY: 0,
    manifoldLineageCache: new Map(),
    manifoldLineageLoading: false,
    manifoldEpoch: 0,
    manifoldAbortCtrl: null,
    manifoldLineageAbortCtrl: null,
    // v3.1: Composed Multi-Repository Architectural Assembly state
    manifoldAssemblyMode: Boolean(options.initialAssemblyMode),
    assemblyData: options.assembly || null,
    assemblyLoading: false,
    assemblyError: null,
    assemblyRepos: options.initialAssemblyRepos || '',
    assemblyAbortCtrl: null,
    workView: 'board',
    workVerifyFilter: 'all',
    search: '',
    tierFilter: 'milestone',
    scrubSeq: null,
    proofFilter: 'all',
    contextFilter: 'all',
    contextGraphOpen: true,
    // Agents Presence Roster is COLLAPSED BY DEFAULT (subordinate diagnostic drawer!)
    rosterOpen: false,
    inspector: null,
    cmdkOpen: false,
    cmdkQuery: '',
    // Contextual Amnion: ALWAYS visible in Hosted Cloud (read-only + consent) and locally when adapter is passed
    amnionAvailable: resolvedAmnionAvailable,
    amnionExecutionAvailable: hasLocalAmnionAdapter,
    amnionOpen: Boolean(resolvedAmnionAvailable && options.initialAmnionOpen),
    amnionAttention: '',
    // Intrinsic Mineral Manifold (v4.3.0) & Supervisory Re-entry state
    morphPerspective: MORPHOGENESIS_PERSPECTIVES.includes(options.initialMorphPerspective) ? options.initialMorphPerspective : 'auto',
    morphPerspectiveUserChosen: MORPHOGENESIS_PERSPECTIVES.includes(options.initialMorphPerspective),
    morphMode: MORPHOGENESIS_MODES.includes(options.initialMorphMode) ? options.initialMorphMode : 'mesh',
    morphSliceAxis: MORPHOGENESIS_SLICE_AXES.includes(options.initialSliceAxis) ? options.initialSliceAxis : 'off',
    morphSliceOffset: typeof options.initialSliceOffset === 'number' ? options.initialSliceOffset : 0.15,
    morphXRay: Boolean(options.initialXRay),
    morphExplode: Boolean(options.initialExplode),
    morphStratumTint: Boolean(options.initialStratumTint),
    morphQuality: MORPHOGENESIS_QUALITIES.includes(options.initialQuality) ? options.initialQuality : 'high',
    morphInstrumentsOpen: Boolean(options.initialInstrumentsOpen),
    morphInspectorOpen: Boolean(options.initialInspectorOpen),
    morphScaleLevel: 'macro',
    morphWebGLActive: false,
    morphWebGLLost: false,
    morphYaw: 0.54,
    morphPitch: 0.38,
    morphDistance: null,
    morphPanX: 0,
    morphPanY: 0,
    morphSelectedId: '',
    morphHoveredId: '',
    morphInspectorTab: 'inspect', // 'inspect' | 'reentry' | 'amnion'
    morphCoverageOpen: false,
    morphScene: null,
    reentryData: options.reentry || null,
    reentryLoading: false,
    reentryAbortCtrl: null,
    reentryEpoch: 0,
    govDecisionStatusMsg: '',
    govDecisionBusyId: '',
    previousLensBeforeHorizon: resolvedInitialLens,
    // Optional local Go Pro / Decapod Cloud Team Fleet modal (ONLY in local installed mode, NEVER in Cloud-hosted mode)
    cloudConnectAvailable: Boolean(options.cloudConnect && options.mode !== 'cloud'),
    cloudModalOpen: false,
    cloudModalTab: 'upgrade', // 'upgrade' | 'repos' | 'users'
    cloudStatus: null,
    cloudStatusLoading: false,
    cloudActionNotice: '',
    cloudAuthUrl: '',
    cloudBillingUrl: '',
    cloudMemberHandle: '',
    cloudMemberSlot: '',
    cloudFleetActive: false,
    loading: true,
    seatRequired: false,
    seatNotice: '',
    error: null,
    snapshot: normalizeSnapshot({
      source: { mode: 'disconnected', freshness: 'disconnected', notice: 'Connecting read-only snapshot…' },
    }),
    requestEpoch: 0,
    abortCtrl: null,
    pollTimer: null,
  };

  clearNode(container);
  const root = createEl(doc, 'div', 'dm-root');
  root.setAttribute('data-darkmatter-version', VERSION);
  root.setAttribute('data-presentation-contract', PRESENTATION_CONTRACT_VERSION);
  root.setAttribute('data-theme', state.theme);
  container.appendChild(root);

  let amnionPanelNode = null;
  let amnionCtrl = null;
  let amnionCustodyRefreshTimer = null;
  let morphRenderer = null;

  function destroyMorphRenderer() {
    if (morphRenderer && typeof morphRenderer.destroy === 'function') {
      try { morphRenderer.destroy(); } catch (_) { /* ignore */ }
    }
    morphRenderer = null;
  }

  function getActiveGovernanceDecisions() {
    if (typeof options.getGovernanceDecisions === 'function') {
      try {
        const list = options.getGovernanceDecisions(state.selectedRepoId);
        return Array.isArray(list) ? list : [];
      } catch (_) {
        return [];
      }
    }
    return Array.isArray(options.governanceDecisions) ? options.governanceDecisions : [];
  }

  function getRuntimeCapabilities() {
    const govList = getActiveGovernanceDecisions();
    const reentryAvail = Boolean(state.reentryData && state.reentryData.status === 'ok');
    return buildRuntimeCapabilities({
      mode: state.mode,
      surface: state.mode === 'cloud' ? 'cloud_hosted' : 'desktop_local',
      webglActive: state.morphWebGLActive && state.morphQuality !== 'fallback_2d' && !state.morphWebGLLost,
      reentryStatus: reentryAvail ? 'available' : 'unavailable',
      governanceConsentAvailable: typeof options.getGovernanceDecisions === 'function' || govList.length > 0,
      amnionExecutionAvailable: state.amnionExecutionAvailable,
    });
  }

  function rebuildMorphScene() {
    const govList = getActiveGovernanceDecisions();
    const prefPerspective = state.morphPerspectiveUserChosen ? state.morphPerspective : 'auto';
    state.morphScene = cloudSnapshotToScene(state.snapshot, state.manifoldData, {
      repoId: state.selectedRepoId || (state.snapshot && state.snapshot.source && state.snapshot.source.repository) || '',
      scrubSeq: state.scrubSeq,
      reentry: state.reentryData,
      governanceDecisions: govList,
      perspective: prefPerspective,
    });
    if (state.morphSelectedId && !state.morphScene.entities.some((e) => e.canonical_id === state.morphSelectedId)) {
      state.morphSelectedId = '';
    }
    if (!state.morphSelectedId && state.morphScene.entities.length > 0) {
      const preferred = state.morphScene.entities.find((e) => e.kind === 'governance_decision' || e.reentry_marker)
        || state.morphScene.entities.find((e) => e.kind === 'task')
        || state.morphScene.entities[0];
      if (preferred) state.morphSelectedId = preferred.canonical_id;
    }
    if (state.mode === 'cloud') {
      const hasPendingGov = govList.some((g) => String((g && g.status) || 'pending') === 'pending');
      const hasActionable = state.morphScene.epistemic_summary.actionable_attention > 0;
      state.amnionAttention = hasPendingGov ? 'rose' : (hasActionable ? 'amber' : '');
    }
    return state.morphScene;
  }

  function getSelectedMorphEntity() {
    const scene = state.morphScene || rebuildMorphScene();
    if (!scene || !scene.entities.length) return null;
    return scene.entities.find((e) => e.canonical_id === state.morphSelectedId) || scene.entities[0];
  }

  function getActiveSubjectRef() {
    const scene = state.morphScene || rebuildMorphScene();
    const ent = getSelectedMorphEntity();
    if (ent && ent.subject_ref) return ent.subject_ref;
    return ent ? createSubjectRef(scene, ent) : null;
  }

  async function refreshReentry(opts = {}) {
    if (state.unmounted) return state.reentryData;
    if (typeof options.fetchReentry !== 'function') {
      state.reentryData = {
        schema_version: 'decapod.observe-supervisory.v1',
        status: 'unavailable',
        observation_status: 'incomplete_observation',
        unavailable: true,
        reason: 'Supervisory re-entry observation is not configured for this source.',
      };
      rebuildMorphScene();
      if (!opts.silent) render();
      return state.reentryData;
    }
    if (state.reentryAbortCtrl) {
      try { state.reentryAbortCtrl.abort(); } catch (_) { /* ignore */ }
      state.reentryAbortCtrl = null;
    }
    const epoch = ++state.reentryEpoch;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.reentryAbortCtrl = ctrl;
    state.reentryLoading = true;
    try {
      const res = await options.fetchReentry(state.selectedRepoId, { signal: ctrl ? ctrl.signal : undefined });
      if (state.unmounted || epoch !== state.reentryEpoch) return state.reentryData;
      state.reentryLoading = false;
      if (!res || res.unavailable || res.status === 'unavailable' || res.observation_status === 'incomplete_observation') {
        state.reentryData = {
          schema_version: (res && res.schema_version) || 'decapod.observe-supervisory.v1',
          status: 'unavailable',
          observation_status: (res && res.observation_status) || 'incomplete_observation',
          unavailable: true,
          reason: (res && res.reason) || 'Supervisory re-entry endpoint unavailable on this Cloud workspace.',
        };
      } else {
        state.reentryData = res;
      }
      rebuildMorphScene();
      render();
      return state.reentryData;
    } catch (err) {
      if (state.unmounted || epoch !== state.reentryEpoch) return state.reentryData;
      if (err && err.name === 'AbortError') return state.reentryData;
      state.reentryLoading = false;
      state.reentryData = {
        schema_version: 'decapod.observe-supervisory.v1',
        status: 'unavailable',
        observation_status: 'incomplete_observation',
        unavailable: true,
        reason: (err && err.message) ? String(err.message) : 'Supervisory re-entry endpoint unavailable.',
      };
      rebuildMorphScene();
      render();
      return state.reentryData;
    }
  }

  function toggleAmnion(forceOpen) {
    if (!state.amnionAvailable || state.unmounted) return;
    const next = typeof forceOpen === 'boolean' ? forceOpen : !state.amnionOpen;
    state.amnionOpen = next;
    if (amnionCtrl && typeof amnionCtrl.setOpen === 'function') {
      amnionCtrl.setOpen(next);
    }
    render();
  }

  function extractCorrelationFromInspector(kind, data) {
    if (!data || typeof data !== 'object') return null;
    const taskId = String(
      data.task_id
      || (kind === 'task' || kind === 'gravity_well' ? data.id : '')
      || (kind === 'proof' ? data.target_ref : '')
      || data.current_task_id
      || '',
    );
    const agentId = String(data.agent_id || (kind === 'agent' ? data.id : '') || data.owner || data.assigned_to || '');
    const branch = String(data.branch || data.workspace_branch || '');
    if (!taskId && !agentId && !branch) return null;
    return { taskId, agentId, branch };
  }

  function handleAmnionJump({ lens, taskId, branch, commitSha, agentId } = {}) {
    if (state.unmounted) return;
    if (lens && LENSES.some((l) => l.id === lens)) {
      state.lens = lens;
    }
    if (lens === 'manifold' && commitSha && typeof options.fetchManifold === 'function') {
      setManifoldRev(commitSha);
      return;
    }
    if (lens === 'evolution' && taskId) {
      const well = (state.snapshot.gravity_wells || []).find((w) => w.id === taskId || (Array.isArray(w.task_ids) && w.task_ids.includes(taskId)));
      if (well) {
        setZoomLevel(2, well.id);
        return;
      }
    }
    if (lens === 'topology' && (branch || taskId)) {
      const ws = state.snapshot.workspaces.find((w) => (branch && w.branch === branch) || (taskId && w.task_id === taskId));
      if (ws) {
        openInspector('workspace', ws.branch || ws.id, ws);
        return;
      }
    }
    if (lens === 'proofs' && taskId) {
      const prf = state.snapshot.proofs.find((p) => p.target_ref === taskId);
      if (prf) {
        openInspector('proof', prf.id || prf.kind, prf);
        return;
      }
    }
    if (taskId) {
      const task = state.snapshot.tasks.find((t) => t.id === taskId);
      if (task) {
        openInspector('task', task.title || task.id, task);
        return;
      }
    }
    if (agentId) {
      const ag = state.snapshot.agents.find((a) => a.agent_id === agentId);
      if (ag) {
        openInspector('agent', ag.agent_id, ag);
        return;
      }
    }
    if (lens === 'manifold' && !state.manifoldData && typeof options.fetchManifold === 'function') {
      refreshManifold();
    } else {
      render();
    }
  }

  function buildSelectionContext(kind, title, data) {
    const entityId = String(
      (data && data.component && data.component.id)
      || (data && data.edge && data.edge.id)
      || (data && data.id)
      || title
      || '',
    );
    const label = String(
      (data && data.component && (data.component.label || data.component.id))
      || (data && data.edge && `${data.edge.from} -> ${data.edge.to}`)
      || title
      || entityId,
    );
    return {
      schema_version: 'selection.context.v1',
      repo_id: state.selectedRepoId || (state.snapshot && state.snapshot.source && state.snapshot.source.repository) || '',
      accepted_rev: (state.manifoldData && state.manifoldData.selected_rev) || (state.snapshot && state.snapshot.source && state.snapshot.source.head_sha) || '',
      entity_kind: String(kind || 'entity'),
      entity_id: entityId,
      label,
      perspective: state.lens === 'manifold' ? state.manifoldPerspective : 'accepted',
      freshness: (state.snapshot && state.snapshot.source && state.snapshot.source.freshness) || 'live',
    };
  }

  function invokeAmnionWithContext(kind, title, data, mode = 'read_only') {
    if (!state.amnionAvailable) return;
    if (amnionCtrl) {
      const ctx = buildSelectionContext(kind, title, data);
      state.inspector = null;
      if (typeof amnionCtrl.setSelectionContext === 'function') {
        try {
          amnionCtrl.setSelectionContext(ctx, { openComposer: true, mode });
        } catch (_) {
          // isolate amnion callback
        }
      }
      toggleAmnion(true);
      return;
    }
    // Hosted Cloud Contextual Amnion anchored to exact SubjectRef
    const scene = state.morphScene || rebuildMorphScene();
    if (data && data.canonical_id) {
      state.morphSelectedId = data.canonical_id;
    } else if (data && data.id && scene) {
      const match = scene.entities.find((e) => e.id === data.id || e.canonical_id.endsWith(':' + data.id));
      if (match) state.morphSelectedId = match.canonical_id;
    }
    state.inspector = null;
    state.morphInspectorTab = 'amnion';
    toggleAmnion(true);
  }

  if (state.amnionAvailable && state.amnionExecutionAvailable && options.amnion && typeof options.amnion.mountPanel === 'function') {
    amnionPanelNode = createEl(doc, 'aside', 'dm-amnion-panel');
    amnionPanelNode.setAttribute('data-panel', 'amnion');
    amnionPanelNode.setAttribute('aria-label', 'Amnion governed intent panel');
    amnionCtrl = options.amnion.mountPanel(amnionPanelNode, {
      adapter: options.amnion,
      doc,
      initialRepoId: state.selectedRepoId,
      initialOpen: state.amnionOpen,
      fetchPortfolioInbox: options.fetchInbox,
      onAttentionChange(info) {
        if (state.unmounted) return;
        const nextLevel = (info && info.level) ? String(info.level) : '';
        if (nextLevel !== state.amnionAttention) {
          state.amnionAttention = nextLevel;
          render();
        }
      },
      onJumpToDarkmatter: handleAmnionJump,
      onRepoInitialized(repoId) {
        if (state.unmounted) return;
        Promise.resolve(typeof options.fetchRepositories === 'function' ? options.fetchRepositories() : null)
          .then((list) => {
            if (state.unmounted) return;
            if (Array.isArray(list)) state.repositories = list;
            if (repoId) {
              setRepository(repoId);
            } else {
              render();
            }
          })
          .catch(() => {
            if (!state.unmounted && repoId) setRepository(repoId);
          });
      },
      onCustodyActivity() {
        if (state.unmounted || amnionCustodyRefreshTimer) return;
        amnionCustodyRefreshTimer = setTimeout(() => {
          amnionCustodyRefreshTimer = null;
          if (!state.unmounted) refresh({ force: true });
        }, 400);
      },
      onClose() {
        toggleAmnion(false);
      },
    });
  }

  function notifyTheme() {
    root.setAttribute('data-theme', state.theme);
    if (typeof options.onThemeChange === 'function') {
      try {
        options.onThemeChange(state.theme);
      } catch (_) {
        // host callback isolated
      }
    }
  }
  notifyTheme();

  function cancelSnapshotInFlight() {
    if (state.abortCtrl) {
      try {
        state.abortCtrl.abort();
      } catch (_) {
        // ignore
      }
      state.abortCtrl = null;
    }
  }

  function cancelInFlight() {
    cancelSnapshotInFlight();
    if (state.manifoldAbortCtrl) {
      try {
        state.manifoldAbortCtrl.abort();
      } catch (_) {
        // ignore
      }
      state.manifoldAbortCtrl = null;
    }
    if (state.manifoldLineageAbortCtrl) {
      try {
        state.manifoldLineageAbortCtrl.abort();
      } catch (_) {
        // ignore
      }
      state.manifoldLineageAbortCtrl = null;
    }
    if (state.reentryAbortCtrl) {
      try {
        state.reentryAbortCtrl.abort();
      } catch (_) {
        // ignore
      }
      state.reentryAbortCtrl = null;
    }
  }

  function resetManifoldCamera() {
    state.manifoldCamZoom = 1;
    state.manifoldCamPanX = 0;
    state.manifoldCamPanY = 0;
  }

  async function refreshManifold(opts = {}) {
    if (state.unmounted) return state.manifoldData;
    if (typeof options.fetchManifold !== 'function') {
      state.manifoldLoading = false;
      render();
      return state.manifoldData;
    }
    if (state.manifoldAbortCtrl) {
      try { state.manifoldAbortCtrl.abort(); } catch (_) { /* ignore */ }
      state.manifoldAbortCtrl = null;
    }
    const epoch = ++state.manifoldEpoch;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.manifoldAbortCtrl = ctrl;
    const targetRepo = state.selectedRepoId;
    if (!opts.silent) {
      state.manifoldLoading = true;
      render();
    }
    try {
      const data = await options.fetchManifold(targetRepo, {
        rev: state.manifoldRev || '',
        compare: state.manifoldCompareMode ? (state.manifoldCompareRev || '') : '',
        isolate: state.manifoldIsolated || '',
        cursor: state.manifoldCursor || '',
        limit: state.manifoldLimit || 80,
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (state.unmounted || epoch !== state.manifoldEpoch) {
        return state.manifoldData;
      }
      if (!data) {
        state.manifoldLoading = false;
        state.manifoldAvailable = false;
        state.manifoldError = 'System Manifold structural projection is unavailable for this source.';
        if (!options.initialLens && state.lens === 'manifold') {
          state.lens = 'evolution';
        }
        render();
        return null;
      }
      state.manifoldAvailable = true;
      state.manifoldData = data;
      state.manifoldLoading = false;
      state.manifoldError = null;
      if (state.lens === 'morphogenesis') {
        state.morphDistance = null;
        rebuildMorphScene();
      }
      if (data.selected_rev) {
        state.manifoldRev = data.selected_rev;
      }
      if (state.manifoldCompareMode && data.compare && data.compare.from_rev) {
        state.manifoldCompareRev = data.compare.from_rev;
      }
      if (state.inspector && state.inspector.kind === 'manifold_collision') {
        state.inspector = {
          kind: 'manifold_collision',
          title: formatManifoldRevisionTitle(data),
          data,
        };
      }
      render();
      return data;
    } catch (err) {
      if (state.unmounted || epoch !== state.manifoldEpoch) return state.manifoldData;
      if (err && err.name === 'AbortError') return state.manifoldData;
      state.manifoldLoading = false;
      if (err && err.status === 404) {
        state.manifoldAvailable = false;
        state.manifoldError = 'System Manifold requires a local Git repository or Cloud structural projection.';
        if (!options.initialLens && state.lens === 'manifold') {
          state.lens = 'evolution';
        }
      } else {
        state.manifoldError = (err && err.message) ? String(err.message) : 'Unable to load System Manifold';
      }
      render();
      return null;
    }
  }

  async function loadComponentLineage(componentId) {
    if (state.unmounted || !componentId) return null;
    const key = `${state.selectedRepoId || 'default'}:${componentId}:${state.manifoldCursor || 'head'}:${state.manifoldLimit}`;
    if (state.manifoldLineageCache.has(key)) {
      return state.manifoldLineageCache.get(key);
    }
    if (typeof options.fetchManifoldLineage !== 'function') return null;
    if (state.manifoldLineageAbortCtrl) {
      try { state.manifoldLineageAbortCtrl.abort(); } catch (_) { /* ignore */ }
      state.manifoldLineageAbortCtrl = null;
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.manifoldLineageAbortCtrl = ctrl;
    state.manifoldLineageLoading = true;
    render();
    try {
      const lin = await options.fetchManifoldLineage(state.selectedRepoId, {
        component: componentId,
        cursor: state.manifoldCursor || '',
        limit: state.manifoldLimit || 80,
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (state.unmounted) return null;
      state.manifoldLineageLoading = false;
      if (lin) {
        state.manifoldLineageCache.set(key, lin);
        if (state.inspector && state.inspector.kind === 'manifold_component' && state.inspector.data && state.inspector.data.component && state.inspector.data.component.id === componentId) {
          state.inspector = {
            kind: 'manifold_component',
            title: componentId,
            data: { component: state.inspector.data.component, lineage: lin, manifold: state.manifoldData },
          };
        }
      }
      render();
      return lin;
    } catch (err) {
      if (state.unmounted || (err && err.name === 'AbortError')) return null;
      state.manifoldLineageLoading = false;
      render();
      return null;
    }
  }

  function formatManifoldRevisionTitle(mf) {
    if (!mf) return 'Revision Collision';
    const rev = (mf.revisions || []).find((r) => r.sha === mf.selected_rev) || (mf.revisions || [])[Math.max(0, (mf.revisions || []).length - 1)];
    if (!rev) return mf.selected_rev ? mf.selected_rev.slice(0, 8) : 'HEAD';
    return (rev.pr_number ? `PR #${rev.pr_number} · ` : '') + (rev.short_sha || rev.sha.slice(0, 7)) + ' · ' + (rev.subject || 'Revision');
  }

  function openManifoldComponentInspector(comp) {
    if (!comp) return;
    state.manifoldSelectedComponent = comp.id;
    state.rosterOpen = false;
    state.cmdkOpen = false;
    const key = `${state.selectedRepoId || 'default'}:${comp.id}:${state.manifoldCursor || 'head'}:${state.manifoldLimit}`;
    const cached = state.manifoldLineageCache.get(key) || null;
    const payload = { component: comp, lineage: cached, manifold: state.manifoldData };
    state.inspector = {
      kind: 'manifold_component',
      title: comp.id,
      data: payload,
    };
    if (amnionCtrl && typeof amnionCtrl.setSelectionContext === 'function') {
      try {
        amnionCtrl.setSelectionContext(buildSelectionContext('component', comp.id, payload), { openComposer: false });
      } catch (_) {
        // isolate amnion callback
      }
    }
    render();
    if (!cached) {
      loadComponentLineage(comp.id);
    }
  }

  function openManifoldEdgeInspector(edge) {
    if (!edge) return;
    state.rosterOpen = false;
    state.cmdkOpen = false;
    const payload = { edge, manifold: state.manifoldData };
    const title = `${edge.from} -> ${edge.to}`;
    state.inspector = {
      kind: 'manifold_edge',
      title,
      data: payload,
    };
    if (amnionCtrl && typeof amnionCtrl.setSelectionContext === 'function') {
      try {
        amnionCtrl.setSelectionContext(buildSelectionContext('relationship', title, payload), { openComposer: false });
      } catch (_) {
        // isolate amnion callback
      }
    }
    render();
  }

  function openManifoldCollisionInspector() {
    if (!state.manifoldData) return;
    state.rosterOpen = false;
    state.cmdkOpen = false;
    state.inspector = {
      kind: 'manifold_collision',
      title: formatManifoldRevisionTitle(state.manifoldData),
      data: state.manifoldData,
    };
    render();
  }

  function setManifoldRev(rev, compareRev) {
    if (state.unmounted) return Promise.resolve(state.manifoldData);
    state.manifoldRev = rev || '';
    if (compareRev !== undefined) {
      state.manifoldCompareMode = Boolean(compareRev);
      state.manifoldCompareRev = compareRev || '';
    }
    return refreshManifold({ silent: true });
  }

  function setManifoldIsolate(componentId) {
    if (state.unmounted) return;
    const next = componentId && state.manifoldIsolated === componentId ? '' : (componentId || '');
    state.manifoldIsolated = next;
    if (next) state.manifoldSelectedComponent = next;
    render();
  }

  function toggleManifoldCompare() {
    if (!state.manifoldData || !Array.isArray(state.manifoldData.revisions) || state.manifoldData.revisions.length < 2) {
      return;
    }
    state.manifoldCompareMode = !state.manifoldCompareMode;
    if (state.manifoldCompareMode) {
      const revs = state.manifoldData.revisions;
      if (!state.manifoldCompareRev || state.manifoldCompareRev === state.manifoldRev) {
        state.manifoldCompareRev = revs[0].sha;
      }
      if (!state.manifoldRev || state.manifoldRev === state.manifoldCompareRev) {
        state.manifoldRev = revs[revs.length - 1].sha;
      }
    } else {
      state.manifoldCompareRev = '';
    }
    refreshManifold({ silent: true });
  }

  function setLens(lensId) {
    if (state.unmounted) return;
    if (LENSES.some((l) => l.id === lensId)) {
      state.lens = lensId;
      if (lensId === 'manifold' && !state.manifoldData && typeof options.fetchManifold === 'function') {
        refreshManifold();
      } else {
        render();
      }
    }
  }

  async function refresh(opts = {}) {
    if (state.unmounted) return state.snapshot;
    if (state.frozen && !opts.force) return state.snapshot;
    if (typeof options.fetchSnapshot !== 'function') {
      state.loading = false;
      render();
      return state.snapshot;
    }

    cancelSnapshotInFlight();
    const epoch = ++state.requestEpoch;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.abortCtrl = ctrl;
    const targetRepo = state.selectedRepoId;

    try {
      if (typeof options.fetchHorizon === 'function' && (state.zoomLevel === 0 || (state.mode !== 'cloud' && !state.horizon))) {
        try {
          const hz = await options.fetchHorizon({ signal: ctrl ? ctrl.signal : undefined });
          if (!state.unmounted && epoch === state.requestEpoch && hz && Array.isArray(hz.repositories)) {
            state.horizon = hz;
            if (hz.repositories.length > 0) {
              state.repositories = hz.repositories.slice();
            }
          }
        } catch (_) {
          // best-effort horizon refresh
        }
        if (state.mode === 'cloud' && state.zoomLevel === 0) {
          if (!state.unmounted && epoch === state.requestEpoch) {
            state.loading = false;
            state.seatRequired = false;
            state.error = null;
            render();
          }
          return state.snapshot;
        }
      }
      const useCloudFleet = state.cloudFleetActive && state.cloudConnectAvailable && typeof options.cloudConnect.fetchCloudSnapshot === 'function';
      const raw = useCloudFleet
        ? await options.cloudConnect.fetchCloudSnapshot(targetRepo, { signal: ctrl ? ctrl.signal : undefined })
        : await options.fetchSnapshot(targetRepo, { signal: ctrl ? ctrl.signal : undefined });
      if (state.unmounted || epoch !== state.requestEpoch) {
        return state.snapshot;
      }
      if (isSeatRequiredPayload(raw)) {
        state.loading = false;
        state.seatRequired = true;
        state.seatNotice = (raw && (raw.message || (raw.source && raw.source.notice))) || 'A paid repository seat is required to observe this Decapod Cloud repository.';
        state.error = null;
        render();
        return state.snapshot;
      }
      const next = normalizeSnapshot(raw);
      state.snapshot = next;
      state.loading = false;
      state.seatRequired = false;
      state.seatNotice = '';
      state.error = null;
      render();
      return next;
    } catch (err) {
      if (state.unmounted || epoch !== state.requestEpoch) {
        return state.snapshot;
      }
      if (err && err.name === 'AbortError') {
        return state.snapshot;
      }
      if (isSeatRequiredError(err)) {
        state.loading = false;
        state.seatRequired = true;
        state.seatNotice = 'A paid repository seat is required to observe this Decapod Cloud repository.';
        state.error = null;
        render();
        return state.snapshot;
      }
      state.loading = false;
      state.seatRequired = false;
      state.error = (err && err.message) ? String(err.message) : 'Snapshot unavailable';
      state.snapshot = normalizeSnapshot({
        source: {
          mode: 'disconnected',
          repository: targetRepo || state.snapshot.source.repository,
          freshness: 'disconnected',
          read_only: true,
          notice: 'Disconnected: ' + state.error,
        },
      });
      render();
      return state.snapshot;
    }
  }

  function resetCamera() {
    state.camZoom = 1;
    state.camPanX = 0;
    state.camPanY = 0;
  }

  function setRepository(repoId) {
    if (state.unmounted) return Promise.resolve(state.snapshot);
    state.selectedRepoId = repoId || '';
    state.inspector = null;
    state.scrubSeq = null;
    state.selectedWellId = '';
    state.attentionOpen = false;
    state.manifoldData = null;
    state.manifoldRev = '';
    state.manifoldCompareMode = false;
    state.manifoldCompareRev = '';
    state.manifoldIsolated = '';
    state.manifoldSelectedComponent = '';
    state.manifoldLayerSlice = '';
    state.manifoldSearch = '';
    state.manifoldDirectoryOpen = false;
    state.manifoldCursor = '';
    state.manifoldLimit = 80;
    state.manifoldError = null;
    state.morphSelectedId = '';
    state.morphHoveredId = '';
    state.reentryData = null;
    resetCamera();
    resetManifoldCamera();
    if (state.zoomLevel === 0) {
      state.zoomLevel = 1;
      if (state.previousLensBeforeHorizon && LENSES.some((l) => l.id === state.previousLensBeforeHorizon)) {
        state.lens = state.previousLensBeforeHorizon;
      }
    }
    state.loading = true;
    state.seatRequired = false;
    render();
    if (typeof options.onSelectRepo === 'function') {
      try {
        options.onSelectRepo(state.selectedRepoId);
      } catch (_) {
        // host callback isolated
      }
    }
    if (amnionCtrl && typeof amnionCtrl.setRepository === 'function') {
      try {
        amnionCtrl.setRepository(state.selectedRepoId);
      } catch (_) {
        // isolate amnion callback
      }
    }
    if (typeof options.fetchManifold === 'function' && (state.lens === 'manifold' || state.lens === 'morphogenesis')) {
      refreshManifold();
    }
    if (typeof options.fetchReentry === 'function') {
      refreshReentry({ silent: true });
    }
    return refresh({ force: true });
  }

  function setRepositories(list) {
    if (state.unmounted) return;
    state.repositories = Array.isArray(list) ? list.slice() : [];
    if (state.repositories.length > 0 && !state.repositories.some((r) => r.id === state.selectedRepoId)) {
      state.selectedRepoId = state.repositories[0].id;
    }
    render();
  }

  function setHorizon(horizon) {
    if (state.unmounted) return;
    state.horizon = horizon || null;
    if (horizon && Array.isArray(horizon.repositories)) {
      state.repositories = horizon.repositories.slice();
    }
    render();
  }

  function setZoomLevel(level, wellId) {
    if (state.unmounted) return;
    const clamped = Math.max(0, Math.min(2, Number(level) || 0));
    if (clamped === 0 && state.lens !== 'evolution') {
      state.previousLensBeforeHorizon = state.lens;
    }
    state.lens = 'evolution';
    state.zoomLevel = clamped;
    state.attentionOpen = false;
    if (clamped === 1) resetCamera();
    if (clamped === 2) {
      if (wellId) {
        state.selectedWellId = wellId;
      } else if (!state.selectedWellId && state.snapshot.gravity_wells.length > 0) {
        state.selectedWellId = state.snapshot.gravity_wells[0].id;
      }
    }
    render();
    if (clamped === 0 && typeof options.fetchHorizon === 'function') {
      refresh({ force: true });
    }
  }

  function setTheme(theme) {
    if (state.unmounted) return;
    if (theme === 'light' || theme === 'dark') {
      state.theme = theme;
      notifyTheme();
      render();
    }
  }

  function openInspector(kind, title, data) {
    state.inspector = { kind, title, data };
    state.rosterOpen = false;
    state.cmdkOpen = false;
    if (amnionCtrl && typeof amnionCtrl.highlightCorrelation === 'function') {
      const corr = extractCorrelationFromInspector(kind, data);
      if (corr) {
        try {
          amnionCtrl.highlightCorrelation(corr);
        } catch (_) {
          // isolate amnion correlation update
        }
      }
    }
    if (amnionCtrl && typeof amnionCtrl.setSelectionContext === 'function') {
      try {
        amnionCtrl.setSelectionContext(buildSelectionContext(kind, title, data), { openComposer: false });
      } catch (_) {
        // isolate amnion context update
      }
    }
    render();
  }

  function isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = String(target.tagName).toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function onKeyDown(e) {
    if (state.unmounted) return;
    if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'k') {
      e.preventDefault();
      state.cmdkOpen = !state.cmdkOpen;
      state.cmdkQuery = '';
      render();
      return;
    }
    if (state.amnionAvailable && (e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'j') {
      e.preventDefault();
      toggleAmnion();
      return;
    }
    if (e.key === 'Escape') {
      if (state.cloudModalOpen) {
        state.cloudModalOpen = false;
        render();
      } else if (state.cmdkOpen) {
        state.cmdkOpen = false;
        render();
      } else if (state.inspector) {
        state.inspector = null;
        render();
      } else if (state.rosterOpen) {
        state.rosterOpen = false;
        render();
      } else if (state.attentionOpen) {
        state.attentionOpen = false;
        render();
      } else if (state.lens === 'manifold' && (state.manifoldFilterOpen || state.manifoldSignalsOpen || state.manifoldTimelineOpen)) {
        state.manifoldFilterOpen = false;
        state.manifoldSignalsOpen = false;
        state.manifoldTimelineOpen = false;
        render();
      } else if (state.lens === 'manifold' && state.manifoldDirectoryOpen) {
        state.manifoldDirectoryOpen = false;
        render();
      } else if (state.lens === 'manifold' && state.manifoldIsolated) {
        state.manifoldIsolated = '';
        render();
      } else if (state.lens === 'manifold' && state.manifoldLayerSlice) {
        state.manifoldLayerSlice = '';
        render();
      } else if (state.lens === 'manifold' && state.manifoldCompareMode) {
        state.manifoldCompareMode = false;
        state.manifoldCompareRev = '';
        refreshManifold({ silent: true });
      } else if (state.lens === 'evolution' && state.zoomLevel > 0) {
        state.zoomLevel = state.zoomLevel - 1;
        render();
      }
      return;
    }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !isEditableTarget(e.target) && !state.cmdkOpen) {
      const keyLow = String(e.key || '').toLowerCase();
      if (state.lens === 'manifold') {
        if (keyLow === 'i' && state.manifoldSelectedComponent) {
          e.preventDefault();
          setManifoldIsolate(state.manifoldSelectedComponent);
          return;
        }
        if (keyLow === 'c' && state.manifoldData) {
          e.preventDefault();
          toggleManifoldCompare();
          return;
        }
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && state.manifoldData && Array.isArray(state.manifoldData.revisions) && state.manifoldData.revisions.length > 1) {
          e.preventDefault();
          const revs = state.manifoldData.revisions;
          let idx = revs.findIndex((r) => r.sha === state.manifoldRev);
          if (idx === -1) idx = revs.length - 1;
          const nextIdx = e.key === 'ArrowLeft' ? Math.max(0, idx - 1) : Math.min(revs.length - 1, idx + 1);
          if (nextIdx !== idx) {
            setManifoldRev(revs[nextIdx].sha);
          }
          return;
        }
      }
      if (e.key === '1') {
        setZoomLevel(0);
      } else if (e.key === '2') {
        setZoomLevel(1);
      } else if (e.key === '3') {
        setZoomLevel(2);
      }
    }
  }

  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('keydown', onKeyDown);
  }

  function matchesSearch(...fields) {
    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    return fields.some((f) => String(f || '').toLowerCase().includes(q));
  }

  function renderBanner() {
    if (state.seatRequired) {
      const bar = createEl(doc, 'div', 'dm-banner dm-banner--stale');
      bar.setAttribute('role', 'status');
      const left = createEl(doc, 'div', 'dm-banner-left');
      left.appendChild(createEl(doc, 'span', 'dm-banner-badge', 'SEAT REQUIRED'));
      left.appendChild(createEl(doc, 'span', '', state.seatNotice));
      bar.appendChild(left);
      return bar;
    }
    const src = state.snapshot.source;
    const show = src.mode === 'fixture' || src.freshness === 'stale' || src.freshness === 'degraded' || src.freshness === 'disconnected' || src.mode === 'disconnected';
    if (!show) return null;

    const variant = src.mode === 'fixture' ? 'fixture' : (src.freshness === 'disconnected' || src.mode === 'disconnected' ? 'disconnected' : 'stale');
    const bar = createEl(doc, 'div', 'dm-banner dm-banner--' + variant);
    bar.setAttribute('role', 'status');

    const left = createEl(doc, 'div', 'dm-banner-left');
    left.appendChild(createEl(doc, 'span', 'dm-banner-badge', src.mode === 'fixture' ? 'FIXTURE' : src.freshness.toUpperCase()));
    left.appendChild(createEl(doc, 'span', '', src.notice || ('Source status: ' + src.freshness)));
    bar.appendChild(left);

    const retryBtn = createEl(doc, 'button', 'dm-btn', 'Refresh');
    retryBtn.type = 'button';
    retryBtn.addEventListener('click', () => { refresh({ force: true }); });
    bar.appendChild(retryBtn);
    return bar;
  }

  // Unified 46px Top Instrument Bar: Sole Repository Dropdown + Segmented Lens Tabs + Compact Tools
  function renderTopbar() {
    const snap = state.snapshot;
    const src = snap.source;
    const bar = createEl(doc, 'header', 'dm-topbar');

    // Left: Brand Mark + Sole Repository Dropdown (with Organization Horizon at top)
    const left = createEl(doc, 'div', 'dm-topbar-left');
    left.appendChild(createEl(doc, 'span', 'dm-brand-mark', 'DM'));
    left.appendChild(createEl(doc, 'span', 'dm-slash-sep', '/'));

    const onHorizon = state.lens === 'evolution' && state.zoomLevel === 0;
    if (state.repositories.length > 0 || state.mode !== 'cloud') {
      const select = createEl(doc, 'select', 'dm-repo-select');
      select.setAttribute('data-darkmatter-repo-select', 'true');
      select.setAttribute('aria-label', 'Select repository or Organization Horizon');

      const repoList = state.repositories.length > 0
        ? state.repositories
        : [{ id: state.selectedRepoId || 'default', label: src.repository || 'Repository', name: src.repository || 'Repository' }];

      const hzOpt = createEl(doc, 'option', '', `Organization Horizon (${repoList.length})`);
      hzOpt.value = HORIZON_OPTION_VALUE;
      if (onHorizon) hzOpt.selected = true;
      select.appendChild(hzOpt);

      for (const r of repoList) {
        const baseLabel = r.label || r.name || r.id;
        const optLabel = r.is_duplicate_clone && r.checkout_name ? `${baseLabel} [${r.checkout_name}]` : baseLabel;
        const opt = createEl(doc, 'option', '', optLabel);
        opt.value = r.id;
        if (!onHorizon && r.id === state.selectedRepoId) opt.selected = true;
        select.appendChild(opt);
      }
      select.value = onHorizon ? HORIZON_OPTION_VALUE : state.selectedRepoId;
      select.addEventListener('change', (ev) => {
        const val = ev.target.value;
        if (val === HORIZON_OPTION_VALUE) {
          setZoomLevel(0);
        } else {
          setRepository(val);
        }
      });
      left.appendChild(select);
    }

    left.appendChild(createEl(doc, 'span', 'dm-status-dot dm-status-dot--' + (src.mode === 'fixture' ? 'amber' : src.freshness)));
    if (src.branch && !onHorizon) {
      left.appendChild(createEl(doc, 'span', 'dm-meta-inline', src.branch));
    }
    if (src.viewer_role) {
      const roleLabel = src.viewer_role.toLowerCase() === 'overseer' ? 'Overseer' : 'Contributor';
      left.appendChild(createEl(doc, 'span', 'dm-role-pill', roleLabel));
    }
    if (options.headerSlot && options.headerSlot.nodeType === 1) {
      left.appendChild(options.headerSlot);
    }
    bar.appendChild(left);

    // Center: Quiet Text-Only Lens Tabs (zero noisy count badge spam!)
    const nav = createEl(doc, 'nav', 'dm-lens-tabs');
    nav.setAttribute('aria-label', 'Darkmatter lenses');
    for (const l of LENSES) {
      const isActive = !onHorizon && state.lens === l.id;
      const btn = createEl(doc, 'button', 'dm-lens-tab' + (isActive ? ' dm-lens-tab--active' : ''), l.label);
      btn.type = 'button';
      btn.setAttribute('data-lens', l.id);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
      btn.addEventListener('click', () => {
        if (onHorizon && l.id === 'evolution') {
          setZoomLevel(1);
        } else {
          if (state.zoomLevel === 0) state.zoomLevel = 1;
          setLens(l.id);
        }
      });
      nav.appendChild(btn);
    }
    bar.appendChild(nav);

    // Right: Calm Minimal Controls (Cmd+K, Theme, Live/Freeze, Agents, Amnion, Refresh)
    const right = createEl(doc, 'div', 'dm-topbar-right');

    const cmdBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle');
    cmdBtn.type = 'button';
    cmdBtn.setAttribute('aria-label', 'Quick jump command palette');
    cmdBtn.title = 'Quick jump (Cmd+K)';
    cmdBtn.appendChild(createEl(doc, 'span', 'dm-kbd', '⌘K'));
    cmdBtn.addEventListener('click', () => {
      state.cmdkOpen = true;
      state.cmdkQuery = '';
      render();
    });
    right.appendChild(cmdBtn);

    const themeBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', state.theme === 'dark' ? '☀' : '☾');
    themeBtn.type = 'button';
    themeBtn.setAttribute('data-action', 'theme-toggle');
    themeBtn.setAttribute('aria-label', state.theme === 'dark' ? 'Switch to Light appearance' : 'Switch to Dark appearance');
    themeBtn.title = state.theme === 'dark' ? 'Switch to Light appearance' : 'Switch to Dark appearance';
    themeBtn.addEventListener('click', () => {
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    right.appendChild(themeBtn);

    const freezeBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle' + (state.frozen ? ' dm-btn--active' : ''), state.frozen ? 'Frozen' : 'Live');
    freezeBtn.type = 'button';
    freezeBtn.setAttribute('data-action', 'freeze-toggle');
    freezeBtn.setAttribute('aria-pressed', String(state.frozen));
    freezeBtn.title = state.frozen ? 'Resume live updates' : 'Freeze live snapshot updates';
    freezeBtn.addEventListener('click', () => {
      state.frozen = !state.frozen;
      render();
      if (!state.frozen) refresh({ force: true });
    });
    right.appendChild(freezeBtn);

    const activeAgents = snap.summary.active_agents || 0;
    const agentsBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle' + (state.rosterOpen ? ' dm-btn--active' : ''), activeAgents > 0 ? `Agents · ${activeAgents}` : 'Agents');
    agentsBtn.type = 'button';
    agentsBtn.setAttribute('data-action', 'agents-toggle');
    agentsBtn.setAttribute('aria-expanded', String(state.rosterOpen));
    agentsBtn.addEventListener('click', () => {
      state.rosterOpen = !state.rosterOpen;
      if (state.rosterOpen) state.inspector = null;
      render();
    });
    right.appendChild(agentsBtn);

    if (state.amnionAvailable) {
      const amnionBtn = createEl(doc, 'button', 'dm-btn dm-amnion-toggle' + (state.amnionOpen ? ' dm-btn--active' : ''));
      amnionBtn.type = 'button';
      amnionBtn.setAttribute('data-action', 'amnion-toggle');
      amnionBtn.setAttribute('aria-expanded', String(state.amnionOpen));
      amnionBtn.title = 'Toggle Amnion contextual panel (Cmd+J)';
      if (state.amnionAttention) {
        amnionBtn.setAttribute('data-amnion-attention', state.amnionAttention);
        amnionBtn.appendChild(createEl(doc, 'span', 'dm-status-dot dm-status-dot--' + state.amnionAttention));
      }
      amnionBtn.appendChild(createEl(doc, 'span', '', 'Amnion'));
      amnionBtn.addEventListener('click', () => {
        toggleAmnion();
      });
      right.appendChild(amnionBtn);
    }

    if (state.cloudConnectAvailable) {
      const proBtn = createEl(doc, 'button', 'dm-btn dm-pro-btn' + (state.cloudFleetActive ? ' dm-pro-btn--connected' : ''));
      proBtn.type = 'button';
      proBtn.setAttribute('data-action', 'cloud-connect');
      proBtn.setAttribute('aria-expanded', String(state.cloudModalOpen));
      proBtn.title = state.cloudFleetActive
        ? 'Connected to Decapod Cloud Team Fleet'
        : 'Upgrade to Darkmatter Pro to observe your entire team fleet via Decapod Cloud';
      if (state.cloudFleetActive) {
        proBtn.appendChild(createEl(doc, 'span', 'dm-status-dot dm-status-dot--emerald'));
      }
      proBtn.appendChild(createEl(doc, 'span', '', state.cloudFleetActive ? 'Pro · Fleet' : 'Go Pro'));
      proBtn.addEventListener('click', () => {
        state.cloudModalOpen = true;
        state.cmdkOpen = false;
        state.cloudActionNotice = '';
        render();
        loadCloudConnectStatus();
      });
      right.appendChild(proBtn);
    }

    const refreshBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '↻');
    refreshBtn.type = 'button';
    refreshBtn.setAttribute('aria-label', 'Refresh snapshot');
    refreshBtn.title = 'Refresh snapshot';
    refreshBtn.addEventListener('click', () => {
      refresh({ force: true });
      if (state.lens === 'manifold' && typeof options.fetchManifold === 'function') {
        refreshManifold();
      }
    });
    right.appendChild(refreshBtn);

    bar.appendChild(right);
    return bar;
  }

  function renderEmpty(title, subtitle) {
    const box = createEl(doc, 'div', 'dm-empty');
    box.appendChild(createEl(doc, 'div', 'dm-empty-title', title));
    box.appendChild(createEl(doc, 'div', '', subtitle));
    return box;
  }

  function renderSeatRequiredState(parent) {
    const scroll = createEl(doc, 'div', 'dm-scroll-view');
    const box = createEl(doc, 'section', 'dm-seat-required');
    box.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'Paid seat required'));
    box.appendChild(createEl(doc, 'div', 'dm-empty-title', 'Repository observation requires an active seat'));
    box.appendChild(createEl(doc, 'div', 'dm-info-card-body', state.seatNotice || 'Contact your organization administrator in Decapod Cloud to assign a seat for this repository. Darkmatter is strictly read-only.'));
    scroll.appendChild(box);
    parent.appendChild(scroll);
  }

  function buildHorizonData() {
    if (state.horizon && Array.isArray(state.horizon.repositories)) {
      return state.horizon;
    }
    const repos = state.repositories.length > 0
      ? state.repositories.map((r) => ({ ...r, posture: r.posture || classifyRepoPosture(r) }))
      : [{
          id: state.selectedRepoId || 'default',
          name: state.snapshot.source.repository,
          label: state.snapshot.source.repository,
          mode: state.snapshot.source.mode,
          freshness: state.snapshot.source.freshness,
          active_agents: state.snapshot.summary.active_agents,
          tasks_open: state.snapshot.summary.tasks_open,
          tasks_in_progress: state.snapshot.summary.tasks_in_progress,
          tasks_blocked: state.snapshot.summary.tasks_blocked,
          tasks_done: state.snapshot.summary.tasks_done,
          tasks_verified_done: state.snapshot.summary.tasks_verified_done,
          tasks_claimed_done: state.snapshot.summary.tasks_claimed_done,
          tasks_active_leased: state.snapshot.summary.tasks_active_leased,
          tasks_stale_leased: state.snapshot.summary.tasks_stale_leased,
          gravity_mass: (state.snapshot.gravity_wells || []).length,
          attention_count: (state.snapshot.attention || []).length,
          human_attention_count: (state.snapshot.attention || []).filter((a) => a.requires_human_action && a.category !== 'claimed_unverified_gap').length,
          event_count: state.snapshot.summary.event_count,
          watermark: state.snapshot.source.watermark,
        }];
    const enriched = repos.map((r) => ({ ...r, posture: r.posture || classifyRepoPosture(r) }));
    const totals = {
      repositories_total: enriched.length,
      quiet_verified_count: enriched.filter((r) => r.posture === 'quiet_verified').length,
      active_verified_count: enriched.filter((r) => r.posture === 'active_verified').length,
      busy_unproven_count: enriched.filter((r) => r.posture === 'busy_unproven').length,
      attention_required_count: enriched.filter((r) => r.posture === 'attention_required').length,
      total_verified_done: enriched.reduce((acc, r) => acc + (r.tasks_verified_done || 0), 0),
      total_claimed_unverified: enriched.reduce((acc, r) => acc + (r.tasks_claimed_done || 0), 0),
      total_active_leases: enriched.reduce((acc, r) => acc + (r.tasks_active_leased || 0), 0),
      total_stale_leases: enriched.reduce((acc, r) => acc + (r.tasks_stale_leased || 0), 0),
      total_human_attention: enriched.reduce((acc, r) => acc + (r.human_attention_count || 0), 0),
    };
    return { repositories: enriched, totals };
  }

  // =========================================================================
  // LENS 1: EVOLUTION (Zoom 0 Horizon | Zoom 1 Full-Bleed Canvas | Zoom 2 Dive)
  // =========================================================================
  function renderEvolutionLens(workspaceNode) {
    if (state.zoomLevel === 0) {
      renderHorizonZoom0(workspaceNode);
      return;
    }
    if (state.zoomLevel === 2) {
      renderCommitmentDeepDiveZoom2(workspaceNode);
      return;
    }
    renderEvolutionCanvasZoom1(workspaceNode);
  }

  function renderHorizonZoom0(workspaceNode) {
    const hz = buildHorizonData();
    const totals = hz.totals || {};

    // Auto-load cross-repository assembly relationships once when Estate view is active
    if (state.horizonView === 'estate' && !state.assemblyData && !state.assemblyLoading && !state.assemblyError && typeof options.fetchAssembly === 'function') {
      refreshAssembly();
    }

    const repos = hz.repositories.filter((r) => matchesSearch(r.label, r.name, r.id, r.checkout_name, r.posture, r.freshness));

    const openRepo = (repo) => {
      state.zoomLevel = 1;
      if (state.manifoldAvailable) state.lens = 'manifold';
      if (repo.id && repo.id !== state.selectedRepoId) {
        setRepository(repo.id);
      } else {
        render();
      }
    };

    const repoDisplayName = (r) => {
      const base = r.label || r.name || r.id;
      if (r.is_duplicate_clone && r.checkout_name) {
        const shortBase = base.includes('/') ? base.split('/').pop() : base;
        if (r.checkout_name.toLowerCase() === shortBase.toLowerCase()) return `${shortBase} (primary)`;
        return `${r.checkout_name} (clone)`;
      }
      return base;
    };

    const dimTone = (dim, val) => {
      if (dim === 'assurance') {
        if (val === 'verified') return 'emerald';
        if (val === 'failed') return 'rose';
        if (val === 'partial') return 'amber';
        return 'neutral';
      }
      if (dim === 'attention') {
        if (val === 'human_required') return 'rose';
        if (val === 'automated_remediation' || val === 'stale') return 'amber';
        return 'neutral';
      }
      if (dim === 'freshness') {
        if (val === 'live') return 'emerald';
        if (val === 'disconnected') return 'rose';
        return 'amber';
      }
      return val === 'active' ? 'sky' : 'neutral';
    };

    const canonicalTotal = totals.canonical_repositories_total ?? totals.repositories_total ?? hz.repositories.length;
    const dupCount = totals.duplicate_clones_count || 0;
    const verifiedRepos = (totals.verified_repos_count ?? ((totals.quiet_verified_count ?? 0) + (totals.active_verified_count ?? 0)));
    const activeRepos = totals.active_repos_count ?? hz.repositories.filter((r) => deriveRepoDimensions(r).activity === 'active').length;
    const humanAttn = totals.total_human_attention ?? 0;

    // Quiet single-line header bar (replaces noisy subbar + giant 6-box KPI grid!)
    const headBar = createEl(doc, 'div', 'dm-horizon-bar');
    const barLeft = createEl(doc, 'div', 'dm-horizon-bar-left');
    barLeft.appendChild(createEl(doc, 'h1', 'dm-horizon-title', 'Organization Horizon'));
    const summaryParts = [
      `${canonicalTotal} ${canonicalTotal === 1 ? 'repo' : 'repos'}${dupCount > 0 ? ` (+${dupCount} clone)` : ''}`,
      `${verifiedRepos} verified`,
      `${activeRepos} active`,
    ];
    if (humanAttn > 0) summaryParts.push(`${humanAttn} human attention`);
    barLeft.appendChild(createEl(doc, 'span', 'dm-horizon-summary', summaryParts.join(' · ')));
    headBar.appendChild(barLeft);

    const barRight = createEl(doc, 'div', 'dm-horizon-bar-right');
    const search = createEl(doc, 'input', 'dm-input dm-horizon-search');
    search.type = 'search';
    search.placeholder = 'Filter…';
    search.value = state.search;
    search.setAttribute('aria-label', 'Filter repositories');
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    barRight.appendChild(search);

    const viewSwitch = createEl(doc, 'div', 'dm-hud-pill');
    const viewOpts = [
      { id: 'estate', lbl: 'Estate' },
      { id: 'cards', lbl: 'Cards' },
      { id: 'list', lbl: 'List' },
    ];
    for (const v of viewOpts) {
      const btn = createEl(doc, 'button', 'dm-hud-btn' + (state.horizonView === v.id ? ' dm-hud-btn--active' : ''), v.lbl);
      btn.type = 'button';
      btn.setAttribute('data-horizon-view', v.id);
      btn.addEventListener('click', () => {
        state.horizonView = v.id;
        renderWorkspaceOnly();
      });
      viewSwitch.appendChild(btn);
    }
    barRight.appendChild(viewSwitch);
    headBar.appendChild(barRight);
    workspaceNode.appendChild(headBar);

    if (repos.length === 0) {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      scroll.appendChild(renderEmpty('No repositories match filter', 'Clear the search query or launch Darkmatter pointing at repositories with .decapod/data/decapod.db.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    // VIEW 1: SPATIAL ESTATE GRAPH (Connected ecosystem + separated independent repos, zero fabricated links!)
    if (state.horizonView === 'estate') {
      const stage = createEl(doc, 'div', 'dm-estate-stage');
      stage.setAttribute('data-horizon-estate', 'true');

      const asm = state.assemblyData;
      const contracts = (asm && Array.isArray(asm.cross_repo_contracts)) ? asm.cross_repo_contracts : [];
      const asmMembers = (asm && Array.isArray(asm.observed_revision_set)) ? asm.observed_revision_set : [];
      const asmById = new Map(asmMembers.map((m) => [m.repo_id, m]));
      const repoById = new Map(repos.map((r) => [r.id, r]));

      // Partition into connected repos (have at least one recorded cross-repo contract) vs independent repos
      const connectedIds = new Set();
      const validContracts = [];
      for (const ed of contracts) {
        if (repoById.has(ed.from_repo) || asmById.has(ed.from_repo)) {
          if (repoById.has(ed.to_repo) || asmById.has(ed.to_repo)) {
            connectedIds.add(ed.from_repo);
            connectedIds.add(ed.to_repo);
            validContracts.push(ed);
          }
        }
      }

      // Build ordered list of connected nodes (authorized repos + any referenced external boundary stubs)
      const connectedNodes = [];
      const seenConn = new Set();
      for (const r of repos) {
        if (connectedIds.has(r.id) && !seenConn.has(r.id)) {
          seenConn.add(r.id);
          connectedNodes.push({ id: r.id, repo: r, asm: asmById.get(r.id) || null, external: false });
        }
      }
      for (const id of connectedIds) {
        if (!seenConn.has(id) && asmById.has(id)) {
          seenConn.add(id);
          const am = asmById.get(id);
          connectedNodes.push({ id, repo: null, asm: am, external: am.status !== 'authorized' });
        }
      }
      const independentRepos = repos.filter((r) => !seenConn.has(r.id));

      // Deterministic spacious layout: connected nodes in top ecosystem field, independent in calm grid below
      const nodeW = 248;
      const nodeH = 74;
      const gapX = 72;
      const gapY = 112;
      const padX = 56;
      const padY = 42;

      const posMap = new Map();
      let maxX = 1120;
      let curY = padY;

      if (connectedNodes.length > 0) {
        // Compute rank by dependency direction: consumers (higher out-degree) on left/top, foundations (higher in-degree) on right/bottom
        const inDeg = new Map();
        const outDeg = new Map();
        for (const n of connectedNodes) { inDeg.set(n.id, 0); outDeg.set(n.id, 0); }
        for (const ed of validContracts) {
          outDeg.set(ed.from_repo, (outDeg.get(ed.from_repo) || 0) + 1);
          inDeg.set(ed.to_repo, (inDeg.get(ed.to_repo) || 0) + 1);
        }
        const sortedConn = connectedNodes.slice().sort((a, b) => {
          const sa = (outDeg.get(a.id) || 0) - (inDeg.get(a.id) || 0);
          const sb = (outDeg.get(b.id) || 0) - (inDeg.get(b.id) || 0);
          if (sa !== sb) return sb - sa;
          return a.id.localeCompare(b.id);
        });
        const connCols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(sortedConn.length * 1.4))));
        const connRows = Math.ceil(sortedConn.length / connCols);
        const totalW = connCols * nodeW + (connCols - 1) * gapX;
        const startX = Math.max(padX, (maxX - totalW) / 2);
        if (startX + totalW + padX > maxX) maxX = startX + totalW + padX;
        sortedConn.forEach((n, idx) => {
          const col = idx % connCols;
          const row = Math.floor(idx / connCols);
          // Slight horizontal stagger on alternating rows keeps curved contract lines clear of sibling nodes
          const stagger = (row % 2 === 1 && connCols >= 2) ? 28 : 0;
          const x = startX + col * (nodeW + gapX) + stagger;
          const y = curY + 28 + row * (nodeH + gapY);
          posMap.set(n.id, { x, y, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: y + nodeH / 2, node: n });
          if (x + nodeW + padX > maxX) maxX = x + nodeW + padX;
        });
        curY += 28 + connRows * (nodeH + gapY) + 16;
      }

      const indepStartY = curY;
      if (independentRepos.length > 0) {
        const indepCols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(independentRepos.length * 1.6))));
        const indepRows = Math.ceil(independentRepos.length / indepCols);
        const totalW = indepCols * nodeW + (indepCols - 1) * 32;
        const startX = Math.max(padX, (maxX - totalW) / 2);
        if (startX + totalW + padX > maxX) maxX = startX + totalW + padX;
        const rowTop = curY + (connectedNodes.length > 0 ? 44 : 24);
        independentRepos.forEach((r, idx) => {
          const col = idx % indepCols;
          const row = Math.floor(idx / indepCols);
          const x = startX + col * (nodeW + 32);
          const y = rowTop + row * (nodeH + 26);
          posMap.set(r.id, { x, y, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: y + nodeH / 2, node: { id: r.id, repo: r, asm: asmById.get(r.id) || null, external: false } });
          if (x + nodeW + padX > maxX) maxX = x + nodeW + padX;
        });
        curY = rowTop + indepRows * (nodeH + 26) + 28;
      }

      const svgH = Math.max(420, curY + 18);
      const svg = createSvg(doc, 'svg', {
        class: 'dm-estate-svg',
        viewBox: `0 0 ${Math.round(maxX)} ${Math.round(svgH)}`,
        preserveAspectRatio: 'xMidYMid meet',
        role: 'img',
        'aria-label': 'Organization Horizon spatial repository estate',
      });

      const defs = createSvg(doc, 'defs');
      const mk = createSvg(doc, 'marker', { id: 'dm-est-arrow', viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
      mk.appendChild(createSvg(doc, 'path', { d: 'M 1 2 L 9 5 L 1 8 z', class: 'dm-mk-fill-recorded' }));
      defs.appendChild(mk);
      const mkDrift = createSvg(doc, 'marker', { id: 'dm-est-arrow-drift', viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
      mkDrift.appendChild(createSvg(doc, 'path', { d: 'M 1 2 L 9 5 L 1 8 z', class: 'dm-mk-fill-potential' }));
      defs.appendChild(mkDrift);
      svg.appendChild(defs);

      if (connectedNodes.length > 0) {
        svg.appendChild(createSvg(doc, 'text', { x: padX, y: padY + 10, class: 'dm-estate-section-lbl' }, `CONNECTED ECOSYSTEM · ${validContracts.length} VERIFIED CROSS-REPO CONTRACTS`));
      }
      if (independentRepos.length > 0) {
        if (connectedNodes.length > 0) {
          svg.appendChild(createSvg(doc, 'line', { x1: padX, y1: indepStartY + 4, x2: maxX - padX, y2: indepStartY + 4, class: 'dm-estate-divider' }));
        }
        svg.appendChild(createSvg(doc, 'text', {
          x: padX,
          y: indepStartY + (connectedNodes.length > 0 ? 28 : 10),
          class: 'dm-estate-section-lbl',
        }, `INDEPENDENT REPOSITORIES (${independentRepos.length}) · NO CROSS-REPO CONTRACTS RECORDED`));
      }

      // Layer 1: Cross-repo contract edges (bundled by directed pair so pills NEVER collide or obscure cards!)
      const edgesG = createSvg(doc, 'g', { class: 'dm-estate-edges' });
      const edgeLabelsG = createSvg(doc, 'g', { class: 'dm-estate-edge-labels' });
      const byPair = new Map();
      for (const ed of validContracts) {
        const key = `${ed.from_repo}->${ed.to_repo}`;
        if (!byPair.has(key)) byPair.set(key, []);
        byPair.get(key).push(ed);
      }
      const pairCountSeen = new Map();
      const usedPillBoxes = [];
      const overlapsBox = (bx, by, bw, bh) => {
        for (const p of posMap.values()) {
          if (bx < p.x + p.w + 6 && bx + bw > p.x - 6 && by < p.y + p.h + 6 && by + bh > p.y - 6) return true;
        }
        for (const u of usedPillBoxes) {
          if (bx < u.x + u.w + 4 && bx + bw > u.x - 4 && by < u.y + u.h + 4 && by + bh > u.y - 4) return true;
        }
        return false;
      };
      for (const list of byPair.values()) {
        const primary = list[0];
        const p1 = posMap.get(primary.from_repo);
        const p2 = posMap.get(primary.to_repo);
        if (!p1 || !p2) continue;
        const undirKey = [primary.from_repo, primary.to_repo].sort().join('|');
        const ord = pairCountSeen.get(undirKey) || 0;
        pairCountSeen.set(undirKey, ord + 1);
        const hasDrift = list.some((e) => e.version_drift);
        const allAuth = list.every((e) => e.target_authorized);

        const dx = p2.cx - p1.cx;
        const dy = p2.cy - p1.cy;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / len;
        const uy = dy / len;
        const horiz = Math.abs(dx) * p1.h > Math.abs(dy) * p1.w;
        const sx = p1.cx + (horiz ? Math.sign(dx) * (p1.w / 2) : (dx / Math.max(1, Math.abs(dy))) * (p1.h / 2));
        const sy = p1.cy + (horiz ? (dy / Math.max(1, Math.abs(dx))) * (p1.w / 2) : Math.sign(dy) * (p1.h / 2));
        const ex = p2.cx - (horiz ? Math.sign(dx) * (p2.w / 2 + 4) : (dx / Math.max(1, Math.abs(dy))) * (p2.h / 2 + 4));
        const ey = p2.cy - (horiz ? (dy / Math.max(1, Math.abs(dx))) * (p2.w / 2 + 4) : Math.sign(dy) * (p2.h / 2 + 4));
        const curve = ord === 0 ? (Math.abs(dy) < 10 && Math.abs(dx) > p1.w + 90 ? -42 : 16) : -28;
        const mx = (sx + ex) / 2 + (-uy * curve);
        const my = (sy + ey) / 2 + (ux * curve);

        const eCls = 'dm-estate-edge' + (hasDrift ? ' dm-estate-edge--drift' : '') + (!allAuth ? ' dm-estate-edge--stub' : '');
        const pathEl = createSvg(doc, 'path', {
          d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          class: eCls,
          'data-estate-edge': primary.id,
          'marker-end': hasDrift ? 'url(#dm-est-arrow-drift)' : 'url(#dm-est-arrow)',
        });
        const tipText = list.map((e) => `${e.kind}: ${e.contract_name}`).join(' · ');
        pathEl.appendChild(createSvg(doc, 'title', {}, `${primary.from_repo} -> ${primary.to_repo} (${tipText})`));
        const openContract = () => openInspector('assembly_contract', `${primary.from_repo} -> ${primary.to_repo}`, list.length === 1 ? primary : { ...primary, bundled_contracts: list });
        pathEl.addEventListener('click', openContract);
        edgesG.appendChild(pathEl);

        // Place midpoint pill ONLY if it fits cleanly without touching ANY repo card or other pill!
        const lx = (sx + 2 * mx + ex) / 4;
        const ly = (sy + 2 * my + ey) / 4;
        const shortLbl = list.length > 1 ? `${list.length} contracts` : truncateText(primary.contract_name || primary.kind, 15);
        const pillW = Math.max(58, shortLbl.length * 6.0 + 14);
        const pillH = 18;
        const px = lx - pillW / 2;
        const py = ly - pillH / 2;
        if (!overlapsBox(px, py, pillW, pillH)) {
          usedPillBoxes.push({ x: px, y: py, w: pillW, h: pillH });
          const lg = createSvg(doc, 'g', { class: 'dm-estate-edge-lbl' });
          lg.appendChild(createSvg(doc, 'rect', { x: px.toFixed(1), y: py.toFixed(1), width: pillW.toFixed(1), height: pillH, rx: 4, class: 'dm-asm-edge-pill' }));
          lg.appendChild(createSvg(doc, 'text', { x: lx.toFixed(1), y: (ly + 3.5).toFixed(1), 'text-anchor': 'middle', class: 'dm-mf-comp-foot' }, shortLbl));
          lg.addEventListener('click', openContract);
          edgeLabelsG.appendChild(lg);
        }
      }
      svg.appendChild(edgesG);

      // Layer 2: Repository Nodes (spacious, clean 2-row typography + orthogonal dimension dots!)
      const nodesG = createSvg(doc, 'g', { class: 'dm-estate-nodes' });
      for (const entry of posMap.values()) {
        const { x, y, w, h, node } = entry;
        const r = node.repo;
        const am = node.asm;
        const dims = r ? deriveRepoDimensions(r) : { activity: 'quiet', assurance: 'unproven', attention: 'none', freshness: 'unavailable' };
        const isExt = node.external;

        const g = createSvg(doc, 'g', {
          class: 'dm-estate-node' + (isExt ? ' dm-estate-node--stub' : '') + (dims.attention === 'human_required' ? ' dm-estate-node--attn' : ''),
          'data-horizon-repo': node.id,
          role: 'button',
          tabindex: '0',
        });

        g.appendChild(createSvg(doc, 'rect', { x, y, width: w, height: h, rx: 8, class: 'dm-estate-node-rect' }));

        // Top-left crisp repo name (strip org prefix if long so name breathes cleanly)
        const rawTitle = r ? repoDisplayName(r) : ((am && am.repository) || node.id);
        const shortTitle = rawTitle.includes('/') && rawTitle.length > 24 ? rawTitle.split('/').slice(1).join('/') : rawTitle;
        g.appendChild(createSvg(doc, 'text', { x: x + 14, y: y + 27, class: 'dm-estate-node-title' }, truncateText(shortTitle, 24)));

        // Top-right single calm assurance dot
        const dotCls = dims.assurance === 'verified' ? 'emerald' : (dims.attention === 'human_required' ? 'rose' : (dims.activity === 'active' ? 'sky' : 'neutral'));
        g.appendChild(createSvg(doc, 'circle', { cx: x + w - 16, cy: y + 22, r: 4, class: 'dm-est-dot dm-est-dot--' + dotCls }));

        // Row 2: Orthogonal dimensions (concise, honest, zero fabricated percentages!)
        if (isExt) {
          g.appendChild(createSvg(doc, 'text', { x: x + 14, y: y + 52, class: 'dm-estate-node-meta' }, 'external boundary · internal hidden'));
        } else {
          const metaParts = [dims.activity, dims.assurance];
          if (dims.attention !== 'none') metaParts.push(dims.attention === 'human_required' ? 'human attn' : dims.attention.replace('_', ' '));
          if (am && am.component_count) metaParts.push(`${am.component_count} comps`);
          g.appendChild(createSvg(doc, 'text', { x: x + 14, y: y + 52, class: 'dm-estate-node-meta' }, truncateText(metaParts.join(' · '), 33)));
        }

        const tip = r
          ? `${rawTitle} · activity: ${dims.activity}, assurance: ${dims.assurance}, attention: ${dims.attention}, freshness: ${dims.freshness} (verified ${r.tasks_verified_done || 0}, claimed ${r.tasks_claimed_done || 0})`
          : `${rawTitle} (external boundary)`;
        g.appendChild(createSvg(doc, 'title', {}, tip));

        g.addEventListener('click', () => {
          if (r) openRepo(r);
          else if (am) openInspector('external_boundary', am.repository || node.id, am);
        });
        nodesG.appendChild(g);
      }
      svg.appendChild(nodesG);
      svg.appendChild(edgeLabelsG);

      stage.appendChild(svg);
      workspaceNode.appendChild(stage);
      return;
    }

    const scroll = createEl(doc, 'div', 'dm-scroll-view');

    // VIEW 2: LIST (Clean tabular comparison across the 4 independent dimensions)
    if (state.horizonView === 'list') {
      const tbl = createEl(doc, 'div', 'dm-list-table');
      for (const r of repos) {
        const dims = deriveRepoDimensions(r);
        const pm = postureMeta(r.posture || classifyRepoPosture(r));
        const row = createEl(doc, 'div', 'dm-horizon-list-row');
        row.setAttribute('data-horizon-repo', r.id);
        row.appendChild(createEl(doc, 'span', 'dm-card-title', repoDisplayName(r)));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pm.tone, pm.label));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('activity', dims.activity), dims.activity));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('assurance', dims.assurance), dims.assurance));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', `ver ${r.tasks_verified_done || 0} · clm ${r.tasks_claimed_done || 0}`));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', dims.attention === 'none' ? dims.freshness : dims.attention.replace('_', ' ')));
        row.addEventListener('click', () => openRepo(r));
        tbl.appendChild(row);
      }
      scroll.appendChild(tbl);
      workspaceNode.appendChild(scroll);
      return;
    }

    // VIEW 3: CARDS (Calm, decluttered cards showing 4 orthogonal dimensions + zero percentage lies)
    const grid = createEl(doc, 'section', 'dm-horizon-grid');
    grid.setAttribute('aria-label', 'Repository portfolio cards');
    for (const r of repos) {
      const dims = deriveRepoDimensions(r);
      const pm = postureMeta(r.posture || classifyRepoPosture(r));
      const card = createEl(doc, 'button', 'dm-horizon-card');
      card.type = 'button';
      card.setAttribute('data-horizon-repo', r.id);

      const head = createEl(doc, 'div', 'dm-card-head');
      head.appendChild(createEl(doc, 'span', 'dm-card-title', repoDisplayName(r)));
      head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pm.tone, pm.label));
      card.appendChild(head);

      const dimRow = createEl(doc, 'div', 'dm-task-tags');
      dimRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('activity', dims.activity), dims.activity));
      dimRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('assurance', dims.assurance), dims.assurance));
      if (dims.attention !== 'none') {
        dimRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('attention', dims.attention), dims.attention.replace('_', ' ')));
      }
      if (dims.freshness && dims.freshness !== 'live') {
        dimRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + dimTone('freshness', dims.freshness), dims.freshness));
      }
      card.appendChild(dimRow);

      const foot = createEl(doc, 'div', 'dm-card-footer');
      foot.appendChild(createEl(doc, 'span', '', `Verified ${r.tasks_verified_done || 0} · Claimed ${r.tasks_claimed_done || 0}`));
      foot.appendChild(createEl(doc, 'span', '', 'Open →'));
      card.appendChild(foot);

      card.addEventListener('click', () => openRepo(r));
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    workspaceNode.appendChild(scroll);
  }

  function renderPhaseGlyph(svg, cx, cy, phase, status) {
    const pm = phaseMeta(phase, status);
    const isLight = state.theme === 'light';
    if (pm.shape === 'circle_check') {
      svg.appendChild(createSvg(doc, 'circle', {
        cx, cy, r: 17,
        fill: isLight ? 'rgba(22, 163, 74, 0.14)' : 'rgba(34, 197, 94, 0.18)',
        stroke: isLight ? '#16a34a' : '#22c55e',
        'stroke-width': 2,
        'data-phase-shape': 'verified-circle',
      }));
      svg.appendChild(createSvg(doc, 'text', {
        x: cx, y: cy + 5, 'text-anchor': 'middle',
        fill: isLight ? '#15803d' : '#86efac', 'font-size': 14, 'font-weight': 700,
      }, '✓'));
      return;
    }
    if (pm.shape === 'hexagon_warn') {
      const r = 19;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
      }
      svg.appendChild(createSvg(doc, 'polygon', {
        points: pts.join(' '),
        fill: isLight ? 'rgba(217, 119, 6, 0.14)' : 'rgba(245, 158, 11, 0.16)',
        stroke: isLight ? '#d97706' : '#f59e0b',
        'stroke-width': 2,
        'stroke-dasharray': '4 3',
        'data-phase-shape': 'claimed-hexagon',
      }));
      svg.appendChild(createSvg(doc, 'text', {
        x: cx, y: cy + 5, 'text-anchor': 'middle',
        fill: isLight ? '#b45309' : '#fcd34d', 'font-size': 14, 'font-weight': 700,
      }, '!'));
      return;
    }
    if (pm.shape === 'diamond_cross') {
      const r = 19;
      const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
      svg.appendChild(createSvg(doc, 'polygon', {
        points: pts,
        fill: isLight ? 'rgba(220, 38, 38, 0.14)' : 'rgba(239, 68, 68, 0.18)',
        stroke: isLight ? '#dc2626' : '#ef4444',
        'stroke-width': 2,
        'data-phase-shape': 'failed-diamond',
      }));
      svg.appendChild(createSvg(doc, 'text', {
        x: cx, y: cy + 4, 'text-anchor': 'middle',
        fill: isLight ? '#b91c1c' : '#fca5a5', 'font-size': 13, 'font-weight': 700,
      }, '✕'));
      return;
    }
    if (pm.shape === 'double_slate') {
      svg.appendChild(createSvg(doc, 'circle', {
        cx, cy, r: 17, fill: 'none', stroke: isLight ? '#b45309' : '#f59e0b',
        'stroke-width': 1.6, 'stroke-dasharray': '3 3', 'data-phase-shape': 'stale-ring',
      }));
      svg.appendChild(createSvg(doc, 'circle', {
        cx, cy, r: 10, fill: 'none', stroke: isLight ? '#71717a' : '#a1a1aa', 'stroke-width': 1.4,
      }));
      return;
    }
    if (pm.shape === 'double_active') {
      const ink = isLight ? '#09090b' : '#fafafa';
      svg.appendChild(createSvg(doc, 'circle', {
        cx, cy, r: 17, fill: isLight ? 'rgba(9,9,11,0.06)' : 'rgba(250,250,250,0.08)',
        stroke: ink, 'stroke-width': 2, 'data-phase-shape': 'inprogress-ring',
      }));
      svg.appendChild(createSvg(doc, 'circle', {
        cx, cy, r: 9, fill: 'none', stroke: ink, 'stroke-width': 1.5,
      }));
      return;
    }
    svg.appendChild(createSvg(doc, 'circle', {
      cx, cy, r: 16,
      fill: isLight ? '#ffffff' : '#111113',
      stroke: isLight ? '#71717a' : '#71717a',
      'stroke-width': 1.8,
      'data-phase-shape': 'open-hollow',
    }));
  }

  function renderEvolutionCanvasZoom1(workspaceNode) {
    const snap = state.snapshot;
    const wells = snap.gravity_wells || [];
    const attention = snap.attention || [];
    const isLight = state.theme === 'light';

    // Full-bleed Interactive Stage (>85% of viewport!)
    const stage = createEl(doc, 'div', 'dm-evo-stage');

    // Top-Left Floating Semantic Zoom Breadcrumbs
    const overlayTL = createEl(doc, 'div', 'dm-canvas-overlay-tl');
    const crumbs = createEl(doc, 'nav', 'dm-hud-pill-group');
    crumbs.setAttribute('aria-label', 'Semantic zoom levels');

    const z0 = createEl(doc, 'button', 'dm-crumb-btn', 'Horizon');
    z0.type = 'button';
    z0.setAttribute('data-zoom', '0');
    z0.addEventListener('click', () => setZoomLevel(0));
    crumbs.appendChild(z0);
    crumbs.appendChild(createEl(doc, 'span', 'dm-crumb-sep', '/'));

    const z1 = createEl(doc, 'button', 'dm-crumb-btn dm-crumb-btn--active', truncateText(snap.source.repository || 'Canvas', 28));
    z1.type = 'button';
    z1.setAttribute('data-zoom', '1');
    z1.setAttribute('aria-current', 'page');
    z1.addEventListener('click', () => setZoomLevel(1));
    crumbs.appendChild(z1);

    if (wells.length > 0) {
      const targetWell = wells.find((w) => w.id === state.selectedWellId) || wells[0];
      crumbs.appendChild(createEl(doc, 'span', 'dm-crumb-sep', '/'));
      const z2 = createEl(doc, 'button', 'dm-crumb-btn', 'Deep Dive');
      z2.type = 'button';
      z2.setAttribute('data-zoom', '2');
      z2.addEventListener('click', () => setZoomLevel(2, targetWell.id));
      crumbs.appendChild(z2);
    }
    overlayTL.appendChild(crumbs);

    // Compact empirical truth summary pills inline in top-left overlay
    const truthPills = createEl(doc, 'div', 'dm-hud-pill-group');
    truthPills.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', `✓ ${snap.summary.tasks_verified_done || 0} Verified`));
    if ((snap.summary.tasks_claimed_done || 0) > 0) {
      truthPills.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', `! ${snap.summary.tasks_claimed_done} Claimed-Only`));
    }
    if ((snap.summary.tasks_active_leased || 0) > 0) {
      truthPills.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--neutral', `${snap.summary.tasks_active_leased} Active Lease`));
    }
    if ((snap.summary.tasks_stale_leased || 0) > 0) {
      truthPills.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', `${snap.summary.tasks_stale_leased} Stale`));
    }
    overlayTL.appendChild(truthPills);
    stage.appendChild(overlayTL);

    // Top-Right Floating Pan/Zoom & Attention Triage Controls
    const overlayTR = createEl(doc, 'div', 'dm-canvas-overlay-tr');

    if (attention.length > 0) {
      const humanCount = attention.filter((a) => a.requires_human_action).length;
      const attBtn = createEl(doc, 'button', 'dm-btn' + (state.attentionOpen ? ' dm-btn--active' : ''),
        humanCount > 0 ? `Attention (${attention.length} · ${humanCount} Human)` : `Attention (${attention.length})`);
      attBtn.type = 'button';
      attBtn.setAttribute('data-action', 'toggle-attention');
      attBtn.setAttribute('aria-expanded', String(state.attentionOpen));
      attBtn.addEventListener('click', () => { state.attentionOpen = !state.attentionOpen; renderWorkspaceOnly(); });
      overlayTR.appendChild(attBtn);
    }

    const zoomBox = createEl(doc, 'div', 'dm-zoom-controls');
    const zoomOutBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '−');
    zoomOutBtn.type = 'button';
    zoomOutBtn.setAttribute('data-canvas-zoom', 'out');
    zoomOutBtn.setAttribute('aria-label', 'Zoom out canvas');

    const zoomReadout = createEl(doc, 'span', 'dm-zoom-readout', Math.round(state.camZoom * 100) + '%');

    const zoomInBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '+');
    zoomInBtn.type = 'button';
    zoomInBtn.setAttribute('data-canvas-zoom', 'in');
    zoomInBtn.setAttribute('aria-label', 'Zoom in canvas');

    const fitBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle', 'Fit');
    fitBtn.type = 'button';
    fitBtn.setAttribute('data-canvas-zoom', 'fit');
    fitBtn.setAttribute('aria-label', 'Fit canvas to view');

    zoomBox.appendChild(zoomOutBtn);
    zoomBox.appendChild(zoomReadout);
    zoomBox.appendChild(zoomInBtn);
    zoomBox.appendChild(fitBtn);
    overlayTR.appendChild(zoomBox);
    stage.appendChild(overlayTR);

    // Collapsible Floating Attention Popover (never crushes canvas!)
    if (state.attentionOpen && attention.length > 0) {
      const pop = createEl(doc, 'aside', 'dm-attention-popover');
      pop.setAttribute('aria-label', 'Actionable attention triage');

      const pHead = createEl(doc, 'div', 'dm-card-head');
      pHead.appendChild(createEl(doc, 'span', 'dm-panel-heading', `Actionable Attention (${attention.length})`));
      const closePop = createEl(doc, 'button', 'dm-btn dm-btn--icon', '✕');
      closePop.type = 'button';
      closePop.addEventListener('click', () => { state.attentionOpen = false; renderWorkspaceOnly(); });
      pHead.appendChild(closePop);
      pop.appendChild(pHead);

      const fBar = createEl(doc, 'div', 'dm-subbar-group');
      const hCount = attention.filter((a) => a.requires_human_action).length;
      const aCount = attention.filter((a) => !a.requires_human_action && a.autonomous_repair_possible).length;
      for (const f of [
        { id: 'all', lbl: `All (${attention.length})` },
        { id: 'human', lbl: `Human (${hCount})` },
        { id: 'auto', lbl: `Autonomous (${aCount})` },
      ]) {
        const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.attentionFilter === f.id ? ' dm-pill-btn--active' : ''), f.lbl);
        pill.type = 'button';
        pill.setAttribute('data-attention-filter', f.id);
        pill.addEventListener('click', () => { state.attentionFilter = f.id; renderWorkspaceOnly(); });
        fBar.appendChild(pill);
      }
      pop.appendChild(fBar);

      const visibleAtt = attention.filter((a) => {
        if (state.attentionFilter === 'human') return !!a.requires_human_action;
        if (state.attentionFilter === 'auto') return !a.requires_human_action && !!a.autonomous_repair_possible;
        return true;
      });
      for (const a of visibleAtt) {
        const card = createEl(doc, 'button', 'dm-attention-card ' + (a.requires_human_action ? 'dm-attention-card--human' : 'dm-attention-card--auto'));
        card.type = 'button';
        card.setAttribute('data-attention-id', a.id);
        const top = createEl(doc, 'div', 'dm-task-top');
        top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + (a.requires_human_action ? 'rose' : 'amber'), a.requires_human_action ? 'Human Action' : 'Autonomous Repair'));
        top.appendChild(createEl(doc, 'span', '', a.category));
        card.appendChild(top);
        card.appendChild(createEl(doc, 'div', 'dm-attention-title', a.title));
        if (a.explanation) card.appendChild(createEl(doc, 'div', 'dm-attention-desc', truncateText(a.explanation, 150)));
        card.addEventListener('click', () => {
          const matchWell = wells.find((w) => w.id === a.outcome_id || (w.task_ids || []).includes(a.outcome_id));
          if (matchWell) setZoomLevel(2, matchWell.id);
          else openInspector('attention', a.title, a);
        });
        pop.appendChild(card);
      }
      stage.appendChild(pop);
    }

    // Build SVG Spatial Field (generous spacing, zero overlapping labels!)
    if (wells.length === 0) {
      const emptyWrap = createEl(doc, 'div', 'dm-scroll-view');
      emptyWrap.style.paddingTop = '80px';
      emptyWrap.appendChild(renderEmpty(
        'No commitment gravity wells recorded yet',
        'This repository has no active tasks, commitments, or obligations in the observed snapshot. Select another repository or switch to Organization Horizon.'
      ));
      stage.appendChild(emptyWrap);
    } else {
      const cols = Math.min(5, Math.max(2, Math.ceil(Math.sqrt(wells.length * 1.45))));
      const rows = Math.ceil(wells.length / cols);
      const cellW = 300;
      const cellH = 216;
      const padX = 160;
      const padTop = 135;
      const padBottom = 110;
      const svgW = Math.max(1220, cols * cellW + padX);
      const svgH = Math.max(620, rows * cellH + padTop + padBottom);

      const svg = createSvg(doc, 'svg', {
        class: 'dm-evolution-svg',
        viewBox: `0 0 ${svgW} ${svgH}`,
        preserveAspectRatio: 'xMidYMid meet',
        role: 'img',
        'aria-label': 'Darkmatter Evolution Canvas showing commitment gravity wells, custody tethers, proof phases, and causal ribbons',
      });

      const viewport = createSvg(doc, 'g', {
        class: 'dm-evo-viewport',
        transform: `translate(${state.camPanX.toFixed(1)}, ${state.camPanY.toFixed(1)}) scale(${state.camZoom.toFixed(3)})`,
      });
      svg.appendChild(viewport);

      const applyTransform = () => {
        viewport.setAttribute('transform', `translate(${state.camPanX.toFixed(1)}, ${state.camPanY.toFixed(1)}) scale(${state.camZoom.toFixed(3)})`);
        zoomReadout.textContent = Math.round(state.camZoom * 100) + '%';
      };

      zoomInBtn.addEventListener('click', () => {
        state.camZoom = Math.min(2.4, Number((state.camZoom + 0.2).toFixed(2)));
        applyTransform();
      });
      zoomOutBtn.addEventListener('click', () => {
        state.camZoom = Math.max(0.5, Number((state.camZoom - 0.2).toFixed(2)));
        applyTransform();
      });
      fitBtn.addEventListener('click', () => {
        resetCamera();
        applyTransform();
      });

      // Mouse drag-to-pan & wheel zoom directly on stage
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origPanX = 0;
      let origPanY = 0;
      stage.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        const tgt = ev.target;
        if (tgt && tgt.tagName && ['BUTTON', 'INPUT', 'SELECT'].includes(String(tgt.tagName).toUpperCase())) return;
        dragging = true;
        startX = ev.clientX || 0;
        startY = ev.clientY || 0;
        origPanX = state.camPanX;
        origPanY = state.camPanY;
        stage.className = 'dm-evo-stage dm-evo-stage--panning';
      });
      stage.addEventListener('mousemove', (ev) => {
        if (!dragging) return;
        state.camPanX = origPanX + ((ev.clientX || 0) - startX);
        state.camPanY = origPanY + ((ev.clientY || 0) - startY);
        applyTransform();
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        stage.className = 'dm-evo-stage';
      };
      stage.addEventListener('mouseup', endDrag);
      stage.addEventListener('mouseleave', endDrag);
      stage.addEventListener('wheel', (ev) => {
        if (typeof ev.preventDefault === 'function') ev.preventDefault();
        const delta = (ev.deltaY || 0) > 0 ? -0.1 : 0.1;
        state.camZoom = Math.max(0.5, Math.min(2.4, Number((state.camZoom + delta).toFixed(2))));
        applyTransform();
      }, { passive: false });

      // Deterministic spatial coordinates keyed by stableHash(well.id)
      const sortedWells = wells.slice().sort((a, b) => stableHash(a.id) - stableHash(b.id));
      const wellPos = new Map();
      const totalGridW = (cols - 1) * cellW;
      const startGridX = (svgW - totalGridW) / 2;
      const totalGridH = (rows - 1) * cellH;
      const startGridY = Math.max(padTop, (svgH - totalGridH) / 2);

      sortedWells.forEach((w, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const h = stableHash(w.id);
        const jx = ((h % 19) - 9);
        const jy = (((h >> 5) % 15) - 7);
        const cx = startGridX + col * cellW + jx;
        const cy = startGridY + row * cellH + jy;
        wellPos.set(w.id, { cx, cy, well: w });
      });

      const taskToWell = new Map();
      for (const w of sortedWells) {
        taskToWell.set(w.id, w.id);
        for (const tid of (w.task_ids || [])) taskToWell.set(tid, w.id);
        for (const did of (w.decision_ids || [])) taskToWell.set(did, w.id);
      }

      // Primitive 4A: Recorded Causal Ribbons (solid bezier)
      const drawnEdges = new Set();
      const drawRecordedEdge = (fromId, toId, label) => {
        const wFrom = taskToWell.get(fromId);
        const wTo = taskToWell.get(toId);
        if (!wFrom || !wTo || wFrom === wTo) return;
        const key = `${wFrom}->${wTo}`;
        if (drawnEdges.has(key)) return;
        drawnEdges.add(key);
        const p1 = wellPos.get(wFrom);
        const p2 = wellPos.get(wTo);
        if (!p1 || !p2) return;
        const mx = (p1.cx + p2.cx) / 2;
        const my = (p1.cy + p2.cy) / 2 - 26;
        const path = createSvg(doc, 'path', {
          d: `M ${p1.cx} ${p1.cy} Q ${mx} ${my} ${p2.cx} ${p2.cy}`,
          class: 'dm-ribbon-recorded',
          'data-edge-kind': 'recorded',
        });
        path.appendChild(createSvg(doc, 'title', {}, `Recorded causality (${label}): ${wFrom} → ${wTo}`));
        viewport.appendChild(path);
      };
      for (const r of (snap.relations || [])) drawRecordedEdge(r.from_id, r.to_id, r.kind || 'relation');
      for (const t of (snap.tasks || [])) {
        for (const dep of (t.depends_on || [])) drawRecordedEdge(dep, t.id, 'depends_on');
      }

      // Primitive 4B: Opt-in Inferred Temporal Proximity Ribbons (dotted, explicitly non-causal!)
      if (state.showInferredEdges && sortedWells.length >= 2) {
        const byActor = new Map();
        for (const ev of snap.events) {
          if (state.scrubSeq !== null && Number(ev.seq || 0) > state.scrubSeq) continue;
          if (!ev.actor || !ev.task_id) continue;
          const wid = taskToWell.get(ev.task_id);
          if (!wid) continue;
          if (!byActor.has(ev.actor)) byActor.set(ev.actor, []);
          const list = byActor.get(ev.actor);
          if (!list.includes(wid)) list.push(wid);
        }
        let drewAny = false;
        for (const [actor, wids] of byActor.entries()) {
          for (let i = 0; i < wids.length - 1; i++) {
            const k = `${wids[i]}~${wids[i + 1]}`;
            if (drawnEdges.has(k) || drawnEdges.has(`${wids[i]}->${wids[i + 1]}`)) continue;
            drawnEdges.add(k);
            const p1 = wellPos.get(wids[i]);
            const p2 = wellPos.get(wids[i + 1]);
            if (!p1 || !p2) continue;
            const path = createSvg(doc, 'path', {
              d: `M ${p1.cx} ${p1.cy} Q ${(p1.cx + p2.cx) / 2} ${(p1.cy + p2.cy) / 2 + 32} ${p2.cx} ${p2.cy}`,
              class: 'dm-ribbon-inferred',
              'data-edge-kind': 'inferred',
            });
            path.appendChild(createSvg(doc, 'title', {}, `Inferred temporal proximity (shared actor ${actor}) · not recorded causality`));
            viewport.appendChild(path);
            drewAny = true;
          }
        }
        if (!drewAny && sortedWells.length >= 2) {
          const p1 = wellPos.get(sortedWells[0].id);
          const p2 = wellPos.get(sortedWells[1].id);
          if (p1 && p2) {
            const path = createSvg(doc, 'path', {
              d: `M ${p1.cx} ${p1.cy} Q ${(p1.cx + p2.cx) / 2} ${(p1.cy + p2.cy) / 2 + 32} ${p2.cx} ${p2.cy}`,
              class: 'dm-ribbon-inferred',
              'data-edge-kind': 'inferred',
            });
            path.appendChild(createSvg(doc, 'title', {}, 'Inferred temporal proximity · not recorded causality'));
            viewport.appendChild(path);
          }
        }
      }

      // Primitives 1, 2, 3: Gravity Wells + Custody Tethers + Proof Phase Geometry + Crisp Plates
      for (const w of sortedWells) {
        const pos = wellPos.get(w.id);
        if (!pos) continue;
        const { cx, cy } = pos;
        const mass = Math.min(20, (w.child_count || 0) * 2.5 + (w.decision_ids || []).length * 3 + (w.observation_ids || []).length * 2);
        const orbitR = 44 + mass * 0.55;

        const g = createSvg(doc, 'g', {
          class: 'dm-evo-well',
          'data-well-id': w.id,
          'data-well-phase': w.verification_phase,
          'data-well-custody': w.custody_state,
          role: 'button',
          tabindex: '0',
          'aria-label': `${w.title} · ${phaseMeta(w.verification_phase, w.status).label}, custody ${w.custody_state}`,
        });

        g.appendChild(createSvg(doc, 'circle', { cx, cy, r: orbitR, class: 'dm-well-orbit' }));

        // Custody Tension Tether
        if (w.custody_state && w.custody_state !== 'unclaimed') {
          const tx = cx + orbitR + 24;
          const ty = cy - orbitR * 0.52;
          const tetherCls = w.custody_state === 'active_lease'
            ? 'dm-tether-active'
            : (w.custody_state === 'stale_lease' ? 'dm-tether-stale' : 'dm-tether-retired');
          const tPath = createSvg(doc, 'path', {
            d: `M ${cx + 16} ${cy - 8} Q ${cx + orbitR * 0.8} ${cy - orbitR * 0.65} ${tx} ${ty}`,
            class: tetherCls,
            'data-custody-tether': w.custody_state,
          });
          tPath.appendChild(createSvg(doc, 'title', {}, w.custody_state === 'retired_custody' ? 'Retired custody (lease/worktree released · not integration proof)' : `Custody: ${w.custody_state}`));
          g.appendChild(tPath);

          const agentTag = (w.active_agent_ids && w.active_agent_ids[0])
            ? initialsOf(w.active_agent_ids[0])
            : (w.custody_state === 'stale_lease' ? 'ST' : 'RT');
          g.appendChild(createSvg(doc, 'circle', {
            cx: tx, cy: ty, r: 13,
            fill: isLight ? '#ffffff' : '#111113',
            stroke: w.custody_state === 'active_lease' ? (isLight ? '#16a34a' : '#22c55e') : (w.custody_state === 'stale_lease' ? (isLight ? '#d97706' : '#f59e0b') : '#71717a'),
            'stroke-width': 1.6,
          }));
          g.appendChild(createSvg(doc, 'text', {
            x: tx, y: ty + 4, 'text-anchor': 'middle', class: 'dm-svg-sub',
          }, agentTag));
        }

        // Orbiting Satellites (monochrome precision)
        const satellites = [
          ...(w.decision_ids || []).slice(0, 3).map((id) => ({ id, kind: 'decision' })),
          ...(w.observation_ids || []).slice(0, 3).map((id) => ({ id, kind: 'observation' })),
          ...(w.task_ids || []).slice(1, 5).map((id) => ({ id, kind: 'task' })),
        ];
        satellites.forEach((sat, sIdx) => {
          const angle = (Math.PI * 2 * sIdx) / Math.max(1, satellites.length) - Math.PI / 2;
          const sx = cx + orbitR * Math.cos(angle);
          const sy = cy + orbitR * Math.sin(angle);
          if (sat.kind === 'decision') {
            g.appendChild(createSvg(doc, 'polygon', {
              points: `${sx},${sy - 5} ${sx + 5},${sy} ${sx},${sy + 5} ${sx - 5},${sy}`,
              fill: isLight ? '#09090b' : '#fafafa',
            }));
          } else if (sat.kind === 'observation') {
            g.appendChild(createSvg(doc, 'circle', { cx: sx, cy: sy, r: 4, fill: isLight ? '#52525b' : '#a1a1aa' }));
          } else {
            g.appendChild(createSvg(doc, 'circle', { cx: sx, cy: sy, r: 3.5, fill: '#71717a' }));
          }
        });

        renderPhaseGlyph(g, cx, cy, w.verification_phase, w.status);

        // Clean backed label plate so labels are always 100% legible over edges
        const labelText = truncateText(w.title || w.id, 26);
        const pm = phaseMeta(w.verification_phase, w.status);
        const subText = `${pm.label} · ${w.custody_state.replace('_', ' ')}`;
        const plateW = 224;
        const plateH = 40;
        const plateY = cy + orbitR + 8;
        g.appendChild(createSvg(doc, 'rect', {
          x: cx - plateW / 2, y: plateY, width: plateW, height: plateH, rx: 6, class: 'dm-svg-label-plate',
        }));
        g.appendChild(createSvg(doc, 'text', { x: cx, y: plateY + 17, 'text-anchor': 'middle', class: 'dm-svg-label' }, labelText));
        g.appendChild(createSvg(doc, 'text', { x: cx, y: plateY + 33, 'text-anchor': 'middle', class: 'dm-svg-sub' }, truncateText(subText, 28)));

        g.addEventListener('click', () => setZoomLevel(2, w.id));
        viewport.appendChild(g);
      }

      stage.appendChild(svg);
    }

    workspaceNode.appendChild(stage);

    // Optional Period Compare Empirical Delta Strip (only visible when Compare != off)
    const seqs = snap.events.map((e) => Number(e.seq || 0)).filter((n) => n > 0);
    const minSeq = seqs.length ? Math.min(...seqs) : 0;
    const maxSeq = seqs.length ? Math.max(...seqs) : 0;
    const activeSeq = state.scrubSeq === null ? maxSeq : Math.max(minSeq, Math.min(maxSeq, state.scrubSeq));

    if (state.compareMode !== 'off' && seqs.length >= 2) {
      const baseSeq = state.compareMode === 'mid' ? Math.floor((minSeq + maxSeq) / 2) : minSeq;
      const inRange = snap.events.filter((e) => Number(e.seq || 0) > baseSeq && Number(e.seq || 0) <= activeSeq);
      const milestonesDelta = inRange.filter((e) => !e.tier || e.tier === 'milestone').length;
      const touchedTasks = new Set(inRange.map((e) => e.task_id).filter(Boolean)).size;
      const verEvents = inRange.filter((e) => String(e.kind || '').includes('verif') || String(e.kind || '').includes('proof') || String(e.kind || '').includes('done')).length;

      const cmp = createEl(doc, 'div', 'dm-compare-strip');
      cmp.setAttribute('data-compare-active', state.compareMode);
      cmp.appendChild(createEl(doc, 'span', 'dm-badge', 'Observed Window Delta'));
      cmp.appendChild(createEl(doc, 'span', '', `seq #${baseSeq} → #${activeSeq}`));
      cmp.appendChild(createEl(doc, 'span', '', `+${inRange.length} events`));
      cmp.appendChild(createEl(doc, 'span', '', `+${milestonesDelta} milestones`));
      cmp.appendChild(createEl(doc, 'span', '', `${touchedTasks} tasks touched`));
      cmp.appendChild(createEl(doc, 'span', '', `${verEvents} verification/completion events`));
      workspaceNode.appendChild(cmp);
    }

    // Slim Bottom Analytical HUD Bar (Observed Window, Temporal Scrubber, Compare, Inferred Toggle, Legend)
    const hud = createEl(doc, 'footer', 'dm-hud-bar');

    const hudLeft = createEl(doc, 'div', 'dm-hud-section');
    const wb = snap.window || { observed_events: snap.events.length, total_events: snap.summary.event_count || snap.events.length, bounded: false };
    const winText = wb.bounded
      ? `Observed Window: ${wb.observed_events} / ${(wb.total_events || 0).toLocaleString()} events (Bounded)`
      : `Observed Window: ${wb.observed_events} / ${wb.total_events || wb.observed_events} events`;
    hudLeft.appendChild(createEl(doc, 'span', 'dm-window-pill', winText));

    if (seqs.length >= 2) {
      const range = createEl(doc, 'input', 'dm-scrubber-range');
      range.type = 'range';
      range.min = String(minSeq);
      range.max = String(maxSeq);
      range.value = String(activeSeq);
      range.setAttribute('aria-label', 'Scrub Evolution Canvas sequence');
      range.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        state.scrubSeq = val >= maxSeq ? null : val;
        renderWorkspaceOnly();
      });
      hudLeft.appendChild(range);
      hudLeft.appendChild(createEl(doc, 'span', 'dm-mono-id', '#' + activeSeq));

      const liveBtn = createEl(doc, 'button', 'dm-pill-btn' + (state.scrubSeq === null ? ' dm-pill-btn--active' : ''), 'LIVE');
      liveBtn.type = 'button';
      liveBtn.addEventListener('click', () => { state.scrubSeq = null; renderWorkspaceOnly(); });
      hudLeft.appendChild(liveBtn);
    }
    hud.appendChild(hudLeft);

    const hudRight = createEl(doc, 'div', 'dm-hud-section');

    for (const cm of [{ id: 'off', lbl: 'Compare: Off' }, { id: 'mid', lbl: 'Mid' }, { id: 'start', lbl: 'Start' }]) {
      const btn = createEl(doc, 'button', 'dm-pill-btn' + (state.compareMode === cm.id ? ' dm-pill-btn--active' : ''), cm.lbl);
      btn.type = 'button';
      btn.setAttribute('data-compare', cm.id);
      btn.addEventListener('click', () => { state.compareMode = cm.id; renderWorkspaceOnly(); });
      hudRight.appendChild(btn);
    }

    const infBtn = createEl(doc, 'button', 'dm-pill-btn' + (state.showInferredEdges ? ' dm-pill-btn--active' : ''),
      state.showInferredEdges ? 'Inferred: ON' : 'Inferred: OFF');
    infBtn.type = 'button';
    infBtn.setAttribute('data-action', 'toggle-inferred');
    infBtn.setAttribute('aria-pressed', String(state.showInferredEdges));
    infBtn.title = 'Toggle dotted inferred temporal-proximity ribbons (not recorded causality)';
    infBtn.addEventListener('click', () => { state.showInferredEdges = !state.showInferredEdges; renderWorkspaceOnly(); });
    hudRight.appendChild(infBtn);

    const leg = createEl(doc, 'span', 'dm-legend-inline', '✓ Verified · ! Claimed-Only · ✕ Failed · ━ Recorded · ┈ Inferred');
    hudRight.appendChild(leg);
    hud.appendChild(hudRight);

    workspaceNode.appendChild(hud);
  }

  function renderCommitmentDeepDiveZoom2(workspaceNode) {
    const snap = state.snapshot;
    const wells = snap.gravity_wells || [];
    const well = wells.find((w) => w.id === state.selectedWellId) || wells[0];

    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const backBtn = createEl(doc, 'button', 'dm-btn', '← Back to Canvas');
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => setZoomLevel(1));
    left.appendChild(backBtn);
    left.appendChild(createEl(doc, 'span', 'dm-mono-id', 'Zoom 2 · Commitment Deep Dive'));
    sub.appendChild(left);

    if (well) {
      const right = createEl(doc, 'div', 'dm-subbar-group');
      const inspectBtn = createEl(doc, 'button', 'dm-btn', 'Inspect Provenance');
      inspectBtn.type = 'button';
      inspectBtn.addEventListener('click', () => openInspector('gravity_well', well.title || well.id, well));
      right.appendChild(inspectBtn);
      sub.appendChild(right);
    }
    workspaceNode.appendChild(sub);

    const scroll = createEl(doc, 'div', 'dm-scroll-view');
    if (!well) {
      scroll.appendChild(renderEmpty('No commitment selected', 'Return to the Evolution Canvas and select any Gravity Well to inspect its full provenance.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const wrap = createEl(doc, 'section', 'dm-deepdive');
    wrap.setAttribute('aria-label', 'Commitment deep dive');

    const hero = createEl(doc, 'div', 'dm-deepdive-hero');
    const pm = phaseMeta(well.verification_phase, well.status);
    const badgeRow = createEl(doc, 'div', 'dm-subbar-group');
    badgeRow.appendChild(createEl(doc, 'span', 'dm-badge', well.kind || 'commitment'));
    badgeRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pm.tone, pm.label));
    badgeRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(well.custody_state), 'custody: ' + well.custody_state));
    hero.appendChild(badgeRow);

    hero.appendChild(createEl(doc, 'h1', 'dm-page-title', well.title || well.id));
    hero.appendChild(createEl(doc, 'div', 'dm-mono-id', `ID: ${well.id} · Recorded Edges: ${well.recorded_edge_count || 0} · Children: ${well.child_count || 0} · Updated: ${formatRelTime(well.updated_at)}`));
    hero.appendChild(createEl(doc, 'div', 'dm-epistemic-note', 'Epistemic Boundary: Verification phase reflects recorded proof execution · it is NOT publication/merge status. Retired custody reflects lease/worktree release · it is NOT integration proof.'));
    wrap.appendChild(hero);

    const grid = createEl(doc, 'div', 'dm-deepdive-grid');
    const linkedTaskIds = new Set([well.id, ...(well.task_ids || [])]);

    // Panel 1: Linked Tasks & Recorded Dependencies
    const taskPanel = createEl(doc, 'div', 'dm-panel');
    const linkedTasks = (snap.tasks || []).filter((t) => linkedTaskIds.has(t.id));
    taskPanel.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Tasks & Recorded Dependencies (${linkedTasks.length})`));
    if (linkedTasks.length === 0) {
      taskPanel.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No tasks directly bound to this gravity well.'));
    } else {
      for (const t of linkedTasks) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-task-title', t.title));
        const tags = createEl(doc, 'div', 'dm-task-tags');
        tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(t.status), t.status));
        tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(t.verification_state || 'unverified'), t.verification_state || 'unverified'));
        if (t.lease_state && t.lease_state !== 'none') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(t.lease_state), 'lease: ' + t.lease_state));
        }
        item.appendChild(tags);
        if (t.depends_on && t.depends_on.length > 0) {
          item.appendChild(createEl(doc, 'div', 'dm-mono-id', 'depends_on: ' + t.depends_on.join(', ')));
        }
        item.addEventListener('click', () => openInspector('task', t.title || t.id, t));
        taskPanel.appendChild(item);
      }
    }
    grid.appendChild(taskPanel);

    // Panel 2: Parallel Workspaces & Custody History
    const wsPanel = createEl(doc, 'div', 'dm-panel');
    const wsSet = new Set(well.workspace_ids || []);
    const linkedWs = (snap.workspaces || []).filter((w) => wsSet.has(w.id) || linkedTaskIds.has(w.task_id));
    wsPanel.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Parallel Workspaces & Custody (${linkedWs.length})`));
    if (linkedWs.length === 0) {
      wsPanel.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No workspace authoring bindings recorded for this well.'));
    } else {
      for (const w of linkedWs) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', w.branch || w.id));
        const stLabel = w.status === 'retired' ? 'retired custody (released · not integration proof)' : w.status;
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', `owner: ${w.owner || 'unassigned'} · ${stLabel}`));
        item.addEventListener('click', () => openInspector('workspace', w.branch || w.id, w));
        wsPanel.appendChild(item);
      }
    }
    grid.appendChild(wsPanel);

    // Panel 3: Decisions & Observations
    const knPanel = createEl(doc, 'div', 'dm-panel');
    const knSet = new Set([well.id, ...(well.decision_ids || []), ...(well.observation_ids || [])]);
    const linkedKn = (snap.knowledge || []).filter((k) => knSet.has(k.id));
    knPanel.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Decisions & Observations (${linkedKn.length})`));
    if (linkedKn.length === 0) {
      knPanel.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No recorded decisions or observations linked directly via relation edges.'));
    } else {
      for (const k of linkedKn) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `[${k.kind}] ${k.title || k.id}`));
        if (k.content) item.appendChild(createEl(doc, 'div', 'dm-agent-task', truncateText(k.content, 160)));
        item.addEventListener('click', () => openInspector(k.kind || 'knowledge', k.title || k.id, k));
        knPanel.appendChild(item);
      }
    }
    grid.appendChild(knPanel);

    // Panel 4: Verification Proof Artifacts
    const prPanel = createEl(doc, 'div', 'dm-panel');
    const prSet = new Set(well.proof_ids || []);
    const linkedProofs = (snap.proofs || []).filter((p) => prSet.has(p.id) || linkedTaskIds.has(p.target_ref));
    prPanel.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Verification Proof Artifacts (${linkedProofs.length})`));
    if (linkedProofs.length === 0) {
      prPanel.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No verification proof artifacts bound to this commitment yet.'));
    } else {
      for (const p of linkedProofs) {
        const item = createEl(doc, 'div', 'dm-record-item');
        const top = createEl(doc, 'div', 'dm-task-top');
        top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(p.status), p.status));
        top.appendChild(createEl(doc, 'span', '', p.assurance_class || p.kind));
        item.appendChild(top);
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', p.summary || p.id));
        if (p.candidate_sha) item.appendChild(createEl(doc, 'div', 'dm-mono-id', 'candidate_sha: ' + p.candidate_sha));
        item.addEventListener('click', () => openInspector('proof', p.summary || p.id, p));
        prPanel.appendChild(item);
      }
    }
    grid.appendChild(prPanel);

    wrap.appendChild(grid);
    scroll.appendChild(wrap);
    workspaceNode.appendChild(scroll);
  }

  // =========================================================================
  // LENS 2: WORK (Zero-Clip 4-Column Board: Open | Active Lease | Claimed / Blocked | Verified Done)
  // =========================================================================
  function renderWorkLens(workspaceNode) {
    const snap = state.snapshot;

    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const search = createEl(doc, 'input', 'dm-input');
    search.type = 'search';
    search.placeholder = 'Filter tasks…';
    search.value = state.search;
    search.setAttribute('aria-label', 'Filter work items');
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    left.appendChild(search);

    for (const f of [
      { id: 'all', lbl: `All (${snap.tasks.length})` },
      { id: 'verified', lbl: `Verified (${snap.summary.tasks_verified_done || 0})` },
      { id: 'claimed_unverified', lbl: `Claimed-Only (${snap.summary.tasks_claimed_done || 0})` },
      { id: 'active_lease', lbl: `Active Lease (${snap.summary.tasks_active_leased || 0})` },
      { id: 'stale_lease', lbl: `Stale Lease (${snap.summary.tasks_stale_leased || 0})` },
    ]) {
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.workVerifyFilter === f.id ? ' dm-pill-btn--active' : ''), f.lbl);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.workVerifyFilter = f.id; renderWorkspaceOnly(); });
      left.appendChild(pill);
    }
    sub.appendChild(left);

    const right = createEl(doc, 'div', 'dm-subbar-group');
    for (const v of [{ id: 'board', lbl: 'Board' }, { id: 'list', lbl: 'List' }]) {
      const btn = createEl(doc, 'button', 'dm-btn' + (state.workView === v.id ? ' dm-btn--active' : ''), v.lbl);
      btn.type = 'button';
      btn.addEventListener('click', () => { state.workView = v.id; renderWorkspaceOnly(); });
      right.appendChild(btn);
    }
    sub.appendChild(right);
    workspaceNode.appendChild(sub);

    const tasks = snap.tasks.filter((t) => {
      if (state.workVerifyFilter === 'verified' && t.verification_state !== 'verified') return false;
      if (state.workVerifyFilter === 'claimed_unverified' && !((t.status === 'done' || t.status === 'closed') && t.verification_state !== 'verified')) return false;
      if (state.workVerifyFilter === 'active_lease' && t.lease_state !== 'active') return false;
      if (state.workVerifyFilter === 'stale_lease' && t.lease_state !== 'stale') return false;
      return matchesSearch(t.id, t.title, t.description, t.owner, t.assigned_to, (t.tags || []).join(' '), t.component);
    });

    if (tasks.length === 0) {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      scroll.appendChild(renderEmpty('No work items match current filter', 'Adjust search or verification filters to inspect all recorded tasks.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    if (state.workView === 'list') {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      const table = createEl(doc, 'div', 'dm-list-table');
      for (const t of tasks) {
        const row = createEl(doc, 'div', 'dm-list-row');
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', t.id));
        const verLabel = (t.status === 'done' || t.status === 'closed')
          ? (t.verification_state === 'verified' ? '✓ Verified' : '! Claimed-Only')
          : t.status;
        const verTone = (t.status === 'done' || t.status === 'closed')
          ? (t.verification_state === 'verified' ? 'emerald' : 'amber')
          : statusTone(t.status);
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + verTone, verLabel));
        row.appendChild(createEl(doc, 'span', 'dm-task-title', t.title));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', t.assigned_to || t.owner || 'unassigned'));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', t.lease_state && t.lease_state !== 'none' ? 'lease:' + t.lease_state : formatRelTime(t.updated_at)));
        row.addEventListener('click', () => openInspector('task', t.title || t.id, t));
        table.appendChild(row);
      }
      scroll.appendChild(table);
      workspaceNode.appendChild(scroll);
      return;
    }

    // 4-column empirical board with clean horizontal scroll container (ZERO clipped columns!)
    const columns = [
      { id: 'open', title: 'Open', tone: 'neutral', items: [] },
      { id: 'active_lease', title: 'Active Lease', tone: 'emerald', items: [] },
      { id: 'claimed_blocked', title: 'Claimed / Blocked', tone: 'amber', items: [] },
      { id: 'verified_done', title: 'Verified Done', tone: 'emerald', items: [] },
    ];
    for (const t of tasks) {
      const isDone = t.status === 'done' || t.status === 'closed';
      if (isDone && t.verification_state === 'verified') {
        columns[3].items.push(t);
      } else if (t.status === 'blocked' || (isDone && t.verification_state !== 'verified')) {
        columns[2].items.push(t);
      } else if (t.status === 'in_progress' || t.lease_state === 'active') {
        columns[1].items.push(t);
      } else {
        columns[0].items.push(t);
      }
    }

    const boardScroll = createEl(doc, 'div', 'dm-board-scroll');
    const board = createEl(doc, 'div', 'dm-board');
    for (const col of columns) {
      const colEl = createEl(doc, 'section', 'dm-column');
      colEl.setAttribute('data-work-col', col.id);

      const head = createEl(doc, 'div', 'dm-column-head');
      head.appendChild(createEl(doc, 'span', '', col.title));
      head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + col.tone, String(col.items.length)));
      colEl.appendChild(head);

      const body = createEl(doc, 'div', 'dm-column-cards');
      if (col.items.length === 0) {
        body.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No items in this column.'));
      }
      for (const t of col.items.slice(0, 80)) {
        const card = createEl(doc, 'article', 'dm-task-card');
        const top = createEl(doc, 'div', 'dm-task-top');
        top.appendChild(createEl(doc, 'span', '', truncateText(t.id, 20)));
        top.appendChild(createEl(doc, 'span', '', t.priority || 'medium'));
        card.appendChild(top);

        card.appendChild(createEl(doc, 'div', 'dm-task-title', t.title));

        const tags = createEl(doc, 'div', 'dm-task-tags');
        if ((t.status === 'done' || t.status === 'closed') && t.verification_state !== 'verified') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', '! Claimed-Only'));
        } else if (t.status === 'blocked') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--rose', '✕ Blocked'));
        } else if (t.verification_state === 'verified') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', '✓ Verified'));
        }
        if (t.lease_state === 'active') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', 'Active Lease'));
        } else if (t.lease_state === 'stale') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'Stale Lease'));
        }
        for (const tg of (t.tags || []).slice(0, 3)) {
          tags.appendChild(createEl(doc, 'span', 'dm-tag', tg));
        }
        if (tags.children.length > 0) card.appendChild(tags);

        const foot = createEl(doc, 'div', 'dm-task-footer');
        foot.appendChild(createEl(doc, 'span', '', truncateText(t.assigned_to || t.owner || 'unassigned', 18)));
        foot.appendChild(createEl(doc, 'span', '', formatRelTime(t.updated_at)));
        card.appendChild(foot);

        card.addEventListener('click', () => openInspector('task', t.title || t.id, t));
        body.appendChild(card);
      }
      colEl.appendChild(body);
      board.appendChild(colEl);
    }
    boardScroll.appendChild(board);
    workspaceNode.appendChild(boardScroll);
  }

  // =========================================================================
  // LENS 3: PULSE (3-Tier Stream + Scrubber + Velocity Sparkline)
  // =========================================================================
  function renderSparklineSvg(buckets) {
    const vals = (Array.isArray(buckets) && buckets.length >= 2) ? buckets : [0, 0, 0, 0, 0, 0, 0, 0];
    const maxVal = Math.max(1, ...vals);
    const w = 110;
    const h = 22;
    const svg = createSvg(doc, 'svg', {
      class: 'dm-sparkline-svg',
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': 'Event velocity sparkline',
    });
    const pts = vals.map((v, idx) => [
      ((idx / (vals.length - 1)) * w).toFixed(1),
      (h - 2 - ((v / maxVal) * (h - 4))).toFixed(1),
    ]);
    const lineD = 'M ' + pts.map((p) => p.join(' ')).join(' L ');
    svg.appendChild(createSvg(doc, 'path', { d: `${lineD} L ${w} ${h} L 0 ${h} Z`, class: 'dm-sparkline-area' }));
    svg.appendChild(createSvg(doc, 'path', { d: lineD, class: 'dm-sparkline-line' }));
    return svg;
  }

  function renderPulseLens(workspaceNode) {
    const events = state.snapshot.events;
    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');

    const search = createEl(doc, 'input', 'dm-input');
    search.type = 'search';
    search.placeholder = 'Filter events…';
    search.value = state.search;
    search.setAttribute('aria-label', 'Filter events');
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    left.appendChild(search);

    const tierCounts = {
      milestone: events.filter((e) => !e.tier || e.tier === 'milestone').length,
      heartbeat: events.filter((e) => e.tier === 'heartbeat').length,
      system: events.filter((e) => e.tier === 'system').length,
      all: events.length,
    };
    for (const tier of [
      { id: 'milestone', label: `Milestones (${tierCounts.milestone})` },
      { id: 'heartbeat', label: `Heartbeats (${tierCounts.heartbeat})` },
      { id: 'system', label: `System (${tierCounts.system})` },
      { id: 'all', label: `All (${tierCounts.all})` },
    ]) {
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.tierFilter === tier.id ? ' dm-pill-btn--active' : ''), tier.label);
      pill.type = 'button';
      pill.setAttribute('data-tier', tier.id);
      pill.addEventListener('click', () => { state.tierFilter = tier.id; renderWorkspaceOnly(); });
      left.appendChild(pill);
    }
    sub.appendChild(left);

    const right = createEl(doc, 'div', 'dm-subbar-group');
    right.appendChild(renderSparklineSvg(state.snapshot.summary.activity_buckets));
    const seqs = events.map((e) => Number(e.seq || 0)).filter((n) => n > 0);
    if (seqs.length >= 2) {
      const minSeq = Math.min(...seqs);
      const maxSeq = Math.max(...seqs);
      const currentSeq = state.scrubSeq === null ? maxSeq : Math.max(minSeq, Math.min(maxSeq, state.scrubSeq));
      const range = createEl(doc, 'input', 'dm-scrubber-range');
      range.type = 'range';
      range.min = String(minSeq);
      range.max = String(maxSeq);
      range.value = String(currentSeq);
      range.setAttribute('aria-label', 'Scrub event sequence');
      range.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        state.scrubSeq = val >= maxSeq ? null : val;
        renderWorkspaceOnly();
      });
      right.appendChild(range);
      right.appendChild(createEl(doc, 'span', 'dm-mono-id', '#' + currentSeq));
      const liveBtn = createEl(doc, 'button', 'dm-pill-btn' + (state.scrubSeq === null ? ' dm-pill-btn--active' : ''), 'LIVE');
      liveBtn.type = 'button';
      liveBtn.addEventListener('click', () => { state.scrubSeq = null; renderWorkspaceOnly(); });
      right.appendChild(liveBtn);
    }
    sub.appendChild(right);
    workspaceNode.appendChild(sub);

    const scroll = createEl(doc, 'div', 'dm-scroll-view');
    const filtered = events.filter((ev) => {
      const evTier = ev.tier || 'milestone';
      if (state.tierFilter !== 'all' && evTier !== state.tierFilter) return false;
      if (state.scrubSeq !== null && Number(ev.seq || 0) > state.scrubSeq) return false;
      return matchesSearch(ev.summary, ev.kind, ev.actor, ev.task_id, ev.stream, ev.event_id);
    });

    if (filtered.length === 0) {
      scroll.appendChild(renderEmpty('No matching events in this tier/window', 'Switch signal tier (Milestones / Heartbeats / System) or snap the scrubber to LIVE.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const list = createEl(doc, 'div', 'dm-pulse-list');
    for (const ev of filtered) {
      const card = createEl(doc, 'article', 'dm-event-card');
      card.appendChild(createEl(doc, 'div', 'dm-avatar', initialsOf(ev.actor)));
      const body = createEl(doc, 'div', 'dm-event-body');
      const head = createEl(doc, 'div', 'dm-event-head');
      head.appendChild(createEl(doc, 'span', 'dm-event-actor', ev.actor || 'decapod'));
      head.appendChild(createEl(doc, 'span', 'dm-badge', ev.kind || 'event'));
      if (ev.stream) head.appendChild(createEl(doc, 'span', 'dm-mono-id', ev.stream));
      head.appendChild(createEl(doc, 'span', 'dm-mono-id', 'seq #' + ev.seq));
      if (ev.task_id) head.appendChild(createEl(doc, 'span', 'dm-mono-id', ev.task_id));
      head.appendChild(createEl(doc, 'span', 'dm-mono-id', formatRelTime(ev.ts)));
      body.appendChild(head);
      body.appendChild(createEl(doc, 'div', 'dm-event-summary', ev.summary || ev.kind));
      card.appendChild(body);
      card.addEventListener('click', () => openInspector('event', ev.kind || ev.event_id, ev));
      list.appendChild(card);
    }
    scroll.appendChild(list);
    workspaceNode.appendChild(scroll);
  }

  // =========================================================================
  // LENS 4: TOPOLOGY
  // =========================================================================
  function renderTopologyLens(workspaceNode) {
    const snap = state.snapshot;
    const scroll = createEl(doc, 'div', 'dm-scroll-view');

    const workspaces = snap.workspaces.slice(0, 8);
    const tasks = snap.tasks.slice(0, 10);
    const proofs = snap.proofs.slice(0, 8);
    const maxRows = Math.max(2, workspaces.length, tasks.length, proofs.length);
    const height = Math.max(480, 96 + maxRows * 74);
    const width = 1040;

    const wrap = createEl(doc, 'div', 'dm-canvas-wrap');
    const svg = createSvg(doc, 'svg', {
      class: 'dm-canvas-svg',
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'aria-label': 'Repository topology canvas',
    });

    const colX = { repo: 32, ws: 256, task: 520, proof: 796 };
    for (const h of [
      { x: colX.repo, lbl: 'REPOSITORY' },
      { x: colX.ws, lbl: `WORKSPACES (${snap.workspaces.length})` },
      { x: colX.task, lbl: `WORK DAG (${snap.tasks.length})` },
      { x: colX.proof, lbl: `PROOFS (${snap.proofs.length})` },
    ]) {
      svg.appendChild(createSvg(doc, 'text', { x: h.x, y: 32, class: 'dm-svg-sub' }, h.lbl));
    }

    const repoCenter = { x: colX.repo + 170, y: 112 };
    const wsPos = new Map();
    const taskPos = new Map();
    const proofPos = new Map();
    workspaces.forEach((w, i) => wsPos.set(w.id, { x: colX.ws, y: 64 + i * 74, w }));
    tasks.forEach((t, i) => taskPos.set(t.id, { x: colX.task, y: 64 + i * 74, t }));
    proofs.forEach((p, i) => proofPos.set(p.id, { x: colX.proof, y: 64 + i * 74, p }));

    const drawCurve = (x1, y1, x2, y2, active) => {
      const mx = (x1 + x2) / 2;
      svg.appendChild(createSvg(doc, 'path', {
        d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        class: active ? 'dm-topo-edge dm-topo-edge--active' : 'dm-topo-edge',
      }));
    };

    for (const { x, y, w } of wsPos.values()) {
      drawCurve(repoCenter.x, repoCenter.y, x, y + 26, w.status === 'active');
      if (w.task_id && taskPos.has(w.task_id)) {
        const tp = taskPos.get(w.task_id);
        drawCurve(x + 210, y + 26, tp.x, tp.y + 26, w.status === 'active');
      }
    }
    for (const { x, y, p } of proofPos.values()) {
      if (p.target_ref && taskPos.has(p.target_ref)) {
        const tp = taskPos.get(p.target_ref);
        drawCurve(tp.x + 220, tp.y + 26, x, y + 26, p.status === 'verified');
      }
    }

    const drawBox = (x, y, w, title, sub, onClick) => {
      const g = createSvg(doc, 'g', { class: 'dm-topo-node' });
      g.appendChild(createSvg(doc, 'rect', { x, y, width: w, height: 54, rx: 6 }));
      g.appendChild(createSvg(doc, 'text', { x: x + 12, y: y + 23, class: 'dm-svg-label' }, truncateText(title, 22)));
      g.appendChild(createSvg(doc, 'text', { x: x + 12, y: y + 41, class: 'dm-svg-sub' }, truncateText(sub, 25)));
      if (onClick) g.addEventListener('click', onClick);
      svg.appendChild(g);
    };

    drawBox(colX.repo, 84, 170, snap.source.repository, snap.source.branch || snap.source.mode, () => openInspector('source', snap.source.repository, snap.source));
    for (const { x, y, w } of wsPos.values()) {
      drawBox(x, y, 210, w.branch || w.id, `${w.owner || 'unassigned'} · ${w.status}`, () => openInspector('workspace', w.branch || w.id, w));
    }
    for (const { x, y, t } of taskPos.values()) {
      drawBox(x, y, 220, t.title || t.id, `${t.status} · ${t.verification_state || 'unverified'}`, () => openInspector('task', t.title || t.id, t));
    }
    for (const { x, y, p } of proofPos.values()) {
      drawBox(x, y, 210, p.summary || p.id, `${p.status} · ${p.assurance_class || p.kind}`, () => openInspector('proof', p.summary || p.id, p));
    }

    wrap.appendChild(svg);
    scroll.appendChild(wrap);
    workspaceNode.appendChild(scroll);
  }

  // =========================================================================
  // LENS 5: PROOFS
  // =========================================================================
  function renderProofsLens(workspaceNode) {
    const snap = state.snapshot;
    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const search = createEl(doc, 'input', 'dm-input');
    search.type = 'search';
    search.placeholder = 'Filter proofs…';
    search.value = state.search;
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    left.appendChild(search);

    for (const st of ['all', 'verified', 'approved', 'pending', 'stale', 'failed']) {
      const n = st === 'all' ? snap.proofs.length : snap.proofs.filter((p) => p.status === st).length;
      if (st === 'approved' && n === 0) continue;
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.proofFilter === st ? ' dm-pill-btn--active' : ''), `${st} (${n})`);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.proofFilter = st; renderWorkspaceOnly(); });
      left.appendChild(pill);
    }
    sub.appendChild(left);
    workspaceNode.appendChild(sub);

    const scroll = createEl(doc, 'div', 'dm-scroll-view');
    const proofs = snap.proofs.filter((p) => {
      if (state.proofFilter !== 'all' && p.status !== state.proofFilter) return false;
      return matchesSearch(p.id, p.summary, p.target_ref, p.candidate_sha, p.applicability, p.assurance_class, p.kind);
    });
    if (proofs.length === 0) {
      scroll.appendChild(renderEmpty('No verification proofs match filter', 'Decapod records claims, task_verification, approvals, and proof_events here.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const grid = createEl(doc, 'div', 'dm-card-grid');
    for (const p of proofs) {
      const card = createEl(doc, 'article', 'dm-info-card');
      const head = createEl(doc, 'div', 'dm-card-head');
      head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(p.status), p.status));
      if (p.applicability) {
        head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--neutral', String(p.applicability).replace(/_/g, ' ')));
      }
      head.appendChild(createEl(doc, 'span', 'dm-mono-id', p.assurance_class || p.kind));
      card.appendChild(head);
      card.appendChild(createEl(doc, 'div', 'dm-card-title', p.summary || p.id));
      const shaMeta = p.candidate_sha
        ? (' · candidate: ' + p.candidate_sha.slice(0, 8))
        : ' · candidate: unknown';
      card.appendChild(createEl(doc, 'div', 'dm-mono-id', `target: ${p.target_ref || '-'}${shaMeta}`));
      card.appendChild(createEl(doc, 'div', 'dm-mono-id', formatRelTime(p.recorded_at)));
      card.addEventListener('click', () => openInspector('proof', p.summary || p.id, p));
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    workspaceNode.appendChild(scroll);
  }

  // =========================================================================
  // LENS 6: CONTEXT (Knowledge Constellation + Institutional Ledger)
  // =========================================================================
  function renderContextLens(workspaceNode) {
    const snap = state.snapshot;
    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const search = createEl(doc, 'input', 'dm-input');
    search.type = 'search';
    search.placeholder = 'Filter context…';
    search.value = state.search;
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    left.appendChild(search);

    const kinds = ['all', 'commitment', 'decision', 'observation', 'obligation', 'knowledge', 'risk_zone'];
    for (const k of kinds) {
      const n = k === 'all' ? snap.knowledge.length : snap.knowledge.filter((item) => item.kind === k).length;
      if (k !== 'all' && n === 0) continue;
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.contextFilter === k ? ' dm-pill-btn--active' : ''), `${k} (${n})`);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.contextFilter = k; renderWorkspaceOnly(); });
      left.appendChild(pill);
    }
    sub.appendChild(left);

    const right = createEl(doc, 'div', 'dm-subbar-group');
    const gBtn = createEl(doc, 'button', 'dm-btn' + (state.contextGraphOpen ? ' dm-btn--active' : ''), 'Constellation');
    gBtn.type = 'button';
    gBtn.addEventListener('click', () => { state.contextGraphOpen = !state.contextGraphOpen; renderWorkspaceOnly(); });
    right.appendChild(gBtn);
    sub.appendChild(right);
    workspaceNode.appendChild(sub);

    const scroll = createEl(doc, 'div', 'dm-scroll-view');
    const items = snap.knowledge.filter((k) => {
      if (state.contextFilter !== 'all' && k.kind !== state.contextFilter) return false;
      return matchesSearch(k.id, k.title, k.content, k.kind, k.provenance);
    });

    if (state.contextGraphOpen && items.length > 0) {
      const nodes = items.slice(0, 18);
      const svgW = 920;
      const svgH = 260;
      const wrap = createEl(doc, 'div', 'dm-canvas-wrap');
      wrap.style.minHeight = '260px';
      wrap.style.marginBottom = '16px';
      const svg = createSvg(doc, 'svg', {
        class: 'dm-constellation-svg',
        viewBox: `0 0 ${svgW} ${svgH}`,
        role: 'img',
        'aria-label': 'Knowledge constellation',
      });
      const pos = new Map();
      const cols = Math.min(6, Math.max(3, Math.ceil(nodes.length / 3)));
      nodes.forEach((n, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        pos.set(n.id, { x: 88 + c * ((svgW - 176) / Math.max(1, cols - 1)), y: 54 + r * 78, n });
      });
      for (const rel of (snap.relations || [])) {
        const a = pos.get(rel.from_id);
        const b = pos.get(rel.to_id);
        if (a && b) {
          svg.appendChild(createSvg(doc, 'path', {
            d: `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 16} ${b.x} ${b.y}`,
            class: 'dm-ribbon-recorded',
          }));
        }
      }
      for (const { x, y, n } of pos.values()) {
        const g = createSvg(doc, 'g', { class: 'dm-evo-well' });
        g.appendChild(createSvg(doc, 'circle', {
          cx: x, cy: y, r: 9,
          fill: state.theme === 'light' ? '#ffffff' : '#111113',
          stroke: state.theme === 'light' ? '#09090b' : '#fafafa',
          'stroke-width': 1.8,
        }));
        g.appendChild(createSvg(doc, 'text', { x, y: y + 25, 'text-anchor': 'middle', class: 'dm-svg-sub' }, truncateText(n.title || n.id, 20)));
        g.addEventListener('click', () => openInspector(n.kind || 'knowledge', n.title || n.id, n));
        svg.appendChild(g);
      }
      wrap.appendChild(svg);
      scroll.appendChild(wrap);
    }

    if (items.length === 0) {
      scroll.appendChild(renderEmpty('No institutional knowledge records match filter', 'Decapod records commitments, decisions, observations, obligations, and risk zones here.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const grid = createEl(doc, 'div', 'dm-card-grid');
    for (const k of items) {
      const card = createEl(doc, 'article', 'dm-info-card');
      const head = createEl(doc, 'div', 'dm-card-head');
      head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(k.status || k.kind), k.kind || 'knowledge'));
      head.appendChild(createEl(doc, 'span', 'dm-mono-id', formatRelTime(k.updated_at)));
      card.appendChild(head);
      card.appendChild(createEl(doc, 'div', 'dm-card-title', k.title || k.id));
      if (k.content) card.appendChild(createEl(doc, 'div', 'dm-info-card-body', truncateText(k.content, 180)));
      card.addEventListener('click', () => openInspector(k.kind || 'knowledge', k.title || k.id, k));
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    workspaceNode.appendChild(scroll);
  }

  // =========================================================================
  // SUBORDINATE AGENTS DIAGNOSTIC DRAWER (Collapsed by Default!)
  // =========================================================================
  function renderAgentsDrawer() {
    if (!state.rosterOpen) return null;
    const snap = state.snapshot;

    const backdrop = createEl(doc, 'div', 'dm-drawer-backdrop');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        state.rosterOpen = false;
        render();
      }
    });

    const drawer = createEl(doc, 'aside', 'dm-drawer');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Agent presence diagnostic roster');
    drawer.setAttribute('data-drawer', 'agents');

    const head = createEl(doc, 'div', 'dm-drawer-head');
    head.appendChild(createEl(doc, 'span', 'dm-card-title', `Agent Presence (${snap.agents.length})`));
    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => { state.rosterOpen = false; render(); });
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    const body = createEl(doc, 'div', 'dm-drawer-body');

    // Compact repository empirical summary
    const kpi = createEl(doc, 'div', 'dm-kpi-row');
    kpi.style.marginBottom = '0';
    for (const m of [
      { lbl: 'Active Agents', val: String(snap.summary.active_agents || 0) },
      { lbl: 'Active Leases', val: String(snap.summary.tasks_active_leased || 0) },
      { lbl: 'Verified Done', val: String(snap.summary.tasks_verified_done || 0) },
      { lbl: 'Claimed-Only', val: String(snap.summary.tasks_claimed_done || 0) },
    ]) {
      const c = createEl(doc, 'div', 'dm-kpi-cell');
      c.appendChild(createEl(doc, 'div', 'dm-kpi-val', m.val));
      c.appendChild(createEl(doc, 'div', 'dm-kpi-lbl', m.lbl));
      kpi.appendChild(c);
    }
    body.appendChild(kpi);

    for (const grp of [
      { key: 'active', label: 'Observed Active', dot: 'emerald' },
      { key: 'idle', label: 'Idle', dot: 'amber' },
      { key: 'stale', label: 'Historical / Stale', dot: 'neutral' },
    ]) {
      const members = snap.agents.filter((a) => a.status === grp.key);
      if (members.length === 0) continue;
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `${grp.label} (${members.length})`));
      for (const a of members.slice(0, 40)) {
        const row = createEl(doc, 'div', 'dm-agent-row');
        const dot = createEl(doc, 'span', 'dm-status-dot dm-status-dot--' + grp.dot);
        dot.style.marginTop = '5px';
        row.appendChild(dot);
        const info = createEl(doc, 'div');
        info.style.minWidth = '0';
        info.style.flex = '1';
        info.appendChild(createEl(doc, 'div', 'dm-agent-name', a.agent_id));
        info.appendChild(createEl(doc, 'div', 'dm-agent-task', a.current_task_title || a.workspace_branch || 'observing repository'));
        row.appendChild(info);
        row.addEventListener('click', () => openInspector('agent', a.agent_id, a));
        body.appendChild(row);
      }
    }

    if (snap.agents.length === 0) {
      body.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No agents recorded in this repository snapshot.'));
    }

    drawer.appendChild(body);
    backdrop.appendChild(drawer);
    return backdrop;
  }

  // =========================================================================
  // LENS 0: SYSTEM MANIFOLD v3.0 (Spatially Continuous Architectural Assembly)
  // =========================================================================
  function shortenComponentLabel(id, maxChars) {
    const raw = String(id || '');
    if (raw.length <= maxChars) return raw;
    const parts = raw.split('/').filter(Boolean);
    if (parts.length >= 3) {
      const tail2 = parts.slice(-2).join('/');
      if (tail2.length <= maxChars) return tail2;
    }
    if (parts.length >= 2) {
      const tail1 = parts[parts.length - 1];
      if (tail1.length <= maxChars) return tail1;
    }
    return truncateText(raw, maxChars);
  }

  function componentParentPrefix(id, shortLabel) {
    const raw = String(id || '');
    if (raw === shortLabel) return '';
    const idx = raw.lastIndexOf(shortLabel);
    if (idx > 0) return raw.slice(0, idx).replace(/\/$/, '');
    return '';
  }

  function pickMilestoneRevisions(revs) {
    if (!Array.isArray(revs) || revs.length <= 2) return [];
    const scored = revs.map((r, idx) => {
      const churn = Number(r.insertions || 0) + Number(r.deletions || 0);
      const comps = Array.isArray(r.touched_components) ? r.touched_components.length : 0;
      const hasGov = r.governance_summary && (r.governance_summary.derived_intent || r.governance_summary.original_intent) ? 1 : 0;
      const hasSpecs = Array.isArray(r.specs_touched) && r.specs_touched.length > 0 ? 1 : 0;
      const score = comps * 140 + Math.min(2400, churn) + hasGov * 320 + hasSpecs * 180;
      return { r, idx, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const chosen = [];
    for (const item of scored) {
      if (item.idx === revs.length - 1) continue; // HEAD already has its own quick jump
      if (chosen.some((c) => Math.abs(c.idx - item.idx) < 3)) continue;
      chosen.push(item);
      if (chosen.length >= 3) break;
    }
    chosen.sort((a, b) => a.idx - b.idx);
    return chosen.map((c) => c.r);
  }

  async function refreshAssembly() {
    if (state.unmounted) return state.assemblyData;
    if (typeof options.fetchAssembly !== 'function') {
      state.assemblyLoading = false;
      renderWorkspaceOnly();
      return state.assemblyData;
    }
    if (state.assemblyAbortCtrl) {
      try { state.assemblyAbortCtrl.abort(); } catch (_) { /* ignore */ }
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.assemblyAbortCtrl = ctrl;
    state.assemblyLoading = true;
    state.assemblyError = null;
    renderWorkspaceOnly();
    try {
      const data = await options.fetchAssembly({
        repos: state.assemblyRepos,
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (state.unmounted) return state.assemblyData;
      state.assemblyData = data;
      state.assemblyLoading = false;
      state.assemblyError = null;
      renderWorkspaceOnly();
      return data;
    } catch (err) {
      if (state.unmounted || (err && err.name === 'AbortError')) return state.assemblyData;
      state.assemblyLoading = false;
      state.assemblyError = (err && err.message) ? String(err.message) : 'Assembly unavailable';
      renderWorkspaceOnly();
      return null;
    }
  }

  function setAssemblyMode(on) {
    if (state.unmounted) return;
    state.lens = 'manifold';
    state.manifoldAssemblyMode = Boolean(on);
    state.inspector = null;
    render();
    if (state.manifoldAssemblyMode && !state.assemblyData && typeof options.fetchAssembly === 'function') {
      refreshAssembly();
    }
  }

  function renderManifoldAssemblyView(workspaceNode) {
    const shell = createEl(doc, 'div', 'dm-assembly-shell');
    shell.setAttribute('data-assembly-view', 'true');

    const bar = createEl(doc, 'div', 'dm-assembly-bar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const backBtn = createEl(doc, 'button', 'dm-btn', '← Single-Repo Manifold');
    backBtn.type = 'button';
    backBtn.setAttribute('data-action', 'assembly-back');
    backBtn.addEventListener('click', () => setAssemblyMode(false));
    left.appendChild(backBtn);
    left.appendChild(createEl(doc, 'span', 'dm-card-title', 'Composed Multi-Repository System Assembly'));
    left.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'Independently Versioned · Not Globally Atomic'));
    bar.appendChild(left);

    const right = createEl(doc, 'div', 'dm-subbar-group');
    const asm = state.assemblyData;
    if (asm) {
      const members = Array.isArray(asm.observed_revision_set) ? asm.observed_revision_set : [];
      const authCount = members.filter((m) => m.status === 'authorized').length;
      const stubCount = members.filter((m) => m.status !== 'authorized').length;
      const contractCount = Array.isArray(asm.cross_repo_contracts) ? asm.cross_repo_contracts.length : 0;
      right.appendChild(createEl(doc, 'span', 'dm-mono-id', `${authCount} authorized repos${stubCount > 0 ? ' · ' + stubCount + ' external stubs' : ''} · ${contractCount} verified contracts`));
    }
    const refBtn = createEl(doc, 'button', 'dm-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', () => refreshAssembly());
    right.appendChild(refBtn);
    bar.appendChild(right);
    shell.appendChild(bar);

    const stage = createEl(doc, 'div', 'dm-assembly-stage');

    if (state.assemblyLoading && !asm) {
      stage.appendChild(renderEmpty('Composing Multi-Repository Architectural Assembly…', 'Inspecting each repository at its own accepted default-branch HEAD and verifying cross-repository lockfile, RPC, Edge, and projection contracts.'));
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }
    if (!asm || !Array.isArray(asm.observed_revision_set) || asm.observed_revision_set.length === 0) {
      stage.appendChild(renderEmpty('No repositories in assembly', state.assemblyError || 'Launch Darkmatter with --scan or --repos covering multiple Git repositories.'));
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }

    const members = asm.observed_revision_set;
    const contracts = Array.isArray(asm.cross_repo_contracts) ? asm.cross_repo_contracts : [];
    const memberByID = new Map(members.map((m) => [m.repo_id, m]));

    // Compute clean SVG viewBox around deterministic member coordinates
    let maxX = 860;
    let maxY = 440;
    for (const m of members) {
      if ((m.x || 0) + (m.w || 300) + 70 > maxX) maxX = (m.x || 0) + (m.w || 300) + 70;
      if ((m.y || 0) + (m.h || 148) + 60 > maxY) maxY = (m.y || 0) + (m.h || 148) + 60;
    }

    const svg = createSvg(doc, 'svg', {
      class: 'dm-assembly-svg',
      viewBox: `0 0 ${maxX} ${maxY}`,
      role: 'img',
      'aria-label': 'Composed multi-repository architectural assembly graph',
    });

    const defs = createSvg(doc, 'defs');
    const mk = createSvg(doc, 'marker', { id: 'dm-asm-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mk.appendChild(createSvg(doc, 'path', { d: 'M 1 2 L 9 5 L 1 8 z', fill: 'currentColor', class: 'dm-mk-fill-focus' }));
    defs.appendChild(mk);
    svg.appendChild(defs);

    // Draw verified cross-repo contract edges in 3 clean z-layers: paths -> repo cards -> pills
    const edgePathsLayer = createSvg(doc, 'g', { class: 'dm-asm-edges-layer' });
    const nodesLayer = createSvg(doc, 'g', { class: 'dm-asm-nodes-layer' });
    const edgeLabelsLayer = createSvg(doc, 'g', { class: 'dm-asm-labels-layer' });

    const pairTotals = new Map();
    for (const ed of contracts) {
      const pKey = [ed.from_repo, ed.to_repo].sort().join('|');
      pairTotals.set(pKey, (pairTotals.get(pKey) || 0) + 1);
    }

    const pairCount = new Map();
    for (const ed of contracts) {
      const fromM = memberByID.get(ed.from_repo);
      const toM = memberByID.get(ed.to_repo);
      if (!fromM || !toM) continue;
      const pKey = [ed.from_repo, ed.to_repo].sort().join('|');
      const ord = pairCount.get(pKey) || 0;
      pairCount.set(pKey, ord + 1);
      const totalForPair = pairTotals.get(pKey) || 1;

      const x1 = Number(fromM.centroid_x || (fromM.x + fromM.w / 2));
      const y1 = Number(fromM.centroid_y || (fromM.y + fromM.h / 2));
      const x2 = Number(toM.centroid_x || (toM.x + toM.w / 2));
      const y2 = Number(toM.centroid_y || (toM.y + toM.h / 2));
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const offset = totalForPair === 1
        ? 0
        : (ord % 2 === 0 ? 1 : -1) * (44 + Math.floor(ord / 2) * 34);
      const cx = mx + (-dy / len) * offset;
      const cy = my + (dx / len) * offset;

      let eCls = 'dm-asm-edge';
      if (!ed.target_authorized) eCls += ' dm-asm-edge--stub';
      else if (ed.version_drift) eCls += ' dm-asm-edge--drift';
      else if (ed.kind === 'rpc_contract' || ed.kind === 'edge_http_contract') eCls += ' dm-asm-edge--rpc';

      const gEdge = createSvg(doc, 'g', { 'data-assembly-edge': ed.id, 'data-contract-kind': ed.kind });
      const pathEl = createSvg(doc, 'path', {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        class: eCls,
        'marker-end': 'url(#dm-asm-arrow)',
      });
      pathEl.appendChild(createSvg(doc, 'title', {}, `${ed.from_repo} → ${ed.to_repo} [${ed.kind}]: ${ed.contract_name}`));
      gEdge.appendChild(pathEl);
      gEdge.addEventListener('click', () => openInspector('assembly_contract', `${ed.from_repo} → ${ed.to_repo} (${ed.kind})`, ed));
      edgePathsLayer.appendChild(gEdge);

      // Compact midpoint badge rendered above nodes so labels never clip behind cards
      const px = (x1 + 2 * cx + x2) / 4;
      const py = (y1 + 2 * cy + y2) / 4;
      const shortLbl = ed.kind === 'cargo_dependency'
        ? `${ed.contract_name} ${ed.resolved_version || ed.declared_constraint || ''}${ed.version_drift ? ' ≠ ' + ed.target_head_version : ''}`
        : truncateText(ed.kind.replace('_contract', '').toUpperCase() + ': ' + ed.contract_name, 24);
      const pillW = Math.min(204, Math.max(104, shortLbl.length * 6.5 + 16));
      const gLbl = createSvg(doc, 'g', { class: 'dm-asm-edge-label', 'data-assembly-edge-label': ed.id });
      gLbl.style.cursor = 'pointer';
      gLbl.appendChild(createSvg(doc, 'rect', {
        x: (px - pillW / 2).toFixed(1),
        y: (py - 11).toFixed(1),
        width: pillW.toFixed(1),
        height: 22,
        rx: 5,
        class: 'dm-asm-edge-pill',
      }));
      gLbl.appendChild(createSvg(doc, 'text', {
        x: px.toFixed(1),
        y: (py + 4).toFixed(1),
        'text-anchor': 'middle',
        class: 'dm-mf-comp-foot',
      }, shortLbl));
      gLbl.addEventListener('click', () => openInspector('assembly_contract', `${ed.from_repo} → ${ed.to_repo} (${ed.kind})`, ed));
      edgeLabelsLayer.appendChild(gLbl);
    }

    // Draw member repository nodes (authorized vs external_or_unauthorized stubs)
    for (const m of members) {
      const isStub = m.status !== 'authorized';
      const g = createSvg(doc, 'g', {
        class: 'dm-asm-node' + (isStub ? ' dm-asm-node--stub' : ''),
        'data-assembly-member': m.repo_id,
        'data-member-status': m.status,
      });
      g.appendChild(createSvg(doc, 'rect', {
        x: m.x, y: m.y, width: m.w, height: m.h, rx: 8, class: 'dm-asm-node-rect',
      }));
      g.appendChild(createSvg(doc, 'text', {
        x: m.x + 14, y: m.y + 26, class: 'dm-mf-comp-title',
      }, truncateText(m.repository || m.repo_id, 28)));

      if (isStub) {
        g.appendChild(createSvg(doc, 'text', {
          x: m.x + 14, y: m.y + 48, class: 'dm-mf-comp-badge dm-mf-badge-amber',
        }, 'EXTERNAL / UNAUTHORIZED BOUNDARY'));
        g.appendChild(createSvg(doc, 'text', {
          x: m.x + 14, y: m.y + 70, class: 'dm-mf-comp-meta',
        }, 'Internal topology & counts not exposed'));
        g.addEventListener('click', () => openInspector('external_boundary', m.repository || m.repo_id, m));
      } else {
        g.appendChild(createSvg(doc, 'text', {
          x: m.x + 14, y: m.y + 48, class: 'dm-mf-comp-badge dm-mf-badge-emerald',
        }, `${m.default_branch || 'main'} @ ${m.short_sha || ''}`));
        g.appendChild(createSvg(doc, 'text', {
          x: m.x + 14, y: m.y + 70, class: 'dm-mf-comp-meta',
        }, `${m.component_count || 0} comps · ${m.edge_count || 0} edges · ${m.primary_lang || ''}`));
        if (Array.isArray(m.key_subsystems) && m.key_subsystems.length > 0) {
          g.appendChild(createSvg(doc, 'text', {
            x: m.x + 14, y: m.y + 94, class: 'dm-mf-comp-foot',
          }, truncateText(m.key_subsystems.slice(0, 3).join(' · '), 38)));
        }
        g.appendChild(createSvg(doc, 'text', {
          x: m.x + 14, y: m.y + m.h - 14, class: 'dm-mf-comp-foot',
        }, 'Click to open repo System Manifold →'));
        g.addEventListener('click', () => {
          state.manifoldAssemblyMode = false;
          setRepository(m.repo_id);
        });
      }
      nodesLayer.appendChild(g);
    }

    svg.appendChild(edgePathsLayer);
    svg.appendChild(nodesLayer);
    svg.appendChild(edgeLabelsLayer);

    stage.appendChild(svg);

    // Explicit Non-Atomic Boundary Note + Cross-Repository Contract Cards
    const noteBar = createEl(doc, 'div', 'dm-epistemic-note', asm.snapshot_boundary_note || 'Independently versioned repositories: not a globally atomic cross-repository snapshot.');
    noteBar.style.maxWidth = '1380px';
    noteBar.style.width = '100%';
    noteBar.style.margin = '0 auto';
    stage.appendChild(noteBar);

    if (contracts.length > 0) {
      const grid = createEl(doc, 'section', 'dm-asm-contracts-grid');
      grid.setAttribute('aria-label', 'Verified cross-repository contracts');
      for (const ed of contracts) {
        const card = createEl(doc, 'article', 'dm-info-card');
        card.setAttribute('data-contract-id', ed.id || '');
        const head = createEl(doc, 'div', 'dm-card-head');
        head.appendChild(createEl(doc, 'span', 'dm-badge ' + (ed.version_drift ? 'dm-badge--amber' : (ed.target_authorized ? 'dm-badge--emerald' : 'dm-badge--neutral')), ed.kind));
        if (ed.version_drift) {
          head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', `Drift: ${ed.resolved_version} vs ${ed.target_head_version}`));
        } else if (!ed.target_authorized) {
          head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'External / Unauthorized'));
        }
        card.appendChild(head);
        card.appendChild(createEl(doc, 'div', 'dm-card-title', `${ed.from_repo} → ${ed.to_repo}: ${ed.contract_name}`));
        if (ed.declared_constraint || ed.resolved_version) {
          card.appendChild(createEl(doc, 'div', 'dm-mono-id', `Declared: ${ed.declared_constraint || 'none'} · Cargo.lock: ${ed.resolved_version || 'none'}${ed.target_head_version ? ' · Target HEAD: ' + ed.target_head_version : ''}`));
        }
        if (Array.isArray(ed.consumer_evidence) && ed.consumer_evidence.length > 0) {
          card.appendChild(createEl(doc, 'div', 'dm-mono-id', 'Consumer: ' + ed.consumer_evidence.slice(0, 2).join(', ')));
        }
        if (Array.isArray(ed.provider_evidence) && ed.provider_evidence.length > 0) {
          card.appendChild(createEl(doc, 'div', 'dm-mono-id', 'Provider: ' + ed.provider_evidence.slice(0, 2).join(', ')));
        }
        card.addEventListener('click', () => openInspector('assembly_contract', `${ed.from_repo} → ${ed.to_repo} (${ed.kind})`, ed));
        grid.appendChild(card);
      }
      stage.appendChild(grid);
    }

    shell.appendChild(stage);
    workspaceNode.appendChild(shell);
  }

  function renderManifoldNodeShape(g, kind, cx, cy, w, h, extraCls) {
    const hw = w / 2;
    const hh = h / 2;
    const cls = 'dm-mf-node-shape' + (extraCls ? ' ' + extraCls : '');
    const k = String(kind || 'component').toLowerCase();
    if (k === 'interface' || k === 'surface') {
      // Chamfered hexagon silhouette for entrypoints & interfaces
      const cut = 11;
      const pts = [
        `${cx - hw + cut},${cy - hh}`,
        `${cx + hw - cut},${cy - hh}`,
        `${cx + hw},${cy}`,
        `${cx + hw - cut},${cy + hh}`,
        `${cx - hw + cut},${cy + hh}`,
        `${cx - hw},${cy}`,
      ].join(' ');
      g.appendChild(createSvg(doc, 'polygon', { points: pts, class: cls }));
      return;
    }
    if (k === 'storage' || k === 'data') {
      // Subtle cylinder silhouette for persistent storage & state
      const ry = 5.5;
      const topY = cy - hh + ry;
      const botY = cy + hh - ry;
      const d = `M ${cx - hw} ${topY} A ${hw} ${ry} 0 0 1 ${cx + hw} ${topY} L ${cx + hw} ${botY} A ${hw} ${ry} 0 0 1 ${cx - hw} ${botY} Z`;
      g.appendChild(createSvg(doc, 'path', { d, class: cls }));
      g.appendChild(createSvg(doc, 'path', {
        d: `M ${cx - hw} ${topY} A ${hw} ${ry} 0 0 0 ${cx + hw} ${topY}`,
        class: 'dm-mf-node-cyl-cap',
      }));
      return;
    }
    if (k === 'governance') {
      // Crisp octagon silhouette for governance specs & policy boundaries
      const c = 8;
      const pts = [
        `${cx - hw + c},${cy - hh}`,
        `${cx + hw - c},${cy - hh}`,
        `${cx + hw},${cy - hh + c}`,
        `${cx + hw},${cy + hh - c}`,
        `${cx + hw - c},${cy + hh}`,
        `${cx - hw + c},${cy + hh}`,
        `${cx - hw},${cy + hh - c}`,
        `${cx - hw},${cy - hh + c}`,
      ].join(' ');
      g.appendChild(createSvg(doc, 'polygon', { points: pts, class: cls }));
      return;
    }
    if (k === 'contract') {
      // Shield / double-chamfered diamond-rect for schema & wire contracts
      const c = 12;
      const pts = [
        `${cx - hw + c},${cy - hh}`,
        `${cx + hw - c},${cy - hh}`,
        `${cx + hw},${cy - 4}`,
        `${cx + hw},${cy + 4}`,
        `${cx + hw - c},${cy + hh}`,
        `${cx - hw + c},${cy + hh}`,
        `${cx - hw},${cy + 4}`,
        `${cx - hw},${cy - 4}`,
      ].join(' ');
      g.appendChild(createSvg(doc, 'polygon', { points: pts, class: cls }));
      return;
    }
    if (k === 'verification') {
      // Double-bordered pill for tests, harnesses, and proof surfaces
      g.appendChild(createSvg(doc, 'rect', { x: cx - hw, y: cy - hh, width: w, height: h, rx: hh, class: cls }));
      g.appendChild(createSvg(doc, 'rect', { x: cx - hw + 3.5, y: cy - hh + 3.5, width: w - 7, height: h - 7, rx: hh - 3.5, class: 'dm-mf-node-inner-pill' }));
      return;
    }
    // Default crisp rounded rectangle for domain components
    g.appendChild(createSvg(doc, 'rect', { x: cx - hw, y: cy - hh, width: w, height: h, rx: 7, class: cls }));
  }

  function renderManifoldMatrixView(stage, mf, ctx) {
    const comps = mf.components.filter((c) => c.present_at_rev && (!ctx.layerSlice || c.layer === ctx.layerSlice) && (!ctx.searchQuery || ctx.searchMatches.has(c.id)));
    const order = (mf.spatial_graph && Array.isArray(mf.spatial_graph.matrix_order) && mf.spatial_graph.matrix_order.length > 0)
      ? mf.spatial_graph.matrix_order.filter((id) => comps.some((c) => c.id === id))
      : comps.map((c) => c.id);
    const orderedComps = order.map((id) => ctx.compByID.get(id)).filter(Boolean).slice(0, 44);

    const wrap = createEl(doc, 'div', 'dm-matrix-wrap');
    wrap.setAttribute('data-manifold-matrix', 'true');
    if (orderedComps.length === 0) {
      wrap.appendChild(renderEmpty('No components in matrix filter', 'Reset layer slice or search filter to inspect the Dependency Structure Matrix.'));
      stage.appendChild(wrap);
      return;
    }

    const edgeMap = new Map();
    for (const e of (mf.edges || [])) {
      const key = `${e.from}->${e.to}`;
      if (!edgeMap.has(key) || (e.evidence_count || 0) > (edgeMap.get(key).evidence_count || 0)) {
        edgeMap.set(key, e);
      }
    }

    const metaRow = createEl(doc, 'div', 'dm-matrix-caption');
    metaRow.appendChild(createEl(doc, 'span', '', `Dependency Structure Matrix · ${orderedComps.length} × ${orderedComps.length} (row consumes column)`));
    metaRow.appendChild(createEl(doc, 'span', 'dm-mono-id', 'Solid = import · Sky = contract · Muted = spec/schema · Rose outline = cycle'));
    wrap.appendChild(metaRow);

    const scroller = createEl(doc, 'div', 'dm-matrix-scroll');
    const table = createEl(doc, 'table', 'dm-dsm-table');
    const thead = createEl(doc, 'thead');
    const headRow = createEl(doc, 'tr');
    headRow.appendChild(createEl(doc, 'th', 'dm-dsm-corner', 'From \\ To'));
    orderedComps.forEach((c, idx) => {
      const th = createEl(doc, 'th', 'dm-dsm-col-hdr');
      th.title = `${c.id} (${c.layer})`;
      th.appendChild(createEl(doc, 'span', 'dm-dsm-col-lbl', `${idx + 1} ${shortenComponentLabel(c.label || c.id, 14)}`));
      th.addEventListener('click', () => openManifoldComponentInspector(c));
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = createEl(doc, 'tbody');
    orderedComps.forEach((rowC, rIdx) => {
      const tr = createEl(doc, 'tr');
      const rTh = createEl(doc, 'th', 'dm-dsm-row-hdr');
      rTh.title = `${rowC.id} (${rowC.layer})`;
      rTh.appendChild(createEl(doc, 'span', 'dm-mono-id', String(rIdx + 1).padStart(2, '0')));
      rTh.appendChild(createEl(doc, 'span', '', shortenComponentLabel(rowC.label || rowC.id, 22)));
      rTh.addEventListener('click', () => openManifoldComponentInspector(rowC));
      tr.appendChild(rTh);

      orderedComps.forEach((colC, cIdx) => {
        const td = createEl(doc, 'td', 'dm-dsm-cell' + (rIdx === cIdx ? ' dm-dsm-cell--diag' : ''));
        if (rIdx !== cIdx) {
          const ed = edgeMap.get(`${rowC.id}->${colC.id}`);
          if (ed) {
            const isCycle = Boolean(rowC.in_cycle && colC.in_cycle && cIdx > rIdx);
            const dot = createEl(doc, 'button', 'dm-dsm-mark dm-dsm-mark--' + (ed.kind || 'import') + (isCycle ? ' dm-dsm-mark--cycle' : ''), String(ed.evidence_count || 1));
            dot.type = 'button';
            dot.setAttribute('data-matrix-edge', `${ed.from}->${ed.to}`);
            dot.title = `${ed.from} -> ${ed.to} (${ed.kind || 'import'}, ${ed.evidence_count || 1} refs)${isCycle ? ' [cycle]' : ''}`;
            dot.addEventListener('click', () => openManifoldEdgeInspector(ed));
            td.appendChild(dot);
          }
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    scroller.appendChild(table);
    wrap.appendChild(scroller);
    stage.appendChild(wrap);
  }

  function renderManifoldTerritoryView(stage, mf, ctx) {
    const metric = state.territoryMetric === 'file_count' ? 'file_count' : 'approx_lines';
    const wrap = createEl(doc, 'div', 'dm-territory-wrap');
    wrap.setAttribute('data-manifold-territory', 'true');

    const hdr = createEl(doc, 'div', 'dm-matrix-caption');
    hdr.appendChild(createEl(doc, 'span', '', `Architectural Territory · Area proportional to ${metric === 'approx_lines' ? 'approx_lines' : 'file_count'}`));
    const toggle = createEl(doc, 'div', 'dm-hud-pill');
    for (const m of [{ id: 'approx_lines', lbl: 'Lines' }, { id: 'file_count', lbl: 'Files' }]) {
      const b = createEl(doc, 'button', 'dm-hud-btn' + (metric === m.id ? ' dm-hud-btn--active' : ''), m.lbl);
      b.type = 'button';
      b.setAttribute('data-territory-metric', m.id);
      b.addEventListener('click', () => { state.territoryMetric = m.id; renderWorkspaceOnly(); });
      toggle.appendChild(b);
    }
    hdr.appendChild(toggle);
    wrap.appendChild(hdr);

    const groups = createEl(doc, 'div', 'dm-territory-groups');
    for (const st of STRATA_META) {
      if (ctx.layerSlice && ctx.layerSlice !== st.id) continue;
      const items = mf.components
        .filter((c) => c.present_at_rev && c.layer === st.id && (!ctx.searchQuery || ctx.searchMatches.has(c.id)))
        .sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));
      if (items.length === 0) continue;
      const layerTotal = Math.max(1, items.reduce((acc, c) => acc + Math.max(1, Number(c[metric] || 0)), 0));
      const sec = createEl(doc, 'section', 'dm-territory-layer');
      sec.setAttribute('data-territory-layer', st.id);
      const lh = createEl(doc, 'div', 'dm-territory-layer-head');
      lh.appendChild(createEl(doc, 'span', 'dm-panel-heading', `${st.num} ${st.label}`));
      lh.appendChild(createEl(doc, 'span', 'dm-mono-id', `${items.length} units · ${formatCountShort(layerTotal)} ${metric === 'approx_lines' ? 'L' : 'f'}`));
      sec.appendChild(lh);

      const tiles = createEl(doc, 'div', 'dm-territory-tiles');
      for (const c of items) {
        const val = Math.max(1, Number(c[metric] || 0));
        const share = Math.max(12, Math.min(100, (val / layerTotal) * 100));
        const isEpi = ctx.observedByComp.has(c.id);
        const tile = createEl(doc, 'button', 'dm-territory-tile' + (isEpi ? ' dm-territory-tile--epicenter' : '') + (c.in_cycle ? ' dm-territory-tile--cycle' : ''));
        tile.type = 'button';
        tile.style.flexGrow = String(Math.max(1, Math.round(share)));
        tile.style.flexBasis = `${Math.max(120, Math.round(share * 3.4))}px`;
        tile.setAttribute('data-component-id', c.id);
        tile.appendChild(createEl(doc, 'span', 'dm-territory-title', shortenComponentLabel(c.label || c.id, 24)));
        tile.appendChild(createEl(doc, 'span', 'dm-mono-id', metric === 'approx_lines' ? `${formatCountShort(c.approx_lines || 0)}L` : `${c.file_count || 0}f`));
        tile.addEventListener('click', () => openManifoldComponentInspector(c));
        tiles.appendChild(tile);
      }
      sec.appendChild(tiles);
      groups.appendChild(sec);
    }
    wrap.appendChild(groups);
    stage.appendChild(wrap);
  }

  function renderManifoldLineageView(stage, mf, ctx) {
    const revs = Array.isArray(mf.revisions) ? mf.revisions : [];
    const wrap = createEl(doc, 'div', 'dm-lineage-wrap');
    wrap.setAttribute('data-manifold-lineage', 'true');

    const hdr = createEl(doc, 'div', 'dm-matrix-caption');
    hdr.appendChild(createEl(doc, 'span', '', `Architectural Lineage Stream · ${revs.length} accepted revisions`));
    hdr.appendChild(createEl(doc, 'span', 'dm-mono-id', 'Click any revision to inspect its accepted architecture'));
    wrap.appendChild(hdr);

    const activeComps = mf.components
      .filter((c) => (!ctx.layerSlice || c.layer === ctx.layerSlice) && (!ctx.searchQuery || ctx.searchMatches.has(c.id)))
      .slice()
      .sort((a, b) => (b.transform_count || 0) - (a.transform_count || 0))
      .slice(0, 28);

    const list = createEl(doc, 'div', 'dm-lineage-rows');
    for (const c of activeComps) {
      const row = createEl(doc, 'div', 'dm-lineage-row');
      const lbl = createEl(doc, 'button', 'dm-lineage-comp', shortenComponentLabel(c.label || c.id, 26));
      lbl.type = 'button';
      lbl.title = c.id;
      lbl.addEventListener('click', () => openManifoldComponentInspector(c));
      row.appendChild(lbl);

      const track = createEl(doc, 'div', 'dm-lineage-track');
      const stepRevs = revs.slice(-32);
      for (const r of stepRevs) {
        const touched = Array.isArray(r.touched_components) && r.touched_components.includes(c.id);
        const isBirth = c.birth_rev === r.sha;
        const isSel = r.sha === mf.selected_rev;
        const pip = createEl(
          doc,
          'button',
          'dm-lineage-pip' + (isBirth ? ' dm-lineage-pip--birth' : (touched ? ' dm-lineage-pip--touch' : '')) + (isSel ? ' dm-lineage-pip--selected' : ''),
          isBirth ? '+' : (touched ? '•' : ''),
        );
        pip.type = 'button';
        pip.setAttribute('data-lineage-rev', r.sha);
        pip.title = `${r.short_sha} · ${r.subject || ''}${touched ? ' (touched ' + c.id + ')' : ''}`;
        pip.addEventListener('click', () => {
          state.manifoldView = 'network';
          setManifoldRev(r.sha);
        });
        track.appendChild(pip);
      }
      row.appendChild(track);
      row.appendChild(createEl(doc, 'span', 'dm-mono-id dm-lineage-count', `${c.transform_count || 0}Δ`));
      list.appendChild(row);
    }
    wrap.appendChild(list);
    stage.appendChild(wrap);
  }

  function renderManifoldNetworkSVG(mf, ctx, camHooks) {
    // Build spatial coordinate lookup: prefer backend spatial_graph coords, fallback cleanly if absent
    const posById = new Map();
    const hasSpatial = mf.components.some((c) => Number(c.graph_x || 0) > 0 || Number(c.graph_y || 0) > 0);
    if (hasSpatial) {
      for (const c of mf.components) {
        posById.set(c.id, { x: Number(c.graph_x || 120), y: Number(c.graph_y || 120) });
      }
    } else {
      const layerIdx = { surface: 0, interface: 1, domain: 2, data: 3, governance: 4, verification: 5 };
      const colCounts = [0, 0, 0, 0, 0, 0];
      for (const c of mf.components) {
        const col = layerIdx[c.layer] ?? 2;
        const row = colCounts[col]++;
        posById.set(c.id, { x: 120 + col * 240, y: 100 + row * 92 });
      }
    }

    const nodeW = 148;
    const nodeH = 40;

    // Emerging workspace lookup (for Emerging perspective only!)
    const emergingWSByComp = new Map();
    const conflictComps = new Set();
    if (state.manifoldPerspective === 'emerging' && mf.emerging) {
      for (const ws of (mf.emerging.workspaces || [])) {
        for (const cid of (ws.touched_components || [])) {
          if (!emergingWSByComp.has(cid)) emergingWSByComp.set(cid, []);
          emergingWSByComp.get(cid).push(ws);
        }
      }
      for (const cf of (mf.emerging.conflicts || [])) {
        conflictComps.add(cf.component_id);
      }
    }

    // Proposed overlay lookup (for Proposed perspective only!)
    const proposedByComp = new Map();
    if (state.manifoldPerspective === 'proposed' && mf.proposed && Array.isArray(mf.proposed.items)) {
      for (const item of mf.proposed.items) {
        if (item.component_id && ctx.compByID.has(item.component_id)) {
          if (!proposedByComp.has(item.component_id)) proposedByComp.set(item.component_id, []);
          proposedByComp.get(item.component_id).push(item);
        }
      }
    }

    // Compute clean viewBox tightly framing all nodes + cluster hulls with generous margins for floating corners
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of posById.values()) {
      if (p.x - nodeW / 2 < minX) minX = p.x - nodeW / 2;
      if (p.y - nodeH / 2 < minY) minY = p.y - nodeH / 2;
      if (p.x + nodeW / 2 > maxX) maxX = p.x + nodeW / 2;
      if (p.y + nodeH / 2 > maxY) maxY = p.y + nodeH / 2;
    }
    if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 1200; maxY = 640; }
    const padX = 76;
    const padTop = 136;
    const padBottom = 88;
    const vbX = Math.round(minX - padX);
    const vbY = Math.round(minY - padTop);
    const vbW = Math.max(920, Math.round((maxX - minX) + padX * 2));
    const vbH = Math.max(540, Math.round((maxY - minY) + padTop + padBottom));

    const svg = createSvg(doc, 'svg', {
      class: 'dm-manifold-svg dm-manifold-svg--network',
      viewBox: `${vbX} ${vbY} ${vbW} ${vbH}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': `System Manifold spatial network graph for ${mf.repository}`,
    });

    const defs = createSvg(doc, 'defs');
    const makeMarker = (id, className) => {
      const m = createSvg(doc, 'marker', {
        id, viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: '5.5', markerHeight: '5.5', orient: 'auto-start-reverse',
      });
      m.appendChild(createSvg(doc, 'path', { d: 'M 1 2 L 9 5 L 1 8 z', class: className }));
      defs.appendChild(m);
    };
    makeMarker('dm-mk-recorded', 'dm-mk-fill-recorded');
    makeMarker('dm-mk-focus', 'dm-mk-fill-focus');
    makeMarker('dm-mk-potential', 'dm-mk-fill-potential');
    makeMarker('dm-mk-empirical', 'dm-mk-fill-empirical');
    makeMarker('dm-mk-cycle', 'dm-mk-fill-cycle');
    svg.appendChild(defs);

    const viewport = createSvg(doc, 'g', {
      class: 'dm-manifold-viewport',
      transform: `translate(${state.manifoldCamPanX.toFixed(1)}, ${state.manifoldCamPanY.toFixed(1)}) scale(${state.manifoldCamZoom.toFixed(3)})`,
    });
    svg.appendChild(viewport);
    camHooks.bind(viewport, vbW, vbH);

    // 1. Quiet Translucent Cluster Hulls (computed tightly from member positions so they never clip a node!)
    const clusters = (mf.spatial_graph && Array.isArray(mf.spatial_graph.clusters)) ? mf.spatial_graph.clusters : [];
    const hullLayer = createSvg(doc, 'g', { class: 'dm-mf-hulls-layer' });
    for (const cl of clusters) {
      const members = (cl.components || []).filter((id) => posById.has(id));
      if (members.length === 0) continue;
      let hx1 = Infinity; let hy1 = Infinity; let hx2 = -Infinity; let hy2 = -Infinity;
      for (const id of members) {
        const p = posById.get(id);
        if (p.x - nodeW / 2 < hx1) hx1 = p.x - nodeW / 2;
        if (p.y - nodeH / 2 < hy1) hy1 = p.y - nodeH / 2;
        if (p.x + nodeW / 2 > hx2) hx2 = p.x + nodeW / 2;
        if (p.y + nodeH / 2 > hy2) hy2 = p.y + nodeH / 2;
      }
      const isIsoHull = cl.id === 'isolated';
      const hg = createSvg(doc, 'g', { class: 'dm-mf-hull' + (isIsoHull ? ' dm-mf-hull--isolated' : ''), 'data-cluster-id': cl.id });
      hg.appendChild(createSvg(doc, 'rect', {
        x: Math.round(hx1 - 18),
        y: Math.round(hy1 - 28),
        width: Math.round((hx2 - hx1) + 36),
        height: Math.round((hy2 - hy1) + 46),
        rx: 12,
        class: 'dm-mf-hull-rect',
      }));
      hg.appendChild(createSvg(doc, 'text', {
        x: Math.round(hx1 - 6),
        y: Math.round(hy1 - 11),
        class: 'dm-mf-hull-label',
      }, cl.label || cl.id));
      hullLayer.appendChild(hg);
    }
    viewport.appendChild(hullLayer);

    // Helper: route crisp perimeter-anchored directional bezier curve between node centers
    function routeSpatialEdge(p1, p2) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const hw = nodeW / 2;
      const hh = nodeH / 2;
      if (Math.abs(dx) < 36) {
        // Same column vertical arc bowing gently to the right so it clears sibling nodes
        const goingDown = dy >= 0;
        const sx = p1.x + hw * 0.45;
        const sy = p1.y + (goingDown ? hh : -hh);
        const ex = p2.x + hw * 0.45;
        const ey = p2.y + (goingDown ? -hh - 3 : hh + 3);
        const bow = Math.min(54, 24 + Math.abs(dy) * 0.14);
        return `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${(sx + bow).toFixed(1)} ${sy.toFixed(1)}, ${(ex + bow).toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      }
      const goingRight = dx > 0;
      const sx = p1.x + (goingRight ? hw : -hw);
      const sy = p1.y;
      const ex = p2.x + (goingRight ? -hw - 3 : hw + 3);
      const ey = p2.y;
      const ctrlSpan = Math.max(36, Math.min(130, Math.abs(ex - sx) * 0.44));
      const c1x = sx + (goingRight ? ctrlSpan : -ctrlSpan);
      const c2x = ex + (goingRight ? -ctrlSpan : ctrlSpan);
      return `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${sy.toFixed(1)}, ${c2x.toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }

    // 2. Recorded Relationships + Potential & Empirical Layers (visible by default, crisp, clickable!)
    const edgesLayer = createSvg(doc, 'g', { class: 'dm-mf-edges-layer' });
    const allEdges = (Array.isArray(mf.edges) ? mf.edges : []).filter((e) => posById.has(e.from) && posById.has(e.to));
    const focusTarget = ctx.isolatedId || state.manifoldSelectedComponent || '';
    const visibleEdges = allEdges
      .slice()
      .sort((a, b) => (b.evidence_count || 0) - (a.evidence_count || 0))
      .slice(0, state.manifoldShowAllEdges ? 240 : 120);

    for (const e of visibleEdges) {
      const p1 = posById.get(e.from);
      const p2 = posById.get(e.to);
      const fromC = ctx.compByID.get(e.from);
      const toC = ctx.compByID.get(e.to);
      const isDirectFocus = focusTarget && (e.from === focusTarget || e.to === focusTarget);
      const isCycleEdge = Boolean(fromC && toC && fromC.in_cycle && toC.in_cycle && p2.x <= p1.x);
      const isDimmed = (Boolean(ctx.isolatedId) && !isDirectFocus)
        || (Boolean(ctx.layerSlice) && fromC && toC && fromC.layer !== ctx.layerSlice && toC.layer !== ctx.layerSlice);
      const cls = [
        'dm-mf-edge',
        'dm-mf-edge--recorded',
        'dm-mf-edge--kind-' + (e.kind || 'import'),
        isCycleEdge ? 'dm-mf-edge--cycle' : '',
        isDirectFocus ? 'dm-mf-edge--focused' : '',
        isDimmed ? 'dm-mf-edge--dimmed' : '',
      ].filter(Boolean).join(' ');
      const marker = isCycleEdge ? 'url(#dm-mk-cycle)' : (isDirectFocus ? 'url(#dm-mk-focus)' : 'url(#dm-mk-recorded)');
      const p = createSvg(doc, 'path', {
        d: routeSpatialEdge(p1, p2),
        class: cls,
        'data-edge-layer': 'recorded',
        'data-edge-kind': e.kind || 'import',
        'data-edge-id': e.id || `${e.from}->${e.to}`,
        'marker-end': marker,
      });
      p.appendChild(createSvg(doc, 'title', {}, `${e.from} -> ${e.to} · ${e.kind || 'import'} (${e.evidence_count || 1} refs)${isCycleEdge ? ' · cycle' : ''}`));
      p.addEventListener('click', (ev) => {
        if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        openManifoldEdgeInspector(e);
      });
      edgesLayer.appendChild(p);
    }

    // Layer 3 Potential Ramifications (amber dashed)
    if (state.manifoldShowPotential && Array.isArray(ctx.collision.potential_ramifications)) {
      const drawnPot = new Set();
      for (const pr of ctx.collision.potential_ramifications) {
        const pathArr = Array.isArray(pr.path) ? pr.path : [];
        for (let i = 0; i < pathArr.length - 1; i++) {
          const a = pathArr[i]; const b = pathArr[i + 1];
          const k = `${a}->${b}`;
          if (drawnPot.has(k) || !posById.has(a) || !posById.has(b)) continue;
          drawnPot.add(k);
          const isDimmed = Boolean(ctx.isolatedId) && !ctx.relatedSet.has(a) && !ctx.relatedSet.has(b);
          const p = createSvg(doc, 'path', {
            d: routeSpatialEdge(posById.get(a), posById.get(b)),
            class: 'dm-mf-edge dm-mf-edge--potential' + (isDimmed ? ' dm-mf-edge--dimmed' : ''),
            'data-edge-layer': 'potential',
            'marker-end': 'url(#dm-mk-potential)',
          });
          p.appendChild(createSvg(doc, 'title', {}, `Potential propagation (depth ${pr.depth || 1}): ${a} -> ${b}`));
          edgesLayer.appendChild(p);
        }
      }
    }

    // Layer 4 Empirically Witnessed Consequences (emerald solid)
    if (Array.isArray(ctx.collision.empirically_established_consequences)) {
      const drawnEmp = new Set();
      for (const ec of ctx.collision.empirically_established_consequences) {
        const k = `${ec.epicenter_id}->${ec.component_id}`;
        if (drawnEmp.has(k) || !posById.has(ec.epicenter_id) || !posById.has(ec.component_id)) continue;
        drawnEmp.add(k);
        const isDimmed = Boolean(ctx.isolatedId) && !ctx.relatedSet.has(ec.epicenter_id) && !ctx.relatedSet.has(ec.component_id);
        const p = createSvg(doc, 'path', {
          d: routeSpatialEdge(posById.get(ec.epicenter_id), posById.get(ec.component_id)),
          class: 'dm-mf-edge dm-mf-edge--empirical' + (isDimmed ? ' dm-mf-edge--dimmed' : ''),
          'data-edge-layer': 'empirical',
          'marker-end': 'url(#dm-mk-empirical)',
        });
        p.appendChild(createSvg(doc, 'title', {}, `Witnessed (${ec.witness_kind}): ${ec.epicenter_id} -> ${ec.component_id}`));
        p.addEventListener('click', (ev) => {
          if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
          openManifoldCollisionInspector();
        });
        edgesLayer.appendChild(p);
      }
    }
    viewport.appendChild(edgesLayer);

    // 3. Geometric Component Nodes (distinct silhouettes by node_kind, 1 clean label + 1 subtle dot!)
    const nodesLayer = createSvg(doc, 'g', { class: 'dm-mf-comps-layer' });
    for (const c of mf.components) {
      const pos = posById.get(c.id);
      if (!pos) continue;
      const oc = ctx.observedByComp.get(c.id) || null;
      const pr = ctx.potentialByComp.get(c.id) || null;
      const empList = ctx.empiricalByComp.get(c.id) || [];
      const isSelected = state.manifoldSelectedComponent === c.id;
      const isIsoTarget = ctx.isolatedId === c.id;
      const isDimmed = (Boolean(ctx.isolatedId) && !ctx.relatedSet.has(c.id))
        || (Boolean(ctx.layerSlice) && c.layer !== ctx.layerSlice)
        || (Boolean(ctx.searchQuery) && !ctx.searchMatches.has(c.id));
      const isGhost = !c.present_at_rev || c.status_at_rev === 'removed' || ctx.compareRemoved.has(c.id);
      const emWs = emergingWSByComp.get(c.id) || [];
      const isConflict = conflictComps.has(c.id);
      const propItems = proposedByComp.get(c.id) || [];

      let stateClass = 'dm-mf-comp--unchanged';
      if (ctx.compare) {
        if (ctx.compareAdded.has(c.id)) stateClass = 'dm-mf-comp--born';
        else if (ctx.compareRemoved.has(c.id)) stateClass = 'dm-mf-comp--removed';
        else if (ctx.compareReshaped.has(c.id)) stateClass = 'dm-mf-comp--reshaped';
        else stateClass = 'dm-mf-comp--bedrock';
      } else if (oc || c.status_at_rev === 'epicenter' || c.status_at_rev === 'added') {
        stateClass = 'dm-mf-comp--epicenter';
      } else if (empList.length > 0 || c.status_at_rev === 'downstream_empirical') {
        stateClass = 'dm-mf-comp--empirical';
      } else if (pr || c.status_at_rev === 'downstream_potential') {
        stateClass = 'dm-mf-comp--potential';
      } else if (isGhost) {
        stateClass = 'dm-mf-comp--ghost';
      }

      const gCls = [
        'dm-mf-node',
        stateClass,
        isSelected ? 'dm-mf-comp--selected' : '',
        isIsoTarget ? 'dm-mf-comp--isolated' : '',
        isDimmed ? 'dm-mf-comp--dimmed' : '',
        c.in_cycle ? 'dm-mf-node--cycle' : '',
      ].filter(Boolean).join(' ');

      const g = createSvg(doc, 'g', {
        class: gCls,
        'data-component-id': c.id,
        'data-component-layer': c.layer,
        'data-node-kind': c.node_kind || 'component',
        'data-component-status': ctx.compare
          ? (ctx.compareAdded.has(c.id) ? 'born' : ctx.compareRemoved.has(c.id) ? 'removed' : ctx.compareReshaped.has(c.id) ? 'reshaped' : 'bedrock')
          : (c.status_at_rev || 'unchanged'),
        role: 'button',
        tabindex: '0',
        'aria-label': `${c.id} (${c.node_kind || c.layer})`,
      });

      // Emerging workspace halo or multi-workspace conflict ring (strictly in Emerging perspective!)
      if (emWs.length > 0) {
        g.appendChild(createSvg(doc, 'rect', {
          x: pos.x - nodeW / 2 - 5,
          y: pos.y - nodeH / 2 - 5,
          width: nodeW + 10,
          height: nodeH + 10,
          rx: 11,
          class: isConflict ? 'dm-mf-halo dm-mf-halo--conflict' : 'dm-mf-halo dm-mf-halo--emerging',
        }));
      } else if (propItems.length > 0) {
        g.appendChild(createSvg(doc, 'rect', {
          x: pos.x - nodeW / 2 - 5,
          y: pos.y - nodeH / 2 - 5,
          width: nodeW + 10,
          height: nodeH + 10,
          rx: 11,
          class: 'dm-mf-halo dm-mf-halo--proposed',
        }));
      }

      renderManifoldNodeShape(g, c.node_kind || c.layer, pos.x, pos.y, nodeW, nodeH, '');

      // Single crisp short label (zero micro-badge clutter!)
      const shortLbl = shortenComponentLabel(c.label || c.id, 17);
      g.appendChild(createSvg(doc, 'text', {
        x: pos.x,
        y: pos.y + 4,
        'text-anchor': 'middle',
        class: 'dm-mf-node-label',
      }, shortLbl));

      // Subtle semantic indicator dot ONLY when notable (suppress bulk-commit epicenter dot spam)
      const isBulkCommit = ctx.observedByComp.size > Math.max(4, Math.floor(mf.components.length * 0.45));
      let dotTone = '';
      if (isConflict || ctx.compareRemoved.has(c.id)) dotTone = 'rose';
      else if (empList.length > 0 || ctx.compareAdded.has(c.id)) dotTone = 'emerald';
      else if (c.in_cycle) dotTone = 'rose';
      else if (emWs.length > 0) dotTone = 'sky';
      else if (pr || propItems.length > 0) dotTone = 'amber';
      else if (oc && !isBulkCommit) dotTone = 'ink';

      if (dotTone) {
        g.appendChild(createSvg(doc, 'circle', {
          cx: pos.x + nodeW / 2 - 11,
          cy: pos.y - nodeH / 2 + 10,
          r: 3.2,
          class: 'dm-mf-node-dot dm-mf-node-dot--' + dotTone,
        }));
      }

      const tipParts = [
        `${c.id} (${c.node_kind || c.layer})`,
        `${c.file_count || 0} files · ${formatCountShort(c.approx_lines || 0)}L · ${c.in_degree || 0} in / ${c.out_degree || 0} out`,
      ];
      if (c.in_cycle) tipParts.push('participates in dependency cycle');
      if (emWs.length > 0) tipParts.push(`emerging in ${emWs.length} workspace(s)`);
      if (propItems.length > 0) tipParts.push(`${propItems.length} proposed obligations`);
      g.appendChild(createSvg(doc, 'title', {}, tipParts.join(' · ')));

      g.addEventListener('click', (ev) => {
        if (camHooks.wasDragged()) return;
        if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        openManifoldComponentInspector(c);
      });
      g.addEventListener('dblclick', (ev) => {
        if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        setManifoldIsolate(c.id);
      });
      nodesLayer.appendChild(g);
    }
    viewport.appendChild(nodesLayer);
    return svg;
  }

  function renderManifoldLens(workspaceNode) {
    if (state.manifoldAssemblyMode) {
      renderManifoldAssemblyView(workspaceNode);
      return;
    }
    if (!state.manifoldAvailable && !state.manifoldData) {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      const box = createEl(doc, 'section', 'dm-seat-required');
      box.appendChild(createEl(doc, 'span', 'dm-badge', 'READ-ONLY STRUCTURAL PROJECTION'));
      box.appendChild(createEl(doc, 'div', 'dm-empty-title', 'System Manifold requires a structural Git projection'));
      box.appendChild(createEl(doc, 'div', 'dm-info-card-body', state.manifoldError || 'Run Darkmatter against a local repository or connect a Cloud structural projection to explore architectural strata, temporal evolution, and 4-layer causal ramifications.'));
      const btn = createEl(doc, 'button', 'dm-btn dm-btn--active', 'Open Evolution Canvas');
      btn.type = 'button';
      btn.addEventListener('click', () => { state.lens = 'evolution'; render(); });
      box.appendChild(btn);
      scroll.appendChild(box);
      workspaceNode.appendChild(scroll);
      return;
    }

    if (state.manifoldLoading && !state.manifoldData) {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      scroll.appendChild(renderEmpty('Building System Manifold…', 'Indexing accepted canonical Git history, static recorded relationships, and spatially continuous strata.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const mf = state.manifoldData;
    if (!mf || !Array.isArray(mf.components) || mf.components.length === 0) {
      const scroll = createEl(doc, 'div', 'dm-scroll-view');
      scroll.appendChild(renderEmpty('No architectural components observed', state.manifoldError || 'Select a repository with accepted commits on its default branch.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const revs = Array.isArray(mf.revisions) ? mf.revisions : [];
    const activeRevIdx = Math.max(0, revs.findIndex((r) => r.sha === mf.selected_rev));
    const activeRev = revs[activeRevIdx] || revs[revs.length - 1] || null;
    const prevRev = activeRevIdx > 0 ? revs[activeRevIdx - 1] : null;
    const isAtHead = revs.length > 0 && activeRevIdx === revs.length - 1;
    // Governance attribution honesty: only show governance summary when strictly authored on this exact commit!
    const activeGov = activeRev && activeRev.governance_summary && (!activeRev.governance_summary.source_commit || activeRev.governance_summary.source_commit === activeRev.sha)
      ? activeRev.governance_summary
      : null;
    const collision = mf.collision || {
      observed_changes: [],
      relocations: [],
      edges_added: [],
      edges_removed: [],
      recorded_relationships: [],
      potential_ramifications: [],
      empirically_established_consequences: [],
    };
    const compare = state.manifoldCompareMode && mf.compare ? mf.compare : null;

    const observedByComp = new Map();
    for (const oc of (collision.observed_changes || [])) {
      observedByComp.set(oc.component_id, oc);
    }
    const potentialByComp = new Map();
    for (const pr of (collision.potential_ramifications || [])) {
      potentialByComp.set(pr.component_id, pr);
    }
    const empiricalByComp = new Map();
    for (const ec of (collision.empirically_established_consequences || [])) {
      if (!empiricalByComp.has(ec.component_id)) empiricalByComp.set(ec.component_id, []);
      empiricalByComp.get(ec.component_id).push(ec);
    }

    const compareAdded = new Set(compare ? (compare.added_components || []) : []);
    const compareReshaped = new Set(compare ? (compare.reshaped_components || []) : []);
    const compareRemoved = new Set(compare ? (compare.removed_components || []) : []);
    const compareBedrock = new Set(compare ? (compare.unchanged_bedrock_components || []) : []);

    const compByID = new Map();
    for (const c of mf.components) compByID.set(c.id, c);

    // Abstraction-layer slice & search-to-focus filter
    const layerSlice = state.manifoldLayerSlice || '';
    const searchQuery = String(state.manifoldSearch || '').trim().toLowerCase();
    const searchMatches = new Set();
    if (searchQuery) {
      for (const c of mf.components) {
        const hay = `${c.id} ${c.label || ''} ${c.layer || ''} ${c.language || ''} ${(c.spec_citations || []).join(' ')} ${(c.top_files || []).join(' ')}`.toLowerCase();
        if (hay.includes(searchQuery)) searchMatches.add(c.id);
      }
    }

    // Compute Solo/X-Ray isolation neighborhood if active
    const isolatedId = state.manifoldIsolated && compByID.has(state.manifoldIsolated) ? state.manifoldIsolated : '';
    const relatedSet = new Set();
    const upstreamSet = new Set();
    const downstreamSet = new Set();
    if (isolatedId) {
      relatedSet.add(isolatedId);
      for (const e of (mf.edges || [])) {
        if (e.from === isolatedId) {
          relatedSet.add(e.to);
          upstreamSet.add(e.to);
        }
        if (e.to === isolatedId) {
          relatedSet.add(e.from);
          downstreamSet.add(e.from);
        }
      }
      for (const pr of (collision.potential_ramifications || [])) {
        if (pr.component_id === isolatedId || (Array.isArray(pr.path) && pr.path.includes(isolatedId))) {
          relatedSet.add(pr.component_id);
          for (const p of (pr.path || [])) relatedSet.add(p);
        }
      }
      for (const ec of (collision.empirically_established_consequences || [])) {
        if (ec.epicenter_id === isolatedId || ec.component_id === isolatedId) {
          relatedSet.add(ec.epicenter_id);
          relatedSet.add(ec.component_id);
        }
      }
    }

    // Focused Change Trajectory across accepted revisions for selected/isolated component
    const trajectoryCompId = isolatedId || state.manifoldSelectedComponent || '';
    const compTrajectoryRevs = trajectoryCompId
      ? revs.filter((r) => Array.isArray(r.touched_components) && r.touched_components.includes(trajectoryCompId))
      : [];

    const hasActiveContext = Boolean(isolatedId || layerSlice || searchQuery || state.manifoldCompareMode || state.manifoldCamZoom !== 1 || state.manifoldCamPanX !== 0 || state.manifoldCamPanY !== 0);

    const shell = createEl(doc, 'div', 'dm-manifold-shell' + (state.inspector && (state.inspector.kind === 'manifold_component' || state.inspector.kind === 'manifold_collision' || state.inspector.kind === 'manifold_edge') ? ' dm-manifold-shell--inspected' : ''));
    shell.setAttribute('data-manifold-view', 'true');
    shell.setAttribute('data-manifold-rep', state.manifoldView);
    shell.setAttribute('data-manifold-perspective', state.manifoldPerspective);
    if (isolatedId) shell.setAttribute('data-manifold-isolated', isolatedId);
    if (layerSlice) shell.setAttribute('data-manifold-layer-slice', layerSlice);
    if (compare) shell.setAttribute('data-manifold-compare', 'true');

    // Full-bleed edge-to-edge spatial stage (ZERO stacked bars above or below!)
    const stage = createEl(doc, 'div', 'dm-manifold-stage');
    const presentLayers = new Set(mf.components.map((c) => c.layer));
    const emergingCount = mf.emerging && Array.isArray(mf.emerging.workspaces) ? mf.emerging.workspaces.length : 0;
    const proposedCount = mf.proposed && Array.isArray(mf.proposed.items) ? mf.proposed.items.length : 0;
    const signals = Array.isArray(mf.signals) ? mf.signals : [];

    // ---------------------------------------------------------------------
    // Floating Top Row: Representation Switcher (left) + Temporal Perspectives & Tools (right)
    // Flex-wrap guarantees ZERO collision when Inspector/Amnion is open or viewport narrows!
    // ---------------------------------------------------------------------
    const floatTop = createEl(doc, 'div', 'dm-mf-float-top');
    const floatTL = createEl(doc, 'div', 'dm-mf-float-tl');
    const repPill = createEl(doc, 'div', 'dm-hud-pill');
    repPill.setAttribute('role', 'tablist');
    repPill.setAttribute('aria-label', 'Spatial representation');
    for (const rep of [
      { id: 'network', lbl: 'Network' },
      { id: 'matrix', lbl: 'Matrix' },
      { id: 'territory', lbl: 'Territory' },
      { id: 'lineage', lbl: 'Lineage' },
      { id: 'strata', lbl: 'Strata' },
    ]) {
      const btn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldView === rep.id ? ' dm-hud-btn--active' : ''), rep.lbl);
      btn.type = 'button';
      btn.setAttribute('data-manifold-view-btn', rep.id);
      btn.setAttribute('aria-selected', String(state.manifoldView === rep.id));
      btn.addEventListener('click', () => {
        state.manifoldView = rep.id;
        renderWorkspaceOnly();
      });
      repPill.appendChild(btn);
    }
    floatTL.appendChild(repPill);

    const filterPill = createEl(doc, 'div', 'dm-hud-pill');
    const filterActive = Boolean(layerSlice || searchQuery || state.manifoldFilterOpen);
    const filterBtn = createEl(doc, 'button', 'dm-hud-btn' + (filterActive ? ' dm-hud-btn--active' : ''), layerSlice ? `Filter · ${formatFieldLabel(layerSlice)}` : 'Filter');
    filterBtn.type = 'button';
    filterBtn.setAttribute('data-action', 'manifold-filter-toggle');
    filterBtn.setAttribute('aria-expanded', String(state.manifoldFilterOpen));
    filterBtn.addEventListener('click', () => {
      state.manifoldFilterOpen = !state.manifoldFilterOpen;
      state.manifoldSignalsOpen = false;
      state.manifoldTimelineOpen = false;
      renderWorkspaceOnly();
    });
    filterPill.appendChild(filterBtn);
    if (hasActiveContext) {
      const resetBtn = createEl(doc, 'button', 'dm-hud-btn', 'Reset');
      resetBtn.type = 'button';
      resetBtn.setAttribute('data-action', 'manifold-reset-context');
      resetBtn.addEventListener('click', () => {
        state.manifoldIsolated = '';
        state.manifoldLayerSlice = '';
        state.manifoldSearch = '';
        state.manifoldDirectoryOpen = false;
        state.manifoldFilterOpen = false;
        state.manifoldCompareMode = false;
        state.manifoldCompareRev = '';
        resetManifoldCamera();
        refreshManifold({ silent: true });
      });
      filterPill.appendChild(resetBtn);
    }
    floatTL.appendChild(filterPill);
    floatTop.appendChild(floatTL);

    // ---------------------------------------------------------------------
    // Floating Top-Right: Temporal Perspective Switcher + Subtle Tool Icons
    // ---------------------------------------------------------------------
    const floatTR = createEl(doc, 'div', 'dm-mf-float-tr');
    const perspPill = createEl(doc, 'div', 'dm-hud-pill');
    perspPill.setAttribute('role', 'tablist');
    perspPill.setAttribute('aria-label', 'Temporal perspective');
    for (const p of [
      { id: 'accepted', lbl: 'Accepted', n: 0 },
      { id: 'emerging', lbl: emergingCount > 0 ? `Emerging · ${emergingCount}` : 'Emerging', n: emergingCount },
      { id: 'proposed', lbl: proposedCount > 0 ? `Proposed · ${proposedCount}` : 'Proposed', n: proposedCount },
    ]) {
      const btn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldPerspective === p.id ? ' dm-hud-btn--active' : ''), p.lbl);
      btn.type = 'button';
      btn.setAttribute('data-perspective-btn', p.id);
      btn.setAttribute('aria-selected', String(state.manifoldPerspective === p.id));
      btn.addEventListener('click', () => {
        state.manifoldPerspective = p.id;
        renderWorkspaceOnly();
      });
      perspPill.appendChild(btn);
    }
    floatTR.appendChild(perspPill);

    const toolPill = createEl(doc, 'div', 'dm-hud-pill');
    const isoBtn = createEl(doc, 'button', 'dm-hud-btn' + (isolatedId ? ' dm-hud-btn--active' : ''), isolatedId ? 'Solo' : 'Solo');
    isoBtn.type = 'button';
    isoBtn.setAttribute('data-action', 'manifold-isolate-toggle');
    isoBtn.title = 'Solo / X-Ray isolate selected component (I key or double-click)';
    isoBtn.addEventListener('click', () => {
      const target = isolatedId || state.manifoldSelectedComponent || (collision.observed_changes && collision.observed_changes[0] && collision.observed_changes[0].component_id) || mf.components[0].id;
      setManifoldIsolate(target);
    });
    toolPill.appendChild(isoBtn);

    const cmpBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldCompareMode ? ' dm-hud-btn--active' : ''), 'Compare');
    cmpBtn.type = 'button';
    cmpBtn.setAttribute('data-action', 'manifold-compare-toggle');
    cmpBtn.title = 'Compare baseline revision R1 vs target revision R2 in place (C key)';
    cmpBtn.addEventListener('click', () => toggleManifoldCompare());
    toolPill.appendChild(cmpBtn);

    const colBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.inspector && state.inspector.kind === 'manifold_collision' ? ' dm-hud-btn--active' : ''), 'Collision');
    colBtn.type = 'button';
    colBtn.setAttribute('data-action', 'manifold-open-collision');
    colBtn.title = 'Open 4-layer epistemic collision inspector';
    colBtn.addEventListener('click', () => openManifoldCollisionInspector());
    toolPill.appendChild(colBtn);

    if (typeof options.fetchAssembly === 'function' || state.assemblyData) {
      const asmBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldAssemblyMode ? ' dm-hud-btn--active' : ''), 'Assembly');
      asmBtn.type = 'button';
      asmBtn.setAttribute('data-action', 'manifold-assembly');
      asmBtn.title = 'Zoom out to composed multi-repository architectural assembly';
      asmBtn.addEventListener('click', () => setAssemblyMode(true));
      toolPill.appendChild(asmBtn);
    }
    floatTR.appendChild(toolPill);
    floatTop.appendChild(floatTR);
    stage.appendChild(floatTop);

    // ---------------------------------------------------------------------
    // Floating Top-Center Context Notice (ONLY when Emerging / Proposed / Solo / Compare active!)
    // ---------------------------------------------------------------------
    if (state.manifoldPerspective === 'emerging' || state.manifoldPerspective === 'proposed' || isolatedId || compare) {
      const floatTC = createEl(doc, 'div', 'dm-mf-float-tc');
      if (state.manifoldPerspective === 'emerging') {
        const confCount = mf.emerging && Array.isArray(mf.emerging.conflicts) ? mf.emerging.conflicts.length : 0;
        const note = createEl(doc, 'div', 'dm-mf-context-pill dm-mf-context-pill--sky');
        note.setAttribute('data-perspective-banner', 'emerging');
        note.appendChild(createEl(doc, 'span', '', `Emerging · ${emergingCount} active governed ${emergingCount === 1 ? 'workspace' : 'workspaces'}${confCount > 0 ? ` · ${confCount} component conflict${confCount === 1 ? '' : 's'}` : ''} (unmerged)`));
        floatTC.appendChild(note);
      } else if (state.manifoldPerspective === 'proposed') {
        const note = createEl(doc, 'div', 'dm-mf-context-pill dm-mf-context-pill--amber');
        note.setAttribute('data-perspective-banner', 'proposed');
        note.appendChild(createEl(doc, 'span', '', `Proposed · ${proposedCount} open obligations & plans (unimplemented intent)`));
        floatTC.appendChild(note);
      }
      if (isolatedId) {
        const isoChip = createEl(doc, 'div', 'dm-mf-context-pill');
        isoChip.appendChild(createEl(doc, 'span', 'dm-mono-id', `Solo: ${shortenComponentLabel(isolatedId, 28)} · ${upstreamSet.size} up · ${downstreamSet.size} down`));
        const exitIso = createEl(doc, 'button', 'dm-hud-btn', '×');
        exitIso.type = 'button';
        exitIso.setAttribute('data-action', 'manifold-exit-isolate');
        exitIso.addEventListener('click', () => setManifoldIsolate(''));
        isoChip.appendChild(exitIso);
        floatTC.appendChild(isoChip);
      }
      if (compare) {
        const cmpChip = createEl(doc, 'div', 'dm-mf-context-pill');
        cmpChip.appendChild(createEl(doc, 'span', 'dm-mono-id', `${(compare.from_rev || '').slice(0, 7)} → ${(compare.to_rev || '').slice(0, 7)} · +${(compare.added_components || []).length} born · ${(compare.reshaped_components || []).length} reshaped · -${(compare.removed_components || []).length} removed`));
        const exitCmp = createEl(doc, 'button', 'dm-hud-btn', '×');
        exitCmp.type = 'button';
        exitCmp.setAttribute('data-action', 'manifold-exit-compare');
        exitCmp.addEventListener('click', () => toggleManifoldCompare());
        cmpChip.appendChild(exitCmp);
        floatTC.appendChild(cmpChip);
      }
      stage.appendChild(floatTC);
    }

    // ---------------------------------------------------------------------
    // Sleek Floating Popover: Filter, Layer Slices & Directory (collapsed by default!)
    // ---------------------------------------------------------------------
    if (state.manifoldFilterOpen) {
      const pop = createEl(doc, 'div', 'dm-mf-popover dm-mf-popover--tl');
      pop.setAttribute('data-manifold-filter-popover', 'true');

      const searchInput = createEl(doc, 'input', 'dm-input dm-manifold-search');
      searchInput.type = 'search';
      searchInput.placeholder = 'Filter components or contracts…';
      searchInput.value = state.manifoldSearch;
      searchInput.setAttribute('aria-label', 'Search and focus architectural component');
      searchInput.addEventListener('input', (ev) => {
        state.manifoldSearch = ev.target.value;
        renderWorkspaceOnly();
      });
      searchInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && searchMatches.size > 0) {
          const comp = compByID.get(Array.from(searchMatches)[0]);
          if (comp) {
            state.manifoldFilterOpen = false;
            state.manifoldSelectedComponent = comp.id;
            state.manifoldIsolated = comp.id;
            openManifoldComponentInspector(comp);
          }
        }
      });
      pop.appendChild(searchInput);

      const sliceWrap = createEl(doc, 'div', 'dm-mf-popover-chips');
      const allBtn = createEl(doc, 'button', 'dm-pill-btn' + (!layerSlice ? ' dm-pill-btn--active' : ''), `All (${mf.components.filter((c) => c.present_at_rev).length})`);
      allBtn.type = 'button';
      allBtn.setAttribute('data-layer-slice', 'all');
      allBtn.addEventListener('click', () => { state.manifoldLayerSlice = ''; renderWorkspaceOnly(); });
      sliceWrap.appendChild(allBtn);
      for (const st of STRATA_META) {
        if (!presentLayers.has(st.id)) continue;
        const count = mf.components.filter((c) => c.layer === st.id && c.present_at_rev).length;
        const sBtn = createEl(doc, 'button', 'dm-pill-btn' + (layerSlice === st.id ? ' dm-pill-btn--active' : ''), `${formatFieldLabel(st.id)} (${count})`);
        sBtn.type = 'button';
        sBtn.setAttribute('data-layer-slice', st.id);
        sBtn.addEventListener('click', () => {
          state.manifoldLayerSlice = state.manifoldLayerSlice === st.id ? '' : st.id;
          renderWorkspaceOnly();
        });
        sliceWrap.appendChild(sBtn);
      }
      pop.appendChild(sliceWrap);

      const popFooter = createEl(doc, 'div', 'dm-mf-popover-actions');
      const dirBtn = createEl(doc, 'button', 'dm-btn' + (state.manifoldDirectoryOpen ? ' dm-btn--active' : ''), `Directory (${mf.components.length})`);
      dirBtn.type = 'button';
      dirBtn.setAttribute('data-action', 'manifold-directory-toggle');
      dirBtn.addEventListener('click', () => {
        state.manifoldDirectoryOpen = !state.manifoldDirectoryOpen;
        state.manifoldFilterOpen = false;
        renderWorkspaceOnly();
      });
      popFooter.appendChild(dirBtn);

      const edgesBtn = createEl(doc, 'button', 'dm-btn' + (state.manifoldShowAllEdges ? ' dm-btn--active' : ''), state.manifoldShowAllEdges ? 'All Links' : 'Focused Links');
      edgesBtn.type = 'button';
      edgesBtn.setAttribute('data-action', 'manifold-edges-toggle');
      edgesBtn.addEventListener('click', () => {
        state.manifoldShowAllEdges = !state.manifoldShowAllEdges;
        renderWorkspaceOnly();
      });
      popFooter.appendChild(edgesBtn);
      pop.appendChild(popFooter);

      stage.appendChild(pop);
    }

    // Architectural Directory Overlay (when explicitly opened)
    if (state.manifoldDirectoryOpen) {
      const dirPanel = createEl(doc, 'div', 'dm-manifold-directory');
      dirPanel.setAttribute('data-manifold-directory', 'true');
      const dirHead = createEl(doc, 'div', 'dm-drawer-head');
      dirHead.appendChild(createEl(doc, 'span', 'dm-panel-heading', `Directory (${mf.components.length})`));
      const closeDir = createEl(doc, 'button', 'dm-btn dm-btn--icon', '✕');
      closeDir.type = 'button';
      closeDir.addEventListener('click', () => { state.manifoldDirectoryOpen = false; renderWorkspaceOnly(); });
      dirHead.appendChild(closeDir);
      dirPanel.appendChild(dirHead);

      const dirList = createEl(doc, 'div', 'dm-manifold-directory-list');
      for (const st of STRATA_META) {
        const items = mf.components.filter((c) => c.layer === st.id && (!searchQuery || searchMatches.has(c.id)));
        if (items.length === 0) continue;
        dirList.appendChild(createEl(doc, 'div', 'dm-panel-heading', `${st.num} ${st.label} (${items.length})`));
        for (const c of items) {
          const row = createEl(doc, 'button', 'dm-manifold-dir-item' + (state.manifoldSelectedComponent === c.id ? ' dm-manifold-dir-item--active' : ''));
          row.type = 'button';
          row.appendChild(createEl(doc, 'span', 'dm-mono-id', c.id));
          row.appendChild(createEl(doc, 'span', 'dm-mono-id', `${c.file_count}f`));
          row.addEventListener('click', () => {
            state.manifoldDirectoryOpen = false;
            state.manifoldSelectedComponent = c.id;
            openManifoldComponentInspector(c);
          });
          dirList.appendChild(row);
        }
      }
      dirPanel.appendChild(dirList);
      stage.appendChild(dirPanel);
    }

    // ---------------------------------------------------------------------
    // Floating Bottom Row: Structural Summary & Signals (left) + Revision & Camera (right)
    // ---------------------------------------------------------------------
    const floatBottom = createEl(doc, 'div', 'dm-mf-float-bottom');
    const floatBL = createEl(doc, 'div', 'dm-mf-float-bl');
    const presentCount = mf.components.filter((c) => c.present_at_rev).length;
    const edgeCount = Array.isArray(mf.edges) ? mf.edges.length : 0;
    const cov = mf.extraction_coverage || null;
    const covNote = cov && cov.edge_status && cov.edge_status !== 'recorded'
      ? (cov.disclosure || `0 recorded links (${cov.edge_status})`)
      : `${edgeCount} ${edgeCount === 1 ? 'link' : 'links'}`;
    const summaryPill = createEl(doc, 'div', 'dm-mf-caption-pill');
    summaryPill.setAttribute('data-extraction-status', (cov && cov.edge_status) || (edgeCount > 0 ? 'recorded' : 'none_recorded'));
    summaryPill.appendChild(createEl(doc, 'span', '', `${presentCount} components · ${covNote}`));
    const winInfo = mf.window || { observed_revisions: revs.length, total_revisions: revs.length };
    if (winInfo.bounded) {
      const obsFmt = Number(winInfo.observed_revisions || revs.length).toLocaleString();
      const totFmt = Number(winInfo.total_revisions || revs.length).toLocaleString();
      summaryPill.appendChild(createEl(doc, 'span', 'dm-mf-caption-sep', '·'));
      summaryPill.appendChild(createEl(doc, 'span', 'dm-mf-caption-muted', `Observed ${obsFmt} of ${totFmt} accepted commits (bounded sample)`));
    }
    floatBL.appendChild(summaryPill);

    if (signals.length > 0) {
      const hasHigh = signals.some((s) => s.severity === 'high');
      const sigBtn = createEl(doc, 'button', 'dm-mf-signal-btn' + (hasHigh ? ' dm-mf-signal-btn--high' : '') + (state.manifoldSignalsOpen ? ' dm-mf-signal-btn--open' : ''), `${signals.length} ${signals.length === 1 ? 'signal' : 'signals'}`);
      sigBtn.type = 'button';
      sigBtn.setAttribute('data-action', 'manifold-signals-toggle');
      sigBtn.addEventListener('click', () => {
        state.manifoldSignalsOpen = !state.manifoldSignalsOpen;
        state.manifoldFilterOpen = false;
        state.manifoldTimelineOpen = false;
        renderWorkspaceOnly();
      });
      floatBL.appendChild(sigBtn);
    }
    floatBottom.appendChild(floatBL);

    // Floating Signals Popover (measured, attributable engineering phenomena only!)
    if (state.manifoldSignalsOpen && signals.length > 0) {
      const sigPop = createEl(doc, 'div', 'dm-mf-popover dm-mf-popover--bl');
      sigPop.setAttribute('data-manifold-signals-popover', 'true');
      const sh = createEl(doc, 'div', 'dm-card-head');
      sh.appendChild(createEl(doc, 'span', 'dm-panel-heading', `Measured Engineering Signals (${signals.length})`));
      const closeSig = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '✕');
      closeSig.type = 'button';
      closeSig.addEventListener('click', () => { state.manifoldSignalsOpen = false; renderWorkspaceOnly(); });
      sh.appendChild(closeSig);
      sigPop.appendChild(sh);
      for (const s of signals.slice(0, 12)) {
        const item = createEl(doc, 'button', 'dm-record-item dm-mf-signal-item');
        item.type = 'button';
        item.setAttribute('data-signal-kind', s.kind || '');
        const head = createEl(doc, 'div', 'dm-event-head');
        head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + (s.severity === 'high' ? 'rose' : (s.severity === 'medium' ? 'amber' : 'neutral')), String(s.kind || 'signal').replace(/_/g, ' ')));
        item.appendChild(head);
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', s.title));
        if (s.explanation) item.appendChild(createEl(doc, 'div', 'dm-agent-task', truncateText(s.explanation, 120)));
        item.addEventListener('click', () => {
          state.manifoldSignalsOpen = false;
          const firstCompId = Array.isArray(s.component_ids) && s.component_ids[0];
          const comp = firstCompId ? compByID.get(firstCompId) : null;
          if (comp) {
            state.manifoldSelectedComponent = comp.id;
            openManifoldComponentInspector(comp);
          } else {
            openInspector('signal', s.title, s);
          }
        });
        sigPop.appendChild(item);
      }
      stage.appendChild(sigPop);
    }

    // ---------------------------------------------------------------------
    // Floating Bottom-Right: Compact Revision Pill (opens Scrubber Popover) + Camera Controls
    // ---------------------------------------------------------------------
    const floatBR = createEl(doc, 'div', 'dm-mf-float-br');
    if (activeRev) {
      const revPill = createEl(doc, 'button', 'dm-mf-rev-float' + (state.manifoldTimelineOpen ? ' dm-mf-rev-float--open' : ''));
      revPill.type = 'button';
      revPill.setAttribute('data-action', 'manifold-timeline-toggle');
      revPill.title = `${activeRev.short_sha}: ${activeRev.subject || ''} (click to scrub revisions)`;
      revPill.appendChild(createEl(doc, 'span', 'dm-mono-id', isAtHead ? 'HEAD' : `Rev ${activeRevIdx + 1}/${revs.length}`));
      revPill.appendChild(createEl(doc, 'span', 'dm-mf-caption-sep', '·'));
      revPill.appendChild(createEl(doc, 'span', 'dm-mono-id', activeRev.short_sha || activeRev.sha.slice(0, 7)));
      revPill.addEventListener('click', () => {
        state.manifoldTimelineOpen = !state.manifoldTimelineOpen;
        state.manifoldFilterOpen = false;
        state.manifoldSignalsOpen = false;
        renderWorkspaceOnly();
      });
      floatBR.appendChild(revPill);
    }

    const showCam = state.manifoldView === 'network' || state.manifoldView === 'strata';
    const camPill = createEl(doc, 'div', 'dm-hud-pill');
    const zoomOutBtn = createEl(doc, 'button', 'dm-hud-btn', '−');
    zoomOutBtn.type = 'button';
    zoomOutBtn.setAttribute('aria-label', 'Zoom out manifold');
    const zoomReadout = createEl(doc, 'span', 'dm-zoom-readout', Math.round(state.manifoldCamZoom * 100) + '%');
    const zoomInBtn = createEl(doc, 'button', 'dm-hud-btn', '+');
    zoomInBtn.type = 'button';
    zoomInBtn.setAttribute('aria-label', 'Zoom in manifold');
    const fitBtn = createEl(doc, 'button', 'dm-hud-btn', 'Fit');
    fitBtn.type = 'button';
    fitBtn.setAttribute('aria-label', 'Fit manifold to viewport');
    if (showCam) {
      camPill.appendChild(zoomOutBtn);
      camPill.appendChild(zoomReadout);
      camPill.appendChild(zoomInBtn);
      camPill.appendChild(fitBtn);
      floatBR.appendChild(camPill);
    }
    floatBottom.appendChild(floatBR);
    stage.appendChild(floatBottom);

    // Floating Revision Scrubber Popover (replaces permanent 48px bottom bar!)
    if (state.manifoldTimelineOpen && revs.length > 0) {
      const tlPop = createEl(doc, 'div', 'dm-mf-popover dm-mf-popover--br');
      tlPop.setAttribute('data-manifold-timeline-popover', 'true');
      if (activeRev) {
        tlPop.appendChild(createEl(doc, 'div', 'dm-agent-name', truncateText((activeRev.pr_number ? `#${activeRev.pr_number} · ` : '') + (activeRev.subject || activeRev.short_sha), 60)));
        tlPop.appendChild(createEl(doc, 'div', 'dm-agent-task', `${activeRev.short_sha} · ${activeRev.author || ''} · +${activeRev.insertions || 0} / -${activeRev.deletions || 0}`));
      }
      const scrubRow = createEl(doc, 'div', 'dm-mf-popover-actions');
      const prevBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '←');
      prevBtn.type = 'button';
      prevBtn.disabled = activeRevIdx <= 0;
      prevBtn.addEventListener('click', () => { if (activeRevIdx > 0) setManifoldRev(revs[activeRevIdx - 1].sha); });
      scrubRow.appendChild(prevBtn);

      const slider = createEl(doc, 'input', 'dm-scrubber-range dm-manifold-scrubber');
      slider.type = 'range';
      slider.min = '0';
      slider.max = String(Math.max(0, revs.length - 1));
      slider.value = String(activeRevIdx);
      slider.setAttribute('aria-label', 'Scrub accepted HEAD revisions');
      slider.addEventListener('change', (ev) => {
        const idx = Math.max(0, Math.min(revs.length - 1, Number(ev.target.value) || 0));
        if (revs[idx]) setManifoldRev(revs[idx].sha);
      });
      scrubRow.appendChild(slider);

      const nextBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '→');
      nextBtn.type = 'button';
      nextBtn.disabled = activeRevIdx >= revs.length - 1;
      nextBtn.addEventListener('click', () => { if (activeRevIdx < revs.length - 1) setManifoldRev(revs[activeRevIdx + 1].sha); });
      scrubRow.appendChild(nextBtn);

      const headBtn = createEl(doc, 'button', 'dm-btn' + (isAtHead ? ' dm-btn--active' : ''), 'HEAD');
      headBtn.type = 'button';
      headBtn.addEventListener('click', () => { if (revs.length > 0) setManifoldRev(revs[revs.length - 1].sha); });
      scrubRow.appendChild(headBtn);
      tlPop.appendChild(scrubRow);

      if (state.manifoldCompareMode && revs.length >= 2) {
        const cmpSelect = createEl(doc, 'select', 'dm-manifold-cmp-select');
        cmpSelect.setAttribute('aria-label', 'Select compare baseline revision');
        for (const r of revs) {
          const opt = createEl(doc, 'option', '', `R1: ${r.short_sha} · ${truncateText(r.subject, 30)}`);
          opt.value = r.sha;
          if (r.sha === state.manifoldCompareRev) opt.selected = true;
          cmpSelect.appendChild(opt);
        }
        cmpSelect.addEventListener('change', (ev) => {
          state.manifoldCompareRev = ev.target.value;
          refreshManifold({ silent: true });
        });
        tlPop.appendChild(cmpSelect);
      }

      if (winInfo.next_cursor) {
        const olderBtn = createEl(doc, 'button', 'dm-btn', 'Load older commits');
        olderBtn.type = 'button';
        olderBtn.setAttribute('data-action', 'manifold-load-older');
        olderBtn.addEventListener('click', () => {
          state.manifoldCursor = winInfo.next_cursor;
          state.manifoldRev = '';
          refreshManifold();
        });
        tlPop.appendChild(olderBtn);
      }
      stage.appendChild(tlPop);
    }

    // Shared context object passed to all 5 representations
    const mfCtx = {
      revs,
      activeRevIdx,
      activeRev,
      collision,
      compare,
      observedByComp,
      potentialByComp,
      empiricalByComp,
      compareAdded,
      compareReshaped,
      compareRemoved,
      compareBedrock,
      compByID,
      layerSlice,
      searchQuery,
      searchMatches,
      isolatedId,
      relatedSet,
      upstreamSet,
      downstreamSet,
    };

    // Camera binding helper shared cleanly by Network & Strata SVGs
    let boundViewport = null;
    let boundVbW = 1200;
    let boundVbH = 720;
    let dragMoved = false;
    const applyManifoldTransform = () => {
      if (boundViewport) {
        boundViewport.setAttribute('transform', `translate(${state.manifoldCamPanX.toFixed(1)}, ${state.manifoldCamPanY.toFixed(1)}) scale(${state.manifoldCamZoom.toFixed(3)})`);
      }
      zoomReadout.textContent = Math.round(state.manifoldCamZoom * 100) + '%';
    };
    const camHooks = {
      bind(vp, vbW, vbH) {
        boundViewport = vp;
        boundVbW = vbW;
        boundVbH = vbH;
      },
      wasDragged() {
        return dragMoved;
      },
    };

    if (showCam) {
      zoomInBtn.addEventListener('click', () => {
        state.manifoldCamZoom = Math.min(2.8, Number((state.manifoldCamZoom + 0.2).toFixed(2)));
        applyManifoldTransform();
      });
      zoomOutBtn.addEventListener('click', () => {
        state.manifoldCamZoom = Math.max(0.5, Number((state.manifoldCamZoom - 0.2).toFixed(2)));
        applyManifoldTransform();
      });
      fitBtn.addEventListener('click', () => {
        resetManifoldCamera();
        applyManifoldTransform();
      });
      let dragging = false;
      let startX = 0; let startY = 0; let origPanX = 0; let origPanY = 0;
      stage.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        const tgt = ev.target;
        if (tgt && tgt.tagName && ['BUTTON', 'INPUT', 'SELECT', 'OPTION'].includes(String(tgt.tagName).toUpperCase())) return;
        dragging = true;
        dragMoved = false;
        startX = ev.clientX || 0;
        startY = ev.clientY || 0;
        origPanX = state.manifoldCamPanX;
        origPanY = state.manifoldCamPanY;
        stage.className = 'dm-manifold-stage dm-manifold-stage--panning';
      });
      stage.addEventListener('mousemove', (ev) => {
        if (!dragging) return;
        const dx = (ev.clientX || 0) - startX;
        const dy = (ev.clientY || 0) - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
        state.manifoldCamPanX = origPanX + dx * (boundVbW / 1200);
        state.manifoldCamPanY = origPanY + dy * (boundVbH / 760);
        applyManifoldTransform();
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        stage.className = 'dm-manifold-stage';
      };
      stage.addEventListener('mouseup', endDrag);
      stage.addEventListener('mouseleave', endDrag);
      stage.addEventListener('wheel', (ev) => {
        if (typeof ev.preventDefault === 'function') ev.preventDefault();
        const delta = (ev.deltaY || 0) > 0 ? -0.12 : 0.12;
        state.manifoldCamZoom = Math.max(0.5, Math.min(2.8, Number((state.manifoldCamZoom + delta).toFixed(2))));
        applyManifoldTransform();
      }, { passive: false });
    }

    // Dispatch exact representation over the SAME underlying structural projection!
    if (state.manifoldView === 'matrix') {
      renderManifoldMatrixView(stage, mf, mfCtx);
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }
    if (state.manifoldView === 'territory') {
      renderManifoldTerritoryView(stage, mf, mfCtx);
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }
    if (state.manifoldView === 'lineage') {
      renderManifoldLineageView(stage, mf, mfCtx);
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }
    if (state.manifoldView === 'network') {
      stage.appendChild(renderManifoldNetworkSVG(mf, mfCtx, camHooks));
      shell.appendChild(stage);
      workspaceNode.appendChild(shell);
      return;
    }

    // Representation 5: Architectural Strata (Alternative layered view with data-stratum anchors)
    const leftGutterX = -152;
    let minX = leftGutterX;
    let maxX = 1580;
    let minY = 20;
    let maxY = 640;
    const strataBounds = new Map();
    for (const c of mf.components) {
      const x1 = Number(c.x || 0);
      const y1 = Number(c.y || 0);
      const x2 = x1 + Number(c.w || 200);
      const y2 = y1 + Number(c.h || 88);
      if (x2 + 28 > maxX) maxX = x2 + 28;
      if (y2 + 34 > maxY) maxY = y2 + 34;
      const b = strataBounds.get(c.layer) || { minY: y1, maxY: y2, total: 0, present: 0, mutated: 0 };
      if (y1 < b.minY) b.minY = y1;
      if (y2 > b.maxY) b.maxY = y2;
      b.total += 1;
      if (c.present_at_rev) b.present += 1;
      if (observedByComp.has(c.id)) b.mutated += 1;
      strataBounds.set(c.layer, b);
    }

    const vbX = minX - 24;
    const vbY = minY - 64;
    const vbW = (maxX - minX) + 48;
    const vbH = (maxY - minY) + 128;

    const svg = createSvg(doc, 'svg', {
      class: 'dm-manifold-svg',
      viewBox: `${vbX} ${vbY} ${vbW} ${vbH}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': `System Manifold architectural strata for ${mf.repository}`,
    });

    const defs = createSvg(doc, 'defs');
    const makeMarker = (id, className) => {
      const m = createSvg(doc, 'marker', {
        id,
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '6',
        markerHeight: '6',
        orient: 'auto-start-reverse',
      });
      m.appendChild(createSvg(doc, 'path', { d: 'M 1 2 L 9 5 L 1 8 z', class: className }));
      defs.appendChild(m);
    };
    makeMarker('dm-mk-recorded', 'dm-mk-fill-recorded');
    makeMarker('dm-mk-focus', 'dm-mk-fill-focus');
    makeMarker('dm-mk-potential', 'dm-mk-fill-potential');
    makeMarker('dm-mk-empirical', 'dm-mk-fill-empirical');
    svg.appendChild(defs);

    const viewport = createSvg(doc, 'g', {
      class: 'dm-manifold-viewport',
      transform: `translate(${state.manifoldCamPanX.toFixed(1)}, ${state.manifoldCamPanY.toFixed(1)}) scale(${state.manifoldCamZoom.toFixed(3)})`,
    });
    svg.appendChild(viewport);
    camHooks.bind(viewport, vbW, vbH);

    // 1. Render Ordered Architectural Strata Planes
    const strataLayer = createSvg(doc, 'g', { class: 'dm-mf-strata-layer' });
    for (const st of STRATA_META) {
      const b = strataBounds.get(st.id);
      if (!b) continue;
      const planeY = b.minY - 7;
      const planeH = (b.maxY - b.minY) + 14;
      const isStratumDimmed = Boolean(layerSlice) && layerSlice !== st.id;
      const g = createSvg(doc, 'g', {
        class: 'dm-mf-stratum' + (b.mutated > 0 ? ' dm-mf-stratum--active' : '') + (isStratumDimmed ? ' dm-mf-stratum--dimmed' : '') + (layerSlice === st.id ? ' dm-mf-stratum--sliced' : ''),
        'data-stratum': st.id,
      });
      g.appendChild(createSvg(doc, 'rect', {
        x: leftGutterX,
        y: planeY,
        width: (maxX - leftGutterX) - 10,
        height: planeH,
        rx: 8,
        class: 'dm-mf-stratum-plane',
      }));
      // Vertical hairline separating stratum gutter from component field
      g.appendChild(createSvg(doc, 'line', {
        x1: 32,
        y1: planeY + 8,
        x2: 32,
        y2: planeY + planeH - 8,
        class: 'dm-mf-stratum-divider',
      }));
      // Stratum index & uppercase architectural name in left gutter
      g.appendChild(createSvg(doc, 'text', { x: leftGutterX + 14, y: planeY + 24, class: 'dm-mf-stratum-num' }, st.num));
      g.appendChild(createSvg(doc, 'text', { x: leftGutterX + 36, y: planeY + 24, class: 'dm-mf-stratum-label' }, st.label));
      g.appendChild(createSvg(doc, 'text', { x: leftGutterX + 14, y: planeY + 42, class: 'dm-mf-stratum-meta' }, `${b.present} ${b.present === 1 ? 'unit' : 'units'}${b.mutated > 0 ? ' · ' + b.mutated + ' Δ' : ''}`));
      if (planeH >= 74) {
        g.appendChild(createSvg(doc, 'text', { x: leftGutterX + 14, y: planeY + 58, class: 'dm-mf-stratum-desc' }, st.desc));
      }
      strataLayer.appendChild(g);
    }
    viewport.appendChild(strataLayer);

    // Helper: compute clean schematic bezier path between two components (avoiding label occlusion)
    function routeEdgePath(fromComp, toComp) {
      const fx = Number(fromComp.centroid_x || (fromComp.x + fromComp.w / 2));
      const fy = Number(fromComp.centroid_y || (fromComp.y + fromComp.h / 2));
      const tx = Number(toComp.centroid_x || (toComp.x + toComp.w / 2));
      const ty = Number(toComp.centroid_y || (toComp.y + toComp.h / 2));
      const sameRow = Math.abs(fy - ty) < 42;
      if (sameRow) {
        const yEdge = Math.min(fromComp.y, toComp.y);
        const span = Math.abs(tx - fx);
        const lift = Math.min(34, 14 + span * 0.045);
        return `M ${fx.toFixed(1)} ${yEdge.toFixed(1)} Q ${((fx + tx) / 2).toFixed(1)} ${(yEdge - lift).toFixed(1)} ${tx.toFixed(1)} ${yEdge.toFixed(1)}`;
      }
      const goingDown = ty > fy;
      const y1 = goingDown ? (fromComp.y + fromComp.h) : fromComp.y;
      const y2 = goingDown ? toComp.y : (toComp.y + toComp.h);
      const midY = (y1 + y2) / 2;
      return `M ${fx.toFixed(1)} ${y1.toFixed(1)} C ${fx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${midY.toFixed(1)}, ${tx.toFixed(1)} ${y2.toFixed(1)}`;
    }

    // 2. Layer 2 · Recorded Relationships (Quiet hairline arcs, focused by default to prevent spaghetti!)
    const edgesLayer = createSvg(doc, 'g', { class: 'dm-mf-edges-layer' });
    const allEdges = Array.isArray(mf.edges) ? mf.edges.slice() : [];
    const focusTarget = isolatedId || state.manifoldSelectedComponent || '';
    const focusedEdges = allEdges.filter((e) => {
      if (!compByID.has(e.from) || !compByID.has(e.to)) return false;
      if (isolatedId) return e.from === isolatedId || e.to === isolatedId;
      if (state.manifoldShowAllEdges) return true;
      if (focusTarget && (e.from === focusTarget || e.to === focusTarget)) return true;
      if (observedByComp.has(e.from) || observedByComp.has(e.to)) return true;
      return false;
    });
    // If neither selection nor epicenter has edges, surface top recorded spine (<= 28 edges) quietly
    const displayEdges = (focusedEdges.length > 0 ? focusedEdges : allEdges)
      .slice()
      .sort((a, b) => (b.evidence_count || 0) - (a.evidence_count || 0))
      .slice(0, state.manifoldShowAllEdges ? 140 : 42);

    for (const e of displayEdges) {
      const fromC = compByID.get(e.from);
      const toC = compByID.get(e.to);
      if (!fromC || !toC) continue;
      const isDirectFocus = focusTarget && (e.from === focusTarget || e.to === focusTarget);
      const isDimmed = Boolean(isolatedId) && !isDirectFocus;
      const cls = [
        'dm-mf-edge',
        'dm-mf-edge--recorded',
        isDirectFocus ? 'dm-mf-edge--focused' : '',
        isDimmed ? 'dm-mf-edge--dimmed' : '',
      ].filter(Boolean).join(' ');
      const p = createSvg(doc, 'path', {
        d: routeEdgePath(fromC, toC),
        class: cls,
        'data-edge-layer': 'recorded',
        'data-edge-kind': e.kind || 'import',
        'marker-end': isDirectFocus ? 'url(#dm-mk-focus)' : 'url(#dm-mk-recorded)',
      });
      p.appendChild(createSvg(doc, 'title', {}, `Layer 2 Recorded (${e.kind || 'import'}, ${e.evidence_count || 1} refs): ${e.from} → ${e.to}`));
      edgesLayer.appendChild(p);
    }

    // 3. Layer 3 · Potential Ramifications (Dashed amber static propagation paths)
    if (state.manifoldShowPotential && Array.isArray(collision.potential_ramifications)) {
      const drawnPot = new Set();
      for (const pr of collision.potential_ramifications) {
        const pathArr = Array.isArray(pr.path) ? pr.path : [];
        for (let i = 0; i < pathArr.length - 1; i++) {
          const a = pathArr[i];
          const b = pathArr[i + 1];
          const k = `${a}->${b}`;
          if (drawnPot.has(k)) continue;
          drawnPot.add(k);
          const ca = compByID.get(a);
          const cb = compByID.get(b);
          if (!ca || !cb) continue;
          const isDimmed = Boolean(isolatedId) && !relatedSet.has(a) && !relatedSet.has(b);
          const p = createSvg(doc, 'path', {
            d: routeEdgePath(ca, cb),
            class: 'dm-mf-edge dm-mf-edge--potential' + (isDimmed ? ' dm-mf-edge--dimmed' : ''),
            'data-edge-layer': 'potential',
            'data-depth': String(pr.depth || 1),
            'marker-end': 'url(#dm-mk-potential)',
          });
          const hasUnproven = Array.isArray(pr.corroborating_subsequent_touches) && pr.corroborating_subsequent_touches.length > 0;
          p.appendChild(createSvg(doc, 'title', {}, `Layer 3 Potential (static dependency propagation, depth ${pr.depth || 1}): ${a} → ${b}${hasUnproven ? ' · includes unproven subsequent touch (not causal proof)' : ''}`));
          edgesLayer.appendChild(p);
        }
      }
    }

    // 4. Layer 4 · Empirically Established Consequences (Luminous witnessed directional arcs!)
    if (Array.isArray(collision.empirically_established_consequences)) {
      const drawnEmp = new Set();
      for (const ec of collision.empirically_established_consequences) {
        const k = `${ec.epicenter_id}->${ec.component_id}`;
        if (drawnEmp.has(k)) continue;
        drawnEmp.add(k);
        const ca = compByID.get(ec.epicenter_id);
        const cb = compByID.get(ec.component_id);
        if (!ca || !cb) continue;
        const isDimmed = Boolean(isolatedId) && !relatedSet.has(ec.epicenter_id) && !relatedSet.has(ec.component_id);
        const p = createSvg(doc, 'path', {
          d: routeEdgePath(ca, cb),
          class: 'dm-mf-edge dm-mf-edge--empirical' + (isDimmed ? ' dm-mf-edge--dimmed' : ''),
          'data-edge-layer': 'empirical',
          'data-witness-kind': ec.witness_kind || '',
          'marker-end': 'url(#dm-mk-empirical)',
        });
        p.appendChild(createSvg(doc, 'title', {}, `Layer 4 Empirically Witnessed (${ec.witness_kind}): ${ec.epicenter_id} → ${ec.component_id} · ${ec.witness_detail}`));
        p.addEventListener('click', (ev) => {
          if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
          openManifoldCollisionInspector();
        });
        edgesLayer.appendChild(p);
      }
    }
    viewport.appendChild(edgesLayer);

    // 5. Render Spatially Anchored Component Monolith Territories (Exact Engine x, y, w, h)
    const compsLayer = createSvg(doc, 'g', { class: 'dm-mf-comps-layer' });
    for (const c of mf.components) {
      const oc = observedByComp.get(c.id) || null;
      const pr = potentialByComp.get(c.id) || null;
      const empList = empiricalByComp.get(c.id) || [];
      const isSelected = state.manifoldSelectedComponent === c.id;
      const isIsoTarget = isolatedId === c.id;
      const isLayerDimmed = Boolean(layerSlice) && c.layer !== layerSlice;
      const isSearchDimmed = Boolean(searchQuery) && !searchMatches.has(c.id);
      const isDimmed = (Boolean(isolatedId) && !relatedSet.has(c.id)) || isLayerDimmed || isSearchDimmed;
      const isGhost = !c.present_at_rev || c.status_at_rev === 'removed' || c.status_at_rev === 'ghost' || compareRemoved.has(c.id);
      const isRelocated = Boolean(c.identity_preserved && Array.isArray(c.relocated_from) && c.relocated_from.length > 0);
      const hasSemanticShift = Number(c.semantic_drift_score || 0) >= 0.35;
      const hasContractHit = Boolean(oc && Array.isArray(oc.contract_files_hit) && oc.contract_files_hit.length > 0);

      let stateClass = 'dm-mf-comp--unchanged';
      if (compare) {
        if (compareAdded.has(c.id)) stateClass = 'dm-mf-comp--born';
        else if (compareRemoved.has(c.id)) stateClass = 'dm-mf-comp--removed';
        else if (compareReshaped.has(c.id)) stateClass = 'dm-mf-comp--reshaped';
        else if (compareBedrock.has(c.id)) stateClass = 'dm-mf-comp--bedrock';
      } else if (oc || c.status_at_rev === 'epicenter' || c.status_at_rev === 'added') {
        stateClass = 'dm-mf-comp--epicenter';
      } else if (empList.length > 0 || c.status_at_rev === 'downstream_empirical') {
        stateClass = 'dm-mf-comp--empirical';
      } else if (pr || c.status_at_rev === 'downstream_potential') {
        stateClass = 'dm-mf-comp--potential';
      } else if (isGhost) {
        stateClass = 'dm-mf-comp--ghost';
      }

      const gCls = [
        'dm-mf-comp',
        stateClass,
        isSelected ? 'dm-mf-comp--selected' : '',
        isIsoTarget ? 'dm-mf-comp--isolated' : '',
        isDimmed ? 'dm-mf-comp--dimmed' : '',
        isRelocated ? 'dm-mf-comp--relocated' : '',
      ].filter(Boolean).join(' ');

      const g = createSvg(doc, 'g', {
        class: gCls,
        'data-component-id': c.id,
        'data-component-layer': c.layer,
        'data-component-status': compare ? (compareAdded.has(c.id) ? 'born' : compareRemoved.has(c.id) ? 'removed' : compareReshaped.has(c.id) ? 'reshaped' : 'bedrock') : (c.status_at_rev || 'unchanged'),
        role: 'button',
        tabindex: '0',
        'aria-label': `${c.id} (${c.layer}) · ${c.file_count} files, ${c.approx_lines} lines`,
      });

      const x = Number(c.x || 0);
      const y = Number(c.y || 0);
      const w = Number(c.w || 200);
      const h = Number(c.h || 88);

      // Monolith body rect
      g.appendChild(createSvg(doc, 'rect', {
        x, y, width: w, height: h, rx: 7,
        class: 'dm-mf-comp-rect',
      }));

      // Left architectural mass & state accent strip
      const massNorm = Math.min(1, Math.max(0.22, Number(c.mass || 1) / 35));
      g.appendChild(createSvg(doc, 'rect', {
        x: x + 1,
        y: y + 6,
        width: 3,
        height: Math.max(18, (h - 12) * massNorm),
        rx: 1.5,
        class: 'dm-mf-comp-accent',
      }));

      // Row 1: Component crisp title + compact right badge (generous gap so title and right badge never touch!)
      const maxTitleChars = Math.max(12, Math.floor((w - 82) / 8.6));
      const shortTitle = shortenComponentLabel(c.label || c.id, maxTitleChars);
      g.appendChild(createSvg(doc, 'text', {
        x: x + 12,
        y: y + 23,
        class: 'dm-mf-comp-title',
      }, shortTitle));

      let rightBadge = '';
      let rightBadgeCls = 'dm-mf-badge-neutral';
      if (compare) {
        if (compareAdded.has(c.id)) { rightBadge = 'BORN'; rightBadgeCls = 'dm-mf-badge-emerald'; }
        else if (compareRemoved.has(c.id)) { rightBadge = 'REMOVED'; rightBadgeCls = 'dm-mf-badge-rose'; }
        else if (compareReshaped.has(c.id)) { rightBadge = 'RESHAPED'; rightBadgeCls = 'dm-mf-badge-ink'; }
        else { rightBadge = 'BEDROCK'; rightBadgeCls = 'dm-mf-badge-muted'; }
      } else if (oc) {
        rightBadge = `+${formatCountShort(oc.insertions)}/-${formatCountShort(oc.deletions)}`;
        rightBadgeCls = 'dm-mf-badge-ink';
      } else if (empList.length > 0) {
        rightBadge = 'WITNESSED';
        rightBadgeCls = 'dm-mf-badge-emerald';
      } else if (pr) {
        rightBadge = `POT d${pr.depth || 1}`;
        rightBadgeCls = 'dm-mf-badge-amber';
      } else if (isGhost) {
        rightBadge = 'ABSENT';
        rightBadgeCls = 'dm-mf-badge-muted';
      } else if (c.language) {
        rightBadge = String(c.language).slice(0, 4).toUpperCase();
        rightBadgeCls = 'dm-mf-badge-muted';
      }

      if (rightBadge) {
        g.appendChild(createSvg(doc, 'text', {
          x: x + w - 10,
          y: y + 22,
          'text-anchor': 'end',
          class: 'dm-mf-comp-badge ' + rightBadgeCls,
        }, rightBadge));
      }

      // Row 2: Mass telemetry + parent path context
      const massText = isGhost
        ? 'Not present at revision'
        : `${c.file_count || 0}f · ${formatCountShort(c.approx_lines || 0)}L · ${c.transform_count || 0}Δ`;
      g.appendChild(createSvg(doc, 'text', {
        x: x + 12,
        y: y + 43,
        class: 'dm-mf-comp-meta',
      }, truncateText(massText, Math.max(18, Math.floor((w - 22) / 6.6)))));

      // Optional parent prefix on taller monoliths
      const prefix = componentParentPrefix(c.id, shortTitle);
      if (prefix && h >= 94) {
        g.appendChild(createSvg(doc, 'text', {
          x: x + 12,
          y: y + 59,
          class: 'dm-mf-comp-prefix',
        }, truncateText(prefix + '/', Math.max(18, Math.floor((w - 22) / 6.3)))));
      }

      // Row 3: Empirical & continuity semantic markers (strictly factual, concise so never truncated!)
      const footTags = [];
      if (oc) {
        footTags.push(hasContractHit ? 'EPICENTER · CONTRACT' : 'EPICENTER');
      } else if (empList.length > 0) {
        footTags.push('✓ Witnessed');
      } else if (pr) {
        const hasCorrob = Array.isArray(pr.corroborating_subsequent_touches) && pr.corroborating_subsequent_touches.length > 0;
        footTags.push(hasCorrob ? '◌ Potential · unproven' : '◌ Potential');
      } else if (isIsoTarget) {
        footTags.push('SOLO FOCUS');
      } else if (isolatedId && upstreamSet.has(c.id)) {
        footTags.push('↑ UPSTREAM');
      } else if (isolatedId && downstreamSet.has(c.id)) {
        footTags.push('↓ DEPENDENT');
      }

      if (isRelocated) footTags.push('↦ relocated');
      if (hasSemanticShift) footTags.push(`Δ ${Math.round(c.semantic_drift_score * 100)}%`);
      if (footTags.length === 0 && Array.isArray(c.spec_citations) && c.spec_citations.length > 0) {
        footTags.push(`spec: ${c.spec_citations.length}`);
      }
      if (footTags.length === 0 && !isGhost) {
        const stab = Math.round(Number(c.stability_score || 0) * 100);
        footTags.push(stab >= 85 ? 'bedrock' : `stability ${stab}%`);
      }

      const footText = truncateText(footTags.join(' · '), Math.max(24, Math.floor((w - 18) / 5.8)));
      g.appendChild(createSvg(doc, 'text', {
        x: x + 12,
        y: y + h - 12,
        class: 'dm-mf-comp-foot ' + (empList.length > 0 ? 'dm-mf-badge-emerald' : pr ? 'dm-mf-badge-amber' : isRelocated || hasSemanticShift ? 'dm-mf-badge-sky' : ''),
      }, footText));

      g.appendChild(createSvg(doc, 'title', {}, `${c.id} [${c.layer}] · ${c.file_count} files, ${c.approx_lines} lines, ${c.transform_count} transforms${isRelocated ? ' (relocated from ' + c.relocated_from.join(', ') + ')' : ''}`));

      g.addEventListener('click', (ev) => {
        if (dragMoved) return;
        if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        openManifoldComponentInspector(c);
      });
      g.addEventListener('dblclick', (ev) => {
        if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        setManifoldIsolate(c.id);
      });
      compsLayer.appendChild(g);
    }
    viewport.appendChild(compsLayer);

    stage.appendChild(svg);
    shell.appendChild(stage);
    workspaceNode.appendChild(shell);
  }

  // =========================================================================
  // MANIFOLD SPECIALIZED ARCHITECTURAL INSPECTOR BODIES
  // =========================================================================
  function renderManifoldComponentInspectorBody(body, payload) {
    const comp = payload.component;
    const lin = payload.lineage;
    const mf = payload.manifold || state.manifoldData;
    const isIso = state.manifoldIsolated === comp.id;

    // Action strip: Isolate / Exit Solo + Open Collision
    const actRow = createEl(doc, 'div', 'dm-subbar-group');
    const isoBtn = createEl(doc, 'button', 'dm-btn' + (isIso ? ' dm-btn--active' : ''), isIso ? 'Exit Solo (Esc)' : 'Isolate in X-Ray (I)');
    isoBtn.type = 'button';
    isoBtn.setAttribute('data-action', 'inspector-isolate');
    isoBtn.addEventListener('click', () => setManifoldIsolate(comp.id));
    actRow.appendChild(isoBtn);

    if (mf && mf.collision) {
      const colBtn = createEl(doc, 'button', 'dm-btn', 'Inspect Revision Collision');
      colBtn.type = 'button';
      colBtn.addEventListener('click', () => openManifoldCollisionInspector());
      actRow.appendChild(colBtn);
    }
    body.appendChild(actRow);

    // Role & Living Spec Grounding
    const roleText = (lin && lin.architectural_role) || `${formatFieldLabel(comp.layer)} stratum subsystem (${comp.language || 'multi-lang'}).`;
    body.appendChild(createEl(doc, 'div', 'dm-info-card-body', roleText));
    if (lin && lin.spec_summary) {
      const specCard = createEl(doc, 'div', 'dm-mf-callout');
      specCard.appendChild(createEl(doc, 'div', 'dm-panel-heading', 'Living Spec Grounding'));
      specCard.appendChild(createEl(doc, 'div', 'dm-info-card-body', lin.spec_summary));
      body.appendChild(specCard);
    }
    if (Array.isArray(comp.spec_citations) && comp.spec_citations.length > 0) {
      const citRow = createEl(doc, 'div', 'dm-pill-wrap');
      for (const s of comp.spec_citations) {
        citRow.appendChild(createEl(doc, 'span', 'dm-badge', s));
      }
      body.appendChild(citRow);
    }

    // Continuity Profile KPI Strip
    const kpi = createEl(doc, 'div', 'dm-kpi-row');
    kpi.style.marginBottom = '0';
    for (const m of [
      { lbl: 'Files', val: String(comp.file_count || 0) },
      { lbl: 'Approx Lines', val: formatCountShort(comp.approx_lines || 0) },
      { lbl: 'Transforms', val: String((lin && lin.total_transforms) || comp.transform_count || 0) },
      { lbl: 'Stability', val: Math.round(Number(comp.stability_score || 0) * 100) + '%' },
    ]) {
      const cell = createEl(doc, 'div', 'dm-kpi-cell');
      cell.appendChild(createEl(doc, 'div', 'dm-kpi-val', m.val));
      cell.appendChild(createEl(doc, 'div', 'dm-kpi-lbl', m.lbl));
      kpi.appendChild(cell);
    }
    body.appendChild(kpi);

    // Continuity Metadata (Birth, Last Changed, Relocations, Semantic Shift)
    const kv = createEl(doc, 'div', 'dm-kv-grid');
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Stratum'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${comp.layer} · ${comp.language || 'mixed'}`));
    if (comp.birth_rev) {
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Birth Rev'));
      const bBtn = createEl(doc, 'button', 'dm-link-inline dm-mono-id', comp.birth_rev.slice(0, 8));
      bBtn.type = 'button';
      bBtn.addEventListener('click', () => setManifoldRev(comp.birth_rev));
      kv.appendChild(bBtn);
    }
    if (comp.last_changed_rev) {
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Last Changed'));
      const lBtn = createEl(doc, 'button', 'dm-link-inline dm-mono-id', comp.last_changed_rev.slice(0, 8));
      lBtn.type = 'button';
      lBtn.addEventListener('click', () => setManifoldRev(comp.last_changed_rev));
      kv.appendChild(lBtn);
    }
    if (Array.isArray(comp.relocated_from) && comp.relocated_from.length > 0) {
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Relocated From'));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-val', comp.relocated_from.join(', ') + (comp.identity_preserved ? ' (identity preserved)' : '')));
    }
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Semantic Shift'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${Math.round(Number(comp.semantic_drift_score || 0) * 100)}%${Array.isArray(comp.semantic_shift_revisions) && comp.semantic_shift_revisions.length > 0 ? ' (' + comp.semantic_shift_revisions.map((s) => s.slice(0, 7)).join(', ') + ')' : ''}`));
    body.appendChild(kv);

    if (state.manifoldLineageLoading && !lin) {
      body.appendChild(createEl(doc, 'div', 'dm-agent-task', 'Loading component lineage & transformation history…'));
    }

    // Recorded Relationships (Upstream & Downstream)
    const upEdges = (lin && lin.upstream_dependencies) || (mf ? (mf.edges || []).filter((e) => e.from === comp.id) : []);
    const downEdges = (lin && lin.downstream_dependents) || (mf ? (mf.edges || []).filter((e) => e.to === comp.id) : []);

    if (upEdges.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Upstream Dependencies (${upEdges.length})`));
      for (const e of upEdges.slice(0, 12)) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `→ ${e.to}`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', `${e.kind || 'import'} · ${e.evidence_count || 1} recorded refs`));
        item.addEventListener('click', () => {
          const target = mf && (mf.components || []).find((c) => c.id === e.to);
          if (target) openManifoldComponentInspector(target);
        });
        body.appendChild(item);
      }
    }

    if (downEdges.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Downstream Dependents (${downEdges.length})`));
      for (const e of downEdges.slice(0, 12)) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `← ${e.from}`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', `${e.kind || 'import'} · ${e.evidence_count || 1} recorded refs`));
        item.addEventListener('click', () => {
          const target = mf && (mf.components || []).find((c) => c.id === e.from);
          if (target) openManifoldComponentInspector(target);
        });
        body.appendChild(item);
      }
    }

    // Clickable Transformation Lineage (Merged PRs + Accepted Governance Intents)
    const keyRevs = (lin && Array.isArray(lin.key_revisions)) ? lin.key_revisions : [];
    if (keyRevs.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Transformation Lineage (${keyRevs.length})`));
      for (const r of keyRevs.slice(0, 14)) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.setAttribute('data-lineage-rev', r.sha);
        const top = createEl(doc, 'div', 'dm-event-head');
        if (r.pr_number) top.appendChild(createEl(doc, 'span', 'dm-badge', '#' + r.pr_number));
        top.appendChild(createEl(doc, 'span', 'dm-mono-id', r.short_sha || r.sha.slice(0, 7)));
        top.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-pos', '+' + (r.insertions || 0)));
        top.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-neg', '-' + (r.deletions || 0)));
        if (r.governance_summary && r.governance_summary.proof_status) {
          top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(r.governance_summary.proof_status), r.governance_summary.proof_status));
        }
        item.appendChild(top);
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', truncateText(r.subject || r.short_sha, 76)));
        if (r.governance_summary && (r.governance_summary.derived_intent || r.governance_summary.original_intent)) {
          item.appendChild(createEl(doc, 'div', 'dm-agent-task', 'Intent: ' + truncateText(r.governance_summary.derived_intent || r.governance_summary.original_intent, 120)));
        }
        item.addEventListener('click', () => {
          setManifoldRev(r.sha);
        });
        body.appendChild(item);
      }
    }

    // Originated & Absorbed Empirical Causal Waves
    const origWaves = (lin && Array.isArray(lin.originated_waves)) ? lin.originated_waves : [];
    if (origWaves.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Empirically Witnessed Outbound Waves (${origWaves.length})`));
      for (const w of origWaves.slice(0, 8)) {
        const item = createEl(doc, 'div', 'dm-record-item dm-record-item--empirical');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `→ ${w.component_id} (${formatFieldLabel(w.witness_kind)})`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', w.witness_detail || w.subsequent_subject));
        item.addEventListener('click', () => setManifoldRev(w.subsequent_sha));
        body.appendChild(item);
      }
    }
    const absWaves = (lin && Array.isArray(lin.absorbed_waves)) ? lin.absorbed_waves : [];
    if (absWaves.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Empirically Witnessed Inbound Waves (${absWaves.length})`));
      for (const w of absWaves.slice(0, 8)) {
        const item = createEl(doc, 'div', 'dm-record-item dm-record-item--empirical');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `← ${w.epicenter_id} (${formatFieldLabel(w.witness_kind)})`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', w.witness_detail || w.subsequent_subject));
        item.addEventListener('click', () => setManifoldRev(w.subsequent_sha));
        body.appendChild(item);
      }
    }

    // Key files sample
    if (Array.isArray(comp.top_files) && comp.top_files.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Representative Files (${comp.top_files.length})`));
      const fList = createEl(doc, 'div', 'dm-mono-list');
      for (const f of comp.top_files.slice(0, 8)) {
        fList.appendChild(createEl(doc, 'div', 'dm-mono-id', f));
      }
      body.appendChild(fList);
    }
  }

  function renderManifoldCollisionInspectorBody(body, mf) {
    const revs = Array.isArray(mf.revisions) ? mf.revisions : [];
    const activeRev = revs.find((r) => r.sha === mf.selected_rev) || revs[revs.length - 1] || null;
    const collision = mf.collision || {
      observed_changes: [],
      relocations: [],
      edges_added: [],
      edges_removed: [],
      recorded_relationships: [],
      potential_ramifications: [],
      empirically_established_consequences: [],
    };
    const compare = state.manifoldCompareMode && mf.compare ? mf.compare : null;

    if (activeRev) {
      const kv = createEl(doc, 'div', 'dm-kv-grid');
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Commit'));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${activeRev.short_sha}${activeRev.pr_number ? ' · PR #' + activeRev.pr_number : ''}`));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Author'));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${activeRev.author || '-'} · ${formatRelTime(activeRev.timestamp)}`));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Diff Volume'));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${activeRev.files_changed || 0} files · +${activeRev.insertions || 0} / -${activeRev.deletions || 0}`));
      if (activeRev.governance_summary && (!activeRev.governance_summary.source_commit || activeRev.governance_summary.source_commit === activeRev.sha)) {
        const gs = activeRev.governance_summary;
        if (gs.derived_intent || gs.original_intent) {
          kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Merged Intent'));
          kv.appendChild(createEl(doc, 'div', 'dm-kv-val', gs.derived_intent || gs.original_intent));
        }
        if (gs.proof_status) {
          kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Proof Status'));
          kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${gs.proof_status}${gs.claims_count ? ' · ' + gs.claims_count + ' claims' : ''}`));
        }
      } else {
        kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Governance Record'));
        kv.appendChild(createEl(doc, 'div', 'dm-kv-val', 'Not modified in this commit (stale/inherited governance omitted)'));
      }
      body.appendChild(kv);
    }

    // In-Place Compare Summary when active
    if (compare) {
      const cmpBox = createEl(doc, 'div', 'dm-mf-callout');
      cmpBox.setAttribute('data-epistemic-section', 'compare');
      cmpBox.appendChild(createEl(doc, 'div', 'dm-panel-heading', `In-Place Revision Compare (${(compare.from_rev || '').slice(0, 7)} → ${(compare.to_rev || '').slice(0, 7)})`));
      cmpBox.appendChild(createEl(doc, 'div', 'dm-info-card-body', `${compare.revisions_between || 0} accepted revisions · +${(compare.added_components || []).length} born · ${(compare.reshaped_components || []).length} reshaped · -${(compare.removed_components || []).length} removed · ${(compare.unchanged_bedrock_components || []).length} bedrock · +${(compare.new_edges || []).length} / -${(compare.broken_edges || []).length} edges`));
      if (Array.isArray(compare.cumulative_intent_log) && compare.cumulative_intent_log.length > 0) {
        for (const il of compare.cumulative_intent_log.slice(0, 6)) {
          const row = createEl(doc, 'div', 'dm-record-item');
          row.appendChild(createEl(doc, 'div', 'dm-agent-name', `${il.pr_number ? '#' + il.pr_number + ' · ' : ''}${il.short_sha} · ${truncateText(il.subject, 54)}`));
          if (il.derived_intent) row.appendChild(createEl(doc, 'div', 'dm-agent-task', truncateText(il.derived_intent, 110)));
          row.addEventListener('click', () => setManifoldRev(il.sha));
          cmpBox.appendChild(row);
        }
      }
      body.appendChild(cmpBox);
    }

    // Section 1: Layer 1 · Observed Changes (Direct Mutation)
    const s1 = createEl(doc, 'div', 'dm-epistemic-section');
    s1.setAttribute('data-epistemic-layer', '1');
    s1.appendChild(createEl(doc, 'div', 'dm-panel-heading', `1. Observed Changes (${(collision.observed_changes || []).length})`));
    if ((collision.observed_changes || []).length === 0) {
      s1.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No tracked architectural components mutated in this revision.'));
    } else {
      for (const oc of collision.observed_changes) {
        const item = createEl(doc, 'div', 'dm-record-item');
        const head = createEl(doc, 'div', 'dm-event-head');
        head.appendChild(createEl(doc, 'span', 'dm-agent-name', oc.component_id));
        head.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-pos', '+' + (oc.insertions || 0)));
        head.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-neg', '-' + (oc.deletions || 0)));
        item.appendChild(head);
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', `${oc.layer} · ${oc.files_changed} files${oc.files_renamed ? ' · ' + oc.files_renamed + ' renamed' : ''}${Array.isArray(oc.contract_files_hit) && oc.contract_files_hit.length > 0 ? ' · CONTRACT: ' + oc.contract_files_hit.slice(0, 2).join(', ') : ''}`));
        item.addEventListener('click', () => {
          const target = (mf.components || []).find((c) => c.id === oc.component_id);
          if (target) openManifoldComponentInspector(target);
        });
        s1.appendChild(item);
      }
    }
    body.appendChild(s1);

    // Section 2: Layer 2 · Recorded Relationships (Verified Static Links)
    const s2 = createEl(doc, 'div', 'dm-epistemic-section');
    s2.setAttribute('data-epistemic-layer', '2');
    s2.appendChild(createEl(doc, 'div', 'dm-panel-heading', `2. Recorded Relationships (${(collision.recorded_relationships || []).length})`));
    if ((collision.recorded_relationships || []).length === 0) {
      s2.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No verified static import, schema, contract, or spec links directly touch the epicenter.'));
    } else {
      for (const e of (collision.recorded_relationships || []).slice(0, 12)) {
        const item = createEl(doc, 'div', 'dm-record-item');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `${e.from} → ${e.to}`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', `Recorded ${e.kind || 'import'} · ${e.evidence_count || 1} refs`));
        s2.appendChild(item);
      }
    }
    body.appendChild(s2);

    // Section 3: Layer 3 · Potential Ramifications (Explicitly Non-Causal!)
    const s3 = createEl(doc, 'div', 'dm-epistemic-section');
    s3.setAttribute('data-epistemic-layer', '3');
    s3.appendChild(createEl(doc, 'div', 'dm-panel-heading', `3. Potential Ramifications (${(collision.potential_ramifications || []).length})`));
    const s3Note = createEl(doc, 'div', 'dm-epistemic-disclaimer dm-epistemic-disclaimer--amber', 'Potential (static dependency propagation, depth 1-3). Unwitnessed subsequent touches do NOT establish causality.');
    s3.appendChild(s3Note);
    if ((collision.potential_ramifications || []).length === 0) {
      s3.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No downstream static dependents within depth 1-3.'));
    } else {
      for (const pr of (collision.potential_ramifications || []).slice(0, 12)) {
        const item = createEl(doc, 'div', 'dm-record-item dm-record-item--potential');
        const head = createEl(doc, 'div', 'dm-event-head');
        head.appendChild(createEl(doc, 'span', 'dm-agent-name', pr.component_id));
        head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', `Potential · d${pr.depth || 1}`));
        item.appendChild(head);
        if (Array.isArray(pr.path) && pr.path.length > 0) {
          item.appendChild(createEl(doc, 'div', 'dm-agent-task', pr.path.join(' → ')));
        }
        if (Array.isArray(pr.corroborating_subsequent_touches) && pr.corroborating_subsequent_touches.length > 0) {
          const ct = pr.corroborating_subsequent_touches[0];
          item.appendChild(createEl(doc, 'div', 'dm-unproven-tag', `Unproven subsequent touch (not causal proof): ${ct.subsequent_short} ${truncateText(ct.subsequent_subject || '', 44)}`));
        }
        item.addEventListener('click', () => {
          const target = (mf.components || []).find((c) => c.id === pr.component_id);
          if (target) openManifoldComponentInspector(target);
        });
        s3.appendChild(item);
      }
    }
    body.appendChild(s3);

    // Section 4: Layer 4 · Empirically Established Consequences (Strictly Witness-Gated!)
    const s4 = createEl(doc, 'div', 'dm-epistemic-section');
    s4.setAttribute('data-epistemic-layer', '4');
    s4.appendChild(createEl(doc, 'div', 'dm-panel-heading', `4. Empirically Established Consequences (${(collision.empirically_established_consequences || []).length})`));
    if ((collision.empirically_established_consequences || []).length === 0) {
      s4.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No explicit causal witnesses (symbol/contract adaptation, renamed-path adaptation, PR/SHA/claim or spec reference) observed in this window.'));
    } else {
      for (const ec of collision.empirically_established_consequences) {
        const isClaimWitness = ec.witness_kind === 'governance_or_pr_reference' || ec.witness_kind === 'spec_reference';
        const item = createEl(doc, 'div', 'dm-record-item dm-record-item--empirical');
        const head = createEl(doc, 'div', 'dm-event-head');
        head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', formatFieldLabel(ec.witness_kind || 'witnessed')));
        head.appendChild(createEl(doc, 'span', 'dm-badge', isClaimWitness ? 'Recorded Claim Witness' : 'Structural Witness'));
        head.appendChild(createEl(doc, 'span', 'dm-mono-id', (ec.subsequent_pr ? '#' + ec.subsequent_pr + ' · ' : '') + ec.subsequent_short));
        item.appendChild(head);
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `${ec.epicenter_id} → ${ec.component_id}`));
        item.appendChild(createEl(doc, 'div', 'dm-agent-task', ec.witness_detail || ec.subsequent_subject));
        if (isClaimWitness) {
          item.appendChild(createEl(doc, 'div', 'dm-mono-id', 'Scope: recorded governance/PR/spec citation (explicit claim, not raw code-symbol proof).'));
        }
        if (Array.isArray(ec.evidence_files) && ec.evidence_files.length > 0) {
          item.appendChild(createEl(doc, 'div', 'dm-mono-id', 'Evidence: ' + ec.evidence_files.slice(0, 3).join(', ')));
        }
        item.addEventListener('click', () => setManifoldRev(ec.subsequent_sha));
        s4.appendChild(item);
      }
    }
    body.appendChild(s4);

    // Section 5: Evidence-Backed Semantic Correspondence (Relocations, Splits, Merges, Shifts, Ambiguity)
    const corrs = Array.isArray(mf.correspondences) ? mf.correspondences : [];
    const s5 = createEl(doc, 'div', 'dm-epistemic-section');
    s5.setAttribute('data-correspondence-section', 'true');
    s5.appendChild(createEl(doc, 'div', 'dm-panel-heading', `5. Semantic Correspondence (${corrs.length})`));
    if (corrs.length === 0) {
      s5.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No witnessed relocations, 1->N splits, N->1 merges, or contract responsibility shifts observed in this window.'));
    } else {
      const kindLabel = (k) => {
        switch (k) {
          case 'split_1_to_n': return '1 -> N Split';
          case 'merge_n_to_1': return 'N -> 1 Merge';
          case 'relocation': return 'Relocation';
          case 'same_path_responsibility_shift': return 'Same-Path Shift';
          case 'ambiguous': return 'Ambiguous';
          default: return formatFieldLabel(k);
        }
      };
      for (const c of corrs.slice(0, 12)) {
        const isAmbig = c.status === 'ambiguous' || c.kind === 'ambiguous';
        const item = createEl(doc, 'div', 'dm-record-item ' + (isAmbig ? 'dm-record-item--ambiguous' : 'dm-record-item--correspondence'));
        item.setAttribute('data-correspondence-kind', c.kind || '');
        item.setAttribute('data-correspondence-status', c.status || '');
        const head = createEl(doc, 'div', 'dm-event-head');
        head.appendChild(createEl(doc, 'span', 'dm-badge ' + (isAmbig ? 'dm-badge--rose' : 'dm-badge--emerald'), kindLabel(c.kind)));
        if (isAmbig) {
          head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'Unresolved Identity'));
        }
        head.appendChild(createEl(doc, 'span', 'dm-mono-id', c.short_sha || ''));
        item.appendChild(head);
        const preds = (c.predecessor_components || []).join(', ');
        const succs = (c.successor_components || []).join(', ');
        item.appendChild(createEl(doc, 'div', 'dm-agent-name', `${preds} → ${succs}`));
        if (c.note) item.appendChild(createEl(doc, 'div', 'dm-agent-task', c.note));
        if (Array.isArray(c.competing_candidates) && c.competing_candidates.length > 0) {
          for (const cc of c.competing_candidates) {
            item.appendChild(createEl(doc, 'div', 'dm-mono-id', `Candidate: ${cc.component_id} (${cc.evidence_reason || ''})`));
          }
        } else if (Array.isArray(c.witness_evidence) && c.witness_evidence.length > 0) {
          item.appendChild(createEl(doc, 'div', 'dm-mono-id', 'Witness: ' + c.witness_evidence.slice(0, 2).join(' · ')));
        }
        if (c.revision_sha) {
          item.addEventListener('click', () => setManifoldRev(c.revision_sha));
        }
        s5.appendChild(item);
      }
    }
    body.appendChild(s5);
  }

  function renderManifoldEdgeInspectorBody(body, payload) {
    const edge = payload.edge;
    const mf = payload.manifold || state.manifoldData;
    const fromComp = mf && (mf.components || []).find((c) => c.id === edge.from);
    const toComp = mf && (mf.components || []).find((c) => c.id === edge.to);
    const inCycle = Boolean(fromComp && toComp && fromComp.in_cycle && toComp.in_cycle);

    const kv = createEl(doc, 'div', 'dm-kv-grid');
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Consumer'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', edge.from));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Dependency'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', edge.to));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Relationship'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', edge.kind || 'import'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Source Refs'));
    kv.appendChild(createEl(doc, 'div', 'dm-kv-val', `${edge.evidence_count || 1} recorded`));
    if (inCycle) {
      kv.appendChild(createEl(doc, 'div', 'dm-kv-key', 'Cycle Status'));
      kv.appendChild(createEl(doc, 'div', 'dm-kv-val', 'Mutual dependency cycle (SCC)'));
    }
    body.appendChild(kv);

    const navRow = createEl(doc, 'div', 'dm-subbar-group');
    if (fromComp) {
      const fBtn = createEl(doc, 'button', 'dm-btn', `Inspect ${shortenComponentLabel(fromComp.id, 18)}`);
      fBtn.type = 'button';
      fBtn.addEventListener('click', () => openManifoldComponentInspector(fromComp));
      navRow.appendChild(fBtn);
    }
    if (toComp) {
      const tBtn = createEl(doc, 'button', 'dm-btn', `Inspect ${shortenComponentLabel(toComp.id, 18)}`);
      tBtn.type = 'button';
      tBtn.addEventListener('click', () => openManifoldComponentInspector(toComp));
      navRow.appendChild(tBtn);
    }
    if (navRow.children.length > 0) body.appendChild(navRow);

    if (Array.isArray(edge.evidence_files) && edge.evidence_files.length > 0) {
      body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Source Evidence (${edge.evidence_files.length})`));
      const fList = createEl(doc, 'div', 'dm-mono-list');
      for (const f of edge.evidence_files.slice(0, 10)) {
        fList.appendChild(createEl(doc, 'div', 'dm-mono-id', f));
      }
      body.appendChild(fList);
    }
  }

  // =========================================================================
  // HUMAN-READABLE STRUCTURED PROVENANCE INSPECTOR (Raw JSON inside <details>)
  // =========================================================================
  function renderInspectorDrawer() {
    if (!state.inspector) return null;
    const { kind, title, data } = state.inspector;
    const isManifoldInspector = kind === 'manifold_component' || kind === 'manifold_collision' || kind === 'manifold_edge';

    const backdrop = createEl(doc, 'div', 'dm-drawer-backdrop' + (isManifoldInspector ? ' dm-drawer-backdrop--docked' : ''));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        state.inspector = null;
        render();
      }
    });

    const drawer = createEl(doc, 'aside', 'dm-drawer' + (isManifoldInspector ? ' dm-drawer--manifold' : ''));
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', isManifoldInspector ? 'Architectural inspector' : 'Provenance inspector');
    drawer.setAttribute('data-drawer', isManifoldInspector ? kind : 'provenance');

    const head = createEl(doc, 'div', 'dm-drawer-head');
    const headLeft = createEl(doc, 'div', 'dm-subbar-group');
    if (kind === 'manifold_component') {
      headLeft.appendChild(createEl(doc, 'span', 'dm-badge', 'COMPONENT'));
      if (data && data.component && data.component.layer) {
        headLeft.appendChild(createEl(doc, 'span', 'dm-badge', data.component.layer.toUpperCase()));
      }
    } else if (kind === 'manifold_edge') {
      headLeft.appendChild(createEl(doc, 'span', 'dm-badge', 'RELATIONSHIP'));
      if (data && data.edge && data.edge.kind) {
        headLeft.appendChild(createEl(doc, 'span', 'dm-badge', String(data.edge.kind).toUpperCase()));
      }
    } else if (kind === 'manifold_collision') {
      headLeft.appendChild(createEl(doc, 'span', 'dm-badge', '4-LAYER COLLISION'));
    } else {
      headLeft.appendChild(createEl(doc, 'span', 'dm-badge', kind));
      if (data && (data.verification_state || data.verification_phase || data.status)) {
        const st = data.verification_state || data.verification_phase || data.status;
        headLeft.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(st), st));
      }
    }
    head.appendChild(headLeft);

    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => { state.inspector = null; render(); });
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    const body = createEl(doc, 'div', 'dm-drawer-body');
    body.appendChild(createEl(doc, 'div', 'dm-page-title', title || (data && data.id) || kind));

    // Explicit contextual Amnion action bar: Read-Only Inspection vs Governed Local Change (never implies hosted execution!)
    if (state.amnionAvailable) {
      const amnRow = createEl(doc, 'div', 'dm-subbar-group dm-inspector-amnion-bar');
      const askBtn = createEl(doc, 'button', 'dm-btn', state.amnionExecutionAvailable ? 'Ask Amnion' : 'Inspect in Amnion');
      askBtn.type = 'button';
      askBtn.setAttribute('data-action', 'inspector-ask-amnion');
      askBtn.title = 'Open Contextual Amnion anchored to this SubjectRef';
      askBtn.addEventListener('click', () => invokeAmnionWithContext(kind, title, data, 'read_only'));
      amnRow.appendChild(askBtn);

      if (state.amnionExecutionAvailable) {
        const chgBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle', 'Propose Change');
        chgBtn.type = 'button';
        chgBtn.setAttribute('data-action', 'inspector-propose-change');
        chgBtn.title = 'Open Amnion in governed-change mode grounded on this selection';
        chgBtn.addEventListener('click', () => invokeAmnionWithContext(kind, title, data, 'governed_change'));
        amnRow.appendChild(chgBtn);
      }
      body.appendChild(amnRow);
    }

    if (kind === 'manifold_component' && data && data.component) {
      renderManifoldComponentInspectorBody(body, data);
    } else if (kind === 'manifold_edge' && data && data.edge) {
      renderManifoldEdgeInspectorBody(body, data);
    } else if (kind === 'manifold_collision' && data) {
      renderManifoldCollisionInspectorBody(body, data);
    } else {
      // Human-readable description / summary callout first
      const prose = data && (data.description || data.content || data.explanation || (data.summary && data.summary !== title ? data.summary : ''));
      if (prose) {
        body.appendChild(createEl(doc, 'div', 'dm-info-card-body', String(prose)));
      }

      // Structured key-value metadata table
      if (data && typeof data === 'object') {
        const kv = createEl(doc, 'div', 'dm-kv-grid');
        const skipKeys = new Set(['description', 'content', 'explanation', 'payload']);
        for (const [k, v] of Object.entries(data)) {
          if (skipKeys.has(k) || v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) continue;
          if (typeof v === 'object' && !Array.isArray(v)) continue;
          kv.appendChild(createEl(doc, 'div', 'dm-kv-key', formatFieldLabel(k)));
          const formatVal = (key, val) => {
            if (key.endsWith('_at') || key === 'ts') return `${formatRelTime(val)} (${String(val)})`;
            if (key === 'workspace_ids' && Array.isArray(val)) {
              return val.map((item) => {
                const s = String(item);
                const slash = s.lastIndexOf('/');
                return slash !== -1 ? s.slice(slash + 1) : truncateText(s, 48);
              }).join(', ');
            }
            return Array.isArray(val) ? val.join(', ') : String(val);
          };
          kv.appendChild(createEl(doc, 'div', 'dm-kv-val', formatVal(k, v)));
        }
        if (kv.children.length > 0) body.appendChild(kv);

        // Related evolution events timeline for tasks/wells
        if ((kind === 'task' || kind === 'gravity_well') && data.id) {
          const relEvents = state.snapshot.events.filter((ev) => ev.task_id === data.id).slice(0, 6);
          if (relEvents.length > 0) {
            body.appendChild(createEl(doc, 'div', 'dm-panel-heading', `Related Evolution Events (${relEvents.length})`));
            for (const ev of relEvents) {
              const item = createEl(doc, 'div', 'dm-record-item');
              item.appendChild(createEl(doc, 'div', 'dm-agent-name', `${ev.kind || 'event'} · seq #${ev.seq} · ${formatRelTime(ev.ts)}`));
              item.appendChild(createEl(doc, 'div', 'dm-agent-task', ev.summary));
              item.addEventListener('click', () => openInspector('event', ev.kind || ev.event_id, ev));
              body.appendChild(item);
            }
          }
        }
      }
    }

    // Collapsible Raw JSON Disclosure (tucked cleanly out of primary visual hierarchy!)
    const rawDetails = createEl(doc, 'details', 'dm-raw-details');
    rawDetails.appendChild(createEl(doc, 'summary', 'dm-raw-summary', 'Raw JSON record'));
    const rawObj = kind === 'manifold_component' && data ? { component: data.component, lineage: data.lineage } : data;
    rawDetails.appendChild(createEl(doc, 'pre', 'dm-json-pre', JSON.stringify(rawObj, null, 2)));
    body.appendChild(rawDetails);

    drawer.appendChild(body);
    backdrop.appendChild(drawer);
    return backdrop;
  }

  // =========================================================================
  // COMMAND PALETTE (Cmd+K)
  // =========================================================================
  function renderCmdKModal() {
    if (!state.cmdkOpen) return null;
    const backdrop = createEl(doc, 'div', 'dm-modal-backdrop');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        state.cmdkOpen = false;
        render();
      }
    });

    const modal = createEl(doc, 'div', 'dm-cmdk-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Quick jump command palette');

    const input = createEl(doc, 'input', 'dm-cmdk-input');
    input.type = 'text';
    input.placeholder = 'Jump to horizon, repository, lens, commitment, task, agent, or proof…';
    input.value = state.cmdkQuery;
    modal.appendChild(input);

    const resultsNode = createEl(doc, 'div', 'dm-cmdk-results');
    modal.appendChild(resultsNode);

    function populateResults() {
      clearNode(resultsNode);
      const q = state.cmdkQuery.trim().toLowerCase();
      const entries = [
        { kind: 'zoom', label: 'Organization Horizon (Portfolio Overview)', action: () => { state.cmdkOpen = false; setZoomLevel(0); } },
      ];
      for (const r of state.repositories) {
        entries.push({ kind: 'repo', label: (r.label || r.name || r.id), action: () => { state.cmdkOpen = false; setRepository(r.id); } });
      }
      for (const l of LENSES) {
        entries.push({ kind: 'lens', label: l.label + ' · ' + l.subtitle, action: () => { state.cmdkOpen = false; setLens(l.id); } });
      }
      if (state.manifoldData && Array.isArray(state.manifoldData.components)) {
        for (const c of state.manifoldData.components.slice(0, 60)) {
          entries.push({
            kind: 'component',
            label: `${c.id} [${c.layer}] (${c.file_count}f · ${c.transform_count}Δ)`,
            action: () => {
              state.cmdkOpen = false;
              state.lens = 'manifold';
              openManifoldComponentInspector(c);
            },
          });
        }
      }
      for (const w of (state.snapshot.gravity_wells || []).slice(0, 24)) {
        entries.push({ kind: 'well', label: `${w.id} · ${w.title} (${w.verification_phase})`, action: () => { state.cmdkOpen = false; setZoomLevel(2, w.id); } });
      }
      for (const t of state.snapshot.tasks.slice(0, 80)) {
        entries.push({ kind: 'task', label: `${t.id} · ${t.title}`, action: () => openInspector('task', t.title || t.id, t) });
      }
      for (const a of state.snapshot.agents.slice(0, 40)) {
        entries.push({ kind: 'agent', label: `${a.agent_id} (${a.status})`, action: () => openInspector('agent', a.agent_id, a) });
      }
      for (const k of state.snapshot.knowledge.slice(0, 40)) {
        entries.push({ kind: k.kind || 'knowledge', label: k.title || k.id, action: () => openInspector(k.kind || 'knowledge', k.title || k.id, k) });
      }

      const hits = entries.filter((e) => !q || e.label.toLowerCase().includes(q) || e.kind.toLowerCase().includes(q)).slice(0, 24);
      for (const hit of hits) {
        const btn = createEl(doc, 'button', 'dm-cmdk-item');
        btn.type = 'button';
        btn.appendChild(createEl(doc, 'span', '', truncateText(hit.label, 68)));
        btn.appendChild(createEl(doc, 'span', 'dm-badge', hit.kind));
        btn.addEventListener('click', hit.action);
        resultsNode.appendChild(btn);
      }
      if (hits.length === 0) {
        resultsNode.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No matching records.'));
      }
    }

    input.addEventListener('input', (e) => {
      state.cmdkQuery = e.target.value;
      populateResults();
    });
    populateResults();

    backdrop.appendChild(modal);
    setTimeout(() => {
      if (!state.unmounted && typeof input.focus === 'function') input.focus();
    }, 0);
    return backdrop;
  }

  let workspaceRef = null;

  function renderHostedAmnionContent(parent, scene, ent, opts) {
    const o = opts || {};
    const subj = ent ? (ent.subject_ref || createSubjectRef(scene, ent)) : null;
    const caps = getRuntimeCapabilities();
    const govDecisions = getActiveGovernanceDecisions();

    // 1. Anchored SubjectRef header card
    const anchorCard = createEl(doc, 'section', 'dm-morph-card dm-amnion-anchor-card');
    anchorCard.setAttribute('data-amnion-subject', subj ? subj.canonical_id : 'repository');
    const anchorTop = createEl(doc, 'div', 'dm-morph-card-head');
    anchorTop.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'ANCHORED SUBJECTREF'));
    anchorTop.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--cyan', 'Read-Only Context'));
    anchorCard.appendChild(anchorTop);

    if (subj && ent) {
      const authG = MORPH_AUTHORITY_GRAMMAR[ent.authority_class] || MORPH_AUTHORITY_GRAMMAR.service_metadata;
      anchorCard.appendChild(createEl(doc, 'div', 'dm-amnion-subject-title', authG.glyph + ' ' + ent.title));
      const metaGrid = createEl(doc, 'dl', 'dm-morph-dl');
      const rows = [
        ['Canonical ID', subj.canonical_id],
        ['Perspective', (scene && scene.perspective === 'codebase') ? 'Codebase (Source-Free)' : 'Governance'],
        ['Kind', subj.entity_kind],
        ['Authority', authG.label],
        ['Revision', truncateText(subj.revision, 22)],
        ['Coverage', subj.coverage + ' · ' + subj.freshness],
      ];
      if (ent.kind === 'source_component' && ent.fields) {
        if (ent.fields.layer) rows.push(['Layer', String(ent.fields.layer)]);
        if (ent.fields.file_count) rows.push(['Files', String(ent.fields.file_count)]);
      }
      for (const [k, v] of rows) {
        const dt = createEl(doc, 'dt', '', k);
        const dd = createEl(doc, 'dd', '', v);
        metaGrid.appendChild(dt);
        metaGrid.appendChild(dd);
      }
      anchorCard.appendChild(metaGrid);
    } else {
      anchorCard.appendChild(createEl(doc, 'div', 'dm-amnion-subject-title', (scene && scene.source && scene.source.repository) || 'Repository'));
      anchorCard.appendChild(createEl(doc, 'p', 'dm-morph-muted', 'Select any 3D specimen node to anchor Contextual Amnion to its typed SubjectRef.'));
    }
    parent.appendChild(anchorCard);

    // 2. Deterministic Contextual Synthesis & Blast Radius (read-only)
    if (ent && scene) {
      const upstream = (scene.edges || []).filter((e) => e.to === ent.canonical_id);
      const downstream = (scene.edges || []).filter((e) => e.from === ent.canonical_id);
      const synthCard = createEl(doc, 'section', 'dm-morph-card');
      synthCard.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow', 'CONTEXTUAL SYNTHESIS'));
      const summaryLine = createEl(doc, 'p', 'dm-morph-copy',
        'Proof applicability: ' + ent.proof_applicability.replace(/_/g, ' ') + '. '
        + upstream.length + ' upstream input' + (upstream.length === 1 ? '' : 's') + ', '
        + downstream.length + ' downstream dependent' + (downstream.length === 1 ? '' : 's') + ' observed in Cloud '
        + ((scene.perspective === 'codebase') ? 'structural projection.' : 'governance snapshot.')
      );
      synthCard.appendChild(summaryLine);
      if (ent.inTopologicalCycle) {
        const cycBox = createEl(doc, 'div', 'dm-morph-callout dm-morph-callout--rose',
          'Part of a topological dependency cycle (SCC size ' + (ent.sccSize || 2) + ').'
        );
        synthCard.appendChild(cycBox);
      }
      if (scene.coverage && scene.coverage.historical_coverage_note) {
        synthCard.appendChild(createEl(doc, 'p', 'dm-morph-muted dm-amnion-history-note', scene.coverage.historical_coverage_note));
      }
      if (ent.reentry_marker) {
        const rg = MORPH_REENTRY_GRAMMAR[ent.reentry_marker] || MORPH_REENTRY_GRAMMAR.material_decision;
        const alertBox = createEl(doc, 'div', 'dm-morph-callout dm-morph-callout--' + rg.tone);
        alertBox.appendChild(createEl(doc, 'strong', '', rg.glyph + ' ' + rg.label));
        if (ent.reentry_detail) alertBox.appendChild(createEl(doc, 'div', '', ent.reentry_detail));
        synthCard.appendChild(alertBox);
      }
      parent.appendChild(synthCard);
    }

    // 2b. Darkmatter v4.4 Intelligence Superstructure (Quantitative Metrics + 4-Reality + Spatial Amnion Q1-Q8)
    const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
    if (parityApi && typeof parityApi.computeCloudQuantitativeMetrics === 'function') {
      const qMetrics = parityApi.computeCloudQuantitativeMetrics({
        manifold: state.manifoldData,
        snapshot: state.snapshot,
        repository: (scene && scene.source && scene.source.repository) || state.selectedRepoId || '',
      });
      const superCard = createEl(doc, 'section', 'dm-morph-card dm-v44-superstructure-card');
      superCard.setAttribute('data-v44-metrics', qMetrics.schema_version);
      const superHead = createEl(doc, 'div', 'dm-morph-card-head');
      superHead.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'INTELLIGENCE SUPERSTRUCTURE'));
      superHead.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--cyan', 'v4.4 Dual-Stratum'));
      superCard.appendChild(superHead);

      const cg = qMetrics.code_graph || {};
      const fr = qMetrics.four_reality || {};
      const statGrid = createEl(doc, 'div', 'dm-morph-stat-grid');
      const kpis = [
        ['V / E', String(cg.v || 0) + ' / ' + String(cg.e_undir || 0), 'cyan'],
        ['Beta-0 / Beta-1', String(cg.beta_0 || 0) + ' / ' + String(cg.beta_1 || 0), 'violet'],
        ['SCCs / SDP', String((cg.sccs || []).length) + ' / ' + String((cg.sdp_violations || []).length), ((cg.sccs || []).length > 0 || (cg.sdp_violations || []).length > 0) ? 'amber' : 'emerald'],
        ['Verified / Unproven', String((fr.verified_current && fr.verified_current.count) || 0) + ' / ' + String((fr.observed_unproven && fr.observed_unproven.count) || 0), ((fr.observed_unproven && fr.observed_unproven.count) || 0) > 0 ? 'amber' : 'emerald'],
      ];
      for (const [lbl, val, tone] of kpis) {
        const box = createEl(doc, 'div', 'dm-morph-stat');
        box.appendChild(createEl(doc, 'span', 'dm-morph-stat-val dm-tone--' + tone, val));
        box.appendChild(createEl(doc, 'span', 'dm-morph-stat-lbl', lbl));
        statGrid.appendChild(box);
      }
      superCard.appendChild(statGrid);

      if (qMetrics.coverage && qMetrics.coverage.disclosure) {
        superCard.appendChild(createEl(doc, 'p', 'dm-morph-muted', qMetrics.coverage.disclosure));
      }

      if (Array.isArray(parityApi.SPATIAL_QUESTIONS) && typeof parityApi.answerCloudSpatialQuestion === 'function') {
        const qRow = createEl(doc, 'div', 'dm-v44-q-chips');
        qRow.setAttribute('role', 'group');
        qRow.setAttribute('aria-label', 'Spatial Amnion Q1-Q8 Questions');
        const activeQId = state.v44ActiveQuestionId || 'Q1';
        for (const q of parityApi.SPATIAL_QUESTIONS) {
          const btn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-v44-q-chip' + (activeQId === q.id ? ' is-active' : ''), q.chip);
          btn.type = 'button';
          btn.setAttribute('data-spatial-q', q.id);
          btn.setAttribute('aria-pressed', activeQId === q.id ? 'true' : 'false');
          btn.title = q.title;
          btn.addEventListener('click', () => {
            state.v44ActiveQuestionId = q.id;
            renderWorkspaceOnly();
          });
          qRow.appendChild(btn);
        }
        superCard.appendChild(qRow);

        const qAnswer = parityApi.answerCloudSpatialQuestion({
          questionId: activeQId,
          canonicalId: subj ? subj.canonical_id : '',
          spatialState: {
            repoScope: (scene && scene.source && scene.source.repository) || state.selectedRepoId || 'default',
            perspective: (scene && scene.perspective) || 'codebase',
            rev: (state.manifoldData && (state.manifoldData.selected_rev || state.manifoldData.commit_sha)) || '',
            compareRev: state.manifoldCompareRev || '',
            stratum: 'code_graph',
            selectedCanonicalId: subj ? subj.canonical_id : null,
          },
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          metrics: qMetrics,
        });
        const ansBox = createEl(doc, 'div', 'dm-morph-callout dm-morph-callout--cyan dm-v44-q-answer');
        ansBox.setAttribute('data-spatial-answer', qAnswer.question_id);
        ansBox.appendChild(createEl(doc, 'strong', '', qAnswer.question_id + ': ' + qAnswer.question_title));
        ansBox.appendChild(createEl(doc, 'div', '', qAnswer.answer));
        superCard.appendChild(ansBox);
      }
      parent.appendChild(superCard);
    }

    // 3. Pending Cloud Governance Decisions (Consent Bridge)
    const govCard = createEl(doc, 'section', 'dm-morph-card');
    govCard.setAttribute('data-amnion-governance-consent', 'true');
    const govHead = createEl(doc, 'div', 'dm-morph-card-head');
    govHead.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'CLOUD GOVERNANCE CONSENT'));
    const pendingList = govDecisions.filter((g) => String((g && g.status) || 'pending') === 'pending');
    govHead.appendChild(createEl(doc, 'span', 'dm-badge ' + (pendingList.length > 0 ? 'dm-badge--rose' : 'dm-badge--slate'),
      pendingList.length > 0 ? (pendingList.length + ' pending') : 'No pending'
    ));
    govCard.appendChild(govHead);

    if (state.govDecisionStatusMsg) {
      govCard.appendChild(createEl(doc, 'div', 'dm-morph-callout dm-morph-callout--cyan', state.govDecisionStatusMsg));
    }

    if (pendingList.length === 0) {
      govCard.appendChild(createEl(doc, 'p', 'dm-morph-muted', 'No pending governance consent decisions for this repository. When an operator action or protected merge requires explicit consent, it appears here anchored to its candidate SHA.'));
    } else {
      for (const item of pendingList.slice(0, 4)) {
        const row = createEl(doc, 'div', 'dm-amnion-consent-item');
        row.appendChild(createEl(doc, 'div', 'dm-amnion-consent-title', String(item.summary || item.title || item.action_kind || 'Pending governance decision')));
        const metaParts = [];
        if (item.project_id) metaParts.push(String(item.project_id));
        if (item.candidate_commit_sha) metaParts.push('sha:' + String(item.candidate_commit_sha).slice(0, 10));
        if (metaParts.length > 0) row.appendChild(createEl(doc, 'div', 'dm-morph-mono-sm', metaParts.join(' · ')));

        if (typeof options.submitGovernanceDecision === 'function') {
          const btnRow = createEl(doc, 'div', 'dm-amnion-consent-actions');
          const busy = state.govDecisionBusyId === item.request_id;
          const authBtn = createEl(doc, 'button', 'dm-btn dm-btn--emerald', busy ? 'Submitting...' : 'Authorize');
          authBtn.type = 'button';
          authBtn.disabled = busy;
          authBtn.addEventListener('click', async () => {
            state.govDecisionBusyId = item.request_id;
            state.govDecisionStatusMsg = '';
            render();
            try {
              await options.submitGovernanceDecision(item, 'authorize', 'Authorized from Contextual Amnion');
              state.govDecisionStatusMsg = 'Decision recorded for ' + String(item.request_id).slice(0, 8) + '.';
            } catch (err) {
              state.govDecisionStatusMsg = (err && err.message) ? String(err.message) : 'Unable to submit governance decision.';
            } finally {
              state.govDecisionBusyId = '';
              rebuildMorphScene();
              render();
            }
          });
          const denyBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle', 'Deny');
          denyBtn.type = 'button';
          denyBtn.disabled = busy;
          denyBtn.addEventListener('click', async () => {
            state.govDecisionBusyId = item.request_id;
            state.govDecisionStatusMsg = '';
            render();
            try {
              await options.submitGovernanceDecision(item, 'deny', 'Denied from Contextual Amnion');
              state.govDecisionStatusMsg = 'Denial recorded for ' + String(item.request_id).slice(0, 8) + '.';
            } catch (err) {
              state.govDecisionStatusMsg = (err && err.message) ? String(err.message) : 'Unable to submit governance decision.';
            } finally {
              state.govDecisionBusyId = '';
              rebuildMorphScene();
              render();
            }
          });
          btnRow.appendChild(authBtn);
          btnRow.appendChild(denyBtn);
          row.appendChild(btnRow);
        }
        govCard.appendChild(row);
      }
    }
    parent.appendChild(govCard);

    // 4. Shared Presentation Contract Runtime Capabilities Matrix (darkmatter.presentation.v1)
    const capCard = createEl(doc, 'section', 'dm-morph-card');
    capCard.setAttribute('data-runtime-capabilities', caps.contract_version);
    const capHead = createEl(doc, 'div', 'dm-morph-card-head');
    capHead.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'RUNTIME CAPABILITIES'));
    capHead.appendChild(createEl(doc, 'span', 'dm-morph-mono-sm', caps.contract_version));
    capCard.appendChild(capHead);

    const availableList = createEl(doc, 'div', 'dm-cap-list');
    const unavailableList = createEl(doc, 'div', 'dm-cap-list dm-cap-list--unavailable');
    let hasUnavailableCloud = false;

    for (const [key, entry] of Object.entries(caps.capabilities || {})) {
      const isCloudBlocked = entry.status === 'unavailable_in_hosted_cloud';
      const item = createEl(doc, 'div', 'dm-cap-row' + (isCloudBlocked ? ' dm-cap-row--blocked' : ''));
      item.setAttribute('data-capability', key);
      item.setAttribute('data-capability-status', entry.status);
      const top = createEl(doc, 'div', 'dm-cap-row-top');
      top.appendChild(createEl(doc, 'span', 'dm-cap-label', entry.label));
      const pillTone = entry.status === 'available'
        ? 'emerald'
        : (entry.status === 'fallback_2d' ? 'cyan' : (isCloudBlocked ? 'slate' : 'amber'));
      const pillText = isCloudBlocked
        ? 'Unavailable in Hosted Cloud'
        : (entry.status === 'available' ? 'Available' : (entry.status === 'fallback_2d' ? '2D Fallback' : 'Unavailable'));
      top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pillTone, pillText));
      item.appendChild(top);
      item.appendChild(createEl(doc, 'div', 'dm-cap-detail', entry.detail));
      if (isCloudBlocked) {
        hasUnavailableCloud = true;
        unavailableList.appendChild(item);
      } else {
        availableList.appendChild(item);
      }
    }

    capCard.appendChild(availableList);
    if (hasUnavailableCloud) {
      capCard.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow dm-cap-divider', 'UNAVAILABLE IN HOSTED CLOUD'));
      capCard.appendChild(unavailableList);
      const desktopBox = createEl(doc, 'div', 'dm-amnion-desktop-handoff');
      desktopBox.setAttribute('data-hosted-capability-boundary', 'true');
      desktopBox.appendChild(createEl(doc, 'div', 'dm-amnion-desktop-title', HOSTED_CAPABILITY_BOUNDARY));
      desktopBox.appendChild(createEl(doc, 'p', 'dm-morph-muted', 'Hosted Darkmatter operates strictly over authorized source-free Cloud projections with zero implied hosted agent execution.'));
      capCard.appendChild(desktopBox);
    }
    parent.appendChild(capCard);
  }

  function renderHostedAmnionDrawer() {
    const scene = state.morphScene || rebuildMorphScene();
    const ent = getSelectedMorphEntity();
    const panel = createEl(doc, 'aside', 'dm-amnion-panel dm-amnion-panel--hosted');
    panel.setAttribute('data-panel', 'amnion');
    panel.setAttribute('data-amnion-surface', 'cloud_hosted');
    panel.setAttribute('aria-label', 'Contextual Amnion (Hosted Cloud Read-Only)');

    const head = createEl(doc, 'div', 'dm-amnion-head');
    const headLeft = createEl(doc, 'div', 'dm-amnion-head-left');
    headLeft.appendChild(createEl(doc, 'span', 'dm-amnion-title', 'Amnion'));
    headLeft.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--cyan', 'Hosted Cloud'));
    head.appendChild(headLeft);

    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close Contextual Amnion');
    closeBtn.addEventListener('click', () => toggleAmnion(false));
    head.appendChild(closeBtn);
    panel.appendChild(head);

    const body = createEl(doc, 'div', 'dm-amnion-body');
    renderHostedAmnionContent(body, scene, ent, { compact: false });
    panel.appendChild(body);
    return panel;
  }

  function renderMorphogenesisInspector(scene, ent) {
    const panel = createEl(doc, 'aside', 'dm-morph-inspector dm-morph-inspector--floating');
    panel.setAttribute('aria-label', 'Provenance, Re-entry Delta, and Amnion inspector');
    panel.setAttribute('data-morph-inspector', 'true');

    const headRow = createEl(doc, 'div', 'dm-morph-inspector-head');
    const tabBar = createEl(doc, 'div', 'dm-morph-tabs');
    tabBar.setAttribute('role', 'tablist');
    const tabs = [
      { id: 'inspect', label: 'Inspect' },
      { id: 'reentry', label: 'Re-entry Δ' },
      { id: 'amnion', label: 'Amnion' },
    ];
    for (const t of tabs) {
      const btn = createEl(doc, 'button', 'dm-morph-tab' + (state.morphInspectorTab === t.id ? ' is-active' : ''), t.label);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-inspector-tab', t.id);
      btn.setAttribute('aria-selected', String(state.morphInspectorTab === t.id));
      btn.addEventListener('click', () => {
        state.morphInspectorTab = t.id;
        renderWorkspaceOnly();
      });
      tabBar.appendChild(btn);
    }
    headRow.appendChild(tabBar);

    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon dm-morph-insp-close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close specimen inspector');
    closeBtn.addEventListener('click', () => {
      state.morphInspectorOpen = false;
      renderWorkspaceOnly();
    });
    headRow.appendChild(closeBtn);
    panel.appendChild(headRow);

    const body = createEl(doc, 'div', 'dm-morph-inspector-body');

    if (state.morphInspectorTab === 'amnion') {
      renderHostedAmnionContent(body, scene, ent, { compact: true });
      panel.appendChild(body);
      return panel;
    }

    if (state.morphInspectorTab === 'reentry') {
      const re = state.reentryData || { status: 'unavailable', observation_status: 'incomplete_observation', unavailable: true };
      const reCard = createEl(doc, 'section', 'dm-morph-card');
      reCard.setAttribute('data-reentry-status', re.status || 'unavailable');
      const reHead = createEl(doc, 'div', 'dm-morph-card-head');
      reHead.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'SUPERVISORY RE-ENTRY Δ'));
      const isOk = re.status === 'ok' && !re.unavailable;
      reHead.appendChild(createEl(doc, 'span', 'dm-badge ' + (isOk ? 'dm-badge--emerald' : 'dm-badge--amber'),
        isOk ? 'Kernel Observed' : 'Incomplete Observation'
      ));
      reCard.appendChild(reHead);

      if (!isOk) {
        reCard.appendChild(createEl(doc, 'div', 'dm-morph-callout dm-morph-callout--amber',
          'Supervisory Re-entry unavailable on this endpoint (incomplete_observation). No empty delta is fabricated.'
        ));
        if (re.reason) {
          reCard.appendChild(createEl(doc, 'p', 'dm-morph-muted', String(re.reason)));
        }
        const retryBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle', state.reentryLoading ? 'Checking...' : 'Retry Re-entry Probe');
        retryBtn.type = 'button';
        retryBtn.disabled = state.reentryLoading;
        retryBtn.addEventListener('click', () => refreshReentry());
        reCard.appendChild(retryBtn);
      } else {
        const summary = re.summary || {};
        const counts = [
          ['Actionable Human', summary.actionable_human_dependencies || 0, 'rose'],
          ['Invalidated Proofs', summary.invalidated_proofs || 0, 'amber'],
          ['Material Decisions', summary.material_decisions || 0, 'violet'],
          ['Obligation Deltas', summary.obligation_deltas || 0, 'cyan'],
        ];
        const grid = createEl(doc, 'div', 'dm-morph-stat-grid');
        for (const [label, val, tone] of counts) {
          const box = createEl(doc, 'div', 'dm-morph-stat');
          box.appendChild(createEl(doc, 'span', 'dm-morph-stat-val dm-tone--' + tone, String(val)));
          box.appendChild(createEl(doc, 'span', 'dm-morph-stat-lbl', label));
          grid.appendChild(box);
        }
        reCard.appendChild(grid);
        const markers = Array.isArray(re.markers) ? re.markers : [];
        if (markers.length > 0) {
          for (const m of markers.slice(0, 8)) {
            const mg = MORPH_REENTRY_GRAMMAR[m.kind || m.marker] || MORPH_REENTRY_GRAMMAR.material_decision;
            const row = createEl(doc, 'button', 'dm-morph-neighbor-btn');
            row.type = 'button';
            row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + mg.tone, mg.glyph));
            row.appendChild(createEl(doc, 'span', 'dm-morph-neighbor-title', String(m.summary || m.canonical_id || m.entity_id || mg.label)));
            row.addEventListener('click', () => {
              const target = (scene.entities || []).find((e) => e.canonical_id === m.canonical_id || e.id === m.entity_id);
              if (target) {
                state.morphSelectedId = target.canonical_id;
                state.morphInspectorTab = 'inspect';
                renderWorkspaceOnly();
              }
            });
            reCard.appendChild(row);
          }
        } else {
          reCard.appendChild(createEl(doc, 'p', 'dm-morph-muted', 'Kernel supervisory delta reported quiet evolution for the observed baseline.'));
        }
      }
      body.appendChild(reCard);
      panel.appendChild(body);
      return panel;
    }

    if (ent) {
      const authG = MORPH_AUTHORITY_GRAMMAR[ent.authority_class] || MORPH_AUTHORITY_GRAMMAR.service_metadata;
      const epiG = MORPH_EPISTEMIC_GRAMMAR[ent.epistemic_badge] || MORPH_EPISTEMIC_GRAMMAR.advisory;
      const subj = ent.subject_ref || createSubjectRef(scene, ent);

      const headCard = createEl(doc, 'section', 'dm-morph-card');
      const badges = createEl(doc, 'div', 'dm-morph-badge-row');
      badges.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--cyan', authG.glyph + ' ' + authG.label));
      badges.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + epiG.tone, epiG.glyph + ' ' + epiG.label));
      headCard.appendChild(badges);
      headCard.appendChild(createEl(doc, 'h3', 'dm-morph-entity-title', ent.title));
      if (ent.subtitle) headCard.appendChild(createEl(doc, 'div', 'dm-morph-entity-sub', ent.subtitle));

      const paTone = ent.proof_applicability === 'candidate_bound_verified'
        ? 'emerald'
        : (ent.proof_applicability === 'stale_or_superseded' ? 'amber' : 'slate');
      const paRow = createEl(doc, 'div', 'dm-morph-proof-row');
      paRow.appendChild(createEl(doc, 'span', 'dm-morph-eyebrow', 'PROOF APPLICABILITY'));
      paRow.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + paTone, ent.proof_applicability.replace(/_/g, ' ')));
      headCard.appendChild(paRow);

      const dl = createEl(doc, 'dl', 'dm-morph-dl');
      const regObj = scene.topology && scene.topology.regions ? scene.topology.regions.find((r) => r.id === ent.regionId) : null;
      const fields = [
        ['Canonical ID', subj ? subj.canonical_id : ent.canonical_id],
        ['Perspective', scene.perspective === 'codebase' ? 'Codebase' : 'Governance'],
        ['Region', regObj ? regObj.label : 'Specimen'],
        ['Revision', truncateText(subj ? subj.revision : ent.revision, 22)],
        ['Coverage', (subj ? subj.coverage : ent.coverage) + ' · ' + (subj ? subj.freshness : ent.freshness)],
        ['Carrier', (ent.provenance && ent.provenance.carrier) || 'cloud_snapshot'],
      ];
      if (ent.kind === 'source_component' && ent.fields) {
        if (ent.fields.file_count) fields.push(['Files', String(ent.fields.file_count)]);
        if (ent.fields.source_bytes) fields.push(['Mass', Math.max(1, Math.round(ent.fields.source_bytes / 1024)) + ' KB']);
      }
      for (const [k, v] of fields) {
        dl.appendChild(createEl(doc, 'dt', '', k));
        dl.appendChild(createEl(doc, 'dd', '', v));
      }
      headCard.appendChild(dl);

      const amnionCta = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-morph-full-btn', 'Open in Contextual Amnion');
      amnionCta.type = 'button';
      amnionCta.addEventListener('click', () => {
        state.amnionOpen = true;
        render();
      });
      headCard.appendChild(amnionCta);
      body.appendChild(headCard);

      const neighborIds = new Set();
      for (const edge of scene.edges || []) {
        if (edge.from === ent.canonical_id) neighborIds.add(edge.to);
        if (edge.to === ent.canonical_id) neighborIds.add(edge.from);
      }
      if (neighborIds.size > 0) {
        const nCard = createEl(doc, 'section', 'dm-morph-card');
        nCard.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow', 'CONNECTED LINEAGE (' + neighborIds.size + ')'));
        for (const nid of Array.from(neighborIds).slice(0, 6)) {
          const target = (scene.entities || []).find((e) => e.canonical_id === nid);
          if (!target) continue;
          const tg = MORPH_AUTHORITY_GRAMMAR[target.authority_class] || MORPH_AUTHORITY_GRAMMAR.service_metadata;
          const nBtn = createEl(doc, 'button', 'dm-morph-neighbor-btn');
          nBtn.type = 'button';
          nBtn.appendChild(createEl(doc, 'span', 'dm-morph-glyph', tg.glyph));
          nBtn.appendChild(createEl(doc, 'span', 'dm-morph-neighbor-title', truncateText(target.title, 28)));
          nBtn.addEventListener('click', () => {
            state.morphSelectedId = target.canonical_id;
            renderWorkspaceOnly();
          });
          nCard.appendChild(nBtn);
        }
        body.appendChild(nCard);
      }
    }

    const epi = scene.epistemic_summary || { verified_head_bound: 0, actionable_attention: 0, in_progress_operational: 0, advisory_and_derived: 0 };
    const epiCard = createEl(doc, 'section', 'dm-morph-card');
    epiCard.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow', '4-BUCKET EPISTEMIC SUMMARY'));
    const statGrid = createEl(doc, 'div', 'dm-morph-stat-grid');
    const buckets = [
      ['Verified', epi.verified_head_bound, 'emerald'],
      ['Attention', epi.actionable_attention, 'rose'],
      ['Operational', epi.in_progress_operational, 'cyan'],
      ['Advisory', epi.advisory_and_derived, 'slate'],
    ];
    for (const [label, val, tone] of buckets) {
      const box = createEl(doc, 'div', 'dm-morph-stat');
      box.appendChild(createEl(doc, 'span', 'dm-morph-stat-val dm-tone--' + tone, String(val)));
      box.appendChild(createEl(doc, 'span', 'dm-morph-stat-lbl', label));
      statGrid.appendChild(box);
    }
    epiCard.appendChild(statGrid);
    body.appendChild(epiCard);

    panel.appendChild(body);
    return panel;
  }

  function renderMorphogenesisLens(workspaceNode) {
    destroyMorphRenderer();
    if (state.zoomLevel === 0) {
      renderHorizonZoom0(workspaceNode);
      return;
    }

    const scene = rebuildMorphScene();
    const selectedEnt = getSelectedMorphEntity();

    const shell = createEl(doc, 'div', 'dm-morph-shell dm-morph-shell--mineral');
    shell.setAttribute('data-lens-view', 'morphogenesis');
    shell.setAttribute('data-morph-mode', state.morphMode);
    shell.setAttribute('data-morph-perspective', scene.perspective);
    shell.setAttribute('data-presentation-contract', PRESENTATION_CONTRACT_VERSION);

    const stageWrap = createEl(doc, 'div', 'dm-morph-stage dm-morph-stage--fullbleed');

    function buildMorphViewState(extra) {
      return Object.assign({
        mode: state.morphMode,
        perspective: scene.perspective,
        sliceAxis: state.morphSliceAxis,
        sliceOffset: state.morphSliceOffset,
        xray: state.morphXRay,
        explode: state.morphExplode,
        stratumTint: state.morphStratumTint,
        quality: state.morphQuality,
        yaw: state.morphYaw,
        pitch: state.morphPitch,
        distance: state.morphDistance,
        panX: state.morphPanX,
        panY: state.morphPanY,
        selectedId: state.morphSelectedId,
        hoveredId: state.morphHoveredId,
      }, extra || {});
    }

    // 1. Floating Top-Left Hairline Chrome: Codebase | Governance Perspective Switcher + Honest Fallback Notice
    const floatTL = createEl(doc, 'div', 'dm-morph-float-tl');
    const perspSeg = createEl(doc, 'div', 'dm-morph-hairline-seg');
    perspSeg.setAttribute('role', 'group');
    perspSeg.setAttribute('aria-label', 'Specimen perspective');

    const perspDefs = [
      { id: 'codebase', label: 'Codebase' },
      { id: 'governance', label: 'Governance' },
    ];
    for (const p of perspDefs) {
      const active = scene.perspective === p.id;
      const btn = createEl(doc, 'button', 'dm-morph-hairline-btn' + (active ? ' is-active' : ''), p.label);
      btn.type = 'button';
      btn.setAttribute('data-perspective-btn', p.id);
      btn.setAttribute('aria-pressed', String(active));
      if (p.id === 'codebase' && !scene.has_codebase_projection) {
        btn.title = 'Source-free structural projection not yet published for this repository';
      }
      btn.addEventListener('click', () => {
        state.morphPerspective = p.id;
        state.morphPerspectiveUserChosen = true;
        state.morphDistance = null;
        renderWorkspaceOnly();
      });
      perspSeg.appendChild(btn);
    }
    floatTL.appendChild(perspSeg);

    if (scene.perspective_fallback_notice) {
      const fbChip = createEl(doc, 'span', 'dm-morph-fallback-chip', scene.perspective_fallback_notice);
      fbChip.setAttribute('data-perspective-fallback-notice', 'true');
      fbChip.setAttribute('role', 'status');
      floatTL.appendChild(fbChip);
    }
    stageWrap.appendChild(floatTL);

    // 2. Floating Top-Right Hairline Chrome: Progressively Disclosed Instruments (collapsed by default!) + Engine Badge
    const floatTR = createEl(doc, 'div', 'dm-morph-float-tr');

    const instrBtn = createEl(doc, 'button', 'dm-morph-hairline-pill' + (state.morphInstrumentsOpen ? ' is-active' : ''), 'Instruments');
    instrBtn.type = 'button';
    instrBtn.setAttribute('data-action', 'morph-instruments-toggle');
    instrBtn.setAttribute('aria-expanded', String(state.morphInstrumentsOpen));
    instrBtn.addEventListener('click', () => {
      state.morphInstrumentsOpen = !state.morphInstrumentsOpen;
      renderWorkspaceOnly();
    });
    floatTR.appendChild(instrBtn);

    const engineBadge = createEl(doc, 'span', 'dm-morph-engine-pill', 'WebGL2 · Mineral');
    engineBadge.setAttribute('data-morph-engine-badge', 'true');
    floatTR.appendChild(engineBadge);

    if (state.morphInstrumentsOpen) {
      const pop = createEl(doc, 'div', 'dm-morph-instruments-popover');
      pop.setAttribute('data-instruments-popover', 'true');

      // Representation Mode
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow', 'REPRESENTATION'));
      const modeSeg = createEl(doc, 'div', 'dm-morph-seg');
      modeSeg.setAttribute('role', 'group');
      modeSeg.setAttribute('aria-label', 'Specimen representation mode');
      const modeLabels = { mesh: 'Mineral', voxel: 'Volumetric', decompose: 'Decompose', schematic: 'Schematic', structure: 'Structure' };
      for (const m of MORPHOGENESIS_MODES) {
        const btn = createEl(doc, 'button', 'dm-morph-seg-btn' + (state.morphMode === m ? ' is-active' : ''), modeLabels[m]);
        btn.type = 'button';
        btn.setAttribute('data-morph-mode-btn', m);
        btn.setAttribute('aria-pressed', String(state.morphMode === m));
        btn.addEventListener('click', () => {
          state.morphMode = m;
          renderWorkspaceOnly();
        });
        modeSeg.appendChild(btn);
      }
      pop.appendChild(modeSeg);

      // Slice Axis & Slider
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow dm-cap-divider', 'SURGICAL SLICE'));
      const sliceRow = createEl(doc, 'div', 'dm-morph-ctrl-group');
      const sliceSeg = createEl(doc, 'div', 'dm-morph-seg dm-morph-seg--compact');
      for (const ax of MORPHOGENESIS_SLICE_AXES) {
        const btn = createEl(doc, 'button', 'dm-morph-seg-btn' + (state.morphSliceAxis === ax ? ' is-active' : ''), ax === 'off' ? 'Off' : ax.toUpperCase());
        btn.type = 'button';
        btn.setAttribute('data-slice-axis', ax);
        btn.setAttribute('aria-pressed', String(state.morphSliceAxis === ax));
        btn.addEventListener('click', () => {
          state.morphSliceAxis = ax;
          renderWorkspaceOnly();
        });
        sliceSeg.appendChild(btn);
      }
      sliceRow.appendChild(sliceSeg);
      if (state.morphSliceAxis !== 'off') {
        const slider = createEl(doc, 'input', 'dm-morph-slider');
        slider.type = 'range';
        slider.min = '-100';
        slider.max = '100';
        slider.value = String(Math.round((state.morphSliceOffset || 0) * 100));
        slider.setAttribute('aria-label', 'Slice plane position');
        slider.addEventListener('input', (e) => {
          state.morphSliceOffset = Number(e.target.value) / 100;
          if (morphRenderer) {
            morphRenderer.renderFrame(scene, buildMorphViewState(), state.theme);
          }
        });
        sliceRow.appendChild(slider);
      }
      pop.appendChild(sliceRow);

      // Optics & Quality
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow dm-cap-divider', 'OPTICS & QUALITY'));
      const fxRow = createEl(doc, 'div', 'dm-morph-ctrl-group');
      const xrayBtn = createEl(doc, 'button', 'dm-morph-pill-btn' + (state.morphXRay ? ' is-active' : ''), 'X-Ray');
      xrayBtn.type = 'button';
      xrayBtn.setAttribute('data-action', 'morph-xray');
      xrayBtn.setAttribute('aria-pressed', String(state.morphXRay));
      xrayBtn.addEventListener('click', () => {
        state.morphXRay = !state.morphXRay;
        renderWorkspaceOnly();
      });
      fxRow.appendChild(xrayBtn);

      const explodeBtn = createEl(doc, 'button', 'dm-morph-pill-btn' + (state.morphExplode ? ' is-active' : ''), 'Explode');
      explodeBtn.type = 'button';
      explodeBtn.setAttribute('data-action', 'morph-explode');
      explodeBtn.setAttribute('aria-pressed', String(state.morphExplode));
      explodeBtn.addEventListener('click', () => {
        state.morphExplode = !state.morphExplode;
        renderWorkspaceOnly();
      });
      fxRow.appendChild(explodeBtn);

      const resetCamBtn = createEl(doc, 'button', 'dm-morph-pill-btn', 'Reset View');
      resetCamBtn.type = 'button';
      resetCamBtn.addEventListener('click', () => {
        state.morphYaw = 0.54;
        state.morphPitch = 0.38;
        state.morphDistance = morphRenderer ? morphRenderer.getBaseDistance() : 11.2;
        state.morphPanX = 0;
        state.morphPanY = 0;
        if (morphRenderer) morphRenderer.renderFrame(scene, buildMorphViewState(), state.theme);
      });
      fxRow.appendChild(resetCamBtn);
      pop.appendChild(fxRow);

      const qualRow = createEl(doc, 'div', 'dm-morph-ctrl-group');
      const qualSel = createEl(doc, 'select', 'dm-morph-select');
      qualSel.setAttribute('aria-label', 'Renderer quality');
      qualSel.setAttribute('data-morph-quality', 'true');
      for (const [val, lbl] of [['high', 'High'], ['balanced', 'Balanced'], ['low', 'Low'], ['fallback_2d', '2D Fallback']]) {
        const opt = createEl(doc, 'option', '', lbl);
        opt.value = val;
        if (state.morphQuality === val) opt.selected = true;
        qualSel.appendChild(opt);
      }
      qualSel.addEventListener('change', (e) => {
        state.morphQuality = String(e.target.value || 'high');
        renderWorkspaceOnly();
      });
      qualRow.appendChild(qualSel);

      const inspBtn = createEl(doc, 'button', 'dm-morph-pill-btn' + (state.morphInspectorOpen && state.morphInspectorTab === 'inspect' ? ' is-active' : ''), 'Inspect');
      inspBtn.type = 'button';
      inspBtn.addEventListener('click', () => {
        state.morphInspectorTab = 'inspect';
        state.morphInspectorOpen = true;
        state.morphInstrumentsOpen = false;
        renderWorkspaceOnly();
      });
      qualRow.appendChild(inspBtn);

      const reBtn = createEl(doc, 'button', 'dm-morph-pill-btn' + (state.morphInspectorOpen && state.morphInspectorTab === 'reentry' ? ' is-active' : ''), 'Re-entry Δ');
      reBtn.type = 'button';
      reBtn.addEventListener('click', () => {
        state.morphInspectorTab = 'reentry';
        state.morphInspectorOpen = true;
        state.morphInstrumentsOpen = false;
        renderWorkspaceOnly();
      });
      qualRow.appendChild(reBtn);
      pop.appendChild(qualRow);

      floatTR.appendChild(pop);
    }
    stageWrap.appendChild(floatTR);

    // 3. Main Specimen Canvas or Keyboard-Accessible WAI-ARIA Structure Tree
    const scaleBadge = createEl(doc, 'span', 'dm-morph-scale-pill', 'Macro');
    scaleBadge.setAttribute('data-morph-scale-badge', 'true');

    if (state.morphMode === 'structure') {
      engineBadge.textContent = 'ARIA Structure';
      const structWrap = createEl(doc, 'div', 'dm-morph-structure dm-morph-structure--mineral');
      structWrap.setAttribute('role', 'tree');
      structWrap.setAttribute('aria-label', 'Topology-driven specimen regions and entities');

      const regions = (scene.topology && Array.isArray(scene.topology.regions) && scene.topology.regions.length > 0)
        ? scene.topology.regions
        : [{ id: 'region:all', label: scene.perspective === 'codebase' ? 'Codebase Modules' : 'Governance Entities', groupingBasis: 'observed', constituentIds: scene.entities.map((e) => e.canonical_id) }];
      const entById = new Map(scene.entities.map((e) => [e.canonical_id, e]));

      for (const reg of regions) {
        const items = (reg.constituentIds || []).map((id) => entById.get(id)).filter(Boolean);
        const group = createEl(doc, 'section', 'dm-morph-struct-stage');
        group.setAttribute('role', 'treeitem');
        group.setAttribute('aria-expanded', 'true');
        const gHead = createEl(doc, 'div', 'dm-morph-struct-head');
        gHead.appendChild(createEl(doc, 'span', 'dm-morph-struct-code', reg.label || 'Region'));
        gHead.appendChild(createEl(doc, 'span', 'dm-morph-muted', String(reg.groupingBasis || 'topology').replace(/_/g, ' ') + ' · ' + items.length));
        group.appendChild(gHead);

        const list = createEl(doc, 'div', 'dm-morph-struct-list');
        list.setAttribute('role', 'group');
        for (const ent of items) {
          const authG = MORPH_AUTHORITY_GRAMMAR[ent.authority_class] || MORPH_AUTHORITY_GRAMMAR.service_metadata;
          const epiG = MORPH_EPISTEMIC_GRAMMAR[ent.epistemic_badge] || MORPH_EPISTEMIC_GRAMMAR.advisory;
          const row = createEl(doc, 'button', 'dm-morph-struct-row' + (ent.canonical_id === state.morphSelectedId ? ' is-selected' : ''));
          row.type = 'button';
          row.setAttribute('role', 'treeitem');
          row.setAttribute('aria-selected', String(ent.canonical_id === state.morphSelectedId));
          row.appendChild(createEl(doc, 'span', 'dm-morph-glyph', authG.glyph));
          row.appendChild(createEl(doc, 'span', 'dm-morph-struct-title', ent.title));
          row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + epiG.tone, epiG.glyph + ' ' + epiG.label));
          row.addEventListener('click', () => {
            state.morphSelectedId = ent.canonical_id;
            state.morphInspectorOpen = true;
            renderWorkspaceOnly();
          });
          list.appendChild(row);
        }
        group.appendChild(list);
        structWrap.appendChild(group);
      }
      stageWrap.appendChild(structWrap);
    } else {
      const glCanvas = createEl(doc, 'canvas', 'dm-morph-canvas');
      glCanvas.setAttribute('data-morph-canvas', 'true');
      glCanvas.setAttribute('aria-label', 'Interactive 3D Intrinsic Mineral Manifold Specimen');
      glCanvas.tabIndex = 0;

      const hudCanvas = createEl(doc, 'canvas', 'dm-morph-hud-canvas');
      hudCanvas.setAttribute('aria-hidden', 'true');

      stageWrap.appendChild(glCanvas);
      stageWrap.appendChild(hudCanvas);

      // Accessible summary index for keyboard & screen-reader discovery
      const srSummary = createEl(doc, 'div', 'dm-morph-sr-index');
      srSummary.setAttribute('aria-live', 'polite');
      const names = scene.entities.slice(0, 14).map((e) => e.title).join(' · ');
      srSummary.textContent = (scene.source.repository || 'Repository') + ' · ' + scene.perspective + ' · ' + names;
      stageWrap.appendChild(srSummary);

      morphRenderer = createMorphogenesisRenderer(glCanvas, hudCanvas, {
        initialQuality: state.morphQuality,
        onWebGLStatusChange(info) {
          state.morphWebGLActive = Boolean(info && info.webglActive);
          state.morphWebGLLost = Boolean(info && info.contextLost);
          const usingGpu = state.morphWebGLActive && state.morphQuality !== 'fallback_2d' && !state.morphWebGLLost;
          engineBadge.textContent = usingGpu
            ? 'WebGL2 · Mineral'
            : (state.morphWebGLLost ? '2D Fallback · Context Lost' : '2D Fallback');
        },
      });

      const usingGpuNow = morphRenderer.isWebGL2Active() && state.morphQuality !== 'fallback_2d';
      state.morphWebGLActive = morphRenderer.isWebGL2Active();
      engineBadge.textContent = usingGpuNow ? 'WebGL2 · Mineral' : '2D Fallback';

      const drawNow = (extra) => {
        if (!morphRenderer) return;
        const info = morphRenderer.renderFrame(scene, buildMorphViewState(extra), state.theme);
        if (state.morphDistance === null && morphRenderer.getBaseDistance) {
          state.morphDistance = morphRenderer.getBaseDistance();
        }
        const lod = (info && info.lod) || morphRenderer.getLOD();
        if (lod && lod.level) {
          state.morphScaleLevel = lod.level;
          scaleBadge.textContent = lod.level.charAt(0).toUpperCase() + lod.level.slice(1);
        }
      };
      drawNow({ refitCamera: state.morphDistance === null });
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => drawNow());
      }

      let dragging = false;
      let moved = false;
      let lastX = 0;
      let lastY = 0;

      glCanvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        moved = false;
        lastX = e.clientX || 0;
        lastY = e.clientY || 0;
        if (typeof glCanvas.setPointerCapture === 'function' && e.pointerId !== undefined) {
          try { glCanvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
      });

      glCanvas.addEventListener('pointermove', (e) => {
        const cx = e.clientX || 0;
        const cy = e.clientY || 0;
        if (dragging) {
          const dx = cx - lastX;
          const dy = cy - lastY;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          lastX = cx;
          lastY = cy;
          if (e.shiftKey) {
            state.morphPanX -= dx * 0.012;
            state.morphPanY += dy * 0.012;
          } else {
            state.morphYaw -= dx * 0.008;
            state.morphPitch = Math.max(-1.15, Math.min(1.15, state.morphPitch + dy * 0.007));
          }
          drawNow();
          return;
        }
        if (morphRenderer && typeof glCanvas.getBoundingClientRect === 'function') {
          const rect = glCanvas.getBoundingClientRect();
          const hit = morphRenderer.pickAt(cx - rect.left, cy - rect.top);
          const nextHover = hit ? hit.canonical_id : '';
          if (nextHover !== state.morphHoveredId) {
            state.morphHoveredId = nextHover;
            glCanvas.style.cursor = nextHover ? 'pointer' : 'grab';
            drawNow();
          }
        }
      });

      glCanvas.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;
        if (!moved && morphRenderer && typeof glCanvas.getBoundingClientRect === 'function') {
          const rect = glCanvas.getBoundingClientRect();
          const hit = morphRenderer.pickAt((e.clientX || 0) - rect.left, (e.clientY || 0) - rect.top);
          if (hit) {
            state.morphSelectedId = hit.canonical_id;
            if (state.amnionOpen) {
              render();
            } else {
              state.morphInspectorOpen = true;
              renderWorkspaceOnly();
            }
          }
        }
      });

      glCanvas.addEventListener('wheel', (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const delta = (e && e.deltaY) ? e.deltaY : 0;
        const curDist = state.morphDistance || (morphRenderer ? morphRenderer.getBaseDistance() : 11.2);
        state.morphDistance = Math.max(1.8, Math.min(24.0, curDist + delta * 0.01));
        drawNow();
      }, { passive: false });

      glCanvas.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { state.morphYaw += 0.14; drawNow(); }
        else if (e.key === 'ArrowRight') { state.morphYaw -= 0.14; drawNow(); }
        else if (e.key === 'ArrowUp') { state.morphPitch = Math.min(1.15, state.morphPitch + 0.10); drawNow(); }
        else if (e.key === 'ArrowDown') { state.morphPitch = Math.max(-1.15, state.morphPitch - 0.10); drawNow(); }
        else if (e.key === '0') {
          state.morphYaw = 0.54;
          state.morphPitch = 0.38;
          state.morphDistance = morphRenderer ? morphRenderer.getBaseDistance() : 11.2;
          state.morphPanX = 0;
          state.morphPanY = 0;
          drawNow();
        }
      });
    }

    // 4. Floating Sleek Inspector Card (only when explicitly opened & Amnion drawer is not occupying the right edge)
    if (state.morphInspectorOpen && !(state.amnionOpen && !amnionCtrl)) {
      stageWrap.appendChild(renderMorphogenesisInspector(scene, selectedEnt));
    }

    // 5. Whisper-Quiet Floating Bottom Bar: Semantic Scale + Temporal/Revision Scrubber + Coverage Pill
    const bottomBar = createEl(doc, 'div', 'dm-morph-float-bottom');

    const scaleGrp = createEl(doc, 'div', 'dm-morph-bottom-grp');
    scaleGrp.appendChild(scaleBadge);
    const regionCount = (scene.topology && Array.isArray(scene.topology.regions)) ? scene.topology.regions.length : 0;
    const unitWord = scene.perspective === 'codebase' ? 'modules' : 'records';
    scaleGrp.appendChild(createEl(doc, 'span', 'dm-morph-mono-sm',
      scene.entities.length + ' ' + unitWord + ' · ' + regionCount + ' regions'
    ));
    bottomBar.appendChild(scaleGrp);

    const tl = scene.timeline || { events: [], revisions: [], min_seq: 0, max_seq: 0, active_seq: null };
    const tlGrp = createEl(doc, 'div', 'dm-morph-tl-group');
    if (scene.perspective === 'codebase' && tl.revisions && tl.revisions.length > 0) {
      const revs = tl.revisions;
      const curIdx = Math.max(0, revs.findIndex((r) => r.sha === tl.selected_rev || (r.short_sha && tl.selected_rev && tl.selected_rev.startsWith(r.short_sha))));
      const activeIdx = curIdx >= 0 ? curIdx : revs.length - 1;
      if (revs.length > 1) {
        const revSlider = createEl(doc, 'input', 'dm-morph-slider dm-morph-slider--wide');
        revSlider.type = 'range';
        revSlider.min = '0';
        revSlider.max = String(revs.length - 1);
        revSlider.value = String(activeIdx);
        revSlider.setAttribute('aria-label', 'Published accepted revision scrubber');
        revSlider.addEventListener('change', (e) => {
          const idx = Math.max(0, Math.min(revs.length - 1, Number(e.target.value)));
          const chosen = revs[idx];
          if (chosen && (chosen.sha || chosen.short_sha)) {
            setManifoldRev(chosen.sha || chosen.short_sha);
          }
        });
        tlGrp.appendChild(revSlider);
      }
      const activeRev = revs[activeIdx] || revs[revs.length - 1];
      const shortSha = (activeRev && (activeRev.short_sha || String(activeRev.sha || '').slice(0, 8))) || String(tl.selected_rev || '').slice(0, 8) || 'HEAD';
      tlGrp.appendChild(createEl(doc, 'span', 'dm-morph-mono-sm', shortSha + ' · ' + scene.published_revisions_count + ' published rev' + (scene.published_revisions_count === 1 ? '' : 's')));
    } else if (tl.events.length > 0) {
      const scrubber = createEl(doc, 'input', 'dm-morph-slider dm-morph-slider--wide');
      scrubber.type = 'range';
      scrubber.min = String(tl.min_seq || 1);
      scrubber.max = String(tl.max_seq || tl.events.length);
      scrubber.value = String(tl.active_seq !== null ? tl.active_seq : (tl.max_seq || tl.events.length));
      scrubber.setAttribute('aria-label', 'Stream-local event sequence scrubber');
      scrubber.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        state.scrubSeq = val >= (tl.max_seq || tl.events.length) ? null : val;
        renderWorkspaceOnly();
      });
      tlGrp.appendChild(scrubber);
      const seqLbl = tl.active_seq !== null
        ? ('seq ' + tl.active_seq + ' / ' + tl.max_seq)
        : ('Live · ' + tl.events.length + ' events');
      tlGrp.appendChild(createEl(doc, 'span', 'dm-morph-mono-sm', seqLbl));
    } else {
      tlGrp.appendChild(createEl(doc, 'span', 'dm-morph-mono-sm', state.frozen ? 'Frozen · 0 stream events' : 'Live · Read-Only Cloud'));
    }
    bottomBar.appendChild(tlGrp);

    const covGrp = createEl(doc, 'div', 'dm-morph-cov-group');
    const covLabel = scene.has_codebase_projection
      ? ('Cloud · ' + scene.published_revisions_count + ' rev' + (scene.published_revisions_count === 1 ? '' : 's'))
      : 'Cloud · Source-Free';
    const covBtn = createEl(doc, 'button', 'dm-morph-hairline-pill' + (state.morphCoverageOpen ? ' is-active' : ''), covLabel);
    covBtn.type = 'button';
    covBtn.setAttribute('data-action', 'morph-coverage-toggle');
    covBtn.setAttribute('aria-expanded', String(state.morphCoverageOpen));
    covBtn.addEventListener('click', () => {
      state.morphCoverageOpen = !state.morphCoverageOpen;
      renderWorkspaceOnly();
    });
    covGrp.appendChild(covBtn);

    if (state.morphCoverageOpen) {
      const pop = createEl(doc, 'div', 'dm-morph-coverage-popover');
      pop.setAttribute('data-coverage-popover', 'true');
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow', 'CLOUD HISTORICAL COVERAGE'));
      pop.appendChild(createEl(doc, 'p', 'dm-morph-copy', scene.coverage.historical_coverage_note));
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow dm-cap-divider', 'OBSERVED CLOUD DOMAINS'));
      pop.appendChild(createEl(doc, 'div', 'dm-morph-mono-sm', scene.coverage.observed_domains.join(' · ')));
      pop.appendChild(createEl(doc, 'div', 'dm-morph-eyebrow dm-cap-divider', 'UNAVAILABLE DOMAINS (DISCLOSED)'));
      for (const ud of scene.coverage.unavailable_domains) {
        const row = createEl(doc, 'div', 'dm-morph-cov-unavail');
        row.appendChild(createEl(doc, 'strong', '', ud.label + ' (' + ud.id + ')'));
        row.appendChild(createEl(doc, 'div', 'dm-morph-muted', ud.reason));
        pop.appendChild(row);
      }
      covGrp.appendChild(pop);
    }
    bottomBar.appendChild(covGrp);
    stageWrap.appendChild(bottomBar);

    shell.appendChild(stageWrap);
    workspaceNode.appendChild(shell);
  }

  function renderWorkspaceOnly() {
    if (!workspaceRef) return;
    destroyMorphRenderer();
    clearNode(workspaceRef);
    if (state.seatRequired) {
      renderSeatRequiredState(workspaceRef);
      return;
    }
    switch (state.lens) {
      case 'morphogenesis':
        renderMorphogenesisLens(workspaceRef);
        break;
      case 'manifold':
        renderManifoldLens(workspaceRef);
        break;
      case 'evolution':
        renderEvolutionLens(workspaceRef);
        break;
      case 'work':
        renderWorkLens(workspaceRef);
        break;
      case 'pulse':
        renderPulseLens(workspaceRef);
        break;
      case 'topology':
        renderTopologyLens(workspaceRef);
        break;
      case 'proofs':
        renderProofsLens(workspaceRef);
        break;
      case 'context':
        renderContextLens(workspaceRef);
        break;
      default:
        renderEvolutionLens(workspaceRef);
    }
  }

  async function loadCloudConnectStatus() {
    if (!state.cloudConnectAvailable || typeof options.cloudConnect.getStatus !== 'function') return;
    state.cloudStatusLoading = true;
    render();
    try {
      const st = await options.cloudConnect.getStatus(state.selectedRepoId);
      if (state.unmounted) return;
      state.cloudStatus = st;
      state.cloudStatusLoading = false;
      render();
    } catch (err) {
      if (state.unmounted) return;
      state.cloudStatusLoading = false;
      state.cloudActionNotice = (err && err.message) ? String(err.message) : 'Unable to check Decapod Cloud status.';
      render();
    }
  }

  function renderCloudProModal() {
    if (!state.cloudModalOpen || !state.cloudConnectAvailable) return null;
    const backdrop = createEl(doc, 'div', 'dm-pro-backdrop');
    backdrop.setAttribute('data-cloud-connect-modal', 'true');
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Darkmatter Pro · Team Fleet');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        state.cloudModalOpen = false;
        render();
      }
    });

    const card = createEl(doc, 'div', 'dm-pro-modal');
    const st = state.cloudStatus || {};
    const authed = Boolean(st.authenticated);
    const signupUrl = st.signup_url || 'https://decapodlabs.ai/signup/';
    const cloudWebUrl = st.darkmatter_cloud_url || 'https://decapodlabs.ai/darkmatter/';

    const header = createEl(doc, 'div', 'dm-pro-header');
    const titleWrap = createEl(doc, 'div', 'dm-pro-title-wrap');
    const titleRow = createEl(doc, 'div', 'dm-subbar-group');
    titleRow.appendChild(createEl(doc, 'span', 'dm-pro-title', 'Darkmatter Pro'));
    titleRow.appendChild(createEl(doc, 'span', 'dm-badge ' + (authed ? 'dm-badge--emerald' : 'dm-badge--sky'), authed ? 'Cloud Connected' : 'Team Fleet · Decapod Cloud'));
    titleWrap.appendChild(titleRow);
    titleWrap.appendChild(createEl(doc, 'div', 'dm-pro-subtitle', 'Connect local Darkmatter to Decapod Cloud via authenticated device custody to see your entire company fleet, not just your local workspace.'));
    header.appendChild(titleWrap);

    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle dm-btn--icon', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('data-action', 'close-cloud-modal');
    closeBtn.setAttribute('aria-label', 'Close Darkmatter Pro modal');
    closeBtn.addEventListener('click', () => {
      state.cloudModalOpen = false;
      render();
    });
    header.appendChild(closeBtn);
    card.appendChild(header);

    // Source mode switch: Local Workspace vs Team Fleet (Cloud)
    const modeBar = createEl(doc, 'div', 'dm-pro-mode-bar');
    const localModeBtn = createEl(doc, 'button', 'dm-pro-mode-opt' + (!state.cloudFleetActive ? ' dm-pro-mode-opt--active' : ''), 'Local Workspace (Free · SQLite)');
    localModeBtn.type = 'button';
    localModeBtn.setAttribute('data-cloud-mode', 'local');
    localModeBtn.addEventListener('click', () => {
      state.cloudFleetActive = false;
      render();
      refresh({ force: true });
    });
    const fleetModeBtn = createEl(doc, 'button', 'dm-pro-mode-opt' + (state.cloudFleetActive ? ' dm-pro-mode-opt--active' : ''), 'Team Fleet (Decapod Cloud)');
    fleetModeBtn.type = 'button';
    fleetModeBtn.setAttribute('data-cloud-mode', 'cloud');
    fleetModeBtn.addEventListener('click', () => {
      state.cloudFleetActive = true;
      state.cloudActionNotice = authed ? 'Switched local Darkmatter to live Decapod Cloud observation.' : 'Sign in to Decapod Cloud below to stream your team fleet.';
      render();
      if (authed) refresh({ force: true });
    });
    modeBar.appendChild(localModeBtn);
    modeBar.appendChild(fleetModeBtn);
    card.appendChild(modeBar);
    card.appendChild(createEl(doc, 'div', 'dm-pro-boundary-note', 'Switching view changes observation only. Local repositories keep backend = "local" unless explicitly migrated via Decapod.'));

    // 3 sleek tabs: 1. Sign up & Pay | 2. Add Repos | 3. Add Users
    const tabRow = createEl(doc, 'div', 'dm-pro-tabs');
    for (const t of [
      { id: 'upgrade', label: '1. Sign up & Connect' },
      { id: 'repos', label: '2. Repositories' },
      { id: 'users', label: '3. Team & Users' },
    ]) {
      const tb = createEl(doc, 'button', 'dm-pill-btn' + (state.cloudModalTab === t.id ? ' dm-pill-btn--active' : ''), t.label);
      tb.type = 'button';
      tb.setAttribute('data-cloud-tab', t.id);
      tb.addEventListener('click', () => {
        state.cloudModalTab = t.id;
        render();
      });
      tabRow.appendChild(tb);
    }
    card.appendChild(tabRow);

    const body = createEl(doc, 'div', 'dm-pro-body');
    if (state.cloudModalTab === 'upgrade') {
      const statusBox = createEl(doc, 'div', 'dm-pro-status-row');
      statusBox.appendChild(createEl(doc, 'span', 'dm-mono-id', state.cloudStatusLoading
        ? 'Inspecting device custody…'
        : (authed
          ? ('Signed in' + (st.account ? ' as ' + st.account : '') + (st.selected_project ? ' · ' + st.selected_project : ''))
          : (st.device_key_present ? 'Device enrolled · sign in to connect' : 'Local-only mode · no Cloud account connected'))));
      const refBtn = createEl(doc, 'button', 'dm-btn dm-btn--subtle', 'Refresh');
      refBtn.type = 'button';
      refBtn.addEventListener('click', () => loadCloudConnectStatus());
      statusBox.appendChild(refBtn);
      body.appendChild(statusBox);

      const ctaRow = createEl(doc, 'div', 'dm-pro-actions');
      const signupLink = createEl(doc, 'a', 'dm-btn dm-btn--active', 'Sign up & Pay \u2192');
      signupLink.href = signupUrl;
      signupLink.target = '_blank';
      signupLink.rel = 'noopener noreferrer';
      signupLink.setAttribute('data-cloud-action', 'signup');
      ctaRow.appendChild(signupLink);

      if (typeof options.cloudConnect.startLogin === 'function') {
        const loginBtn = createEl(doc, 'button', 'dm-btn', authed ? 'Re-authenticate' : 'Sign in');
        loginBtn.type = 'button';
        loginBtn.setAttribute('data-cloud-action', 'login');
        loginBtn.addEventListener('click', async () => {
          state.cloudActionNotice = 'Starting Cloud sign-in…';
          render();
          try {
            const res = await options.cloudConnect.startLogin(state.selectedRepoId);
            if (state.unmounted) return;
            state.cloudAuthUrl = (res && res.authorize_url) ? String(res.authorize_url) : '';
            state.cloudActionNotice = (res && res.notice) ? String(res.notice) : 'Cloud login initiated.';
            render();
            loadCloudConnectStatus();
          } catch (err) {
            if (state.unmounted) return;
            state.cloudActionNotice = (err && err.message) ? String(err.message) : 'Cloud login failed.';
            render();
          }
        });
        ctaRow.appendChild(loginBtn);
      }

      if (typeof options.cloudConnect.openBillingPortal === 'function') {
        const billBtn = createEl(doc, 'button', 'dm-btn', 'Billing');
        billBtn.type = 'button';
        billBtn.setAttribute('data-cloud-action', 'billing');
        billBtn.addEventListener('click', async () => {
          try {
            const res = await options.cloudConnect.openBillingPortal(state.selectedRepoId);
            if (state.unmounted) return;
            state.cloudBillingUrl = (res && res.portal_url) ? String(res.portal_url) : signupUrl;
            state.cloudActionNotice = (res && res.notice) ? String(res.notice) : 'Billing portal ready.';
            render();
          } catch (err) {
            if (state.unmounted) return;
            state.cloudActionNotice = (err && err.message) ? String(err.message) : 'Billing portal unavailable.';
            render();
          }
        });
        ctaRow.appendChild(billBtn);
      }
      body.appendChild(ctaRow);

      if (state.cloudAuthUrl) {
        const linkWrap = createEl(doc, 'div', 'dm-pro-callout');
        const a = createEl(doc, 'a', 'dm-btn dm-btn--active', 'Open Browser Sign-In Authorization ->');
        a.href = state.cloudAuthUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('data-cloud-auth-link', state.cloudAuthUrl);
        linkWrap.appendChild(a);
        body.appendChild(linkWrap);
      }
      if (state.cloudBillingUrl) {
        const bWrap = createEl(doc, 'div', 'dm-pro-callout');
        const ba = createEl(doc, 'a', 'dm-btn', 'Open Verified Billing Portal ->');
        ba.href = state.cloudBillingUrl;
        ba.target = '_blank';
        ba.rel = 'noopener noreferrer';
        bWrap.appendChild(ba);
        body.appendChild(bWrap);
      }
    } else if (state.cloudModalTab === 'repos') {
      const projects = Array.isArray(st.projects) ? st.projects : [];
      if (projects.length === 0) {
        body.appendChild(createEl(doc, 'div', 'dm-pro-subtitle', authed ? 'No Cloud repositories enrolled yet.' : 'Sign in to Decapod Cloud to view enrolled repositories.'));
      } else {
        const list = createEl(doc, 'div', 'dm-pro-list');
        for (const p of projects.slice(0, 12)) {
          const row = createEl(doc, 'div', 'dm-pro-list-row');
          const lbl = typeof p === 'string' ? p : String(p.name || p.canonical_name || p.project_id || 'repository');
          row.appendChild(createEl(doc, 'span', 'dm-mono-id', lbl));
          row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', 'Enrolled'));
          list.appendChild(row);
        }
        body.appendChild(list);
      }
      const addRow = createEl(doc, 'div', 'dm-pro-actions');
      const addRepoLink = createEl(doc, 'a', 'dm-btn dm-btn--active', '+ Add Repositories & Subscribe ->');
      addRepoLink.href = signupUrl;
      addRepoLink.target = '_blank';
      addRepoLink.rel = 'noopener noreferrer';
      addRow.appendChild(addRepoLink);
      body.appendChild(addRow);
    } else if (state.cloudModalTab === 'users') {
      const members = Array.isArray(st.members) ? st.members : [];
      if (members.length === 0) {
        body.appendChild(createEl(doc, 'div', 'dm-pro-subtitle', authed ? 'No team members listed yet. Assign a seat slot or open Cloud Admin to add GitHub contributors.' : 'Sign in to Decapod Cloud to view and manage team seats.'));
      } else {
        const list = createEl(doc, 'div', 'dm-pro-list');
        for (const m of members.slice(0, 12)) {
          const row = createEl(doc, 'div', 'dm-pro-list-row');
          const name = typeof m === 'string' ? m : String(m.github_login || m.email || m.member_id || ('Slot #' + (m.slot || '?')));
          row.appendChild(createEl(doc, 'span', 'dm-mono-id', name));
          row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--neutral', String((m && m.role) || 'member')));
          list.appendChild(row);
        }
        body.appendChild(list);
      }
      const form = createEl(doc, 'div', 'dm-pro-member-form');
      const handleInput = createEl(doc, 'input', 'dm-input');
      handleInput.type = 'text';
      handleInput.placeholder = '@github-handle or seat slot';
      handleInput.value = state.cloudMemberHandle;
      handleInput.setAttribute('aria-label', 'GitHub handle to add');
      handleInput.addEventListener('input', (e) => { state.cloudMemberHandle = e.target.value; });
      form.appendChild(handleInput);

      const addBtn = createEl(doc, 'button', 'dm-btn dm-btn--active', 'Add User');
      addBtn.type = 'button';
      addBtn.setAttribute('data-cloud-action', 'add-member');
      addBtn.addEventListener('click', async () => {
        if (typeof options.cloudConnect.addMember !== 'function') return;
        try {
          const res = await options.cloudConnect.addMember(state.selectedRepoId, {
            handle: state.cloudMemberHandle.trim(),
            project_id: st.selected_project || '',
            slot: /^\d+$/.test(state.cloudMemberHandle.trim()) ? state.cloudMemberHandle.trim() : '',
          });
          if (state.unmounted) return;
          state.cloudActionNotice = (res && res.notice) ? String(res.notice) : 'Team seat request processed.';
          if (res && res.portal_url) state.cloudBillingUrl = String(res.portal_url);
          render();
        } catch (err) {
          if (state.unmounted) return;
          state.cloudActionNotice = (err && err.message) ? String(err.message) : 'Failed to add user.';
          render();
        }
      });
      form.appendChild(addBtn);
      body.appendChild(form);

      const webAdmin = createEl(doc, 'a', 'dm-btn dm-btn--subtle', 'Open Cloud Team Admin ->');
      webAdmin.href = cloudWebUrl;
      webAdmin.target = '_blank';
      webAdmin.rel = 'noopener noreferrer';
      body.appendChild(webAdmin);
    }

    if (state.cloudActionNotice) {
      body.appendChild(createEl(doc, 'div', 'dm-pro-notice', state.cloudActionNotice));
    }
    card.appendChild(body);
    backdrop.appendChild(card);
    return backdrop;
  }

  function render() {
    if (state.unmounted) return;
    root.setAttribute('data-theme', state.theme);
    clearNode(root);

    const banner = renderBanner();
    if (banner) root.appendChild(banner);

    root.appendChild(renderTopbar());

    const workspace = createEl(doc, 'main', 'dm-workspace');
    workspaceRef = workspace;
    renderWorkspaceOnly();
    if (state.amnionAvailable) {
      const shell = createEl(doc, 'div', 'dm-workspace-shell' + (state.amnionOpen ? ' dm-workspace-shell--amnion-open' : ''));
      shell.appendChild(workspace);
      if (state.amnionOpen) {
        if (amnionPanelNode && amnionCtrl) {
          shell.appendChild(amnionPanelNode);
        } else {
          shell.appendChild(renderHostedAmnionDrawer());
        }
      }
      root.appendChild(shell);
    } else {
      root.appendChild(workspace);
    }

    const agentsDrawer = renderAgentsDrawer();
    if (agentsDrawer) root.appendChild(agentsDrawer);

    const inspector = renderInspectorDrawer();
    if (inspector) root.appendChild(inspector);

    const modal = renderCmdKModal();
    if (modal) root.appendChild(modal);

    const proModal = renderCloudProModal();
    if (proModal) root.appendChild(proModal);
  }

  render();
  refresh();
  if (typeof options.fetchReentry === 'function') {
    refreshReentry({ silent: true });
  }
  if (state.manifoldAssemblyMode && typeof options.fetchAssembly === 'function' && !state.assemblyData) {
    refreshAssembly();
  }
  if (typeof options.fetchManifold === 'function' && (state.lens === 'manifold' || state.lens === 'morphogenesis' || !state.manifoldData)) {
    refreshManifold().then((mf) => {
      if (state.unmounted || !mf) return;
      if (options.initialInspectComponent) {
        const c = (mf.components || []).find((item) => item.id === options.initialInspectComponent);
        if (c) openManifoldComponentInspector(c);
      } else if (options.initialInspectCollision) {
        openManifoldCollisionInspector();
      }
    });
  } else if (state.manifoldData) {
    if (options.initialInspectComponent) {
      const c = (state.manifoldData.components || []).find((item) => item.id === options.initialInspectComponent);
      if (c) openManifoldComponentInspector(c);
    } else if (options.initialInspectCollision) {
      openManifoldCollisionInspector();
    }
  }

  const pollMs = typeof options.pollIntervalMs === 'number' ? options.pollIntervalMs : 0;
  if (pollMs > 0) {
    state.pollTimer = setInterval(() => {
      if (!state.unmounted) refresh();
    }, pollMs);
  }

  return {
    refresh,
    refreshManifold,
    refreshAssembly,
    refreshReentry,
    setAssemblyMode,
    setRepository,
    setRepositories,
    setHorizon,
    setZoomLevel,
    setLens,
    setMorphMode(m) {
      if (MORPHOGENESIS_MODES.includes(m)) {
        state.morphMode = m;
        renderWorkspaceOnly();
      }
    },
    setMorphSlice(axis, offset) {
      if (MORPHOGENESIS_SLICE_AXES.includes(axis)) {
        state.morphSliceAxis = axis;
        if (typeof offset === 'number') state.morphSliceOffset = Math.max(-1, Math.min(1, offset));
        renderWorkspaceOnly();
      }
    },
    setMorphXRay(on) {
      state.morphXRay = Boolean(on);
      renderWorkspaceOnly();
    },
    setMorphExplode(on) {
      state.morphExplode = Boolean(on);
      renderWorkspaceOnly();
    },
    setMorphQuality(q) {
      if (MORPHOGENESIS_QUALITIES.includes(q)) {
        state.morphQuality = q;
        renderWorkspaceOnly();
      }
    },
    setMorphPerspective(p) {
      if (MORPHOGENESIS_PERSPECTIVES.includes(p)) {
        state.morphPerspective = p;
        state.morphPerspectiveUserChosen = true;
        state.morphDistance = null;
        renderWorkspaceOnly();
      }
    },
    toggleInstruments(forceOpen) {
      state.morphInstrumentsOpen = typeof forceOpen === 'boolean' ? forceOpen : !state.morphInstrumentsOpen;
      renderWorkspaceOnly();
    },
    setInspectorTab(tab) {
      if (['inspect', 'reentry', 'amnion'].includes(tab)) {
        state.morphInspectorTab = tab;
        state.morphInspectorOpen = true;
        renderWorkspaceOnly();
      }
    },
    selectEntity(canonicalId) {
      state.morphSelectedId = String(canonicalId || '');
      renderWorkspaceOnly();
    },
    getRuntimeCapabilities,
    getSpatialContextEnvelope() {
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      const scene = state.morphScene || rebuildMorphScene();
      const subj = getActiveSubjectRef();
      if (parityApi && typeof parityApi.buildCloudSpatialContextEnvelope === 'function') {
        return parityApi.buildCloudSpatialContextEnvelope({
          repoScope: (scene && scene.source && scene.source.repository) || state.selectedRepoId || 'default',
          perspective: (scene && scene.perspective) || 'codebase',
          rev: (state.manifoldData && (state.manifoldData.selected_rev || state.manifoldData.commit_sha)) || '',
          compareRev: state.manifoldCompareRev || '',
          stratum: 'code_graph',
          selectedCanonicalId: subj ? subj.canonical_id : null,
          sliceAxis: state.morphSliceAxis,
          slicePos: state.morphSliceOffset,
        });
      }
      return null;
    },
    async getQuantitativeMetrics(reqOpts) {
      if (typeof options.fetchQuantitativeMetrics === 'function') {
        return await options.fetchQuantitativeMetrics(state.selectedRepoId, Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
        }, reqOpts || {}));
      }
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      if (parityApi && typeof parityApi.computeCloudQuantitativeMetrics === 'function') {
        return parityApi.computeCloudQuantitativeMetrics(Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          repository: state.selectedRepoId,
        }, reqOpts || {}));
      }
      return null;
    },
    async evaluateReasoning(req) {
      if (typeof options.evaluateReasoning === 'function') {
        return await options.evaluateReasoning(state.selectedRepoId, Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
        }, req || {}));
      }
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      if (parityApi && typeof parityApi.evaluateCloudReasoning === 'function') {
        return parityApi.evaluateCloudReasoning(Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          repository: state.selectedRepoId,
        }, req || {}));
      }
      return null;
    },
    async getComponentTrajectory(reqOpts) {
      if (typeof options.fetchComponentTrajectory === 'function') {
        return await options.fetchComponentTrajectory(state.selectedRepoId, Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
        }, reqOpts || {}));
      }
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      if (parityApi && typeof parityApi.buildCloudComponentTrajectory === 'function') {
        return parityApi.buildCloudComponentTrajectory(Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          repository: state.selectedRepoId,
        }, reqOpts || {}));
      }
      return null;
    },
    async getGovernanceTrajectory(reqOpts) {
      if (typeof options.fetchGovernanceTrajectory === 'function') {
        return await options.fetchGovernanceTrajectory(state.selectedRepoId, Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
        }, reqOpts || {}));
      }
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      if (parityApi && typeof parityApi.buildCloudGovernanceTrajectory === 'function') {
        return parityApi.buildCloudGovernanceTrajectory(Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          repository: state.selectedRepoId,
        }, reqOpts || {}));
      }
      return null;
    },
    async answerSpatialQuestion(req) {
      if (typeof options.answerSpatialQuestion === 'function') {
        return await options.answerSpatialQuestion(state.selectedRepoId, Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
        }, req || {}));
      }
      const parityApi = options.cloudParity || root.DarkmatterCloudParity || null;
      if (parityApi && typeof parityApi.answerCloudSpatialQuestion === 'function') {
        return parityApi.answerCloudSpatialQuestion(Object.assign({
          manifold: state.manifoldData,
          snapshot: state.snapshot,
          repository: state.selectedRepoId,
        }, req || {}));
      }
      return null;
    },
    investigations: options.investigations || null,
    getScene() {
      return state.morphScene || rebuildMorphScene();
    },
    setManifoldRev,
    setManifoldIsolate,
    setManifoldView(v) {
      if (['network', 'matrix', 'territory', 'lineage', 'strata'].includes(v)) {
        state.manifoldView = v;
        renderWorkspaceOnly();
      }
    },
    setManifoldPerspective(p) {
      if (['accepted', 'emerging', 'proposed'].includes(p)) {
        state.manifoldPerspective = p;
        renderWorkspaceOnly();
      }
    },
    toggleManifoldCompare,
    openManifoldComponentInspector,
    openManifoldEdgeInspector,
    openManifoldCollisionInspector,
    setTheme,
    openInspector,
    toggleAmnion,
    getState() {
      return {
        version: VERSION,
        presentationContractVersion: PRESENTATION_CONTRACT_VERSION,
        v44Superstructure: true,
        hostedCapabilityBoundary: HOSTED_CAPABILITY_BOUNDARY,
        savedInvestigationsCount: (options.investigations && typeof options.investigations.list === 'function')
          ? options.investigations.list().length
          : 0,
        lens: state.lens,
        theme: state.theme,
        selectedRepoId: state.selectedRepoId,
        morphPerspective: (state.morphScene && state.morphScene.perspective) || (state.morphPerspective === 'auto' ? 'governance' : state.morphPerspective),
        morphPerspectiveFallbackNotice: (state.morphScene && state.morphScene.perspective_fallback_notice) || '',
        morphInstrumentsOpen: state.morphInstrumentsOpen,
        morphInspectorOpen: state.morphInspectorOpen,
        morphScaleLevel: state.morphScaleLevel,
        publishedRevisionsCount: (state.morphScene && state.morphScene.published_revisions_count) || 0,
        topologyRegionCount: (state.morphScene && state.morphScene.topology && state.morphScene.topology.regions) ? state.morphScene.topology.regions.length : 0,
        morphMode: state.morphMode,
        morphSliceAxis: state.morphSliceAxis,
        morphSliceOffset: state.morphSliceOffset,
        morphXRay: state.morphXRay,
        morphExplode: state.morphExplode,
        morphQuality: state.morphQuality,
        webglActive: state.morphWebGLActive && state.morphQuality !== 'fallback_2d' && !state.morphWebGLLost,
        inspectorTab: state.morphInspectorTab,
        selectedSubjectRef: getActiveSubjectRef(),
        reentryStatus: (state.reentryData && state.reentryData.status) || 'unavailable',
        runtimeCapabilities: getRuntimeCapabilities(),
        amnionAvailable: state.amnionAvailable,
        amnionExecutionAvailable: state.amnionExecutionAvailable,
        amnionOpen: state.amnionOpen,
        amnionAttention: state.amnionAttention,
        manifoldAvailable: state.manifoldAvailable,
        manifoldView: state.manifoldView,
        manifoldPerspective: state.manifoldPerspective,
        manifoldRev: state.manifoldRev,
        manifoldCompareMode: state.manifoldCompareMode,
        manifoldCompareRev: state.manifoldCompareRev,
        manifoldIsolated: state.manifoldIsolated,
        manifoldSelectedComponent: state.manifoldSelectedComponent,
      };
    },
    unmount() {
      state.unmounted = true;
      cancelInFlight();
      destroyMorphRenderer();
      if (amnionCustodyRefreshTimer) {
        clearTimeout(amnionCustodyRefreshTimer);
        amnionCustodyRefreshTimer = null;
      }
      if (amnionCtrl && typeof amnionCtrl.unmount === 'function') {
        try { amnionCtrl.unmount(); } catch (_) { /* ignore */ }
        amnionCtrl = null;
      }
      if (state.pollTimer) {
        clearInterval(state.pollTimer);
        state.pollTimer = null;
      }
      if (win && typeof win.removeEventListener === 'function') {
        win.removeEventListener('keydown', onKeyDown);
      }
      clearNode(container);
    },
  };
}

  const api = Object.freeze({
    mount: mountDarkmatter,
    VERSION: VERSION,
    PRESENTATION_CONTRACT_VERSION: PRESENTATION_CONTRACT_VERSION,
    MORPHOGENESIS_MODES: MORPHOGENESIS_MODES,
    MORPHOGENESIS_PERSPECTIVES: MORPHOGENESIS_PERSPECTIVES,
    computeTopologyLayout: computeTopologyLayout,
    buildRuntimeCapabilities: buildRuntimeCapabilities,
    cloudSnapshotToScene: cloudSnapshotToScene,
    createSubjectRef: createSubjectRef,
    normalizeSnapshot: normalizeSnapshot,
    classifyRepoPosture: classifyRepoPosture,
  });
  root.Darkmatter = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
