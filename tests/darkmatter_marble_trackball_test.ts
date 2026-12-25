// Mathematical & physical contract tests for the zoomed-out 3D Darkmatter marble,
// gimbal-lock-free unit-quaternion trackball, and Google-Earth ballistic toss physics.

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

interface MarbleStageApi {
  validateProjectionBundle: (bundle: unknown) => { ok: boolean; reason?: string };
  computeExpansionTransform: (p: Vec3, t: number, reduced: boolean) => { sx: number; sy: number; scale: number; alpha: number; behindCamera: boolean };
  computeHeaderRevealState: (scrollY: number, vh: number) => { progress: number; headerVisible: boolean; interactiveGravity: boolean };
  computeGravitationalTitleField: (pointer: unknown, rect: unknown, reduced: boolean) => Record<string, unknown>;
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
  projectPointOnSphere: (nx: number, ny: number, degree: number, hash: number, radius: number) => Vec3 & { shellFrac: number };
  TRACKBALL_DAMPING: number;
  TRACKBALL_MAX_SPEED: number;
}

async function loadStageApis(): Promise<{ legacy: MarbleStageApi; globalAlias: MarbleStageApi }> {
  const code = await Deno.readTextFile('darkmatter-stage.js');
  const sandbox: Record<string, unknown> = {
    URL,
    URLSearchParams,
    Map,
    Set,
  };
  const fn = new Function('globalThis', 'window', code);
  fn(sandbox, sandbox);
  const legacy = sandbox.DecapodDarkmatterStage as MarbleStageApi;
  const globalAlias = sandbox.__DECAPOD_DARKMATTER_STAGE as MarbleStageApi;
  assert(legacy && globalAlias, 'darkmatter-stage.js must export both DecapodDarkmatterStage and __DECAPOD_DARKMATTER_STAGE');
  assert(legacy === globalAlias, 'both global stage helper aliases must reference the same frozen object');
  return { legacy, globalAlias };
}

function quatLen(q: number[]): number {
  return Math.hypot(q[0], q[1], q[2], q[3]);
}

Deno.test('Trackball drag sign convention locks front hemisphere strictly to user pointer in every direction', async () => {
  const { globalAlias: api } = await loadStageApis();
  const R = 240;
  // In computeExpansionTransform, depth = baseCameraZ + z (760 + z), so front hemisphere is z < 0.
  const front: Vec3 = { x: 0, y: 0, z: -R };
  const q0 = api.quatIdentity();

  // 1. Drag RIGHT (dx > 0, dy = 0): front point MUST move RIGHT (+X screen)
  const qRight = api.applyTrackballDrag(q0, 120, 0, R);
  const pRight = api.rotateVec3ByQuat(front, qRight) as Vec3;
  const trRight = api.computeExpansionTransform(pRight, 0, false);
  assert(pRight.x > 80 && Math.abs(pRight.y) < 1e-6 && trRight.sx > 80, `drag right must move front point +X (got ${JSON.stringify(pRight)})`);

  // 2. Drag LEFT (dx < 0, dy = 0): front point MUST move LEFT (-X screen)
  const qLeft = api.applyTrackballDrag(q0, -120, 0, R);
  const pLeft = api.rotateVec3ByQuat(front, qLeft) as Vec3;
  const trLeft = api.computeExpansionTransform(pLeft, 0, false);
  assert(pLeft.x < -80 && Math.abs(pLeft.y) < 1e-6 && trLeft.sx < -80, `drag left must move front point -X (got ${JSON.stringify(pLeft)})`);

  // 3. Drag DOWN (dx = 0, dy > 0): front point MUST move DOWN (+Y screen)
  const qDown = api.applyTrackballDrag(q0, 0, 120, R);
  const pDown = api.rotateVec3ByQuat(front, qDown) as Vec3;
  const trDown = api.computeExpansionTransform(pDown, 0, false);
  assert(pDown.y > 80 && Math.abs(pDown.x) < 1e-6 && trDown.sy > 80, `drag down must move front point +Y (got ${JSON.stringify(pDown)})`);

  // 4. Drag UP (dx = 0, dy < 0): front point MUST move UP (-Y screen)
  const qUp = api.applyTrackballDrag(q0, 0, -120, R);
  const pUp = api.rotateVec3ByQuat(front, qUp) as Vec3;
  const trUp = api.computeExpansionTransform(pUp, 0, false);
  assert(pUp.y < -80 && Math.abs(pUp.x) < 1e-6 && trUp.sy < -80, `drag up must move front point -Y (got ${JSON.stringify(pUp)})`);

  // 5. Drag UP-LEFT (dx < 0, dy < 0): front point MUST move UP-LEFT (-X, -Y screen)
  const qUpLeft = api.applyTrackballDrag(q0, -100, -100, R);
  const pUpLeft = api.rotateVec3ByQuat(front, qUpLeft) as Vec3;
  const trUpLeft = api.computeExpansionTransform(pUpLeft, 0, false);
  assert(pUpLeft.x < -50 && pUpLeft.y < -50 && trUpLeft.sx < -50 && trUpLeft.sy < -50, `drag up-left must move front point (-X, -Y) (got ${JSON.stringify(pUpLeft)})`);

  // 6. Drag UP-RIGHT (dx > 0, dy < 0): front point MUST move UP-RIGHT (+X, -Y screen)
  const qUpRight = api.applyTrackballDrag(q0, 100, -100, R);
  const pUpRight = api.rotateVec3ByQuat(front, qUpRight) as Vec3;
  assert(pUpRight.x > 50 && pUpRight.y < -50, `drag up-right must move front point (+X, -Y) (got ${JSON.stringify(pUpRight)})`);

  // 7. Upside-down orientation check (pre-multiplication screen-space lock):
  // Flip the marble 180 degrees over the pole so the original back point (0, 0, +R) now sits in front at (0, 0, -R).
  // Dragging RIGHT must STILL move that visible front point RIGHT (+X), never inverted!
  const qFlipped = api.quatFromAxisAngle(1, 0, 0, Math.PI);
  const visibleFrontBefore = api.rotateVec3ByQuat({ x: 0, y: 0, z: R }, qFlipped) as Vec3;
  assert(visibleFrontBefore.z < -R + 1e-6, 'flipped marble should bring original back point to front z = -R');
  const qFlippedThenRight = api.applyTrackballDrag(qFlipped, 120, 0, R);
  const visibleFrontAfter = api.rotateVec3ByQuat({ x: 0, y: 0, z: R }, qFlippedThenRight) as Vec3;
  assert(visibleFrontAfter.x > 80, `upside-down marble dragged right must still move visible front point +X (got ${JSON.stringify(visibleFrontAfter)})`);

  // 8. Tuple [x, y, z] support in rotateVec3ByQuat
  const tupleRot = api.rotateVec3ByQuat([0, 0, -R], qRight) as number[];
  assert(Array.isArray(tupleRot) && Math.abs(tupleRot[0] - pRight.x) < 1e-6, 'rotateVec3ByQuat must support [x, y, z] tuples');
});

Deno.test('Unconstrained 360-degree omni-directional revolutions stay unit-length with zero NaN and zero gimbal lock', async () => {
  const { globalAlias: api } = await loadStageApis();
  const R = 220;

  // Sweep 3 full vertical revolutions (6 * PI radians) straight over the north & south poles
  let q = api.quatIdentity();
  let minZ = Infinity;
  let maxZ = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const stepDy = (2 * Math.PI * R) / 120; // 120 steps per full 360-degree turn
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

  // Return to starting front vector after exact 3 full revolutions
  const afterVertical = api.rotateVec3ByQuat({ x: 0, y: 0, z: -R }, q) as Vec3;
  assert(Math.abs(afterVertical.z + R) < 1e-4 && Math.abs(afterVertical.y) < 1e-4, `3 full vertical turns should return to front pole (got ${JSON.stringify(afterVertical)})`);

  // Sweep 500 compound diagonal & mixed-axis drags to prove zero NaN, zero clamping, and exact norm preservation
  for (let i = 0; i < 500; i++) {
    const dx = Math.sin(i * 0.37) * 42;
    const dy = Math.cos(i * 0.53) * 39;
    q = api.applyTrackballDrag(q, dx, dy, R);
    assert(q.every((c) => Number.isFinite(c)) && Math.abs(quatLen(q) - 1) < 1e-9, `compound diagonal drag corrupted quaternion at step ${i}`);
  }
});

Deno.test('Google-Earth ballistic toss inertia decays monotonically, is frame-rate independent, respects reducedMotion, and stops on grab', async () => {
  const { globalAlias: api } = await loadStageApis();

  // 1. Speed capping and monotonic decay over 3 seconds at 60fps
  let vel = { ax: 0.6, ay: -0.8, az: 0, speed: 99 }; // Exceeds cap; must clamp cleanly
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

  // 2. Frame-rate independence: 120fps vs 30fps over 1.0s produce identical swept angle & final speed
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

  // 3. reducedMotion=true immediately suppresses toss coasting
  const reduced = api.stepTrackballInertia({ ax: 0, ay: -1, az: 0, speed: 4.5 }, 1 / 60, true);
  assert(reduced.speed === 0 && reduced.deltaAngle === 0 && reduced.active === false, 'reducedMotion=true must suppress all toss inertia');

  // 4. Zeroed velocity (catch & brake on grab) yields zero motion
  const grabbed = api.stepTrackballInertia({ ax: 0, ay: -1, az: 0, speed: 0 }, 1 / 60, false);
  assert(grabbed.speed === 0 && grabbed.deltaAngle === 0 && grabbed.active === false, 'braked velocity must produce zero angular motion');
});

Deno.test('Zoomed-out 3D marble projection maps real dataset components cleanly onto spherical shells and preserves cache-bust & #345/#346 contracts', async () => {
  const [{ globalAlias: api }, projRaw, indexHtml, stylesCss, stageJs] = await Promise.all([
    loadStageApis(),
    Deno.readTextFile('assets/site-darkmatter-projection.json'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('darkmatter-stage.js'),
  ]);

  const proj = JSON.parse(projRaw);
  const marbleR = 270;
  for (const key of ['site', 'darkmatter'] as const) {
    const ds = proj.datasets[key];
    let frontCount = 0;
    let backCount = 0;
    for (let i = 0; i < ds.components.length; i++) {
      const c = ds.components[i];
      const nx = ((i % 7) / 6) * 2 - 1;
      const ny = (Math.floor(i / 7) / Math.max(1, Math.floor(ds.components.length / 7))) * 2 - 1;
      const p = api.projectPointOnSphere(nx, ny, i % 10, i * 2654435761, marbleR);
      const rad = Math.hypot(p.x, p.y, p.z);
      assert(rad >= marbleR * 0.65 && rad <= marbleR * 1.03, `${key} component ${c.id} fell outside zoomed-out marble shell (${rad})`);
      if (p.z < 0) frontCount++;
      else backCount++;
    }
    assert(frontCount > 0 && backCount > 0, `${key} marble must populate both front and back hemispheres`);
  }

  assert(
    indexHtml.includes('darkmatter-stage.js?v=20261225-marble') &&
      indexHtml.includes('styles.css?v=20261225-marble'),
    'index.html must advance cache-bust tokens to ?v=20261225-marble',
  );
  assert(
    stylesCss.includes('cursor: grab;') &&
      stylesCss.includes('#darkmatter-entry.hero-stage.is-dragging') &&
      stylesCss.includes('cursor: grabbing !important;'),
    'styles.css must expose grab/grabbing cursor ergonomics on #darkmatter-entry',
  );
  assert(
    !stageJs.includes('\u2014') && !stylesCss.includes('\u2014') && !indexHtml.includes('\u2014'),
    'zero U+2014 em-dashes across darkmatter-stage.js, styles.css, and index.html',
  );
});
