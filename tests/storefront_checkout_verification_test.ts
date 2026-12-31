// Comprehensive Deno verification suite for website & storefront checkout paths:
// - Pro mixed-seat quote preservation (1 repo x 2 Contributors + 1 Observer = $120/mo or $1,324.80/yr)
//   across GitHub auth, accepted quote, Stripe /g/pay/ handoff, and return status polling
// - Marketplace provider-backed sale eligibility, removal of fallback purchase links,
//   strictly free base Constitution guard, and verified HTTPS provider URLs (including /g/pay/)
// - Services verified assessment checkout: offline refusal preserved, eligible quote -> real
//   server-created Checkout/invoice handoff (never routing to /contact/), GitHub PKCE preservation,
//   cancel/expiry handling, pending polling, dropped return resume, and reload/double-click idempotency

import {
  ALWAYS_FREE_PLUGIN_IDS,
  buildGithubStartUrl,
  evaluateMarketplaceSaleEligibility,
  isAlwaysFreePlugin,
  normalizeStorefrontState,
  resolvePluginCardActionState,
  sanitizeCheckoutUrl,
} from '../marketplace/storefront.mjs';
import { readCatalog, readPublicIndex } from '../marketplace/catalog.mjs';
import { findServiceOffer, readServicesCatalog } from '../services/catalog.mjs';
import {
  SERVICES_ENDPOINTS,
  buildServicesGithubStartUrl,
  createServicesCheckoutController,
  deriveServiceIdempotencyKey,
  evaluateAssessmentGateSubmission,
  isAllowedServiceCheckoutUrl,
  normalizeLiveCatalogResponse,
  validateServerServiceQuote,
} from '../services/storefront.mjs';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error('storefront_checkout_verification_failed: ' + msg);
}

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
    removeItem(k: string) {
      map.delete(k);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

// ============================================================================
// Pro Checkout: Mixed-Seat Quote Preservation Through Auth, Checkout & Return
// ============================================================================

Deno.test('Pro checkout preserves signed-out mixed-seat quote (1 repo x 2 Contributors + 1 Observer = $120/mo or $1,324.80/yr) through auth, checkout /g/pay/, and return polling', async () => {
  const [indexHtml, pricingCatalogSrc, cloudFlowSrc, pricingSrc, adminSrc] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('shared/pricing-catalog.js'),
    Deno.readTextFile('cloud-flow.js'),
    Deno.readTextFile('pricing.js'),
    Deno.readTextFile('admin/admin.js'),
  ]);

  // 1. Homepage Get Darkmatter Pro links directly into /darkmatter/ purchase-first contract.
  assert(
    indexHtml.includes('href="https://decapodlabs.ai/darkmatter/?intent=onboard&amp;purchase_contract=darkmatter_pro&amp;source=web&amp;seats=1&amp;billing=month">Get Darkmatter Pro'),
    'homepage Get Darkmatter Pro CTA must target /darkmatter/ purchase-first onboarding',
  );

  // 2. Evaluate embedded catalog, cloud-flow, and estimator in an isolated sandbox.
  const sandbox: Record<string, unknown> = {
    URL,
    URLSearchParams,
    Math,
    Number,
    String,
    Array,
    Object,
    Date,
    RegExp,
    Error,
    JSON,
    Map,
    Set,
    WeakMap,
  };
  new Function('globalThis', 'window', pricingCatalogSrc)(sandbox, sandbox);
  new Function('globalThis', 'window', cloudFlowSrc)(sandbox, sandbox);
  new Function('globalThis', 'window', pricingSrc)(sandbox, sandbox);

  const catalog = sandbox.DecapodPricingCatalog as {
    calculatePlanSubtotal: (plan: Record<string, unknown>) => Record<string, unknown>;
  };
  const flow = sandbox.DecapodCloudFlow as {
    buildPurchaseHandoffUrl: (opts: Record<string, unknown>) => string;
    parsePurchaseIntent: (search: string) => Record<string, unknown>;
    isAllowedCheckoutUrl: (url: string) => boolean;
    buildActivationProgression: (input: Record<string, unknown>) => Record<string, unknown>;
  };
  const estimator = sandbox.DecapodPurchasingEstimator as {
    calculateEstimate: (input: Record<string, unknown>) => Record<string, unknown>;
    buildCheckoutHandoffUrl: (est: Record<string, unknown>, opts?: Record<string, unknown>) => string;
  };

  // Monthly mixed-seat quote: 1 repo x (2 Contributors * $50 + 1 Observer * $20) = $120.00/mo (12000 cents).
  const monthlySub = catalog.calculatePlanSubtotal({ billing: 'month', seats: 2, overseerSeats: 1 });
  assert(monthlySub.subtotal_cents === 12000, `expected 12000 cents ($120/mo), got ${monthlySub.subtotal_cents}`);
  const monthlyEst = estimator.calculateEstimate({
    billing: 'month',
    repos: [{ name: 'acme/core', contributors: 2, observers: 1 }],
  });
  assert(monthlyEst.billedTotalCents === 12000 && monthlyEst.totalContributors === 2 && monthlyEst.totalObservers === 1, 'monthly estimator must equal $120.00/mo');

  // Annual mixed-seat quote: 1 repo x (2 Contributors * $552 + 1 Observer * $220.80) = $1,324.80/yr (132480 cents).
  const annualSub = catalog.calculatePlanSubtotal({ billing: 'year', seats: 2, overseerSeats: 1 });
  assert(annualSub.subtotal_cents === 132480, `expected 132480 cents ($1,324.80/yr), got ${annualSub.subtotal_cents}`);
  const annualEst = estimator.calculateEstimate({
    billing: 'year',
    repos: [{ name: 'acme/core', contributors: 2, observers: 1 }],
  });
  assert(annualEst.billedTotalCents === 132480 && annualEst.totalContributors === 2 && annualEst.totalObservers === 1, 'annual estimator must equal $1,324.80/yr');

  // 3. Handoff URL preserves exact mixed-seat shape and parses back losslessly.
  const monthlyHref = estimator.buildCheckoutHandoffUrl(monthlyEst, { flow, origin: 'https://decapodlabs.ai', source: 'web' });
  const parsedMonthly = flow.parsePurchaseIntent(new URL(monthlyHref).search);
  assert(
    parsedMonthly.present === true &&
      parsedMonthly.repos === 1 &&
      parsedMonthly.seats === 2 &&
      parsedMonthly.observers === 1 &&
      parsedMonthly.billing === 'month' &&
      parsedMonthly.purchaseContract === 'darkmatter_pro',
    'monthly mixed-seat handoff must round-trip losslessly',
  );

  const annualHref = estimator.buildCheckoutHandoffUrl(annualEst, { flow, origin: 'https://decapodlabs.ai', source: 'web' });
  const parsedAnnual = flow.parsePurchaseIntent(new URL(annualHref).search);
  assert(
    parsedAnnual.present === true &&
      parsedAnnual.repos === 1 &&
      parsedAnnual.seats === 2 &&
      parsedAnnual.observers === 1 &&
      parsedAnnual.billing === 'year',
    'annual mixed-seat handoff must round-trip losslessly',
  );

  // 4. Verified HTTPS Stripe checkout URLs including /g/pay/ are accepted; foreign/insecure URLs fail closed.
  assert(flow.isAllowedCheckoutUrl('https://checkout.stripe.com/g/pay/cs_test_a1b2c3'), 'must accept Stripe /g/pay/ hosted checkout URL');
  assert(flow.isAllowedCheckoutUrl('https://checkout.stripe.com/c/pay/cs_test_a1b2c3'), 'must accept Stripe /c/pay/ hosted checkout URL');
  assert(flow.isAllowedCheckoutUrl('https://invoice.stripe.com/i/acct_test/inv_123'), 'must accept Stripe hosted invoice URL');
  assert(!flow.isAllowedCheckoutUrl('http://checkout.stripe.com/g/pay/cs_test_a1b2c3'), 'must reject non-HTTPS checkout URL');
  assert(!flow.isAllowedCheckoutUrl('https://evil.example/g/pay/cs_test_a1b2c3'), 'must reject foreign checkout host');

  // 5. Portal preserves mixed-seat intent across GitHub auth, validates quote, hands off checkout, and polls return status.
  for (const requiredSymbol of [
    'writePendingPurchaseIntentStorage(onboardingState.purchasePlan)',
    'onboarding_intent: incomingOnboardingIntent ? Object.assign({}, incomingOnboardingIntent) : null',
    'pendingFlowBeforeScrub.onboarding_intent',
    'validatePurchaseFirstQuote',
    'entry.overseer_capacity = row.observers',
    'flow.isAllowedCheckoutUrl(res.checkout_url)',
    'pollOnboardingContinuation',
    'reconcileCheckoutWithoutContinuation',
  ]) {
    assert(adminSrc.includes(requiredSymbol), `admin/admin.js missing required Pro checkout preservation guard: ${requiredSymbol}`);
  }

  // 6. Activation progression prevents duplicate checkout once payment is confirmed.
  const confirmed = flow.buildActivationProgression({
    purchaseSubmitted: true,
    paymentConfirmed: true,
    organizationId: 'org-1',
  });
  assert(confirmed.paymentConfirmed === true && confirmed.allowDuplicateCheckout === false, 'confirmed payment must block duplicate checkout');
});

// ============================================================================
// Marketplace: Sale Eligibility, No Fallback Purchase Links, Free Constitution
// ============================================================================

Deno.test('Marketplace removes fallback purchase links, keeps base Constitution strictly free, and accepts Stripe /g/pay/ provider URLs', async () => {
  const [marketHtml, marketIndexRaw] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/index.json'),
  ]);

  // 1. Static HTML contains zero fallback ?buy= purchase links.
  assert(!/%3Fbuy%3D|\?buy=/.test(marketHtml), 'marketplace/index.html must contain zero static fallback ?buy= purchase links');

  // 2. Base Constitution is strictly free in constants, catalog validator, index.json, and storefront action resolver.
  assert(ALWAYS_FREE_PLUGIN_IDS.includes('official.constitution') && isAlwaysFreePlugin('official.constitution'), 'official.constitution must be marked always-free');
  const index = readPublicIndex(marketIndexRaw);
  const constEntry = index.informational_modules.find((m: { id: string }) => m.id === 'official.constitution');
  assert(constEntry && constEntry.pricing_tier === 'free' && constEntry.outside_paid_grid === true, 'marketplace/index.json must mark official.constitution free outside paid grid');

  // Catalog validator rejects any attempt to publish official-constitution as paid.
  let paidConstRejected = false;
  try {
    readCatalog(JSON.stringify({
      schema: 'decapod.marketplace.public.v1',
      listings: [{
        id: 'official-constitution',
        publisher: 'decapodlabs',
        github_owner_id: 260842993,
        name: 'Constitution Pack',
        summary: 'Base Constitution',
        version: '1.0.0',
        source: 'closed',
        status: 'approved',
        availability: 'available',
        pricing_tier: 'paid',
        task: 'Provide base doctrine',
        decapod: '0.207.0',
        targets: ['linux-x86_64'],
        permissions: 'Read-only',
        data_use: 'Local only',
        support: 'https://decapodlabs.ai/docs/',
      }],
    }));
  } catch (err) {
    if (err instanceof Error && err.message === 'invalid_public_catalog') paidConstRejected = true;
  }
  assert(paidConstRejected, 'readCatalog must reject official-constitution with pricing_tier=paid');

  // Even if a server payload attempts to price official.constitution, storefront forces it free and non-purchasable.
  const hostileConstState = normalizeStorefrontState({
    authenticated: true,
    github_login: 'buyer',
    offers: [{
      plugin_id: 'official.constitution',
      list_monthly_cents: 2900,
      net_monthly_cents: 2900,
      release_state: 'available',
      checkout_allowed: true,
      checkout_url: 'https://checkout.stripe.com/g/pay/cs_test_bad',
    }],
  });
  const constAction = resolvePluginCardActionState('official.constitution', hostileConstState, []);
  assert(
    constAction !== null &&
      constAction.mode === 'free' &&
      constAction.cta_label === 'Enable' &&
      constAction.can_purchase === false &&
      constAction.can_checkout_live === false &&
      constAction.checkout_url === null,
    'base Constitution must stay strictly free even against a paid server payload',
  );
  const constAuthUrl = new URL(buildGithubStartUrl('official.constitution'));
  const constReturn = new URL(constAuthUrl.searchParams.get('return_to') || '');
  assert(!constReturn.searchParams.has('buy'), 'buildGithubStartUrl must never attach ?buy= for base Constitution');

  // 3. Sale eligibility requires ALL four proofs: published eligible release, current quote, authorized price, working payment path.
  const futureIso = new Date(Date.now() + 3600_000).toISOString();
  const expiredIso = new Date(Date.now() - 60_000).toISOString();

  const missingOffer = evaluateMarketplaceSaleEligibility('official.arch-review', null, null, []);
  assert(!missingOffer.eligible && missingOffer.reasons.includes('release_not_eligible') && missingOffer.reasons.includes('missing_current_quote'), 'missing offer must fail sale eligibility');

  const expiredQuoteState = normalizeStorefrontState({
    authenticated: true,
    github_login: 'buyer',
    offers: [{
      plugin_id: 'official.arch-review',
      net_monthly_cents: 2900,
      release_state: 'available',
      checkout_allowed: true,
      quote_expires_at: expiredIso,
    }],
  });
  const expiredAction = resolvePluginCardActionState('official.arch-review', expiredQuoteState, []);
  assert(expiredAction !== null && expiredAction.can_purchase === false && expiredAction.cta_label === 'Inspect', 'expired quote must fail closed to Inspect');

  const unauthorizedPriceState = normalizeStorefrontState({
    authenticated: true,
    github_login: 'buyer',
    offers: [{
      plugin_id: 'official.arch-review',
      net_monthly_cents: 2900,
      release_state: 'available',
      checkout_allowed: true,
      price_authorized: false,
      quote_expires_at: futureIso,
    }],
  });
  const unauthPriceAction = resolvePluginCardActionState('official.arch-review', unauthorizedPriceState, []);
  assert(unauthPriceAction !== null && unauthPriceAction.can_purchase === false && unauthPriceAction.cta_label === 'Inspect', 'unauthorized price must fail closed');

  const validStripeGPayUrl = 'https://checkout.stripe.com/g/pay/cs_test_plugin_01';
  const eligibleState = normalizeStorefrontState({
    authenticated: true,
    github_login: 'buyer',
    darkmatter_pro_active: true,
    live_sale_approved: true,
    offers: [{
      plugin_id: 'official.arch-review',
      list_monthly_cents: 7900,
      pro_discount_cents: 1580,
      net_monthly_cents: 6320,
      release_state: 'available',
      checkout_allowed: true,
      price_authorized: true,
      quote_expires_at: futureIso,
      checkout_url: validStripeGPayUrl,
    }],
  });
  const eligibleAction = resolvePluginCardActionState('official.arch-review', eligibleState, []);
  assert(
    eligibleAction !== null &&
      eligibleAction.sale_eligible === true &&
      eligibleAction.can_checkout_live === true &&
      eligibleAction.cta_label === 'Buy now' &&
      eligibleAction.checkout_url === validStripeGPayUrl,
    'fully eligible paid plugin must allow live checkout with verified Stripe /g/pay/ URL',
  );

  // 4. Provider HTTPS URL sanitizer accepts Stripe /g/pay/, /c/pay/, invoice.stripe.com, billing.stripe.com and rejects hostile URLs.
  assert(sanitizeCheckoutUrl('https://checkout.stripe.com/g/pay/cs_test_abc') === 'https://checkout.stripe.com/g/pay/cs_test_abc', 'accepts /g/pay/');
  assert(sanitizeCheckoutUrl('https://invoice.stripe.com/i/acct_1/inv_1') === 'https://invoice.stripe.com/i/acct_1/inv_1', 'accepts invoice.stripe.com');
  assert(sanitizeCheckoutUrl('http://checkout.stripe.com/g/pay/cs_test_abc') === null, 'rejects HTTP');
  assert(sanitizeCheckoutUrl('https://evil.example/g/pay/cs_test_abc') === null, 'rejects foreign host');
  assert(sanitizeCheckoutUrl('https://user:pass@checkout.stripe.com/g/pay/cs_test_abc') === null, 'rejects userinfo');
});

// ============================================================================
// Services: Verified Assessment Checkout, Offline Refusal, Auth & Idempotency
// ============================================================================

Deno.test('Services assessment checkout preserves offline refusal, wires eligible quote to server Checkout/invoice (never /contact/), preserves auth, handles cancel/expiry/pending, and enforces single-purchase idempotency', async () => {
  const catalog = readServicesCatalog(await Deno.readTextFile('services/catalog.json'));
  const assessment = findServiceOffer(catalog, 'ai-readiness-assessment')!;
  assert(assessment.starting_price_cents === 750000, 'AI Readiness Assessment must be $7,500 (750000 cents)');

  // 1. Offline / static fallback refusal preserved (Proceed to verified checkout disabled, zero checkout calls).
  const offlineState = normalizeLiveCatalogResponse(null);
  const offlineEval = evaluateAssessmentGateSubmission(
    assessment,
    { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' },
    offlineState,
  );
  assert(offlineEval.allowed === false && offlineEval.gate.live_checkout_ready === false, 'offline fallback must keep checkout disabled');

  const capacityClosedState = normalizeLiveCatalogResponse({
    schema: 'decapod.services.catalog.v1',
    catalog_version: 'services_2026_12_29_v1',
    live_checkout_enabled: true,
    offers: [{ id: 'svc.ai-readiness-assessment', checkout_enabled: true, capacity_open: false }],
  });
  const capClosedEval = evaluateAssessmentGateSubmission(
    assessment,
    { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' },
    capacityClosedState,
  );
  assert(capClosedEval.allowed === false, 'closed capacity must keep checkout disabled');

  // 2. Server quote validator rejects expired, unapproved, wrong-amount, or unbound quotes fail-closed.
  const futureIso = new Date(Date.now() + 3600_000).toISOString();
  const expiredIso = new Date(Date.now() - 10_000).toISOString();
  const validQuoteObj = {
    quote_id: 'Q-2026-7500',
    service_id: 'svc.ai-readiness-assessment',
    status: 'approved',
    currency: 'USD',
    amount_cents: 750000,
    buyer_identity: 'acct_buyer_01',
    scope: 'AI Readiness Assessment (2 repos, 1 week)',
    capacity_confirmed: true,
    terms_version: '2026-12-29',
    expires_at: futureIso,
    engagement_id: 'eng_7500_01',
  };
  assert(validateServerServiceQuote(validQuoteObj, assessment, 'Q-2026-7500').valid === true, 'valid server-bound quote must pass');
  assert(validateServerServiceQuote({ ...validQuoteObj, expires_at: expiredIso }, assessment, 'Q-2026-7500').reason === 'quote_expired', 'expired quote must fail closed');
  assert(validateServerServiceQuote({ ...validQuoteObj, status: 'draft' }, assessment, 'Q-2026-7500').reason === 'quote_not_approved', 'unapproved quote must fail closed');
  assert(validateServerServiceQuote({ ...validQuoteObj, amount_cents: 500000 }, assessment, 'Q-2026-7500').reason === 'amount_mismatch', 'mismatched amount must fail closed');
  assert(validateServerServiceQuote({ ...validQuoteObj, service_id: 'svc.software-integrity-audit' }, assessment, 'Q-2026-7500').reason === 'service_mismatch', 'mismatched service must fail closed');
  assert(validateServerServiceQuote({ ...validQuoteObj, capacity_confirmed: false }, assessment, 'Q-2026-7500').reason === 'capacity_not_confirmed', 'unconfirmed capacity must fail closed');

  // 3. Trusted provider checkout/invoice URL validation (including Stripe /g/pay/ and invoice.stripe.com).
  assert(isAllowedServiceCheckoutUrl('https://checkout.stripe.com/g/pay/cs_test_svc_7500'), 'must accept Stripe /g/pay/');
  assert(isAllowedServiceCheckoutUrl('https://invoice.stripe.com/i/acct_test/inv_svc_7500'), 'must accept Stripe hosted invoice');
  assert(!isAllowedServiceCheckoutUrl('https://decapodlabs.ai/contact/?service=ai-readiness-assessment'), 'contact URL is never a checkout URL');
  assert(!isAllowedServiceCheckoutUrl('https://evil.example/g/pay/cs_test_svc_7500'), 'foreign host rejected');

  // 4. Full lifecycle: signed-out submit -> GitHub PKCE auth -> return -> quote verify -> server Checkout handoff (NEVER /contact/) -> double-click & reload idempotency -> dropped return resume & pending polling -> settled!
  const liveReady = normalizeLiveCatalogResponse({
    schema: 'decapod.services.catalog.v1',
    catalog_version: 'services_2026_12_29_v1',
    live_checkout_enabled: true,
    offers: [{ id: 'svc.ai-readiness-assessment', checkout_enabled: true, capacity_open: true }],
  });

  const storage = createMemoryStorage();
  const navigations: string[] = [];
  let checkoutCreateCalls = 0;
  let statusCalls = 0;
  let serverStatusSequence = ['open', 'pending', 'settled'];

  const fakeFetch = async (url: string, init?: RequestInit) => {
    const jsonResp = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

    if (url === SERVICES_ENDPOINTS.onboardingConfig) {
      return jsonResp(200, { publishable_key: 'pk_public_test_key' });
    }
    if (url === SERVICES_ENDPOINTS.pkceTokenExchange) {
      return jsonResp(200, { access_token: 'tok_verified_buyer', expires_in: 3600 });
    }
    if (url === SERVICES_ENDPOINTS.quoteVerify) {
      const auth = (init?.headers as Record<string, string>)?.Authorization || '';
      assert(auth === 'Bearer tok_verified_buyer', 'quote retrieval must send authenticated bearer token');
      return jsonResp(200, { quote: validQuoteObj });
    }
    if (url === SERVICES_ENDPOINTS.checkoutCreate) {
      checkoutCreateCalls++;
      const body = JSON.parse(String(init?.body || '{}'));
      assert(body.idempotency_key === deriveServiceIdempotencyKey('svc.ai-readiness-assessment', 'Q-2026-7500'), 'checkout creation must send deterministic idempotency key');
      assert(body.amount_cents === 750000 && body.currency === 'USD', 'checkout creation must bind exact USD cents');
      return jsonResp(200, {
        status: 'open',
        order_id: 'ord_svc_001',
        continuation: 'cont_svc_001_abcdef',
        engagement_id: 'eng_7500_01',
        checkout_url: 'https://checkout.stripe.com/g/pay/cs_test_svc_7500',
      });
    }
    if (url === SERVICES_ENDPOINTS.checkoutStatus) {
      statusCalls++;
      const nextStatus = serverStatusSequence.shift() || 'settled';
      return jsonResp(200, {
        status: nextStatus,
        service_id: 'svc.ai-readiness-assessment',
        order_id: 'ord_svc_001',
        continuation: 'cont_svc_001_abcdef',
        engagement_id: 'eng_7500_01',
        checkout_url: nextStatus === 'open' ? 'https://checkout.stripe.com/g/pay/cs_test_svc_7500' : null,
      });
    }
    return jsonResp(404, { error: 'not_found' });
  };

  const controller = createServicesCheckoutController({
    fetch: fakeFetch,
    storage,
    navigate: (u: string) => navigations.push(u),
    sleep: async () => {},
    pollIntervalMs: 0,
    maxPollAttempts: 5,
  });

  // Step A: Signed-out submit preserves purchase intent and starts GitHub PKCE auth.
  const firstStep = await controller.submitVerifiedAssessmentCheckout(
    assessment,
    { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' },
    liveReady,
  );
  assert(firstStep.outcome === 'auth_redirect', 'unauthenticated submit must start GitHub login');
  assert(navigations.length === 1 && navigations[0].startsWith('https://api.decapodlabs.ai/auth?provider=github'), 'must redirect to GitHub OAuth');
  assert(!navigations[0].includes('/contact/'), 'eligible submit must never route to /contact/');
  const preserved = controller.readPendingPurchase('svc.ai-readiness-assessment');
  assert(preserved !== null && preserved.quote_id === 'Q-2026-7500' && preserved.terms_accepted === true && preserved.capacity_confirmed === true, 'purchase intent must be preserved across GitHub login');

  // Step B: Return from GitHub login with ?code=&login_nonce= exchanges PKCE token cleanly.
  const authReturnUrl = new URL(new URL(navigations[0]).searchParams.get('return_to') || '');
  const nonce = authReturnUrl.searchParams.get('login_nonce') || '';
  const authResult = await controller.completeAuthCallbackIfPresent(`?code=gh_pkce_code_1&login_nonce=${nonce}&quote=Q-2026-7500&resume_checkout=1`);
  assert(authResult.status === 'authenticated' && controller.readActiveSession() !== null, 'PKCE callback must establish authenticated session');

  // Step C: Concurrent double-click after auth creates EXACTLY ONE server checkout session and navigates to Stripe /g/pay/.
  const [click1, click2] = await Promise.all([
    controller.submitVerifiedAssessmentCheckout(assessment, { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' }, liveReady),
    controller.submitVerifiedAssessmentCheckout(assessment, { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' }, liveReady),
  ]);
  assert(click1.outcome === 'checkout_redirect' && click2.outcome === 'checkout_redirect', 'double-click must resolve to the same single checkout');
  assert(checkoutCreateCalls === 1, `double-click must invoke checkout creation once, got ${checkoutCreateCalls}`);
  assert(navigations[1] === 'https://checkout.stripe.com/g/pay/cs_test_svc_7500', 'must navigate to verified Stripe /g/pay/ URL');

  // Step D: Page reload (fresh controller reading same storage) recovers the ONE open checkout without creating a duplicate.
  const reloadedController = createServicesCheckoutController({
    fetch: fakeFetch,
    storage,
    navigate: (u: string) => navigations.push(u),
    sleep: async () => {},
    pollIntervalMs: 0,
    maxPollAttempts: 5,
  });
  const afterReload = await reloadedController.submitVerifiedAssessmentCheckout(
    assessment,
    { termsAccepted: true, capacityConfirmed: true, quoteId: 'Q-2026-7500' },
    liveReady,
  );
  assert(afterReload.outcome === 'reused_checkout' && afterReload.checkout_url === 'https://checkout.stripe.com/g/pay/cs_test_svc_7500', 'page reload must reuse the existing open checkout');
  assert(checkoutCreateCalls === 1, 'page reload must never create a second checkout session');

  // Step E: Dropped browser return (no ?checkout= query param!) resumes pending polling and settles to the single engagement.
  const progressStates: string[] = [];
  const resumed = await reloadedController.resumeDroppedReturnIfPresent(
    assessment,
    liveReady,
    '',
    (p: { status: string }) => progressStates.push(p.status),
  );
  assert(resumed !== null && resumed.outcome === 'settled' && resumed.settlement_confirmed === true, 'dropped return must poll through pending to settled');
  assert(resumed.engagement_id === 'eng_7500_01' && resumed.service_id === 'svc.ai-readiness-assessment', 'settlement must bind strictly to that single engagement');
  assert(progressStates.includes('pending') && progressStates.includes('settled'), 'must poll through pending status before settling');
  assert(checkoutCreateCalls === 1 && statusCalls >= 2, 'entire reload + dropped return lifecycle must create strictly ONE checkout');

  // Step F: Cancel / expiry handling surfaces clear state and never claims settlement.
  const cancelStorage = createMemoryStorage();
  cancelStorage.setItem('decapod.services.pkce_session.v1', JSON.stringify({
    version: 1,
    access_token: 'tok_verified_buyer',
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    project_origin: 'https://api.decapodlabs.ai',
  }));
  cancelStorage.setItem('decapod.services.active_purchase.v1', JSON.stringify({
    version: 1,
    service_id: 'svc.ai-readiness-assessment',
    service_slug: 'ai-readiness-assessment',
    quote_id: 'Q-2026-CANC',
    idempotency_key: deriveServiceIdempotencyKey('svc.ai-readiness-assessment', 'Q-2026-CANC'),
    order_id: 'ord_canc_1',
    status: 'open',
    updated_at: Math.floor(Date.now() / 1000),
  }));
  const cancelController = createServicesCheckoutController({
    fetch: async () => new Response(JSON.stringify({ status: 'canceled', service_id: 'svc.ai-readiness-assessment' }), { status: 200 }),
    storage: cancelStorage,
    sleep: async () => {},
    pollIntervalMs: 0,
  });
  const canceledRes = await cancelController.resumeDroppedReturnIfPresent(assessment, liveReady, '?checkout=canceled&quote=Q-2026-CANC');
  assert(canceledRes !== null && canceledRes.outcome === 'canceled' && canceledRes.settlement_confirmed === false, 'canceled checkout must report canceled with settlement_confirmed=false');
  assert(cancelController.readActivePurchase('svc.ai-readiness-assessment') === null, 'canceled checkout must clear stale active purchase handle');

  // Sanity check on buildServicesGithubStartUrl helper.
  const startUrl = new URL(buildServicesGithubStartUrl('ai-readiness-assessment', 'Q-2026-7500'));
  assert(startUrl.origin === 'https://api.decapodlabs.ai' && startUrl.pathname === '/auth', 'services GitHub auth URL must hit api.decapodlabs.ai/auth');
});
