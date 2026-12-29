import {
  API_ORIGIN,
  STOREFRONT_CHECKOUT_PATH,
  STOREFRONT_STATE_PATH,
  buildGithubStartUrl,
  extractAuthBootstrapParams,
  normalizeAuthoritativeSession,
  normalizeStorefrontState,
  resolvePluginCardActionState,
} from '../marketplace/storefront.mjs';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`marketplace_storefront_appstore_test_failed: ${msg}`);
}

Deno.test('Storefront wires exact /v1/marketplace/storefront/state, /checkout, and #auth_code fragment contract', async () => {
  assert(API_ORIGIN === 'https://api.decapodlabs.ai', 'API_ORIGIN must target https://api.decapodlabs.ai');
  assert(STOREFRONT_STATE_PATH === '/v1/marketplace/storefront/state', 'storefront state path must match live API contract');
  assert(STOREFRONT_CHECKOUT_PATH === '/v1/marketplace/storefront/checkout', 'storefront checkout path must match live API contract');

  const js = await Deno.readTextFile('marketplace/storefront.mjs');
  assert(!js.includes('/api/marketplace/session'), 'stale non-existent /api/marketplace/session path must not appear');
  assert(js.includes('/v1/marketplace/storefront/state'), 'storefront.mjs must call /v1/marketplace/storefront/state');
  assert(js.includes('/v1/marketplace/storefront/checkout'), 'storefront.mjs must call /v1/marketplace/storefront/checkout');
  assert(js.includes('auth_code'), 'storefront.mjs must parse #auth_code fragment callback');

  // Fragment and query parsing for OAuth bootstrap handoff.
  const fragBoot = extractAuthBootstrapParams('?buy=official.constitution', '#auth_code=boot_xyz_123');
  assert(fragBoot.auth_code === 'boot_xyz_123', 'must parse auth_code from URL fragment');
  assert(fragBoot.buy_plugin_id === 'official.constitution', 'must parse buy plugin id from query');
  assert(fragBoot.had_auth_fragment === true, 'must flag fragment scrub requirement');

  const queryBoot = extractAuthBootstrapParams('?code=legacy_code_9&buy=official.memory-pack', '');
  assert(queryBoot.auth_code === 'legacy_code_9', 'must preserve ?code= fallback');
  assert(queryBoot.buy_plugin_id === 'official.memory-pack', 'must parse buy plugin id with ?code=');

  const hashDeepLink = extractAuthBootstrapParams('', '#official.audit-vault');
  assert(hashDeepLink.auth_code === '' && hashDeepLink.plugin_hash === 'official.audit-vault', 'plain plugin hash must open detail drawer');

  // OAuth start URL encodes return_to cleanly for strict backend return_to validation.
  const startUrl = new URL(buildGithubStartUrl('official.shattered-box'));
  assert(startUrl.origin === 'https://api.decapodlabs.ai' && startUrl.pathname === '/api/auth/github/start', 'start URL origin/path mismatch');
  assert(startUrl.searchParams.get('return_to') === '/marketplace/?buy=official.shattered-box', 'return_to must embed ?buy=<id>');
  assert(!startUrl.searchParams.has('buy'), 'buy must be encoded inside return_to rather than a top-level query param');

  // Anonymous live storefront state exposes server-quoted offers while keeping authenticated=false and owned empty.
  const anonLive = normalizeStorefrontState({
    ok: true,
    authenticated: false,
    github_login: 'spoofed_user',
    darkmatter_pro_active: true,
    pro_discount_pct: 0,
    purchased: ['official.constitution'],
    offers: [
      {
        plugin_id: 'official.constitution',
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
  assert(anonLive.offers['official.constitution'].net_monthly_cents === 1900, 'anonymous live offer quote must be preserved');
  assert(normalizeAuthoritativeSession({ authenticated: false, github_login: 'spoof' }) === null, 'normalizeAuthoritativeSession must return null when authenticated is false');

  const anonCard = resolvePluginCardActionState('official.constitution', anonLive, []);
  assert(anonCard !== null && anonCard.cta_label === 'Buy now' && anonCard.price_label === '$19/mo' && anonCard.has_quote === true, 'anonymous card must render live server quote with Buy now');

  // Authenticated live storefront state with offers array + purchased_entries + Pro 20% discount + held release.
  const authedLive = normalizeStorefrontState({
    ok: true,
    authenticated: true,
    github_login: 'octobuilder',
    darkmatter_pro_active: true,
    pro_discount_pct: 20,
    purchased: ['official.constitution', 'official.shattered-box'],
    purchased_entries: [
      { plugin_id: 'official.constitution', scope: 'individual', grant_source: 'entitlement', active: true, release_state: 'available' },
      { plugin_id: 'official.shattered-box', scope: 'individual', grant_source: 'entitlement', active: true, release_state: 'held' },
    ],
    offers: [
      {
        plugin_id: 'official.constitution',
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

  const ownedAction = resolvePluginCardActionState('official.constitution', authedLive, []);
  assert(ownedAction !== null && ownedAction.badge_text === 'Purchased' && ownedAction.cta_label === 'Install' && ownedAction.install_cmd === 'decapod ext install official.constitution', 'purchased plugin must show Purchased + decapod ext install');

  const heldAction = resolvePluginCardActionState('official.shattered-box', authedLive, []);
  assert(heldAction !== null && heldAction.badge_text === 'Purchased · Held' && heldAction.cta_disabled === true && heldAction.can_install === false, 'held purchased plugin must stay disabled');

  const liveBuyAction = resolvePluginCardActionState('official.memory-pack', authedLive, []);
  assert(liveBuyAction !== null && liveBuyAction.price_label === '$20/mo (20% Pro off)' && liveBuyAction.can_checkout_live === true, 'available paid offer must render Pro discounted net price and allow checkout');

  const unpublishedAction = resolvePluginCardActionState('official.audit-vault', authedLive, []);
  assert(unpublishedAction !== null && unpublishedAction.can_checkout_live === false && unpublishedAction.block_reason === 'release_unavailable', 'unpublished offer must remain non-charging');
});

Deno.test('Visible Marketplace storefront has zero raw official.xx card faces, zero visible unavailable/preview clutter, and Decapod Obsidian Cinema craft', async () => {
  const [html, css] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/storefront.css'),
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
  assert(!/\b(?:unavailable|preview|informational|scaffolding|split|cut)\b|15%|85%/i.test(visibleText), 'visible storefront above collapsed developer-spec must contain zero internal plumbing, cut percentages, informational, unavailable, or preview copy');
  assert(!/Signed release pending|Checkout opens on signed release/i.test(html), 'demoralizing signed-release-pending dead box must be removed from drawer');

  // Verify layout architecture: 6 paid cards inside #officialPlugins, official.handoff visually outside in #starterPlugin, zero Curated Collections bloat.
  const paidGridStart = html.indexOf('id="officialPlugins"');
  const starterStart = html.indexOf('id="starterPlugin"');
  assert(paidGridStart !== -1 && starterStart !== -1 && starterStart > paidGridStart, '#starterPlugin must sit cleanly outside #officialPlugins');
  const paidGridHtml = html.slice(paidGridStart, starterStart);
  const paidCardIds = [...paidGridHtml.matchAll(/data-plugin-id="([^"]+)"/g)].map(m => m[1]);
  assert(paidCardIds.length === 6 && !paidCardIds.includes('official.handoff'), 'paid grid must hold strictly the 6 paid Official plugins');
  const starterHtml = html.slice(starterStart, html.indexOf('</section>', starterStart));
  assert(starterHtml.includes('data-plugin-id="official.handoff"'), 'official.handoff must live in the dedicated #starterPlugin free band outside the paid grid');
  assert(!html.includes('id="collections"'), 'redundant Curated Collections row must stay removed');

  // Verify Decapod Labs Obsidian Cinema visual craft: Geist fonts, cv02-cv11 features, observatory + obsidian-relief art layers.
  assert(css.includes('/assets/fonts/Geist-Variable.woff2') && css.includes('/assets/fonts/GeistMono-Variable.woff2'), 'storefront.css must load self-hosted Geist & Geist Mono fonts');
  assert(css.includes('font-feature-settings: "cv02", "cv03", "cv04", "cv11"'), 'storefront.css must enable Geist stylistic features');
  assert(css.includes('/assets/art/hero-observatory-1920.webp'), 'hero must layer provenance-verified hero-observatory-1920.webp');
  assert(css.includes('/assets/art/obsidian-relief-1600.webp'), 'All-Access banner must layer provenance-verified obsidian-relief-1600.webp');
  assert(css.includes('#06070a') && css.includes('#d63e1f') && css.includes('#7cc6e8'), 'storefront.css must use Decapod Labs Obsidian Cinema + Covalent Ember + Neutrino palette');

  // Exclusive Decapod plugins terminology on /marketplace/ (zero skill/skills/SKILL.md anywhere on storefront HTML or JS).
  const js = await Deno.readTextFile('marketplace/storefront.mjs');
  assert(!/\bskill(?:s|\.md)?\b/i.test(html), 'marketplace/index.html must use Decapod plugins exclusively with zero skill/SKILL.md mentions');
  assert(!/\bskill(?:s|\.md)?\b/i.test(js), 'marketplace/storefront.mjs must use Decapod plugins exclusively with zero skill/SKILL.md mentions');
  assert(html.includes('Publish a Decapod plugin') && html.includes('Rust binary'), 'storefront must spotlight compiled platform-signed Rust binary Decapod plugins and publishing CTA');
  assert((html.match(/class="card-stage\s+/g) || []).length === 6, 'every paid catalog card must feature a bespoke visual product stage');
});
