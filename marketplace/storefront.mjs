import { readCatalog } from './catalog.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DARKMATTER_CHECKOUT_BASE = 'https://decapodlabs.ai/darkmatter/';
const PRO_DISCOUNT_RATE = 0.2;

const ARCH_DESCRIPTIONS = {
  'darwin-arm64': 'Precompiled signed binary for Apple Silicon macOS (darwin-arm64). Sync and verify after checkout:',
  'linux-x86_64': 'Precompiled signed binary for Linux x86_64 workstations and CI runners (linux-x86_64). Sync and verify after checkout:',
  'linux-aarch64': 'Precompiled signed binary for Linux ARM64 servers and containers (linux-aarch64). Sync and verify after checkout:',
};

const COLLECTION_LABELS = {
  all: 'all paid Official offerings',
  'doctrine-memory': 'Doctrine & Memory plugins',
  'architecture-formal': 'Architecture & Formal plugins',
  'fleet-qa': 'Fleet & QA plugins',
  'security-audit': 'Security & Audit plugins',
};

const OFFICIAL_PLUGINS = Object.freeze({
  'official.constitution': {
    id: 'official.constitution',
    name: 'Official Constitution',
    collection: 'Doctrine & Memory',
    pricing: { individual: 19, team: 49 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#7cc6e8',
    accentSecondary: '#d8f3ff',
    medallionKind: 'constitution',
    summary: '241-directive immutable signed Memoria corpus mounted at ~/.local/decapod/constitution (1.19 MiB bare Git, 6 µs p50 lookup, 285x token reduction).',
    features: [
      '241 immutable, platform-signed architecture, security, and delivery directives',
      '1.19 MiB bare Git repository with 6 µs p50 local retrieval and 285x token reduction',
      'Standalone GitHub subscription with zero Darkmatter Pro requirement',
    ],
    cutover: 'Mounts cleanly at ~/.local/decapod/constitution and serves pre-inference doctrine through decapod.plugin.rpc.v1 without adding bytes to the open-source Decapod kernel binary.',
    provenanceExtra: '~/.local/decapod/constitution · 241 directives · 1.19 MiB bare Git · 6 µs p50 · 285x token reduction',
  },
  'official.memory-pack': {
    id: 'official.memory-pack',
    name: 'Memory Pack',
    collection: 'Doctrine & Memory',
    pricing: { individual: 19, team: 49 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#7f9bff',
    accentSecondary: '#dbe3ff',
    medallionKind: 'memory',
    summary: 'Extended Memoria recall, multi-repo semantic indexing, and structured long-horizon knowledge retrieval with provenance anchors.',
    features: [
      'Purchasable standalone with any GitHub account on free local Decapod',
      'Multi-repo semantic indexing and long-horizon decision recall across sessions',
      'Optional shared team Memoria sync plus automatic 20% discount for Darkmatter Pro members',
    ],
    cutover: 'Indexes repository Memoria sidecars locally under read-only observation confinement. Never requires Darkmatter Pro to purchase or operate standalone.',
    provenanceExtra: 'Local + multi-repo Memoria semantic index · Standalone GitHub license · Optional shared sync',
  },
  'official.arch-review': {
    id: 'official.arch-review',
    name: 'Arch Review',
    collection: 'Architecture & Formal',
    pricing: { individual: 29, team: 79 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#f2a848',
    accentSecondary: '#ffe4bd',
    medallionKind: 'arch',
    summary: 'Automated architecture and security boundary audits, dependency and interface drift checks, and reviewable remediation plans.',
    features: [
      'Detects layering regressions, cyclic dependencies, and interface contract drift',
      'Cross-checks implementation modules against authored living specifications',
      'Emits commit-bound advisory remediation plans with zero silent rewrites',
    ],
    cutover: 'Observes module graphs and git deltas strictly via observe_graph and observe_delta; findings remain advisory while decapod validate retains sole shipping authority.',
    provenanceExtra: 'Read-only module topology auditor · Spec-vs-code drift witnesses',
  },
  'official.fleet-ops': {
    id: 'official.fleet-ops',
    name: 'Fleet Ops',
    collection: 'Fleet & QA',
    pricing: { individual: 29, team: 99 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#44d19e',
    accentSecondary: '#c7fae6',
    medallionKind: 'fleet',
    summary: 'Multi-agent swarm orchestration, distributed lease coordination, health and replay telemetry, and failure-injection recovery.',
    features: [
      'Collision-aware multi-worktree coordination and lease health telemetry',
      'Deterministic failure-injection recovery drills across concurrent agent runs',
      'Standalone GitHub checkout; automatic 20% off with Darkmatter Pro',
    ],
    cutover: 'Reads local or Darkmatter workspace lease graphs through decapod.plugin.rpc.v1 to surface contention and recovery sequences without altering core worktree isolation.',
    provenanceExtra: 'Multi-agent lease telemetry · Failure-injection recovery profiles',
  },
  'official.qa-suite': {
    id: 'official.qa-suite',
    name: 'QA Suite',
    collection: 'Fleet & QA',
    pricing: { individual: 29, team: 79 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#4ad1d9',
    accentSecondary: '#d1fbfe',
    medallionKind: 'qa',
    summary: 'Deterministic regression harnesses, mutation sensitivity checks, adversarial negative-control generators, and commit-bound quality evidence.',
    features: [
      'Identifies weak assertions, missing negative controls, and untested diff branches',
      'Generates deterministic failure reproduction cases bound to candidate commits',
      'Strengthens verification coverage without modifying kernel readiness rules',
    ],
    cutover: 'Runs strictly inside the confined plugin runtime to audit diff coverage and propose negative-control fixtures that your test suite executes independently.',
    provenanceExtra: 'Mutation sensitivity auditor · Negative-control fixture advisor',
  },
  'official.formal-verify': {
    id: 'official.formal-verify',
    name: 'Formal Verify',
    collection: 'Architecture & Formal',
    pricing: { individual: 39, team: 119 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#a899ff',
    accentSecondary: '#e5e0ff',
    medallionKind: 'formal',
    summary: 'State-machine invariant analysis, contract refinement checking, and machine-checkable counterexample traces for critical protocols.',
    features: [
      'Verifies safety and liveness invariants over authorization and ledger state machines',
      'Produces minimal counterexample traces when refinement preconditions fail',
      'Zero local theorem-prover installation required; precompiled signed binary',
    ],
    cutover: 'Executes bounded model and contract checks out-of-process over scrubbed stdio JSON-RPC and attaches verifiable proof notes without slowing default local commands.',
    provenanceExtra: 'Bounded state-machine verifier · Machine-checkable counterexample traces',
  },
  'official.audit-vault': {
    id: 'official.audit-vault',
    name: 'Audit Vault',
    collection: 'Security & Audit',
    pricing: { individual: 49, team: 49, org: 199 },
    tierLabels: { individual: 'Repo Team', team: 'Repo Team', org: 'Org' },
    defaultScope: 'team',
    supportedScopes: ['team', 'org'],
    scopeCheckoutMap: { individual: 'team', team: 'team', org: 'team' },
    accent: '#f0be5b',
    accentSecondary: '#fff0cc',
    medallionKind: 'audit',
    summary: 'Tamper-evident compliance proof bundles, cryptographic export ledgers, and deterministic offline-verifiable audit trails.',
    features: [
      'Exports tamper-evident proof archives bound to exact commit trees and receipts',
      'Independently verifiable offline across procurement, security, and audit teams',
      'Standalone Repo Team ($49/mo) or Org ($199/mo) subscription with GitHub sign-in',
    ],
    cutover: 'Reads committed governance records and validation receipts strictly read-only to emit deterministic export ledgers with zero network exfiltration.',
    provenanceExtra: 'Offline-verifiable compliance proof bundles · Team ($49/mo) & Org ($199/mo)',
  },
  'official.shattered-box': {
    id: 'official.shattered-box',
    name: 'Shattered Box',
    collection: 'Security & Audit',
    pricing: { individual: 199, team: 199 },
    tierLabels: { individual: 'Org', team: 'Org' },
    defaultScope: 'team',
    supportedScopes: ['team'],
    scopeCheckoutMap: { individual: 'team', team: 'team' },
    accent: '#e65a3c',
    accentSecondary: '#ffd9cf',
    medallionKind: 'shattered',
    summary: 'High-assurance adversarial confinement, strict default-deny egress and filesystem isolation, and deterministic pre-admission policy verification.',
    features: [
      'Adversarial confinement profiles for high-assurance and untrusted repositories',
      'Default-deny egress and filesystem isolation policy verification',
      'Standalone Org subscription ($199/mo) with automatic 20% Darkmatter Pro discount',
    ],
    cutover: 'Evaluates workspace confinement posture and policy boundaries strictly via read-only advisory channels while the host kernel enforces OCI and filesystem limits.',
    provenanceExtra: 'Adversarial confinement verifier · Org tier ($199/mo)',
  },
  'official.all-access': {
    id: 'official.all-access',
    name: 'Official All-Access Pass',
    collection: 'Complete Official Suite',
    pricing: { individual: 49, team: 129 },
    tierLabels: { individual: 'Individual', team: 'Repo Team' },
    defaultScope: 'individual',
    supportedScopes: ['individual', 'team'],
    accent: '#7cc6e8',
    accentSecondary: '#f0be5b',
    medallionKind: 'all-access',
    summary: 'Every Official paid Decapod plugin unlocked under one unified standalone subscription with immediate savings vs a-la-carte.',
    features: [
      'Unlocks all 8 Official paid plugins: Constitution, Memory Pack, Arch Review, Fleet Ops, QA Suite, Formal Verify, Audit Vault, and Shattered Box',
      'Save $115/mo on Individual ($164/mo a-la-carte) or $394/mo on Repo Team ($523/mo a-la-carte)',
      'Stacks cleanly with Darkmatter Pro automatic 20% member discount',
    ],
    cutover: 'Grants entitlement across the entire Official Decapod Plugin catalog while keeping the core open-source kernel slim; enable only the binaries each repository needs.',
    provenanceExtra: 'All 8 Official SHA-256 signed bundles · Unified GitHub entitlement',
  },
});

const INDIVIDUAL_ALA_CARTE_SUM = 19 + 19 + 29 + 29 + 29 + 39; // 164
const TEAM_ALA_CARTE_SUM = 49 + 49 + 79 + 99 + 79 + 119 + 49; // 523

const state = {
  scope: 'individual',
  drawerScopeOverride: null,
  proDiscount: false,
  category: 'all',
  arch: 'darwin-arm64',
  drawerPluginId: null,
  drawerTab: 'checkout',
  lastTrigger: null,
  loadedListings: [],
};

// DOM references
const scopeButtons = [...document.querySelectorAll('#pricingControls [data-scope]')];
const proToggle = document.querySelector('#proDiscountToggle');
const searchInput = document.querySelector('#search');
const filterButtons = [...document.querySelectorAll('#categoryFilters [data-category]')];
const skillCards = [...document.querySelectorAll('#officialPlugins [data-plugin-id]')];
const statusEl = document.querySelector('#status');
const resultsEl = document.querySelector('#results');
const savingsBadgeEl = document.querySelector('#allAccessSavingsBadge');

const mobileNavToggle = document.querySelector('#mobileNavToggle');
const mobileNavDrawer = document.querySelector('#mobileNavDrawer');

const drawerBackdrop = document.querySelector('#drawerBackdrop');
const drawerEl = document.querySelector('#pluginDrawer');
const drawerCloseBtn = document.querySelector('#drawerCloseBtn');
const drawerMedallion = document.querySelector('#drawerMedallion');
const drawerPluginIdEl = document.querySelector('#drawerPluginId');
const drawerPublisherBadgeEl = document.querySelector('#drawerPublisherBadge');
const drawerTitleEl = document.querySelector('#drawerTitle');
const drawerTabs = [...document.querySelectorAll('.drawer-tab[data-tab]')];
const drawerPanels = {
  checkout: document.querySelector('#panelCheckout'),
  provenance: document.querySelector('#panelProvenance'),
  overview: document.querySelector('#panelOverview'),
};
const drawerScopeButtons = [...document.querySelectorAll('#drawerScopeGroup [data-drawer-scope]')];
const drawerProToggle = document.querySelector('#drawerProToggle');
const receiptItemLabelEl = document.querySelector('#receiptItemLabel');
const receiptBasePriceEl = document.querySelector('#receiptBasePrice');
const receiptDiscountLabelEl = document.querySelector('#receiptDiscountLabel');
const receiptDiscountAmountEl = document.querySelector('#receiptDiscountAmount');
const receiptNetTotalEl = document.querySelector('#receiptNetTotal');
const receiptNoteEl = document.querySelector('#receiptNote');
const drawerCheckoutLink = document.querySelector('#drawerCheckoutLink');
const drawerCheckoutCtaLabel = document.querySelector('#drawerCheckoutCtaLabel');
const drawerArchButtons = [...document.querySelectorAll('#drawerArchGroup [data-arch]')];
const drawerArchHintEl = document.querySelector('#drawerArchHint');
const drawerCliCommandEl = document.querySelector('#drawerCliCommand');
const drawerCopyBtn = document.querySelector('#drawerCopyBtn');
const drawerCopyStatusEl = document.querySelector('#drawerCopyStatus');
const drawerProvenanceListEl = document.querySelector('#drawerProvenanceList');
const drawerOverviewLeadEl = document.querySelector('#drawerOverviewLead');
const drawerFeatureListEl = document.querySelector('#drawerFeatureList');
const drawerCutoverCopyEl = document.querySelector('#drawerCutoverCopy');

function createSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    node.setAttribute(key, String(val));
  }
  return node;
}

function buildMedallionSvg(plugin) {
  const svg = createSvg('svg', {
    viewBox: '0 0 64 64',
    class: 'medallion-svg',
    fill: 'none',
    'aria-hidden': 'true',
  });

  const primary = plugin.accent;
  const secondary = plugin.accentSecondary;

  // Outer precision hairline ring shared across all medallions
  svg.append(
    createSvg('circle', {
      cx: 32,
      cy: 32,
      r: 28,
      stroke: primary,
      'stroke-opacity': '0.32',
      'stroke-width': '1.2',
    }),
  );

  switch (plugin.medallionKind) {
    case 'constitution': {
      svg.append(
        createSvg('polygon', {
          points: '32,9 51,20 51,44 32,55 13,44 13,20',
          stroke: primary,
          'stroke-width': '1.8',
          fill: primary,
          'fill-opacity': '0.1',
        }),
        createSvg('polygon', {
          points: '32,17 44,24 44,40 32,47 20,40 20,24',
          stroke: secondary,
          'stroke-width': '1.4',
        }),
        createSvg('line', { x1: 32, y1: 9, x2: 32, y2: 55, stroke: primary, 'stroke-opacity': '0.45', 'stroke-width': '1.1' }),
        createSvg('circle', { cx: 32, cy: 32, r: 4.5, fill: secondary }),
      );
      break;
    }
    case 'memory': {
      svg.append(
        createSvg('ellipse', { cx: 32, cy: 32, rx: 22, ry: 10, transform: 'rotate(-28 32 32)', stroke: primary, 'stroke-width': '1.6' }),
        createSvg('ellipse', { cx: 32, cy: 32, rx: 22, ry: 10, transform: 'rotate(28 32 32)', stroke: secondary, 'stroke-opacity': '0.8', 'stroke-width': '1.4' }),
        createSvg('circle', { cx: 32, cy: 32, r: 5.5, fill: primary }),
        createSvg('circle', { cx: 16, cy: 23, r: 2.8, fill: secondary }),
        createSvg('circle', { cx: 48, cy: 41, r: 2.8, fill: secondary }),
        createSvg('circle', { cx: 48, cy: 23, r: 2.5, fill: primary }),
      );
      break;
    }
    case 'arch': {
      svg.append(
        createSvg('polygon', { points: '32,10 52,21 32,32 12,21', stroke: secondary, 'stroke-width': '1.6', fill: primary, 'fill-opacity': '0.16' }),
        createSvg('polygon', { points: '12,21 32,32 32,53 12,42', stroke: primary, 'stroke-width': '1.6', fill: primary, 'fill-opacity': '0.08' }),
        createSvg('polygon', { points: '52,21 32,32 32,53 52,42', stroke: primary, 'stroke-width': '1.6', fill: secondary, 'fill-opacity': '0.08' }),
        createSvg('circle', { cx: 32, cy: 32, r: 3.2, fill: secondary }),
      );
      break;
    }
    case 'fleet': {
      svg.append(
        createSvg('path', { d: 'M18 44 L32 16 L46 44 Z', stroke: primary, 'stroke-width': '1.6', fill: primary, 'fill-opacity': '0.1' }),
        createSvg('path', { d: 'M14 26 L50 26', stroke: secondary, 'stroke-opacity': '0.55', 'stroke-width': '1.2', 'stroke-dasharray': '3 3' }),
        createSvg('circle', { cx: 32, cy: 16, r: 4, fill: secondary }),
        createSvg('circle', { cx: 18, cy: 44, r: 3.6, fill: primary }),
        createSvg('circle', { cx: 46, cy: 44, r: 3.6, fill: primary }),
        createSvg('circle', { cx: 32, cy: 34, r: 2.8, fill: secondary }),
      );
      break;
    }
    case 'qa': {
      svg.append(
        createSvg('rect', { x: 18, y: 18, width: 28, height: 28, rx: 4, transform: 'rotate(45 32 32)', stroke: primary, 'stroke-width': '1.7', fill: primary, 'fill-opacity': '0.12' }),
        createSvg('path', { d: 'M24 32 L30 38 L41 25', stroke: secondary, 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      );
      break;
    }
    case 'formal': {
      svg.append(
        createSvg('polygon', { points: '32,10 52,32 32,54 12,32', stroke: primary, 'stroke-width': '1.7', fill: primary, 'fill-opacity': '0.1' }),
        createSvg('polygon', { points: '32,18 44,32 32,46 20,32', stroke: secondary, 'stroke-width': '1.4' }),
        createSvg('line', { x1: 12, y1: 32, x2: 52, y2: 32, stroke: primary, 'stroke-opacity': '0.5', 'stroke-width': '1.2' }),
        createSvg('circle', { cx: 32, cy: 32, r: 3.8, fill: secondary }),
      );
      break;
    }
    case 'audit': {
      svg.append(
        createSvg('path', { d: 'M32 10 L49 17 V33 C49 44 41 51 32 55 C23 51 15 44 15 33 V17 Z', stroke: primary, 'stroke-width': '1.8', fill: primary, 'fill-opacity': '0.12' }),
        createSvg('circle', { cx: 32, cy: 31, r: 7, stroke: secondary, 'stroke-width': '1.6' }),
        createSvg('circle', { cx: 32, cy: 31, r: 2.6, fill: secondary }),
      );
      break;
    }
    case 'shattered': {
      svg.append(
        createSvg('rect', { x: 14, y: 14, width: 36, height: 36, rx: 6, stroke: primary, 'stroke-width': '1.8', fill: primary, 'fill-opacity': '0.11' }),
        createSvg('rect', { x: 21, y: 21, width: 22, height: 22, rx: 3, stroke: secondary, 'stroke-width': '1.4' }),
        createSvg('path', { d: 'M14 14 L25 25 M50 14 L39 25 M14 50 L25 39 M50 50 L39 39', stroke: primary, 'stroke-width': '1.3', 'stroke-opacity': '0.75' }),
        createSvg('circle', { cx: 32, cy: 32, r: 3.4, fill: secondary }),
      );
      break;
    }
    default: {
      // Official All-Access Pass star-prism
      svg.append(
        createSvg('polygon', {
          points: '32,8 38,24 55,24 41,34 46,52 32,42 18,52 23,34 9,24 26,24',
          stroke: secondary,
          'stroke-width': '1.6',
          fill: primary,
          'fill-opacity': '0.16',
        }),
        createSvg('circle', { cx: 32, cy: 32, r: 7.5, stroke: primary, 'stroke-width': '1.6' }),
        createSvg('circle', { cx: 32, cy: 32, r: 3.2, fill: secondary }),
      );
      break;
    }
  }
  return svg;
}

function renderAllMedallions() {
  for (const slot of document.querySelectorAll('[data-medallion]')) {
    const id = slot.getAttribute('data-medallion');
    const plugin = id ? OFFICIAL_PLUGINS[id] : null;
    if (plugin) {
      slot.replaceChildren(buildMedallionSvg(plugin));
    }
  }
}

function formatShortUsd(amount) {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? '$' + rounded : '$' + rounded.toFixed(2);
}

function formatExactUsd(amount) {
  return '$' + (Math.round(amount * 100) / 100).toFixed(2);
}

function computePluginPrice(plugin, scope, proDiscount) {
  const effectiveScope = plugin.supportedScopes.includes(scope) ? scope : plugin.defaultScope;
  const base = plugin.pricing[effectiveScope];
  const discount = proDiscount ? Math.round(base * PRO_DISCOUNT_RATE * 100) / 100 : 0;
  const net = Math.round((base - discount) * 100) / 100;
  const tierLabel = plugin.tierLabels[effectiveScope];
  const checkoutScope = plugin.scopeCheckoutMap ? plugin.scopeCheckoutMap[effectiveScope] : effectiveScope;
  return { effectiveScope, checkoutScope, base, discount, net, tierLabel };
}

function buildCheckoutUrl(plugin, scope, proDiscount) {
  const { checkoutScope } = computePluginPrice(plugin, scope, proDiscount);
  const url = new URL(DARKMATTER_CHECKOUT_BASE);
  url.searchParams.set('intent', 'onboard');
  url.searchParams.set('purchase_contract', 'marketplace_plugin');
  url.searchParams.set('plugin_id', plugin.id);
  url.searchParams.set('scope', checkoutScope);
  url.searchParams.set('billing', 'month');
  url.searchParams.set('pro_discount', proDiscount ? '1' : '0');
  url.searchParams.set('source', 'marketplace');
  return url.toString();
}

function formatSecondarySubLabel(plugin, scope, proDiscount) {
  const mult = proDiscount ? 1 - PRO_DISCOUNT_RATE : 1;
  if (plugin.id === 'official.shattered-box') {
    return proDiscount ? 'Org tier · 20% Darkmatter Pro applied' : 'Org tier · Standalone GitHub license';
  }
  if (plugin.id === 'official.audit-vault') {
    return 'Repo Team · ' + formatShortUsd(plugin.pricing.org * mult) + '/mo Org';
  }
  if (scope === 'individual') {
    return 'Individual · ' + formatShortUsd(plugin.pricing.team * mult) + '/mo Repo Team';
  }
  return 'Repo Team · ' + formatShortUsd(plugin.pricing.individual * mult) + '/mo Individual';
}

function syncPricingAcrossPage() {
  for (const btn of scopeButtons) {
    const active = btn.dataset.scope === state.scope;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  if (proToggle) {
    proToggle.setAttribute('aria-checked', String(state.proDiscount));
    proToggle.setAttribute('aria-pressed', String(state.proDiscount));
  }

  for (const plugin of Object.values(OFFICIAL_PLUGINS)) {
    const calc = computePluginPrice(plugin, state.scope, state.proDiscount);
    const shortNet = formatShortUsd(calc.net) + '/mo';
    const shortBase = formatShortUsd(calc.base) + '/mo';
    const subLabel = formatSecondarySubLabel(plugin, state.scope, state.proDiscount);

    for (const node of document.querySelectorAll('[data-price-display="' + plugin.id + '"]')) {
      node.textContent = shortNet;
    }
    for (const node of document.querySelectorAll('[data-price-strike="' + plugin.id + '"]')) {
      node.hidden = !state.proDiscount;
      node.textContent = state.proDiscount ? shortBase : '';
    }
    for (const node of document.querySelectorAll('[data-price-sub="' + plugin.id + '"]')) {
      node.textContent = subLabel;
    }
    for (const btn of document.querySelectorAll('[data-buy-cta="' + plugin.id + '"]')) {
      btn.textContent = 'Buy ' + shortNet + ' →';
    }
  }

  if (savingsBadgeEl) {
    const mult = state.proDiscount ? 1 - PRO_DISCOUNT_RATE : 1;
    const alaCarte = (state.scope === 'individual' ? INDIVIDUAL_ALA_CARTE_SUM : TEAM_ALA_CARTE_SUM) * mult;
    const bundle = OFFICIAL_PLUGINS['official.all-access'].pricing[state.scope] * mult;
    const saved = Math.round((alaCarte - bundle) * 100) / 100;
    const pct = Math.round(((alaCarte - bundle) / alaCarte) * 100);
    savingsBadgeEl.textContent = 'Save ' + formatShortUsd(saved) + '/mo (' + pct + '% off a-la-carte)';
  }

  updateStatusLine();
  if (state.drawerPluginId) {
    renderDrawerContent();
  }
}

function updateStatusLine() {
  if (!statusEl) return;
  const visibleCount = skillCards.filter(card => !card.hidden).length;
  const scopeText = state.scope === 'individual' ? 'Individual' : 'Repo Team';
  const proText = state.proDiscount ? ' · Darkmatter Pro -20% applied' : ' · Standalone GitHub checkout';
  const label = COLLECTION_LABELS[state.category] || COLLECTION_LABELS.all;
  if (!visibleCount) {
    statusEl.textContent = 'No paid Official plugins match that query. Press Escape or clear your search to see all 9 offerings.';
  } else {
    statusEl.textContent = 'Showing ' + visibleCount + ' of ' + skillCards.length + ' ' + label + ' · ' + scopeText + ' pricing' + proText + '.';
  }
}

function filterGallery() {
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  for (const card of skillCards) {
    const categories = (card.dataset.categories || '').split(/\s+/).filter(Boolean);
    const haystack = (card.dataset.search || card.textContent || '').toLowerCase();
    const categoryMatch = state.category === 'all' || categories.includes(state.category);
    const queryMatch = !query || haystack.includes(query);
    card.hidden = !(categoryMatch && queryMatch);
  }
  updateStatusLine();
  renderCommunityCatalog(state.loadedListings);
}

function setActiveCollection(category) {
  state.category = Object.hasOwn(COLLECTION_LABELS, category) ? category : 'all';
  for (const btn of filterButtons) {
    const active = btn.dataset.category === state.category;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  filterGallery();
}

function setDrawerTab(tabName) {
  state.drawerTab = Object.hasOwn(drawerPanels, tabName) ? tabName : 'checkout';
  for (const tabBtn of drawerTabs) {
    const active = tabBtn.dataset.tab === state.drawerTab;
    tabBtn.classList.toggle('is-active', active);
    tabBtn.setAttribute('aria-selected', String(active));
  }
  for (const [key, panel] of Object.entries(drawerPanels)) {
    if (panel) panel.hidden = key !== state.drawerTab;
  }
}

function appendProvenanceRow(container, term, value) {
  const row = document.createElement('div');
  row.className = 'provenance-row';
  const dt = document.createElement('dt');
  dt.textContent = term;
  const dd = document.createElement('dd');
  dd.textContent = value;
  row.append(dt, dd);
  container.append(row);
}

function renderDrawerContent() {
  const plugin = state.drawerPluginId ? OFFICIAL_PLUGINS[state.drawerPluginId] : null;
  if (!plugin) return;

  const requestedScope = state.drawerScopeOverride && plugin.supportedScopes.includes(state.drawerScopeOverride)
    ? state.drawerScopeOverride
    : state.scope;
  const calc = computePluginPrice(plugin, requestedScope, state.proDiscount);

  if (drawerMedallion) drawerMedallion.replaceChildren(buildMedallionSvg(plugin));
  if (drawerPluginIdEl) drawerPluginIdEl.textContent = plugin.id;
  if (drawerPublisherBadgeEl) drawerPublisherBadgeEl.textContent = 'Decapod Labs · Official';
  if (drawerTitleEl) drawerTitleEl.textContent = plugin.name;

  // Scope buttons inside drawer reflect this plugin's exact supported tiers
  const scopes = plugin.supportedScopes;
  drawerScopeButtons.forEach((btn, idx) => {
    const scopeKey = scopes[idx];
    if (!scopeKey) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.dataset.drawerScope = scopeKey;
    btn.textContent = plugin.tierLabels[scopeKey];
    const active = scopeKey === calc.effectiveScope;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (drawerProToggle) {
    drawerProToggle.setAttribute('aria-checked', String(state.proDiscount));
    drawerProToggle.setAttribute('aria-pressed', String(state.proDiscount));
  }

  if (receiptItemLabelEl) receiptItemLabelEl.textContent = plugin.name + ' · ' + calc.tierLabel;
  if (receiptBasePriceEl) receiptBasePriceEl.textContent = formatExactUsd(calc.base) + '/mo';
  if (receiptDiscountLabelEl) {
    receiptDiscountLabelEl.textContent = state.proDiscount
      ? 'Darkmatter Pro member discount (-20%)'
      : 'Darkmatter Pro member perk (-20% available)';
  }
  if (receiptDiscountAmountEl) {
    receiptDiscountAmountEl.textContent = state.proDiscount
      ? '-' + formatExactUsd(calc.discount) + '/mo'
      : '$0.00/mo';
  }
  if (receiptNetTotalEl) receiptNetTotalEl.textContent = formatExactUsd(calc.net) + '/mo';
  if (receiptNoteEl) {
    receiptNoteEl.textContent = state.proDiscount
      ? 'Darkmatter Pro 20% discount pre-applied. Verified automatically after GitHub sign-in at Stripe Checkout.'
      : 'Standalone subscription with any GitHub account. Zero Darkmatter Pro requirement. Final USD total and tax confirmed at Stripe Checkout.';
  }

  const checkoutUrl = buildCheckoutUrl(plugin, requestedScope, state.proDiscount);
  if (drawerCheckoutLink) drawerCheckoutLink.href = checkoutUrl;
  if (drawerCheckoutCtaLabel) {
    drawerCheckoutCtaLabel.textContent = 'Continue with GitHub to Checkout (' + formatShortUsd(calc.net) + '/mo) →';
  }

  for (const archBtn of drawerArchButtons) {
    const active = archBtn.dataset.arch === state.arch;
    archBtn.classList.toggle('is-active', active);
    archBtn.setAttribute('aria-pressed', String(active));
  }
  if (drawerArchHintEl) drawerArchHintEl.textContent = ARCH_DESCRIPTIONS[state.arch] || ARCH_DESCRIPTIONS['darwin-arm64'];
  if (drawerCliCommandEl) {
    drawerCliCommandEl.textContent = 'decapod marketplace sync && decapod ext verify ' + plugin.id;
  }
  if (drawerCopyStatusEl) drawerCopyStatusEl.textContent = '';

  // Provenance Ledger (OpenSea-grade cryptographic attributes)
  if (drawerProvenanceListEl) {
    const frag = document.createDocumentFragment();
    appendProvenanceRow(frag, 'Plugin Identifier', plugin.id);
    appendProvenanceRow(frag, 'Verified Publisher', 'Decapod Labs (GitHub Owner ID 260842993 · Official)');
    appendProvenanceRow(frag, 'Standalone Licensing', 'Any GitHub account · Optional Darkmatter Pro 20% automatic discount');
    appendProvenanceRow(frag, 'Supported Targets', 'darwin-arm64, linux-x86_64, linux-aarch64 (selected: ' + state.arch + ')');
    appendProvenanceRow(frag, 'Verification Gate', 'Owner-reviewed exact SHA-256 binary digest pinned before platform signing');
    appendProvenanceRow(frag, 'RPC Interface', 'decapod.plugin.rpc.v1 (read-only 4-method stdio JSON-RPC / wasm32-wasip2: capabilities, observe_graph, observe_delta, health)');
    appendProvenanceRow(frag, 'Kernel Authority', 'grants_readiness: false (advisory observations only; cannot override decapod validate)');
    appendProvenanceRow(frag, 'Egress & Secrets', 'Default-deny outbound egress; zero ambient host secrets; SSRF/IMDS fail closed');
    appendProvenanceRow(frag, 'Offline Receipts', 'Local execution receipts remain independently verifiable offline after removal');
    appendProvenanceRow(frag, 'Surface Specifications', plugin.provenanceExtra);
    drawerProvenanceListEl.replaceChildren(frag);
  }

  // Overview & Kernel Cutover
  if (drawerOverviewLeadEl) drawerOverviewLeadEl.textContent = plugin.summary;
  if (drawerFeatureListEl) {
    const listFrag = document.createDocumentFragment();
    for (const item of plugin.features) {
      const li = document.createElement('li');
      li.textContent = item;
      listFrag.append(li);
    }
    drawerFeatureListEl.replaceChildren(listFrag);
  }
  if (drawerCutoverCopyEl) drawerCutoverCopyEl.textContent = plugin.cutover;
}

function openDrawer(pluginId, tab = 'checkout', triggerEl = null) {
  if (!Object.hasOwn(OFFICIAL_PLUGINS, pluginId) || !drawerEl || !drawerBackdrop) return;
  state.drawerPluginId = pluginId;
  state.drawerScopeOverride = null;
  state.lastTrigger = triggerEl;
  setDrawerTab(tab);
  renderDrawerContent();
  drawerBackdrop.hidden = false;
  drawerEl.hidden = false;
  document.body.classList.add('drawer-open');
  drawerEl.focus({ preventScroll: true });
}

function closeDrawer() {
  if (!drawerEl || !drawerBackdrop || drawerEl.hidden) return;
  drawerBackdrop.hidden = true;
  drawerEl.hidden = true;
  document.body.classList.remove('drawer-open');
  state.drawerPluginId = null;
  if (state.lastTrigger && typeof state.lastTrigger.focus === 'function') {
    state.lastTrigger.focus({ preventScroll: true });
  }
  state.lastTrigger = null;
}

function makeTextEl(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function renderCommunityCatalog(listings) {
  if (!resultsEl) return;
  if (!listings.length) {
    resultsEl.replaceChildren();
    return;
  }
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const matches = listings.filter(item =>
    !query || [item.task, item.id, item.name, item.publisher, item.summary, item.source, ...item.targets,
      item.official ? 'Decapod Labs Official' : 'Independent']
      .some(value => value.toLowerCase().includes(query)),
  );
  const fragment = document.createDocumentFragment();
  for (const item of matches) {
    const link = document.createElement('a');
    link.href = item.path;
    const publisher = item.official ? 'Decapod Labs · Official' : '@' + item.publisher + ' · Independent';
    link.append(
      makeTextEl('h3', item.name),
      makeTextEl('p', item.summary),
      makeTextEl('small', [publisher, item.version, item.source + ' source', item.availability].join(' · ')),
      makeTextEl('p', 'Task · ' + item.task),
      makeTextEl('p', 'Decapod ' + item.decapod + ' · ' + item.targets.join(', ')),
      makeTextEl('p', 'Permissions · ' + item.permissions),
      makeTextEl('p', 'Data use · ' + item.data_use),
      makeTextEl('p', 'Support · ' + item.support),
    );
    fragment.append(link);
  }
  resultsEl.replaceChildren(fragment);
}

// Event bindings
for (const btn of scopeButtons) {
  btn.addEventListener('click', () => {
    state.scope = btn.dataset.scope === 'team' ? 'team' : 'individual';
    state.drawerScopeOverride = null;
    syncPricingAcrossPage();
  });
}

if (proToggle) {
  proToggle.addEventListener('click', () => {
    state.proDiscount = !state.proDiscount;
    syncPricingAcrossPage();
  });
}

for (const btn of drawerScopeButtons) {
  btn.addEventListener('click', () => {
    const chosen = btn.dataset.drawerScope;
    if (chosen === 'individual' || chosen === 'team') {
      state.scope = chosen;
      state.drawerScopeOverride = chosen;
      syncPricingAcrossPage();
    } else if (chosen === 'org') {
      state.drawerScopeOverride = 'org';
      renderDrawerContent();
    }
  });
}

if (drawerProToggle) {
  drawerProToggle.addEventListener('click', () => {
    state.proDiscount = !state.proDiscount;
    syncPricingAcrossPage();
  });
}

for (const btn of filterButtons) {
  btn.addEventListener('click', () => setActiveCollection(btn.dataset.category || 'all'));
}

if (searchInput) {
  searchInput.addEventListener('input', () => filterGallery());
}

for (const trigger of document.querySelectorAll('[data-open-drawer]')) {
  trigger.addEventListener('click', () => {
    const id = trigger.getAttribute('data-open-drawer');
    const tab = trigger.getAttribute('data-drawer-tab') || 'checkout';
    if (id) openDrawer(id, tab, trigger);
  });
}

for (const tabBtn of drawerTabs) {
  tabBtn.addEventListener('click', () => setDrawerTab(tabBtn.dataset.tab || 'checkout'));
}

for (const archBtn of drawerArchButtons) {
  archBtn.addEventListener('click', () => {
    const nextArch = archBtn.dataset.arch;
    if (nextArch && Object.hasOwn(ARCH_DESCRIPTIONS, nextArch)) {
      state.arch = nextArch;
      renderDrawerContent();
    }
  });
}

if (drawerCopyBtn && drawerCliCommandEl) {
  drawerCopyBtn.addEventListener('click', async () => {
    const cmd = drawerCliCommandEl.textContent || '';
    try {
      await navigator.clipboard.writeText(cmd);
      drawerCopyBtn.textContent = 'Copied';
      if (drawerCopyStatusEl) {
        drawerCopyStatusEl.textContent = 'Copied command for ' + state.arch + '.';
      }
      window.setTimeout(() => {
        if (drawerCopyBtn) drawerCopyBtn.textContent = 'Copy';
      }, 1800);
    } catch {
      if (drawerCopyStatusEl) {
        drawerCopyStatusEl.textContent = 'Select and copy the command above manually.';
      }
    }
  });
}

if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

if (mobileNavToggle && mobileNavDrawer) {
  mobileNavToggle.addEventListener('click', () => {
    const expanded = mobileNavToggle.getAttribute('aria-expanded') === 'true';
    mobileNavToggle.setAttribute('aria-expanded', String(!expanded));
    mobileNavDrawer.hidden = expanded;
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (drawerEl && !drawerEl.hidden) {
      event.preventDefault();
      closeDrawer();
      return;
    }
    if (document.activeElement === searchInput && searchInput) {
      searchInput.value = '';
      filterGallery();
      searchInput.blur();
    }
    return;
  }

  if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && searchInput) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  }
});

async function init() {
  renderAllMedallions();
  syncPricingAcrossPage();
  filterGallery();
  try {
    const response = await fetch('/marketplace/catalog.json', {
      credentials: 'omit',
      mode: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      throw new Error('catalog_unavailable');
    }
    state.loadedListings = readCatalog(await response.text());
    renderCommunityCatalog(state.loadedListings);
  } catch (error) {
    state.loadedListings = [];
    if (resultsEl) resultsEl.replaceChildren();
    if (error && error.message === 'invalid_public_catalog' && statusEl) {
      statusEl.textContent = 'Published third-party release snapshot is invalid. Official paid skills remain verified above.';
    }
  }
}

init();
