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
import { executeAmnionDirective, getSuggestedDirectives } from './workspace_amnion.js';
import { mountMesh3DView } from './workspace_mesh3d.js';
import { mountPlanarView } from './workspace_planar.js';

export const WORKSPACE_SHELL_CONTRACT = Object.freeze({
  contract_id: 'darkmatter.workspace.shell.v1',
  version: '5.0.0',
  mount: 'mountWorkspace({ rootEl, adapter, initialRepoId, theme, onOpenSuperstructure })',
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
    mk('button', { id: 'btn-brand', className: 'brand-mark', type: 'button', title: 'Open the Superstructure observatory' }, [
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

export function mountWorkspace({
  rootEl,
  adapter,
  initialRepoId = '',
  theme = 'dark',
  onOpenSuperstructure = null,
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
  listen(btnBrand, 'click', () => {
    if (typeof onOpenSuperstructure === 'function') onOpenSuperstructure();
  });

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
    treeOpen: false,
    amnionOpen: false,
    amnionBusy: false,
    lastAmnionReply: null,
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
    const pane3 = {
      paneId: 'pane_3',
      sliceId: active?.sliceId || 'slice_repo',
      representation: nextRepr,
      epochId: active?.epochId ?? null,
      fieldId: active?.fieldId || 'four_reality',
    };
    store.panes = [...store.panes, pane3];
    store.activePaneId = 'pane_3';
    store._emit('pane_split', { paneId: 'pane_3' });
  }

  function renderPaneMicroHeader(headerEl, pane) {
    headerEl.replaceChildren();
    const isSplit = store.panes.length >= 2;
    headerEl.classList.toggle('hidden', !isSplit);
    if (!isSplit || !store.model) return;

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
      estateRev.textContent = model.headShort;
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
      btn.title = `${r.label} (${idx + 1})`;
      btn.addEventListener('click', () => {
        store.setPaneRepresentation(store.activePaneId, r.id);
      });
      reprSegment.appendChild(btn);
    }

    // Top-center Contextual Safety Pill (Hypothetical Copy or Single-Pane Epoch)
    contextBannerWrap.replaceChildren();
    const hypoPane = store.panes.find((p) => store.getSlice(p.sliceId)?.is_hypothetical);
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
            `Δβ₁=${cf.delta_beta1 ?? 0} · ΔSCC=${cf.delta_scc_count ?? 0} · ΔSDP=${cf.delta_sdp_count ?? 0}`,
          ),
        );
      }
      const disc = el('button', 'safety-action', 'Discard Hypothetical');
      disc.type = 'button';
      disc.addEventListener('click', () => {
        store.removeSlice(hypoSlice.id);
        if (store.panes.length > 1 && hypoPane.paneId === 'pane_2') {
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
      : [{ repo_key: store.repoKey, repository: store.model?.repository || store.repoKey, head_short: store.model?.headShort || '', posture: 'observed', available: true }];

    for (const r of repos) {
      const item = el('button', `estate-item${r.repo_key === store.repoKey ? ' active' : ''}`);
      item.type = 'button';
      const top = el('div', 'item-top');
      top.appendChild(el('span', 'item-name', r.repository || r.repo_key));
      top.appendChild(el('span', 'crumb-rev mono', r.head_short || 'local'));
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
    input.placeholder = `${store.repoKey} · ${store.getActiveSlice()?.name || 'Investigation'}`;
    const saveBtn = el('button', 'primary-btn', 'Save');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      try {
        await store.saveInvestigation(input.value);
        input.value = '';
        renderInvestigationsPopover();
      } finally {
        saveBtn.disabled = false;
      }
    });
    saveRow.appendChild(input);
    saveRow.appendChild(saveBtn);
    saveSec.appendChild(saveRow);
    popoverInvestigations.appendChild(saveSec);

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
          uiState.investigationsOpen = false;
          syncOverlayVisibility();
          await store.restoreInvestigation(inv.id);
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
  }

  // ============================================================================
  // Accessible Primitive Tree & Live Conformance Audit Drawer
  // ============================================================================

  function renderTreeDrawer() {
    if (!uiState.treeOpen) return;
    const focused = drawerTree.contains(doc.activeElement) ? doc.activeElement : null;
    const focusedId = focused?.dataset.primitiveId;
    const scrollTop = drawerTree.querySelector('.tree-scroll')?.scrollTop ?? 0;
    let replacement = null;
    drawerTree.replaceChildren();

    const head = el('div', 'pop-header');
    head.appendChild(el('span', 'pop-title', 'Accessible Primitive Tree'));
    const close = el('button', 'pop-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close primitive tree');
    close.addEventListener('click', () => openTree(false));
    head.appendChild(close);
    drawerTree.appendChild(head);

    const audit = store.registry.runConformanceAudit();
    const pill = el('div', `audit-pill ${audit.passed ? 'pass' : 'fail'} mono`);
    pill.appendChild(
      el(
        'span',
        '',
        `${audit.passed ? 'CONFORMANT' : 'AUDIT ISSUES'} · ${audit.unaddressable_primitives} unaddressable · ${audit.unsupported_attributions} unsupported`,
      ),
    );
    pill.appendChild(el('span', '', `${audit.total_primitives}`));
    drawerTree.appendChild(pill);

    const tree = el('div', 'tree-scroll');
    tree.setAttribute('role', 'tree');
    tree.setAttribute('aria-label', 'Active Addressable Primitives');

    const all = store.registry.listAll();
    const byPane = new Map();
    for (const rec of all) {
      const k = `${rec.pane_id} · ${rec.representation}`;
      if (!byPane.has(k)) byPane.set(k, []);
      byPane.get(k).push(rec);
    }

    for (const [groupLabel, records] of byPane.entries()) {
      const grp = el('div', 'tree-group');
      grp.setAttribute('role', 'group');
      grp.appendChild(el('div', 'tree-group-head mono', `${groupLabel} (${records.length})`));
      for (const rec of records.slice(0, 60)) {
        const btn = el('button', 'tree-node-btn');
        btn.type = 'button';
        btn.setAttribute('role', 'treeitem');
        btn.dataset.primitiveId = rec.primitive_id;
        if (rec.primitive_id === focusedId) replacement = btn;
        btn.setAttribute('aria-selected', String(store.selectedRecord?.primitive_id === rec.primitive_id));
        btn.appendChild(el('span', 'mono', rec.title));
        btn.appendChild(el('span', 'tree-node-kind mono', rec.primitive_kind));
        btn.addEventListener('click', () => {
          store.selectRecord(rec);
        });
        grp.appendChild(btn);
      }
      if (records.length > 60) {
        grp.appendChild(el('div', 'insp-prose', `… +${records.length - 60} additional addressable records in registry`));
      }
      tree.appendChild(grp);
    }
    drawerTree.appendChild(tree);
    tree.scrollTop = scrollTop;
    if (focused) (replacement || close).focus({ preventScroll: true });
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
    };

    const kind = rec.primitive_kind;
    const meta = rec.metadata || {};

    if (kind === 'component_node' || kind === 'scalar_field_locus') {
      const sid = meta.shortId || meta.componentId;
      if (sid) {
        addAction('Isolate 1-Hop Slice', 'primary', () => {
          const sl = SliceEngine.createNeighborhoodSlice(model, sid, 1, 'both');
          store.addSlice(sl, { openInActivePane: true, representation: 'mesh' });
        });
        addAction('Open in Matrix', '', () => {
          store.splitCompare({ sliceId: store.getActiveSlice()?.id || 'slice_repo', representation: 'matrix' });
        });
        addAction('Inspect Source & Symbols', '', () => {
          store.setPaneRepresentation(store.activePaneId, 'source');
          const comp = model.compById.get(sid);
          if (comp?.files?.[0]) {
            requestAnimationFrame(() => {
              mountedPanes.get(store.activePaneId)?.controller?.openFileLine?.(comp.files[0], 1);
            });
          }
        });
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
      meta.from &&
      meta.to
    ) {
      addAction('Simulate Hypothetical Sever', 'violet', async () => {
        await store.runCounterfactual(store.activePaneId, [{ from: meta.from, to: meta.to, edgeKey: meta.edgeKey }], {
          openInComparePane: true,
        });
      });
      addAction('Isolate Endpoints', 'primary', () => {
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
        store.setPaneRepresentation(store.activePaneId, 'source');
        requestAnimationFrame(() => {
          mountedPanes.get(store.activePaneId)?.controller?.openFileLine?.(meta.filePath, meta.line || 1);
        });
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
        store.removeSlice(meta.sliceId);
        store.selectRecord(null);
      });
    }

    addAction('Ask Amnion', '', () => {
      openAmnion(true, `Explain ${rec.title}`);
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
    const vs = model.verificationStatus || {};
    for (const [label, status] of [
      ['Validation (Tests / Validate)', vs.validation?.status || 'observed'],
      ['Formal Anneal (#2381)', vs.formal_anneal?.status || 'provider_not_configured'],
      ['Anomaly Tear (#2382)', vs.bounded_anomaly_tear?.status || 'provider_not_configured'],
    ]) {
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
      const chip = el('button', 'ref-chip mono', ref);
      chip.type = 'button';
      chip.addEventListener('click', () => handleCitationClick(ref));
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
        for (const c of r.citations) {
          const btn = el('button', 'ref-chip mono', c);
          btn.type = 'button';
          btn.addEventListener('click', () => {
            handleCitationClick(c);
            openAmnion(false);
          });
          chips.appendChild(btn);
        }
        citSec.appendChild(chips);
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
    if (uiState.treeOpen) renderTreeDrawer();
    else if (restoreFocus) btnTree.focus({ preventScroll: true });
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

  btnEstate.addEventListener('click', () => openEstateMenu(!uiState.estateOpen));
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
      } else if (store.selectedRecord) {
        store.selectRecord(null);
      }
      return;
    }

    if (inInput) return;
    if (e.key === ' ' && (doc.activeElement === btnTree || drawerTree.contains(doc.activeElement))) return;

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
