// Local source qualification only: no network, account or payment authority.
import {
  describeListingActionability,
  filterEligibleCatalogListings,
  partitionVerifiedListings,
  readCatalog,
  readPublicIndex,
  transitionReleaseHoldState,
} from '../marketplace/catalog.mjs';
import { LOCAL_SAMPLE_FIXTURES, buildLocalSkillDraft, inspectSkillDocument, parseLocalSkillDraft } from '../marketplace/skill-preview.mjs';
import {
  describeOfferPurchaseGate,
  findServiceOffer,
  formatUsdCents,
  parseCheckoutReturnParams,
  readServicesCatalog,
} from '../services/catalog.mjs';
import { verifyLaunch } from './check-launch.ts';
import { checkDocsInputs } from '../tests/support/docs-export.ts';
import { checkPublicLinks } from '../tests/support/portable-links.ts';
import { checkMarketplaceAccess } from '../tests/support/marketplace-access.ts';
await checkDocsInputs();
const publicLinks = await checkPublicLinks();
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
  'marketplace/creator/index.html',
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
  'services/index.html',
  'services/ai-readiness-assessment/index.html',
  'services/software-integrity-audit/index.html',
  'services/engineering-organization-assessment/index.html',
  'services/governed-ai-adoption/index.html',
  'services/custom-intelligence-engineering/index.html',
  'services/security-governance-integration/index.html',
  'services/enterprise-ai-integration/index.html',
  'services/engineering-transformation/index.html',
  'services/fractional-cto/index.html',
  'services/embedded-ai-engineering/index.html',
  'services/managed-engineering-capability/index.html',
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
// while positively verifying authoritative ABAXI Studio Pro catalog pricing, hero single-sentence contract,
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
for (const surface of ['index.html', 'products.html', 'assurance/index.html', 'marketplace/index.html']) {
  const text = await Deno.readTextFile(surface);
  if (/\bDarkmatter\b|\bDARKMATTER\b|tap\/darkmatter\b|href="(?:https:\/\/decapodlabs\.ai)?\/darkmatter\//.test(text)) {
    throw Error(`retired_product_identity:${surface}`);
  }
  if (!text.includes('href="https://abaxistudio.com/"')) throw Error(`missing_studio_launch:${surface}`);
}
if (!homeHtml.includes('src="/assets/abaxi-studio-wordmark.svg"')) throw Error('missing_studio_wordmark');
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
  'marketplace/creator/index.html',
  'services/index.html',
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
function extractPrimaryNavLinks(html: string): Array<{ href: string; label: string; attrs: string }> {
  const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0];
  if (!header) return [];
  const nav = header.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/i)?.[0];
  if (!nav) return [];
  return [...nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map(m => ({
    attrs: m[1],
    href: m[1].match(/\bhref="([^"]+)"/i)?.[1] ?? '',
    label: m[2].replace(/<[^>]+>/g, '').trim(),
  }));
}
for (const doc of marketplaceNavDocs) {
  const html = await Deno.readTextFile(doc);
  const firstLink = extractFirstPrimaryNavLink(html);
  if (!firstLink || firstLink.href !== '/marketplace/' || firstLink.label !== 'Marketplace') {
    throw Error(`marketplace_not_first_nav_link:${doc}`);
  }
  if (doc === 'marketplace/index.html' && !/\baria-current="page"/i.test(firstLink.attrs)) {
    throw Error('marketplace_nav_missing_aria_current');
  }
  const navLinks = extractPrimaryNavLinks(html);
  const secondLink = navLinks[1];
  if (!secondLink || secondLink.href !== '/services/' || secondLink.label !== 'Services') {
    throw Error(`services_not_second_nav_link:${doc}`);
  }
  if (doc === 'services/index.html' && !/\baria-current="page"/i.test(secondLink.attrs)) {
    throw Error('services_nav_missing_aria_current');
  }
}
const marketplaceHtml = await Deno.readTextFile('marketplace/index.html');
checkMarketplaceAccess(homeHtml, marketplaceHtml);
for (const req of [
  'Official Decapod Plugins',
  'official.handoff',
  'official.constitution',
  'official.memory-pack',
  'official.arch-review',
  'official.fleet-ops',
  'official.audit-vault',
  'official.shattered-box',
  'Works with Free GitHub Account',
  'Requires ABAXI Studio Pro',
  'Official All-Access',
  '20% off',
  'decapod ext',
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
  'decapod ext verify',
]) {
  if (!marketplaceHtml.includes(req)) {
    throw Error(`missing_marketplace_storefront_contract:${req}`);
  }
}
if (/\u2014|\$10\/mo|\$19\b|\$49\b|\$149\b/i.test(marketplaceHtml)) {
  throw Error('forbidden_marketplace_copy_in_storefront');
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

// Marketplace honest availability, machine-readable public index, and local zero-egress SKILL.md creator preview checks.
async function sha384Sri(path: string): Promise<string> {
  const bytes = await Deno.readFile(path);
  const digest = await crypto.subtle.digest('SHA-384', bytes as BufferSource);
  const bin = Array.from(new Uint8Array(digest), b => String.fromCharCode(b)).join('');
  return 'sha384-' + btoa(bin);
}
async function verifyDocumentSri(docPath: string, html: string): Promise<number> {
  let verified = 0;
  for (const match of html.matchAll(/<(?:link|script)\b([^>]*\bintegrity="([^"]+)"[^>]*)>/gi)) {
    const attrs = match[1];
    const declared = match[2];
    const ref = attrs.match(/\b(?:href|src)="([^"]+)"/i)?.[1];
    if (!ref) throw Error(`sri_missing_reference:${docPath}`);
    const url = localTarget(ref, docPath);
    if (!url) throw Error(`sri_non_local_reference:${docPath}`);
    const actual = await sha384Sri(targetPath(url));
    if (actual !== declared) throw Error(`sri_digest_mismatch:${docPath}:${ref}`);
    verified++;
  }
  return verified;
}

const publicCatalogListings = readCatalog(await Deno.readTextFile('marketplace/catalog.json'));
const publicIndex = readPublicIndex(await Deno.readTextFile('marketplace/index.json'));
if (publicCatalogListings.length === 0 && publicIndex.catalog_state !== 'empty') {
  throw Error('marketplace_public_index_state_mismatch');
}
if (publicIndex.verified_release_count !== publicCatalogListings.filter((x: { availability: string }) => x.availability === 'available').length) {
  throw Error('marketplace_public_index_count_mismatch');
}
const handoffIndexEntry = publicIndex.informational_modules.find((m: { id: string }) => m.id === 'official.handoff');
if (!handoffIndexEntry || handoffIndexEntry.pricing_tier !== 'free' || handoffIndexEntry.outside_paid_grid !== true ||
    !/summariz\w+\s+supplied\s+evidence/i.test(handoffIndexEntry.summary)) {
  throw Error('marketplace_handoff_index_contract_mismatch');
}
for (const state of ['pending', 'unavailable', 'incompatible', 'withdrawn'] as const) {
  const parsed = readCatalog(pack([{ ...fixture, availability: state }]))[0];
  const act = describeListingActionability(parsed);
  if (act.can_install !== false || act.can_purchase !== false) {
    throw Error(`non_available_listing_enabled_action:${state}`);
  }
}
const freeVerifiedSample = readCatalog(pack([{ ...official, id: 'official-handoff', availability: 'available', pricing_tier: 'free' }]))[0];
const paidVerifiedSample = readCatalog(pack([{ ...official, id: 'official-constitution', availability: 'available', pricing_tier: 'paid' }]))[0];
const partitioned = partitionVerifiedListings([freeVerifiedSample, paidVerifiedSample]);
if (partitioned.verified_free.length !== 1 || partitioned.verified_free[0].id !== 'official-handoff' || partitioned.verified_paid.length !== 1) {
  throw Error('free_release_not_separated_outside_paid_grid');
}

// Security-hold availability semantics: held revisions leave the eligible catalog,
// stale offers explain temporary unavailability, safe prior versions require explicit
// choice, and returning from hold transitions to pending with zero automatic relisting.
const heldStep = transitionReleaseHoldState('available', 'hold');
const appealStep = transitionReleaseHoldState(heldStep.state, 'appeal_submitted');
const pendingStep = transitionReleaseHoldState(appealStep.state, 'return_to_review');
if (heldStep.state !== 'held' || heldStep.public_state !== 'unavailable' || heldStep.eligible_in_catalog !== false ||
    appealStep.state !== 'held' || pendingStep.state !== 'pending' || pendingStep.auto_relist !== false) {
  throw Error('security_hold_transition_contract_failed');
}
let autoRelistRejected = false;
try {
  transitionReleaseHoldState('held', 'auto_relist');
} catch {
  autoRelistRejected = true;
}
if (!autoRelistRejected) throw Error('security_hold_auto_relist_was_admitted');
const heldFilter = filterEligibleCatalogListings([freeVerifiedSample, paidVerifiedSample], {
  'official-constitution@1.0.0': {
    state: 'held',
    safe_prior_versions: [{
      version: '0.9.0',
      eligible: true,
      release_digest: 'sha256:' + 'a'.repeat(64),
    }],
  },
});
if (heldFilter.eligible.length !== 1 || heldFilter.held_or_unavailable.length !== 1 ||
    heldFilter.held_or_unavailable[0].public_state !== 'unavailable' ||
    heldFilter.held_or_unavailable[0].can_install !== false ||
    heldFilter.held_or_unavailable[0].can_purchase !== false ||
    heldFilter.held_or_unavailable[0].requires_explicit_version_choice !== true) {
  throw Error('security_hold_catalog_filter_failed');
}

for (const req of [
  'href="/marketplace/creator/"',
  'href="/marketplace/index.json"',
  'href="/marketplace/catalog.json"',
  'id="availabilityStates"',
  '<noscript>',
  'Informational preview · Release unavailable',
  'Summarizes supplied evidence',
  'outside paid grid',
]) {
  if (!marketplaceHtml.includes(req)) {
    throw Error(`missing_marketplace_honest_availability_contract:${req}`);
  }
}

const creatorHtml = await Deno.readTextFile('marketplace/creator/index.html');
const creatorJs = await Deno.readTextFile('marketplace/creator/creator.mjs');
const skillPreviewJs = await Deno.readTextFile('marketplace/skill-preview.mjs');
const creatorCss = await Deno.readTextFile('marketplace/creator/creator.css');
for (const [label, src] of [
  ['marketplace/creator/index.html', creatorHtml],
  ['marketplace/creator/creator.mjs', creatorJs],
  ['marketplace/skill-preview.mjs', skillPreviewJs],
  ['marketplace/creator/creator.css', creatorCss],
] as const) {
  if (src.includes('\u2014')) throw Error(`forbidden_em_dash:${label}`);
}
if (!creatorHtml.includes("connect-src 'none'") || !creatorHtml.includes("default-src 'none'") || !creatorHtml.includes("form-action 'none'")) {
  throw Error('creator_missing_zero_egress_csp');
}
if (!creatorHtml.includes('<noscript>') || !creatorHtml.includes('Coming soon') || !creatorHtml.includes('Estimate only')) {
  throw Error('creator_missing_required_disclosures');
}
if (/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/i.test(creatorHtml)) {
  throw Error('creator_inline_script_forbidden');
}
for (const [label, jsSrc] of [['marketplace/creator/creator.mjs', creatorJs], ['marketplace/skill-preview.mjs', skillPreviewJs]] as const) {
  if (/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function)\b/.test(jsSrc)) {
    throw Error(`unsafe_dom_or_eval_sink:${label}`);
  }
  if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage)\b/.test(jsSrc)) {
    throw Error(`forbidden_egress_or_storage_in_creator:${label}`);
  }
}
if (!creatorJs.includes('function invalidatePreview(') || !creatorJs.includes('revision !== state.revision')) {
  throw Error('creator_missing_stale_export_invalidation_guard');
}
const sriVerifiedCount = (await verifyDocumentSri('marketplace/index.html', marketplaceHtml)) +
  (await verifyDocumentSri('marketplace/creator/index.html', creatorHtml));
if (sriVerifiedCount < 4) throw Error('missing_marketplace_sri_hashes');

// Services storefront canonical catalog, SRI, DOM-sink, negative-control, and privacy boundary checks.
const servicesCatalogRaw = await Deno.readTextFile('services/catalog.json');
const servicesCatalog = readServicesCatalog(servicesCatalogRaw);
if (servicesCatalog.schema !== 'decapod.services.catalog.v1' ||
    servicesCatalog.catalog_version !== 'services_2026_12_29_v1' ||
    servicesCatalog.live_checkout_enabled !== false ||
    servicesCatalog.offers.length !== 11) {
  throw Error('invalid_services_catalog_baseline');
}
const expectedServicesPricing: ReadonlyArray<[string, string, number, string]> = [
  ['svc.ai-readiness-assessment', 'ai-readiness-assessment', 750000, '$7,500'],
  ['svc.software-integrity-audit', 'software-integrity-audit', 1500000, '$15,000'],
  ['svc.engineering-org-assessment', 'engineering-organization-assessment', 2500000, '$25,000'],
  ['svc.governed-ai-adoption', 'governed-ai-adoption', 3500000, '$35,000'],
  ['svc.custom-intelligence-engineering', 'custom-intelligence-engineering', 5000000, 'From $50,000'],
  ['svc.security-governance-integration', 'security-governance-integration', 7500000, 'From $75,000'],
  ['svc.enterprise-ai-integration', 'enterprise-ai-integration', 12500000, 'From $125,000'],
  ['svc.engineering-transformation', 'engineering-transformation', 25000000, 'From $250,000'],
  ['svc.fractional-cto', 'fractional-cto', 2000000, 'From $20,000/mo'],
  ['svc.embedded-ai-engineering', 'embedded-ai-engineering', 4000000, 'From $40,000/mo'],
  ['svc.managed-engineering-capability', 'managed-engineering-capability', 10000000, 'From $100,000/mo'],
];
let servicesSriCount = await verifyDocumentSri('services/index.html', await Deno.readTextFile('services/index.html'));
if (servicesSriCount < 2) throw Error('missing_services_index_sri');

const privateLeakRe = new RegExp(
  '\\b' + ['propo', 'dus'].join('') + '\\b|#(?:118[1-6]|98[1-3]|1079|1178)\\b',
  'i',
);
const servicesMjsFiles = ['services/catalog.mjs', 'services/storefront.mjs'] as const;
for (const mjsPath of servicesMjsFiles) {
  const src = await Deno.readTextFile(mjsPath);
  if (/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function)\b/.test(src)) {
    throw Error(`unsafe_dom_or_eval_sink:${mjsPath}`);
  }
  if (src.includes('\u2014') || privateLeakRe.test(src)) {
    throw Error(`services_hygiene_violation:${mjsPath}`);
  }
}
const servicesCss = await Deno.readTextFile('services/services.css');
if (servicesCss.includes('\u2014') || privateLeakRe.test(servicesCss)) {
  throw Error('services_hygiene_violation:services/services.css');
}
if (servicesCatalogRaw.includes('\u2014') || privateLeakRe.test(servicesCatalogRaw)) {
  throw Error('services_hygiene_violation:services/catalog.json');
}

for (let i = 0; i < expectedServicesPricing.length; i++) {
  const [expId, expSlug, expCents, expDisplay] = expectedServicesPricing[i];
  const offer = servicesCatalog.offers[i];
  if (!offer || offer.id !== expId || offer.slug !== expSlug ||
      offer.starting_price_cents !== expCents || offer.price_display !== expDisplay ||
      formatUsdCents(offer.starting_price_cents, offer.billing_model) !== expDisplay) {
    throw Error(`services_canonical_pricing_mismatch:${expId}`);
  }
  if (findServiceOffer(servicesCatalog, expSlug)?.id !== expId) {
    throw Error(`services_lookup_mismatch:${expSlug}`);
  }
  const gate = describeOfferPurchaseGate(offer, { available: false, live_checkout_enabled: false });
  if (gate.live_checkout_ready !== false) {
    throw Error(`services_offline_gate_must_stay_closed:${expId}`);
  }
  const pagePath = `services/${expSlug}/index.html`;
  const pageHtml = await Deno.readTextFile(pagePath);
  if (!pageHtml.includes(`<link rel="canonical" href="${publicOrigin}/services/${expSlug}/">`) ||
      !pageHtml.includes(expDisplay) ||
      !pageHtml.includes('class="nav-services" href="/services/" aria-current="page"')) {
    throw Error(`services_offer_page_contract_mismatch:${pagePath}`);
  }
  if (pageHtml.includes('\u2014') || privateLeakRe.test(pageHtml)) {
    throw Error(`services_hygiene_violation:${pagePath}`);
  }
  const pageSri = await verifyDocumentSri(pagePath, pageHtml);
  if (pageSri < 2) throw Error(`missing_services_offer_sri:${pagePath}`);
  servicesSriCount += pageSri;
}
if (servicesSriCount < 24) throw Error('insufficient_services_sri_hashes');

// Services negative controls: invalid catalog payloads and redirect settlement claims must fail closed.
const parsedCatalogObj = JSON.parse(servicesCatalogRaw);
for (const mutated of [
  { ...parsedCatalogObj, schema: 'decapod.services.invalid.v0' },
  { ...parsedCatalogObj, offers: parsedCatalogObj.offers.slice(0, 10) },
  { ...parsedCatalogObj, offers: parsedCatalogObj.offers.map((o: Record<string, unknown>, idx: number) => idx === 0 ? { ...o, starting_price_cents: -100 } : o) },
  { ...parsedCatalogObj, offers: parsedCatalogObj.offers.map((o: Record<string, unknown>, idx: number) => idx === 0 ? { ...o, name: '<script>x</script>' } : o) },
  { ...parsedCatalogObj, offers: parsedCatalogObj.offers.map((o: Record<string, unknown>, idx: number) => idx === 0 ? { ...o, margin_pct: 80 } : o) },
]) {
  let rejected = false;
  try {
    readServicesCatalog(JSON.stringify(mutated));
  } catch (err) {
    if (err instanceof Error && err.message === 'invalid_services_catalog') rejected = true;
  }
  if (!rejected) throw Error('services_catalog_accepted_invalid_payload');
}
const returnSuccess = parseCheckoutReturnParams('?checkout=success&quote=Q-2026-001&service=ai-readiness-assessment');
if (!returnSuccess.present || returnSuccess.state !== 'success' || returnSuccess.settlement_confirmed !== false || returnSuccess.should_scrub_url !== true) {
  throw Error('services_checkout_return_contract_failed');
}

// Exercise SKILL.md creator preview positive and negative controls offline.
const freeInspect = await inspectSkillDocument({
  sourceText: LOCAL_SAMPLE_FIXTURES.free.source,
  filename: LOCAL_SAMPLE_FIXTURES.free.filename,
  terms: LOCAL_SAMPLE_FIXTURES.free.terms,
});
if (!freeInspect.valid || freeInspect.commercial.monthly_price_cents !== 0) {
  throw Error('creator_free_fixture_failed');
}
const freeDraft = await buildLocalSkillDraft(freeInspect);
const freeRoundTrip = await parseLocalSkillDraft(freeDraft.json);
if (freeRoundTrip.json !== freeDraft.json || freeRoundTrip.draft.published !== false || freeRoundTrip.draft.grants_readiness !== false) {
  throw Error('creator_free_roundtrip_failed');
}
const paidInspect = await inspectSkillDocument({
  sourceText: LOCAL_SAMPLE_FIXTURES.paid.source,
  filename: LOCAL_SAMPLE_FIXTURES.paid.filename,
  terms: LOCAL_SAMPLE_FIXTURES.paid.terms,
});
if (!paidInspect.valid || paidInspect.commercial.monthly_price_cents !== 1375 ||
    paidInspect.commercial.platform_commission_cents !== 206 ||
    paidInspect.commercial.estimated_publisher_share_cents !== 1169 ||
    paidInspect.commercial.is_estimate_only !== true) {
  throw Error('creator_paid_fixture_estimate_failed');
}
const paidDraft = await buildLocalSkillDraft(paidInspect);
const paidRoundTrip = await parseLocalSkillDraft(paidDraft.json);
if (paidRoundTrip.json !== paidDraft.json) throw Error('creator_paid_roundtrip_failed');
const invalidInspect = await inspectSkillDocument({
  sourceText: LOCAL_SAMPLE_FIXTURES.invalid.source,
  filename: LOCAL_SAMPLE_FIXTURES.invalid.filename,
  terms: LOCAL_SAMPLE_FIXTURES.invalid.terms,
});
if (invalidInspect.valid || invalidInspect.errors.length < 5) {
  throw Error('creator_invalid_fixture_was_admitted');
}
let tamperedRejected = false;
try {
  await parseLocalSkillDraft(paidDraft.json.replace('1375', '100'));
} catch {
  tamperedRejected = true;
}
if (!tamperedRejected) throw Error('creator_tampered_draft_was_admitted');

// Compile the actual script without executing browser effects or requiring a
// synthetic DOM. This catches JavaScript syntax failures without a new bundler.
for (const script of ['main.js', 'pricing.js']) new Function(await Deno.readTextFile(script));
if (!localAssets || !anchors) throw Error('unexpected_document_shape');
await verifyLaunch();
console.log(JSON.stringify({scope:'static_source',publicLinks,documents:checkedDocs.length,marketplace_first_nav_docs:marketplaceNavDocs.length,services_offers:servicesCatalog.offers.length,local_assets:localAssets,fragment_links:anchors,json_ld_blocks:jsonLdBlocks,sitemap_urls:sitemapUrls.length,sri_verified:sriVerifiedCount + servicesSriCount,javascript_compiled:true,fragment_resolution_controls:4,hosted_purchase_verified:false}));
