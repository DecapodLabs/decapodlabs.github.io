// Automated Open Graph & social preview brand qualification suite.
//
// Enforces:
// 1. Every site-owned non-stub HTML page (including /marketplace/, /marketplace/creator/,
//    /clack/, /research/, /ltaw/, /research/rollback/brand/, all essays, docs, and specs)
//    declares complete og:image, og:image:width, og:image:height, og:image:alt,
//    twitter:card, twitter:image, and twitter:image:alt metadata.
// 2. Every referenced og:image / twitter:image resolves on disk as a valid 1200x630 PNG
//    (preserving portal-owned darkmatter/index.html via cloud-app-manifest.json).
// 3. ZERO site-owned HTML pages reference legacy mascot imagery (siltwick.webp, clack.jpg,
//    mascot-github-avatar.png, mascot.png, mascot.svg, decapod-crab) in og:image,
//    twitter:image, or JSON-LD image/logo, and ZERO og:image:alt / twitter:image:alt
//    mention "crab" or "mascot".
// 4. Dedicated frontier-lab cards are bound to their target routes with cache-busting
//    version ?v=20261229-lab, unreferenced ltaw/clack.jpg stays removed, and
//    clack/siltwick.webp stays on disk for products.html.
// 5. Negative controls reject mascot OG URLs, crab alt text, missing OG/Twitter tags,
//    missing cache-busting query parameters, and wrong PNG dimensions.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('og_social_brand_failed: ' + msg);
};

const SITE_ORIGIN = 'https://decapodlabs.ai';
const CACHE_BUST_VERSION = '20261229-lab';
const SHARED_CARD_SHA256 = '77be5fde439e8e60f460eae067711dba58b59a8374e8c3f5ce2928dccd8ef7a0';
const SHARED_CARD_VERSION = SHARED_CARD_SHA256.slice(0, 12);

// Redirect stubs and interactive iframe/replay helpers that intentionally omit full chrome.
const NON_CHROME_HTML_STUBS = new Set([
  'offerings.html',
  'proof.html',
  'research/engineering-attention.html',
  'research/rollback/replay.html',
  'whole-system/index.html',
  'writing/index.html',
]);

// Preserved custom cards that do not require the 20261229-lab cache-bust query parameter.
const PRESERVED_UNVERSIONED_CARDS = new Set([
  'gate/gate-social.png',
  'research/rollback/rollback-social-1200x630.png',
]);

const LEGACY_MASCOT_URL_RE =
  /(?:siltwick\.webp|clack\.jpg|mascot-github-avatar\.png|mascot\.(?:png|svg)|decapod-crab\.(?:png|webp))/i;
const LEGACY_MASCOT_ALT_RE = /\b(?:crab|crabs|mascot)\b/i;

function extractMeta(html: string, attr: 'property' | 'name', key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(`<meta\\s+${attr}="${escaped}"\\s+content="([^"]*)"`, 'i');
  const m1 = html.match(re1);
  if (m1) return m1[1];
  const re2 = new RegExp(`<meta\\s+content="([^"]*)"\\s+${attr}="${escaped}"`, 'i');
  const m2 = html.match(re2);
  return m2 ? m2[1] : null;
}

function extractJsonLdImageRefs(html: string): Array<{ field: string; value: string }> {
  const refs: Array<{ field: string; value: string }> = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if ((k === 'image' || k === 'logo') && typeof v === 'string') {
        refs.push({ field: k, value: v });
      } else {
        walk(v);
      }
    }
  };
  for (const match of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    walk(JSON.parse(match[1]));
  }
  return refs;
}

export function parsePngDimensions(bytes: Uint8Array): { valid: boolean; width: number; height: number; reason?: string } {
  if (bytes.length < 24) return { valid: false, width: 0, height: 0, reason: 'too_short' };
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return { valid: false, width: 0, height: 0, reason: 'not_png' };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ihdr =
    String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
  if (ihdr !== 'IHDR') return { valid: false, width: 0, height: 0, reason: 'missing_ihdr' };
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  return { valid: true, width, height };
}

export function auditPageSocialMetadata(
  relPath: string,
  html: string,
): { errors: string[]; localImagePaths: string[] } {
  const errors: string[] = [];
  const localImagePaths: string[] = [];

  const ogImage = extractMeta(html, 'property', 'og:image');
  const ogWidth = extractMeta(html, 'property', 'og:image:width');
  const ogHeight = extractMeta(html, 'property', 'og:image:height');
  const ogAlt = extractMeta(html, 'property', 'og:image:alt');
  const twCard = extractMeta(html, 'name', 'twitter:card');
  const twImage = extractMeta(html, 'name', 'twitter:image');
  const twAlt = extractMeta(html, 'name', 'twitter:image:alt');

  if (!ogImage) errors.push(`${relPath}: missing og:image`);
  if (ogWidth !== '1200' || ogHeight !== '630') {
    errors.push(`${relPath}: expected og:image dimensions 1200x630, got ${ogWidth}x${ogHeight}`);
  }
  if (!ogAlt || ogAlt.trim().length < 10) errors.push(`${relPath}: missing or too-short og:image:alt`);
  if (twCard !== 'summary_large_image') errors.push(`${relPath}: expected twitter:card="summary_large_image", got ${twCard}`);
  if (!twImage) errors.push(`${relPath}: missing twitter:image`);
  if (!twAlt || twAlt.trim().length < 10) errors.push(`${relPath}: missing or too-short twitter:image:alt`);

  if (ogImage && twImage && ogImage !== twImage) {
    errors.push(`${relPath}: og:image (${ogImage}) differs from twitter:image (${twImage})`);
  }

  for (const [label, url] of [['og:image', ogImage], ['twitter:image', twImage]] as const) {
    if (!url) continue;
    if (LEGACY_MASCOT_URL_RE.test(url)) {
      errors.push(`${relPath}: ${label} references legacy mascot artwork: ${url}`);
    }
    if (!url.startsWith(`${SITE_ORIGIN}/`)) {
      errors.push(`${relPath}: ${label} must resolve on ${SITE_ORIGIN}: ${url}`);
      continue;
    }
    const parsed = new URL(url);
    const diskPath = decodeURIComponent(parsed.pathname.slice(1));
    localImagePaths.push(diskPath);
    if (!diskPath.endsWith('.png')) {
      errors.push(`${relPath}: ${label} must be a PNG card, got ${diskPath}`);
    }
    if (!PRESERVED_UNVERSIONED_CARDS.has(diskPath)) {
      const expectedVersion = diskPath === 'assets/social-preview.png' ? SHARED_CARD_VERSION : CACHE_BUST_VERSION;
      if (parsed.searchParams.get('v') !== expectedVersion) {
        errors.push(`${relPath}: ${label} missing cache-busting ?v=${expectedVersion} (${url})`);
      }
    }
  }

  for (const [label, alt] of [['og:image:alt', ogAlt], ['twitter:image:alt', twAlt]] as const) {
    if (!alt) continue;
    if (LEGACY_MASCOT_ALT_RE.test(alt)) {
      errors.push(`${relPath}: ${label} mentions legacy crab/mascot: ${alt}`);
    }
    if (alt.includes('\u2014')) {
      errors.push(`${relPath}: ${label} contains forbidden U+2014 em-dash`);
    }
  }

  for (const { field, value } of extractJsonLdImageRefs(html)) {
    if (value.startsWith(`${SITE_ORIGIN}/assets/social-preview.png`) &&
      value !== `${SITE_ORIGIN}/assets/social-preview.png?v=${SHARED_CARD_VERSION}`) {
      errors.push(`${relPath}: stale JSON-LD ${field} for shared preview`);
    }
    if (LEGACY_MASCOT_URL_RE.test(value)) {
      errors.push(`${relPath}: JSON-LD ${field} references legacy mascot artwork: ${value}`);
    }
  }

  return { errors, localImagePaths };
}

Deno.test('Shared preview matches the reviewed ABAXI Studio card and rejects stale metadata', async () => {
  const renderer = await Deno.readTextFile('scripts/generate-social.py');
  assert(renderer.includes('footer_left="ABAXI Studio  ·  DECAPOD  ·  MEMORIA  ·  RESEARCH"'), 'wrong shared card footer');
  const bytes = await Deno.readFile('assets/social-preview.png');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const digest = Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
  assert(digest === SHARED_CARD_SHA256, 'review the rendered shared card and update its version');

  const decapod = await Deno.readTextFile('decapod.html');
  const staleJson = decapod.replace(`"image": "${SITE_ORIGIN}/assets/social-preview.png?v=${SHARED_CARD_VERSION}"`,
    `"image": "${SITE_ORIGIN}/assets/social-preview.png?v=${CACHE_BUST_VERSION}"`);
  assert(auditPageSocialMetadata('decapod.html', staleJson).errors.some((e) => e.includes('stale JSON-LD image')),
    'a stale shared preview in structured metadata must fail');

  for (const path of ['index.html', 'docs/index.html']) {
    const html = await Deno.readTextFile(path);
    for (const alt of [extractMeta(html, 'property', 'og:image:alt'), extractMeta(html, 'name', 'twitter:image:alt')]) {
      assert(alt?.includes('Decapod Labs') && alt.includes('ABAXI Studio'), `${path}: missing company or product in image alt`);
    }
    const stale = html.replaceAll(`social-preview.png?v=${SHARED_CARD_VERSION}`, `social-preview.png?v=${CACHE_BUST_VERSION}`);
    const { errors } = auditPageSocialMetadata(path, stale);
    for (const tag of ['og:image', 'twitter:image']) {
      assert(errors.some((e) => e.includes(`${tag} missing cache-busting ?v=${SHARED_CARD_VERSION}`)), `${path}: stale ${tag} accepted`);
    }
  }
});

Deno.test('All site-owned HTML pages ship complete, mascot-free 1200x630 frontier-lab OG and Twitter metadata', async () => {
  const cloudManifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json')) as {
    files: Record<string, string>;
  };
  const portalOwnedHtml = new Set(Object.keys(cloudManifest.files).filter((p) => p.endsWith('.html')));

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

  assert(siteHtmlFiles.length >= 85, `expected >= 85 site-owned non-stub HTML pages, found ${siteHtmlFiles.length}`);

  const allErrors: string[] = [];
  const referencedImages = new Set<string>();

  for (const rel of siteHtmlFiles.sort()) {
    const html = await Deno.readTextFile(rel);
    const { errors, localImagePaths } = auditPageSocialMetadata(rel, html);
    allErrors.push(...errors);
    for (const imgPath of localImagePaths) referencedImages.add(imgPath);
  }
  assert(allErrors.length === 0, `OG/social metadata violations:\n${allErrors.join('\n')}`);

  // Verify every referenced PNG exists on disk, has exact 1200x630 PNG dimensions, and is non-trivial.
  assert(referencedImages.size >= 12, `expected >= 12 distinct OG cards referenced across site, found ${referencedImages.size}`);
  for (const imgPath of [...referencedImages].sort()) {
    const bytes = await Deno.readFile(imgPath);
    assert(bytes.length > 12_000, `${imgPath} is unexpectedly small (${bytes.length} bytes)`);
    const dims = parsePngDimensions(bytes);
    assert(
      dims.valid && dims.width === 1200 && dims.height === 630,
      `${imgPath}: expected 1200x630 PNG, got ${JSON.stringify(dims)}`,
    );
  }

  // Verify dedicated route-to-card bindings and scripts/build-docs.ts parity.
  const routeExpectations: Array<[string, string]> = [
    ['index.html', `https://decapodlabs.ai/assets/social-preview.png?v=${SHARED_CARD_VERSION}`],
    ['research/index.html', `https://decapodlabs.ai/assets/covers/research-social.png?v=${CACHE_BUST_VERSION}`],
    ['clack/index.html', `https://decapodlabs.ai/assets/covers/clack-social.png?v=${CACHE_BUST_VERSION}`],
    ['marketplace/index.html', `https://decapodlabs.ai/assets/covers/marketplace-social.png?v=${CACHE_BUST_VERSION}`],
    ['marketplace/creator/index.html', `https://decapodlabs.ai/assets/covers/marketplace-social.png?v=${CACHE_BUST_VERSION}`],
    ['ltaw/index.html', `https://decapodlabs.ai/assets/covers/ltaw-social.png?v=${CACHE_BUST_VERSION}`],
    ['tbop.html', `https://decapodlabs.ai/assets/tbop-social.png?v=${CACHE_BUST_VERSION}`],
    ['tecr.html', `https://decapodlabs.ai/assets/tecr-social.png?v=${CACHE_BUST_VERSION}`],
    ['tiai.html', `https://decapodlabs.ai/assets/covers/tiai-social.png?v=${CACHE_BUST_VERSION}`],
    ['trwa.html', `https://decapodlabs.ai/assets/covers/trwa-social.png?v=${CACHE_BUST_VERSION}`],
    ['teea.html', `https://decapodlabs.ai/assets/covers/teea-social.png?v=${CACHE_BUST_VERSION}`],
    ['gate/index.html', 'https://decapodlabs.ai/gate/gate-social.png'],
    ['research/rollback/index.html', 'https://decapodlabs.ai/research/rollback/rollback-social-1200x630.png'],
    ['research/rollback/brand/index.html', 'https://decapodlabs.ai/research/rollback/rollback-social-1200x630.png'],
    ['research/cases/right-to-leave/index.html', `https://decapodlabs.ai/assets/social-preview.png?v=${SHARED_CARD_VERSION}`],
    ['docs/index.html', `https://decapodlabs.ai/assets/social-preview.png?v=${SHARED_CARD_VERSION}`],
  ];
  for (const [docPath, expectedImg] of routeExpectations) {
    const html = await Deno.readTextFile(docPath);
    assert(
      extractMeta(html, 'property', 'og:image') === expectedImg &&
        extractMeta(html, 'name', 'twitter:image') === expectedImg,
      `${docPath}: expected og:image and twitter:image to equal ${expectedImg}`,
    );
  }

  // Verify scripts/build-docs.ts emits matching versioned OG + Twitter tags.
  const buildDocsSrc = await Deno.readTextFile('scripts/build-docs.ts');
  for (const req of [
    `assets/social-preview.png?v=${SHARED_CARD_VERSION}`,
    'property="og:image:width" content="1200"',
    'property="og:image:height" content="630"',
    'property="og:image:alt"',
    'name="twitter:image"',
    'name="twitter:image:alt"',
  ]) {
    assert(buildDocsSrc.includes(req), `scripts/build-docs.ts missing ${req}`);
  }

  // Verify zero U+2014 em-dashes in social generation scripts.
  for (const scriptPath of ['scripts/generate-social.py', 'scripts/render-essay-bookplates.py']) {
    const src = await Deno.readTextFile(scriptPath);
    assert(!src.includes('\u2014'), `${scriptPath} must contain zero U+2014 em-dashes`);
  }

  // Unreferenced legacy chibi crab ltaw/clack.jpg stays removed; clack/siltwick.webp remains on disk for products.html.
  let ltawClackExists = true;
  try {
    await Deno.lstat('ltaw/clack.jpg');
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) ltawClackExists = false;
    else throw err;
  }
  assert(!ltawClackExists, 'unreferenced legacy mascot ltaw/clack.jpg must stay removed');
  const siltwickStat = await Deno.stat('clack/siltwick.webp');
  assert(siltwickStat.isFile && siltwickStat.size > 0, 'clack/siltwick.webp must remain on disk for products.html');

  // Compare the account portal against its published release.
  const dmHtml = await Deno.readTextFile('darkmatter/index.html');
  const release = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json')).asset_release;
  if (release === '20261231-abaxi-studio-portal-1' || release === '20270101-abaxi-studio-portal-2') {
    assert(dmHtml.includes('<link rel="canonical" href="https://abaxistudio.com/">') &&
      dmHtml.includes('<meta name="robots" content="noindex,nofollow">') &&
      !extractMeta(dmHtml, 'property', 'og:image') && !extractMeta(dmHtml, 'name', 'twitter:image'),
      'retired product entry must not compete with the new launch page or publish stale social artwork');
  } else {
    assert(release === '20261225-darkmatter-153-pricing-polish' &&
      dmHtml.includes('https://decapodlabs.ai/assets/darkmatter-v5.0.0-whole-system.webp'),
      'the legacy launch card must match its known portal release');
  }
});

Deno.test('Negative controls reject mascot OG URLs, crab alt text, missing social tags, missing cache-busting, and wrong PNG dimensions', () => {
  // 1. Legacy mascot OG URL + crab alt text + JSON-LD mascot
  const mascotHtml = `<!doctype html><html><head>
    <meta property="og:image" content="https://decapodlabs.ai/clack/siltwick.webp">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Illustration of a crab lifting one claw">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="https://decapodlabs.ai/clack/siltwick.webp">
    <meta name="twitter:image:alt" content="Legacy crab mascot preview">
    <script type="application/ld+json">{"@type":"SoftwareApplication","image":"https://decapodlabs.ai/ltaw/clack.jpg"}</script>
  </head></html>`;
  const mascotAudit = auditPageSocialMetadata('synthetic-mascot.html', mascotHtml);
  assert(
    mascotAudit.errors.some((e) => e.includes('legacy mascot artwork')) &&
      mascotAudit.errors.some((e) => e.includes('mentions legacy crab/mascot')) &&
      mascotAudit.errors.some((e) => e.includes('JSON-LD image references legacy mascot')),
    `negative control failed to catch mascot OG/alt/JSON-LD: ${JSON.stringify(mascotAudit.errors)}`,
  );

  // 2. Missing og:image, twitter:image, og:image:alt, twitter:card
  const missingHtml = '<!doctype html><html><head><title>Bare</title></head></html>';
  const missingAudit = auditPageSocialMetadata('synthetic-missing.html', missingHtml);
  assert(
    missingAudit.errors.length >= 5,
    `negative control must flag missing OG/Twitter tags: ${JSON.stringify(missingAudit.errors)}`,
  );

  // 3. Unversioned updated card must be rejected
  const unversionedHtml = `<!doctype html><html><head>
    <meta property="og:image" content="https://decapodlabs.ai/assets/social-preview.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Decapod Labs frontier intelligence lab card.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="https://decapodlabs.ai/assets/social-preview.png">
    <meta name="twitter:image:alt" content="Decapod Labs frontier intelligence lab card.">
  </head></html>`;
  const unversionedAudit = auditPageSocialMetadata('synthetic-unversioned.html', unversionedHtml);
  assert(
    unversionedAudit.errors.some((e) => e.includes(`missing cache-busting ?v=${SHARED_CARD_VERSION}`)),
    `negative control must reject missing cache-busting query string: ${JSON.stringify(unversionedAudit.errors)}`,
  );

  // 4. Wrong PNG dimensions (800x600) and non-PNG bytes
  const fakePng800x600 = new Uint8Array(24);
  fakePng800x600.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  fakePng800x600.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  const dv = new DataView(fakePng800x600.buffer);
  dv.setUint32(16, 800, false);
  dv.setUint32(20, 600, false);
  const badDims = parsePngDimensions(fakePng800x600);
  assert(badDims.valid && (badDims.width !== 1200 || badDims.height !== 630), 'negative control must report wrong 800x600 dimensions');

  const nonPng = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const badFmt = parsePngDimensions(nonPng);
  assert(!badFmt.valid && badFmt.reason === 'not_png', 'negative control must reject non-PNG WebP header');
});
