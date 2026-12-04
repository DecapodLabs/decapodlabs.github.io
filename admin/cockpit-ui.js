// Copyright (c) DecapodLabs. All rights reserved. Proprietary and confidential.
(function (root) {
  "use strict";

const VERSION = '1.1.0';

const SVG_NS = 'http://www.w3.org/2000/svg';

const LENSES = [
  { id: 'pulse', label: 'pulse', subtitle: '3-tier live evolution stream, velocity sparkline, and seq time-travel scrubber' },
  { id: 'work', label: 'work', subtitle: 'Linear-grade work board, dense list, lease truth, and verification filters' },
  { id: 'topology', label: 'topology', subtitle: 'Spatial repository, workspace custody, parent/child & task DAG, and proof gates' },
  { id: 'proofs', label: 'proofs', subtitle: 'Truthful verified vs claimed-only validation constellation and risk radar' },
  { id: 'context', label: 'context', subtitle: 'Institutional brain: interactive commitment/decision/observation constellation and ledger' },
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

function formatRelTime(iso) {
  if (!iso) return '-';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return String(iso);
  const diffSec = Math.round((Date.now() - t) / 1000);
  if (diffSec < 0) return 'in ' + formatSpan(-diffSec);
  if (diffSec < 60) return diffSec + 's ago';
  return formatSpan(diffSec) + ' ago';
}

function formatSpan(secs) {
  if (secs < 3600) return Math.floor(secs / 60) + 'm';
  if (secs < 86400) return Math.floor(secs / 3600) + 'h';
  return Math.floor(secs / 86400) + 'd';
}

function truncateText(s, max) {
  const str = String(s || '');
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

function statusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'verified':
    case 'done':
    case 'closed':
    case 'active':
    case 'live':
    case 'accepted':
    case 'enforced':
    case 'observation':
      return 'emerald';
    case 'in_progress':
    case 'pending':
    case 'idle':
    case 'stale':
    case 'degraded':
    case 'claimed_unverified':
    case 'risk_zone':
      return 'amber';
    case 'blocked':
    case 'failed':
    case 'disconnected':
      return 'rose';
    case 'fixture':
    case 'decision':
    case 'obligation':
      return 'violet';
    case 'open':
    case 'knowledge':
    case 'commitment':
      return 'cyan';
    default:
      return 'muted';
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
  return {
    schema_version: (raw && raw.schema_version) || 'snapshot.v1',
    generated_at: (raw && raw.generated_at) || new Date().toISOString(),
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
    tasks,
    events,
    agents,
    workspaces,
    proofs,
    knowledge,
    relations,
  };
}

/**
 * Mounts the read-only Decapod Cockpit inside `container`.
 *
 * Host Contract (#32, #34):
 *   options = {
 *     fetchSnapshot: async (repoId, { signal }) => snapshotJSON,
 *     repositories?: [{ id, label, name?, active_agents?, freshness? }],
 *     selectedRepoId?: string,
 *     onSelectRepo?: (repoId) => void,
 *     mode?: 'local' | 'cloud',
 *     pollIntervalMs?: number,
 *     title?: string,
 *     headerSlot?: HTMLElement | null,
 *   }
 *
 * Returns { refresh(), setRepository(repoId), setRepositories(list), unmount() }.
 */
function mountCockpit(container, options = {}) {
  if (!container) {
    throw new Error('DecapodCockpit.mount requires a target container element');
  }
  const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    throw new Error('DecapodCockpit.mount requires a DOM document');
  }

  const state = {
    unmounted: false,
    title: options.title || 'Cockpit',
    mode: options.mode || 'local',
    repositories: Array.isArray(options.repositories) ? options.repositories.slice() : [],
    selectedRepoId: options.selectedRepoId || (Array.isArray(options.repositories) && options.repositories[0] ? options.repositories[0].id : ''),
    lens: 'pulse',
    workView: 'board', // board | list
    workVerifyFilter: 'all', // all | verified | claimed_unverified | active_lease | stale_lease
    search: '',
    tierFilter: 'milestone', // milestone (default!) | heartbeat | system | all
    streamFilter: 'all',
    scrubSeq: null, // null = LIVE; number = scrubbed max seq
    proofFilter: 'all',
    contextFilter: 'all',
    contextGraphOpen: true,
    rosterOpen: true,
    inspector: null, // { kind, title, data }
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
  root.setAttribute('data-cockpit-version', VERSION);
  container.appendChild(root);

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

  async function refresh() {
    if (state.unmounted) return state.snapshot;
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

  function setRepository(repoId) {
    if (state.unmounted) return Promise.resolve(state.snapshot);
    state.selectedRepoId = repoId || '';
    state.inspector = null;
    state.scrubSeq = null;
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
    return refresh();
  }

  function setRepositories(list) {
    if (state.unmounted) return;
    state.repositories = Array.isArray(list) ? list.slice() : [];
    if (state.repositories.length > 0 && !state.repositories.some((r) => r.id === state.selectedRepoId)) {
      state.selectedRepoId = state.repositories[0].id;
    }
    render();
  }

  function openInspector(kind, title, data) {
    state.inspector = { kind, title, data };
    state.cmdkOpen = false;
    render();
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
      }
    }
  }

  const win = doc.defaultView;
  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('keydown', onKeyDown);
  }

  function renderBanner() {
    if (state.seatRequired) {
      const bar = createEl(doc, 'div', 'dm-banner dm-banner--stale');
      bar.setAttribute('role', 'status');
      const left = createEl(doc, 'div');
      left.style.display = 'flex';
      left.style.alignItems = 'center';
      left.style.gap = '10px';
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

    const left = createEl(doc, 'div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '10px';
    left.appendChild(createEl(doc, 'span', 'dm-banner-badge', src.mode === 'fixture' ? 'FIXTURE' : src.freshness.toUpperCase()));
    left.appendChild(createEl(doc, 'span', '', src.notice || ('Source status: ' + src.freshness)));
    bar.appendChild(left);

    const retryBtn = createEl(doc, 'button', 'dm-btn', 'Refresh');
    retryBtn.type = 'button';
    retryBtn.addEventListener('click', () => { refresh(); });
    bar.appendChild(retryBtn);

    return bar;
  }

  // Discord Far-Left Server / Repository Rail (#33, #34)
  function renderServerRail() {
    if (state.repositories.length === 0) return null;
    const rail = createEl(doc, 'nav', 'dm-server-rail');
    rail.setAttribute('aria-label', 'Repositories');

    for (const repo of state.repositories) {
      const active = repo.id === state.selectedRepoId;
      const btn = createEl(doc, 'button', 'dm-server-btn' + (active ? ' dm-server-btn--active' : ''), initialsOf(repo.label || repo.name || repo.id));
      btn.type = 'button';
      btn.setAttribute('data-repo-id', repo.id);
      const activeAgents = Number(repo.active_agents || 0);
      btn.title = `${repo.label || repo.name || repo.id}${activeAgents > 0 ? ` (${activeAgents} active)` : ''}`;
      if (activeAgents > 0 || repo.freshness === 'live') {
        if (activeAgents > 0) {
          btn.appendChild(createEl(doc, 'span', 'dm-server-pulse'));
        }
      }
      btn.addEventListener('click', () => {
        if (repo.id !== state.selectedRepoId) {
          setRepository(repo.id);
        }
      });
      rail.appendChild(btn);
    }
    return rail;
  }

  function renderSidebar() {
    const snap = state.snapshot;
    const src = snap.source;
    const sidebar = createEl(doc, 'aside', 'dm-sidebar');

    // Brand + Repo Header
    const brand = createEl(doc, 'div', 'dm-brand');
    const row = createEl(doc, 'div', 'dm-brand-row');
    const titleWrap = createEl(doc, 'div', 'dm-brand-title');
    titleWrap.appendChild(createEl(doc, 'span', 'dm-brand-mark', 'DM'));
    titleWrap.appendChild(createEl(doc, 'span', '', state.title));
    row.appendChild(titleWrap);

    const statusPill = createEl(doc, 'span', 'dm-status-pill');
    statusPill.appendChild(createEl(doc, 'span', 'dm-dot dm-dot--' + (src.mode === 'fixture' ? 'fixture' : src.freshness)));
    statusPill.appendChild(createEl(doc, 'span', '', src.mode === 'fixture' ? 'FIXTURE' : src.freshness));
    row.appendChild(statusPill);
    brand.appendChild(row);

    if (state.repositories.length > 1) {
      const select = createEl(doc, 'select', 'dm-repo-select');
      select.setAttribute('aria-label', 'Select repository');
      for (const repo of state.repositories) {
        const opt = createEl(doc, 'option', '', repo.label || repo.name || repo.id);
        opt.value = repo.id;
        if (repo.id === state.selectedRepoId) opt.selected = true;
        select.appendChild(opt);
      }
      select.addEventListener('change', (ev) => {
        setRepository(ev.target.value);
      });
      brand.appendChild(select);
    } else {
      brand.appendChild(createEl(doc, 'div', 'dm-repo-name', src.repository));
    }

    const metaStrip = createEl(doc, 'div', 'dm-meta-strip');
    if (src.branch) metaStrip.appendChild(createEl(doc, 'span', 'dm-meta-chip', 'branch:' + src.branch));
    if (src.head_sha) metaStrip.appendChild(createEl(doc, 'span', 'dm-meta-chip', src.head_sha.slice(0, 8)));
    if (src.viewer_role) {
      const roleLabel = src.viewer_role.toLowerCase() === 'overseer' ? 'Overseer' : 'Contributor';
      metaStrip.appendChild(createEl(doc, 'span', 'dm-role-pill', roleLabel));
    }
    metaStrip.appendChild(createEl(doc, 'span', 'dm-meta-chip', src.mode));
    brand.appendChild(metaStrip);

    if (options.headerSlot && options.headerSlot.nodeType === 1) {
      brand.appendChild(options.headerSlot);
    }
    sidebar.appendChild(brand);

    // Channel-Style Lenses
    const navGroup = createEl(doc, 'nav', 'dm-nav-group');
    navGroup.setAttribute('aria-label', 'Cockpit lenses');
    navGroup.appendChild(createEl(doc, 'div', 'dm-nav-heading', 'Observatory Lenses'));

    const counts = {
      pulse: snap.summary.milestones_count || snap.events.length,
      work: snap.summary.tasks_total || snap.tasks.length,
      topology: (snap.summary.active_workspaces || snap.workspaces.length) + snap.tasks.length,
      proofs: snap.summary.proof_count || snap.proofs.length,
      context: snap.summary.knowledge_count || snap.knowledge.length,
    };

    for (const lens of LENSES) {
      const btn = createEl(doc, 'button', 'dm-channel-btn' + (state.lens === lens.id ? ' dm-channel-btn--active' : ''));
      btn.type = 'button';
      btn.setAttribute('data-lens', lens.id);
      const left = createEl(doc, 'span', 'dm-channel-left');
      left.appendChild(createEl(doc, 'span', 'dm-channel-hash', '#'));
      left.appendChild(createEl(doc, 'span', '', lens.label));
      btn.appendChild(left);
      btn.appendChild(createEl(doc, 'span', 'dm-count-pill', String(counts[lens.id] ?? 0)));
      btn.addEventListener('click', () => {
        state.lens = lens.id;
        render();
      });
      navGroup.appendChild(btn);
    }
    sidebar.appendChild(navGroup);

    // Sidebar Footer
    const footer = createEl(doc, 'div', 'dm-sidebar-footer');
    const cmdBtn = createEl(doc, 'button', 'dm-cmdk-trigger');
    cmdBtn.type = 'button';
    cmdBtn.appendChild(createEl(doc, 'span', '', 'Quick jump…'));
    cmdBtn.appendChild(createEl(doc, 'span', 'dm-kbd', '⌘K'));
    cmdBtn.addEventListener('click', () => {
      state.cmdkOpen = true;
      state.cmdkQuery = '';
      render();
    });
    footer.appendChild(cmdBtn);

    const roNote = createEl(doc, 'div', 'dm-readonly-note');
    roNote.appendChild(createEl(doc, 'span', '', 'READ-ONLY VIEW'));
    roNote.appendChild(createEl(doc, 'span', '', 'v' + VERSION));
    footer.appendChild(roNote);
    sidebar.appendChild(footer);

    return sidebar;
  }

  function renderTopbar() {
    const lensMeta = LENSES.find((l) => l.id === state.lens) || LENSES[0];
    const bar = createEl(doc, 'header', 'dm-topbar');

    const left = createEl(doc, 'div', 'dm-topbar-left');
    const title = createEl(doc, 'div', 'dm-lens-title');
    title.appendChild(createEl(doc, 'span', 'dm-channel-hash', '#'));
    title.appendChild(createEl(doc, 'span', '', lensMeta.label));
    left.appendChild(title);
    left.appendChild(createEl(doc, 'span', 'dm-lens-subtitle', lensMeta.subtitle));
    bar.appendChild(left);

    const actions = createEl(doc, 'div', 'dm-topbar-actions');

    const searchInput = createEl(doc, 'input', 'dm-input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Filter ' + lensMeta.label + '…';
    searchInput.value = state.search;
    searchInput.setAttribute('aria-label', 'Filter items');
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderContentOnly();
    });
    actions.appendChild(searchInput);

    if (state.lens === 'work') {
      const boardBtn = createEl(doc, 'button', 'dm-btn' + (state.workView === 'board' ? ' dm-btn--active' : ''), 'Board');
      boardBtn.type = 'button';
      boardBtn.addEventListener('click', () => { state.workView = 'board'; render(); });
      const listBtn = createEl(doc, 'button', 'dm-btn' + (state.workView === 'list' ? ' dm-btn--active' : ''), 'List');
      listBtn.type = 'button';
      listBtn.addEventListener('click', () => { state.workView = 'list'; render(); });
      actions.appendChild(boardBtn);
      actions.appendChild(listBtn);
    }

    if (state.lens === 'context') {
      const gBtn = createEl(doc, 'button', 'dm-btn' + (state.contextGraphOpen ? ' dm-btn--active' : ''), 'Constellation');
      gBtn.type = 'button';
      gBtn.addEventListener('click', () => { state.contextGraphOpen = !state.contextGraphOpen; render(); });
      actions.appendChild(gBtn);
    }

    const rosterBtn = createEl(doc, 'button', 'dm-btn' + (state.rosterOpen ? ' dm-btn--active' : ''), 'Agents (' + state.snapshot.summary.active_agents + ')');
    rosterBtn.type = 'button';
    rosterBtn.addEventListener('click', () => {
      state.rosterOpen = !state.rosterOpen;
      render();
    });
    actions.appendChild(rosterBtn);

    const refreshBtn = createEl(doc, 'button', 'dm-btn', '↻');
    refreshBtn.type = 'button';
    refreshBtn.title = 'Refresh snapshot';
    refreshBtn.addEventListener('click', () => { refresh(); });
    actions.appendChild(refreshBtn);

    bar.appendChild(actions);
    return bar;
  }

  // Quantitative + Status Telemetry Strip: Truthful Verification Bar + Velocity Sparkline
  function renderTelemetryStrip() {
    if (state.seatRequired) return null;
    const sum = state.snapshot.summary;
    const strip = createEl(doc, 'section', 'dm-telemetry-strip');

    // Left: Truthful Verification & Lease Distribution Bar
    const left = createEl(doc, 'div', 'dm-telemetry-card');
    const lHead = createEl(doc, 'div', 'dm-telemetry-head');
    lHead.appendChild(createEl(doc, 'span', '', 'Work Truth & Lease Distribution'));
    lHead.appendChild(createEl(doc, 'span', '', `${sum.tasks_total} total tasks`));
    left.appendChild(lHead);

    const total = Math.max(1, sum.tasks_total);
    const vDone = sum.tasks_verified_done || 0;
    const cDone = sum.tasks_claimed_done || 0;
    const actLease = sum.tasks_active_leased || 0;
    const staleLease = sum.tasks_stale_leased || 0;
    const openUnclaimed = Math.max(0, sum.tasks_total - vDone - cDone - actLease - staleLease);

    const bar = createEl(doc, 'div', 'dm-truth-bar');
    const segs = [
      { cls: 'verified', count: vDone, title: `Verified Done: ${vDone}` },
      { cls: 'claimed', count: cDone, title: `Claimed (Unverified) Done: ${cDone}` },
      { cls: 'active', count: actLease, title: `Active Lease: ${actLease}` },
      { cls: 'stale', count: staleLease, title: `Stale Lease: ${staleLease}` },
      { cls: 'open', count: openUnclaimed, title: `Open Unclaimed: ${openUnclaimed}` },
    ];
    for (const seg of segs) {
      if (seg.count > 0) {
        const el = createEl(doc, 'div', 'dm-truth-seg--' + seg.cls);
        el.style.width = ((seg.count / total) * 100).toFixed(1) + '%';
        el.title = seg.title;
        bar.appendChild(el);
      }
    }
    left.appendChild(bar);

    const legend = createEl(doc, 'div', 'dm-truth-legend');
    legend.appendChild(createEl(doc, 'span', '', `Verified ${vDone}`));
    legend.appendChild(createEl(doc, 'span', '', `Claimed-Only ${cDone}`));
    legend.appendChild(createEl(doc, 'span', '', `Active Lease ${actLease}`));
    legend.appendChild(createEl(doc, 'span', '', `Stale Lease ${staleLease}`));
    left.appendChild(legend);
    strip.appendChild(left);

    // Right: Evolution Velocity Sparkline
    const right = createEl(doc, 'div', 'dm-telemetry-card');
    const rHead = createEl(doc, 'div', 'dm-telemetry-head');
    rHead.appendChild(createEl(doc, 'span', '', 'Evolution Velocity'));
    rHead.appendChild(createEl(doc, 'span', '', `${(sum.event_count || 0).toLocaleString()} events`));
    right.appendChild(rHead);

    const buckets = (Array.isArray(sum.activity_buckets) && sum.activity_buckets.length >= 2)
      ? sum.activity_buckets
      : [0, 0, 0, 0, 0, 0, 0, 0];
    const maxVal = Math.max(1, ...buckets);
    const w = 220;
    const h = 30;
    const svg = createSvg(doc, 'svg', {
      class: 'dm-sparkline-svg',
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': 'Event velocity sparkline',
    });
    const pts = buckets.map((v, idx) => {
      const x = (idx / (buckets.length - 1)) * w;
      const y = h - 3 - ((v / maxVal) * (h - 6));
      return [x.toFixed(1), y.toFixed(1)];
    });
    const lineD = 'M ' + pts.map((p) => p.join(' ')).join(' L ');
    const areaD = `${lineD} L ${w} ${h} L 0 ${h} Z`;
    svg.appendChild(createSvg(doc, 'path', { d: areaD, class: 'dm-sparkline-area' }));
    svg.appendChild(createSvg(doc, 'path', { d: lineD, class: 'dm-sparkline-line' }));
    right.appendChild(svg);
    strip.appendChild(right);

    return strip;
  }

  function renderEmpty(title, subtitle) {
    const box = createEl(doc, 'div', 'dm-empty');
    box.appendChild(createEl(doc, 'div', 'dm-empty-title', title));
    box.appendChild(createEl(doc, 'div', '', subtitle));
    return box;
  }

  function renderSeatRequiredState(containerNode) {
    const box = createEl(doc, 'section', 'dm-seat-required');
    box.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'Paid seat required'));
    box.appendChild(createEl(doc, 'div', 'dm-empty-title', 'Repository observation requires an active seat'));
    box.appendChild(createEl(doc, 'div', 'dm-info-card-body', state.seatNotice || 'Contact your organization administrator in Decapod Cloud to assign a seat for this repository. Cockpit is strictly read-only.'));
    containerNode.appendChild(box);
  }

  function matchesSearch(...fields) {
    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    return fields.some((f) => String(f || '').toLowerCase().includes(q));
  }

  function renderPulseLens(containerNode) {
    const events = state.snapshot.events;
    if (events.length === 0) {
      containerNode.appendChild(renderEmpty('No evolution events recorded yet', 'Events appear here live as Decapod records claims, proofs, and completions.'));
      return;
    }

    // Event seq Time-Travel Scrubber (#33)
    const seqs = events.map((e) => Number(e.seq || 0)).filter((n) => n > 0);
    if (seqs.length >= 2) {
      const minSeq = Math.min(...seqs);
      const maxSeq = Math.max(...seqs);
      const currentSeq = state.scrubSeq === null ? maxSeq : Math.max(minSeq, Math.min(maxSeq, state.scrubSeq));

      const scrubber = createEl(doc, 'div', 'dm-scrubber');
      scrubber.appendChild(createEl(doc, 'span', 'dm-scrubber-label', 'TIME-TRAVEL SEQ'));

      const range = createEl(doc, 'input', 'dm-scrubber-range');
      range.type = 'range';
      range.min = String(minSeq);
      range.max = String(maxSeq);
      range.value = String(currentSeq);
      range.setAttribute('aria-label', 'Scrub event sequence');
      range.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        state.scrubSeq = val >= maxSeq ? null : val;
        renderContentOnly();
      });
      scrubber.appendChild(range);

      scrubber.appendChild(createEl(doc, 'span', 'dm-count-pill', '#' + currentSeq));

      const liveBtn = createEl(doc, 'button', 'dm-btn' + (state.scrubSeq === null ? ' dm-btn--active' : ''), 'LIVE');
      liveBtn.type = 'button';
      liveBtn.addEventListener('click', () => {
        state.scrubSeq = null;
        renderContentOnly();
      });
      scrubber.appendChild(liveBtn);
      containerNode.appendChild(scrubber);
    }

    // 3-Tier Signal Filter (Milestones default! Heartbeats & System opt-in!)
    const tierCounts = {
      milestone: events.filter((e) => !e.tier || e.tier === 'milestone').length,
      heartbeat: events.filter((e) => e.tier === 'heartbeat').length,
      system: events.filter((e) => e.tier === 'system').length,
      all: events.length,
    };

    const filterBar = createEl(doc, 'div', 'dm-filter-bar');
    for (const tier of [
      { id: 'milestone', label: `Milestones (${tierCounts.milestone})` },
      { id: 'heartbeat', label: `Heartbeats (${tierCounts.heartbeat})` },
      { id: 'system', label: `System Noise (${tierCounts.system})` },
      { id: 'all', label: `All (${tierCounts.all})` },
    ]) {
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.tierFilter === tier.id ? ' dm-pill-btn--active' : ''), tier.label);
      pill.type = 'button';
      pill.setAttribute('data-tier', tier.id);
      pill.addEventListener('click', () => { state.tierFilter = tier.id; renderContentOnly(); });
      filterBar.appendChild(pill);
    }
    containerNode.appendChild(filterBar);

    const filtered = events.filter((ev) => {
      const evTier = ev.tier || 'milestone';
      if (state.tierFilter !== 'all' && evTier !== state.tierFilter) return false;
      if (state.scrubSeq !== null && Number(ev.seq || 0) > state.scrubSeq) return false;
      return matchesSearch(ev.summary, ev.kind, ev.actor, ev.task_id, ev.stream, ev.event_id);
    });

    if (filtered.length === 0) {
      containerNode.appendChild(renderEmpty('No matching events in this tier/window', 'Switch signal tier (Milestones / Heartbeats / System) or snap the scrubber to LIVE.'));
      return;
    }

    const list = createEl(doc, 'div', 'dm-pulse-list');
    filtered.forEach((ev, idx) => {
      const card = createEl(doc, 'article', 'dm-event-card' + (idx < 3 && state.scrubSeq === null ? ' dm-event-card--fresh' : ''));
      card.appendChild(createEl(doc, 'div', 'dm-avatar', initialsOf(ev.actor)));

      const body = createEl(doc, 'div');
      const head = createEl(doc, 'div', 'dm-event-header');
      head.appendChild(createEl(doc, 'span', 'dm-actor', ev.actor || 'decapod'));
      head.appendChild(createEl(doc, 'span', 'dm-kind-badge', ev.kind || 'event'));
      if (ev.tier) head.appendChild(createEl(doc, 'span', 'dm-stream-badge', ev.tier));
      if (ev.stream) head.appendChild(createEl(doc, 'span', 'dm-stream-badge', ev.stream));
      head.appendChild(createEl(doc, 'span', 'dm-time', formatRelTime(ev.ts)));
      body.appendChild(head);

      body.appendChild(createEl(doc, 'div', 'dm-event-summary', ev.summary || ev.kind));

      const meta = createEl(doc, 'div', 'dm-event-meta');
      meta.appendChild(createEl(doc, 'span', '', 'seq #' + ev.seq));
      if (ev.task_id) meta.appendChild(createEl(doc, 'span', '', 'task:' + ev.task_id));
      body.appendChild(meta);

      card.appendChild(body);
      card.addEventListener('click', () => openInspector('event', ev.kind || ev.event_id, ev));
      list.appendChild(card);
    });
    containerNode.appendChild(list);
  }

  function renderWorkLens(containerNode) {
    // Verification & Lease Filter Bar
    const filterBar = createEl(doc, 'div', 'dm-filter-bar');
    for (const f of [
      { id: 'all', label: 'All work' },
      { id: 'verified', label: 'Verified' },
      { id: 'claimed_unverified', label: 'Claimed-Only' },
      { id: 'active_lease', label: 'Active Lease' },
      { id: 'stale_lease', label: 'Stale Lease' },
    ]) {
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.workVerifyFilter === f.id ? ' dm-pill-btn--active' : ''), f.label);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.workVerifyFilter = f.id; renderContentOnly(); });
      filterBar.appendChild(pill);
    }
    containerNode.appendChild(filterBar);

    const tasks = state.snapshot.tasks.filter((t) => {
      if (state.workVerifyFilter === 'verified' && t.verification_state !== 'verified') return false;
      if (state.workVerifyFilter === 'claimed_unverified' && t.verification_state !== 'claimed_unverified') return false;
      if (state.workVerifyFilter === 'active_lease' && t.lease_state !== 'active') return false;
      if (state.workVerifyFilter === 'stale_lease' && t.lease_state !== 'stale') return false;
      return matchesSearch(t.id, t.title, t.description, t.owner, t.assigned_to, t.component, (t.tags || []).join(' '));
    });
    if (tasks.length === 0) {
      containerNode.appendChild(renderEmpty('No tasks found', 'No tasks match the active filter or no repository is connected.'));
      return;
    }

    if (state.workView === 'list') {
      const table = createEl(doc, 'div', 'dm-list-table');
      for (const t of tasks) {
        const row = createEl(doc, 'div', 'dm-list-row');
        row.appendChild(createEl(doc, 'span', 'dm-list-id', t.id));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(t.status), t.status));
        row.appendChild(createEl(doc, 'span', 'dm-task-title', t.title));
        row.appendChild(createEl(doc, 'span', 'dm-list-id', t.assigned_to || t.owner || 'unassigned'));
        row.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(t.verification_state || 'unverified'), t.verification_state || 'unverified'));
        row.addEventListener('click', () => openInspector('task', t.id, t));
        table.appendChild(row);
      }
      containerNode.appendChild(table);
      return;
    }

    const columns = [
      { key: 'open', title: 'Open', tone: 'cyan' },
      { key: 'in_progress', title: 'In Progress', tone: 'amber' },
      { key: 'blocked', title: 'Blocked', tone: 'rose' },
      { key: 'done', title: 'Done', tone: 'emerald' },
    ];

    const board = createEl(doc, 'div', 'dm-board');
    for (const col of columns) {
      const colTasks = tasks.filter((t) => col.key === 'done' ? (t.status === 'done' || t.status === 'closed') : t.status === col.key);
      const colNode = createEl(doc, 'section', 'dm-col');

      const hdr = createEl(doc, 'div', 'dm-col-header');
      const titleWrap = createEl(doc, 'span', 'dm-col-title');
      titleWrap.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + col.tone, col.title));
      hdr.appendChild(titleWrap);
      hdr.appendChild(createEl(doc, 'span', 'dm-count-pill', String(colTasks.length)));
      colNode.appendChild(hdr);

      for (const t of colTasks.slice(0, 60)) {
        const card = createEl(doc, 'article', 'dm-task-card');
        const top = createEl(doc, 'div', 'dm-task-top');
        top.appendChild(createEl(doc, 'span', '', t.id));
        top.appendChild(createEl(doc, 'span', 'dm-priority dm-priority--' + (t.priority || 'medium'), t.priority || 'medium'));
        card.appendChild(top);

        card.appendChild(createEl(doc, 'div', 'dm-task-title', t.title));

        const tags = createEl(doc, 'div', 'dm-task-tags');
        if (t.verification_state === 'verified') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--emerald', 'verified'));
        } else if (t.verification_state === 'claimed_unverified') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'claimed-only'));
        }
        if (t.lease_state === 'stale') {
          tags.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--amber', 'stale lease'));
        }
        for (const tag of (t.tags || []).slice(0, 3)) {
          tags.appendChild(createEl(doc, 'span', 'dm-tag', tag));
        }
        if (tags.children.length > 0) card.appendChild(tags);

        const foot = createEl(doc, 'div', 'dm-task-footer');
        foot.appendChild(createEl(doc, 'span', '', t.assigned_to || t.owner || 'unassigned'));
        if (t.depends_on && t.depends_on.length > 0) {
          foot.appendChild(createEl(doc, 'span', 'dm-tag', 'deps:' + t.depends_on.length));
        }
        card.appendChild(foot);

        card.addEventListener('click', () => openInspector('task', t.id, t));
        colNode.appendChild(card);
      }
      board.appendChild(colNode);
    }
    containerNode.appendChild(board);
  }

  function renderTopologyLens(containerNode) {
    const snap = state.snapshot;
    const workspaces = snap.workspaces.slice(0, 8);
    const tasks = snap.tasks.filter((t) => matchesSearch(t.id, t.title, t.owner)).slice(0, 10);
    const proofs = snap.proofs.slice(0, 8);

    if (workspaces.length === 0 && tasks.length === 0 && proofs.length === 0) {
      containerNode.appendChild(renderEmpty('No topology graph available', 'Connect a Decapod repository or launch with --fixture to explore live workspace and task topology.'));
      return;
    }

    const wrap = createEl(doc, 'div', 'dm-canvas-wrap');
    const colX = [24, 248, 496, 744];
    const nodeW = 196;
    const nodeH = 58;
    const rowGap = 76;
    const maxRows = Math.max(1, workspaces.length, tasks.length, proofs.length);
    const svgH = Math.max(440, 74 + maxRows * rowGap + 24);
    const svgW = 970;

    const svg = createSvg(doc, 'svg', {
      class: 'dm-canvas-svg',
      viewBox: `0 0 ${svgW} ${svgH}`,
      role: 'img',
      'aria-label': 'Live repository topology canvas',
    });

    const colHeaders = ['REPOSITORY BASE', 'WORKSPACES / CUSTODY', 'CLAIMED WORK DAG', 'PROOF GATES'];
    colHeaders.forEach((label, idx) => {
      svg.appendChild(createSvg(doc, 'text', { x: colX[idx], y: 30, class: 'dm-topo-colhdr' }, label));
    });

    const edgeLayer = createSvg(doc, 'g');
    const nodeLayer = createSvg(doc, 'g');
    svg.appendChild(edgeLayer);
    svg.appendChild(nodeLayer);

    const toneColor = {
      emerald: '#22c55e',
      amber: '#f59e0b',
      rose: '#f43f5e',
      violet: '#8b5cf6',
      cyan: '#06b6d4',
      muted: '#64748b',
    };

    function drawNode(x, y, title, sub, tone, onClick) {
      const g = createSvg(doc, 'g', { class: 'dm-topo-node', transform: `translate(${x},${y})` });
      g.appendChild(createSvg(doc, 'rect', { width: nodeW, height: nodeH, rx: 8, ry: 8 }));
      g.appendChild(createSvg(doc, 'circle', { cx: 14, cy: 20, r: 4.5, fill: toneColor[tone] || '#64748b' }));
      g.appendChild(createSvg(doc, 'text', { x: 26, y: 24, class: 'dm-topo-label' }, truncateText(title, 22)));
      g.appendChild(createSvg(doc, 'text', { x: 14, y: 44, class: 'dm-topo-sub' }, truncateText(sub, 26)));
      if (onClick) g.addEventListener('click', onClick);
      nodeLayer.appendChild(g);
    }

    function drawCurve(x1, y1, x2, y2, active) {
      const mx = (x1 + x2) / 2;
      const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
      edgeLayer.appendChild(createSvg(doc, 'path', {
        d,
        class: 'dm-topo-edge' + (active ? ' dm-topo-edge--active' : ''),
      }));
    }

    const repoY = Math.max(54, Math.floor(svgH / 2) - nodeH / 2);
    drawNode(
      colX[0],
      repoY,
      snap.source.repository,
      (snap.source.branch || 'main') + (snap.source.head_sha ? ' @ ' + snap.source.head_sha.slice(0, 7) : ''),
      statusTone(snap.source.freshness),
      () => openInspector('repository', snap.source.repository, snap.source)
    );

    const wsCoords = new Map();
    workspaces.forEach((w, i) => {
      const y = 54 + i * rowGap;
      wsCoords.set(w.task_id || w.id, { x: colX[1], y });
      drawCurve(colX[0] + nodeW, repoY + nodeH / 2, colX[1], y + nodeH / 2, w.status === 'active');
      drawNode(
        colX[1],
        y,
        w.branch || w.id,
        (w.owner || 'unowned') + ' · ' + w.status,
        statusTone(w.status),
        () => openInspector('workspace', w.branch || w.id, w)
      );
    });

    const taskCoords = new Map();
    tasks.forEach((t, i) => {
      const y = 54 + i * rowGap;
      taskCoords.set(t.id, { x: colX[2], y });
      const wsPos = wsCoords.get(t.id);
      if (wsPos) {
        drawCurve(wsPos.x + nodeW, wsPos.y + nodeH / 2, colX[2], y + nodeH / 2, t.status === 'in_progress');
      } else {
        drawCurve(colX[0] + nodeW, repoY + nodeH / 2, colX[2], y + nodeH / 2, false);
      }
      drawNode(
        colX[2],
        y,
        t.title || t.id,
        t.id + ' · ' + (t.verification_state === 'verified' ? 'verified' : t.status),
        statusTone(t.status),
        () => openInspector('task', t.id, t)
      );
    });

    proofs.forEach((p, i) => {
      const y = 54 + i * rowGap;
      const tPos = taskCoords.get(p.target_ref);
      if (tPos) {
        drawCurve(tPos.x + nodeW, tPos.y + nodeH / 2, colX[3], y + nodeH / 2, p.status === 'verified');
      } else if (tasks.length > 0) {
        const firstTaskPos = taskCoords.get(tasks[0].id);
        if (firstTaskPos) {
          drawCurve(firstTaskPos.x + nodeW, firstTaskPos.y + nodeH / 2, colX[3], y + nodeH / 2, false);
        }
      }
      drawNode(
        colX[3],
        y,
        p.summary || p.id,
        p.kind + ' · ' + p.status,
        statusTone(p.status),
        () => openInspector('proof', p.id, p)
      );
    });

    wrap.appendChild(svg);
    containerNode.appendChild(wrap);
  }

  function renderProofsLens(containerNode) {
    const proofs = state.snapshot.proofs;
    if (proofs.length === 0) {
      containerNode.appendChild(renderEmpty('No proof attestations recorded', 'Claims, proof_events, task_verification, and approvals appear here as validation executes.'));
      return;
    }

    const total = proofs.length;
    const byStatus = { verified: 0, claimed_unverified: 0, pending: 0, unverified: 0, stale: 0, failed: 0 };
    for (const p of proofs) {
      const st = byStatus[p.status] !== undefined ? p.status : 'unverified';
      byStatus[st]++;
    }
    const bar = createEl(doc, 'div', 'dm-progress-bar');
    for (const seg of [
      { cls: 'verified', count: byStatus.verified },
      { cls: 'pending', count: byStatus.claimed_unverified + byStatus.pending },
      { cls: 'stale', count: byStatus.unverified + byStatus.stale },
      { cls: 'failed', count: byStatus.failed },
    ]) {
      if (seg.count > 0) {
        const el = createEl(doc, 'div', 'dm-progress-seg--' + seg.cls);
        el.style.width = ((seg.count / total) * 100).toFixed(1) + '%';
        bar.appendChild(el);
      }
    }
    containerNode.appendChild(bar);

    const filterBar = createEl(doc, 'div', 'dm-filter-bar');
    for (const st of ['all', 'verified', 'claimed_unverified', 'pending', 'unverified', 'failed']) {
      const count = st === 'all' ? total : (byStatus[st] || 0);
      if (st !== 'all' && count === 0) continue;
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.proofFilter === st ? ' dm-pill-btn--active' : ''), `${st} (${count})`);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.proofFilter = st; renderContentOnly(); });
      filterBar.appendChild(pill);
    }
    containerNode.appendChild(filterBar);

    const filtered = proofs.filter((p) => {
      if (state.proofFilter !== 'all' && p.status !== state.proofFilter) return false;
      return matchesSearch(p.id, p.summary, p.kind, p.target_ref, p.assurance_class, p.candidate_sha);
    });

    const grid = createEl(doc, 'div', 'dm-card-grid');
    for (const p of filtered) {
      const card = createEl(doc, 'article', 'dm-info-card');
      const top = createEl(doc, 'div', 'dm-task-top');
      top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(p.status), p.status));
      top.appendChild(createEl(doc, 'span', '', formatRelTime(p.recorded_at)));
      card.appendChild(top);

      card.appendChild(createEl(doc, 'div', 'dm-info-card-title', p.summary || p.id));

      const meta = createEl(doc, 'div', 'dm-task-tags');
      meta.appendChild(createEl(doc, 'span', 'dm-tag', p.kind || 'proof'));
      if (p.assurance_class) meta.appendChild(createEl(doc, 'span', 'dm-tag', p.assurance_class));
      if (p.target_ref) meta.appendChild(createEl(doc, 'span', 'dm-tag', p.target_ref));
      if (p.candidate_sha) meta.appendChild(createEl(doc, 'span', 'dm-tag', p.candidate_sha.slice(0, 8)));
      card.appendChild(meta);

      card.addEventListener('click', () => openInspector('proof', p.id, p));
      grid.appendChild(card);
    }
    containerNode.appendChild(grid);
  }

  // Interactive Knowledge Constellation SVG inside # context (#33)
  function renderKnowledgeConstellation(items, relations) {
    const clusterItems = items.slice(0, 18);
    if (clusterItems.length < 2) return null;

    const wrap = createEl(doc, 'div', 'dm-constellation-wrap');
    const colOrder = ['commitment', 'decision', 'observation', 'obligation', 'risk_zone', 'knowledge'];
    const buckets = [
      clusterItems.filter((i) => i.kind === 'commitment' || i.kind === 'obligation'),
      clusterItems.filter((i) => i.kind === 'decision' || i.kind === 'risk_zone'),
      clusterItems.filter((i) => i.kind !== 'commitment' && i.kind !== 'obligation' && i.kind !== 'decision' && i.kind !== 'risk_zone'),
    ];
    const colLabels = ['COMMITMENTS & OBLIGATIONS', 'DECISIONS & RISK ZONES', 'OBSERVATIONS & KNOWLEDGE'];
    const colX = [24, 266, 508];
    const nodeW = 200;
    const nodeH = 44;
    const rowGap = 58;
    const maxRows = Math.max(1, ...buckets.map((b) => b.length));
    const svgW = 732;
    const svgH = Math.max(210, 56 + maxRows * rowGap + 18);

    const svg = createSvg(doc, 'svg', {
      class: 'dm-constellation-svg',
      viewBox: `0 0 ${svgW} ${svgH}`,
      role: 'img',
      'aria-label': 'Interactive knowledge constellation graph',
    });

    colLabels.forEach((lbl, idx) => {
      svg.appendChild(createSvg(doc, 'text', { x: colX[idx], y: 26, class: 'dm-topo-colhdr' }, lbl));
    });

    const edgeG = createSvg(doc, 'g');
    const nodeG = createSvg(doc, 'g');
    svg.appendChild(edgeG);
    svg.appendChild(nodeG);

    const colorMap = {
      commitment: '#06b6d4',
      decision: '#8b5cf6',
      observation: '#22c55e',
      obligation: '#a78bfa',
      risk_zone: '#f59e0b',
      knowledge: '#38bdf8',
      reflex: '#f43f5e',
      summary: '#94a3b8',
    };
    void colOrder;

    const coords = new Map();
    buckets.forEach((list, cIdx) => {
      list.forEach((item, rIdx) => {
        const x = colX[cIdx];
        const y = 44 + rIdx * rowGap;
        coords.set(item.id, { x, y, item });
        const g = createSvg(doc, 'g', { class: 'dm-topo-node', transform: `translate(${x},${y})` });
        g.appendChild(createSvg(doc, 'rect', { width: nodeW, height: nodeH, rx: 7, ry: 7 }));
        g.appendChild(createSvg(doc, 'circle', { cx: 12, cy: 22, r: 4, fill: colorMap[item.kind] || '#64748b' }));
        g.appendChild(createSvg(doc, 'text', { x: 22, y: 19, class: 'dm-topo-label' }, truncateText(item.title || item.id, 22)));
        g.appendChild(createSvg(doc, 'text', { x: 22, y: 34, class: 'dm-topo-sub' }, truncateText(item.kind + ' · ' + (item.status || 'active'), 24)));
        g.addEventListener('click', () => openInspector(item.kind || 'knowledge', item.title || item.id, item));
        nodeG.appendChild(g);
      });
    });

    let drawnEdges = 0;
    for (const rel of (relations || [])) {
      const a = coords.get(rel.from_id);
      const b = coords.get(rel.to_id);
      if (a && b && a !== b) {
        const x1 = a.x <= b.x ? a.x + nodeW : a.x;
        const x2 = a.x <= b.x ? b.x : b.x + nodeW;
        const y1 = a.y + nodeH / 2;
        const y2 = b.y + nodeH / 2;
        const mx = (x1 + x2) / 2;
        edgeG.appendChild(createSvg(doc, 'path', {
          d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
          class: 'dm-topo-edge dm-topo-edge--active',
        }));
        drawnEdges++;
      }
    }
    // If no explicit inter-bucket edges exist in this slice, lightly connect adjacent tiers.
    if (drawnEdges === 0 && buckets[0].length > 0 && buckets[1].length > 0) {
      const a = coords.get(buckets[0][0].id);
      const b = coords.get(buckets[1][0].id);
      if (a && b) {
        const mx = (a.x + nodeW + b.x) / 2;
        edgeG.appendChild(createSvg(doc, 'path', {
          d: `M ${a.x + nodeW} ${a.y + nodeH / 2} C ${mx} ${a.y + nodeH / 2}, ${mx} ${b.y + nodeH / 2}, ${b.x} ${b.y + nodeH / 2}`,
          class: 'dm-topo-edge',
        }));
      }
    }

    wrap.appendChild(svg);
    return wrap;
  }

  function renderContextLens(containerNode) {
    const items = state.snapshot.knowledge;
    if (items.length === 0) {
      containerNode.appendChild(renderEmpty('No org knowledge or decisions recorded', 'Commitments, decisions, observations, obligations, risk zones, reflexes, and summaries appear here.'));
      return;
    }

    const kinds = ['all'];
    for (const item of items) {
      if (item.kind && !kinds.includes(item.kind)) kinds.push(item.kind);
    }

    const filterBar = createEl(doc, 'div', 'dm-filter-bar');
    for (const k of kinds) {
      const pill = createEl(doc, 'button', 'dm-pill-btn' + (state.contextFilter === k ? ' dm-pill-btn--active' : ''), k);
      pill.type = 'button';
      pill.addEventListener('click', () => { state.contextFilter = k; renderContentOnly(); });
      filterBar.appendChild(pill);
    }
    containerNode.appendChild(filterBar);

    const filtered = items.filter((it) => {
      if (state.contextFilter !== 'all' && it.kind !== state.contextFilter) return false;
      return matchesSearch(it.id, it.title, it.content, it.provenance, it.kind, it.status);
    });

    if (state.contextGraphOpen) {
      const constellation = renderKnowledgeConstellation(filtered, state.snapshot.relations);
      if (constellation) containerNode.appendChild(constellation);
    }

    const grid = createEl(doc, 'div', 'dm-card-grid');
    for (const it of filtered) {
      const card = createEl(doc, 'article', 'dm-info-card');
      const top = createEl(doc, 'div', 'dm-task-top');
      top.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--' + statusTone(it.kind), it.kind));
      top.appendChild(createEl(doc, 'span', '', formatRelTime(it.updated_at)));
      card.appendChild(top);

      card.appendChild(createEl(doc, 'div', 'dm-info-card-title', it.title || it.id));
      card.appendChild(createEl(doc, 'div', 'dm-info-card-body', it.content || '-'));

      const meta = createEl(doc, 'div', 'dm-task-tags');
      if (it.status) meta.appendChild(createEl(doc, 'span', 'dm-tag', it.status));
      if (it.provenance) meta.appendChild(createEl(doc, 'span', 'dm-tag', truncateText(it.provenance, 32)));
      card.appendChild(meta);

      card.addEventListener('click', () => openInspector(it.kind || 'knowledge', it.title || it.id, it));
      grid.appendChild(card);
    }
    containerNode.appendChild(grid);
  }

  function renderRoster() {
    const snap = state.snapshot;
    const roster = createEl(doc, 'aside', 'dm-roster');

    const metricsSec = createEl(doc, 'div', 'dm-roster-section');
    const mh = createEl(doc, 'div', 'dm-roster-heading');
    mh.appendChild(createEl(doc, 'span', '', 'Live Metrics'));
    mh.appendChild(createEl(doc, 'span', '', formatRelTime(snap.generated_at)));
    metricsSec.appendChild(mh);

    const grid = createEl(doc, 'div', 'dm-metrics-grid');
    const metricItems = [
      { val: String(snap.summary.tasks_verified_done || 0), lbl: 'Verified Done' },
      { val: String(snap.summary.tasks_claimed_done || 0), lbl: 'Claimed Done' },
      { val: String(snap.summary.active_agents || 0), lbl: 'Active Agents' },
      { val: String(snap.summary.active_workspaces || 0), lbl: 'Live Worktrees' },
    ];
    for (const m of metricItems) {
      const box = createEl(doc, 'div', 'dm-metric-box');
      box.appendChild(createEl(doc, 'div', 'dm-metric-val', m.val));
      box.appendChild(createEl(doc, 'div', 'dm-metric-lbl', m.lbl));
      grid.appendChild(box);
    }
    metricsSec.appendChild(grid);
    roster.appendChild(metricsSec);

    const groups = [
      { status: 'active', label: 'Observed Active', dot: 'live' },
      { status: 'idle', label: 'Idle', dot: 'stale' },
      { status: 'stale', label: 'Historical / Stale', dot: 'disconnected' },
    ];

    for (const grp of groups) {
      const members = snap.agents.filter((a) => a.status === grp.status).slice(0, 25);
      if (members.length === 0) continue;
      const sec = createEl(doc, 'div', 'dm-roster-section');
      const h = createEl(doc, 'div', 'dm-roster-heading');
      h.appendChild(createEl(doc, 'span', '', grp.label));
      h.appendChild(createEl(doc, 'span', '', String(members.length)));
      sec.appendChild(h);

      for (const a of members) {
        const row = createEl(doc, 'div', 'dm-agent-row');
        const dot = createEl(doc, 'span', 'dm-dot dm-dot--' + grp.dot);
        dot.style.marginTop = '5px';
        row.appendChild(dot);

        const info = createEl(doc, 'div');
        info.style.minWidth = '0';
        info.style.flex = '1';
        info.appendChild(createEl(doc, 'div', 'dm-agent-name', a.agent_id));
        info.appendChild(createEl(doc, 'div', 'dm-agent-task', a.current_task_title || a.workspace_branch || 'watching repository'));
        row.appendChild(info);

        row.addEventListener('click', () => openInspector('agent', a.agent_id, a));
        sec.appendChild(row);
      }
      roster.appendChild(sec);
    }

    if (snap.agents.length === 0) {
      const sec = createEl(doc, 'div', 'dm-roster-section');
      sec.appendChild(createEl(doc, 'div', 'dm-roster-heading', 'Agent Roster'));
      sec.appendChild(createEl(doc, 'div', 'dm-agent-task', 'No active agents reported.'));
      roster.appendChild(sec);
    }

    return roster;
  }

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

    const head = createEl(doc, 'div', 'dm-drawer-head');
    const headLeft = createEl(doc, 'div');
    headLeft.style.display = 'flex';
    headLeft.style.alignItems = 'center';
    headLeft.style.gap = '8px';
    headLeft.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--violet', kind));
    headLeft.appendChild(createEl(doc, 'span', 'dm-task-title', truncateText(title, 34)));
    head.appendChild(headLeft);

    const closeBtn = createEl(doc, 'button', 'dm-btn', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => { state.inspector = null; render(); });
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    const body = createEl(doc, 'div', 'dm-drawer-body');

    if (data && typeof data === 'object') {
      const kv = createEl(doc, 'div', 'dm-kv-grid');
      for (const [k, v] of Object.entries(data)) {
        if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) continue;
        if (typeof v === 'object' && !Array.isArray(v)) continue;
        kv.appendChild(createEl(doc, 'div', 'dm-kv-key', k));
        kv.appendChild(createEl(doc, 'div', 'dm-kv-val', Array.isArray(v) ? v.join(', ') : String(v)));
      }
      body.appendChild(kv);

      if (kind === 'task' && data.id) {
        const relEvents = state.snapshot.events.filter((ev) => ev.task_id === data.id).slice(0, 6);
        if (relEvents.length > 0) {
          body.appendChild(createEl(doc, 'div', 'dm-roster-heading', 'Related Evolution Events (' + relEvents.length + ')'));
          for (const ev of relEvents) {
            const mini = createEl(doc, 'div', 'dm-metric-box');
            mini.appendChild(createEl(doc, 'div', 'dm-agent-name', (ev.kind || 'event') + ' · ' + formatRelTime(ev.ts)));
            mini.appendChild(createEl(doc, 'div', 'dm-agent-task', ev.summary));
            body.appendChild(mini);
          }
        }
      }
    }

    body.appendChild(createEl(doc, 'div', 'dm-roster-heading', 'Read-Only Provenance Record (JSON)'));
    body.appendChild(createEl(doc, 'pre', 'dm-json-pre', JSON.stringify(data, null, 2)));
    drawer.appendChild(body);
    backdrop.appendChild(drawer);
    return backdrop;
  }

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
    input.placeholder = 'Jump to repo, lens, task, agent, proof, or knowledge…';
    input.value = state.cmdkQuery;
    modal.appendChild(input);

    const resultsNode = createEl(doc, 'div', 'dm-cmdk-results');
    modal.appendChild(resultsNode);

    function populateResults() {
      clearNode(resultsNode);
      const q = state.cmdkQuery.trim().toLowerCase();
      const entries = [];

      for (const r of state.repositories) {
        entries.push({ kind: 'repo', label: (r.label || r.name || r.id), action: () => { state.cmdkOpen = false; setRepository(r.id); } });
      }
      for (const l of LENSES) {
        entries.push({ kind: 'lens', label: '#' + l.label + ' - ' + l.subtitle, action: () => { state.lens = l.id; state.cmdkOpen = false; render(); } });
      }
      for (const t of state.snapshot.tasks.slice(0, 80)) {
        entries.push({ kind: 'task', label: `${t.id} · ${t.title}`, action: () => openInspector('task', t.id, t) });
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
        btn.appendChild(createEl(doc, 'span', 'dm-badge dm-badge--muted', hit.kind));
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

  let contentNodeRef = null;

  function renderContentOnly() {
    if (!contentNodeRef) return;
    clearNode(contentNodeRef);
    if (state.seatRequired) {
      renderSeatRequiredState(contentNodeRef);
      return;
    }
    switch (state.lens) {
      case 'pulse':
        renderPulseLens(contentNodeRef);
        break;
      case 'work':
        renderWorkLens(contentNodeRef);
        break;
      case 'topology':
        renderTopologyLens(contentNodeRef);
        break;
      case 'proofs':
        renderProofsLens(contentNodeRef);
        break;
      case 'context':
        renderContextLens(contentNodeRef);
        break;
      default:
        renderPulseLens(contentNodeRef);
    }
  }

  function render() {
    if (state.unmounted) return;
    clearNode(root);

    const banner = renderBanner();
    if (banner) root.appendChild(banner);

    const hasRail = state.repositories.length > 0;
    const shellCls = 'dm-shell'
      + (hasRail ? ' dm-shell--with-rail' : '')
      + (state.rosterOpen ? '' : ' dm-shell--roster-hidden');
    const shell = createEl(doc, 'div', shellCls);

    if (hasRail) {
      const rail = renderServerRail();
      if (rail) shell.appendChild(rail);
    }

    shell.appendChild(renderSidebar());

    const main = createEl(doc, 'main', 'dm-main');
    main.appendChild(renderTopbar());
    const telemetry = renderTelemetryStrip();
    if (telemetry) main.appendChild(telemetry);

    const content = createEl(doc, 'div', 'dm-content');
    contentNodeRef = content;
    renderContentOnly();
    main.appendChild(content);
    shell.appendChild(main);

    if (state.rosterOpen) {
      shell.appendChild(renderRoster());
    }
    root.appendChild(shell);

    const drawer = renderInspectorDrawer();
    if (drawer) root.appendChild(drawer);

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
    mount: mountCockpit,
    VERSION: VERSION,
  });
  root.DecapodCockpit = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
