// Decapod Cloud - Darkmatter v3.2.0 System Manifold & Observatory UI.
(function (root) {
  "use strict";


const VERSION = '3.2.0';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HORIZON_OPTION_VALUE = '__horizon__';

const STRATA_META = [
  { id: 'surface', num: '01', label: 'SURFACE', desc: 'CLI, Web UI, Entrypoints' },
  { id: 'interface', num: '02', label: 'INTERFACE', desc: 'APIs, Contracts, Routing' },
  { id: 'domain', num: '03', label: 'DOMAIN', desc: 'Core Engines & Logic' },
  { id: 'data', num: '04', label: 'DATA', desc: 'Storage, Schemas, Migrations' },
  { id: 'governance', num: '05', label: 'GOVERNANCE', desc: 'Specs, Policies, Proof Rules' },
  { id: 'verification', num: '06', label: 'VERIFICATION', desc: 'Tests, Harnesses, Audits' },
];

const LENSES = [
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
  if ((r.tasks_claimed_done || 0) > 0 && (r.tasks_verified_done || 0) === 0) return 'busy_unproven';
  if ((r.tasks_active_leased || 0) > 0 || (r.active_agents || 0) > 0 || (r.tasks_in_progress || 0) > 0) {
    if ((r.tasks_verified_done || 0) > 0 || (r.tasks_done || 0) === 0) return 'active_verified';
    return 'busy_unproven';
  }
  if ((r.tasks_verified_done || 0) > 0 && (r.tasks_claimed_done || 0) === 0) return 'quiet_verified';
  return 'idle_unproven';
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

/**
 * Mounts the read-only Darkmatter v2.1 analytical instrument inside `container`.
 *
 * Host Contract (#32, #34, #39):
 *   options = {
 *     fetchSnapshot: async (repoId, { signal }) => snapshotJSON,
 *     fetchHorizon?: async ({ signal }) => horizonJSON,
 *     horizon?: HorizonSnapshot,
 *     repositories?: [{ id, label, name?, posture?, active_agents?, freshness? }],
 *     selectedRepoId?: string,
 *     onSelectRepo?: (repoId) => void,
 *     onThemeChange?: (theme) => void,
 *     theme?: 'dark' | 'light' | 'auto',
 *     initialLens?: 'evolution' | 'work' | 'pulse' | 'topology' | 'proofs' | 'context',
 *     initialZoomLevel?: 0 | 1 | 2,
 *     mode?: 'local' | 'cloud',
 *     pollIntervalMs?: number,
 *     title?: string,
 *     headerSlot?: HTMLElement | null,
 *   }
 *
 * Returns { refresh(), setRepository(repoId), setRepositories(list), setHorizon(h), setZoomLevel(z, wellId?), setTheme(t), unmount() }.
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
    : (hasManifoldProvider ? 'manifold' : 'evolution');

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
    horizonView: 'cards',
    attentionOpen: false,
    attentionFilter: 'all',
    showInferredEdges: false,
    frozen: false,
    compareMode: 'off',
    // Interactive Pan/Zoom camera for Evolution Canvas SVG
    camZoom: 1,
    camPanX: 0,
    camPanY: 0,
    // System Manifold v3.0 architectural reasoning state
    manifoldAvailable: hasManifoldProvider,
    manifoldData: options.manifold || null,
    manifoldLoading: hasManifoldProvider && !options.manifold,
    manifoldError: null,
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
    // Optional local Amnion execution panel (ONLY enabled when options.amnion is passed)
    amnionAvailable: Boolean(options.amnion && typeof options.amnion.mountPanel === 'function'),
    amnionOpen: Boolean(options.amnion && typeof options.amnion.mountPanel === 'function' && options.initialAmnionOpen),
    amnionAttention: '',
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
  root.setAttribute('data-theme', state.theme);
  container.appendChild(root);

  let amnionPanelNode = null;
  let amnionCtrl = null;
  let amnionCustodyRefreshTimer = null;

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

  if (state.amnionAvailable) {
    amnionPanelNode = createEl(doc, 'aside', 'dm-amnion-panel');
    amnionPanelNode.setAttribute('data-panel', 'amnion');
    amnionPanelNode.setAttribute('aria-label', 'Amnion governed intent panel');
    amnionCtrl = options.amnion.mountPanel(amnionPanelNode, {
      adapter: options.amnion,
      doc,
      initialRepoId: state.selectedRepoId,
      initialOpen: state.amnionOpen,
      onAttentionChange(info) {
        if (state.unmounted) return;
        const nextLevel = (info && info.level) ? String(info.level) : '';
        if (nextLevel !== state.amnionAttention) {
          state.amnionAttention = nextLevel;
          render();
        }
      },
      onJumpToDarkmatter: handleAmnionJump,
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

  function cancelInFlight() {
    if (state.abortCtrl) {
      try {
        state.abortCtrl.abort();
      } catch (_) {
        // ignore
      }
      state.abortCtrl = null;
    }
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
    state.inspector = {
      kind: 'manifold_component',
      title: comp.id,
      data: { component: comp, lineage: cached, manifold: state.manifoldData },
    };
    render();
    if (!cached) {
      loadComponentLineage(comp.id);
    }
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

    cancelInFlight();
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
      const raw = await options.fetchSnapshot(targetRepo, { signal: ctrl ? ctrl.signal : undefined });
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
    resetCamera();
    resetManifoldCamera();
    if (state.lens === 'evolution' && state.zoomLevel === 0) {
      state.zoomLevel = 1;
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
    if (typeof options.fetchManifold === 'function' && state.lens === 'manifold') {
      refreshManifold();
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
      if (state.cmdkOpen) {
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

    if (state.repositories.length > 0 || state.mode !== 'cloud') {
      const select = createEl(doc, 'select', 'dm-repo-select');
      select.setAttribute('data-darkmatter-repo-select', 'true');
      select.setAttribute('aria-label', 'Select repository or Organization Horizon');

      const repoList = state.repositories.length > 0
        ? state.repositories
        : [{ id: state.selectedRepoId || 'default', label: src.repository || 'Repository', name: src.repository || 'Repository' }];

      const hzOpt = createEl(doc, 'option', '', `Organization Horizon (${repoList.length})`);
      hzOpt.value = HORIZON_OPTION_VALUE;
      const onHorizon = state.lens === 'evolution' && state.zoomLevel === 0;
      if (onHorizon) hzOpt.selected = true;
      select.appendChild(hzOpt);

      for (const r of repoList) {
        const opt = createEl(doc, 'option', '', r.label || r.name || r.id);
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
    if (src.branch) {
      left.appendChild(createEl(doc, 'span', 'dm-meta-inline', src.branch + (src.head_sha ? ' · ' + src.head_sha.slice(0, 7) : '')));
    }
    if (src.viewer_role) {
      const roleLabel = src.viewer_role.toLowerCase() === 'overseer' ? 'Overseer' : 'Contributor';
      left.appendChild(createEl(doc, 'span', 'dm-role-pill', roleLabel));
    }
    if (options.headerSlot && options.headerSlot.nodeType === 1) {
      left.appendChild(options.headerSlot);
    }
    bar.appendChild(left);

    // Center: Compact Segmented Lens Tabs
    const nav = createEl(doc, 'nav', 'dm-lens-tabs');
    nav.setAttribute('aria-label', 'Darkmatter lenses');
    const counts = {
      manifold: state.manifoldData && Array.isArray(state.manifoldData.components) ? state.manifoldData.components.filter((c) => c.present_at_rev).length : 0,
      evolution: (snap.gravity_wells || []).length,
      work: snap.summary.tasks_total || snap.tasks.length,
      pulse: snap.summary.milestones_count || snap.events.length,
      topology: snap.workspaces.length + snap.tasks.length,
      proofs: snap.summary.proof_count || snap.proofs.length,
      context: snap.summary.knowledge_count || snap.knowledge.length,
    };
    for (const l of LENSES) {
      const btn = createEl(doc, 'button', 'dm-lens-tab' + (state.lens === l.id ? ' dm-lens-tab--active' : ''));
      btn.type = 'button';
      btn.setAttribute('data-lens', l.id);
      btn.setAttribute('aria-current', state.lens === l.id ? 'page' : 'false');
      btn.appendChild(createEl(doc, 'span', '', l.label));
      if (l.id !== 'manifold' || counts.manifold > 0) {
        btn.appendChild(createEl(doc, 'span', 'dm-tab-count', formatCountShort(counts[l.id] ?? 0)));
      }
      btn.addEventListener('click', () => {
        setLens(l.id);
      });
      nav.appendChild(btn);
    }
    bar.appendChild(nav);

    // Right: Cmd+K, Light/Dark Theme, Freeze, Subordinate Agents Drawer, Refresh
    const right = createEl(doc, 'div', 'dm-topbar-right');

    const cmdBtn = createEl(doc, 'button', 'dm-btn');
    cmdBtn.type = 'button';
    cmdBtn.setAttribute('aria-label', 'Quick jump command palette');
    cmdBtn.appendChild(createEl(doc, 'span', '', 'Jump'));
    cmdBtn.appendChild(createEl(doc, 'span', 'dm-kbd', '⌘K'));
    cmdBtn.addEventListener('click', () => {
      state.cmdkOpen = true;
      state.cmdkQuery = '';
      render();
    });
    right.appendChild(cmdBtn);

    const themeBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', state.theme === 'dark' ? '☀' : '☾');
    themeBtn.type = 'button';
    themeBtn.setAttribute('data-action', 'theme-toggle');
    themeBtn.setAttribute('aria-label', state.theme === 'dark' ? 'Switch to Light appearance' : 'Switch to Dark appearance');
    themeBtn.title = state.theme === 'dark' ? 'Switch to Light appearance' : 'Switch to Dark appearance';
    themeBtn.addEventListener('click', () => {
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    right.appendChild(themeBtn);

    const freezeBtn = createEl(doc, 'button', 'dm-btn' + (state.frozen ? ' dm-btn--active' : ''), state.frozen ? 'Frozen' : 'Live');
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

    const agentsBtn = createEl(doc, 'button', 'dm-btn' + (state.rosterOpen ? ' dm-btn--active' : ''), 'Agents (' + (snap.summary.active_agents || 0) + ')');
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
      amnionBtn.title = 'Toggle Amnion governed intent panel (Cmd+J / Ctrl+J)';
      if (state.amnionAttention) {
        amnionBtn.setAttribute('data-amnion-attention', state.amnionAttention);
        amnionBtn.appendChild(createEl(doc, 'span', 'dm-status-dot dm-status-dot--' + state.amnionAttention));
      }
      amnionBtn.appendChild(createEl(doc, 'span', '', 'Amnion'));
      amnionBtn.appendChild(createEl(doc, 'span', 'dm-kbd', '⌘J'));
      amnionBtn.addEventListener('click', () => {
        toggleAmnion();
      });
      right.appendChild(amnionBtn);
    }

    const refreshBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '↻');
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

    const sub = createEl(doc, 'div', 'dm-subbar');
    const left = createEl(doc, 'div', 'dm-subbar-group');
    const search = createEl(doc, 'input', 'dm-input');
    search.type = 'search';
    search.placeholder = 'Filter repositories…';
    search.value = state.search;
    search.setAttribute('aria-label', 'Filter repositories');
    search.addEventListener('input', (e) => { state.search = e.target.value; renderWorkspaceOnly(); });
    left.appendChild(search);
    sub.appendChild(left);

    const right = createEl(doc, 'div', 'dm-subbar-group');
    for (const v of [{ id: 'cards', lbl: 'Cards' }, { id: 'list', lbl: 'List' }]) {
      const btn = createEl(doc, 'button', 'dm-btn' + (state.horizonView === v.id ? ' dm-btn--active' : ''), v.lbl);
      btn.type = 'button';
      btn.setAttribute('data-horizon-view', v.id);
      btn.addEventListener('click', () => { state.horizonView = v.id; renderWorkspaceOnly(); });
      right.appendChild(btn);
    }
    sub.appendChild(right);
    workspaceNode.appendChild(sub);

    const scroll = createEl(doc, 'div', 'dm-scroll-view');

    const hdr = createEl(doc, 'div', 'dm-horizon-header');
    const hdrText = createEl(doc, 'div');
    hdrText.appendChild(createEl(doc, 'h1', 'dm-page-title', 'Organization Horizon'));
    hdrText.appendChild(createEl(doc, 'div', 'dm-page-subtitle', 'Empirical portfolio posture across discovered Decapod repositories · verified proof vs claimed-only delivery (zero fabricated percentages).'));
    hdr.appendChild(hdrText);
    scroll.appendChild(hdr);

    const kpis = createEl(doc, 'section', 'dm-kpi-row');
    kpis.setAttribute('aria-label', 'Organization horizon totals');
    for (const k of [
      { lbl: 'Repositories', val: String(totals.repositories_total ?? hz.repositories.length) },
      { lbl: 'Verified Posture', val: String((totals.quiet_verified_count ?? 0) + (totals.active_verified_count ?? 0)) },
      { lbl: 'Busy Unproven', val: String(totals.busy_unproven_count ?? 0) },
      { lbl: 'Attention Required', val: String(totals.attention_required_count ?? 0) },
      { lbl: 'Verified Done', val: String(totals.total_verified_done ?? 0) },
      { lbl: 'Claimed-Only Done', val: String(totals.total_claimed_unverified ?? 0) },
    ]) {
      const cell = createEl(doc, 'div', 'dm-kpi-cell');
      cell.appendChild(createEl(doc, 'div', 'dm-kpi-val', k.val));
      cell.appendChild(createEl(doc, 'div', 'dm-kpi-lbl', k.lbl));
      kpis.appendChild(cell);
    }
    scroll.appendChild(kpis);

    const repos = hz.repositories.filter((r) => matchesSearch(r.label, r.name, r.id, r.posture, r.freshness));
    if (repos.length === 0) {
      scroll.appendChild(renderEmpty('No repositories match filter', 'Clear the search query or launch Darkmatter pointing at repositories with .decapod/data/decapod.db.'));
      workspaceNode.appendChild(scroll);
      return;
    }

    const openRepo = (repo) => {
      state.zoomLevel = 1;
      if (repo.id && repo.id !== state.selectedRepoId) {
        setRepository(repo.id);
      } else {
        render();
      }
    };

    if (state.horizonView === 'list') {
      const tbl = createEl(doc, 'div', 'dm-list-table');
      for (const r of repos) {
        const pm = postureMeta(r.posture || classifyRepoPosture(r));
        const row = createEl(doc, 'div', 'dm-horizon-list-row');
        row.setAttribute('data-horizon-repo', r.id);
        row.appendChild(createEl(doc, 'span', 'dm-card-title', r.label || r.name || r.id));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pm.tone, pm.label));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', `mass ${r.gravity_mass || 0}`));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', `ver ${r.tasks_verified_done || 0} · clm ${r.tasks_claimed_done || 0}`));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', `act ${r.tasks_active_leased || 0} · stl ${r.tasks_stale_leased || 0}`));
        row.appendChild(createEl(doc, 'span', 'dm-mono-id', `${formatCountShort(r.event_count || 0)} ev`));
        row.addEventListener('click', () => openRepo(r));
        tbl.appendChild(row);
      }
      scroll.appendChild(tbl);
      workspaceNode.appendChild(scroll);
      return;
    }

    const grid = createEl(doc, 'section', 'dm-horizon-grid');
    grid.setAttribute('aria-label', 'Repository portfolio cards');
    for (const r of repos) {
      const pm = postureMeta(r.posture || classifyRepoPosture(r));
      const card = createEl(doc, 'button', 'dm-horizon-card');
      card.type = 'button';
      card.setAttribute('data-horizon-repo', r.id);

      const head = createEl(doc, 'div', 'dm-card-head');
      head.appendChild(createEl(doc, 'span', 'dm-card-title', r.label || r.name || r.id));
      head.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + pm.tone, pm.label));
      card.appendChild(head);

      const total = Math.max(1, (r.tasks_verified_done || 0) + (r.tasks_claimed_done || 0) + (r.tasks_active_leased || 0) + (r.tasks_stale_leased || 0) + (r.tasks_open || 0));
      const bar = createEl(doc, 'div', 'dm-truth-bar');
      for (const seg of [
        { cls: 'verified', n: r.tasks_verified_done || 0 },
        { cls: 'claimed', n: r.tasks_claimed_done || 0 },
        { cls: 'active', n: r.tasks_active_leased || 0 },
        { cls: 'stale', n: r.tasks_stale_leased || 0 },
        { cls: 'open', n: r.tasks_open || 0 },
      ]) {
        if (seg.n > 0) {
          const el = createEl(doc, 'div', 'dm-truth-seg--' + seg.cls);
          el.style.width = ((seg.n / total) * 100).toFixed(1) + '%';
          bar.appendChild(el);
        }
      }
      card.appendChild(bar);

      const metrics = createEl(doc, 'div', 'dm-horizon-metrics');
      metrics.appendChild(createEl(doc, 'span', '', `Verified ${r.tasks_verified_done || 0}`));
      metrics.appendChild(createEl(doc, 'span', '', `Claimed ${r.tasks_claimed_done || 0}`));
      metrics.appendChild(createEl(doc, 'span', '', `Mass ${r.gravity_mass || 0}`));
      metrics.appendChild(createEl(doc, 'span', '', `Active ${r.tasks_active_leased || 0}`));
      metrics.appendChild(createEl(doc, 'span', '', `Stale ${r.tasks_stale_leased || 0}`));
      metrics.appendChild(createEl(doc, 'span', '', `Attention ${r.attention_count || 0}`));
      card.appendChild(metrics);

      const foot = createEl(doc, 'div', 'dm-card-footer');
      foot.appendChild(createEl(doc, 'span', '', `${formatCountShort(r.event_count || 0)} events`));
      foot.appendChild(createEl(doc, 'span', '', 'Open Canvas →'));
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

    for (const st of ['all', 'verified', 'pending', 'stale', 'failed']) {
      const n = st === 'all' ? snap.proofs.length : snap.proofs.filter((p) => p.status === st).length;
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
      return matchesSearch(p.id, p.summary, p.target_ref, p.candidate_sha, p.assurance_class, p.kind);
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
      head.appendChild(createEl(doc, 'span', 'dm-mono-id', p.assurance_class || p.kind));
      card.appendChild(head);
      card.appendChild(createEl(doc, 'div', 'dm-card-title', p.summary || p.id));
      card.appendChild(createEl(doc, 'div', 'dm-mono-id', `target: ${p.target_ref || '-'}${p.candidate_sha ? ' · sha: ' + p.candidate_sha.slice(0, 8) : ''}`));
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

    const shell = createEl(doc, 'div', 'dm-manifold-shell' + (state.inspector && (state.inspector.kind === 'manifold_component' || state.inspector.kind === 'manifold_collision') ? ' dm-manifold-shell--inspected' : ''));
    shell.setAttribute('data-manifold-view', 'true');
    if (isolatedId) shell.setAttribute('data-manifold-isolated', isolatedId);
    if (layerSlice) shell.setAttribute('data-manifold-layer-slice', layerSlice);
    if (compare) shell.setAttribute('data-manifold-compare', 'true');

    // Abstraction-Layer Slice Bar + Search-to-Focus Directory Subbar (Goodfire Atlas feel)
    const atlasBar = createEl(doc, 'div', 'dm-manifold-atlas-bar');
    const sliceGroup = createEl(doc, 'div', 'dm-manifold-slice-group');
    sliceGroup.setAttribute('role', 'tablist');
    sliceGroup.setAttribute('aria-label', 'Abstraction layer slice');
    const presentLayers = new Set(mf.components.map((c) => c.layer));
    const allSliceBtn = createEl(doc, 'button', 'dm-slice-btn' + (!layerSlice ? ' dm-slice-btn--active' : ''), `All (${mf.components.filter((c) => c.present_at_rev).length})`);
    allSliceBtn.type = 'button';
    allSliceBtn.setAttribute('data-layer-slice', 'all');
    allSliceBtn.addEventListener('click', () => {
      state.manifoldLayerSlice = '';
      renderWorkspaceOnly();
    });
    sliceGroup.appendChild(allSliceBtn);
    for (const st of STRATA_META) {
      if (!presentLayers.has(st.id)) continue;
      const count = mf.components.filter((c) => c.layer === st.id && c.present_at_rev).length;
      const sBtn = createEl(doc, 'button', 'dm-slice-btn' + (layerSlice === st.id ? ' dm-slice-btn--active' : ''), `${st.num} ${formatFieldLabel(st.id)} (${count})`);
      sBtn.type = 'button';
      sBtn.setAttribute('data-layer-slice', st.id);
      sBtn.addEventListener('click', () => {
        state.manifoldLayerSlice = state.manifoldLayerSlice === st.id ? '' : st.id;
        renderWorkspaceOnly();
      });
      sliceGroup.appendChild(sBtn);
    }
    atlasBar.appendChild(sliceGroup);

    const atlasRight = createEl(doc, 'div', 'dm-manifold-atlas-right');
    const searchInput = createEl(doc, 'input', 'dm-input dm-manifold-search');
    searchInput.type = 'search';
    searchInput.placeholder = 'Focus component or contract…';
    searchInput.value = state.manifoldSearch;
    searchInput.setAttribute('aria-label', 'Search and focus architectural component');
    searchInput.addEventListener('input', (ev) => {
      state.manifoldSearch = ev.target.value;
      renderWorkspaceOnly();
    });
    searchInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && searchMatches.size > 0) {
        const firstId = Array.from(searchMatches)[0];
        const comp = compByID.get(firstId);
        if (comp) {
          state.manifoldSelectedComponent = comp.id;
          state.manifoldIsolated = comp.id;
          openManifoldComponentInspector(comp);
        }
      }
    });
    atlasRight.appendChild(searchInput);

    const dirBtn = createEl(doc, 'button', 'dm-btn' + (state.manifoldDirectoryOpen ? ' dm-btn--active' : ''), `Directory (${mf.components.length})`);
    dirBtn.type = 'button';
    dirBtn.setAttribute('data-action', 'manifold-directory-toggle');
    dirBtn.addEventListener('click', () => {
      state.manifoldDirectoryOpen = !state.manifoldDirectoryOpen;
      renderWorkspaceOnly();
    });
    atlasRight.appendChild(dirBtn);

    if (hasActiveContext) {
      const resetBtn = createEl(doc, 'button', 'dm-btn', 'Reset context');
      resetBtn.type = 'button';
      resetBtn.setAttribute('data-action', 'manifold-reset-context');
      resetBtn.addEventListener('click', () => {
        state.manifoldIsolated = '';
        state.manifoldLayerSlice = '';
        state.manifoldSearch = '';
        state.manifoldDirectoryOpen = false;
        state.manifoldCompareMode = false;
        state.manifoldCompareRev = '';
        resetManifoldCamera();
        refreshManifold({ silent: true });
      });
      atlasRight.appendChild(resetBtn);
    }
    atlasBar.appendChild(atlasRight);
    shell.appendChild(atlasBar);

    // Inline Revision Context & Reasoning Controls Bar (Zero overlap with top architectural stratum!)
    const contextBar = createEl(doc, 'div', 'dm-manifold-context-bar');

    // Left: Revision Pill + 4-Layer Epistemic Strip + Active Solo/Compare Mode Chips
    const tl = createEl(doc, 'div', 'dm-manifold-context-left');

    if (activeRev) {
      const revBtn = createEl(doc, 'button', 'dm-manifold-rev-pill');
      revBtn.type = 'button';
      revBtn.setAttribute('data-action', 'manifold-inspect-collision');
      revBtn.title = 'Inspect 4-layer epistemic collision breakdown for this revision';
      if (isAtHead) revBtn.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', 'HEAD'));
      if (activeRev.pr_number) revBtn.appendChild(createEl(doc, 'span', 'dm-mono-id', '#' + activeRev.pr_number));
      revBtn.appendChild(createEl(doc, 'span', 'dm-mono-id', activeRev.short_sha || activeRev.sha.slice(0, 7)));
      if (prevRev) revBtn.appendChild(createEl(doc, 'span', 'dm-mono-id dm-prev-anchor', `← ${prevRev.short_sha}`));
      revBtn.appendChild(createEl(doc, 'span', 'dm-manifold-rev-subj', truncateText(activeRev.subject || '', 38)));
      revBtn.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-pos', '+' + formatCountShort(activeRev.insertions || 0)));
      revBtn.appendChild(createEl(doc, 'span', 'dm-mono-id dm-delta-neg', '-' + formatCountShort(activeRev.deletions || 0)));
      if (activeGov && activeGov.proof_status) {
        revBtn.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(activeGov.proof_status), activeGov.proof_status));
      }
      revBtn.addEventListener('click', () => openManifoldCollisionInspector());
      tl.appendChild(revBtn);
    }

    // 4-Layer Epistemic Summary Pill
    const epStrip = createEl(doc, 'button', 'dm-manifold-epistemic-strip');
    epStrip.type = 'button';
    epStrip.setAttribute('data-action', 'manifold-epistemic-summary');
    epStrip.title = 'Open strict 4-layer epistemic collision breakdown';
    const l1Count = (collision.observed_changes || []).length;
    const l2Count = (collision.recorded_relationships || []).length;
    const l3Count = (collision.potential_ramifications || []).length;
    const l4Count = (collision.empirically_established_consequences || []).length;
    epStrip.appendChild(createEl(doc, 'span', 'dm-ep-chip dm-ep-chip--l1', `L1 Observed ${l1Count}`));
    epStrip.appendChild(createEl(doc, 'span', 'dm-ep-chip dm-ep-chip--l2', `L2 Recorded ${l2Count}`));
    epStrip.appendChild(createEl(doc, 'span', 'dm-ep-chip dm-ep-chip--l3', `L3 Potential ${l3Count}`));
    epStrip.appendChild(createEl(doc, 'span', 'dm-ep-chip ' + (l4Count > 0 ? 'dm-ep-chip--l4-active' : 'dm-ep-chip--l4'), `L4 Witnessed ${l4Count}`));
    epStrip.addEventListener('click', () => openManifoldCollisionInspector());
    tl.appendChild(epStrip);

    if (isolatedId) {
      const isoPill = createEl(doc, 'div', 'dm-manifold-mode-pill dm-manifold-mode-pill--isolate');
      isoPill.appendChild(createEl(doc, 'span', 'dm-mono-id', `Solo: ${isolatedId}`));
      isoPill.appendChild(createEl(doc, 'span', 'dm-mono-id', `${upstreamSet.size} up · ${downstreamSet.size} down`));
      if (compTrajectoryRevs.length > 0) {
        const curPos = compTrajectoryRevs.findIndex((r) => r.sha === mf.selected_rev);
        const prevCompBtn = createEl(doc, 'button', 'dm-hud-btn', '← Δ');
        prevCompBtn.type = 'button';
        prevCompBtn.title = 'Jump to previous revision touching this component';
        prevCompBtn.addEventListener('click', () => {
          const prevList = compTrajectoryRevs.filter((r) => r.index < activeRevIdx);
          if (prevList.length > 0) setManifoldRev(prevList[prevList.length - 1].sha);
        });
        const nextCompBtn = createEl(doc, 'button', 'dm-hud-btn', 'Δ →');
        nextCompBtn.type = 'button';
        nextCompBtn.title = 'Jump to next revision touching this component';
        nextCompBtn.addEventListener('click', () => {
          const nextList = compTrajectoryRevs.filter((r) => r.index > activeRevIdx);
          if (nextList.length > 0) setManifoldRev(nextList[0].sha);
        });
        isoPill.appendChild(prevCompBtn);
        isoPill.appendChild(createEl(doc, 'span', 'dm-mono-id', `${curPos >= 0 ? (curPos + 1) : '·'}/${compTrajectoryRevs.length}Δ`));
        isoPill.appendChild(nextCompBtn);
      }
      const exitIso = createEl(doc, 'button', 'dm-hud-btn', 'Exit');
      exitIso.type = 'button';
      exitIso.setAttribute('data-action', 'manifold-exit-isolate');
      exitIso.addEventListener('click', () => setManifoldIsolate(''));
      isoPill.appendChild(exitIso);
      tl.appendChild(isoPill);
    }

    if (compare) {
      const cmpPill = createEl(doc, 'div', 'dm-manifold-mode-pill dm-manifold-mode-pill--compare');
      cmpPill.appendChild(createEl(doc, 'span', 'dm-mono-id', `Compare ${(compare.from_rev || '').slice(0, 7)} → ${(compare.to_rev || '').slice(0, 7)}`));
      cmpPill.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', `+${(compare.added_components || []).length} born`));
      cmpPill.appendChild(createEl(doc, 'span', 'dm-badge', `${(compare.reshaped_components || []).length} reshaped`));
      if ((compare.removed_components || []).length > 0) {
        cmpPill.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--rose', `-${(compare.removed_components || []).length} removed`));
      }
      cmpPill.appendChild(createEl(doc, 'span', 'dm-mono-id', `${(compare.unchanged_bedrock_components || []).length} bedrock`));
      const exitCmp = createEl(doc, 'button', 'dm-hud-btn', 'Exit');
      exitCmp.type = 'button';
      exitCmp.setAttribute('data-action', 'manifold-exit-compare');
      exitCmp.addEventListener('click', () => toggleManifoldCompare());
      cmpPill.appendChild(exitCmp);
      tl.appendChild(cmpPill);
    }
    contextBar.appendChild(tl);

    // Right: Reasoning Controls
    const tr = createEl(doc, 'div', 'dm-manifold-context-right');
    const ctrlPill = createEl(doc, 'div', 'dm-hud-pill');
    const edgesBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldShowAllEdges ? ' dm-hud-btn--active' : ''), state.manifoldShowAllEdges ? 'Edges: All' : 'Edges: Focused');
    edgesBtn.type = 'button';
    edgesBtn.setAttribute('data-action', 'manifold-edges-toggle');
    edgesBtn.title = 'Toggle between focused active relationships and full recorded dependency graph';
    edgesBtn.addEventListener('click', () => {
      state.manifoldShowAllEdges = !state.manifoldShowAllEdges;
      renderWorkspaceOnly();
    });
    ctrlPill.appendChild(edgesBtn);

    const isoBtn = createEl(doc, 'button', 'dm-hud-btn' + (isolatedId ? ' dm-hud-btn--active' : ''), isolatedId ? 'Solo On' : 'Isolate');
    isoBtn.type = 'button';
    isoBtn.setAttribute('data-action', 'manifold-isolate-toggle');
    isoBtn.title = 'Solo / X-Ray isolate selected component (I key or double-click)';
    isoBtn.addEventListener('click', () => {
      const target = isolatedId || state.manifoldSelectedComponent || (collision.observed_changes && collision.observed_changes[0] && collision.observed_changes[0].component_id) || mf.components[0].id;
      setManifoldIsolate(target);
    });
    ctrlPill.appendChild(isoBtn);

    const cmpBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldCompareMode ? ' dm-hud-btn--active' : ''), 'Compare');
    cmpBtn.type = 'button';
    cmpBtn.setAttribute('data-action', 'manifold-compare-toggle');
    cmpBtn.title = 'Compare baseline revision R1 vs target revision R2 in place (C key)';
    cmpBtn.addEventListener('click', () => toggleManifoldCompare());
    ctrlPill.appendChild(cmpBtn);

    const inspBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.inspector && state.inspector.kind === 'manifold_collision' ? ' dm-hud-btn--active' : ''), 'Collision');
    inspBtn.type = 'button';
    inspBtn.setAttribute('data-action', 'manifold-open-collision');
    inspBtn.title = 'Open 4-layer epistemic collision inspector';
    inspBtn.addEventListener('click', () => openManifoldCollisionInspector());
    ctrlPill.appendChild(inspBtn);

    if (typeof options.fetchAssembly === 'function' || state.assemblyData) {
      const asmBtn = createEl(doc, 'button', 'dm-hud-btn' + (state.manifoldAssemblyMode ? ' dm-hud-btn--active' : ''), 'Assembly');
      asmBtn.type = 'button';
      asmBtn.setAttribute('data-action', 'manifold-assembly');
      asmBtn.title = 'Zoom out to composed multi-repository architectural assembly';
      asmBtn.addEventListener('click', () => setAssemblyMode(true));
      ctrlPill.appendChild(asmBtn);
    }
    tr.appendChild(ctrlPill);
    contextBar.appendChild(tr);
    shell.appendChild(contextBar);

    // Stage container with architectural dot-grid + bottom-right floating camera pill
    const stage = createEl(doc, 'div', 'dm-manifold-stage');

    // Architectural Directory Overlay (Goodfire /all_labels fast jump while keeping orientation!)
    if (state.manifoldDirectoryOpen) {
      const dirPanel = createEl(doc, 'div', 'dm-manifold-directory');
      dirPanel.setAttribute('data-manifold-directory', 'true');
      const dirHead = createEl(doc, 'div', 'dm-drawer-head');
      dirHead.appendChild(createEl(doc, 'span', 'dm-panel-heading', `Architectural Directory (${mf.components.length})`));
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
          row.appendChild(createEl(doc, 'span', 'dm-mono-id', `${c.file_count}f · ${c.transform_count}Δ`));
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

    // Bottom-right floating camera control pill (never obscures top strata!)
    const camWrap = createEl(doc, 'div', 'dm-manifold-cam-br');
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
    camPill.appendChild(zoomOutBtn);
    camPill.appendChild(zoomReadout);
    camPill.appendChild(zoomInBtn);
    camPill.appendChild(fitBtn);
    camWrap.appendChild(camPill);
    stage.appendChild(camWrap);

    // Compute deterministic union-layout bounding box strictly from engine coordinates (0% teleportation!)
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

    // Clean balanced viewBox margins (top context bar lives above stage -> 0% overlap!)
    const vbX = minX - 16;
    const vbY = minY - 14;
    const vbW = (maxX - minX) + 32;
    const vbH = (maxY - minY) + 28;

    const svg = createSvg(doc, 'svg', {
      class: 'dm-manifold-svg',
      viewBox: `${vbX} ${vbY} ${vbW} ${vbH}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': `System Manifold architectural assembly for ${mf.repository}`,
    });

    // Arrowhead markers for Layer 2 (recorded), Layer 3 (potential), Layer 4 (empirical)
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

    const applyManifoldTransform = () => {
      viewport.setAttribute('transform', `translate(${state.manifoldCamPanX.toFixed(1)}, ${state.manifoldCamPanY.toFixed(1)}) scale(${state.manifoldCamZoom.toFixed(3)})`);
      zoomReadout.textContent = Math.round(state.manifoldCamZoom * 100) + '%';
    };

    zoomInBtn.addEventListener('click', () => {
      state.manifoldCamZoom = Math.min(2.8, Number((state.manifoldCamZoom + 0.2).toFixed(2)));
      applyManifoldTransform();
    });
    zoomOutBtn.addEventListener('click', () => {
      state.manifoldCamZoom = Math.max(0.55, Number((state.manifoldCamZoom - 0.2).toFixed(2)));
      applyManifoldTransform();
    });
    fitBtn.addEventListener('click', () => {
      resetManifoldCamera();
      applyManifoldTransform();
    });

    // Smooth pointer drag-to-pan + wheel zoom
    let dragging = false;
    let dragMoved = false;
    let startX = 0;
    let startY = 0;
    let origPanX = 0;
    let origPanY = 0;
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
      state.manifoldCamPanX = origPanX + dx * (vbW / 1200);
      state.manifoldCamPanY = origPanY + dy * (vbH / 760);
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
      state.manifoldCamZoom = Math.max(0.55, Math.min(2.8, Number((state.manifoldCamZoom + delta).toFixed(2))));
      applyManifoldTransform();
    }, { passive: false });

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

    // 6. Bottom Temporal Evolution HUD (Scrubber + Milestone Jumpers + Compare Selector + Load Older)
    const hud = createEl(doc, 'div', 'dm-hud-bar dm-manifold-hud-bottom');

    const hudLeft = createEl(doc, 'div', 'dm-hud-group');
    const prevBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '←');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Previous revision');
    prevBtn.disabled = activeRevIdx <= 0;
    prevBtn.addEventListener('click', () => {
      if (activeRevIdx > 0) setManifoldRev(revs[activeRevIdx - 1].sha);
    });
    hudLeft.appendChild(prevBtn);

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
    hudLeft.appendChild(slider);

    const nextBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '→');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Next revision');
    nextBtn.disabled = activeRevIdx >= revs.length - 1;
    nextBtn.addEventListener('click', () => {
      if (activeRevIdx < revs.length - 1) setManifoldRev(revs[activeRevIdx + 1].sha);
    });
    hudLeft.appendChild(nextBtn);

    const headBtn = createEl(doc, 'button', 'dm-btn' + (isAtHead ? ' dm-btn--active' : ''), 'HEAD');
    headBtn.type = 'button';
    headBtn.addEventListener('click', () => {
      if (revs.length > 0) setManifoldRev(revs[revs.length - 1].sha);
    });
    hudLeft.appendChild(headBtn);

    hudLeft.appendChild(createEl(doc, 'span', 'dm-mono-id', `Rev ${activeRevIdx + 1}/${revs.length}`));
    hud.appendChild(hudLeft);

    // Center: Milestone Epoch Quick-Jumpers (or Compare Baseline Selector when Compare active)
    const hudCenter = createEl(doc, 'div', 'dm-hud-group dm-manifold-milestones');
    if (state.manifoldCompareMode && revs.length >= 2) {
      hudCenter.appendChild(createEl(doc, 'span', 'dm-mono-id', 'Baseline R1:'));
      const cmpSelect = createEl(doc, 'select', 'dm-manifold-cmp-select');
      cmpSelect.setAttribute('aria-label', 'Select compare baseline revision');
      for (let i = 0; i < revs.length; i++) {
        const r = revs[i];
        const opt = createEl(doc, 'option', '', `${r.pr_number ? '#' + r.pr_number + ' ' : ''}${r.short_sha} · ${truncateText(r.subject, 28)}`);
        opt.value = r.sha;
        if (r.sha === state.manifoldCompareRev) opt.selected = true;
        cmpSelect.appendChild(opt);
      }
      cmpSelect.addEventListener('change', (ev) => {
        state.manifoldCompareRev = ev.target.value;
        refreshManifold({ silent: true });
      });
      hudCenter.appendChild(cmpSelect);
    } else {
      const milestones = pickMilestoneRevisions(revs);
      if (milestones.length > 0) {
        hudCenter.appendChild(createEl(doc, 'span', 'dm-mono-id dm-milestone-lbl', 'Milestones:'));
        for (const mr of milestones) {
          const mBtn = createEl(doc, 'button', 'dm-btn' + (activeRev && activeRev.sha === mr.sha ? ' dm-btn--active' : ''), mr.pr_number ? `#${mr.pr_number}` : mr.short_sha);
          mBtn.type = 'button';
          mBtn.title = `${mr.short_sha}: ${mr.subject} (+${mr.insertions}/-${mr.deletions})`;
          mBtn.addEventListener('click', () => setManifoldRev(mr.sha));
          hudCenter.appendChild(mBtn);
        }
      }
    }
    hud.appendChild(hudCenter);

    // Right: Explicit Bounded-Window Banner + Load Older Pagination
    const hudRight = createEl(doc, 'div', 'dm-hud-group');
    const winInfo = mf.window || { observed_revisions: revs.length, total_revisions: revs.length };
    const obsFmt = Number(winInfo.observed_revisions || revs.length).toLocaleString();
    const totFmt = Number(winInfo.total_revisions || revs.length).toLocaleString();
    const winText = winInfo.bounded
      ? `Observed ${obsFmt} of ${totFmt} accepted commits (bounded sample)`
      : `Observed ${obsFmt} of ${totFmt} accepted commits`;
    hudRight.appendChild(createEl(doc, 'span', 'dm-window-pill', winText));
    if (winInfo.next_cursor) {
      const olderBtn = createEl(doc, 'button', 'dm-btn', 'Load older');
      olderBtn.type = 'button';
      olderBtn.setAttribute('data-action', 'manifold-load-older');
      olderBtn.title = 'Step deeper into canonical Git history via next_cursor';
      olderBtn.addEventListener('click', () => {
        state.manifoldCursor = winInfo.next_cursor;
        state.manifoldRev = '';
        refreshManifold();
      });
      hudRight.appendChild(olderBtn);
    } else if (state.manifoldCursor) {
      const latestBtn = createEl(doc, 'button', 'dm-btn', 'Back to HEAD');
      latestBtn.type = 'button';
      latestBtn.addEventListener('click', () => {
        state.manifoldCursor = '';
        state.manifoldRev = '';
        refreshManifold();
      });
      hudRight.appendChild(latestBtn);
    }
    hud.appendChild(hudRight);

    shell.appendChild(hud);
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

  // =========================================================================
  // HUMAN-READABLE STRUCTURED PROVENANCE INSPECTOR (Raw JSON inside <details>)
  // =========================================================================
  function renderInspectorDrawer() {
    if (!state.inspector) return null;
    const { kind, title, data } = state.inspector;
    const isManifoldInspector = kind === 'manifold_component' || kind === 'manifold_collision';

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

    if (kind === 'manifold_component' && data && data.component) {
      renderManifoldComponentInspectorBody(body, data);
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

  function renderWorkspaceOnly() {
    if (!workspaceRef) return;
    clearNode(workspaceRef);
    if (state.seatRequired) {
      renderSeatRequiredState(workspaceRef);
      return;
    }
    switch (state.lens) {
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
      if (state.amnionOpen && amnionPanelNode) {
        shell.appendChild(amnionPanelNode);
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
  }

  render();
  refresh();
  if (state.manifoldAssemblyMode && typeof options.fetchAssembly === 'function' && !state.assemblyData) {
    refreshAssembly();
  }
  if (typeof options.fetchManifold === 'function' && (state.lens === 'manifold' || !state.manifoldData)) {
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
    setAssemblyMode,
    setRepository,
    setRepositories,
    setHorizon,
    setZoomLevel,
    setLens,
    setManifoldRev,
    setManifoldIsolate,
    toggleManifoldCompare,
    openManifoldComponentInspector,
    openManifoldCollisionInspector,
    setTheme,
    openInspector,
    toggleAmnion,
    getState() {
      return {
        lens: state.lens,
        theme: state.theme,
        selectedRepoId: state.selectedRepoId,
        amnionAvailable: state.amnionAvailable,
        amnionOpen: state.amnionOpen,
        amnionAttention: state.amnionAttention,
        manifoldAvailable: state.manifoldAvailable,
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
    normalizeSnapshot: normalizeSnapshot,
    classifyRepoPosture: classifyRepoPosture,
  });
  root.Darkmatter = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
