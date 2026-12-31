import { relatedWorkflow } from '../marketplace/workflows.mjs';
// Progressive enhancement for Decapod Labs Services storefront and offer pages.
// Strict DOM construction using document.createElement and textContent only.

import {
  ALLOWED_TIERS,
  SERVICES_CATALOG_SCHEMA,
  describeOfferPurchaseGate,
  findServiceOffer,
  parseCheckoutReturnParams,
  readServicesCatalog,
  validateQuoteId,
} from './catalog.mjs';

export const SERVICES_API_ORIGIN = 'https://api.decapodlabs.ai';
export const SERVICES_SITE_ORIGIN = 'https://decapodlabs.ai';
export const SERVICES_ONBOARDING_PREFIX = '/functions/v1/decapod-onboarding';
export const SERVICES_LIVE_API_URL = SERVICES_API_ORIGIN + '/services/catalog';
export const SERVICES_STATIC_CATALOG_URL = '/services/catalog.json';

export const SERVICES_ENDPOINTS = Object.freeze({
  liveCatalog: SERVICES_LIVE_API_URL,
  onboardingConfig: SERVICES_API_ORIGIN + SERVICES_ONBOARDING_PREFIX + '/config?include_auth_providers=true',
  githubAuthStart: SERVICES_API_ORIGIN + '/auth',
  pkceTokenExchange: SERVICES_API_ORIGIN + '/auth/v1/token?grant_type=pkce',
  quoteVerify: SERVICES_API_ORIGIN + '/services/checkout/quote',
  checkoutCreate: SERVICES_API_ORIGIN + '/services/checkout/session',
  checkoutStatus: SERVICES_API_ORIGIN + '/services/checkout/status',
});

export const TRUSTED_SERVICE_CHECKOUT_HOSTS = Object.freeze([
  'checkout.stripe.com',
  'invoice.stripe.com',
  'billing.stripe.com',
  'pay.stripe.com',
]);

const PKCE_HASH_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const PKCE_FLOW_STORAGE_KEY = 'decapod.services.pkce_flow.v1';
const PKCE_SESSION_STORAGE_KEY = 'decapod.services.pkce_session.v1';
const PENDING_PURCHASE_STORAGE_KEY = 'decapod.services.pending_purchase.v1';
const ACTIVE_PURCHASE_STORAGE_KEY = 'decapod.services.active_purchase.v1';
const PKCE_FLOW_TTL_SEC = 900;
const PURCHASE_INTENT_TTL_SEC = 1800;

function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function nowSec(nowMs = Date.now()) {
  return Math.floor(nowMs / 1000);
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

function createStorageAdapter(customStorage = null) {
  const store = customStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  return {
    get(key) {
      if (!store || typeof store.getItem !== 'function') return null;
      try {
        const raw = store.getItem(key);
        if (!raw || raw.length > 16384) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      if (!store || typeof store.setItem !== 'function') return;
      try {
        store.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore restricted storage contexts.
      }
    },
    remove(key) {
      if (!store || typeof store.removeItem !== 'function') return;
      try {
        store.removeItem(key);
      } catch {
        // Ignore restricted storage contexts.
      }
    },
  };
}

export function isAllowedServiceCheckoutUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl || rawUrl.length > 4096 || /[\s\u0000-\u001f\u007f]/.test(rawUrl)) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
  return TRUSTED_SERVICE_CHECKOUT_HOSTS.includes(parsed.hostname.toLowerCase());
}

export function sanitizeServiceCheckoutUrl(rawUrl) {
  return isAllowedServiceCheckoutUrl(rawUrl) ? new URL(rawUrl).toString() : null;
}

export function deriveServiceIdempotencyKey(serviceId, quoteId) {
  const cleanService = typeof serviceId === 'string' && /^svc\.[a-z0-9-]+$/.test(serviceId.trim()) ? serviceId.trim() : '';
  const cleanQuote = validateQuoteId(quoteId);
  if (!cleanService || !cleanQuote) return '';
  return 'svc_idem:' + cleanService + ':' + cleanQuote;
}

export function buildServicesGithubStartUrl(offerSlug, quoteId = '', pkce = null) {
  const cleanSlug = typeof offerSlug === 'string' && /^[a-z0-9-]+$/.test(offerSlug.trim()) ? offerSlug.trim() : '';
  const returnPath = cleanSlug ? '/services/' + cleanSlug + '/' : '/services/';
  const returnUrl = new URL(returnPath, SERVICES_SITE_ORIGIN);
  if (pkce && typeof pkce.nonce === 'string' && PKCE_HASH_PATTERN.test(pkce.nonce)) {
    returnUrl.searchParams.set('login_nonce', pkce.nonce);
  }
  const cleanQuote = validateQuoteId(quoteId);
  if (cleanQuote) {
    returnUrl.searchParams.set('quote', cleanQuote);
    returnUrl.searchParams.set('resume_checkout', '1');
  }
  const params = new URLSearchParams();
  params.set('provider', 'github');
  params.set('return_to', returnUrl.href);
  if (pkce && typeof pkce.codeChallenge === 'string' && PKCE_HASH_PATTERN.test(pkce.codeChallenge)) {
    params.set('code_challenge', pkce.codeChallenge);
    params.set('code_challenge_method', 's256');
  }
  return SERVICES_ENDPOINTS.githubAuthStart + '?' + params.toString();
}

export function extractServicesAuthBootstrapParams(search = '') {
  const params = new URLSearchParams(typeof search === 'string' ? search : '');
  const code = (params.get('code') || '').trim();
  const rawNonce = (params.get('login_nonce') || '').trim();
  const loginNonce = PKCE_HASH_PATTERN.test(rawNonce) ? rawNonce : '';
  const oauthError = (params.get('error') || '').trim();
  const quoteId = validateQuoteId(params.get('quote') || '');
  const resumeCheckout = params.get('resume_checkout') === '1';
  const continuation = (params.get('continuation') || '').trim();

  return Object.freeze({
    code,
    login_nonce: loginNonce,
    oauth_error: oauthError,
    quote_id: quoteId,
    resume_checkout: resumeCheckout,
    continuation: /^[A-Za-z0-9._-]{8,128}$/.test(continuation) ? continuation : '',
    had_auth_query: Boolean(code || rawNonce || oauthError || resumeCheckout),
  });
}

/**
 * Validates that the server-returned assessment quote binds identity, service,
 * scope, capacity, terms, exact USD amount, status, and non-expired deadline
 * before any checkout or invoice session may be initiated.
 */
export function validateServerServiceQuote(quote, offer, expectedQuoteId, nowMs = Date.now()) {
  if (!quote || typeof quote !== 'object' || Array.isArray(quote)) {
    return Object.freeze({ valid: false, reason: 'invalid_quote_payload', quote: null });
  }
  if (!offer || typeof offer !== 'object') {
    return Object.freeze({ valid: false, reason: 'invalid_service_offer', quote: null });
  }
  const cleanExpected = validateQuoteId(expectedQuoteId);
  const returnedQuoteId = validateQuoteId(typeof quote.quote_id === 'string' ? quote.quote_id : '');
  if (!cleanExpected || returnedQuoteId !== cleanExpected) {
    return Object.freeze({ valid: false, reason: 'quote_id_mismatch', quote: null });
  }
  if (quote.service_id !== offer.id) {
    return Object.freeze({ valid: false, reason: 'service_mismatch', quote: null });
  }
  const status = typeof quote.status === 'string' ? quote.status.trim().toLowerCase() : '';
  if (status === 'expired') {
    return Object.freeze({ valid: false, reason: 'quote_expired', quote: null });
  }
  if (status === 'canceled' || status === 'revoked') {
    return Object.freeze({ valid: false, reason: 'quote_canceled', quote: null });
  }
  if (!['approved', 'open', 'ready'].includes(status)) {
    return Object.freeze({ valid: false, reason: 'quote_not_approved', quote: null });
  }
  const currency = typeof quote.currency === 'string' ? quote.currency.trim().toUpperCase() : '';
  if (currency !== 'USD') {
    return Object.freeze({ valid: false, reason: 'currency_mismatch', quote: null });
  }
  if (!Number.isSafeInteger(quote.amount_cents) || quote.amount_cents !== offer.starting_price_cents) {
    return Object.freeze({ valid: false, reason: 'amount_mismatch', quote: null });
  }
  const buyerIdentity = typeof quote.buyer_identity === 'string' && quote.buyer_identity.trim()
    ? quote.buyer_identity.trim()
    : (typeof quote.account_id === 'string' && quote.account_id.trim() ? quote.account_id.trim() : '');
  if (!buyerIdentity) {
    return Object.freeze({ valid: false, reason: 'missing_buyer_identity', quote: null });
  }
  const scope = typeof quote.scope === 'string' ? quote.scope.trim() : '';
  if (!scope) {
    return Object.freeze({ valid: false, reason: 'missing_scope_binding', quote: null });
  }
  if (quote.capacity_confirmed !== true) {
    return Object.freeze({ valid: false, reason: 'capacity_not_confirmed', quote: null });
  }
  const termsBound = Boolean(
    quote.terms_bound === true ||
    (typeof quote.terms_version === 'string' && quote.terms_version.trim().length > 0),
  );
  if (!termsBound) {
    return Object.freeze({ valid: false, reason: 'terms_not_bound', quote: null });
  }
  const expiresMs = typeof quote.expires_at === 'string' ? Date.parse(quote.expires_at) : NaN;
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    return Object.freeze({ valid: false, reason: 'quote_expired', quote: null });
  }
  const engagementId = typeof quote.engagement_id === 'string' && quote.engagement_id.trim()
    ? quote.engagement_id.trim()
    : null;
  const handoffUrl = sanitizeServiceCheckoutUrl(quote.checkout_url || quote.invoice_url || '');

  return Object.freeze({
    valid: true,
    reason: 'ok',
    quote: Object.freeze({
      quote_id: returnedQuoteId,
      service_id: offer.id,
      status,
      currency: 'USD',
      amount_cents: quote.amount_cents,
      buyer_identity: buyerIdentity,
      scope,
      capacity_confirmed: true,
      terms_version: typeof quote.terms_version === 'string' ? quote.terms_version.trim() : 'bound',
      expires_at: quote.expires_at,
      engagement_id: engagementId,
      handoff_url: handoffUrl,
    }),
  });
}

function normalizeTrustedEndpointUrl(raw, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = new URL(raw.trim(), SERVICES_API_ORIGIN);
    if (parsed.protocol === 'https:' && parsed.origin === SERVICES_API_ORIGIN && !parsed.username && !parsed.password) {
      return parsed.href;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function normalizeLiveCatalogResponse(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return Object.freeze({
      available: false,
      live_checkout_enabled: false,
      catalog_version: '',
      offers: Object.freeze({}),
      endpoints: Object.freeze({
        quote: SERVICES_ENDPOINTS.quoteVerify,
        checkout: SERVICES_ENDPOINTS.checkoutCreate,
        status: SERVICES_ENDPOINTS.checkoutStatus,
      }),
      reason: 'invalid_live_payload',
    });
  }
  if (payload.schema !== SERVICES_CATALOG_SCHEMA) {
    return Object.freeze({
      available: false,
      live_checkout_enabled: false,
      catalog_version: '',
      offers: Object.freeze({}),
      endpoints: Object.freeze({
        quote: SERVICES_ENDPOINTS.quoteVerify,
        checkout: SERVICES_ENDPOINTS.checkoutCreate,
        status: SERVICES_ENDPOINTS.checkoutStatus,
      }),
      reason: 'schema_mismatch',
    });
  }
  const offersMap = Object.create(null);
  if (Array.isArray(payload.offers)) {
    for (const item of payload.offers) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
      const id = item.id.trim();
      if (!/^svc\.[a-z0-9-]+$/.test(id)) continue;
      offersMap[id] = Object.freeze({
        id,
        checkout_enabled: item.checkout_enabled === true,
        capacity_open: item.capacity_open !== false,
        next_window: typeof item.next_window === 'string' && !/[<>]/.test(item.next_window)
          ? item.next_window.trim().slice(0, 80)
          : '',
      });
    }
  }
  const rawEndpoints = payload.endpoints && typeof payload.endpoints === 'object' ? payload.endpoints : {};
  return Object.freeze({
    available: true,
    live_checkout_enabled: payload.live_checkout_enabled === true,
    catalog_version: typeof payload.catalog_version === 'string' ? payload.catalog_version.trim().slice(0, 64) : '',
    offers: Object.freeze(offersMap),
    endpoints: Object.freeze({
      quote: normalizeTrustedEndpointUrl(rawEndpoints.quote, SERVICES_ENDPOINTS.quoteVerify),
      checkout: normalizeTrustedEndpointUrl(rawEndpoints.checkout, SERVICES_ENDPOINTS.checkoutCreate),
      status: normalizeTrustedEndpointUrl(rawEndpoints.status, SERVICES_ENDPOINTS.checkoutStatus),
    }),
    reason: 'ok',
  });
}

export function evaluateAssessmentGateSubmission(offer, input, liveState) {
  const gate = describeOfferPurchaseGate(offer, liveState);
  const errors = [];
  const termsAccepted = Boolean(input && input.termsAccepted === true);
  const capacityConfirmed = Boolean(input && input.capacityConfirmed === true);
  const quoteId = validateQuoteId(input && typeof input.quoteId === 'string' ? input.quoteId : '');

  if (!gate.requires_terms_and_capacity) {
    errors.push('This service requires an executed SOW or agreement before payment.');
  }
  if (!termsAccepted) {
    errors.push('Confirm acceptance of scope, exclusions, and software/IP separation terms.');
  }
  if (!capacityConfirmed) {
    errors.push('Confirm that engagement capacity and start window have been verified with Decapod Labs.');
  }
  if (!quoteId) {
    errors.push('Enter a valid server-approved Quote ID (4-64 letters, digits, hyphens, or underscores).');
  }
  if (!gate.live_checkout_ready) {
    errors.push(gate.checkout_blocked_reason);
  }

  return Object.freeze({
    allowed: errors.length === 0,
    quote_id: quoteId,
    gate,
    errors: Object.freeze(errors),
    fallback_href: offer.consultation_path,
  });
}

export function filterOffersByTier(offers, tier) {
  if (!Array.isArray(offers)) return [];
  if (!tier || tier === 'all') return offers;
  if (!ALLOWED_TIERS.includes(tier)) return offers;
  return offers.filter(item => item && item.tier === tier);
}

export function buildConsultationHref(slug, quoteId = '') {
  const cleanSlug = typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug.trim()) ? slug.trim() : '';
  const params = new URLSearchParams();
  if (cleanSlug) params.set('service', cleanSlug);
  const cleanQuote = validateQuoteId(quoteId);
  if (cleanQuote) params.set('quote', cleanQuote);
  const qs = params.toString();
  return qs ? '/contact/?' + qs : '/contact/';
}

/**
 * Deterministic controller for authenticated Services assessment checkout:
 * preserves purchase intent across GitHub PKCE login, validates server-bound quotes,
 * hands off to verified HTTPS Stripe Checkout or invoice URLs (never routing eligible
 * submissions to /contact/), enforces single-purchase idempotency across reload and
 * double-click, polls pending status, and recovers after dropped browser returns.
 */
export function createServicesCheckoutController(deps = {}) {
  const fetchFn = deps.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const storage = createStorageAdapter(deps.storage || null);
  const navigateFn = deps.navigate || ((url) => {
    if (typeof window !== 'undefined' && window.location && typeof window.location.assign === 'function') {
      window.location.assign(url);
    }
  });
  const nowFn = deps.now || (() => Date.now());
  const sleepFn = deps.sleep || ((ms) => new Promise(resolve => setTimeout(resolve, ms)));
  const maxPollAttempts = Number.isInteger(deps.maxPollAttempts) && deps.maxPollAttempts > 0 ? deps.maxPollAttempts : 12;
  const pollIntervalMs = Number.isInteger(deps.pollIntervalMs) && deps.pollIntervalMs >= 0 ? deps.pollIntervalMs : 2000;

  let runtimeConfig = null;
  let inFlightPromise = null;

  function readActiveSession() {
    const stored = storage.get(PKCE_SESSION_STORAGE_KEY);
    if (!stored || stored.version !== 1 || stored.project_origin !== SERVICES_API_ORIGIN) return null;
    if (typeof stored.access_token !== 'string' || !stored.access_token || /\s/.test(stored.access_token)) return null;
    if (!Number.isSafeInteger(stored.expires_at) || stored.expires_at <= nowSec(nowFn()) + 15) {
      storage.remove(PKCE_SESSION_STORAGE_KEY);
      return null;
    }
    return stored;
  }

  function readPendingPurchase(serviceId = '') {
    const rec = storage.get(PENDING_PURCHASE_STORAGE_KEY);
    if (!rec || rec.version !== 1) return null;
    if (!Number.isSafeInteger(rec.expires_at) || rec.expires_at <= nowSec(nowFn())) {
      storage.remove(PENDING_PURCHASE_STORAGE_KEY);
      return null;
    }
    if (serviceId && rec.service_id !== serviceId) return null;
    return rec;
  }

  function readActivePurchase(serviceId = '') {
    const rec = storage.get(ACTIVE_PURCHASE_STORAGE_KEY);
    if (!rec || rec.version !== 1) return null;
    if (serviceId && rec.service_id !== serviceId) return null;
    return rec;
  }

  function saveActivePurchase(record) {
    storage.set(ACTIVE_PURCHASE_STORAGE_KEY, {
      version: 1,
      service_id: record.service_id,
      service_slug: record.service_slug,
      quote_id: record.quote_id,
      idempotency_key: record.idempotency_key,
      order_id: record.order_id || null,
      continuation: record.continuation || null,
      engagement_id: record.engagement_id || null,
      checkout_url: record.checkout_url || null,
      status: record.status || 'pending',
      updated_at: nowSec(nowFn()),
    });
  }

  async function fetchRuntimeConfig() {
    if (runtimeConfig && runtimeConfig.publishable_key) return runtimeConfig;
    if (!fetchFn) return null;
    const resp = await fetchFn(SERVICES_ENDPOINTS.onboardingConfig, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
    });
    if (!resp || resp.status !== 200) return null;
    const data = await resp.json().catch(() => null);
    if (!data || typeof data !== 'object' || typeof data.publishable_key !== 'string' || !data.publishable_key) {
      return null;
    }
    runtimeConfig = Object.freeze({
      project_origin: SERVICES_API_ORIGIN,
      publishable_key: data.publishable_key,
    });
    return runtimeConfig;
  }

  async function beginGithubSignIn(offer, quoteId, input) {
    const verifier = randomPkceSecret();
    const nonce = randomPkceSecret();
    const codeChallenge = await sha256Base64Url(verifier);
    const idempotencyKey = deriveServiceIdempotencyKey(offer.id, quoteId);

    storage.set(PKCE_FLOW_STORAGE_KEY, {
      version: 1,
      verifier,
      nonce,
      service_id: offer.id,
      service_slug: offer.slug,
      quote_id: quoteId,
      origin: SERVICES_API_ORIGIN,
      expires: nowSec(nowFn()) + PKCE_FLOW_TTL_SEC,
    });
    storage.set(PENDING_PURCHASE_STORAGE_KEY, {
      version: 1,
      service_id: offer.id,
      service_slug: offer.slug,
      quote_id: quoteId,
      terms_accepted: Boolean(input && input.termsAccepted === true),
      capacity_confirmed: Boolean(input && input.capacityConfirmed === true),
      idempotency_key: idempotencyKey,
      saved_at: nowSec(nowFn()),
      expires_at: nowSec(nowFn()) + PURCHASE_INTENT_TTL_SEC,
    });

    const authUrl = buildServicesGithubStartUrl(offer.slug, quoteId, { nonce, codeChallenge });
    navigateFn(authUrl);
    return Object.freeze({
      outcome: 'auth_redirect',
      auth_url: authUrl,
      quote_id: quoteId,
      idempotency_key: idempotencyKey,
    });
  }

  async function completeAuthCallbackIfPresent(search = '') {
    const boot = extractServicesAuthBootstrapParams(search);
    if (boot.oauth_error) {
      storage.remove(PKCE_FLOW_STORAGE_KEY);
      return Object.freeze({ status: 'oauth_error', error: boot.oauth_error, boot });
    }
    if (!boot.code) {
      return Object.freeze({ status: 'none', session: readActiveSession(), boot });
    }
    const pendingFlow = storage.get(PKCE_FLOW_STORAGE_KEY);
    storage.remove(PKCE_FLOW_STORAGE_KEY);
    const validFlow = Boolean(
      pendingFlow &&
      pendingFlow.version === 1 &&
      pendingFlow.origin === SERVICES_API_ORIGIN &&
      Number.isSafeInteger(pendingFlow.expires) &&
      pendingFlow.expires > nowSec(nowFn()) &&
      PKCE_HASH_PATTERN.test(pendingFlow.verifier || '') &&
      (!pendingFlow.nonce || pendingFlow.nonce === boot.login_nonce),
    );
    if (!validFlow || !fetchFn) {
      return Object.freeze({ status: 'invalid_flow', session: null, boot });
    }
    const cfg = await fetchRuntimeConfig();
    if (!cfg || !cfg.publishable_key) {
      return Object.freeze({ status: 'config_unavailable', session: null, boot });
    }
    const resp = await fetchFn(SERVICES_ENDPOINTS.pkceTokenExchange, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        apikey: cfg.publishable_key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ auth_code: boot.code, code_verifier: pendingFlow.verifier }),
    });
    if (!resp || resp.status !== 200) {
      return Object.freeze({ status: 'exchange_failed', session: null, boot });
    }
    const data = await resp.json().catch(() => null);
    if (!data || typeof data.access_token !== 'string' || !data.access_token ||
        data.access_token.length > 16384 || /\s/.test(data.access_token) ||
        !Number.isSafeInteger(data.expires_in) || data.expires_in <= 15) {
      return Object.freeze({ status: 'exchange_invalid', session: null, boot });
    }
    const session = {
      version: 1,
      access_token: data.access_token,
      expires_at: nowSec(nowFn()) + data.expires_in,
      project_origin: SERVICES_API_ORIGIN,
    };
    storage.set(PKCE_SESSION_STORAGE_KEY, session);
    return Object.freeze({ status: 'authenticated', session, boot });
  }

  async function authedPost(url, bearer, payload) {
    if (!fetchFn) {
      return { ok: false, status: 0, data: null };
    }
    const resp = await fetchFn(url, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: 'Bearer ' + bearer,
      },
      body: JSON.stringify(payload),
    });
    const data = resp ? await resp.json().catch(() => null) : null;
    return { ok: Boolean(resp && resp.ok), status: resp ? resp.status : 0, data };
  }

  /**
   * @param {any} offer
   * @param {any} liveState
   * @param {any} purchaseRef
   * @param {((progress: { attempt: number, status: string, data: any }) => void) | null} [onProgress]
   */
  async function pollCheckoutStatus(offer, liveState, purchaseRef, onProgress = null) {
    const session = readActiveSession();
    if (!session) {
      return Object.freeze({ outcome: 'auth_required', settlement_confirmed: false, status: 'auth_required' });
    }
    const statusUrl = (liveState && liveState.endpoints && liveState.endpoints.status) || SERVICES_ENDPOINTS.checkoutStatus;
    let lastStatus = 'pending';
    let lastData = null;

    for (let attempt = 1; attempt <= maxPollAttempts; attempt++) {
      const res = await authedPost(statusUrl, session.access_token, {
        service_id: offer.id,
        quote_id: purchaseRef.quote_id,
        idempotency_key: purchaseRef.idempotency_key,
        order_id: purchaseRef.order_id || undefined,
        continuation: purchaseRef.continuation || undefined,
      });

      if (res.status === 401) {
        storage.remove(PKCE_SESSION_STORAGE_KEY);
        return Object.freeze({ outcome: 'auth_required', settlement_confirmed: false, status: 'auth_required' });
      }
      if (!res.ok || !res.data || typeof res.data !== 'object') {
        lastStatus = 'unavailable';
        if (attempt < maxPollAttempts && pollIntervalMs > 0) await sleepFn(pollIntervalMs);
        continue;
      }

      lastData = res.data;
      const st = typeof res.data.status === 'string' ? res.data.status.trim().toLowerCase() : 'pending';
      lastStatus = st;
      const safeUrl = sanitizeServiceCheckoutUrl(res.data.checkout_url || res.data.invoice_url || '');

      if (typeof onProgress === 'function') {
        onProgress({ attempt, status: st, data: res.data });
      }

      if (st === 'settled' || st === 'paid' || st === 'completed') {
        const engagementId = typeof res.data.engagement_id === 'string' ? res.data.engagement_id.trim() : '';
        const reconciledService = typeof res.data.service_id === 'string' ? res.data.service_id.trim() : offer.id;
        if (reconciledService !== offer.id) {
          return Object.freeze({
            outcome: 'error',
            settlement_confirmed: false,
            status: 'engagement_mismatch',
            message: 'Server returned a mismatched service engagement record. Contact Decapod Labs before retrying.',
          });
        }
        saveActivePurchase({
          ...purchaseRef,
          order_id: res.data.order_id || purchaseRef.order_id,
          continuation: res.data.continuation || purchaseRef.continuation,
          engagement_id: engagementId || purchaseRef.engagement_id,
          checkout_url: null,
          status: 'settled',
        });
        storage.remove(PENDING_PURCHASE_STORAGE_KEY);
        return Object.freeze({
          outcome: 'settled',
          settlement_confirmed: true,
          status: 'settled',
          order_id: res.data.order_id || purchaseRef.order_id || null,
          engagement_id: engagementId || null,
          quote_id: purchaseRef.quote_id,
          service_id: offer.id,
        });
      }

      if (st === 'canceled' || st === 'expired' || st === 'failed') {
        storage.remove(ACTIVE_PURCHASE_STORAGE_KEY);
        return Object.freeze({
          outcome: st,
          settlement_confirmed: false,
          status: st,
          quote_id: purchaseRef.quote_id,
          message: st === 'expired'
            ? 'This checkout session or quote expired before payment completed. No charge was finalized.'
            : (st === 'canceled'
              ? 'Checkout was canceled before payment completed. No charge was finalized.'
              : 'Payment did not complete. No engagement was activated.'),
        });
      }

      if (st === 'open' || st === 'checkout_open') {
        saveActivePurchase({
          ...purchaseRef,
          order_id: res.data.order_id || purchaseRef.order_id,
          continuation: res.data.continuation || purchaseRef.continuation,
          checkout_url: safeUrl || purchaseRef.checkout_url,
          status: 'open',
        });
        return Object.freeze({
          outcome: 'open_checkout',
          settlement_confirmed: false,
          status: 'open',
          order_id: res.data.order_id || purchaseRef.order_id || null,
          continuation: res.data.continuation || purchaseRef.continuation || null,
          checkout_url: safeUrl || purchaseRef.checkout_url || null,
          quote_id: purchaseRef.quote_id,
        });
      }

      if (attempt < maxPollAttempts && pollIntervalMs > 0) {
        await sleepFn(pollIntervalMs);
      }
    }

    saveActivePurchase({
      ...purchaseRef,
      order_id: (lastData && lastData.order_id) || purchaseRef.order_id,
      continuation: (lastData && lastData.continuation) || purchaseRef.continuation,
      status: lastStatus === 'unavailable' ? 'unavailable' : 'pending',
    });
    return Object.freeze({
      outcome: 'pending',
      settlement_confirmed: false,
      status: lastStatus,
      quote_id: purchaseRef.quote_id,
      message: 'Settlement is still pending server webhook confirmation. Reloading or checking status will recover this same purchase without creating a duplicate checkout.',
    });
  }

  /**
   * @param {any} offer
   * @param {any} input
   * @param {any} liveState
   * @param {((progress: { attempt: number, status: string, data: any }) => void) | null} [onProgress]
   */
  async function submitVerifiedAssessmentCheckout(offer, input, liveState, onProgress = null) {
    if (inFlightPromise) {
      return await inFlightPromise;
    }

    const evalResult = evaluateAssessmentGateSubmission(offer, input, liveState);
    if (!evalResult.allowed) {
      return Object.freeze({
        outcome: 'blocked',
        errors: evalResult.errors,
        gate: evalResult.gate,
      });
    }

    const run = async () => {
      const quoteId = evalResult.quote_id;
      const idempotencyKey = deriveServiceIdempotencyKey(offer.id, quoteId);
      const session = readActiveSession();

      if (!session) {
        return await beginGithubSignIn(offer, quoteId, input);
      }

      // Recover an existing single purchase on reload / retry before creating any new session.
      const existingActive = readActivePurchase(offer.id);
      if (existingActive && existingActive.quote_id === quoteId) {
        const recovered = await pollCheckoutStatus(offer, liveState, existingActive, onProgress);
        if (recovered.outcome === 'auth_required') {
          return await beginGithubSignIn(offer, quoteId, input);
        }
        if (recovered.outcome === 'settled' || recovered.outcome === 'pending') {
          return recovered;
        }
        if (recovered.outcome === 'open_checkout' && recovered.checkout_url) {
          navigateFn(recovered.checkout_url);
          return Object.freeze({
            outcome: 'reused_checkout',
            checkout_url: recovered.checkout_url,
            order_id: recovered.order_id,
            continuation: recovered.continuation,
            quote_id: quoteId,
            idempotency_key: idempotencyKey,
          });
        }
        // If canceled or expired, fall through to fresh quote verification (which rejects expired quotes).
      }

      // Step 1: Authenticated server quote retrieval & strict binding verification.
      const quoteUrl = (liveState && liveState.endpoints && liveState.endpoints.quote) || SERVICES_ENDPOINTS.quoteVerify;
      const quoteRes = await authedPost(quoteUrl, session.access_token, {
        service_id: offer.id,
        quote_id: quoteId,
        terms_accepted: true,
        capacity_confirmed: true,
      });
      if (quoteRes.status === 401) {
        storage.remove(PKCE_SESSION_STORAGE_KEY);
        return await beginGithubSignIn(offer, quoteId, input);
      }
      if (!quoteRes.ok) {
        const errCode = (quoteRes.data && typeof quoteRes.data.error === 'string' && quoteRes.data.error) || 'quote_unavailable';
        return Object.freeze({
          outcome: 'quote_rejected',
          reason: errCode,
          message: errCode === 'quote_expired'
            ? 'This quote has expired. Request a fresh assessment quote before checkout.'
            : 'Unable to verify this server-approved quote. Confirm your Quote ID or contact Decapod Labs.',
        });
      }

      const validatedQuote = validateServerServiceQuote(
        quoteRes.data && quoteRes.data.quote ? quoteRes.data.quote : quoteRes.data,
        offer,
        quoteId,
        nowFn(),
      );
      if (!validatedQuote.valid) {
        return Object.freeze({
          outcome: 'quote_rejected',
          reason: validatedQuote.reason,
          message: validatedQuote.reason === 'quote_expired'
            ? 'This quote has expired and cannot be used to start checkout. Request an updated quote.'
            : 'Quote verification failed (' + validatedQuote.reason + '). No checkout session was created.',
        });
      }

      // Step 2: Server-created Checkout or Invoice handoff (idempotent per service + quote).
      const checkoutUrl = (liveState && liveState.endpoints && liveState.endpoints.checkout) || SERVICES_ENDPOINTS.checkoutCreate;
      const returnBase = new URL('/services/' + offer.slug + '/', SERVICES_SITE_ORIGIN);
      const successReturn = new URL(returnBase.href);
      successReturn.searchParams.set('checkout', 'success');
      successReturn.searchParams.set('quote', quoteId);
      const cancelReturn = new URL(returnBase.href);
      cancelReturn.searchParams.set('checkout', 'canceled');
      cancelReturn.searchParams.set('quote', quoteId);

      const createRes = await authedPost(checkoutUrl, session.access_token, {
        service_id: offer.id,
        quote_id: quoteId,
        idempotency_key: idempotencyKey,
        terms_accepted: true,
        capacity_confirmed: true,
        amount_cents: validatedQuote.quote.amount_cents,
        currency: 'USD',
        return_url: successReturn.href,
        cancel_url: cancelReturn.href,
      });

      if (createRes.status === 401) {
        storage.remove(PKCE_SESSION_STORAGE_KEY);
        return await beginGithubSignIn(offer, quoteId, input);
      }
      if (!createRes.ok || !createRes.data || typeof createRes.data !== 'object') {
        const errCode = (createRes.data && typeof createRes.data.error === 'string' && createRes.data.error) || 'checkout_creation_failed';
        return Object.freeze({
          outcome: 'checkout_failed',
          reason: errCode,
          message: 'Server could not create a verified checkout or invoice session (' + errCode + '). No duplicate charge was created.',
        });
      }

      const data = createRes.data;
      const status = typeof data.status === 'string' ? data.status.trim().toLowerCase() : 'open';
      const handoffUrl = sanitizeServiceCheckoutUrl(data.checkout_url || data.invoice_url || '');

      if (status === 'settled' || status === 'paid' || status === 'completed') {
        saveActivePurchase({
          service_id: offer.id,
          service_slug: offer.slug,
          quote_id: quoteId,
          idempotency_key: idempotencyKey,
          order_id: data.order_id || null,
          continuation: data.continuation || null,
          engagement_id: data.engagement_id || validatedQuote.quote.engagement_id || null,
          checkout_url: null,
          status: 'settled',
        });
        storage.remove(PENDING_PURCHASE_STORAGE_KEY);
        return Object.freeze({
          outcome: 'settled',
          settlement_confirmed: true,
          status: 'settled',
          order_id: data.order_id || null,
          engagement_id: data.engagement_id || validatedQuote.quote.engagement_id || null,
          quote_id: quoteId,
          service_id: offer.id,
        });
      }

      if (!handoffUrl) {
        return Object.freeze({
          outcome: 'checkout_failed',
          reason: 'untrusted_checkout_url',
          message: 'Server response did not include a verified Stripe Checkout or invoice HTTPS URL. No redirect occurred.',
        });
      }

      saveActivePurchase({
        service_id: offer.id,
        service_slug: offer.slug,
        quote_id: quoteId,
        idempotency_key: idempotencyKey,
        order_id: data.order_id || null,
        continuation: data.continuation || null,
        engagement_id: data.engagement_id || validatedQuote.quote.engagement_id || null,
        checkout_url: handoffUrl,
        status: 'open',
      });
      storage.remove(PENDING_PURCHASE_STORAGE_KEY);
      navigateFn(handoffUrl);

      return Object.freeze({
        outcome: 'checkout_redirect',
        checkout_url: handoffUrl,
        order_id: data.order_id || null,
        continuation: data.continuation || null,
        quote_id: quoteId,
        idempotency_key: idempotencyKey,
      });
    };

    inFlightPromise = run().finally(() => {
      inFlightPromise = null;
    });
    return await inFlightPromise;
  }

  /**
   * @param {any} offer
   * @param {any} liveState
   * @param {string} [search]
   * @param {((progress: { attempt: number, status: string, data: any }) => void) | null} [onProgress]
   */
  async function resumeDroppedReturnIfPresent(offer, liveState, search = '', onProgress = null) {
    const active = readActivePurchase(offer.id);
    const boot = extractServicesAuthBootstrapParams(search);
    const parsedReturn = parseCheckoutReturnParams(search);

    if (active && readActiveSession()) {
      return await pollCheckoutStatus(offer, liveState, active, onProgress);
    }
    if (parsedReturn.present && parsedReturn.quote_id && readActiveSession()) {
      const idempotencyKey = deriveServiceIdempotencyKey(offer.id, parsedReturn.quote_id);
      return await pollCheckoutStatus(offer, liveState, {
        service_id: offer.id,
        service_slug: offer.slug,
        quote_id: parsedReturn.quote_id,
        idempotency_key: idempotencyKey,
        continuation: boot.continuation || null,
      }, onProgress);
    }
    return null;
  }

  return Object.freeze({
    readActiveSession,
    readPendingPurchase,
    readActivePurchase,
    completeAuthCallbackIfPresent,
    submitVerifiedAssessmentCheckout,
    pollCheckoutStatus,
    resumeDroppedReturnIfPresent,
  });
}

function scrubCheckoutQueryParams() {
  if (typeof window === 'undefined' || !window.history || typeof window.history.replaceState !== 'function') {
    return;
  }
  try {
    const current = new URL(window.location.href);
    let changed = false;
    for (const key of ['checkout', 'quote', 'code', 'login_nonce', 'error', 'resume_checkout', 'continuation']) {
      if (current.searchParams.has(key)) {
        current.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      const next = current.pathname + (current.searchParams.toString() ? '?' + current.searchParams.toString() : '') + current.hash;
      window.history.replaceState(null, '', next);
    }
  } catch {
    // Ignore restricted history contexts.
  }
}

function renderCheckoutReturnBanner(host, parsed) {
  if (!host || !parsed || !parsed.present) return;
  host.hidden = false;
  host.setAttribute('data-checkout-state', parsed.state);

  const head = el('div', '', 'svc-return-head');
  const badge = el('span', 'CHECKOUT RETURN · ' + parsed.state.toUpperCase(), 'svc-return-badge');
  const title = el('strong', parsed.title, 'svc-return-title');
  head.appendChild(badge);
  head.appendChild(title);

  const body = el('p', parsed.message, 'svc-return-body');
  const children = [head, body];

  if (parsed.quote_id || parsed.service_slug) {
    const meta = el('p', '', 'svc-return-meta');
    const parts = [];
    if (parsed.service_slug) parts.push('Service: ' + parsed.service_slug);
    if (parsed.quote_id) parts.push('Quote ref: ' + parsed.quote_id);
    parts.push(parsed.settlement_confirmed ? 'Server webhook confirmation: verified' : 'Server webhook confirmation: required');
    meta.textContent = parts.join(' · ');
    children.push(meta);
  }

  const actions = el('div', '', 'svc-return-actions');
  const consultLink = el('a', 'Contact Decapod Labs', 'svc-link-inline');
  consultLink.href = buildConsultationHref(parsed.service_slug, parsed.quote_id);
  const dismissBtn = el('button', 'Dismiss notice', 'svc-btn-quiet');
  dismissBtn.type = 'button';
  dismissBtn.addEventListener('click', () => {
    host.hidden = true;
  });
  actions.appendChild(consultLink);
  actions.appendChild(dismissBtn);
  children.push(actions);

  host.replaceChildren(...children);
}

function renderAvailabilityStatus(bannerEl, badgeEl, copyEl, liveState) {
  if (!bannerEl) return;
  if (liveState.available && liveState.live_checkout_enabled) {
    bannerEl.setAttribute('data-live-state', 'online');
    if (badgeEl) badgeEl.textContent = 'Live catalog connected';
    if (copyEl) {
      copyEl.textContent =
        'Live availability verified from api.decapodlabs.ai. Fixed-scope assessments with a confirmed quote ID may proceed through gated checkout; pilots, custom SOWs, and retainers initiate via discovery.';
    }
    return;
  }
  if (liveState.available && !liveState.live_checkout_enabled) {
    bannerEl.setAttribute('data-live-state', 'consultation_only');
    if (badgeEl) badgeEl.textContent = 'Canonical static pricing · Consultation intake active';
    if (copyEl) {
      copyEl.textContent =
        'Live catalog confirms direct online checkout is not yet enabled. Canonical USD starting prices and scopes below remain authoritative; request a consultation to confirm scheduling capacity and execute via formal quote or SOW.';
    }
    return;
  }
  bannerEl.setAttribute('data-live-state', 'offline_fallback');
  if (badgeEl) badgeEl.textContent = 'Live availability offline · Showing canonical static catalog';
  if (copyEl) {
    copyEl.textContent =
      'Live availability readback from api.decapodlabs.ai is currently unreachable. All canonical USD starting prices, durations, and qualification paths remain published below; initiate engagements via consultation.';
  }
}

export function serviceMatches(cardTier, text, tier, query) {
  if (tier !== 'all' && tier !== cardTier) return false;
  const normalized = text.toLowerCase().replace(/[-.]/g, ' ');
  return query.trim().toLowerCase().split(/[.\s-]+/).every(term => normalized.includes(term));
}

function wireTierFilters() {
  const filterGroup = document.getElementById('servicesTierFilters');
  const grid = document.getElementById('servicesCatalogGrid');
  const statusEl = document.getElementById('servicesFilterStatus');
  if (!filterGroup || !grid) return;

  const buttons = Array.from(filterGroup.querySelectorAll('button[data-tier-filter]'));
  const cards = Array.from(grid.querySelectorAll('[data-service-tier]'));
  if (!buttons.length || !cards.length) return;

  const input = document.getElementById('serviceQuery');
  const finder = document.getElementById('serviceFinder');
  const clear = document.getElementById('clearServices');
  let selected = 'all';
  const rows = cards.map(card => {
    const workflow = relatedWorkflow(card.dataset.serviceSlug);
    const actions = card.querySelector('.svc-offer-actions');
    if (workflow && actions) {
      const link = el('a', 'Plugin example · ' + workflow.title + ' ↗', 'svc-example-link');
      link.href = workflow.href;
      actions.before(link);
    }
    return { card, text: [card.textContent, workflow?.id, workflow?.operation, workflow?.description].join(' ') };
  });

  function applyFilter(tier, moveFocus) {
    selected = tier;
    let visible = 0;
    for (const { card, text } of rows) {
      card.hidden = !serviceMatches(card.dataset.serviceTier, text, tier, input?.value || '');
      if (!card.hidden) visible++;
    }
    for (const btn of buttons) {
      const active = btn.getAttribute('data-tier-filter') === tier;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      if (active && moveFocus) btn.focus();
    }
    if (statusEl) {
      statusEl.textContent = visible
        ? 'Showing ' + visible + ' of ' + cards.length + ' services.'
        : 'No matches. Try a different goal or clear the filters.';
    }
  }

  if (input && finder && clear) {
    finder.hidden = false;
    input.addEventListener('input', () => applyFilter(selected, false));
    clear.addEventListener('click', () => {
      input.value = '';
      applyFilter('all', false);
      input.focus();
    });
    for (const problem of document.querySelectorAll('.svc-problem-card')) {
      const topic = problem.querySelector('h3')?.textContent;
      if (!topic) continue;
      const link = el('a', 'See matching services ↓', 'svc-example-link');
      link.href = '#catalog';
      link.setAttribute('aria-label', 'See services for ' + topic);
      link.addEventListener('click', () => {
        input.value = topic;
        applyFilter('all', false);
        input.focus({ preventScroll: true });
      });
      problem.append(link);
    }
  }

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => applyFilter(btn.getAttribute('data-tier-filter') || 'all', false));
    btn.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        const next = buttons[(idx + 1) % buttons.length];
        applyFilter(next.getAttribute('data-tier-filter') || 'all', true);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        const prev = buttons[(idx - 1 + buttons.length) % buttons.length];
        applyFilter(prev.getAttribute('data-tier-filter') || 'all', true);
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        applyFilter(buttons[0].getAttribute('data-tier-filter') || 'all', true);
      } else if (ev.key === 'End') {
        ev.preventDefault();
        applyFilter(buttons[buttons.length - 1].getAttribute('data-tier-filter') || 'all', true);
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        applyFilter(btn.getAttribute('data-tier-filter') || 'all', false);
      }
    });
  });
}

function wireAssessmentCheckoutGate(catalog, liveState, controller, returnHost, rawSearch) {
  const gateHost = document.getElementById('assessmentCheckoutGate');
  if (!gateHost) return;
  const serviceId = gateHost.getAttribute('data-service-id') || '';
  const offer = findServiceOffer(catalog, serviceId);
  if (!offer) return;

  const form = document.getElementById('assessmentGateForm');
  const termsInput = document.getElementById('gateAcceptTerms');
  const capacityInput = document.getElementById('gateConfirmCapacity');
  const quoteInput = document.getElementById('gateQuoteId');
  const submitBtn = document.getElementById('gateSubmitBtn');
  const feedbackEl = document.getElementById('gateFeedback');
  const liveStatePill = document.getElementById('gateLiveStatus');
  if (!form || !termsInput || !capacityInput || !quoteInput || !submitBtn || !feedbackEl) return;

  let submitBusy = false;

  // Restore preserved purchase fields across GitHub OAuth redirect or page reload.
  const pendingIntent = controller.readPendingPurchase(offer.id);
  const activePurchase = controller.readActivePurchase(offer.id);
  if (pendingIntent) {
    termsInput.checked = pendingIntent.terms_accepted === true;
    capacityInput.checked = pendingIntent.capacity_confirmed === true;
    if (pendingIntent.quote_id) quoteInput.value = pendingIntent.quote_id;
  } else if (activePurchase && activePurchase.quote_id && !quoteInput.value) {
    quoteInput.value = activePurchase.quote_id;
  }

  function setFeedbackMessage(msg, className = 'svc-gate-note') {
    feedbackEl.replaceChildren(el('p', msg, className));
  }

  function syncGateView(showErrors) {
    const evalResult = evaluateAssessmentGateSubmission(
      offer,
      {
        termsAccepted: termsInput.checked,
        capacityConfirmed: capacityInput.checked,
        quoteId: quoteInput.value,
      },
      liveState,
    );

    if (liveStatePill) {
      liveStatePill.textContent = evalResult.gate.live_checkout_ready
        ? 'Online checkout ready (confirmed quote required)'
        : 'Online checkout not yet active · Consultation & quote intake open';
      liveStatePill.setAttribute('data-ready', String(evalResult.gate.live_checkout_ready));
    }

    submitBtn.disabled = submitBusy || !evalResult.allowed;

    if (!showErrors) {
      const note = evalResult.gate.live_checkout_ready
        ? 'Complete both confirmations and enter your server-approved Quote ID to enable verified checkout.'
        : evalResult.gate.checkout_blocked_reason;
      setFeedbackMessage(note, 'svc-gate-note');
      return evalResult;
    }

    if (evalResult.allowed) {
      setFeedbackMessage(
        'Verifying Quote ' + evalResult.quote_id + ' with Decapod Labs…',
        'svc-gate-note is-ok',
      );
      return evalResult;
    }

    const list = el('ul', '', 'svc-gate-errors');
    for (const msg of evalResult.errors) {
      list.appendChild(el('li', msg));
    }
    feedbackEl.replaceChildren(list);
    return evalResult;
  }

  async function runSubmitFlow() {
    if (submitBusy) return;
    const evalResult = syncGateView(true);
    if (!evalResult.allowed) return;
    submitBusy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying quote…';
    try {
      const result = await controller.submitVerifiedAssessmentCheckout(
        offer,
        {
          termsAccepted: termsInput.checked,
          capacityConfirmed: capacityInput.checked,
          quoteId: quoteInput.value,
        },
        liveState,
        progress => {
          setFeedbackMessage('Confirming settlement status (' + progress.status + ')…', 'svc-gate-note');
        },
      );
      if (result.outcome === 'auth_redirect') {
        setFeedbackMessage('Redirecting to GitHub to authenticate your verified quote…', 'svc-gate-note is-ok');
        return;
      }
      if (result.outcome === 'checkout_redirect' || result.outcome === 'reused_checkout') {
        setFeedbackMessage('Opening server-verified Stripe Checkout…', 'svc-gate-note is-ok');
        return;
      }
      if (result.outcome === 'settled') {
        const engSuffix = result.engagement_id ? ' (Engagement: ' + result.engagement_id + ')' : '';
        setFeedbackMessage('Payment verified server-side for Quote ' + result.quote_id + engSuffix + '. No duplicate checkout needed.', 'svc-gate-note is-ok');
        renderCheckoutReturnBanner(returnHost, {
          present: true,
          state: 'success',
          quote_id: result.quote_id,
          service_slug: offer.slug,
          settlement_confirmed: true,
          title: 'Assessment settlement confirmed',
          message: 'Server webhook reconciliation confirmed settlement for this engagement alone' + engSuffix + '. No software license was bundled or modified.',
        });
        return;
      }
      if (result.outcome === 'pending') {
        setFeedbackMessage(result.message, 'svc-gate-note');
        return;
      }
      if (result.message) {
        setFeedbackMessage(result.message, 'svc-gate-note');
      }
    } finally {
      submitBusy = false;
      submitBtn.textContent = 'Proceed to verified checkout';
      syncGateView(false);
    }
  }

  termsInput.addEventListener('change', () => syncGateView(false));
  capacityInput.addEventListener('change', () => syncGateView(false));
  quoteInput.addEventListener('input', () => syncGateView(false));
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    runSubmitFlow();
  });

  syncGateView(false);

  // Resume dropped return or post-GitHub-login checkout automatically when applicable.
  controller.resumeDroppedReturnIfPresent(offer, liveState, rawSearch, progress => {
    setFeedbackMessage('Checking settlement status (' + progress.status + ')…', 'svc-gate-note');
  }).then(recovered => {
    if (!recovered) {
      const boot = extractServicesAuthBootstrapParams(rawSearch);
      if (boot.resume_checkout && controller.readActiveSession() && pendingIntent &&
          termsInput.checked && capacityInput.checked && quoteInput.value) {
        runSubmitFlow();
      }
      return;
    }
    if (recovered.outcome === 'settled') {
      const engSuffix = recovered.engagement_id ? ' (Engagement: ' + recovered.engagement_id + ')' : '';
      renderCheckoutReturnBanner(returnHost, {
        present: true,
        state: 'success',
        quote_id: recovered.quote_id,
        service_slug: offer.slug,
        settlement_confirmed: true,
        title: 'Assessment settlement confirmed',
        message: 'Server webhook reconciliation confirmed settlement for this engagement alone' + engSuffix + '. No duplicate checkout was created.',
      });
    } else if (recovered.outcome === 'canceled' || recovered.outcome === 'expired') {
      renderCheckoutReturnBanner(returnHost, {
        present: true,
        state: 'canceled',
        quote_id: recovered.quote_id,
        service_slug: offer.slug,
        settlement_confirmed: false,
        title: recovered.outcome === 'expired' ? 'Checkout session expired' : 'Checkout canceled',
        message: recovered.message,
      });
    } else if (recovered.outcome === 'pending') {
      renderCheckoutReturnBanner(returnHost, {
        present: true,
        state: 'pending',
        quote_id: recovered.quote_id,
        service_slug: offer.slug,
        settlement_confirmed: false,
        title: 'Settlement pending server confirmation',
        message: recovered.message,
      });
    }
  }).catch(() => {
    // Keep page interactive on background status error.
  });
}

async function fetchLiveAvailability() {
  if (typeof fetch !== 'function') {
    return normalizeLiveCatalogResponse(null);
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller && typeof setTimeout === 'function'
    ? setTimeout(() => controller.abort(), 4500)
    : null;
  try {
    const res = await fetch(SERVICES_LIVE_API_URL, {
      method: 'GET',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) return normalizeLiveCatalogResponse(null);
    const data = await res.json();
    return normalizeLiveCatalogResponse(data);
  } catch {
    return normalizeLiveCatalogResponse(null);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

async function loadStaticCatalog() {
  if (typeof fetch !== 'function') return null;
  try {
    const res = await fetch(SERVICES_STATIC_CATALOG_URL, { credentials: 'omit' });
    if (!res.ok) return null;
    return readServicesCatalog(await res.text());
  } catch {
    return null;
  }
}

async function bootServicesStorefront() {
  const rawSearch = typeof window !== 'undefined' && window.location ? window.location.search : '';
  const returnHost = document.getElementById('servicesCheckoutReturn');
  const parsedReturn = parseCheckoutReturnParams(rawSearch);
  const authBoot = extractServicesAuthBootstrapParams(rawSearch);
  const controller = createServicesCheckoutController();

  if (parsedReturn.present) {
    renderCheckoutReturnBanner(returnHost, parsedReturn);
  }

  if (authBoot.code) {
    await controller.completeAuthCallbackIfPresent(rawSearch);
  }

  if (parsedReturn.should_scrub_url || authBoot.had_auth_query) {
    scrubCheckoutQueryParams();
  }

  wireTierFilters();

  const bannerEl = document.getElementById('servicesAvailabilityBanner');
  const badgeEl = document.getElementById('servicesAvailabilityBadge');
  const copyEl = document.getElementById('servicesAvailabilityCopy');

  const [catalog, liveState] = await Promise.all([
    loadStaticCatalog(),
    fetchLiveAvailability(),
  ]);

  renderAvailabilityStatus(bannerEl, badgeEl, copyEl, liveState);
  if (catalog) {
    wireAssessmentCheckoutGate(catalog, liveState, controller, returnHost, rawSearch);
  }
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      bootServicesStorefront();
    });
  } else {
    bootServicesStorefront();
  }
}
