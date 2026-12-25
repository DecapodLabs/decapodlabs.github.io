(() => {
  "use strict";

  const PROJECTION_URL = "/assets/site-darkmatter-projection.json";
  const LAYER_COLORS = Object.freeze({
    governance: "#e5532f",
    spec: "#ec6a48",
    docs: "#9baeff",
    research: "#acbaff",
    test: "#4dd9b4",
    workflow: "#5cd8ba",
    runtime: "#6ec1e8",
    ui: "#84cdf0",
    default: "#6ec1e8",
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

  // True 3D Hubble-style cosmic expansion & gravity release transform (exact pre-#347 camera/zoom).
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

  // Deterministic gravitational-light typography helper retained for API parity.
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

  // Deterministic dueling orange-vs-blue amoeba force field confined strictly inside a cursor circle.
  // Warm burnt-orange and electric sapphire-blue lobes push, pull, deform, and wrap around each other
  // inside radius R centered at (mx, my), painted exclusively inside the Darkmatter glyphs via
  // background-clip: text + radial circular mask (zero spill outside letters, zero ring or box).
  function computeAmoebaForceField(pointerLocal, timeSec, hoverStrength, reducedMotion) {
    const strength = clamp(Number(hoverStrength) || 0, 0, 1);
    const width = Math.max(1, Number(pointerLocal && pointerLocal.width) || 640);
    const height = Math.max(1, Number(pointerLocal && pointerLocal.height) || 120);
    const radius = clamp(
      Number(pointerLocal && pointerLocal.radius) || Math.min(width * 0.24, height * 1.18),
      84,
      148,
    );
    const mx = clamp(Number(pointerLocal && pointerLocal.x), 0, width);
    const my = clamp(Number(pointerLocal && pointerLocal.y), 0, height);
    const safeMx = Number.isFinite(mx) ? mx : width * 0.5;
    const safeMy = Number.isFinite(my) ? my : height * 0.5;

    if (strength <= 0.002) {
      return {
        active: false,
        strength: 0,
        mx: safeMx,
        my: safeMy,
        radius,
        reducedMotion: Boolean(reducedMotion),
        push: 0,
        orange: [],
        blue: [],
        clash: { x: safeMx, y: safeMy },
      };
    }

    // Under prefers-reduced-motion, freeze at a calm static snapshot on hover (zero oscillation)
    const t = reducedMotion ? 0.35 : Number(timeSec) || 0;
    const theta = t * 1.18 + 0.52 * Math.sin(t * 0.74);
    const push = Math.sin(t * 2.05) * 0.46 + Math.sin(t * 3.35 + 1.1) * 0.22;
    const lateral = Math.cos(t * 1.62 + 0.5);

    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    const px = -uy;
    const py = ux;

    const place = (alongU, alongP, rxFrac, ryFrac) => ({
      x: Number((safeMx + (ux * alongU + px * alongP) * radius).toFixed(2)),
      y: Number((safeMy + (uy * alongU + py * alongP) * radius).toFixed(2)),
      rx: Number((radius * rxFrac).toFixed(2)),
      ry: Number((radius * ryFrac).toFixed(2)),
    });

    // Orange force pushes along +u; expands when push > 0 and splits into flanking tendrils when compressed
    const o1 = place(0.32 - push * 0.14, 0.09 * lateral, 0.66 + push * 0.14, 0.56 - push * 0.10);
    const o2 = place(0.24 + push * 0.06, 0.38 - push * 0.11, 0.46 - push * 0.06, 0.39 + push * 0.06);
    const o3 = place(0.18 + push * 0.05, -0.35 - push * 0.09, 0.42, 0.36);

    // Blue force pushes opposite along -u; expands when push < 0 and wraps around orange when pushed back
    const b1 = place(-0.32 - push * 0.14, -0.09 * lateral, 0.66 - push * 0.14, 0.56 + push * 0.10);
    const b2 = place(-0.24 + push * 0.06, -0.38 - push * 0.11, 0.46 + push * 0.06, 0.39 - push * 0.06);
    const b3 = place(-0.18 + push * 0.05, 0.35 - push * 0.09, 0.42, 0.36);

    // Collision boundary moves dynamically along u as orange and blue push/pull against each other
    const clash = {
      x: Number((safeMx + ux * push * 0.24 * radius).toFixed(2)),
      y: Number((safeMy + uy * push * 0.24 * radius).toFixed(2)),
    };

    return {
      active: true,
      strength: Number(strength.toFixed(4)),
      mx: Number(safeMx.toFixed(2)),
      my: Number(safeMy.toFixed(2)),
      radius: Number(radius.toFixed(2)),
      reducedMotion: Boolean(reducedMotion),
      push: Number(push.toFixed(4)),
      orange: [o1, o2, o3],
      blue: [b1, b2, b3],
      clash,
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

  // Screen-space 3D ball trackball rotation.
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
    const safeRadius = Math.max(40, Number(radiusPx) || 260);
    const angle = dist / safeRadius;
    const dq = quatFromAxisAngle(ddy / dist, -ddx / dist, 0, angle);
    return quatNormalize(quatMultiply(dq, base));
  }

  // Frame-rate-independent analytical exponential damping for ballistic flick/toss physics.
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

  // Exact original pre-#347 constellation layout & dimensions (spreadX/spreadY/zShell/z/jitter).
  function computeConstellationLayout(components, edges, width) {
    if (!Array.isArray(components) || components.length === 0) return [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of components) {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const narrow = Number(width) < 640;
    const spreadX = narrow ? 290 : 520;
    const spreadY = narrow ? 240 : 300;

    const degreeMap = new Map();
    if (Array.isArray(edges)) {
      for (const e of edges) {
        degreeMap.set(e.from, (degreeMap.get(e.from) || 0) + 1);
        degreeMap.set(e.to, (degreeMap.get(e.to) || 0) + 1);
      }
    }

    return components.map((comp) => {
      const nx = ((comp.x - minX) / spanX - 0.5) * 2;
      const ny = ((comp.y - minY) / spanY - 0.5) * 2;
      const h = hashString32(comp.id);
      const zShell = (((h % 1000) / 1000) - 0.5) * 440;
      const deg = degreeMap.get(comp.id) || 0;
      const z = zShell - Math.min(deg * 9, 135);
      const radius = clamp(
        3.4 + Math.log2(Math.max(1, comp.mass || 1)) * 1.35 + Math.min(deg * 0.25, 3.2),
        3.6,
        11.5,
      );
      return {
        comp,
        degree: deg,
        x: nx * spreadX + (((h >> 4) % 100) / 100 - 0.5) * 34,
        y: ny * spreadY + (((h >> 12) % 100) / 100 - 0.5) * 34 - (narrow ? 40 : 12),
        z,
        radius,
        color: classifyModuleColor(comp),
      };
    });
  }

  // Export deterministic helpers for automated Deno verification & browser inspection.
  let runtimeStateReader = null;
  const stageApi = Object.freeze({
    validateProjectionBundle,
    computeExpansionTransform,
    computeHeaderRevealState,
    computeGravitationalTitleField,
    computeAmoebaForceField,
    computeConstellationLayout,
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
  const heroCopyWrapEl = stageSection.querySelector(".dm-hero-copybar-wrap");
  const heroInnerEl = stageSection.querySelector(".hero-inner");

  // Matches pre-#347 exact resting pitch (-0.06 rad) with unit-quaternion representation.
  const INITIAL_ORIENTATION = quatFromAxisAngle(1, 0, 0, -0.06);
  const AMBIENT_AXIS = (() => {
    const ax = 0.12;
    const ay = -0.988;
    const az = 0.095;
    const n = Math.hypot(ax, ay, az);
    return [ax / n, ay / n, az / n];
  })();
  const AMBIENT_SPIN_SPEED = 0.042;
  const INTERACTIVE_EXCLUDE_SELECTOR =
    "a, button, input, textarea, select, .dl-copybar, .dm-hud-bar, .dm-inspector, .dm-matrix-overlay, .dm-scroll-cue";

  function computeTrackballRadius(w, h) {
    return Math.max(120, Math.min(w, h) * 0.4);
  }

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
    trackballRadius: computeTrackballRadius(window.innerWidth || 1280, window.innerHeight || 800),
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
    amoebaHoverTarget: 0,
    amoebaHover: 0,
    amoebaTargetX: 0,
    amoebaTargetY: 0,
    amoebaX: 0,
    amoebaY: 0,
    amoebaWidth: 0,
    amoebaHeight: 0,
    amoebaTime: 0,
    amoebaLastMs: 0,
    amoebaRaf: 0,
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
    trackballRadius: state.trackballRadius,
    datasetKey: state.datasetKey,
    viewMode: state.viewMode,
    nodeCount: state.nodes.length,
    edgeCount: state.edges.length,
    selectedId: state.selectedId,
    hoveredId: state.hoveredId,
    scrollProgress: state.scrollProgress,
    dragDistance: state.dragDistance,
    amoebaHover: Number(state.amoebaHover.toFixed(4)),
    amoebaActive: state.amoebaHover > 0.02,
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

  // Apply dueling orange/blue amoeba CSS custom properties strictly onto #dmMonumentWord
  // (letter-only via background-clip: text + circular cursor mask; zero box/ring outside letters).
  function applyAmoebaStyles(field) {
    if (!monumentWordEl) return;
    monumentWordEl.style.setProperty("--title-hover", field.strength.toFixed(4));
    monumentWordEl.style.setProperty("--mx", field.mx.toFixed(1) + "px");
    monumentWordEl.style.setProperty("--my", field.my.toFixed(1) + "px");
    monumentWordEl.style.setProperty("--amoeba-r", field.radius.toFixed(1) + "px");

    if (field.active && field.orange.length >= 3 && field.blue.length >= 3) {
      const [o1, o2, o3] = field.orange;
      const [b1, b2, b3] = field.blue;
      monumentWordEl.style.setProperty("--o1x", o1.x + "px");
      monumentWordEl.style.setProperty("--o1y", o1.y + "px");
      monumentWordEl.style.setProperty("--o1rx", o1.rx + "px");
      monumentWordEl.style.setProperty("--o1ry", o1.ry + "px");
      monumentWordEl.style.setProperty("--o2x", o2.x + "px");
      monumentWordEl.style.setProperty("--o2y", o2.y + "px");
      monumentWordEl.style.setProperty("--o2rx", o2.rx + "px");
      monumentWordEl.style.setProperty("--o2ry", o2.ry + "px");
      monumentWordEl.style.setProperty("--o3x", o3.x + "px");
      monumentWordEl.style.setProperty("--o3y", o3.y + "px");
      monumentWordEl.style.setProperty("--o3rx", o3.rx + "px");
      monumentWordEl.style.setProperty("--o3ry", o3.ry + "px");
      monumentWordEl.style.setProperty("--b1x", b1.x + "px");
      monumentWordEl.style.setProperty("--b1y", b1.y + "px");
      monumentWordEl.style.setProperty("--b1rx", b1.rx + "px");
      monumentWordEl.style.setProperty("--b1ry", b1.ry + "px");
      monumentWordEl.style.setProperty("--b2x", b2.x + "px");
      monumentWordEl.style.setProperty("--b2y", b2.y + "px");
      monumentWordEl.style.setProperty("--b2rx", b2.rx + "px");
      monumentWordEl.style.setProperty("--b2ry", b2.ry + "px");
      monumentWordEl.style.setProperty("--b3x", b3.x + "px");
      monumentWordEl.style.setProperty("--b3y", b3.y + "px");
      monumentWordEl.style.setProperty("--b3rx", b3.rx + "px");
      monumentWordEl.style.setProperty("--b3ry", b3.ry + "px");
      monumentWordEl.style.setProperty("--clash-x", field.clash.x + "px");
      monumentWordEl.style.setProperty("--clash-y", field.clash.y + "px");
    }
  }

  function stepAmoebaForceField(nowMs) {
    state.amoebaRaf = 0;
    if (!monumentWordEl) return;

    const reduced = Boolean(reducedMotionQuery.matches);
    const ts = typeof nowMs === "number" && nowMs > 0 ? nowMs : performance.now();
    const dt = state.amoebaLastMs > 0 ? clamp((ts - state.amoebaLastMs) / 1000, 0.001, 0.05) : 1 / 60;
    state.amoebaLastMs = ts;

    if (reduced) {
      state.amoebaHover = state.amoebaHoverTarget;
      state.amoebaX = state.amoebaTargetX;
      state.amoebaY = state.amoebaTargetY;
      const staticField = computeAmoebaForceField(
        {
          x: state.amoebaX,
          y: state.amoebaY,
          width: state.amoebaWidth || monumentWordEl.clientWidth || 640,
          height: state.amoebaHeight || monumentWordEl.clientHeight || 120,
        },
        0.35,
        state.amoebaHover,
        true,
      );
      applyAmoebaStyles(staticField);
      return;
    }

    state.amoebaTime += dt;
    const hoverEase = state.amoebaHoverTarget > state.amoebaHover ? 0.22 : 0.14;
    state.amoebaHover += (state.amoebaHoverTarget - state.amoebaHover) * hoverEase;
    state.amoebaX += (state.amoebaTargetX - state.amoebaX) * 0.26;
    state.amoebaY += (state.amoebaTargetY - state.amoebaY) * 0.26;

    if (state.amoebaHoverTarget === 0 && state.amoebaHover < 0.004) {
      state.amoebaHover = 0;
      state.amoebaLastMs = 0;
      const offField = computeAmoebaForceField(
        {
          x: state.amoebaX,
          y: state.amoebaY,
          width: state.amoebaWidth || monumentWordEl.clientWidth || 640,
          height: state.amoebaHeight || monumentWordEl.clientHeight || 120,
        },
        state.amoebaTime,
        0,
        false,
      );
      applyAmoebaStyles(offField);
      return;
    }

    const field = computeAmoebaForceField(
      {
        x: state.amoebaX,
        y: state.amoebaY,
        width: state.amoebaWidth || monumentWordEl.clientWidth || 640,
        height: state.amoebaHeight || monumentWordEl.clientHeight || 120,
      },
      state.amoebaTime,
      state.amoebaHover,
      false,
    );
    applyAmoebaStyles(field);

    // Continue animating organically while hovered or fading out; 0Hz idle once faded to 0
    if (state.amoebaHoverTarget > 0 || state.amoebaHover > 0.004) {
      state.amoebaRaf = window.requestAnimationFrame(stepAmoebaForceField);
    }
  }

  function scheduleAmoebaStep() {
    if (Boolean(reducedMotionQuery.matches)) {
      stepAmoebaForceField(performance.now());
      return;
    }
    if (!state.amoebaRaf) {
      state.amoebaLastMs = 0;
      state.amoebaRaf = window.requestAnimationFrame(stepAmoebaForceField);
    }
  }

  function updateAmoebaFromPointer(clientX, clientY, isEntering) {
    if (!monumentWordEl) return;
    const rect = monumentWordEl.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    state.amoebaWidth = rect.width;
    state.amoebaHeight = rect.height;
    const lx = clamp(clientX - rect.left, 0, rect.width);
    const ly = clamp(clientY - rect.top, 0, rect.height);
    state.amoebaTargetX = lx;
    state.amoebaTargetY = ly;
    if (isEntering || state.amoebaHover < 0.02) {
      state.amoebaX = lx;
      state.amoebaY = ly;
    }
    state.amoebaHoverTarget = 1;
    scheduleAmoebaStep();
  }

  function leaveAmoebaHover() {
    state.amoebaHoverTarget = 0;
    scheduleAmoebaStep();
  }

  // Exact original pre-#347 ambient cosmic starfield dimensions.
  function buildAmbientStars() {
    const count = state.width < 640 ? 115 : 210;
    const stars = [];
    for (let i = 0; i < count; i++) {
      const h1 = hashString32("dm-star-a-" + i);
      const h2 = hashString32("dm-star-b-" + i);
      const h3 = hashString32("dm-star-c-" + i);
      const theta = ((h1 % 3600) / 3600) * Math.PI * 2;
      const phi = Math.acos(2 * ((h2 % 10000) / 10000) - 1);
      const radius = 260 + ((h3 % 1000) / 1000) * 620;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.cos(phi) * 0.72;
      const z = radius * Math.sin(phi) * Math.sin(theta) - 60;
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
        size: 0.7 + ((h2 % 100) / 100) * 1.55,
        baseAlpha: 0.16 + ((h3 % 100) / 100) * 0.42,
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
    state.trackballRadius = computeTrackballRadius(state.width, state.height);

    const layout = computeConstellationLayout(ds.components, ds.edges, state.width);
    state.nodes = layout.map((item) => ({
      comp: item.comp,
      degree: item.degree,
      x: item.x,
      y: item.y,
      z: item.z,
      radius: item.radius,
      color: item.color,
      screenX: 0,
      screenY: 0,
      screenR: 4,
      screenAlpha: 1,
      behindCamera: false,
      streak: 0,
      depthOrder: item.z,
    }));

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
    state.trackballRadius = computeTrackballRadius(state.width, state.height);
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    canvas.style.width = state.width + "px";
    canvas.style.height = state.height + "px";
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildAmbientStars();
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
    if (heroCopyWrapEl && !reducedMotionQuery.matches) {
      const copyFade = clamp(1 - Math.max(0, res.progress - 0.10) * 1.55, 0, 1);
      const copyLift = -res.progress * 36;
      heroCopyWrapEl.style.opacity = String(copyFade);
      heroCopyWrapEl.style.transform = `translate3d(0, ${copyLift.toFixed(1)}px, 0)`;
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
    const cy = h * (w < 640 ? 0.38 : 0.44);

    ctx.clearRect(0, 0, w, h);

    // If completely expanded & dissolved past the field, keep canvas cost near zero
    if (t >= 0.995) {
      state.rafId = window.requestAnimationFrame(renderFrame);
      return;
    }

    // Update quaternion physics: drag decay while held still, ballistic flick coasting after release,
    // or gentle orbital drift at rest (never snapping back, zero gimbal lock).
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
        const starDq = quatFromAxisAngle(stepped.ax, stepped.ay, stepped.az, stepped.deltaAngle * 0.35);
        state.starOrientation = quatNormalize(quatMultiply(starDq, state.starOrientation));
      }
      state.spinVel = { ax: stepped.ax, ay: stepped.ay, az: stepped.az, speed: stepped.speed };

      // Smoothly blend gentle deep-space drift once flick settles
      const ambientWeight = clamp(1 - stepped.speed / 0.35, 0, 1) * (1 - t);
      if (ambientWeight > 0.01) {
        const ambAngle = AMBIENT_SPIN_SPEED * ambientWeight * dtSec;
        const ambDq = quatFromAxisAngle(AMBIENT_AXIS[0], AMBIENT_AXIS[1], AMBIENT_AXIS[2], ambAngle);
        state.orientation = quatNormalize(quatMultiply(ambDq, state.orientation));
        const starAmbDq = quatFromAxisAngle(AMBIENT_AXIS[0], AMBIENT_AXIS[1], AMBIENT_AXIS[2], ambAngle * 0.32);
        state.starOrientation = quatNormalize(quatMultiply(starAmbDq, state.starOrientation));
      }
    } else if (state.spinVel.speed > 0) {
      state.spinVel = { ax: 0, ay: -1, az: 0, speed: 0 };
    }

    // 1. Subtle deep-space observatory orbital gravity rings (exact pre-#347 atmosphere)
    const ringAlpha = clamp((1 - t * 1.45) * 0.22, 0, 0.22);
    if (ringAlpha > 0.004) {
      const expandScale = 1 + Math.pow(t, 1.45) * 2.4;
      const baseR = Math.min(w, h) * 0.28 * expandScale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = `rgba(56, 189, 248, ${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, baseR * i * 0.72, baseR * i * 0.44, 0.12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 3D ambient cosmic starfield rotating in subtle 3D parallax with the constellation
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
      const r = clamp(s.size * tr.scale * 1.05, 0.55, 5.2);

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

    // 3. Project all real Darkmatter module nodes using exact unit-quaternion orientation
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
      const rot = rotateVec3ByQuat({ x: n.x, y: n.y, z: n.z }, state.orientation);
      const tr = computeExpansionTransform(rot, t, reduced);
      n.screenX = cx + tr.sx;
      n.screenY = cy + tr.sy;
      n.screenR = clamp(n.radius * tr.scale, 1.8, 22);
      n.screenAlpha = tr.alpha;
      n.behindCamera = tr.behindCamera;
      n.streak = tr.streak;
      n.depthOrder = rot.z;
      if (!tr.behindCamera && tr.alpha > 0.01) {
        projected.push(n);
      }
    }

    // 4. Draw recorded Darkmatter dependency filaments (exact pre-#347 organic curvature)
    const edgeFieldAlpha = clamp(1 - t * 1.45, 0, 1);
    if (edgeFieldAlpha > 0.01) {
      for (let i = 0; i < state.edges.length; i++) {
        const pair = state.edges[i];
        if (pair.a.behindCamera || pair.b.behindCamera) continue;
        const isHighlighted =
          activeFocusId &&
          (pair.a.comp.id === activeFocusId || pair.b.comp.id === activeFocusId);
        const baseOpacity = activeFocusId ? (isHighlighted ? 0.68 : 0.06) : 0.19;
        const alpha = baseOpacity * edgeFieldAlpha * Math.min(pair.a.screenAlpha, pair.b.screenAlpha);
        if (alpha <= 0.008) continue;

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = isHighlighted ? "#5ccbff" : "rgba(125, 211, 252, 0.85)";
        ctx.lineWidth = isHighlighted ? 1.55 : 0.85;
        ctx.beginPath();
        const midX = (pair.a.screenX + pair.b.screenX) * 0.5;
        const midY = (pair.a.screenY + pair.b.screenY) * 0.5 - 16 * (1 - t);
        ctx.moveTo(pair.a.screenX, pair.a.screenY);
        ctx.quadraticCurveTo(midX, midY, pair.b.screenX, pair.b.screenY);
        ctx.stroke();
      }
    }

    // 5A. Draw all real module stars back-to-front with halo and velocity streak on cosmic expansion
    projected.sort((a, b) => b.depthOrder - a.depthOrder);
    const labelCandidates = [];
    for (let i = 0; i < projected.length; i++) {
      const n = projected[i];
      if (n.screenX < -120 || n.screenX > w + 120 || n.screenY < -120 || n.screenY > h + 120) continue;

      const isFocused = activeFocusId === n.comp.id;
      const isNeighbor = activeFocusId && connectedIds.has(n.comp.id);
      const dimFactor = activeFocusId ? (isFocused || isNeighbor ? 1 : 0.22) : 1;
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
      ctx.globalAlpha = alpha * (isFocused ? 0.38 : 0.15);
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR * (isFocused ? 2.9 : 2.1), 0, Math.PI * 2);
      ctx.fill();

      // Core module node body
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isFocused ? "#f4f1ea" : n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR, 0, Math.PI * 2);
      ctx.fill();

      if (isFocused) {
        ctx.strokeStyle = "rgba(244, 241, 234, 0.88)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(n.screenX, n.screenY, n.screenR + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      const showLabel =
        t < 0.24 &&
        (isFocused ||
          (isNeighbor && state.width >= 640) ||
          (!activeFocusId && n.degree >= (state.width < 640 ? 7 : 5)));
      if (showLabel) {
        labelCandidates.push({ node: n, isFocused, alpha });
      }
    }

    // 5B. Foreground label pass painted strictly above all orbs with orb-avoidance & glass backdrop
    if (labelCandidates.length > 0) {
      labelCandidates.sort((a, b) => (b.isFocused ? 1 : 0) - (a.isFocused ? 1 : 0) || b.node.degree - a.node.degree);
      const placedBoxes = [];
      const padX = 7;
      const boxH = 20;
      const edgePad = 10;

      for (let i = 0; i < labelCandidates.length; i++) {
        const item = labelCandidates[i];
        const n = item.node;
        const text = n.comp.id;
        ctx.font = `${item.isFocused ? "600 11.5px" : "500 10.5px"} "Geist Mono", ui-monospace, SFMono-Regular, monospace`;
        const textW = ctx.measureText(text).width;
        const boxW = textW + padX * 2;
        const gap = n.screenR + 10;

        // Candidate anchor rectangles: right, above, below, left, plus diagonal offsets
        const candidates = [
          { x: n.screenX + gap, y: n.screenY - boxH * 0.5 },
          { x: n.screenX - boxW * 0.5, y: n.screenY - gap - boxH },
          { x: n.screenX - boxW * 0.5, y: n.screenY + gap },
          { x: n.screenX - gap - boxW, y: n.screenY - boxH * 0.5 },
          { x: n.screenX + gap * 0.7, y: n.screenY - gap - boxH },
          { x: n.screenX + gap * 0.7, y: n.screenY + gap },
          { x: n.screenX - gap * 0.7 - boxW, y: n.screenY - gap - boxH },
          { x: n.screenX - gap * 0.7 - boxW, y: n.screenY + gap },
        ];

        let best = null;
        let bestScore = Infinity;

        for (let c = 0; c < candidates.length; c++) {
          const rx = clamp(candidates[c].x, edgePad, Math.max(edgePad, w - boxW - edgePad));
          const ry = clamp(candidates[c].y, 68, Math.max(68, h - boxH - 120));
          let penalty = c * 0.15;

          // Penalize proximity/overlap with any visible module orb (including halos)
          for (let j = 0; j < projected.length; j++) {
            const o = projected[j];
            if (o.screenAlpha < 0.18) continue;
            const orbR = o.screenR * 1.65 + 4;
            const nearestX = clamp(o.screenX, rx, rx + boxW);
            const nearestY = clamp(o.screenY, ry, ry + boxH);
            const dist = Math.hypot(o.screenX - nearestX, o.screenY - nearestY);
            if (dist < orbR) {
              penalty += (orbR - dist) * 18 + 60;
            }
          }

          // Penalize overlap with already-placed label boxes
          for (let p = 0; p < placedBoxes.length; p++) {
            const pb = placedBoxes[p];
            if (rx < pb.x + pb.w + 6 && rx + boxW + 6 > pb.x && ry < pb.y + pb.h + 4 && ry + boxH + 4 > pb.y) {
              penalty += 240;
            }
          }

          if (penalty < bestScore) {
            bestScore = penalty;
            best = { x: rx, y: ry, w: boxW, h: boxH };
          }
        }

        if (!best) continue;
        placedBoxes.push(best);

        const labelAlpha = item.alpha * clamp(1 - t * 4, 0, 1) * (item.isFocused ? 0.98 : 0.88);
        if (labelAlpha <= 0.04) continue;

        // Subtle leader line if offset significantly from the node orb
        const anchorX = clamp(n.screenX, best.x, best.x + best.w);
        const anchorY = clamp(n.screenY, best.y, best.y + best.h);
        if (Math.hypot(anchorX - n.screenX, anchorY - n.screenY) > n.screenR + 4) {
          ctx.globalAlpha = labelAlpha * 0.36;
          ctx.strokeStyle = item.isFocused ? "rgba(244, 241, 234, 0.72)" : "rgba(180, 206, 232, 0.5)";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(n.screenX, n.screenY);
          ctx.lineTo(anchorX, anchorY);
          ctx.stroke();
        }

        // Translucent obsidian glass pill behind label text for guaranteed legibility over any edge or star
        const radius = 5;
        ctx.globalAlpha = labelAlpha * 0.86;
        ctx.fillStyle = "rgba(6, 7, 11, 0.86)";
        ctx.beginPath();
        ctx.moveTo(best.x + radius, best.y);
        ctx.lineTo(best.x + best.w - radius, best.y);
        ctx.quadraticCurveTo(best.x + best.w, best.y, best.x + best.w, best.y + radius);
        ctx.lineTo(best.x + best.w, best.y + best.h - radius);
        ctx.quadraticCurveTo(best.x + best.w, best.y + best.h, best.x + best.w - radius, best.y + best.h);
        ctx.lineTo(best.x + radius, best.y + best.h);
        ctx.quadraticCurveTo(best.x, best.y + best.h, best.x, best.y + best.h - radius);
        ctx.lineTo(best.x, best.y + radius);
        ctx.quadraticCurveTo(best.x, best.y, best.x + radius, best.y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = item.isFocused ? "rgba(244, 241, 234, 0.32)" : "rgba(244, 241, 234, 0.14)";
        ctx.lineWidth = 0.85;
        ctx.stroke();

        ctx.globalAlpha = labelAlpha;
        ctx.fillStyle = item.isFocused ? "#ffffff" : "rgba(244, 241, 234, 0.92)";
        ctx.fillText(text, best.x + padX, best.y + 13.5);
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
        // Favor closer foreground nodes when front and rear nodes overlap along a ray
        const score = dist + (n.depthOrder > 0 ? 14 : 0);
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

  // Interactive handlers: full 360-degree quaternion trackball + ballistic flick/toss.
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

    // Catch & brake any active flick spin immediately under the user's hand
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

      const r = Math.max(40, state.trackballRadius);
      state.orientation = applyTrackballDrag(state.orientation, stepDx, stepDy, r);
      state.starOrientation = applyTrackballDrag(state.starOrientation, stepDx * 0.35, stepDy * 0.35, r);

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
    if (state.dragging || state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (ev.target && ev.target.closest("#dmMonumentWord")) {
      state.hoveredId = null;
      stageSection.style.cursor = "grab";
      return;
    }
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
    leaveAmoebaHover();
    if (!state.dragging) {
      state.hoveredId = null;
    }
  });

  if (monumentWordEl) {
    monumentWordEl.addEventListener("pointerenter", (ev) => {
      if (state.scrollProgress >= 0.24 || state.viewMode === "matrix") return;
      updateAmoebaFromPointer(ev.clientX, ev.clientY, true);
    });
    monumentWordEl.addEventListener("pointermove", (ev) => {
      if (state.scrollProgress >= 0.24 || state.viewMode === "matrix") return;
      updateAmoebaFromPointer(ev.clientX, ev.clientY, false);
    });
    monumentWordEl.addEventListener("pointerleave", () => {
      leaveAmoebaHover();
    });
    monumentWordEl.addEventListener("focusin", () => {
      const rect = monumentWordEl.getBoundingClientRect();
      updateAmoebaFromPointer(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, true);
    });
    monumentWordEl.addEventListener("focusout", leaveAmoebaHover);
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
