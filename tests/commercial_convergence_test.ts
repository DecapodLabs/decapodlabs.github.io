// Darkmatter Pro Commercial Experience Convergence tests:
// 1. Desktop-to-web purchase-intent parity in cloud-flow.js, shared/legacy-handoff.js, and admin/admin.js
// 2. Public purchasing estimator (/pricing/ + pricing.js) calculations, uneven allocations, portable export, checkout handoff
// 3. Enterprise procurement & trust experience (/trust/index.html) without fabricated claims or internal leaks

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('commercial_convergence_failed: ' + msg);
};

async function portalContract() {
  const { asset_release, publication_profile } = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  if (asset_release === '20261225-darkmatter-153-pricing-polish' && publication_profile === undefined) {
    return { path: '/darkmatter/', purchaseContract: 'darkmatter_pro', flowName: 'DecapodCloudFlow', handoffName: 'buildDarkmatterHandoffTarget' } as const;
  }
  assert((asset_release === '20261231-abaxi-studio-portal-1' || asset_release === '20270101-abaxi-studio-portal-2') && publication_profile === 'abaxi-identity', 'unrecognized portal contract');
  return { release: asset_release, path: '/admin/', purchaseContract: 'v1', flowName: 'AbaxiCloudFlow', handoffName: 'buildAccountHandoffTarget' } as const;
}

async function loadScript<T>(path: string, exportName: string, extraGlobals: Record<string, unknown> = {}): Promise<T> {
  const code = await Deno.readTextFile(path);
  const sandbox: Record<string, unknown> = {
    URL,
    URLSearchParams,
    Intl,
    Date,
    Map,
    Set,
    Promise,
    setTimeout,
    clearTimeout,
    TextEncoder,
    TextDecoder,
    crypto,
    btoa,
    atob,
    ...extraGlobals,
  };
  const fn = new Function('globalThis', 'window', code);
  fn(sandbox, sandbox);
  const exported = sandbox[exportName];
  assert(exported, 'expected global export ' + exportName + ' from ' + path);
  return exported as T;
}

interface CloudFlowApi {
  ASSET_RELEASE: string;
  buildAccountHandoffTarget: CloudFlowApi['buildDarkmatterHandoffTarget'];
  parseSourceParam: (s: string) => { status: string; source: string | null; valid: boolean };
  parseSeatParam: (s: string) => { status: string; seats: number | null; alias?: string; valid: boolean };
  parseObserverParam: (s: string) => { status: string; observers: number | null; alias?: string; valid: boolean };
  parseBillingParam: (s: string) => { status: string; billing: string | null; alias?: string; valid: boolean };
  parseRepoSearch: (s: string) => { status: string; slug: string | null; alias?: string; valid: boolean };
  parseRepoCountParam: (s: string) => { status: string; repos: number | null; valid: boolean };
  parsePurchaseContractParam: (s: string) => { status: string; contract: string | null; valid: boolean };
  ACTIVATION_STAGES: ReadonlyArray<{ id: string; label: string }>;
  buildActivationProgression: (input?: Record<string, unknown>) => {
    stages: Array<{ id: string; label: string; status: string }>;
    completedCount: number;
    totalCount: number;
    currentStageId: string;
    currentStageLabel: string;
    paymentConfirmed: boolean;
    activationComplete: boolean;
    allowDuplicateCheckout: boolean;
    summary: string;
  };
  parsePurchaseIntent: (s: string) => {
    present: boolean;
    purchaseContract: string | null;
    source: string | null;
    repo: string | null;
    repos: number | null;
    seats: number | null;
    observers: number | null;
    billing: string | null;
    intent: string | null;
    legacyMapped: boolean;
  };
  buildPurchaseHandoffUrl: (opts: Record<string, unknown>) => string;
  buildDarkmatterHandoffTarget: (loc: { pathname: string; search: string; hash: string }) => {
    target: string;
    preservedParams: string[];
  };
}

interface LegacyHandoffApi {
  buildAccountHandoffTarget: LegacyHandoffApi['buildDarkmatterHandoffTarget'];
  buildDarkmatterHandoffTarget: (loc: { pathname: string; search: string; hash: string }) => {
    target: string;
    preservedParams: string[];
  };
}

interface EstimatorApi {
  calculateEstimate: (input: {
    billing?: string;
    cadence?: string;
    repos: Array<{ name?: string; contributors: number; observers?: number }>;
  }) => {
    schemaVersion: string;
    billing: string;
    repoCount: number;
    totalContributors: number;
    totalObservers: number;
    totalSeats: number;
    grossMonthlyListCents: number;
    annualListCents: number;
    annualBilledCents: number;
    annualSavingsCents: number;
    discountAppliedCents: number;
    effectiveMonthlyCents: number;
    billedTotalCents: number;
    prepaidAvailable: boolean;
    disclaimer: string;
    repos: Array<{
      name: string;
      contributors: number;
      observers: number;
      monthlyListCents: number;
      annualBilledCents: number;
    }>;
  };
  formatEstimateMarkdown: (est: ReturnType<EstimatorApi['calculateEstimate']>) => string;
  formatEstimatePlainText: (est: ReturnType<EstimatorApi['calculateEstimate']>) => string;
  buildCheckoutHandoffUrl: (est: ReturnType<EstimatorApi['calculateEstimate']>, opts?: Record<string, unknown>) => string;
  hydrateStateFromSearch: (search: string, flow: CloudFlowApi) => {
    billing: string;
    source: string;
    repos: Array<{ name: string; contributors: number; observers: number }>;
  };
}

Deno.test('cloud-flow.js accepts source=desktop plus canonical and legacy desktop purchase-intent parameters seamlessly', async () => {
  const expected = await portalContract();
  const flow = await loadScript<CloudFlowApi>('cloud-flow.js', expected.flowName);

  // source=desktop, web, pricing, cli, admin, agent all accepted
  for (const src of ['desktop', 'web', 'pricing', 'cli', 'admin', 'agent']) {
    const res = flow.parseSourceParam('?source=' + src);
    assert(res.valid && res.source === src, 'expected valid source=' + src);
  }
  assert(!flow.parseSourceParam('?source=untrusted_widget').valid, 'unknown source must be rejected');

  // Legacy desktop params (contributors, cadence, repository, overseer_seats)
  const legacyDesktop = flow.parsePurchaseIntent(
    '?source=desktop&contributors=6&cadence=annual&overseer_seats=2&repos=5&repository=acme/core',
  );
  assert(legacyDesktop.present, 'desktop purchase intent must be present');
  assert(legacyDesktop.source === 'desktop', 'source=desktop preserved');
  assert(legacyDesktop.seats === 6, 'contributors mapped to seats=6');
  assert(legacyDesktop.billing === 'year', 'cadence=annual mapped to billing=year');
  assert(legacyDesktop.observers === 2, 'overseer_seats mapped to observers=2');
  assert(legacyDesktop.repos === 5, 'repos=5 preserved');
  assert(legacyDesktop.repo === 'acme/core', 'repository mapped to repo=acme/core');
  assert(legacyDesktop.purchaseContract === 'darkmatter_pro', 'purchaseContract defaults to darkmatter_pro');
  assert(legacyDesktop.intent === 'onboard', 'explicit purchase intent sets intent=onboard');
  assert(legacyDesktop.legacyMapped === true, 'legacyMapped flag set');

  // Canonical params (seats, billing, observers, repos, repo, purchase_contract)
  const canonical = flow.parsePurchaseIntent(
    '?source=pricing&purchase_contract=darkmatter_pro&seats=30&observers=4&repos=5&billing=month',
  );
  assert(canonical.present && canonical.source === 'pricing', 'canonical pricing intent present');
  assert(canonical.seats === 30 && canonical.observers === 4 && canonical.repos === 5, 'canonical counts preserved');
  assert(canonical.billing === 'month' && canonical.purchaseContract === 'darkmatter_pro', 'canonical billing & contract');
  assert(canonical.legacyMapped === false, 'canonical params do not set legacyMapped');

  // Conflicting canonical + legacy aliases fail closed
  assert(!flow.parseSeatParam('?seats=6&contributors=8').valid, 'conflicting seats vs contributors must fail closed');
  assert(!flow.parseBillingParam('?billing=month&cadence=annual').valid, 'conflicting billing vs cadence must fail closed');

  // Keep historical inputs valid while new links stay on the account origin.
  const handoff = flow.buildPurchaseHandoffUrl({
    origin: 'https://decapodlabs.ai',
    source: 'desktop',
    contributors: 6,
    cadence: 'annual',
    observers: 2,
    repos: 5,
    repository: 'acme/core',
  });
  const parsedUrl = new URL(handoff);
  assert(parsedUrl.origin === 'https://decapodlabs.ai' && parsedUrl.pathname === expected.path, 'same-origin account handoff');
  assert(parsedUrl.searchParams.get('intent') === 'onboard', 'handoff sets intent=onboard');
  assert(parsedUrl.searchParams.get('purchase_contract') === expected.purchaseContract, 'release-specific purchase contract');
  assert(flow.parsePurchaseIntent(parsedUrl.search).purchaseContract === 'darkmatter_pro', 'backend product identifier survives public alias');
  assert(parsedUrl.searchParams.get('seats') === '6', 'handoff canonicalizes contributors -> seats');
  assert(parsedUrl.searchParams.get('billing') === 'year', 'handoff canonicalizes cadence -> billing');
  assert(parsedUrl.searchParams.get('observers') === '2', 'handoff preserves observers');
  assert(parsedUrl.searchParams.get('repos') === '5', 'handoff preserves repos');
  assert(parsedUrl.searchParams.get('repo') === 'acme/core', 'handoff canonicalizes repository -> repo');
  assert(parsedUrl.searchParams.get('source') === 'desktop', 'handoff preserves source=desktop');

  // Legacy handoff in cloud-flow.js & shared/legacy-handoff.js preserves & canonicalizes desktop intent
  const legacyHandoff = await loadScript<LegacyHandoffApi>('shared/legacy-handoff.js', 'DecapodLegacyHandoff');
  // Existing desktop clients can still use the earlier API on either publication.
  const prior = await loadScript<CloudFlowApi>('cloud-flow.js', 'DecapodCloudFlow');
  assert(prior.ASSET_RELEASE === '20261225-darkmatter-153-pricing-polish', 'retain the historical client release');
  if (expected.flowName === 'AbaxiCloudFlow') {
    assert(flow.ASSET_RELEASE === expected.release, 'new client has a separate runtime release');
  }
  const oldOrder = new URL(prior.buildPurchaseHandoffUrl({ source: 'desktop', seats: 6, observers: 2, billing: 'year' }));
  assert(oldOrder.origin === 'https://decapodlabs.ai' && oldOrder.pathname === '/darkmatter/', 'previous client URL');
  assert(oldOrder.searchParams.get('purchase_contract') === 'darkmatter_pro', 'previous client contract');
  const resumed = flow.parsePurchaseIntent(oldOrder.search);
  assert(resumed.seats === 6 && resumed.observers === 2 && resumed.billing === 'year', 'previous selection remains readable');
  for (const mod of [prior, legacyHandoff]) {
    const old = mod.buildDarkmatterHandoffTarget({pathname: '/cloud/', search: '?contributors=6&cadence=annual', hash: ''});
    const oldUrl = new URL(old.target, 'https://decapodlabs.ai');
    assert(oldUrl.origin === 'https://decapodlabs.ai' && oldUrl.pathname === '/darkmatter/', 'retained compatibility API');
    assert(oldUrl.searchParams.get('seats') === '6' && oldUrl.searchParams.get('billing') === 'year', 'retained selection');
  }
  for (const mod of [flow, legacyHandoff]) {
    const res = mod[expected.handoffName]({
      pathname: '/cloud/',
      search: '?source=desktop&contributors=6&cadence=annual&observers=2&repos=5&repository=acme/core&purchase_contract=darkmatter_pro',
      hash: '',
    });
    const t = new URL(res.target, 'https://decapodlabs.ai');
    assert(t.origin === 'https://decapodlabs.ai' && t.pathname === expected.path, 'same-origin account handoff');
    assert(t.searchParams.get('source') === 'desktop', 'legacy handoff preserves source=desktop');
    assert(t.searchParams.get('seats') === '6', 'legacy handoff canonicalizes contributors -> seats');
    assert(t.searchParams.get('billing') === 'year', 'legacy handoff canonicalizes cadence -> billing');
    assert(t.searchParams.get('observers') === '2', 'legacy handoff preserves observers');
    assert(t.searchParams.get('repos') === '5', 'legacy handoff preserves repos');
    assert(t.searchParams.get('repo') === 'acme/core', 'legacy handoff canonicalizes repository -> repo');
    assert(t.searchParams.get('intent') === 'onboard', 'legacy handoff ensures explicit intent=onboard');
  }

  // 7-stage durable post-payment activation continuity & no-duplicate-purchase guard
  assert(Array.isArray(flow.ACTIVATION_STAGES) && flow.ACTIVATION_STAGES.length === 7, '7 activation stages defined');
  const prePay = flow.buildActivationProgression({ purchaseSubmitted: false });
  assert(prePay.totalCount === 7 && prePay.completedCount === 0 && prePay.currentStageId === 'purchase', 'pre-payment starts at stage 1');
  assert(prePay.paymentConfirmed === false && prePay.allowDuplicateCheckout === true, 'pre-payment permits checkout');

  const paidPendingOrg = flow.buildActivationProgression({
    purchaseSubmitted: true,
    orderState: 'paid',
  });
  assert(paidPendingOrg.paymentConfirmed === true && paidPendingOrg.allowDuplicateCheckout === false, 'confirmed payment blocks duplicate checkout');
  assert(paidPendingOrg.completedCount === 2 && paidPendingOrg.currentStageId === 'organization_provisioned', 'confirmed payment advances to organization_provisioned');
  assert(paidPendingOrg.summary.includes('do not pay again'), 'confirmed payment summary warns against duplicate payment');

  const completeActivation = flow.buildActivationProgression({
    purchaseSubmitted: true,
    paymentVerified: true,
    organizationId: 'org_test',
    backendAuthorized: true,
    firstSharedEvidenceVerified: true,
  });
  assert(completeActivation.completedCount === 7 && completeActivation.activationComplete === true, 'all 7 stages complete');
  assert(completeActivation.allowDuplicateCheckout === false, 'completed activation forbids duplicate checkout');
});

Deno.test('Public purchasing estimator calculates golden 5x6=30 seats (USD 1,500/mo), uneven mixed-role fleets, annual discount, portable exports, and checkout handoff', async () => {
  const catalog = await loadScript<Record<string, unknown>>('shared/pricing-catalog.js', 'DecapodPricingCatalog');
  const expected = await portalContract();
  const flow = await loadScript<CloudFlowApi>('cloud-flow.js', expected.flowName);
  const estimator = await loadScript<EstimatorApi>('pricing.js', 'DecapodPurchasingEstimator', {
    DecapodPricingCatalog: catalog,
    [expected.flowName]: flow,
  });

  // Golden scenario: 5 repos x 6 Contributors = 30 seats = USD 1,500.00 gross monthly list
  const goldenMonthly = estimator.calculateEstimate({
    billing: 'month',
    repos: [
      { name: 'repo-1', contributors: 6, observers: 0 },
      { name: 'repo-2', contributors: 6, observers: 0 },
      { name: 'repo-3', contributors: 6, observers: 0 },
      { name: 'repo-4', contributors: 6, observers: 0 },
      { name: 'repo-5', contributors: 6, observers: 0 },
    ],
  });
  assert(goldenMonthly.repoCount === 5, '5 repos');
  assert(goldenMonthly.totalContributors === 30 && goldenMonthly.totalObservers === 0 && goldenMonthly.totalSeats === 30, '30 contributor seats');
  assert(goldenMonthly.grossMonthlyListCents === 150000, 'expected 150000 cents, got ' + goldenMonthly.grossMonthlyListCents);
  assert(goldenMonthly.billedTotalCents === 150000, 'monthly billed total is 150000 cents');
  assert(goldenMonthly.annualSavingsCents === 144000, 'annual savings is 144000 cents (8%)');
  assert(goldenMonthly.prepaidAvailable === false, 'zero disabled prepaid commitments advertised');
  assert(/server(?:-side)? quote/i.test(goldenMonthly.disclaimer), 'explicit server quote disclaimer');

  // Same golden scenario on annual billing: 30 * 552 USD = 16,560.00/yr (1,380.00/mo effective)
  const goldenAnnual = estimator.calculateEstimate({
    billing: 'year',
    repos: [
      { name: 'repo-1', contributors: 6, observers: 0 },
      { name: 'repo-2', contributors: 6, observers: 0 },
      { name: 'repo-3', contributors: 6, observers: 0 },
      { name: 'repo-4', contributors: 6, observers: 0 },
      { name: 'repo-5', contributors: 6, observers: 0 },
    ],
  });
  assert(goldenAnnual.annualBilledCents === 1656000, 'expected 1656000 cents/yr, got ' + goldenAnnual.annualBilledCents);
  assert(goldenAnnual.effectiveMonthlyCents === 138000, 'effective monthly is 138000 cents/mo');
  assert(goldenAnnual.discountAppliedCents === 144000, '8% annual discount applied');

  // Uneven per-repo mixed-role fleet (Contributor 50 USD/mo + Observer 20 USD/mo, annual 8% off)
  const mixed = estimator.calculateEstimate({
    billing: 'year',
    repos: [
      { name: 'platform-api', contributors: 8, observers: 2 },
      { name: 'web-client', contributors: 4, observers: 2 },
      { name: 'infra-ops', contributors: 2, observers: 3 },
    ],
  });
  // 14 contributors * 50 = 700; 7 observers * 20 = 140 => 840/mo gross list
  assert(mixed.totalContributors === 14 && mixed.totalObservers === 7, '14 contributors + 7 observers');
  assert(mixed.grossMonthlyListCents === 84000, 'expected 84000 cents/mo gross list, got ' + mixed.grossMonthlyListCents);
  // Annual: 14 * 552 (7,728) + 7 * 220.80 (1,545.60) = 9,273.60 = 927360 cents
  assert(mixed.annualBilledCents === 927360, 'expected 927360 cents/yr, got ' + mixed.annualBilledCents);

  // Minimum 1 Contributor enforced per enrolled repository
  const minEnforced = estimator.calculateEstimate({
    billing: 'month',
    repos: [{ name: 'empty-try', contributors: 0, observers: 2 }],
  });
  assert(minEnforced.totalContributors === 1, 'minimum 1 contributor enforced per repo');

  // Portable Markdown & plain-text exports carry exact figures and procurement link
  const md = estimator.formatEstimateMarkdown(goldenMonthly);
  const txt = estimator.formatEstimatePlainText(goldenMonthly);
  assert(md.includes('$' + '1,500.00/mo') && md.includes('repo-5') && md.includes('/trust/#procurement'), 'Markdown export complete');
  assert(txt.includes('$' + '1,500.00/mo') && txt.includes('repo-5') && txt.includes('/trust/#procurement'), 'Plain text export complete');

  // Checkout handoff URL preserves exact selected configuration
  const checkoutUrl = new URL(estimator.buildCheckoutHandoffUrl(mixed, { flow, origin: 'https://decapodlabs.ai' }));
  assert(checkoutUrl.origin === 'https://decapodlabs.ai' && checkoutUrl.pathname === expected.path, 'same-origin account handoff');
  assert(checkoutUrl.searchParams.get('purchase_contract') === expected.purchaseContract, 'release-specific purchase contract');
  assert(flow.parsePurchaseIntent(checkoutUrl.search).purchaseContract === 'darkmatter_pro', 'backend product identifier survives public alias');
  assert(checkoutUrl.searchParams.get('intent') === 'onboard', 'intent=onboard set');
  assert(checkoutUrl.searchParams.get('repos') === '3', 'repos=3');
  assert(checkoutUrl.searchParams.get('seats') === '14', 'seats=14');
  assert(checkoutUrl.searchParams.get('observers') === '7', 'observers=7');
  assert(checkoutUrl.searchParams.get('billing') === 'year', 'billing=year');

  // Incoming desktop URL pre-populates estimator cleanly
  const hydrated = estimator.hydrateStateFromSearch('?source=desktop&contributors=30&cadence=annual&repos=5', flow);
  assert(hydrated.source === 'desktop' && hydrated.billing === 'year' && hydrated.repos.length === 5, 'hydrated desktop params');
  assert(hydrated.repos.every(r => r.contributors === 6), '30 seats across 5 repos hydrates to 6 per repo');
});

Deno.test('All site-owned ABAXI Studio Pro CTAs carry explicit purchase intent with zero disabled prepaid or Propodus leaks', async () => {
  const canonicalProHtmlHref =
    'https://decapodlabs.ai/admin/?intent=onboard&amp;purchase_contract=v1&amp;source=web&amp;seats=1&amp;billing=month';
  const canonicalProJsUrl =
    'https://decapodlabs.ai/admin/?intent=onboard&purchase_contract=v1&source=web&seats=1&billing=month';

  const [indexHtml, enterpriseHtml, productsHtml, contactHtml, researchHtml, mainJs, adminJs, llmsTxt, pubDoc, checkSiteTs] =
    await Promise.all([
      Deno.readTextFile('index.html'),
      Deno.readTextFile('enterprise/index.html'),
      Deno.readTextFile('products.html'),
      Deno.readTextFile('contact/index.html'),
      Deno.readTextFile('research/index.html'),
      Deno.readTextFile('main.js'),
      Deno.readTextFile('admin/admin.js'),
      Deno.readTextFile('llms.txt'),
      Deno.readTextFile('docs/cloud-app-publication.md'),
      Deno.readTextFile('scripts/check-site.ts'),
    ]);

  // Homepage #pricing AND .closing-stage Pro CTAs carry explicit purchase intent and relative /pricing/
  const closingSection = indexHtml.match(/<section class="closing-stage"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert(
    indexHtml.includes('href="' + canonicalProHtmlHref + '">Get ABAXI Studio Pro'),
    'index.html #pricing Get ABAXI Studio Pro CTA must initiate explicit purchase intent',
  );
  assert(
    closingSection.includes('href="' + canonicalProHtmlHref + '">Get ABAXI Studio Pro'),
    'index.html closing CTA band must include Get ABAXI Studio Pro with explicit purchase intent',
  );
  assert(
    closingSection.includes('href="/pricing/">Estimate team cost'),
    'index.html closing CTA band must include relative /pricing/ Estimate team cost CTA',
  );
  assert(!indexHtml.includes('https://decapodlabs.ai/pricing'), 'index.html must use relative /pricing/ links');

  // Enterprise, Products, Contact, Research Pro CTAs all carry canonical purchase intent
  const fiftyLabel = '$' + '50/mo';
  assert(
    enterpriseHtml.includes('href="' + canonicalProHtmlHref + '">Start ABAXI Studio Pro (' + fiftyLabel + ')'),
    'enterprise/index.html Start ABAXI Studio Pro CTA must initiate explicit purchase intent',
  );
  assert(
    productsHtml.includes('href="' + canonicalProHtmlHref + '">Get ABAXI Studio Pro (' + fiftyLabel + ')') &&
      productsHtml.includes('href="/pricing/">Estimate team cost'),
    'products.html ABAXI Studio card must expose purchase-first Get ABAXI Studio Pro and Estimate team cost CTAs',
  );
  assert(
    contactHtml.includes('href="' + canonicalProHtmlHref + '">Start ABAXI Studio Pro (' + fiftyLabel + ')') &&
      !contactHtml.includes('href="https://abaxistudio.com/">Start ABAXI Studio Pro'),
    'contact/index.html Start ABAXI Studio Pro CTA must initiate explicit purchase intent',
  );
  assert(
    researchHtml.includes('href="' + canonicalProHtmlHref + '">Start ABAXI Studio Pro (' + fiftyLabel + ')') &&
      researchHtml.includes('href="/pricing/">Estimate team cost') &&
      !researchHtml.includes('href="https://abaxistudio.com/">Start ABAXI Studio Pro'),
    'research/index.html Start ABAXI Studio Pro CTA must initiate explicit purchase intent',
  );

  // main.js: Talk to us drawer, Cmd+K palette, and mobile nav drawer all use canonical purchase-first URL + /pricing/
  assert(
    mainJs.includes('startPro.href = "' + canonicalProJsUrl + '"'),
    'main.js Talk to us drawer Start ABAXI Studio Pro CTA must initiate explicit purchase intent',
  );
  assert(
    (mainJs.includes('title: "Start ABAXI Studio Pro (' + fiftyLabel + ')"') ||
      mainJs.includes('title: "Start ABAXI Studio Pro (" + "$" + "50/mo)"')) &&
      mainJs.includes('href: "' + canonicalProJsUrl + '"') &&
      mainJs.includes('title: "Pricing & Purchasing Estimator"') &&
      mainJs.includes('href: "/pricing/"'),
    'main.js Cmd+K palette must expose purchase-first ABAXI Studio Pro checkout and /pricing/ estimator',
  );
  assert(
    mainJs.includes('href="' + canonicalProHtmlHref + '">Get ABAXI Studio Pro') &&
      mainJs.includes('href="/pricing/">Estimate team cost'),
    'main.js mobile nav drawer must expose purchase-first Get ABAXI Studio Pro and Estimate team cost CTAs',
  );

  // Zero disabled 24-month prepaid claims on marketing surfaces
  assert(!/24-Month Prepaid|17\.2% savings/i.test(indexHtml), 'index.html must not advertise disabled 24-month prepaid commitments');
  assert(!/24-month prepaid|17\.2% savings/i.test(enterpriseHtml), 'enterprise/index.html must not advertise disabled 24-month prepaid commitments');

  // Zero internal Propodus codename leaks on index.html or main.js
  assert(!/propodus/i.test(indexHtml), 'index.html must contain zero Propodus internal codename leaks');
  assert(!/propodus/i.test(mainJs), 'main.js must contain zero Propodus internal codename leaks');

  assert(indexHtml.includes('href="/pricing/"'), 'index.html must link to /pricing/ estimator');
  assert(indexHtml.includes('href="/trust/index.html#procurement"'), 'index.html must link to /trust/index.html#procurement');
  assert(
    adminJs.includes('flow.parsePurchaseIntent') && adminJs.includes('decapod:pending-purchase-intent'),
    'admin/admin.js must parse purchase intent and persist across auth/reload/cancel',
  );

  // Consistent top-nav Pricing link across trust, decapod, founder essays, clack, and open specs
  for (const navPage of [
    'trust/index.html',
    'decapod.html',
    'tbop.html',
    'tecr.html',
    'teea.html',
    'trwa.html',
    'tiai.html',
    'clack/index.html',
    'ltaw/index.html',
    'specs/index.html',
    'specs/extension-sdk/index.html',
    'specs/causal-inquisition/index.html',
    'specs/crypto-agility/index.html',
  ]) {
    const html = await Deno.readTextFile(navPage);
    const nav = html.match(/<nav\b[^>]+aria-label="Site navigation"[\s\S]*?<\/nav>/)?.[0] ?? '';
    assert(nav.includes('href="/pricing/">Pricing</a>') || nav.includes('href="/#pricing">Pricing</a>'), navPage + ' top nav must include a Pricing link');
  }

  // Discovery, docs, and static checker alignment
  assert(
    llmsTxt.includes('https://decapodlabs.ai/pricing/') && llmsTxt.includes('https://decapodlabs.ai/trust/#procurement'),
    'llms.txt must index canonical /pricing/ estimator and /trust/#procurement brief',
  );
  assert(
    pubDoc.includes('https://decapodlabs.ai/pricing/') && !pubDoc.includes('`cloud/index.html`, `pricing.html`, `pricing/index.html`'),
    'docs/cloud-app-publication.md must describe /pricing/ as the canonical purchasing estimator rather than a legacy redirect',
  );
  assert(
    checkSiteTs.includes("'pricing/index.html'") && checkSiteTs.includes("'enterprise/index.html'"),
    'scripts/check-site.ts checkedDocs must validate pricing/index.html and enterprise/index.html',
  );
});

Deno.test('/trust/index.html covers enterprise procurement, permission boundaries, honest compliance posture, and zero Propodus internal leaks', async () => {
  const trustHtml = await Deno.readTextFile('trust/index.html');

  for (const required of [
    'id="procurement"',
    'id="permission-boundaries"',
    'CONTRACTING ENTITY &amp; CONTACT',
    'PURCHASING, RENEWAL &amp; PAYMENTS',
    'DATA HANDLING, RETENTION &amp; EXPORT',
    'HOSTING, SUBPROCESSORS &amp; COMPLIANCE POSTURE',
    'Supported jurisdictions',
    'Cancellation &amp; renewal',
    'Invoices &amp; payment methods',
    'subject to enterprise review and written agreement',
    'zero GitHub repository admin privileges',
    'does <strong>not</strong> automatically grant organization financial or billing authority',
    'no unnecessary paid Contributor seats',
    'does <strong>not</strong> claim third-party certifications',
    'href="/pricing/"',
    'href="/status/"',
    'href="/contact/"',
  ]) {
    assert(trustHtml.includes(required), '/trust/index.html missing enterprise procurement disclosure: ' + required);
  }

  // Zero internal Propodus leaks in trust/index.html
  assert(!/\bpropodus\b/i.test(trustHtml), '/trust/index.html must contain zero Propodus internal leaks');
  // Zero fabricated certification claims
  assert(!/\bSOC\s*2\s+certified\b|\bISO\s*27001\s+certified\b|\bHIPAA\s+compliant\b|\b99\.9+%\s+SLA\b/i.test(trustHtml), 'must not claim fabricated certifications or SLAs');
});

Deno.test('newly published Studio plan links use the supported neutral handoff alias only', async () => {
  for (const page of ['index.html', 'products.html', 'contact/index.html', 'enterprise/index.html',
    'films/index.html', 'research/index.html', 'main.js', 'docs/abaxi-studio/teams-and-pro/index.html', 'docs/darkmatter/teams-and-darkmatter-pro/index.html']) {
    const source = (await Deno.readTextFile(page)).replaceAll('&amp;', '&');
    assert(source.includes('https://decapodlabs.ai/admin/?intent=onboard&purchase_contract=v1&source=web'),
      page + ' must provide the current same-origin plan link');
    assert(!source.includes('purchase_contract=darkmatter_pro'), page + ' must not generate legacy orders');
  }
});
