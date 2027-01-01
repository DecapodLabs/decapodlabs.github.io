// Comprehensive verification & negative-control test suite for Decapod Labs Services Storefront:
// 1. Global desktop & mobile header navigation (Marketplace -> Services -> ... -> Pricing)
// 2. Keyboard accessibility, ARIA contracts, and mobile responsive breakpoints
// 3. Canonical 11-offer catalog, exact USD pricing readback, and negative controls
// 4. Gated assessment checkout, checkout return states, offline API fallback, and /contact/?service=
// 5. Enterprise procurement, security, BYOA/BYOH, local-first/air-gap, IP ownership, and founder history
// 6. Restrained obsidian + paper design (zero glows, zero em-dashes, zero fake testimonials/staff, zero private leaks)
// 7. SEO metadata, canonical URLs, JSON-LD Service/Offer, sitemap.xml, robots.txt, llms.txt, and SHA-384 SRI

import {
  ALLOWED_CHECKOUT_RETURN_STATES,
  describeOfferPurchaseGate,
  findServiceOffer,
  formatUsdCents,
  parseCheckoutReturnParams,
  readServicesCatalog,
  validateQuoteId,
} from '../services/catalog.mjs';
import {
  buildConsultationHref,
  evaluateAssessmentGateSubmission,
  filterOffersByTier,
  normalizeLiveCatalogResponse,
} from '../services/storefront.mjs';

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('services_storefront_test_failed: ' + msg);
};

async function sha384Sri(path: string): Promise<string> {
  const bytes = await Deno.readFile(path);
  const digest = await crypto.subtle.digest('SHA-384', bytes as BufferSource);
  const bin = Array.from(new Uint8Array(digest), b => String.fromCharCode(b)).join('');
  return 'sha384-' + btoa(bin);
}

const CANONICAL_OFFERS = [
  ['svc.ai-readiness-assessment', 'ai-readiness-assessment', 'AI Readiness Assessment', 'assessment', 'one_time', 750000, '$7,500', '1 week', 'terms_and_capacity_confirmed'],
  ['svc.software-integrity-audit', 'software-integrity-audit', 'Software Integrity Audit', 'assessment', 'one_time', 1500000, '$15,000', '2 weeks', 'terms_and_capacity_confirmed'],
  ['svc.engineering-org-assessment', 'engineering-organization-assessment', 'Engineering Organization Assessment', 'assessment', 'one_time', 2500000, '$25,000', '2-3 weeks', 'terms_and_capacity_confirmed'],
  ['svc.governed-ai-adoption', 'governed-ai-adoption', 'Governed AI Adoption', 'pilot', 'one_time', 3500000, '$35,000', '30 days', 'qualified_pilot_sow'],
  ['svc.custom-intelligence-engineering', 'custom-intelligence-engineering', 'Custom Intelligence Engineering', 'custom', 'negotiated', 5000000, 'From $50,000', '4-8 weeks', 'proposal_and_signed_sow'],
  ['svc.security-governance-integration', 'security-governance-integration', 'Security & Governance Integration', 'custom', 'negotiated', 7500000, 'From $75,000', '6-10 weeks', 'proposal_and_signed_sow'],
  ['svc.enterprise-ai-integration', 'enterprise-ai-integration', 'Enterprise AI Integration', 'custom', 'negotiated', 12500000, 'From $125,000', '8-16 weeks', 'proposal_and_signed_sow'],
  ['svc.engineering-transformation', 'engineering-transformation', 'Engineering Transformation', 'custom', 'negotiated', 25000000, 'From $250,000', '16-24 weeks', 'proposal_and_signed_sow'],
  ['svc.fractional-cto', 'fractional-cto', 'Fractional CTO', 'recurring', 'recurring_monthly', 2000000, 'From $20,000/mo', 'Quarterly minimum (3 mo)', 'signed_retainer_agreement'],
  ['svc.embedded-ai-engineering', 'embedded-ai-engineering', 'Embedded AI Engineering', 'recurring', 'recurring_monthly', 4000000, 'From $40,000/mo', 'Quarterly minimum (3 mo)', 'signed_retainer_agreement'],
  ['svc.managed-engineering-capability', 'managed-engineering-capability', 'Managed Engineering Capability', 'recurring', 'recurring_monthly', 10000000, 'From $100,000/mo', 'Annual minimum (12 mo)', 'signed_managed_agreement'],
] as const;

Deno.test('Global desktop & mobile header navigation promotes Services right after Marketplace while preserving Products and footers', async () => {
  const [stylesCss, mainJs, buildDocsTs, specsHtml, marketplaceHtml, creatorHtml] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('scripts/build-docs.ts'),
    Deno.readTextFile('specs/index.html'),
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/creator/index.html'),
  ]);

  // styles.css defines restrained .nav-services styles for light + obsidian modes with zero glows
  assert(
    stylesCss.includes('.nav-links > a.nav-services') &&
      stylesCss.includes('.nav.nav-obsidian .nav-links > a.nav-services') &&
      stylesCss.includes('@media (max-width: 1240px)') &&
      stylesCss.includes('@media (max-width: 1120px)'),
    'styles.css must style .nav-services cleanly across light, obsidian, and responsive desktop breakpoints',
  );

  // main.js mobile drawer and Cmd+K palette include Services prominently alongside Marketplace
  assert(
    mainJs.includes('<a class="dl-mobile-nav-featured" href="/marketplace/">Marketplace</a>') &&
      mainJs.includes('<a class="dl-mobile-nav-featured" href="/services/">Services</a>') &&
      mainJs.indexOf('href="/services/">Services</a>') > mainJs.indexOf('href="/marketplace/">Marketplace</a>') &&
      mainJs.includes('href: "/services/"'),
    'main.js mobile drawer and Cmd+K palette must include Services prominently alongside Marketplace',
  );

  // scripts/build-docs.ts header and footer templates include Services
  assert(
    buildDocsTs.includes('<a class="nav-services" href="/services/">Services</a>') &&
      buildDocsTs.includes('<a href="/services/">Services</a>'),
    'scripts/build-docs.ts header and footer templates must include Services',
  );

  // /specs/ pure-CSS drawer includes Services after Marketplace
  const drawerIdxMkt = specsHtml.indexOf('<a href="/marketplace/">Marketplace</a>');
  const drawerIdxSvc = specsHtml.indexOf('<a href="/services/">Services</a>');
  assert(drawerIdxMkt > 0 && drawerIdxSvc > drawerIdxMkt, 'specs/index.html pure-CSS drawer must list Services right after Marketplace');

  // Marketplace & Creator pages preserve Marketplace #1 and Services #2
  for (const [label, html] of [['marketplace/index.html', marketplaceHtml], ['marketplace/creator/index.html', creatorHtml]] as const) {
    const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] ?? '';
    const mktPos = header.indexOf('class="nav-marketplace"');
    const svcPos = header.indexOf('class="nav-services" href="/services/">Services</a>');
    const prodPos = header.indexOf('href="/products.html"');
    assert(mktPos > 0 && svcPos > mktPos && prodPos > svcPos, `${label} must place Services cleanly between Marketplace and Products`);
  }

  // Site footers link to /services/
  for (const page of [
    'index.html',
    'products.html',
    'decapod.html',
    'enterprise/index.html',
    'contact/index.html',
    'trust/index.html',
    'research/index.html',
    'services/index.html',
  ]) {
    const html = await Deno.readTextFile(page);
    const footers = [...html.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi)];
    const lastFooter = footers[footers.length - 1]?.[0] ?? '';
    assert(lastFooter.includes('href="/services/"'), `${page} footer must link to /services/`);
  }
});

Deno.test('Canonical 11-offer catalog matches exact schema, order, USD pricing, routes, and fail-closed negative controls', async () => {
  const raw = await Deno.readTextFile('services/catalog.json');
  const catalog = readServicesCatalog(raw);
  assert(catalog.schema === 'decapod.services.catalog.v1', 'catalog schema mismatch');
  assert(catalog.catalog_version === 'services_2026_12_29_v1', 'catalog_version mismatch');
  assert(catalog.currency === 'USD', 'catalog currency must be USD');
  assert(catalog.live_checkout_enabled === false, 'live_checkout_enabled must default to false');
  assert(catalog.offers.length === 11, 'catalog must contain exactly 11 canonical offers');

  const servicesIndexHtml = await Deno.readTextFile('services/index.html');
  let lastIndexPos = -1;

  for (let i = 0; i < CANONICAL_OFFERS.length; i++) {
    const [id, slug, name, tier, billing, cents, priceDisplay, duration, gate] = CANONICAL_OFFERS[i];
    const offer = catalog.offers[i];
    assert(offer.id === id, `offer ${i} id mismatch: ${offer.id}`);
    assert(offer.slug === slug, `offer ${i} slug mismatch: ${offer.slug}`);
    assert(offer.name === name, `offer ${i} name mismatch: ${offer.name}`);
    assert(offer.tier === tier, `offer ${i} tier mismatch: ${offer.tier}`);
    assert(offer.billing_model === billing, `offer ${i} billing mismatch: ${offer.billing_model}`);
    assert(offer.starting_price_cents === cents, `offer ${i} cents mismatch: ${offer.starting_price_cents}`);
    assert(offer.price_display === priceDisplay, `offer ${i} price_display mismatch: ${offer.price_display}`);
    assert(formatUsdCents(cents, billing) === priceDisplay, `formatUsdCents mismatch for ${id}`);
    assert(offer.duration === duration, `offer ${i} duration mismatch: ${offer.duration}`);
    assert(offer.purchase_gate === gate, `offer ${i} gate mismatch: ${offer.purchase_gate}`);
    assert(offer.path === `/services/${slug}/`, `offer ${i} path mismatch`);
    assert(offer.consultation_path === `/contact/?service=${slug}`, `offer ${i} consultation_path mismatch`);
    assert(findServiceOffer(catalog, id)?.slug === slug, `findServiceOffer by id failed for ${id}`);
    assert(findServiceOffer(catalog, slug)?.id === id, `findServiceOffer by slug failed for ${slug}`);

    // Verify exact order and presence on /services/index.html
    const pos = servicesIndexHtml.indexOf(`data-service-id="${id}"`);
    assert(pos > lastIndexPos, `/services/index.html must list ${id} in exact canonical order`);
    lastIndexPos = pos;

    // Verify individual offer page exists and carries canonical pricing, duration, gate, and route
    const pageHtml = await Deno.readTextFile(`services/${slug}/index.html`);
    assert(pageHtml.includes(name.replace(/&/g, '&amp;')), `offer page ${slug} missing name`);
    assert(pageHtml.includes(priceDisplay), `offer page ${slug} missing exact price ${priceDisplay}`);
    assert(pageHtml.includes(duration), `offer page ${slug} missing duration ${duration}`);
    assert(pageHtml.includes(gate), `offer page ${slug} missing gate ${gate}`);
    assert(pageHtml.includes(`href="/contact/?service=${slug}"`), `offer page ${slug} missing consultation link`);
  }

  // Tier filtering helper sanity
  assert(filterOffersByTier(catalog.offers, 'all').length === 11, 'all tier must return 11');
  assert(filterOffersByTier(catalog.offers, 'assessment').length === 3, 'assessment tier must return 3');
  assert(filterOffersByTier(catalog.offers, 'pilot').length === 1, 'pilot tier must return 1');
  assert(filterOffersByTier(catalog.offers, 'custom').length === 4, 'custom tier must return 4');
  assert(filterOffersByTier(catalog.offers, 'recurring').length === 3, 'recurring tier must return 3');

  // Negative controls on catalog validation & USD formatting
  const obj = JSON.parse(raw);
  for (const invalid of [
    JSON.stringify({ ...obj, currency: 'EUR' }),
    JSON.stringify({ ...obj, live_catalog_endpoint: 'https://evil.invalid/services/catalog' }),
    JSON.stringify({ ...obj, offers: obj.offers.map((o: Record<string, unknown>, idx: number) => idx === 1 ? { ...o, price_display: '$999' } : o) }),
    JSON.stringify({ ...obj, offers: obj.offers.map((o: Record<string, unknown>, idx: number) => idx === 2 ? { ...o, purchase_gate: 'instant_free_pass' } : o) }),
    JSON.stringify({ ...obj, offers: obj.offers.map((o: Record<string, unknown>, idx: number) => idx === 3 ? { ...o, direct_checkout_eligible: true } : o) }),
    JSON.stringify({ ...obj, offers: obj.offers.map((o: Record<string, unknown>, idx: number) => idx === 0 ? { ...o, internal_cost_cents: 1000 } : o) }),
  ]) {
    let rejected = false;
    try {
      readServicesCatalog(invalid);
    } catch (err) {
      if (err instanceof Error && err.message === 'invalid_services_catalog') rejected = true;
    }
    assert(rejected, 'readServicesCatalog must reject tampered catalog');
  }

  let badCentsRejected = false;
  try {
    formatUsdCents(0, 'one_time');
  } catch {
    badCentsRejected = true;
  }
  assert(badCentsRejected, 'formatUsdCents must reject zero/non-positive cents');
});

Deno.test('Gated assessment checkout, checkout return states, offline API fallback, and /contact/?service= pre-selection hold fail-closed', async () => {
  const catalog = readServicesCatalog(await Deno.readTextFile('services/catalog.json'));
  const assessment = findServiceOffer(catalog, 'ai-readiness-assessment')!;
  const pilot = findServiceOffer(catalog, 'governed-ai-adoption')!;

  // Offline / unavailable API fallback keeps checkout closed without throwing
  const offline = normalizeLiveCatalogResponse(null);
  assert(offline.available === false && offline.live_checkout_enabled === false, 'null live response must normalize offline');
  const badSchema = normalizeLiveCatalogResponse({ schema: 'other.v1', live_checkout_enabled: true });
  assert(badSchema.available === false && badSchema.live_checkout_enabled === false, 'mismatched schema must fail closed');

  // Assessment checkout blocked when live checkout is disabled even if checkboxes + quote ID filled
  const blockedOffline = evaluateAssessmentGateSubmission(
    assessment,
    { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-0042' },
    offline,
  );
  assert(blockedOffline.allowed === false && blockedOffline.errors.length >= 1, 'offline checkout must remain blocked');

  // Assessment checkout requires ALL 3 user preconditions even when live API enables checkout
  const liveReady = normalizeLiveCatalogResponse({
    schema: 'decapod.services.catalog.v1',
    catalog_version: 'services_2026_12_29_v1',
    live_checkout_enabled: true,
    offers: [{ id: 'svc.ai-readiness-assessment', checkout_enabled: true, capacity_open: true }],
  });
  assert(liveReady.available === true && liveReady.live_checkout_enabled === true, 'valid live payload normalizes cleanly');

  const missingTerms = evaluateAssessmentGateSubmission(assessment, { termsAccepted: false, capacityConfirmed: true, quoteId: 'Q-2026-0042' }, liveReady);
  assert(missingTerms.allowed === false, 'must block when terms not accepted');
  const missingCap = evaluateAssessmentGateSubmission(assessment, { termsAccepted: true, capacityConfirmed: false, quoteId: 'Q-2026-0042' }, liveReady);
  assert(missingCap.allowed === false, 'must block when capacity not confirmed');
  const missingQuote = evaluateAssessmentGateSubmission(assessment, { termsAccepted: true, capacityConfirmed: true, quoteId: 'bad!' }, liveReady);
  assert(missingQuote.allowed === false, 'must block when quote ID is invalid');
  const allReady = evaluateAssessmentGateSubmission(assessment, { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-0042' }, liveReady);
  assert(allReady.allowed === true && allReady.quote_id === 'Q-2026-0042', 'must allow only when terms, capacity, quote ID, and live API are all satisfied');

  // Pilot / Custom / Recurring never permit direct self-serve checkout even when live_checkout_enabled is true
  const pilotGate = describeOfferPurchaseGate(pilot, liveReady);
  assert(pilotGate.direct_checkout_eligible === false && pilotGate.live_checkout_ready === false && pilotGate.requires_signed_sow === true, 'pilot must require signed SOW');

  // All 4 checkout return states parse cleanly and NEVER assert browser-side settlement confirmation
  for (const state of ALLOWED_CHECKOUT_RETURN_STATES) {
    const res = parseCheckoutReturnParams(`?checkout=${state}&quote=Q-2026-0999&service=software-integrity-audit`);
    assert(res.present === true && res.state === state, `checkout=${state} must parse`);
    assert(res.settlement_confirmed === false, `checkout=${state} must NEVER claim browser-side settlement`);
    assert(res.should_scrub_url === true, `checkout=${state} must trigger URL query scrub`);
    assert(res.quote_id === 'Q-2026-0999' && res.service_slug === 'software-integrity-audit', 'valid quote and service preserved');
  }
  const successReturn = parseCheckoutReturnParams('?checkout=success&quote=Q-2026-0999&service=ai-readiness-assessment');
  assert(/webhook reconciliation/i.test(successReturn.message), 'success return must state server-side webhook reconciliation');
  assert(validateQuoteId('<script>alert(1)</script>') === '', 'quote validator must reject XSS');
  assert(buildConsultationHref('ai-readiness-assessment', 'Q-2026-0042') === '/contact/?service=ai-readiness-assessment&quote=Q-2026-0042', 'consultation href builder mismatch');

  // Verify /contact/ booking.js ?service=<slug> allowlisted pre-selection & negative control
  const bookingSrc = await Deno.readTextFile('contact/booking.js');
  const sandbox: Record<string, unknown> = { URL, URLSearchParams, Intl, Date, Map, Set, Promise, setTimeout, clearTimeout };
  new Function('globalThis', 'window', bookingSrc)(sandbox, sandbox);
  const bookingApi = sandbox.DecapodBookingSurface as {
    resolveServiceInquiryParam: (search: string) => { slug: string; name: string; price: string; quote: string } | null;
  };
  const preselected = bookingApi.resolveServiceInquiryParam('?service=governed-ai-adoption&quote=Q-2026-0077');
  assert(preselected !== null && preselected.slug === 'governed-ai-adoption' && preselected.price === '$35,000' && preselected.quote === 'Q-2026-0077', 'contact booking.js must pre-select valid canonical service');
  assert(bookingApi.resolveServiceInquiryParam('?service=<script>evil</script>') === null, 'contact booking.js must reject unknown/XSS service slugs');

  // Verify all 3 assessment pages ship the interactive #assessmentCheckoutGate form
  for (const slug of ['ai-readiness-assessment', 'software-integrity-audit', 'engineering-organization-assessment']) {
    const html = await Deno.readTextFile(`services/${slug}/index.html`);
    assert(
      html.includes('id="assessmentCheckoutGate"') &&
        html.includes('id="gateAcceptTerms"') &&
        html.includes('id="gateConfirmCapacity"') &&
        html.includes('id="gateQuoteId"') &&
        html.includes('id="gateSubmitBtn"'),
      `assessment page ${slug} missing interactive gated checkout controls`,
    );
  }
});

Deno.test('Services hub covers buyer problems, procurement FAQ, BYOA/BYOH, local-first, IP separation, and honest founder history', async () => {
  const html = await Deno.readTextFile('services/index.html');

  // All 6 buyer problems
  for (const problem of [
    'Engineering Capacity',
    'Security &amp; Governance',
    'Fragmented Tooling',
    'Institutional Knowledge',
    'Custom Intelligence',
    'Technical Leadership',
  ]) {
    assert(html.includes(problem), `services/index.html missing buyer problem: ${problem}`);
  }

  // Procurement lifecycle (9 steps), legal agreements, BYOA/BYOH, local-first/air-gap, IP ownership, founder distinction
  for (const required of [
    'id="procurement-faq"',
    '1. Discovery',
    '2. Qualification',
    '3. Proposal',
    '4. Contract',
    '5. Payment',
    '6. Provisioning',
    '7. Delivery',
    '8. Acceptance',
    '9. Renewal',
    'Master Services Agreement (MSA)',
    'Statement of Work (SOW)',
    'DPA',
    'NDA',
    'BYOA',
    'BYOH',
    'local-first',
    'air-gapped',
    '100% ownership',
    'Decapod and Memoria remain free',
    'ABAXI Studio Pro',
    'Alex H. Raber',
    'prior engineering leadership experience',
    'never fabricates customer logos',
  ]) {
    assert(html.includes(required), `services/index.html missing procurement/IP/positioning disclosure: ${required}`);
  }
});

Deno.test('Services storefront enforces restrained obsidian + paper design (zero glows, zero em-dashes, zero unsafe sinks, zero fake claims, zero private leaks) and keyboard/mobile accessibility', async () => {
  const [css, catalogJs, storefrontJs, indexHtml] = await Promise.all([
    Deno.readTextFile('services/services.css'),
    Deno.readTextFile('services/catalog.mjs'),
    Deno.readTextFile('services/storefront.mjs'),
    Deno.readTextFile('services/index.html'),
  ]);

  // Zero glows in services/services.css
  assert(
    !/box-shadow\s*:|drop-shadow\(|text-shadow\s*:|radial-gradient\(/i.test(css),
    'services/services.css must stay restrained with zero box-shadow/drop-shadow/text-shadow/radial-gradient glows',
  );

  // Accessible :focus-visible, mobile breakpoints, and print stylesheet
  assert(
    css.includes(':focus-visible') &&
      css.includes('@media (max-width: 1020px)') &&
      css.includes('@media (max-width: 720px)') &&
      css.includes('@media (max-width: 560px)') &&
      css.includes('@media print') &&
      css.includes('min-height: 44px'),
    'services/services.css must enforce :focus-visible, responsive mobile breakpoints, >= 44px targets, and print rules',
  );

  // Keyboard accessibility & ARIA attributes on category filter tabs
  assert(
    indexHtml.includes('id="servicesTierFilters"') &&
      indexHtml.includes('aria-pressed="true"') &&
      indexHtml.includes('aria-controls="servicesCatalogGrid"') &&
      storefrontJs.includes("ev.key === 'ArrowRight'") &&
      storefrontJs.includes("ev.key === 'ArrowLeft'") &&
      storefrontJs.includes("ev.key === 'Home'") &&
      storefrontJs.includes("ev.key === 'End'") &&
      storefrontJs.includes("ev.key === 'Enter' || ev.key === ' '"),
    'services tier filter tabs must expose full ARIA and keyboard navigation support',
  );

  // Zero unsafe DOM sinks or eval/Function in /services/*.mjs
  for (const [name, src] of [['services/catalog.mjs', catalogJs], ['services/storefront.mjs', storefrontJs]] as const) {
    assert(
      !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function)\b/.test(src),
      `${name} must never use unsafe DOM sinks or eval/Function`,
    );
  }

  // Zero U+2014 em-dashes, zero private backlinks, zero fake testimonials/staff/SLAs across ALL /services/ files
  const privatePattern = new RegExp(
    '\\b' + ['propo', 'dus'].join('') + '\\b|#(?:118[1-6]|98[1-3]|1079|1178)\\b|\\bmargin_pct\\b|\\binternal_cost\\b',
    'i',
  );
  const fakeClaimPattern = /\b99\.9+%\s*SLA\b|\bguaranteed\s+\d+x\s+ROI\b|\bSOC\s*2\s+certified\b|\btestimonial\b/i;

  const allFiles = [
    'services/index.html',
    'services/services.css',
    'services/catalog.json',
    'services/catalog.mjs',
    'services/storefront.mjs',
    ...CANONICAL_OFFERS.map(([, slug]) => `services/${slug}/index.html`),
  ];
  for (const file of allFiles) {
    const text = await Deno.readTextFile(file);
    assert(!text.includes('\u2014'), `${file} must contain zero U+2014 em-dashes`);
    assert(!privatePattern.test(text), `${file} must contain zero private repo/issue/cost-formula leaks`);
    assert(!fakeClaimPattern.test(text), `${file} must contain zero fake SLAs, ROI promises, or testimonials`);
  }
});

Deno.test('Services SEO, unique metadata, JSON-LD Service/Offer, sitemap.xml, robots.txt, llms.txt, and SHA-384 SRI integrity hold', async () => {
  const [sitemap, robots, llms, cssSri, jsSri] = await Promise.all([
    Deno.readTextFile('sitemap.xml'),
    Deno.readTextFile('robots.txt'),
    Deno.readTextFile('llms.txt'),
    sha384Sri('services/services.css'),
    sha384Sri('services/storefront.mjs'),
  ]);

  assert(robots.includes('Sitemap: https://decapodlabs.ai/sitemap.xml'), 'robots.txt must expose sitemap');
  assert(!robots.includes('Disallow: /services'), 'robots.txt must allow indexing /services/');
  assert(sitemap.includes('<loc>https://decapodlabs.ai/services/</loc>'), 'sitemap.xml missing /services/');
  assert(llms.includes('https://decapodlabs.ai/services/') && llms.includes('https://decapodlabs.ai/services/catalog.json'), 'llms.txt must index /services/ and catalog.json');

  const titles = new Set<string>();
  const descs = new Set<string>();

  const pages = [
    { path: 'services/index.html', canonical: 'https://decapodlabs.ai/services/', expectedType: 'OfferCatalog' },
    ...CANONICAL_OFFERS.map(([, slug]) => ({
      path: `services/${slug}/index.html`,
      canonical: `https://decapodlabs.ai/services/${slug}/`,
      expectedType: 'Service',
    })),
  ];

  for (const page of pages) {
    const html = await Deno.readTextFile(page.path);
    assert(sitemap.includes(`<loc>${page.canonical}</loc>`), `sitemap.xml missing ${page.canonical}`);
    assert(html.includes(`<link rel="canonical" href="${page.canonical}">`), `${page.path} canonical mismatch`);
    assert(html.includes(`href="/services/services.css" integrity="${cssSri}"`), `${page.path} services.css SRI mismatch`);
    assert(html.includes(`src="/services/storefront.mjs" integrity="${jsSri}"`), `${page.path} storefront.mjs SRI mismatch`);
    assert(html.includes('lang="en"') && html.includes('name="viewport"') && html.includes('class="skip" href="#main"'), `${page.path} accessibility baseline missing`);

    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? '';
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? '';
    assert(title.length >= 15 && desc.length >= 60, `${page.path} title/description too short`);
    assert(!titles.has(title), `${page.path} duplicate title: ${title}`);
    assert(!descs.has(desc), `${page.path} duplicate description: ${desc}`);
    titles.add(title);
    descs.add(desc);

    const ldRaw = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
    assert(ldRaw, `${page.path} missing JSON-LD`);
    const ld = JSON.parse(ldRaw!);
    const ldString = JSON.stringify(ld);
    assert(ldString.includes(page.expectedType) && ldString.includes('"priceCurrency":"USD"'), `${page.path} JSON-LD missing ${page.expectedType} or USD offer`);
  }
});
