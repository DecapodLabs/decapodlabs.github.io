// Regression & visual-contract gate for Celestial Atelier / Architectural Observatory
// site-wide aesthetic elevation, unified navigation & button grammar, live defect fixes,
// human-vs-agent boundary clarity, and mobile zero-overflow invariants.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('site_atelier_aesthetic_failed: ' + msg);
};

const UNIFIED_SITE_PAGES = [
  'index.html',
  'products.html',
  'decapod.html',
  'enterprise/index.html',
  'assurance/index.html',
  'trust/index.html',
  'research/index.html',
  'research/benchmarks/index.html',
  'research/cases/authorization-repair/index.html',
  'research/rollback/index.html',
  'gate/index.html',
  'films/index.html',
  'contact/index.html',
  'specs/index.html',
  'specs/extension-sdk/index.html',
  'specs/causal-inquisition/index.html',
  'specs/crypto-agility/index.html',
  'status/index.html',
  'clack/index.html',
  'trwa.html',
  'tbop.html',
  'tecr.html',
  'teea.html',
  'tiai.html',
  'ltaw/index.html',
];

Deno.test('All 25 site-owned pages unify cache-bust version, obsidian header grammar, and nav link order', async () => {
  for (const rel of UNIFIED_SITE_PAGES) {
    const html = await Deno.readTextFile(rel);
    assert(
      html.includes('styles.css?v=20261225-atelier'),
      `${rel} must load unified styles.css?v=20261225-atelier`,
    );
    const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] ?? '';
    assert(header.includes('class="nav nav-obsidian"'), `${rel} must use unified obsidian header`);
    assert(header.includes('href="/#features">Features</a>'), `${rel} header missing Features`);
    assert(header.includes('href="/#architecture">Architecture</a>'), `${rel} header missing Architecture`);
    assert(header.includes('href="/enterprise/"'), `${rel} header missing For teams`);
    assert(header.includes('href="/research/"'), `${rel} header missing Research`);
    assert(header.includes('href="/contact/"'), `${rel} header missing Talk to us`);
    assert(header.includes('href="https://github.com/DecapodLabs/decapod"'), `${rel} header must harmonize right CTA to GitHub`);
    assert(
      header.indexOf('href="/#features"') < header.indexOf('href="/#architecture"'),
      `${rel} header must order Features before Architecture`,
    );
    if (rel.startsWith('specs/')) {
      assert(
        header.includes('class="specs-mobile-nav"') && !/<script(?![^>]*type="application\/ld\+json")[^>]*>/i.test(html),
        `${rel} must expose zero-JS pure-CSS mobile nav drawer`,
      );
    }
    assert(!html.includes('\u2014'), `${rel} must contain zero U+2014 em-dashes`);
  }
});

Deno.test('Homepage removes HUD attribution & stale v5.2.10 dataset label, protects poster text, and separates foreground constellation labels', async () => {
  const [indexHtml, stylesCss, stageJs] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('darkmatter-stage.js'),
  ]);

  const hudSlice = indexHtml.match(/<div class="dm-hud-bar"[\s\S]*?<div class="dm-monument-plane"/)?.[0] ?? '';
  assert(hudSlice.length > 0, 'index.html must contain #dmHudBar');
  assert(!hudSlice.includes('Darkmatter by Decapod Labs'), '#dmHudBar must omit "Darkmatter by Decapod Labs" attribution');
  assert(!hudSlice.includes('dm-hud-attribution'), '#dmHudBar must remove .dm-hud-attribution element');
  assert(!hudSlice.includes('Darkmatter v5.2.10'), '#dmHudBar must omit stale "Darkmatter v5.2.10" dataset label');
  assert(hudSlice.includes('data-dm-dataset="darkmatter" aria-pressed="false">Darkmatter</button>'), '#dmHudBar must render clean "Darkmatter" dataset button');
  assert(hudSlice.includes('id="dmHudCommit"'), '#dmHudBar must keep quiet live commit telemetry');

  // Foreground label pass painted after all orbs with orb-avoidance collision checks
  assert(
    stageJs.includes('5B. Foreground label pass painted strictly above all orbs') &&
      stageJs.includes('placedBoxes'),
    'darkmatter-stage.js must draw constellation labels in a dedicated orb-avoiding foreground pass',
  );

  // Video poster play button positioned cleanly off centered poster typography
  const playRule = stylesCss.match(/\.homepage-film-play\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(
    !playRule.includes('inset: 50%') && playRule.includes('inset: auto 22px 58px auto'),
    '.homepage-film-play must sit cleanly off centered poster text',
  );

  // Zero loud neon cyan #38bdf8 fill on .btn-dm-blue editorial CTA
  const dmBlueRule = stylesCss.match(/(?:^|\n)\.btn-dm-blue\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(
    !dmBlueRule.includes('#38bdf8') && dmBlueRule.includes('#f4f1ea'),
    '.btn-dm-blue must use serene luminous warm ivory (#f4f1ea) instead of loud neon cyan',
  );

  // Zero detached tactical corner reticles on booking/status/pricing/colophon plates
  assert(
    !stylesCss.includes('background-size: 12px 12px;') && !stylesCss.includes('background-size: 11px 11px'),
    'styles.css must remove detached corner reticles from booking, status, colophon, and pricing plates',
  );
});

Deno.test('Subpages remove stale versions, harmonize typography, calm button stacks, and clarify human vs coding-agent product boundaries', async () => {
  const [indexHtml, productsHtml, decapodHtml, enterpriseHtml, assuranceHtml, researchHtml, filmsHtml, tecrCss] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('assurance/index.html'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('films/index.html'),
    Deno.readTextFile('tecr.css'),
  ]);

  // Assurance removes stale v0.196.1 badge
  assert(!assuranceHtml.includes('v0.196.1'), 'assurance/index.html must omit stale v0.196.1 badge');
  // Research removes stale version tuple from Tier A
  assert(
    !researchHtml.includes('darkmatter v5.2.10') && !researchHtml.includes('decapod v0.201.x') && !researchHtml.includes('memoria v0.2.0'),
    'research/index.html must omit stale version tuple in Tier A card',
  );
  // Enterprise hero uses calm 2-button hierarchy + tertiary sublinks (preserving all 5 destinations)
  assert(enterpriseHtml.includes('class="dl-sublink-row"'), 'enterprise/index.html hero must group secondary links in .dl-sublink-row');
  assert(!enterpriseHtml.includes('class="dl-btn btn-dm-blue"'), 'enterprise/index.html must not stack loud neon cyan btn-dm-blue in hero');
  // Films hero uses unified button pair instead of clashing brown-red outline button
  assert(!filmsHtml.includes('class="films-yt-btn"'), 'films/index.html hero must use unified .btn-ghost-dark instead of clashing .films-yt-btn');
  // Essays use harmonized Geist display & body typography
  assert(
    tecrCss.includes('font-family: var(--font-sans);') && !tecrCss.includes('.letter-header h1 {\n  max-width: 18ch;\n  font-family: var(--font-serif);'),
    'tecr.css must harmonize essay headings to Geist editorial typography',
  );

  // Human vs. Coding-Agent boundary clarity across core public surfaces
  assert(
    indexHtml.includes('Humans work directly in Darkmatter, Amnion, and Pincher') &&
      indexHtml.includes('Humans interface directly with Darkmatter, Amnion, and Pincher'),
    'index.html must clearly separate human surfaces (Darkmatter, Amnion, Pincher) from agent-operated substrates (Decapod, Dactyl, Memoria)',
  );
  assert(
    productsHtml.includes('never manual human CLI toil') &&
      decapodHtml.includes('not a manual CLI humans execute by hand') &&
      enterpriseHtml.includes('Humans never run manual CLI plumbing'),
    'products.html, decapod.html, and enterprise/index.html must clearly frame Decapod/Dactyl/Memoria as agent-operated substrates reviewed in Darkmatter and GitHub PRs',
  );
});
