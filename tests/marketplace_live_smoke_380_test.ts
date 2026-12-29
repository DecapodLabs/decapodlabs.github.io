import {
  API_ORIGIN,
  GITHUB_AUTH_START_PATH,
  ONBOARDING_CONFIG_PATH,
  REQUIRED_SITE_PATHS,
  SITE_ORIGIN,
  computeSriSha384,
  extractDeclaredSri,
  runLiveMarketplaceSmoke,
  validateAuthRedirectChain,
  validateMarketplaceHygiene,
  validateOnboardingConfigResponse,
  validateSriParity,
} from '../scripts/check-marketplace-live.mjs';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error('marketplace_live_smoke_380_failed: ' + msg);
}

async function loadRepoFixtures() {
  const map: Record<string, string> = {};
  const fileMap: Record<string, string> = {
    '/marketplace/': 'marketplace/index.html',
    '/marketplace/storefront.css': 'marketplace/storefront.css',
    '/marketplace/storefront.mjs': 'marketplace/storefront.mjs',
    '/marketplace/catalog.json': 'marketplace/catalog.json',
    '/marketplace/index.json': 'marketplace/index.json',
    '/marketplace/creator/': 'marketplace/creator/index.html',
    '/marketplace/creator/creator.css': 'marketplace/creator/creator.css',
    '/marketplace/creator/creator.mjs': 'marketplace/creator/creator.mjs',
  };
  for (const [route, file] of Object.entries(fileMap)) {
    map[route] = await Deno.readTextFile(file);
  }
  return map;
}

Deno.test('#380 Post-deploy synthetic smoke checker passes end-to-end against local repo fixtures with mocked live API', async () => {
  const fixtures = await loadRepoFixtures();

  const mockFetch = (input: string | URL | Request, _init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.url);
    const parsed = new URL(rawUrl);

    if (parsed.origin === SITE_ORIGIN && Object.hasOwn(fixtures, parsed.pathname)) {
      return Promise.resolve(new Response(fixtures[parsed.pathname], {
        status: 200,
        headers: { 'last-modified': 'Tue, 29 Dec 2026 11:12:25 GMT' },
      }));
    }

    if (parsed.origin === API_ORIGIN && parsed.pathname + parsed.search === ONBOARDING_CONFIG_PATH) {
      return Promise.resolve(new Response(JSON.stringify({
        version: 1,
        project_origin: API_ORIGIN,
        publishable_key: 'sb_publishable_test_fixture',
        auth_providers: { github: true, google: false },
      }), { status: 200, headers: { 'content-type': 'application/json' } }));
    }

    if (parsed.origin === API_ORIGIN && parsed.pathname + parsed.search === GITHUB_AUTH_START_PATH) {
      return Promise.resolve(new Response(null, {
        status: 302,
        headers: {
          location: API_ORIGIN + '/auth/v1/authorize?provider=github&redirect_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F',
        },
      }));
    }

    if (parsed.origin === API_ORIGIN && parsed.pathname === '/auth/v1/authorize') {
      return Promise.resolve(new Response(null, {
        status: 302,
        headers: {
          location: 'https://github.com/login/oauth/authorize?client_id=example&response_type=code',
        },
      }));
    }

    return Promise.resolve(new Response('not found', { status: 404 }));
  };

  const report = await runLiveMarketplaceSmoke({
    fetchImpl: mockFetch as typeof fetch,
    cacheBust: 'test',
  });

  assert(report.ok === true, 'expected ok=true, got failures: ' + JSON.stringify(report.failures));
  assert(report.sri_verified === 4, 'expected 4 verified SRI digests, got ' + String(report.sri_verified));
  assert(report.hygiene_ok === true, 'hygiene must pass on current repo fixtures');
  assert(report.config_ok === true && report.github_auth_enabled === true, 'config check must verify github auth enabled');
  assert(
    report.oauth_redirect_chain.ok === true &&
      report.oauth_redirect_chain.hop1_status === 302 &&
      report.oauth_redirect_chain.hop1_target === 'https://api.decapodlabs.ai/auth/v1/authorize' &&
      report.oauth_redirect_chain.hop2_status === 302 &&
      report.oauth_redirect_chain.hop2_target === 'https://github.com/login/oauth/authorize',
    'two-hop GitHub OAuth 302 redirect chain must pass',
  );
  assert(Object.keys(report.checked_paths).length === REQUIRED_SITE_PATHS.length, 'must check all 8 required site paths');
});

Deno.test('#380 Negative controls fail closed on SRI drift, legacy banner regression, em-dashes, 404 auth redirect, and disabled GitHub provider', async () => {
  const fixtures = await loadRepoFixtures();

  // 1. SRI drift must fail loudly.
  const driftedAssets = { ...fixtures, '/marketplace/storefront.mjs': fixtures['/marketplace/storefront.mjs'] + '\n// drift' };
  const sriDrift = await validateSriParity(
    { '/marketplace/': fixtures['/marketplace/'], '/marketplace/creator/': fixtures['/marketplace/creator/'] },
    driftedAssets,
  );
  assert(sriDrift.ok === false, 'SRI drift must fail');
  assert(sriDrift.failures.some((f: string) => f.startsWith('sri_mismatch:/marketplace/storefront.mjs:')), 'must report exact storefront.mjs SRI mismatch');

  // Missing SRI attribute must also fail.
  const noSriHtml = fixtures['/marketplace/'].replace(/\s+integrity="sha384-[^"]+"/g, '');
  assert(extractDeclaredSri(noSriHtml, '/marketplace/storefront.mjs') === null, 'extractDeclaredSri must return null when attribute is absent');
  const sriMissing = await validateSriParity(
    { '/marketplace/': noSriHtml, '/marketplace/creator/': fixtures['/marketplace/creator/'] },
    fixtures,
  );
  assert(sriMissing.ok === false && sriMissing.failures.some((f: string) => f.includes('sri_missing_attribute')), 'missing SRI attribute must fail');

  // 2. Legacy scaffolding banner regression & em-dash injection must fail loudly.
  const legacyBanner = validateMarketplaceHygiene({
    ...fixtures,
    '/marketplace/': fixtures['/marketplace/'] + '<div>7 Informational Cards · 0 Published Releases</div>',
  });
  assert(
    legacyBanner.ok === false &&
      legacyBanner.failures.includes('legacy_scaffolding_in_marketplace_html:7 Informational Cards') &&
      legacyBanner.failures.includes('legacy_scaffolding_in_marketplace_html:0 Published Releases'),
    'legacy scaffolding regression must fail hygiene check',
  );

  const emDash = validateMarketplaceHygiene({
    ...fixtures,
    '/marketplace/creator/': fixtures['/marketplace/creator/'] + '<!-- bad \u2014 dash -->',
  });
  assert(emDash.ok === false && emDash.failures.includes('em_dash_detected:/marketplace/creator/'), 'U+2014 em-dash must fail hygiene check');

  const staleAuthHref = validateMarketplaceHygiene({
    ...fixtures,
    '/marketplace/': fixtures['/marketplace/'].replaceAll(
      'https://api.decapodlabs.ai/auth?provider=github&amp;return_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F',
      'https://api.decapodlabs.ai/api/auth/github/start?return_to=%2Fmarketplace%2F',
    ),
  });
  assert(
    staleAuthHref.ok === false &&
      staleAuthHref.failures.includes('legacy_scaffolding_in_marketplace_html:/api/auth/github/start') &&
      staleAuthHref.failures.includes('missing_live_github_auth_link_in_marketplace_html'),
    'stale 404 auth href regression must fail hygiene check',
  );

  // 3. Disabled or missing GitHub provider in config must fail loudly.
  const disabledGh = validateOnboardingConfigResponse(200, {
    project_origin: API_ORIGIN,
    publishable_key: 'sb_publishable_x',
    auth_providers: { github: false },
  });
  assert(disabledGh.ok === false && disabledGh.failures.includes('config_github_provider_disabled_or_missing'), 'disabled github provider must fail');

  const config500 = validateOnboardingConfigResponse(500, null);
  assert(config500.ok === false && config500.failures.includes('config_unexpected_status:500'), 'HTTP 500 config must fail');

  // 4. 404 auth redirect or foreign redirect target must fail loudly.
  const auth404 = validateAuthRedirectChain({ status: 404, location: null }, null);
  assert(auth404.ok === false && auth404.failures.includes('auth_hop1_unexpected_status:404'), '404 on /auth must fail');

  const foreignHop2 = validateAuthRedirectChain(
    { status: 302, location: API_ORIGIN + '/auth/v1/authorize?provider=github' },
    { status: 302, location: 'https://evil.example/login/oauth/authorize' },
  );
  assert(foreignHop2.ok === false && foreignHop2.failures.some((f: string) => f.startsWith('auth_hop2_unexpected_target:')), 'foreign OAuth redirect must fail');

  // Verify SHA-384 helper matches known empty digest.
  const emptySri = await computeSriSha384('');
  assert(emptySri === 'sha384-OLBgp1GsljhM2TJ+sbHjaiH9txEUvgdDTAzHv2P24donTt6/529l+9Ua0vFImLlb', 'unexpected SHA-384 empty digest: ' + emptySri);
});

Deno.test('#380 Post-deploy workflow enforces read-only permissions, workflow_run after pages-build-deployment, and zero unsafe sinks', async () => {
  const [workflow, script] = await Promise.all([
    Deno.readTextFile('.github/workflows/marketplace-live-smoke.yml'),
    Deno.readTextFile('scripts/check-marketplace-live.mjs'),
  ]);

  assert(workflow.includes('workflow_run:') && workflow.includes('pages-build-deployment'), 'workflow must trigger after pages-build-deployment');
  assert(workflow.includes('workflow_dispatch:'), 'workflow must support manual workflow_dispatch');
  assert(workflow.includes('contents: read') && !workflow.includes('contents: write'), 'workflow must stay strictly read-only');
  assert(workflow.includes('scripts/check-marketplace-live.mjs'), 'workflow must invoke scripts/check-marketplace-live.mjs');
  assert(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function|localStorage|sessionStorage)\b/.test(script), 'smoke script must contain zero unsafe sinks or browser storage');
  assert(!script.includes('\u2014') && !workflow.includes('\u2014'), 'smoke script and workflow must contain zero U+2014 em-dashes');
});
