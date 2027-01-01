import { pluginGuide } from './workflows.mjs';
import {
  AVAILABILITY_METADATA,
  describeListingActionability,
  filterEligibleCatalogListings,
  partitionVerifiedListings,
  readCatalog,
  resolveReleaseAvailability,
} from './catalog.mjs';

export const API_ORIGIN = 'https://api.decapodlabs.ai';
export const SITE_ORIGIN = 'https://decapodlabs.ai';
export const ONBOARDING_PREFIX = '/functions/v1/decapod-onboarding';
export const STOREFRONT_STATE_PATH = '/v1/marketplace/storefront/state';
export const STOREFRONT_CHECKOUT_PATH = '/v1/marketplace/storefront/checkout';

const PKCE_HASH_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const PKCE_FLOW_STORAGE_KEY = 'decapod.marketplace.pkce_flow.v1';
const PKCE_SESSION_STORAGE_KEY = 'decapod.marketplace.pkce_session.v1';
const PKCE_FLOW_TTL_SEC = 900;

export const AUTH_ENDPOINTS = Object.freeze({
  onboardingConfig: API_ORIGIN + ONBOARDING_PREFIX + '/config?include_auth_providers=true',
  githubAuthStart: API_ORIGIN + '/auth',
  pkceTokenExchange: API_ORIGIN + '/auth/v1/token?grant_type=pkce',
  authUser: API_ORIGIN + '/auth/v1/user',
  pkceLogout: API_ORIGIN + '/auth/v1/logout',
  accountStatus: API_ORIGIN + ONBOARDING_PREFIX + '/account-status',
  marketplacePlatform: API_ORIGIN + ONBOARDING_PREFIX + '/marketplace-platform',
  sessionExchange: API_ORIGIN + '/api/auth/session/exchange',
  sessionRefresh: API_ORIGIN + '/api/auth/session/refresh',
  sessionRevoke: API_ORIGIN + '/api/auth/session/revoke',
  storefrontState: API_ORIGIN + STOREFRONT_STATE_PATH,
  storefrontCheckout: API_ORIGIN + STOREFRONT_CHECKOUT_PATH,
});

export const ALWAYS_FREE_PLUGIN_IDS = Object.freeze([
  'official.constitution',
  'official.handoff',
]);

export function isAlwaysFreePlugin(pluginId) {
  return typeof pluginId === 'string' && ALWAYS_FREE_PLUGIN_IDS.includes(pluginId.trim());
}

const TRUSTED_CHECKOUT_HOSTS = Object.freeze([
  'checkout.stripe.com',
  'invoice.stripe.com',
  'billing.stripe.com',
  'pay.stripe.com',
  'api.decapodlabs.ai',
]);

const CATEGORY_LABELS = Object.freeze({
  all: 'All plugins',
  governance: 'Governance',
  security: 'Security',
  'scale-memory': 'Scale & Memory',
});

const OFFICIAL_PLUGIN_CATALOG = Object.freeze({
  'official.constitution': Object.freeze({
    id: 'official.constitution',
    name: 'Constitution Pack',
    icon: '#icon-constitution',
    stage: '#stage-constitution',
    accent: 'ember',
    hudPills: ['241 NODES', 'INCLUDED FREE', '0 DRIFT'],
    categoryLabel: 'Included Free · Governance',
    access: 'free-github',
    accessLabel: 'Included Free with Decapod',
    pricing: 'free',
    summary: 'Ship every coding agent with the full 241-node doctrine corpus, security playbooks, and zero-drift rule packs. Base Constitution is strictly free and never sold.',
    highlights: [
      'Full 241-node doctrine corpus packaged as a signed, offline-ready free extension',
      'Architecture, security, and delivery playbooks resolved cleanly via decapod marketplace',
      'Composable rule packs keep multi-agent workspaces aligned without manual prompts',
    ],
    chips: ['Included free', 'decapod.plugin.rpc.v1', '241 doctrine nodes', 'Read-only confinement', 'grants_readiness: false'],
  }),
  'official.shattered-box': Object.freeze({
    id: 'official.shattered-box',
    name: 'Shattered Box',
    icon: '#icon-shattered-box',
    stage: '#stage-shattered-box',
    accent: 'ember',
    hudPills: ['KMS KEY ROTATION', 'SPLIT QUORUM', 'FINGERPRINT ATTESTED'],
    categoryLabel: 'Security · KMS Signing',
    access: 'darkmatter-pro',
    accessLabel: 'Requires ABAXI Studio Pro',
    pricing: 'paid',
    summary: 'Rotating KMS signing keys and split-authority threshold attestation for cryptographic fingerprint checksums, verifiable offline against pinned role keys with zero single-key compromise.',
    highlights: [
      'Automated KMS key-epoch rotation with zero-downtime verification continuity',
      'Split-authority threshold quorum signing eliminating single-key compromise',
      'Offline-verifiable SHA-256 fingerprint checksums anchored to pinned role keys',
    ],
    chips: ['Rotating KMS keys', 'Threshold quorum', 'Fingerprint checksums', 'grants_readiness: false'],
  }),
  'official.oh-my-sandbox': Object.freeze({
    id: 'official.oh-my-sandbox',
    name: 'oh-my-sandbox',
    icon: '#icon-oh-my-sandbox',
    stage: '#stage-oh-my-sandbox',
    accent: 'neutrino',
    hudPills: ['DENY EGRESS', 'ISOLATED RUNNER', 'ZERO SECRET LEAK'],
    categoryLabel: 'Security · Sandbox Runner',
    access: 'free-github',
    accessLabel: 'Works with Free GitHub Account',
    pricing: 'paid',
    summary: 'Isolated adversarial sandbox runner with default-deny egress, strict filesystem boundaries, and disposable execution chambers for untrusted agent runs.',
    highlights: [
      'Disposable execution chambers with default-deny outbound network egress',
      'Strict filesystem boundaries isolating host credentials from untrusted tasks',
      'Cryptographic execution receipts anchored cleanly to repository proof trails',
    ],
    chips: ['Default-deny egress', 'Filesystem isolation', 'Disposable chambers', 'grants_readiness: false'],
  }),
  'official.memory-pack': Object.freeze({
    id: 'official.memory-pack',
    name: 'Memory Pack',
    icon: '#icon-memory-pack',
    stage: '#stage-memory-pack',
    accent: 'neutrino',
    hudPills: ['CROSS-REPO MEMORIA', 'SEMANTIC RECALL', 'COMMIT-BOUND'],
    categoryLabel: 'Scale & Memory',
    access: 'darkmatter-pro',
    accessLabel: 'Requires ABAXI Studio Pro',
    pricing: 'paid',
    summary: 'Compound institutional recall across repositories with extended shared Memoria indexing and citation-backed retrieval.',
    highlights: [
      'Cross-repository semantic recall built on top of shared Memoria',
      'Structured long-horizon retrieval that survives session and branch boundaries',
      'Citation-backed memory lookups preserving provenance across agent fleets',
    ],
    chips: ['Shared Memoria', 'Multi-repo recall', 'Read-only RPC', 'grants_readiness: false'],
  }),
  'official.arch-review': Object.freeze({
    id: 'official.arch-review',
    name: 'Arch Review',
    icon: '#icon-arch-review',
    stage: '#stage-arch-review',
    accent: 'ivory',
    hudPills: ['BOUNDARY AUDIT', 'DRIFT CAUGHT', 'DIFF FIXES'],
    categoryLabel: 'Governance · Boundaries',
    access: 'free-github',
    accessLabel: 'Works with Free GitHub Account',
    pricing: 'paid',
    summary: 'Catch structural interface drift before merge with automated boundary audits, dependency checks, and concrete diff fixes.',
    highlights: [
      'Automated boundary and coupling drift detection before pull request merge',
      'Interface contract verification mapped directly to living architectural specs',
      'Actionable remediation guidance with zero silent code mutation',
    ],
    chips: ['observe_graph', 'observe_delta', 'Boundary audit', 'grants_readiness: false'],
  }),
  'official.fleet-ops': Object.freeze({
    id: 'official.fleet-ops',
    name: 'Fleet Ops',
    icon: '#icon-fleet-ops',
    stage: '#stage-fleet-ops',
    accent: 'neutrino',
    hudPills: ['SWARM LEASES', 'REPLAY TELEMETRY', 'COHERENT'],
    categoryLabel: 'Scale & Memory · Coordination',
    access: 'darkmatter-pro',
    accessLabel: 'Requires ABAXI Studio Pro',
    pricing: 'paid',
    summary: 'Coordinate multi-agent swarms cleanly with distributed task leases, collision avoidance, and deterministic replay telemetry.',
    highlights: [
      'Distributed lease coordination across concurrent agent worktrees',
      'Fleet health and replay telemetry surfaced without bypassing kernel gates',
      'Prevents multi-agent merge collisions across high-velocity repository fleets',
    ],
    chips: ['Swarm coordination', 'Distributed leases', 'health RPC', 'grants_readiness: false'],
  }),
  'official.audit-vault': Object.freeze({
    id: 'official.audit-vault',
    name: 'Audit Vault',
    icon: '#icon-audit-vault',
    stage: '#stage-audit-vault',
    accent: 'ember',
    hudPills: ['OFFLINE PROOF', 'SHA-256 SEALED', 'LEDGER'],
    categoryLabel: 'Security · Compliance',
    access: 'darkmatter-pro',
    accessLabel: 'Requires ABAXI Studio Pro',
    pricing: 'paid',
    summary: 'Seal tamper-evident compliance proof bundles, cryptographic export ledgers, and deterministic audit trails bound to every commit.',
    highlights: [
      'Tamper-evident proof bundles and deterministic cryptographic export ledgers',
      'Commit-bound compliance artifacts ready for external security review',
      'Read-only ledger synthesis that never modifies repository history',
    ],
    chips: ['Proof ledgers', 'Commit-bound exports', 'Default-deny egress', 'grants_readiness: false'],
  }),
  'official.handoff': Object.freeze({
    id: 'official.handoff',
    name: 'Handoff & Continuity',
    icon: '#icon-handoff',
    stage: '#stage-constitution',
    accent: 'neutrino',
    hudPills: ['FREE STARTER', 'READ-ONLY', 'OUTSIDE PAID GRID'],
    categoryLabel: 'Included Free Starter · Governance',
    access: 'free-github',
    accessLabel: 'Works with Free GitHub Account',
    pricing: 'free',
    summary: 'Summarizes supplied evidence into structured cross-session handoff notes without modifying workspace state. The starter is free with GitHub.',
    highlights: [
      'Summarizes supplied evidence into crisp cross-session handoff notes',
      'Read-only confinement: never modifies workspace files, branches, or git state',
      'Included free first-party starter kept outside the paid plugin grid',
    ],
    chips: ['Included free starter', 'Read-only evidence', 'Offline proof', 'grants_readiness: false'],
  }),
  'official.all-access': Object.freeze({
    id: 'official.all-access',
    name: 'Official All-Access',
    icon: '#icon-constitution',
    stage: '#stage-constitution',
    accent: 'ember',
    hudPills: ['ALL OFFICIAL PLUGINS', '20% OFF PRO', 'DECAPOD MARKETPLACE'],
    categoryLabel: 'Complete Official Suite',
    access: 'free-github',
    accessLabel: 'Works with Free GitHub Account',
    pricing: 'paid',
    summary: 'Unlock every paid Official Decapod Plugin under one subscription with signed releases available through Decapod and 20% ABAXI Studio Pro savings.',
    highlights: [
      'Covers every Official Decapod Plugin under one unified GitHub entitlement',
      'Restore each eligible plugin on another device with Decapod',
      'ABAXI Studio Pro subscribers receive automatic 20% off monthly billing',
    ],
    chips: ['All Official plugins', 'decapod marketplace', '20% off with Pro', 'grants_readiness: false'],
  }),
});

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

function encodeBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function randomPkceSecret() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return encodeBase64Url(bytes);
}

export async function sha256Base64Url(value) {
  const encoded = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return encodeBase64Url(new Uint8Array(digest));
}

function safeSessionGet(key) {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > 16384) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function safeSessionSet(key, value) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore restricted sessionStorage contexts.
  }
}

function safeSessionRemove(key) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(key);
  } catch {
    // Ignore restricted sessionStorage contexts.
  }
}

function resolveCanonicalReturnBase(returnTo = '/marketplace/') {
  if (typeof returnTo === 'string') {
    if (returnTo.startsWith('/marketplace')) {
      try {
        const u = new URL(returnTo, SITE_ORIGIN);
        if (u.origin === SITE_ORIGIN && u.pathname.startsWith('/marketplace')) {
          return u;
        }
      } catch {
        // Fall back to canonical marketplace URL.
      }
    } else if (returnTo.startsWith(SITE_ORIGIN + '/marketplace')) {
      try {
        const u = new URL(returnTo);
        if (u.origin === SITE_ORIGIN && u.pathname.startsWith('/marketplace') && !u.username && !u.password && !u.hash) {
          return u;
        }
      } catch {
        // Fall back to canonical marketplace URL.
      }
    }
  }
  return new URL('/marketplace/', SITE_ORIGIN);
}

/**
 * @param {string} [pluginId]
 * @param {string} [returnTo]
 * @param {{ nonce?: string, codeChallenge?: string } | null} [pkce]
 */
export function buildGithubStartUrl(pluginId = '', returnTo = '/marketplace/', pkce = null) {
  const returnUrl = resolveCanonicalReturnBase(returnTo);
  if (pkce && typeof pkce.nonce === 'string' && PKCE_HASH_PATTERN.test(pkce.nonce)) {
    returnUrl.searchParams.set('login_nonce', pkce.nonce);
  }
  const cleanId = typeof pluginId === 'string' ? pluginId.trim() : '';
  if (cleanId && Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, cleanId) && !isAlwaysFreePlugin(cleanId)) {
    returnUrl.searchParams.set('buy', cleanId);
  }
  const params = new URLSearchParams();
  params.set('provider', 'github');
  params.set('return_to', returnUrl.href);
  if (pkce && typeof pkce.codeChallenge === 'string' && PKCE_HASH_PATTERN.test(pkce.codeChallenge)) {
    params.set('code_challenge', pkce.codeChallenge);
    params.set('code_challenge_method', 's256');
  }
  return AUTH_ENDPOINTS.githubAuthStart + '?' + params.toString();
}

export function extractAuthBootstrapParams(search = '', hash = '') {
  const queryParams = new URLSearchParams(typeof search === 'string' ? search : '');
  const rawHash = typeof hash === 'string' && hash.startsWith('#') ? hash.slice(1) : (typeof hash === 'string' ? hash : '');
  const hashParams = new URLSearchParams(rawHash);

  const hashAuthCode = (hashParams.get('auth_code') || '').trim();
  const queryAuthCode = (queryParams.get('auth_code') || '').trim();
  const queryPkceCode = (queryParams.get('code') || '').trim();
  const authCode = hashAuthCode || queryAuthCode || queryPkceCode;
  const codeSource = hashAuthCode
    ? 'fragment_auth_code'
    : (queryAuthCode ? 'query_auth_code' : (queryPkceCode ? 'query_code' : ''));

  const rawNonce = (queryParams.get('login_nonce') || '').trim();
  const loginNonce = PKCE_HASH_PATTERN.test(rawNonce) ? rawNonce : '';
  const oauthError = (queryParams.get('error') || hashParams.get('error') || '').trim();
  const buyRaw = (queryParams.get('buy') || '').trim();
  // Only an individual offer can be reviewed in this storefront.
  const scopes = queryParams.getAll('scope');
  const rejectedBuy = queryParams.has('buy') && (
    queryParams.getAll('buy').length !== 1 ||
    (scopes.length !== 0 && (scopes.length !== 1 || scopes[0] !== 'individual')) ||
    !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(buyRaw)
  );
  const buyPluginId = rejectedBuy ? '' : buyRaw;
  const pluginHash = (!rawHash.includes('=') && Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, rawHash)) ? rawHash : '';

  return Object.freeze({
    auth_code: authCode,
    code_source: codeSource,
    login_nonce: loginNonce,
    oauth_error: oauthError,
    buy_plugin_id: buyPluginId,
    rejected_buy: rejectedBuy,
    plugin_hash: pluginHash,
    had_auth_fragment: Boolean(hashAuthCode || hashParams.has('error') || hashParams.has('access_token')),
    had_auth_query: Boolean(queryAuthCode || queryPkceCode || queryParams.has('login_nonce') || queryParams.has('error')),
  });
}

export function extractGitHubLoginFromUser(user) {
  if (!user || typeof user !== 'object') return '';
  if (user.user_metadata && typeof user.user_metadata.user_name === 'string' && user.user_metadata.user_name.trim()) {
    return user.user_metadata.user_name.trim().replace(/^@/, '');
  }
  if (user.user_metadata && typeof user.user_metadata.preferred_username === 'string' && user.user_metadata.preferred_username.trim()) {
    return user.user_metadata.preferred_username.trim().replace(/^@/, '');
  }
  if (Array.isArray(user.identities)) {
    for (const ident of user.identities) {
      if (ident && ident.provider === 'github' && ident.identity_data && typeof ident.identity_data === 'object') {
        const candidate = ident.identity_data.user_name || ident.identity_data.preferred_username || '';
        if (typeof candidate === 'string' && candidate.trim()) {
          return candidate.trim().replace(/^@/, '');
        }
      }
    }
  }
  return '';
}

function detectDarkmatterProActive(accountStatus) {
  if (!accountStatus || typeof accountStatus !== 'object') return false;
  if (accountStatus.darkmatter_pro_active === true || accountStatus.pro_active === true) return true;
  const tier = typeof accountStatus.commercial_tier === 'string'
    ? accountStatus.commercial_tier.toLowerCase()
    : (typeof accountStatus.plan === 'string' ? accountStatus.plan.toLowerCase() : '');
  if (tier === 'pro' || tier === 'darkmatter_pro' || tier === 'enterprise') return true;
  if (accountStatus.subscription_status === 'active' || accountStatus.backend_authorized === true) return true;
  if (accountStatus.billing && typeof accountStatus.billing === 'object' && accountStatus.billing.active === true) return true;
  if (Array.isArray(accountStatus.organizations)) {
    for (const org of accountStatus.organizations) {
      if (!org || typeof org !== 'object') continue;
      if (org.subscription_status === 'active' || org.billing_active === true || org.plan_active === true || org.darkmatter_pro_active === true) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Normalizes live responses from /auth/v1/user + /functions/v1/decapod-onboarding/account-status
 * + /functions/v1/decapod-onboarding/marketplace-platform into the canonical storefront state.
 * @param {{ user?: any, accountStatus?: any, library?: any, catalog?: any }} [parts]
 */
export function normalizeEdgeMarketplaceState(parts = {}) {
  const { user = null, accountStatus = null, library = null, catalog = null } = parts || {};
  const githubLogin = extractGitHubLoginFromUser(user);
  const authenticated = Boolean(githubLogin);
  const darkmatterProActive = authenticated && detectDarkmatterProActive(accountStatus);

  const purchasedEntries = [];
  if (authenticated && library && typeof library === 'object') {
    const lists = [
      library.purchased_entries,
      library.entitlements,
      library.purchased,
      library.items,
      library.plugins,
      library.entries,
    ];
    for (const list of lists) {
      if (!Array.isArray(list)) continue;
      for (const entry of list) {
        purchasedEntries.push(entry);
      }
    }
  }

  let offersSource = null;
  if (catalog && typeof catalog === 'object') {
    offersSource = catalog.offers || catalog.listings || catalog.plugins || catalog.items || null;
  }

  return normalizeStorefrontState({
    authenticated,
    github_login: githubLogin,
    darkmatter_pro_active: darkmatterProActive,
    pro_discount_pct: darkmatterProActive ? 20 : 0,
    purchased: purchasedEntries,
    release_states: catalog?.release_states,
    offers: offersSource,
    stripe_mode: catalog && typeof catalog.stripe_mode === 'string' ? catalog.stripe_mode : 'test',
    live_sale_approved: Boolean(catalog && catalog.live_sale_approved === true),
  });
}

function formatUsdCents(cents) {
  if (!Number.isInteger(cents) || cents < 0) return null;
  if (cents === 0) return '$0/mo';
  const whole = cents % 100 === 0;
  return '$' + (whole ? String(cents / 100) : (cents / 100).toFixed(2)) + '/mo';
}

function normalizeReleaseState(raw) {
  if (raw === 'available' || raw === 'held' || raw === 'permanently_revoked' || raw === 'unpublished' || raw === 'withdrawn' || raw === 'unavailable' || raw === 'pending') {
    return raw;
  }
  return 'unpublished';
}

export function sanitizeCheckoutUrl(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 4096 || /[\s\u0000-\u001f\u007f]/.test(raw)) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (TRUSTED_CHECKOUT_HOSTS.includes(host)) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeOfferRecord(raw, proActive = false) {
  if (!raw || typeof raw !== 'object') return null;
  const pluginId = typeof raw.plugin_id === 'string' ? raw.plugin_id.trim() : '';
  const alwaysFree = isAlwaysFreePlugin(pluginId);
  const listMonthlyCents = alwaysFree
    ? 0
    : (Number.isInteger(raw.list_monthly_cents)
      ? raw.list_monthly_cents
      : (Number.isInteger(raw.monthly_price_cents)
        ? raw.monthly_price_cents
        : (Number.isInteger(raw.monthly_cents) ? raw.monthly_cents : null)));
  const netMonthlyCents = alwaysFree
    ? 0
    : (Number.isInteger(raw.net_monthly_cents)
      ? raw.net_monthly_cents
      : (proActive && Number.isInteger(raw.pro_discounted_cents)
        ? raw.pro_discounted_cents
        : (Number.isInteger(raw.monthly_cents) ? raw.monthly_cents : listMonthlyCents)));
  const proDiscountCents = alwaysFree
    ? 0
    : (Number.isInteger(raw.pro_discount_cents)
      ? raw.pro_discount_cents
      : (listMonthlyCents !== null && netMonthlyCents !== null ? Math.max(0, listMonthlyCents - netMonthlyCents) : 0));
  const checkoutUrl = alwaysFree ? null : sanitizeCheckoutUrl(raw.checkout_url);
  const releaseState = normalizeReleaseState(raw.release_state);
  const quoteExpiresAt = typeof raw.quote_expires_at === 'string' && raw.quote_expires_at.trim()
    ? raw.quote_expires_at.trim()
    : null;
  const priceAuthorized = alwaysFree ? false : raw.price_authorized !== false;

  return Object.freeze({
    plugin_id: pluginId,
    scope: typeof raw.scope === 'string' && raw.scope.trim() ? raw.scope.trim() : 'individual',
    list_monthly_cents: listMonthlyCents,
    pro_discount_cents: proDiscountCents,
    net_monthly_cents: netMonthlyCents,
    monthly_cents: netMonthlyCents,
    requires_darkmatter_pro: alwaysFree ? false : raw.requires_darkmatter_pro === true,
    release_state: releaseState,
    purchased: raw.purchased === true,
    checkout_allowed: alwaysFree ? false : raw.checkout_allowed === true,
    block_reason: typeof raw.block_reason === 'string' ? raw.block_reason.trim() : '',
    pro_discount_applied: alwaysFree ? false : (raw.pro_discount_applied === true || proDiscountCents > 0),
    checkout_url: checkoutUrl,
    quote_id: typeof raw.quote_id === 'string' && raw.quote_id.trim() ? raw.quote_id.trim() : null,
    quote_expires_at: quoteExpiresAt,
    price_authorized: priceAuthorized,
  });
}

function normalizeOffersMap(rawOffers, proActive = false) {
  const offers = Object.create(null);
  if (Array.isArray(rawOffers)) {
    for (const entry of rawOffers) {
      const normalized = normalizeOfferRecord(entry, proActive);
      if (!normalized || !normalized.plugin_id) continue;
      if (normalized.scope !== 'individual' && Object.hasOwn(offers, normalized.plugin_id)) continue;
      offers[normalized.plugin_id] = normalized;
    }
  } else if (rawOffers && typeof rawOffers === 'object') {
    for (const [key, entry] of Object.entries(rawOffers)) {
      const normalized = normalizeOfferRecord({ plugin_id: key, ...(entry && typeof entry === 'object' ? entry : {}) }, proActive);
      if (!normalized || !normalized.plugin_id) continue;
      offers[normalized.plugin_id] = normalized;
    }
  }
  return Object.freeze(offers);
}

/**
 * Normalizes both authenticated and anonymous responses from
 * GET /v1/marketplace/storefront/state (as well as object-map fixtures).
 * Returns null only for invalid payloads; unauthenticated responses with offers
 * preserve live server quotes while keeping authenticated=false and owned={}.
 */
export function normalizeStorefrontState(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const rawLogin = typeof payload.github_login === 'string' ? payload.github_login.trim().replace(/^@/, '') : '';
  const loginValid = rawLogin.length > 0 && rawLogin.length <= 64 && /^[a-zA-Z0-9._:-]+$/.test(rawLogin);
  const authenticatedFlag = payload.authenticated === false ? false : (payload.authenticated === true || loginValid);
  const hasValidIdentity = authenticatedFlag && loginValid;
  const darkmatterProActive = hasValidIdentity && payload.darkmatter_pro_active === true;
  const proDiscountPct = darkmatterProActive
    ? (Number.isInteger(payload.pro_discount_pct) ? payload.pro_discount_pct : 20)
    : 0;

  const releaseStates = Object.create(null);
  if (payload.release_states && typeof payload.release_states === 'object' && !Array.isArray(payload.release_states)) {
    for (const [k, v] of Object.entries(payload.release_states)) {
      if (typeof k === 'string' && typeof v === 'string') {
        releaseStates[k.trim()] = normalizeReleaseState(v.trim());
      }
    }
  }

  const offers = normalizeOffersMap(payload.offers, darkmatterProActive);

  const owned = Object.create(null);
  if (hasValidIdentity) {
    if (Array.isArray(payload.purchased_entries)) {
      for (const entry of payload.purchased_entries) {
        if (!entry || typeof entry !== 'object') continue;
        const pid = typeof entry.plugin_id === 'string' ? entry.plugin_id.trim() : '';
        if (!pid || entry.active === false) continue;
        const relState = normalizeReleaseState(entry.release_state || releaseStates[pid] || offers[pid]?.release_state);
        const isHeld = relState === 'held' || relState === 'permanently_revoked' || relState === 'withdrawn';
        owned[pid] = Object.freeze({
          plugin_id: pid,
          status: isHeld ? 'held' : 'active',
          held: isHeld,
          release_state: relState,
          scope: typeof entry.scope === 'string' ? entry.scope : 'individual',
          grant_source: typeof entry.grant_source === 'string' ? entry.grant_source : 'entitlement',
          installed_version: null,
        });
      }
    }

    const rawPurchased = Array.isArray(payload.purchased)
      ? payload.purchased
      : (Array.isArray(payload.entitlements) ? payload.entitlements : []);
    for (const entry of rawPurchased) {
      if (typeof entry === 'string' && entry.trim()) {
        const pid = entry.trim();
        if (!Object.hasOwn(owned, pid)) {
          const relState = normalizeReleaseState(releaseStates[pid] || (offers[pid] ? offers[pid].release_state : 'unpublished'));
          const isHeld = relState === 'held' || relState === 'permanently_revoked' || relState === 'withdrawn';
          owned[pid] = Object.freeze({
            plugin_id: pid,
            status: isHeld ? 'held' : 'active',
            held: isHeld,
            release_state: relState,
            scope: 'individual',
            grant_source: 'entitlement',
            installed_version: null,
          });
        }
      } else if (entry && typeof entry === 'object') {
        const pid = typeof entry.plugin_id === 'string'
          ? entry.plugin_id.trim()
          : (typeof entry.id === 'string' ? entry.id.trim() : '');
        if (!pid) continue;
        const entStatus = typeof entry.entitlement_status === 'string'
          ? entry.entitlement_status
          : (typeof entry.status === 'string' ? entry.status : 'active');
        if (entStatus === 'revoked' || entStatus === 'canceled' || entry.active === false) continue;
        const isHeld = entStatus === 'held' || entry.held === true || entry.release_state === 'held' || entry.release_state === 'permanently_revoked';
        const status = isHeld ? 'held' : 'active';
        owned[pid] = Object.freeze({
          plugin_id: pid,
          status,
          held: isHeld,
          release_state: normalizeReleaseState(entry.release_state || releaseStates[pid] || offers[pid]?.release_state || (isHeld ? 'held' : 'unpublished')),
          scope: typeof entry.scope === 'string' ? entry.scope : 'individual',
          grant_source: typeof entry.grant_source === 'string' ? entry.grant_source : 'entitlement',
          installed_version: typeof entry.version === 'string' ? entry.version : null,
        });
      }
    }

    for (const [pid, off] of Object.entries(offers)) {
      if (off.purchased && !Object.hasOwn(owned, pid)) {
        const isHeld = off.release_state === 'held' || off.release_state === 'permanently_revoked';
        owned[pid] = Object.freeze({
          plugin_id: pid,
          status: isHeld ? 'held' : 'active',
          held: isHeld,
          release_state: off.release_state,
          scope: off.scope,
          grant_source: 'entitlement',
          installed_version: null,
        });
      }
    }
  }

  return Object.freeze({
    authenticated: hasValidIdentity,
    github_login: hasValidIdentity ? rawLogin : '',
    darkmatter_pro_active: darkmatterProActive,
    pro_discount_pct: proDiscountPct,
    owned: Object.freeze(owned),
    owned_count: Object.keys(owned).length,
    offers,
    release_states: Object.freeze(releaseStates),
    stripe_mode: typeof payload.stripe_mode === 'string' ? payload.stripe_mode : 'test',
    live_sale_approved: payload.live_sale_approved === true,
    live_sale_explicitly_disabled: payload.live_sale_approved === false,
  });
}

/**
 * Verifies provider-backed sale eligibility before exposing any purchase link or checkout action.
 * Requires: not an always-free plugin, published eligible release, current quote,
 * authorized price, and a working server-created payment path.
 */
export function evaluateMarketplaceSaleEligibility(pluginId, offer, storefrontState, catalogListings = [], nowMs = Date.now()) {
  const reasons = [];
  if (isAlwaysFreePlugin(pluginId)) {
    reasons.push('always_free_plugin');
    return Object.freeze({
      eligible: false,
      reasons: Object.freeze(reasons),
      published_release: false,
      current_quote: false,
      authorized_price: false,
      payment_path_ready: false,
      checkout_url: null,
    });
  }

  const normalizedSlug = typeof pluginId === 'string' ? pluginId.replace(/\./g, '-') : '';
  const publishedMatch = Array.isArray(catalogListings)
    ? catalogListings.find(item => item && (item.id === normalizedSlug || item.id === pluginId))
    : null;
  const hasPublishedCatalogRelease = Boolean(publishedMatch && publishedMatch.availability === 'available');
  const backendReleaseAvailable = Boolean(offer && offer.release_state === 'available');
  const backendReleaseBlocked = Boolean(
    offer && (offer.release_state === 'held' || offer.release_state === 'permanently_revoked' ||
      offer.release_state === 'withdrawn' || offer.release_state === 'unpublished' ||
      offer.release_state === 'pending' || offer.release_state === 'unavailable'),
  );
  const publishedRelease = Boolean(!backendReleaseBlocked && (backendReleaseAvailable || hasPublishedCatalogRelease));
  if (!publishedRelease) reasons.push('release_not_eligible');

  const quoteExpiryMs = offer && offer.quote_expires_at ? Date.parse(offer.quote_expires_at) : null;
  const quoteNotExpired = quoteExpiryMs === null || (Number.isFinite(quoteExpiryMs) && quoteExpiryMs > nowMs);
  const currentQuote = Boolean(offer && Number.isInteger(offer.net_monthly_cents) && offer.net_monthly_cents > 0 && quoteNotExpired);
  if (!currentQuote) reasons.push(quoteNotExpired ? 'missing_current_quote' : 'quote_expired');

  const authorizedPrice = Boolean(offer && offer.price_authorized !== false && Number.isInteger(offer.net_monthly_cents) && offer.net_monthly_cents > 0);
  if (!authorizedPrice) reasons.push('price_not_authorized');

  const safeCheckoutUrl = offer ? sanitizeCheckoutUrl(offer.checkout_url) : null;
  const liveSaleDisabled = Boolean(storefrontState && storefrontState.live_sale_explicitly_disabled === true);
  const paymentPathReady = Boolean(
    !liveSaleDisabled &&
    offer &&
    (offer.checkout_allowed === true || (Boolean(safeCheckoutUrl) && hasPublishedCatalogRelease)),
  );
  if (!paymentPathReady) reasons.push('payment_path_unavailable');

  return Object.freeze({
    eligible: reasons.length === 0,
    reasons: Object.freeze(reasons),
    published_release: publishedRelease,
    current_quote: currentQuote,
    authorized_price: authorizedPrice,
    payment_path_ready: paymentPathReady,
    checkout_url: reasons.length === 0 ? safeCheckoutUrl : null,
  });
}

/**
 * Backward-compatible helper returning null unless authenticated with valid GitHub login.
 */
export function normalizeAuthoritativeSession(payload) {
  const normalized = normalizeStorefrontState(payload);
  if (!normalized || !normalized.authenticated) return null;
  return normalized;
}

export function resolvePluginCardActionState(pluginId, storefrontState, catalogListings = []) {
  if (!Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, pluginId)) return null;
  const meta = OFFICIAL_PLUGIN_CATALOG[pluginId];

  const isAuthenticated = Boolean(storefrontState && storefrontState.authenticated);
  const ownedEntry = isAuthenticated && storefrontState.owned && Object.hasOwn(storefrontState.owned, pluginId)
    ? storefrontState.owned[pluginId]
    : null;
  const offer = storefrontState && storefrontState.offers && Object.hasOwn(storefrontState.offers, pluginId)
    ? storefrontState.offers[pluginId]
    : null;
  const proActive = Boolean(isAuthenticated && storefrontState.darkmatter_pro_active);

  const normalizedSlug = pluginId.replace(/\./g, '-');
  const publishedMatch = Array.isArray(catalogListings)
    ? catalogListings.find(item => item && (item.id === normalizedSlug || item.id === pluginId))
    : null;
  const hasPublishedCatalogRelease = Boolean(publishedMatch && publishedMatch.availability === 'available');
  const isFreeOffer = isAlwaysFreePlugin(pluginId) || meta.pricing === 'free' || Boolean(offer && offer.net_monthly_cents === 0);
  const bundle = pluginId === 'official.all-access';
  const states = [offer?.release_state, ownedEntry?.release_state, storefrontState?.release_states?.[pluginId]].filter(Boolean);
  const blocked = states.some(state => state !== 'available') ||
    Boolean(publishedMatch && !hasPublishedCatalogRelease);
  const available = !blocked && states.includes('available');

  if (ownedEntry?.held || blocked) {
    const held = ownedEntry?.held || states.some(s => s === 'held' || s === 'permanently_revoked');
    return Object.freeze({
      mode: ownedEntry && held ? 'owned_held' : 'unavailable',
      badge_text: ownedEntry && held ? 'Purchased · Held' : (ownedEntry && isFreeOffer ? 'Enabled' : 'Unavailable'),
      badge_class: 'pill-held',
      cta_label: isFreeOffer && !ownedEntry ? 'Enable' : 'View details',
      cta_class: 'btn-held-disabled',
      cta_disabled: true,
      sale_eligible: false,
      can_checkout_live: false,
      can_purchase: false,
      can_install_now: false,
      can_install: false,
      requires_pro_upgrade: false,
      price_label: ownedEntry && isFreeOffer && !held ? 'Enabled' : 'Release unavailable',
      has_quote: false,
      install_cmd: null,
      checkout_url: null,
      block_reason: offer?.block_reason || (ownedEntry?.held ? 'release_held' : 'release_unavailable'),
    });
  }

  if (ownedEntry && ownedEntry.status === 'active') {
    return Object.freeze({
      mode: 'owned_active',
      badge_text: isFreeOffer ? 'Enabled' : 'Purchased',
      badge_class: 'pill-purchased',
      cta_label: bundle ? 'View library' : 'Install',
      cta_class: 'btn-install-owned',
      cta_disabled: false,
      sale_eligible: false,
      can_checkout_live: false,
      can_purchase: false,
      can_install_now: available && !bundle,
      can_install: available && !bundle,
      requires_pro_upgrade: false,
      price_label: isFreeOffer ? 'Enabled' : 'Purchased',
      has_quote: false,
      install_cmd: available && !bundle ? 'decapod marketplace install ' + pluginId : null,
      checkout_url: null,
      block_reason: '',
    });
  }

  if (isFreeOffer) {
    return Object.freeze({
      mode: 'free',
      badge_text: 'Free',
      badge_class: 'pill-free-tag',
      cta_label: 'Enable',
      cta_class: 'btn-get-free',
      cta_disabled: false,
      sale_eligible: false,
      can_checkout_live: false,
      can_purchase: false,
      can_install_now: false,
      can_install: false,
      requires_pro_upgrade: false,
      price_label: pluginId === 'official.constitution' ? 'Included free with Decapod' : 'Included free with GitHub',
      has_quote: false,
      install_cmd: null,
      checkout_url: null,
      block_reason: '',
    });
  }

  const netFormatted = offer ? formatUsdCents(offer.net_monthly_cents) : null;
  const listFormatted = offer ? formatUsdCents(offer.list_monthly_cents) : null;
  let priceLabel = proActive
    ? '20% ABAXI Studio Pro discount'
    : '20% off with ABAXI Studio Pro';
  let hasQuote = false;
  if (netFormatted) {
    hasQuote = true;
    priceLabel = offer.pro_discount_applied && listFormatted && listFormatted !== netFormatted
      ? netFormatted + ' (20% Pro off)'
      : (proActive ? netFormatted + ' (20% Pro off)' : netFormatted);
  }

  const requiresProUpgrade = isAuthenticated && (
    (offer && offer.block_reason === 'DARKMATTER_PRO_REQUIRED') ||
    (meta.access === 'darkmatter-pro' && !proActive)
  );
  const eligibility = evaluateMarketplaceSaleEligibility(pluginId, offer, storefrontState, catalogListings);
  const canCheckoutLive = Boolean(
    isAuthenticated &&
    !requiresProUpgrade &&
    available &&
    eligibility.eligible,
  );

  return Object.freeze({
    mode: 'paid_unowned',
    badge_text: '',
    badge_class: '',
    cta_label: eligibility.eligible ? 'Buy now' : 'Inspect',
    cta_class: eligibility.eligible ? 'btn-buy-now' : 'btn-inspect-only',
    cta_disabled: false,
    sale_eligible: eligibility.eligible,
    can_checkout_live: canCheckoutLive,
    can_purchase: canCheckoutLive,
    can_install_now: false,
    can_install: false,
    requires_pro_upgrade: requiresProUpgrade,
    price_label: priceLabel,
    has_quote: hasQuote,
    install_cmd: null,
    checkout_url: canCheckoutLive ? eligibility.checkout_url : null,
    block_reason: (offer && offer.block_reason) || (eligibility.reasons[0] || ''),
  });
}

export function filterListings(items, query) {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(item =>
    [item.name, item.id, item.summary, item.task, item.publisher, item.availability, item.targets.join(' ')]
      .join(' ')
      .toLowerCase()
      .includes(q));
}

/**
 * @param {any} item
 * @param {any} [authorityRecord]
 */
export function describeListingDetailModel(item, authorityRecord = null) {
  const release = resolveReleaseAvailability(item, authorityRecord);
  const actionability = describeListingActionability(item);
  const meta = AVAILABILITY_METADATA[release.public_state] || AVAILABILITY_METADATA.unavailable;
  return Object.freeze({
    id: item.id,
    name: item.name,
    version: item.version,
    publisher_label: item.official ? 'Official Decapod Plugin' : item.publisher,
    availability: release.public_state,
    availability_label: meta.label,
    availability_summary: release.stale_offer_notice || meta.summary,
    held_or_quarantined: release.authority_state === 'held',
    eligible_in_catalog: release.eligible_in_catalog,
    stale_offer_notice: release.stale_offer_notice,
    safe_prior_versions: release.safe_prior_versions,
    requires_explicit_version_choice: release.requires_explicit_version_choice,
    is_free_release: actionability.is_free_release,
    outside_paid_grid: actionability.outside_paid_grid,
    can_install: false,
    can_purchase: false,
    action_blocked_reason: release.action_blocked_reason,
    path: item.path,
  });
}

export { filterEligibleCatalogListings };

function buildListingCard(item) {
  const detail = describeListingDetailModel(item);
  const card = element('article', '', 'listing-state-card listing-state-' + detail.availability);
  card.dataset.availability = detail.availability;
  card.dataset.listingId = item.id;

  const header = element('div', '', 'listing-state-head');
  const titleLink = element('a', item.name, 'listing-title-link');
  titleLink.href = item.path;
  const badge = element('span', detail.availability_label + ' (' + detail.availability + ')', 'avail-badge avail-' + detail.availability);
  header.append(titleLink, badge);

  card.append(
    header,
    element('p', item.summary, 'listing-summary'),
    element('small', [detail.publisher_label, item.version, item.source + ' source', detail.is_free_release ? 'free release (outside paid grid)' : 'authoritative offer required'].join(' · ')),
    element('p', 'Task · ' + item.task),
    element('p', 'Decapod ' + item.decapod + ' · Targets: ' + item.targets.join(', ')),
    element('p', 'Permissions · ' + item.permissions),
    element('p', 'Data use · ' + item.data_use),
    element('p', 'Support · ' + item.support),
    element('p', 'Availability status: ' + detail.availability_summary + ' ' + detail.action_blocked_reason, 'listing-action-gate'),
  );
  return card;
}

function buildEmptyCatalogStrip() {
  const strip = element('article', '', 'empty-catalog-strip');
  strip.dataset.catalogState = 'empty';

  const copy = element('div', '', 'empty-catalog-copy');
  copy.append(
    element('span', AVAILABILITY_METADATA.empty.label + ' (empty)', 'avail-badge avail-empty'),
    element('p', '0 verified downloadable releases published in the static snapshot yet.'),
  );

  const links = element('div', '', 'empty-catalog-links');
  const catalogLink = element('a', 'catalog.json');
  catalogLink.href = '/marketplace/catalog.json';
  const indexLink = element('a', 'index.json');
  indexLink.href = '/marketplace/index.json';
  const creatorLink = element('a', 'Creator Studio →');
  creatorLink.href = '/marketplace/creator/';
  links.append(catalogLink, indexLink, creatorLink);

  strip.append(copy, links);
  return strip;
}

function setSvgUseHref(useEl, href) {
  if (!useEl) return;
  useEl.setAttribute('href', href);
}

function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  return Promise.resolve(false);
}

function isLivePublicOrigin() {
  try {
    const host = window.location.hostname.toLowerCase();
    return host === 'decapodlabs.ai' || host === 'www.decapodlabs.ai';
  } catch {
    return false;
  }
}

function mountStorefront() {
  const results = document.querySelector('#results');
  const freeSection = document.querySelector('#freeVerifiedSection');
  const freeResults = document.querySelector('#freeVerifiedResults');
  const search = document.querySelector('#search');
  const searchClearBtn = document.querySelector('#searchClearBtn');
  const status = document.querySelector('#status');
  const catalogStateBadge = document.querySelector('#catalogStateBadge');
  const categoryButtons = [...document.querySelectorAll('#categoryFilters [data-category]')];
  const purchasedFilterBtn = document.querySelector('#purchasedFilterBtn');
  const purchasedCountBadge = document.querySelector('#purchasedCountBadge');
  const spotlightTabs = [...document.querySelectorAll('#featuredSpotlight [data-spotlight]')];
  const featuredHeroCard = document.querySelector('#featuredSpotlight');
  const spotlightStageUse = document.querySelector('#spotlightStageUse');
  const spotlightHudRow = document.querySelector('#spotlightHudRow');
  const railItems = [...document.querySelectorAll('[data-rail-plugin]')];
  const allPluginCards = [...document.querySelectorAll('article[data-plugin-id]')];
  const starterSection = document.querySelector('#starterPlugin');
  const allAccessBuyBtn = document.querySelector('#allAccessBuyBtn');
  const emptyFilterState = document.querySelector('#emptyFilterState');
  const emptyFilterHeading = document.querySelector('#emptyFilterHeading');
  const emptyFilterBody = document.querySelector('#emptyFilterBody');
  const emptyFilterSignIn = document.querySelector('#emptyFilterSignIn');
  const resetFiltersBtn = document.querySelector('#resetFiltersBtn');
  const devSpecDrawer = document.querySelector('#developer-spec');

  // Header auth controls
  const githubSignInBtn = document.querySelector('#githubSignInBtn');
  const accountChip = document.querySelector('#accountChip');
  const accountHandle = document.querySelector('#accountHandle');
  const accountTierPill = document.querySelector('#accountTierPill');
  const accountSignOutBtn = document.querySelector('#accountSignOutBtn');

  // Spotlight controls
  const spotlightIconUse = document.querySelector('#spotlightIconUse');
  const spotlightCategory = document.querySelector('#spotlightCategory');
  const spotlightTitle = document.querySelector('#spotlightTitle');
  const spotlightTagline = document.querySelector('#spotlightTagline');
  const spotlightStatus = document.querySelector('#spotlightStatus');
  const spotlightPrimaryAction = document.querySelector('#spotlightPrimaryAction');
  const spotlightDetailsBtn = document.querySelector('#spotlightDetailsBtn');

  // Slide-over Purchase & Detail Drawer controls
  const drawer = document.querySelector('#pluginDrawer');
  const drawerBackdrop = document.querySelector('#pluginDrawerBackdrop');
  const drawerCloseBtn = document.querySelector('#drawerCloseBtn');
  const drawerIconUse = document.querySelector('#drawerIconUse');
  const drawerCategory = document.querySelector('#drawerCategory');
  const drawerTitle = document.querySelector('#drawerTitle');
  const drawerAccessBadge = document.querySelector('#drawerAccessBadge');
  const drawerSummary = document.querySelector('#drawerSummary');
  const drawerActionCard = document.querySelector('#drawerActionCard');
  const drawerStatusPill = document.querySelector('#drawerStatusPill');
  const drawerPriceLabel = document.querySelector('#drawerPriceLabel');
  const drawerActionCopy = document.querySelector('#drawerActionCopy');
  const drawerGithubBtn = document.querySelector('#drawerGithubBtn');
  const drawerGithubBtnLabel = document.querySelector('#drawerGithubBtnLabel');
  const drawerCheckoutBtn = document.querySelector('#drawerCheckoutBtn');
  const drawerUpgradeProLink = document.querySelector('#drawerUpgradeProLink');
  const drawerInstallBar = document.querySelector('#drawerInstallBar');
  const drawerInstallCmd = document.querySelector('#drawerInstallCmd');
  const drawerCopyInstallBtn = document.querySelector('#drawerCopyInstallBtn');
  const drawerFeedbackNote = document.querySelector('#drawerFeedbackNote');
  const drawerHighlights = document.querySelector('#drawerHighlights');
  const drawerCliId = document.querySelector('#drawerCliId');
  const drawerCopyBtn = document.querySelector('#drawerCopyBtn');
  const drawerChips = document.querySelector('#drawerChips');

  let activeCategory = 'all';
  let purchasedOnly = false;
  let activeSpotlightId = 'official.constitution';
  let loadedListings = [];
  let catalogLoadError = null;
  let storefrontState = null;
  let sessionCredentials = null;
  let runtimeConfig = null;
  let lastTriggerEl = null;
  let activeDrawerPluginId = null;
  let checkoutBusy = false;
  let authRedirectBusy = false;

  function isAuthenticated() {
    return Boolean(storefrontState && storefrontState.authenticated);
  }

  async function fetchRuntimeConfig() {
    if (runtimeConfig && runtimeConfig.publishable_key) return runtimeConfig;
    const resp = await fetch(AUTH_ENDPOINTS.onboardingConfig, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (resp.status !== 200) return null;
    const data = await resp.json().catch(() => null);
    if (!data || typeof data !== 'object' || typeof data.publishable_key !== 'string' || !data.publishable_key) {
      return null;
    }
    const projectOrigin = typeof data.project_origin === 'string' && data.project_origin === API_ORIGIN
      ? data.project_origin
      : API_ORIGIN;
    runtimeConfig = Object.freeze({
      project_origin: projectOrigin,
      publishable_key: data.publishable_key,
      github_enabled: !(data.auth_providers && data.auth_providers.github === false),
      storefront_state_enabled: data.storefront_state_enabled === true,
      live_sale_enabled: data.live_sale_enabled === true,
    });
    return runtimeConfig;
  }

  async function beginGithubSignIn(pluginId = '') {
    if (authRedirectBusy) return;
    authRedirectBusy = true;
    try {
      const verifier = randomPkceSecret();
      const nonce = randomPkceSecret();
      const codeChallenge = await sha256Base64Url(verifier);
      safeSessionSet(PKCE_FLOW_STORAGE_KEY, {
        version: 1,
        verifier,
        nonce,
        buy_plugin_id: typeof pluginId === 'string' && Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, pluginId) ? pluginId : '',
        expires: nowSec() + PKCE_FLOW_TTL_SEC,
        origin: API_ORIGIN,
      });
      const authUrl = buildGithubStartUrl(pluginId, '/marketplace/', { nonce, codeChallenge });
      window.location.assign(authUrl);
    } catch {
      authRedirectBusy = false;
      window.location.assign(buildGithubStartUrl(pluginId));
    }
  }

  async function exchangePkceCode(code, verifier, config) {
    if (!config || !config.publishable_key) return null;
    const resp = await fetch(config.project_origin + '/auth/v1/token?grant_type=pkce', {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        apikey: config.publishable_key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      signal: AbortSignal.timeout(10000),
    });
    if (resp.status !== 200) return null;
    const data = await resp.json().catch(() => null);
    if (!data || typeof data.access_token !== 'string' || !data.access_token ||
        data.access_token.length > 16384 || /\s/.test(data.access_token) ||
        !Number.isSafeInteger(data.expires_in) || data.expires_in <= 15) {
      return null;
    }
    const creds = {
      mode: 'pkce',
      access_token: data.access_token,
      refresh_token: typeof data.refresh_token === 'string' ? data.refresh_token : null,
      session_id: null,
      expires_at: nowSec() + data.expires_in,
      project_origin: config.project_origin,
    };
    safeSessionSet(PKCE_SESSION_STORAGE_KEY, {
      version: 1,
      access_token: creds.access_token,
      expires_at: creds.expires_at,
      project_origin: creds.project_origin,
    });
    return creds;
  }

  async function exchangeAuthCode(code) {
    const resp = await fetch(AUTH_ENDPOINTS.sessionExchange, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
      signal: AbortSignal.timeout(8000),
    });
    if (resp.status !== 200) return null;
    const data = await resp.json();
    const creds = data && data.credentials ? data.credentials : data;
    if (!creds || typeof creds.access_token !== 'string') return null;
    return {
      mode: 'proxy',
      access_token: creds.access_token,
      refresh_token: typeof creds.refresh_token === 'string' ? creds.refresh_token : null,
      session_id: typeof creds.session_id === 'string' ? creds.session_id : null,
    };
  }

  async function refreshAuthSession() {
    if (!sessionCredentials || sessionCredentials.mode === 'pkce' || !sessionCredentials.refresh_token || !sessionCredentials.session_id) {
      return null;
    }
    const resp = await fetch(AUTH_ENDPOINTS.sessionRefresh, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionCredentials.session_id,
        refresh_token: sessionCredentials.refresh_token,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (resp.status !== 200) return null;
    const data = await resp.json();
    const creds = data && data.credentials ? data.credentials : data;
    if (!creds || typeof creds.access_token !== 'string') return null;
    sessionCredentials = {
      mode: 'proxy',
      access_token: creds.access_token,
      refresh_token: typeof creds.refresh_token === 'string' ? creds.refresh_token : sessionCredentials.refresh_token,
      session_id: typeof creds.session_id === 'string' ? creds.session_id : sessionCredentials.session_id,
    };
    return sessionCredentials;
  }

  async function revokeAuthSession() {
    safeSessionRemove(PKCE_FLOW_STORAGE_KEY);
    safeSessionRemove(PKCE_SESSION_STORAGE_KEY);
    if (!sessionCredentials || !sessionCredentials.access_token) return;
    try {
      if (sessionCredentials.mode === 'pkce') {
        const cfg = await fetchRuntimeConfig().catch(() => null);
        if (cfg && cfg.publishable_key) {
          await fetch(cfg.project_origin + '/auth/v1/logout', {
            method: 'POST',
            credentials: 'omit',
            cache: 'no-store',
            redirect: 'error',
            headers: {
              apikey: cfg.publishable_key,
              Authorization: 'Bearer ' + sessionCredentials.access_token,
            },
            signal: AbortSignal.timeout(6000),
          });
        }
        return;
      }
      await fetch(AUTH_ENDPOINTS.sessionRevoke, {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + sessionCredentials.access_token,
        },
        body: JSON.stringify({ session_id: sessionCredentials.session_id }),
        signal: AbortSignal.timeout(6000),
      });
    } catch {
      // Fail-safe: clear client memory regardless of network state.
    }
  }

  async function fetchEdgeJson(url, method, bearer, config, body = undefined) {
    const headers = {
      apikey: config.publishable_key,
      Authorization: 'Bearer ' + bearer,
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const resp = await fetch(url, {
      method,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
    if (resp.status === 401) {
      const err = new Error('unauthorized');
      err.status = 401;
      throw err;
    }
    if (!resp.ok) return null;
    return await resp.json().catch(() => null);
  }

  async function fetchLiveEdgeStorefrontState(config) {
    if (!sessionCredentials || !sessionCredentials.access_token || !config || !config.publishable_key) return null;
    const token = sessionCredentials.access_token;
    let user = null;
    try {
      user = await fetchEdgeJson(config.project_origin + '/auth/v1/user', 'GET', token, config);
    } catch (err) {
      if (err && err.status === 401) {
        sessionCredentials = null;
        safeSessionRemove(PKCE_SESSION_STORAGE_KEY);
      }
      return null;
    }
    if (!user) return null;

    const [accountStatus, library, catalog] = await Promise.all([
      fetchEdgeJson(AUTH_ENDPOINTS.accountStatus, 'POST', token, config, { version: 1, action: 'status' }).catch(() => null),
      fetchEdgeJson(AUTH_ENDPOINTS.marketplacePlatform, 'POST', token, config, { version: 1, action: 'library' }).catch(() => null),
      fetchEdgeJson(AUTH_ENDPOINTS.marketplacePlatform, 'POST', token, config, { version: 1, action: 'list_catalog' }).catch(() => null),
    ]);

    return normalizeEdgeMarketplaceState({ user, accountStatus, library, catalog });
  }

  async function fetchLiveStorefrontState() {
    if (sessionCredentials && sessionCredentials.mode === 'pkce') {
      const cfg = await fetchRuntimeConfig().catch(() => null);
      if (cfg && cfg.storefront_state_enabled) {
        const proxyState = await fetchProxyStorefrontState().catch(() => null);
        if (proxyState && proxyState.authenticated) return proxyState;
      }
      return cfg ? fetchLiveEdgeStorefrontState(cfg) : null;
    }
    return fetchProxyStorefrontState();
  }

  async function fetchProxyStorefrontState() {
    const headers = {};
    if (sessionCredentials && sessionCredentials.access_token) {
      headers.Authorization = 'Bearer ' + sessionCredentials.access_token;
    }
    let resp = await fetch(AUTH_ENDPOINTS.storefrontState, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (resp.status === 401 && sessionCredentials && sessionCredentials.refresh_token) {
      const refreshed = await refreshAuthSession();
      if (refreshed && refreshed.access_token) {
        resp = await fetch(AUTH_ENDPOINTS.storefrontState, {
          method: 'GET',
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error',
          headers: { Authorization: 'Bearer ' + refreshed.access_token },
          signal: AbortSignal.timeout(8000),
        });
      }
    }
    if (resp.status !== 200) return null;
    const raw = await resp.json();
    return normalizeStorefrontState(raw);
  }

  function showDrawerFeedback(message, isWarning = false) {
    if (!drawerFeedbackNote) return;
    if (!message) {
      drawerFeedbackNote.textContent = '';
      drawerFeedbackNote.hidden = true;
      drawerFeedbackNote.classList.remove('is-warning');
      return;
    }
    drawerFeedbackNote.textContent = message;
    drawerFeedbackNote.classList.toggle('is-warning', isWarning);
    drawerFeedbackNote.hidden = false;
  }

  async function executeStorefrontCheckout(pluginId) {
    if (checkoutBusy) return;
    const isFreePlugin = isAlwaysFreePlugin(pluginId) || Boolean(OFFICIAL_PLUGIN_CATALOG[pluginId] && OFFICIAL_PLUGIN_CATALOG[pluginId].pricing === 'free');
    const actionState = resolvePluginCardActionState(pluginId, storefrontState, loadedListings);
    if (!actionState || actionState.cta_disabled || actionState.mode === 'owned_active' || actionState.requires_pro_upgrade) return;
    if (!isFreePlugin && !actionState.sale_eligible) {
      showDrawerFeedback('Sale eligibility is not yet verified for this plugin. No charge was created.', true);
      return;
    }
    if (!sessionCredentials || !sessionCredentials.access_token) {
      await beginGithubSignIn(isFreePlugin ? '' : pluginId);
      return;
    }
    if (!isFreePlugin && !actionState.can_checkout_live) {
      showDrawerFeedback('Checkout is currently gated until release eligibility and pricing are verified.', true);
      return;
    }
    checkoutBusy = true;
    if (drawerCheckoutBtn) {
      drawerCheckoutBtn.disabled = true;
      drawerCheckoutBtn.textContent = isFreePlugin ? 'Claiming starter…' : 'Preparing checkout…';
    }
    showDrawerFeedback('');

    try {
      let resp;
      if (sessionCredentials.mode === 'pkce') {
        const cfg = await fetchRuntimeConfig();
        if (!cfg || !cfg.publishable_key) {
          showDrawerFeedback('Marketplace configuration is temporarily unavailable. Please try again.', true);
          return;
        }
        const edgePayload = isFreePlugin
          ? { version: 1, action: 'claim_free', plugin_id: pluginId }
          : { version: 1, action: 'checkout_reserve', plugin_id: pluginId, scope: 'individual' };
        resp = await fetch(AUTH_ENDPOINTS.marketplacePlatform, {
          method: 'POST',
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            apikey: cfg.publishable_key,
            Authorization: 'Bearer ' + sessionCredentials.access_token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(edgePayload),
          signal: AbortSignal.timeout(10000),
        });
      } else {
        const doPost = (token) => fetch(AUTH_ENDPOINTS.storefrontCheckout, {
          method: 'POST',
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({ plugin_id: pluginId, scope: 'individual' }),
          signal: AbortSignal.timeout(10000),
        });

        resp = await doPost(sessionCredentials.access_token);
        if (resp.status === 401 && sessionCredentials.refresh_token) {
          const refreshed = await refreshAuthSession();
          if (refreshed && refreshed.access_token) {
            resp = await doPost(refreshed.access_token);
          }
        }
      }

      const data = await resp.json().catch(() => ({}));
      if (resp.status === 200 && data && (data.ok === true || data.claimed === true || data.checkout_url)) {
        if (!isFreePlugin) {
          const safeUrl = sanitizeCheckoutUrl(data.checkout_url);
          if (safeUrl && data.live_sale_approved !== false) {
            window.location.assign(safeUrl);
            return;
          }
        }
        if (isFreePlugin || data.claimed === true) {
          const refreshedState = await fetchLiveStorefrontState().catch(() => null);
          if (refreshedState) applyStorefrontState(refreshedState);
          showDrawerFeedback('Starter linked to your GitHub account. Check your CLI library for compatible releases.');
          return;
        }
        const netText = formatUsdCents(data.net_monthly_cents) || 'authoritative rate';
        const discSuffix = data.pro_discount_cents > 0 ? ' (includes 20% ABAXI Studio Pro savings)' : '';
        showDrawerFeedback('Authoritative quote verified: ' + netText + discSuffix + '. Live billing activates once sales open.');
        return;
      }

      const errCode = (data && typeof data.error === 'string' && data.error) ||
        (data && data.error && typeof data.error.code === 'string' && data.error.code) || '';
      if (resp.status === 401 || errCode === 'sign_in_required') {
        sessionCredentials = null;
        safeSessionRemove(PKCE_SESSION_STORAGE_KEY);
        await beginGithubSignIn(pluginId);
        return;
      }
      if (errCode === 'already_purchased') {
        try {
          const refreshedState = await fetchLiveStorefrontState();
          if (refreshedState) applyStorefrontState(refreshedState);
        } catch {
          // Ignore refresh failure.
        }
        showDrawerFeedback('Already purchased on your GitHub account. Check your CLI library for compatible releases.');
        return;
      }
      if (resp.status === 402 || errCode === 'DARKMATTER_PRO_REQUIRED') {
        if (drawerUpgradeProLink) drawerUpgradeProLink.hidden = false;
        showDrawerFeedback('ABAXI Studio Pro is required for this plugin (includes shared Memoria + 20% off Official plugins).', true);
        return;
      }
      if (resp.status === 403 || errCode === 'release_held') {
        showDrawerFeedback('This plugin is temporarily held during security review. Checkout and install are paused.', true);
        return;
      }
      if (resp.status === 409 || errCode === 'release_unavailable') {
        showDrawerFeedback('Signed release packaging is being finalized for checkout. No charge was created.', true);
        return;
      }
      showDrawerFeedback('Unable to start checkout right now. Please try again in a moment.', true);
    } catch {
      showDrawerFeedback('Marketplace checkout service could not be reached. Please try again.', true);
    } finally {
      checkoutBusy = false;
      if (drawerCheckoutBtn) {
        drawerCheckoutBtn.disabled = false;
        drawerCheckoutBtn.textContent = isFreePlugin ? 'Enable' : 'Buy now';
      }
    }
  }

  function renderAccountHeader() {
    const authed = isAuthenticated();
    if (githubSignInBtn) githubSignInBtn.hidden = authed;
    if (accountChip) accountChip.hidden = !authed;

    if (authed) {
      if (accountHandle) accountHandle.textContent = '@' + storefrontState.github_login;
      if (accountTierPill) {
        accountTierPill.textContent = storefrontState.darkmatter_pro_active
          ? 'ABAXI Studio Pro · 20% off'
          : 'Free GitHub';
        accountTierPill.classList.toggle('is-pro', storefrontState.darkmatter_pro_active);
      }
    }

    const ownedCount = authed ? storefrontState.owned_count : 0;
    if (purchasedCountBadge) purchasedCountBadge.textContent = String(ownedCount);
    if (purchasedFilterBtn) purchasedFilterBtn.classList.toggle('has-items', ownedCount > 0);

    if (allAccessBuyBtn) {
      const allAccessAction = resolvePluginCardActionState('official.all-access', storefrontState, loadedListings);
      allAccessBuyBtn.href = (!authed && allAccessAction && allAccessAction.sale_eligible)
        ? buildGithubStartUrl('official.all-access')
        : '#official.all-access';
    }
  }

  function renderAllCards() {
    const authed = isAuthenticated();
    for (const card of allPluginCards) {
      const id = card.dataset.pluginId || '';
      const action = resolvePluginCardActionState(id, storefrontState, loadedListings);
      if (!action) continue;

      card.classList.toggle('is-purchased', action.mode === 'owned_active');
      card.classList.toggle('is-held', action.mode === 'owned_held');

      const badge = card.querySelector('[data-ownership-badge]');
      if (badge) {
        if (action.badge_text) {
          badge.textContent = action.badge_text;
          badge.className = 'ownership-pill ' + action.badge_class;
          badge.hidden = false;
        } else {
          badge.textContent = '';
          badge.hidden = true;
        }
      }

      const priceSlot = card.querySelector('[data-price-slot]');
      if (priceSlot) {
        priceSlot.textContent = action.price_label;
        priceSlot.classList.toggle('has-quote', action.has_quote);
      }

      const cta = card.querySelector('[data-card-cta]');
      if (cta) {
        cta.textContent = action.cta_label;
        cta.className = 'card-action-btn ' + action.cta_class;
        if (cta instanceof HTMLAnchorElement) {
          cta.href = (!authed && action.sale_eligible) ? buildGithubStartUrl(id) : '#' + id;
          cta.setAttribute('aria-disabled', String(action.cta_disabled));
        } else if (cta instanceof HTMLButtonElement) {
          cta.disabled = action.cta_disabled;
        }
      }
    }

    // Keep the above-the-fold Popular Rail 100% synced with live pricing & Purchased states.
    for (const row of railItems) {
      const id = row.dataset.railPlugin || '';
      const action = resolvePluginCardActionState(id, storefrontState, loadedListings);
      if (!action) continue;

      row.classList.toggle('is-purchased', action.mode === 'owned_active');

      const badge = row.querySelector('[data-rail-badge]');
      if (badge) {
        if (action.badge_text) {
          badge.textContent = action.badge_text;
          badge.className = 'ownership-pill ' + action.badge_class;
          badge.hidden = false;
        } else {
          badge.textContent = '';
          badge.hidden = true;
        }
      }

      const priceEl = row.querySelector('[data-rail-price]');
      if (priceEl) {
        priceEl.textContent = action.has_quote
          ? action.price_label
          : (action.mode === 'owned_active'
            ? 'Purchased · In your library'
            : (action.mode === 'owned_held'
              ? 'Purchased · Temporarily held'
              : (action.mode === 'free'
                ? 'Included free starter'
                : (OFFICIAL_PLUGIN_CATALOG[id] && OFFICIAL_PLUGIN_CATALOG[id].access === 'darkmatter-pro'
                  ? 'ABAXI Studio Pro · 20% off'
                  : 'Free GitHub · 20% Pro off'))));
        priceEl.classList.toggle('has-quote', action.has_quote);
      }

      const cta = row.querySelector('[data-rail-cta]');
      if (cta) {
        cta.textContent = action.cta_label;
        const pillClass = action.mode === 'owned_active'
          ? 'btn-install-pill'
          : (action.mode === 'owned_held'
            ? 'btn-held-pill'
            : (action.mode === 'free' ? 'btn-free-pill' : 'btn-buy-pill'));
        cta.className = 'rail-cta ' + pillClass;
        if (cta instanceof HTMLAnchorElement) {
          cta.href = (!authed && action.sale_eligible) ? buildGithubStartUrl(id) : '#' + id;
          cta.setAttribute('aria-disabled', String(action.cta_disabled));
        } else if (cta instanceof HTMLButtonElement) {
          cta.disabled = action.cta_disabled;
        }
      }
    }
  }

  function setSpotlight(pluginId) {
    const meta = OFFICIAL_PLUGIN_CATALOG[pluginId];
    if (!meta) return;
    activeSpotlightId = pluginId;
    const action = resolvePluginCardActionState(pluginId, storefrontState, loadedListings);

    if (featuredHeroCard) featuredHeroCard.dataset.accent = meta.accent || 'ember';
    setSvgUseHref(spotlightIconUse, meta.icon);
    setSvgUseHref(spotlightStageUse, meta.stage || '#stage-constitution');
    if (spotlightHudRow && Array.isArray(meta.hudPills)) {
      const frag = document.createDocumentFragment();
      meta.hudPills.forEach((pillText, idx) => {
        frag.append(element('span', pillText, idx === 0 ? 'stage-hud-pill is-live' : 'stage-hud-pill'));
      });
      spotlightHudRow.replaceChildren(frag);
    }
    if (spotlightCategory) spotlightCategory.textContent = 'FEATURED · ' + meta.categoryLabel.split(' · ')[0].toUpperCase();
    if (spotlightTitle) spotlightTitle.textContent = meta.name;
    if (spotlightTagline) spotlightTagline.textContent = meta.summary;
    if (spotlightStatus && action) {
      if (action.mode === 'owned_active') {
        spotlightStatus.textContent = 'Purchased · In your library';
      } else if (action.mode === 'owned_held') {
        spotlightStatus.textContent = 'Purchased · Temporarily held';
      } else {
        const shortAccess = meta.access === 'darkmatter-pro' ? 'ABAXI Studio Pro' : 'Free GitHub';
        spotlightStatus.textContent = action.has_quote
          ? action.price_label + ' · ' + shortAccess
          : shortAccess + ' · 20% off with Pro';
      }
    }
    if (spotlightPrimaryAction && action) {
      spotlightPrimaryAction.dataset.openPlugin = meta.id;
      spotlightPrimaryAction.textContent = action.cta_label;
      spotlightPrimaryAction.classList.toggle('is-owned', action.mode === 'owned_active');
      spotlightPrimaryAction.classList.toggle('is-disabled', action.cta_disabled);
      if (spotlightPrimaryAction instanceof HTMLAnchorElement) {
        spotlightPrimaryAction.href = (!isAuthenticated() && action.mode === 'paid_unowned' && action.sale_eligible)
          ? buildGithubStartUrl(meta.id)
          : '#' + meta.id;
      }
    }
    if (spotlightDetailsBtn) spotlightDetailsBtn.dataset.openPlugin = meta.id;
    for (const tab of spotlightTabs) {
      const selected = tab.dataset.spotlight === pluginId;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    }
  }

  function filterPluginCards() {
    const query = search ? search.value.trim().toLowerCase() : '';
    if (searchClearBtn) searchClearBtn.hidden = query.length === 0;
    const authed = isAuthenticated();
    let visibleCount = 0;
    let starterVisible = false;
    const paidVisibleCards = [];

    for (const card of allPluginCards) {
      const id = card.dataset.pluginId || '';
      const categories = (card.dataset.categories || '').split(/\s+/).filter(Boolean);
      const isOwned = Boolean(authed && storefrontState.owned && Object.hasOwn(storefrontState.owned, id));
      const guide = pluginGuide(id);
      const haystack = [card.dataset.search, id, guide?.title, guide?.operation, guide?.service].join(' ').toLowerCase();
      const categoryMatch = activeCategory === 'all' || categories.includes(activeCategory);
      const ownedMatch = !purchasedOnly || isOwned;
      const queryMatch = !query || haystack.includes(query);
      const visible = categoryMatch && ownedMatch && queryMatch;
      card.hidden = !visible;
      card.classList.remove('is-wide-orphan');
      if (visible) {
        visibleCount++;
        if (isAlwaysFreePlugin(id)) {
          starterVisible = true;
        } else {
          paidVisibleCards.push(card);
        }
      }
    }

    const paidGrid = document.getElementById('officialPlugins');
    if (paidGrid) {
      if (paidVisibleCards.length > 3 && paidVisibleCards.length % 3 === 1) {
        paidGrid.dataset.gridRemainder = '1';
        paidVisibleCards[paidVisibleCards.length - 1].classList.add('is-wide-orphan');
      } else {
        delete paidGrid.dataset.gridRemainder;
      }
    }

    if (starterSection) starterSection.hidden = !starterVisible;

    if (emptyFilterState) {
      emptyFilterState.hidden = visibleCount > 0;
      if (visibleCount === 0 && purchasedOnly && !authed) {
        if (emptyFilterHeading) emptyFilterHeading.textContent = 'Sign in with GitHub to view your purchased plugins';
        if (emptyFilterBody) emptyFilterBody.textContent = 'Connect your GitHub account to sync Purchased entitlements and automatic 20% ABAXI Studio Pro savings.';
        if (emptyFilterSignIn) emptyFilterSignIn.hidden = false;
      } else if (visibleCount === 0 && purchasedOnly && authed) {
        if (emptyFilterHeading) emptyFilterHeading.textContent = 'No purchased plugins yet';
        if (emptyFilterBody) emptyFilterBody.textContent = 'Start with Handoff & Continuity free or explore Official capabilities for your agents.';
        if (emptyFilterSignIn) emptyFilterSignIn.hidden = true;
      } else {
        if (emptyFilterHeading) emptyFilterHeading.textContent = 'No plugins match that search';
        if (emptyFilterBody) emptyFilterBody.textContent = 'Clear your query or switch back to All to browse every Official plugin.';
        if (emptyFilterSignIn) emptyFilterSignIn.hidden = true;
      }
    }

    if (status) {
      const catLabel = CATEGORY_LABELS[activeCategory] || CATEGORY_LABELS.all;
      if (!visibleCount) {
        status.textContent = purchasedOnly && !authed
          ? 'Sign in with GitHub to view purchased plugins'
          : '0 matching plugins';
      } else if (activeCategory === 'all' && !purchasedOnly && !query) {
        status.textContent = visibleCount + ' Official Decapod Plugins · Explore by task';
      } else {
        const parts = ['Showing ' + visibleCount + ' of ' + allPluginCards.length];
        if (activeCategory !== 'all') parts.push(catLabel);
        if (purchasedOnly) parts.push('Purchased');
        status.textContent = parts.join(' · ');
      }
    }
  }

  function renderCatalogListings(listings) {
    const query = search ? search.value.trim().toLowerCase() : '';
    const partitioned = partitionVerifiedListings(listings);

    if (catalogStateBadge) {
      catalogStateBadge.textContent = catalogLoadError
        ? 'Snapshot unavailable (fail-closed)'
        : partitioned.catalog_state === 'empty'
          ? 'Informational preview · Release unavailable'
          : partitioned.verified_release_count + ' verified release(s) published';
    }

    if (freeSection && freeResults) {
      const freeMatches = filterListings(partitioned.verified_free, query);
      if (freeMatches.length > 0) {
        const frag = document.createDocumentFragment();
        for (const item of freeMatches) frag.append(buildListingCard(item));
        freeResults.replaceChildren(frag);
        freeSection.hidden = false;
      } else {
        freeResults.replaceChildren();
        freeSection.hidden = true;
      }
    }

    if (!results) return;

    if (catalogLoadError) {
      const errCard = element('article', '', 'empty-catalog-strip');
      errCard.dataset.catalogState = 'unavailable';
      errCard.append(
        element('span', 'Unavailable (fail-closed)', 'avail-badge avail-unavailable'),
        element('p', 'The published release snapshot could not be validated. No install or purchase actions are enabled.'),
      );
      results.replaceChildren(errCard);
      return;
    }

    if (!listings.length) {
      results.replaceChildren(buildEmptyCatalogStrip());
      return;
    }

    const paidAndOther = listings.filter(item => !(item.availability === 'available' && item.pricing_tier === 'free'));
    const matches = filterListings(paidAndOther, query);
    if (!matches.length) {
      const noneCard = element('article', '', 'empty-catalog-strip');
      noneCard.append(element('p', 'No catalog listings match that query. Clear the search filter to inspect all reviewed catalog states.'));
      results.replaceChildren(noneCard);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of matches) frag.append(buildListingCard(item));
    results.replaceChildren(frag);
  }

  const picker = document.getElementById('workflowPicker');
  const goal = document.getElementById('workflowGoal');
  const preview = document.getElementById('workflowPreview');
  if (picker && goal && preview) {
    for (const id of Object.keys(OFFICIAL_PLUGIN_CATALOG)) {
      const guide = pluginGuide(id);
      if (!guide) continue;
      const option = element('option', guide.title);
      option.value = id;
      goal.append(option);
    }
    function updateMatch() {
      document.getElementById('workflowName').textContent = OFFICIAL_PLUGIN_CATALOG[goal.value].name;
      document.getElementById('workflowSummary').textContent = pluginGuide(goal.value).description;
    }
    goal.value = 'official.handoff';
    goal.addEventListener('change', updateMatch);
    preview.addEventListener('click', () => openPluginDrawer(goal.value, preview));
    updateMatch();
    picker.hidden = false;
  }

  function renderGuide(id, action) {
    const host = document.getElementById('pluginGuide');
    if (!host) return;
    const guide = pluginGuide(id);
    host.replaceChildren();
    host.hidden = !guide;
    if (!guide) return;

    function command(label, text) {
      const bar = element('div', '', 'drawer-cli-bar');
      const button = element('button', 'Copy', 'btn-copy-id');
      button.type = 'button';
      button.setAttribute('aria-label', 'Copy ' + label.toLowerCase());
      button.addEventListener('click', async () => {
        button.textContent = await copyTextSafe(text) ? 'Copied' : 'Select text';
      });
      bar.append(element('code', text), button);
      host.append(element('strong', label), bar);
    }

    host.append(element('h3', guide.title), element('p', guide.description));
    if (id === 'official.handoff') {
      const demo = element('a', 'Try the one-word test in your browser →');
      demo.href = '/services/governed-ai-adoption/#one-word-test';
      host.append(demo);
    }
    command('Inspect the release', guide.inspect);
    if (!action.cta_disabled) {
      host.append(element('p', 'Use a configured Decapod Marketplace and the same GitHub account. After installation, run these commands in your project. Decapod checks access on each run.'));
      command('Check installed operations', guide.discover);
      command('Try sample data in a POSIX shell', guide.run);
    }
    const dm = element('a', 'ABAXI Studio');
    dm.href = 'https://abaxistudio.com/';
    const inspect = element('p');
    inspect.append('In ', dm, ', open Shop with the same GitHub account to review the installation and project settings. Use Decapod to verify the receipt from a run.');
    const help = element('a', 'Get help with ' + guide.service + ' →');
    help.href = guide.servicePath;
    host.append(inspect, help);
  }

  function renderDrawerContent(pluginId) {
    const meta = OFFICIAL_PLUGIN_CATALOG[pluginId];
    const action = resolvePluginCardActionState(pluginId, storefrontState, loadedListings);
    if (!meta || !action) return;

    const authed = isAuthenticated();
    setSvgUseHref(drawerIconUse, meta.icon);
    if (drawerCategory) drawerCategory.textContent = meta.categoryLabel;
    if (drawerTitle) drawerTitle.textContent = meta.name;
    if (drawerAccessBadge) {
      drawerAccessBadge.textContent = meta.accessLabel;
      drawerAccessBadge.className = 'tier-tag' + (meta.access === 'darkmatter-pro' ? ' tier-pro' : '');
    }
    if (drawerSummary) drawerSummary.textContent = meta.summary;
    renderGuide(pluginId, action);
    if (drawerCliId) drawerCliId.textContent = meta.id;
    if (drawerCopyBtn) drawerCopyBtn.textContent = 'Copy ID';
    if (drawerCopyInstallBtn) drawerCopyInstallBtn.textContent = 'Copy';

    showDrawerFeedback('');

    if (drawerActionCard) {
      drawerActionCard.classList.toggle('is-owned', action.mode === 'owned_active');
      drawerActionCard.classList.toggle('is-held', action.mode === 'owned_held');
    }

    if (drawerStatusPill) {
      if (action.badge_text) {
        drawerStatusPill.textContent = action.badge_text;
        drawerStatusPill.className = 'ownership-pill ' + action.badge_class;
        drawerStatusPill.hidden = false;
      } else {
        drawerStatusPill.textContent = '';
        drawerStatusPill.hidden = true;
      }
    }

    if (drawerPriceLabel) {
      drawerPriceLabel.textContent = action.mode === 'owned_active'
        ? '@' + storefrontState.github_login + ' · Active entitlement'
        : action.price_label;
    }

    // Reset dynamic action controls cleanly before showing the single right path.
    if (drawerGithubBtn) drawerGithubBtn.hidden = true;
    if (drawerCheckoutBtn) {
      drawerCheckoutBtn.hidden = true;
      drawerCheckoutBtn.disabled = false;
      drawerCheckoutBtn.textContent = 'Buy now';
    }
    if (drawerUpgradeProLink) drawerUpgradeProLink.hidden = true;
    if (drawerInstallBar) drawerInstallBar.hidden = true;
    if (drawerInstallCmd) drawerInstallCmd.textContent = '';

    if (action.mode === 'unavailable') {
      if (drawerActionCopy) drawerActionCopy.textContent = 'This release is unavailable. Check the listing again before acquiring or installing it.';
    } else if (action.mode === 'owned_held') {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = 'Owned by @' + storefrontState.github_login + '. This release is unavailable for installation. Check the library for updates.';
      }
    } else if (action.mode === 'owned_active') {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = meta.id === 'official.all-access'
          ? 'Run decapod marketplace library to find the individual plugins included with your account.'
          : 'Sign in to the CLI with decapod marketplace login as @' + storefrontState.github_login + ', then install on this device.';
      }
      if (action.install_cmd && drawerInstallBar && drawerInstallCmd) {
        drawerInstallCmd.textContent = action.install_cmd;
        drawerInstallBar.hidden = false;
      }
    } else if (!authed) {
      if (meta.pricing === 'free' || action.mode === 'free') {
        if (drawerActionCopy) {
          drawerActionCopy.textContent = meta.id === 'official.constitution'
            ? 'Included free with Decapod. Install through Decapod and inspect the release in ABAXI Studio without purchase.'
            : 'Included free with any GitHub account. Install through Decapod and inspect the release in ABAXI Studio.';
        }
        if (drawerGithubBtn) {
          drawerGithubBtn.href = buildGithubStartUrl('');
          drawerGithubBtn.hidden = false;
        }
        if (drawerGithubBtnLabel) {
          drawerGithubBtnLabel.textContent = 'Enable with GitHub';
        }
      } else if (action.sale_eligible) {
        if (drawerActionCopy) {
          drawerActionCopy.textContent = 'Install through Decapod and inspect the release in ABAXI Studio. ABAXI Studio Pro members save 20% automatically.';
        }
        if (drawerGithubBtn) {
          drawerGithubBtn.href = buildGithubStartUrl(meta.id);
          drawerGithubBtn.hidden = false;
        }
        if (drawerGithubBtnLabel) {
          drawerGithubBtnLabel.textContent = 'Continue with GitHub to buy';
        }
      } else {
        if (drawerActionCopy) {
          drawerActionCopy.textContent = 'Sign in with GitHub to check account eligibility and verified release availability. Purchase opens only when provider-backed sale eligibility is confirmed.';
        }
        if (drawerGithubBtn) {
          drawerGithubBtn.href = buildGithubStartUrl('');
          drawerGithubBtn.hidden = false;
        }
        if (drawerGithubBtnLabel) {
          drawerGithubBtnLabel.textContent = 'Sign in with GitHub';
        }
      }
    } else if (meta.pricing === 'free' || action.mode === 'free') {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = 'Signed in as @' + storefrontState.github_login + '. Claim this plugin before installing it.';
      }
      if (sessionCredentials && sessionCredentials.mode === 'pkce' && drawerCheckoutBtn) {
        drawerCheckoutBtn.hidden = false;
        drawerCheckoutBtn.disabled = false;
        drawerCheckoutBtn.textContent = 'Enable';
      }
    } else if (action.requires_pro_upgrade) {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = 'Signed in as @' + storefrontState.github_login + '. This plugin builds on shared Memoria and ABAXI Studio Pro (includes automatic 20% off Official plugins).';
      }
      if (drawerUpgradeProLink) drawerUpgradeProLink.hidden = false;
    } else if (!action.can_checkout_live) {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = 'Signed in as @' + storefrontState.github_login + '. Online purchase opens once a verified release, current quote, authorized price, and server checkout path are active.';
      }
      if (drawerCheckoutBtn) {
        drawerCheckoutBtn.hidden = true;
        drawerCheckoutBtn.disabled = true;
      }
    } else {
      if (drawerActionCopy) {
        drawerActionCopy.textContent = storefrontState.darkmatter_pro_active
          ? 'Signed in as @' + storefrontState.github_login + ' with ABAXI Studio Pro (20% discount applied automatically).'
          : 'Signed in as @' + storefrontState.github_login + '. Use the same account in Decapod and ABAXI Studio.';
      }
      if (drawerCheckoutBtn) {
        drawerCheckoutBtn.hidden = false;
        drawerCheckoutBtn.disabled = false;
        drawerCheckoutBtn.textContent = action.has_quote
          ? 'Buy now · ' + action.price_label.replace(' (20% Pro off)', '')
          : 'Buy now';
      }
    }

    if (drawerHighlights) {
      const frag = document.createDocumentFragment();
      for (const line of meta.highlights) frag.append(element('li', line));
      drawerHighlights.replaceChildren(frag);
    }

    if (drawerChips) {
      const frag = document.createDocumentFragment();
      for (const chip of meta.chips) frag.append(element('span', chip, 'drawer-chip'));
      drawerChips.replaceChildren(frag);
    }
  }

  function openPluginDrawer(pluginId, triggerEl = null) {
    if (!Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, pluginId) || !drawer || !drawerBackdrop) return;
    lastTriggerEl = triggerEl || document.activeElement;
    activeDrawerPluginId = pluginId;
    renderDrawerContent(pluginId);

    drawer.hidden = false;
    drawer.scrollTop = 0;
    drawerBackdrop.hidden = false;
    document.body.classList.add('drawer-open');
    if (drawerCloseBtn) drawerCloseBtn.focus();
  }

  function closePluginDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    document.body.classList.remove('drawer-open');
    activeDrawerPluginId = null;
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') lastTriggerEl.focus();
  }

  function applyStorefrontState(nextState) {
    // Both transports already normalize the library. Parsing it twice loses owned entries.
    storefrontState = nextState;
    renderAccountHeader();
    renderAllCards();
    setSpotlight(activeSpotlightId);
    filterPluginCards();
    if (activeDrawerPluginId) renderDrawerContent(activeDrawerPluginId);
  }

  function setCategory(cat) {
    activeCategory = CATEGORY_LABELS[cat] ? cat : 'all';
    purchasedOnly = false;
    for (const btn of categoryButtons) {
      const isMatch = btn.dataset.category === activeCategory;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    }
    if (purchasedFilterBtn) {
      purchasedFilterBtn.classList.remove('is-active');
      purchasedFilterBtn.setAttribute('aria-pressed', 'false');
    }
    filterPluginCards();
  }

  function togglePurchasedFilter() {
    purchasedOnly = !purchasedOnly;
    if (purchasedOnly) {
      activeCategory = 'all';
      for (const btn of categoryButtons) {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      }
    } else {
      for (const btn of categoryButtons) {
        const isAll = btn.dataset.category === 'all';
        btn.classList.toggle('is-active', isAll);
        btn.setAttribute('aria-pressed', String(isAll));
      }
    }
    if (purchasedFilterBtn) {
      purchasedFilterBtn.classList.toggle('is-active', purchasedOnly);
      purchasedFilterBtn.setAttribute('aria-pressed', String(purchasedOnly));
    }
    filterPluginCards();
  }

  function renderAll() {
    renderAccountHeader();
    renderAllCards();
    setSpotlight(activeSpotlightId);
    filterPluginCards();
    renderCatalogListings(loadedListings);
    if (activeDrawerPluginId) renderDrawerContent(activeDrawerPluginId);
  }

  // Wire Category & Purchased Filters
  for (const btn of categoryButtons) {
    btn.addEventListener('click', () => setCategory(btn.dataset.category || 'all'));
  }
  if (purchasedFilterBtn) {
    purchasedFilterBtn.addEventListener('click', togglePurchasedFilter);
  }

  // Wire Sign-In anchors to launch live PKCE GitHub OAuth (with static /auth fallback href)
  if (githubSignInBtn) {
    githubSignInBtn.addEventListener('click', event => {
      event.preventDefault();
      beginGithubSignIn('');
    });
  }
  if (emptyFilterSignIn) {
    emptyFilterSignIn.addEventListener('click', event => {
      event.preventDefault();
      beginGithubSignIn('');
    });
  }
  if (drawerGithubBtn) {
    drawerGithubBtn.addEventListener('click', event => {
      event.preventDefault();
      beginGithubSignIn(activeDrawerPluginId || '');
    });
  }

  // Wire Spotlight Tabs & Spotlight Buttons
  for (const tab of spotlightTabs) {
    tab.addEventListener('click', () => setSpotlight(tab.dataset.spotlight || 'official.constitution'));
  }
  if (spotlightDetailsBtn) {
    spotlightDetailsBtn.addEventListener('click', () => {
      openPluginDrawer(spotlightDetailsBtn.dataset.openPlugin || activeSpotlightId, spotlightDetailsBtn);
    });
  }
  if (spotlightPrimaryAction) {
    spotlightPrimaryAction.addEventListener('click', event => {
      event.preventDefault();
      const id = spotlightPrimaryAction.dataset.openPlugin || activeSpotlightId;
      const action = resolvePluginCardActionState(id, storefrontState, loadedListings);
      if (isAuthenticated() || isAlwaysFreePlugin(id) || !action || !action.sale_eligible) {
        openPluginDrawer(id, spotlightPrimaryAction);
      } else {
        beginGithubSignIn(id);
      }
    });
  }
  if (allAccessBuyBtn) {
    allAccessBuyBtn.addEventListener('click', event => {
      event.preventDefault();
      const action = resolvePluginCardActionState('official.all-access', storefrontState, loadedListings);
      if (isAuthenticated() || !action || !action.sale_eligible) {
        openPluginDrawer('official.all-access', allAccessBuyBtn);
      } else {
        beginGithubSignIn('official.all-access');
      }
    });
  }

  // Wire Popular Rail Rows & CTAs
  for (const row of railItems) {
    const id = row.dataset.railPlugin || '';
    const cta = row.querySelector('[data-rail-cta]');
    if (cta) {
      cta.addEventListener('click', event => {
        event.stopPropagation();
        event.preventDefault();
        const action = resolvePluginCardActionState(id, storefrontState, loadedListings);
        if (isAuthenticated() || isAlwaysFreePlugin(id) || !action || !action.sale_eligible) {
          openPluginDrawer(id, cta);
        } else {
          beginGithubSignIn(id);
        }
      });
    }
    row.addEventListener('click', () => openPluginDrawer(id, row));
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPluginDrawer(id, row);
      }
    });
  }

  // Wire Cards & CTAs
  for (const card of allPluginCards) {
    const id = card.dataset.pluginId || '';
    const cta = card.querySelector('[data-card-cta]');
    if (cta) {
      cta.addEventListener('click', event => {
        event.stopPropagation();
        event.preventDefault();
        const action = resolvePluginCardActionState(id, storefrontState, loadedListings);
        if (isAuthenticated() || isAlwaysFreePlugin(id) || !action || !action.sale_eligible) {
          openPluginDrawer(id, cta);
        } else {
          beginGithubSignIn(id);
        }
      });
    }
    card.addEventListener('click', () => openPluginDrawer(id, card));
    card.setAttribute('tabindex', '0');
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPluginDrawer(id, card);
      }
    });
  }

  // Wire Search, Clear, Reset & '/' Shortcut
  if (search) {
    search.addEventListener('input', () => {
      filterPluginCards();
      renderCatalogListings(loadedListings);
    });
  }
  if (searchClearBtn && search) {
    searchClearBtn.addEventListener('click', () => {
      search.value = '';
      filterPluginCards();
      renderCatalogListings(loadedListings);
      search.focus();
    });
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      if (search) search.value = '';
      setCategory('all');
      renderCatalogListings(loadedListings);
    });
  }

  // Wire Sign Out & Drawer Checkout
  if (accountSignOutBtn) {
    accountSignOutBtn.addEventListener('click', async () => {
      await revokeAuthSession();
      sessionCredentials = null;
      applyStorefrontState(null);
      if (isLivePublicOrigin()) {
        try {
          const cfg = await fetchRuntimeConfig();
          if (cfg && cfg.storefront_state_enabled) {
            const anon = await fetchProxyStorefrontState();
            if (anon) applyStorefrontState(anon);
          }
        } catch {
          // Keep signed-out static fallback cleanly.
        }
      }
    });
  }
  if (drawerCheckoutBtn) {
    drawerCheckoutBtn.addEventListener('click', () => {
      if (activeDrawerPluginId) executeStorefrontCheckout(activeDrawerPluginId);
    });
  }

  // Wire Drawer Close & Copy Buttons
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closePluginDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closePluginDrawer);
  if (drawerCopyBtn && drawerCliId) {
    drawerCopyBtn.addEventListener('click', async () => {
      drawerCopyBtn.textContent = await copyTextSafe(drawerCliId.textContent || '') ? 'Copied' : 'Select text';
      setTimeout(() => { if (drawerCopyBtn) drawerCopyBtn.textContent = 'Copy ID'; }, 1400);
    });
  }
  if (drawerCopyInstallBtn && drawerInstallCmd) {
    drawerCopyInstallBtn.addEventListener('click', async () => {
      drawerCopyInstallBtn.textContent = await copyTextSafe(drawerInstallCmd.textContent || '') ? 'Copied' : 'Select text';
      setTimeout(() => { if (drawerCopyInstallBtn) drawerCopyInstallBtn.textContent = 'Copy'; }, 1400);
    });
  }

  // Global keyboard shortcuts ('/' focuses search, Escape closes drawer)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer && !drawer.hidden) {
      closePluginDrawer();
      return;
    }
    if (drawer && !drawer.hidden) {
      if (event.key === 'Tab') {
        const controls = [...drawer.querySelectorAll('a[href], button:not([disabled])')].filter(node => node.getClientRects().length);
        const first = controls[0];
        const last = controls.at(-1);
        if (first && last && document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      return;
    }
    if (event.key === '/' && search && document.activeElement !== search &&
        !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) {
      event.preventDefault();
      search.focus();
    }
  });

  // Auto-open deep-linked plugin drawer or developer-spec section
  function checkHashNavigation() {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && !hash.includes('=') && Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, hash)) {
      openPluginDrawer(hash);
      return;
    }
    if (devSpecDrawer && (hash === 'buyer-flow' || hash === 'guarantees' || hash === 'availabilityStates' || hash === 'release')) {
      devSpecDrawer.open = true;
    }
  }
  window.addEventListener('hashchange', checkHashNavigation);

  // Boot: handle GitHub OAuth PKCE ?code= (or #auth_code=) callback, ?buy=<id> intent, and live runtime config
  async function hydrateAuthAndOffers() {
    const boot = extractAuthBootstrapParams(window.location.search, window.location.hash);
    const pendingFlow = safeSessionGet(PKCE_FLOW_STORAGE_KEY);

    if (boot.had_auth_fragment || boot.had_auth_query || boot.buy_plugin_id || boot.rejected_buy) {
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // Ignore history restrictions in sandboxed environments.
      }
    }

    const buyTarget = boot.buy_plugin_id ||
      (pendingFlow && typeof pendingFlow.buy_plugin_id === 'string' && OFFICIAL_PLUGIN_CATALOG[pendingFlow.buy_plugin_id] ? pendingFlow.buy_plugin_id : '');
    if (boot.rejected_buy) {
      const notice = document.querySelector('#purchaseScopeNotice');
      if (notice) notice.hidden = false;
    } else if (buyTarget && Object.hasOwn(OFFICIAL_PLUGIN_CATALOG, buyTarget)) {
      openPluginDrawer(buyTarget);
    } else {
      checkHashNavigation();
    }

    if (boot.oauth_error) {
      safeSessionRemove(PKCE_FLOW_STORAGE_KEY);
      return;
    }

    if (boot.auth_code) {
      if (boot.code_source === 'query_code') {
        const validFlow = Boolean(
          pendingFlow &&
          pendingFlow.version === 1 &&
          pendingFlow.origin === API_ORIGIN &&
          Number.isSafeInteger(pendingFlow.expires) &&
          pendingFlow.expires > nowSec() &&
          PKCE_HASH_PATTERN.test(pendingFlow.verifier || '') &&
          (!pendingFlow.nonce || pendingFlow.nonce === boot.login_nonce),
        );
        safeSessionRemove(PKCE_FLOW_STORAGE_KEY);
        if (validFlow) {
          try {
            const cfg = await fetchRuntimeConfig();
            const creds = cfg ? await exchangePkceCode(boot.auth_code, pendingFlow.verifier, cfg) : null;
            if (creds) {
              sessionCredentials = creds;
              const authedState = await fetchLiveStorefrontState();
              if (authedState) applyStorefrontState(authedState);
            }
          } catch {
            // Fail closed cleanly without breaking static browsing.
          }
        }
      } else {
        try {
          const creds = await exchangeAuthCode(boot.auth_code);
          if (creds) {
            sessionCredentials = creds;
            const authedState = await fetchLiveStorefrontState();
            if (authedState) applyStorefrontState(authedState);
          }
        } catch {
          // Fail closed cleanly without breaking static browsing.
        }
      }
      return;
    }

    const storedSession = safeSessionGet(PKCE_SESSION_STORAGE_KEY);
    if (storedSession &&
        storedSession.version === 1 &&
        storedSession.project_origin === API_ORIGIN &&
        typeof storedSession.access_token === 'string' &&
        storedSession.access_token.length > 0 &&
        Number.isSafeInteger(storedSession.expires_at) &&
        storedSession.expires_at > nowSec() + 15) {
      sessionCredentials = {
        mode: 'pkce',
        access_token: storedSession.access_token,
        refresh_token: null,
        session_id: null,
        expires_at: storedSession.expires_at,
        project_origin: storedSession.project_origin,
      };
      try {
        const authedState = await fetchLiveStorefrontState();
        if (authedState) applyStorefrontState(authedState);
      } catch {
        // Keep static browsing instant if verification fails.
      }
      return;
    }

    if (storedSession) safeSessionRemove(PKCE_SESSION_STORAGE_KEY);

    if (isLivePublicOrigin()) {
      try {
        const cfg = await fetchRuntimeConfig();
        if (cfg && cfg.storefront_state_enabled) {
          const liveState = await fetchProxyStorefrontState();
          if (liveState) applyStorefrontState(liveState);
        }
      } catch {
        // Keep static storefront instant if API is unreachable.
      }
    }
  }

  // Expose read-only inspection & deterministic test harness hook
  globalThis.__DECAPOD_MARKETPLACE_STORE = Object.freeze({
    applyState: (payload) => applyStorefrontState(normalizeStorefrontState(payload)),
    applyAuthoritativeSession: (payload) => applyStorefrontState(normalizeStorefrontState(payload)),
    setAccessTokenForTest: (token, mode = 'proxy') => {
      sessionCredentials = token ? { mode, access_token: String(token), refresh_token: null, session_id: null } : null;
    },
    getState: () => storefrontState,
    getSession: () => (isAuthenticated() ? storefrontState : null),
    openPluginDrawer: (id) => openPluginDrawer(id),
    closePluginDrawer: () => closePluginDrawer(),
    executeCheckout: (id) => executeStorefrontCheckout(id),
    beginGithubSignIn: (id) => beginGithubSignIn(id),
    buildGithubStartUrl,
    extractAuthBootstrapParams,
    normalizeEdgeMarketplaceState,
  });

  renderAll();
  hydrateAuthAndOffers();

  fetch('/marketplace/catalog.json', { credentials: 'omit', cache: 'no-store', redirect: 'error' })
    .then(r => {
      if (r.status !== 200) throw Error('status');
      return r.text();
    })
    .then(text => {
      loadedListings = readCatalog(text);
      catalogLoadError = null;
      renderAll();
    })
    .catch(err => {
      loadedListings = [];
      catalogLoadError = err instanceof Error ? err.message : 'unavailable';
      renderAll();
    });
}

if (typeof document !== 'undefined') {
  mountStorefront();
}
