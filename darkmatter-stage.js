(() => {
  "use strict";

  const PROJECTION_URL = "/assets/site-darkmatter-projection.json";
  const LAYER_COLORS = Object.freeze({
    governance: "#ff5a36",
    spec: "#ff6b47",
    docs: "#95a8ff",
    research: "#a8b8ff",
    test: "#38f2c2",
    workflow: "#4ee6c0",
    runtime: "#38bdf8",
    ui: "#5ccbff",
    default: "#38bdf8",
  });

  function classifyModuleColor(comp) {
    const id = String((comp && comp.id) || "").toLowerCase();
    const layer = String((comp && comp.layer) || "").toLowerCase();
    if (id.startsWith(".decapod") || layer.includes("govern") || id.includes("assurance") || id.includes("trust")) {
      return LAYER_COLORS.governance;
    }
    if (id.startsWith("docs") || id.startsWith("research") || id.includes("memoria") || id.startsWith("specs")) {
      return LAYER_COLORS.docs;
    }
    if (id.startsWith("test") || id.startsWith(".github") || id.startsWith("scripts")) {
      return LAYER_COLORS.test;
    }
    if (id.includes("darkmatter") || id.includes("admin") || id.includes("cmd/") || id.includes("internal/")) {
      return LAYER_COLORS.runtime;
    }
    return LAYER_COLORS.default;
  }

  function hashString32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function validateProjectionBundle(bundle) {
    if (!bundle || typeof bundle !== "object") {
      return { ok: false, reason: "missing_bundle" };
    }
    if (bundle.schema_version !== "decapodlabs.site-darkmatter-projection.v1") {
      return { ok: false, reason: "invalid_schema_version" };
    }
    if (bundle.source_schema !== "darkmatter.structural_projection.bundle.v1") {
      return { ok: false, reason: "invalid_source_schema" };
    }
    if (!/^darkmatter\/\d+\.\d+\.\d+/.test(String(bundle.producer_version || ""))) {
      return { ok: false, reason: "invalid_producer_version" };
    }
    if (!bundle.datasets || typeof bundle.datasets !== "object") {
      return { ok: false, reason: "missing_datasets" };
    }
    const keys = Object.keys(bundle.datasets);
    if (!keys.includes("site") || !keys.includes("darkmatter")) {
      return { ok: false, reason: "missing_required_datasets" };
    }
    for (const key of keys) {
      const ds = bundle.datasets[key];
      if (!ds || typeof ds !== "object") return { ok: false, reason: "invalid_dataset_" + key };
      if (!/^[0-9a-f]{40}$/.test(String(ds.commit_sha || ""))) {
        return { ok: false, reason: "invalid_commit_sha_" + key };
      }
      if (!/^[0-9a-f]{40}$/.test(String(ds.tree_sha || ""))) {
        return { ok: false, reason: "invalid_tree_sha_" + key };
      }
      if (!/^sha256:[0-9a-f]{64}$/.test(String(ds.overview_content_digest || ""))) {
        return { ok: false, reason: "invalid_digest_" + key };
      }
      if (!Array.isArray(ds.components) || ds.components.length === 0) {
        return { ok: false, reason: "empty_components_" + key };
      }
      if (!Array.isArray(ds.edges)) {
        return { ok: false, reason: "invalid_edges_" + key };
      }
      if (ds.component_count !== ds.components.length || ds.edge_count !== ds.edges.length) {
        return { ok: false, reason: "count_mismatch_" + key };
      }
    }
    return { ok: true, reason: "verified" };
  }

  // True 3D Hubble-style cosmic expansion & gravity release transform.
  // At progress=0, objects remain in gravitational orbital equilibrium.
  // As progress increases 0 -> 1, objects detach and accelerate outward along their 3D vector:
  // foreground objects (z < 0) rush toward the camera (scale grows as camera depth shrinks),
  // lateral/polar objects flare outward in every direction, deep objects recede, and luminance fades materially.
  function computeExpansionTransform(point, progress, reducedMotion) {
    const t = clamp(Number(progress) || 0, 0, 1);
    const x0 = Number(point.x) || 0;
    const y0 = Number(point.y) || 0;
    const z0 = Number(point.z) || 0;
    const focal = 680;
    const baseCameraZ = 760;

    if (reducedMotion) {
      const zRel = Math.max(120, baseCameraZ + z0);
      const scale = focal / zRel;
      return {
        sx: x0 * scale,
        sy: y0 * scale,
        scale,
        alpha: clamp(1 - t * 1.15, 0, 1),
        streak: 0,
        behindCamera: false,
      };
    }

    const detach = smoothstep(0.0, 0.24, t);
    const expand = Math.pow(t, 1.52);

    // 3D radial direction vector from the estate center, biased so foreground stars come right at you
    const len = Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0) || 1;
    const dx = x0 / len;
    const dy = y0 / len;
    const dz = z0 / len;

    // Radial Hubble expansion in all 3 axes + camera forward drift through foreground shell
    const radialBoost = 1 + expand * 2.85 + detach * 0.14;
    const vx = x0 * radialBoost + dx * expand * 420;
    const vy = y0 * radialBoost + dy * expand * 340 - expand * 90;
    const vz = z0 * (1 + expand * 2.15) + dz * expand * 320 - expand * 460;

    const depth = baseCameraZ + vz;
    if (depth <= 28) {
      return {
        sx: vx * 24,
        sy: vy * 24,
        scale: 12,
        alpha: 0,
        streak: expand,
        behindCamera: true,
      };
    }

    const scale = focal / depth;
    const nearClipFade = smoothstep(28, 170, depth);
    const materialFade = Math.pow(clamp(1 - t * 0.96, 0, 1), 1.32);
    const alpha = clamp(nearClipFade * materialFade, 0, 1);

    return {
      sx: vx * scale,
      sy: vy * scale,
      scale,
      alpha,
      streak: clamp(expand * (scale * 0.85), 0, 1.8),
      behindCamera: false,
    };
  }

  function computeHeaderRevealState(scrollY, viewportHeight) {
    const vh = Math.max(320, Number(viewportHeight) || 800);
    const y = Math.max(0, Number(scrollY) || 0);
    const progress = clamp(y / (vh * 1.08), 0, 1);
    const headerVisible = progress >= 0.54;
    const interactiveGravity = progress < 0.16;
    return {
      progress,
      headerVisible,
      interactiveGravity,
    };
  }

  // Deterministic gravitational-light typography field for the monumental Darkmatter title plane.
  // Pointer proximity induces a local specular illumination / Einstein-ring lensing highlight and
  // ultra-restrained spatial mass shift (<= 3.5px, zero layout shift). Under prefers-reduced-motion
  // or when pointer is absent, the title remains static, sharp, and luminous at rest.
  function computeGravitationalTitleField(pointer, rect, reducedMotion) {
    const base = {
      active: false,
      nx: 0,
      ny: 0,
      strength: 0,
      shiftX: 0,
      shiftY: 0,
      glowX: 50,
      glowY: 50,
      ringAngle: 0,
      reducedMotion: Boolean(reducedMotion),
    };
    if (reducedMotion || !pointer || !rect || !(rect.width > 0) || !(rect.height > 0)) {
      return base;
    }
    const px = Number(pointer.x);
    const py = Number(pointer.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return base;

    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const rx = Math.max(rect.width * 0.62, 160);
    const ry = Math.max(rect.height * 1.15, 110);
    const dx = (px - cx) / rx;
    const dy = (py - cy) / ry;
    const radial = Math.sqrt(dx * dx + dy * dy);
    const strength = clamp(1 - smoothstep(0.12, 1.35, radial), 0, 1);
    if (strength <= 0.005) return base;

    const nx = clamp((px - cx) / (rect.width * 0.5), -1, 1);
    const ny = clamp((py - cy) / (rect.height * 0.5), -1, 1);
    const glowX = clamp(((px - rect.left) / rect.width) * 100, 4, 96);
    const glowY = clamp(((py - rect.top) / rect.height) * 100, 8, 92);
    // Gentle gravitational pull toward mass center (subtle counter-shift <= 3.5px)
    const shiftX = Number((-nx * 3.4 * strength).toFixed(2));
    const shiftY = Number((-ny * 2.2 * strength).toFixed(2));
    const ringAngle = Number(Math.atan2(py - cy, px - cx).toFixed(4));

    return {
      active: true,
      nx: Number(nx.toFixed(4)),
      ny: Number(ny.toFixed(4)),
      strength: Number(strength.toFixed(4)),
      shiftX,
      shiftY,
      glowX: Number(glowX.toFixed(2)),
      glowY: Number(glowY.toFixed(2)),
      ringAngle,
      reducedMotion: false,
    };
  }

  function buildModuleSourceUrl(ds, moduleId) {
    if (!ds || !ds.repository || !ds.commit_sha) return "https://github.com/DecapodLabs/decapodlabs.github.io";
    const base = `https://github.com/${ds.repository}/tree/${ds.commit_sha}`;
    const clean = String(moduleId || "").trim().replace(/^\/+|\/+$/g, "");
    if (!clean || clean === "repo/root") return base;
    return `${base}/${clean.split("/").map(encodeURIComponent).join("/")}`;
  }

  function evaluateProjectionViewState(status, ds, reason) {
    if (status === "verified" && ds) {
      return {
        state: "verified",
        label: "Pinned export (verified)",
        counts: `${ds.component_count} modules · ${ds.edge_count} edges · ${ds.producer_version}`,
        commit: `${ds.repository} @ ${ds.commit_sha.slice(0, 8)}`,
        digestShort: ds.overview_content_digest.slice(0, 23) + "…",
        digestFull: ds.overview_content_digest,
        sourceUrl: buildModuleSourceUrl(ds, ""),
      };
    }
    if (status === "loading") {
      return {
        state: "loading",
        label: "Loading pinned export…",
        counts: null,
        commit: null,
        digestShort: null,
        digestFull: null,
        sourceUrl: null,
      };
    }
    if (status === "failed") {
      return {
        state: "failed",
        label: "Projection unavailable (fail-closed)",
        reason: reason || "fetch_or_validation_failed",
        counts: "Static topology not verified against live JSON fetch",
        commit: "Unverified projection state",
        digestShort: "unverified",
        digestFull: "Projection JSON could not be loaded or validated; inspect /assets/site-darkmatter-projection.json directly.",
        sourceUrl: "https://github.com/DecapodLabs/decapodlabs.github.io",
      };
    }
    return {
      state: "static_fallback",
      label: "Pinned export (static fallback)",
      counts: null,
      commit: null,
      digestShort: null,
      digestFull: null,
      sourceUrl: null,
    };
  }

  const TRACKBALL_DAMPING = 1.75;
  const TRACKBALL_MAX_SPEED = 5.5;
  const TRACKBALL_MIN_SPEED = 0.008;

  function quatIdentity() {
    return [1, 0, 0, 0];
  }

  function quatNormalize(q) {
    if (!Array.isArray(q) || q.length < 4) return [1, 0, 0, 0];
    const w = Number(q[0]) || 0;
    const x = Number(q[1]) || 0;
    const y = Number(q[2]) || 0;
    const z = Number(q[3]) || 0;
    const len = Math.hypot(w, x, y, z);
    if (!(len > 1e-12) || !Number.isFinite(len)) return [1, 0, 0, 0];
    const inv = 1 / len;
    return [w * inv, x * inv, y * inv, z * inv];
  }

  function quatMultiply(a, b) {
    const aw = Number(a && a[0]) || 0;
    const ax = Number(a && a[1]) || 0;
    const ay = Number(a && a[2]) || 0;
    const az = Number(a && a[3]) || 0;
    const bw = Number(b && b[0]) || 0;
    const bx = Number(b && b[1]) || 0;
    const by = Number(b && b[2]) || 0;
    const bz = Number(b && b[3]) || 0;
    return [
      aw * bw - ax * bx - ay * by - az * bz,
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
    ];
  }

  function quatFromAxisAngle(ax, ay, az, angleRad) {
    const x = Number(ax) || 0;
    const y = Number(ay) || 0;
    const z = Number(az) || 0;
    const angle = Number(angleRad) || 0;
    const norm = Math.hypot(x, y, z);
    if (!(norm > 1e-12) || Math.abs(angle) < 1e-12) return [1, 0, 0, 0];
    const half = angle * 0.5;
    const s = Math.sin(half) / norm;
    return quatNormalize([Math.cos(half), x * s, y * s, z * s]);
  }

  function rotateVec3ByQuat(v, q) {
    const uq = quatNormalize(q);
    const w = uq[0];
    const qx = uq[1];
    const qy = uq[2];
    const qz = uq[3];
    const isArray = Array.isArray(v);
    const vx = Number(isArray ? v[0] : v && v.x) || 0;
    const vy = Number(isArray ? v[1] : v && v.y) || 0;
    const vz = Number(isArray ? v[2] : v && v.z) || 0;

    // Exact Rodrigues quaternion vector rotation: v' = v + w * t + (q_v x t), t = 2 * (q_v x v)
    const tx = 2 * (qy * vz - qz * vy);
    const ty = 2 * (qz * vx - qx * vz);
    const tz = 2 * (qx * vy - qy * vx);
    const rx = vx + w * tx + (qy * tz - qz * ty);
    const ry = vy + w * ty + (qz * tx - qx * tz);
    const rz = vz + w * tz + (qx * ty - qy * tx);

    return isArray ? [rx, ry, rz] : { x: rx, y: ry, z: rz };
  }

  // Screen-space Google-Earth trackball rotation.
  // Coordinate convention matches computeExpansionTransform:
  //   +X right, +Y down, +Z into screen (front hemisphere faces viewer at z < 0).
  // Axis a = (+dy, -dx, 0) satisfies a x (0, 0, -R) = (+R*dx, +R*dy, 0), so dragging
  // right moves front points right (+X), dragging down moves front points down (+Y),
  // and pre-multiplying dq * q keeps drag locked to screen directions at any orientation.
  function applyTrackballDrag(q, dx, dy, radiusPx) {
    const base = quatNormalize(q);
    const ddx = Number(dx) || 0;
    const ddy = Number(dy) || 0;
    const dist = Math.hypot(ddx, ddy);
    if (!(dist > 1e-9)) return base;
    const safeRadius = Math.max(40, Number(radiusPx) || 220);
    const angle = dist / safeRadius;
    const dq = quatFromAxisAngle(ddy / dist, -ddx / dist, 0, angle);
    return quatNormalize(quatMultiply(dq, base));
  }

  // Frame-rate-independent analytical exponential damping for Google-Earth ballistic toss physics.
  function stepTrackballInertia(vel, dtSec, reducedMotion) {
    const dt = Math.max(0, Number(dtSec) || 0);
    const rawAx = Number(vel && (Array.isArray(vel.axis) ? vel.axis[0] : vel.ax)) || 0;
    const rawAy = Number(vel && (Array.isArray(vel.axis) ? vel.axis[1] : vel.ay)) || 0;
    const rawAz = Number(vel && (Array.isArray(vel.axis) ? vel.axis[2] : vel.az)) || 0;
    const axisLen = Math.hypot(rawAx, rawAy, rawAz);
    const ax = axisLen > 1e-9 ? rawAx / axisLen : 0;
    const ay = axisLen > 1e-9 ? rawAy / axisLen : 1;
    const az = axisLen > 1e-9 ? rawAz / axisLen : 0;

    if (reducedMotion || !(axisLen > 1e-9)) {
      return {
        ax,
        ay,
        az,
        speed: 0,
        deltaAngle: 0,
        deltaQuat: quatIdentity(),
        active: false,
      };
    }

    const v0 = clamp(Number(vel && vel.speed) || 0, 0, TRACKBALL_MAX_SPEED);
    if (v0 <= TRACKBALL_MIN_SPEED) {
      return {
        ax,
        ay,
        az,
        speed: 0,
        deltaAngle: 0,
        deltaQuat: quatIdentity(),
        active: false,
      };
    }
    if (dt === 0) {
      return {
        ax,
        ay,
        az,
        speed: v0,
        deltaAngle: 0,
        deltaQuat: quatIdentity(),
        active: true,
      };
    }

    const decay = Math.exp(-TRACKBALL_DAMPING * dt);
    const v1 = v0 * decay;
    const deltaAngle = (v0 * (1 - decay)) / TRACKBALL_DAMPING;
    const nextSpeed = v1 <= TRACKBALL_MIN_SPEED ? 0 : v1;
    const deltaQuat = quatFromAxisAngle(ax, ay, az, deltaAngle);

    return {
      ax,
      ay,
      az,
      speed: nextSpeed,
      deltaAngle,
      deltaQuat,
      active: nextSpeed > 0,
    };
  }

  // Deterministic equal-area spherical marble projection for real repository components.
  // Preserves architectural cluster proximity from (nx, ny) while stratifying shell radius
  // by degree so high-connectivity hubs sit on the luminous outer rim and leaf modules add
  // interior 3D crystalline volume inside the zoomed-out orb.
  function projectPointOnSphere(nx, ny, degree, hash, marbleRadius) {
    const rBase = Math.max(40, Number(marbleRadius) || 240);
    const h = (Number(hash) || 0) >>> 0;
    const lonJitter = (((h & 255) / 255) - 0.5) * 0.26;
    const latJitter = ((((h >> 8) & 255) / 255) - 0.5) * 0.14;
    const radJitter = ((((h >> 16) & 255) / 255) - 0.5) * 0.06;

    const lon = clamp(Number(nx) || 0, -1, 1) * Math.PI * 0.96 + lonJitter;
    const sinLat = clamp((Number(ny) || 0) * 0.88 + latJitter, -0.94, 0.94);
    const cosLat = Math.sqrt(Math.max(0, 1 - sinLat * sinLat));

    const degNorm = clamp(Math.log2(1 + Math.max(0, Number(degree) || 0)) / 5, 0, 1);
    const shellFrac = clamp(0.72 + degNorm * 0.28 + radJitter, 0.66, 1.02);
    const r = rBase * shellFrac;

    return {
      x: r * cosLat * Math.sin(lon),
      y: r * sinLat,
      z: -r * cosLat * Math.cos(lon),
      shellFrac,
    };
  }

  // Export deterministic helpers for automated Deno verification & browser inspection.
  let runtimeStateReader = null;
  const stageApi = Object.freeze({
    validateProjectionBundle,
    computeExpansionTransform,
    computeHeaderRevealState,
    computeGravitationalTitleField,
    buildModuleSourceUrl,
    evaluateProjectionViewState,
    classifyModuleColor,
    quatIdentity,
    quatNormalize,
    quatMultiply,
    quatFromAxisAngle,
    rotateVec3ByQuat,
    applyTrackballDrag,
    stepTrackballInertia,
    projectPointOnSphere,
    TRACKBALL_DAMPING,
    TRACKBALL_MAX_SPEED,
    getStageState() {
      return typeof runtimeStateReader === "function" ? runtimeStateReader() : null;
    },
  });
  globalThis.DecapodDarkmatterStage = stageApi;
  globalThis.__DECAPOD_DARKMATTER_STAGE = stageApi;

  // Exit cleanly in non-DOM test runtimes.
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const stageSection = document.getElementById("darkmatter-entry");
  const canvas = document.getElementById("dmSpatialCanvas");
  const navHeader = document.querySelector("header.nav");
  if (!stageSection || !canvas) return;

  const ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
  if (!ctx) return;

  const reducedMotionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : { matches: false };

  document.body.classList.add("has-dm-stage");

  const hudDatasetBtns = Array.from(document.querySelectorAll("[data-dm-dataset]"));
  const hudViewBtns = Array.from(document.querySelectorAll("[data-dm-view]"));
  const hudCommitEl = document.getElementById("dmHudCommit");
  const hudCountEl = document.getElementById("dmHudCounts");
  const hudDigestEl = document.getElementById("dmHudDigest");
  const provenanceBlockEl = document.getElementById("dmProvenanceBlock");
  const projectionStateEl = document.getElementById("dmProjectionState");
  const sourceRevLinkEl = document.getElementById("dmSourceRevLink");
  const pinnedShaInlineEl = document.getElementById("dmPinnedShaInline");
  const copyExportBtn = document.getElementById("dmCopyExportBtn");
  const matrixOverlay = document.getElementById("dmMatrixOverlay");
  const matrixGridEl = document.getElementById("dmMatrixGrid");
  const inspectorEl = document.getElementById("dmInspector");
  const inspectorCloseBtn = document.getElementById("dmInspectorClose");
  const inspectorIdEl = document.getElementById("dmInspectorId");
  const inspectorMetaEl = document.getElementById("dmInspectorMeta");
  const inspectorEdgesEl = document.getElementById("dmInspectorEdges");
  const inspectorProofEl = document.getElementById("dmInspectorProof");
  const inspectorSourceLinkEl = document.getElementById("dmInspectorSourceLink");
  const inspectorCopyBtn = document.getElementById("dmInspectorCopyBtn");
  const stageFieldWrap = document.getElementById("dmFieldBackdrop");
  const stageHudEl = document.getElementById("dmHudBar");
  const inspectHintEl = document.getElementById("dmInspectHint");
  const stageScrollCue = document.getElementById("dmScrollCue");
  const monumentPlaneEl = document.getElementById("dmMonumentPlane");
  const monumentWordEl = document.getElementById("dmMonumentWord");
  const titleGravityCanvas = document.getElementById("dmTitleGravityCanvas");
  const titleGravityCtx =
    titleGravityCanvas && typeof titleGravityCanvas.getContext === "function"
      ? titleGravityCanvas.getContext("2d")
      : null;
  const heroInnerEl = stageSection.querySelector(".hero-inner");

  const INITIAL_ORIENTATION = quatNormalize(
    quatMultiply(
      quatFromAxisAngle(1, 0, 0, -0.22),
      quatFromAxisAngle(0, -1, 0, -0.32),
    ),
  );
  const AMBIENT_AXIS = (() => {
    const ax = 0.14;
    const ay = -0.986;
    const az = 0.088;
    const n = Math.hypot(ax, ay, az);
    return [ax / n, ay / n, az / n];
  })();
  const AMBIENT_SPIN_SPEED = 0.068;
  const INTERACTIVE_EXCLUDE_SELECTOR =
    "a, button, input, textarea, select, .dl-copybar, .dm-hud-bar, .dm-inspector, .dm-matrix-overlay, .dm-scroll-cue";

  function buildMarbleGraticule() {
    const parallels = [-60, -30, 0, 30, 60];
    const meridians = [0, 30, 60, 90, 120, 150];
    const segments = 72;
    const rings = [];

    for (const deg of parallels) {
      const lat = (deg * Math.PI) / 180;
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const lon = (i / segments) * Math.PI * 2;
        pts.push({
          x: cosLat * Math.sin(lon),
          y: sinLat,
          z: -cosLat * Math.cos(lon),
        });
      }
      rings.push({ kind: deg === 0 ? "equator" : "parallel", pts });
    }

    for (const deg of meridians) {
      const lon = (deg * Math.PI) / 180;
      const sinLon = Math.sin(lon);
      const cosLon = Math.cos(lon);
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        pts.push({
          x: cosT * sinLon,
          y: sinT,
          z: -cosT * cosLon,
        });
      }
      rings.push({ kind: deg === 0 ? "prime" : "meridian", pts });
    }

    return rings;
  }

  const MARBLE_GRATICULE = buildMarbleGraticule();

  const state = {
    bundle: null,
    datasetKey: "site",
    viewMode: "constellation",
    nodes: [],
    edges: [],
    stars: [],
    hoveredId: null,
    selectedId: null,
    orientation: INITIAL_ORIENTATION.slice(),
    starOrientation: INITIAL_ORIENTATION.slice(),
    spinVel: { ax: 0, ay: -1, az: 0, speed: 0 },
    dragOmega: { x: 0, y: 0, z: 0 },
    marbleRadius: 250,
    scrollProgress: 0,
    smoothProgress: 0,
    width: window.innerWidth || 1280,
    height: window.innerHeight || 800,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    dragging: false,
    activePointerId: null,
    activePointerType: null,
    dragLastX: 0,
    dragLastY: 0,
    dragLastTime: 0,
    lastActiveMoveTime: 0,
    dragDistance: 0,
    dragMoved: false,
    time: 0,
    lastFrameMs: 0,
    rafId: 0,
    gravityTarget: { active: false, strength: 0, shiftX: 0, shiftY: 0, glowX: 50, glowY: 50, ringAngle: 0 },
    gravityCurrent: { strength: 0, shiftX: 0, shiftY: 0, glowX: 50, glowY: 50, ringAngle: 0 },
    gravityWidth: 0,
    gravityHeight: 0,
    gravityRaf: 0,
  };

  runtimeStateReader = () => ({
    orientation: state.orientation.slice(),
    spinVel: {
      ax: state.spinVel.ax,
      ay: state.spinVel.ay,
      az: state.spinVel.az,
      speed: state.spinVel.speed,
    },
    dragging: state.dragging,
    marbleRadius: state.marbleRadius,
    datasetKey: state.datasetKey,
    viewMode: state.viewMode,
    nodeCount: state.nodes.length,
    edgeCount: state.edges.length,
    selectedId: state.selectedId,
    hoveredId: state.hoveredId,
    scrollProgress: state.scrollProgress,
    dragDistance: state.dragDistance,
  });

  function applyProjectionUiState(status, ds, reason) {
    const view = evaluateProjectionViewState(status, ds, reason);
    if (provenanceBlockEl) {
      provenanceBlockEl.setAttribute("data-projection-state", view.state);
    }
    if (projectionStateEl) {
      projectionStateEl.textContent = view.label;
    }
    if (view.state === "verified" && ds) {
      if (hudCommitEl) hudCommitEl.textContent = view.commit;
      if (hudCountEl) hudCountEl.textContent = view.counts;
      if (hudDigestEl) {
        hudDigestEl.textContent = view.digestShort;
        hudDigestEl.title = view.digestFull;
      }
      if (sourceRevLinkEl) {
        sourceRevLinkEl.href = view.sourceUrl;
        sourceRevLinkEl.textContent = `Source @ ${ds.commit_sha.slice(0, 8)} ↗`;
      }
      if (pinnedShaInlineEl) {
        pinnedShaInlineEl.textContent = ds.commit_sha.slice(0, 8);
      }
      if (copyExportBtn) {
        copyExportBtn.dataset.cmd = ds.reproduce_command;
        copyExportBtn.textContent = "Copy export cmd";
      }
    } else if (view.state === "failed") {
      if (hudCommitEl) hudCommitEl.textContent = view.commit;
      if (hudCountEl) hudCountEl.textContent = view.counts;
      if (hudDigestEl) {
        hudDigestEl.textContent = view.digestShort;
        hudDigestEl.title = view.digestFull;
      }
      state.nodes = [];
      state.edges = [];
    }
  }

  // Dedicated isolated decorative gravitational-light canvas for the monumental title plane.
  // Renders warm ivory/silver lensing horizon arcs & subtle orbital starlight dust, visually
  // distinct from the electric-blue/coral/mint repository architecture graph behind it.
  function resizeTitleGravityCanvas() {
    if (!titleGravityCanvas || !titleGravityCtx || !monumentPlaneEl) return;
    const rect = monumentPlaneEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.gravityWidth = w;
    state.gravityHeight = h;
    titleGravityCanvas.width = Math.round(w * dpr);
    titleGravityCanvas.height = Math.round(h * dpr);
    titleGravityCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTitleGravityField();
  }

  function drawTitleGravityField() {
    if (!titleGravityCtx || !monumentPlaneEl) return;
    const w = state.gravityWidth;
    const h = state.gravityHeight;
    if (!(w > 0 && h > 0)) return;
    const g = state.gravityCurrent;
    const reduced = Boolean(reducedMotionQuery.matches);

    titleGravityCtx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const rx = Math.min(w * 0.44, 520);
    const ry = Math.max(h * 0.34, 48);

    // Keep monumental title completely silent at rest (zero visual box/ring noise);
    // awaken warm-ivory Einstein-ring lensing arc only on pointer proximity.
    if (!reduced && g.strength > 0.015) {
      const lx = (g.glowX / 100) * w;
      const ly = (g.glowY / 100) * h;

      // Subtle horizon ellipse emerging solely under pointer proximity
      titleGravityCtx.save();
      titleGravityCtx.translate(cx + g.shiftX * 0.65, cy + g.shiftY * 0.65);
      titleGravityCtx.strokeStyle = `rgba(247, 244, 236, ${(0.18 * g.strength).toFixed(3)})`;
      titleGravityCtx.lineWidth = 1;
      titleGravityCtx.beginPath();
      titleGravityCtx.ellipse(0, 0, rx, ry, -0.025, 0, Math.PI * 2);
      titleGravityCtx.stroke();
      titleGravityCtx.restore();

      // Soft warm starlight caustic halo behind the lettering (strictly atmospheric, zero glyph blur)
      const grad = titleGravityCtx.createRadialGradient(lx, ly, 4, lx, ly, Math.min(w * 0.32, 320));
      grad.addColorStop(0, `rgba(255, 252, 242, ${(0.14 * g.strength).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(232, 226, 210, ${(0.055 * g.strength).toFixed(3)})`);
      grad.addColorStop(1, "rgba(232, 226, 210, 0)");
      titleGravityCtx.fillStyle = grad;
      titleGravityCtx.fillRect(0, 0, w, h);

      // Focused curved gravitational lensing arc tangent to pointer bearing around the title mass
      const arcSpan = 0.62 + g.strength * 0.45;
      titleGravityCtx.save();
      titleGravityCtx.translate(cx + g.shiftX, cy + g.shiftY);
      titleGravityCtx.strokeStyle = `rgba(255, 252, 244, ${(0.42 * g.strength).toFixed(3)})`;
      titleGravityCtx.lineWidth = 1.4;
      titleGravityCtx.beginPath();
      titleGravityCtx.ellipse(0, 0, rx, ry, -0.025, g.ringAngle - arcSpan * 0.5, g.ringAngle + arcSpan * 0.5);
      titleGravityCtx.stroke();

      // Subtle warm-ivory orbital micro-filaments curving around the mass rim
      for (let i = -2; i <= 2; i++) {
        const a = g.ringAngle + i * 0.24;
        const ox = Math.cos(a) * rx * (1 + Math.abs(i) * 0.03);
        const oy = Math.sin(a) * ry * (1 + Math.abs(i) * 0.03);
        const dotAlpha = (0.52 - Math.abs(i) * 0.1) * g.strength;
        titleGravityCtx.fillStyle = `rgba(255, 253, 245, ${Math.max(0.05, dotAlpha).toFixed(3)})`;
        titleGravityCtx.beginPath();
        titleGravityCtx.arc(ox, oy, i === 0 ? 2.1 : 1.35, 0, Math.PI * 2);
        titleGravityCtx.fill();
      }
      titleGravityCtx.restore();
    }

    // Apply crisp CSS custom properties to the monumental title plane (zero layout shift)
    monumentPlaneEl.style.setProperty("--dm-gx", g.glowX.toFixed(2) + "%");
    monumentPlaneEl.style.setProperty("--dm-gy", g.glowY.toFixed(2) + "%");
    monumentPlaneEl.style.setProperty("--dm-g-strength", g.strength.toFixed(4));
    monumentPlaneEl.style.setProperty("--dm-shift-x", g.shiftX.toFixed(2) + "px");
    monumentPlaneEl.style.setProperty("--dm-shift-y", g.shiftY.toFixed(2) + "px");
  }

  function stepTitleGravity() {
    state.gravityRaf = 0;
    const t = state.gravityTarget;
    const c = state.gravityCurrent;
    const ease = 0.16;
    c.strength += (t.strength - c.strength) * ease;
    c.shiftX += (t.shiftX - c.shiftX) * ease;
    c.shiftY += (t.shiftY - c.shiftY) * ease;
    c.glowX += (t.glowX - c.glowX) * ease;
    c.glowY += (t.glowY - c.glowY) * ease;
    // Shortest-angle interpolation for lensing arc orientation
    let da = t.ringAngle - c.ringAngle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    c.ringAngle += da * ease;

    drawTitleGravityField();

    const delta =
      Math.abs(t.strength - c.strength) +
      Math.abs(t.shiftX - c.shiftX) * 0.1 +
      Math.abs(t.shiftY - c.shiftY) * 0.1 +
      Math.abs(t.glowX - c.glowX) * 0.01 +
      Math.abs(t.glowY - c.glowY) * 0.01;
    // 0Hz idle guarantee: stop scheduling frames once converged!
    if (delta > 0.002) {
      state.gravityRaf = window.requestAnimationFrame(stepTitleGravity);
    } else {
      c.strength = t.strength;
      c.shiftX = t.shiftX;
      c.shiftY = t.shiftY;
      c.glowX = t.glowX;
      c.glowY = t.glowY;
      c.ringAngle = t.ringAngle;
      drawTitleGravityField();
    }
  }

  function scheduleTitleGravityStep() {
    if (!state.gravityRaf) {
      state.gravityRaf = window.requestAnimationFrame(stepTitleGravity);
    }
  }

  function updateTitleGravityFromPointer(clientX, clientY) {
    if (!monumentPlaneEl) return;
    const rect = monumentPlaneEl.getBoundingClientRect();
    const field = computeGravitationalTitleField(
      { x: clientX, y: clientY },
      rect,
      Boolean(reducedMotionQuery.matches),
    );
    state.gravityTarget = field;
    scheduleTitleGravityStep();
  }

  function resetTitleGravity() {
    state.gravityTarget = {
      active: false,
      strength: 0,
      shiftX: 0,
      shiftY: 0,
      glowX: 50,
      glowY: 50,
      ringAngle: state.gravityCurrent.ringAngle,
    };
    scheduleTitleGravityStep();
  }

  function computeMarbleRadius(w, h) {
    return Math.min(w, h) * (w < 640 ? 0.27 : 0.30);
  }

  function buildAmbientStars() {
    const count = state.width < 640 ? 120 : 220;
    const minShell = Math.max(320, state.marbleRadius * 1.48);
    const stars = [];
    for (let i = 0; i < count; i++) {
      const h1 = hashString32("dm-star-a-" + i);
      const h2 = hashString32("dm-star-b-" + i);
      const h3 = hashString32("dm-star-c-" + i);
      const theta = ((h1 % 3600) / 3600) * Math.PI * 2;
      const phi = Math.acos(2 * ((h2 % 10000) / 10000) - 1);
      const radius = minShell + ((h3 % 1000) / 1000) * 560;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.cos(phi) * 0.88;
      const z = radius * Math.sin(phi) * Math.sin(theta) + 40;
      const tintPick = h1 % 10;
      const color =
        tintPick === 0
          ? "#ff7a59"
          : tintPick <= 2
            ? "#95a8ff"
            : tintPick <= 6
              ? "#7dd3fc"
              : "#e2e8f0";
      stars.push({
        x,
        y,
        z,
        size: 0.65 + ((h2 % 100) / 100) * 1.45,
        baseAlpha: 0.14 + ((h3 % 100) / 100) * 0.38,
        twinklePhase: (h1 % 628) / 100,
        color,
      });
    }
    state.stars = stars;
  }

  function buildNodesForDataset(key) {
    if (!state.bundle || !state.bundle.datasets[key]) return;
    const ds = state.bundle.datasets[key];
    state.datasetKey = key;
    state.marbleRadius = computeMarbleRadius(state.width, state.height);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of ds.components) {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const degreeMap = new Map();
    for (const e of ds.edges) {
      degreeMap.set(e.from, (degreeMap.get(e.from) || 0) + 1);
      degreeMap.set(e.to, (degreeMap.get(e.to) || 0) + 1);
    }

    const sizeScale = state.width < 640 ? 0.8 : 0.94;
    state.nodes = ds.components.map((comp) => {
      const nx = ((comp.x - minX) / spanX - 0.5) * 2;
      const ny = ((comp.y - minY) / spanY - 0.5) * 2;
      const h = hashString32(comp.id);
      const deg = degreeMap.get(comp.id) || 0;
      const pt = projectPointOnSphere(nx, ny, deg, h, state.marbleRadius);
      const radius = clamp(
        (2.8 + Math.log2(Math.max(1, comp.mass || 1)) * 1.05 + Math.min(deg * 0.2, 2.5)) * sizeScale,
        2.6,
        9.4,
      );
      return {
        comp,
        degree: deg,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        shellFrac: pt.shellFrac,
        radius,
        color: classifyModuleColor(comp),
        rotX: pt.x,
        rotY: pt.y,
        rotZ: pt.z,
        depthNorm: 0,
        screenX: 0,
        screenY: 0,
        screenR: 4,
        screenAlpha: 1,
      };
    });

    const nodeById = new Map(state.nodes.map((n) => [n.comp.id, n]));
    state.edges = ds.edges
      .map((edge) => ({
        edge,
        a: nodeById.get(edge.from) || null,
        b: nodeById.get(edge.to) || null,
      }))
      .filter((pair) => pair.a && pair.b);

    applyProjectionUiState("verified", ds);

    for (const btn of hudDatasetBtns) {
      const active = btn.getAttribute("data-dm-dataset") === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    state.selectedId = null;
    closeInspector();
    renderMatrix(ds);
  }

  function renderMatrix(ds) {
    if (!matrixGridEl || !ds) return;
    const deg = new Map();
    for (const e of ds.edges) {
      deg.set(e.from, (deg.get(e.from) || 0) + (e.evidence_count || 1));
      deg.set(e.to, (deg.get(e.to) || 0) + (e.evidence_count || 1));
    }
    const top = [...ds.components]
      .sort((a, b) => (deg.get(b.id) || 0) - (deg.get(a.id) || 0) || b.mass - a.mass)
      .slice(0, state.width < 640 ? 8 : 12);

    const edgeWeight = new Map();
    for (const e of ds.edges) {
      edgeWeight.set(e.from + "->" + e.to, e);
    }

    const table = document.createElement("table");
    table.className = "dm-matrix-table";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.textContent = "Module";
    headRow.appendChild(corner);
    for (const col of top) {
      const th = document.createElement("th");
      th.textContent = col.id.split("/").pop() || col.id;
      th.title = col.id;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const row of top) {
      const tr = document.createElement("tr");
      const rowTh = document.createElement("th");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dm-matrix-label-btn";
      btn.textContent = row.id;
      btn.addEventListener("click", () => {
        setViewMode("constellation");
        selectModule(row.id);
      });
      rowTh.appendChild(btn);
      tr.appendChild(rowTh);

      for (const col of top) {
        const td = document.createElement("td");
        if (row.id === col.id) {
          td.className = "is-diag";
          td.textContent = "·";
        } else {
          const hit = edgeWeight.get(row.id + "->" + col.id);
          if (hit) {
            const reciprocal = edgeWeight.has(col.id + "->" + row.id);
            td.className = reciprocal ? "is-cycle" : "is-edge";
            td.textContent = String(hit.evidence_count || 1);
            td.title = `${row.id} -> ${col.id} (${hit.kind}, ${hit.evidence_count} refs)`;
          }
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    matrixGridEl.replaceChildren(table);
  }

  function setViewMode(mode) {
    state.viewMode = mode === "matrix" ? "matrix" : "constellation";
    for (const btn of hudViewBtns) {
      const active = btn.getAttribute("data-dm-view") === state.viewMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    if (matrixOverlay) {
      matrixOverlay.hidden = state.viewMode !== "matrix";
    }
  }

  function selectModule(id) {
    const node = state.nodes.find((n) => n.comp.id === id);
    if (!node || !inspectorEl) return;
    state.selectedId = id;
    const ds = state.bundle.datasets[state.datasetKey];
    const comp = node.comp;

    if (inspectorIdEl) inspectorIdEl.textContent = comp.id;
    if (inspectorMetaEl) {
      const lang = comp.language ? `${comp.language} · ` : "";
      inspectorMetaEl.textContent = `${lang}layer: ${comp.layer} · ${comp.file_count} files · mass ${comp.mass} · stability ${Math.round(comp.stability_score * 100)}%`;
    }
    if (inspectorEdgesEl) {
      const outgoing = ds.edges.filter((e) => e.from === comp.id);
      const incoming = ds.edges.filter((e) => e.to === comp.id);
      const list = document.createElement("ul");
      list.className = "dm-inspector-edge-list";
      const combined = [
        ...outgoing.slice(0, 4).map((e) => ({ dir: "out", text: `→ ${e.to} (${e.kind}, ${e.evidence_count})` })),
        ...incoming.slice(0, 4).map((e) => ({ dir: "in", text: `← ${e.from} (${e.kind}, ${e.evidence_count})` })),
      ];
      if (combined.length === 0) {
        const li = document.createElement("li");
        li.textContent = "Zero recorded direct edges in this overview slice.";
        list.appendChild(li);
      } else {
        for (const item of combined) {
          const li = document.createElement("li");
          li.className = item.dir === "out" ? "is-out" : "is-in";
          li.textContent = item.text;
          list.appendChild(li);
        }
      }
      inspectorEdgesEl.replaceChildren(list);
    }
    if (inspectorProofEl) {
      inspectorProofEl.textContent = `commit ${ds.commit_sha.slice(0, 10)} · tree ${ds.tree_sha.slice(0, 10)} · ${ds.overview_content_digest.slice(0, 22)}…`;
      inspectorProofEl.title = ds.overview_content_digest;
    }
    if (inspectorSourceLinkEl) {
      inspectorSourceLinkEl.href = buildModuleSourceUrl(ds, comp.id);
      inspectorSourceLinkEl.textContent = `Source @ ${ds.commit_sha.slice(0, 8)} ↗`;
    }
    if (inspectorCopyBtn) {
      inspectorCopyBtn.dataset.cmd = ds.reproduce_command;
      inspectorCopyBtn.textContent = "Copy verify command";
    }
    inspectorEl.hidden = false;
    if (inspectHintEl) inspectHintEl.classList.add("is-inspected");
  }

  function closeInspector() {
    state.selectedId = null;
    if (inspectorEl) inspectorEl.hidden = true;
    if (inspectHintEl) inspectHintEl.classList.remove("is-inspected");
  }

  function resize() {
    state.width = window.innerWidth || 1280;
    state.height = window.innerHeight || 800;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.marbleRadius = computeMarbleRadius(state.width, state.height);
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    canvas.style.width = state.width + "px";
    canvas.style.height = state.height + "px";
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildAmbientStars();
    resizeTitleGravityCanvas();
    if (state.bundle) {
      buildNodesForDataset(state.datasetKey);
    }
  }

  function syncScrollState() {
    const res = computeHeaderRevealState(window.scrollY || 0, state.height);
    state.scrollProgress = res.progress;

    if (navHeader) {
      navHeader.classList.toggle("is-dm-revealed", res.headerVisible);
      navHeader.setAttribute("aria-hidden", res.headerVisible ? "false" : "true");
    }
    if (stageFieldWrap) {
      stageFieldWrap.classList.toggle("is-released", !res.interactiveGravity);
    }
    if (stageHudEl) {
      const hudOpacity = clamp(1 - res.progress * 3.1, 0, 1);
      stageHudEl.style.opacity = String(hudOpacity);
      stageHudEl.style.transform = `translate3d(0, ${(-res.progress * 26).toFixed(1)}px, 0)`;
      stageHudEl.style.pointerEvents = hudOpacity > 0.25 ? "auto" : "none";
    }
    if (stageScrollCue) {
      const cueOpacity = clamp(1 - res.progress * 4.5, 0, 1);
      stageScrollCue.style.opacity = String(cueOpacity);
      stageScrollCue.style.pointerEvents = cueOpacity > 0.2 ? "auto" : "none";
    }
    if (inspectHintEl) {
      inspectHintEl.style.opacity = String(clamp(1 - res.progress * 3.8, 0, 1));
    }
    if (monumentPlaneEl && !reducedMotionQuery.matches) {
      const titleFade = clamp(1 - Math.max(0, res.progress - 0.08) * 1.65, 0, 1);
      const titleLift = -res.progress * 44;
      const titleScale = 1 + res.progress * 0.055;
      monumentPlaneEl.style.opacity = String(titleFade);
      monumentPlaneEl.style.transform = `translate3d(0, ${titleLift.toFixed(1)}px, 0) scale(${titleScale.toFixed(4)})`;
    }
    if (heroInnerEl && !reducedMotionQuery.matches) {
      const heroFade = clamp(1 - Math.max(0, res.progress - 0.14) * 1.45, 0, 1);
      const heroLift = -res.progress * 32;
      heroInnerEl.style.opacity = String(heroFade);
      heroInnerEl.style.transform = `translate3d(0, ${heroLift.toFixed(1)}px, 0)`;
    }
    if (!res.interactiveGravity && state.selectedId) {
      closeInspector();
    }
  }

  function drawMarbleShell(cx, cy, marbleR, t, reduced) {
    const shellFade = Math.pow(clamp(1 - t * 1.18, 0, 1), 1.25);
    if (shellFade <= 0.004) return;

    const expand = reduced ? 0 : Math.pow(t, 1.52);
    const effectiveR = marbleR * (1 + expand * 2.15);
    const camZ = Math.max(120, 760 - (reduced ? 0 : expand * 420));
    const focal = 680;
    // Exact perspective silhouette radius of sphere of radius effectiveR at distance camZ
    const denom = Math.sqrt(Math.max(900, camZ * camZ - effectiveR * effectiveR));
    const screenR = clamp((focal * effectiveR) / denom, 24, Math.max(state.width, state.height) * 1.6);

    ctx.save();
    // 1. Soft obsidian-sapphire Fresnel outer atmosphere halo
    const haloGrad = ctx.createRadialGradient(cx, cy, screenR * 0.86, cx, cy, screenR * 1.32);
    haloGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.16 * shellFade).toFixed(3)})`);
    haloGrad.addColorStop(0.42, `rgba(37, 99, 235, ${(0.075 * shellFade).toFixed(3)})`);
    haloGrad.addColorStop(1, "rgba(5, 7, 13, 0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, screenR * 1.32, 0, Math.PI * 2);
    ctx.fill();

    // 2. Dark crystal marble body with subtle upper-left orbital limb shading & Fresnel edge glow
    const bodyGrad = ctx.createRadialGradient(
      cx - screenR * 0.34,
      cy - screenR * 0.36,
      screenR * 0.08,
      cx,
      cy,
      screenR,
    );
    bodyGrad.addColorStop(0, `rgba(22, 46, 82, ${(0.32 * shellFade).toFixed(3)})`);
    bodyGrad.addColorStop(0.55, `rgba(7, 13, 28, ${(0.56 * shellFade).toFixed(3)})`);
    bodyGrad.addColorStop(0.88, `rgba(14, 34, 64, ${(0.44 * shellFade).toFixed(3)})`);
    bodyGrad.addColorStop(0.97, `rgba(56, 189, 248, ${(0.20 * shellFade).toFixed(3)})`);
    bodyGrad.addColorStop(1, `rgba(125, 211, 252, ${(0.28 * shellFade).toFixed(3)})`);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, screenR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Delicate crisp spherical silhouette hairline
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.30 * shellFade).toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(cx, cy, screenR, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Subtle upper-left specular glass crescent inside the marble limb
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.16 * shellFade).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, screenR - 1.5, -Math.PI * 0.84, -Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  function drawMarbleGraticulePass(cx, cy, marbleR, q, t, reduced, pass) {
    const graticuleFade = clamp(1 - t * 1.4, 0, 1);
    if (graticuleFade <= 0.01) return;

    const isFront = pass === "front";
    ctx.save();
    for (let r = 0; r < MARBLE_GRATICULE.length; r++) {
      const ring = MARBLE_GRATICULE[r];
      const isMajor = ring.kind === "equator" || ring.kind === "prime";
      const baseAlpha = isFront
        ? isMajor
          ? 0.25
          : 0.145
        : isMajor
          ? 0.075
          : 0.042;
      ctx.strokeStyle =
        ring.kind === "equator"
          ? `rgba(125, 211, 252, ${(baseAlpha * graticuleFade).toFixed(3)})`
          : `rgba(96, 165, 250, ${(baseAlpha * graticuleFade).toFixed(3)})`;
      ctx.lineWidth = isFront ? (isMajor ? 1.05 : 0.72) : 0.6;

      let prev = null;
      let prevRotZ = 0;
      ctx.beginPath();
      let drawing = false;

      for (let i = 0; i < ring.pts.length; i++) {
        const u = ring.pts[i];
        const rot = rotateVec3ByQuat(
          { x: u.x * marbleR, y: u.y * marbleR, z: u.z * marbleR },
          q,
        );
        const tr = computeExpansionTransform(rot, t, reduced);
        const sx = cx + tr.sx;
        const sy = cy + tr.sy;

        if (prev && !tr.behindCamera && !prev.behindCamera) {
          const midZ = (prevRotZ + rot.z) * 0.5;
          const inPass = isFront ? midZ < 0 : midZ >= 0;
          if (inPass) {
            if (!drawing) {
              ctx.moveTo(prev.sx, prev.sy);
              drawing = true;
            }
            ctx.lineTo(sx, sy);
          } else {
            drawing = false;
          }
        } else {
          drawing = false;
        }
        prev = { sx, sy, behindCamera: tr.behindCamera };
        prevRotZ = rot.z;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderFrame(nowMs) {
    const ts = typeof nowMs === "number" && nowMs > 0 ? nowMs : performance.now();
    const dtSec = state.lastFrameMs > 0 ? clamp((ts - state.lastFrameMs) / 1000, 0.001, 0.05) : 1 / 60;
    state.lastFrameMs = ts;

    const reduced = Boolean(reducedMotionQuery.matches);
    state.time += reduced ? dtSec * 0.12 : dtSec * 0.4;
    state.smoothProgress += (state.scrollProgress - state.smoothProgress) * (reduced ? 0.35 : 0.14);
    if (Math.abs(state.scrollProgress - state.smoothProgress) < 0.0004) {
      state.smoothProgress = state.scrollProgress;
    }

    const t = state.smoothProgress;
    const w = state.width;
    const h = state.height;
    const cx = w * 0.5;
    const cy = h * (w < 640 ? 0.44 : 0.47);
    const marbleR = state.marbleRadius;

    ctx.clearRect(0, 0, w, h);

    // If completely expanded & dissolved past the field, keep canvas cost near zero
    if (t >= 0.995) {
      state.rafId = window.requestAnimationFrame(renderFrame);
      return;
    }

    // Update quaternion physics: drag decay while held still, ballistic toss coasting after release,
    // or gentle planetary ambient rotation at rest (never snapping back, zero gimbal lock).
    if (state.dragging) {
      const idleMs = performance.now() - state.lastActiveMoveTime;
      if (idleMs > 36) {
        const holdDecay = Math.exp(-12 * dtSec);
        state.dragOmega.x *= holdDecay;
        state.dragOmega.y *= holdDecay;
        state.dragOmega.z *= holdDecay;
      }
    } else if (!reduced) {
      const stepped = stepTrackballInertia(state.spinVel, dtSec, false);
      if (stepped.deltaAngle > 0) {
        state.orientation = quatNormalize(quatMultiply(stepped.deltaQuat, state.orientation));
        const starDq = quatFromAxisAngle(stepped.ax, stepped.ay, stepped.az, stepped.deltaAngle * 0.28);
        state.starOrientation = quatNormalize(quatMultiply(starDq, state.starOrientation));
      }
      state.spinVel = { ax: stepped.ax, ay: stepped.ay, az: stepped.az, speed: stepped.speed };

      // Smoothly blend gentle Earth-like planetary drift once toss settles
      const ambientWeight = clamp(1 - stepped.speed / 0.35, 0, 1) * (1 - t);
      if (ambientWeight > 0.01) {
        const ambAngle = AMBIENT_SPIN_SPEED * ambientWeight * dtSec;
        const ambDq = quatFromAxisAngle(AMBIENT_AXIS[0], AMBIENT_AXIS[1], AMBIENT_AXIS[2], ambAngle);
        state.orientation = quatNormalize(quatMultiply(ambDq, state.orientation));
        const starAmbDq = quatFromAxisAngle(AMBIENT_AXIS[0], AMBIENT_AXIS[1], AMBIENT_AXIS[2], ambAngle * 0.25);
        state.starOrientation = quatNormalize(quatMultiply(starAmbDq, state.starOrientation));
      }
    } else if (state.spinVel.speed > 0) {
      state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
    }

    // 1. Deep surrounding cosmic starfield rotating in subtle 3D parallax with the marble
    for (let i = 0; i < state.stars.length; i++) {
      const s = state.stars[i];
      const rot = rotateVec3ByQuat(s, state.starOrientation);
      const tr = computeExpansionTransform(rot, t, reduced);
      if (tr.behindCamera || tr.alpha <= 0.01) continue;
      const px = cx + tr.sx;
      const py = cy + tr.sy;
      if (px < -80 || px > w + 80 || py < -80 || py > h + 80) continue;

      const twinkle = reduced ? 1 : 0.78 + 0.22 * Math.sin(state.time * 4.5 + s.twinklePhase);
      const alpha = s.baseAlpha * tr.alpha * twinkle;
      const r = clamp(s.size * tr.scale * 1.02, 0.5, 4.8);

      if (tr.streak > 0.08) {
        const vx = px - cx;
        const vy = py - cy;
        const dist = Math.sqrt(vx * vx + vy * vy) || 1;
        const streakLen = Math.min(48, tr.streak * (dist * 0.085 + 6));
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = Math.max(0.65, r * 0.65);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - (vx / dist) * streakLen, py - (vy / dist) * streakLen);
        ctx.stroke();
      }

      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 2. Zoomed-out obsidian-sapphire marble body, limb shading & Fresnel atmosphere halo
    drawMarbleShell(cx, cy, marbleR, t, reduced);

    // 3. Back-hemisphere rotated latitude & meridian filaments
    drawMarbleGraticulePass(cx, cy, marbleR, state.orientation, t, reduced, "back");

    // 4. Project all real Darkmatter module nodes using the exact unit-quaternion orientation
    const activeFocusId = state.selectedId || state.hoveredId;
    const connectedIds = new Set();
    if (activeFocusId) {
      connectedIds.add(activeFocusId);
      for (const pair of state.edges) {
        if (pair.a.comp.id === activeFocusId) connectedIds.add(pair.b.comp.id);
        if (pair.b.comp.id === activeFocusId) connectedIds.add(pair.a.comp.id);
      }
    }

    const projected = [];
    for (let i = 0; i < state.nodes.length; i++) {
      const n = state.nodes[i];
      const rot = rotateVec3ByQuat(n, state.orientation);
      const tr = computeExpansionTransform(rot, t, reduced);
      // depthNorm: +1 at front pole (z = -marbleR), -1 at back pole (z = +marbleR)
      const depthNorm = clamp(-rot.z / Math.max(1, marbleR), -1, 1);
      const hemisphereFade = 0.30 + smoothstep(-0.85, 0.55, depthNorm) * 0.70;
      n.rotX = rot.x;
      n.rotY = rot.y;
      n.rotZ = rot.z;
      n.depthNorm = depthNorm;
      n.screenX = cx + tr.sx;
      n.screenY = cy + tr.sy;
      n.screenR = clamp(n.radius * tr.scale * (0.84 + 0.22 * (depthNorm * 0.5 + 0.5)), 1.6, 18);
      n.screenAlpha = tr.alpha * hemisphereFade;
      n.behindCamera = tr.behindCamera;
      n.streak = tr.streak;
      n.depthOrder = rot.z;
      if (!tr.behindCamera && tr.alpha > 0.01) {
        projected.push(n);
      }
    }

    // 5. Draw recorded Darkmatter dependency filaments curved around the 3D marble
    const edgeFieldAlpha = clamp(1 - t * 1.45, 0, 1);
    if (edgeFieldAlpha > 0.01) {
      for (let i = 0; i < state.edges.length; i++) {
        const pair = state.edges[i];
        if (pair.a.behindCamera || pair.b.behindCamera) continue;
        const isHighlighted =
          activeFocusId &&
          (pair.a.comp.id === activeFocusId || pair.b.comp.id === activeFocusId);
        const avgDepth = (pair.a.depthNorm + pair.b.depthNorm) * 0.5;
        const hemiEdge = 0.26 + smoothstep(-0.8, 0.5, avgDepth) * 0.74;
        const baseOpacity = activeFocusId ? (isHighlighted ? 0.78 : 0.055) : 0.28;
        const alpha = baseOpacity * edgeFieldAlpha * hemiEdge * Math.min(pair.a.screenAlpha, pair.b.screenAlpha);
        if (alpha <= 0.008) continue;

        // Spherical chord arc midpoint pushed slightly outward along the marble surface normal
        const mx = (pair.a.rotX + pair.b.rotX) * 0.5;
        const my = (pair.a.rotY + pair.b.rotY) * 0.5;
        const mz = (pair.a.rotZ + pair.b.rotZ) * 0.5;
        const mLen = Math.hypot(mx, my, mz);
        const arcLift = mLen > 8 ? (marbleR * 1.03) / mLen : 1;
        const ctrlBlend = 1 + (arcLift - 1) * 0.42;
        const midTr = computeExpansionTransform(
          { x: mx * ctrlBlend, y: my * ctrlBlend, z: mz * ctrlBlend },
          t,
          reduced,
        );

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = isHighlighted ? "#7dd3fc" : "rgba(125, 211, 252, 0.88)";
        ctx.lineWidth = isHighlighted ? 1.55 : avgDepth > 0 ? 0.92 : 0.62;
        ctx.beginPath();
        ctx.moveTo(pair.a.screenX, pair.a.screenY);
        if (!midTr.behindCamera) {
          ctx.quadraticCurveTo(cx + midTr.sx, cy + midTr.sy, pair.b.screenX, pair.b.screenY);
        } else {
          ctx.lineTo(pair.b.screenX, pair.b.screenY);
        }
        ctx.stroke();
      }
    }

    // 6. Front-hemisphere rotated latitude & meridian filaments (crisp 3D rotation cue)
    ctx.globalAlpha = 1;
    drawMarbleGraticulePass(cx, cy, marbleR, state.orientation, t, reduced, "front");

    // 7. Draw real module stars back-to-front with atmospheric depth, halos, and front-side hub labels
    projected.sort((a, b) => b.depthOrder - a.depthOrder);
    for (let i = 0; i < projected.length; i++) {
      const n = projected[i];
      if (n.screenX < -120 || n.screenX > w + 120 || n.screenY < -120 || n.screenY > h + 120) continue;

      const isFocused = activeFocusId === n.comp.id;
      const isNeighbor = activeFocusId && connectedIds.has(n.comp.id);
      const dimFactor = activeFocusId ? (isFocused || isNeighbor ? 1 : 0.20) : 1;
      const alpha = n.screenAlpha * dimFactor;

      if (n.streak > 0.06) {
        const vx = n.screenX - cx;
        const vy = n.screenY - cy;
        const dist = Math.sqrt(vx * vx + vy * vy) || 1;
        const streakLen = Math.min(82, n.streak * (dist * 0.12 + 12));
        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = n.color;
        ctx.lineWidth = Math.max(1, n.screenR * 0.42);
        ctx.beginPath();
        ctx.moveTo(n.screenX, n.screenY);
        ctx.lineTo(n.screenX - (vx / dist) * streakLen, n.screenY - (vy / dist) * streakLen);
        ctx.stroke();
      }

      // Soft optical halo
      ctx.globalAlpha = alpha * (isFocused ? 0.48 : n.depthNorm > 0 ? 0.24 : 0.12);
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR * (isFocused ? 3.2 : 2.3), 0, Math.PI * 2);
      ctx.fill();

      // Core module node body
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isFocused ? "#ffffff" : n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR, 0, Math.PI * 2);
      ctx.fill();

      // Luminous specular core dot on front-facing nodes
      if (n.depthNorm > 0.15 || isFocused) {
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(n.screenX - n.screenR * 0.24, n.screenY - n.screenR * 0.24, Math.max(0.85, n.screenR * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }

      if (isFocused) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(n.screenX, n.screenY, n.screenR + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp micro-labels for focused/hovered node, desktop neighbors, or top front-pole anchor hubs
      const isFrontSide = n.depthNorm > 0.35;
      const showLabel =
        t < 0.24 &&
        (isFocused ||
          (isNeighbor && state.width >= 640) ||
          (!activeFocusId && state.width >= 640 && isFrontSide && n.degree >= 16));
      if (showLabel) {
        ctx.globalAlpha = alpha * clamp(1 - t * 4, 0, 1) * (isFocused ? 0.98 : 0.76);
        ctx.font = `${isFocused ? "600 12px" : "500 10.5px"} "Geist Mono", ui-monospace, SFMono-Regular, monospace`;
        ctx.fillStyle = isFocused ? "#ffffff" : "rgba(226, 232, 240, 0.9)";
        ctx.fillText(n.comp.id, n.screenX + n.screenR + 7, n.screenY + 3.5);
      }
    }

    ctx.globalAlpha = 1;
    state.rafId = window.requestAnimationFrame(renderFrame);
  }

  function hitTestNode(clientX, clientY) {
    if (state.scrollProgress >= 0.16) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    let best = null;
    let bestScore = Infinity;
    const baseTol = state.width < 640 ? 30 : 22;
    for (const n of state.nodes) {
      if (n.behindCamera || n.screenAlpha < 0.15) continue;
      const dx = n.screenX - px;
      const dy = n.screenY - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const tol = Math.max(baseTol, n.screenR + 10);
      if (dist <= tol) {
        // Favor front-hemisphere nodes when front and far-side nodes overlap along a ray
        const score = dist + (n.depthNorm < 0 ? 18 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = n;
        }
      }
    }
    return best;
  }

  function releaseDrag(ev, canceled) {
    if (!state.dragging) return;
    if (ev && typeof ev.pointerId === "number" && state.activePointerId !== null && ev.pointerId !== state.activePointerId) {
      return;
    }

    const pointerId = state.activePointerId;
    state.dragging = false;
    state.activePointerId = null;
    state.activePointerType = null;
    stageSection.classList.remove("is-dragging");
    document.body.classList.remove("dm-is-dragging");
    stageSection.style.cursor = "grab";

    if (pointerId !== null && typeof stageSection.releasePointerCapture === "function") {
      try {
        stageSection.releasePointerCapture(pointerId);
      } catch {
        // Ignore if capture was already released by the browser.
      }
    }

    const reduced = Boolean(reducedMotionQuery.matches);
    if (canceled || reduced || state.dragDistance <= 6) {
      state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
      state.dragOmega = { x: 0, y: 0, z: 0 };
      return;
    }

    const now = performance.now();
    const pauseMs = now - state.lastActiveMoveTime;
    if (pauseMs > 90) {
      // Intentional hold-pause-release stops cleanly where placed
      state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
      state.dragOmega = { x: 0, y: 0, z: 0 };
      return;
    }

    const mag = Math.hypot(state.dragOmega.x, state.dragOmega.y, state.dragOmega.z);
    const pauseAtten = pauseMs > 30 ? clamp(1 - (pauseMs - 30) / 65, 0, 1) : 1;
    const launchSpeed = Math.min(TRACKBALL_MAX_SPEED, mag * pauseAtten);
    if (mag > 1e-6 && launchSpeed > 0.12) {
      state.spinVel = {
        ax: state.dragOmega.x / mag,
        ay: state.dragOmega.y / mag,
        az: state.dragOmega.z / mag,
        speed: launchSpeed,
      };
    } else {
      state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
    }
    state.dragOmega = { x: 0, y: 0, z: 0 };
  }

  // Interactive handlers: full 360-degree quaternion trackball + Google-Earth toss.
  // NEVER preventDefault on touch or wheel vertical scrolling!
  stageSection.addEventListener("pointerdown", (ev) => {
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (ev.target && ev.target.closest(INTERACTIVE_EXCLUDE_SELECTOR)) {
      return;
    }
    const pType = ev.pointerType || "mouse";
    if (pType === "mouse" && typeof ev.button === "number" && ev.button !== 0) {
      return;
    }

    // Catch & brake any active toss spin immediately under the user's hand
    state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
    state.dragOmega = { x: 0, y: 0, z: 0 };

    const now = performance.now();
    state.dragging = true;
    state.activePointerId = typeof ev.pointerId === "number" ? ev.pointerId : null;
    state.activePointerType = pType;
    state.dragLastX = ev.clientX;
    state.dragLastY = ev.clientY;
    state.dragLastTime = now;
    state.lastActiveMoveTime = now;
    state.dragDistance = 0;
    state.dragMoved = false;

    if (pType !== "touch") {
      ev.preventDefault();
      stageSection.classList.add("is-dragging");
      document.body.classList.add("dm-is-dragging");
      stageSection.style.cursor = "grabbing";
      if (state.activePointerId !== null && typeof stageSection.setPointerCapture === "function") {
        try {
          stageSection.setPointerCapture(state.activePointerId);
        } catch {
          // Fallback to window pointer listeners seamlessly.
        }
      }
    }
  });

  window.addEventListener("pointermove", (ev) => {
    if (!state.dragging) return;
    if (typeof ev.pointerId === "number" && state.activePointerId !== null && ev.pointerId !== state.activePointerId) {
      return;
    }
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") {
      releaseDrag(ev, true);
      return;
    }

    const now = performance.now();
    const stepDx = ev.clientX - state.dragLastX;
    const stepDy = ev.clientY - state.dragLastY;
    const stepDist = Math.hypot(stepDx, stepDy);
    const dtMs = Math.max(4, now - state.dragLastTime);

    state.dragLastX = ev.clientX;
    state.dragLastY = ev.clientY;
    state.dragLastTime = now;

    if (stepDist > 0.01) {
      state.dragDistance += stepDist;
      if (state.dragDistance > 6) {
        state.dragMoved = true;
      }

      const r = Math.max(40, state.marbleRadius);
      state.orientation = applyTrackballDrag(state.orientation, stepDx, stepDy, r);
      state.starOrientation = applyTrackballDrag(state.starOrientation, stepDx * 0.28, stepDy * 0.28, r);

      const dtSec = dtMs / 1000;
      const instAngle = stepDist / r;
      const instSpeed = Math.min(TRACKBALL_MAX_SPEED * 1.15, instAngle / dtSec);
      const instOx = (stepDy / stepDist) * instSpeed;
      const instOy = (-stepDx / stepDist) * instSpeed;
      const blend = dtMs > 110 ? 0.85 : clamp(dtMs / 40, 0.28, 0.72);

      state.dragOmega.x = state.dragOmega.x * (1 - blend) + instOx * blend;
      state.dragOmega.y = state.dragOmega.y * (1 - blend) + instOy * blend;
      state.dragOmega.z = 0;

      const curMag = Math.hypot(state.dragOmega.x, state.dragOmega.y);
      if (curMag > TRACKBALL_MAX_SPEED) {
        const cap = TRACKBALL_MAX_SPEED / curMag;
        state.dragOmega.x *= cap;
        state.dragOmega.y *= cap;
      }

      if (stepDist > 0.4) {
        state.lastActiveMoveTime = now;
      }
    }
  });

  stageSection.addEventListener("pointermove", (ev) => {
    if (state.scrollProgress < 0.24 && state.viewMode !== "matrix") {
      updateTitleGravityFromPointer(ev.clientX, ev.clientY);
    }
    if (state.dragging || state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (ev.target && ev.target.closest(INTERACTIVE_EXCLUDE_SELECTOR)) {
      state.hoveredId = null;
      stageSection.style.cursor = "";
      return;
    }
    const hit = hitTestNode(ev.clientX, ev.clientY);
    state.hoveredId = hit ? hit.comp.id : null;
    stageSection.style.cursor = hit ? "pointer" : "grab";
  });

  stageSection.addEventListener("pointerleave", () => {
    resetTitleGravity();
    if (!state.dragging) {
      state.hoveredId = null;
    }
  });

  if (monumentWordEl) {
    monumentWordEl.addEventListener("focusin", () => {
      if (!monumentPlaneEl) return;
      const rect = monumentPlaneEl.getBoundingClientRect();
      updateTitleGravityFromPointer(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
    });
    monumentWordEl.addEventListener("focusout", resetTitleGravity);
  }

  window.addEventListener("pointerup", (ev) => releaseDrag(ev, false));
  window.addEventListener("pointercancel", (ev) => releaseDrag(ev, true));
  window.addEventListener("blur", () => releaseDrag(null, true));

  stageSection.addEventListener("click", (ev) => {
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (state.dragMoved) {
      state.dragMoved = false;
      return;
    }
    if (ev.target && ev.target.closest(INTERACTIVE_EXCLUDE_SELECTOR)) {
      return;
    }
    const hit = hitTestNode(ev.clientX, ev.clientY);
    if (hit) {
      selectModule(hit.comp.id);
    } else if (state.selectedId) {
      closeInspector();
    }
  });

  if (inspectorCloseBtn) {
    inspectorCloseBtn.addEventListener("click", closeInspector);
  }
  if (inspectorCopyBtn) {
    inspectorCopyBtn.addEventListener("click", async () => {
      const cmd = inspectorCopyBtn.dataset.cmd || "";
      if (!cmd) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(cmd);
          inspectorCopyBtn.textContent = "Copied verify command ✓";
        }
      } catch {
        inspectorCopyBtn.textContent = "Copy failed";
      }
    });
  }

  if (copyExportBtn) {
    copyExportBtn.addEventListener("click", async () => {
      const cmd = copyExportBtn.dataset.cmd || "";
      if (!cmd) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(cmd);
          copyExportBtn.textContent = "Copied export cmd ✓";
        } else {
          throw new Error("clipboard_unavailable");
        }
      } catch {
        copyExportBtn.textContent = "Inspect JSON ↗";
      }
    });
  }

  for (const btn of hudDatasetBtns) {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-dm-dataset");
      if (key) buildNodesForDataset(key);
    });
  }
  for (const btn of hudViewBtns) {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-dm-view");
      if (mode) setViewMode(mode);
    });
  }

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (state.viewMode === "matrix") setViewMode("constellation");
      else if (state.selectedId) closeInspector();
    }
  });

  window.addEventListener("scroll", syncScrollState, { passive: true });
  window.addEventListener("resize", () => {
    resize();
    syncScrollState();
  });

  resize();
  syncScrollState();
  applyProjectionUiState("loading");

  fetch(PROJECTION_URL, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http_" + r.status))))
    .then((bundle) => {
      const verdict = validateProjectionBundle(bundle);
      if (!verdict.ok) {
        applyProjectionUiState("failed", null, verdict.reason);
        return;
      }
      state.bundle = bundle;
      const params = new URLSearchParams(window.location.search || "");
      const reqDataset = params.get("dataset");
      const activeKey =
        reqDataset && bundle.datasets[reqDataset]
          ? reqDataset
          : bundle.default_dataset || "site";
      buildNodesForDataset(activeKey);
      const reqModule = params.get("module");
      if (reqModule && bundle.datasets[activeKey].components.some((c) => c.id === reqModule)) {
        selectModule(reqModule);
      }
    })
    .catch((err) => {
      applyProjectionUiState("failed", null, err && err.message ? err.message : "fetch_error");
    });

  state.rafId = window.requestAnimationFrame(renderFrame);
})();
