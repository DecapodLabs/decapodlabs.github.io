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
  // All glyphs share the same paint coordinates, including the diamond on the i.
  const link = stage.querySelector("#orbit-link");
  const dot = ink.querySelector('[fill="white"]');
  const ember = stage.querySelector("#orbit-ember");
  let glowFrame = 0;
  function lightWord() {
    cancelAnimationFrame(glowFrame);
    const lit = link.matches(":hover, :focus-visible");
    const paint = lit ? "url(#orbit-ember)" : "white";
    ink.setAttribute("stroke", paint);
    dot.setAttribute("fill", paint);
    ember.removeAttribute("gradientTransform");
    if (!lit || motion.matches || document.hidden) return;

    let start = performance.now(), duration = 0, from = 0, to = 0;
    function drift(now) {
      if (now - start >= duration) {
        start = now;
        duration = 950 + Math.random() * 850;
        from = to;
        to = (from > 0 ? -1 : 1) * (21 + Math.random() * 19);
      }
      const phase = Math.max(0, now - start) / duration;
      const x = from + (to - from) * (1 - Math.cos(Math.PI * phase)) / 2;
      ember.setAttribute("gradientTransform", "translate(" + x + " 0)");
      glowFrame = requestAnimationFrame(drift);
    }
    glowFrame = requestAnimationFrame(drift);
  }
  for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) {
    link.addEventListener(event, lightWord);
  }
  motion.addEventListener("change", lightWord);
  document.addEventListener("visibilitychange", lightWord);
  lightWord();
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
    const p = active && pointer && hit.matches(":hover")
      ? pointer.matrixTransform(ink.getScreenCTM().inverse())
      : null;
    let moving = false;
    for (const l of letters) {
      const dx = l.cx - (p?.x ?? 0), dy = l.cy - (p?.y ?? 0);
      const r = Math.hypot(dx, dy);
      const power = p ? Math.max(0, 1 - r / 29) ** 2 : 0;
      // A tangential kick curls the wave as it crosses the word.
      const tx = power * 3.5 * Math.tanh(dx / 6);
      const ty = power * 9.5 *
        Math.tanh((dy + .48 * dx + (dy >= 0 ? 2 : -2)) / 3);
      for (let time = dt; time > 0; time -= 1 / 120) {
        const step = Math.min(time, 1 / 120);
        l.vx += (520 * (tx - l.x) - 25 * l.vx) * step;
        l.vy += (520 * (ty - l.y) - 25 * l.vy) * step;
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
            (l.x * 3 + l.vy * .038) + " " + l.cx + " 4)",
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
