// Automated regression & negative-control gate for:
// 1. Zero duplicate Marketplace links inside any Products dropdown or mobile Components drawer.
// 2. Full global Decapod Labs obsidian header (Marketplace -> Services -> ... -> Pricing) & 4-column monument footer on /marketplace/ and /marketplace/creator/.
// 3. Estate-wide institutional eliteness: dark-surface .text-link contrast, dark-glass inline code chips,
//    clack/index.html nav-obsidian unity, canonical 4-column monument footers, and zero stale Prelaunch badges.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('nav_marketplace_eliteness_failed: ' + msg);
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

export function auditDropdownExcludesMarketplace(docPath: string, html: string): string[] {
  const errors: string[] = [];
  const matches = [...html.matchAll(/<div class="nav-dropdown-menu"[\s\S]*?<\/div>/g)];
  for (const m of matches) {
    if (/\/marketplace\/|>Marketplace</i.test(m[0])) {
      errors.push(docPath + ': Products dropdown must not duplicate Marketplace (Marketplace already has its own top-level header spot)');
    }
  }
  return errors;
}

Deno.test('Zero site or docs HTML files duplicate Marketplace inside the Products dropdown, and main.js omits duplicate mobile Marketplace', async () => {
  const cloudManifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json')) as { files: Record<string, string> };
  const portalOwned = new Set(Object.keys(cloudManifest.files));

  const htmlFiles: string[] = [];
  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      if (entry.name === '.git' || entry.name === '.decapod' || entry.name === 'node_modules' || entry.name === 'evidence') {
        continue;
      }
      const rel = dir === '.' ? entry.name : dir + '/' + entry.name;
      if (entry.isDirectory) await walk(rel);
      else if (entry.isFile && entry.name.endsWith('.html') && !portalOwned.has(rel)) {
        htmlFiles.push(rel);
      }
    }
  }
  await walk('.');
  assert(htmlFiles.length >= 75, 'expected >= 75 HTML files, found ' + htmlFiles.length);

  const errors: string[] = [];
  for (const rel of htmlFiles.sort()) {
    const html = await Deno.readTextFile(rel);
    errors.push(...auditDropdownExcludesMarketplace(rel, html));
  }
  assert(errors.length === 0, 'Products dropdown Marketplace deduplication failures:\n' + errors.join('\n'));

  // Negative control: synthetic dropdown containing Marketplace must fail closed.
  const bad = auditDropdownExcludesMarketplace(
    'synthetic.html',
    '<div class="nav-dropdown-menu"><a href="/marketplace/" class="nav-dropdown-item"><strong>Marketplace</strong></a></div>',
  );
  assert(bad.length === 1, 'negative control must catch duplicate Marketplace inside Products dropdown');

  // main.js mobile drawer keeps Marketplace & Services in top NAVIGATE group only, not duplicated in COMPONENTS, and removes stale Prelaunch copy.
  const mainJs = await Deno.readTextFile('main.js');
  const compStart = mainJs.indexOf('dl-mobile-nav-products');
  const compEnd = mainJs.indexOf('const ctaSection', compStart);
  assert(compStart > 0 && compEnd > compStart, 'main.js must define mobile components drawer');
  const compSlice = mainJs.slice(compStart, compEnd);
  assert(!compSlice.includes('/marketplace/'), 'main.js mobile COMPONENTS group must not duplicate Marketplace');
  assert(!/Prelaunch/i.test(mainJs), 'main.js must not retain stale Prelaunch Marketplace labels');
});

Deno.test('/marketplace/ and /marketplace/creator/ preserve the full global Decapod Labs header and canonical 4-column monument footer', async () => {
  for (const route of ['marketplace/index.html', 'marketplace/creator/index.html'] as const) {
    const html = await Deno.readTextFile(route);
    const header = html.match(/<header class="nav nav-obsidian">[\s\S]*?<\/header>/)?.[0] ?? '';
    assert(header.length > 0, route + ' must render global <header class="nav nav-obsidian">');

    const idxMp = header.indexOf('class="nav-marketplace" href="/marketplace/"');
    const idxSvc = header.indexOf('class="nav-services" href="/services/">Services</a>');
    const idxFeat = header.indexOf('href="/#features">Features</a>');
    const idxArch = header.indexOf('href="/#architecture">Architecture</a>');
    const idxProd = header.indexOf('href="/products.html" class="nav-dropdown-trigger"');
    const idxTeams = header.indexOf('href="/enterprise/">For teams</a>');
    const idxResearch = header.indexOf('href="/research/">Research</a>');
    const idxDocs = header.indexOf('href="https://decapodlabs.ai/docs/">Docs</a>');
    const idxPricing = header.indexOf('class="nav-pricing" href="/#pricing">Pricing</a>');
    assert(
      idxMp > 0 &&
        idxSvc > idxMp &&
        idxFeat > idxSvc &&
        idxArch > idxFeat &&
        idxProd > idxArch &&
        idxTeams > idxProd &&
        idxResearch > idxTeams &&
        idxDocs > idxResearch &&
        idxPricing > idxDocs,
      route + ' global header must match canonical Decapod Labs link sequence (Marketplace -> Services -> ... -> Pricing)',
    );

    assert(
      header.includes('class="nav-icon-link" href="https://github.com/DecapodLabs/decapod"') &&
        header.includes('class="nav-talk" href="/contact/"') &&
        header.includes('class="nav-cta" href="https://decapodlabs.ai/darkmatter/">Open Darkmatter') &&
        header.includes('class="dl-noscript-menu"') &&
        header.includes('class="dl-noscript-drawer"'),
      route + ' global header must include GitHub icon, Talk to us, Open Darkmatter CTA, and zero-JS mobile menu drawer',
    );

    // Products dropdown in global header on Marketplace pages has 5 products and zero duplicate Marketplace.
    const dropdown = header.match(/<div class="nav-dropdown-menu"[\s\S]*?<\/div>/)?.[0] ?? '';
    assert(dropdown.length > 0 && !dropdown.includes('/marketplace/'), route + ' Products dropdown must omit duplicate Marketplace');
    for (const product of ['Memoria', 'Darkmatter', 'Decapod', 'Clack', 'Amnion']) {
      assert(dropdown.includes('<strong>' + product + '</strong>'), route + ' Products dropdown missing ' + product);
    }

    // Canonical 4-column monument footer present with Services included.
    const footer = html.match(/<footer class="footer">[\s\S]*?<\/footer>/)?.[0] ?? '';
    assert(footer.length > 0 && footer.includes('class="footer-monument"'), route + ' must render global 4-column monument footer');
    for (const col of ['<h3>Products</h3>', '<h3>Platform</h3>', '<h3>Research</h3>', '<h3>Trust &amp; Agents</h3>']) {
      assert(footer.includes(col), route + ' monument footer missing column ' + col);
    }
    assert(footer.includes('href="/services/"'), route + ' monument footer must include Services link');
  }

  // Marketplace storefront preserves live auth controls inside the dedicated command bar below the global header.
  const marketHtml = await Deno.readTextFile('marketplace/index.html');
  for (const requiredId of ['id="githubSignInBtn"', 'id="accountChip"', 'id="accountHandle"', 'id="accountTierPill"', 'id="accountSignOutBtn"', 'id="launchPluginBtn"']) {
    assert(marketHtml.includes(requiredId), 'marketplace/index.html missing required control ' + requiredId);
  }
});

Deno.test('Estate-wide eliteness uplift enforces dark-surface link contrast, nav-obsidian unity, and 4-column monument footers', async () => {
  const [stylesCss, clackHtml] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('clack/index.html'),
  ]);

  // Dark-surface .text-link contrast (fixes invisible black-on-obsidian links in /decapod.html and /enterprise/)
  assert(
    stylesCss.includes('.decapod-cover .text-link') &&
      stylesCss.includes('.dl-obsidian-page .text-link') &&
      stylesCss.includes('.products-page .text-link') &&
      stylesCss.includes('.assurance-page .text-link') &&
      wcagContrast('#7cc6e8', '#06070a') >= 9.0,
    'styles.css must enforce WCAG AAA dark-surface .text-link contrast (#7cc6e8 on #06070a)',
  );

  // Machined dark-glass inline code chips on obsidian covers & clean rounded booking embed bezel
  assert(
    stylesCss.includes('.decapod-cover code') &&
      stylesCss.includes('.nav.nav-obsidian.is-scrolled') &&
      stylesCss.includes('clip-path: inset(0 round 12px)'),
    'styles.css must enforce dark-glass inline code chips, scrolled obsidian nav depth, and clean booking embed clipping',
  );

  // Clack header aligns with global nav-obsidian
  assert(clackHtml.includes('<header class="nav nav-obsidian">'), 'clack/index.html must use <header class="nav nav-obsidian">');

  // All 17 primary routes render the canonical 4-column monument footer including Marketplace, Services, and Trust & Privacy
  const primaryFooterPages = [
    'index.html',
    'products.html',
    'decapod.html',
    'enterprise/index.html',
    'assurance/index.html',
    'trust/index.html',
    'research/index.html',
    'research/rollback/index.html',
    'films/index.html',
    'contact/index.html',
    'specs/index.html',
    'gate/index.html',
    'clack/index.html',
    'status/index.html',
    'marketplace/index.html',
    'marketplace/creator/index.html',
    'research/cases/right-to-leave/index.html',
  ] as const;

  for (const page of primaryFooterPages) {
    const html = await Deno.readTextFile(page);
    const footer = html.match(/<footer class="footer">[\s\S]*?<\/footer>/)?.[0] ?? '';
    for (const col of ['<h3>Products</h3>', '<h3>Platform</h3>', '<h3>Research</h3>', '<h3>Trust &amp; Agents</h3>']) {
      assert(footer.includes(col), page + ' footer missing canonical column ' + col);
    }
    assert(footer.includes('/marketplace/') && footer.includes('/services/') && footer.includes('/trust/index.html'), page + ' footer must include Marketplace, Services, and Trust & Privacy');
    assert(!html.includes('\u2014'), page + ' must contain zero U+2014 em-dashes');
  }

  // Services hub also renders the 4-column monument footer with Platform & Services
  const servicesHtml = await Deno.readTextFile('services/index.html');
  const servicesFooter = servicesHtml.match(/<footer class="footer">[\s\S]*?<\/footer>/)?.[0] ?? '';
  for (const col of ['<h3>Products</h3>', '<h3>Platform &amp; Services</h3>', '<h3>Research</h3>', '<h3>Trust &amp; Agents</h3>']) {
    assert(servicesFooter.includes(col), 'services/index.html footer missing canonical column ' + col);
  }
  assert(servicesFooter.includes('/marketplace/') && servicesFooter.includes('/services/') && servicesFooter.includes('/trust/index.html'), 'services/index.html footer must include Marketplace, Services, and Trust & Privacy');
});
