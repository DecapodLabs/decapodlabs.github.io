// One contour and wordmark transform per frame of the 8 x 9 ribbon atlas.
(async () => {
  const stage = document.querySelector('.orbit-stage');
  const ctx = stage.querySelector('canvas').getContext('2d');
  const hit = stage.querySelector('#orbit-hit');
  const word = stage.querySelector('#orbit-word');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const atlas = new Image();
  atlas.src = 'assets/orbit.png';
  const [{ paths, track }] = await Promise.all([
    fetch('assets/orbit.json').then(response => response.json()),
    atlas.decode()
  ]);
  let frame = 0, timer, visible = false;
  function draw() {
    const [x, y, angle, size] = track[frame];
    ctx.clearRect(0, 0, 260, 194);
    ctx.drawImage(atlas, frame % 8 * 440 + 90, Math.floor(frame / 8) * 194,
      260, 194, 0, 0, 260, 194);
    hit.setAttribute('d', paths[frame]);
    word.setAttribute('transform',
      `translate(${x - 90} ${y}) rotate(${angle}) scale(${size / 106})`);
  }
  function sync() {
    clearInterval(timer);
    if (motion.matches) {
      frame = 0;
      draw();
    } else if (visible && !document.hidden) {
      timer = setInterval(() => {
        frame = (frame + 1) % track.length;
        draw();
      }, 89);
    }
  }
  draw();
  stage.previousElementSibling.hidden = true;
  stage.hidden = false;
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(stage);
})().catch(error => console.warn('Memoria animation unavailable', error));
