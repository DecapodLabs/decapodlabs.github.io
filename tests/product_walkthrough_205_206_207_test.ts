// Regression checks for Issues #205 (Darkmatter-first homepage & product story),
// #206 (interactive no-account Signal + Twelve Frames walkthrough), and
// #207 (pre-auth team purchase clarity & public price-parity estimator).

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('product_walkthrough_205_206_207_failed: ' + msg);
};

async function loadWalkthroughHelpers() {
  const src = await Deno.readTextFile('main.js');
  const stubEl = () => ({
    hidden: false,
    textContent: '',
    value: '2',
    dataset: {} as Record<string, string>,
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {},
    removeAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    replaceChildren() {},
    focus() {},
  });
  const doc = {
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => stubEl(),
    body: { classList: { toggle() {} } },
    documentElement: { scrollHeight: 1000 },
  };
  const win = {
    location: { hash: '' },
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
  };
  const g: Record<string, unknown> = {};
  const fn = new Function('window', 'document', 'globalThis', 'addEventListener', 'requestAnimationFrame', 'innerHeight', 'scrollY', src);
  fn(win, doc, g, () => {}, () => {}, 800, 0);
  // deno-lint-ignore no-explicit-any
  return g.DecapodSiteWalkthrough as any;
}

Deno.test('#205 Homepage leads with post-agent change recovery and Products gives Darkmatter first billing', async () => {
  const [indexHtml, productsHtml, css] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('styles.css'),
  ]);

  // Opening first screen copy and actions (#205)
  for (const snippet of [
    'Your agent finished.<br><span class="hero-accent">What changed?</span>',
    'Open a shipped change in Darkmatter. See what else depends on that code. Where Decapod recorded the work, follow the decision and the checks back to the exact revision.',
    'href="#explore-change">Explore a change',
    'href="https://decapodlabs.ai/darkmatter/">Open Darkmatter',
    'Use Darkmatter to explore changes. Add Decapod Cloud when contributors need to share the project’s recorded decisions and checks.',
    'Desktop workspace:</strong> macOS 14+ (Apple silicon)',
    'cargo binstall decapod &amp;&amp; decapod init',
  ]) {
    assert(indexHtml.includes(snippet), `index.html missing #205 first-screen requirement: ${snippet}`);
  }

  // No autoplay audio on homepage media
  assert(!/<(?:video|audio)\b[^>]*\bautoplay\b/i.test(indexHtml), 'index.html must not autoplay video/audio');

  // Products page gives Darkmatter first billing while preserving Decapod and Clack
  const dmCardIdx = productsHtml.indexOf('id="darkmatter"');
  const decCardIdx = productsHtml.indexOf('id="decapod"');
  const clackCardIdx = productsHtml.indexOf('id="clack"');
  assert(dmCardIdx > 0 && decCardIdx > dmCardIdx && clackCardIdx > decCardIdx, 'products.html must order Darkmatter, Decapod, Clack');
  assert(productsHtml.includes('Use Darkmatter to explore changes. Add Decapod Cloud when contributors need to share the project’s recorded decisions and checks.'), 'products.html includes paid relationship sentence');
  assert(productsHtml.includes('Source-only exploration') && productsHtml.includes('Governed team evidence'), 'products.html distinguishes source-only vs governed evidence');

  // Responsive and reduced-motion rules
  assert(css.includes('@media (max-width: 820px)') && css.includes('.revision-compare-grid'), 'styles.css stacks comparison grid on narrow mobile');
  assert(css.includes('@media (prefers-reduced-motion: reduce)'), 'styles.css respects prefers-reduced-motion');
});

Deno.test('#206 Signal and Twelve Frames interactive walkthrough verifies published evidence, choices, reset, and fail-closed degradation', async () => {
  const [indexHtml, signalEvidence, tfEvidence, helpers] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json').then(JSON.parse),
    Deno.readTextFile('assets/darkmatter-v5.0.0-evidence.json').then(JSON.parse),
    loadWalkthroughHelpers(),
  ]);

  // Durable anchor and required provenance disclosures in HTML
  assert(indexHtml.includes('id="explore-change"') && indexHtml.includes('Both return 200. Which ships?'), 'durable #explore-change section and question present');
  assert(indexHtml.includes('Recorded Decapod Local test repository') && indexHtml.includes('Not a live multi-operator Cloud session'), 'Signal provenance disclosure present');
  assert(indexHtml.includes('4b74e39282f05eab17871f33211137a158d3fefb') && indexHtml.includes('cf8a1c575227deb1d4fb721e9695c63045bf66fa'), 'both Signal commit SHAs linked');
  assert(indexHtml.includes('0183b1e8cf1615a8785455470d60f2e045cebe6c') && indexHtml.includes('never transfers verification evidence'), 'merge commit separated from verified head');
  assert(indexHtml.includes('2557175728e5234e9b76537a6530059d92de184e4cc99e248729e39633cfa0bb') && indexHtml.includes('196 checks'), 'test SHA-256 and 196 checks bound');
  assert(indexHtml.includes('<noscript>') && indexHtml.includes('no-JavaScript summary'), 'no-JS fallback present for Signal');

  // Twelve Frames separation & timing facts
  assert(indexHtml.includes('id="twelve-frames-walkthrough"') && indexHtml.includes('180 to 192 at 60 fps'), 'Twelve Frames section present');
  assert(indexHtml.includes('200 ms') && indexHtml.includes('camera') && indexHtml.includes('note') && indexHtml.includes('studio'), 'Twelve Frames explains 200 ms shift and direct/transitive modules');
  assert(indexHtml.includes('unlinked governance') && indexHtml.includes('no Signal checks or generated decisions are attached'), 'Twelve Frames remains strictly separate from Signal');

  // Pure JS evidence validation passes on real assets
  assert(helpers.validateSignalEvidence(signalEvidence).ok === true, 'real Signal evidence validates');
  assert(helpers.validateTwelveFramesEvidence(tfEvidence).ok === true, 'real Twelve Frames evidence validates');

  // Both choices and reset produce specific, truthful explanations
  const wrongChoice = helpers.evaluateSignalChoice('4b74e392', true);
  assert(wrongChoice.kind === 'incorrect' && wrongChoice.text.includes('Cache-Control: no-store') && wrongChoice.text.includes('4b74e392'), 'choice 4b74e392 explains failure');
  const rightChoice = helpers.evaluateSignalChoice('cf8a1c57', true);
  assert(rightChoice.kind === 'correct' && rightChoice.text.includes('196') && rightChoice.text.includes('0183b1e8'), 'choice cf8a1c57 explains passing head distinct from merge commit');
  const resetChoice = helpers.evaluateSignalChoice(null, true);
  assert(resetChoice.kind === 'prompt', 'reset restores initial prompt');

  // Negative controls: missing or tampered evidence fails closed and never renders a passing result
  assert(helpers.validateSignalEvidence(null).ok === false, 'missing Signal evidence rejected');
  const tamperedSignal = structuredClone(signalEvidence);
  tamperedSignal.prove.green.checks = 999;
  assert(helpers.validateSignalEvidence(tamperedSignal).ok === false, 'tampered Signal check count rejected');
  const unavailableChoice = helpers.evaluateSignalChoice('cf8a1c57', false);
  assert(unavailableChoice.kind === 'unavailable' && !unavailableChoice.text.includes('Ship cf8a1c57'), 'unavailable evidence never renders passing answer');

  const tamperedTf = structuredClone(tfEvidence);
  tamperedTf.source.imports = [['camera', 'timing']];
  assert(helpers.validateTwelveFramesEvidence(tamperedTf).ok === false, 'tampered Twelve Frames edges rejected');
});

Deno.test('#207 Team purchase copy, public price parity, pre-auth estimator, invalid input, and unavailable price omission', async () => {
  const [indexHtml, pricing, helpers] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('assets/public-pricing.json').then(JSON.parse),
    loadWalkthroughHelpers(),
  ]);

  // Approved public list prices ($50/mo, $552/yr, 8% discount, 1 repo default, default-OFF overages)
  assert(helpers.validatePublicPricing(pricing) === true, 'public-pricing.json passes schema validation');
  assert(pricing.monthly_usd === 50 && pricing.annual_usd === 552 && pricing.annual_discount_pct === 8, 'approved public list prices match $50/mo and $552/yr');
  assert(pricing.included_capacity_per_seat.paid_overages_default === false, 'paid overages default OFF');

  // Copy, worked examples, account-free Local clarity, estimate-vs-quote distinction, single commercial CTA
  for (const required of [
    'Bring a teammate into',
    'Explore the code in Darkmatter. Decapod Cloud lets contributors share the engineering records for that repository. Each contributor needs a seat on the repository where they work. Agents and worktrees add no seats.',
    'The local kernel, the desktop install on Apple Silicon, and viewing Git history never require a paid seat or account.',
    '1 contributor on 1 repository',
    '<strong>$50/month</strong> or <strong>$552/year</strong>',
    '2 contributors on 1 repository',
    '<strong>$100/month</strong> or <strong>$1,104/year</strong>',
    'Estimate only:',
    'does not reserve seats',
    'href="https://decapodlabs.ai/darkmatter/">Set up a team in Darkmatter <span aria-hidden="true">→</span></a>',
  ]) {
    assert(indexHtml.includes(required), `index.html missing #207 requirement: ${required}`);
  }

  // Estimator calculations for monthly & annual
  const m1 = helpers.calculateTeamEstimate(pricing, '1', 'monthly');
  assert(m1.ok && m1.total === 50 && m1.text.includes('$50/month'), '1 contributor monthly = $50/month');
  const a1 = helpers.calculateTeamEstimate(pricing, '1', 'annual');
  assert(a1.ok && a1.total === 552 && a1.text.includes('$552/year'), '1 contributor annual = $552/year');
  const m2 = helpers.calculateTeamEstimate(pricing, '2', 'monthly');
  assert(m2.ok && m2.total === 100 && m2.text.includes('$100/month'), '2 contributors monthly = $100/month');
  const a2 = helpers.calculateTeamEstimate(pricing, '2', 'annual');
  assert(a2.ok && a2.total === 1104 && a2.text.includes('$1,104/year'), '2 contributors annual = $1,104/year');

  // Invalid inputs rejected cleanly
  for (const bad of ['0', '-2', '1.5', '', 'abc', '2e1']) {
    const res = helpers.calculateTeamEstimate(pricing, bad, 'monthly');
    assert(res.ok === false && res.unavailable === false && res.error.length > 0, `invalid contributor input rejected: ${bad}`);
  }

  // Missing or malformed authoritative price data omits estimate gracefully
  const unavail = helpers.calculateTeamEstimate(null, '2', 'monthly');
  assert(unavail.ok === false && unavail.unavailable === true && unavail.text === '', 'missing price data signals unavailable omission');
  const malformed = helpers.calculateTeamEstimate({ ...pricing, monthly_usd: -5 }, '2', 'monthly');
  assert(malformed.ok === false && malformed.unavailable === true, 'malformed price data signals unavailable omission');
});
