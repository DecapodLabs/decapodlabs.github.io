import { pluginGuide, relatedWorkflow } from '../marketplace/workflows.mjs';
import { normalizeStorefrontState, resolvePluginCardActionState } from '../marketplace/storefront.mjs';
import { serviceMatches } from '../services/storefront.mjs';

function check(value: unknown, message: string) {
  if (!value) throw Error(message);
}

Deno.test('Every service points to a real plugin example and every example links back to a service', async () => {
  const { offers } = JSON.parse(await Deno.readTextFile('services/catalog.json'));
  const examples = JSON.parse(await Deno.readTextFile('marketplace/first-runs.json'));
  const html = await Deno.readTextFile('marketplace/index.html');
  const ids = [...html.matchAll(/data-plugin-id="([^"]+)"/g)].map(m => m[1]);
  check(ids.length === 8 && ids.length === Object.keys(examples).length, 'example coverage');
  for (const id of ids) {
    const guide = pluginGuide(id);
    const ex = examples[id];
    check(guide && guide.run === "decapod marketplace run " + id + " observe_delta --operation " + ex.operation + " --params '" + JSON.stringify(ex.params) + "'", id);
    check(guide && offers.some((o: {path: string}) => o.path === guide.servicePath), 'unknown service');
    check(guide && guide.discover.endsWith(id + ' capabilities'), 'discovery method');
  }
  for (const offer of offers) {
    const match = relatedWorkflow(offer.slug);
    const page = await Deno.readTextFile('services/' + offer.slug + '/index.html');
    check(match && ids.includes(match.id) && page.includes('href="' + match.href + '"'), offer.slug);
  }
  check(!pluginGuide('official.all-access') && !pluginGuide('__proto__'), 'bundles and unknown IDs cannot run');
  check(serviceMatches('pilot', 'official.oh-my-sandbox', 'pilot', 'OH MY sandbox'), 'plugin search');
  check(!serviceMatches('assessment', 'official.handoff', 'pilot', 'handoff'), 'tier intersection');
});

Deno.test('Availability and ownership independently gate install commands', () => {
  const id = 'official.handoff';
  for (const state of ['revoked', 'held', 'unpublished', 'withdrawn', 'pending', 'unavailable', 'permanently_revoked']) {
    const session = normalizeStorefrontState({
      authenticated: true, github_login: 'user', purchased: [id],
      offers: [{plugin_id: id, release_state: state, checkout_allowed: true, net_monthly_cents: 0}],
    });
    const action = resolvePluginCardActionState(id, session);
    check(action && !action.can_purchase && !action.can_install && !action.install_cmd, state);
  }
  const bundle = 'official.all-access';
  const owned = normalizeStorefrontState({authenticated: true, github_login: 'user', purchased: [id, bundle], release_states: {[id]: 'available', [bundle]: 'available'}});
  check(!resolvePluginCardActionState(bundle, owned)?.install_cmd, 'bundle');
  check(resolvePluginCardActionState(id, owned)?.install_cmd === 'decapod marketplace install official.handoff', 'available');
  check(!resolvePluginCardActionState(id, null)?.install_cmd, 'signed out');
});

Deno.test('An account record without release state cannot advertise an installation', () => {
  const id = 'official.handoff';
  for (const purchased of [[id], [{ plugin_id: id, status: 'active' }]]) {
    const state = normalizeStorefrontState({ authenticated: true, github_login: 'demo', purchased });
    const action = resolvePluginCardActionState(id, state);
    check(state?.owned_count === 1 && !action?.install_cmd && !action?.can_purchase, 'unconfirmed release');
  }
});
