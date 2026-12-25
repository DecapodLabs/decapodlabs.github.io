// Regression & negative-control gate for founder-directed end-user copy surgery,
// built-in/standalone stack positioning (Darkmatter -> Decapod -> Memoria), and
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
    'DARKMATTER BY DECAPOD LABS',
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
    'INCLUDED WITH DARKMATTER PRO · FIRST SHARED REPO',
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
    'dm-provenance-bridge',
    'GATE cross-harness proof',
    'Evidence &amp; research',
    'Evidence & research',
  ];

  for (const forbidden of forbiddenHomepageStrings) {
    assert(
      !indexHtml.includes(forbidden),
      `index.html must not contain retired VC-pitch or boilerplate string: "${forbidden}"`,
    );
  }

  // Homepage #dmProvenanceExplain retains its pinned-revision caption without inline provenance bridge links or dead CSS
  const provenanceExplainMatch = indexHtml.match(/<div\s+class="dm-provenance-explain"\s+id="dmProvenanceExplain">([\s\S]*?)<\/div>/);
  assert(provenanceExplainMatch !== null, 'index.html must preserve #dmProvenanceExplain container');
  const provenanceExplainInner = provenanceExplainMatch![1];
  assert(
    provenanceExplainInner.includes('Explore the architecture behind this site.') &&
      provenanceExplainInner.includes('id="dmPinnedShaInline"') &&
      !/<a\b/i.test(provenanceExplainInner),
    '#dmProvenanceExplain must preserve the pinned revision caption and #dmPinnedShaInline with zero bridge links',
  );
  assert(
    !stylesCss.includes('.dm-provenance-bridge'),
    'styles.css must remove dead .dm-provenance-bridge selector rules',
  );

  assert(!/audiobook/i.test(indexHtml), 'index.html must not mention audiobook anywhere (body or JSON-LD)');

  // Products and Enterprise pages keep direct end-user copy without redundant brand/legalistic boilerplate
  for (const [doc, html] of [
    ['products.html', productsHtml],
    ['enterprise/index.html', enterpriseHtml],
  ] as const) {
    for (const bad of [
      'DARKMATTER BY DECAPOD LABS ·',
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

  // Talk-to-us drawer & /contact/ sell Darkmatter directly with zero 2027 security remediation or compliance-memo boilerplate
  assert(
    !mainJs.includes('2027 security remediation') &&
      mainJs.includes('Talk about Darkmatter') &&
      mainJs.includes('Darkmatter walkthrough & team rollout'),
    'main.js Talk-to-us drawer must sell Darkmatter directly without 2027 security remediation copy',
  );
  for (const bad of [
    '2027 security remediation',
    'bounded guided setup',
    'shared repository custody',
    'INCLUDED WITH DARKMATTER PRO · FIRST SHARED REPO',
    'no implied SLA',
    'unlimited consulting',
  ]) {
    assert(!contactHtml.includes(bad), `contact/index.html must not contain compliance-memo string: "${bad}"`);
  }
  assert(
    contactHtml.includes('Talk about Darkmatter') &&
      contactHtml.includes('Darkmatter walkthrough &amp; team rollout'),
    'contact/index.html must lead directly with Darkmatter walkthrough and team rollout',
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
    'Run everything free on your own machine across as many repositories as you want.',
    'Everything you need to navigate code spatially and run governed coding agents on your own machine. No account required.',
    'Shared repository state, multi-engineer agent coordination, and verifiable commit-bound proof across every machine on your team.',
    'Contributor ($50/mo or $552/yr):',
    'Observer / Operator ($20/mo or $220.80/yr):',
    'Free guided setup included:',
  ]) {
    assert(indexHtml.includes(required), `index.html #pricing missing required crisp copy: "${required}"`);
  }

  // Built-in + standalone stack story (Darkmatter includes Decapod & Memoria; Decapod includes Memoria; both also standalone)
  assert(
    indexHtml.includes('DECAPOD · BUILT INTO DARKMATTER &amp; STANDALONE') &&
      indexHtml.includes('MEMORIA · BUILT INTO DECAPOD &amp; STANDALONE') &&
      indexHtml.includes('BUILT INTO DECAPOD · ALSO STANDALONE') &&
      indexHtml.includes('The metacognition kernel for coding agents.'),
    'index.html must market Decapod as built into Darkmatter and standalone (leading with metacognition) and Memoria as built into Decapod and standalone',
  );

  assert(
    productsHtml.includes('BUILT INTO DARKMATTER &amp; STANDALONE') &&
      productsHtml.includes('BUILT INTO DECAPOD &amp; STANDALONE') &&
      productsHtml.includes('The metacognition kernel for coding agents'),
    'products.html must reflect built-in + standalone stack positioning and metacognition lead',
  );
});

Deno.test('Top-of-page #dmMonumentPlane displays Darkmatter alone without Know your software tagline', async () => {
  const [indexHtml, stylesCss] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
  ]);

  const monumentIdx = indexHtml.indexOf('id="dmMonumentPlane"');
  const heroInnerIdx = indexHtml.indexOf('class="wrap hero-inner dm-hero-inner"');
  assert(monumentIdx > 0 && heroInnerIdx > monumentIdx, 'index.html must contain #dmMonumentPlane before .dm-hero-inner');

  const monumentSlice = indexHtml.slice(monumentIdx, heroInnerIdx);
  assert(
    monumentSlice.includes('Darkmatter') &&
      !monumentSlice.includes('dm-monument-tagline') &&
      !monumentSlice.includes('Know your software.'),
    '#dmMonumentPlane must render Darkmatter alone with no dm-monument-tagline and no "Know your software."',
  );
  assert(!stylesCss.includes('.dm-monument-tagline'), 'styles.css must not retain retired .dm-monument-tagline rules');
  assert(
    indexHtml.includes('<title>Darkmatter by Decapod Labs | Know your software.</title>') &&
      indexHtml.includes('<h2>Know your software.<br><span>Govern your fleet.</span></h2>'),
    'index.html must keep "Know your software." intact in document metadata and the closing section',
  );
});
