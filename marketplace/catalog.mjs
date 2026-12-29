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
    summary: 'Reviewed release metadata is listed; installation still requires signed digest verification through decapod ext and any paid tier requires an authoritative server offer.',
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
    summary: 'No verified downloadable release is currently available for this plugin.',
    can_install: false,
    can_purchase: false,
    requires_authoritative_offer: true,
    action_blocked_reason: 'Unavailable releases cannot be downloaded, installed, or purchased.',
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
    if (mod.id === 'official.handoff' && (mod.pricing_tier !== 'free' || mod.outside_paid_grid !== true)) {
      throw new Error('invalid_public_index');
    }
  }
  const cp = index.creator_preview;
  if (!cp || typeof cp !== 'object' || cp.route !== '/marketplace/creator/' || cp.mode !== 'local_zero_egress' ||
      cp.third_party_publishing_status !== 'coming_soon' || cp.draft_schema !== 'decapod.skill-draft.v1') {
    throw new Error('invalid_public_index');
  }
  return index;
}
