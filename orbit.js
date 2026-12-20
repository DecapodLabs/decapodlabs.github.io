// Geometry fitted to the original 72-frame ribbon. Contour radii are in tenths of a pixel.
(async () => {
  const stage = document.querySelector(".orbit-stage");
  const ctx = stage.querySelector("canvas").getContext("2d");
  const hit = stage.querySelector("#orbit-hit");
  const word = stage.querySelector("#orbit-word");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  const data = await fetch("assets/orbit-hd.json").then((r) => r.json());
  let frame = 0, timer, visible = false;
  // Project the half-twisted surface, then match the reference silhouette at each angle.
  function mesh(f, i) {
    const T = 2 * Math.PI,
      { sin, cos, atan2, hypot } = Math,
      [R, w, d, z, g, x, y] = f.p,
      s = Math.sqrt(1 - d * d),
      L = 360,
      N = 56;
    function project(u, v) {
      let r = R + v * cos(u / 2 + g),
        h = v * sin(u / 2 + g),
        X = r * cos(u),
        Y = r * sin(u) * d - h * s;
      return [
        X * cos(z) - Y * sin(z) + x,
        Y * cos(z) + X * sin(z) + y,
        r * sin(u) * s + h * d,
      ];
    }
    const edges = [Array(L).fill(999), Array(L).fill(0)];
    for (let j = 0; j <= 7200; j++) {
      let [X, Y] = project(j * T / 3600, w),
        r = hypot(X, Y),
        k = Math.round(atan2(Y, X) * L / T + L) % L;
      edges[0][k] = Math.min(edges[0][k], r);
      edges[1][k] = Math.max(edges[1][k], r);
    }
    function at(a, t) {
      let k = Math.floor(t);
      return a[k % L] + (a[(k + 1) % L] - a[k % L]) * (t - k);
    }
    function pt(u, v) {
      let [X, Y, Z] = project(u, v),
        r = hypot(X, Y),
        t = atan2(Y, X) * L / T + L;
      let l = at(edges[0], t),
        h = at(edges[1], t),
        m = Math.max(0, Math.min(1, (r - l) / Math.max(.1, h - l)));
      let scale = 1 +
        Math.min(
            .08,
            Math.max(
              -.08,
              ((1 - m) * at(f.bands[0], t) + m * at(f.bands[1], t)) / (10 * r) -
                1,
            ),
          ) * .95;
      return [130 + X * scale, 97 + Y * scale, Z];
    }
    let tiles = [];
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < 6; k++) {
        let u = (j + .5) * T / N - 2 * g, v = w * (k - 3) / 3;
        let q = [
          pt(u, v),
          pt(u + T / N, v),
          pt(u + T / N, v + w / 3),
          pt(u, v + w / 3),
        ];
        tiles.push({
          q,
          index: tiles.length,
          depth: q.reduce((sum, p) => sum + p[2], 0),
        });
      }
    }
    return { tiles };
  }
  function draw(i) {
    let f = data[i], { tiles } = mesh(f, i);
    ctx.setTransform(5, 0, 0, 5, 0, 0);
    ctx.clearRect(0, 0, 260, 194);
    function contour(band, offset) {
      let p = "";
      band.forEach((r, k) => {
        let t = k * Math.PI / 180;
        p += (k ? "L" : "M") +
          (130 + (r / 10 + offset) * Math.cos(t)).toFixed(2) + " " +
          (97 + (r / 10 + offset) * Math.sin(t)).toFixed(2);
      });
      return p + "Z";
    }
    let inner = contour(f.bands[0], .05), outer = contour(f.bands[1], 0);
    ctx.save();
    ctx.clip(new Path2D(outer));
    ctx.fillStyle = "#565a89";
    ctx.fillRect(0, 0, 260, 194);
    ctx.lineJoin = "round";
    for (let { q, index } of tiles.sort((a, b) => a.depth - b.depth)) {
      ctx.beginPath();
      q.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fillStyle = "#" + f.colors.slice(index * 6, index * 6 + 6);
      ctx.fill();
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = .8;
      ctx.stroke();
      ctx.strokeStyle = "rgba(23,27,58,.46)";
      ctx.lineWidth = .42;
      ctx.stroke();
    }
    ctx.restore();
    hit.setAttribute("d", inner);
    let [x, y, d, w] = f.word;
    word.setAttribute(
      "transform",
      "translate(" + (x - 90) + " " + y + ") rotate(" + d + ") scale(" +
        w / 106 + ")",
    );
  }
  draw(frame);
  stage.previousElementSibling.hidden = true;
  stage.hidden = false;
  // Work in the lettering's moving coordinate system, before glyph displacement.
  const ink = word.firstElementChild;
  const letters = Array.from(ink.children, (node) => {
    const box = node.getBBox();
    return { node, cx: box.x + box.width / 2, cy: 4, x: 0, y: 0, vx: 0, vy: 0 };
  });
  let pointer = null, raf = 0, last = 0;
  function dance(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, .032);
    last = now;
    const active = visible && !document.hidden && !motion.matches;
    const matrix = active && pointer ? ink.getScreenCTM() : null;
    const p = matrix ? pointer.matrixTransform(matrix.inverse()) : null;
    // Keep a visible opening under the pointer even as the word scales down.
    const radius = matrix
      ? Math.min(39, Math.max(26, 52 / Math.hypot(matrix.a, matrix.b)))
      : 0;
    let moving = false;
    for (const l of letters) {
      const dx = l.cx - (p?.x ?? 0), dy = l.cy - (p?.y ?? 0);
      const r = Math.hypot(dx, dy);
      const power = p ? Math.max(0, 1 - r / radius) : 0;
      // Bend the displacement around the cursor. Hold the escape direction
      // near dead center so a rotating letter doesn't flip back and forth.
      if (power && (l.direction == null || r > 5)) {
        l.direction = Math.atan2(dy, dx) + .38;
        if (r < 5) l.direction = dy < 0 ? -1.9 : 1.24;
      }
      const push = Math.min(21, radius * .68) * power;
      const tx = push * Math.cos(l.direction ?? 0);
      const ty = push * Math.sin(l.direction ?? 0);
      if (!power) l.direction = null;
      for (let time = dt; time > 0; time -= 1 / 120) {
        const step = Math.min(time, 1 / 120);
        l.vx += (780 * (tx - l.x) - 27 * l.vx) * step;
        l.vy += (780 * (ty - l.y) - 27 * l.vy) * step;
        l.x += l.vx * step;
        l.y += l.vy * step;
      }
      if (!active || (!power && Math.hypot(l.x, l.y, l.vx, l.vy) < .025)) {
        l.x =
          l.y =
          l.vx =
          l.vy =
            0;
        l.node.removeAttribute("transform");
      } else {
        moving = true;
        l.node.setAttribute(
          "transform",
          "translate(" + l.x + " " + l.y + ") rotate(" +
            (l.x * 1.2 + l.vy * .038) + " " + l.cx + " 4)",
        );
      }
    }
    if (active && (moving || pointer)) raf = requestAnimationFrame(dance);
  }
  function point(e) {
    pointer = e && e.pointerType !== "touch" && !motion.matches
      ? new DOMPoint(e.clientX, e.clientY)
      : null;
    if (!raf && pointer) {
      last = performance.now();
      raf = requestAnimationFrame(dance);
    }
  }
  stage.addEventListener("pointermove", point);
  stage.addEventListener("pointerenter", point);
  for (const event of ["pointerleave", "pointercancel"]) {
    stage.addEventListener(event, () => point(null));
  }
  motion.addEventListener("change", () => point(null));
  function sync() {
    clearInterval(timer);
    if (motion.matches) {
      frame = 0;
      draw(frame);
    } else if (visible && !document.hidden) {
      timer = setInterval(() => {
        frame = (frame + 1) % data.length;
        draw(frame);
      }, 89);
    }
  }
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(stage);
})().catch((error) => console.warn("Memoria animation unavailable", error));
