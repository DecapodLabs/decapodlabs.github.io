import { checkMarketplaceAccess } from './support/marketplace-access.ts';

Deno.test('every Marketplace access tier and discount matches its homepage plan', async () => {
  const store = await Deno.readTextFile('marketplace/index.html');
  for (const plan of ['Darkmatter Pro', 'ABAXI Studio Pro']) {
    const home = '<h3>' + plan + '</h3>';
    const fixture = store.replaceAll(/Darkmatter Pro|ABAXI Studio Pro/g, plan);
    checkMarketplaceAccess(home, fixture);
    const other = plan === 'Darkmatter Pro' ? 'ABAXI Studio Pro' : 'Darkmatter Pro';
    for (const changed of [
      fixture.replace('Requires ' + plan, 'Requires ' + other),
      fixture.replace('Requires ' + plan, 'Requires Abaxi Studio Pro'),
      fixture.replace('20% off with ' + plan, '20% off with ' + other),
      fixture.replace('20% off with ' + plan, '10% off with ' + plan),
      fixture.replace('data-access="darkmatter-pro"', 'data-access="free-github"'),
      fixture.replace('Works with Free GitHub Account</span>', 'Requires ' + plan + '</span>'),
      fixture.replace('data-plugin-id="official.handoff"', ''),
      fixture.replace('data-plugin-id="official.handoff"', 'data-plugin-id="official.constitution"'),
    ]) {
      if (changed === fixture) throw Error('negative fixture did not change');
      let rejected = false;
      try { checkMarketplaceAccess(home, changed); }
      catch (error) {
        if (!(error instanceof Error) || !/^(wrong_marketplace_|missing_marketplace_|unknown_or_duplicate_plugin)/.test(error.message)) throw error;
        rejected = true;
      }
      if (!rejected) throw Error('inconsistent Marketplace offer accepted');
    }
  }
});
