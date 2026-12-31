// This static snapshot contains only public metadata reviewed before publication.
// It cannot confer publisher identity, authorize installation, or settle a sale.

export const ALLOWED_AVAILABILITY_STATES = Object.freeze([
  'pending',
  'available',
  'unavailable',
  'incompatible',
  'withdrawn',
]);

export const PUBLIC_INDEX_AVAILABILITY_STATES = Object.freeze([
  'empty',
  ...ALLOWED_AVAILABILITY_STATES,
]);

export const AVAILABILITY_METADATA = Object.freeze({
  empty: Object.freeze({
    state: 'empty',
    label: 'Empty catalog',
    summary: 'No verified downloadable plugin releases are published in this static snapshot yet.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'No verified release exists in the public catalog snapshot.',
  }),
  available: Object.freeze({
    state: 'available',
    label: 'Verified release',
    summary: 'Reviewed release metadata is listed; installation still requires signed digest verification through decapod marketplace and any paid tier requires an authoritative server offer.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Static catalog metadata alone never enables direct checkout or unsigned download.',
  }),
  pending: Object.freeze({
    state: 'pending',
    label: 'Pending release',
    summary: 'Metadata is listed for transparency, but a verified downloadable release is not yet published.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Pending releases cannot be downloaded, installed, or purchased.',
  }),
  unavailable: Object.freeze({
    state: 'unavailable',
    label: 'Unavailable',
    summary: 'This release is temporarily unavailable. No verified downloadable release is currently eligible for install or checkout.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Temporarily unavailable or held releases cannot be downloaded, installed, or purchased.',
  }),
  incompatible: Object.freeze({
    state: 'incompatible',
    label: 'Incompatible',
    summary: 'This release does not declare a compatible runtime or target for the selected platform.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Incompatible releases cannot be installed or purchased.',
  }),
  withdrawn: Object.freeze({
    state: 'withdrawn',
    label: 'Withdrawn',
    summary: 'This release has been withdrawn from distribution and is blocked from new installs and purchases.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Withdrawn releases cannot be downloaded, installed, or purchased.',
  }),
});

const REQUIRED_LISTING_FIELDS = [
  'id',
  'name',
  'summary',
  'version',
  'publisher',
  'github_owner_id',
  'source',
  'status',
  'task',
  'decapod',
  'targets',
  'permissions',
  'data_use',
  'support',
  'availability',
];

const OPTIONAL_LISTING_FIELDS = [
  'pricing_tier',
  'compatibility_note',
  'release_digest',
];

function requireValid(valid) {
  if (!valid) throw new Error('invalid_public_catalog');
}

function checkFields(record, requiredFields, optionalFields = []) {
  requireValid(record && typeof record === 'object' && !Array.isArray(record));
  const keys = Object.keys(record);
  const allowed = new Set([...requiredFields, ...optionalFields]);
  requireValid(requiredFields.every(key => Object.hasOwn(record, key)));
  requireValid(keys.every(key => allowed.has(key)));
}

function checkText(value, limit) {
  requireValid(typeof value === 'string' && value.length > 0 && value.length <= limit && value === value.trim());
  requireValid(!/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(value));
}

export function describeListingActionability(item) {
  if (!item || typeof item !== 'object') {
    const empty = AVAILABILITY_METADATA.empty;
    return Object.freeze({
      availability: empty.state,
      label: empty.label,
      summary: empty.summary,
      is_free_release: false,
      outside_paid_grid: false,
      can_install: false,
      can_purchase: false,
      requires_authoritative_offer: true,
      action_blocked_reason: empty.action_blocked_reason,
    });
  }
  const state = typeof item.availability === 'string' && Object.hasOwn(AVAILABILITY_METADATA, item.availability)
    ? item.availability
    : 'unavailable';
  const meta = AVAILABILITY_METADATA[state];
  const isFree = item.pricing_tier === 'free';
  return Object.freeze({
    availability: meta.state,
    label: meta.label,
    summary: meta.summary,
    is_free_release: isFree,
    outside_paid_grid: isFree,
    // A static listing, preview, manifest check, or badge alone never enables purchase or install.
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: !isFree,
    action_blocked_reason: meta.action_blocked_reason,
  });
}

export const FORBIDDEN_PRIVATE_CATALOG_FIELDS = Object.freeze([
  'security_findings',
  'appeal_thread',
  'appeal_notes',
  'owner_controls',
  'reviewer_notes',
  'private_report',
  'internal_hold_reason',
  'quarantine_evidence',
]);

export const RELEASE_HOLD_STATES = Object.freeze([
  'available',
  'held',
  'pending',
  'unavailable',
  'incompatible',
  'withdrawn',
]);

export function containsForbiddenPrivateCatalogFields(record) {
  if (!record || typeof record !== 'object') return false;
  if (Array.isArray(record)) {
    return record.some(entry => containsForbiddenPrivateCatalogFields(entry));
  }
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_PRIVATE_CATALOG_FIELDS.includes(key)) return true;
    if (containsForbiddenPrivateCatalogFields(record[key])) return true;
  }
  return false;
}

/**
 * Resolve public listing availability against an authoritative release record.
 * Held/quarantined revisions are excluded from the eligible catalog and stale offer
 * links explain temporary unavailability without exposing private findings, appeal
 * threads, or owner controls. Older safe versions require independent eligibility
 * and explicit version selection (never silent downgrade or substitution).
 *
 * @param {Record<string, any> | null} listing
 * @param {Record<string, any> | null} [authorityRecord]
 */
export function resolveReleaseAvailability(listing, authorityRecord = null) {
  if (!listing || typeof listing !== 'object') {
    const empty = AVAILABILITY_METADATA.empty;
    return Object.freeze({
      eligible_in_catalog: false,
      public_state: 'empty',
      authority_state: 'empty',
      can_install: false,
      can_purchase: false,
      auto_relist: false,
      stale_offer_notice: 'This release is unavailable because no verified listing exists in the public catalog.',
      safe_prior_versions: Object.freeze([]),
      requires_explicit_version_choice: false,
      requires_authoritative_offer: true,
      action_blocked_reason: empty.action_blocked_reason,
    });
  }

  const rawAuthority = authorityRecord && typeof authorityRecord.state === 'string'
    ? authorityRecord.state
    : listing.availability;
  const authorityState = RELEASE_HOLD_STATES.includes(rawAuthority) ? rawAuthority : 'unavailable';

  const safePrior = [];
  if (authorityRecord && Array.isArray(authorityRecord.safe_prior_versions)) {
    for (const prior of authorityRecord.safe_prior_versions) {
      if (
        prior &&
        typeof prior === 'object' &&
        typeof prior.version === 'string' &&
        /^\d+\.\d+\.\d+$/.test(prior.version) &&
        prior.version !== listing.version &&
        prior.eligible === true &&
        typeof prior.release_digest === 'string' &&
        /^sha256:[a-f0-9]{64}$/.test(prior.release_digest) &&
        !containsForbiddenPrivateCatalogFields(prior)
      ) {
        safePrior.push(Object.freeze({
          version: prior.version,
          release_digest: prior.release_digest,
          eligible: true,
          explicit_choice_required: true,
        }));
      }
    }
  }

  if (authorityState === 'held') {
    const priorHint = safePrior.length > 0
      ? ' An independently eligible prior version may be chosen explicitly; no silent downgrade occurs.'
      : '';
    return Object.freeze({
      eligible_in_catalog: false,
      public_state: 'unavailable',
      authority_state: 'held',
      can_install: false,
      can_purchase: false,
      auto_relist: false,
      stale_offer_notice:
        'This release version is temporarily unavailable. Install and checkout are disabled while availability is withheld by the release authority.' + priorHint,
      safe_prior_versions: Object.freeze(safePrior),
      requires_explicit_version_choice: safePrior.length > 0,
      requires_authoritative_offer: true,
      action_blocked_reason: 'Held revisions are excluded from the eligible catalog and cannot be installed or purchased.',
    });
  }

  if (authorityState !== 'available') {
    const meta = AVAILABILITY_METADATA[authorityState] || AVAILABILITY_METADATA.unavailable;
    return Object.freeze({
      eligible_in_catalog: false,
      public_state: meta.state,
      authority_state: authorityState,
      can_install: false,
      can_purchase: false,
      auto_relist: false,
      stale_offer_notice:
        'This release version is currently ' + meta.state + '. ' + meta.summary,
      safe_prior_versions: Object.freeze(safePrior),
      requires_explicit_version_choice: safePrior.length > 0,
      requires_authoritative_offer: true,
      action_blocked_reason: meta.action_blocked_reason,
    });
  }

  const isFree = listing.pricing_tier === 'free';
  return Object.freeze({
    eligible_in_catalog: true,
    public_state: 'available',
    authority_state: 'available',
    can_install: false,
    can_purchase: false,
    auto_relist: false,
    stale_offer_notice: null,
    safe_prior_versions: Object.freeze(safePrior),
    requires_explicit_version_choice: false,
    requires_authoritative_offer: !isFree,
    action_blocked_reason: AVAILABILITY_METADATA.available.action_blocked_reason,
  });
}

/**
 * Deterministic state machine for security hold and return-to-review transitions.
 * Enforces zero automatic relisting: returning a held revision to review transitions
 * strictly to `pending`, and appeals alone never change availability.
 *
 * @param {string} currentState
 * @param {string} event
 */
export function transitionReleaseHoldState(currentState, event) {
  if (!RELEASE_HOLD_STATES.includes(currentState)) {
    throw new Error('invalid_release_hold_state');
  }
  if (event === 'auto_relist' || event === 'relist_without_review') {
    throw new Error('automatic_relist_forbidden');
  }
  if (currentState === 'withdrawn') {
    throw new Error('withdrawn_state_terminal');
  }
  if (event === 'hold') {
    return Object.freeze({
      prior_state: currentState,
      state: 'held',
      public_state: 'unavailable',
      eligible_in_catalog: false,
      can_install: false,
      can_purchase: false,
      auto_relist: false,
    });
  }
  if (event === 'appeal_submitted') {
    return Object.freeze({
      prior_state: currentState,
      state: currentState,
      public_state: currentState === 'held' ? 'unavailable' : currentState,
      eligible_in_catalog: false,
      can_install: false,
      can_purchase: false,
      auto_relist: false,
    });
  }
  if (event === 'return_to_review') {
    if (currentState !== 'held') {
      throw new Error('invalid_hold_transition');
    }
    return Object.freeze({
      prior_state: 'held',
      state: 'pending',
      public_state: 'pending',
      eligible_in_catalog: false,
      can_install: false,
      can_purchase: false,
      auto_relist: false,
    });
  }
  if (event === 'withdraw') {
    return Object.freeze({
      prior_state: currentState,
      state: 'withdrawn',
      public_state: 'withdrawn',
      eligible_in_catalog: false,
      can_install: false,
      can_purchase: false,
      auto_relist: false,
    });
  }
  throw new Error('unsupported_release_hold_event');
}

/**
 * Filter public catalog listings against an authoritative release map so held or
 * non-available revisions immediately leave the eligible catalog while preserving
 * safe stale-offer notices without exposing private findings or owner controls.
 *
 * @param {Array<Record<string, any>>} listings
 * @param {Record<string, Record<string, any>> | null} [authorityMap]
 */
export function filterEligibleCatalogListings(listings, authorityMap = null) {
  const safeListings = Array.isArray(listings) ? listings : [];
  /** @type {Array<Record<string, any>>} */
  const eligible = [];
  /** @type {Array<Record<string, any>>} */
  const heldOrUnavailable = [];

  for (const item of safeListings) {
    if (!item || typeof item !== 'object') continue;
    const key = item.id + '@' + item.version;
    const authority = authorityMap && Object.hasOwn(authorityMap, key)
      ? authorityMap[key]
      : (authorityMap && Object.hasOwn(authorityMap, item.id) ? authorityMap[item.id] : null);
    const resolved = resolveReleaseAvailability(item, authority);
    if (resolved.eligible_in_catalog) {
      eligible.push({ ...item, release_resolution: resolved });
    } else {
      heldOrUnavailable.push({
        id: item.id,
        version: item.version,
        name: item.name,
        path: item.path,
        public_state: resolved.public_state,
        stale_offer_notice: resolved.stale_offer_notice,
        safe_prior_versions: resolved.safe_prior_versions,
        requires_explicit_version_choice: resolved.requires_explicit_version_choice,
        can_install: false,
        can_purchase: false,
      });
    }
  }

  return Object.freeze({
    catalog_state: eligible.length === 0 ? 'empty' : 'populated',
    eligible: Object.freeze(eligible),
    held_or_unavailable: Object.freeze(heldOrUnavailable),
  });
}

export function partitionVerifiedListings(listings) {
  const safeListings = Array.isArray(listings) ? listings : [];
  const verifiedFree = [];
  const verifiedPaid = [];
  const nonInstallable = [];

  for (const item of safeListings) {
    if (item && item.availability === 'available') {
      if (item.pricing_tier === 'free') {
        verifiedFree.push(item);
      } else {
        verifiedPaid.push(item);
      }
    } else if (item) {
      nonInstallable.push(item);
    }
  }

  return Object.freeze({
    catalog_state: safeListings.length === 0 ? 'empty' : 'populated',
    verified_release_count: verifiedFree.length + verifiedPaid.length,
    verified_free: Object.freeze(verifiedFree),
    verified_paid: Object.freeze(verifiedPaid),
    non_installable: Object.freeze(nonInstallable),
  });
}

export function readCatalog(text) {
  requireValid(typeof text === 'string' && text.length <= 512000);
  let catalog;
  try { catalog = JSON.parse(text); }
  catch { throw new Error('invalid_public_catalog'); }
  checkFields(catalog, ['schema', 'listings']);
  requireValid(catalog.schema === 'decapod.marketplace.public.v1');
  requireValid(Array.isArray(catalog.listings) && catalog.listings.length <= 500);
  const ids = new Set();
  return catalog.listings.map(item => {
    checkFields(item, REQUIRED_LISTING_FIELDS, OPTIONAL_LISTING_FIELDS);
    // This is a reviewed snapshot, never a feed of drafts or submitted manifests.
    requireValid(item.status === 'approved');
    requireValid(ALLOWED_AVAILABILITY_STATES.includes(item.availability));
    checkText(item.task, 100);
    checkText(item.decapod, 60);
    requireValid(Array.isArray(item.targets) && item.targets.length > 0 && item.targets.length <= 24);
    requireValid(new Set(item.targets).size === item.targets.length);
    for (const target of item.targets) {
      checkText(target, 64);
      requireValid(/^[a-z0-9]+(?:[-_][a-z0-9]+)+$/.test(target));
    }
    checkText(item.permissions, 180);
    checkText(item.data_use, 180);
    checkText(item.support, 120);
    checkText(item.id, 64);
    requireValid(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(item.id) && !ids.has(item.id));
    ids.add(item.id);
    checkText(item.publisher, 39);
    requireValid(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.publisher));
    checkText(item.name, 72);
    checkText(item.summary, 180);
    checkText(item.version, 32);
    requireValid(/^\d+\.\d+\.\d+$/.test(item.version));
    requireValid(['open', 'closed'].includes(item.source));
    if (Object.hasOwn(item, 'pricing_tier')) {
      requireValid(['free', 'paid'].includes(item.pricing_tier));
      if ((item.id === 'official-constitution' || item.id === 'official-handoff') && item.pricing_tier !== 'free') {
        throw new Error('invalid_public_catalog');
      }
    }
    if (Object.hasOwn(item, 'compatibility_note')) {
      checkText(item.compatibility_note, 180);
    }
    if (Object.hasOwn(item, 'release_digest')) {
      checkText(item.release_digest, 71);
      requireValid(/^sha256:[a-f0-9]{64}$/.test(item.release_digest));
    }
    // Only the reviewed publication pipeline supplies verified GitHub ownership.
    // Reserve both the immutable organization ID and its canonical slug.
    requireValid(Number.isSafeInteger(item.github_owner_id) && item.github_owner_id > 0);
    const official = item.github_owner_id === 260842993;
    requireValid(official === (item.publisher === 'decapodlabs'));
    requireValid(!official || item.source === 'closed');
    // No publisher-controlled URL, redirect, image, markup or transaction fields.
    return {
      ...item,
      official,
      path: '/marketplace/plugins/' + item.id + '/',
      actionability: describeListingActionability(item),
    };
  });
}

export function readPublicIndex(text) {
  requireValid(typeof text === 'string' && text.length <= 512000);
  let index;
  try { index = JSON.parse(text); }
  catch { throw new Error('invalid_public_index'); }
  if (!index || typeof index !== 'object' || Array.isArray(index)) {
    throw new Error('invalid_public_index');
  }
  const requiredTop = [
    'schema',
    'catalog_snapshot',
    'catalog_schema',
    'catalog_state',
    'verified_release_count',
    'informational_card_count',
    'availability_states',
    'informational_modules',
    'creator_preview',
  ];
  if (Object.keys(index).length !== requiredTop.length || !requiredTop.every(k => Object.hasOwn(index, k))) {
    throw new Error('invalid_public_index');
  }
  if (index.schema !== 'decapod.marketplace.public-index.v1') throw new Error('invalid_public_index');
  if (index.catalog_snapshot !== '/marketplace/catalog.json') throw new Error('invalid_public_index');
  if (index.catalog_schema !== 'decapod.marketplace.public.v1') throw new Error('invalid_public_index');
  if (!['empty', 'populated'].includes(index.catalog_state)) throw new Error('invalid_public_index');
  if (!Number.isSafeInteger(index.verified_release_count) || index.verified_release_count < 0) {
    throw new Error('invalid_public_index');
  }
  if (index.catalog_state === 'empty' && index.verified_release_count !== 0) {
    throw new Error('invalid_public_index');
  }
  if (!Array.isArray(index.availability_states) || index.availability_states.length !== PUBLIC_INDEX_AVAILABILITY_STATES.length) {
    throw new Error('invalid_public_index');
  }
  const seenStates = new Set();
  for (const entry of index.availability_states) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('invalid_public_index');
    if (!PUBLIC_INDEX_AVAILABILITY_STATES.includes(entry.state) || seenStates.has(entry.state)) {
      throw new Error('invalid_public_index');
    }
    seenStates.add(entry.state);
    if (typeof entry.label !== 'string' || typeof entry.summary !== 'string') throw new Error('invalid_public_index');
    if (entry.state !== 'available' && (entry.can_install !== false || entry.can_purchase !== false)) {
      throw new Error('invalid_public_index');
    }
    if (entry.can_purchase !== false || entry.can_install !== false) {
      throw new Error('invalid_public_index');
    }
  }
  if (!Array.isArray(index.informational_modules) || index.informational_modules.length !== index.informational_card_count) {
    throw new Error('invalid_public_index');
  }
  const seenModules = new Set();
  for (const mod of index.informational_modules) {
    if (!mod || typeof mod !== 'object' || Array.isArray(mod)) throw new Error('invalid_public_index');
    if (typeof mod.id !== 'string' || !/^official\.[a-z][a-z0-9-]*$/.test(mod.id) || seenModules.has(mod.id)) {
      throw new Error('invalid_public_index');
    }
    seenModules.add(mod.id);
    if (mod.card_kind !== 'informational_preview') throw new Error('invalid_public_index');
    if (mod.verified_release_present !== false || mod.downloadable !== false || mod.purchase_enabled !== false || mod.install_enabled !== false) {
      throw new Error('invalid_public_index');
    }
    if (!['unavailable', 'pending', 'incompatible', 'withdrawn'].includes(mod.availability)) {
      throw new Error('invalid_public_index');
    }
    if (!['free', 'paid'].includes(mod.pricing_tier)) throw new Error('invalid_public_index');
    if (typeof mod.outside_paid_grid !== 'boolean') throw new Error('invalid_public_index');
    if ((mod.id === 'official.handoff' || mod.id === 'official.constitution') &&
        (mod.pricing_tier !== 'free' || mod.outside_paid_grid !== true)) {
      throw new Error('invalid_public_index');
    }
  }
  const cp = index.creator_preview;
  if (!cp || typeof cp !== 'object' || cp.route !== '/marketplace/creator/' || cp.mode !== 'local_zero_egress' ||
      cp.third_party_publishing_status !== 'coming_soon' || cp.draft_schema !== 'decapod.skill-draft.v1') {
    throw new Error('invalid_public_index');
  }
  if (containsForbiddenPrivateCatalogFields(index)) {
    throw new Error('invalid_public_index');
  }
  return index;
}
