// Craftsman UI/UX estate-wide contrast, optical layout, and surface-unity regression suite.
// Locks fixes verified across 22 decapodlabs.ai routes at 1440x900 and 390x844 in headless Chrome.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('craftsman_ui_ux_failed: ' + msg);
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function wcagContrast(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

Deno.test('WCAG AA contrast holds for vermilion primary buttons, homepage film link, dark code/essay containers, and /decapod.html bylines', async () => {
  const [stylesCss, tecrCss, specsCss] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('tecr.css'),
    Deno.readTextFile('specs/specs.css'),
  ]);

  // Negative control: old #e54826 vermilion with #ffffff text fails WCAG AA 4.5:1
  assert(wcagContrast('#ffffff', '#e54826') < 4.5, 'negative control confirms #e54826 fails WCAG AA for normal button text');

  // Primary vermilion button fill meets WCAG AA >= 4.5:1 across styles.css, tecr.css, specs/specs.css
  const btnPrimaryBg = stylesCss.match(/\.btn-primary\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/)?.[1];
  const letterBtnBg = tecrCss.match(/\.letter-next\s+\.btn-dark\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/)?.[1];
  const specsBtnBg = specsCss.match(/\.specs-page\s+\.btn-primary\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/)?.[1];

  assert(btnPrimaryBg && wcagContrast('#ffffff', btnPrimaryBg) >= 4.5, `styles.css .btn-primary (${btnPrimaryBg}) must pass WCAG AA >= 4.5:1`);
  assert(letterBtnBg && wcagContrast('#ffffff', letterBtnBg) >= 4.5, `tecr.css .letter-next .btn-dark (${letterBtnBg}) must pass WCAG AA >= 4.5:1`);
  assert(specsBtnBg && wcagContrast('#ffffff', specsBtnBg) >= 4.5, `specs/specs.css .specs-page .btn-primary (${specsBtnBg}) must pass WCAG AA >= 4.5:1`);

  // Homepage light-surface #film link must never inherit light obsidian ink on white paper
  assert(
    stylesCss.includes('.film-section .hero-text-link') &&
      /\.film-section\s+\.hero-text-link\s*\{[^}]*color:\s*var\(--ink\)/.test(stylesCss),
    'styles.css must give .film-section .hero-text-link explicit dark ink on white background',
  );

  // Explicit dark background-color fallbacks prevent white-on-white or transparent gradient contrast regressions
  assert(
    /\.dl-copybar\s*\{[^}]*background-color:\s*#0b0e16/s.test(stylesCss) &&
      /\.dl-code-chrome\s*\{[^}]*background-color:\s*#0b0e15/s.test(stylesCss) &&
      /\.dl-copybar-btn\s*\{[^}]*background-color:\s*#171c28/s.test(stylesCss),
    'styles.css must set explicit dark background-color fallbacks on .dl-copybar, .dl-code-chrome, and .dl-copybar-btn',
  );
  assert(
    /\.letter-next\s*\{[^}]*background-color:\s*#090d16/s.test(tecrCss),
    'tecr.css .letter-next must declare explicit dark background-color fallback beneath linear-gradient',
  );

  // /decapod.html bylines and kickers must pass WCAG AA >= 4.5:1 on white paper
  const bylineColor = stylesCss.match(/\.research-essay-byline\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/)?.[1];
  const kickerColor = stylesCss.match(/\.writing-kicker\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/)?.[1];
  assert(bylineColor && wcagContrast(bylineColor, '#ffffff') >= 4.5, `.research-essay-byline (${bylineColor}) must pass WCAG AA on white`);
  assert(kickerColor && wcagContrast(kickerColor, '#ffffff') >= 4.5, `.writing-kicker (${kickerColor}) must pass WCAG AA on white`);
});

Deno.test('/assurance/ and /specs/ enforce full-contrast obsidian and button scoping without decorative 01-04 slop', async () => {
  const [stylesCss, specsCss, specsHtml] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('specs/specs.css'),
    Deno.readTextFile('specs/index.html'),
  ]);

  // /assurance/ obsidian rules override light-surface .arch-mode-cell, .arch-proposals, .boundary-col, and .capability-cell
  for (const selector of [
    '.assurance-page .arch-mode-cell',
    '.assurance-page .arch-mode-cell h3',
    '.assurance-page .arch-proposals',
    '.assurance-page .boundary-col ul',
    '.assurance-page .boundary-col li strong',
    '.assurance-page .capability-cell',
    '.assurance-page .capability-cell h3',
  ]) {
    assert(stylesCss.includes(selector), `styles.css missing /assurance/ obsidian contrast rule: ${selector}`);
  }

  // /specs/ button contrast: .specs-card a must exclude .btn and explicitly keep .btn-dark white on obsidian
  assert(
    specsCss.includes('.specs-card a:not(.btn)') &&
      !/\.specs-card\s+a\s*\{/.test(specsCss) &&
      /\.specs-card\s+a\.btn-dark\s*\{[^}]*color:\s*#ffffff/s.test(specsCss),
    'specs/specs.css must scope .specs-card a:not(.btn) and enforce white text on .specs-card a.btn-dark',
  );

  // Decorative 00-04 prefixes removed from specs/index.html rail and eyebrows
  for (const slop of ['00 · Hub', '01 · Extension SDK', '01 · SPECIFICATION SUITE', '02 · NON-NEGOTIABLE KERNEL INVARIANTS', '03 · SHIPPED RUNTIME', '04 · MACHINE-READABLE SCHEMAS']) {
    assert(!specsHtml.includes(slop), `specs/index.html must not contain decorative template numbering: ${slop}`);
  }
});

Deno.test('Optical layout rhythm, header obsidian unity, Talk-to-Us focus polish, and zero em-dashes hold across estate', async () => {
  const [stylesCss, mainJs, indexHtml, productsHtml, decapodHtml, enterpriseHtml, trustHtml, clackHtml] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('clack/index.html'),
  ]);

  // Deep obsidian header alpha >= 0.92 prevents muddy gray wash on white paper pages
  const navAlpha = Number(stylesCss.match(/\.nav\.nav-obsidian\s*\{[^}]*rgba\(\s*7\s*,\s*9\s*,\s*14\s*,\s*([0-9.]+)\s*\)/)?.[1] ?? '0');
  assert(navAlpha >= 0.92, `.nav.nav-obsidian alpha must be >= 0.92 to stay deep obsidian on light pages (found ${navAlpha})`);

  // Symmetric 3x2 6-card architectural grid on #components + 3+2 /research/ evidence ladder + level command baselines
  assert(
    /\.dm-components-grid\s*\{[^}]*grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\)/s.test(stylesCss) &&
      /\.dm-component-card\s*\{[^}]*grid-column:\s*span\s*2/s.test(stylesCss) &&
      !stylesCss.includes('.dm-component-card:nth-child(4)') &&
      /\.dm-component-cmd\s*\{[^}]*margin-top:\s*auto/s.test(stylesCss) &&
      stylesCss.includes('.dl-evidence-tier:nth-child(4)') &&
      stylesCss.includes('.closing-sublinks'),
    'styles.css must preserve symmetric 3x2 #components grid, level .dm-component-cmd baselines, 3+2 evidence ladder, and .closing-sublinks band',
  );

  // Talk-to-Us drawer focuses dialog container rather than close button to avoid jarring orange focus ring on click
  assert(
    stylesCss.includes('.dl-talk-drawer:focus') &&
      mainJs.includes('talkDrawer.focus({ preventScroll: true })') &&
      mainJs.includes('30-min ABAXI Studio walkthrough'),
    'Talk-to-Us drawer must focus dialog cleanly and carry direct ABAXI Studio walkthrough copy',
  );

  // Consistent For teams + Research nav links and unified footer tagline across primary pages
  for (const [doc, html] of [
    ['index.html', indexHtml],
    ['products.html', productsHtml],
    ['decapod.html', decapodHtml],
    ['enterprise/index.html', enterpriseHtml],
    ['trust/index.html', trustHtml],
    ['clack/index.html', clackHtml],
  ] as const) {
    assert(/href="\/enterprise\/"[^>]*>For teams<\/a>/.test(html), `${doc} top nav must include For teams`);
    assert(/href="\/research\/"[^>]*>Research<\/a>/.test(html), `${doc} top nav must include Research`);
    assert(
      html.includes('Decapod Labs · Spatial engineering, metacognition for coding agents, and Git-backed memory.'),
      `${doc} footer must use unified Decapod Labs tagline`,
    );
    assert(!html.includes('\u2014'), `${doc} must contain zero U+2014 em-dashes`);
  }

  // Products page avoids compliance-memo tile header and decapod.html leads with metacognition + built-in/standalone
  assert(!productsHtml.includes('SHARED REPOSITORY CUSTODY'), 'products.html must use SHARED TEAM REPOSITORIES instead of SHARED REPOSITORY CUSTODY');
  assert(
    decapodHtml.includes('Decapod is the metacognition kernel for coding agents. It works through the local host (with Memoria built in) and runs standalone'),
    'decapod.html hero must lead with metacognition and built-in/standalone packaging',
  );
});
