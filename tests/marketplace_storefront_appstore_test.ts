import {
  API_ORIGIN,
  AUTH_ENDPOINTS,
  ONBOARDING_PREFIX,
  SITE_ORIGIN,
  STOREFRONT_CHECKOUT_PATH,
  STOREFRONT_STATE_PATH,
  buildGithubStartUrl,
  extractAuthBootstrapParams,
  extractGitHubLoginFromUser,
  normalizeAuthoritativeSession,
  normalizeEdgeMarketplaceState,
  normalizeStorefrontState,
  randomPkceSecret,
  resolvePluginCardActionState,
  sha256Base64Url,
} from '../marketplace/storefront.mjs';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error('marketplace_storefront_appstore_test_failed: ' + msg);
}

Deno.test('Storefront wires live PKCE GitHub OAuth, Edge account/marketplace endpoints, and forward-compatible storefront fallback', async () => {
  assert(API_ORIGIN === 'https://api.decapodlabs.ai', 'API_ORIGIN must target https://api.decapodlabs.ai');
  assert(SITE_ORIGIN === 'https://decapodlabs.ai', 'SITE_ORIGIN must target https://decapodlabs.ai');
  assert(ONBOARDING_PREFIX === '/functions/v1/decapod-onboarding', 'ONBOARDING_PREFIX must match live Edge prefix');
  assert(STOREFRONT_STATE_PATH === '/v1/marketplace/storefront/state', 'storefront state fallback path must stay intact');
  assert(STOREFRONT_CHECKOUT_PATH === '/v1/marketplace/storefront/checkout', 'storefront checkout fallback path must stay intact');

  assert(AUTH_ENDPOINTS.onboardingConfig === 'https://api.decapodlabs.ai/functions/v1/decapod-onboarding/config?include_auth_providers=true', 'config endpoint mismatch');
  assert(AUTH_ENDPOINTS.githubAuthStart === 'https://api.decapodlabs.ai/auth', 'live GitHub auth start endpoint must be /auth');
  assert(AUTH_ENDPOINTS.pkceTokenExchange === 'https://api.decapodlabs.ai/auth/v1/token?grant_type=pkce', 'PKCE token exchange endpoint mismatch');
  assert(AUTH_ENDPOINTS.authUser === 'https://api.decapodlabs.ai/auth/v1/user', 'auth user endpoint mismatch');
  assert(AUTH_ENDPOINTS.pkceLogout === 'https://api.decapodlabs.ai/auth/v1/logout', 'PKCE logout endpoint mismatch');
  assert(AUTH_ENDPOINTS.accountStatus === 'https://api.decapodlabs.ai/functions/v1/decapod-onboarding/account-status', 'account-status endpoint mismatch');
  assert(AUTH_ENDPOINTS.marketplacePlatform === 'https://api.decapodlabs.ai/functions/v1/decapod-onboarding/marketplace-platform', 'marketplace-platform endpoint mismatch');

  const [html, js] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/storefront.mjs'),
  ]);
  assert(!html.includes('/api/auth/github/start'), 'marketplace/index.html must not contain 404 /api/auth/github/start hrefs');
  assert(html.includes('https://api.decapodlabs.ai/auth?provider=github&amp;return_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F'), 'marketplace/index.html must wire static Sign in with GitHub links to live /auth?provider=github');
  assert(!js.includes('/api/marketplace/session'), 'stale non-existent /api/marketplace/session path must not appear');
  assert(js.includes('/auth/v1/token?grant_type=pkce') && js.includes('/auth/v1/logout'), 'storefront.mjs must implement live PKCE exchange and logout');
  assert(js.includes('/functions/v1/decapod-onboarding/account-status') && js.includes('/functions/v1/decapod-onboarding/marketplace-platform'), 'storefront.mjs must wire live account-status and marketplace-platform Edge actions');
  assert(js.includes('/v1/marketplace/storefront/state') && js.includes('/v1/marketplace/storefront/checkout'), 'storefront.mjs must preserve forward-compatible storefront proxy fallback');
  assert(js.includes('auth_code'), 'storefront.mjs must preserve #auth_code fragment callback compatibility');

  // PKCE verifier + SHA-256 S256 challenge generation.
  const verifier = randomPkceSecret();
  const nonce = randomPkceSecret();
  const challenge = await sha256Base64Url(verifier);
  assert(/^[A-Za-z0-9_-]{43}$/.test(verifier) && /^[A-Za-z0-9_-]{43}$/.test(nonce) && /^[A-Za-z0-9_-]{43}$/.test(challenge), 'PKCE secrets and S256 challenge must be 43-char base64url strings');

  // Live /auth?provider=github URL builder: static fallback and PKCE mode.
  const staticStartUrl = new URL(buildGithubStartUrl('official.shattered-box'));
  assert(staticStartUrl.origin === 'https://api.decapodlabs.ai' && staticStartUrl.pathname === '/auth', 'start URL origin/path must hit live /auth');
  assert(staticStartUrl.searchParams.get('provider') === 'github', 'provider must be github');
  assert(staticStartUrl.searchParams.get('return_to') === 'https://decapodlabs.ai/marketplace/?buy=official.shattered-box', 'return_to must embed canonical https://decapodlabs.ai/marketplace/?buy=<id>');
  assert(!staticStartUrl.searchParams.has('buy'), 'buy must be embedded inside return_to');

  const pkceStartUrl = new URL(buildGithubStartUrl('official.arch-review', '/marketplace/', { nonce, codeChallenge: challenge }));
  assert(pkceStartUrl.pathname === '/auth' && pkceStartUrl.searchParams.get('provider') === 'github', 'PKCE start URL must hit live /auth?provider=github');
  assert(pkceStartUrl.searchParams.get('code_challenge') === challenge && pkceStartUrl.searchParams.get('code_challenge_method') === 's256', 'PKCE start URL must attach S256 code_challenge');
  const parsedReturnTo = new URL(pkceStartUrl.searchParams.get('return_to') || '');
  assert(parsedReturnTo.origin === 'https://decapodlabs.ai' && parsedReturnTo.pathname === '/marketplace/', 'PKCE return_to must target canonical /marketplace/');
  assert(parsedReturnTo.searchParams.get('login_nonce') === nonce && parsedReturnTo.searchParams.get('buy') === 'official.arch-review', 'PKCE return_to must preserve login_nonce and buy intent');

  // Base Constitution is strictly free and must never emit a ?buy= purchase parameter.
  const constitutionStartUrl = new URL(buildGithubStartUrl('official.constitution', '/marketplace/', { nonce, codeChallenge: challenge }));
  const constitutionReturnTo = new URL(constitutionStartUrl.searchParams.get('return_to') || '');
  assert(!constitutionReturnTo.searchParams.has('buy'), 'base Constitution must never emit a buy query parameter');

  // Callback parsing for live PKCE ?code=&login_nonce= AND #auth_code= compatibility.
  const pkceBoot = extractAuthBootstrapParams('?code=pkce_code_42&login_nonce=' + nonce + '&buy=official.memory-pack', '');
  assert(pkceBoot.auth_code === 'pkce_code_42' && pkceBoot.code_source === 'query_code', 'must parse live PKCE ?code=');
  assert(pkceBoot.login_nonce === nonce && pkceBoot.buy_plugin_id === 'official.memory-pack', 'must parse login_nonce and buy plugin id');
  assert(pkceBoot.had_auth_query === true, 'must flag query scrub requirement');

  const fragBoot = extractAuthBootstrapParams('?buy=official.constitution', '#auth_code=boot_xyz_123');
  assert(fragBoot.auth_code === 'boot_xyz_123' && fragBoot.code_source === 'fragment_auth_code', 'must preserve #auth_code fragment parsing');
  assert(fragBoot.buy_plugin_id === 'official.constitution' && fragBoot.had_auth_fragment === true, 'must flag fragment scrub requirement');

  const hashDeepLink = extractAuthBootstrapParams('', '#official.audit-vault');
  assert(hashDeepLink.auth_code === '' && hashDeepLink.plugin_hash === 'official.audit-vault', 'plain plugin hash must open detail drawer');

  // Live Edge normalizer (/auth/v1/user + account-status + marketplace-platform library/list_catalog).
  const extractedHandle = extractGitHubLoginFromUser({
    id: '11111111-1111-4111-8111-111111111111',
    user_metadata: { user_name: 'octo_engineer' },
    identities: [{ provider: 'github', identity_data: { preferred_username: 'octo_engineer' } }],
  });
  assert(extractedHandle === 'octo_engineer', 'must extract GitHub handle from /auth/v1/user');

  const edgeNormalized = normalizeEdgeMarketplaceState({
    user: { id: '11111111-1111-4111-8111-111111111111', identities: [{ provider: 'github', identity_data: { user_name: 'edgebuilder' } }] },
    accountStatus: { version: 1, commercial_tier: 'pro', subscription_status: 'active' },
    library: { entitlements: [{ plugin_id: 'official.constitution', status: 'active' }, { plugin_id: 'official.shattered-box', status: 'held' }] },
    catalog: {
      offers: [
        { plugin_id: 'official.memory-pack', list_monthly_cents: 2500, pro_discount_cents: 500, net_monthly_cents: 2000, release_state: 'available', checkout_allowed: true },
      ],
    },
  });
  assert(edgeNormalized !== null && edgeNormalized.authenticated === true && edgeNormalized.github_login === 'edgebuilder', 'edge normalizer must authenticate verified user');
  assert(edgeNormalized.darkmatter_pro_active === true && edgeNormalized.pro_discount_pct === 20, 'edge normalizer must recognize active ABAXI Studio Pro');
  assert(edgeNormalized.owned_count === 2 && edgeNormalized.owned['official.constitution'].status === 'active' && edgeNormalized.owned['official.shattered-box'].held === true, 'edge normalizer must map active and held library entitlements');
  assert(edgeNormalized.offers['official.memory-pack'].net_monthly_cents === 2000, 'edge normalizer must preserve live catalog quotes');

  // Anonymous live storefront state exposes server-quoted offers while keeping authenticated=false and owned empty.
  const anonLive = normalizeStorefrontState({
    ok: true,
    authenticated: false,
    github_login: 'spoofed_user',
    darkmatter_pro_active: true,
    pro_discount_pct: 0,
    purchased: ['official.arch-review'],
    offers: [
      {
        plugin_id: 'official.arch-review',
        scope: 'individual',
        list_monthly_cents: 1900,
        pro_discount_cents: 0,
        net_monthly_cents: 1900,
        requires_darkmatter_pro: false,
        release_state: 'available',
        purchased: false,
        checkout_allowed: true,
        block_reason: '',
      },
    ],
  });
  assert(anonLive !== null && anonLive.authenticated === false, 'authenticated:false must never authenticate even if github_login is present');
  assert(anonLive.owned_count === 0, 'unauthenticated state must never grant owned entitlements');
  assert(anonLive.offers['official.arch-review'].net_monthly_cents === 1900, 'anonymous live offer quote must be preserved');
  assert(normalizeAuthoritativeSession({ authenticated: false, github_login: 'spoof' }) === null, 'normalizeAuthoritativeSession must return null when authenticated is false');

  const anonCard = resolvePluginCardActionState('official.arch-review', anonLive, []);
  assert(anonCard !== null && anonCard.cta_label === 'Buy now' && anonCard.price_label === '$' + '19/mo' && anonCard.has_quote === true, 'anonymous card with proven sale eligibility must render live server quote with Buy now');

  // Authenticated live storefront state with offers array + purchased_entries + Pro 20% discount + held release.
  const authedLive = normalizeStorefrontState({
    ok: true,
    authenticated: true,
    github_login: 'octobuilder',
    darkmatter_pro_active: true,
    pro_discount_pct: 20,
    purchased: ['official.arch-review', 'official.shattered-box'],
    purchased_entries: [
      { plugin_id: 'official.arch-review', scope: 'individual', grant_source: 'entitlement', active: true, release_state: 'available' },
      { plugin_id: 'official.shattered-box', scope: 'individual', grant_source: 'entitlement', active: true, release_state: 'held' },
    ],
    offers: [
      {
        plugin_id: 'official.arch-review',
        scope: 'individual',
        list_monthly_cents: 1900,
        pro_discount_cents: 380,
        net_monthly_cents: 1520,
        requires_darkmatter_pro: false,
        release_state: 'available',
        purchased: true,
        checkout_allowed: false,
        block_reason: 'already_purchased',
      },
      {
        plugin_id: 'official.memory-pack',
        scope: 'individual',
        list_monthly_cents: 2500,
        pro_discount_cents: 500,
        net_monthly_cents: 2000,
        requires_darkmatter_pro: true,
        release_state: 'available',
        purchased: false,
        checkout_allowed: true,
        block_reason: '',
      },
      {
        plugin_id: 'official.audit-vault',
        scope: 'individual',
        list_monthly_cents: 4900,
        pro_discount_cents: 980,
        net_monthly_cents: 3920,
        requires_darkmatter_pro: true,
        release_state: 'unpublished',
        purchased: false,
        checkout_allowed: false,
        block_reason: 'release_unavailable',
      },
    ],
  });
  assert(authedLive !== null && authedLive.authenticated === true && authedLive.owned_count === 2, 'live authenticated state must normalize cleanly');

  const ownedAction = resolvePluginCardActionState('official.arch-review', authedLive, []);
  assert(ownedAction !== null && ownedAction.badge_text === 'Purchased' && ownedAction.cta_label === 'Install' && ownedAction.install_cmd === 'decapod marketplace install official.arch-review', 'purchased plugin must show Purchased + decapod marketplace install');

  const heldAction = resolvePluginCardActionState('official.shattered-box', authedLive, []);
  assert(heldAction !== null && heldAction.badge_text === 'Purchased · Held' && heldAction.cta_disabled === true && heldAction.can_install === false, 'held purchased plugin must stay disabled');

  const liveBuyAction = resolvePluginCardActionState('official.memory-pack', authedLive, []);
  assert(liveBuyAction !== null && liveBuyAction.price_label === '$' + '20/mo (20% Pro off)' && liveBuyAction.can_checkout_live === true, 'available paid offer must render Pro discounted net price and allow checkout');

  const unpublishedAction = resolvePluginCardActionState('official.audit-vault', authedLive, []);
  assert(unpublishedAction !== null && unpublishedAction.can_checkout_live === false && unpublishedAction.block_reason === 'release_unavailable', 'unpublished offer must remain non-charging');
});

Deno.test('Visible Marketplace storefront unifies Decapod Labs Obsidian + Swiss Paper design, fixes Shattered Box KMS signing, and adds oh-my-sandbox', async () => {
  const [html, css, js, indexJsonRaw] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/storefront.css'),
    Deno.readTextFile('marketplace/storefront.mjs'),
    Deno.readTextFile('marketplace/index.json'),
  ]);

  // Strip collapsed developer-spec drawer, noscript, head, and scripts to inspect strictly visible storefront markup.
  const mainStart = html.indexOf('<main');
  const mainEnd = html.indexOf('</main>');
  assert(mainStart !== -1 && mainEnd !== -1, 'missing <main> landmark');
  let visibleMain = html.slice(mainStart, mainEnd);
  visibleMain = visibleMain
    .replace(/<details\b[^>]*id="developer-spec"[\s\S]*?<\/details>/g, '')
    .replace(/<noscript>[\s\S]*?<\/noscript>/g, '');

  // Strip HTML tags to verify visible text contains zero raw official.xxx IDs and zero sausage-on-a-platter plumbing/cut/unavailable/preview clutter.
  const visibleText = visibleMain.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert(!/\bofficial\.[a-z-]+\b/.test(visibleText), 'visible storefront cards and hero must never print raw official.xxx identifiers');
  assert(!/\b(?:unavailable|preview|informational|scaffolding|revenue split|cut)\b|15%|85%/i.test(visibleText), 'visible storefront above collapsed developer-spec must contain zero internal plumbing, cut percentages, informational, unavailable, or preview copy');
  assert(!/Signed release pending|Checkout opens on signed release/i.test(html), 'demoralizing signed-release-pending dead box must be removed from drawer');

  // Verify layout architecture: 6 paid cards inside #officialPlugins (including Shattered Box AND oh-my-sandbox), official.constitution and official.handoff visually outside in #starterPlugin.
  const paidGridStart = html.indexOf('id="officialPlugins"');
  const starterStart = html.indexOf('id="starterPlugin"');
  assert(paidGridStart !== -1 && starterStart !== -1 && starterStart > paidGridStart, '#starterPlugin must sit cleanly outside #officialPlugins');
  const paidGridHtml = html.slice(paidGridStart, starterStart);
  const paidCardIds = [...paidGridHtml.matchAll(/data-plugin-id="([^"]+)"/g)].map(m => m[1]);
  assert(paidCardIds.length === 6 && !paidCardIds.includes('official.handoff') && !paidCardIds.includes('official.constitution'), 'paid grid must hold strictly the 6 paid Official plugins with base Constitution and Handoff kept free outside');
  assert(paidCardIds.includes('official.shattered-box') && paidCardIds.includes('official.oh-my-sandbox'), 'paid grid must distinguish Shattered Box and oh-my-sandbox');
  const starterHtml = html.slice(starterStart, html.indexOf('</section>', starterStart));
  assert(starterHtml.includes('data-plugin-id="official.handoff"') && starterHtml.includes('data-plugin-id="official.constitution"'), 'official.constitution and official.handoff must live in the dedicated #starterPlugin free band outside the paid grid');
  assert(!html.includes('id="collections"'), 'redundant Curated Collections row must stay removed');

  // Product accuracy: Shattered Box = rotating KMS signing keys for cryptographic fingerprint checksums (zero sandbox/egress/confinement), oh-my-sandbox = distinct isolated sandbox runner.
  const sbStart = paidGridHtml.indexOf('data-plugin-id="official.shattered-box"');
  const sbCard = paidGridHtml.slice(sbStart, paidGridHtml.indexOf('</article>', sbStart));
  assert(/KMS/i.test(sbCard) && /fingerprint checksums/i.test(sbCard), 'Shattered Box card must describe rotating KMS signing keys and cryptographic fingerprint checksums');
  assert(!/sandbox|egress|confinement/i.test(sbCard), 'Shattered Box card must never mention sandbox, egress, or confinement');

  const omsStart = paidGridHtml.indexOf('data-plugin-id="official.oh-my-sandbox"');
  const omsCard = paidGridHtml.slice(omsStart, paidGridHtml.indexOf('</article>', omsStart));
  assert(omsCard.includes('oh-my-sandbox') && /default-deny egress/i.test(omsCard) && omsCard.includes('Works with Free GitHub Account'), 'oh-my-sandbox card must describe isolated adversarial sandbox runner with default-deny egress');

  const indexJson = JSON.parse(indexJsonRaw);
  assert(indexJson.informational_card_count === 7, 'marketplace/index.json must preserve informational_card_count === 7 for Pass 1 compatibility');
  const sbIdx = indexJson.informational_modules.find((m: { id: string }) => m.id === 'official.shattered-box');
  assert(sbIdx && /KMS/i.test(sbIdx.summary) && !/sandbox|egress|confinement/i.test(sbIdx.summary), 'marketplace/index.json Shattered Box summary must reflect KMS signing keys');

  // Verify Unified Decapod Labs Obsidian + Swiss Gallery Paper Design System (exact header, circular emblem, paper floor, disciplined palette, unified multi-column footer).
  assert(html.includes('<header class="nav nav-obsidian">') && html.includes('<nav class="nav-links nav-links-editorial" aria-label="Site navigation">') && html.includes('class="nav-services" href="/services/">Services</a>') && html.includes('href="/#features"') && html.includes('href="/enterprise/"'), 'header must use unified Decapod Labs nav-obsidian classes and site navigation with Services');
  assert(html.includes('<footer class="footer">') && html.includes('footer-monument') && html.includes('Local-first · Zero covert analytics'), 'footer must match unified Decapod Labs multi-column footer');
  assert(css.includes('/assets/decapod-labs-mark.svg'), 'storefront.css must render official circular Decapod Labs emblem via /assets/decapod-labs-mark.svg');
  assert(css.includes('/assets/fonts/Geist-Variable.woff2') && css.includes('/assets/fonts/GeistMono-Variable.woff2'), 'storefront.css must load self-hosted Geist & Geist Mono fonts');
  assert(css.includes('font-feature-settings: "cv02", "cv03", "cv04", "cv11"'), 'storefront.css must enable Geist stylistic features');
  assert(css.includes('/assets/art/hero-observatory-1920.webp'), 'hero must layer provenance-verified hero-observatory-1920.webp');
  assert(css.includes('/assets/art/obsidian-relief-1600.webp'), 'commerce band must layer provenance-verified obsidian-relief-1600.webp');
  assert(css.includes('#f8f6f1') && css.includes('#faf9f5') && css.includes('#06070a') && css.includes('#d63e1f') && css.includes('#7cc6e8'), 'storefront.css must unify Swiss Gallery Ivory paper with Decapod Labs Obsidian Cinema + Covalent Ember + Neutrino palette');

  // Exclusive Decapod plugins terminology on /marketplace/ (zero skill/skills/SKILL.md anywhere on storefront HTML or JS).
  assert(!/\bskill(?:s|\.md)?\b/i.test(html), 'marketplace/index.html must use Decapod plugins exclusively with zero skill/SKILL.md mentions');
  assert(!/\bskill(?:s|\.md)?\b/i.test(js), 'marketplace/storefront.mjs must use Decapod plugins exclusively with zero skill/SKILL.md mentions');
  assert(html.includes('Publish a Decapod plugin') && html.includes('Rust binary'), 'storefront must spotlight compiled platform-signed Rust binary Decapod plugins and publishing CTA');
  assert((html.match(/class="card-stage\s+/g) || []).length === 6, 'all 6 paid catalog cards must feature a bespoke visual product stage');
});

Deno.test('Site-wide public surfaces carry zero stale Prelaunch Marketplace labels', async () => {
  const checkedPages = [
    'index.html',
    'products.html',
    'decapod.html',
    'main.js',
    'marketplace/index.html',
    'research/cases/right-to-leave/index.html',
  ];
  for (const relPath of checkedPages) {
    const text = await Deno.readTextFile(relPath);
    assert(!/\bprelaunch\b/i.test(text), relPath + ' must not contain stale Prelaunch Marketplace copy');
    assert(!text.includes('\u2014'), relPath + ' must contain zero U+2014 em-dashes');
  }
});

Deno.test('Shattered Box requires ABAXI Studio Pro and free plugins use Enable (never Buy now)', async () => {
  const [html, indexJsonRaw] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/index.json'),
  ]);
  const indexJson = JSON.parse(indexJsonRaw);

  const sbStart = html.indexOf('data-plugin-id="official.shattered-box"');
  const sbCard = html.slice(sbStart, html.indexOf('</article>', sbStart));
  assert(sbCard.includes('data-access="darkmatter-pro"'), 'official.shattered-box card must set data-access="darkmatter-pro"');
  assert(sbCard.includes('Requires ABAXI Studio Pro'), 'official.shattered-box card must display Requires ABAXI Studio Pro');
  assert(!sbCard.includes('Works with Free GitHub Account'), 'official.shattered-box card must not display Works with Free GitHub Account');

  const sbIdx = indexJson.informational_modules.find((m: { id: string }) => m.id === 'official.shattered-box');
  assert(sbIdx && sbIdx.account_requirement === 'Requires ABAXI Studio Pro', 'marketplace/index.json must mark official.shattered-box as Requires ABAXI Studio Pro');

  const starterStart = html.indexOf('data-plugin-id="official.handoff"');
  const starterCard = html.slice(starterStart, html.indexOf('</article>', starterStart));
  assert(starterCard.includes('>Enable</button>'), 'free starter card must use Enable CTA');
  assert(!starterCard.includes('Buy now'), 'free starter card must never render Buy now');

  const freeSignedOut = resolvePluginCardActionState('official.handoff', normalizeStorefrontState({ authenticated: false }), []);
  assert(freeSignedOut && freeSignedOut.cta_label === 'Enable', 'free plugin unowned state must use Enable CTA');

  const freeZeroCentsOffer = resolvePluginCardActionState(
    'official.constitution',
    normalizeStorefrontState({
      authenticated: true,
      github_login: 'builder',
      offers: [{ plugin_id: 'official.constitution', net_monthly_cents: 0, list_monthly_cents: 0, checkout_allowed: true }],
    }),
    [],
  );
  assert(freeZeroCentsOffer && freeZeroCentsOffer.cta_label === 'Enable', '$0 live offer must use Enable CTA (never Buy now)');

  const freeEnabled = resolvePluginCardActionState(
    'official.handoff',
    normalizeStorefrontState({
      authenticated: true,
      github_login: 'builder',
      entitlements: [{ plugin_id: 'official.handoff', status: 'active' }],
    }),
    [],
  );
  assert(freeEnabled && freeEnabled.badge_text === 'Enabled' && freeEnabled.price_label === 'Enabled', 'active free plugin must display Enabled badge');

  const sbAuthedNoPro = resolvePluginCardActionState(
    'official.shattered-box',
    normalizeStorefrontState({ authenticated: true, github_login: 'builder', darkmatter_pro_active: false }),
    [],
  );
  assert(sbAuthedNoPro && sbAuthedNoPro.requires_pro_upgrade === true, 'official.shattered-box must require ABAXI Studio Pro when user lacks Pro');
});

Deno.test('Marketplace opens only unambiguous individual purchases and preserves sign-in callbacks', () => {
  for (const suffix of ['', '&scope=individual']) {
    const boot = extractAuthBootstrapParams('?buy=official.memory-pack' + suffix);
    assert(boot.buy_plugin_id === 'official.memory-pack' && !boot.rejected_buy, 'individual link rejected');
  }
  for (const suffix of ['&scope=repo_team', '&scope=org', '&scope=', '&scope=individual&scope=org',
    '&buy=official.memory-pack', '&scope=individual&scope=individual']) {
    const boot = extractAuthBootstrapParams('?buy=official.memory-pack' + suffix, '#auth_code=mock_return');
    assert(!boot.buy_plugin_id && boot.rejected_buy, 'unsupported scope fell back to individual');
    assert(boot.auth_code === 'mock_return', 'purchase rejection must not erase the OAuth callback');
  }
});
