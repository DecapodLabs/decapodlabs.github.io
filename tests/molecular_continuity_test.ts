// Automated Molecular Continuity aesthetic, unified navigation, human-vs-agent boundary,
// WCAG AA contrast, and zero-clip mobile regression & negative-control suite.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('molecular_continuity_failed: ' + msg);
};

function wcagContrast(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4]
      .map((i) => parseInt(clean.slice(i, i + 2), 16) / 255)
      .map((s) => (s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const PUBLIC_PAGES = [
  'index.html',
  'products.html',
  'decapod.html',
  'enterprise/index.html',
  'assurance/index.html',
  'trust/index.html',
  'research/index.html',
  'films/index.html',
  'contact/index.html',
  'specs/index.html',
  'gate/index.html',
  'clack/index.html',
  'status/index.html',
] as const;

Deno.test('Unified unibody navigation bar and uniform styles.css cache-buster hold across all 13 public routes', async () => {
  const stylesCss = await Deno.readTextFile('styles.css');

  // Non-oval Pricing treatment on obsidian nav (zero red pill outline)
  assert(
    /\.nav\.nav-obsidian\s+\.nav-links\s*>\s*a\.nav-pricing\s*\{[^}]*background:\s*transparent;[^}]*border:\s*0;/s.test(stylesCss),
    'styles.css must render .nav-pricing cleanly without an awkward red oval outline',
  );

  for (const page of PUBLIC_PAGES) {
    const html = await Deno.readTextFile(page);
    assert(
      html.includes('styles.css?v=20261225-molecular'),
      `${page} must pin uniform styles.css?v=20261225-molecular cache-buster`,
    );
    const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] ?? '';
    assert(header.length > 0, `${page} missing <header>`);

    // Exact primary navigation link order across every public route
    const idxMarketplace = header.indexOf('class="nav-marketplace" href="/marketplace/">Marketplace</a>');
    const idxFeatures = header.indexOf('href="/#features">Features</a>');
    const idxArch = header.indexOf('href="/#architecture">Architecture</a>');
    const idxProducts = header.indexOf('href="/products.html" class="nav-dropdown-trigger"');
    const idxTeams = header.indexOf('href="/enterprise/"');
    const idxResearch = header.indexOf('href="/research/"');
    const idxDocs = header.indexOf('href="https://decapodlabs.ai/docs/">Docs</a>');
    const idxPricing = header.indexOf('class="nav-pricing" href="/#pricing">Pricing</a>');
    assert(
      idxMarketplace > 0 &&
        idxFeatures > idxMarketplace &&
        idxArch > idxFeatures &&
        idxProducts > idxArch &&
        idxTeams > idxProducts &&
        idxResearch > idxTeams &&
        idxDocs > idxResearch &&
        idxPricing > idxDocs,
      `${page} header must enforce exact unified link order: Marketplace -> Features -> Architecture -> Products -> For teams -> Research -> Docs -> Pricing`,
    );

    // Cohesive right-side action cluster: GitHub icon + Talk to us + Open Darkmatter
    assert(
      header.includes('class="nav-icon-link" href="https://github.com/DecapodLabs/decapod"') &&
        header.includes('class="nav-talk" href="/contact/"') &&
        header.includes('class="nav-cta" href="https://decapodlabs.ai/darkmatter/">Open Darkmatter'),
      `${page} header must use unified right-side GitHub icon + Talk to us + Open Darkmatter cluster`,
    );

    assert(!html.includes('\u2014'), `${page} must contain zero U+2014 em-dashes`);
  }

  // Static /specs/ preserves zero-JS contract while exposing pure-CSS mobile drawer
  const specsHtml = await Deno.readTextFile('specs/index.html');
  assert(
    specsHtml.includes('class="dl-noscript-menu"') && specsHtml.includes('class="dl-noscript-drawer"'),
    'specs/index.html must expose pure-CSS mobile menu drawer without JS',
  );
});

Deno.test('Homepage HUD cleanup, collision-free constellation labels, diffused backdrop, unobstructed video play control, and mobile zero-clip copybar hold', async () => {
  const [indexHtml, stylesCss, stageJs] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('darkmatter-stage.js'),
  ]);

  const hud = indexHtml.match(/<div class="dm-hud-bar"[\s\S]*?<\/div>\s*<div class="dm-monument-plane"/i)?.[0] ?? '';
  assert(hud.length > 0, 'index.html must preserve #dmHudBar');
  assert(
    !hud.includes('dm-hud-attribution') && !hud.includes('Darkmatter by Decapod Labs'),
    'top-left HUD bar must remove "Darkmatter by Decapod Labs" attribution span',
  );
  assert(
    !hud.includes('Darkmatter v5.2.10') && hud.includes('data-dm-dataset="darkmatter" aria-pressed="false">Darkmatter</button>'),
    'hero HUD dataset toggle must replace stale "Darkmatter v5.2.10" with calm evergreen "Darkmatter"',
  );

  // Constellation label collision-free top pass
  assert(
    stageJs.includes('rectCollidesWithNodes') && stageJs.includes('rectCollidesWithLabels'),
    'darkmatter-stage.js must run dedicated collision-free label pass after drawing all nodes',
  );

  // Backdrop diffusion eliminates concrete tile banding behind 3D field
  assert(
    /\.dm-field-backdrop\s+\.dm-ambient-plate\s*\{[^}]*filter:\s*blur\(/s.test(stylesCss),
    'styles.css must softly diffuse .dm-ambient-plate to eliminate rectangular backdrop banding',
  );

  // Video play button anchored clear of centered poster copy
  assert(
    /\.film-intro-frame\s+\.homepage-film-play[\s\S]*?inset:\s*auto\s+auto\s+11%\s+50%/s.test(stylesCss),
    'styles.css must position .film-intro-frame .homepage-film-play clear of poster typography',
  );

  // Mobile zero-truncation Homebrew copybar wrapping + >=44px tap targets
  assert(
    /@media\s*\(max-width:\s*560px\)\s*\{[\s\S]*?\.dl-copybar-code\s*\{[^}]*white-space:\s*normal;[\s\S]*?\.dl-copybar-btn\s*\{[^}]*min-height:\s*44px;/s.test(stylesCss),
    'styles.css must wrap .dl-copybar-code gracefully on narrow mobile viewports with >= 44px copy button',
  );
});

Deno.test('Material DNA palette discipline, Covalent Stack human-vs-agent boundary, and subpage refinements hold with negative controls', async () => {
  const [stylesCss, tecrCss, productsHtml, decapodHtml, enterpriseHtml, assuranceHtml, researchHtml, filmsHtml] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('tecr.css'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('assurance/index.html'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('films/index.html'),
  ]);

  // Accent WCAG AA verification + negative controls against neon cyan buttons and ALL-CAPS dl-btn boxes
  assert(wcagContrast('#ffffff', '#d63e1f') >= 4.5, 'Covalent Ember #d63e1f must pass WCAG AA >= 4.5:1');
  assert(wcagContrast('#ffffff', '#c23616') >= 5.0, 'Deep Covalent Ember #c23616 must pass WCAG AA >= 5.0:1');
  assert(wcagContrast('#7cc6e8', '#0b0d12') >= 7.0, 'Neutrino Silver-Blue #7cc6e8 on obsidian must pass WCAG AAA');
  assert(wcagContrast('#0b6688', '#f8f6f1') >= 4.5, 'Neutrino Deep #0b6688 on alabaster must pass WCAG AA');

  const dmBlueBlock = stylesCss.match(/(?:^|\n)\.btn-dm-blue\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(!dmBlueBlock.includes('#38bdf8'), '.btn-dm-blue must not use loud neon cyan #38bdf8');
  const dlBtnBlock = stylesCss.match(/(?:^|\n)\.dl-btn\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(dlBtnBlock.includes('text-transform: none;'), '.dl-btn must use calm sentence-case typography, not ALL-CAPS boxes');
  assert(!stylesCss.includes('background-size: 12px 12px;'), 'styles.css must remove awkward detached corner reticle ticks');

  // /enterprise/ hero button hierarchy (1 primary, 1 secondary, quiet text links)
  const entHero = enterpriseHtml.match(/<section class="dl-cinematic-hero[\s\S]*?<\/section>/)?.[0] ?? '';
  const entHeroBtns = [...entHero.matchAll(/class="dl-btn\b/g)];
  assert(entHeroBtns.length === 2 && entHero.includes('class="dl-quiet-links"'), '/enterprise/ hero must show 1 primary + 1 secondary button and quiet text links');

  // /products.html Covalent Stack human-vs-agent boundary
  assert(
    productsHtml.includes('class="covalent-stack-band"') &&
      productsHtml.includes('HUMAN SURFACES · DIRECT INTERFACE') &&
      productsHtml.includes('AGENT SUBSTRATE · OPERATED BY HARNESSES') &&
      productsHtml.includes('Dactyl'),
    'products.html must present the covalent bond between direct human surfaces (Darkmatter, Amnion, Pincher, Clack) and agent-operated substrate (Decapod, Dactyl, Memoria)',
  );

  // /decapod.html human-vs-agent & BYOH/BYOA boundary
  assert(
    decapodHtml.includes('Coding agents and harnesses operate Decapod and Memoria directly (never humans in a terminal); humans oversee intent, living specs, and commit-bound proof through Darkmatter, Amnion, Pincher, Clack, their own coding harness (Claude Code, Codex, Cursor, Antigravity, OpenCode), and GitHub PRs.'),
    'decapod.html must explicitly articulate the human vs agent & BYOH/BYOA interface boundary',
  );

  // /assurance/ stale version removed & editorial H1 scale present
  assert(!assuranceHtml.includes('v0.196.1'), 'assurance/index.html must not contain stale v0.196.1');
  assert(stylesCss.includes('.assurance-page .products-header h1'), 'styles.css must calibrate /assurance/ H1 scale');

  // /research/ & /gate/ Geist sans display harmony + stale version removal + serene Tier borders
  assert(
    !researchHtml.includes('darkmatter v5.2.10') &&
      !researchHtml.includes('decapod v0.201.x') &&
      !researchHtml.includes('memoria v0.2.0'),
    'research/index.html Tier A must not hardcode stale version strings',
  );
  assert(
    /\.research-cover\s+h1\s*\{[^}]*font-family:\s*var\(--font-sans\)/s.test(stylesCss) &&
      /\.letter-header\s+h1\s*\{[^}]*font-family:\s*var\(--font-sans\)/s.test(tecrCss) &&
      !stylesCss.includes('border-top: 2px solid #38bdf8;'),
    '/research/ and /gate/ display headings must use Geist sans and serene Tier hairlines',
  );

  // /films/ unified button grammar
  assert(!filmsHtml.includes('class="btn btn-dm-blue"'), 'films/index.html must replace neon-cyan btn-dm-blue with unified primary/secondary button grammar');
});

function extractPluginCard(html: string, pluginId: string): string {
  const marker = `data-plugin-id="${pluginId}"`;
  const start = html.indexOf(marker);
  assert(start !== -1, `missing plugin card for ${pluginId}`);
  const end = html.indexOf('</article>', start);
  assert(end !== -1, `unclosed plugin card for ${pluginId}`);
  return html.slice(start, end);
}

function verifyMarketplaceHygiene(html: string, js: string) {
  assert(!html.includes('\u2014'), 'marketplace/index.html must contain zero U+2014 em-dashes');
  assert(!js.includes('\u2014'), 'marketplace/storefront.mjs must contain zero U+2014 em-dashes');
  assert(!/Requires Darkmatter Pro/i.test(html), 'marketplace/index.html must never gate standalone plugins behind a Darkmatter Pro paywall');
  assert(!html.includes('data-plugin-id="official.handoff"'), 'marketplace/index.html must not glorify free built-in kernel capabilities as marketplace products');
  assert(!/\bstyle="/i.test(html), 'marketplace/index.html must contain zero inline style attributes under strict CSP');
  assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'marketplace/index.html must contain zero inline script blocks under strict CSP');
  assert(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/.test(js), 'marketplace/storefront.mjs must not use unsafe DOM sinks');
}

Deno.test('Marketplace showcases all 8 paid Official skills plus All-Access with real pricing, standalone GitHub checkout, and zero Darkmatter Pro paywall', async () => {
  const [html, js] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/storefront.mjs'),
  ]);

  const paidOfferings = [
    ['official.constitution', 'Official Constitution', '$19/mo'],
    ['official.memory-pack', 'Memory Pack', '$19/mo'],
    ['official.arch-review', 'Arch Review', '$29/mo'],
    ['official.fleet-ops', 'Fleet Ops', '$29/mo'],
    ['official.qa-suite', 'QA Suite', '$29/mo'],
    ['official.formal-verify', 'Formal Verify', '$39/mo'],
    ['official.audit-vault', 'Audit Vault', '$49/mo'],
    ['official.shattered-box', 'Shattered Box', '$199/mo'],
    ['official.all-access', 'Official All-Access Pass', '$49/mo'],
  ] as const;

  for (const [id, title, price] of paidOfferings) {
    const card = extractPluginCard(html, id);
    assert(card.includes(title), `${id} card missing title ${title}`);
    assert(card.includes(price), `${id} card missing real price ${price}`);
    assert(card.includes(`data-open-drawer="${id}"`), `${id} card missing working Buy / Provenance drawer trigger`);
    assert(card.includes('Inspect Provenance'), `${id} card missing Inspect Provenance action`);
    assert(!card.includes('Requires Darkmatter Pro'), `${id} must never require Darkmatter Pro`);
  }

  for (const required of [
    'Buy any plugin standalone with a GitHub account. Darkmatter Pro members get 20% off every subscription automatically.',
    'id="pricingControls"',
    'data-scope="individual"',
    'data-scope="team"',
    'id="proDiscountToggle"',
    'id="pluginDrawer"',
    'Checkout &amp; Install',
    'Cryptographic Provenance',
    'Overview &amp; Kernel Cutover',
    'purchase_contract=marketplace_plugin',
    'source=marketplace',
    'darwin-arm64',
    'linux-x86_64',
    'linux-aarch64',
    'decapod marketplace sync',
    'decapod ext verify',
    '85%',
    '15%',
    '1.19 MiB',
    '6 µs',
    '285x',
    '~/.local/decapod/constitution',
    'Doctrine &amp; Memory',
    'Architecture &amp; Formal',
    'Fleet &amp; QA',
    'Security &amp; Audit',
    'worktrees',
    'handoff',
  ]) {
    assert(html.includes(required), `marketplace/index.html missing required storefront contract element: ${required}`);
  }

  assert(
    js.includes("createElementNS(SVG_NS") &&
      js.includes("'purchase_contract', 'marketplace_plugin'") &&
      js.includes('PRO_DISCOUNT_RATE = 0.2'),
    'marketplace/storefront.mjs must build SVG medallions via createElementNS and wire live 20% Darkmatter Pro discount + checkout URL builder',
  );
});

Deno.test('Marketplace enforces unified header navigation order, strict CSP, and creator 85/15 rail with preserved cross-page anchors', async () => {
  const html = await Deno.readTextFile('marketplace/index.html');
  const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] ?? '';
  assert(header.length > 0, 'marketplace/index.html missing <header>');

  const idxMarketplace = header.indexOf('class="nav-marketplace" href="/marketplace/" aria-current="page">Marketplace</a>');
  const idxFeatures = header.indexOf('href="/#features">Features</a>');
  const idxArch = header.indexOf('href="/#architecture">Architecture</a>');
  const idxProducts = header.indexOf('href="/products.html" class="nav-dropdown-trigger"');
  const idxTeams = header.indexOf('href="/enterprise/"');
  const idxResearch = header.indexOf('href="/research/"');
  const idxDocs = header.indexOf('href="https://decapodlabs.ai/docs/">Docs</a>');
  const idxPricing = header.indexOf('class="nav-pricing" href="/#pricing">Pricing</a>');
  assert(
    idxMarketplace > 0 &&
      idxFeatures > idxMarketplace &&
      idxArch > idxFeatures &&
      idxProducts > idxArch &&
      idxTeams > idxProducts &&
      idxResearch > idxTeams &&
      idxDocs > idxResearch &&
      idxPricing > idxDocs,
    'marketplace/index.html header must match exact unified link order with aria-current="page" on Marketplace',
  );
  assert(
    header.includes('class="nav-icon-link" href="https://github.com/DecapodLabs/decapod"') &&
      header.includes('class="nav-talk" href="/contact/"') &&
      header.includes('class="nav-cta" href="https://decapodlabs.ai/darkmatter/">Open Darkmatter'),
    'marketplace/index.html header must include unified right-side GitHub + Talk to us + Open Darkmatter cluster',
  );

  assert(
    html.includes("content=\"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'\""),
    'marketplace/index.html must preserve strict default-src none CSP',
  );
  for (const anchor of ['id="publishers-coming-soon"', 'id="buyer-flow"', 'id="guarantees"', 'id="release"', 'id="all-access"']) {
    assert(html.includes(anchor), `marketplace/index.html missing preserved anchor ${anchor}`);
  }
});

Deno.test('Marketplace enforces standalone hygiene, strict CSP, and safe DOM sinks with fail-closed negative controls', async () => {
  const [html, js] = await Promise.all([
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('marketplace/storefront.mjs'),
  ]);
  verifyMarketplaceHygiene(html, js);

  let rejectedPaywall = false;
  try {
    verifyMarketplaceHygiene('<span class="badge">Requires Darkmatter Pro</span>', 'console.log("ok")');
  } catch {
    rejectedPaywall = true;
  }
  assert(rejectedPaywall, 'negative control must reject Darkmatter Pro paywall regressions');

  let rejectedFreebie = false;
  try {
    verifyMarketplaceHygiene('<article data-plugin-id="official.handoff"></article>', 'console.log("ok")');
  } catch {
    rejectedFreebie = true;
  }
  assert(rejectedFreebie, 'negative control must reject glorified freebie marketplace listings');

  let rejectedSink = false;
  try {
    verifyMarketplaceHygiene('<p>Clean</p>', 'el.innerHTML = x;');
  } catch {
    rejectedSink = true;
  }
  assert(rejectedSink, 'negative control must reject unsafe DOM sinks');
});
