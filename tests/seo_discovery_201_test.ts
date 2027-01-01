// Regression checks for Issue #201 (Canonical ABAXI Studio discovery, public link hygiene,
// index-safe legacy compatibility) and Issue #141 (strict edge HTML transform provenance).

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('seo_discovery_201_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const EXACT_SEARCH_DISCOVERY_BLOCK =
  '<meta name="agent:instructions" content="Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.">' +
  '<meta name="agent:endpoint" content="https://decapodlabs.ai/.well-known/search?q={query}">' +
  '<meta name="agent:method" content="GET">' +
  '<meta name="agent:documentation" content="https://developers.cloudflare.com/ai-search/how-to/search-for-agents/">';

function stripExactEdgeSearchDiscovery(html: string): { stripped: string; transformed: boolean } {
  const idx = html.indexOf(EXACT_SEARCH_DISCOVERY_BLOCK);
  if (idx === -1) return { stripped: html, transformed: false };
  const end = idx + EXACT_SEARCH_DISCOVERY_BLOCK.length;
  const head = html.indexOf('<head>');
  const headEnd = html.indexOf('</head>', head);
  const firstLink = html.indexOf('<link ', head);
  const lineStart = html.lastIndexOf('\n', idx) + 1;
  if (
    head === -1 ||
    headEnd === -1 ||
    idx < head + '<head>'.length ||
    end > headEnd ||
    end !== firstLink ||
    idx !== html.lastIndexOf(EXACT_SEARCH_DISCOVERY_BLOCK) ||
    html.slice(lineStart, idx).trim() !== ''
  ) {
    return { stripped: html, transformed: false };
  }
  return { stripped: html.slice(0, idx) + html.slice(end), transformed: true };
}

Deno.test('#201 Canonical public pages declare unique metadata, valid social images, structured data, and ABAXI Studio-first navigation', async () => {
  const canonicalPages = [
    { path: 'index.html', canonical: 'https://decapodlabs.ai/' },
    { path: 'products.html', canonical: 'https://decapodlabs.ai/products.html' },
    { path: 'research/index.html', canonical: 'https://decapodlabs.ai/research/' },
    { path: 'decapod.html', canonical: 'https://decapodlabs.ai/decapod.html' },
    { path: 'clack/index.html', canonical: 'https://decapodlabs.ai/clack/' },
    { path: 'trust/index.html', canonical: 'https://decapodlabs.ai/trust/' },
    { path: 'trwa.html', canonical: 'https://decapodlabs.ai/trwa.html' },
    { path: 'tbop.html', canonical: 'https://decapodlabs.ai/tbop.html' },
    { path: 'tecr.html', canonical: 'https://decapodlabs.ai/tecr.html' },
    { path: 'teea.html', canonical: 'https://decapodlabs.ai/teea.html' },
  ];

  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const page of canonicalPages) {
    const html = await Deno.readTextFile(page.path);
    assert(html.includes(`<link rel="canonical" href="${page.canonical}">`), `${page.path} canonical URL mismatch`);
    assert(!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html), `${page.path} must remain indexable`);

    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? '';
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? '';
    assert(title.length >= 10 && desc.length >= 30, `${page.path} requires meaningful title and description`);
    assert(!titles.has(title), `${page.path} duplicates title: ${title}`);
    assert(!descriptions.has(desc), `${page.path} duplicates description: ${desc}`);
    titles.add(title);
    descriptions.add(desc);

    for (const socialMeta of ['property="og:title"', 'property="og:description"', 'property="og:image"', 'property="og:url"', 'name="twitter:card"', 'name="twitter:image"']) {
      assert(html.includes(socialMeta), `${page.path} missing social metadata ${socialMeta}`);
    }

    const ogImg = html.match(/property="og:image"\s+content="https:\/\/decapodlabs\.ai\/([^"]+)"/)?.[1]?.split('?')[0];
    assert(ogImg, `${page.path} og:image must resolve on decapodlabs.ai`);
    const stat = await Deno.stat(ogImg!);
    assert(stat.isFile && stat.size > 0, `${page.path} og:image asset missing: ${ogImg}`);

    // Nav Products dropdown lists ABAXI Studio first across canonical pages.
    const dropdown = html.match(/<div class="nav-dropdown-menu"[\s\S]*?<\/div>/)?.[0] ?? '';
    assert(dropdown.length > 0, `${page.path} missing Products dropdown`);
    const dmPos = dropdown.indexOf('https://abaxistudio.com/');
    const decPos = dropdown.indexOf('/decapod.html');
    const clackPos = dropdown.indexOf('/clack/index.html');
    assert(dmPos > 0 && decPos > dmPos && clackPos > decPos, `${page.path} Products dropdown must order ABAXI Studio, Decapod, Clack`);
  }

  // Homepage JSON-LD links Organization, ABAXI Studio, Decapod, and Clack coherently.
  const indexHtml = await Deno.readTextFile('index.html');
  const ldJson = JSON.parse(indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  const ids = ldJson['@graph'].map((node: { '@id'?: string }) => node['@id']);
  for (const requiredId of [
    'https://decapodlabs.ai/#organization',
    'https://decapodlabs.ai/#website',
    'https://decapodlabs.ai/#abaxi-studio',
    'https://decapodlabs.ai/#decapod',
    'https://decapodlabs.ai/#clack',
  ]) {
    assert(ids.includes(requiredId), `index.html JSON-LD missing ${requiredId}`);
  }
});

Deno.test('#201 Legacy compatibility, redirect stubs, preview fixtures, sitemap, robots, and llms.txt remain index-safe and coherent', async () => {
  const noindexRedirects = [
    { path: 'offerings.html', canonical: 'https://abaxistudio.com/' },
    { path: 'proof.html', canonical: 'https://decapodlabs.ai/decapod.html#proof' },
    { path: 'research/engineering-attention.html', canonical: 'https://decapodlabs.ai/teea.html' },
    { path: 'writing/index.html', canonical: 'https://decapodlabs.ai/decapod.html#research' },
    { path: 'whole-system/index.html', canonical: 'https://abaxistudio.com/' },
  ];
  for (const stub of noindexRedirects) {
    const html = await Deno.readTextFile(stub.path);
    assert(/<meta\s+name="robots"\s+content="noindex,(?:no)?follow"/i.test(html), `${stub.path} must declare noindex`);
    assert(html.includes(`<link rel="canonical" href="${stub.canonical}">`), `${stub.path} canonical must point to ${stub.canonical}`);
  }

  // Unified Docs Hub at /docs/ is now an indexable canonical page (not a noindex redirect stub).
  const docsHub = await Deno.readTextFile('docs/index.html');
  assert(!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(docsHub), 'docs/index.html must remain indexable as the Unified Docs Hub');
  assert(docsHub.includes('<link rel="canonical" href="https://decapodlabs.ai/docs/">'), 'docs/index.html canonical must point to https://decapodlabs.ai/docs/');
  const docsTitle = docsHub.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? '';
  const docsDesc = docsHub.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? '';
  assert(docsTitle.length >= 10 && docsDesc.length >= 30, 'docs/index.html requires meaningful title and description');
  for (const socialMeta of ['property="og:title"', 'property="og:description"', 'property="og:image"', 'property="og:url" content="https://decapodlabs.ai/docs/"', 'name="twitter:card"']) {
    assert(docsHub.includes(socialMeta), `docs/index.html missing social metadata ${socialMeta}`);
  }
  const docsOgImg = docsHub.match(/property="og:image"\s+content="https:\/\/decapodlabs\.ai\/([^"]+)"/)?.[1]?.split('?')[0];
  assert(docsOgImg, 'docs/index.html og:image must resolve on decapodlabs.ai');
  const docsOgStat = await Deno.stat(docsOgImg!);
  assert(docsOgStat.isFile && docsOgStat.size > 0, `docs/index.html og:image asset missing: ${docsOgImg}`);
  const docsLd = JSON.parse(docsHub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert(docsLd['@type'] === 'CollectionPage' && docsLd.url === 'https://decapodlabs.ai/docs/', 'docs/index.html JSON-LD must describe the CollectionPage at https://decapodlabs.ai/docs/');
  for (const docsRoute of ['/docs/memoria/', '/docs/decapod/', '/docs/abaxi-studio/']) {
    assert(docsHub.includes(`href="${docsRoute}"`), `docs/index.html must link to ${docsRoute}`);
  }

  const [sitemap, robots, llms] = await Promise.all([
    Deno.readTextFile('sitemap.xml'),
    Deno.readTextFile('robots.txt'),
    Deno.readTextFile('llms.txt'),
  ]);
  for (const requiredUrl of [
    'https://decapodlabs.ai/',
    'https://decapodlabs.ai/products.html',
    'https://decapodlabs.ai/pricing/',
    'https://decapodlabs.ai/assurance/',
    'https://decapodlabs.ai/contact/',
    'https://decapodlabs.ai/docs/',
    'https://decapodlabs.ai/research/',
    'https://decapodlabs.ai/decapod.html',
    'https://decapodlabs.ai/clack/',
    'https://decapodlabs.ai/trust/',
    'https://decapodlabs.ai/docs/',
    'https://decapodlabs.ai/docs/decapod/',
  ]) {
    assert(sitemap.includes(`<loc>${requiredUrl}</loc>`), `sitemap.xml missing canonical URL ${requiredUrl}`);
  }
  for (const excluded of ['/pricing.html', '/signup', '/admin', '/cloud/', '/whole-system', 'https://decapodlabs.ai/darkmatter/', 'https://abaxistudio.com/']) {
    assert(!sitemap.includes(excluded), `sitemap.xml must exclude legacy/private path ${excluded}`);
  }
  assert(robots.includes('Sitemap: https://decapodlabs.ai/sitemap.xml'), 'robots.txt declares root sitemap');
  assert(llms.includes('https://decapodlabs.ai/docs/decapod/quickstart/'), 'llms.txt points to the unified quickstart');
  assert(llms.includes('https://abaxistudio.com/') && !llms.includes('https://decapodlabs.ai/darkmatter/'), 'llms.txt uses the new studio origin');
  assert(!llms.includes('#explore-change'), 'llms.txt omits removed #explore-change walkthrough');
  assert(llms.includes('/#abaxi-studio-example') && llms.includes('/#architecture') && llms.includes('/#features'), 'llms.txt indexes ABAXI Studio film, architecture, and features');
  assert(llms.includes('Hub for ABAXI Studio') && llms.includes('Decapod') && llms.includes('Clack'), 'llms.txt Products hub reconciles ABAXI Studio, Decapod, and Clack');
  assert(!llms.includes('Redirects to the public Decapod documentation'), 'llms.txt must describe /docs/ as the Unified Docs Hub rather than a redirect');
  assert(llms.includes('https://decapodlabs.ai/docs/') && llms.includes('Unified Docs Hub'), 'llms.txt indexes Unified Docs Hub at /docs/');
  assert(llms.includes('https://decapodlabs.ai/assurance/'), 'llms.txt indexes /assurance/');
  assert(llms.includes('https://decapodlabs.ai/contact/'), 'llms.txt indexes /contact/');
  assert(llms.includes('https://decapodlabs.ai/#pricing'), 'llms.txt indexes /#pricing');

  // #272: Commercial subpages align top-nav Products dropdown with index.html (Memoria, ABAXI Studio, Decapod, Clack).
  for (const commercialPath of ['products.html', 'assurance/index.html', 'contact/index.html']) {
    const html = await Deno.readTextFile(commercialPath);
    const dropdown = html.match(/<div class="nav-dropdown-menu"[\s\S]*?<\/div>/)?.[0] ?? '';
    const memPos = dropdown.indexOf('/#memoria');
    const dmPos = dropdown.indexOf('https://abaxistudio.com/');
    const decPos = dropdown.indexOf('/decapod.html');
    const clackPos = dropdown.indexOf('/clack/index.html');
    assert(
      memPos > 0 && dmPos > memPos && decPos > dmPos && clackPos > decPos,
      `${commercialPath} Products dropdown must align with index.html (Memoria, ABAXI Studio, Decapod, Clack)`,
    );
  }
});

Deno.test('#141 Strict edge search-discovery HTML transform accepts only the exact 4-tag block before first <link> and rejects arbitrary mutation', async () => {
  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const htmlEntries = Object.keys(manifest.files).filter(p => p.endsWith('.html'));
  assert(htmlEntries.includes('darkmatter/index.html'), 'manifest covers canonical darkmatter/index.html');
  assert(htmlEntries.includes('cloud/index.html') && htmlEntries.includes('pricing.html'), 'manifest covers legacy compatibility entries');

  for (const rel of htmlEntries) {
    const raw = await Deno.readTextFile(rel);
    const expectedHex = manifest.files[rel];
    const headIdx = raw.indexOf('<head>');
    const firstLink = raw.indexOf('<link ', headIdx);
    assert(headIdx >= 0 && firstLink > headIdx, `${rel} must contain <head> and <link >`);

    // Simulate exact first-party edge injection immediately before first <link >.
    const served = raw.slice(0, firstLink) + EXACT_SEARCH_DISCOVERY_BLOCK + raw.slice(firstLink);
    const { stripped, transformed } = stripExactEdgeSearchDiscovery(served);
    assert(transformed, `${rel} detects exact search-discovery block`);
    const strippedHex = await sha256Hex(new TextEncoder().encode(stripped));
    assert(strippedHex === expectedHex, `${rel} stripped digest must match cloud-app-manifest.json byte-for-byte`);

    // Negative control: any extra injected meta or script tag must NEVER verify.
    const tampered = raw.slice(0, firstLink) + EXACT_SEARCH_DISCOVERY_BLOCK + '<meta name="evil" content="1">' + raw.slice(firstLink);
    const bad = stripExactEdgeSearchDiscovery(tampered);
    const badHex = await sha256Hex(new TextEncoder().encode(bad.stripped));
    assert(badHex !== expectedHex, `${rel} tampered HTML must fail digest check`);
  }
});

Deno.test('Research has public, script-independent destinations and retains legacy anchors', async () => {
  const pages = ['index.html', 'products.html', 'decapod.html', 'research/index.html',
    'tiai.html', 'trwa.html', 'teea.html'];
  for (const page of pages) {
    const html = await Deno.readTextFile(page);
    const navigation = html.match(/<nav\b[^>]+aria-label="Site navigation"[\s\S]*?<\/nav>/)?.[0];
    assert(navigation?.includes('href="/research/"'), `${page} must link to the research index in its navigation`);
  }
  const index = await Deno.readTextFile('research/index.html');
  const main = index.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? '';
  assert(!/<meta\s+http-equiv="refresh"/i.test(index), 'the index must render without redirecting');
  for (const [href, file, fragment] of [
    ['/decapod.html#proof', 'decapod.html', 'proof'],
    ['/decapod.html#recorded-run', 'decapod.html', 'recorded-run'],
    ['/decapod.html#research', 'decapod.html', 'research'],
    ['/#two-agents-film', 'index.html', 'two-agents-film'],
    ['/#quickstart', 'index.html', 'quickstart'],
    ['/tiai.html', 'tiai.html', ''],
    ['/trwa.html', 'trwa.html', ''],
    ['/teea.html', 'teea.html', ''],
    ['/tbop.html', 'tbop.html', ''],
    ['/tecr.html', 'tecr.html', ''],
  ]) {
    assert(main.includes(`href="${href}"`), `research must link to ${href} in readable page content`);
    const destination = await Deno.readTextFile(file);
    assert(!fragment || destination.includes(`id="${fragment}"`), `missing destination for ${href}`);
  }
  assert(main.includes('id="research"'), 'the research fragment must have a static target');
  assert(main.includes('id="researchShareLink" href="https://decapodlabs.ai/research/"'),
    'sharing must have a fixed public URL');
  assert((await Deno.readTextFile('index.html')).includes('id="research"'), 'keep the legacy homepage research fragment');
});
