// Regression checks for Issues #205 (homepage navigation, local install & product story),
// #206 (retained Signal + Twelve Frames evidence & pure walkthrough verifiers), and
// #207 (retired public pricing asset guard & synthetic-only pricing fallback estimator),
// reconciled with the Obsidian & Gallery Paper redesign in Issue #246:
//
// Retired design choices (intentionally removed in facb1a0 and guarded by scripts/check-site.ts):
// - Legacy hero headline/subtitle markup and inline `#explore-change` / `#twelve-frames-walkthrough`
//   interactive widgets on index.html.
// - Removed `assets/public-pricing.json`, `#cloud` pricing section, `#teamPriceEstimator` DOM widget,
//   and embedded public dollar list prices on marketing pages.
//
// Retained promises & current destinations:
// - Canonical navigation & Darkmatter links, 4 local install methods with main.js switcher behavior,
//   free-local vs paid-team-sharing separation on index.html and products.html, Darkmatter-first
//   product ordering, recorded Pi repair seeded/unmerged disclosure linking `/decapod.html#proof`,
//   no autoplay media, responsive + reduced-motion CSS, retained evidence JSON files and
//   `DecapodSiteWalkthrough` helpers with positive/missing/tampered negative controls, and
//   pure in-memory synthetic testing of pricing validation/estimation fallback.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('product_walkthrough_205_206_207_failed: ' + msg);
};

function assertThrows(fn: () => void, expectedSubstring: string, label: string) {
  let threw = false;
  let message = '';
  try {
    fn();
  } catch (err) {
    threw = true;
    message = err instanceof Error ? err.message : String(err);
  }
  assert(threw, `${label}: expected failure but verifier passed`);
  assert(
    message.includes(expectedSubstring),
    `${label}: expected error containing "${expectedSubstring}", got "${message}"`,
  );
}

interface StubElement {
  id: string;
  hidden: boolean;
  textContent: string;
  href: string;
  value: string;
  dataset: Record<string, string>;
  attributes: Record<string, string>;
  classes: Set<string>;
  listeners: Record<string, Array<(...args: unknown[]) => unknown>>;
  classList: {
    toggle: (cls: string, force?: boolean) => boolean;
    add: (cls: string) => void;
    remove: (cls: string) => void;
    contains: (cls: string) => boolean;
  };
  setAttribute: (name: string, val: string) => void;
  removeAttribute: (name: string) => void;
  getAttribute: (name: string) => string | null;
  addEventListener: (ev: string, fn: (...args: unknown[]) => unknown) => void;
  dispatch: (ev: string) => Promise<void>;
  querySelector: () => null;
  querySelectorAll: () => [];
  replaceChildren: () => void;
  focus: () => void;
}

function createStubElement(id = '', initialText = ''): StubElement {
  const classes = new Set<string>();
  const attributes: Record<string, string> = {};
  const listeners: Record<string, Array<(...args: unknown[]) => unknown>> = {};
  return {
    id,
    hidden: false,
    textContent: initialText,
    href: '',
    value: '2',
    dataset: {},
    attributes,
    classes,
    listeners,
    classList: {
      toggle(cls: string, force?: boolean) {
        const next = force === undefined ? !classes.has(cls) : Boolean(force);
        if (next) classes.add(cls);
        else classes.delete(cls);
        return next;
      },
      add(cls: string) {
        classes.add(cls);
      },
      remove(cls: string) {
        classes.delete(cls);
      },
      contains(cls: string) {
        return classes.has(cls);
      },
    },
    setAttribute(name: string, val: string) {
      attributes[name] = String(val);
    },
    removeAttribute(name: string) {
      delete attributes[name];
    },
    getAttribute(name: string) {
      return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null;
    },
    addEventListener(ev: string, fn: (...args: unknown[]) => unknown) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    async dispatch(ev: string) {
      for (const fn of listeners[ev] || []) {
        await fn({});
      }
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    replaceChildren() {},
    focus() {},
  };
}

async function loadMainRuntime(options: {
  elementsById?: Record<string, StubElement>;
  clipboardWrite?: (text: string) => Promise<void>;
} = {}) {
  const src = await Deno.readTextFile('main.js');
  const elements = options.elementsById || {};
  let selectedNode: unknown = null;
  const selectionRanges: unknown[] = [];

  const doc = {
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: (id: string) => elements[id] || null,
    createElement: () => createStubElement(),
    createRange: () => ({
      selectNodeContents(node: unknown) {
        selectedNode = node;
      },
    }),
    body: { classList: { toggle() {} } },
    documentElement: { scrollHeight: 1000 },
  };
  const win = {
    location: { hash: '' },
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
    getSelection: () => ({
      removeAllRanges() {
        selectionRanges.length = 0;
      },
      addRange(r: unknown) {
        selectionRanges.push(r);
      },
    }),
  };
  const nav = options.clipboardWrite
    ? { clipboard: { writeText: options.clipboardWrite } }
    : {};
  const g: Record<string, unknown> = {};
  const fn = new Function(
    'window',
    'document',
    'globalThis',
    'navigator',
    'addEventListener',
    'requestAnimationFrame',
    'innerHeight',
    'scrollY',
    src,
  );
  fn(win, doc, g, nav, () => {}, () => {}, 800, 0);
  return {
    // deno-lint-ignore no-explicit-any
    walkthrough: g.DecapodSiteWalkthrough as any,
    getSelectedNode: () => selectedNode,
    getSelectionRangeCount: () => selectionRanges.length,
  };
}

function verifyHomepageNavDarkmatterAndNoAutoplay(indexHtml: string) {
  const header = indexHtml.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];
  assert(header, 'index.html has <header> navigation');
  for (const required of [
    'href="/#architecture">Architecture</a>',
    'href="/#features">Features</a>',
    'href="/products.html" class="nav-dropdown-trigger"',
    'href="https://decapodlabs.ai/darkmatter/"',
    'href="https://decapodlabs.ai/docs/">Docs</a>',
    'href="/#pricing">Pricing</a>',
    'href="https://github.com/DecapodLabs/decapod"',
  ]) {
    assert(header!.includes(required), `index.html <header> missing navigation destination: ${required}`);
  }

  const hero = indexHtml.match(/<section\b[^>]*class="hero-stage"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(hero, 'index.html has hero section');
  for (const required of [
    'href="#quickstart">Install Darkmatter · Free <span aria-hidden="true">→</span></a>',
    'href="https://decapodlabs.ai/darkmatter/">Explore in browser <span aria-hidden="true">→</span></a>',
    'href="#pricing">Darkmatter Pro ($50/mo) <span aria-hidden="true">→</span></a>',
    'brew install decapodlabs/tap/darkmatter &amp;&amp; darkmatter',
  ]) {
    assert(hero!.includes(required), `index.html hero missing CTA destination: ${required}`);
  }

  const dmFilm = indexHtml.match(/<section\b[^>]*\bid="darkmatter-film"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(dmFilm && dmFilm.includes('https://www.youtube-nocookie.com/embed/'), 'index.html #darkmatter-film embeds privacy-enhanced YouTube player');

  // No autoplay on video/audio elements or YouTube embed query string.
  assert(!/<(?:video|audio)\b[^>]*\bautoplay\b/i.test(indexHtml), 'index.html must not autoplay video/audio');
  assert(!/youtube-nocookie\.com\/embed\/[^"]*[?&]autoplay=1/i.test(indexHtml), 'index.html YouTube embed must not set autoplay=1');
}

function verifyHomepageLocalInstallMarkup(indexHtml: string) {
  for (const required of [
    'id="quickstart"',
    'id="install"',
    'id="installBrew"',
    'id="installHomebrew"',
    'id="installMemoria"',
    'id="installBinstall"',
    'id="installCargo"',
    'id="installNix"',
    'class="install-method is-active" id="installBrew" aria-pressed="true">Darkmatter Brew</button>',
    'id="installCommand">brew install decapodlabs/tap/darkmatter &amp;&amp; darkmatter</code>',
    'id="copyBtn"',
    'id="copyStatus"',
    'id="installSource" href="https://github.com/DecapodLabs/homebrew-tap"',
  ]) {
    assert(indexHtml.includes(required), `index.html missing local install markup: ${required}`);
  }

  const brewIdx = indexHtml.indexOf('id="installBrew"');
  const homebrewIdx = indexHtml.indexOf('id="installHomebrew"');
  const memoriaIdx = indexHtml.indexOf('id="installMemoria"');
  const binstallIdx = indexHtml.indexOf('id="installBinstall"');
  const cargoIdx = indexHtml.indexOf('id="installCargo"');
  const nixIdx = indexHtml.indexOf('id="installNix"');
  assert(
    brewIdx > 0 && homebrewIdx > brewIdx && memoriaIdx > homebrewIdx && binstallIdx > memoriaIdx && cargoIdx > binstallIdx && nixIdx > cargoIdx,
    'index.html #quickstart must order Darkmatter Brew, Decapod Brew, Memoria Brew, Cargo binstall, Cargo source, Nix + Cachix',
  );
}

function verifyLocalFreeVsPaidTeamSeparation(indexHtml: string, productsHtml: string) {
  // Homepage hero console & #architecture LOCAL AND TEAM ACCESS
  for (const required of [
    'Run Decapod and Darkmatter <strong>free locally</strong> with multiple agents.',
    'Paid team access lets people and their agents share the same repository record.',
    'Free local use.',
    'Unlimited local repositories and multiple agents offline with no account or signup.',
    'Darkmatter Pro for shared team custody.',
    'href="/#pricing">Darkmatter Pro</a>',
  ]) {
    assert(indexHtml.includes(required), `index.html missing free-local vs paid-team separation: ${required}`);
  }

  // Products page preserves Darkmatter -> Decapod -> Clack ordering and free-local vs paid-team clarity.
  const dmCardIdx = productsHtml.indexOf('id="darkmatter"');
  const decCardIdx = productsHtml.indexOf('id="decapod"');
  const clackCardIdx = productsHtml.indexOf('id="clack"');
  assert(dmCardIdx > 0 && decCardIdx > dmCardIdx && clackCardIdx > decCardIdx, 'products.html must order Darkmatter, Decapod, Clack');

  for (const required of [
    'Both are free to run locally.',
    'Paid access is required for hosted Decapod.',
    'Decapod Local is free forever.',
    'href="https://decapodlabs.ai/darkmatter/"',
    'href="/decapod.html#proof"',
    'href="/trust/index.html"',
  ]) {
    assert(productsHtml.includes(required), `products.html missing free-local vs paid-team or destination requirement: ${required}`);
  }

  const darkmatterCard = productsHtml.slice(dmCardIdx, decCardIdx);
  for (const required of [
    'Use it free on the web or desktop.',
    'brew install decapodlabs/tap/darkmatter &amp;&amp; darkmatter',
    'locally for free with your agents, without an account or a cloud connection.',
    '<strong>Darkmatter Pro</strong> is available today for teams sharing a repository:',
    'The first purchase for each shared repository must include at least one Contributor.',
    '<strong>Observer / Operator</strong> gives read-only organizational visibility into shared work.',
    'href="/#pricing">see Pricing →</a>',
  ]) {
    assert(darkmatterCard.includes(required), `products.html Darkmatter card missing access or seat terms: ${required}`);
  }
}

function verifyRecordedPiRepairDisclosure(indexHtml: string, decapodHtml: string) {
  const workExamples = indexHtml.match(/<div\b[^>]*class="work-examples"[^>]*>[\s\S]*?<\/div>/)?.[0];
  assert(workExamples, 'index.html has .work-examples recorded repair section');
  for (const required of [
    '<p class="eyebrow">RECORDED TEST</p>',
    'seeded authorization defect',
    '<p class="eyebrow">INDEPENDENT CHECK</p>',
    'Both required checks passed on the new commit.',
    'It remained unmerged.',
    'href="/decapod.html#proof"',
  ]) {
    assert(workExamples!.includes(required), `index.html .work-examples missing recorded Pi repair disclosure: ${required}`);
  }
  assert(decapodHtml.includes('id="proof"'), 'decapod.html must expose #proof destination target');
}

function verifyResponsiveAndReducedMotionCss(css: string) {
  assert(
    css.includes('@media (max-width: 820px)') &&
      css.includes('.arch-compare-matrix') &&
      css.includes('.boundary-columns') &&
      css.includes('.work-examples') &&
      css.includes('.revision-compare-grid'),
    'styles.css stacks comparison and boundary grids at max-width: 820px',
  );
  assert(
    css.includes('@media (max-width: 560px)') && css.includes('.install-methods'),
    'styles.css wraps install methods at max-width: 560px',
  );
  assert(
    css.includes('@media (prefers-reduced-motion: reduce)') &&
      css.includes('scroll-behavior: auto;') &&
      css.includes('animation-duration: 0.01ms !important;'),
    'styles.css respects prefers-reduced-motion',
  );
}

function verifyRetainedEvidenceLinkAndRetiredWalkthroughGuards(indexHtml: string, productsHtml: string, llmsTxt: string) {
  const twoAgents = indexHtml.match(/<section\b[^>]*\bid="two-agents-film"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(
    twoAgents &&
      twoAgents.includes('href="assets/decapod-two-agents-studio-v2-evidence.json"') &&
      twoAgents.includes('src="assets/decapod-two-agents-studio-v2.mp4"') &&
      twoAgents.includes('src="assets/decapod-two-agents.vtt"'),
    'index.html #two-agents-film retains two-agent run evidence link, video, and captions',
  );

  for (const [doc, text] of [['index.html', indexHtml], ['products.html', productsHtml], ['llms.txt', llmsTxt]] as const) {
    assert(
      !/id="explore-change"|href="\/?#explore-change"|#explore-change|twelve-frames-walkthrough/.test(text),
      `retired walkthrough anchor leaked into ${doc}`,
    );
  }
}

function verifyNoPublicPricingLeaks(indexHtml: string, productsHtml: string, llmsTxt: string, pricingHtml: string) {
  // Authorized public pricing specification transition (#265 / propodus#930):
  // Keep retired #cloud widget, teamPriceEstimator, public-pricing.json, and non-catalog price leaks forbidden,
  // while positively verifying authoritative Darkmatter Pro catalog pricing on index.html/#pricing.
  const staleOrUnauthorizedPricePattern = /\$(?:12|100|1,104)\/(?:mo(?:nth)?|yr|year)\b/i;

  for (const [doc, text] of [['index.html', indexHtml], ['products.html', productsHtml], ['llms.txt', llmsTxt]] as const) {
    assert(
      !/id="cloud"|href="\/?#cloud"|teamPriceEstimator|public-pricing\.json/.test(text),
      `retired pricing marker leaked into ${doc}`,
    );
    assert(!staleOrUnauthorizedPricePattern.test(text), `forbidden public price figure leaked into ${doc}`);
  }

  for (const req of ['id="pricing"', '$50/mo', '$552/yr', '$20/mo', '$220.80/yr', 'Observer / Operator', 'Contributor', 'Free guided setup']) {
    assert(indexHtml.includes(req), `index.html #pricing missing authoritative catalog term: ${req}`);
  }

  assert(
    pricingHtml.includes('<meta name="robots" content="noindex,nofollow">') &&
      pricingHtml.includes('<link rel="canonical" href="https://decapodlabs.ai/pricing/">') &&
      pricingHtml.includes('id="dm-estimator-app"'),
    'pricing.html must remain a canonical noindex handoff to Darkmatter pricing',
  );
}

Deno.test('The homepage explains metacognitive autonomy once in the hero', async () => {
  const html = await Deno.readTextFile('index.html');
  const sentence = 'Decapod gives agents metacognitive autonomy.';
  const hero = html.match(/<section class="hero-stage"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert(html.split(sentence).length === 2, 'expected one homepage statement');
  assert(
    hero.includes(sentence + ' They check assumptions against project rules, correct mistakes, and verify the result.'),
    'keep the concrete explanation immediately after the hero statement',
  );
});

Deno.test('Hero promise stays in the lead paragraph with reachable research and install routes', async () => {
  const html = await Deno.readTextFile('index.html');
  const hero = html.match(/<section class="hero-stage"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const lead = hero.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  assert(lead.includes('Decapod gives agents metacognitive autonomy. They check assumptions against project rules, correct mistakes, and verify the result.'), 'keep the promise in the first hero paragraph');
  assert(Boolean(html.match(/<nav[^>]*aria-label="Site navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1]?.includes('href="/research/"')), 'research navigation');
  assert(html.includes('id="installSource" href="https://github.com/DecapodLabs/homebrew-tap"'), 'installer source destination');
});

Deno.test('#205 Homepage navigation and Darkmatter destinations preserve canonical public links without autoplay', async () => {
  const indexHtml = await Deno.readTextFile('index.html');
  verifyHomepageNavDarkmatterAndNoAutoplay(indexHtml);
});

Deno.test('#205 Homepage #quickstart exposes Darkmatter Brew first plus standalone Decapod, Memoria, and secondary local install methods cleanly', async () => {
  const indexHtml = await Deno.readTextFile('index.html');
  verifyHomepageLocalInstallMarkup(indexHtml);

  // Wire interactive element stubs to exercise main.js install switcher & copy fallback behavior.
  const brewBtn = createStubElement('installBrew', 'Darkmatter (Brew)');
  brewBtn.classList.add('is-active');
  brewBtn.setAttribute('aria-pressed', 'true');
  const homebrewBtn = createStubElement('installHomebrew', 'Decapod (Brew)');
  const memoriaBtn = createStubElement('installMemoria', 'Memoria (Brew)');
  const binstallBtn = createStubElement('installBinstall', 'Cargo binstall');
  const cargoBtn = createStubElement('installCargo', 'Cargo source');
  const nixBtn = createStubElement('installNix', 'Nix + Cachix');
  const commandNode = createStubElement('installCommand', 'brew install decapodlabs/tap/darkmatter && darkmatter');
  const copyBtn = createStubElement('copyBtn', 'Copy');
  const copyStatus = createStubElement(
    'copyStatus',
    'Free local desktop + web UI (macOS 14+ Apple Silicon, darkmatter v5.2.10). Includes Amnion and Decapod.',
  );
  const sourceLink = createStubElement('installSource', 'Homebrew tap ↗');
  sourceLink.href = 'https://github.com/DecapodLabs/homebrew-tap';

  const copied: string[] = [];
  await loadMainRuntime({
    elementsById: {
      installBrew: brewBtn,
      installHomebrew: homebrewBtn,
      installMemoria: memoriaBtn,
      installBinstall: binstallBtn,
      installCargo: cargoBtn,
      installNix: nixBtn,
      installCommand: commandNode,
      copyBtn,
      copyStatus,
      installSource: sourceLink,
    },
    clipboardWrite: async (text: string) => {
      copied.push(text);
    },
  });

  // Default copy button copies Darkmatter Homebrew command immediately without switching tabs.
  await copyBtn.dispatch('click');
  assert(copied.length === 1 && copied[0] === 'brew install decapodlabs/tap/darkmatter && darkmatter', 'default copy copies Darkmatter Homebrew command');
  assert(copyBtn.textContent === 'Copied ✓', 'default copy shows confirmation');

  await homebrewBtn.dispatch('click');
  assert(commandNode.textContent === 'brew install DecapodLabs/tap/decapod', 'homebrew switch updates agent-first Decapod command');
  assert(homebrewBtn.getAttribute('aria-pressed') === 'true' && homebrewBtn.classList.contains('is-active'), 'homebrew button marked active');
  assert(brewBtn.getAttribute('aria-pressed') === 'false' && !brewBtn.classList.contains('is-active'), 'brew button cleared');
  assert(copyStatus.textContent.includes('use decapod in this repo'), 'homebrew switch guides agent-first onboarding');
  assert(copyBtn.textContent === 'Copy', 'switching method resets copy button text');

  await copyBtn.dispatch('click');
  assert(copied.length === 2 && copied[1] === 'brew install DecapodLabs/tap/decapod', 'copy button copies currently selected Decapod install command');

  await memoriaBtn.dispatch('click');
  assert(commandNode.textContent === 'brew install decapodlabs/tap/memoria && memoria --version', 'memoria switch updates standalone Memoria command');
  assert(memoriaBtn.getAttribute('aria-pressed') === 'true' && memoriaBtn.classList.contains('is-active'), 'memoria button marked active');

  await binstallBtn.dispatch('click');
  assert(commandNode.textContent === 'cargo binstall decapod', 'binstall switch updates secondary cargo-binstall command');
  assert(binstallBtn.getAttribute('aria-pressed') === 'true' && binstallBtn.classList.contains('is-active'), 'binstall button marked active');
  assert(sourceLink.href === 'https://crates.io/crates/decapod', 'binstall switch updates source link to Crates.io');

  await cargoBtn.dispatch('click');
  assert(commandNode.textContent === 'cargo install decapod --locked', 'cargo switch updates command');
  assert(cargoBtn.getAttribute('aria-pressed') === 'true' && cargoBtn.classList.contains('is-active'), 'cargo button marked active');
  assert(binstallBtn.getAttribute('aria-pressed') === 'false' && !binstallBtn.classList.contains('is-active'), 'binstall button cleared');
  assert(sourceLink.href === 'https://crates.io/crates/decapod', 'cargo switch keeps crates.io link');

  await nixBtn.dispatch('click');
  assert(
    commandNode.textContent.includes('nix run nixpkgs#cachix -- use decapod') &&
      commandNode.textContent.includes('nix profile install github:DecapodLabs/decapod'),
    'nix switch updates multi-line Cachix + flake command',
  );
  assert(nixBtn.getAttribute('aria-pressed') === 'true', 'nix button pressed');
  assert(sourceLink.href === 'https://app.cachix.org/organization/decapodlabs/cache/decapod#pull', 'nix switch updates source link to Cachix');

  await brewBtn.dispatch('click');
  assert(commandNode.textContent === 'brew install decapodlabs/tap/darkmatter && darkmatter', 'brew switch restores Darkmatter default command');
  assert(brewBtn.getAttribute('aria-pressed') === 'true' && brewBtn.classList.contains('is-active'), 'brew button restored active');
  assert(sourceLink.href === 'https://github.com/DecapodLabs/homebrew-tap', 'brew switch restores Homebrew tap link');
  assert(copyBtn.textContent === 'Copy', 'switching back resets copy button text');

  // Verify clipboard-unavailable fallback highlights command node cleanly.
  const fallbackCmd = createStubElement('installCommand', 'brew install decapodlabs/tap/darkmatter && darkmatter');
  const fallbackCopy = createStubElement('copyBtn', 'Copy');
  const fallbackStatus = createStubElement('copyStatus', '');
  const fallbackRuntime = await loadMainRuntime({
    elementsById: {
      installCommand: fallbackCmd,
      copyBtn: fallbackCopy,
      copyStatus: fallbackStatus,
    },
  });
  await fallbackCopy.dispatch('click');
  assert(fallbackCopy.textContent === 'Select text', 'clipboard-unavailable fallback updates button label');
  assert(fallbackStatus.textContent.includes('Clipboard access unavailable'), 'clipboard-unavailable fallback announces manual copy');
  assert(fallbackRuntime.getSelectedNode() === fallbackCmd && fallbackRuntime.getSelectionRangeCount() === 1, 'clipboard-unavailable fallback selects command text');
});

Deno.test('#205 Homepage and Products preserve Darkmatter-first billing and free-local vs paid-team-sharing separation', async () => {
  const [indexHtml, productsHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
  ]);
  verifyLocalFreeVsPaidTeamSeparation(indexHtml, productsHtml);
});

Deno.test('#205 Homepage #architecture discloses recorded seeded Pi repair as unmerged and links /decapod.html#proof', async () => {
  const [indexHtml, decapodHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('decapod.html'),
  ]);
  verifyRecordedPiRepairDisclosure(indexHtml, decapodHtml);
});

Deno.test('#205 Stylesheet preserves responsive mobile breakpoints and prefers-reduced-motion rules', async () => {
  const css = await Deno.readTextFile('styles.css');
  verifyResponsiveAndReducedMotionCss(css);
});

Deno.test('#206 Homepage retains two-agent run evidence link while keeping retired inline walkthrough anchors absent', async () => {
  const [indexHtml, productsHtml, llmsTxt] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('llms.txt'),
  ]);
  verifyRetainedEvidenceLinkAndRetiredWalkthroughGuards(indexHtml, productsHtml, llmsTxt);
});

Deno.test('#206 Retained Signal evidence JSON and DecapodSiteWalkthrough helpers verify valid, choice, reset, missing, and tampered cases', async () => {
  const [signalEvidence, runtime] = await Promise.all([
    Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json').then(JSON.parse),
    loadMainRuntime(),
  ]);
  const helpers = runtime.walkthrough;

  // Positive verification on retained Signal evidence asset.
  assert(helpers.validateSignalEvidence(signalEvidence).ok === true, 'real Signal evidence validates');
  assert(signalEvidence.prove.red.commit === '4b74e39282f05eab17871f33211137a158d3fefb', 'Signal red commit bound');
  assert(signalEvidence.prove.green.commit === 'cf8a1c575227deb1d4fb721e9695c63045bf66fa', 'Signal green commit bound');
  assert(
    signalEvidence.ship.merge_commit === '0183b1e8cf1615a8785455470d60f2e045cebe6c' &&
      signalEvidence.ship.merge_commit !== signalEvidence.ship.verified_head,
    'Signal merge commit remains distinct from verified head',
  );
  assert(
    signalEvidence.remember.test.sha256 === '2557175728e5234e9b76537a6530059d92de184e4cc99e248729e39633cfa0bb' &&
      signalEvidence.prove.green.checks === 196,
    'Signal test digest and check count bound',
  );

  // Choice & reset evaluation behavior.
  const wrongChoice = helpers.evaluateSignalChoice('4b74e392', true);
  assert(
    wrongChoice.kind === 'incorrect' && wrongChoice.text.includes('Cache-Control: no-store') && wrongChoice.text.includes('4b74e392'),
    'choice 4b74e392 explains failure',
  );
  const rightChoice = helpers.evaluateSignalChoice('cf8a1c57', true);
  assert(
    rightChoice.kind === 'correct' && rightChoice.text.includes('196') && rightChoice.text.includes('0183b1e8'),
    'choice cf8a1c57 explains passing head distinct from merge commit',
  );
  const resetChoice = helpers.evaluateSignalChoice(null, true);
  assert(resetChoice.kind === 'prompt', 'reset restores initial prompt');

  // Negative controls: missing, incomplete, or tampered evidence fails closed.
  assert(helpers.validateSignalEvidence(null).ok === false, 'missing Signal evidence rejected');
  assert(helpers.validateSignalEvidence({}).ok === false, 'empty Signal evidence rejected');

  const tamperedChecks = structuredClone(signalEvidence);
  tamperedChecks.prove.green.checks = 999;
  assert(helpers.validateSignalEvidence(tamperedChecks).ok === false, 'tampered Signal check count rejected');

  const tamperedDigest = structuredClone(signalEvidence);
  tamperedDigest.remember.test.sha256 = '0'.repeat(64);
  assert(helpers.validateSignalEvidence(tamperedDigest).ok === false, 'tampered Signal test SHA-256 rejected');

  const tamperedMerge = structuredClone(signalEvidence);
  tamperedMerge.ship.merge_commit = tamperedMerge.ship.verified_head;
  assert(helpers.validateSignalEvidence(tamperedMerge).ok === false, 'merge commit equal to verified head rejected');

  const unavailableChoice = helpers.evaluateSignalChoice('cf8a1c57', false);
  assert(
    unavailableChoice.kind === 'unavailable' && !unavailableChoice.text.includes('Ship cf8a1c57'),
    'unavailable evidence never renders passing answer',
  );
});

Deno.test('#206 Retained Twelve Frames evidence JSON and DecapodSiteWalkthrough validator verify valid, missing, and tampered cases', async () => {
  const [tfEvidence, runtime] = await Promise.all([
    Deno.readTextFile('assets/darkmatter-v5.0.0-evidence.json').then(JSON.parse),
    loadMainRuntime(),
  ]);
  const helpers = runtime.walkthrough;

  // Positive verification on retained Twelve Frames evidence asset.
  assert(helpers.validateTwelveFramesEvidence(tfEvidence).ok === true, 'real Twelve Frames evidence validates');
  assert(tfEvidence.source.before === 'f5adaa9a2abd527ca399fedaeb2ff49d56305be1', 'Twelve Frames before commit bound');
  assert(tfEvidence.source.after === 'b9e1bd0beefcb8c6a4eb310b8b9b375e95193136', 'Twelve Frames after commit bound');
  assert(tfEvidence.fps === 60 && tfEvidence.source.change.includes('180 to 192'), 'Twelve Frames timing shift bound');
  assert(tfEvidence.source.basis.includes('governance clock is unlinked'), 'Twelve Frames discloses unlinked governance');

  // Negative controls: missing or tampered evidence fails closed.
  assert(helpers.validateTwelveFramesEvidence(null).ok === false, 'missing Twelve Frames evidence rejected');
  assert(helpers.validateTwelveFramesEvidence({}).ok === false, 'empty Twelve Frames evidence rejected');

  const tamperedEdges = structuredClone(tfEvidence);
  tamperedEdges.source.imports = [['camera', 'timing']];
  assert(helpers.validateTwelveFramesEvidence(tamperedEdges).ok === false, 'tampered Twelve Frames edges rejected');

  const tamperedCommit = structuredClone(tfEvidence);
  tamperedCommit.source.after = '0'.repeat(40);
  assert(helpers.validateTwelveFramesEvidence(tamperedCommit).ok === false, 'tampered Twelve Frames commit rejected');

  const tamperedFps = structuredClone(tfEvidence);
  tamperedFps.fps = 30;
  assert(helpers.validateTwelveFramesEvidence(tamperedFps).ok === false, 'tampered Twelve Frames fps rejected');
});

Deno.test('#207 Retired public pricing asset remains absent and marketing pages stay free of public price leaks', async () => {
  let pricingFileExists = true;
  try {
    await Deno.stat('assets/public-pricing.json');
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) {
      pricingFileExists = false;
    } else {
      throw err;
    }
  }
  assert(!pricingFileExists, 'assets/public-pricing.json must remain removed');

  const [indexHtml, productsHtml, llmsTxt, pricingHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('llms.txt'),
    Deno.readTextFile('pricing.html'),
  ]);
  verifyNoPublicPricingLeaks(indexHtml, productsHtml, llmsTxt, pricingHtml);
});

Deno.test('#207 Pricing estimator helpers validate in-memory synthetic fixtures, reject invalid counts, and fail closed on missing or malformed inputs', async () => {
  const { walkthrough: helpers } = await loadMainRuntime();

  // Pure in-memory synthetic fixture (non-production placeholder values; never persisted to disk).
  const syntheticFixture = Object.freeze({
    schema: 'decapod.public-pricing.v1',
    currency: 'USD',
    unit: 'contributor_per_repository',
    monthly_usd: 10,
    annual_usd: 108,
    annual_discount_pct: 10,
    default_repositories: 1,
    application_url: 'https://decapodlabs.ai/darkmatter/',
  });

  assert(helpers.validatePublicPricing(syntheticFixture) === true, 'synthetic fixture passes schema validation');

  // Positive math for monthly and annual cadences.
  const m1 = helpers.calculateTeamEstimate(syntheticFixture, '1', 'monthly');
  assert(
    m1.ok && !m1.unavailable && m1.total === 10 && m1.text.includes('$10/month') && m1.text.includes('1 contributor on 1 repository'),
    '1 contributor monthly synthetic estimate',
  );
  const a1 = helpers.calculateTeamEstimate(syntheticFixture, '1', 'annual');
  assert(
    a1.ok && !a1.unavailable && a1.total === 108 && a1.text.includes('$108/year') && a1.text.includes('10% annual discount'),
    '1 contributor annual synthetic estimate',
  );
  const m3 = helpers.calculateTeamEstimate(syntheticFixture, '3', 'monthly');
  assert(
    m3.ok && !m3.unavailable && m3.total === 30 && m3.text.includes('$30/month') && m3.text.includes('3 contributors'),
    '3 contributors monthly synthetic estimate',
  );
  const a3 = helpers.calculateTeamEstimate(syntheticFixture, '3', 'annual');
  assert(
    a3.ok && !a3.unavailable && a3.total === 324 && a3.text.includes('$324/year'),
    '3 contributors annual synthetic estimate',
  );

  // Invalid contributor counts rejected cleanly without marking pricing unavailable.
  for (const bad of ['0', '-2', '1.5', '', 'abc', '2e1', '10001']) {
    const res = helpers.calculateTeamEstimate(syntheticFixture, bad, 'monthly');
    assert(res.ok === false && res.unavailable === false && res.error.length > 0 && res.text === '', `invalid contributor input rejected: ${bad}`);
  }

  // Missing or malformed pricing fixtures fail closed with unavailable: true.
  for (const malformed of [
    null,
    undefined,
    {},
    { ...syntheticFixture, schema: 'wrong.schema.v0' },
    { ...syntheticFixture, currency: 'EUR' },
    { ...syntheticFixture, unit: 'seat' },
    { ...syntheticFixture, monthly_usd: -5 },
    { ...syntheticFixture, monthly_usd: 10.5 },
    { ...syntheticFixture, annual_usd: 0 },
    { ...syntheticFixture, default_repositories: 2 },
    { ...syntheticFixture, application_url: 'https://example.invalid/checkout' },
  ]) {
    assert(helpers.validatePublicPricing(malformed) === false, 'malformed synthetic fixture rejected by validator');
    const res = helpers.calculateTeamEstimate(malformed, '2', 'monthly');
    assert(res.ok === false && res.unavailable === true && res.text === '', 'missing/malformed fixture signals unavailable omission');
  }
});

Deno.test('#205/#206/#207 Negative controls fail cleanly when a required destination, disclosure, or no-leak guard is broken', async () => {
  const [indexHtml, productsHtml, decapodHtml, css, llmsTxt, pricingHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('llms.txt'),
    Deno.readTextFile('pricing.html'),
  ]);

  assertThrows(
    () => verifyHomepageNavDarkmatterAndNoAutoplay(indexHtml.replaceAll('https://decapodlabs.ai/darkmatter/', '/removed')),
    'https://decapodlabs.ai/darkmatter/',
    'removed header Darkmatter nav link',
  );

  assertThrows(
    () => verifyHomepageNavDarkmatterAndNoAutoplay(indexHtml.replace('<video id="filmVideo"', '<video id="filmVideo" autoplay')),
    'must not autoplay video/audio',
    'injected video autoplay',
  );

  assertThrows(
    () => verifyHomepageLocalInstallMarkup(indexHtml.replace('id="installHomebrew"', 'id="removedBtn"')),
    'id="installHomebrew"',
    'removed Homebrew default install method button',
  );

  assertThrows(
    () => verifyHomepageLocalInstallMarkup(indexHtml.replace('id="installBrew"', 'id="removedBtn"')),
    'id="installBrew"',
    'removed install method button',
  );

  assertThrows(
    () => verifyRecordedPiRepairDisclosure(indexHtml.replace('It remained unmerged.', ''), decapodHtml),
    'It remained unmerged.',
    'removed unmerged Pi repair disclosure',
  );

  assertThrows(
    () => verifyRecordedPiRepairDisclosure(indexHtml.replace('href="/decapod.html#proof"', 'href="/removed"'), decapodHtml),
    'href="/decapod.html#proof"',
    'removed /decapod.html#proof link',
  );

  assertThrows(
    () => verifyRecordedPiRepairDisclosure(indexHtml, decapodHtml.replace('id="proof"', 'id="other"')),
    '#proof destination target',
    'removed #proof target in decapod.html',
  );

  assertThrows(
    () =>
      verifyLocalFreeVsPaidTeamSeparation(
        indexHtml,
        productsHtml.replace('id="darkmatter"', 'id="TEMP"').replace('id="decapod"', 'id="darkmatter"').replace('id="TEMP"', 'id="decapod"'),
      ),
    'products.html must order Darkmatter, Decapod, Clack',
    'reordered product cards',
  );

  assertThrows(
    () =>
      verifyLocalFreeVsPaidTeamSeparation(
        indexHtml,
        productsHtml.replace('The first purchase for each shared repository must include at least one Contributor.', ''),
      ),
    'first purchase for each shared repository',
    'removed required Contributor seat terms',
  );

  assertThrows(
    () => verifyResponsiveAndReducedMotionCss(css.replaceAll('@media (prefers-reduced-motion: reduce)', '@media (print)')),
    'prefers-reduced-motion',
    'removed prefers-reduced-motion CSS rule',
  );

  assertThrows(
    () =>
      verifyRetainedEvidenceLinkAndRetiredWalkthroughGuards(
        indexHtml.replace('href="assets/decapod-two-agents-studio-v2-evidence.json"', ''),
        productsHtml,
        llmsTxt,
      ),
    'two-agent run evidence link',
    'removed two-agent evidence link',
  );

  assertThrows(
    () => verifyRetainedEvidenceLinkAndRetiredWalkthroughGuards(indexHtml + '<section id="explore-change"></section>', productsHtml, llmsTxt),
    'retired walkthrough anchor leaked',
    'injected retired #explore-change anchor',
  );

  assertThrows(
    () => verifyNoPublicPricingLeaks(indexHtml + '<p>Synthetic leak $12/month</p>', productsHtml, llmsTxt, pricingHtml),
    'forbidden public price figure leaked',
    'injected synthetic public price leak',
  );

  assertThrows(
    () => verifyNoPublicPricingLeaks(indexHtml, productsHtml, llmsTxt, pricingHtml.replace('noindex,nofollow', 'index,follow')),
    'pricing.html must remain a canonical noindex handoff',
    'weakened pricing.html noindex handoff',
  );
});
