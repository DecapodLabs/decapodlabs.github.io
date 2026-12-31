// Pure public Services catalog parser, validator, purchase-gate evaluator,
// and checkout-return query parser. Zero browser globals required.

export const SERVICES_CATALOG_SCHEMA = 'decapod.services.catalog.v1';
export const EXPECTED_OFFER_COUNT = 11;

export const ALLOWED_TIERS = Object.freeze([
  'assessment',
  'pilot',
  'custom',
  'recurring',
]);

export const ALLOWED_BILLING_MODELS = Object.freeze([
  'one_time',
  'negotiated',
  'recurring_monthly',
]);

export const ALLOWED_PURCHASE_GATES = Object.freeze([
  'terms_and_capacity_confirmed',
  'qualified_pilot_sow',
  'proposal_and_signed_sow',
  'signed_retainer_agreement',
  'signed_managed_agreement',
]);

export const ALLOWED_CHECKOUT_RETURN_STATES = Object.freeze([
  'success',
  'canceled',
  'pending',
  'unavailable',
]);

const REQUIRED_TOP_FIELDS = Object.freeze([
  'schema',
  'catalog_version',
  'currency',
  'live_checkout_enabled',
  'live_catalog_endpoint',
  'offers',
]);

const REQUIRED_OFFER_FIELDS = Object.freeze([
  'id',
  'slug',
  'name',
  'tier',
  'billing_model',
  'starting_price_cents',
  'price_display',
  'duration',
  'purchase_gate',
  'buyer_problem',
  'summary',
  'path',
  'consultation_path',
  'direct_checkout_eligible',
  'commitment_term',
  'deliverables',
  'exclusions',
  'acceptance_criteria',
]);

const QUOTE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{3,63}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SERVICE_ID_RE = /^svc\.[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UNSAFE_TEXT_RE = /[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\u2014]/u;

function requireValid(cond) {
  if (!cond) throw new Error('invalid_services_catalog');
}

function checkExactFields(record, expectedFields) {
  requireValid(record && typeof record === 'object' && !Array.isArray(record));
  const keys = Object.keys(record);
  requireValid(keys.length === expectedFields.length);
  requireValid(expectedFields.every(k => Object.hasOwn(record, k)));
}

function checkSafeText(value, maxLen) {
  requireValid(
    typeof value === 'string' &&
      value.length > 0 &&
      value.length <= maxLen &&
      value === value.trim() &&
      !UNSAFE_TEXT_RE.test(value),
  );
}

function checkSafeList(arr, minLen, maxLen, itemLimit) {
  requireValid(Array.isArray(arr) && arr.length >= minLen && arr.length <= maxLen);
  for (const item of arr) {
    checkSafeText(item, itemLimit);
  }
}

export function formatUsdCents(cents, billingModel = 'one_time') {
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error('invalid_usd_cents');
  }
  if (!ALLOWED_BILLING_MODELS.includes(billingModel)) {
    throw new Error('invalid_billing_model');
  }
  const dollars = cents / 100;
  const formatted = cents % 100 === 0
    ? '$' + Math.trunc(dollars).toLocaleString('en-US')
    : '$' + dollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (billingModel === 'negotiated') return 'From ' + formatted;
  if (billingModel === 'recurring_monthly') return 'From ' + formatted + '/mo';
  return formatted;
}

export function readServicesCatalog(text) {
  requireValid(typeof text === 'string' && text.length > 0 && text.length <= 512000);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('invalid_services_catalog');
  }
  checkExactFields(parsed, REQUIRED_TOP_FIELDS);
  requireValid(parsed.schema === SERVICES_CATALOG_SCHEMA);
  checkSafeText(parsed.catalog_version, 64);
  requireValid(/^[a-z0-9_.-]+$/.test(parsed.catalog_version));
  requireValid(parsed.currency === 'USD');
  requireValid(typeof parsed.live_checkout_enabled === 'boolean');
  checkSafeText(parsed.live_catalog_endpoint, 160);
  let endpointUrl;
  try {
    endpointUrl = new URL(parsed.live_catalog_endpoint);
  } catch {
    throw new Error('invalid_services_catalog');
  }
  requireValid(
    endpointUrl.protocol === 'https:' &&
      endpointUrl.origin === 'https://api.decapodlabs.ai' &&
      endpointUrl.pathname === '/services/catalog' &&
      !endpointUrl.username &&
      !endpointUrl.password,
  );
  requireValid(Array.isArray(parsed.offers) && parsed.offers.length === EXPECTED_OFFER_COUNT);

  const seenIds = new Set();
  const seenSlugs = new Set();

  const offers = parsed.offers.map(raw => {
    checkExactFields(raw, REQUIRED_OFFER_FIELDS);
    checkSafeText(raw.id, 64);
    requireValid(SERVICE_ID_RE.test(raw.id) && !seenIds.has(raw.id));
    seenIds.add(raw.id);

    checkSafeText(raw.slug, 64);
    requireValid(SLUG_RE.test(raw.slug) && !seenSlugs.has(raw.slug));
    seenSlugs.add(raw.slug);

    checkSafeText(raw.name, 96);
    requireValid(ALLOWED_TIERS.includes(raw.tier));
    requireValid(ALLOWED_BILLING_MODELS.includes(raw.billing_model));
    requireValid(Number.isSafeInteger(raw.starting_price_cents) && raw.starting_price_cents > 0);
    checkSafeText(raw.price_display, 48);
    requireValid(raw.price_display === formatUsdCents(raw.starting_price_cents, raw.billing_model));

    checkSafeText(raw.duration, 64);
    requireValid(ALLOWED_PURCHASE_GATES.includes(raw.purchase_gate));
    checkSafeText(raw.buyer_problem, 64);
    checkSafeText(raw.summary, 360);
    checkSafeText(raw.path, 96);
    requireValid(raw.path === '/services/' + raw.slug + '/');
    checkSafeText(raw.consultation_path, 120);
    requireValid(raw.consultation_path === '/contact/?service=' + raw.slug);
    requireValid(typeof raw.direct_checkout_eligible === 'boolean');
    requireValid(raw.direct_checkout_eligible === (raw.purchase_gate === 'terms_and_capacity_confirmed'));
    checkSafeText(raw.commitment_term, 140);

    checkSafeList(raw.deliverables, 2, 10, 220);
    checkSafeList(raw.exclusions, 2, 10, 220);
    checkSafeList(raw.acceptance_criteria, 2, 10, 220);

    return Object.freeze({
      ...raw,
      deliverables: Object.freeze([...raw.deliverables]),
      exclusions: Object.freeze([...raw.exclusions]),
      acceptance_criteria: Object.freeze([...raw.acceptance_criteria]),
    });
  });

  return Object.freeze({
    schema: parsed.schema,
    catalog_version: parsed.catalog_version,
    currency: parsed.currency,
    live_checkout_enabled: parsed.live_checkout_enabled,
    live_catalog_endpoint: parsed.live_catalog_endpoint,
    offers: Object.freeze(offers),
  });
}

export function findServiceOffer(catalog, key) {
  if (!catalog || !Array.isArray(catalog.offers) || typeof key !== 'string') return null;
  const clean = key.trim();
  if (!clean) return null;
  return catalog.offers.find(item => item.id === clean || item.slug === clean) || null;
}

const GATE_DEFINITIONS = Object.freeze({
  terms_and_capacity_confirmed: Object.freeze({
    label: 'Terms & capacity confirmation required',
    summary: 'Fixed-scope assessments require explicit acceptance of scope/exclusions, confirmed scheduling capacity, and a server-approved quote ID before online checkout.',
    requires_terms_and_capacity: true,
    requires_signed_sow: false,
    requires_quote_id: true,
    next_step_label: 'Request assessment schedule & quote',
  }),
  qualified_pilot_sow: Object.freeze({
    label: 'Qualified 30-day pilot SOW required',
    summary: 'Starts with repository and team qualification followed by a fixed 4-week Statement of Work before engagement kickoff.',
    requires_terms_and_capacity: false,
    requires_signed_sow: true,
    requires_quote_id: false,
    next_step_label: 'Qualify your 30-day pilot',
  }),
  proposal_and_signed_sow: Object.freeze({
    label: 'Scoped proposal & signed SOW required',
    summary: 'Custom engineering engagements are contracted via technical scoping, written milestone proposal, and executed MSA/SOW.',
    requires_terms_and_capacity: false,
    requires_signed_sow: true,
    requires_quote_id: false,
    next_step_label: 'Request scoping & proposal',
  }),
  signed_retainer_agreement: Object.freeze({
    label: 'Signed quarterly retainer agreement required',
    summary: 'Recurring advisory and embedded capacity require an executed retainer agreement with a quarterly (3-month) minimum term.',
    requires_terms_and_capacity: false,
    requires_signed_sow: true,
    requires_quote_id: false,
    next_step_label: 'Discuss retainer scope',
  }),
  signed_managed_agreement: Object.freeze({
    label: 'Signed annual managed agreement required',
    summary: 'Managed Engineering Capability requires an executed master managed services agreement with an annual (12-month) minimum commitment.',
    requires_terms_and_capacity: false,
    requires_signed_sow: true,
    requires_quote_id: false,
    next_step_label: 'Initiate executive discovery',
  }),
});

/**
 * @param {any} offer
 * @param {Record<string, any> | null} [liveState]
 */
export function describeOfferPurchaseGate(offer, liveState = null) {
  if (!offer || typeof offer !== 'object' || !Object.hasOwn(GATE_DEFINITIONS, offer.purchase_gate)) {
    throw new Error('invalid_service_offer');
  }
  const def = GATE_DEFINITIONS[offer.purchase_gate];
  const liveAvailable = Boolean(liveState && liveState.available === true);
  const liveCheckoutEnabled = Boolean(liveAvailable && liveState.live_checkout_enabled === true);
  const liveOffer = liveAvailable && liveState.offers && Object.hasOwn(liveState.offers, offer.id)
    ? liveState.offers[offer.id]
    : null;
  const offerCheckoutEnabled = Boolean(
    liveCheckoutEnabled &&
      offer.direct_checkout_eligible === true &&
      (!liveOffer || (liveOffer.checkout_enabled !== false && liveOffer.capacity_open !== false)),
  );

  let checkoutBlockedReason = '';
  if (!offer.direct_checkout_eligible) {
    checkoutBlockedReason = def.summary;
  } else if (!liveAvailable) {
    checkoutBlockedReason = 'Live availability service is currently offline or unreachable. Canonical pricing remains published; request a consultation to confirm scheduling capacity and receive a quote.';
  } else if (!offerCheckoutEnabled) {
    checkoutBlockedReason = 'Online checkout is not yet enabled for this offer. Request a consultation to confirm terms, scheduling capacity, and quote issuance.';
  }

  return Object.freeze({
    offer_id: offer.id,
    slug: offer.slug,
    gate: offer.purchase_gate,
    label: def.label,
    summary: def.summary,
    requires_terms_and_capacity: def.requires_terms_and_capacity,
    requires_signed_sow: def.requires_signed_sow,
    requires_quote_id: def.requires_quote_id,
    direct_checkout_eligible: offer.direct_checkout_eligible,
    live_checkout_ready: offerCheckoutEnabled,
    checkout_blocked_reason: checkoutBlockedReason,
    next_step_label: def.next_step_label,
    consultation_path: offer.consultation_path,
  });
}

export function validateQuoteId(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return QUOTE_ID_RE.test(trimmed) ? trimmed : '';
}

export function parseCheckoutReturnParams(search = '') {
  const params = new URLSearchParams(typeof search === 'string' ? search : '');
  const rawState = (params.get('checkout') || '').trim().toLowerCase();
  const rawQuote = (params.get('quote') || '').trim();
  const rawService = (params.get('service') || '').trim().toLowerCase();

  const hasAnyParam = params.has('checkout') || params.has('quote');
  if (!rawState) {
    return Object.freeze({
      present: false,
      state: null,
      quote_id: '',
      service_slug: SLUG_RE.test(rawService) ? rawService : '',
      settlement_confirmed: false,
      should_scrub_url: false,
      title: '',
      message: '',
    });
  }

  const validState = ALLOWED_CHECKOUT_RETURN_STATES.includes(rawState) ? rawState : 'unavailable';
  const quoteId = validateQuoteId(rawQuote);
  const serviceSlug = SLUG_RE.test(rawService) ? rawService : '';

  const copyByState = {
    success: {
      title: 'Checkout redirect received (pending server verification)',
      message: 'Your browser returned from checkout. Payment settlement and engagement activation are confirmed strictly server-side via webhook reconciliation, never from browser redirect parameters alone. You will receive formal confirmation once settlement reconciles.',
    },
    canceled: {
      title: 'Checkout canceled',
      message: 'No payment was completed during this checkout session. Canonical pricing and scope remain unchanged, and you can confirm scheduling or request an updated quote anytime.',
    },
    pending: {
      title: 'Settlement pending server confirmation',
      message: 'This payment instrument is still clearing. Engagement scheduling and provisioning begin only after server-side webhook settlement confirmation.',
    },
    unavailable: {
      title: 'Online checkout currently unavailable',
      message: 'Direct online checkout could not be started or verified right now. Canonical static pricing remains published; use the consultation link to confirm capacity and execute via formal quote or SOW.',
    },
  };

  const selected = copyByState[validState];
  return Object.freeze({
    present: true,
    state: validState,
    quote_id: quoteId,
    service_slug: serviceSlug,
    settlement_confirmed: false,
    should_scrub_url: hasAnyParam,
    title: selected.title,
    message: selected.message,
  });
}
