// Mathematical, physical, visual, and product-catalog contract tests for the restored
// original-dimensions 3D ABAXI Studio constellation with gimbal-lock-free unit-quaternion
// omni-directional trackball & ballistic flick/toss physics, zero background box/ring behind
// "ABAXI Studio", dueling orange/blue amoeba letter hover spotlight, 5-step vertical hero stack,
// and Amnion built-in + Pincher 6-card symmetric 3x2 grid.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('darkmatter_marble_trackball_failed: ' + msg);
};

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface InertiaStep {
  ax: number;
  ay: number;
  az: number;
  speed: number;
  deltaAngle: number;
  deltaQuat: number[];
  active: boolean;
}

interface AmoebaLobe {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

interface AmoebaField {
  active: boolean;
  hover: number;
  mx: number;
  my: number;
  radius: number;
  surge: number;
  angle: number;
  reducedMotion: boolean;
  orange: AmoebaLobe[];
  blue: AmoebaLobe[];
}

interface DarkmatterStageApi {
  validateProjectionBundle: (bundle: unknown) => { ok: boolean; reason?: string };
  computeExpansionTransform: (p: Vec3, t: number, reduced: boolean) => { sx: number; sy: number; scale: number; alpha: number; behindCamera: boolean };
  computeHeaderRevealState: (scrollY: number, vh: number) => { progress: number; headerVisible: boolean; interactiveGravity: boolean };
  computeGravitationalTitleField: (pointer: unknown, rect: unknown, reduced: boolean) => Record<string, unknown>;
  computeAmoebaForceField: (pointerLocal: { x: number; y: number; width: number; height: number }, timeSec: number, hoverStrength: number, reducedMotion: boolean) => AmoebaField;
  computeConstellationLayout: (components: unknown[], edges: unknown[], viewportWidth: number) => Array<{ comp: { id: string }; x: number; y: number; z: number; radius: number }>;
  buildModuleSourceUrl: (ds: { repository: string; commit_sha: string }, id: string) => string;
  evaluateProjectionViewState: (status: string, ds?: unknown, reason?: string) => Record<string, unknown>;
  classifyModuleColor: (comp: Record<string, unknown>) => string;
  quatIdentity: () => number[];
  quatNormalize: (q: number[]) => number[];
  quatMultiply: (a: number[], b: number[]) => number[];
  quatFromAxisAngle: (ax: number, ay: number, az: number, angleRad: number) => number[];
  rotateVec3ByQuat: (v: Vec3 | number[], q: number[]) => Vec3 | number[];
  applyTrackballDrag: (q: number[], dx: number, dy: number, radiusPx: number) => number[];
  stepTrackballInertia: (vel: { ax: number; ay: number; az: number; speed: number }, dtSec: number, reducedMotion: boolean) => InertiaStep;
  TRACKBALL_DAMPING: number;
  TRACKBALL_MAX_SPEED: number;
}

async function loadStageApis(): Promise<{ legacy: DarkmatterStageApi; globalAlias: DarkmatterStageApi }> {
  const code = await Deno.readTextFile('darkmatter-stage.js');
  const sandbox: Record<string, unknown> = {
    URL,
    URLSearchParams,
    Map,
    Set,
  };
  const fn = new Function('globalThis', 'window', code);
  fn(sandbox, sandbox);
  const legacy = sandbox.DecapodDarkmatterStage as DarkmatterStageApi;
  const globalAlias = sandbox.__DECAPOD_DARKMATTER_STAGE as DarkmatterStageApi;
  assert(legacy && globalAlias, 'darkmatter-stage.js must export both DecapodDarkmatterStage and __DECAPOD_DARKMATTER_STAGE');
  assert(legacy === globalAlias, 'both global stage helper aliases must reference the same frozen object');
  return { legacy, globalAlias };
}

function quatLen(q: number[]): number {
  return Math.hypot(q[0], q[1], q[2], q[3]);
}

function wcagContrast(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    const rgb = [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

Deno.test('Trackball drag sign convention locks front constellation nodes strictly to user pointer in every direction', async () => {
  const { globalAlias: api } = await loadStageApis();
  const R = 360;
  const front: Vec3 = { x: 0, y: 0, z: -R };
  const q0 = api.quatIdentity();

  const qRight = api.applyTrackballDrag(q0, 120, 0, R);
  const pRight = api.rotateVec3ByQuat(front, qRight) as Vec3;
  const trRight = api.computeExpansionTransform(pRight, 0, false);
  assert(pRight.x > 80 && Math.abs(pRight.y) < 1e-6 && trRight.sx > 80, `drag right must move front point +X (got ${JSON.stringify(pRight)})`);

  const qLeft = api.applyTrackballDrag(q0, -120, 0, R);
  const pLeft = api.rotateVec3ByQuat(front, qLeft) as Vec3;
  const trLeft = api.computeExpansionTransform(pLeft, 0, false);
  assert(pLeft.x < -80 && Math.abs(pLeft.y) < 1e-6 && trLeft.sx < -80, `drag left must move front point -X (got ${JSON.stringify(pLeft)})`);

  const qDown = api.applyTrackballDrag(q0, 0, 120, R);
  const pDown = api.rotateVec3ByQuat(front, qDown) as Vec3;
  const trDown = api.computeExpansionTransform(pDown, 0, false);
  assert(pDown.y > 80 && Math.abs(pDown.x) < 1e-6 && trDown.sy > 80, `drag down must move front point +Y (got ${JSON.stringify(pDown)})`);

  const qUp = api.applyTrackballDrag(q0, 0, -120, R);
  const pUp = api.rotateVec3ByQuat(front, qUp) as Vec3;
  const trUp = api.computeExpansionTransform(pUp, 0, false);
  assert(pUp.y < -80 && Math.abs(pUp.x) < 1e-6 && trUp.sy < -80, `drag up must move front point -Y (got ${JSON.stringify(pUp)})`);

  const qUpLeft = api.applyTrackballDrag(q0, -100, -100, R);
  const pUpLeft = api.rotateVec3ByQuat(front, qUpLeft) as Vec3;
  const trUpLeft = api.computeExpansionTransform(pUpLeft, 0, false);
  assert(pUpLeft.x < -50 && pUpLeft.y < -50 && trUpLeft.sx < -50 && trUpLeft.sy < -50, `drag up-left must move front point (-X, -Y) (got ${JSON.stringify(pUpLeft)})`);

  const qUpRight = api.applyTrackballDrag(q0, 100, -100, R);
  const pUpRight = api.rotateVec3ByQuat(front, qUpRight) as Vec3;
  assert(pUpRight.x > 50 && pUpRight.y < -50, `drag up-right must move front point (+X, -Y) (got ${JSON.stringify(pUpRight)})`);

  // Upside-down screen-space lock: after flipping 180 degrees over pole, dragging right still moves visible front point right
  const qFlipped = api.quatFromAxisAngle(1, 0, 0, Math.PI);
  const visibleFrontBefore = api.rotateVec3ByQuat({ x: 0, y: 0, z: R }, qFlipped) as Vec3;
  assert(visibleFrontBefore.z < -R + 1e-6, 'flipped constellation should bring original back point to front z = -R');
  const qFlippedThenRight = api.applyTrackballDrag(qFlipped, 120, 0, R);
  const visibleFrontAfter = api.rotateVec3ByQuat({ x: 0, y: 0, z: R }, qFlippedThenRight) as Vec3;
  assert(visibleFrontAfter.x > 80, `upside-down constellation dragged right must still move visible front point +X (got ${JSON.stringify(visibleFrontAfter)})`);

  const tupleRot = api.rotateVec3ByQuat([0, 0, -R], qRight) as number[];
  assert(Array.isArray(tupleRot) && Math.abs(tupleRot[0] - pRight.x) < 1e-6, 'rotateVec3ByQuat must support [x, y, z] tuples');
});

Deno.test('Unconstrained 360-degree omni-directional revolutions stay unit-length with zero NaN and zero gimbal lock', async () => {
  const { globalAlias: api } = await loadStageApis();
  const R = 360;

  let q = api.quatIdentity();
  let minZ = Infinity;
  let maxZ = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const stepDy = (2 * Math.PI * R) / 120;
  for (let i = 0; i < 360; i++) {
    q = api.applyTrackballDrag(q, 0, stepDy, R);
    const len = quatLen(q);
    assert(Number.isFinite(len) && Math.abs(len - 1) < 1e-9, `quaternion drifted from unit length at vertical step ${i}: ${len}`);
    const pt = api.rotateVec3ByQuat({ x: 0, y: 0, z: -R }, q) as Vec3;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  assert(minZ < -R * 0.99 && maxZ > R * 0.99 && minY < -R * 0.99 && maxY > R * 0.99, 'vertical drag must sweep full 360 degrees over both poles');

  const afterVertical = api.rotateVec3ByQuat({ x: 0, y: 0, z: -R }, q) as Vec3;
  assert(Math.abs(afterVertical.z + R) < 1e-4 && Math.abs(afterVertical.y) < 1e-4, `3 full vertical turns should return to front pole (got ${JSON.stringify(afterVertical)})`);

  for (let i = 0; i < 500; i++) {
    const dx = Math.sin(i * 0.37) * 42;
    const dy = Math.cos(i * 0.53) * 39;
    q = api.applyTrackballDrag(q, dx, dy, R);
    assert(q.every((c) => Number.isFinite(c)) && Math.abs(quatLen(q) - 1) < 1e-9, `compound diagonal drag corrupted quaternion at step ${i}`);
  }
});

Deno.test('Ballistic flick/toss inertia decays monotonically, is frame-rate independent, respects reducedMotion, and stops on grab', async () => {
  const { globalAlias: api } = await loadStageApis();

  let vel = { ax: 0.6, ay: -0.8, az: 0, speed: 99 };
  let q60 = api.quatIdentity();
  let prevSpeed = Infinity;
  let totalAngle60 = 0;
  for (let i = 0; i < 180; i++) {
    const step = api.stepTrackballInertia(vel, 1 / 60, false);
    assert(step.speed <= api.TRACKBALL_MAX_SPEED + 1e-9, `toss speed must be capped at TRACKBALL_MAX_SPEED (${step.speed})`);
    assert(step.speed <= prevSpeed + 1e-12, `toss speed must decay monotonically (${step.speed} > ${prevSpeed})`);
    prevSpeed = step.speed;
    totalAngle60 += step.deltaAngle;
    q60 = api.quatNormalize(api.quatMultiply(step.deltaQuat, q60));
    vel = { ax: step.ax, ay: step.ay, az: step.az, speed: step.speed };
  }
  assert(totalAngle60 > 2.5 && totalAngle60 < 3.6, `capped toss should sweep ~3 rad organically (swept ${totalAngle60})`);
  assert(vel.speed < 0.05, `toss should settle cleanly within 3s (remaining speed ${vel.speed})`);

  let v120 = { ax: 0, ay: -1, az: 0, speed: 4.2 };
  let ang120 = 0;
  for (let i = 0; i < 120; i++) {
    const s = api.stepTrackballInertia(v120, 1 / 120, false);
    ang120 += s.deltaAngle;
    v120 = { ax: s.ax, ay: s.ay, az: s.az, speed: s.speed };
  }
  let v30 = { ax: 0, ay: -1, az: 0, speed: 4.2 };
  let ang30 = 0;
  for (let i = 0; i < 30; i++) {
    const s = api.stepTrackballInertia(v30, 1 / 30, false);
    ang30 += s.deltaAngle;
    v30 = { ax: s.ax, ay: s.ay, az: s.az, speed: s.speed };
  }
  assert(Math.abs(ang120 - ang30) < 1e-6 && Math.abs(v120.speed - v30.speed) < 1e-6, `inertia must be frame-rate independent (120fps=${ang120}, 30fps=${ang30})`);

  const reduced = api.stepTrackballInertia({ ax: 0, ay: -1, az: 0, speed: 4.5 }, 1 / 60, true);
  assert(reduced.speed === 0 && reduced.deltaAngle === 0 && reduced.active === false, 'reducedMotion=true must suppress all toss inertia');

  const grabbed = api.stepTrackballInertia({ ax: 0, ay: -1, az: 0, speed: 0 }, 1 / 60, false);
  assert(grabbed.speed === 0 && grabbed.deltaAngle === 0 && grabbed.active === false, 'braked velocity must produce zero angular motion');
});

Deno.test('Restored pre-#347 constellation dimensions, dueling orange/blue amoeba letter hover, 5-step hero stack, and 6-card 3x2 Pincher+Amnion layout hold', async () => {
  const [{ globalAlias: api }, projRaw, indexHtml, productsHtml, stylesCss, stageJs] = await Promise.all([
    loadStageApis(),
    Deno.readTextFile('assets/site-darkmatter-projection.json'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('darkmatter-stage.js'),
  ]);

  // 1. Exact pre-#347 constellation spread & depth restored across real datasets; zero marble ball or Earth graticule
  const proj = JSON.parse(projRaw);
  const desktopNodes = api.computeConstellationLayout(proj.datasets.site.components, proj.datasets.site.edges, 1440);
  const mobileNodes = api.computeConstellationLayout(proj.datasets.site.components, proj.datasets.site.edges, 390);
  const xsD = desktopNodes.map((n) => n.x);
  const ysD = desktopNodes.map((n) => n.y);
  const zsD = desktopNodes.map((n) => n.z);
  const spanXD = Math.max(...xsD) - Math.min(...xsD);
  const spanYD = Math.max(...ysD) - Math.min(...ysD);
  const spanZD = Math.max(...zsD) - Math.min(...zsD);
  const xsM = mobileNodes.map((n) => n.x);
  const spanXM = Math.max(...xsM) - Math.min(...xsM);
  assert(spanXD > 950 && spanXD < 1150, `desktop constellation X span must preserve pre-#347 spread (~1040), got ${spanXD}`);
  assert(spanYD > 540 && spanYD < 680, `desktop constellation Y span must preserve pre-#347 spread (~600), got ${spanYD}`);
  assert(spanZD > 300, `desktop constellation Z depth must preserve pre-#347 3D shell (>300), got ${spanZD}`);
  assert(spanXM > 520 && spanXM < 650, `mobile constellation X span must preserve pre-#347 spread (~580), got ${spanXM}`);
  assert(
    !stageJs.includes('drawMarbleShell') &&
      !stageJs.includes('drawMarbleGraticule') &&
      !stageJs.includes('projectPointOnSphere'),
    'darkmatter-stage.js must omit artificial marble globe shell and latitude/longitude wireframe graticule',
  );

  // 2. Zero background box/ring/canvas behind "ABAXI Studio"
  assert(!indexHtml.includes('dmTitleGravityCanvas') && !stylesCss.includes('.dm-monument-lens-canvas') && !stageJs.includes('dmTitleGravityCanvas'), 'background #dmTitleGravityCanvas ring/box canvas must be completely removed');

  // 3. Dueling orange/blue amoeba force field confined strictly inside cursor circle, deforms over time, freezes under reducedMotion
  const ptr = { x: 340, y: 60, width: 680, height: 120 };
  const idle = api.computeAmoebaForceField(ptr, 0, 0, false);
  const t0 = api.computeAmoebaForceField(ptr, 0.2, 1, false);
  const t1 = api.computeAmoebaForceField(ptr, 1.4, 1, false);
  const r0 = api.computeAmoebaForceField(ptr, 0.2, 1, true);
  const r1 = api.computeAmoebaForceField(ptr, 2.8, 1, true);

  assert(idle.active === false && t0.active === true, 'amoeba spotlight must stay inactive at hover=0 and active at hover=1');
  assert(t0.orange.length === 3 && t0.blue.length === 3, 'amoeba field must drive 3 orange and 3 blue coupled force lobes');
  for (const lobe of [...t0.orange, ...t0.blue, ...t1.orange, ...t1.blue]) {
    const dist = Math.hypot(lobe.x - ptr.x, lobe.y - ptr.y);
    assert(dist <= t0.radius * 0.75, `amoeba lobe must remain strictly confined inside circular hover arena (dist=${dist}, R=${t0.radius})`);
  }
  const movedOrange = Math.hypot(t1.orange[0].x - t0.orange[0].x, t1.orange[0].y - t0.orange[0].y);
  const movedBlue = Math.hypot(t1.blue[0].x - t0.blue[0].x, t1.blue[0].y - t0.blue[0].y);
  assert(movedOrange > 12 && movedBlue > 12, `orange and blue amoeba forces must actively push/pull over time (orange=${movedOrange}, blue=${movedBlue})`);
  assert(
    Math.abs(r0.orange[0].x - r1.orange[0].x) < 1e-6 && Math.abs(r0.blue[0].x - r1.blue[0].x) < 1e-6,
    'prefers-reduced-motion must freeze amoeba hover field at a calm static snapshot',
  );
  assert(
    stylesCss.includes('mask: url("/assets/abaxi-studio-wordmark.svg") center / contain no-repeat;') &&
      stylesCss.includes('-webkit-mask: url("/assets/abaxi-studio-wordmark.svg")') &&
      stylesCss.includes('rgba(255, 106, 43') &&
      stylesCss.includes('rgba(56, 189, 248'),
    'styles.css must clip the confined circular orange/blue amoeba strictly to .dm-monument-word-specular letterforms',
  );

  // 4. Exact 5-step vertical hero order + 2-button row with WCAG AA >= 5:1 deep burnt-orange ABAXI Studio Pro CTA
  const hero = indexHtml.match(/<section\b[^>]*\bid="darkmatter-entry"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
  const idxMonument = hero.indexOf('id="dmMonumentPlane"');
  const idxCopybar = hero.indexOf('dm-hero-copybar');
  const idxHeading = hero.indexOf('id="heroHeading"');
  const idxActions = hero.indexOf('dm-hero-actions');
  const idxScrollCue = hero.indexOf('id="dmScrollCue"');
  assert(
    idxMonument > 0 && idxCopybar > idxMonument && idxHeading > idxCopybar && idxActions > idxHeading && idxScrollCue > idxActions,
    'hero must follow exact 5-step vertical flow: ABAXI Studio -> copybar -> heading/body -> 2-button row -> scroll arrow',
  );
  const actionsSlice = hero.match(/<div class="hero-actions dm-hero-actions">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const actionLinks = [...actionsSlice.matchAll(/<a\b[^>]*>/g)];
  assert(hero.includes('href="https://abaxistudio.com/">Open ABAXI Studio') && actionLinks.length === 2, `hero CTA row must contain exactly 2 controls in addition to the studio launch link (found ${actionLinks.length})`);
  assert(!actionsSlice.includes('Install ABAXI Studio'), 'hero CTA row must not duplicate Install ABAXI Studio button');
  const proBtnBg = stylesCss.match(/\.btn-dm-pro\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? '';
  assert(proBtnBg.length === 7 && wcagContrast('#ffffff', proBtnBg) >= 5.0, `.btn-dm-pro (${proBtnBg}) with #ffffff ink must pass WCAG AA >= 5:1`);

  // 5. Amnion available through the local host & standalone + Pincher with official claw icon in 6-card 3x2 grid & products.html
  for (const icon of ['assets/icons/pincher.png', 'assets/icons/pincher.webp']) {
    const stat = await Deno.stat(icon);
    assert(stat.isFile && stat.size > 1000, `official Pincher claw icon must exist and be non-empty: ${icon}`);
  }
  const compSection = indexHtml.match(/<section\b[^>]*\bid="components"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
  const compCards = [...compSection.matchAll(/<article class="dm-component-card/g)];
  assert(compCards.length === 6, `#components must render 6 cards in a symmetric 3x2 desktop grid (found ${compCards.length})`);
  assert(
    compSection.includes('TERMINAL UI · LOCAL HOST &amp; STANDALONE') &&
      compSection.includes('AGENT RUNTIME · LOCAL HOST &amp; STANDALONE') &&
      compSection.includes('/assets/icons/pincher.webp') &&
      compSection.includes('/assets/icons/pincher.png') &&
      compSection.includes('cargo install pincher') &&
      compSection.includes('https://github.com/DecapodLabs/pincher'),
    'index.html #components must show Amnion built-in/standalone and Pincher card with official claw icon',
  );
  assert(
    productsHtml.includes('id="amnion"') &&
      productsHtml.includes('id="pincher"') &&
      productsHtml.includes('TERMINAL UI · LOCAL HOST &amp; STANDALONE') &&
      productsHtml.includes('AGENT RUNTIME · LOCAL HOST &amp; STANDALONE') &&
      productsHtml.includes('/assets/icons/pincher.webp') &&
      productsHtml.includes('/assets/icons/pincher.png'),
    'products.html must include Amnion built-in/standalone and Pincher with official claw icon',
  );

  // Cache-bust tokens, grab cursor ergonomics, and zero U+2014 em-dashes
  assert(
    indexHtml.includes('darkmatter-stage.js?v=20261225-molecular') &&
      indexHtml.includes('styles.css?v=20261225-molecular') &&
      productsHtml.includes('/styles.css?v=20261225-molecular'),
    'index.html and products.html must advance cache-bust tokens to ?v=20261225-molecular',
  );
  assert(
    stylesCss.includes('cursor: grab;') &&
      stylesCss.includes('#darkmatter-entry.hero-stage.is-dragging') &&
      stylesCss.includes('cursor: grabbing !important;'),
    'styles.css must expose grab/grabbing cursor ergonomics on #darkmatter-entry',
  );
  assert(
    !stageJs.includes('\u2014') && !stylesCss.includes('\u2014') && !indexHtml.includes('\u2014') && !productsHtml.includes('\u2014'),
    'zero U+2014 em-dashes across darkmatter-stage.js, styles.css, index.html, and products.html',
  );
});
