// Regression & negative-control gate for founder-directed end-user copy surgery,
// built-in/standalone stack positioning (ABAXI Studio -> Decapod -> Memoria), and
// P0 footer stacking-context occlusion fix above .dm-field-backdrop.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('end_user_copy_and_footer_failed: ' + msg);
};

Deno.test('P0 footer stacking context paints above fixed .dm-field-backdrop without occlusion', async () => {
  const css = await Deno.readTextFile('styles.css');

  const backdropBlock = css.match(/\.dm-field-backdrop\s*\{([^}]*)\}/)?.[1] ?? '';
  const footerBlock = css.match(/(?:^|\n)\.footer\s*\{([^}]*)\}/)?.[1] ?? '';

  assert(backdropBlock.length > 0, 'styles.css must define .dm-field-backdrop');
  assert(footerBlock.length > 0, 'styles.css must define .footer');

  const backdropZ = Number(backdropBlock.match(/z-index\s*:\s*(-?\d+)/)?.[1] ?? '0');
  const footerPos = footerBlock.match(/position\s*:\s*([a-z-]+)/i)?.[1]?.toLowerCase() ?? '';
  const footerZRaw = footerBlock.match(/z-index\s*:\s*(-?\d+)/)?.[1];
  const footerZ = footerZRaw === undefined ? NaN : Number(footerZRaw);

  assert(
    footerPos === 'relative',
    `.footer must declare position: relative to establish stacking context above .dm-field-backdrop (found: "${footerPos}")`,
  );
  assert(
    Number.isFinite(footerZ) && footerZ >= 3 && footerZ > backdropZ,
    `.footer must declare z-index >= 3 strictly above .dm-field-backdrop z-index (${backdropZ}), found ${footerZRaw}`,
  );
});

Deno.test('Homepage removes VC pitch-deck eyebrows, compliance boilerplate, and audiobook dramatization slop', async () => {
  const [indexHtml, productsHtml, enterpriseHtml, contactHtml, mainJs, stylesCss] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('contact/index.html'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('styles.css'),
  ]);

  const forbiddenHomepageStrings = [
    'ABAXI Studio BY DECAPOD LABS',
    'dm-monument-attribution',
    'dm-monument-tagline',
    'ONE FLAGSHIP EXPERIENCE',
    'One company, one thesis',
    'DEMONSTRATE THE EXPERIENCE',
    'Working sample dramatization',
    'DECAPOD · GOVERNED AGENT EXECUTION · 60 SECONDS',
    'ENGINEERING DEPTH · HOW THE KERNEL GOVERNS WORK',
    'ONE KERNEL, TWO INTEGRATION FORMS',
    '01 · RECORDED TEST',
    '02 · INDEPENDENT CHECK',
    'ONE PRODUCT · TWO MODES',
    'INCLUDED WITH ABAXI Studio PRO · FIRST SHARED REPO',
    'INSTALL &amp; FIRST OUTCOME',
    'INDIVIDUAL COMPONENTS · INDEPENDENT OSS ACCESS',
    'VERIFIED PUBLIC EVIDENCE',
    'Authorized shared hosted repository custody',
    'authenticated DPoP device sessions',
    'Explicit enrollment only',
    'No repeated upsells',
    'Promotional prompts stop permanently',
    'bounded initial onboarding',
    'no unlimited consulting or implied SLA',
    'secondary entry, not a separate plan',
    'dm-browser-secondary-note',
    'guided-setup-callout',
    '3D dependency constellation, Matrix, Spacetime revision comparison',
    'STANDALONE OPEN-SOURCE KNOWLEDGE GRAPH',
  ];

  for (const forbidden of forbiddenHomepageStrings) {
    assert(
      !indexHtml.includes(forbidden),
      `index.html must not contain retired VC-pitch or boilerplate string: "${forbidden}"`,
    );
  }

  assert(!/audiobook/i.test(indexHtml), 'index.html must not mention audiobook anywhere (body or JSON-LD)');

  // Products and Enterprise pages keep direct end-user copy without redundant brand/legalistic boilerplate
  for (const [doc, html] of [
    ['products.html', productsHtml],
    ['enterprise/index.html', enterpriseHtml],
  ] as const) {
    for (const bad of [
      'ABAXI Studio BY DECAPOD LABS ·',
      'One company, one thesis',
      'Authorized shared hosted repository custody',
      'secondary entry, not a separate plan',
      'bounded initial onboarding',
      'no unlimited consulting or implied SLA',
      'no implied SLA',
      'BOUNDED ONBOARDING · OPT-IN',
    ]) {
      assert(!html.includes(bad), `${doc} must not contain retired pitch-deck/legalistic string: "${bad}"`);
    }
  }

  // Talk-to-us drawer & /contact/ sell ABAXI Studio directly with zero 2027 security remediation or compliance-memo boilerplate
  assert(
    !mainJs.includes('2027 security remediation') &&
      mainJs.includes('Talk about ABAXI Studio') &&
      mainJs.includes('ABAXI Studio walkthrough & team rollout'),
    'main.js Talk-to-us drawer must sell ABAXI Studio directly without 2027 security remediation copy',
  );
  for (const bad of [
    '2027 security remediation',
    'bounded guided setup',
    'shared repository custody',
    'INCLUDED WITH ABAXI Studio PRO · FIRST SHARED REPO',
    'no implied SLA',
    'unlimited consulting',
  ]) {
    assert(!contactHtml.includes(bad), `contact/index.html must not contain compliance-memo string: "${bad}"`);
  }
  assert(
    contactHtml.includes('Talk about ABAXI Studio') &&
      contactHtml.includes('ABAXI Studio walkthrough &amp; team rollout'),
    'contact/index.html must lead directly with ABAXI Studio walkthrough and team rollout',
  );

  // Zero U+2014 em-dashes across edited public surfaces
  for (const [doc, text] of [
    ['index.html', indexHtml],
    ['products.html', productsHtml],
    ['enterprise/index.html', enterpriseHtml],
    ['contact/index.html', contactHtml],
    ['main.js', mainJs],
    ['styles.css', stylesCss],
  ] as const) {
    assert(!text.includes('\u2014'), `${doc} must contain zero U+2014 em-dashes`);
  }
});

Deno.test('Homepage & Products clearly present spatial engineering invitation, crisp pricing cards, and built-in + standalone stack story', async () => {
  const [indexHtml, productsHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
  ]);

  // Spatial engineering invitation in #darkmatter-film
  assert(
    indexHtml.includes('Step out of flat file trees and into the living architecture of your software.'),
    'index.html #darkmatter-film must invite visitors into spatial engineering',
  );

  // Crisp Free Local & Pro pricing cards
  for (const required of [
    'Use ABAXI Studio and let your coding agents operate Decapod and Memoria free on your own machine across unlimited repositories.',
    'Give your agents local governance and project memory. No account required.',
    'Shared repository state, multi-engineer agent coordination, and verifiable commit-bound proof across every machine on your team.',
    'Contributor ($50/mo or $552/yr):',
    'Observer / Operator ($20/mo or $220.80/yr):',
    'Free guided setup included:',
  ]) {
    assert(indexHtml.includes(required), `index.html #pricing missing required crisp copy: "${required}"`);
  }

  // Built-in + standalone stack story (ABAXI Studio includes Decapod & Memoria; Decapod includes Memoria; both also standalone)
  assert(
    indexHtml.includes('DECAPOD · LOCAL HOST &amp; STANDALONE') &&
      indexHtml.includes('MEMORIA · BUILT INTO DECAPOD &amp; STANDALONE') &&
      indexHtml.includes('BUILT INTO DECAPOD · ALSO STANDALONE') &&
      indexHtml.includes('The metacognition kernel for coding agents.'),
    'index.html must market Decapod as available through the local host and standalone (leading with metacognition) and Memoria as built into Decapod and standalone',
  );

  assert(
    productsHtml.includes('LOCAL HOST &amp; STANDALONE') &&
      productsHtml.includes('BUILT INTO DECAPOD &amp; STANDALONE') &&
      productsHtml.includes('The metacognition kernel for coding agents'),
    'products.html must reflect built-in + standalone stack positioning and metacognition lead',
  );
});

Deno.test('Top-of-page #dmMonumentPlane displays ABAXI Studio alone without Know your software tagline', async () => {
  const [indexHtml, stylesCss] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
  ]);

  const monumentIdx = indexHtml.indexOf('id="dmMonumentPlane"');
  const heroInnerIdx = indexHtml.indexOf('class="wrap hero-inner dm-hero-inner"');
  assert(monumentIdx > 0 && heroInnerIdx > monumentIdx, 'index.html must contain #dmMonumentPlane before .dm-hero-inner');

  const monumentSlice = indexHtml.slice(monumentIdx, heroInnerIdx);
  assert(
    monumentSlice.includes('src="/assets/abaxi-studio-wordmark.svg" alt="ABAXI Studio"') &&
      !monumentSlice.includes('dm-monument-tagline') &&
      !monumentSlice.includes('Know your software.'),
    '#dmMonumentPlane must render ABAXI Studio alone with no dm-monument-tagline and no "Know your software."',
  );
  assert(!stylesCss.includes('.dm-monument-tagline'), 'styles.css must not retain retired .dm-monument-tagline rules');
  assert(
    indexHtml.includes('<title>ABAXI Studio | Build and explore with Decapod Labs</title>') &&
      indexHtml.includes('<h2>Know your software.<br><span>Govern your fleet.</span></h2>'),
    'index.html must keep "Know your software." intact in document metadata and the closing section',
  );
});

Deno.test('Homepage hero removes provenance strip, install footnote, shadow boxes, scroll copy, and drag selection while separating click cue and center-bottom pulsing scroll arrow', async () => {
  const [indexHtml, stylesCss, stageJs] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('darkmatter-stage.js'),
  ]);

  const heroSection = indexHtml.match(/<section\b[^>]*\bid="darkmatter-entry"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
  assert(heroSection.length > 0, 'index.html must contain #darkmatter-entry hero section');

  // 1. Removed provenance block, GATE/Evidence bridge, verbose copybar footnote/head, and scroll caption copy
  for (const forbidden of [
    'dmProvenanceBlock',
    'dm-provenance-block',
    'dm-provenance-strip',
    'dmProvenanceExplain',
    'dmProjectionState',
    'dmHudCounts',
    'dmHudDigest',
    'dmSourceRevLink',
    'dmCopyExportBtn',
    'Pinned export (verified)',
    'Pinned export (static fallback)',
    '53 modules · 38 edges · darkmatter/5.2.10',
    'sha256:1ed64caf5f5f3768',
    'Source @ c10d7f73',
    'Projection JSON',
    'Copy export cmd',
    'Explore the architecture behind this site.',
    'GATE cross-harness proof',
    'Evidence &amp; research',
    'dl-copybar-note',
    'data-dl-copy-note',
    'Free, unlimited local repositories and offline inspection',
    'Direct release archive:',
    'INSTALL ABAXI Studio · FREE LOCAL',
    'MACOS APPLE SILICON · v5.2.10',
    'Scroll down to release gravity',
  ]) {
    assert(
      !heroSection.includes(forbidden),
      `index.html #darkmatter-entry must not contain removed clutter string: "${forbidden}"`,
    );
  }
  assert(
    !indexHtml.includes('Scroll down to release gravity'),
    'index.html must not contain visible "Scroll down to release gravity" copy anywhere',
  );

  // 2. Separated whisper click hint (#dmInspectHint) and standalone center-bottom arrow-only #dmScrollCue
  const heroInnerEnd = heroSection.indexOf('<a class="dm-scroll-cue" id="dmScrollCue"');
  const inspectHintPos = heroSection.indexOf('id="dmInspectHint"');
  assert(
    inspectHintPos > 0 && heroInnerEnd > inspectHintPos,
    '#dmInspectHint must live inside .dm-hero-inner ahead of standalone #dmScrollCue',
  );
  const scrollCueHtml = heroSection.match(/<a\b[^>]*\bid="dmScrollCue"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? '';
  assert(
    scrollCueHtml.includes('aria-label="Scroll down"') &&
      scrollCueHtml.includes('<span class="dm-scroll-arrow" aria-hidden="true">↓</span>'),
    '#dmScrollCue must be an accessible standalone arrow-only scroll cue',
  );
  const scrollCueVisibleText = scrollCueHtml.replace(/<[^>]+>/g, '').trim();
  assert(
    scrollCueVisibleText === '↓',
    `#dmScrollCue must render only the arrow glyph with zero visible label words (found: "${scrollCueVisibleText}")`,
  );

  // 3. Transparent hero planes (zero ::before shadow boxes) and disabled hero text selection
  assert(
    !stylesCss.includes('.dm-monument-plane::before') && !stylesCss.includes('.dm-hero-inner::before'),
    'styles.css must not define ::before shadow/veil boxes on .dm-monument-plane or .dm-hero-inner',
  );
  const monumentRule = stylesCss.match(/\.dm-monument-plane\s*\{([^}]*)\}/)?.[1] ?? '';
  const heroInnerRule = stylesCss.match(/\.dm-hero-inner\s*\{([^}]*)\}/)?.[1] ?? '';
  const entryRule = stylesCss.match(/#darkmatter-entry\.hero-stage\s*\{([^}]*)\}/)?.[1] ?? '';
  const monumentWordRule = stylesCss.match(/\.dm-monument-word\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(
    monumentRule.includes('background: transparent') && monumentRule.includes('box-shadow: none'),
    '.dm-monument-plane must stay 100% transparent with no box-shadow',
  );
  assert(
    heroInnerRule.includes('background: transparent') && heroInnerRule.includes('box-shadow: none'),
    '.dm-hero-inner must stay 100% transparent with no box-shadow',
  );
  assert(
    entryRule.includes('user-select: none') &&
      entryRule.includes('-webkit-user-select: none') &&
      stylesCss.includes('#darkmatter-entry ::selection') &&
      !monumentWordRule.includes('user-select: text'),
    '#darkmatter-entry must disable text selection so dragging the 3D universe never highlights text',
  );

  // 4. Standalone center-bottom pulsing + bouncing scroll arrow with reduced-motion static fallback
  const scrollCueRule = stylesCss.match(/(?:^|\n)\.dm-scroll-cue\s*\{([^}]*)\}/)?.[1] ?? '';
  const scrollArrowRule = stylesCss.match(/(?:^|\n)\.dm-scroll-arrow\s*\{([^}]*)\}/)?.[1] ?? '';
  assert(
    scrollCueRule.includes('position: absolute') &&
      scrollCueRule.includes('left: 50%') &&
      scrollCueRule.includes('transform: translateX(-50%)'),
    '.dm-scroll-cue must be anchored at exact horizontal center-bottom of the hero stage',
  );
  assert(
    scrollArrowRule.includes('dmScrollPulseBounce') &&
      stylesCss.includes('@keyframes dmScrollPulseBounce') &&
      stylesCss.includes('scale(0.94)') &&
      stylesCss.includes('scale(1.12)') &&
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.dm-scroll-arrow\s*\{[^}]*animation:\s*none\s*!important/m.test(stylesCss),
    '.dm-scroll-arrow must combine vertical bounce with grow/shrink pulse and honor prefers-reduced-motion',
  );

  // 5. Zero U+2014 em-dashes in darkmatter-stage.js as well
  assert(!stageJs.includes('\u2014'), 'darkmatter-stage.js must contain zero U+2014 em-dashes');
});

Deno.test('Governance Across Transient Execution essay stands on its own without GATE: title prefix', async () => {
  const [gateHtml, decapodHtml, researchHtml, llmsTxt] = await Promise.all([
    Deno.readTextFile('gate/index.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('llms.txt'),
  ]);

  for (const [doc, text] of [
    ['gate/index.html', gateHtml],
    ['decapod.html', decapodHtml],
    ['research/index.html', researchHtml],
    ['llms.txt', llmsTxt],
  ] as const) {
    assert(
      !text.includes('GATE: Governance Across Transient Execution'),
      `${doc} must not prefix the essay title with "GATE: "`,
    );
    assert(
      text.includes('Governance Across Transient Execution'),
      `${doc} must retain "Governance Across Transient Execution"`,
    );
  }
  assert(
    gateHtml.includes('<h1 id="letter-title">Governance Across Transient Execution</h1>') &&
      gateHtml.includes('<title>Governance Across Transient Execution | Decapod Labs</title>'),
    'gate/index.html must present "Governance Across Transient Execution" cleanly in h1 and title',
  );
});
