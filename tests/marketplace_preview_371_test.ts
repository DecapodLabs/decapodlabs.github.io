// Regression and negative-control suite for Marketplace honest availability and
// local zero-egress SKILL.md creator preview.

import {
  AVAILABILITY_METADATA,
  FORBIDDEN_PRIVATE_CATALOG_FIELDS,
  PUBLIC_INDEX_AVAILABILITY_STATES,
  containsForbiddenPrivateCatalogFields,
  describeListingActionability,
  filterEligibleCatalogListings,
  partitionVerifiedListings,
  readCatalog,
  readPublicIndex,
  resolveReleaseAvailability,
  transitionReleaseHoldState,
} from '../marketplace/catalog.mjs';
import {
  LOCAL_SAMPLE_FIXTURES,
  buildLocalSkillDraft,
  calculateMonthlyShareEstimate,
  inspectSkillDocument,
  parseLocalSkillDraft,
} from '../marketplace/skill-preview.mjs';
import {
  buildGithubStartUrl,
  describeListingDetailModel,
  filterListings,
  normalizeAuthoritativeSession,
  resolvePluginCardActionState,
} from '../marketplace/storefront.mjs';

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('marketplace_preview_371_failed: ' + msg);
};

async function sha384Sri(path: string): Promise<string> {
  const bytes = await Deno.readFile(path);
  const digest = await crypto.subtle.digest('SHA-384', bytes as BufferSource);
  const bin = Array.from(new Uint8Array(digest), b => String.fromCharCode(b)).join('');
  return 'sha384-' + btoa(bin);
}

const baseListing = {
  id: 'example-skill',
  publisher: 'example',
  github_owner_id: 42,
  name: 'Example Skill',
  summary: 'Offline reviewed fixture',
  version: '1.0.0',
  source: 'open',
  status: 'approved',
  availability: 'pending',
  task: 'Inspect sample evidence',
  decapod: '0.206.0',
  targets: ['linux-x86_64', 'darwin-aarch64'],
  permissions: 'Read supplied evidence only',
  data_use: 'Local only',
  support: 'https://example.com/support',
};

const packCatalog = (listings: unknown[]) =>
  JSON.stringify({ schema: 'decapod.marketplace.public.v1', listings });

Deno.test('Public catalog snapshot and machine-readable index distinguish informational cards from verified releases across all availability states', async () => {
  const [catalogRaw, indexRaw, marketHtml] = await Promise.all([
    Deno.readTextFile('marketplace/catalog.json'),
    Deno.readTextFile('marketplace/index.json'),
    Deno.readTextFile('marketplace/index.html'),
  ]);

  const listings = readCatalog(catalogRaw);
  const index = readPublicIndex(indexRaw);
  assert(listings.length === 0, 'published catalog.json must currently be empty');
  assert(index.catalog_state === 'empty' && index.verified_release_count === 0, 'index.json must report empty state with 0 verified releases');
  assert(index.informational_card_count === 7 && index.informational_modules.length === 7, 'index.json must describe all 7 informational Official modules');

  // All 6 availability states legible in machine-readable index and storefront markup.
  const indexStates = index.availability_states.map((entry: { state: string }) => entry.state);
  for (const state of PUBLIC_INDEX_AVAILABILITY_STATES) {
    assert(indexStates.includes(state), `index.json missing availability state: ${state}`);
    assert(Object.hasOwn(AVAILABILITY_METADATA, state), `catalog.mjs missing availability metadata: ${state}`);
    assert(marketHtml.includes(`<dt>${state}</dt>`), `marketplace/index.html missing availability legend term: ${state}`);
  }

  // Every informational module explicitly declares no verified downloadable release or enabled purchase/install.
  for (const mod of index.informational_modules) {
    assert(
      mod.card_kind === 'informational_preview' &&
        mod.verified_release_present === false &&
        mod.downloadable === false &&
        mod.purchase_enabled === false &&
        mod.install_enabled === false,
      `informational module ${mod.id} must never advertise downloadable/purchase/install authority`,
    );
  }

  // official.handoff is accurately described as summarizing supplied evidence and kept free outside paid grid.
  const handoff = index.informational_modules.find((m: { id: string }) => m.id === 'official.handoff');
  assert(handoff && handoff.pricing_tier === 'free' && handoff.outside_paid_grid === true, 'official.handoff must be free and outside the paid grid');
  assert(/summarizes supplied evidence/i.test(handoff.summary), 'official.handoff index summary must describe summarizing supplied evidence');
  assert(marketHtml.includes('Summarizes supplied evidence'), 'marketplace/index.html must describe official.handoff as summarizing supplied evidence');
  assert(marketHtml.includes('Free first-party release (outside paid grid)'), 'marketplace/index.html must mark official.handoff free outside paid grid');
  assert(marketHtml.includes('<noscript>'), 'marketplace/index.html must provide a clean no-JavaScript fallback');
});

Deno.test('Missing, pending, unavailable, incompatible, and withdrawn releases never enable purchase or install and free releases stay outside the paid grid', () => {
  // Missing/empty negative control.
  const emptyAct = describeListingActionability(null);
  assert(emptyAct.availability === 'empty' && emptyAct.can_install === false && emptyAct.can_purchase === false, 'empty state must block install and purchase');

  for (const state of ['pending', 'unavailable', 'incompatible', 'withdrawn'] as const) {
    const parsed = readCatalog(packCatalog([{ ...baseListing, availability: state }]))[0];
    const detail = describeListingDetailModel(parsed);
    assert(detail.availability === state, `detail model must preserve ${state}`);
    assert(detail.can_install === false && detail.can_purchase === false, `${state} listing must never enable install or purchase`);
    assert(detail.action_blocked_reason.length > 10, `${state} listing must explain blocked action`);
    const matches = filterListings([parsed], state);
    assert(matches.length === 1, `search must keep ${state} state legible and filterable`);
  }

  // Negative control: unknown availability state must be rejected fail-closed.
  let rejectedUnknown = false;
  try {
    readCatalog(packCatalog([{ ...baseListing, availability: 'beta-preview' }]));
  } catch (err) {
    if (err instanceof Error && err.message === 'invalid_public_catalog') rejectedUnknown = true;
  }
  assert(rejectedUnknown, 'unknown availability state must fail closed');

  // Verified free release (such as official.handoff) partitions cleanly outside paid grid.
  const freeRelease = readCatalog(packCatalog([{
    ...baseListing,
    id: 'official-handoff',
    publisher: 'decapodlabs',
    github_owner_id: 260842993,
    source: 'closed',
    availability: 'available',
    pricing_tier: 'free',
  }]))[0];
  const paidRelease = readCatalog(packCatalog([{
    ...baseListing,
    id: 'official-arch-review',
    publisher: 'decapodlabs',
    github_owner_id: 260842993,
    source: 'closed',
    availability: 'available',
    pricing_tier: 'paid',
  }]))[0];
  const withdrawnRelease = readCatalog(packCatalog([{
    ...baseListing,
    id: 'recalled-skill',
    availability: 'withdrawn',
    pricing_tier: 'paid',
  }]))[0];

  const partitioned = partitionVerifiedListings([freeRelease, paidRelease, withdrawnRelease]);
  assert(partitioned.verified_free.length === 1 && partitioned.verified_free[0].id === 'official-handoff', 'verified free release must partition outside paid grid');
  assert(partitioned.verified_paid.length === 1 && partitioned.verified_paid[0].id === 'official-arch-review', 'verified paid release stays in paid partition');
  assert(partitioned.non_installable.length === 1 && partitioned.non_installable[0].id === 'recalled-skill', 'withdrawn release stays non-installable');
});

Deno.test('Local SKILL.md creator preview preserves UTF-8, calculates 85/15 estimate-only shares, and round-trips deterministic CLI drafts', async () => {
  // Free UTF-8 fixture with multibyte international characters.
  const freeBytes = new TextEncoder().encode(LOCAL_SAMPLE_FIXTURES.free.source);
  const freeRes = await inspectSkillDocument({
    sourceText: LOCAL_SAMPLE_FIXTURES.free.source,
    sourceBytes: freeBytes,
    filename: 'SKILL.md',
    fileCount: 1,
    terms: LOCAL_SAMPLE_FIXTURES.free.terms,
  });
  assert(freeRes.valid, `free fixture should be valid, got errors: ${JSON.stringify(freeRes.errors)}`);
  assert(freeRes.source_utf8.includes('日本語') && freeRes.source_utf8.includes('Ελληνικά'), 'UTF-8 characters must be preserved verbatim');
  assert(freeRes.byte_length === freeBytes.byteLength && /^sha256:[a-f0-9]{64}$/.test(freeRes.content_sha256), 'exact UTF-8 byte length and SHA-256 digest required');
  assert(freeRes.commercial.model === 'free' && freeRes.commercial.monthly_price_cents === 0, 'free model should have 0 cents');
  assert(freeRes.published === false && freeRes.local_only === true && freeRes.grants_readiness === false, 'local preview never publishes or grants readiness');

  const freeDraft = await buildLocalSkillDraft(freeRes);
  const freeRoundTrip = await parseLocalSkillDraft(freeDraft.json);
  assert(freeRoundTrip.json === freeDraft.json, 'free local draft round-trip must be byte-identical');
  assert(freeRoundTrip.draft.extension_manifest_projection.schema_version === 'decapod.extension-manifest.v1', 'draft must project decapod.extension-manifest.v1 subset');
  assert(freeRoundTrip.draft.extension_manifest_projection.admission_status === 'local_draft_unadmitted', 'draft projection must stay explicitly unadmitted');

  // Paid monthly USD fixture ($13.75/mo -> 1375 cents, 15% = 206 cents, 85% est = 1169 cents).
  const paidRes = await inspectSkillDocument({
    sourceText: LOCAL_SAMPLE_FIXTURES.paid.source,
    filename: 'SKILL.md',
    fileCount: 1,
    terms: LOCAL_SAMPLE_FIXTURES.paid.terms,
  });
  assert(paidRes.valid, `paid fixture should be valid, got errors: ${JSON.stringify(paidRes.errors)}`);
  assert(paidRes.commercial.monthly_price_cents === 1375, 'monthly cents must be exact integer 1375');
  assert(paidRes.commercial.platform_commission_cents === 206, '15% platform commission on $13.75 must be 206 cents ($2.06)');
  assert(paidRes.commercial.estimated_publisher_share_cents === 1169, '85% estimated publisher share on $13.75 must be 1169 cents ($11.69)');
  assert(
    paidRes.commercial.is_estimate_only === true &&
      paidRes.commercial.not_accrued_earnings === true &&
      paidRes.commercial.not_payout === true &&
      /Not accrued earnings/i.test(paidRes.commercial.notice),
    'commercial share must be explicitly labeled estimate-only, not accrued earnings or payout',
  );

  const paidDraft = await buildLocalSkillDraft(paidRes);
  const paidRoundTrip = await parseLocalSkillDraft(paidDraft.json);
  assert(paidRoundTrip.json === paidDraft.json, 'paid local draft round-trip must be byte-identical');

  // Pricing validator negative controls.
  assert(calculateMonthlyShareEstimate('monthly_usd', '-5.00').error !== null, 'negative USD price rejected');
  assert(calculateMonthlyShareEstimate('monthly_usd', '0.50').error !== null, 'sub-$1 USD price rejected');
  assert(calculateMonthlyShareEstimate('monthly_usd', '13.755').error !== null, 'sub-cent USD price rejected');
});

Deno.test('Local SKILL.md creator preview rejects multi-file packages, scripts, local links, undeclared resources, invalid frontmatter, and tampered drafts', async () => {
  const validTerms = LOCAL_SAMPLE_FIXTURES.free.terms;

  // 1. Multi-file selection rejected with actionable correction.
  const multi = await inspectSkillDocument({
    sourceText: LOCAL_SAMPLE_FIXTURES.free.source,
    filename: 'SKILL.md',
    fileCount: 2,
    terms: validTerms,
  });
  assert(!multi.valid && multi.errors.some(e => e.code === 'MULTI_FILE_UNSUPPORTED' && e.correction.length > 10), 'multi-file selection must fail closed with correction');

  // 2. Archive / script filename rejected.
  const archive = await inspectSkillDocument({
    sourceText: LOCAL_SAMPLE_FIXTURES.free.source,
    filename: 'bundle.tar.gz',
    fileCount: 1,
    terms: validTerms,
  });
  assert(!archive.valid && archive.errors.some(e => e.code === 'UNSUPPORTED_FILE_TYPE'), 'archive file type must be rejected');

  // 3. Invalid UTF-8 bytes rejected.
  const badUtf8 = await inspectSkillDocument({
    sourceText: '',
    sourceBytes: new Uint8Array([0xff, 0xfe, 0x00, 0x80]),
    filename: 'SKILL.md',
    fileCount: 1,
    terms: validTerms,
  });
  assert(!badUtf8.valid && badUtf8.errors.some(e => e.code === 'INVALID_UTF8'), 'invalid UTF-8 bytes must be rejected');

  // 4. Executable scripts, active HTML, local links, undeclared remote resources, reserved namespace, invalid frontmatter.
  const invalidRes = await inspectSkillDocument({
    sourceText: LOCAL_SAMPLE_FIXTURES.invalid.source,
    filename: 'SKILL.md',
    fileCount: 1,
    terms: LOCAL_SAMPLE_FIXTURES.invalid.terms,
  });
  assert(!invalidRes.valid, 'invalid fixture must fail validation');
  const codes = new Set(invalidRes.errors.map(e => e.code));
  for (const expectedCode of [
    'UNSUPPORTED_FRONTMATTER_KEY',
    'INVALID_SKILL_NAME',
    'INVALID_SKILL_DESCRIPTION',
    'FORBIDDEN_CAPABILITY',
    'ACTIVE_HTML_OR_SCRIPT_FORBIDDEN',
    'EXECUTABLE_SCRIPT_BLOCK_FORBIDDEN',
    'LOCAL_DEPENDENCY_LINK_FORBIDDEN',
    'UNDECLARED_EMBEDDED_RESOURCE',
    'RESERVED_PUBLISHER_NAMESPACE',
    'INVALID_VERSION',
    'INVALID_SUPPORT_URL',
    'RIGHTS_CONFIRMATION_REQUIRED',
  ]) {
    assert(codes.has(expectedCode), `expected rejection code ${expectedCode}, got: ${[...codes].join(', ')}`);
  }
  for (const err of invalidRes.errors) {
    assert(typeof err.correction === 'string' && err.correction.length >= 12, `error ${err.code} must provide a specific actionable correction`);
  }

  // 5. Command-like prose stays inert text with explicit warning and never elevates readiness.
  const commandProse = LOCAL_SAMPLE_FIXTURES.free.source + '\n\nNote: Mentioning grants_readiness: true or sudo rm -rf stays inert plain text.';
  const inertRes = await inspectSkillDocument({
    sourceText: commandProse,
    filename: 'SKILL.md',
    fileCount: 1,
    terms: validTerms,
  });
  assert(inertRes.valid && inertRes.grants_readiness === false, 'plain-text command mention must stay inert with grants_readiness: false');
  assert(inertRes.warnings.some(w => w.code === 'INERT_UNTRUSTED_TEXT_SIGNAL'), 'inert command/readiness phrasing must surface an explicit untrusted-text warning');

  // 6. Tampered local draft JSON round-trip fails closed.
  const goodDraft = await buildLocalSkillDraft(inertRes);
  for (const [label, mutated] of [
    ['mutated_published_flag', goodDraft.json.replace('"published": false', '"published": true')],
    ['mutated_readiness_flag', goodDraft.json.replace('"grants_readiness": false', '"grants_readiness": true')],
    ['mutated_source_text', goodDraft.json.replace('Evidence Summary Note', 'Tampered Summary Note')],
  ] as const) {
    let rejected = false;
    try {
      await parseLocalSkillDraft(mutated);
    } catch {
      rejected = true;
    }
    assert(rejected, `tampered draft (${label}) must be rejected on round-trip`);
  }
});

Deno.test('Creator preview enforces zero-egress CSP, exact SHA-384 SRI hashes, zero unsafe sinks, Coming soon posture, and no-JS fallback', async () => {
  const [creatorHtml, creatorJs, skillPreviewJs, creatorCss, marketHtml, sitemap] = await Promise.all([
    Deno.readTextFile('marketplace/creator/index.html'),
    Deno.readTextFile('marketplace/creator/creator.mjs'),
    Deno.readTextFile('marketplace/skill-preview.mjs'),
    Deno.readTextFile('marketplace/creator/creator.css'),
    Deno.readTextFile('marketplace/index.html'),
    Deno.readTextFile('sitemap.xml'),
  ]);

  assert(
    creatorHtml.includes("default-src 'none'") &&
      creatorHtml.includes("connect-src 'none'") &&
      creatorHtml.includes("script-src 'self'") &&
      creatorHtml.includes("form-action 'none'") &&
      creatorHtml.includes("base-uri 'none'"),
    'marketplace/creator/index.html must enforce zero-egress CSP including connect-src none',
  );
  assert(creatorHtml.includes('<meta name="referrer" content="no-referrer">'), 'creator page must enforce no-referrer');
  assert(creatorHtml.includes('<noscript>') && creatorHtml.includes('JavaScript is off'), 'creator page must include accessible no-JS fallback');
  assert(creatorHtml.includes('Coming soon'), 'creator page must keep third-party publishing marked Coming soon');
  assert(sitemap.includes('https://decapodlabs.ai/marketplace/creator/'), 'sitemap.xml must index /marketplace/creator/');

  // Zero unsafe DOM sinks, zero network egress primitives, zero browser storage, zero em-dashes.
  for (const [label, src] of [
    ['marketplace/creator/creator.mjs', creatorJs],
    ['marketplace/skill-preview.mjs', skillPreviewJs],
  ] as const) {
    assert(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function)\b/.test(src), `${label} must not use unsafe DOM or eval sinks`);
    assert(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage)\b/.test(src), `${label} must contain zero outgoing network or storage calls`);
    assert(!src.includes('\u2014'), `${label} must contain zero em-dashes`);
  }
  assert(!creatorHtml.includes('\u2014') && !creatorCss.includes('\u2014'), 'creator HTML and CSS must contain zero em-dashes');

  // Exact SHA-384 SRI hashes verified on both /marketplace/ and /marketplace/creator/.
  const expectedSriFiles: [string, string, string][] = [
    ['marketplace/index.html', marketHtml, 'marketplace/storefront.css'],
    ['marketplace/index.html', marketHtml, 'marketplace/storefront.mjs'],
    ['marketplace/creator/index.html', creatorHtml, 'marketplace/creator/creator.css'],
    ['marketplace/creator/index.html', creatorHtml, 'marketplace/creator/creator.mjs'],
  ];
  for (const [doc, html, assetPath] of expectedSriFiles) {
    const actual = await sha384Sri(assetPath);
    assert(html.includes(`integrity="${actual}"`), `${doc} must pin exact SHA-384 SRI hash for ${assetPath} (${actual})`);
  }

  // Stale-export invalidation and async inspection race guards must stay wired on form edits.
  assert(
    creatorJs.includes('function invalidatePreview(') &&
      creatorJs.includes("ui.form.addEventListener('input'") &&
      creatorJs.includes("ui.form.addEventListener('change'") &&
      creatorJs.includes('revision !== state.revision'),
    'creator.mjs must invalidate exports on form input/change and discard stale async inspection revisions',
  );
});

Deno.test('Security-hold availability excludes held revisions, enforces zero automatic relisting, guards safe prior versions, and keeps private security fields out of static output', async () => {
  // 1. State machine: available -> held (unavailable) -> appeal_submitted (still held) -> return_to_review (pending), never auto-relist.
  const held = transitionReleaseHoldState('available', 'hold');
  assert(
    held.prior_state === 'available' &&
      held.state === 'held' &&
      held.public_state === 'unavailable' &&
      held.eligible_in_catalog === false &&
      held.can_install === false &&
      held.can_purchase === false &&
      held.auto_relist === false,
    'available -> held must immediately mark release unavailable with install/purchase disabled',
  );

  const appealed = transitionReleaseHoldState(held.state, 'appeal_submitted');
  assert(
    appealed.state === 'held' &&
      appealed.public_state === 'unavailable' &&
      appealed.eligible_in_catalog === false &&
      appealed.auto_relist === false,
    'submitting an appeal must never change public availability or relist a held revision',
  );

  const returned = transitionReleaseHoldState(appealed.state, 'return_to_review');
  assert(
    returned.prior_state === 'held' &&
      returned.state === 'pending' &&
      returned.public_state === 'pending' &&
      returned.eligible_in_catalog === false &&
      returned.can_install === false &&
      returned.can_purchase === false &&
      returned.auto_relist === false,
    'returning a held revision to review must move strictly to pending with zero automatic relisting',
  );

  for (const forbiddenEvent of ['auto_relist', 'relist_without_review'] as const) {
    let blocked = false;
    try {
      transitionReleaseHoldState('held', forbiddenEvent);
    } catch (err) {
      if (err instanceof Error && err.message === 'automatic_relist_forbidden') blocked = true;
    }
    assert(blocked, `forbidden event ${forbiddenEvent} must fail closed`);
  }

  const withdrawn = transitionReleaseHoldState('held', 'withdraw');
  assert(withdrawn.state === 'withdrawn' && withdrawn.public_state === 'withdrawn', 'withdraw from held must enter terminal withdrawn state');
  let withdrawnBlocked = false;
  try {
    transitionReleaseHoldState('withdrawn', 'return_to_review');
  } catch (err) {
    if (err instanceof Error && err.message === 'withdrawn_state_terminal') withdrawnBlocked = true;
  }
  assert(withdrawnBlocked, 'withdrawn state must remain terminal');

  // 2. Catalog filtering and stale-offer detail model under an active security hold.
  const freeRelease = readCatalog(packCatalog([{
    ...baseListing,
    id: 'official-handoff',
    version: '1.0.0',
    publisher: 'decapodlabs',
    github_owner_id: 260842993,
    source: 'closed',
    availability: 'available',
    pricing_tier: 'free',
  }]))[0];
  const heldPaidRelease = readCatalog(packCatalog([{
    ...baseListing,
    id: 'official-arch-review',
    version: '2.0.0',
    publisher: 'decapodlabs',
    github_owner_id: 260842993,
    source: 'closed',
    availability: 'available',
    pricing_tier: 'paid',
  }]))[0];

  const validDigest = 'sha256:' + 'b'.repeat(64);
  const authorityRecord = {
    state: 'held',
    safe_prior_versions: [
      { version: '1.9.0', eligible: true, release_digest: validDigest },
      // Negative controls: ineligible prior, same version, missing digest, or tainted with private fields must be excluded.
      { version: '1.8.0', eligible: false, release_digest: validDigest },
      { version: '2.0.0', eligible: true, release_digest: validDigest },
      { version: '1.7.0', eligible: true, release_digest: 'sha256:short' },
      { version: '1.6.0', eligible: true, release_digest: validDigest, security_findings: 'private' },
    ],
  };

  const filtered = filterEligibleCatalogListings([freeRelease, heldPaidRelease], {
    'official-arch-review@2.0.0': authorityRecord,
  });
  assert(filtered.eligible.length === 1 && filtered.eligible[0].id === 'official-handoff', 'held revision must leave eligible catalog immediately');
  assert(filtered.held_or_unavailable.length === 1 && filtered.held_or_unavailable[0].id === 'official-arch-review', 'held revision must appear in held_or_unavailable notices');
  const heldEntry = filtered.held_or_unavailable[0];
  assert(
    heldEntry.public_state === 'unavailable' &&
      heldEntry.can_install === false &&
      heldEntry.can_purchase === false &&
      /temporarily unavailable/i.test(heldEntry.stale_offer_notice || '') &&
      heldEntry.requires_explicit_version_choice === true &&
      heldEntry.safe_prior_versions.length === 1 &&
      heldEntry.safe_prior_versions[0].version === '1.9.0' &&
      heldEntry.safe_prior_versions[0].explicit_choice_required === true,
    'stale held offer must explain temporary unavailability and only preserve independently eligible safe prior versions with explicit choice',
  );

  // Detail model reflects the same hold resolution and never silently downgrades or enables install/checkout.
  const detailHeld = describeListingDetailModel(heldPaidRelease, authorityRecord);
  assert(
    detailHeld.availability === 'unavailable' &&
      detailHeld.eligible_in_catalog === false &&
      detailHeld.can_install === false &&
      detailHeld.can_purchase === false &&
      detailHeld.requires_explicit_version_choice === true &&
      /no silent downgrade/i.test(detailHeld.availability_summary),
    'detail model for held offer must report temporary unavailability and forbid silent downgrade',
  );

  // Pending-after-review remains excluded from eligible catalog until independently re-approved.
  const pendingResolution = resolveReleaseAvailability(heldPaidRelease, { state: 'pending' });
  assert(
    pendingResolution.eligible_in_catalog === false &&
      pendingResolution.public_state === 'pending' &&
      pendingResolution.can_install === false &&
      pendingResolution.can_purchase === false,
    'pending release after review return must remain excluded from eligible catalog',
  );

  // 3. Private findings, appeal threads, and owner controls must fail closed and stay absent from all static marketplace assets.
  for (const field of FORBIDDEN_PRIVATE_CATALOG_FIELDS) {
    assert(containsForbiddenPrivateCatalogFields({ [field]: 'redacted' }), `detector must catch forbidden private field ${field}`);
    let catalogRejected = false;
    try {
      readCatalog(packCatalog([{ ...baseListing, [field]: 'private' }]));
    } catch {
      catalogRejected = true;
    }
    assert(catalogRejected, `readCatalog must reject private field ${field}`);

    const rawIndex = JSON.parse(await Deno.readTextFile('marketplace/index.json'));
    rawIndex.informational_modules[0][field] = 'private';
    let indexRejected = false;
    try {
      readPublicIndex(JSON.stringify(rawIndex));
    } catch {
      indexRejected = true;
    }
    assert(indexRejected, `readPublicIndex must reject private field ${field}`);
  }

  for (const staticFile of [
    'marketplace/catalog.json',
    'marketplace/index.json',
    'marketplace/index.html',
    'marketplace/creator/index.html',
  ]) {
    const content = await Deno.readTextFile(staticFile);
    for (const field of FORBIDDEN_PRIVATE_CATALOG_FIELDS) {
      assert(!content.includes(field), `static file ${staticFile} must not expose private field ${field}`);
    }
  }
});

Deno.test('Storefront GitHub OAuth handoff, Buy now, Purchased, Pro 20% discount, and Held states obey strict fail-closed boundaries', async () => {
  const marketHtml = await Deno.readTextFile('marketplace/index.html');

  // CSP permits https://api.decapodlabs.ai on /marketplace/ while keeping zero unsafe-inline or foreign script origins.
  assert(
    marketHtml.includes("connect-src 'self' https://api.decapodlabs.ai") &&
      marketHtml.includes("form-action 'self' https://api.decapodlabs.ai") &&
      marketHtml.includes("script-src 'self'"),
    'marketplace/index.html must scope CSP strictly to self + https://api.decapodlabs.ai',
  );
  assert(marketHtml.includes('Sign in with GitHub') && marketHtml.includes('Buy now') && marketHtml.includes('Enable'), 'storefront must present Sign in with GitHub, Buy now, and Enable CTAs');

  // OAuth start URL encodes safe https://decapodlabs.ai/marketplace/?buy=<plugin_id> inside return_to on live /auth?provider=github, rejecting foreign redirect or unknown plugin IDs.
  const buyUrl = new URL(buildGithubStartUrl('official.arch-review', '/marketplace/'));
  assert(buyUrl.origin === 'https://api.decapodlabs.ai' && buyUrl.pathname === '/auth' && buyUrl.searchParams.get('provider') === 'github', 'OAuth start must target live api.decapodlabs.ai/auth?provider=github');
  assert(buyUrl.searchParams.get('return_to') === 'https://decapodlabs.ai/marketplace/?buy=official.arch-review', 'OAuth start must encode buy intent cleanly inside canonical return_to');

  const safeFallbackUrl = new URL(buildGithubStartUrl('evil.plugin', 'https://evil.example/steal'));
  assert(safeFallbackUrl.searchParams.get('return_to') === 'https://decapodlabs.ai/marketplace/' && !safeFallbackUrl.searchParams.has('buy'), 'OAuth builder must fail closed on foreign return_to and unknown plugin IDs');

  // Negative controls on normalizeAuthoritativeSession: invalid handles, non-active entitlements, and unsafe checkout URLs fail closed.
  assert(normalizeAuthoritativeSession(null) === null, 'null session must return null');
  assert(normalizeAuthoritativeSession({ github_login: '../bad<script>' }) === null, 'invalid GitHub handle must fail closed');

  const proSession = normalizeAuthoritativeSession({
    github_login: 'octobuilder',
    darkmatter_pro_active: true,
    purchased: [
      { id: 'official.arch-review', entitlement_status: 'active', release_state: 'available' },
      { id: 'official.shattered-box', entitlement_status: 'active', release_state: 'held' },
      { id: 'official.audit-vault', entitlement_status: 'revoked', release_state: 'available' },
    ],
    offers: {
      'official.memory-pack': {
        monthly_price_cents: 2500,
        pro_discounted_cents: 2000,
        release_state: 'available',
        checkout_url: 'https://checkout.stripe.com/c/pay/cs_live_example',
      },
      'official.fleet-ops': {
        monthly_price_cents: 2500,
        release_state: 'available',
        checkout_url: 'https://evil.example/phish',
      },
    },
  });
  if (!proSession) throw new Error('marketplace_preview_371_failed: valid Pro session must normalize cleanly');
  assert(proSession.github_login === 'octobuilder' && proSession.darkmatter_pro_active === true, 'valid Pro session must normalize cleanly');
  assert(proSession.owned_count === 2 && !Object.hasOwn(proSession.owned, 'official.audit-vault'), 'revoked entitlements must be excluded from owned set');
  assert(proSession.offers['official.fleet-ops'].checkout_url === null, 'foreign checkout URL must be rejected fail-closed');

  // Card states: signed-out non-eligible Inspect vs Free starter/Constitution vs Purchased (Install) vs Purchased-Held (disabled) vs dynamic 20% Pro quote.
  const signedOutPaid = resolvePluginCardActionState('official.arch-review', null, []);
  assert(signedOutPaid !== null && signedOutPaid.cta_label === 'Inspect' && signedOutPaid.can_purchase === false && signedOutPaid.sale_eligible === false, 'signed-out paid card without proven sale eligibility renders Inspect with no purchase link');

  const freeConstitution = resolvePluginCardActionState('official.constitution', null, []);
  assert(freeConstitution !== null && freeConstitution.cta_label === 'Enable' && freeConstitution.badge_text === 'Free' && freeConstitution.can_purchase === false, 'base Constitution is always Free / Enable and never sold');

  const freeStarter = resolvePluginCardActionState('official.handoff', null, []);
  assert(freeStarter !== null && freeStarter.cta_label === 'Enable' && freeStarter.badge_text === 'Free', 'official.handoff renders Free / Enable');

  const ownedActive = resolvePluginCardActionState('official.arch-review', proSession, []);
  assert(ownedActive !== null && ownedActive.badge_text === 'Purchased' && ownedActive.cta_label === 'Install' && ownedActive.can_purchase === false, 'owned plugin renders Purchased + Install and never offers duplicate purchase');

  const ownedHeld = resolvePluginCardActionState('official.shattered-box', proSession, []);
  assert(ownedHeld !== null && ownedHeld.badge_text === 'Purchased · Held' && ownedHeld.cta_disabled === true && ownedHeld.can_install === false && ownedHeld.can_purchase === false, 'held owned plugin disables install and purchase');

  // Dynamic Pro-discounted offer only activates live checkout when a verified available release is also present in catalog.
  const quotedPendingCatalog = resolvePluginCardActionState('official.memory-pack', proSession, []);
  assert(quotedPendingCatalog !== null && quotedPendingCatalog.price_label.includes('$20/mo') && quotedPendingCatalog.can_purchase === false, 'without verified release in catalog, live checkout stays gated');

  const verifiedMemoryListing = readCatalog(packCatalog([{
    ...baseListing,
    id: 'official-memory-pack',
    publisher: 'decapodlabs',
    github_owner_id: 260842993,
    source: 'closed',
    availability: 'available',
    pricing_tier: 'paid',
  }]))[0];
  const quotedLiveCatalog = resolvePluginCardActionState('official.memory-pack', proSession, [verifiedMemoryListing]);
  assert(quotedLiveCatalog !== null && quotedLiveCatalog.can_purchase === true && quotedLiveCatalog.checkout_url === 'https://checkout.stripe.com/c/pay/cs_live_example', 'with verified release + authoritative Stripe offer, checkout URL activates cleanly');
});
