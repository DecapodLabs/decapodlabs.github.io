// Local source qualification only: no network, account or payment authority.
import { readCatalog } from '../marketplace/catalog.mjs';
import { verifyLaunch } from './check-launch.ts';
const origin = 'https://site.invalid';
const publicOrigin = 'https://decapodlabs.ai';
const documents = new Map<string, string[]>();
function localTarget(reference: string, document: string): URL | null {
  const url = new URL(reference, new URL(document, origin + '/'));
  if (url.username || url.password || !['https:', 'mailto:'].includes(url.protocol)) throw Error('unsafe_document_reference');
  return url.origin === origin ? url : null;
}
function targetPath(url: URL): string {
  const raw = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  return raw.endsWith('/') ? raw + 'index.html' : raw;
}
function requireFragment(url: URL, ids: readonly string[]): void {
  if (url.hash && !ids.includes(decodeURIComponent(url.hash.slice(1)))) throw Error('missing_fragment_target');
}
// The same fragment can belong to a different document. Root-relative links
// resolve to index; fragment-only links resolve to the referring document.
const fixtureIds: Record<string, string[]> = {'index.html':['root'], 'pricing.html':['local']};
for (const [reference, shouldPass] of [['/#root',true], ['#local',true], ['/#local',false], ['pricing.html#root',false]] as const) {
  const url = localTarget(reference, 'pricing.html')!;
  let passed = true;
  try { requireFragment(url, fixtureIds[targetPath(url)]); }
  catch (error) { if (!(error instanceof Error) || error.message !== 'missing_fragment_target') throw error; passed = false; }
  if (passed !== shouldPass) throw Error('fragment_resolution_regression');
}
async function documentIds(path: string): Promise<string[]> {
  if (!documents.has(path)) {
    const html = await Deno.readTextFile(path);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
    if (new Set(ids).size !== ids.length) throw Error('duplicate_document_id');
    documents.set(path, ids);
  }
  return documents.get(path)!;
}
const checkedDocs = [
  'index.html',
  'products.html',
  'marketplace/index.html',
  'enterprise/index.html',
  'assurance/index.html',
  'contact/index.html',
  'decapod.html',
  'clack/index.html',
  'trust/index.html',
  'trwa.html',
  'tbop.html',
  'tecr.html',
  'teea.html',
  'offerings.html',
  'pricing/index.html',
  'pricing.html',
  'proof.html',
];
let localAssets = 0, anchors = 0, jsonLdBlocks = 0;
const canonicalTitles = new Set<string>();
const canonicalDescs = new Set<string>();
for (const document of checkedDocs) {
  const html = await Deno.readTextFile(document);
  await documentIds(document);
  const references = [...html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)].map(x => x[1]);
  for (const reference of references) {
    const url = localTarget(reference, document);
    if (!url) continue;
    const path = targetPath(url);
    const info = await Deno.stat(path);
    if (!info.isFile || info.size === 0) throw Error(`missing_or_empty_document_asset:${document}:${path}`);
    localAssets++;
    if (url.hash) {
      requireFragment(url, await documentIds(path));
      anchors++;
    }
  }
  if (!html.includes('lang="en"') || !/<meta\s+name="viewport"/i.test(html)) throw Error('missing_document_accessibility_baseline');
  for (const match of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    JSON.parse(match[1]);
    jsonLdBlocks++;
  }
  if (!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) {
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim();
    if (!title || !desc) throw Error(`missing_canonical_seo_metadata:${document}`);
    if (canonicalTitles.has(title)) throw Error(`duplicate_canonical_title:${document}`);
    if (canonicalDescs.has(desc)) throw Error(`duplicate_canonical_description:${document}`);
    canonicalTitles.add(title);
    canonicalDescs.add(desc);
  }
}

// Catalog links are derived locally. Check the whole published snapshot before any listing goes live.
for (const item of readCatalog(await Deno.readTextFile('marketplace/catalog.json'))) {
  const url = localTarget(item.path, 'marketplace/index.html');
  if (!url || url.pathname !== '/marketplace/plugins/' + item.id + '/') throw Error('invalid_plugin_route');
  const page = await Deno.readTextFile(targetPath(url));
  if (!page.includes(`<link rel="canonical" href="${publicOrigin}${item.path}">`)) throw Error('invalid_plugin_canonical');
}
const fixture = {
  id: 'test-plugin', publisher: 'example', github_owner_id: 1, name: 'Test', summary: 'Offline fixture',
  version: '1.0.0', source: 'open', status: 'approved', availability: 'pending',
  task: 'Inspect sample evidence', decapod: '1.0.0', targets: ['linux-x86_64'],
  permissions: 'Read a fixture', data_use: 'Local only', support: 'Publisher documentation',
};
const pack = (listings: unknown[]) => JSON.stringify({ schema: 'decapod.marketplace.public.v1', listings });
if (readCatalog(pack([])).length || readCatalog(pack([fixture]))[0].official) throw Error('invalid_catalog_baseline');
const official = { ...fixture, publisher: 'decapodlabs', github_owner_id: 260842993, source: 'closed' };
if (!readCatalog(pack([official]))[0].official) throw Error('invalid_official_publisher');
for (const listings of [
  [{ ...fixture, status: 'submitted' }], [{ ...fixture, targets: [] }], [{ ...fixture, task: '' }],
  [{ ...fixture, data_use: '<iframe>' }], [{ ...fixture, permissions: null }], [{ ...fixture, support: '' }],
  [{ ...fixture, targets: ['../invalid'] }], [{ ...fixture, decapod: null }], [fixture, fixture], [{ ...fixture, status: 'private' }], [{ ...fixture, id: '//offsite' }],
  [{ ...fixture, id: '../admin' }], [{ ...fixture, name: '<script>' }],
  [{ ...fixture, url: 'https://offsite.invalid' }], [{ ...fixture, official: true }],
  [{ ...official, github_owner_id: 1 }], [{ ...fixture, github_owner_id: 260842993 }],
  [{ ...official, source: 'open' }], [fixture, { ...fixture, id: 'another', availability: 'unknown' }],
]) {
  let rejected = false;
  try { readCatalog(pack(listings)); }
  catch (error) {
    if (!(error instanceof Error) || error.message !== 'invalid_public_catalog') throw error;
    rejected = true;
  }
  if (!rejected) throw Error('public_catalog_accepted_invalid_listing');
}

// Validate sitemap.xml and robots.txt canonical alignment offline.
const sitemap = await Deno.readTextFile('sitemap.xml');
const sitemapUrls = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod><\/url>/g)];
if (sitemapUrls.length < 10) throw Error('invalid_sitemap_inventory');
for (const [, loc] of sitemapUrls) {
  const parsed = new URL(loc);
  if (parsed.origin !== publicOrigin) throw Error(`sitemap_foreign_origin:${loc}`);
  if (parsed.pathname === '/decapod/') continue; // Published by upstream mdBook workflow.
  const rel = targetPath(parsed);
  const html = await Deno.readTextFile(rel);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) throw Error(`sitemap_contains_noindex:${rel}`);
  if (!html.includes(`<link rel="canonical" href="${loc}">`)) throw Error(`sitemap_canonical_mismatch:${rel}`);
}
const robots = await Deno.readTextFile('robots.txt');
if (!robots.includes('Sitemap: https://decapodlabs.ai/sitemap.xml') || !robots.includes('Disallow: /admin')) {
  throw Error('invalid_robots_policy');
}

// Authorized public pricing specification transition:
// Keep retired #cloud widget, public-pricing.json, stale $100/$1,104 figures, and #explore-change forbidden,
// while positively verifying authoritative Darkmatter Pro catalog pricing, hero single-sentence contract,
// and /assurance/ + /contact/ routes.
try {
  await Deno.stat('assets/public-pricing.json');
  throw Error('unexpected_public_pricing_asset');
} catch (err) {
  if (!(err instanceof Deno.errors.NotFound)) throw err;
}
for (const doc of ['index.html', 'products.html', 'llms.txt']) {
  const txt = await Deno.readTextFile(doc);
  if (/id="cloud"|href="\/?#cloud"|teamPriceEstimator|public-pricing\.json|\$100\/|\$1,104\//.test(txt)) {
    throw Error(`forbidden_public_pricing_leak:${doc}`);
  }
  if (/id="explore-change"|href="\/?#explore-change"|#explore-change|twelve-frames-walkthrough/.test(txt)) {
    throw Error(`forbidden_explore_change_reference:${doc}`);
  }
}
const homeHtml = await Deno.readTextFile('index.html');
const metacogMatches = homeHtml.match(/Decapod gives agents metacognitive autonomy\./g) || [];
if (metacogMatches.length !== 1) {
  throw Error(`hero_metacog_sentence_count_mismatch:${metacogMatches.length}`);
}
for (const req of ['id="pricing"', '$50/mo', '$552/yr', '$20/mo', '$220.80/yr', 'Observer / Operator', 'Contributor', 'Free Local', 'Free guided setup', 'Accountable Execution', 'Fleet Coherence', 'Know Your Software', 'href="/assurance/"', 'href="/contact/"']) {
  if (!homeHtml.includes(req)) {
    throw Error(`missing_commercial_uplift_contract:${req}`);
  }
}
const signalEv = JSON.parse(await Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json'));
if (signalEv.prove?.red?.commit !== '4b74e39282f05eab17871f33211137a158d3fefb' || signalEv.prove?.green?.commit !== 'cf8a1c575227deb1d4fb721e9695c63045bf66fa') {
  throw Error('invalid_signal_evidence_source');
}
const tfEv = JSON.parse(await Deno.readTextFile('assets/darkmatter-v5.0.0-evidence.json'));
if (tfEv.source?.before !== 'f5adaa9a2abd527ca399fedaeb2ff49d56305be1' || tfEv.source?.after !== 'b9e1bd0beefcb8c6a4eb310b8b9b375e95193136') {
  throw Error('invalid_twelve_frames_evidence_source');
}

// Marketplace-first header navigation & Official Decapod Plugins storefront regression checks.
function extractFirstPrimaryNavLink(html: string): { href: string; label: string; attrs: string } | null {
  const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0];
  if (!header) return null;
  const nav = header.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/i)?.[0];
  if (!nav) return null;
  const firstAnchor = nav.match(/<a\b([^>]*)>([\s\S]*?)<\/a>/i);
  if (!firstAnchor) return null;
  const attrs = firstAnchor[1];
  const href = attrs.match(/\bhref="([^"]+)"/i)?.[1] ?? '';
  const label = firstAnchor[2].replace(/<[^>]+>/g, '').trim();
  return { href, label, attrs };
}
// Negative control: a primary nav that does not start with /marketplace/ must fail the first-link check.
const badNavSample = extractFirstPrimaryNavLink('<header><nav><a href="/products.html">Products</a><a href="/marketplace/">Marketplace</a></nav></header>');
if (!badNavSample || badNavSample.href === '/marketplace/') throw Error('marketplace_nav_negative_control_failed');

const marketplaceNavDocs = [
  'index.html',
  'products.html',
  'decapod.html',
  'marketplace/index.html',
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
];
for (const doc of marketplaceNavDocs) {
  const html = await Deno.readTextFile(doc);
  const firstLink = extractFirstPrimaryNavLink(html);
  if (!firstLink || firstLink.href !== '/marketplace/' || firstLink.label !== 'Marketplace') {
    throw Error(`marketplace_not_first_nav_link:${doc}`);
  }
  if (doc === 'marketplace/index.html' && !/\baria-current="page"/i.test(firstLink.attrs)) {
    throw Error('marketplace_nav_missing_aria_current');
  }
}
const marketplaceHtml = await Deno.readTextFile('marketplace/index.html');
for (const req of [
  'Official Decapod Plugins',
  'official.constitution',
  'official.memory-pack',
  'official.arch-review',
  'official.fleet-ops',
  'official.qa-suite',
  'official.formal-verify',
  'official.audit-vault',
  'official.shattered-box',
  'official.all-access',
  'Official All-Access',
  'Buy any plugin standalone with a GitHub account.',
  '20% off',
  '$19/mo',
  '$29/mo',
  '$39/mo',
  '$49/mo',
  '$129/mo',
  '$199/mo',
  'purchase_contract=marketplace_plugin',
  'decapod marketplace sync',
  'decapod ext verify',
  '85%',
  '15%',
  'Coming soon',
  'id="publishers-coming-soon"',
  'id="buyer-flow"',
  'id="guarantees"',
  'id="release"',
  'grants_readiness: false',
  'decapod.plugin.rpc.v1',
  'capabilities',
  'observe_graph',
  'observe_delta',
  'health',
]) {
  if (!marketplaceHtml.includes(req)) {
    throw Error(`missing_marketplace_storefront_contract:${req}`);
  }
}
if (/\u2014|Requires Darkmatter Pro|data-plugin-id="official\.handoff"|Works with Free GitHub Account/i.test(marketplaceHtml)) {
  throw Error('forbidden_marketplace_copy_in_storefront');
}
if (!marketplaceHtml.includes("default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'")) {
  throw Error('missing_marketplace_strict_csp');
}
for (const doc of ['index.html', 'products.html', 'decapod.html']) {
  const html = await Deno.readTextFile(doc);
  if (!html.includes('id="marketplace"') || !html.includes('href="/marketplace/"') || !html.includes('href="/marketplace/#publishers-coming-soon"')) {
    throw Error(`missing_marketplace_prominence_section:${doc}`);
  }
}
const storefrontJs = await Deno.readTextFile('marketplace/storefront.mjs');
if (/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/.test(storefrontJs)) {
  throw Error('unsafe_dom_sink_in_marketplace_storefront');
}

// Compile the actual script without executing browser effects or requiring a
// synthetic DOM. This catches JavaScript syntax failures without a new bundler.
for (const script of ['main.js', 'pricing.js']) new Function(await Deno.readTextFile(script));
if (!localAssets || !anchors) throw Error('unexpected_document_shape');
await verifyLaunch();
console.log(JSON.stringify({scope:'static_source',documents:checkedDocs.length,marketplace_first_nav_docs:marketplaceNavDocs.length,local_assets:localAssets,fragment_links:anchors,json_ld_blocks:jsonLdBlocks,sitemap_urls:sitemapUrls.length,javascript_compiled:true,fragment_resolution_controls:4,hosted_purchase_verified:false}));
