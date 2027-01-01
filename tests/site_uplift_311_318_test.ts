// Cross-template qualification suite for DecapodLabs/decapodlabs.github.io #311-#318.
// Tests P0 booking (#313), truthful status (#314), design system & art budget (#318),
// homepage/products/enterprise content retention (#315), exact-source benchmark &
// case-study data oracles (#316), and docs/editorial alignment (#312).

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('site_uplift_311_318_failed: ' + msg);
};

async function loadBrowserScript<T>(path: string, exportName: string): Promise<T> {
  const code = await Deno.readTextFile(path);
  const sandbox: Record<string, unknown> = {
    URL,
    Intl,
    Date,
    Map,
    Promise,
    setTimeout,
    clearTimeout,
  };
  const fn = new Function('globalThis', 'window', code);
  fn(sandbox, sandbox);
  const exported = sandbox[exportName];
  assert(exported, `expected global export ${exportName} from ${path}`);
  return exported as T;
}

interface BookingSurfaceApi {
  validateProviderUrl: (raw: string) => { valid: boolean; reason: string; url: string | null };
  formatSlotInTimezone: (start: string, end: string, tz: string, loc?: string) => {
    valid: boolean;
    durationMinutes?: number;
    startLabel?: string;
    dateLabel?: string;
  };
  validateBookingContextInput: (fields: Record<string, string>) => { valid: boolean; errors: string[] };
  createSubmissionGuard: () => {
    submit: (key: string, fn: () => Promise<unknown>) => Promise<{ duplicate: boolean; inFlight?: boolean; result?: unknown }>;
  };
  evaluateBookingSurfaceState: (cfg: Record<string, unknown>) => {
    mode: string;
    embedAllowed: boolean;
    fakeCalendarRendered: boolean;
    directUrl: string | null;
  };
}

interface StatusSurfaceApi {
  classifyProbeSet: (
    probes: Record<string, { kind: string; status?: number; body?: Record<string, unknown> }>,
    observedAtMs: number,
    nowMs: number,
  ) => {
    state: string;
    meta: { code: string; label: string };
    components: Array<{ id: string; state: string }>;
  };
}

Deno.test('#313 Booking surface enforces provider allowlist, DST timezone formatting, double-submit guard, secret refusal, and zero fake calendar', async () => {
  const api = await loadBrowserScript<BookingSurfaceApi>('contact/booking.js', 'DecapodBookingSurface');

  // Unconfigured default fails closed to real contact fallback with zero fake calendar
  const unconfigured = api.evaluateBookingSurfaceState({ providerUrl: '', timeZone: 'America/Los_Angeles' });
  assert(unconfigured.mode === 'unconfigured_fallback', 'empty providerUrl must stay unconfigured_fallback');
  assert(unconfigured.embedAllowed === false && unconfigured.fakeCalendarRendered === false, 'must never render fake calendar');

  // Allowlist accepts approved scheduling hosts and rejects untrusted/unsafe URLs
  assert(api.validateProviderUrl('https://cal.com/decapodlabs/discovery-30m').valid, 'cal.com must be allowed');
  assert(api.validateProviderUrl('https://calendar.app.google/abcdef123456').valid, 'Google Calendar Appointment Schedule must be allowed');
  for (const bad of [
    'http://cal.com/decapodlabs/discovery',
    'javascript:alert(1)',
    'https://evil.example.invalid/book',
    'https://cal.com/',
    'https://user:pass@cal.com/decapodlabs/30m',
  ]) {
    assert(!api.validateProviderUrl(bad).valid, `must reject unsafe or unapproved URL: ${bad}`);
  }

  // Approved provider states: ready, blocked-embed direct fallback, and zero open slots
  const ready = api.evaluateBookingSurfaceState({ providerUrl: 'https://cal.com/decapodlabs/30m', timeZone: 'America/New_York', slotsAvailable: 4 });
  assert(ready.mode === 'provider_ready' && ready.embedAllowed && !ready.fakeCalendarRendered, 'approved provider must enter provider_ready');

  const blocked = api.evaluateBookingSurfaceState({ providerUrl: 'https://cal.com/decapodlabs/30m', timeZone: 'America/New_York', embedBlocked: true });
  assert(blocked.mode === 'direct_fallback' && !blocked.embedAllowed && blocked.directUrl === 'https://cal.com/decapodlabs/30m', 'blocked embed must offer direct booking fallback');

  const noSlots = api.evaluateBookingSurfaceState({ providerUrl: 'https://cal.com/decapodlabs/30m', timeZone: 'UTC', slotsAvailable: 0 });
  assert(noSlots.mode === 'no_availability' && !noSlots.fakeCalendarRendered, 'zero availability must be reported explicitly');

  // Timezone & DST correctness across standard time and daylight saving time
  const winter = api.formatSlotInTimezone('2026-01-15T18:00:00Z', '2026-01-15T18:30:00Z', 'America/New_York', 'en-US');
  const summer = api.formatSlotInTimezone('2026-07-15T18:00:00Z', '2026-07-15T18:30:00Z', 'America/New_York', 'en-US');
  assert(winter.valid && winter.durationMinutes === 30 && winter.startLabel!.includes('EST'), `winter EST slot invalid: ${JSON.stringify(winter)}`);
  assert(summer.valid && summer.durationMinutes === 30 && summer.startLabel!.includes('EDT'), `summer EDT slot invalid: ${JSON.stringify(summer)}`);
  assert(!api.formatSlotInTimezone('2026-07-15T18:30:00Z', '2026-07-15T18:00:00Z', 'UTC').valid, 'inverted slot window must fail');

  // Minimal non-sensitive context validation rejects leaked credentials/tokens
  assert(api.validateBookingContextInput({ name: 'Jordan Lee', email: 'jordan@acme.test', company: 'Acme', topic: 'Multi-agent rollout' }).valid, 'clean context must pass');
  const leaked = api.validateBookingContextInput({ name: 'Jordan', email: 'jordan@acme.test', topic: 'token ghp_1234567890abcdef' });
  assert(!leaked.valid && leaked.errors.includes('sensitive_material_rejected'), 'credential tokens must be rejected');

  // Double-submit idempotency guard executes once per key
  const guard = api.createSubmissionGuard();
  let calls = 0;
  const first = await guard.submit('req-1', async () => { calls++; return { bookingId: 'bk_01' }; });
  const replay = await guard.submit('req-1', async () => { calls++; return { bookingId: 'bk_02' }; });
  assert(!first.duplicate && replay.duplicate && calls === 1, 'double-submit must deduplicate cleanly');

  // Contact page binds founder-approved Google Calendar appointment schedule and preserves #guided-setup
  const html = await Deno.readTextFile('contact/index.html');
  assert(
    html.includes('meta name="decapod-booking-provider" content="https://calendar.google.com/calendar/appointments/schedules/AcZssZ3UB_EkS1OHgkKCKw5lHN1I_A1AJp6u6R6jOw0MPBPFNP1ac2_cFV0bbK32nRgcpTVsj-blyxaK?gv=true"'),
    'contact page must bind the founder-approved Google Calendar appointment schedule URL',
  );
  assert(html.includes('id="guided-setup"') && html.includes('id="discovery-call"'), 'contact page must preserve both discovery call and bounded guided setup');
});

Deno.test('#314 Public status surface distinguishes operational, degraded, outage, stale, and unavailable without inventing uptime', async () => {
  const api = await loadBrowserScript<StatusSurfaceApi>('status/status.js', 'DecapodStatusSurface');
  const now = 1_798_000_000_000;

  const healthy = api.classifyProbeSet({
    healthz: { kind: 'http', status: 200, body: { status: 'alive', version: 1 } },
    readyz: { kind: 'http', status: 200, body: { status: 'ready', version: 1 } },
    config: { kind: 'http', status: 200, body: { version: 1, project_origin: 'https://api.decapodlabs.ai' } },
  }, now, now);
  assert(healthy.state === 'operational', 'all healthy probes must classify operational');
  assert(healthy.components.some(c => c.id === 'local_cli' && c.state === 'local_independent'), 'local CLI must stay independent of cloud status');

  const degraded = api.classifyProbeSet({
    healthz: { kind: 'http', status: 200, body: { status: 'alive', version: 1 } },
    readyz: { kind: 'http', status: 503, body: { error: { code: 'service_unavailable' } } },
    config: { kind: 'http', status: 200, body: { version: 1, project_origin: 'https://api.decapodlabs.ai' } },
  }, now, now);
  assert(degraded.state === 'degraded', 'partial readyz failure must classify degraded');

  const outage = api.classifyProbeSet({
    healthz: { kind: 'http', status: 503, body: {} },
    readyz: { kind: 'http', status: 503, body: {} },
    config: { kind: 'http', status: 502, body: {} },
  }, now, now);
  assert(outage.state === 'outage', 'authoritative 5xx across endpoints must classify outage');

  const unavailable = api.classifyProbeSet({
    healthz: { kind: 'network_error' },
    readyz: { kind: 'network_error' },
    config: { kind: 'network_error' },
  }, now, now);
  assert(unavailable.state === 'unavailable', 'browser network errors must classify unavailable, never operational');

  const stale = api.classifyProbeSet({
    healthz: { kind: 'http', status: 200, body: { status: 'alive', version: 1 } },
    readyz: { kind: 'http', status: 200, body: { status: 'ready', version: 1 } },
    config: { kind: 'http', status: 200, body: { version: 1, project_origin: 'https://api.decapodlabs.ai' } },
  }, now - 300_000, now);
  assert(stale.state === 'stale', 'old observation must classify stale');

  const statusHtml = await Deno.readTextFile('status/index.html');
  assert(!/99\.9%|99\.99%|all systems operational/i.test(statusHtml), 'status page must not hardcode fabricated uptime or fake operational reassurance');
  assert(statusHtml.includes('api.decapodlabs.ai/functions/v1/decapod-onboarding/readyz'), 'status page must document real curl verification command');
});

Deno.test('#316 Benchmark and case-study pages match pinned repository JSON artifacts verbatim', async () => {
  const [rollbackRaw, controlsRaw, benchHtml, caseHtml] = await Promise.all([
    Deno.readTextFile('research/rollback/recorded.json'),
    Deno.readTextFile('evidence/pi-1758-20261117-01/controls.json'),
    Deno.readTextFile('research/benchmarks/index.html'),
    Deno.readTextFile('research/cases/authorization-repair/index.html'),
  ]);
  const rollback = JSON.parse(rollbackRaw);
  const controls = JSON.parse(controlsRaw);

  assert(rollback.cases.length === 6, 'pinned rollback dataset must retain 6 trials');
  const recheckPassed = rollback.cases.filter((c: { policy: string; passed: boolean }) => c.policy === 'recheck' && c.passed).length;
  assert(recheckPassed === 2, 'recheck policy passed count oracle mismatch');
  assert(benchHtml.includes(rollback.build.slice(0, 8)), 'benchmark page must cite exact rollback build prefix');
  assert(benchHtml.includes('2 / 2 passed') && benchHtml.includes('scripted_synthetic_fixture'), 'benchmark page must preserve synthetic fixture disclosure');

  assert(controls.merge_authorized === false, 'controls oracle merge_authorized must be false');
  for (const seq of ['102', '114', '126', '127']) {
    assert(benchHtml.includes(`<code>${seq}</code>`), `benchmark page missing recorded control ledger sequence ${seq}`);
  }
  assert(caseHtml.includes('pi-1758-20261117-01') && caseHtml.includes('f3a7a160946b') && caseHtml.includes('NOT A CUSTOMER DEPLOYMENT'), 'case study must accurately identify recorded synthetic exercise');
});

Deno.test('#315/#318 Original art assets stay within performance budgets and preserve approved homepage/product copy', async () => {
  const [indexHtml, enterpriseHtml, productsHtml] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('products.html'),
  ]);

  assert(indexHtml.includes('Decapod gives agents metacognitive autonomy.'), 'homepage must preserve required metacognitive autonomy line');
  assert(indexHtml.includes('Know your software.'), 'homepage must preserve #259 ABAXI Studio tagline');
  assert(indexHtml.includes('$50/mo') && indexHtml.includes('$552/yr') && indexHtml.includes('$20/mo') && indexHtml.includes('$220.80/yr'), 'homepage must preserve approved commercial catalog prices');
  assert(indexHtml.includes('/assets/art/hero-observatory-1920.webp'), 'homepage must load original commissioned WebP hero artwork');
  assert(enterpriseHtml.includes('/assets/art/strata-architecture-1600.webp'), 'enterprise page must load original commissioned WebP architecture plate');
  assert(productsHtml.includes('/enterprise/') && productsHtml.includes('/contact/') && productsHtml.includes('/status/'), 'products page must connect enterprise, contact, and status routes');

  const budgets: Array<[string, number]> = [
    ['assets/art/hero-observatory-1920.webp', 120_000],
    ['assets/art/hero-observatory-960.webp', 60_000],
    ['assets/art/strata-architecture-1600.webp', 140_000],
    ['assets/art/strata-architecture-960.webp', 70_000],
    ['assets/art/obsidian-relief-1600.webp', 60_000],
  ];
  for (const [assetPath, maxBytes] of budgets) {
    const stat = await Deno.stat(assetPath);
    assert(stat.isFile && stat.size > 0 && stat.size <= maxBytes, `art asset ${assetPath} (${stat.size}B) exceeded ${maxBytes}B budget`);
  }

  // Verify every newly introduced canonical document has unique IDs, valid JSON-LD, accessible baseline, and zero missing local assets.
  for (const newDoc of [
    'enterprise/index.html',
    'status/index.html',
    'research/index.html',
    'research/benchmarks/index.html',
    'research/cases/authorization-repair/index.html',
  ]) {
    const html = await Deno.readTextFile(newDoc);
    assert(html.includes('lang="en"') && /<meta\s+name="viewport"/i.test(html), `${newDoc} missing accessibility baseline`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert(new Set(ids).size === ids.length, `${newDoc} contains duplicate element ID`);
    for (const m of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      JSON.parse(m[1]);
    }
    for (const m of html.matchAll(/\b(?:href|src)="(\/[^"#?]+)"/g)) {
      const rel = m[1].slice(1);
      const target = rel.endsWith('/') ? rel + 'index.html' : rel;
      const st = await Deno.stat(target);
      assert(st.isFile && st.size > 0, `${newDoc} broken local reference: ${m[1]}`);
    }
  }
});

Deno.test('Site-wide sleek machined copy bars and products.html obsidian gallery invariants hold', async () => {
  const [productsHtml, indexHtml, statusHtml, assuranceHtml, stylesCss, mainJs, docsCss, docsJs] = await Promise.all([
    Deno.readTextFile('products.html'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('status/index.html'),
    Deno.readTextFile('assurance/index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('docs/docs.css'),
    Deno.readTextFile('docs/docs.js'),
  ]);

  assert(productsHtml.includes('id="productsManifoldCanvas"'), 'products.html must include orbital manifold canvas');
  assert(productsHtml.includes('data-dl-copybar'), 'products.html must render sleek machined copy bars');
  assert(productsHtml.includes('/clack/siltwick.webp'), 'products.html must showcase Siltwick visual art for Clack');
  assert(productsHtml.includes('id="memoria-product"'), 'products.html must showcase Memoria with install copy bar');
  assert(indexHtml.includes('data-dl-copybar') && indexHtml.includes('brew install decapodlabs/tap/memoria'), 'index.html Memoria showcase must expose sleek copy bar');
  assert(statusHtml.includes('data-dl-copybar'), 'status page must expose sleek copy bar for curl readiness check');
  assert(assuranceHtml.includes('data-dl-copybar'), 'assurance page must expose sleek copy bar for local install');
  assert(stylesCss.includes('.dl-copybar-glider') && mainJs.includes('createSpring'), 'damped spring motion & gliding copybar tabs must be present');
  assert(docsCss.includes('.docs-code-block.is-copied') && docsJs.includes('CHECK_SVG'), 'docs copy blocks must use machined icon-to-check feedback');

  const symbol = await Deno.readTextFile('assets/icons/abaxi-studio.svg');
  assert(productsHtml.includes('/assets/icons/abaxi-studio.svg') && symbol.includes('viewBox="0 0 128 128"') &&
    symbol.length < 30000 && !/<script|href=/i.test(symbol), 'ABAXI Studio uses its self-contained symbol');
  for (const icon of ['decapod', 'clack', 'memoria', 'amnion']) {
    const webp = await Deno.stat(`assets/icons/${icon}.webp`);
    const png = await Deno.stat(`assets/icons/${icon}.png`);
    assert(webp.isFile && webp.size > 0 && webp.size < 30_000, `assets/icons/${icon}.webp must exist and stay under 30 KB`);
    assert(png.isFile && png.size > 0, `assets/icons/${icon}.png must exist`);
    assert(productsHtml.includes(`/assets/icons/${icon}.webp`), `products.html must reference /assets/icons/${icon}.webp`);
  }
  assert(
    productsHtml.includes('class="product-tier-price product-tier-price-pro"') &&
      productsHtml.includes('<span class="tier-rate"><strong>$20/mo</strong> Observer</span>') &&
      stylesCss.includes('.product-tier-price-pro .tier-rate') &&
      stylesCss.includes('white-space: nowrap;'),
    'ABAXI Studio Pro seat pricing must keep $20/mo Observer on a single indivisible line',
  );
  assert(
    stylesCss.includes('.dl-panel a:not(.dl-btn)') &&
      mainJs.includes('dlTalkCalendarDrawer') &&
      mainJs.includes('2L9E96tMC2EVGoQR8') &&
      productsHtml.includes('products-dock-pill is-blue') &&
      productsHtml.includes('products-dock-pill is-orange'),
    'Enterprise CTA contrast fix, in-place Talk to us Google Calendar drawer, and ABAXI Studio-blue/Decapod-orange brand colors must be active',
  );
  const clackHtml = await Deno.readTextFile('clack/index.html');
  assert(clackHtml.includes('/docs/abaxi-studio/amnion-and-tui/') && clackHtml.includes('<strong>Amnion</strong>'), 'Clack page Products dropdown must include Amnion');
});

Deno.test('Site-wide editorial craft, anti-slop numbering, Cmd+K palette, and reading progress invariants hold', async () => {
  const [stylesCss, mainJs, productsHtml, researchHtml, rollbackHtml, filmsHtml, tecrCss] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('research/rollback/index.html'),
    Deno.readTextFile('films/index.html'),
    Deno.readTextFile('tecr.css'),
  ]);

  assert(stylesCss.includes('font-synthesis: none;') && stylesCss.includes('text-wrap: balance;') && stylesCss.includes('tabular-nums'), 'optical typography baseline must be present in styles.css');
  assert(stylesCss.includes('transform: scale(0.97);') && stylesCss.includes('cubic-bezier(0.23, 1, 0.32, 1)'), 'tactile press physics and exponential ease-out must be present');
  assert(mainJs.includes('dlCmdDialog') && mainJs.includes('dlReadProgress'), 'Cmd+K command palette and reading progress filament must be wired in main.js');
  assert(!productsHtml.includes('products-dock-num') && !productsHtml.includes('01 · SPATIAL WORKSPACE'), 'products.html must stay free of decorative 01/02/03/04 numbering');
  assert(researchHtml.includes('class="research-cover"') && researchHtml.includes('class="research-featured-grid"'), 'research/index.html must use distinguished editorial cover and featured grid');
  assert(rollbackHtml.includes('class="rollback-cover"') && rollbackHtml.includes('data-dl-copybar'), 'research/rollback/index.html must use monograph cover and machined copybar');
  assert(filmsHtml.includes('class="nav nav-obsidian"') && !filmsHtml.includes('>01 Ownership<'), 'films/index.html must carry unified obsidian header and deslopped jump links');
  assert(tecrCss.includes('font-synthesis: none;') && tecrCss.includes('#faf9f5'), 'founder essay stylesheet must apply archival warm-paper editorial floor');

  // Founder portrait, dark-skinned calendar concierge, and /research/ colophon contrast guards
  const founderWebp = await Deno.stat('assets/founder-alex-raber.webp');
  const founderJpg = await Deno.stat('assets/founder-alex-raber.jpg');
  assert(founderWebp.isFile && founderWebp.size > 0 && founderWebp.size < 30_000, 'founder-alex-raber.webp must exist under 30 KB');
  assert(founderJpg.isFile && founderJpg.size > 0, 'founder-alex-raber.jpg fallback must exist');
  assert(
    stylesCss.includes('background-color: #090d16;') &&
      stylesCss.includes('.research-colophon a:not(.btn):not(.btn-dm-blue)') &&
      stylesCss.includes('.dl-talk-head-copy') &&
      stylesCss.includes('invert(0.935) hue-rotate(180deg)'),
    'research colophon dark background/button contrast and obsidian calendar skin must stay intact',
  );
  assert(
    mainJs.includes('/assets/founder-alex-raber.webp') &&
      researchHtml.includes('/assets/founder-alex-raber.webp') &&
      (await Deno.readTextFile('contact/index.html')).includes('/assets/founder-alex-raber.webp') &&
      (await Deno.readTextFile('trwa.html')).includes('/assets/founder-alex-raber.webp'),
    'self-hosted founder portrait must appear across Talk to us drawer, /contact/, /research/, and founder essays',
  );
});

Deno.test('Compact zero-scroll Talk to us calendar drawer and /contact/ booking embed forbid negative-margin iframe cropping', async () => {
  const [stylesCss, mainJs, bookingJs] = await Promise.all([
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('contact/booking.js'),
  ]);

  assert(!stylesCss.includes('margin-top: -232px'), 'styles.css must never crop Google Calendar with negative -232px margin-top');
  assert(!stylesCss.includes('calc(100% + 464px)'), 'styles.css must never inflate iframe height by +464px crop hack');
  assert(
    stylesCss.includes('.dl-talk-drawer') &&
      stylesCss.includes('max-height: calc(100vh - 28px);') &&
      stylesCss.includes('overflow: hidden;') &&
      stylesCss.includes('transform: scale(var(--dl-cal-scale'),
    'Talk to us drawer must fit within viewport with overflow: hidden and calibrated zero-scroll optical scaling',
  );
  assert(
    stylesCss.includes('.dl-booking-embed-host.is-gcal .booking-provider-frame') &&
      stylesCss.includes('transform-origin: 0 0;'),
    '/contact/ Google Calendar embed must scale cleanly from origin 0 0 without top cutoff',
  );
  assert(
    mainJs.includes('syncTalkFrameScale') &&
      mainJs.includes('Talk about ABAXI Studio') &&
      mainJs.includes('ABAXI Studio walkthrough & team rollout') &&
      !mainJs.includes('2027 security remediation') &&
      mainJs.includes('dl-cal-mask-host') &&
      mainJs.includes('/assets/decapod-labs-mark.png') &&
      mainJs.includes('renderNativeTalkScheduler') &&
      !mainJs.includes('Google Calendar ↗') &&
      !mainJs.includes('dl-talk-dossier'),
    'Talk to us drawer must place the company symbol over calendar avatar, remove Google branding chrome, and support native backend scheduling',
  );
  assert(
    bookingJs.includes('syncEmbedScale') &&
      bookingJs.includes('dl-cal-mask-host') &&
      bookingJs.includes('/assets/decapod-labs-mark.png') &&
      bookingJs.includes("embedUrl.searchParams.set('gv', 'true')"),
    'contact/booking.js must preserve the real live schedule embed with the company symbol mask and zero-scroll optical scaling',
  );
});

interface DarkmatterStageApi {
  validateProjectionBundle: (bundle: unknown) => { ok: boolean; reason?: string };
  computeExpansionTransform: (
    point: { x: number; y: number; z: number },
    progress: number,
    reducedMotion: boolean,
  ) => { sx: number; sy: number; scale: number; alpha: number; streak: number; behindCamera: boolean };
  computeHeaderRevealState: (
    scrollY: number,
    stageHeight: number,
  ) => { progress: number; headerVisible: boolean; interactiveGravity: boolean };
  computeGravitationalTitleField: (
    pointer: { x: number; y: number } | null,
    rect: { left: number; top: number; width: number; height: number } | null,
    reducedMotion: boolean,
  ) => {
    active: boolean;
    nx: number;
    ny: number;
    strength: number;
    shiftX: number;
    shiftY: number;
    glowX: number;
    glowY: number;
    ringAngle: number;
    reducedMotion: boolean;
  };
  buildModuleSourceUrl: (ds: { repository: string; commit_sha: string }, moduleId: string) => string;
  evaluateProjectionViewState: (
    status: string,
    ds?: Record<string, unknown> | null,
    reason?: string,
  ) => { state: string; label: string; digestFull: string | null };
}

Deno.test('ABAXI Studio by Decapod Labs interactive 3D entrance, falsifiable v5.2.10 projection, cosmic expansion, component map, and mobile drawer hold', async () => {
  const [stageApi, projRaw, indexHtml, stylesCss, mainJs] = await Promise.all([
    loadBrowserScript<DarkmatterStageApi>('darkmatter-stage.js', 'DecapodDarkmatterStage'),
    Deno.readTextFile('assets/site-darkmatter-projection.json'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('main.js'),
  ]);

  const proj = JSON.parse(projRaw);
  assert(stageApi.validateProjectionBundle(proj).ok === true, 'real darkmatter v5.2.10 projection bundle must validate');
  assert(proj.datasets.site.components.length >= 40, 'site dataset must contain full exported component topology');
  assert(proj.datasets.darkmatter.components.length >= 30, 'darkmatter dataset must contain full exported component topology');

  // Negative controls on falsifiable projection bundle
  assert(!stageApi.validateProjectionBundle(null).ok, 'null projection bundle must be rejected');
  const badSha = structuredClone(proj);
  badSha.datasets.site.commit_sha = 'not-a-sha';
  assert(!stageApi.validateProjectionBundle(badSha).ok, 'invalid commit SHA must fail closed');
  const badDigest = structuredClone(proj);
  badDigest.datasets.site.overview_content_digest = 'md5:0000';
  assert(!stageApi.validateProjectionBundle(badDigest).ok, 'non-sha256 overview digest must fail closed');
  const emptyComps = structuredClone(proj);
  emptyComps.datasets.darkmatter.components = [];
  assert(!stageApi.validateProjectionBundle(emptyComps).ok, 'empty component array must fail closed');

  // Cosmic 3D radial expansion physics: equilibrium at t=0, outward 3D expansion & foreground rush at mid-scroll, material fade to 0 at t=1
  const fgPoint = { x: 180, y: -120, z: -260 };
  const eq = stageApi.computeExpansionTransform(fgPoint, 0, false);
  assert(Math.abs(eq.alpha - 1) < 1e-6 && eq.behindCamera === false && eq.scale > 1, 't=0 must preserve foreground orbital equilibrium');
  const mid = stageApi.computeExpansionTransform(fgPoint, 0.45, false);
  assert(Math.hypot(mid.sx, mid.sy) > Math.hypot(eq.sx, eq.sy) * 1.3, 'mid-scroll must expand stars radially outward in every direction');
  assert(mid.scale > eq.scale * 1.15, 'foreground objects must rush toward the viewer during gravitational release');
  assert(mid.alpha > 0.05 && mid.alpha < 0.9, 'mid-scroll must materially fade stars without a hard cutoff');
  const end = stageApi.computeExpansionTransform(fgPoint, 1, false);
  assert(end.alpha <= 0.05, 't=1 must dissolve into obsidian');
  const reduced = stageApi.computeExpansionTransform(fgPoint, 0.45, true);
  assert(Math.hypot(reduced.sx, reduced.sy) < Math.hypot(mid.sx, mid.sy), 'prefers-reduced-motion must attenuate cosmic radial motion');

  // Header hidden inside ABAXI Studio viewport at y=0, glides in once scrolled past gravity release
  const topState = stageApi.computeHeaderRevealState(0, 900);
  assert(topState.headerVisible === false && topState.interactiveGravity === true, 'header must stay hidden while inside ABAXI Studio at y=0');
  const pastState = stageApi.computeHeaderRevealState(720, 900);
  assert(pastState.headerVisible === true && pastState.interactiveGravity === false, 'header must reveal once scrolled past ABAXI Studio');

  // Homepage structure: falsifiable entry -> features -> components map -> standalone Memoria below
  const entryIdx = indexHtml.indexOf('id="darkmatter-entry"');
  const featuresIdx = indexHtml.indexOf('id="features"');
  const componentsIdx = indexHtml.indexOf('id="components"');
  const memoriaIdx = indexHtml.indexOf('id="memoria"');
  assert(entryIdx > 0 && featuresIdx > entryIdx && componentsIdx > featuresIdx && memoriaIdx > componentsIdx, 'index.html must order ABAXI Studio entrance -> features -> individual components -> standalone Memoria');

  const compSlice = indexHtml.slice(componentsIdx, memoriaIdx);
  for (const name of ['ABAXI Studio', 'Decapod', 'Memoria', 'Amnion', 'Pincher', 'Clack']) {
    assert(compSlice.includes(`<h3>${name}</h3>`), `#components must explicitly map out ${name}`);
  }

  // Site-wide mobile navigation drawer & zero-overflow responsive rules
  assert(
    mainJs.includes('dlMobileNavBtn') &&
      mainJs.includes('dlMobileNavDrawer') &&
      mainJs.includes('dl-mobile-nav-ready') &&
      stylesCss.includes('overflow-x: clip;') &&
      stylesCss.includes('touch-action: pan-y;') &&
      stylesCss.includes('.dl-mobile-nav-drawer'),
    'site-wide mobile nav drawer, native touch-action scroll safety, and overflow-x: clip must be present',
  );
});

Deno.test('#315/#317 Monumental gravitational ABAXI Studio title plane and exact static-vs-JSON projection parity hold', async () => {
  const [stageApi, projRaw, indexHtml, stylesCss] = await Promise.all([
    loadBrowserScript<DarkmatterStageApi>('darkmatter-stage.js', 'DecapodDarkmatterStage'),
    Deno.readTextFile('assets/site-darkmatter-projection.json'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
  ]);

  const proj = JSON.parse(projRaw);
  const site = proj.datasets.site;
  const shortSha = site.commit_sha.slice(0, 8);

  // Exact static/no-JS parity against authoritative exported JSON (#317 bug regression guard)
  assert(indexHtml.includes(`id="dmHudCommit">${site.repository} @ ${shortSha}</span>`), 'static #dmHudCommit must match exported JSON commit SHA');
  assert(
    indexHtml.includes(`id="dmInspectorSourceLink" href="https://github.com/${site.repository}/tree/${site.commit_sha}"`),
    'static #dmInspectorSourceLink must point to exact exported commit SHA on GitHub',
  );
  assert(!indexHtml.includes('Live projection:'), 'homepage must label pinned export honestly, never as a live continuously refreshed projection');
  assert(!indexHtml.includes('id="dmProvenanceBlock"'), 'homepage hero must omit retired #dmProvenanceBlock provenance strip');
  assert(indexHtml.includes('id="dmInspectHint"'), 'homepage hero must include separated quiet #dmInspectHint');
  const scrollCueIdx = indexHtml.indexOf('id="dmScrollCue"');
  const inspectHintIdx = indexHtml.indexOf('id="dmInspectHint"');
  assert(
    inspectHintIdx > 0 && scrollCueIdx > inspectHintIdx,
    'standalone center-bottom #dmScrollCue must be separated cleanly after #dmInspectHint',
  );

  // Monumental ABAXI Studio title plane: liberated from .dm-hero-inner, ABAXI Studio alone, luminous ivory, untouched conversion panel
  const monumentIdx = indexHtml.indexOf('id="dmMonumentPlane"');
  const heroInnerIdx = indexHtml.indexOf('class="wrap hero-inner dm-hero-inner"');
  const heroHeadingIdx = indexHtml.indexOf('id="heroHeading"');
  assert(monumentIdx > 0 && heroInnerIdx > monumentIdx && heroHeadingIdx > heroInnerIdx, 'monumental title plane must precede untouched .dm-hero-inner conversion composition');
  assert(!indexHtml.includes('class="dm-brand-lockup"'), 'legacy diminutive .dm-brand-lockup must be removed from .dm-hero-inner');
  const monumentSlice = indexHtml.slice(monumentIdx, heroInnerIdx);
  assert(!/<p\b/i.test(monumentSlice), 'monumental title plane must not place any <p> ahead of .hero-body');
  assert(
    !monumentSlice.includes('ABAXI Studio BY DECAPOD LABS') &&
      !monumentSlice.includes('dm-monument-attribution') &&
      !monumentSlice.includes('dm-monument-tagline') &&
      !monumentSlice.includes('Know your software.') &&
      monumentSlice.includes('src="/assets/abaxi-studio-wordmark.svg" alt="ABAXI Studio"'),
    'monumental title plane must present ABAXI Studio alone with no attribution, no dm-monument-tagline, and no "Know your software."',
  );
  assert(
    stylesCss.includes('.dm-monument-word-base') &&
      (await Deno.readTextFile('assets/abaxi-studio-wordmark.svg')).includes('#f0e8d7') &&
      stylesCss.includes('.dm-monument-word-specular') &&
      !stylesCss.includes('.dm-monument-tagline'),
    'monumental title must use high-luminance ivory tokens with pointer-responsive specular layer and omit retired .dm-monument-tagline styles',
  );

  // Gravitational typography field helper: at rest, pointer proximity, reduced-motion static fallback
  const rect = { left: 100, top: 80, width: 1200, height: 260 };
  const rest = stageApi.computeGravitationalTitleField(null, rect, false);
  assert(rest.active === false && rest.strength === 0 && rest.shiftX === 0 && rest.shiftY === 0, 'at rest field must be stationary');

  const hover = stageApi.computeGravitationalTitleField({ x: 860, y: 190 }, rect, false);
  assert(
    hover.active === true &&
      hover.strength > 0.25 &&
      Math.abs(hover.shiftX) <= 3.5 &&
      Math.abs(hover.shiftY) <= 3.5 &&
      hover.glowX > 55,
    `pointer proximity must produce bounded gravitational shift and local illumination: ${JSON.stringify(hover)}`,
  );

  const reduced = stageApi.computeGravitationalTitleField({ x: 860, y: 190 }, rect, true);
  assert(reduced.active === false && reduced.strength === 0 && reduced.shiftX === 0 && reduced.reducedMotion === true, 'prefers-reduced-motion must freeze gravitational typography');

  // Projection state transitions: fail-closed on failure, verified on success, exact source URL generation
  const failedState = stageApi.evaluateProjectionViewState('failed', null, 'http_500');
  assert(failedState.state === 'failed' && failedState.label.includes('fail-closed'), 'failed fetch must report fail-closed state');
  const verifiedState = stageApi.evaluateProjectionViewState('verified', site);
  assert(verifiedState.state === 'verified' && verifiedState.digestFull === site.overview_content_digest, 'verified state must expose exact overview digest');
  assert(
    stageApi.buildModuleSourceUrl(site, '.decapod/managed/specs') ===
      `https://github.com/${site.repository}/tree/${site.commit_sha}/.decapod/managed/specs`,
    'module source URL must bind to exact commit SHA',
  );
  assert(
    stageApi.buildModuleSourceUrl(site, 'repo/root') ===
      `https://github.com/${site.repository}/tree/${site.commit_sha}`,
    'repo/root source URL must resolve to repository root at exact commit SHA',
  );
});

Deno.test('#329/#316 GATE founder essay, social card, and /research/ 5-tier evidence ladder satisfy epistemic and brand gates', async () => {
  const [gateHtml, researchHtml, decapodHtml, sitemapXml, llmsTxt, gateSocialStat] = await Promise.all([
    Deno.readTextFile('gate/index.html'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('sitemap.xml'),
    Deno.readTextFile('llms.txt'),
    Deno.stat('gate/gate-social.png'),
  ]);

  assert(gateSocialStat.isFile && gateSocialStat.size > 15_000, 'gate/gate-social.png official social card must exist');
  assert(!gateHtml.includes('\u2014') && !researchHtml.includes('\u2014'), 'gate/index.html and research/index.html must contain zero U+2014 em-dashes');
  assert(!gateHtml.includes('/Users/') && !gateHtml.includes('file://'), 'gate/index.html must never leak local workstation paths');
  assert(
    gateHtml.includes('<link rel="canonical" href="https://decapodlabs.ai/gate/">') &&
      gateHtml.includes('https://decapodlabs.ai/gate/gate-social.png') &&
      gateHtml.includes('https://github.com/omnigent-ai/omnigent/discussions/19237') &&
      gateHtml.includes('e58e5f386641ca70ee6c7c0339f5dfd75494333f/docs/conformance/observed-omnigent-host-qualification-v0.199.md') &&
      gateHtml.includes('22a4c789e7883c20ea6bcda7f06f269811e11020/docs/benchmarks/issue-212-omnigent-qualification.md') &&
      gateHtml.includes('https://github.com/DecapodLabs/decapod/issues/2694') &&
      gateHtml.includes('No integration code was required in either system.') &&
      gateHtml.includes('God Bless You,<br>') &&
      gateHtml.includes('Founder, Decapod Labs') &&
      gateHtml.includes('201 passing validation checks') &&
      gateHtml.includes('Not a Databricks endorsement'),
    'gate/index.html must carry exact verified claims, immutable report URLs, founder signoff, and epistemic boundaries',
  );

  // Discovery across sitemap, llms.txt, /research/, and /decapod.html
  assert(sitemapXml.includes('<loc>https://decapodlabs.ai/gate/</loc>'), 'sitemap.xml must index /gate/');
  assert(llmsTxt.includes('https://decapodlabs.ai/gate/'), 'llms.txt must index /gate/');
  assert(researchHtml.includes('href="/gate/"') && decapodHtml.includes('href="/gate/"'), '/research/ and /decapod.html must surface /gate/');

  // #316 5-tier Evidence Classification Ladder with zero invented customer strip
  for (const tier of [
    'TIER A · RELEASED BEHAVIOR',
    'TIER B · INTERNAL DOGFOOD',
    'TIER C · SYNTHETIC CONTROLS',
    'TIER D · CROSS-HOST EVALS',
    'TIER E · EXTERNAL ADOPTION',
    'Omitted until substantiated.',
  ]) {
    assert(researchHtml.includes(tier), `research/index.html missing evidence ladder tier: ${tier}`);
  }
});
