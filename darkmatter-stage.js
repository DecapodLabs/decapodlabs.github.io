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

  // Export deterministic helpers for automated Deno verification.
  globalThis.DecapodDarkmatterStage = Object.freeze({
    validateProjectionBundle,
    computeExpansionTransform,
    computeHeaderRevealState,
    classifyModuleColor,
  });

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
  const matrixOverlay = document.getElementById("dmMatrixOverlay");
  const matrixGridEl = document.getElementById("dmMatrixGrid");
  const inspectorEl = document.getElementById("dmInspector");
  const inspectorCloseBtn = document.getElementById("dmInspectorClose");
  const inspectorIdEl = document.getElementById("dmInspectorId");
  const inspectorMetaEl = document.getElementById("dmInspectorMeta");
  const inspectorEdgesEl = document.getElementById("dmInspectorEdges");
  const inspectorProofEl = document.getElementById("dmInspectorProof");
  const inspectorCopyBtn = document.getElementById("dmInspectorCopyBtn");
  const stageFieldWrap = document.getElementById("dmFieldBackdrop");
  const stageHudEl = document.getElementById("dmHudBar");
  const stageScrollCue = document.getElementById("dmScrollCue");
  const heroInnerEl = stageSection.querySelector(".hero-inner");

  const state = {
    bundle: null,
    datasetKey: "site",
    viewMode: "constellation",
    nodes: [],
    edges: [],
    stars: [],
    hoveredId: null,
    selectedId: null,
    yaw: 0,
    targetYaw: 0,
    pitch: -0.06,
    targetPitch: -0.06,
    scrollProgress: 0,
    smoothProgress: 0,
    width: window.innerWidth || 1280,
    height: window.innerHeight || 800,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    dragging: false,
    dragStartX: 0,
    dragStartYaw: 0,
    dragMoved: false,
    time: 0,
    rafId: 0,
  };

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
    const spreadX = state.width < 640 ? 290 : 520;
    const spreadY = state.width < 640 ? 240 : 300;

    const degreeMap = new Map();
    for (const e of ds.edges) {
      degreeMap.set(e.from, (degreeMap.get(e.from) || 0) + 1);
      degreeMap.set(e.to, (degreeMap.get(e.to) || 0) + 1);
    }

    state.nodes = ds.components.map((comp) => {
      const nx = ((comp.x - minX) / spanX - 0.5) * 2;
      const ny = ((comp.y - minY) / spanY - 0.5) * 2;
      const h = hashString32(comp.id);
      const zShell = (((h % 1000) / 1000) - 0.5) * 440;
      // Place higher-degree architectural hubs slightly forward in 3D space so they rush crisply toward viewer on scroll
      const deg = degreeMap.get(comp.id) || 0;
      const z = zShell - Math.min(deg * 9, 135);
      const radius = clamp(3.4 + Math.log2(Math.max(1, comp.mass || 1)) * 1.35 + Math.min(deg * 0.25, 3.2), 3.6, 11.5);
      return {
        comp,
        degree: deg,
        x: nx * spreadX + (((h >> 4) % 100) / 100 - 0.5) * 34,
        y: ny * spreadY + (((h >> 12) % 100) / 100 - 0.5) * 34 - (state.width < 640 ? 40 : 12),
        z,
        radius,
        color: classifyModuleColor(comp),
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

    if (hudCommitEl) {
      hudCommitEl.textContent = `${ds.repository} @ ${ds.commit_sha.slice(0, 8)}`;
    }
    if (hudCountEl) {
      hudCountEl.textContent = `${ds.component_count} modules · ${ds.edge_count} edges · ${ds.producer_version}`;
    }
    if (hudDigestEl) {
      hudDigestEl.textContent = ds.overview_content_digest.slice(0, 23) + "…";
      hudDigestEl.title = ds.overview_content_digest;
    }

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
    }
    if (inspectorCopyBtn) {
      inspectorCopyBtn.dataset.cmd = ds.reproduce_command;
      inspectorCopyBtn.textContent = "Copy verify command";
    }
    inspectorEl.hidden = false;
  }

  function closeInspector() {
    state.selectedId = null;
    if (inspectorEl) inspectorEl.hidden = true;
  }

  function resize() {
    state.width = window.innerWidth || 1280;
    state.height = window.innerHeight || 800;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      stageScrollCue.style.opacity = String(clamp(1 - res.progress * 4.5, 0, 1));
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

  function rotatePoint3D(x, y, z, yaw, pitch) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const ry = y * cp - rz * sp;
    const rz2 = y * sp + rz * cp;
    return { x: rx, y: ry, z: rz2 };
  }

  function renderFrame() {
    const reduced = Boolean(reducedMotionQuery.matches);
    state.time += reduced ? 0.002 : 0.0065;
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

    // Gentle orbital drift at rest; relaxes cleanly as gravity releases
    const driftYaw = reduced ? 0 : Math.sin(state.time * 0.42) * 0.14 * (1 - t);
    state.yaw += (state.targetYaw + driftYaw - state.yaw) * 0.08;
    state.pitch += (state.targetPitch - state.pitch) * 0.08;

    // 1. Subtle deep-space observatory nebula & orbital gravity rings that expand and fade with scroll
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

    // 2. 3D ambient cosmic starfield rushing toward viewer & radially outward in all directions
    for (let i = 0; i < state.stars.length; i++) {
      const s = state.stars[i];
      const rot = rotatePoint3D(s.x, s.y, s.z, state.yaw * 0.55, state.pitch * 0.55);
      const tr = computeExpansionTransform(rot, t, reduced);
      if (tr.behindCamera || tr.alpha <= 0.01) continue;
      const px = cx + tr.sx;
      const py = cy + tr.sy;
      if (px < -80 || px > w + 80 || py < -80 || py > h + 80) continue;

      const twinkle = reduced ? 1 : 0.78 + 0.22 * Math.sin(state.time * 1.8 + s.twinklePhase);
      const alpha = s.baseAlpha * tr.alpha * twinkle;
      const r = clamp(s.size * tr.scale * 1.05, 0.55, 5.2);

      // Subtle radial velocity streak as the universe expands toward/past the viewer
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

    // 3. Project all real Darkmatter module nodes in 3D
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
      const rot = rotatePoint3D(n.x, n.y, n.z, state.yaw, state.pitch);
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

    // 4. Draw recorded Darkmatter dependency filaments (attenuate smoothly as gravity releases)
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

    // 5. Draw real module stars back-to-front with halo, velocity streak on cosmic expansion, and labels on key hubs
    projected.sort((a, b) => b.depthOrder - a.depthOrder);
    for (let i = 0; i < projected.length; i++) {
      const n = projected[i];
      if (n.screenX < -120 || n.screenX > w + 120 || n.screenY < -120 || n.screenY > h + 120) continue;

      const isFocused = activeFocusId === n.comp.id;
      const isNeighbor = activeFocusId && connectedIds.has(n.comp.id);
      const dimFactor = activeFocusId ? (isFocused || isNeighbor ? 1 : 0.22) : 1;
      const alpha = n.screenAlpha * dimFactor;

      // Radial cosmic streak as modules release and rush toward/past viewer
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
      ctx.globalAlpha = alpha * (isFocused ? 0.42 : 0.18);
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR * (isFocused ? 3.1 : 2.2), 0, Math.PI * 2);
      ctx.fill();

      // Core star body
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isFocused ? "#ffffff" : n.color;
      ctx.beginPath();
      ctx.arc(n.screenX, n.screenY, n.screenR, 0, Math.PI * 2);
      ctx.fill();

      if (isFocused) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(n.screenX, n.screenY, n.screenR + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp micro-labels for focused node, neighbors, or top architectural hubs while inside Darkmatter
      const showLabel =
        t < 0.24 &&
        (isFocused ||
          (isNeighbor && state.width >= 640) ||
          (!activeFocusId && n.degree >= (state.width < 640 ? 7 : 5)));
      if (showLabel) {
        ctx.globalAlpha = alpha * clamp(1 - t * 4, 0, 1) * (isFocused ? 0.98 : 0.72);
        ctx.font = `${isFocused ? "600 12px" : "500 10.5px"} "Geist Mono", ui-monospace, SFMono-Regular, monospace`;
        ctx.fillStyle = isFocused ? "#ffffff" : "rgba(226, 232, 240, 0.88)";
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
    let bestDist = state.width < 640 ? 30 : 22;
    for (const n of state.nodes) {
      if (n.behindCamera || n.screenAlpha < 0.15) continue;
      const dx = n.screenX - px;
      const dy = n.screenY - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= Math.max(bestDist, n.screenR + 10)) {
        bestDist = dist;
        best = n;
      }
    }
    return best;
  }

  // Interactive handlers: NEVER preventDefault on vertical scroll!
  stageSection.addEventListener("pointermove", (ev) => {
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (state.dragging && ev.pointerType === "mouse") {
      const dx = ev.clientX - state.dragStartX;
      if (Math.abs(dx) > 4) state.dragMoved = true;
      state.targetYaw = clamp(state.dragStartYaw + dx * 0.0045, -0.75, 0.75);
      return;
    }
    const hit = hitTestNode(ev.clientX, ev.clientY);
    state.hoveredId = hit ? hit.comp.id : null;
    stageSection.style.cursor = hit ? "pointer" : "";
  });

  stageSection.addEventListener("pointerdown", (ev) => {
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (ev.target && ev.target.closest("a, button, input, .dl-copybar, .dm-hud-bar, .dm-inspector, .dm-matrix-overlay")) {
      return;
    }
    if (ev.pointerType === "mouse") {
      state.dragging = true;
      state.dragMoved = false;
      state.dragStartX = ev.clientX;
      state.dragStartYaw = state.targetYaw;
    }
  });

  window.addEventListener("pointerup", () => {
    state.dragging = false;
  });

  stageSection.addEventListener("click", (ev) => {
    if (state.scrollProgress >= 0.16 || state.viewMode === "matrix") return;
    if (state.dragMoved) {
      state.dragMoved = false;
      return;
    }
    if (ev.target && ev.target.closest("a, button, input, .dl-copybar, .dm-hud-bar, .dm-inspector, .dm-matrix-overlay")) {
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

  fetch(PROJECTION_URL, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((bundle) => {
      const verdict = validateProjectionBundle(bundle);
      if (!verdict.ok) return;
      state.bundle = bundle;
      buildNodesForDataset(bundle.default_dataset || "site");
    })
    .catch(() => {});

  state.rafId = window.requestAnimationFrame(renderFrame);
})();
