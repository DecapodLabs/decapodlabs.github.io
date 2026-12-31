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

export const SERVICES_LIVE_API_URL = 'https://api.decapodlabs.ai/services/catalog';
export const SERVICES_STATIC_CATALOG_URL = '/services/catalog.json';

function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function normalizeLiveCatalogResponse(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return Object.freeze({
      available: false,
      live_checkout_enabled: false,
      catalog_version: '',
      offers: Object.freeze({}),
      reason: 'invalid_live_payload',
    });
  }
  if (payload.schema !== SERVICES_CATALOG_SCHEMA) {
    return Object.freeze({
      available: false,
      live_checkout_enabled: false,
      catalog_version: '',
      offers: Object.freeze({}),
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
  return Object.freeze({
    available: true,
    live_checkout_enabled: payload.live_checkout_enabled === true,
    catalog_version: typeof payload.catalog_version === 'string' ? payload.catalog_version.trim().slice(0, 64) : '',
    offers: Object.freeze(offersMap),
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

function scrubCheckoutQueryParams() {
  if (typeof window === 'undefined' || !window.history || typeof window.history.replaceState !== 'function') {
    return;
  }
  try {
    const current = new URL(window.location.href);
    let changed = false;
    for (const key of ['checkout', 'quote']) {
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
    parts.push('Server webhook confirmation: required');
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

function wireAssessmentCheckoutGate(catalog, liveState) {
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

    submitBtn.disabled = !evalResult.allowed;

    if (!showErrors) {
      const note = evalResult.gate.live_checkout_ready
        ? 'Complete both confirmations and enter your server-approved Quote ID to enable checkout.'
        : evalResult.gate.checkout_blocked_reason;
      feedbackEl.replaceChildren(el('p', note, 'svc-gate-note'));
      return evalResult;
    }

    if (evalResult.allowed) {
      const ok = el(
        'p',
        'Preconditions satisfied for Quote ' + evalResult.quote_id + '. Proceeding to server-verified checkout session.',
        'svc-gate-note is-ok',
      );
      feedbackEl.replaceChildren(ok);
      return evalResult;
    }

    const list = el('ul', '', 'svc-gate-errors');
    for (const msg of evalResult.errors) {
      list.appendChild(el('li', msg));
    }
    feedbackEl.replaceChildren(list);
    return evalResult;
  }

  termsInput.addEventListener('change', () => syncGateView(false));
  capacityInput.addEventListener('change', () => syncGateView(false));
  quoteInput.addEventListener('input', () => syncGateView(false));
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const res = syncGateView(true);
    if (!res.allowed) return;
    const target = buildConsultationHref(offer.slug, res.quote_id);
    window.location.assign(target);
  });

  syncGateView(false);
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
  const returnHost = document.getElementById('servicesCheckoutReturn');
  const parsedReturn = parseCheckoutReturnParams(window.location.search);
  if (parsedReturn.present) {
    renderCheckoutReturnBanner(returnHost, parsedReturn);
    if (parsedReturn.should_scrub_url) scrubCheckoutQueryParams();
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
    wireAssessmentCheckoutGate(catalog, liveState);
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
