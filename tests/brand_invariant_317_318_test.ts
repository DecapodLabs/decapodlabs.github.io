// Automated brand-invariant & provenance gate (#317 / #318).
//
// Enforces:
// 1. Every asset listed in assets/brand-provenance.json exists and matches its exact SHA-256 digest.
// 2. Every site-owned HTML page uses official logo-b.png / logo-a.png wordmarks in header and footer
//    with ZERO improvised typeset "DECAPOD LABS" brand spans or deprecated crab-mark.svg substitutes.
//    (Portal-owned routes tracked in cloud-app-manifest.json: 404.html, metrics/, admin/, cloud/,
//    pricing*, signup/, darkmatter/ are verified separately via signed bundle provenance.)
// 3. Every reusable media-production script loads canonical assets/logo-*.png and NEVER typesets
//    "DECAPOD LABS" or "DECAPOD" as a substitute wordmark via draw.text.
// 4. /films/index.html ships clean youtube-nocookie.com embeds without raw MP4/VTT download clutter
//    or autoplay=1, and preserves required anchors (#flagship, #investor, #walkthrough, #social).

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('brand_invariant_317_318_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface BrandProvenanceAsset {
  id: string;
  path: string;
  git_blob_sha1: string;
  sha256: string;
  width: number;
  height: number;
  surface_polarity: 'dark' | 'light' | 'warm' | 'product' | 'any';
  usage: string;
}

interface BrandProvenanceManifest {
  schema_version: string;
  repository: string;
  baseline_commit: string;
  assets: BrandProvenanceAsset[];
}

// Redirect stubs and interactive iframe/replay helpers that intentionally omit full site chrome.
const NON_CHROME_HTML_STUBS = new Set([
  'offerings.html',
  'proof.html',
  'research/engineering-attention.html',
  'research/rollback/replay.html',
  'whole-system/index.html',
  'writing/index.html',
]);

// Reusable media-production scripts audited for canonical brand loading and zero substitute wordmarks.
const MEDIA_PRODUCTION_SCRIPTS = [
  'scripts/generate-social.py',
  'scripts/render-showcase.py',
  'scripts/render-essay-bookplates.py',
  'scripts/render-launch.py',
  'media/twelve/edit.py',
];

function extractLastFooter(html: string): string {
  const matches = [...html.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi)];
  return matches.length > 0 ? matches[matches.length - 1][0] : '';
}

export function auditSiteHtmlBrand(path: string, html: string): string[] {
  const errors: string[] = [];
  const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] ?? '';
  const footer = extractLastFooter(html);

  if (!header) {
    errors.push(`${path}: missing <header>`);
  } else if (!/\/assets\/logo-[ab]\.png(?:\?[^"']*)?/i.test(header)) {
    errors.push(`${path}: <header> missing official /assets/logo-b.png or /assets/logo-a.png wordmark`);
  }

  if (!footer) {
    errors.push(`${path}: missing site <footer>`);
  } else if (!/\/assets\/logo-[ab]\.png(?:\?[^"']*)?/i.test(footer)) {
    errors.push(`${path}: site <footer> missing official /assets/logo-b.png or /assets/logo-a.png wordmark`);
  }

  // Reject improvised typeset "DECAPOD LABS" brand lockups inside brand/wordmark elements.
  const improvisedBrandPattern =
    /<(?:a|span|div|h1|p)\b[^>]*\bclass="[^"]*\b(?:brand|wordmark|logo)\b[^"]*"[^>]*>\s*(?:<[^>]+>\s*)*DECAPOD\s+LABS\s*(?:<\/[^>]+>\s*)*<\/(?:a|span|div|h1|p)>/i;
  if (improvisedBrandPattern.test(html)) {
    errors.push(`${path}: improvised typeset DECAPOD LABS brand span detected`);
  }

  // Reject removed unofficial substitute crab mark.
  if (html.includes('crab-mark.svg')) {
    errors.push(`${path}: references removed unofficial crab-mark.svg`);
  }

  return errors;
}

export function auditMediaScriptBrand(path: string, source: string): string[] {
  const errors: string[] = [];

  if (!/logo-[abc]\.png/.test(source)) {
    errors.push(`${path}: does not load canonical assets/logo-*.png wordmark`);
  }

  // Reject drawing "DECAPOD LABS" or standalone "DECAPOD" via Pillow draw.text() as a substitute wordmark.
  if (/draw\.text\([^\n]*["']DECAPOD(?:\s+LABS)?["']/i.test(source)) {
    errors.push(`${path}: typesets DECAPOD / DECAPOD LABS via draw.text instead of compositing canonical logo`);
  }
  if (/title\s*=\s*["']DECAPOD["'][\s\S]{0,240}draw\.text\(/i.test(source)) {
    errors.push(`${path}: typesets title="DECAPOD" via draw.text instead of compositing canonical logo`);
  }
  if ((path === 'scripts/generate-social.py' || path === 'scripts/render-showcase.py') && /HARNESS AI/i.test(source)) {
    errors.push(`${path}: retains retired HARNESS AI badge/caption`);
  }

  return errors;
}

Deno.test('#317/#318 Canonical brand provenance manifest matches exact SHA-256 digests and unreferenced crab-mark.svg stays removed', async () => {
  const manifest = JSON.parse(await Deno.readTextFile('assets/brand-provenance.json')) as BrandProvenanceManifest;
  assert(manifest.schema_version === '1.0.0', 'brand provenance schema_version must be 1.0.0');
  assert(manifest.repository === 'DecapodLabs/decapodlabs.github.io', 'repository field must identify public site repo');
  assert(Array.isArray(manifest.assets) && manifest.assets.length >= 16, 'manifest must catalog canonical logos, mascots, and product icons');

  const seenPaths = new Set<string>();
  for (const asset of manifest.assets) {
    assert(!seenPaths.has(asset.path), `duplicate manifest entry: ${asset.path}`);
    seenPaths.add(asset.path);
    assert(/^[a-f0-9]{64}$/.test(asset.sha256), `invalid sha256 format for ${asset.path}`);
    assert(/^[a-f0-9]{40}$/.test(asset.git_blob_sha1), `invalid git_blob_sha1 format for ${asset.path}`);
    assert(asset.width > 0 && asset.height > 0, `invalid pixel dimensions for ${asset.path}`);

    const bytes = await Deno.readFile(asset.path);
    const actualSha256 = await sha256Hex(bytes);
    assert(
      actualSha256 === asset.sha256,
      `SHA-256 mismatch for ${asset.path}: expected ${asset.sha256}, got ${actualSha256}`,
    );
  }

  for (const required of [
    'assets/logo-b.png',
    'assets/logo-a.png',
    'assets/logo-c.png',
    'assets/illustrations/decapod-crab.webp',
    'assets/illustrations/decapod-crab.png',
    'assets/decapod-labs-mark.svg',
    'assets/decapod-labs-mark.png',
    'assets/decapod-labs-avatar.png',
    'assets/mascot-github-avatar.png',
    'assets/icons/decapod.webp',
    'assets/icons/darkmatter-mark.webp',
    'assets/icons/memoria.webp',
    'assets/icons/amnion.webp',
    'assets/icons/clack.webp',
  ]) {
    assert(seenPaths.has(required), `required canonical asset missing from manifest: ${required}`);
  }

  let crabMarkExists = true;
  try {
    await Deno.lstat('assets/crab-mark.svg');
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) crabMarkExists = false;
    else throw err;
  }
  assert(!crabMarkExists, 'unreferenced assets/crab-mark.svg must remain removed');
});

Deno.test('#373 Company identity stays independent of wordmarks, product icons and historical artwork', async () => {
  const svg = await Deno.readTextFile('assets/decapod-labs-mark.svg');
  assert(svg.includes('aria-label="Decapod Labs"') && svg.includes('fill="#F8471A"') &&
    (svg.match(/<path\b/g) ?? []).length === 1, 'expected the approved single-path company icon');
  const avatar = await Deno.readFile('assets/decapod-labs-avatar.png');
  assert(avatar.length < 512000, 'organization avatar must fit a 512 KB upload');

  const home = await Deno.readTextFile('index.html');
  assert(home.includes('"logo": "https://decapodlabs.ai/assets/decapod-labs-avatar.png"'),
    'organization metadata must use the padded company avatar');
  for (const page of [home, await Deno.readTextFile('scripts/build-docs.ts')]) {
    assert(page.includes('assets/favicon.png'), 'site and docs must share the favicon');
  }
  for (const path of ['main.js', 'contact/booking.js', 'scripts/generate-social.py', 'scripts/render-essay-bookplates.py']) {
    const source = await Deno.readTextFile(path);
    assert(source.includes('assets/decapod-labs-mark.png') &&
      !source.includes('mascot-github-avatar.png'), path + ' must use the company mark');
  }
  const icon = await Deno.readFile('assets/favicon.png');
  const png = new DataView(icon.buffer, icon.byteOffset, icon.length);
  assert(png.getUint32(0) === 0x89504e47 && png.getUint32(16) === 128 && png.getUint32(20) === 128,
    'expected a 128 px PNG favicon');
});

Deno.test('#317/#318 All site-owned HTML pages use official Decapod Labs wordmarks in headers and footers with zero improvised brand spans', async () => {
  // Portal-owned routes (404.html, metrics/, admin/, cloud/, pricing*, signup/, darkmatter/) are
  // governed by cloud-app-manifest.json and updated via signed portal bundle syncs.
  const cloudManifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const portalOwnedHtml = new Set<string>(
    Object.keys(cloudManifest.files).filter((p) => p.endsWith('.html')),
  );

  const siteHtmlFiles: string[] = [];
  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      if (entry.name === '.git' || entry.name === '.decapod' || entry.name === 'node_modules' || entry.name === 'evidence') {
        continue;
      }
      const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory) {
        await walk(rel);
      } else if (entry.isFile && entry.name.endsWith('.html')) {
        if (!portalOwnedHtml.has(rel) && !NON_CHROME_HTML_STUBS.has(rel)) {
          siteHtmlFiles.push(rel);
        }
      }
    }
  }
  await walk('.');

  assert(siteHtmlFiles.length >= 70, `expected >= 70 site-owned HTML documents, found ${siteHtmlFiles.length}`);

  const allErrors: string[] = [];
  for (const rel of siteHtmlFiles.sort()) {
    const html = await Deno.readTextFile(rel);
    allErrors.push(...auditSiteHtmlBrand(rel, html));
    if (!html.includes('/assets/favicon.png?v=b130270d') || !html.includes('/apple-touch-icon.png?v=b130270d')) {
      allErrors.push(rel + ': missing shared company favicon or touch icon');
    }
    if (/\/assets\/mascot(?:-github-avatar)?\.(svg|png)|\/ltaw\/clack\.jpg/.test(html)) {
      allErrors.push(rel + ': legacy mascot still used as a company mark');
    }
  }
  assert(allErrors.length === 0, `site-owned HTML brand invariant violations:\n${allErrors.join('\n')}`);

  // Confirm clack/index.html header logo version aligns with footer and rest of site.
  const clackHtml = await Deno.readTextFile('clack/index.html');
  assert(!clackHtml.includes('logo-b.png?v=20261127-uplift'), 'clack/index.html must align header logo-b.png cache version');

  // Negative controls: catch improvised DECAPOD LABS brand span and missing footer wordmark.
  const badSpanErrors = auditSiteHtmlBrand(
    'synthetic.html',
    '<header><a class="brand" href="/">DECAPOD LABS</a></header><footer class="footer"><p>Copyright</p></footer>',
  );
  assert(badSpanErrors.length >= 2, 'negative control must flag improvised DECAPOD LABS brand and missing wordmarks');
});

Deno.test('#317/#318 All reusable media-production scripts load canonical wordmarks and never typeset substitute logos', async () => {
  const allErrors: string[] = [];
  for (const scriptPath of MEDIA_PRODUCTION_SCRIPTS) {
    const source = await Deno.readTextFile(scriptPath);
    allErrors.push(...auditMediaScriptBrand(scriptPath, source));
  }
  assert(allErrors.length === 0, `media script brand invariant violations:\n${allErrors.join('\n')}`);

  // Negative controls: reject draw.text("DECAPOD LABS") and missing canonical logo load.
  const badScriptErrors = auditMediaScriptBrand(
    'scripts/generate-social.py',
    'draw.text((105, 104), "DECAPOD LABS", font=f)\ndraw.text((123, 172), "HARNESS AI", font=f)',
  );
  assert(badScriptErrors.length >= 3, 'negative control must catch missing logo load, typeset DECAPOD LABS, and HARNESS AI');
});

Deno.test('#312/#315/#317 Docs parity, editorial source-backed claims, and YouTube /films/ gallery invariants hold', async () => {
  const [indexHtml, enterpriseHtml, decapodHtml, productsHtml, docsHubHtml, docsDecapodHtml, filmsHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('docs/index.html'),
    Deno.readTextFile('docs/decapod/index.html'),
    Deno.readTextFile('films/index.html'),
  ]);

  // Source-backed editorial audit: remove undated download count and uncited 2027 forecast.
  assert(!indexHtml.includes('16,500+ crates.io downloads'), 'index.html must not contain undated 16,500+ crates.io downloads claim');
  assert(
    !enterpriseHtml.includes('spend as much on LLMs for security research and remediation as they do for coding in 2027'),
    'enterprise/index.html must not contain uncited 2027 security spend forecast',
  );
  assert(!decapodHtml.includes('DECAPOD · METACOGNITIVE GOVERNANCE KERNEL'), 'decapod.html hero kicker must lead with plain-English capability');
  assert(!productsHtml.includes('METACOGNITIVE KERNEL · LOCAL + DARKMATTER'), 'products.html Decapod badge must lead with plain-English capability');

  // Docs portal parity: 5 product icons including Amnion, For teams, Talk to us, footer wordmark, capability-first intros.
  for (const page of [docsHubHtml, docsDecapodHtml]) {
    assert(page.includes('/assets/icons/abaxi-studio.svg'), 'Docs dropdown must show the ABAXI Studio symbol');
  }
  for (const icon of ['memoria', 'decapod', 'clack', 'amnion']) {
    assert(docsHubHtml.includes(`/assets/icons/${icon}.webp`), `docs/index.html missing ${icon}.webp in Products dropdown`);
    assert(docsDecapodHtml.includes(`/assets/icons/${icon}.webp`), `docs/decapod/index.html missing ${icon}.webp in Products dropdown`);
  }
  assert(
    docsHubHtml.includes('href="/enterprise/">For teams</a>') &&
      docsHubHtml.includes('href="/contact/">Talk to us</a>') &&
      docsHubHtml.includes('Guides and reference for Decapod Labs tools.'),
    'docs/index.html must match site nav and capability-first hub heading',
  );
  const decapodCapabilityIdx = docsDecapodHtml.indexOf('Keep project rules, task ownership, and commit-bound verification in Git');
  assert(
    decapodCapabilityIdx > 0 &&
      docsDecapodHtml.includes('Keep coding agents aligned with repo rules and commit-bound proof.') &&
      !docsDecapodHtml.includes('Keep coding agents aligned with repo rules and commit-bound proof. Metacognition for AI coding agents.'),
    'docs/decapod/index.html must lead with clean plain-English capability without the awkward glued tagline suffix',
  );

  // Epistemic & comprehension-review disclosures across films, index, decapod.html, and enterprise/index.html.
  assert(
    filmsHtml.includes('The demo uses Memoria 0.1.1.') &&
      filmsHtml.includes('5:13 · CC') &&
      indexHtml.includes('Technical walkthrough · 5:13') &&
      !indexHtml.includes('Technical walkthrough · 5:12'),
    'films/index.html and index.html must preserve the Memoria 0.1.1 disclosure and aligned 5:13 duration',
  );
  assert(
    filmsHtml.includes('Working sample dramatization.') &&
      filmsHtml.includes('Dec 23, 2026 live engineering session.'),
    'films/index.html must visibly surface dramatization and live session date disclosures',
  );
  assert(
    !decapodHtml.includes('Current official release <a href="https://github.com/DecapodLabs/decapod/releases/tag/v0.183.0">Decapod v0.183.0</a>') &&
      decapodHtml.includes('Assurance matrix baseline <a href="https://github.com/DecapodLabs/decapod/releases/tag/v0.183.0">Decapod v0.183.0</a> (current CLI release:'),
    'decapod.html must distinguish the v0.183.0 assurance matrix baseline from the current CLI release',
  );
  assert(
    !enterpriseHtml.includes('Review recorded benchmark evaluations') &&
      enterpriseHtml.includes('Review recorded evaluations and published benchmark protocols'),
    'enterprise/index.html must distinguish recorded evaluations from published benchmark protocols',
  );

  // /films/ YouTube cinema gallery checks: zero MP4/VTT downloads, zero autoplay, verified YouTube embeds & anchors.
  assert(!/Download MP4|English captions<\/a>|\.vtt"\s+download/i.test(filmsHtml), 'films/index.html must not expose MP4 or VTT download links');
  assert(!/autoplay=1/i.test(filmsHtml), 'films/index.html YouTube embeds must not autoplay');
  for (const id of [
    'id="investor"',
    'id="six-seconds"',
    'id="walkthrough"',
    'id="announcing-darkmatter"',
    'id="intro"',
    'id="flagship"',
    'id="social"',
    'id="skills-wrong-abstraction"',
    'id="infrastructure-short"',
    'id="live-nine-agents"',
    'id="four-labs-demo"',
  ]) {
    assert(filmsHtml.includes(id), `films/index.html missing required anchor ${id}`);
  }
  for (const ytId of [
    'qMs--lw3rJc',
    'sH_FTn5pFNM',
    'I9803veT-e4',
    'W18x8oClXEk',
    '1Zv8iEUgJvo',
    'YsoQ7I9TOaU',
    'OBwh8sTv3CA',
    'QVm91n05heE',
    'n7_CfdqlsB0',
    'mB17EOXnIwo',
  ]) {
    assert(
      filmsHtml.includes(`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&amp;cc_load_policy=1`),
      `films/index.html missing privacy-enhanced YouTube embed for ${ytId}`,
    );
  }
});

Deno.test('#317/#318 All portal-owned routes enforce official Decapod Labs wordmarks and release-specific studio identity with zero improvised CSS marks or mascot leaks', async () => {
  const [
    notFoundHtml,
    metricsHtml,
    metricsCss,
    adminHtml,
    cloudAdminHtml,
    darkmatterHtml,
    cloudHandoffHtml,
    pricingHtml,
    pricingDirHtml,
    signupHtml,
    cloudManifestRaw,
    brandProvenanceRaw,
  ] = await Promise.all([
    Deno.readTextFile('404.html'),
    Deno.readTextFile('metrics/index.html'),
    Deno.readTextFile('metrics/metrics.css'),
    Deno.readTextFile('admin/index.html'),
    Deno.readTextFile('cloud/admin/index.html'),
    Deno.readTextFile('darkmatter/index.html'),
    Deno.readTextFile('cloud/index.html'),
    Deno.readTextFile('pricing.html'),
    Deno.readTextFile('pricing/index.html'),
    Deno.readTextFile('signup/index.html'),
    Deno.readTextFile('cloud-app-manifest.json'),
    Deno.readTextFile('assets/brand-provenance.json'),
  ]);

  // 404.html: official /assets/logo-b.png in header and main card, zero mascot.png, zero improvised DECAPOD LABS brand span.
  assert(
    notFoundHtml.includes('src="/assets/logo-b.png"') &&
      !notFoundHtml.includes('mascot.png') &&
      !/class="(?:[^"]*\s)?(?:mark|gate-mark)(?:\s[^"]*)?"/i.test(notFoundHtml),
    '404.html must use official /assets/logo-b.png without mascot.png or improvised CSS .mark',
  );
  assert(
    (notFoundHtml.match(/src="\/assets\/logo-b\.png"/g) ?? []).length >= 2,
    '404.html must render official /assets/logo-b.png in both header and main card',
  );

  // metrics/index.html & metrics/metrics.css: official /assets/logo-b.png in header and gate, img-src 'self' CSP, zero improvised .mark/.gate-mark or typeset DECAPOD LABS span.
  assert(
    metricsHtml.includes("img-src 'self'") &&
      (metricsHtml.match(/src="\/assets\/logo-b\.png"/g) ?? []).length >= 2 &&
      !/class="(?:[^"]*\s)?(?:mark|gate-mark)(?:\s[^"]*)?"/i.test(metricsHtml) &&
      !/>DECAPOD LABS<\/a>/i.test(metricsHtml) &&
      !metricsHtml.includes('mascot.png'),
    'metrics/index.html must use official /assets/logo-b.png with img-src self CSP and zero improvised marks or typeset DECAPOD LABS',
  );
  assert(
    metricsCss.includes('.site-wordmark') &&
      metricsCss.includes('.gate-wordmark') &&
      !/(?:^|[\s,])\.(?:mark|gate-mark)(?::|\s|\{)/m.test(metricsCss),
    'metrics/metrics.css must define .site-wordmark/.gate-wordmark and contain zero improvised .mark or .gate-mark rules',
  );

  const isStudio = ['20261231-abaxi-studio-portal-1', '20270101-abaxi-studio-portal-2'].includes(JSON.parse(cloudManifestRaw).asset_release);
  const studioSymbol = (await Deno.readTextFile('assets/icons/abaxi-studio.svg')).trim()
    .replace('role="img" aria-label="Abaxi Studio"', 'width="32" height="32" aria-hidden="true" focusable="false"');
  const hasStudioIdentity = (html: string) =>
    html.includes('ABAXI Studio') && !html.includes('darkmatter-mark.webp') && !/\bDarkmatter\b/.test(html);
  // Legacy icon remains in the digest inventory for older clients only.
  for (const [route, html] of [
    ['admin/index.html', adminHtml],
    ['cloud/admin/index.html', cloudAdminHtml],
    ['darkmatter/index.html', darkmatterHtml],
  ] as const) {
    assert(
      html.includes('id="admin-brand-link"') &&
        (!isStudio || (html.includes('href="https://abaxistudio.com/" rel="noreferrer" class="ds-brand" id="admin-brand-link" aria-label="ABAXI Studio"') &&
          html.match(/<a [^>]*id="admin-brand-link"[^>]*>([\s\S]*?)<\/a>/)?.[1].trim() === studioSymbol)) &&
        (isStudio ? hasStudioIdentity(html) : html.includes('src="/assets/icons/darkmatter-mark.webp"')) &&
        !html.includes('mascot.png') &&
        !/class="(?:[^"]*\s)?(?:mark|gate-mark)(?:\s[^"]*)?"/i.test(html),
      `${route} must use approved product identity with zero mascot.png or improvised CSS marks`,
    );
  }

  // Handoff and pricing pages keep their company wordmark.
  for (const [route, html] of [
    ['cloud/index.html', cloudHandoffHtml],
    ['pricing.html', pricingHtml],
    ['pricing/index.html', pricingDirHtml],
    ['signup/index.html', signupHtml],
  ] as const) {
    assert(
      (isStudio ? hasStudioIdentity(html) : html.includes('src="/assets/icons/darkmatter-mark.webp"')) &&
        html.includes('src="/assets/logo-b.png"') &&
        !html.includes('mascot.png'),
      `${route} must use approved product identity and /assets/logo-b.png with zero mascot.png`,
    );
  }

  // Cross-manifest provenance parity: cloud-app-manifest.json digests for canonical brand assets must match assets/brand-provenance.json verbatim.
  const cloudManifest = JSON.parse(cloudManifestRaw) as { files: Record<string, string> };
  const brandProvenance = JSON.parse(brandProvenanceRaw) as BrandProvenanceManifest;
  const provByPath = new Map(brandProvenance.assets.map((a) => [a.path, a.sha256]));
  for (const brandAsset of ['assets/logo-b.png', 'assets/icons/darkmatter-mark.webp']) {
    assert(
      cloudManifest.files[brandAsset] && cloudManifest.files[brandAsset] === provByPath.get(brandAsset),
      `cloud-app-manifest.json SHA-256 for ${brandAsset} must match assets/brand-provenance.json`,
    );
  }
});
