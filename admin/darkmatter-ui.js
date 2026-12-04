// Copyright (c) DecapodLabs. All rights reserved. Proprietary and confidential.
(function (root) {
  "use strict";

const VERSION = '2.1.0';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HORIZON_OPTION_VALUE = '__horizon__';

const LENSES = [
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

  const state = {
    unmounted: false,
    title: options.title || 'Darkmatter',
    mode: options.mode || 'local',
    theme: resolveInitialTheme(options.theme, win),
    repositories: Array.isArray(options.repositories) ? options.repositories.slice() : [],
    horizon: options.horizon || null,
    selectedRepoId: options.selectedRepoId || (Array.isArray(options.repositories) && options.repositories[0] ? options.repositories[0].id : ''),
    lens: options.initialLens || 'evolution',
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
      if (typeof options.fetchHorizon === 'function' && state.lens === 'evolution' && state.zoomLevel === 0) {
        const hz = await options.fetchHorizon({ signal: ctrl ? ctrl.signal : undefined });
        if (state.unmounted || epoch !== state.requestEpoch) {
          return state.snapshot;
        }
        if (hz && Array.isArray(hz.repositories)) {
          state.horizon = hz;
          if (hz.repositories.length > 0) {
            state.repositories = hz.repositories.slice();
          }
        }
        state.loading = false;
        state.seatRequired = false;
        state.error = null;
        render();
        return state.snapshot;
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
    resetCamera();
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
      } else if (state.lens === 'evolution' && state.zoomLevel > 0) {
        state.zoomLevel = state.zoomLevel - 1;
        render();
      }
      return;
    }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !isEditableTarget(e.target) && !state.cmdkOpen) {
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

    if (state.repositories.length > 0) {
      const select = createEl(doc, 'select', 'dm-repo-select');
      select.setAttribute('data-darkmatter-repo-select', 'true');
      select.setAttribute('aria-label', 'Select repository or Organization Horizon');

      const hzOpt = createEl(doc, 'option', '', `Organization Horizon (${state.repositories.length})`);
      hzOpt.value = HORIZON_OPTION_VALUE;
      const onHorizon = state.lens === 'evolution' && state.zoomLevel === 0;
      if (onHorizon) hzOpt.selected = true;
      select.appendChild(hzOpt);

      for (const r of state.repositories) {
        const opt = createEl(doc, 'option', '', r.label || r.name || r.id);
        opt.value = r.id;
        if (!onHorizon && r.id === state.selectedRepoId) opt.selected = true;
        select.appendChild(opt);
      }
      select.value = onHorizon ? HORIZON_OPTION_VALUE : state.selectedRepoId;
      select.addEventListener('change', (ev) => {
        const val = ev && ev.target ? ev.target.value : select.value;
        if (val === HORIZON_OPTION_VALUE) {
          setZoomLevel(0);
        } else if (val) {
          setRepository(val);
        }
      });
      left.appendChild(select);
    } else {
      left.appendChild(createEl(doc, 'span', 'dm-meta-inline', src.repository || 'No authorized repositories'));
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
      btn.appendChild(createEl(doc, 'span', 'dm-tab-count', formatCountShort(counts[l.id] ?? 0)));
      btn.addEventListener('click', () => {
        state.lens = l.id;
        render();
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

    const refreshBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '↻');
    refreshBtn.type = 'button';
    refreshBtn.setAttribute('aria-label', 'Refresh snapshot');
    refreshBtn.title = 'Refresh snapshot';
    refreshBtn.addEventListener('click', () => { refresh({ force: true }); });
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
    hdrText.appendChild(createEl(doc, 'div', 'dm-page-subtitle', 'Empirical portfolio posture across discovered Decapod repositories - verified proof vs claimed-only delivery (zero fabricated percentages).'));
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
            path.appendChild(createSvg(doc, 'title', {}, `Inferred temporal proximity (shared actor ${actor}) - not recorded causality`));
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
            path.appendChild(createSvg(doc, 'title', {}, 'Inferred temporal proximity - not recorded causality'));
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
          'aria-label': `${w.title} - ${phaseMeta(w.verification_phase, w.status).label}, custody ${w.custody_state}`,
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
          tPath.appendChild(createSvg(doc, 'title', {}, w.custody_state === 'retired_custody' ? 'Retired custody (lease/worktree released - not integration proof)' : `Custody: ${w.custody_state}`));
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
    hero.appendChild(createEl(doc, 'div', 'dm-epistemic-note', 'Epistemic Boundary: Verification phase reflects recorded proof execution - it is NOT publication/merge status. Retired custody reflects lease/worktree release - it is NOT integration proof.'));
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
        const stLabel = w.status === 'retired' ? 'retired custody (released - not integration proof)' : w.status;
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
  // HUMAN-READABLE STRUCTURED PROVENANCE INSPECTOR (Raw JSON inside <details>)
  // =========================================================================
  function renderInspectorDrawer() {
    if (!state.inspector) return null;
    const { kind, title, data } = state.inspector;

    const backdrop = createEl(doc, 'div', 'dm-drawer-backdrop');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        state.inspector = null;
        render();
      }
    });

    const drawer = createEl(doc, 'aside', 'dm-drawer');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Provenance inspector');
    drawer.setAttribute('data-drawer', 'provenance');

    const head = createEl(doc, 'div', 'dm-drawer-head');
    const headLeft = createEl(doc, 'div', 'dm-subbar-group');
    headLeft.appendChild(createEl(doc, 'span', 'dm-badge', kind));
    if (data && (data.verification_state || data.verification_phase || data.status)) {
      const st = data.verification_state || data.verification_phase || data.status;
      headLeft.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(st), st));
    }
    head.appendChild(headLeft);

    const closeBtn = createEl(doc, 'button', 'dm-btn dm-btn--icon', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => { state.inspector = null; render(); });
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    const body = createEl(doc, 'div', 'dm-drawer-body');
    body.appendChild(createEl(doc, 'div', 'dm-page-title', title || (data && data.id) || kind));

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

    // Collapsible Raw JSON Disclosure (tucked cleanly out of primary visual hierarchy!)
    const rawDetails = createEl(doc, 'details', 'dm-raw-details');
    rawDetails.appendChild(createEl(doc, 'summary', 'dm-raw-summary', 'Raw JSON record'));
    rawDetails.appendChild(createEl(doc, 'pre', 'dm-json-pre', JSON.stringify(data, null, 2)));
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
        entries.push({ kind: 'lens', label: l.label + ' - ' + l.subtitle, action: () => { state.lens = l.id; state.cmdkOpen = false; render(); } });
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
    root.appendChild(workspace);

    const agentsDrawer = renderAgentsDrawer();
    if (agentsDrawer) root.appendChild(agentsDrawer);

    const inspector = renderInspectorDrawer();
    if (inspector) root.appendChild(inspector);

    const modal = renderCmdKModal();
    if (modal) root.appendChild(modal);
  }

  render();
  refresh();

  const pollMs = typeof options.pollIntervalMs === 'number' ? options.pollIntervalMs : 0;
  if (pollMs > 0) {
    state.pollTimer = setInterval(() => {
      if (!state.unmounted) refresh();
    }, pollMs);
  }

  return {
    refresh,
    setRepository,
    setRepositories,
    setHorizon,
    setZoomLevel,
    setTheme,
    openInspector,
    unmount() {
      state.unmounted = true;
      cancelInFlight();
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
