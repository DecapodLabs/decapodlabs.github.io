// Copyright (c) DecapodLabs. All rights reserved. Proprietary and confidential.
// Darkmatter v5 Spatial Computational Intelligence Workspace Shell (#185 promoted into #151).
// Mountable, adapter-injected multi-view orchestrator. Pure ES module. Zero external
// dependencies. Strictly safe DOM construction (createElement / textContent only).
// All repository data flows through the injected host adapter; missing optional
// adapter capabilities and source-free host surfaces are disclosed explicitly.

import {
  WorkspaceStore,
  SliceEngine,
  REPRESENTATIONS,
  SCALAR_FIELDS,
  stripCanonicalPrefix,
} from './workspace_substrate.js';
import { executeAmnionDirective, followHistoricalAmnionCitation, getSuggestedDirectives, submitDecapodTodoFromAmnion } from './workspace_amnion.js';
import { mountMesh3DView, SPATIAL_MESH_REPRESENTATIONS } from './workspace_mesh3d.js';
import { mountPlanarView } from './workspace_planar.js';

const SPATIAL_REPR_SET = new Set(SPATIAL_MESH_REPRESENTATIONS);

export const WORKSPACE_SHELL_CONTRACT = Object.freeze({
  contract_id: 'darkmatter.workspace.shell.v1',
  version: '5.0.0',
  mount: 'mountWorkspace({ rootEl, adapter, initialRepoId, theme })',
  required_adapter_methods: Object.freeze(['fetchRepositories', 'fetchCodebaseMesh']),
  optional_adapter_methods: Object.freeze([
    'fetchCodebaseHistory',
    'fetchCodebaseOverlay',
    'fetchCodebaseMetrics',
    'fetchEpochIndex',
    'fetchEpochDetail',
    'fetchFileSource',
    'fetchCommitDiff',
    'fetchFileSymbols',
    'runCounterfactual',
    'evaluateCounterfactual',
    'listInvestigations',
    'saveInvestigation',
    'deleteInvestigation',
    'askAmnion',
    'listDecapodTodos',
    'createDecapodTodo',
  ]),
});

function buildWorkspaceSkeleton(doc, rootEl) {
  const SVG_NS = ['http:', '', 'www.w3.org', '2000', 'svg'].join('/');
  const mk = (tag, attrs = {}, children = []) => {
    const node = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'className') node.className = v;
      else if (k === 'text') node.textContent = String(v);
      else node.setAttribute(k, String(v));
    }
    for (const c of children) if (c) node.appendChild(c);
    return node;
  };
  const mkSvg = (shapes) => {
    const svg = typeof doc.createElementNS === 'function'
      ? doc.createElementNS(SVG_NS, 'svg')
      : doc.createElement('svg');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.55');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const [tag, attrs] of shapes) {
      const elNode = typeof doc.createElementNS === 'function'
        ? doc.createElementNS(SVG_NS, tag)
        : doc.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) elNode.setAttribute(k, String(v));
      svg.appendChild(elNode);
    }
    return svg;
  };
  const ICONS = {
    compare: [['rect', { x: '2', y: '3', width: '12', height: '10', rx: '2' }], ['line', { x1: '8', y1: '3', x2: '8', y2: '13' }]],
    addPane: [['rect', { x: '2', y: '3', width: '12', height: '10', rx: '2' }], ['line', { x1: '8', y1: '5.8', x2: '8', y2: '10.2' }], ['line', { x1: '5.8', y1: '8', x2: '10.2', y2: '8' }]],
    reset: [['path', { d: 'M3 6.5V4a1 1 0 0 1 1-1h2.5M13 6.5V4a1 1 0 0 0-1-1H9.5M3 9.5V12a1 1 0 0 0 1 1h2.5M13 9.5V12a1 1 0 0 1-1 1H9.5' }]],
    bookmark: [['path', { d: 'M4.5 2.5h7a1 1 0 0 1 1 1v10.2L8 11l-4.5 2.7V3.5a1 1 0 0 1 1-1z' }]],
    sun: [['circle', { cx: '8', cy: '8', r: '2.6' }], ['path', { d: 'M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1' }]],
    outline: [['path', { d: 'M3 4h10M6 8h7M6 12h7' }], ['circle', { cx: '3.4', cy: '8', r: '0.85', fill: 'currentColor', stroke: 'none' }], ['circle', { cx: '3.4', cy: '12', r: '0.85', fill: 'currentColor', stroke: 'none' }]],
    cog: [['circle', { cx: '8', cy: '8', r: '2.2' }], ['path', { d: 'M13.2 8c0-.3 0-.6-.1-.9l1.2-1-1.2-2-1.5.5a5 5 0 0 0-1.5-.9L9.7 2H6.3l-.4 1.7a5 5 0 0 0-1.5.9l-1.5-.5-1.2 2 1.2 1a4.7 4.7 0 0 0 0 1.8l-1.2 1 1.2 2 1.5-.5c.4.4 1 .7 1.5.9L6.3 14h3.4l.4-1.7a5 5 0 0 0 1.5-.9l1.5.5 1.2-2-1.2-1c.1-.3.1-.6.1-.9z' }]],
    help: [['circle', { cx: '8', cy: '8', r: '5.6' }], ['path', { d: 'M6.4 6.4a1.65 1.65 0 0 1 3.1.8c0 1.1-1.5 1.3-1.5 2.3' }], ['circle', { cx: '8', cy: '11.5', r: '0.7', fill: 'currentColor', stroke: 'none' }]],
    info: [['circle', { cx: '8', cy: '4.6', r: '0.85', fill: 'currentColor', stroke: 'none' }], ['path', { d: 'M8 7.2v4.6' }]],
  };
  const sep = () => mk('span', { className: 'pill-sep', 'aria-hidden': 'true' });

  const app = mk('div', { id: 'workspace-app', className: 'workspace-app', 'data-theme': 'dark' });

  app.appendChild(mk('main', { id: 'stage-grid', className: 'stage-grid panes-1', 'aria-label': 'Darkmatter Workspace Stage' }));

  app.appendChild(mk('header', { className: 'float-pill pill-top-left', 'aria-label': 'Repository and View Controls' }, [
    mk('button', { id: 'btn-brand', className: 'brand-mark', type: 'button', title: 'Switch repository', 'aria-label': 'Darkmatter repositories', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'popover-estate' }, [
      mk('span', { className: 'brand-glyph', 'aria-hidden': 'true' }),
      mk('span', { className: 'brand-name', text: 'DARKMATTER' }),
    ]),
    sep(),
    mk('button', { id: 'btn-constellation', className: 'crumb-btn hidden', type: 'button', title: 'All organizations and repositories', text: 'All' }),
    sep(),
    mk('button', { id: 'btn-estate', className: 'crumb-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, [
      mk('span', { id: 'estate-pulse', className: 'dm-telemetry-dot is-loading', 'aria-hidden': 'true' }),
      mk('span', { id: 'estate-label', className: 'crumb-primary', text: 'Loading\u2026' }),
      mk('span', { id: 'estate-rev', className: 'crumb-rev mono' }),
      mk('span', { className: 'crumb-caret', 'aria-hidden': 'true', text: '\u25be' }),
    ]),
    sep(),
    mk('button', { id: 'btn-slice', className: 'crumb-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, [
      mk('span', { id: 'slice-label', className: 'crumb-primary', text: 'Full Architecture' }),
      mk('span', { id: 'slice-badge', className: 'crumb-count mono' }),
      mk('span', { className: 'crumb-caret', 'aria-hidden': 'true', text: '\u25be' }),
    ]),
    mk('button', { id: 'btn-isolate', className: 'crumb-btn dm-isolate-trigger hidden', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Isolate organizations or repositories (F)' }, [
      mk('span', { id: 'isolate-label', className: 'crumb-primary', text: 'Isolate' }),
      mk('span', { id: 'isolate-badge', className: 'crumb-count mono hidden' }),
      mk('span', { className: 'crumb-caret', 'aria-hidden': 'true', text: '\u25be' }),
    ]),
    mk('button', { id: 'btn-isolate-clear', className: 'dm-isolate-clear-btn hidden', type: 'button', title: 'Clear constellation filter', 'aria-label': 'Clear constellation filter', text: '\u00d7' }),
  ]));

  app.appendChild(mk('div', { id: 'context-banner-wrap', className: 'context-banner-wrap hidden', role: 'status', 'aria-live': 'polite' }));

  app.appendChild(mk('nav', { className: 'float-pill pill-top-right', 'aria-label': 'Workspace Controls' }, [
    mk('button', { id: 'btn-compare', className: 'util-btn util-icon-btn', type: 'button', 'aria-label': 'Compare side by side', 'data-tip': 'Compare (C)' }, [mkSvg(ICONS.compare)]),
    mk('button', { id: 'btn-add-pane', className: 'util-btn util-icon-btn hidden', type: 'button', 'aria-label': 'Add pane', 'data-tip': 'Add pane' }, [mkSvg(ICONS.addPane)]),
    mk('button', { id: 'btn-reintegrate', className: 'util-btn util-icon-btn hidden', type: 'button', 'aria-label': 'Reset to full repository view', 'data-tip': 'Reset view' }, [mkSvg(ICONS.reset)]),
    sep(),
    mk('button', { id: 'btn-investigations', className: 'util-btn util-icon-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Saved views', 'data-tip': 'Saved views' }, [mkSvg(ICONS.bookmark)]),
    mk('button', { id: 'btn-theme', className: 'util-btn util-icon-btn', type: 'button', 'aria-label': 'Switch to light theme', 'data-tip': 'Light mode (T)' }, [mkSvg(ICONS.sun)]),
    mk('button', { id: 'btn-tree', className: 'util-btn util-icon-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Architecture outline', 'data-tip': 'Outline (O)' }, [mkSvg(ICONS.outline)]),
    mk('button', { id: 'btn-host-menu', className: 'util-btn util-icon-btn hidden', type: 'button', 'aria-label': 'Settings', 'data-tip': 'Settings' }, [mkSvg(ICONS.cog)]),
    mk('button', { id: 'btn-shortcuts', className: 'util-btn util-icon-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Keyboard shortcuts', 'data-tip': 'Shortcuts (?)' }, [mkSvg(ICONS.help)]),
  ]));

  app.appendChild(mk('div', { className: 'float-pill pill-bottom-center', role: 'toolbar', 'aria-label': 'View Switcher and Amnion' }, [
    mk('div', { id: 'repr-segment', className: 'repr-segment', role: 'tablist', 'aria-label': 'Active View' }),
    sep(),
    mk('button', { id: 'btn-amnion', className: 'amnion-trigger', type: 'button', 'aria-label': 'Ask Amnion' }, [
      mk('span', { className: 'amnion-orb', 'aria-hidden': 'true' }),
      mk('span', { text: 'Ask Amnion' }),
      mk('kbd', { className: 'kbd-hint', text: '\u2318K' }),
    ]),
  ]));

  app.appendChild(mk('div', { id: 'view-guide-dock', className: 'view-guide-dock' }, [
    mk('section', { id: 'popover-view-guide', className: 'view-guide-popover hidden', role: 'dialog', 'aria-label': 'View Guide and Legend' }),
    mk('button', {
      id: 'btn-view-guide',
      className: 'view-guide-btn',
      type: 'button',
      'aria-label': 'View guide and legend',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      'aria-controls': 'popover-view-guide',
    }, [
      mk('span', { className: 'view-guide-beacon-ring', 'aria-hidden': 'true' }),
      mkSvg(ICONS.info),
      mk('span', { id: 'view-guide-dot', className: 'view-guide-beacon-dot hidden', 'aria-hidden': 'true' }),
    ]),
  ]));

  app.appendChild(mk('div', { id: 'capability-banner', className: 'capability-banner hidden', role: 'note', 'aria-label': 'Workspace Capability Notes' }));

  app.appendChild(mk('section', { id: 'popover-estate', className: 'glass-popover popover-left hidden', role: 'dialog', 'aria-label': 'Repositories' }));
  app.appendChild(mk('section', { id: 'popover-slice', className: 'glass-popover popover-slice hidden', role: 'dialog', 'aria-label': 'Views and Slices' }));
  app.appendChild(mk('section', { id: 'popover-isolate', className: 'glass-popover dm-isolate-popover hidden', role: 'dialog', 'aria-label': 'Isolate Workspaces' }));
  app.appendChild(mk('section', { id: 'popover-investigations', className: 'glass-popover popover-right hidden', role: 'dialog', 'aria-label': 'Saved Views' }));
  app.appendChild(mk('section', { id: 'popover-host-menu', className: 'glass-popover popover-right hidden', role: 'dialog', 'aria-label': 'Settings and Account' }));
  app.appendChild(mk('aside', { id: 'drawer-tree', className: 'glass-drawer drawer-right hidden', role: 'dialog', 'aria-label': 'Architecture Outline' }));
  app.appendChild(mk('aside', { id: 'inspector-panel', className: 'glass-inspector hidden', role: 'complementary', 'aria-label': 'Inspector' }));
  app.appendChild(mk('div', { id: 'amnion-backdrop', className: 'amnion-backdrop hidden', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Amnion' }, [
    mk('div', { id: 'amnion-horizon', className: 'amnion-horizon' }),
  ]));
  app.appendChild(mk('div', { id: 'spotlight-backdrop', className: 'amnion-backdrop hidden', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Quick Jump' }, [
    mk('div', { id: 'spotlight-card', className: 'dm-spotlight-card' }),
  ]));
  app.appendChild(mk('div', { id: 'shortcuts-backdrop', className: 'amnion-backdrop hidden', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Keyboard Shortcuts' }, [
    mk('div', { id: 'shortcuts-card', className: 'dm-shortcuts-card' }),
  ]));
  app.appendChild(mk('div', { id: 'load-error-veil', className: 'loading-veil hidden', role: 'alert', 'aria-live': 'assertive' }, [
    mk('div', { id: 'load-error-card', className: 'dm-load-error-card' }),
  ]));
  app.appendChild(mk('div', { id: 'loading-veil', className: 'loading-veil hidden', role: 'status', 'aria-live': 'polite' }, [
    mk('div', { className: 'loading-card' }, [
      mk('span', { className: 'loading-pulse', 'aria-hidden': 'true' }),
      mk('span', { id: 'loading-text', text: 'Loading repository\u2026' }),
    ]),
  ]));

  while (rootEl.firstChild) rootEl.removeChild(rootEl.firstChild);
  rootEl.appendChild(app);
  return app;
}

// A renderer reuses registry entries across rebuilds. Navigation should only
// list Mesh entries that describe the scope currently visible in each pane.
export function workspaceTreeRecords(store) {
  const historicalByPane = new Map();
  const revisionsByPane = new Map();
  return store.registry.listAll().filter((record) => {
    if (record.primitive_id.startsWith('historical_dependency:')) {
      if (!historicalByPane.has(record.pane_id)) {
        const graph = store.getPaneHistoricalDependencies?.(record.pane_id);
        historicalByPane.set(record.pane_id, graph?.status === 'observed'
          ? { revision: graph.revision, keys: new Set(graph.edges.map(({ key }) => key)) }
          : null);
      }
      const observed = historicalByPane.get(record.pane_id);
      return observed?.revision === record.revision_clock.source_rev &&
        observed.keys.has(record.metadata?.edgeKey);
    }
    if (!record.primitive_id.startsWith('mesh:')) return true;
    const pane = store.getPane(record.pane_id);
    if (pane?.representation !== 'mesh') return false;
    const epoch = pane.epochId || 'head';
    const slicePrefix = `mesh:${pane.paneId}:${pane.sliceId}:`;
    if (record.primitive_kind === 'genesis_anchor') return record.primitive_id.endsWith(`:${epoch}`);
    if (record.primitive_kind === 'hypothetical_cut') {
      return record.primitive_id.startsWith(`${slicePrefix}hypothetical_cut:`);
    }
    if (!record.primitive_id.startsWith(`${slicePrefix}${epoch}:`)) return false;
    if (!pane.epochId) return true;
    if (!revisionsByPane.has(pane.paneId)) {
      revisionsByPane.set(pane.paneId, store.getEpochDetail(pane.epochId)?.architecture_transformation?.revision_sha);
    }
    return record.revision_clock.source_rev === revisionsByPane.get(pane.paneId);
  });
}

export function estateRevisionLabel(entry, model) {
  if (entry.head_short) return entry.head_short;
  const observed = model?.raw?.mesh?.revision?.sha;
  if (entry.repo_key === model?.repoKey && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(observed || '')) {
    return observed.slice(0, 8);
  }
  return 'Revision unavailable';
}

const TREE_PAGE_SIZE = 60;

export function workspaceTreePage(records, query, requestedPage) {
  const term = query.trim().toLowerCase();
  const matches = term ? records.filter((record) =>
    [record.title, record.primitive_kind, record.primitive_id].some((value) => value?.toLowerCase().includes(term))) : records;
  const pageCount = Math.max(1, Math.ceil(matches.length / TREE_PAGE_SIZE));
  const index = Math.min(Math.max(0, requestedPage), pageCount - 1);
  const offset = index * TREE_PAGE_SIZE;
  return { index, pageCount, offset, matchCount: matches.length, records: matches.slice(offset, offset + TREE_PAGE_SIZE) };
}

export function mountWorkspace({
  rootEl,
  adapter,
  initialRepoId = '',
  initialView = '',
  theme = 'dark',
  hostMenuActions = null,
  onSelectRepo = null,
  onThemeChange = null,
  exposeDiagnostics = false,
} = {}) {
  if (!rootEl) throw new Error('mountWorkspace requires a rootEl container');
  const doc = rootEl.ownerDocument || document;
  const win = doc.defaultView || window;
  const lifecycle = new AbortController();
  const listen = (target, type, fn, opts = {}) => {
    if (target && typeof target.addEventListener === 'function') {
      target.addEventListener(type, fn, { ...opts, signal: lifecycle.signal });
    }
  };

  const appRoot = buildWorkspaceSkeleton(doc, rootEl);
  const $id = (id) => appRoot.querySelector(`#${id}`);

  function el(tag, className = '', text = null) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== null && text !== undefined) node.textContent = String(text);
    return node;
  }

  const initialRepo = String(initialRepoId || '');
  const store = new WorkspaceStore({
    adapter,
    initialRepo,
    initialView: initialView === 'galaxy' ? 'galaxy' : 'repo',
    theme: theme === 'light' ? 'light' : 'dark',
  });

  appRoot.dataset.theme = store.theme;

  const btnBrand = $id('btn-brand');
  const capabilityBanner = $id('capability-banner');

  function renderCapabilityBanner() {
    // Keep the stage uncluttered: capability notes are surfaced contextually inside
    // each view (e.g., Source & Symbols GitHub sign-in) and via store.getCapabilityDisclosure().
    capabilityBanner.replaceChildren();
    capabilityBanner.classList.add('hidden');
  }

  const stageGrid = $id('stage-grid');
  const btnConstellation = $id('btn-constellation');
  const btnEstate = $id('btn-estate');
  const estatePulse = $id('estate-pulse');
  const estateLabel = $id('estate-label');
  const estateRev = $id('estate-rev');
  const btnSlice = $id('btn-slice');
  const sliceLabel = $id('slice-label');
  const sliceBadge = $id('slice-badge');
  const btnIsolate = $id('btn-isolate');
  const isolateLabel = $id('isolate-label');
  const isolateBadge = $id('isolate-badge');
  const btnIsolateClear = $id('btn-isolate-clear');
  const contextBannerWrap = $id('context-banner-wrap');

  const btnCompare = $id('btn-compare');
  const btnAddPane = $id('btn-add-pane');
  const btnReintegrate = $id('btn-reintegrate');
  const btnInvestigations = $id('btn-investigations');
  const btnTheme = $id('btn-theme');
  const btnTree = $id('btn-tree');
  const btnHostMenu = $id('btn-host-menu');
  const btnShortcuts = $id('btn-shortcuts');

  const reprSegment = $id('repr-segment');
  const btnAmnion = $id('btn-amnion');
  const viewGuideDock = $id('view-guide-dock');
  const btnViewGuide = $id('btn-view-guide');
  const viewGuideDot = $id('view-guide-dot');
  const popoverViewGuide = $id('popover-view-guide');

  const popoverEstate = $id('popover-estate');
  const popoverSlice = $id('popover-slice');
  const popoverIsolate = $id('popover-isolate');
  const popoverInvestigations = $id('popover-investigations');
  const popoverHostMenu = $id('popover-host-menu');
  const drawerTree = $id('drawer-tree');
  const inspectorPanel = $id('inspector-panel');
  const amnionBackdrop = $id('amnion-backdrop');
  const amnionHorizon = $id('amnion-horizon');
  const spotlightBackdrop = $id('spotlight-backdrop');
  const spotlightCard = $id('spotlight-card');
  const shortcutsBackdrop = $id('shortcuts-backdrop');
  const shortcutsCard = $id('shortcuts-card');
  const loadErrorVeil = $id('load-error-veil');
  const loadErrorCard = $id('load-error-card');
  const loadingVeil = $id('loading-veil');
  const loadingText = $id('loading-text');

  // ============================================================================
  // Shell UI Overlay State & Mounted Pane Controllers
  // ============================================================================

  const uiState = {
    estateOpen: false,
    estateQuery: '',
    sliceOpen: false,
    isolateOpen: false,
    investigationsOpen: false,
    hostMenuOpen: false,
    investigationDraft: '',
    investigationError: '',
    savingInvestigation: false,
    treeOpen: false,
    treeQuery: '',
    treePages: new Map(),
    amnionOpen: false,
    spotlightOpen: false,
    spotlightQuery: '',
    spotlightIndex: 0,
    shortcutsOpen: false,
    viewGuideOpen: false,
    viewGuidePinned: false,
    loadError: '',
    amnionBusy: false,
    lastAmnionReply: null,
    amnionCitationVisit: null,
    algebraA: 'slice_repo',
    algebraOp: 'intersect',
    algebraB: '',
  };

  const mountedPanes = new Map(); // paneId -> { paneEl, headerEl, viewportEl, representation, controller }

  function normalizeHostActions(rawActions) {
    const src = Array.isArray(rawActions)
      ? rawActions
      : (adapter && typeof adapter.getHostMenuActions === 'function' ? adapter.getHostMenuActions() : []);
    return Array.isArray(src) ? src.filter((a) => a && typeof a === 'object' && typeof a.label === 'string' && a.label.trim()) : [];
  }

  let currentHostMenuActions = normalizeHostActions(hostMenuActions);

  function visibleHostMenuActions() {
    // Keep signed-out preview and local Desktop quiet: show Settings only when real workspace/account actions exist.
    return currentHostMenuActions.some((a) => a.id !== 'sign_in') ? currentHostMenuActions : [];
  }

  function syncHostMenuTrigger() {
    const actions = visibleHostMenuActions();
    if (btnHostMenu) {
      btnHostMenu.classList.toggle('hidden', actions.length === 0);
    }
    if (actions.length === 0 && uiState.hostMenuOpen) {
      uiState.hostMenuOpen = false;
      syncOverlayVisibility();
    } else if (uiState.hostMenuOpen) {
      renderHostMenuPopover();
    }
    if (uiState.estateOpen) {
      renderEstatePopover();
    }
  }

  function closeAllPopovers(except = null) {
    if (except !== 'estate') uiState.estateOpen = false;
    if (except !== 'slice') uiState.sliceOpen = false;
    if (except !== 'isolate') uiState.isolateOpen = false;
    if (except !== 'investigations') uiState.investigationsOpen = false;
    if (except !== 'hostMenu') uiState.hostMenuOpen = false;
    if (except !== 'tree') uiState.treeOpen = false;
    if (except !== 'amnion') uiState.amnionOpen = false;
    if (except !== 'spotlight') uiState.spotlightOpen = false;
    if (except !== 'shortcuts') uiState.shortcutsOpen = false;
    if (except !== 'viewGuide') {
      uiState.viewGuideOpen = false;
      uiState.viewGuidePinned = false;
    }
  }

  function syncOverlayVisibility() {
    popoverEstate.classList.toggle('hidden', !uiState.estateOpen);
    popoverSlice.classList.toggle('hidden', !uiState.sliceOpen);
    if (popoverIsolate) popoverIsolate.classList.toggle('hidden', !uiState.isolateOpen);
    popoverInvestigations.classList.toggle('hidden', !uiState.investigationsOpen);
    if (popoverHostMenu) popoverHostMenu.classList.toggle('hidden', !uiState.hostMenuOpen);
    drawerTree.classList.toggle('hidden', !uiState.treeOpen);
    amnionBackdrop.classList.toggle('hidden', !uiState.amnionOpen);
    spotlightBackdrop.classList.toggle('hidden', !uiState.spotlightOpen);
    shortcutsBackdrop.classList.toggle('hidden', !uiState.shortcutsOpen);
    if (popoverViewGuide) popoverViewGuide.classList.toggle('hidden', !uiState.viewGuideOpen);

    btnEstate.classList.toggle('is-open', uiState.estateOpen);
    btnEstate.setAttribute('aria-expanded', String(uiState.estateOpen));
    btnBrand.setAttribute('aria-expanded', String(uiState.estateOpen));
    btnSlice.classList.toggle('is-open', uiState.sliceOpen);
    btnSlice.setAttribute('aria-expanded', String(uiState.sliceOpen));
    if (btnIsolate) {
      btnIsolate.classList.toggle('is-open', uiState.isolateOpen);
      btnIsolate.setAttribute('aria-expanded', String(uiState.isolateOpen));
    }
    btnInvestigations.classList.toggle('is-open', uiState.investigationsOpen);
    btnInvestigations.setAttribute('aria-expanded', String(uiState.investigationsOpen));
    if (btnHostMenu) {
      btnHostMenu.classList.toggle('is-open', uiState.hostMenuOpen);
      btnHostMenu.setAttribute('aria-expanded', String(uiState.hostMenuOpen));
    }
    btnTree.classList.toggle('is-open', uiState.treeOpen);
    btnTree.setAttribute('aria-expanded', String(uiState.treeOpen));
    if (btnShortcuts) {
      btnShortcuts.classList.toggle('is-open', uiState.shortcutsOpen);
      btnShortcuts.setAttribute('aria-expanded', String(uiState.shortcutsOpen));
    }
    if (btnViewGuide) {
      btnViewGuide.classList.toggle('is-open', uiState.viewGuideOpen);
      btnViewGuide.setAttribute('aria-expanded', String(uiState.viewGuideOpen));
    }
  }

  function renderTelemetryPulse() {
    if (!estatePulse) return;
    estatePulse.classList.remove('is-live', 'is-stale', 'is-error', 'is-loading');
    if (uiState.loadError) {
      estatePulse.classList.add('is-error');
      btnEstate.title = `Unable to load: ${uiState.loadError}`;
      return;
    }
    if (store.scaleMode === 'galaxy') {
      estatePulse.classList.add('is-live');
      const repos = store.getConstellationRepos();
      const orgs = store.constellation.organizations.length || 1;
      btnEstate.title = `${orgs} ${orgs === 1 ? 'organization' : 'organizations'} · ${repos.length} repositories`;
      return;
    }
    if (store.loading || !store.model) {
      estatePulse.classList.add('is-loading');
      btnEstate.title = 'Loading repository';
      return;
    }
    const freshness = String(store.model.freshness || 'live').toLowerCase();
    const fullName = store.model.repository || store.repoKey || 'Repository';
    if (freshness === 'stale' || freshness === 'degraded') {
      estatePulse.classList.add('is-stale');
      btnEstate.title = `${fullName} · ${freshness} at ${store.model.headShort || 'HEAD'}`;
    } else {
      estatePulse.classList.add('is-live');
      btnEstate.title = `${fullName} · ${store.model.headShort || 'HEAD'}`;
    }
  }

  function renderLoadErrorOverlay() {
    if (!loadErrorVeil || !loadErrorCard) return;
    const msg = uiState.loadError;
    loadErrorVeil.classList.toggle('hidden', !msg);
    loadErrorCard.replaceChildren();
    if (!msg) return;

    const head = el('div', 'dm-load-error-head');
    head.appendChild(el('span', 'dm-load-error-badge', 'UNAVAILABLE'));
    loadErrorCard.appendChild(head);
    loadErrorCard.appendChild(el('p', 'dm-load-error-msg', msg));

    const actions = el('div', 'dm-load-error-actions');
    const retryBtn = el('button', 'dm-load-error-btn is-primary', 'Retry');
    retryBtn.type = 'button';
    retryBtn.addEventListener('click', () => {
      uiState.loadError = '';
      renderLoadErrorOverlay();
      renderTelemetryPulse();
      store.loadRepo(store.repoKey || initialRepo || 'default').catch((err) => {
        uiState.loadError = err?.message || 'Unable to load repository.';
        renderLoadErrorOverlay();
        renderTelemetryPulse();
      });
    });
    actions.appendChild(retryBtn);

    const chooserBtn = el('button', 'dm-load-error-btn', 'Choose Repository');
    chooserBtn.type = 'button';
    chooserBtn.addEventListener('click', () => {
      uiState.loadError = '';
      renderLoadErrorOverlay();
      openEstateMenu(true);
    });
    actions.appendChild(chooserBtn);
    loadErrorCard.appendChild(actions);
  }

  async function activateRepositorySelection(repoKey, meta = null) {
    const key = String(repoKey || '').trim();
    if (!key) return;
    let hostHandled = false;
    if (typeof onSelectRepo === 'function') {
      try {
        const res = await onSelectRepo(key, meta);
        if (res === true || (res && typeof res === 'object' && res.handled === true)) {
          hostHandled = true;
        }
      } catch {}
    }
    if (hostHandled || lifecycle.signal.aborted) return;
    if (key !== store.repoKey || !store.model || store.scaleMode !== 'repo') {
      await store.loadRepo(key);
    }
  }

  function spotlightCandidates(query) {
    const q = String(query || '').trim().toLowerCase();
    if (store.scaleMode === 'galaxy') {
      const repos = store.getConstellationRepos();
      const scored = [];
      for (const r of repos) {
        const label = String(r.repository || r.repo_key || '');
        const orgLabel = String(r.organization_name || r.organization_slug || '');
        const hay = `${label} ${orgLabel} ${r.repo_key || ''}`.toLowerCase();
        const item = {
          kind: 'repo',
          repo: r,
          shortId: r.repo_key,
          label,
          communityName: orgLabel,
          degree: Number(r.module_count || 0),
          fileCount: 0,
        };
        if (!q) {
          scored.push({ ...item, score: (r.updated_at ? 50 : 0) + (Number(r.module_count) || 0) });
          continue;
        }
        const idx = hay.indexOf(q);
        if (idx >= 0) {
          const prefixBonus = label.toLowerCase().startsWith(q) || orgLabel.toLowerCase().startsWith(q) ? 1000 : 0;
          scored.push({ ...item, score: prefixBonus + 500 - idx });
        }
      }
      scored.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
      return scored.slice(0, 18);
    }

    const comps = Array.isArray(store.model?.components) ? store.model.components : [];
    const commLabelById = new Map((store.model?.communities || []).map((cm) => [cm.id, cm.label]));
    const scored = [];
    for (const c of comps) {
      const shortId = String(c.shortId || c.id || '');
      const label = String(c.name || c.label || shortId);
      const communityName = String(commLabelById.get(c.communityId) || c.communityName || c.layer || '');
      const degree = Number.isFinite(c.totalDegree) ? c.totalDegree : (Number.isFinite(c.degree) ? c.degree : 0);
      const fileCount = Number.isFinite(c.fileCount) ? c.fileCount : 0;
      const hay = `${label} ${shortId} ${communityName}`.toLowerCase();
      const item = { kind: 'component', comp: c, shortId, label, communityName, degree, fileCount };
      if (!q) {
        scored.push({ ...item, score: degree * 2 + fileCount * 0.25 });
        continue;
      }
      const idx = hay.indexOf(q);
      if (idx >= 0) {
        const prefixBonus = label.toLowerCase().startsWith(q) || shortId.toLowerCase().startsWith(q) ? 1000 : 0;
        scored.push({ ...item, score: prefixBonus + 500 - idx + degree });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.shortId.localeCompare(b.shortId));
    return scored.slice(0, 14);
  }

  function selectSpotlightComponent(item) {
    if (item?.kind === 'repo' && item.repo) {
      uiState.spotlightOpen = false;
      syncOverlayVisibility();
      activateRepositorySelection(item.repo.repo_key, item.repo).catch((err) => {
        uiState.loadError = err?.message || 'Unable to load repository.';
        renderLoadErrorOverlay();
        renderTelemetryPulse();
      });
      return;
    }
    const comp = item?.comp || item;
    if (!comp) return;
    const shortId = String(item?.shortId || comp.shortId || comp.id || '');
    if (!shortId) return;
    uiState.spotlightOpen = false;
    syncOverlayVisibility();
    const allRecs = typeof store.registry?.listAll === 'function' ? store.registry.listAll() : [];
    const match = allRecs.find(
      (r) =>
        r.primitive_kind === 'component_node' &&
        r.pane_id === store.activePaneId &&
        (r.metadata?.shortId === shortId || r.metadata?.componentId === shortId),
    ) || allRecs.find(
      (r) =>
        r.primitive_kind === 'component_node' &&
        (r.metadata?.shortId === shortId || r.metadata?.componentId === shortId),
    );
    const rec = match || store.selectSubject('component_node', shortId, store.activePaneId);
    if (match) {
      store.selectRecord(match);
    }
    const targetRec = store.selectedRecord || rec;
    const activeEntry = mountedPanes.get(store.activePaneId);
    if (targetRec && activeEntry?.controller?.canFocusComponent?.(targetRec)) {
      activeEntry.controller.focusComponent(targetRec);
    }
  }

  function renderSpotlight() {
    if (!spotlightCard) return;
    spotlightCard.replaceChildren();
    const header = el('div', 'dm-spotlight-head');
    const input = el('input', 'dm-spotlight-input');
    input.type = 'search';
    input.value = uiState.spotlightQuery;
    input.placeholder = store.scaleMode === 'galaxy'
      ? 'Jump to organization or repository...'
      : 'Jump to module or subsystem...';
    input.setAttribute('aria-label', store.scaleMode === 'galaxy' ? 'Filter organizations and repositories' : 'Filter repository modules');
    header.appendChild(input);

    const kbdEsc = el('kbd', 'kbd-hint', 'ESC');
    header.appendChild(kbdEsc);
    spotlightCard.appendChild(header);

    const list = el('div', 'dm-spotlight-list');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Matching modules');

    function populateList() {
      list.replaceChildren();
      const matches = spotlightCandidates(uiState.spotlightQuery);
      if (uiState.spotlightIndex >= matches.length) uiState.spotlightIndex = Math.max(0, matches.length - 1);
      if (matches.length === 0) {
        list.appendChild(el('div', 'dm-spotlight-empty', 'No matching modules in this repository.'));
        return matches;
      }
      matches.forEach((item, idx) => {
        const row = el('button', 'dm-spotlight-row');
        row.type = 'button';
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(idx === uiState.spotlightIndex));
        if (idx === uiState.spotlightIndex) row.classList.add('is-selected');

        const main = el('div', 'dm-spotlight-main');
        main.appendChild(el('span', 'dm-spotlight-name', item.label));
        if (item.shortId && item.shortId !== item.label) {
          main.appendChild(el('span', 'dm-spotlight-path mono', item.shortId));
        }
        row.appendChild(main);

        const meta = el('div', 'dm-spotlight-meta');
        if (item.communityName) meta.appendChild(el('span', 'dm-spotlight-chip', item.communityName));
        if (item.degree > 0) meta.appendChild(el('span', 'dm-spotlight-chip mono', `${item.degree} ${item.degree === 1 ? 'link' : 'links'}`));
        row.appendChild(meta);

        row.addEventListener('click', () => selectSpotlightComponent(item));
        list.appendChild(row);
      });
      return matches;
    }

    let currentMatches = populateList();
    input.addEventListener('input', () => {
      uiState.spotlightQuery = input.value;
      uiState.spotlightIndex = 0;
      currentMatches = populateList();
    });
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (currentMatches.length > 0) {
          uiState.spotlightIndex = (uiState.spotlightIndex + 1) % currentMatches.length;
          currentMatches = populateList();
        }
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (currentMatches.length > 0) {
          uiState.spotlightIndex = (uiState.spotlightIndex - 1 + currentMatches.length) % currentMatches.length;
          currentMatches = populateList();
        }
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (currentMatches[uiState.spotlightIndex]) {
          selectSpotlightComponent(currentMatches[uiState.spotlightIndex]);
        }
      }
    });

    spotlightCard.appendChild(list);
    setTimeout(() => input.focus(), 0);
  }

  function openSpotlight(open) {
    closeAllPopovers(open ? 'spotlight' : null);
    uiState.spotlightOpen = Boolean(open);
    if (uiState.spotlightOpen) {
      uiState.spotlightQuery = '';
      uiState.spotlightIndex = 0;
      renderSpotlight();
    }
    syncOverlayVisibility();
  }

  function renderShortcutsModal() {
    if (!shortcutsCard) return;
    shortcutsCard.replaceChildren();
    const head = el('div', 'dm-shortcuts-head');
    head.appendChild(el('h2', 'dm-shortcuts-title', 'Keyboard Shortcuts'));
    const closeBtn = el('button', 'pop-close', '\u00d7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close keyboard shortcuts');
    closeBtn.addEventListener('click', () => openShortcuts(false));
    head.appendChild(closeBtn);
    shortcutsCard.appendChild(head);

    const rows = [
      ['/', 'Quick-jump to any module or workspace'],
      ['\u2318K / A', 'Open Amnion'],
      ['1 - 6', 'Switch active view'],
      ['C', 'Toggle side-by-side compare'],
      ['O', 'Toggle architecture outline'],
      ['F', 'Isolate orgs / repos (constellation)'],
      ['I', 'Show view guide & legend'],
      ['R', 'Reset 3D camera framing'],
      ['T', 'Toggle dark / light theme'],
      ['\u2325 + Arrows', 'Inspect selected module in 3D'],
      ['?', 'Show or hide shortcuts'],
      ['Esc', 'Close overlay or clear selection'],
    ];
    const grid = el('dl', 'dm-shortcuts-grid');
    for (const [keys, desc] of rows) {
      const item = el('div', 'dm-shortcut-row');
      const dt = el('dt', 'dm-shortcut-keys');
      dt.appendChild(el('kbd', 'kbd-hint', keys));
      const dd = el('dd', 'dm-shortcut-desc', desc);
      item.appendChild(dt);
      item.appendChild(dd);
      grid.appendChild(item);
    }
    shortcutsCard.appendChild(grid);
  }

  // ============================================================================
  // Bottom-Right View Guide (i), Dynamic Legend & Live Update Beacon
  // ============================================================================

  let viewGuideHoverTimer = null;
  let viewGuideAckTimer = null;

  function activeViewGuideKey() {
    if (store.scaleMode === 'galaxy') return 'galaxy';
    const repr = store.getActivePane()?.representation || 'mesh';
    if (repr === 'field') return 'metrics';
    if (repr === 'governance') return 'custody';
    return repr;
  }

  function formatAgo(ts) {
    if (!ts) return 'just now';
    const diff = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (diff < 10) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    const mins = Math.round(diff / 60);
    if (mins < 60) return `${mins}m ago`;
    return `${Math.round(mins / 60)}h ago`;
  }

  function buildViewGuideSpec(viewKey) {
    const model = store.model;
    const pane = store.getActivePane();
    const slice = store.getActiveSlice();
    const modCount = slice?.componentIds?.length ?? model?.components?.length ?? 0;
    const edgeCount = slice?.edgeKeys?.length ?? model?.edges?.length ?? 0;
    const sccCount = (model?.sccs || []).length;

    if (viewKey === 'galaxy') {
      const repos = store.getConstellationRepos();
      const orgs = store.constellation.organizations.length || 1;
      const liveCount = store.constellation.livePulses?.size || 0;
      return {
        title: 'All Workspaces',
        stat: `${orgs} org${orgs === 1 ? '' : 's'} · ${repos.length} repo${repos.length === 1 ? '' : 's'}`,
        summary: 'Every organization you have access to orbits as a spiral galaxy; each orbital beacon is a repository sized by architectural mass. Scroll or click any beacon to dive straight into its codebase, or press F to isolate subsets.',
        hint: 'Drag to orbit · Scroll into a beacon to open · Shift+click to isolate',
        legend: [
          { swatch: 'emerald', label: 'Verified repository beacon', detail: 'Current checks passed' },
          { swatch: 'cyan', label: 'Observed repository beacon', detail: 'Active architecture indexed' },
          { swatch: 'crimson', label: 'Attention / cycle beacon', detail: 'Cycles or alerts present' },
          { swatch: 'pulse', label: 'Live update sonar ring', detail: liveCount > 0 ? `${liveCount} active right now` : 'Recent Decapod / commit activity' },
        ],
      };
    }

    if (viewKey === 'matrix') {
      return {
        title: 'Dependency Matrix',
        stat: `${modCount}×${modCount} · ${edgeCount} links`,
        summary: 'A 3D milled-glass Design Structure Matrix of your architecture. Rows are callers, columns are dependencies, and the cyan diagonal marks each module. Cells above the diagonal reveal circular feedback cycles.',
        hint: 'Hover any prism to trace a live caller-to-callee arc · Click to simulate cutting',
        legend: [
          { swatch: 'cyan', label: 'Diagonal module spine', detail: 'Module row/column alignment' },
          { swatch: 'teal', label: 'Acyclic dependency prism', detail: 'Taller prism = stronger coupling' },
          { swatch: 'crimson', label: 'Circular cycle tower', detail: 'Upper-triangle mutual import loop' },
          { swatch: 'amber', label: 'Fragile stability link', detail: 'Stable module depends on unstable' },
        ],
      };
    }

    if (viewKey === 'spacetime') {
      const epochs = (model?.epochs || []).length;
      return {
        title: 'Spacetime Strata',
        stat: epochs > 0 ? `${epochs} strata · HEAD ${model?.headShort || ''}` : `HEAD ${model?.headShort || ''}`,
        summary: 'Chronological crystalline strata rising through commit history up to the glowing cyan HEAD ring. Vertical worldline ribbons connect each module across revisions so you can watch architecture evolve over time.',
        hint: 'Use Play / scrubber above dock · Double-click any disc to inspect that revision',
        legend: [
          { swatch: 'cyan', label: 'HEAD astrolabe disc', detail: 'Current committed architecture' },
          { swatch: 'slate', label: 'Historical commit stratum', detail: 'Earlier observed snapshot' },
          { swatch: 'teal', label: 'Module worldline ribbon', detail: 'Continuous module trajectory' },
          { swatch: 'emerald', label: 'Change burst ring', detail: 'Module modified in this commit' },
        ],
      };
    }

    if (viewKey === 'metrics') {
      const fId = pane?.fieldId || 'four_reality';
      const fieldObj = SCALAR_FIELDS.find((f) => f.id === fId) || SCALAR_FIELDS[0];
      const fieldLabel = fieldObj?.label || 'Proof Posture';
      const fieldBlurb = {
        four_reality: 'Proof Posture contrasts observed modules against cryptographically verified ones, elevating gaps that still need validation proof.',
        betweenness_cb: 'Betweenness highlights architectural crossroads sitting on the most dependency paths across your codebase.',
        sdp_instability: 'Instability measures outgoing vs total dependencies (0.00 = stable core, 1.00 = volatile leaf).',
        observed_churn: 'Observed Churn elevates modules touched most frequently across the loaded commit window.',
      }[fId] || 'Continuous 3D elevation surface mapping architectural intensity across modules.';
      let peakDetail = 'Highest measured concentration in scope';
      if (model && Array.isArray(model.components) && model.components.length > 0) {
        const compSet = slice?.componentIds ? new Set(slice.componentIds) : null;
        let bestId = '';
        let bestVal = -Infinity;
        for (const c of model.components) {
          if (compSet && !compSet.has(c.id)) continue;
          let v = 0;
          if (fId === 'four_reality') {
            v = c.fourReality === 'verified_current' ? 1.0 : c.fourReality === 'proven_stale' ? 0.65 : 0.35;
          } else if (fId === 'betweenness_cb') {
            v = Number(c.cbDir ?? c.centrality ?? 0);
          } else if (fId === 'sdp_instability') {
            v = Number(c.instability ?? 0);
          } else if (fId === 'observed_churn') {
            v = Number(c.churn ?? c.commitCount ?? 0);
          }
          if (v > bestVal) {
            bestVal = v;
            bestId = c.shortId || c.id;
          }
        }
        if (bestId && bestVal > 0) {
          const fmtVal = fId === 'four_reality'
            ? (bestVal >= 0.9 ? 'Verified' : bestVal >= 0.6 ? 'Stale' : 'Observed')
            : (fId === 'sdp_instability' || fId === 'betweenness_cb'
              ? bestVal.toFixed(2)
              : `${Math.round(bestVal)} changes`);
          peakDetail = `Peak: ${bestId} (${fmtVal})`;
        }
      }
      return {
        title: `Metrics · ${fieldLabel}`,
        stat: `${modCount} modules`,
        summary: `A 3D cutaway topographic elevation slab projecting ${fieldLabel.toLowerCase()} across your codebase. ${fieldBlurb}`,
        hint: 'Switch metric pills above the dock · Hover any spire to isolate its neighbors',
        spectrum: true,
        legend: [
          { swatch: 'cyan', label: 'Glass telemetry spire', detail: 'Module elevation needle & crown beacon' },
          { swatch: 'crimson', label: 'Peak hotspot spire', detail: peakDetail },
        ],
      };
    }

    if (viewKey === 'custody') {
      const tasks = (model?.tasks || []).length;
      const contribs = (model?.contributions || []).length;
      return {
        title: 'Custody Vault',
        stat: `${contribs} commits · ${tasks} tasks`,
        summary: 'Four concentric verification rings radiating from the central repository vault; tying committed code, recorded contributions, verification checks, and Decapod governance tasks into one auditable plane.',
        hint: 'Orbit to compare verified vs observed modules · Click any pillar or ring to inspect',
        legend: [
          { swatch: 'emerald', label: 'Verified & passing pillar', detail: 'Backed by passing validation proof' },
          { swatch: 'cyan', label: 'Observed module ring', detail: 'Indexed code structure without proof yet' },
          { swatch: 'amber', label: 'Governance & tasks ring', detail: 'Linked specs and Decapod todos' },
          { swatch: 'crimson', label: 'Attention / stale proof', detail: 'Needs re-verification or has cycle' },
        ],
      };
    }

    if (viewKey === 'source') {
      return {
        title: 'Source & Symbols',
        stat: `${modCount} modules`,
        summary: 'Read-only syntax-highlighted code explorer, symbol jump outline, and unified Git commit diff inspector synchronized with your active architectural slice.',
        hint: 'Filter modules on the left · Click any symbol chip to jump · Copy path or code',
        legend: [
          { swatch: 'cyan', label: 'Types, interfaces & structs', detail: 'Structural declarations' },
          { swatch: 'teal', label: 'Functions & methods', detail: 'Callable entrypoints' },
          { swatch: 'emerald', label: 'Diff additions (+)', detail: 'Lines introduced in commit' },
          { swatch: 'crimson', label: 'Diff removals (-)', detail: 'Lines removed in commit' },
        ],
      };
    }

    // Default: Mesh
    return {
      title: 'Architecture Mesh',
      stat: sccCount > 0 ? `${modCount} modules · ${sccCount} cycle${sccCount === 1 ? '' : 's'}` : `${modCount} modules · ${edgeCount} links`,
      summary: 'A live 3D map of your codebase. Each machined monolith is a module grouped inside translucent subsystem shells; luminous arcs trace direct module-to-module dependencies both across and within groups.',
      hint: 'Hover to spotlight 1-hop callers & callees · Click to inspect · Drag to orbit · Scroll to zoom',
      legend: [
        { swatch: 'cyan', label: 'Healthy module monolith', detail: 'Height & form reflect role and mass' },
        { swatch: 'crimson', label: 'Dependency cycle', detail: 'Glowing red aura marks circular imports' },
        { swatch: 'teal', label: 'Module-to-module flow arc', detail: 'Pearls stream caller -> callee' },
        { swatch: 'amber', label: 'Outgoing / fragile dependency', detail: 'Highlighted on hover or stability drift' },
      ],
    };
  }

  function renderViewGuide() {
    if (!viewGuideDock || !btnViewGuide || !popoverViewGuide) return;
    const viewKey = activeViewGuideKey();
    const updateState = store.getViewUpdateState?.(viewKey) || { unread: false, count: 0, items: [] };
    const isInspectorOpen = Boolean(store.selectedRecord && store.model);
    viewGuideDock.classList.toggle('inspector-shifted', isInspectorOpen);
    btnViewGuide.dataset.viewKey = viewKey;
    btnViewGuide.classList.toggle('is-beaconing', Boolean(updateState.unread));
    if (viewGuideDot) viewGuideDot.classList.toggle('hidden', !updateState.unread);
    btnViewGuide.setAttribute(
      'aria-label',
      updateState.unread
        ? `View guide and legend (${updateState.latestText || 'recent update'})`
        : 'View guide and legend',
    );

    if (!uiState.viewGuideOpen) return;

    const spec = buildViewGuideSpec(viewKey);
    popoverViewGuide.replaceChildren();

    const head = el('div', 'vg-head');
    const titleWrap = el('div', 'vg-title-wrap');
    titleWrap.appendChild(el('span', 'vg-title', spec.title));
    if (spec.stat) titleWrap.appendChild(el('span', 'vg-stat mono', spec.stat));
    head.appendChild(titleWrap);
    const closeBtn = el('button', 'pop-close', '\u00d7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close view guide');
    closeBtn.addEventListener('click', () => openViewGuide(false));
    head.appendChild(closeBtn);
    popoverViewGuide.appendChild(head);

    popoverViewGuide.appendChild(el('p', 'vg-summary', spec.summary));

    if (spec.spectrum) {
      const rampWrap = el('div', 'vg-spectrum-wrap');
      const rampLabels = el('div', 'vg-spectrum-labels mono');
      rampLabels.appendChild(el('span', '', 'LOW'));
      rampLabels.appendChild(el('span', '', 'ELEVATED'));
      rampLabels.appendChild(el('span', '', 'PEAK'));
      rampWrap.appendChild(rampLabels);
      rampWrap.appendChild(el('div', 'vg-spectrum-bar'));
      popoverViewGuide.appendChild(rampWrap);
    }

    const legendSec = el('div', 'vg-legend');
    legendSec.appendChild(el('div', 'vg-section-label', 'Legend'));
    for (const item of spec.legend) {
      const row = el('div', 'vg-legend-row');
      row.appendChild(el('span', `vg-swatch is-${item.swatch}`));
      const txt = el('div', 'vg-legend-text');
      txt.appendChild(el('span', 'vg-legend-name', item.label));
      if (item.detail) txt.appendChild(el('span', 'vg-legend-detail', item.detail));
      row.appendChild(txt);
      legendSec.appendChild(row);
    }
    popoverViewGuide.appendChild(legendSec);

    if (updateState.items.length > 0) {
      const actSec = el('div', 'vg-updates');
      actSec.appendChild(el('div', 'vg-section-label', updateState.unread ? 'Recent Updates · New' : 'Recent Activity'));
      for (const u of updateState.items.slice(0, 3)) {
        const row = el('div', 'vg-update-row');
        row.appendChild(el('span', `vg-update-dot is-${u.kind || 'update'}`));
        row.appendChild(el('span', 'vg-update-text', u.text));
        row.appendChild(el('span', 'vg-update-time mono', formatAgo(u.ts)));
        actSec.appendChild(row);
      }
      popoverViewGuide.appendChild(actSec);
    }

    if (spec.hint) {
      popoverViewGuide.appendChild(el('div', 'vg-hint', spec.hint));
    }
  }

  function openViewGuide(open, { pinned = false } = {}) {
    if (viewGuideHoverTimer) { clearTimeout(viewGuideHoverTimer); viewGuideHoverTimer = null; }
    if (viewGuideAckTimer) { clearTimeout(viewGuideAckTimer); viewGuideAckTimer = null; }
    uiState.viewGuideOpen = Boolean(open);
    uiState.viewGuidePinned = open ? Boolean(pinned) : false;
    if (uiState.viewGuideOpen) {
      renderViewGuide();
      const key = activeViewGuideKey();
      viewGuideAckTimer = setTimeout(() => {
        store.acknowledgeViewUpdates?.(key);
      }, 450);
    }
    syncOverlayVisibility();
  }

  function openShortcuts(open) {
    closeAllPopovers(open ? 'shortcuts' : null);
    uiState.shortcutsOpen = Boolean(open);
    if (uiState.shortcutsOpen) {
      renderShortcutsModal();
    }
    syncOverlayVisibility();
  }

  // ============================================================================
  // Multi-Pane Stage Synchronization
  // ============================================================================

  function addThirdPane() {
    if (store.panes.length >= 3) return;
    const usedReprs = new Set(store.panes.map((p) => p.representation));
    const fallbackOrder = ['spacetime', 'matrix', 'field', 'governance', 'source', 'mesh'];
    const nextRepr = fallbackOrder.find((r) => !usedReprs.has(r)) || 'spacetime';
    const active = store.getActivePane() || store.panes[0];
    const slice = store.getSlice(active?.sliceId);
    const historicalExperiment = slice?.is_hypothetical && slice.epochId;
    const paneId = ['pane_1', 'pane_2', 'pane_3'].find((id) => !store.getPane(id));
    const pane3 = {
      paneId,
      sliceId: active?.sliceId || 'slice_repo',
      representation: historicalExperiment ? 'matrix' : nextRepr,
      epochId: active?.epochId ?? null,
      fieldId: active?.fieldId || 'four_reality',
    };
    store.panes = [...store.panes, pane3];
    store.activePaneId = paneId;
    store._emit('pane_split', { paneId });
  }

  function renderPaneMicroHeader(headerEl, pane) {
    headerEl.replaceChildren();
    const isSplit = store.panes.length >= 2;
    headerEl.classList.toggle('hidden', !isSplit);
    if (!isSplit || !store.model) return;

    const slice = store.getSlice(pane.sliceId);
    const historicalExperiment = Boolean(slice?.is_hypothetical && slice.epochId);
    const left = el('div', 'pane-micro-group');
    left.appendChild(el('span', 'pane-id-dot'));

    // Slice selector
    const sliceSel = el('select', 'pane-micro-select');
    sliceSel.setAttribute('aria-label', `Slice for ${pane.paneId}`);
    for (const s of store.slices) {
      const opt = el('option', '', `${s.name} (${s.componentIds.length})`);
      opt.value = s.id;
      opt.selected = s.id === pane.sliceId;
      sliceSel.appendChild(opt);
    }
    sliceSel.addEventListener('change', () => {
      store.setActivePane(pane.paneId);
      store.setPaneSlice(pane.paneId, sliceSel.value);
    });
    left.appendChild(sliceSel);

    // Representation selector
    const reprSel = el('select', 'pane-micro-select');
    reprSel.setAttribute('aria-label', `Representation for ${pane.paneId}`);
    reprSel.disabled = historicalExperiment;
    for (const r of REPRESENTATIONS) {
      const opt = el('option', '', `${r.shortLabel} (${r.dim})`);
      opt.value = r.id;
      opt.selected = r.id === pane.representation;
      reprSel.appendChild(opt);
    }
    reprSel.addEventListener('change', () => {
      store.setActivePane(pane.paneId);
      store.setPaneRepresentation(pane.paneId, reprSel.value);
    });
    left.appendChild(reprSel);

    // Epoch selector
    const epSel = el('select', 'pane-micro-select');
    epSel.setAttribute('aria-label', `Temporal epoch for ${pane.paneId}`);
    epSel.disabled = historicalExperiment;
    const headOpt = el('option', '', `HEAD · ${store.model.headShort}`);
    headOpt.value = '';
    headOpt.selected = !pane.epochId;
    epSel.appendChild(headOpt);
    for (const ep of store.model.epochs || []) {
      const opt = el('option', '', ep.label);
      opt.value = ep.epoch_id;
      opt.selected = ep.epoch_id === pane.epochId;
      epSel.appendChild(opt);
    }
    epSel.addEventListener('change', () => {
      store.setActivePane(pane.paneId);
      store.setPaneEpoch(pane.paneId, epSel.value || null);
    });
    left.appendChild(epSel);

    // Field selector (shown when pane is mesh or field)
    if (pane.representation === 'mesh' || pane.representation === 'field') {
      const fldSel = el('select', 'pane-micro-select');
      fldSel.setAttribute('aria-label', `Scalar field for ${pane.paneId}`);
      for (const f of SCALAR_FIELDS) {
        const opt = el('option', '', f.shortLabel);
        opt.value = f.id;
        opt.selected = f.id === pane.fieldId;
        fldSel.appendChild(opt);
      }
      fldSel.addEventListener('change', () => {
        store.setActivePane(pane.paneId);
        store.setPaneField(pane.paneId, fldSel.value);
      });
      left.appendChild(fldSel);
    }

    headerEl.appendChild(left);

    // Right controls: Expand (solo this pane) / Close
    const right = el('div', 'pane-micro-group');
    const expandBtn = el('button', 'pane-micro-btn', 'Expand');
    expandBtn.type = 'button';
    expandBtn.title = 'Focus this pane solo across full stage';
    expandBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const keep = { ...pane, paneId: 'pane_1' };
      for (const p of store.panes) {
        if (p.paneId !== pane.paneId) store.registry.clearPane(p.paneId);
      }
      store.panes = [keep];
      store.activePaneId = 'pane_1';
      store._emit('reintegrated', { paneId: 'pane_1' });
    });
    right.appendChild(expandBtn);

    if (store.panes.length > 1) {
      const closeBtn = el('button', 'pane-micro-btn', '×');
      closeBtn.type = 'button';
      closeBtn.title = `Close ${pane.paneId}`;
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.closePane(pane.paneId);
      });
      right.appendChild(closeBtn);
    }
    headerEl.appendChild(right);
  }

  function describeWebGLFallback(reason, detail) {
    if (reason === 'shader_setup_failed') {
      return detail || 'WebGL2 shader setup failed: displaying accessible 2D architecture view.';
    }
    if (reason === 'webgl_context_lost') {
      return detail || 'WebGL2 graphics context was lost: displaying accessible 2D architecture view.';
    }
    return detail || 'WebGL2 is unavailable in this browser: displaying accessible 2D architecture view.';
  }

  function mountMeshWithFallback(viewportEl, pane) {
    viewportEl.replaceChildren();
    const meshHost = el('div', 'pane-mesh-host');
    meshHost.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    viewportEl.appendChild(meshHost);

    let meshCtrl = null;
    let fallbackCtrl = null;
    let fallbackWrap = null;
    let fallbackMode = pane.representation && pane.representation !== 'mesh' ? pane.representation : 'matrix';
    let fallbackReason = null;
    let fallbackDetail = null;
    let destroyed = false;

    function tearDownFallback() {
      if (fallbackCtrl) {
        try {
          fallbackCtrl.destroy?.();
        } catch {}
        fallbackCtrl = null;
      }
      if (fallbackWrap && fallbackWrap.parentNode === viewportEl) {
        viewportEl.removeChild(fallbackWrap);
      }
      fallbackWrap = null;
      fallbackReason = null;
      fallbackDetail = null;
    }

    function activateFallback(reason, detail, keepMeshForRestore) {
      if (destroyed) return;
      if (!keepMeshForRestore && meshCtrl) {
        try {
          meshCtrl.destroy?.();
        } catch {}
        meshCtrl = null;
        if (meshHost.parentNode === viewportEl) {
          viewportEl.removeChild(meshHost);
        }
      } else if (meshHost) {
        meshHost.style.display = 'none';
      }

      if (fallbackWrap && fallbackReason === reason) {
        return;
      }
      tearDownFallback();
      fallbackReason = reason || 'webgl2_unavailable';
      fallbackDetail = describeWebGLFallback(fallbackReason, detail);

      fallbackWrap = el('div', 'dm-render-fallback');
      fallbackWrap.dataset.renderFallback = 'true';
      fallbackWrap.dataset.renderFallbackReason = fallbackReason;
      fallbackWrap.dataset.fallbackRepresentation = fallbackMode;

      const banner = el('div', 'dm-render-fallback-banner');
      banner.setAttribute('role', 'status');
      banner.setAttribute('aria-live', 'polite');

      const msg = el('span', 'dm-render-fallback-text', fallbackDetail);
      banner.appendChild(msg);

      const switcher = el('div', 'dm-render-fallback-switch');
      switcher.setAttribute('role', 'group');
      switcher.setAttribute('aria-label', 'Accessible 2D representation');
      const fallbackModes = [
        ['matrix', 'Matrix'],
        ['field', 'Field'],
        ['spacetime', 'Spacetime'],
      ];
      for (const [mode, label] of fallbackModes) {
        const btn = el('button', 'dm-render-fallback-btn', label);
        btn.type = 'button';
        btn.dataset.fallbackMode = mode;
        btn.setAttribute('aria-pressed', String(fallbackMode === mode));
        if (fallbackMode === mode) btn.classList.add('is-active');
        btn.addEventListener('click', () => {
          if (destroyed || fallbackMode === mode) return;
          fallbackMode = mode;
          const prevReason = fallbackReason;
          const prevDetail = fallbackDetail;
          tearDownFallback();
          activateFallback(prevReason, prevDetail, keepMeshForRestore);
        });
        switcher.appendChild(btn);
      }
      banner.appendChild(switcher);

      const fallbackHost = el('div', 'dm-render-fallback-stage');
      fallbackWrap.appendChild(banner);
      fallbackWrap.appendChild(fallbackHost);
      viewportEl.appendChild(fallbackWrap);

      fallbackCtrl = mountPlanarView(fallbackHost, store, pane.paneId, fallbackMode);
    }

    function onRenderStateChange(state) {
      if (destroyed) return;
      if (state?.ok) {
        tearDownFallback();
        if (meshHost.parentNode !== viewportEl) {
          viewportEl.appendChild(meshHost);
        }
        meshHost.style.display = '';
        meshCtrl?.resize?.();
        return;
      }
      const keepForRestore = state?.reason === 'webgl_context_lost';
      activateFallback(state?.reason || 'webgl2_unavailable', state?.detail, keepForRestore);
    }

    meshCtrl = mountMesh3DView(meshHost, store, pane.paneId, {
      onRenderStateChange,
      onSelectConstellationRepo: (repoKey, star) => {
        return activateRepositorySelection(repoKey, star).catch((err) => {
          uiState.loadError = err?.message || 'Unable to load repository.';
          renderLoadErrorOverlay();
          renderTelemetryPulse();
        });
      },
    });
    const initialMetrics = meshCtrl.getMetrics?.();
    if (!initialMetrics?.glContextOk) {
      const reason = initialMetrics?.fallbackReason || 'webgl2_unavailable';
      const keepForRestore = reason === 'webgl_context_lost';
      activateFallback(reason, initialMetrics?.fallbackDetail, keepForRestore);
    }

    return {
      update: () => (fallbackCtrl ? fallbackCtrl.update?.() : meshCtrl?.update?.()),
      updateHover: () => (fallbackCtrl ? fallbackCtrl.update?.() : meshCtrl?.updateHover?.()),
      resize: () => (fallbackCtrl ? fallbackCtrl.resize?.() : meshCtrl?.resize?.()),
      syncFallbackRepresentation: (nextRepr) => {
        if (!fallbackCtrl || destroyed) return;
        const nextMode = nextRepr && nextRepr !== 'mesh' ? nextRepr : 'matrix';
        if (nextMode === fallbackMode) return;
        fallbackMode = nextMode;
        const prevReason = fallbackReason;
        const prevDetail = fallbackDetail;
        const keepMeshForRestore = prevReason === 'webgl_context_lost';
        tearDownFallback();
        activateFallback(prevReason, prevDetail, keepMeshForRestore);
      },
      snapCamera: () => meshCtrl?.snapCamera?.(),
      resetCamera: () => (fallbackCtrl ? fallbackCtrl.resetCamera?.() : meshCtrl?.resetCamera?.()),
      setCameraAngles: (...args) => meshCtrl?.setCameraAngles?.(...args),
      focusGalaxyOrg: (orgId) => meshCtrl?.focusGalaxyOrg?.(orgId),
      getCameraPose: () => meshCtrl?.getCameraPose?.() || null,
      restoreCameraPose: (pose) => meshCtrl?.restoreCameraPose?.(pose),
      canFocusComponent: (record) => Boolean(meshCtrl?.canFocusComponent?.(record)),
      focusComponent: (record) => meshCtrl?.focusComponent?.(record),
      hasComponentFocus: () => Boolean(meshCtrl?.hasComponentFocus?.()),
      returnFromComponentFocus: () => meshCtrl?.returnFromComponentFocus?.(),
      getMetrics: () => {
        if (fallbackCtrl) {
          return {
            ...(fallbackCtrl.getMetrics?.() || {}),
            glContextOk: false,
            fallbackActive: true,
            fallbackReason,
            fallbackRepresentation: fallbackMode,
          };
        }
        return {
          ...(meshCtrl?.getMetrics?.() || {}),
          fallbackActive: false,
        };
      },
      destroy: () => {
        if (destroyed) return;
        destroyed = true;
        tearDownFallback();
        if (meshCtrl) {
          try {
            meshCtrl.destroy?.();
          } catch {}
          meshCtrl = null;
        }
        if (meshHost.parentNode === viewportEl) {
          viewportEl.removeChild(meshHost);
        }
      },
    };
  }

  let spacetimePlayTimer = null;
  let spacetimePlayingPaneId = null;

  function stopSpacetimePlayback() {
    if (spacetimePlayTimer !== null) {
      clearInterval(spacetimePlayTimer);
      spacetimePlayTimer = null;
    }
    spacetimePlayingPaneId = null;
  }

  function renderPaneLensBar(lensBarEl, pane, controller) {
    if (!lensBarEl) return;
    const model = store.model;
    const repr = pane?.representation || 'mesh';
    const isFallback = Boolean(controller?.getMetrics?.()?.fallbackActive);
    if (spacetimePlayingPaneId === pane?.paneId && repr !== 'spacetime') {
      stopSpacetimePlayback();
    }
    if (!model || store.scaleMode === 'galaxy' || isFallback || repr === 'mesh' || repr === 'source') {
      lensBarEl.hidden = true;
      lensBarEl.replaceChildren();
      return;
    }

    const slice = store.getSlice(pane.sliceId) || store.activeSlice;
    lensBarEl.replaceChildren();
    lensBarEl.dataset.lens = repr;

    if (repr === 'field') {
      const grp = el('div', 'mesh-lens-group');
      grp.setAttribute('role', 'group');
      grp.setAttribute('aria-label', 'Scalar metric surface');
      for (const f of SCALAR_FIELDS) {
        const btn = el('button', `mesh-lens-btn${pane.fieldId === f.id ? ' is-active' : ''}`, f.shortLabel);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(pane.fieldId === f.id));
        btn.addEventListener('click', () => {
          store.setActivePane(pane.paneId);
          store.setPaneField(pane.paneId, f.id);
        });
        grp.appendChild(btn);
      }
      lensBarEl.appendChild(grp);
      lensBarEl.hidden = false;
      return;
    }

    if (repr === 'matrix') {
      const historical = pane.epochId ? store.getPaneHistoricalMatrix(pane.paneId) : null;
      const order = historical?.status === 'observed' ? historical.order : (slice ? store.getTarjanOrder(slice.id) : null);
      if (order) {
        const n = order.orderedIds.length;
        lensBarEl.appendChild(el('span', 'mesh-lens-stat accent', `${n}×${n}`));
        lensBarEl.appendChild(el('span', 'mesh-lens-stat', `${order.cells.length} links`));
        if (order.aboveDiagonalCount > 0) {
          lensBarEl.appendChild(el('span', 'mesh-lens-stat danger', `${order.aboveDiagonalCount} ${order.aboveDiagonalCount === 1 ? 'cycle' : 'cycles'}`));
        } else {
          lensBarEl.appendChild(el('span', 'mesh-lens-stat ok', 'Acyclic'));
        }
        const sdpCount = order.cells.filter((c) => c.isSdp).length;
        if (sdpCount > 0) {
          lensBarEl.appendChild(el('span', 'mesh-lens-stat warn', `${sdpCount} fragile`));
        }
        lensBarEl.hidden = false;
        return;
      }
      lensBarEl.hidden = true;
      return;
    }

    if (repr === 'spacetime') {
      const rawEpochs = Array.isArray(model.epochs) ? model.epochs : [];
      const epochs = rawEpochs.slice(-14);
      const epCount = Math.max(1, epochs.length);
      const commits = model.historyEpochs?.total_governed_commits_exact ?? model.contributions?.length ?? 0;

      if (epochs.length > 1) {
        const isPlaying = spacetimePlayingPaneId === pane.paneId && spacetimePlayTimer !== null;
        const playBtn = el('button', `mesh-lens-btn mesh-lens-play${isPlaying ? ' is-active' : ''}`, isPlaying ? 'Pause' : 'Play');
        playBtn.type = 'button';
        playBtn.setAttribute('aria-pressed', String(isPlaying));
        playBtn.setAttribute('aria-label', isPlaying ? 'Pause spacetime playback' : 'Play spacetime timeline');
        playBtn.addEventListener('click', () => {
          store.setActivePane(pane.paneId);
          if (spacetimePlayingPaneId === pane.paneId && spacetimePlayTimer !== null) {
            stopSpacetimePlayback();
            renderPaneLensBar(lensBarEl, store.getPane(pane.paneId) || pane, controller);
            return;
          }
          stopSpacetimePlayback();
          spacetimePlayingPaneId = pane.paneId;
          let curIdx = pane.epochId ? epochs.findIndex((e) => e.epoch_id === pane.epochId) : -1;
          const stepNext = () => {
            const pNow = store.getPane(pane.paneId);
            if (!pNow || pNow.representation !== 'spacetime') {
              stopSpacetimePlayback();
              return;
            }
            curIdx++;
            if (curIdx >= epochs.length) {
              stopSpacetimePlayback();
              store.setPaneEpoch(pane.paneId, null);
              return;
            }
            const targetEp = epochs[curIdx];
            store.setPaneEpoch(pane.paneId, curIdx === epochs.length - 1 ? null : targetEp.epoch_id);
          };
          stepNext();
          spacetimePlayTimer = setInterval(stepNext, 1350);
          renderPaneLensBar(lensBarEl, store.getPane(pane.paneId) || pane, controller);
        });
        lensBarEl.appendChild(playBtn);

        const rail = el('div', 'mesh-lens-group mesh-lens-rail');
        rail.setAttribute('role', 'group');
        rail.setAttribute('aria-label', 'Epoch timeline');
        // Show up to 6 evenly sampled epochs + HEAD for crisp interactive scrubbing
        const sampled = [];
        if (epochs.length <= 6) {
          for (let i = 0; i < epochs.length; i++) sampled.push({ ep: epochs[i], idx: i });
        } else {
          for (let k = 0; k < 5; k++) {
            const idx = Math.round((k / 5) * (epochs.length - 1));
            sampled.push({ ep: epochs[idx], idx });
          }
          sampled.push({ ep: epochs[epochs.length - 1], idx: epochs.length - 1 });
        }
        for (const { ep, idx } of sampled) {
          const isHead = idx === epochs.length - 1;
          const isActiveEp = isHead ? !pane.epochId : pane.epochId === ep.epoch_id;
          const shortLbl = isHead ? 'HEAD' : String(ep.label || `E${idx + 1}`).split(' ')[0];
          const stepBtn = el('button', `mesh-lens-btn mesh-lens-step${isActiveEp ? ' is-active' : ''}`, shortLbl);
          stepBtn.type = 'button';
          stepBtn.setAttribute('aria-pressed', String(isActiveEp));
          stepBtn.addEventListener('click', () => {
            stopSpacetimePlayback();
            store.setActivePane(pane.paneId);
            store.setPaneEpoch(pane.paneId, isHead ? null : ep.epoch_id);
          });
          rail.appendChild(stepBtn);
        }
        lensBarEl.appendChild(rail);
      } else {
        lensBarEl.appendChild(el('span', 'mesh-lens-stat accent', `${epCount} ${epCount === 1 ? 'stratum' : 'strata'}`));
      }

      if (commits > 0) {
        lensBarEl.appendChild(el('span', 'mesh-lens-stat', `${commits} commits`));
      }
      lensBarEl.hidden = false;
      return;
    }

    if (repr === 'governance') {
      const compSet = new Set(slice?.componentIds || []);
      const overlayAvailable = model.overlay?.status !== 'unavailable' &&
        (!model.sourceFree || (!pane.epochId && model.overlay?.coverage?.binding_status === 'observed'));
      const bindings = overlayAvailable
        ? (model.overlay?.bindings || []).filter((b) => compSet.has(stripCanonicalPrefix(b.component_id)))
        : [];
      let verified = 0;
      let stale = 0;
      let unproven = 0;
      for (const cid of compSet) {
        const c = model.compById.get(cid);
        if (!c) continue;
        if (c.fourRealityPosture === 'verified_current') verified++;
        else if (c.fourRealityPosture === 'proven_stale') stale++;
        else unproven++;
      }
      lensBarEl.appendChild(el('span', 'mesh-lens-stat accent', `${bindings.length} bindings`));
      if (verified > 0) lensBarEl.appendChild(el('span', 'mesh-lens-stat ok', `${verified} verified`));
      if (stale > 0) lensBarEl.appendChild(el('span', 'mesh-lens-stat warn', `${stale} stale`));
      lensBarEl.appendChild(el('span', 'mesh-lens-stat', `${unproven} unverified`));
      lensBarEl.hidden = false;
      return;
    }

    lensBarEl.hidden = true;
  }

  function mountControllerForPane(viewportEl, pane) {
    viewportEl.replaceChildren();
    if (SPATIAL_REPR_SET.has(pane.representation)) {
      return mountMeshWithFallback(viewportEl, pane);
    }
    return mountPlanarView(viewportEl, store, pane.paneId, pane.representation);
  }

  function syncStagePanes(meta = {}) {
    const panes = store.panes;
    const paneCount = panes.length;
    const prevSplitClass = stageGrid.classList.contains('is-split');
    stageGrid.classList.remove('panes-1', 'panes-2', 'panes-3', 'is-split');
    stageGrid.classList.add(`panes-${Math.min(3, Math.max(1, paneCount))}`);
    if (paneCount >= 2) stageGrid.classList.add('is-split');

    const validIds = new Set(panes.map((p) => p.paneId));
    for (const [pid, entry] of [...mountedPanes.entries()]) {
      if (!validIds.has(pid)) {
        try {
          entry.controller?.destroy?.();
        } catch {}
        entry.paneEl.remove();
        mountedPanes.delete(pid);
      }
    }

    let layoutChanged = prevSplitClass !== (paneCount >= 2);

    for (const pane of panes) {
      let entry = mountedPanes.get(pane.paneId);
      if (!entry) {
        const paneEl = el('section', 'stage-pane');
        paneEl.dataset.paneId = pane.paneId;
        const headerEl = el('div', 'pane-micro-header');
        const viewportEl = el('div', 'pane-viewport');
        const lensBarEl = el('div', 'mesh-lens-bar');
        lensBarEl.hidden = true;
        paneEl.appendChild(headerEl);
        paneEl.appendChild(viewportEl);
        paneEl.appendChild(lensBarEl);
        paneEl.addEventListener('pointerdown', () => {
          if (store.activePaneId !== pane.paneId) {
            store.setActivePane(pane.paneId);
          }
        });
        stageGrid.appendChild(paneEl);

        entry = {
          paneEl,
          headerEl,
          viewportEl,
          lensBarEl,
          representation: null,
          controller: null,
        };
        mountedPanes.set(pane.paneId, entry);
        layoutChanged = true;
      }

      entry.paneEl.classList.toggle('is-active', pane.paneId === store.activePaneId);
      renderPaneMicroHeader(entry.headerEl, pane);

      if (!store.model && store.scaleMode !== 'galaxy') {
        renderPaneLensBar(entry.lensBarEl, pane, entry.controller);
        continue;
      }

      const keepSpatialController = Boolean(
        entry.controller &&
        SPATIAL_REPR_SET.has(entry.representation) &&
        SPATIAL_REPR_SET.has(pane.representation) &&
        meta.type !== 'repo_loaded',
      );
      if (keepSpatialController) {
        entry.representation = pane.representation;
        entry.controller.syncFallbackRepresentation?.(pane.representation);
        entry.controller.update?.();
      } else if (entry.representation !== pane.representation || meta.type === 'repo_loaded') {
        try {
          entry.controller?.destroy?.();
        } catch {}
        entry.representation = pane.representation;
        entry.controller = mountControllerForPane(entry.viewportEl, pane);
        layoutChanged = true;
      } else {
        entry.controller?.update?.();
      }
      renderPaneLensBar(entry.lensBarEl, pane, entry.controller);
    }

    if (layoutChanged) {
      requestAnimationFrame(() => {
        for (const entry of mountedPanes.values()) {
          try {
            entry.controller?.resize?.();
          } catch {}
        }
      });
    }
  }

  // ============================================================================
  // Top-Left, Top-Right, Top-Center & Bottom-Center Floating Pills
  // ============================================================================

  function renderChromePills() {
    const model = store.model;
    const isGalaxy = store.scaleMode === 'galaxy';
    const activePane = store.getActivePane();
    const activeSlice = store.getActiveSlice();

    if (btnConstellation) {
      const showConstellationCrumb = !isGalaxy && store.canEnterGalaxyView();
      btnConstellation.classList.toggle('hidden', !showConstellationCrumb);
      if (btnConstellation.nextElementSibling?.classList.contains('pill-sep')) {
        btnConstellation.nextElementSibling.classList.toggle('hidden', !showConstellationCrumb);
      }
    }

    if (isGalaxy) {
      const repos = store.getConstellationRepos();
      const orgs = store.constellation.organizations.length || 1;
      estateLabel.textContent = 'All Workspaces';
      estateRev.textContent = `${orgs} ${orgs === 1 ? 'org' : 'orgs'} · ${repos.length} ${repos.length === 1 ? 'repo' : 'repos'}`;
      estateRev.classList.remove('hidden');
    } else if (model) {
      estateLabel.textContent = model.repository;
      const revText = model.sourceFree ? estateRevisionLabel({ repo_key: model.repoKey }, model) : model.headShort;
      const showRev = Boolean(revText && revText !== 'Revision unavailable');
      estateRev.textContent = showRev ? revText : '';
      estateRev.classList.toggle('hidden', !showRev);
    } else {
      estateLabel.textContent = 'Loading…';
      estateRev.textContent = '';
      estateRev.classList.add('hidden');
    }

    const sliceSep = btnSlice.previousElementSibling;
    const totalConstRepos = store.getConstellationRepos().length;
    const showIsolate = isGalaxy && totalConstRepos >= 2;
    btnSlice.classList.toggle('hidden', isGalaxy);
    if (sliceSep?.classList.contains('pill-sep')) sliceSep.classList.toggle('hidden', isGalaxy && !showIsolate);
    if (btnIsolate) {
      btnIsolate.classList.toggle('hidden', !showIsolate);
      if (showIsolate) {
        const filtered = store.isConstellationFiltered();
        const shownCount = store.getFilteredConstellationRepos().length;
        btnIsolate.classList.toggle('is-active', filtered);
        if (isolateLabel) isolateLabel.textContent = filtered ? 'Isolated' : 'Isolate';
        if (isolateBadge) {
          isolateBadge.textContent = filtered ? `${shownCount}/${totalConstRepos}` : '';
          isolateBadge.classList.toggle('hidden', !filtered);
        }
        if (btnIsolateClear) btnIsolateClear.classList.toggle('hidden', !filtered);
      } else if (btnIsolateClear) {
        btnIsolateClear.classList.add('hidden');
      }
    }

    if (!isGalaxy && activeSlice) {
      sliceLabel.textContent = activeSlice.name;
      sliceBadge.textContent = `${activeSlice.componentIds.length}`;
    }

    // Top-right utilities
    const isSplit = store.panes.length >= 2;
    btnCompare.classList.toggle('hidden', isGalaxy || isSplit);
    btnAddPane.classList.toggle('hidden', isGalaxy || !isSplit || store.panes.length >= 3);
    btnReintegrate.classList.toggle('hidden', isGalaxy || (!isSplit && activeSlice?.id === 'slice_repo' && !activePane?.epochId));
    btnInvestigations.classList.toggle('hidden', isGalaxy);
    btnTree.classList.toggle('hidden', isGalaxy);
    const rightSep = btnInvestigations.previousElementSibling;
    if (rightSep?.classList.contains('pill-sep')) rightSep.classList.toggle('hidden', isGalaxy);
    const wantLightIcon = store.theme === 'dark';
    const nextThemeTip = wantLightIcon ? 'Light mode (T)' : 'Dark mode (T)';
    if (btnTheme.dataset.iconTheme !== store.theme) {
      btnTheme.dataset.iconTheme = store.theme;
      btnTheme.setAttribute('aria-label', wantLightIcon ? 'Switch to light theme' : 'Switch to dark theme');
      btnTheme.setAttribute('data-tip', nextThemeTip);
      const SVG_NS = ['http:', '', 'www.w3.org', '2000', 'svg'].join('/');
      const svg = typeof doc.createElementNS === 'function'
        ? doc.createElementNS(SVG_NS, 'svg')
        : doc.createElement('svg');
      svg.setAttribute('width', '15');
      svg.setAttribute('height', '15');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.55');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      const shapes = wantLightIcon
        ? [['circle', { cx: '8', cy: '8', r: '2.6' }], ['path', { d: 'M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1' }]]
        : [['path', { d: 'M12.8 9.8A5.4 5.4 0 0 1 6.2 3.2a5.5 5.5 0 1 0 6.6 6.6z' }]];
      for (const [tag, attrs] of shapes) {
        const node = typeof doc.createElementNS === 'function'
          ? doc.createElementNS(SVG_NS, tag)
          : doc.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        svg.appendChild(node);
      }
      btnTheme.replaceChildren(svg);
    }

    // Bottom-center representation capsule
    reprSegment.replaceChildren();
    for (let idx = 0; idx < REPRESENTATIONS.length; idx++) {
      const r = REPRESENTATIONS[idx];
      const isActiveRepr = isGalaxy ? r.id === 'mesh' : activePane?.representation === r.id;
      const btn = el('button', `repr-btn${isActiveRepr ? ' active' : ''}`, r.shortLabel);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isActiveRepr));
      btn.disabled = isGalaxy
        ? r.id !== 'mesh'
        : Boolean(activeSlice?.is_hypothetical && activeSlice.epochId && r.id !== 'matrix');
      btn.title = isGalaxy && r.id !== 'mesh' ? 'Select a repository to open view' : `${r.label} (${idx + 1})`;
      btn.addEventListener('click', () => {
        if (store.scaleMode === 'galaxy') return;
        store.setPaneRepresentation(store.activePaneId, r.id);
      });
      reprSegment.appendChild(btn);
    }

    // Top-center Contextual Safety Pill (Hypothetical Copy or Single-Pane Epoch)
    contextBannerWrap.replaceChildren();
    const hypoPane = activeSlice?.is_hypothetical
      ? activePane
      : store.panes.find((p) => store.getSlice(p.sliceId)?.is_hypothetical);
    const hypoSlice = hypoPane ? store.getSlice(hypoPane.sliceId) : null;

    if (hypoSlice) {
      const pill = el('div', 'safety-pill hypothetical');
      pill.appendChild(el('span', 'safety-tag violet', 'Simulation · read-only'));
      const cf = hypoSlice.counterfactual;
      if (cf) {
        const parts = [];
        if (hypoSlice.epochId && cf.rev) parts.push(cf.rev.slice(0, 8));
        parts.push(`cycles ${cf.delta_scc_count > 0 ? '+' : ''}${cf.delta_scc_count ?? 0}`);
        if (!hypoSlice.epochId) parts.push(`fragile ${cf.delta_sdp_count > 0 ? '+' : ''}${cf.delta_sdp_count ?? 0}`);
        pill.appendChild(el('span', 'mono', parts.join(' · ')));
      }
      const disc = el('button', 'safety-action', 'Discard Simulation');
      disc.type = 'button';
      disc.addEventListener('click', () => {
        store.discardCounterfactual(hypoSlice.id);
        if (!hypoSlice.epochId && store.panes.length > 1 && hypoPane.paneId === 'pane_2') {
          store.closePane('pane_2');
        }
        if (store.selectedRecord?.primitive_kind === 'hypothetical_cut') {
          store.selectRecord(null);
        }
      });
      pill.appendChild(disc);
      contextBannerWrap.appendChild(pill);
      contextBannerWrap.classList.remove('hidden');
    } else if (store.panes.length === 1 && activePane?.epochId && model) {
      const ep = model.epochs.find((e) => e.epoch_id === activePane.epochId);
      const pill = el('div', 'safety-pill epoch');
      pill.appendChild(el('span', 'safety-tag accent', ep ? ep.label : 'Historical Epoch'));
      const ret = el('button', 'safety-action', 'Return to HEAD');
      ret.type = 'button';
      ret.addEventListener('click', () => store.setPaneEpoch(activePane.paneId, null));
      pill.appendChild(ret);
      contextBannerWrap.appendChild(pill);
      contextBannerWrap.classList.remove('hidden');
    } else {
      contextBannerWrap.classList.add('hidden');
    }
  }

  // ============================================================================
  // Popover 1: Estate Directory
  // ============================================================================

  function renderEstatePopover() {
    if (!uiState.estateOpen) return;
    popoverEstate.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Repositories'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => {
      uiState.estateOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverEstate.appendChild(head);

    const allRepos = store.getConstellationRepos().length > 0
      ? store.getConstellationRepos()
      : (store.estate.length > 0
          ? store.estate
          : [{ repo_key: store.repoKey, repository: store.model?.repository || store.repoKey, head_short: '', posture: 'observed', available: true }]);

    if (store.canEnterGalaxyView()) {
      const galSec = el('div', 'pop-section');
      const galBtn = el('button', `estate-item${store.scaleMode === 'galaxy' ? ' active' : ''}`);
      galBtn.type = 'button';
      const top = el('div', 'item-top');
      top.appendChild(el('span', 'item-name', 'All Workspaces (Constellation)'));
      const orgCount = store.constellation.organizations.length || 1;
      top.appendChild(el('span', 'crumb-rev mono', `${orgCount} org · ${allRepos.length}`));
      galBtn.appendChild(top);
      galBtn.addEventListener('click', () => {
        uiState.estateOpen = false;
        syncOverlayVisibility();
        store.setScaleMode('galaxy');
      });
      galSec.appendChild(galBtn);
      popoverEstate.appendChild(galSec);
    }

    const listWrap = el('div', 'pop-section');
    const renderItems = (queryStr) => {
      const q = String(queryStr || '').trim().toLowerCase();
      const filtered = q
        ? allRepos.filter((r) => `${r.repository || ''} ${r.organization_name || ''} ${r.repo_key || ''}`.toLowerCase().includes(q))
        : allRepos;
      itemsContainer.replaceChildren();
      const visible = filtered.slice(0, 60);
      for (const r of visible) {
        const isCurrent = store.scaleMode !== 'galaxy' && r.repo_key === store.repoKey;
        const item = el('button', `estate-item${isCurrent ? ' active' : ''}`);
        item.type = 'button';
        const top = el('div', 'item-top');
        top.appendChild(el('span', 'item-name', r.repository || r.repo_key));
        const revLabel = estateRevisionLabel(r, store.model);
        if (revLabel && revLabel !== 'Revision unavailable') {
          top.appendChild(el('span', 'crumb-rev mono', revLabel));
        }
        item.appendChild(top);

        const meta = el('div', 'item-meta');
        if (r.tasks_open !== null && r.tasks_open !== undefined) {
          meta.appendChild(el('span', '', `${r.tasks_open} open`));
        }
        if (r.tasks_done !== null && r.tasks_done !== undefined) {
          meta.appendChild(el('span', '', `${r.tasks_done} done`));
        }
        if (meta.childNodes.length > 0) item.appendChild(meta);

        item.addEventListener('click', async () => {
          uiState.estateOpen = false;
          syncOverlayVisibility();
          await activateRepositorySelection(r.repo_key, r);
        });
        itemsContainer.appendChild(item);
      }
      if (filtered.length > visible.length) {
        itemsContainer.appendChild(el('div', 'item-meta', `Showing ${visible.length} of ${filtered.length} repositories. Type to filter.`));
      } else if (visible.length === 0) {
        itemsContainer.appendChild(el('div', 'item-meta', 'No matching repositories.'));
      }
    };

    if (allRepos.length > 8) {
      const search = el('input', 'estate-search-input');
      search.type = 'search';
      search.placeholder = `Filter ${allRepos.length} repositories...`;
      search.value = uiState.estateQuery || '';
      search.setAttribute('aria-label', 'Filter repositories');
      search.addEventListener('input', () => {
        uiState.estateQuery = search.value;
        renderItems(search.value);
      });
      listWrap.appendChild(search);
    }

    const itemsContainer = el('div', 'estate-list-scroll');
    listWrap.appendChild(itemsContainer);
    renderItems(uiState.estateQuery || '');
    popoverEstate.appendChild(listWrap);
  }

  function renderHostMenuPopover() {
    if (!popoverHostMenu || !uiState.hostMenuOpen) return;
    popoverHostMenu.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Workspace & Settings'));
    const close = el('button', 'pop-close', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close settings menu');
    close.addEventListener('click', () => {
      uiState.hostMenuOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverHostMenu.appendChild(head);

    const actions = visibleHostMenuActions();
    const orgActions = actions.filter((a) => typeof a.id === 'string' && a.id.startsWith('switch_org:'));
    const signOutAction = actions.find((a) => a.id === 'sign_out');
    // Connect repositories lives strictly inside the Settings pane, never duplicated under the top-right Settings button.
    const manageActions = actions.filter(
      (a) => a !== signOutAction && !orgActions.includes(a) && a.id !== 'connect_repositories',
    );

    const makeActionBtn = (act, extraCls = '') => {
      const btn = el('button', `host-menu-item${extraCls ? ' ' + extraCls : ''}${act.tone === 'danger' ? ' is-danger' : ''}`);
      btn.type = 'button';
      if (act.id) btn.setAttribute('data-host-action', String(act.id));
      btn.disabled = Boolean(act.disabled);
      const top = el('span', 'host-menu-label', act.label);
      btn.appendChild(top);
      if (act.detail) {
        btn.appendChild(el('span', 'host-menu-detail', act.detail));
      }
      btn.addEventListener('click', () => {
        if (act.disabled) return;
        uiState.hostMenuOpen = false;
        syncOverlayVisibility();
        if (typeof act.onSelect === 'function') act.onSelect();
      });
      return btn;
    };

    if (manageActions.length > 0) {
      const sec = el('div', 'pop-section');
      sec.appendChild(el('div', 'pop-label', 'Organization, Repos & Billing'));
      const listWrap = el('div', 'host-menu-list');
      const ordered = [
        ...manageActions.filter((a) => a.id === 'open_settings'),
        ...manageActions.filter((a) => a.id === 'connect_repositories'),
        ...manageActions.filter((a) => a.id !== 'open_settings' && a.id !== 'connect_repositories'),
      ];
      for (const act of ordered) {
        listWrap.appendChild(makeActionBtn(act, act.id === 'open_settings' ? 'is-primary' : ''));
      }
      sec.appendChild(listWrap);
      popoverHostMenu.appendChild(sec);
    }

    if (orgActions.length > 0) {
      const orgSec = el('div', 'pop-section');
      orgSec.appendChild(el('div', 'pop-label', 'Organizations'));
      const orgList = el('div', 'host-menu-list');
      for (const act of orgActions) {
        orgList.appendChild(makeActionBtn(act, act.disabled ? 'is-active' : ''));
      }
      orgSec.appendChild(orgList);
      popoverHostMenu.appendChild(orgSec);
    }

    if (signOutAction) {
      const acctSec = el('div', 'pop-section');
      const acctList = el('div', 'host-menu-list');
      acctList.appendChild(makeActionBtn(signOutAction));
      acctSec.appendChild(acctList);
      popoverHostMenu.appendChild(acctSec);
    }
  }

  // ============================================================================
  // Popover 2: Slice Composer & Set Algebra
  // ============================================================================

  function renderSlicePopover() {
    if (!uiState.sliceOpen || !store.model) return;
    const model = store.model;
    const activePane = store.getActivePane();
    popoverSlice.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Views & Slices'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => {
      uiState.sliceOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverSlice.appendChild(head);

    // Active Slices Shelf
    const shelf = el('div', 'pop-section');
    shelf.appendChild(el('div', 'pop-label', `Active Slices (${store.slices.length})`));
    for (const s of store.slices) {
      const row = el('div', `slice-item${s.id === activePane?.sliceId ? ' active' : ''}`);
      const top = el('div', 'item-top');
      const nameBtn = el('button', 'item-name', s.name);
      nameBtn.type = 'button';
      nameBtn.style.background = 'transparent';
      nameBtn.style.border = 'none';
      nameBtn.style.textAlign = 'left';
      nameBtn.addEventListener('click', () => {
        store.setPaneSlice(store.activePaneId, s.id);
        uiState.sliceOpen = false;
        syncOverlayVisibility();
      });
      top.appendChild(nameBtn);

      const rightBtns = el('div', 'pane-micro-group');
      if (s.is_hypothetical) {
        rightBtns.appendChild(el('span', 'insp-badge violet', 'Simulation'));
      }
      if (s.id !== 'slice_repo') {
        const del = el('button', 'ghost-btn danger', '×');
        del.type = 'button';
        del.title = 'Remove slice';
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          store.removeSlice(s.id);
          renderSlicePopover();
        });
        rightBtns.appendChild(del);
      }
      top.appendChild(rightBtns);
      row.appendChild(top);

      const meta = el('div', 'item-meta mono');
      const mParts = [`${s.componentIds.length} modules`, `${s.edgeKeys.length} links`];
      if (s.sccCount > 0) mParts.push(`${s.sccCount} cycles`);
      if (s.sdpCount > 0) mParts.push(`${s.sdpCount} fragile`);
      meta.appendChild(el('span', '', mParts.join(' · ')));
      row.appendChild(meta);
      shelf.appendChild(row);
    }
    popoverSlice.appendChild(shelf);

    // Quick Filters
    const smartSec = el('div', 'pop-section');
    smartSec.appendChild(el('div', 'pop-label', 'Quick Filters'));
    const grid = el('div', 'smart-grid');

    const smartDefs = [
      {
        label: `Dependency Cycles (${model.sccs.length})`,
        run: () => store.addSlice(SliceEngine.createSccSlice(model), { openInActivePane: true }),
      },
      {
        label: `Fragile Dependencies (${model.sdpViolations.length})`,
        run: () => store.addSlice(SliceEngine.createSdpSlice(model), { openInActivePane: true }),
      },
      {
        label: `Governed Modules (${model.components.filter((c) => c.isGoverned).length})`,
        run: () => store.addSlice(SliceEngine.createGovernanceSlice(model), { openInActivePane: true }),
      },
      ...(model.epochs.length > 0 ? [{
        label: 'First Epoch Changes',
        run: async () => {
          const ep = model.epochs[0];
          if (!ep) return;
          const det = await store.setPaneEpoch(store.activePaneId, ep.epoch_id);
          const s = SliceEngine.createEpochTransformedSlice(model, det);
          store.addSlice(s, { openInActivePane: true });
        },
      }] : []),
    ];
    for (const def of smartDefs) {
      const b = el('button', 'smart-chip', def.label);
      b.type = 'button';
      b.addEventListener('click', async () => {
        await def.run();
        renderSlicePopover();
      });
      grid.appendChild(b);
    }
    smartSec.appendChild(grid);
    popoverSlice.appendChild(smartSec);

    // Combine Slices (collapsible advanced tool)
    const algSec = el('details', 'insp-details');
    algSec.appendChild(el('summary', 'insp-details-summary', 'Combine Slices'));
    const box = el('div', 'algebra-box');

    const operands = [
      ...store.slices,
      ...(!store.slices.some((s) => s.id === 'slice_scc_closure') ? [SliceEngine.createSccSlice(model)] : []),
      ...(!store.slices.some((s) => s.id === 'slice_sdp_frontier') ? [SliceEngine.createSdpSlice(model)] : []),
      ...(!store.slices.some((s) => s.id === 'slice_governance_scope') ? [SliceEngine.createGovernanceSlice(model)] : []),
    ];

    if (!operands.some((o) => o.id === uiState.algebraA)) uiState.algebraA = operands[0]?.id || 'slice_repo';
    if (!operands.some((o) => o.id === uiState.algebraB)) uiState.algebraB = operands[1]?.id || operands[0]?.id || 'slice_repo';

    const row = el('div', 'algebra-row');
    const selA = el('select', 'glass-select');
    selA.setAttribute('aria-label', 'Left slice operand');
    for (const o of operands) {
      const opt = el('option', '', `${o.name} (${o.componentIds.length})`);
      opt.value = o.id;
      opt.selected = o.id === uiState.algebraA;
      selA.appendChild(opt);
    }
    selA.addEventListener('change', () => { uiState.algebraA = selA.value; });

    const selOp = el('select', 'glass-select');
    selOp.setAttribute('aria-label', 'Set operator');
    for (const [val, txt] of [
      ['union', '∪ Union'],
      ['intersect', '∩ Intersect'],
      ['subtract', '\\ Subtract'],
    ]) {
      const opt = el('option', '', txt);
      opt.value = val;
      opt.selected = val === uiState.algebraOp;
      selOp.appendChild(opt);
    }
    selOp.addEventListener('change', () => { uiState.algebraOp = selOp.value; });

    const selB = el('select', 'glass-select');
    selB.setAttribute('aria-label', 'Right slice operand');
    for (const o of operands) {
      const opt = el('option', '', `${o.name} (${o.componentIds.length})`);
      opt.value = o.id;
      opt.selected = o.id === uiState.algebraB;
      selB.appendChild(opt);
    }
    selB.addEventListener('change', () => { uiState.algebraB = selB.value; });

    row.appendChild(selA);
    row.appendChild(selOp);
    row.appendChild(selB);
    box.appendChild(row);

    const actions = el('div', 'inv-actions');
    const composeBtn = el('button', 'primary-btn', 'Create Slice');
    composeBtn.type = 'button';
    composeBtn.addEventListener('click', () => {
      const a = operands.find((o) => o.id === selA.value);
      const b = operands.find((o) => o.id === selB.value);
      if (!a || !b) return;
      const composed = SliceEngine.composeSlices(model, selOp.value, a, b);
      store.addSlice(composed, { openInActivePane: true });
      uiState.sliceOpen = false;
      syncOverlayVisibility();
    });
    actions.appendChild(composeBtn);

    const reintBtn = el('button', 'ghost-btn', 'Full Repo');
    reintBtn.type = 'button';
    reintBtn.addEventListener('click', () => {
      store.reintegrate('mesh');
      uiState.sliceOpen = false;
      syncOverlayVisibility();
    });
    actions.appendChild(reintBtn);
    box.appendChild(actions);

    algSec.appendChild(box);
    popoverSlice.appendChild(algSec);
  }

  // ============================================================================
  // Popover 3: Persistent Investigations
  // ============================================================================

  function renderInvestigationsPopover() {
    if (!uiState.investigationsOpen) return;
    const previousInput = popoverInvestigations.querySelector('.inv-save-row input');
    const restoreFocus = previousInput && doc.activeElement === previousInput;
    const selection = restoreFocus ? [previousInput.selectionStart, previousInput.selectionEnd] : null;
    popoverInvestigations.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Saved Views'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => {
      uiState.investigationsOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverInvestigations.appendChild(head);

    const saveSec = el('div', 'pop-section');
    saveSec.appendChild(el('div', 'pop-label', 'Save Current View'));
    const saveRow = el('div', 'inv-save-row');
    const input = el('input', 'glass-input');
    input.type = 'text';
    input.value = uiState.investigationDraft;
    input.disabled = uiState.savingInvestigation;
    input.setAttribute('aria-label', 'View name');
    input.placeholder = `${store.repoKey} · ${store.getActiveSlice()?.name || 'Snapshot'}`;
    input.addEventListener('input', () => { uiState.investigationDraft = input.value; });
    const saveBtn = el('button', 'primary-btn', 'Save');
    saveBtn.type = 'button';
    saveBtn.disabled = uiState.savingInvestigation;
    const performSave = async () => {
      if (uiState.savingInvestigation) return;
      uiState.savingInvestigation = true;
      saveBtn.disabled = true;
      input.disabled = true;
      uiState.investigationError = '';
      try {
        const cameraByPane = Object.fromEntries([...mountedPanes].map(([paneId, entry]) =>
          [paneId, entry.controller?.getCameraPose?.()]));
        await store.saveInvestigation(uiState.investigationDraft, cameraByPane);
        uiState.investigationDraft = '';
      } catch (err) {
        uiState.investigationError = err.message;
      } finally {
        uiState.savingInvestigation = false;
        renderInvestigationsPopover();
      }
    };
    saveBtn.addEventListener('click', performSave);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        performSave();
      }
    });
    saveRow.appendChild(input);
    saveRow.appendChild(saveBtn);
    saveSec.appendChild(saveRow);
    if (store.getCapabilityDisclosure?.()?.investigations?.mode === 'disabled') {
      saveSec.appendChild(el('p', 'insp-prose dim', 'Session-only in preview mode (clears on reload).'));
    }
    popoverInvestigations.appendChild(saveSec);
    if (uiState.investigationError) {
      const notice = el('p', 'insp-prose', uiState.investigationError);
      notice.setAttribute('role', 'alert');
      popoverInvestigations.appendChild(notice);
    }

    const listSec = el('div', 'pop-section');
    listSec.appendChild(el('div', 'pop-label', `Saved (${store.savedInvestigations.length})`));
    if (store.savedInvestigations.length === 0) {
      listSec.appendChild(el('div', 'insp-prose', 'No saved views yet. Save your active panes, slices, and camera above.'));
    } else {
      for (const inv of store.savedInvestigations) {
        const card = el('div', 'inv-item');
        const top = el('div', 'item-top');
        top.appendChild(el('span', 'item-name', inv.name));
        top.appendChild(el('span', 'crumb-rev mono', `${inv.repo_key} @ ${inv.head_short || 'HEAD'}`));
        card.appendChild(top);
        const meta = el('div', 'item-meta mono');
        const pCnt = Array.isArray(inv.state?.panes) ? inv.state.panes.length : 1;
        const sCnt = Array.isArray(inv.state?.slices) ? inv.state.slices.length : 1;
        meta.appendChild(el('span', '', `${pCnt} ${pCnt === 1 ? 'pane' : 'panes'} · ${sCnt} ${sCnt === 1 ? 'slice' : 'slices'} · ${(inv.saved_at || '').slice(0, 16).replace('T', ' ')}`));
        card.appendChild(meta);

        const act = el('div', 'inv-actions');
        const restoreBtn = el('button', 'primary-btn', 'Restore');
        restoreBtn.type = 'button';
        restoreBtn.addEventListener('click', async () => {
          uiState.investigationError = '';
          try {
            await store.restoreInvestigation(inv.id);
            uiState.investigationsOpen = false;
            syncOverlayVisibility();
          } catch (err) {
            uiState.investigationError = err.message;
            renderInvestigationsPopover();
          }
        });
        const delBtn = el('button', 'ghost-btn danger', 'Delete');
        delBtn.type = 'button';
        delBtn.addEventListener('click', async () => {
          await store.deleteInvestigation(inv.id);
          renderInvestigationsPopover();
        });
        act.appendChild(restoreBtn);
        act.appendChild(delBtn);
        card.appendChild(act);
        listSec.appendChild(card);
      }
    }
    popoverInvestigations.appendChild(listSec);
    if (selection && !input.disabled) {
      input.focus({ preventScroll: true });
      input.setSelectionRange(...selection);
    }
  }

  // ============================================================================
  // Accessible Primitive Tree & Live Conformance Audit Drawer
  // ============================================================================

  function renderTreeDrawer() {
    if (!uiState.treeOpen) return;
    if (!drawerTree.children.length) {
      const head = el('div', 'pop-header');
      head.appendChild(el('span', 'pop-title', 'Architecture Outline'));
      const close = el('button', 'pop-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close outline');
      close.addEventListener('click', () => openTree(false));
      head.appendChild(close);
      const search = el('input', 'glass-input');
      search.type = 'search';
      search.id = 'primitive-tree-search';
      search.placeholder = 'Filter modules or links...';
      search.setAttribute('aria-label', 'Filter modules or links');
      search.addEventListener('input', () => {
        uiState.treeQuery = search.value;
        uiState.treePages.clear();
        drawerTree.querySelector('.tree-scroll').scrollTop = 0;
        renderTreeDrawer();
      });
      const status = el('div', 'tree-match-status insp-prose');
      status.setAttribute('role', 'status');
      drawerTree.append(head, el('div', 'audit-pill hidden'), search, status, el('div', 'tree-scroll'));
    }

    const audit = store.registry.runConformanceAudit();
    const pill = drawerTree.querySelector('.audit-pill');
    const showAudit = Boolean(exposeDiagnostics || !audit.passed);
    pill.className = `audit-pill ${audit.passed ? 'pass' : 'fail'} mono${showAudit ? '' : ' hidden'}`;
    if (showAudit) {
      pill.replaceChildren(
        el('span', '',
          `${audit.passed ? 'Audit OK' : 'Audit issue'} · ${audit.unaddressable_primitives} unaddressable · ${audit.unsupported_attributions} unsupported`),
        el('span', '', `${audit.total_primitives}`),
      );
    } else {
      pill.replaceChildren();
    }
    const tree = drawerTree.querySelector('.tree-scroll');
    const search = drawerTree.querySelector('#primitive-tree-search');
    const status = drawerTree.querySelector('.tree-match-status');
    const focused = tree.contains(doc.activeElement) ? doc.activeElement : null;
    const savedScroll = tree.scrollTop;
    if (search.value !== uiState.treeQuery) search.value = uiState.treeQuery;

    const reprTitle = (repr) => REPRESENTATIONS.find((r) => r.id === repr)?.shortLabel || repr;
    const formatTreeKind = (k) => ({
      component_node: 'Module',
      formation_domain: 'Subsystem',
      dependency_edge: 'Dependency',
      dependency_bundle: 'Links',
      scc_cycle: 'Cycle',
      sdp_violation: 'Fragile',
      matrix_cell: 'Link',
      epoch_stratum: 'Epoch',
      contribution_record: 'Commit',
      architectural_delta: 'Change',
      scalar_field_locus: 'Metric',
      governance_binding: 'Custody',
      verification_channel: 'Check',
      hypothetical_cut: 'Simulation',
      genesis_anchor: 'Origin',
      file_record: 'File',
      symbol_record: 'Symbol',
    })[k] || String(k || '').replace(/_/g, ' ');

    const byPane = new Map();
    const multiPane = store.panes.length > 1;
    for (const rec of workspaceTreeRecords(store)) {
      if (rec.epistemic_class === 'provider_not_configured') continue;
      const paneNum = String(rec.pane_id || '').replace(/^pane_/, '');
      const key = multiPane ? `Pane ${paneNum} · ${reprTitle(rec.representation)}` : reprTitle(rec.representation);
      if (!byPane.has(key)) byPane.set(key, []);
      byPane.get(key).push(rec);
    }
    const groups = [];
    let matchCount = 0;
    let replacement = null;
    for (const [label, records] of byPane) {
      const view = workspaceTreePage(records, uiState.treeQuery, uiState.treePages.get(label) ?? 0);
      matchCount += view.matchCount;
      if (!view.matchCount) continue;
      uiState.treePages.set(label, view.index);
      const group = el('section', 'tree-group');
      group.appendChild(el('h3', 'tree-group-head mono', label));

      if (view.pageCount > 1) {
        const pager = el('div', 'tree-pagination');
        pager.setAttribute('role', 'group');
        pager.setAttribute('aria-label', `Pages for ${label}`);
        const prev = el('button', 'ghost-btn', 'Previous');
        const next = el('button', 'ghost-btn', 'Next');
        for (const [button, step] of [[prev, -1], [next, 1]]) {
          button.type = 'button';
          button.disabled = view.index + step < 0 || view.index + step >= view.pageCount;
          button.dataset.treePage = String(step);
          button.dataset.treeGroup = label;
          button.addEventListener('click', () => {
            uiState.treePages.set(label, view.index + step);
            renderTreeDrawer();
          });
        }
        if (focused?.dataset.treeGroup === label) {
          const same = focused.dataset.treePage === '-1' ? prev : next;
          replacement = same.disabled ? (same === prev ? next : prev) : same;
        }
        const range = el('span', 'dim mono', `${view.offset + 1}–${view.offset + view.records.length} of ${view.matchCount}`);
        range.setAttribute('aria-live', 'polite');
        pager.append(prev, range, next);
        group.appendChild(pager);
      }

      const rows = el('div', 'tree-group');
      rows.setAttribute('role', 'tree');
      rows.setAttribute('aria-label', label);
      rows.addEventListener('keydown', (event) => {
        const items = [...rows.children];
        const current = items.indexOf(doc.activeElement);
        if (current < 0) return;
        const positions = {
          ArrowUp: Math.max(0, current - 1),
          ArrowDown: Math.min(items.length - 1, current + 1),
          Home: 0,
          End: items.length - 1,
        };
        if (!Object.hasOwn(positions, event.key)) return;
        event.preventDefault();
        items[positions[event.key]].focus();
      });
      for (const rec of view.records) {
        const btn = el('button', 'tree-node-btn');
        btn.type = 'button';
        btn.setAttribute('role', 'treeitem');
        btn.dataset.primitiveId = rec.primitive_id;
        if (rec.primitive_id === focused?.dataset.primitiveId) replacement = btn;
        btn.setAttribute('aria-selected', String(store.selectedRecord?.primitive_id === rec.primitive_id));
        btn.appendChild(el('span', 'mono', rec.title));
        btn.appendChild(el('span', 'tree-node-kind', formatTreeKind(rec.primitive_kind)));
        btn.addEventListener('click', () => {
          store.setActivePane(rec.pane_id);
          store.selectRecord(rec);
          const ctrl = mountedPanes.get(rec.pane_id)?.controller;
          if (ctrl?.focusComponent) ctrl.focusComponent(rec);
          // Close Outline automatically so the Inspector opens cleanly on the right without being buried
          openTree(false);
        });
        rows.appendChild(btn);
      }
      group.appendChild(rows);
      groups.push(group);
    }
    const message = !matchCount ? (uiState.treeQuery.trim()
      ? 'No matching records in the displayed panes.'
      : 'No inspectable records in the displayed panes.') : uiState.treeQuery.trim() ? `${matchCount} matching records` : '';
    if (status.textContent !== message) status.textContent = message;
    tree.replaceChildren(...groups);
    tree.scrollTop = savedScroll;
    if (focused) (replacement || search).focus({ preventScroll: true });
  }

  // ============================================================================
  // Contextual Evidence Inspector (Right Edge - Appears ONLY on Selection)
  // ============================================================================

  function handleCitationClick(ref) {
    const s = String(ref || '').trim();
    if (!s || !store.model) return;
    const idx = s.indexOf(':');
    if (idx <= 0) return;
    const prefix = s.slice(0, idx).toLowerCase();
    const val = s.slice(idx + 1);

    if (prefix === 'component') {
      store.selectSubject('component_node', val, store.activePaneId);
    } else if (prefix === 'edge') {
      store.selectSubject('dependency_edge', val, store.activePaneId);
    } else if (prefix === 'formation') {
      store.selectSubject('formation_domain', val, store.activePaneId);
    } else if (prefix === 'epoch') {
      store.setPaneEpoch(store.activePaneId, val);
      store.selectSubject('epoch_stratum', val, store.activePaneId);
    } else if (prefix === 'slice') {
      if (store.slices.some((sl) => sl.id === val)) {
        store.setPaneSlice(store.activePaneId, val);
      }
    } else if (prefix === 'file') {
      store.setPaneRepresentation(store.activePaneId, 'source');
      const entry = mountedPanes.get(store.activePaneId);
      entry?.controller?.openFileLine?.(val, 1);
    } else if (prefix === 'commit') {
      store.setPaneRepresentation(store.activePaneId, 'source');
      requestAnimationFrame(() => {
        mountedPanes.get(store.activePaneId)?.controller?.openDiff?.(val, val);
      });
    } else if (prefix === 'channel' || prefix === 'task' || prefix === 'spec') {
      store.setPaneRepresentation(store.activePaneId, 'governance');
    }
  }

  function isNavigableCitation(ref) {
    const s = String(ref || '').trim();
    const idx = s.indexOf(':');
    if (idx <= 0) return false;
    const prefix = s.slice(0, idx).toLowerCase();
    return ['component', 'edge', 'formation', 'epoch', 'slice', 'file', 'commit', 'channel', 'task', 'spec'].includes(prefix);
  }

  function renderInspector() {
    const rec = store.selectedRecord;
    const open = Boolean(rec && store.model);
    const wasOpen = stageGrid.classList.contains('inspector-open');
    stageGrid.classList.toggle('inspector-open', open);
    if (wasOpen !== open) {
      requestAnimationFrame(() => {
        for (const entry of mountedPanes.values()) entry?.controller?.resize?.();
      });
    }
    if (!open) {
      inspectorPanel.classList.add('hidden');
      inspectorPanel.replaceChildren();
      return;
    }
    inspectorPanel.classList.remove('hidden');
    inspectorPanel.replaceChildren();
    const model = store.model;

    const formatKindLabel = (k) => ({
      component_node: 'Module',
      formation_domain: 'Subsystem',
      dependency_edge: 'Dependency',
      dependency_bundle: 'Link Group',
      scc_cycle: 'Cycle',
      sdp_violation: 'Fragile Link',
      matrix_cell: 'Dependency',
      epoch_stratum: 'Epoch',
      contribution_record: 'Commit',
      architectural_delta: 'Change',
      scalar_field_locus: 'Metric',
      governance_binding: 'Custody',
      verification_channel: 'Verification',
      hypothetical_cut: 'Simulation',
      genesis_anchor: 'Origin',
      file_record: 'File',
      symbol_record: 'Symbol',
    })[k] || String(k || 'Item').replace(/_/g, ' ');

    const formatStatusLabel = (s) => ({
      verified_current: 'Verified',
      observed_unproven: 'Observed',
      unlinked_observed: 'Unlinked',
      computed_structural_representation: 'Computed',
      hypothetical_structural_perturbation_copy: 'Simulation',
      pre_window_baseline: 'Baseline',
      absent_at_epoch: 'Not yet created',
      historical_anchor_boundary: 'Origin',
      governance_binding_overlay: 'Custody',
      provider_not_configured: 'Not configured',
      observed: 'Active',
    })[s] || String(s || '').replace(/_/g, ' ');

    // Header & Badges
    const topRow = el('div', 'pop-header');
    const badges = el('div', 'insp-badges');
    const kindBadge = el('span', 'insp-badge accent', formatKindLabel(rec.primitive_kind));
    kindBadge.setAttribute('data-primitive-kind', String(rec.primitive_kind || ''));
    badges.appendChild(kindBadge);
    const epCls = rec.epistemic_class === 'hypothetical_structural_perturbation_copy'
      ? 'violet'
      : rec.primitive_kind === 'scc_cycle'
        ? 'danger'
        : '';
    const statusBadge = el('span', `insp-badge ${epCls}`, formatStatusLabel(rec.epistemic_class));
    statusBadge.setAttribute('data-epistemic-class', String(rec.epistemic_class || ''));
    badges.appendChild(statusBadge);
    topRow.appendChild(badges);

    const closeBtn = el('button', 'pop-close', '×');
    closeBtn.type = 'button';
    closeBtn.title = 'Close Inspector (Esc)';
    closeBtn.addEventListener('click', () => store.selectRecord(null));
    topRow.appendChild(closeBtn);
    inspectorPanel.appendChild(topRow);

    const titleWrap = el('div');
    titleWrap.appendChild(el('h2', 'insp-title', rec.title));
    if (rec.subtitle) titleWrap.appendChild(el('div', 'insp-sub', rec.subtitle));
    inspectorPanel.appendChild(titleWrap);

    // Revision & Custody Metadata (omit Custody box when unlinked to avoid noisy empty cards)
    const hasCustodyClock = Boolean(
      rec.revision_clock?.governance_rev ||
      rec.primitive_kind === 'governance_binding' ||
      rec.primitive_kind === 'verification_channel',
    );
    const clocks = el('div', hasCustodyClock ? 'clock-grid' : 'clock-grid is-single');
    const srcBox = el('div', 'clock-box');
    srcBox.appendChild(el('span', 'clock-label', 'Revision'));
    srcBox.appendChild(el('span', 'clock-val mono', String(rec.revision_clock?.source_rev || model.headShort).slice(0, 10)));
    srcBox.appendChild(el('span', 'clock-val mono', (rec.revision_clock?.source_clock || '').slice(0, 10) || 'current'));
    clocks.appendChild(srcBox);
    if (hasCustodyClock) {
      const govBox = el('div', 'clock-box');
      govBox.appendChild(el('span', 'clock-label', 'Custody'));
      govBox.appendChild(el('span', 'clock-val mono', rec.revision_clock?.governance_rev ? String(rec.revision_clock.governance_rev).slice(0, 10) : 'Not linked'));
      govBox.appendChild(el('span', 'clock-val mono', rec.revision_clock?.governance_clock ? rec.revision_clock.governance_clock.slice(0, 10) : 'No receipt'));
      clocks.appendChild(govBox);
    }
    inspectorPanel.appendChild(clocks);

    // Contextual Direct Slice & Representation Actions
    const actionsWrap = el('div', 'insp-actions');
    const addAction = (label, cls, onClick) => {
      const b = el('button', `insp-action-btn ${cls}`, label);
      b.type = 'button';
      b.addEventListener('click', onClick);
      actionsWrap.appendChild(b);
      return b;
    };

    const camera = mountedPanes.get(store.activePaneId)?.controller;
    if (camera?.hasComponentFocus?.() || camera?.canFocusComponent?.(rec)) {
      const focusLabel = 'Focus camera';
      const returnLabel = 'Return to previous view';
      const action = addAction(camera.hasComponentFocus() ? returnLabel : focusLabel, 'camera-focus-action', () => {
        if (camera.hasComponentFocus()) {
          camera.returnFromComponentFocus();
          if (!camera.canFocusComponent(rec)) {
            renderInspector();
            inspectorPanel.querySelector('.pop-close')?.focus({ preventScroll: true });
          } else {
            action.textContent = focusLabel;
          }
        } else if (camera.focusComponent(rec)) {
          action.textContent = returnLabel;
        }
      });
    }

    const kind = rec.primitive_kind;
    const meta = rec.metadata || {};
    const subjectPane = store.getPane(rec.pane_id);
    const historical = Boolean(subjectPane?.epochId);
    const hypothetical = Boolean(subjectPane && store.getSlice(subjectPane.sliceId)?.is_hypothetical);

    if (kind === 'component_node' || kind === 'scalar_field_locus') {
      const sid = meta.shortId || meta.componentId;
      const activeRepr = subjectPane?.representation || store.getActivePane()?.representation || 'mesh';
      if (sid && historical && activeRepr !== 'matrix') {
        addAction('Open in Matrix', '', () => {
          store.setActivePane(subjectPane.paneId);
          store.setPaneRepresentation(subjectPane.paneId, 'matrix');
          store.selectSubject('component_node', sid, subjectPane.paneId);
        });
      }
      if (sid && !historical) {
        addAction('Focus Neighbors', 'primary', () => {
          const sl = SliceEngine.createNeighborhoodSlice(model, sid, 1, 'both');
          store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
        });
        if (activeRepr !== 'matrix') {
          addAction('Open in Matrix', '', () => {
            store.splitCompare({ sliceId: store.getActiveSlice()?.id || 'slice_repo', representation: 'matrix' });
          });
        }
      }
      if (sid && !hypothetical && activeRepr !== 'source') {
        const sourceStatus = el('p', 'dim');
        sourceStatus.setAttribute('role', 'status');
        sourceStatus.hidden = true;
        addAction('View Source', '', () => {
          const result = store.openSourceVisit(rec);
          if (result.error) {
            sourceStatus.textContent = result.error;
            sourceStatus.hidden = false;
          } else if (!result.visit) {
            mountedPanes.get(result.paneId)?.controller?.openComponent?.(result.componentId);
          }
        });
        actionsWrap.appendChild(sourceStatus);
      }
    } else if (kind === 'formation_domain' && meta.communityId) {
      addAction('Focus Group', 'primary', () => {
        const sl = SliceEngine.createCommunitySlice(model, meta.communityId);
        store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
      });
      addAction('Compare in Matrix', '', () => {
        const sl = SliceEngine.createCommunitySlice(model, meta.communityId);
        store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
        store.splitCompare({ sliceId: sl.id, representation: 'matrix' });
      });
    } else if (
      (kind === 'dependency_edge' || kind === 'scc_cycle' || kind === 'sdp_violation' || kind === 'matrix_cell') &&
      !hypothetical &&
      meta.from &&
      meta.to
    ) {
      const experimentStatus = el('p', 'dim', '');
      experimentStatus.setAttribute('role', 'status');
      experimentStatus.hidden = true;
      addAction('Simulate Removal', 'violet', async () => {
        experimentStatus.hidden = true;
        try {
          await store.runCounterfactual(rec.pane_id || store.activePaneId,
            [{ from: meta.from, to: meta.to, edgeKey: meta.edgeKey }], {
              expectedRevision: rec.revision_clock?.source_rev,
              openInComparePane: true,
            });
        } catch (err) {
          experimentStatus.textContent = err?.message || 'Unable to run simulation.';
          experimentStatus.hidden = false;
        }
      });
      actionsWrap.appendChild(experimentStatus);
      if (!historical) addAction('Focus Endpoints', 'primary', () => {
        const slA = SliceEngine.createNeighborhoodSlice(model, meta.from, 1, 'both');
        const slB = SliceEngine.createNeighborhoodSlice(model, meta.to, 1, 'both');
        const u = SliceEngine.composeSlices(model, 'union', slA, slB, `${meta.from} + ${meta.to}`);
        store.addSlice(u, { openInActivePane: true, representation: 'mesh' });
      });
    } else if ((kind === 'epoch_stratum' || kind === 'architectural_delta') && meta.epochId) {
      addAction('View in Mesh', 'primary', async () => {
        await store.setPaneEpoch('pane_1', meta.epochId);
        store.setPaneRepresentation('pane_1', 'mesh');
      });
      addAction('Changed Modules', '', async () => {
        const det = await store.setPaneEpoch(store.activePaneId, meta.epochId);
        if (det) {
          const sl = SliceEngine.createEpochTransformedSlice(model, det);
          store.addSlice(sl, { openInActivePane: true });
        }
      });
      addAction('Return to HEAD', '', () => {
        store.setPaneEpoch(store.activePaneId, null);
      });
    } else if ((kind === 'file_record' || kind === 'symbol_record') && meta.filePath) {
      addAction('Open Source', 'primary', () => {
        const paneId = rec.pane_id;
        const basis = store.getPaneSourceBasis(paneId);
        if (!basis || rec.revision_clock?.source_rev !== basis.revision) return;
        store.setActivePane(paneId);
        store.setPaneRepresentation(paneId, 'source');
        mountedPanes.get(paneId)?.controller?.openFileLine?.(meta.filePath, meta.line || 1);
      });
    } else if (kind === 'contribution_record' && meta.sha) {
      addAction('View Diff', 'primary', () => {
        store.setPaneRepresentation(store.activePaneId, 'source');
        requestAnimationFrame(() => {
          mountedPanes.get(store.activePaneId)?.controller?.openDiff?.(meta.sha, rec.title);
        });
      });
    } else if (kind === 'hypothetical_cut' && meta.sliceId) {
      addAction('Discard Simulation', 'violet', () => {
        store.discardCounterfactual(meta.sliceId);
      });
    }

    const question = uiState.amnionCitationVisit;
    if (question?.citationPrimitive === rec.primitive_id) {
      addAction('Back to question', '', () => {
        const context = question.entry.reply.observedContext;
        if (!followHistoricalAmnionCitation(store, context, context.subjectRef)) return;
        uiState.amnionCitationVisit = null;
        uiState.lastAmnionReply = question.entry;
        openAmnion(true, question.entry.input);
      });
    }
    addAction('Ask Amnion', '', () => {
      openAmnion(true, historical ? 'What is this?' : `Explain ${rec.title}`);
    });
    inspectorPanel.appendChild(actionsWrap);

    // Rich Structured Telemetry for Component Nodes (KPI Grid, Clickable Neighbors, Files & Tasks)
    const compSid = (kind === 'component_node' || kind === 'scalar_field_locus')
      ? (meta.shortId || meta.componentId)
      : null;
    const compObj = compSid ? model.compById.get(compSid) : null;
    if (compObj && !historical) {
      const kpiGrid = el('div', 'insp-kpi-grid');
      const instVal = compObj.instability === null || compObj.instability === undefined ? null : Number(compObj.instability);
      const cbVal = Number(compObj.cb_dir || 0);
      const kpis = [
        ['Fan-in', String(compObj.ca ?? compObj.inDegree ?? 0), 'Incoming callers'],
        ['Fan-out', String(compObj.ce ?? compObj.outDegree ?? 0), 'Outgoing links'],
        ['Instability', instVal === null ? 'n/a' : instVal.toFixed(2), instVal !== null && instVal >= 0.75 ? 'Volatile' : instVal !== null && instVal <= 0.25 ? 'Stable core' : 'Balanced'],
        ['Centrality', cbVal.toFixed(2), compObj.inScc ? 'In cycle' : 'Acyclic'],
      ];
      for (const [kLabel, kVal, kSub] of kpis) {
        const tile = el('div', 'insp-kpi-tile');
        tile.appendChild(el('span', 'insp-kpi-label', kLabel));
        const valEl = el('span', `insp-kpi-val mono${kLabel === 'Centrality' && compObj.inScc ? ' is-danger' : ''}`, kVal);
        tile.appendChild(valEl);
        tile.appendChild(el('span', 'insp-kpi-sub', kSub));
        kpiGrid.appendChild(tile);
      }
      inspectorPanel.appendChild(kpiGrid);

      if (instVal !== null) {
        const meterWrap = el('div', 'insp-instability-wrap');
        const meterHead = el('div', 'insp-instability-head');
        meterHead.appendChild(el('span', 'pop-label', 'Stability Index'));
        meterHead.appendChild(el('span', 'mono dim', `${Math.round(instVal * 100)}%`));
        meterWrap.appendChild(meterHead);
        const track = el('div', 'insp-instability-track');
        const fill = el('div', `insp-instability-fill${compObj.inScc ? ' is-danger' : instVal >= 0.75 ? ' is-warn' : ''}`);
        fill.style.width = `${Math.max(4, Math.min(100, Math.round(instVal * 100)))}%`;
        track.appendChild(fill);
        meterWrap.appendChild(track);
        inspectorPanel.appendChild(meterWrap);
      }

      const renderNeighborChips = (heading, list, dirCls) => {
        if (!Array.isArray(list) || list.length === 0) return;
        const sec = el('div', 'insp-section');
        sec.appendChild(el('div', 'pop-label', `${heading} (${list.length})`));
        const wrap = el('div', 'insp-neighbor-chips');
        for (const nbId of list.slice(0, 10)) {
          const nbComp = model.compById.get(nbId);
          const isCyclePair = Boolean(compObj.inScc && nbComp?.inScc && compObj.sccId === nbComp.sccId);
          const chip = el('button', `insp-neighbor-chip mono ${dirCls}${isCyclePair ? ' is-cycle' : ''}`, nbId);
          chip.type = 'button';
          chip.addEventListener('click', () => {
            const paneId = store.activePaneId;
            store.selectSubject('component_node', nbId, paneId);
            const ctrl = mountedPanes.get(paneId)?.controller;
            if (ctrl?.focusComponent && store.selectedRecord) ctrl.focusComponent(store.selectedRecord);
          });
          wrap.appendChild(chip);
        }
        if (list.length > 10) wrap.appendChild(el('span', 'dim mono', `+${list.length - 10} more`));
        sec.appendChild(wrap);
        inspectorPanel.appendChild(sec);
      };
      renderNeighborChips('Called By', compObj.inNeighbors, 'is-in');
      renderNeighborChips('Depends On', compObj.outNeighbors, 'is-out');

      if (Array.isArray(compObj.files) && compObj.files.length > 0) {
        const fSec = el('div', 'insp-section');
        fSec.appendChild(el('div', 'pop-label', `Files (${compObj.files.length})`));
        const fList = el('div', 'insp-file-list');
        for (const fp of compObj.files.slice(0, 8)) {
          const fBtn = el('button', 'insp-file-btn mono', fp);
          fBtn.type = 'button';
          fBtn.addEventListener('click', () => {
            store.setPaneRepresentation(store.activePaneId, 'source');
            requestAnimationFrame(() => {
              mountedPanes.get(store.activePaneId)?.controller?.openFileLine?.(fp, 1);
            });
          });
          fList.appendChild(fBtn);
        }
        if (compObj.files.length > 8) fList.appendChild(el('span', 'dim mono', `+${compObj.files.length - 8} more files`));
        fSec.appendChild(fList);
        inspectorPanel.appendChild(fSec);
      }

      const linkedTasks = compObj.linkedTasks || [];
      const linkedSpecs = compObj.linkedSpecs || [];
      if (linkedTasks.length > 0 || linkedSpecs.length > 0) {
        const gSec = el('div', 'insp-section');
        gSec.appendChild(el('div', 'pop-label', `Tasks & Specs (${linkedTasks.length + linkedSpecs.length})`));
        const wrap = el('div', 'ref-chips');
        for (const t of linkedTasks.slice(0, 6)) {
          const label = typeof t === 'string' ? t : (t.title || t.id || 'Task');
          wrap.appendChild(el('span', 'ref-chip is-static mono', label));
        }
        for (const sp of linkedSpecs.slice(0, 4)) {
          const label = typeof sp === 'string' ? sp : (sp.path || sp.id || 'Spec');
          wrap.appendChild(el('span', 'ref-chip is-static mono', label));
        }
        gSec.appendChild(wrap);
        inspectorPanel.appendChild(gSec);
      }
    } else {
      // Summary Facts (humanized for non-component records)
      const factsSec = el('div', 'insp-section');
      factsSec.appendChild(el('div', 'pop-label', 'Summary'));
      const ul = el('ul', 'insp-facts');
      for (const f of rec.summary_facts || []) {
        const cleanFact = String(f)
          .replace(/\bobserved_unproven\b/g, 'Observed')
          .replace(/\bverified_current\b/g, 'Verified')
          .replace(/\bproven_stale\b/g, 'Stale proof');
        ul.appendChild(el('li', '', cleanFact));
      }
      factsSec.appendChild(ul);
      inspectorPanel.appendChild(factsSec);
    }

    if (kind === 'hypothetical_cut' && historical) {
      const routes = el('section', 'insp-section');
      routes.setAttribute('aria-label', 'Modeled dependency routes');
      routes.appendChild(el('h3', 'pop-label', 'Modeled dependency routes'));
      for (const { from, to, alternate, lost } of meta.counterfactual?.modeled_routes || []) {
        const group = el('div');
        group.appendChild(el('p', 'mono', `${from} → ${to}`));
        if (alternate.length) {
          const details = el('details');
          details.appendChild(el('summary', 'insp-prose', `Surviving path · ${alternate.length} links`));
          const list = el('ol', 'insp-facts');
          for (const edge of alternate) {
            const evidence = edge.evidenceRefs[0];
            list.appendChild(el('li', '', `${edge.from} → ${edge.to} · ${edge.edgeKind}` + (evidence ? ` · ${evidence}` : '')));
          }
          details.appendChild(list);
          group.appendChild(details);
        } else {
          group.appendChild(el('p', 'dim', from === to
            ? 'Route comparison covers distinct components.'
            : 'No surviving path in this slice.'));
        }
        const loss = el('details');
        loss.appendChild(el('summary', 'insp-prose', `Components losing a route to ${to} · ${lost.length}`));
        if (lost.length) {
          const list = el('ul', 'insp-facts');
          for (const id of lost.slice(0, 12)) list.appendChild(el('li', '', id));
          if (lost.length > 12) list.appendChild(el('li', '', `${lost.length - 12} additional components`));
          loss.appendChild(list);
        }
        group.appendChild(loss);
        routes.appendChild(group);
      }
      routes.appendChild(el('p', 'dim', 'Routes use recorded static code dependencies within the pinned slice.'));
      inspectorPanel.appendChild(routes);

      const comparison = el('section', 'insp-section');
      comparison.setAttribute('aria-label', 'Observed comparison');
      comparison.appendChild(el('h3', 'pop-label', 'Observed comparison'));
      const results = store.getHistoricalExperimentComparisons(rec.pane_id);
      if (!results.length) {
        comparison.appendChild(el('p', 'insp-prose', 'Open an observed pane at another revision to compare the model.'));
      }
      for (const result of results) {
        const group = el('div');
        const revision = el('p', 'mono', `Observed revision ${result.revision.slice(0, 12)}`);
        revision.title = result.revision;
        group.appendChild(revision);
        if (result.status !== 'observed') {
          group.appendChild(el('p', 'dim', result.status === 'loading'
            ? 'Loading the observed dependency graph.'
            : 'Exact dependency coverage is unavailable for this observation.'));
          comparison.appendChild(group);
          continue;
        }

        const statuses = {
          absent: 'Absent in the observed graph',
          present: 'Still present in the observed graph',
          unresolved: 'Endpoint outside the comparable scope',
        };
        group.appendChild(el('p', 'insp-prose',
          `${result.matchedComponents} matched components · ${result.matchingEdges} matching dependency records`));
        for (const cut of result.cuts) {
          group.appendChild(el('p', 'insp-prose', `${cut.from} → ${cut.to} · ${statuses[cut.status]}`));
        }
        if (result.modeledComponentsOutsideComparison.length) {
          const excluded = result.modeledComponentsOutsideComparison;
          const details = el('details');
          details.appendChild(el('summary', 'insp-prose', `${excluded.length} modeled components outside the comparable scope`));
          const list = el('ul', 'insp-facts');
          for (const component of excluded) list.appendChild(el('li', '', component));
          details.appendChild(list);
          group.appendChild(details);
        }
        for (const [label, edges] of [
          ['Modeled only', result.expectedOnly], ['Observed only', result.observedOnly],
        ]) {
          const details = el('details');
          details.appendChild(el('summary', 'insp-prose', `${label} · ${edges.length}`));
          if (edges.length) {
            const list = el('ul', 'insp-facts');
            for (const { from, to, edgeKind, evidenceRefs } of edges.slice(0, 12)) {
              list.appendChild(el('li', '', `${from} → ${to} · ${edgeKind}` +
                (evidenceRefs.length ? ` · ${evidenceRefs[0]}` : '')));
            }
            if (edges.length > 12) list.appendChild(el('li', '', `${edges.length - 12} additional records`));
            details.appendChild(list);
          }
          group.appendChild(details);
        }
        comparison.appendChild(group);
      }
      if (results.some(({ status }) => status === 'observed')) {
        comparison.appendChild(el('p', 'dim',
          'This compares static dependency records. Engineering acceptance and cause require governed evidence.'));
      }
      inspectorPanel.appendChild(comparison);
    }

    // References (only navigable refs render as interactive buttons; omit redundant self-component chip when KPI card is shown)
    const visibleRefs = (rec.subject_refs || []).filter((ref) => {
      const s = String(ref);
      if (s.startsWith('repo:') || s.startsWith('rev:')) return false;
      if (compObj && s === `component:${compObj.shortId}`) return false;
      return true;
    });
    if (visibleRefs.length > 0) {
      const refSec = el('div', 'insp-section');
      refSec.appendChild(el('div', 'pop-label', 'References'));
      const chips = el('div', 'ref-chips');
      for (const ref of visibleRefs) {
        const historicalTarget = ref.startsWith('component:') ? 'component_node'
          : ref.startsWith('edge:') ? 'dependency_edge' : null;
        if ((historical && !historicalTarget) || (!historical && !isNavigableCitation(ref))) {
          chips.appendChild(el('span', 'ref-chip is-static mono', ref));
          continue;
        }
        const chip = el('button', 'ref-chip mono', ref);
        chip.type = 'button';
        chip.addEventListener('click', () => {
          if (historical) {
            store.setActivePane(subjectPane.paneId);
            store.selectSubject(historicalTarget, ref.slice(ref.indexOf(':') + 1), subjectPane.paneId);
          } else {
            handleCitationClick(ref);
          }
        });
        chips.appendChild(chip);
      }
      refSec.appendChild(chips);
      inspectorPanel.appendChild(refSec);
    }

    // Quiet collapsible Verification & Method disclosure (omit unconfigured stub channels)
    const detailsEl = el('details', 'insp-details');
    detailsEl.appendChild(el('summary', 'insp-details-summary', 'Verification & Method'));

    const chList = el('div', 'channel-mini-list');
    const sourceRevision = rec.revision_clock?.source_rev;
    const proofAvailable = !historical && (!sourceRevision || sourceRevision === model.headSha);
    const vs = model.verificationStatus || {};
    const rawChannels = proofAvailable ? [
      ['Validation', vs.validation?.status || 'observed'],
      ['Formal Verification', vs.formal_anneal?.status || 'provider_not_configured'],
      ['Bounded Simulation', vs.bounded_anomaly_tear?.status || 'provider_not_configured'],
    ].filter(([, st]) => st && st !== 'provider_not_configured')
      .map(([lbl, st]) => [lbl, formatStatusLabel(st)])
      : [['Verification', 'Unavailable at this revision']];
    for (const [label, status] of rawChannels) {
      const row = el('div', 'channel-mini-row');
      row.appendChild(el('span', '', label));
      row.appendChild(el('span', 'mono', status));
      chList.appendChild(row);
    }
    detailsEl.appendChild(chList);
    if (rec.derivation?.formula_or_method) {
      detailsEl.appendChild(el('p', 'insp-prose', rec.derivation.formula_or_method));
    }
    if (rec.coverage_and_limits) {
      detailsEl.appendChild(el('p', 'insp-prose dim', rec.coverage_and_limits));
    }
    inspectorPanel.appendChild(detailsEl);
  }

  // ============================================================================
  // Centered Futuristic Amnion Intelligence Horizon (Cmd+K / Space / A)
  // ============================================================================

  function refreshWorkspaceAfterTodo() {
    Promise.resolve(store.loadEstate?.()).catch(() => {});
  }

  async function runAmnionPrompt(text) {
    const prompt = String(text || '').trim();
    if (!prompt || uiState.amnionBusy) return null;
    uiState.amnionBusy = true;
    renderAmnionHorizon();
    try {
      const reply = await executeAmnionDirective(store, prompt);
      uiState.lastAmnionReply = { input: prompt, reply };
      if (reply?.ok && reply.intent === 'decapod_todo_created') {
        refreshWorkspaceAfterTodo();
      }
      return reply;
    } finally {
      uiState.amnionBusy = false;
      renderAmnionHorizon();
    }
  }

  async function runQueueDecapodTodo(text) {
    const prompt = String(text || '').trim();
    if (!prompt || uiState.amnionBusy) return null;
    uiState.amnionBusy = true;
    renderAmnionHorizon();
    try {
      const reply = await submitDecapodTodoFromAmnion(store, prompt);
      store.recordAmnionExchange(prompt, reply);
      uiState.lastAmnionReply = { input: prompt, reply };
      if (reply?.ok) {
        refreshWorkspaceAfterTodo();
      }
      return reply;
    } finally {
      uiState.amnionBusy = false;
      renderAmnionHorizon();
    }
  }

  function renderAmnionHorizon(prefillText = null) {
    if (!uiState.amnionOpen) return;
    const prevInput = amnionHorizon.querySelector('.amnion-input');
    const currentVal = prefillText !== null ? prefillText : (prevInput ? prevInput.value : '');

    amnionHorizon.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Amnion'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => openAmnion(false));
    head.appendChild(close);
    amnionHorizon.appendChild(head);

    // Input form
    const form = el('form', 'amnion-input-row');
    form.appendChild(el('span', 'amnion-orb'));
    const input = el('input', 'amnion-input');
    input.type = 'text';
    input.value = currentVal;
    input.placeholder = 'Ask about architecture, dependency cycles, history, or impact...';
    input.setAttribute('aria-label', 'Ask Amnion');
    const submit = el('button', 'primary-btn', uiState.amnionBusy ? 'Running\u2026' : 'Run');
    submit.type = 'submit';
    submit.disabled = uiState.amnionBusy;
    form.appendChild(input);
    if (store.canAuthorDecapodTodos?.()) {
      const todoBtn = el('button', 'ghost-btn amnion-todo-btn', uiState.amnionBusy ? 'Creating\u2026' : 'Create Todo');
      todoBtn.type = 'button';
      todoBtn.disabled = uiState.amnionBusy;
      todoBtn.setAttribute('data-amnion-action', 'queue-decapod-todo');
      todoBtn.title = 'Save this task as a Decapod todo linked to the current selection';
      todoBtn.addEventListener('click', async () => {
        const val = input.value.trim();
        if (!val) return;
        const reply = await runQueueDecapodTodo(val);
        if (reply?.ok) {
          const nextInput = amnionHorizon.querySelector('.amnion-input');
          if (nextInput) nextInput.value = '';
        }
      });
      form.appendChild(todoBtn);
    }
    form.appendChild(submit);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      await runAmnionPrompt(val);
    });
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowUp' && !input.value.trim() && store.amnionHistory.length > 0) {
        ev.preventDefault();
        input.value = store.amnionHistory[0]?.input || '';
      }
    });
    amnionHorizon.appendChild(form);

    // Context-sensitive suggestions
    const sugLabel = el('div', 'pop-label', 'Suggested');
    amnionHorizon.appendChild(sugLabel);
    const sugWrap = el('div', 'amnion-suggestions');
    for (const s of getSuggestedDirectives(store)) {
      const chip = el('button', 'amnion-chip', s.label);
      chip.type = 'button';
      chip.title = s.command;
      chip.addEventListener('click', async () => {
        input.value = s.command;
        await runAmnionPrompt(s.command);
      });
      sugWrap.appendChild(chip);
    }
    amnionHorizon.appendChild(sugWrap);

    // Latest structured reply card
    const latest = uiState.lastAmnionReply || store.amnionHistory[0] || null;
    if (latest?.reply) {
      const r = latest.reply;
      const card = el('div', 'amnion-reply');

      const rTop = el('div', 'item-top');
      rTop.appendChild(el('span', 'item-name', r.title || 'Result'));
      card.appendChild(rTop);

      card.appendChild(el('p', 'insp-prose', r.summary || ''));

      if (r.intent === 'decapod_todo_created' && r.data?.agent_prompt) {
        const handoff = el('div', 'amnion-todo-handoff');
        handoff.setAttribute('data-amnion-todo-handoff', r.data.id || 'true');
        const hHead = el('div', 'item-top');
        hHead.appendChild(el('span', 'pop-label', 'Agent Handoff Prompt'));
        if (r.data.backend?.label) {
          hHead.appendChild(el('span', 'insp-badge mono', r.data.backend.label));
        }
        handoff.appendChild(hHead);
        handoff.appendChild(el('div', 'amnion-recipe mono', r.data.agent_prompt));
        const copyBtn = el('button', 'ghost-btn', 'Copy Agent Prompt');
        copyBtn.type = 'button';
        copyBtn.setAttribute('data-amnion-action', 'copy-agent-prompt');
        copyBtn.addEventListener('click', async () => {
          try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(r.data.agent_prompt);
            }
            copyBtn.textContent = 'Copied Agent Prompt';
          } catch {}
        });
        handoff.appendChild(copyBtn);
        card.appendChild(handoff);
      }

      if (Array.isArray(r.actions_taken) && r.actions_taken.length > 0) {
        const actSec = el('div', 'pop-section');
        actSec.appendChild(el('div', 'pop-label', 'Actions'));
        const ul = el('ul', 'insp-facts');
        for (const a of r.actions_taken) ul.appendChild(el('li', '', a));
        actSec.appendChild(ul);
        card.appendChild(actSec);
      }

      const navigableCits = (Array.isArray(r.citations) ? r.citations : []).filter(
        (c) => !String(c).startsWith('repo:') && !String(c).startsWith('rev:'),
      );
      if (navigableCits.length > 0) {
        const citSec = el('div', 'pop-section');
        citSec.appendChild(el('div', 'pop-label', 'References'));
        const chips = el('div', 'ref-chips');
        const notice = el('p', 'amnion-epistemic');
        notice.setAttribute('role', 'status');
        notice.hidden = true;
        for (const c of navigableCits) {
          if ((r.observedContext && !/^(component|edge|matrix_cell):/.test(c)) || (!r.observedContext && !isNavigableCitation(c))) {
            chips.appendChild(el('span', 'ref-chip is-static mono', c));
            continue;
          }
          const btn = el('button', 'ref-chip mono', c);
          btn.type = 'button';
          btn.addEventListener('click', () => {
            if (r.observedContext) {
              if (!followHistoricalAmnionCitation(store, r.observedContext, c)) {
                notice.textContent = 'This citation is unavailable in its original observed pane.';
                notice.hidden = false;
                return;
              }
              uiState.amnionCitationVisit = { entry: latest, citationPrimitive: store.selectedRecord.primitive_id };
              renderInspector();
            } else {
              handleCitationClick(c);
            }
            openAmnion(false);
          });
          chips.appendChild(btn);
        }
        citSec.append(chips, notice);
        card.appendChild(citSec);
      }

      if (r.recipe || r.epistemic_note) {
        const trace = el('details', 'insp-details');
        trace.appendChild(el('summary', 'insp-details-summary', 'Details'));
        if (r.recipe) trace.appendChild(el('div', 'amnion-recipe mono', r.recipe));
        if (r.epistemic_note) trace.appendChild(el('div', 'amnion-epistemic', r.epistemic_note));
        card.appendChild(trace);
      }
      amnionHorizon.appendChild(card);

      if (store.amnionHistory.length > 1) {
        const histSec = el('div', 'amnion-history');
        const hHead = el('div', 'amnion-history-head');
        hHead.appendChild(el('span', 'pop-label', `Recent (${store.amnionHistory.length})`));
        const clrBtn = el('button', 'ghost-btn', 'Clear');
        clrBtn.type = 'button';
        clrBtn.addEventListener('click', () => {
          store.amnionHistory = [];
          uiState.lastAmnionReply = null;
          renderAmnionHorizon('');
        });
        hHead.appendChild(clrBtn);
        histSec.appendChild(hHead);
        const hList = el('div', 'amnion-history-list');
        for (const item of store.amnionHistory.slice(0, 4)) {
          const isCur = item === latest;
          const hBtn = el('button', `amnion-history-chip${isCur ? ' active' : ''}`, item.input || item.reply?.title || 'Query');
          hBtn.type = 'button';
          hBtn.addEventListener('click', () => {
            uiState.lastAmnionReply = item;
            renderAmnionHorizon(item.input || '');
          });
          hList.appendChild(hBtn);
        }
        histSec.appendChild(hList);
        amnionHorizon.appendChild(histSec);
      }
    }

    requestAnimationFrame(() => input.focus());
  }

  // ============================================================================
  // Overlay Toggle Controllers
  // ============================================================================

  function openEstateMenu(open) {
    closeAllPopovers(open ? 'estate' : null);
    uiState.estateOpen = Boolean(open);
    syncOverlayVisibility();
    if (uiState.estateOpen) renderEstatePopover();
  }

  function renderIsolatePopover() {
    if (!popoverIsolate || !uiState.isolateOpen) return;
    const prevActive = doc.activeElement;
    const preserveSearchFocus = Boolean(prevActive && prevActive.id === 'dm-isolate-search-input');
    const prevSelStart = preserveSearchFocus ? prevActive.selectionStart : null;
    const prevSelEnd = preserveSearchFocus ? prevActive.selectionEnd : null;

    popoverIsolate.replaceChildren();
    const f = store.constellationFilter;
    const allRepos = store.getConstellationRepos();
    const filteredRepos = store.getFilteredConstellationRepos();
    const isFiltered = store.isConstellationFiltered();
    const pulses = store.constellation.livePulses;

    // 1. Sleek search header (live real-time filtering, zero apply-button friction)
    const searchWrap = el('div', 'dm-isolate-search-wrap');
    const input = el('input', 'dm-isolate-search');
    input.id = 'dm-isolate-search-input';
    input.type = 'search';
    input.value = f.query || '';
    input.placeholder = `Filter ${allRepos.length} repos across orgs...`;
    input.setAttribute('aria-label', 'Filter organizations and repositories');
    input.addEventListener('input', () => {
      store.setConstellationFilter({ query: input.value });
    });
    searchWrap.appendChild(input);
    const close = el('button', 'pop-close', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close isolator');
    close.addEventListener('click', () => {
      uiState.isolateOpen = false;
      syncOverlayVisibility();
    });
    searchWrap.appendChild(close);
    popoverIsolate.appendChild(searchWrap);

    // 2. Signal pills (Live updates, Open tasks, Reset)
    const signalRow = el('div', 'dm-isolate-signals');
    const liveBtn = el('button', `dm-iso-chip${f.onlyLive ? ' is-active' : ''}`);
    liveBtn.type = 'button';
    liveBtn.appendChild(el('span', 'dm-iso-live-dot'));
    liveBtn.appendChild(el('span', '', 'Live updates'));
    liveBtn.addEventListener('click', () => store.setConstellationFilter({ onlyLive: !f.onlyLive }));
    signalRow.appendChild(liveBtn);

    const tasksBtn = el('button', `dm-iso-chip${f.onlyOpenTasks ? ' is-active' : ''}`, 'Open tasks');
    tasksBtn.type = 'button';
    tasksBtn.addEventListener('click', () => store.setConstellationFilter({ onlyOpenTasks: !f.onlyOpenTasks }));
    signalRow.appendChild(tasksBtn);

    if (isFiltered) {
      const clearBtn = el('button', 'dm-iso-reset', 'Reset');
      clearBtn.type = 'button';
      clearBtn.addEventListener('click', () => store.clearConstellationFilter());
      signalRow.appendChild(clearBtn);
    }
    popoverIsolate.appendChild(signalRow);

    // 3. Organization Galaxy multi-select pills
    const orgCounts = new Map();
    for (const r of allRepos) {
      const oid = r.organization_id || r.organization_slug || 'workspace';
      if (!orgCounts.has(oid)) {
        orgCounts.set(oid, { id: oid, label: r.organization_name || r.organization_slug || oid, count: 0, live: 0 });
      }
      const o = orgCounts.get(oid);
      o.count++;
      if (pulses.has(r.repo_key) || Number(r.active_agent_count || 0) > 0) o.live++;
    }
    const orgs = [...orgCounts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    if (orgs.length > 0) {
      const orgSec = el('div', 'dm-isolate-section');
      const orgHead = el('div', 'dm-isolate-sec-head');
      orgHead.appendChild(el('span', 'pop-label', `Organizations (${orgs.length})`));
      if (f.orgIds.size > 0) {
        orgHead.appendChild(el('span', 'dm-iso-count mono', `${f.orgIds.size} selected`));
      }
      orgSec.appendChild(orgHead);

      const pillGrid = el('div', 'dm-iso-org-grid');
      for (const org of orgs) {
        const active = f.orgIds.has(org.id);
        const pill = el('button', `dm-iso-org-pill${active ? ' is-active' : ''}`);
        pill.type = 'button';
        pill.setAttribute('aria-pressed', String(active));
        pill.appendChild(el('span', 'dm-iso-org-name', org.label));
        pill.appendChild(el('span', 'dm-iso-org-num mono', String(org.count)));
        pill.addEventListener('click', () => store.toggleConstellationOrgFilter(org.id));
        pillGrid.appendChild(pill);
      }
      orgSec.appendChild(pillGrid);
      popoverIsolate.appendChild(orgSec);
    }

    // 4. Sleek Repository quick-pin list (filtered by query & selected orgs for instant scanning across 500+ repos)
    const repoSec = el('div', 'dm-isolate-section');
    const repoHead = el('div', 'dm-isolate-sec-head');
    repoHead.appendChild(el('span', 'pop-label', 'Repositories'));
    repoHead.appendChild(el('span', 'dm-iso-count mono', `${filteredRepos.length} of ${allRepos.length}`));
    repoSec.appendChild(repoHead);

    const qTerms = String(f.query || '').trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
    const listCandidates = allRepos
      .filter((r) => {
        if (qTerms.length === 0) return true;
        const hay = `${r.repository || ''} ${r.organization_name || ''} ${r.organization_slug || ''}`.toLowerCase();
        return qTerms.every((t) => hay.includes(t));
      })
      .sort((a, b) => {
        const pa = f.repoKeys.has(a.repo_key) ? 1 : 0;
        const pb = f.repoKeys.has(b.repo_key) ? 1 : 0;
        if (pb !== pa) return pb - pa;
        const la = pulses.has(a.repo_key) ? 1 : 0;
        const lb = pulses.has(b.repo_key) ? 1 : 0;
        if (lb !== la) return lb - la;
        return String(a.repository || '').localeCompare(String(b.repository || ''));
      });

    const repoList = el('div', 'dm-iso-repo-list');
    const visibleRepos = listCandidates.slice(0, 60);
    for (const r of visibleRepos) {
      const pinned = f.repoKeys.has(r.repo_key);
      const viaOrg = f.orgIds.has(r.organization_id) || f.orgIds.has(r.organization_slug);
      const isLive = pulses.has(r.repo_key) || Number(r.active_agent_count || 0) > 0;
      const row = el('button', `dm-iso-repo-row${pinned ? ' is-pinned' : (viaOrg ? ' is-org-included' : '')}`);
      row.type = 'button';
      row.setAttribute('aria-pressed', String(pinned));

      const left = el('div', 'dm-iso-repo-left');
      left.appendChild(el('span', `dm-iso-pin-dot${pinned ? ' is-pinned' : (isLive ? ' is-live' : '')}`));
      left.appendChild(el('span', 'dm-iso-repo-name', r.repository || r.repo_key));
      row.appendChild(left);

      const right = el('div', 'dm-iso-repo-right mono');
      if (r.module_count) right.appendChild(el('span', '', `${r.module_count}m`));
      if (pinned) right.appendChild(el('span', 'dm-iso-check', '\u2713'));
      row.appendChild(right);

      row.addEventListener('click', () => store.toggleConstellationRepoFilter(r.repo_key));
      repoList.appendChild(row);
    }
    if (listCandidates.length > visibleRepos.length) {
      repoList.appendChild(el('div', 'dm-iso-overflow', `Showing ${visibleRepos.length} of ${listCandidates.length} matches. Type to narrow.`));
    } else if (visibleRepos.length === 0) {
      repoList.appendChild(el('div', 'dm-iso-overflow', 'No matching repositories.'));
    }
    repoSec.appendChild(repoList);
    popoverIsolate.appendChild(repoSec);

    // 5. Crisp footer hint
    const foot = el('div', 'dm-isolate-footer');
    foot.appendChild(el('span', 'dm-iso-hint', 'Tip: Shift+click any star or galaxy in 3D to pin'));
    popoverIsolate.appendChild(foot);

    if (preserveSearchFocus) {
      input.focus({ preventScroll: true });
      if (prevSelStart !== null && prevSelEnd !== null) {
        try { input.setSelectionRange(prevSelStart, prevSelEnd); } catch {}
      }
    }
  }

  function openIsolateMenu(open) {
    const canOpen = Boolean(open) && store.scaleMode === 'galaxy' && store.getConstellationRepos().length >= 2;
    closeAllPopovers(canOpen ? 'isolate' : null);
    uiState.isolateOpen = canOpen;
    syncOverlayVisibility();
    if (uiState.isolateOpen) {
      renderIsolatePopover();
      const inp = popoverIsolate?.querySelector('#dm-isolate-search-input');
      if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 0);
    }
  }

  function openSliceMenu(open) {
    closeAllPopovers(open ? 'slice' : null);
    uiState.sliceOpen = Boolean(open);
    syncOverlayVisibility();
    if (uiState.sliceOpen) renderSlicePopover();
  }

  function openInvestigations(open) {
    closeAllPopovers(open ? 'investigations' : null);
    uiState.investigationsOpen = Boolean(open);
    syncOverlayVisibility();
    if (uiState.investigationsOpen) {
      renderInvestigationsPopover();
      store.loadInvestigations().then(() => renderInvestigationsPopover());
    }
  }

  function openHostMenu(open) {
    const canOpen = Boolean(open) && visibleHostMenuActions().length > 0;
    closeAllPopovers(canOpen ? 'hostMenu' : null);
    uiState.hostMenuOpen = canOpen;
    syncOverlayVisibility();
    if (uiState.hostMenuOpen) renderHostMenuPopover();
  }

  function openTree(open) {
    const restoreFocus = !open && drawerTree.contains(doc.activeElement);
    closeAllPopovers(open ? 'tree' : null);
    uiState.treeOpen = Boolean(open);
    syncOverlayVisibility();
    if (uiState.treeOpen) {
      renderTreeDrawer();
      drawerTree.querySelector('#primitive-tree-search').focus({ preventScroll: true });
    } else if (restoreFocus) btnTree.focus({ preventScroll: true });
  }

  function openAmnion(open, prefill = null) {
    closeAllPopovers(open ? 'amnion' : null);
    uiState.amnionOpen = Boolean(open);
    syncOverlayVisibility();
    if (uiState.amnionOpen) renderAmnionHorizon(prefill);
  }

  // ============================================================================
  // Button & Global Keyboard Wiring
  // ============================================================================

  const toggleEstateMenu = () => openEstateMenu(!uiState.estateOpen);
  listen(btnBrand, 'click', toggleEstateMenu);
  listen(btnEstate, 'click', toggleEstateMenu);
  if (btnConstellation) {
    btnConstellation.addEventListener('click', () => {
      closeAllPopovers(null);
      syncOverlayVisibility();
      store.setScaleMode('galaxy');
    });
  }
  btnSlice.addEventListener('click', () => openSliceMenu(!uiState.sliceOpen));
  if (btnIsolate) btnIsolate.addEventListener('click', () => openIsolateMenu(!uiState.isolateOpen));
  if (btnIsolateClear) {
    btnIsolateClear.addEventListener('click', (e) => {
      e.stopPropagation();
      store.clearConstellationFilter();
    });
  }
  btnInvestigations.addEventListener('click', () => openInvestigations(!uiState.investigationsOpen));
  btnTree.addEventListener('click', () => openTree(!uiState.treeOpen));
  if (btnHostMenu) {
    btnHostMenu.addEventListener('click', () => {
      const actions = visibleHostMenuActions();
      const directSettings = actions.find((a) => a.id === 'open_settings');
      if (directSettings && typeof directSettings.onSelect === 'function') {
        closeAllPopovers(null);
        syncOverlayVisibility();
        directSettings.onSelect();
        return;
      }
      openHostMenu(!uiState.hostMenuOpen);
    });
  }
  if (btnShortcuts) btnShortcuts.addEventListener('click', () => openShortcuts(!uiState.shortcutsOpen));
  btnAmnion.addEventListener('click', () => openAmnion(!uiState.amnionOpen));

  if (viewGuideDock && btnViewGuide && popoverViewGuide) {
    const scheduleCloseGuide = () => {
      if (uiState.viewGuidePinned) return;
      if (viewGuideHoverTimer) clearTimeout(viewGuideHoverTimer);
      viewGuideHoverTimer = setTimeout(() => {
        openViewGuide(false);
      }, 220);
    };
    const cancelCloseGuide = () => {
      if (viewGuideHoverTimer) { clearTimeout(viewGuideHoverTimer); viewGuideHoverTimer = null; }
    };
    listen(btnViewGuide, 'pointerenter', (ev) => {
      if (ev.pointerType === 'touch') return;
      cancelCloseGuide();
      if (!uiState.viewGuideOpen) openViewGuide(true, { pinned: false });
    });
    listen(btnViewGuide, 'pointerleave', (ev) => {
      if (ev.pointerType === 'touch') return;
      scheduleCloseGuide();
    });
    listen(popoverViewGuide, 'pointerenter', () => cancelCloseGuide());
    listen(popoverViewGuide, 'pointerleave', (ev) => {
      if (ev.pointerType === 'touch') return;
      scheduleCloseGuide();
    });
    listen(btnViewGuide, 'click', (ev) => {
      ev?.stopPropagation?.();
      if (uiState.viewGuideOpen && uiState.viewGuidePinned) {
        openViewGuide(false);
      } else {
        openViewGuide(true, { pinned: true });
      }
    });
  }

  // Click-outside dismissal on the canvas/stage for open floating popovers
  listen(stageGrid, 'pointerdown', () => {
    if (
      uiState.estateOpen ||
      uiState.sliceOpen ||
      uiState.isolateOpen ||
      uiState.investigationsOpen ||
      uiState.hostMenuOpen ||
      uiState.treeOpen ||
      uiState.viewGuideOpen
    ) {
      closeAllPopovers(null);
      syncOverlayVisibility();
    }
  });

  btnTheme.addEventListener('click', () => store.toggleTheme());
  btnCompare.addEventListener('click', () => store.splitCompare());
  btnAddPane.addEventListener('click', () => addThirdPane());
  btnReintegrate.addEventListener('click', () => store.reintegrate('mesh'));

  amnionBackdrop.addEventListener('click', (e) => {
    if (e.target === amnionBackdrop) openAmnion(false);
  });
  spotlightBackdrop.addEventListener('click', (e) => {
    if (e.target === spotlightBackdrop) openSpotlight(false);
  });
  shortcutsBackdrop.addEventListener('click', (e) => {
    if (e.target === shortcutsBackdrop) openShortcuts(false);
  });

  function hasOpenHostModal() {
    const dialogs = doc.querySelectorAll?.('[role="dialog"]:not([hidden]), [popover]:popover-open');
    if (!dialogs) return false;
    for (const d of dialogs) {
      if (appRoot.contains(d)) continue;
      // Ignore dialogs inside hidden ancestors (e.g. legacy superstructure overlays), class-hidden dialogs, or closed native popovers.
      if (d.closest?.('[hidden]') || d.classList?.contains('hidden')) continue;
      if (d.hasAttribute?.('popover') && typeof d.matches === 'function' && !d.matches(':popover-open')) continue;
      if (typeof win.getComputedStyle === 'function') {
        const cs = win.getComputedStyle(d);
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
      }
      return true;
    }
    return false;
  }

  listen(win, 'keydown', (e) => {
    if (!appRoot.isConnected || appRoot.closest?.('[hidden]') || hasOpenHostModal()) return;
    const tag = (doc.activeElement?.tagName || '').toLowerCase();
    const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openAmnion(!uiState.amnionOpen);
      return;
    }

    if (e.key === 'Escape') {
      if (uiState.treeOpen) {
        openTree(false);
      } else if (
        uiState.amnionOpen ||
        uiState.spotlightOpen ||
        uiState.shortcutsOpen ||
        uiState.estateOpen ||
        uiState.sliceOpen ||
        uiState.isolateOpen ||
        uiState.investigationsOpen ||
        uiState.hostMenuOpen ||
        uiState.viewGuideOpen
      ) {
        closeAllPopovers(null);
        syncOverlayVisibility();
      } else if (mountedPanes.get(store.activePaneId)?.controller?.returnFromComponentFocus?.()) {
        const restoreFocus = doc.activeElement?.classList.contains('camera-focus-action');
        renderInspector();
        if (restoreFocus) {
          const target = inspectorPanel.querySelector('.camera-focus-action') || inspectorPanel.querySelector('.pop-close');
          target?.focus({ preventScroll: true });
        }
      } else if (store.selectedRecord) {
        store.selectRecord(null);
      }
      return;
    }

    if (inInput) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === '/') {
      e.preventDefault();
      openSpotlight(!uiState.spotlightOpen);
      return;
    }

    if ((e.key === 'f' || e.key === 'F') && store.scaleMode === 'galaxy') {
      e.preventDefault();
      openIsolateMenu(!uiState.isolateOpen);
      return;
    }

    if (e.key === '?') {
      e.preventDefault();
      openShortcuts(!uiState.shortcutsOpen);
      return;
    }

    if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      openViewGuide(!uiState.viewGuideOpen, { pinned: !uiState.viewGuideOpen });
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      mountedPanes.get(store.activePaneId)?.controller?.resetCamera?.();
      return;
    }

    if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      openAmnion(!uiState.amnionOpen);
      return;
    }

    if (e.key === 't' || e.key === 'T') {
      store.toggleTheme();
      return;
    }

    if (e.key === 'o' || e.key === 'O') {
      if (store.scaleMode !== 'galaxy') {
        e.preventDefault();
        openTree(!uiState.treeOpen);
      }
      return;
    }

    if (e.key === 'c' || e.key === 'C') {
      if (store.scaleMode !== 'galaxy') {
        if (store.panes.length >= 2) {
          const extra = store.panes[store.panes.length - 1];
          if (extra && extra.paneId !== 'pane_1') store.closePane(extra.paneId);
          else store.reintegrate();
        } else {
          store.splitCompare();
        }
      }
      return;
    }

    const num = Number(e.key);
    if (num >= 1 && num <= REPRESENTATIONS.length && store.scaleMode !== 'galaxy') {
      store.setPaneRepresentation(store.activePaneId, REPRESENTATIONS[num - 1].id);
    }
  });

  // ============================================================================
  // Reactive Store Subscription
  // ============================================================================

  store.subscribe((snap, meta) => {
    if (meta.type === 'theme_changed') {
      appRoot.dataset.theme = snap.theme;
      if (typeof onThemeChange === 'function') {
        try { onThemeChange(snap.theme); } catch (_) {}
      }
    }

    loadingVeil.classList.toggle('hidden', !snap.loading);
    if (snap.loading) {
      const repoName = store.estate.find((r) => r.repo_key === snap.repoKey)?.repository || snap.repoKey || 'repository';
      loadingText.textContent = `Loading ${repoName}\u2026`;
    }

    if (meta.type === 'hover') {
      // Lightweight brushing & linking update to all mounted panes without rebuilding 3D geometry
      for (const entry of mountedPanes.values()) {
        if (typeof entry.controller?.updateHover === 'function') {
          entry.controller.updateHover();
        } else {
          entry.controller?.update?.();
        }
      }
      return;
    }

    if (meta.type === 'view_update') {
      renderViewGuide();
      return;
    }

    if (meta.type === 'repo_loaded') {
      uiState.loadError = '';
      renderLoadErrorOverlay();
    }
    renderChromePills();
    renderTelemetryPulse();
    renderCapabilityBanner();
    syncStagePanes(meta);
    if (meta.type === 'repo_loaded') {
      uiState.amnionCitationVisit = null;
      uiState.treeQuery = '';
      uiState.treePages.clear();
      for (const pane of store.panes) {
        mountedPanes.get(pane.paneId)?.controller?.restoreCameraPose?.(pane.camera);
      }
    }
    renderInspector();
    renderViewGuide();

    if (uiState.estateOpen) renderEstatePopover();
    if (uiState.sliceOpen) renderSlicePopover();
    if (uiState.isolateOpen) renderIsolatePopover();
    if (uiState.investigationsOpen) renderInvestigationsPopover();
    if (uiState.treeOpen) renderTreeDrawer();
    if (uiState.amnionOpen && meta.type !== 'amnion_reply') renderAmnionHorizon();
  });

  // ============================================================================
  // Programmatic Diagnostic API (returned handle; optional window exposure)
  // ============================================================================

  const api = {
    store,
    getCapabilityDisclosure: () => store.getCapabilityDisclosure(),
    executeAmnion: async (text) => {
      const reply = await executeAmnionDirective(store, text);
      uiState.lastAmnionReply = { input: String(text || ''), reply };
      if (uiState.amnionOpen) renderAmnionHorizon();
      return reply;
    },
    openAmnion: (open) => openAmnion(Boolean(open)),
    openTree: (open) => openTree(Boolean(open)),
    openSliceMenu: (open) => openSliceMenu(Boolean(open)),
    openInvestigations: (open) => openInvestigations(Boolean(open)),
    openHostMenu: (open) => openHostMenu(Boolean(open)),
    openEstateMenu: (open) => openEstateMenu(Boolean(open)),
    setHostMenuActions: (nextActions) => {
      currentHostMenuActions = normalizeHostActions(nextActions);
      syncHostMenuTrigger();
    },
    setTheme: (nextTheme) => store.setTheme(nextTheme),
    updateConstellation: (payload) => store.updateConstellation(payload),
    triggerViewUpdateBeacon: (viewKey, summary, opts) => store.triggerViewUpdateBeacon(viewKey, summary, opts),
    enterGalaxyView: () => store.setScaleMode('galaxy'),
    getAudit: () => store.registry.runConformanceAudit(),
    getPaneMetrics: () => {
      const out = {};
      for (const [pid, entry] of mountedPanes.entries()) {
        out[pid] = entry.controller?.getMetrics?.() || { paneId: pid, representation: entry.representation };
      }
      return out;
    },
    snapCameras: () => {
      for (const entry of mountedPanes.values()) {
        entry.controller?.snapCamera?.();
      }
    },
    setPaneCamera: (paneId, yaw, pitch, dist) => {
      const entry = mountedPanes.get(paneId || store.activePaneId);
      entry?.controller?.setCameraAngles?.(yaw, pitch, dist);
    },
    get ready() {
      const s = store.getState();
      return Boolean(s.model && s.panes.length > 0 && mountedPanes.size > 0);
    },
  };

  // ============================================================================
  // Boot Sequence & Lifecycle
  // ============================================================================

  if (exposeDiagnostics && win) win.__DARKMATTER_WORKSPACE__ = api;

  async function boot() {
    renderChromePills();
    syncHostMenuTrigger();
    renderTelemetryPulse();
    renderCapabilityBanner();
    await store.loadEstate();
    if (lifecycle.signal.aborted) return;
    await store.loadConstellation();
    if (lifecycle.signal.aborted) return;
    if (store.scaleMode === 'galaxy' && !initialRepo && store.getConstellationRepos().length >= 2) {
      renderChromePills();
      renderTelemetryPulse();
      syncStagePanes({ type: 'scale_mode_changed' });
      return;
    }
    if (store.scaleMode === 'galaxy' && !initialRepo && store.getConstellationRepos().length === 0) {
      renderChromePills();
      renderTelemetryPulse();
      syncStagePanes({ type: 'scale_mode_changed' });
      return;
    }
    await store.loadRepo(initialRepo || store.repoKey || 'default');
  }

  const booted = boot().catch((err) => {
    loadingVeil.classList.add('hidden');
    uiState.loadError = err?.message || 'Unable to load repository telemetry.';
    renderLoadErrorOverlay();
    renderTelemetryPulse();
    if (win?.console) win.console.error('[Darkmatter Workspace boot error]', err);
  });

  return {
    ...api,
    booted,
    setVisible(visible) {
      appRoot.hidden = !visible;
      if (visible) {
        for (const entry of mountedPanes.values()) entry.controller?.update?.();
      }
    },
    destroy() {
      stopSpacetimePlayback();
      lifecycle.abort();
      for (const entry of mountedPanes.values()) {
        try { entry.controller?.destroy?.(); } catch (_) {}
      }
      mountedPanes.clear();
      if (exposeDiagnostics && win && win.__DARKMATTER_WORKSPACE__ === api) win.__DARKMATTER_WORKSPACE__ = undefined;
      while (rootEl.firstChild) rootEl.removeChild(rootEl.firstChild);
    },
  };
}

// #181: Adaptive spatial composition, minimal-chrome budget, and continuous
// user context preservation across slice, pane, and representation transitions.
export const WORKSPACE_CHROME_PROFILE = Object.freeze({
  default_mode: 'quiet',
  max_visible_panes: 4,
  max_persistent_chrome_bars: 1,
  preserve_selection_on_layout_change: true,
});

export function composeAdaptiveWorkspaceLayout({
  panes = [],
  activeSliceId = '',
  selectedSubjectId = '',
  chromeMode = 'quiet',
} = {}) {
  const normalizedPanes = Array.isArray(panes) ? panes.slice(0, WORKSPACE_CHROME_PROFILE.max_visible_panes) : [];
  const count = normalizedPanes.length;
  const grid = count <= 1 ? 'single' : count === 2 ? 'split_2' : count === 3 ? 'triage_3' : 'quad_4';
  return Object.freeze({
    grid,
    chrome_mode: chromeMode === 'expanded' ? 'expanded' : WORKSPACE_CHROME_PROFILE.default_mode,
    persistent_chrome_bars: WORKSPACE_CHROME_PROFILE.max_persistent_chrome_bars,
    pane_count: count,
    active_slice_id: String(activeSliceId || ''),
    preserved_selection_id: WORKSPACE_CHROME_PROFILE.preserve_selection_on_layout_change ? String(selectedSubjectId || '') : '',
    panes: Object.freeze(normalizedPanes.map((p, idx) => Object.freeze({
      id: String(p?.id || `pane_${idx + 1}`),
      representation: String(p?.representation || 'mesh'),
      slice_id: String(p?.slice_id || activeSliceId || ''),
    }))),
  });
}

// #182: Spatial computational intelligence workspace one-reality contract
// binding composable slices and coordinated representations to a single revision.
export const SPATIAL_WORKSPACE_CONTRACT = Object.freeze({
  version: 'v5.spatial_workspace.v1',
  representations: Object.freeze(['mesh', 'matrix', 'tree', 'source', 'history']),
  single_reality_substrate: true,
  composable_slices: true,
});

export function verifyOneRealityRepresentationBinding({
  repository = '',
  revisionSha = '',
  panes = [],
} = {}) {
  const list = Array.isArray(panes) ? panes : [];
  const mismatched = list.filter((p) => p?.revision_sha && revisionSha && p.revision_sha !== revisionSha && !p?.explicit_historical_clock);
  const unknownRepr = list.filter((p) => p?.representation && !SPATIAL_WORKSPACE_CONTRACT.representations.includes(p.representation));
  return Object.freeze({
    contract: SPATIAL_WORKSPACE_CONTRACT.version,
    repository: String(repository || ''),
    revision_sha: String(revisionSha || ''),
    pane_count: list.length,
    coherent: mismatched.length === 0 && unknownRepr.length === 0,
    mismatched_pane_ids: Object.freeze(mismatched.map((p) => String(p?.id || ''))),
    unknown_representations: Object.freeze(unknownRepr.map((p) => String(p?.representation || ''))),
  });
}

