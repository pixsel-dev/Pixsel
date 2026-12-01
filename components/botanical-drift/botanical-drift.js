const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const interpolate = (start, end, progress) => start + (end - start) * progress;
const ease = value => value * value * (3 - 2 * value);
const lanes = [
  {startX: .16, endX: .145, startY: .415, endInset: .07, startWidth: .222, endWidth: .317, pace: .075},
  {startX: .426, endX: .5, startY: .59, endInset: .13, startWidth: .218, endWidth: .3, pace: .16},
  {startX: .763, endX: .855, startY: .196, endInset: .05, startWidth: .347, endWidth: .329, pace: -.065},
];

/** Mount a sticky, scroll-driven image gallery in a container with a defined height. */
export function mountBotanicalDrift(root, artwork, {title = ['Botanical', 'Drift']} = {}) {
  if (!root || !artwork.length) return () => {};

  const viewport = document.createElement('section');
  viewport.className = 'drift-viewport';
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', title.join(' '));
  viewport.innerHTML = `
    <div class="drift-track">
      <div class="drift-stage">
        <h1 class="drift-heading"></h1>
        <div class="drift-controls" aria-hidden="true">
          <span class="drift-cue"><span class="drift-wheel">Scroll</span><span class="drift-touch">Swipe</span> to explore</span>
          <span class="drift-progress"></span>
        </div>
      </div>
    </div>
  `;
  const stage = viewport.querySelector('.drift-stage');
  const heading = viewport.querySelector('.drift-heading');
  heading.append(title[0], ' ');
  if (title[1]) {
    const accent = document.createElement('em');
    accent.textContent = title[1];
    heading.append(accent);
  }

  const columns = Array.from({length: 3}, () => {
    const column = document.createElement('div');
    column.className = 'drift-column';
    stage.append(column);
    return column;
  });
  for (const [index, item] of artwork.entries()) {
    const image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt;
    image.width = image.height = 900;
    image.decoding = 'async';
    const frame = document.createElement('figure');
    frame.append(image);
    columns[[0, 2, 1][index % columns.length]].append(frame);
  }
  root.classList.add('botanical-drift');
  root.append(viewport);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep touch scrolling inside the gallery when the iframe's host has a fixed overlay.
  const stopTouch = window.parent !== window ? enableEmbeddedTouch(viewport, reducedMotion) : null;
  let width = 0;
  let height = 0;
  let distance = 0;
  let gap = 0;
  let baseSizes = [];
  let target = 0;
  let progress = 0;
  let previousTime = 0;
  let frame = 0;

  function draw() {
    const spread = ease(clamp(progress / .76, 0, 1));
    const titleFade = ease(clamp((progress - .085) / .31, 0, 1));
    heading.style.opacity = 1 - titleFade;
    heading.style.transform = `translate3d(0, ${-height * .115 * titleFade}px, 0)`;
    stage.style.setProperty('--drift-progress', progress);

    columns.forEach((column, index) => {
      if (!column.childElementCount) return;
      const lane = lanes[index];
      const baseSize = baseSizes[index];
      const endSize = Math.min(width * lane.endWidth, height * .7);
      const size = interpolate(baseSize, endSize, spread);
      const scale = size / baseSize;
      const stack = (column.childElementCount * baseSize + (column.childElementCount - 1) * gap) * scale;
      const x = width * interpolate(lane.startX, lane.endX, spread) - size / 2;
      const endY = Math.min(-height * .06, height * (1 - lane.endInset) - stack);
      const phase = progress + Math.sin(progress * Math.PI) * lane.pace;
      const y = interpolate(height * lane.startY, endY, phase);
      column.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    });
  }

  function animate(now) {
    const delta = previousTime ? clamp(now - previousTime, 1, 40) : 16;
    previousTime = now;
    const difference = target - progress;
    progress = Math.abs(difference) < .0006 ? target : progress + difference * (1 - Math.exp(-delta / 76));
    draw();
    frame = progress === target ? 0 : requestAnimationFrame(animate);
    if (!frame) previousTime = 0;
  }

  function update() {
    if (reducedMotion.matches || !height) return;
    target = distance ? clamp(viewport.scrollTop / distance, 0, 1) : 0;
    if (!frame && target !== progress) frame = requestAnimationFrame(animate);
  }

  function measure() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    viewport.style.setProperty('--drift-height', `${height}px`);
    if (!width || !height || reducedMotion.matches) {
      heading.style.removeProperty('opacity');
      heading.style.removeProperty('transform');
      columns.forEach(column => column.style.removeProperty('transform'));
      return;
    }
    distance = Math.max(0, viewport.scrollHeight - height);
    gap = clamp(width * .027, 9, 32);
    baseSizes = lanes.map(lane => Math.min(width * lane.startWidth, height * .7));
    stage.style.setProperty('--drift-gap', `${gap}px`);
    columns.forEach((column, index) => column.style.setProperty('--column-width', `${baseSizes[index]}px`));
    target = progress = distance ? clamp(viewport.scrollTop / distance, 0, 1) : 0;
    draw();
  }

  const resize = new ResizeObserver(measure);
  resize.observe(viewport);
  viewport.addEventListener('scroll', update, {passive: true});
  reducedMotion.addEventListener('change', measure);
  measure();

  return () => {
    resize.disconnect();
    viewport.removeEventListener('scroll', update);
    reducedMotion.removeEventListener('change', measure);
    cancelAnimationFrame(frame);
    stopTouch?.();
    viewport.remove();
    root.classList.remove('botanical-drift');
  };
}

function enableEmbeddedTouch(viewport, reducedMotion) {
  viewport.dataset.embedded = '';
  const events = new AbortController();
  const options = {signal: events.signal};
  let finger = null;
  let glide = 0;
  let speed = 0;
  let lastFrame = 0;

  function stopGlide() {
    cancelAnimationFrame(glide);
    glide = 0;
  }

  function coast(now) {
    const delta = clamp(now - lastFrame, 1, 32);
    const before = viewport.scrollTop;
    viewport.scrollTop = before + speed * delta;
    speed *= Math.exp(-delta / 150);
    lastFrame = now;
    glide = Math.abs(speed) > .035 && viewport.scrollTop !== before ? requestAnimationFrame(coast) : 0;
  }

  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    stopGlide();
    finger = {id: event.pointerId, y: event.clientY, time: event.timeStamp, speed: 0};
    viewport.setPointerCapture(event.pointerId);
  }, options);
  viewport.addEventListener('pointermove', event => {
    if (event.pointerId !== finger?.id) return;
    const distance = finger.y - event.clientY;
    const speed = clamp(distance / Math.max(event.timeStamp - finger.time, 12), -2.2, 2.2);
    viewport.scrollTop += distance;
    finger.speed = interpolate(finger.speed, speed, .55);
    finger.y = event.clientY;
    finger.time = event.timeStamp;
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    viewport.addEventListener(type, event => {
      if (event.pointerId !== finger?.id) return;
      if (type === 'pointerup' && !reducedMotion.matches && event.timeStamp - finger.time < 90) {
        speed = finger.speed;
        lastFrame = performance.now();
        glide = requestAnimationFrame(coast);
      }
      finger = null;
    }, options);
  }
  viewport.addEventListener('wheel', stopGlide, {passive: true, ...options});
  viewport.addEventListener('keydown', stopGlide, options);
  reducedMotion.addEventListener('change', stopGlide, options);
  return () => {
    stopGlide();
    events.abort();
  };
}
