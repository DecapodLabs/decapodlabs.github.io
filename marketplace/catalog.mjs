// This static snapshot contains only public metadata reviewed before publication.
// It cannot confer publisher identity, authorize installation, or settle a sale.
function requireValid(valid) {
  if (!valid) throw new Error('invalid_public_catalog');
}

function checkFields(record, fields) {
  requireValid(record && typeof record === 'object' && !Array.isArray(record));
  requireValid(Object.keys(record).length === fields.length && fields.every(key => Object.hasOwn(record, key)));
}

function checkText(value, limit) {
  requireValid(typeof value === 'string' && value.length > 0 && value.length <= limit && value === value.trim());
  requireValid(!/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(value));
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
    checkFields(item, ['id', 'name', 'summary', 'version', 'publisher', 'github_owner_id', 'source', 'status',
      'task', 'decapod', 'targets', 'permissions', 'data_use', 'support', 'availability']);
    // This is a reviewed snapshot, never a feed of drafts or submitted manifests.
    requireValid(item.status === 'approved');
    requireValid(['pending', 'available', 'unavailable', 'withdrawn'].includes(item.availability));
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
    // Only the reviewed publication pipeline supplies verified GitHub ownership.
    // Reserve both the immutable organization ID and its canonical slug.
    requireValid(Number.isSafeInteger(item.github_owner_id) && item.github_owner_id > 0);
    const official = item.github_owner_id === 260842993;
    requireValid(official === (item.publisher === 'decapodlabs'));
    requireValid(!official || item.source === 'closed');
    // No publisher-controlled URL, redirect, image, markup or transaction fields.
    return { ...item, official, path: '/marketplace/plugins/' + item.id + '/' };
  });
}
