// Only the public name changes. Access keys and eligibility stay the same.
export function checkMarketplaceAccess(home: string, storefront: string) {
  const plans = [...home.matchAll(/<h3>(Darkmatter Pro|Abaxi Studio Pro)<\/h3>/g)];
  if (plans.length !== 1) throw Error('missing_or_ambiguous_home_plan');
  const plan = plans[0][1];
  const pro = new Set(['shattered-box', 'memory-pack', 'fleet-ops', 'audit-vault']);
  const starter = new Set(['constitution', 'handoff']);
  const expected = new Set([...pro, ...starter, 'arch-review', 'oh-my-sandbox']);
  const cards = storefront.replace(/<!--[\s\S]*?-->/g, '').matchAll(
    /<article\b([^>]*data-plugin-id="official\.([^"]+)"[^>]*)>([\s\S]*?)<\/article>/g,
  );
  for (const [, attrs, id, body] of cards) {
    if (!expected.delete(id)) throw Error('unknown_or_duplicate_plugin:' + id);
    const paid = pro.has(id);
    const access = paid ? 'darkmatter-pro' : 'free-github';
    const label = paid ? 'Requires ' + plan : 'Works with Free GitHub Account';
    const tier = paid ? 'tier-tag tier-pro' : 'tier-tag';
    if (!attrs.includes('data-access="' + access + '"') ||
        (body.match(/class="tier-tag\b/g) || []).length !== 1 ||
        !body.includes('<span class="' + tier + '">' + label + '</span>')) {
      throw Error('wrong_marketplace_access:' + id);
    }
    if (!starter.has(id) &&
        !body.includes('<span class="card-price-slot" data-price-slot>20% off with ' + plan + '</span>')) {
      throw Error('wrong_marketplace_discount:' + id);
    }
  }
  if (expected.size) throw Error('missing_marketplace_cards:' + [...expected].join(','));
}
