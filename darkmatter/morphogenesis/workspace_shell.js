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
import { executeAmnionDirective, followHistoricalAmnionCitation, getSuggestedDirectives } from './workspace_amnion.js';
import { mountMesh3DView } from './workspace_mesh3d.js';
import { mountPlanarView } from './workspace_planar.js';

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
  ]),
});

function buildWorkspaceSkeleton(doc, rootEl) {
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
  const sep = () => mk('span', { className: 'pill-sep', 'aria-hidden': 'true' });

  const app = mk('div', { id: 'workspace-app', className: 'workspace-app', 'data-theme': 'dark' });

  app.appendChild(mk('main', { id: 'stage-grid', className: 'stage-grid panes-1', 'aria-label': 'Spatial Computational Intelligence Stage' }));

  app.appendChild(mk('header', { className: 'float-pill pill-top-left', 'aria-label': 'Repository and Slice Controls' }, [
    mk('button', { id: 'btn-brand', className: 'brand-mark', type: 'button', title: 'Open repository chooser', 'aria-label': 'Darkmatter repositories', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'popover-estate' }, [
      mk('span', { className: 'brand-glyph', 'aria-hidden': 'true' }),
      mk('span', { className: 'brand-name', text: 'DARKMATTER' }),
    ]),
    sep(),
    mk('button', { id: 'btn-estate', className: 'crumb-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, [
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
  ]));

  app.appendChild(mk('div', { id: 'context-banner-wrap', className: 'context-banner-wrap hidden', role: 'status', 'aria-live': 'polite' }));

  app.appendChild(mk('nav', { className: 'float-pill pill-top-right', 'aria-label': 'Workspace Utilities' }, [
    mk('button', { id: 'btn-compare', className: 'util-btn', type: 'button', title: 'Split Compare Multi-View (C)', text: 'Compare' }),
    mk('button', { id: 'btn-add-pane', className: 'util-btn hidden', type: 'button', title: 'Add Third Coordinated Pane', text: '+ Pane' }),
    mk('button', { id: 'btn-reintegrate', className: 'util-btn hidden', type: 'button', title: 'Reintegrate to Single Full Architecture Pane', text: 'Reintegrate' }),
    sep(),
    mk('button', { id: 'btn-investigations', className: 'util-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Save or Restore Working Investigations', text: 'Investigations' }),
    mk('button', { id: 'btn-theme', className: 'util-btn', type: 'button', title: 'Toggle Obsidian Observatory / Gallery Alabaster (T)', text: 'Light' }),
    mk('button', { id: 'btn-tree', className: 'util-btn', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Accessible Primitive Tree and Conformance Audit', text: 'Tree' }),
  ]));

  app.appendChild(mk('div', { className: 'float-pill pill-bottom-center', role: 'toolbar', 'aria-label': 'Representation Switcher and Amnion Intelligence' }, [
    mk('div', { id: 'repr-segment', className: 'repr-segment', role: 'tablist', 'aria-label': 'Active Pane Representation' }),
    sep(),
    mk('button', { id: 'btn-amnion', className: 'amnion-trigger', type: 'button', title: 'Open Amnion Spatial Directive Horizon (Cmd+K / Space)' }, [
      mk('span', { className: 'amnion-orb', 'aria-hidden': 'true' }),
      mk('span', { text: 'Ask Amnion' }),
      mk('kbd', { className: 'kbd-hint', text: '\u2318K' }),
    ]),
  ]));

  app.appendChild(mk('div', { id: 'capability-banner', className: 'capability-banner hidden', role: 'note', 'aria-label': 'Host Capability Disclosure' }));

  app.appendChild(mk('section', { id: 'popover-estate', className: 'glass-popover popover-left hidden', role: 'dialog', 'aria-label': 'Repository Estate' }));
  app.appendChild(mk('section', { id: 'popover-slice', className: 'glass-popover popover-slice hidden', role: 'dialog', 'aria-label': 'Slice Composer and Set Algebra' }));
  app.appendChild(mk('section', { id: 'popover-investigations', className: 'glass-popover popover-right hidden', role: 'dialog', 'aria-label': 'Saved Investigations' }));
  app.appendChild(mk('aside', { id: 'drawer-tree', className: 'glass-drawer drawer-left hidden', role: 'dialog', 'aria-label': 'Primitive Accessibility Tree and Conformance Audit' }));
  app.appendChild(mk('aside', { id: 'inspector-panel', className: 'glass-inspector hidden', role: 'complementary', 'aria-label': 'Contextual Evidence Inspector' }));
  app.appendChild(mk('div', { id: 'amnion-backdrop', className: 'amnion-backdrop hidden', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Amnion Spatial Intelligence Horizon' }, [
    mk('div', { id: 'amnion-horizon', className: 'amnion-horizon' }),
  ]));
  app.appendChild(mk('div', { id: 'loading-veil', className: 'loading-veil hidden', role: 'status', 'aria-live': 'polite' }, [
    mk('div', { className: 'loading-card' }, [
      mk('span', { className: 'loading-pulse', 'aria-hidden': 'true' }),
      mk('span', { id: 'loading-text', text: 'Loading repository telemetry\u2026' }),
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
  theme = 'dark',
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
    theme: theme === 'light' ? 'light' : 'dark',
  });

  appRoot.dataset.theme = store.theme;

  const btnBrand = $id('btn-brand');
  const capabilityBanner = $id('capability-banner');

  function renderCapabilityBanner() {
    const disc = store.getCapabilityDisclosure();
    const missing = disc.capabilities.filter((c) => !c.available);
    capabilityBanner.replaceChildren();
    capabilityBanner.classList.toggle('hidden', missing.length === 0);
    if (missing.length === 0) return;
    capabilityBanner.appendChild(el('span', 'capability-title', disc.source_free ? 'Source-free surface' : 'Limited host capabilities'));
    for (const c of missing) {
      const chip = el('span', 'capability-chip', c.label);
      chip.title = c.detail;
      capabilityBanner.appendChild(chip);
    }
  }

  const stageGrid = $id('stage-grid');
  const btnEstate = $id('btn-estate');
  const estateLabel = $id('estate-label');
  const estateRev = $id('estate-rev');
  const btnSlice = $id('btn-slice');
  const sliceLabel = $id('slice-label');
  const sliceBadge = $id('slice-badge');
  const contextBannerWrap = $id('context-banner-wrap');

  const btnCompare = $id('btn-compare');
  const btnAddPane = $id('btn-add-pane');
  const btnReintegrate = $id('btn-reintegrate');
  const btnInvestigations = $id('btn-investigations');
  const btnTheme = $id('btn-theme');
  const btnTree = $id('btn-tree');

  const reprSegment = $id('repr-segment');
  const btnAmnion = $id('btn-amnion');

  const popoverEstate = $id('popover-estate');
  const popoverSlice = $id('popover-slice');
  const popoverInvestigations = $id('popover-investigations');
  const drawerTree = $id('drawer-tree');
  const inspectorPanel = $id('inspector-panel');
  const amnionBackdrop = $id('amnion-backdrop');
  const amnionHorizon = $id('amnion-horizon');
  const loadingVeil = $id('loading-veil');
  const loadingText = $id('loading-text');

  // ============================================================================
  // Shell UI Overlay State & Mounted Pane Controllers
  // ============================================================================

  const uiState = {
    estateOpen: false,
    sliceOpen: false,
    investigationsOpen: false,
    investigationDraft: '',
    investigationError: '',
    savingInvestigation: false,
    treeOpen: false,
    treeQuery: '',
    treePages: new Map(),
    amnionOpen: false,
    amnionBusy: false,
    lastAmnionReply: null,
    amnionCitationVisit: null,
    algebraA: 'slice_repo',
    algebraOp: 'intersect',
    algebraB: '',
  };

  const mountedPanes = new Map(); // paneId -> { paneEl, headerEl, viewportEl, representation, controller }

  function closeAllPopovers(except = null) {
    if (except !== 'estate') uiState.estateOpen = false;
    if (except !== 'slice') uiState.sliceOpen = false;
    if (except !== 'investigations') uiState.investigationsOpen = false;
    if (except !== 'tree') uiState.treeOpen = false;
    if (except !== 'amnion') uiState.amnionOpen = false;
  }

  function syncOverlayVisibility() {
    popoverEstate.classList.toggle('hidden', !uiState.estateOpen);
    popoverSlice.classList.toggle('hidden', !uiState.sliceOpen);
    popoverInvestigations.classList.toggle('hidden', !uiState.investigationsOpen);
    drawerTree.classList.toggle('hidden', !uiState.treeOpen);
    amnionBackdrop.classList.toggle('hidden', !uiState.amnionOpen);

    btnEstate.classList.toggle('is-open', uiState.estateOpen);
    btnEstate.setAttribute('aria-expanded', String(uiState.estateOpen));
    btnBrand.setAttribute('aria-expanded', String(uiState.estateOpen));
    btnSlice.classList.toggle('is-open', uiState.sliceOpen);
    btnSlice.setAttribute('aria-expanded', String(uiState.sliceOpen));
    btnInvestigations.classList.toggle('is-open', uiState.investigationsOpen);
    btnInvestigations.setAttribute('aria-expanded', String(uiState.investigationsOpen));
    btnTree.classList.toggle('is-open', uiState.treeOpen);
    btnTree.setAttribute('aria-expanded', String(uiState.treeOpen));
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

  function mountControllerForPane(viewportEl, pane) {
    viewportEl.replaceChildren();
    if (pane.representation === 'mesh') {
      return mountMesh3DView(viewportEl, store, pane.paneId);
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
        paneEl.appendChild(headerEl);
        paneEl.appendChild(viewportEl);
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
          representation: null,
          controller: null,
        };
        mountedPanes.set(pane.paneId, entry);
        layoutChanged = true;
      }

      entry.paneEl.classList.toggle('is-active', pane.paneId === store.activePaneId);
      renderPaneMicroHeader(entry.headerEl, pane);

      if (!store.model) continue;

      if (entry.representation !== pane.representation || meta.type === 'repo_loaded') {
        try {
          entry.controller?.destroy?.();
        } catch {}
        entry.representation = pane.representation;
        entry.controller = mountControllerForPane(entry.viewportEl, pane);
        layoutChanged = true;
      } else {
        entry.controller?.update?.();
      }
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
    const activePane = store.getActivePane();
    const activeSlice = store.getActiveSlice();

    if (model) {
      estateLabel.textContent = model.repository;
      estateRev.textContent = model.sourceFree ? estateRevisionLabel({ repo_key: model.repoKey }, model) : model.headShort;
    } else {
      estateLabel.textContent = 'Loading…';
      estateRev.textContent = '';
    }

    if (activeSlice) {
      sliceLabel.textContent = activeSlice.name;
      sliceBadge.textContent = `${activeSlice.componentIds.length}`;
    }

    // Top-right utilities
    const isSplit = store.panes.length >= 2;
    btnCompare.classList.toggle('hidden', isSplit);
    btnAddPane.classList.toggle('hidden', !isSplit || store.panes.length >= 3);
    btnReintegrate.classList.toggle('hidden', !isSplit && activeSlice?.id === 'slice_repo' && !activePane?.epochId);
    btnTheme.textContent = store.theme === 'dark' ? 'Light' : 'Dark';

    // Bottom-center representation capsule
    reprSegment.replaceChildren();
    for (let idx = 0; idx < REPRESENTATIONS.length; idx++) {
      const r = REPRESENTATIONS[idx];
      const btn = el('button', `repr-btn${activePane?.representation === r.id ? ' active' : ''}`, r.shortLabel);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activePane?.representation === r.id));
      btn.disabled = Boolean(activeSlice?.is_hypothetical && activeSlice.epochId && r.id !== 'matrix');
      btn.title = `${r.label} (${idx + 1})`;
      btn.addEventListener('click', () => {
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
      pill.appendChild(el('span', 'safety-tag violet', 'HYPOTHETICAL · DOES NOT MUTATE REPO'));
      const cf = hypoSlice.counterfactual;
      if (cf) {
        pill.appendChild(
          el(
            'span',
            'mono',
            hypoSlice.epochId
              ? `${cf.rev.slice(0, 8)} · Δβ₁=${cf.delta_beta1} · ΔSCC=${cf.delta_scc_count}`
              : `Δβ₁=${cf.delta_beta1 ?? 0} · ΔSCC=${cf.delta_scc_count ?? 0} · ΔSDP=${cf.delta_sdp_count ?? 0}`,
          ),
        );
      }
      const disc = el('button', 'safety-action', 'Discard Hypothetical');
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
    head.appendChild(el('span', 'pop-title', 'Repository Estate'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => {
      uiState.estateOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverEstate.appendChild(head);

    const list = el('div', 'pop-section');
    const repos = store.estate.length > 0
      ? store.estate
      : [{ repo_key: store.repoKey, repository: store.model?.repository || store.repoKey, head_short: '', posture: 'observed', available: true }];

    for (const r of repos) {
      const item = el('button', `estate-item${r.repo_key === store.repoKey ? ' active' : ''}`);
      item.type = 'button';
      const top = el('div', 'item-top');
      top.appendChild(el('span', 'item-name', r.repository || r.repo_key));
      top.appendChild(el('span', 'crumb-rev mono', estateRevisionLabel(r, store.model)));
      item.appendChild(top);

      const meta = el('div', 'item-meta');
      meta.appendChild(el('span', '', `posture: ${r.posture || 'observed'}`));
      if (r.tasks_open !== null && r.tasks_open !== undefined) {
        meta.appendChild(el('span', '', `open tasks: ${r.tasks_open}`));
      }
      if (r.tasks_done !== null && r.tasks_done !== undefined) {
        meta.appendChild(el('span', '', `done: ${r.tasks_done}`));
      }
      item.appendChild(meta);

      item.addEventListener('click', async () => {
        uiState.estateOpen = false;
        syncOverlayVisibility();
        if (r.repo_key !== store.repoKey) {
          await store.loadRepo(r.repo_key);
        }
      });
      list.appendChild(item);
    }
    popoverEstate.appendChild(list);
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
    head.appendChild(el('span', 'pop-title', 'Slices & Set Algebra'));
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
    shelf.appendChild(el('div', 'pop-label', `Active Slice Shelf (${store.slices.length})`));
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
        rightBtns.appendChild(el('span', 'insp-badge violet', 'Hypothetical'));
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
      meta.appendChild(el('span', '', `${s.componentIds.length} comps · ${s.edgeKeys.length} edges · SCC ${s.sccCount} · SDP ${s.sdpCount}`));
      row.appendChild(meta);
      shelf.appendChild(row);
    }
    popoverSlice.appendChild(shelf);

    // 1-Click Smart Slices
    const smartSec = el('div', 'pop-section');
    smartSec.appendChild(el('div', 'pop-label', '1-Click Smart Slices'));
    const grid = el('div', 'smart-grid');

    const smartDefs = [
      {
        label: `Tarjan SCC Cycles (${model.sccs.length})`,
        run: () => store.addSlice(SliceEngine.createSccSlice(model), { openInActivePane: true }),
      },
      {
        label: `SDP Frontier (${model.sdpViolations.length})`,
        run: () => store.addSlice(SliceEngine.createSdpSlice(model), { openInActivePane: true }),
      },
      {
        label: `Governance Scope (${model.components.filter((c) => c.isGoverned).length})`,
        run: () => store.addSlice(SliceEngine.createGovernanceSlice(model), { openInActivePane: true }),
      },
      {
        label: 'Epoch E01 Delta',
        run: async () => {
          const ep = model.epochs[0];
          if (!ep) return;
          const det = await store.setPaneEpoch(store.activePaneId, ep.epoch_id);
          const s = SliceEngine.createEpochTransformedSlice(model, det);
          store.addSlice(s, { openInActivePane: true });
        },
      },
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

    // Interactive Set Algebra Composer (A op B -> Compose Slice)
    const algSec = el('div', 'pop-section');
    algSec.appendChild(el('div', 'pop-label', 'Set Algebra Composer'));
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
    const composeBtn = el('button', 'primary-btn', 'Compose Slice');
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

    const reintBtn = el('button', 'ghost-btn', 'Reintegrate Full Repo');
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
    head.appendChild(el('span', 'pop-title', 'Saved Investigations'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.addEventListener('click', () => {
      uiState.investigationsOpen = false;
      syncOverlayVisibility();
    });
    head.appendChild(close);
    popoverInvestigations.appendChild(head);

    const saveSec = el('div', 'pop-section');
    saveSec.appendChild(el('div', 'pop-label', 'Save Current Working Context'));
    const saveRow = el('div', 'inv-save-row');
    const input = el('input', 'glass-input');
    input.type = 'text';
    input.value = uiState.investigationDraft;
    input.disabled = uiState.savingInvestigation;
    input.setAttribute('aria-label', 'Investigation name');
    input.placeholder = `${store.repoKey} · ${store.getActiveSlice()?.name || 'Investigation'}`;
    input.addEventListener('input', () => { uiState.investigationDraft = input.value; });
    const saveBtn = el('button', 'primary-btn', 'Save');
    saveBtn.type = 'button';
    saveBtn.disabled = uiState.savingInvestigation;
    saveBtn.addEventListener('click', async () => {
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
    });
    saveRow.appendChild(input);
    saveRow.appendChild(saveBtn);
    saveSec.appendChild(saveRow);
    popoverInvestigations.appendChild(saveSec);
    if (uiState.investigationError) {
      const notice = el('p', 'insp-prose', uiState.investigationError);
      notice.setAttribute('role', 'alert');
      popoverInvestigations.appendChild(notice);
    }

    const listSec = el('div', 'pop-section');
    listSec.appendChild(el('div', 'pop-label', `Persisted Contexts (${store.savedInvestigations.length})`));
    if (store.savedInvestigations.length === 0) {
      listSec.appendChild(el('div', 'insp-prose', 'No saved investigations yet. Save the current multi-view slices & epochs above.'));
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
        meta.appendChild(el('span', '', `${pCnt} pane(s) · ${sCnt} slice(s) · ${(inv.saved_at || '').slice(0, 16).replace('T', ' ')}`));
        card.appendChild(meta);

        const act = el('div', 'inv-actions');
        const restoreBtn = el('button', 'primary-btn', 'Restore Working Context');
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
      head.appendChild(el('span', 'pop-title', 'Accessible Primitive Tree'));
      const close = el('button', 'pop-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close primitive tree');
      close.addEventListener('click', () => openTree(false));
      head.appendChild(close);
      const search = el('input', 'glass-input');
      search.type = 'search';
      search.id = 'primitive-tree-search';
      search.placeholder = 'Find a component or relationship';
      search.setAttribute('aria-label', 'Find a component or relationship');
      search.addEventListener('input', () => {
        uiState.treeQuery = search.value;
        uiState.treePages.clear();
        drawerTree.querySelector('.tree-scroll').scrollTop = 0;
        renderTreeDrawer();
      });
      const status = el('div', 'tree-match-status insp-prose');
      status.setAttribute('role', 'status');
      drawerTree.append(head, el('div', 'audit-pill'), search, status, el('div', 'tree-scroll'));
    }

    const audit = store.registry.runConformanceAudit();
    const pill = drawerTree.querySelector('.audit-pill');
    pill.className = `audit-pill ${audit.passed ? 'pass' : 'fail'} mono`;
    pill.replaceChildren(
      el('span', '',
        `${audit.passed ? 'CONFORMANT' : 'AUDIT ISSUES'} · ${audit.unaddressable_primitives} unaddressable · ${audit.unsupported_attributions} unsupported`),
      el('span', '', `${audit.total_primitives}`),
    );
    const tree = drawerTree.querySelector('.tree-scroll');
    const search = drawerTree.querySelector('#primitive-tree-search');
    const status = drawerTree.querySelector('.tree-match-status');
    const focused = tree.contains(doc.activeElement) ? doc.activeElement : null;
    const savedScroll = tree.scrollTop;
    if (search.value !== uiState.treeQuery) search.value = uiState.treeQuery;

    const byPane = new Map();
    for (const rec of workspaceTreeRecords(store)) {
      const key = `${rec.pane_id} · ${rec.representation}`;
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
        btn.appendChild(el('span', 'tree-node-kind mono', rec.primitive_kind));
        btn.addEventListener('click', () => {
          store.setActivePane(rec.pane_id);
          store.selectRecord(rec);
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
    } else if (prefix === 'channel') {
      store.setPaneRepresentation(store.activePaneId, 'governance');
    }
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

    // Header & Badges
    const topRow = el('div', 'pop-header');
    const badges = el('div', 'insp-badges');
    badges.appendChild(el('span', 'insp-badge accent mono', rec.primitive_kind));
    const epCls = rec.epistemic_class === 'hypothetical_structural_perturbation_copy'
      ? 'violet'
      : rec.primitive_kind === 'scc_cycle'
        ? 'danger'
        : '';
    badges.appendChild(el('span', `insp-badge ${epCls} mono`, rec.epistemic_class));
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

    // Dual Source Clock & Governance Clock
    const clocks = el('div', 'clock-grid');
    const srcBox = el('div', 'clock-box');
    srcBox.appendChild(el('span', 'clock-label', 'Source Clock'));
    srcBox.appendChild(el('span', 'clock-val mono', String(rec.revision_clock?.source_rev || model.headShort).slice(0, 12)));
    srcBox.appendChild(el('span', 'clock-val mono', (rec.revision_clock?.source_clock || '').slice(0, 10) || 'observed'));
    const govBox = el('div', 'clock-box');
    govBox.appendChild(el('span', 'clock-label', 'Governance Clock'));
    govBox.appendChild(el('span', 'clock-val mono', rec.revision_clock?.governance_rev ? String(rec.revision_clock.governance_rev).slice(0, 12) : 'unlinked'));
    govBox.appendChild(el('span', 'clock-val mono', rec.revision_clock?.governance_clock ? rec.revision_clock.governance_clock.slice(0, 10) : 'none'));
    clocks.appendChild(srcBox);
    clocks.appendChild(govBox);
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
      if (sid && historical && subjectPane.representation !== 'matrix') {
        addAction('Open in Matrix', '', () => {
          store.setActivePane(subjectPane.paneId);
          store.setPaneRepresentation(subjectPane.paneId, 'matrix');
          store.selectSubject('component_node', sid, subjectPane.paneId);
        });
      }
      if (sid && !historical) {
        addAction('Isolate 1-Hop Slice', 'primary', () => {
          const sl = SliceEngine.createNeighborhoodSlice(model, sid, 1, 'both');
          store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
        });
        addAction('Open in Matrix', '', () => {
          store.splitCompare({ sliceId: store.getActiveSlice()?.id || 'slice_repo', representation: 'matrix' });
        });
      }
      if (sid && !hypothetical) {
        const sourceStatus = el('p', 'dim');
        sourceStatus.setAttribute('role', 'status');
        sourceStatus.hidden = true;
        addAction('Inspect Source & Symbols', '', () => {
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
      addAction('Isolate Formation Slice', 'primary', () => {
        const sl = SliceEngine.createCommunitySlice(model, meta.communityId);
        store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
      });
      addAction('Compare Mesh + Matrix', '', () => {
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
      addAction('Simulate Hypothetical Sever', 'violet', async () => {
        experimentStatus.hidden = true;
        try {
          await store.runCounterfactual(rec.pane_id || store.activePaneId,
            [{ from: meta.from, to: meta.to, edgeKey: meta.edgeKey }], {
              expectedRevision: rec.revision_clock?.source_rev,
              openInComparePane: true,
            });
        } catch (err) {
          experimentStatus.textContent = err?.message || 'The experiment could not be evaluated.';
          experimentStatus.hidden = false;
        }
      });
      actionsWrap.appendChild(experimentStatus);
      if (!historical) addAction('Isolate Endpoints', 'primary', () => {
        const slA = SliceEngine.createNeighborhoodSlice(model, meta.from, 1, 'both');
        const slB = SliceEngine.createNeighborhoodSlice(model, meta.to, 1, 'both');
        const u = SliceEngine.composeSlices(model, 'union', slA, slB, `${meta.from} + ${meta.to}`);
        store.addSlice(u, { openInActivePane: true, representation: 'mesh' });
      });
    } else if ((kind === 'epoch_stratum' || kind === 'architectural_delta') && meta.epochId) {
      addAction('Morph Mesh to Epoch', 'primary', async () => {
        await store.setPaneEpoch('pane_1', meta.epochId);
        store.setPaneRepresentation('pane_1', 'mesh');
      });
      addAction('Isolate Born & Transformed', '', async () => {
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
      addAction('Open Line in Source Chamber', 'primary', () => {
        const paneId = rec.pane_id;
        const basis = store.getPaneSourceBasis(paneId);
        if (!basis || rec.revision_clock?.source_rev !== basis.revision) return;
        store.setActivePane(paneId);
        store.setPaneRepresentation(paneId, 'source');
        mountedPanes.get(paneId)?.controller?.openFileLine?.(meta.filePath, meta.line || 1);
      });
    } else if (kind === 'contribution_record' && meta.sha) {
      addAction('Open Unified Diff', 'primary', () => {
        store.setPaneRepresentation(store.activePaneId, 'source');
        requestAnimationFrame(() => {
          mountedPanes.get(store.activePaneId)?.controller?.openDiff?.(meta.sha, rec.title);
        });
      });
    } else if (kind === 'hypothetical_cut' && meta.sliceId) {
      addAction('Discard Hypothetical', 'violet', () => {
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

    // Measured Facts
    const factsSec = el('div', 'insp-section');
    factsSec.appendChild(el('div', 'pop-label', 'Measured Facts'));
    const ul = el('ul', 'insp-facts');
    for (const f of rec.summary_facts || []) {
      ul.appendChild(el('li', '', f));
    }
    factsSec.appendChild(ul);
    inspectorPanel.appendChild(factsSec);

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

    // Derivation
    const derivSec = el('div', 'insp-section');
    derivSec.appendChild(el('div', 'pop-label', 'Derivation'));
    derivSec.appendChild(el('p', 'insp-prose', rec.derivation?.formula_or_method || 'Direct observation'));
    if (rec.derivation?.is_computed_representation) {
      derivSec.appendChild(el('span', 'insp-badge mono', 'is_computed_representation: true'));
    }
    inspectorPanel.appendChild(derivSec);

    // Coverage & Epistemic Limits
    const covSec = el('div', 'insp-section');
    covSec.appendChild(el('div', 'pop-label', 'Coverage & Epistemic Limits'));
    covSec.appendChild(el('p', 'insp-prose', rec.coverage_and_limits));
    inspectorPanel.appendChild(covSec);

    // #180 Verification Channels
    const chSec = el('div', 'insp-section');
    chSec.appendChild(el('div', 'pop-label', '#180 Verification Channels'));
    const chList = el('div', 'channel-mini-list');
    const sourceRevision = rec.revision_clock?.source_rev;
    const proofAvailable = !historical && (!sourceRevision || sourceRevision === model.headSha);
    const vs = model.verificationStatus || {};
    const channels = proofAvailable ? [
      ['Validation (Tests / Validate)', vs.validation?.status || 'observed'],
      ['Formal Anneal (#2381)', vs.formal_anneal?.status || 'provider_not_configured'],
      ['Anomaly Tear (#2382)', vs.bounded_anomaly_tear?.status || 'provider_not_configured'],
    ] : [['Proof applicability', 'Unavailable at this revision']];
    for (const [label, status] of channels) {
      const row = el('div', 'channel-mini-row');
      row.appendChild(el('span', '', label));
      row.appendChild(el('span', 'mono', status));
      chList.appendChild(row);
    }
    chSec.appendChild(chList);
    inspectorPanel.appendChild(chSec);

    // Subject Citations
    const refSec = el('div', 'insp-section');
    refSec.appendChild(el('div', 'pop-label', 'Grounded Subject Refs'));
    const chips = el('div', 'ref-chips');
    for (const ref of rec.subject_refs || []) {
      const historicalTarget = ref.startsWith('component:') ? 'component_node'
        : ref.startsWith('edge:') ? 'dependency_edge' : null;
      if (historical && !historicalTarget) {
        chips.appendChild(el('span', 'ref-chip mono', ref));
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

  // ============================================================================
  // Centered Futuristic Amnion Intelligence Horizon (Cmd+K / Space / A)
  // ============================================================================

  async function runAmnionPrompt(text) {
    const prompt = String(text || '').trim();
    if (!prompt || uiState.amnionBusy) return null;
    uiState.amnionBusy = true;
    renderAmnionHorizon();
    try {
      const reply = await executeAmnionDirective(store, prompt);
      uiState.lastAmnionReply = { input: prompt, reply };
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
    head.appendChild(el('span', 'pop-title', 'Amnion · Spatial Computational Intelligence Horizon'));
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
    input.placeholder = 'Direct the workspace: "Isolate SCC cycles and compare Mesh with Matrix", "Compare Genesis E01"...';
    input.setAttribute('aria-label', 'Amnion Spatial Directive Input');
    const submit = el('button', 'primary-btn', uiState.amnionBusy ? 'Running…' : 'Execute');
    submit.type = 'submit';
    submit.disabled = uiState.amnionBusy;
    form.appendChild(input);
    form.appendChild(submit);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      await runAmnionPrompt(val);
    });
    amnionHorizon.appendChild(form);

    // Context-sensitive suggestions
    const sugLabel = el('div', 'pop-label', 'Suggested Spatial Directives');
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
      rTop.appendChild(el('span', 'item-name', r.title || 'Directive Executed'));
      rTop.appendChild(el('span', 'insp-badge accent mono', r.intent || 'amnion'));
      card.appendChild(rTop);

      if (r.recipe) {
        card.appendChild(el('div', 'amnion-recipe mono', r.recipe));
      }

      card.appendChild(el('p', 'insp-prose', r.summary || ''));

      if (Array.isArray(r.actions_taken) && r.actions_taken.length > 0) {
        const actSec = el('div', 'pop-section');
        actSec.appendChild(el('div', 'pop-label', 'Action Taken'));
        const ul = el('ul', 'insp-facts');
        for (const a of r.actions_taken) ul.appendChild(el('li', '', a));
        actSec.appendChild(ul);
        card.appendChild(actSec);
      }

      if (Array.isArray(r.citations) && r.citations.length > 0) {
        const citSec = el('div', 'pop-section');
        citSec.appendChild(el('div', 'pop-label', 'Subject Citations'));
        const chips = el('div', 'ref-chips');
        const notice = el('p', 'amnion-epistemic');
        notice.setAttribute('role', 'status');
        notice.hidden = true;
        for (const c of r.citations) {
          if (r.observedContext && !/^(component|edge|matrix_cell):/.test(c)) {
            chips.appendChild(el('span', 'ref-chip mono', c));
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

      if (r.epistemic_note) {
        card.appendChild(el('div', 'amnion-epistemic', r.epistemic_note));
      }
      amnionHorizon.appendChild(card);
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
  btnSlice.addEventListener('click', () => openSliceMenu(!uiState.sliceOpen));
  btnInvestigations.addEventListener('click', () => openInvestigations(!uiState.investigationsOpen));
  btnTree.addEventListener('click', () => openTree(!uiState.treeOpen));
  btnAmnion.addEventListener('click', () => openAmnion(!uiState.amnionOpen));

  btnTheme.addEventListener('click', () => store.toggleTheme());
  btnCompare.addEventListener('click', () => store.splitCompare());
  btnAddPane.addEventListener('click', () => addThirdPane());
  btnReintegrate.addEventListener('click', () => store.reintegrate('mesh'));

  amnionBackdrop.addEventListener('click', (e) => {
    if (e.target === amnionBackdrop) openAmnion(false);
  });

  listen(win, 'keydown', (e) => {
    if (!appRoot.isConnected || appRoot.closest('[hidden]')) return;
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
      } else if (uiState.amnionOpen || uiState.estateOpen || uiState.sliceOpen || uiState.investigationsOpen) {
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
    if (e.key === ' ' && ([btnBrand, btnEstate, btnTree].includes(doc.activeElement) || drawerTree.contains(doc.activeElement) ||
        doc.activeElement?.classList.contains('camera-focus-action'))) return;

    if (e.key === ' ' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      openAmnion(!uiState.amnionOpen);
      return;
    }

    if (e.key === 't' || e.key === 'T') {
      store.toggleTheme();
      return;
    }

    if (e.key === 'c' || e.key === 'C') {
      if (store.panes.length >= 2) store.reintegrate();
      else store.splitCompare();
      return;
    }

    const num = Number(e.key);
    if (num >= 1 && num <= REPRESENTATIONS.length) {
      store.setPaneRepresentation(store.activePaneId, REPRESENTATIONS[num - 1].id);
    }
  });

  // ============================================================================
  // Reactive Store Subscription
  // ============================================================================

  store.subscribe((snap, meta) => {
    if (meta.type === 'theme_changed') {
      appRoot.dataset.theme = snap.theme;
    }

    loadingVeil.classList.toggle('hidden', !snap.loading);
    if (snap.loading) {
      const repoName = store.estate.find((r) => r.repo_key === snap.repoKey)?.repository || snap.repoKey || 'repository';
      loadingText.textContent = `Loading ${repoName} corpus & telemetry…`;
    }

    if (meta.type === 'hover') {
      // Lightweight brushing & linking update to all mounted panes without rebuilding chrome
      for (const entry of mountedPanes.values()) {
        entry.controller?.update?.();
      }
      return;
    }

    renderChromePills();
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

    if (uiState.estateOpen) renderEstatePopover();
    if (uiState.sliceOpen) renderSlicePopover();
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
    openEstateMenu: (open) => openEstateMenu(Boolean(open)),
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
    renderCapabilityBanner();
    await store.loadEstate();
    if (lifecycle.signal.aborted) return;
    await store.loadRepo(initialRepo || store.repoKey || 'default');
  }

  const booted = boot().catch((err) => {
    loadingVeil.classList.add('hidden');
    console.error('[Darkmatter Workspace boot error]', err);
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
