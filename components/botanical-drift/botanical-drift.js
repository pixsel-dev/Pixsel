const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const interpolate = (start, end, progress) => start + (end - start) * progress;
const ease = value => value * value * (3 - 2 * value);
const lanes = [
  {startX: .163, endX: .137, startY: .29, endInset: .14, startWidth: .247, endWidth: .309, pace: .09},
  {startX: .493, endX: .5, startY: .07, endInset: .1, startWidth: .318, endWidth: .343, pace: .15},
  {startX: .827, endX: .868, startY: .21, endInset: .18, startWidth: .247, endWidth: .309, pace: -.075},
];
const portraitLanes = [
  {startX: .248, endX: .229, startY: .158, endInset: .07, startWidth: .423, endWidth: .471, pace: .095},
  {startX: .745, endX: .768, startY: .046, endInset: .13, startWidth: .423, endWidth: .471, pace: -.075},
];
const narrowLane = [
  {startX: .5, endX: .5, startY: .055, endInset: .045, startWidth: .88, endWidth: .91, pace: .025},
];

/** Mount a sticky, scroll-driven image gallery in a container with a defined height. */
export function mountBotanicalDrift(root, artwork, {title = 'Sticky Scroll Gallery', cover = artwork[0]} = {}) {
  if (!root || !artwork.length) return () => {};

  const viewport = document.createElement('section');
  viewport.className = 'drift-viewport';
  viewport.tabIndex = 0;
  const label = Array.isArray(title) ? title.join(' ') : title;
  viewport.setAttribute('aria-label', label);
  viewport.setAttribute('aria-description', 'Scroll, swipe, or press Page Down to explore the gallery.');
  viewport.innerHTML = `
    <div class="drift-track">
      <div class="drift-stage">
        <h1 class="drift-heading"></h1>
        <button class="drift-restart" type="button" disabled>Back to cover</button>
        <div class="drift-progress" aria-hidden="true"></div>
      </div>
    </div>
  `;
  const stage = viewport.querySelector('.drift-stage');
  const heading = viewport.querySelector('.drift-heading');
  const restart = viewport.querySelector('.drift-restart');
  heading.textContent = label;

  const columns = Array.from({length: 3}, () => {
    const column = document.createElement('div');
    column.className = 'drift-column';
    stage.append(column);
    return column;
  });
  const photos = [cover, ...artwork.filter(item => item !== cover)];
  const plates = photos.map(item => {
    const ratio = item.ratio || 1;
    const image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt;
    image.width = 900;
    image.height = Math.round(900 / ratio);
    image.decoding = 'async';
    const frame = document.createElement('figure');
    if (item === cover) frame.className = 'drift-cover-tile';
    frame.style.setProperty('--plate-ratio', ratio);
    frame.append(image);
    return {frame, ratio};
  });

  const openingImage = document.createElement('div');
  openingImage.className = 'drift-cover';
  openingImage.setAttribute('aria-hidden', 'true');
  const openingPhoto = document.createElement('img');
  openingPhoto.src = cover.src;
  openingPhoto.alt = '';
  openingPhoto.fetchPriority = 'high';
  openingImage.append(openingPhoto);
  stage.append(openingImage);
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
  let layout;
  let columnRatios = [];
  let target = 0;
  let progress = 0;
  let previousTime = 0;
  let frame = 0;

  function draw() {
    const opening = ease(clamp(progress / .34, 0, 1));
    const galleryProgress = clamp((progress - .32) / .68, 0, 1);
    const spread = ease(galleryProgress);
    const titleFade = ease(clamp((progress - .035) / .135, 0, 1));
    heading.style.opacity = 1 - titleFade;
    heading.style.transform = `translate3d(0, ${-height * .09 * titleFade}px, 0)`;
    restart.style.opacity = ease(clamp((progress - .87) / .11, 0, 1));
    restart.disabled = progress < .91;
    stage.style.setProperty('--drift-progress', progress);

    columns.forEach((column, index) => {
      if (!column.childElementCount) return;
      const lane = layout[index];
      const baseSize = baseSizes[index];
      const endSize = Math.min(width * lane.endWidth, height * .7);
      const size = interpolate(baseSize, endSize, spread);
      const scale = size / baseSize;
      const stack = (columnRatios[index] * baseSize + (column.childElementCount - 1) * gap) * scale;
      const x = width * interpolate(lane.startX, lane.endX, spread) - size / 2;
      const endY = Math.min(-height * .06, height * (1 - lane.endInset) - stack);
      const phase = galleryProgress + Math.sin(galleryProgress * Math.PI) * lane.pace;
      const y = interpolate(height * lane.startY, endY, phase);
      column.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      if (index === 0) {
        const tileHeight = size / plates[0].ratio;
        openingImage.style.inset = `${y * opening}px ${(width - x - size) * opening}px ${(height - y - tileHeight) * opening}px ${x * opening}px`;
        openingImage.style.setProperty('--drift-cover-veil', 1 - opening);
        openingImage.style.visibility = opening < 1 ? 'visible' : 'hidden';
      }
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

  function setLayout(next) {
    if (layout === next) return;
    layout = next;
    stage.style.setProperty('--drift-columns', layout.length);
    const groups = columns.map(() => []);
    plates.forEach((plate, index) => groups[index % layout.length].push(plate));
    columnRatios = groups.map(group => group.reduce((sum, plate) => sum + 1 / plate.ratio, 0));
    columns.forEach((column, index) => column.replaceChildren(...groups[index].map(plate => plate.frame)));
  }

  function measure() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    const measuredWidth = viewport.clientWidth;
    const measuredHeight = viewport.clientHeight;
    const resized = width !== measuredWidth || height !== measuredHeight;
    const preserveProgress = resized && distance > 0;
    width = measuredWidth;
    height = measuredHeight;
    viewport.style.setProperty('--drift-height', `${height}px`);
    const portrait = width < 560 || height > width * .92;
    setLayout(height > width * 2.38 ? narrowLane : portrait ? portraitLanes : lanes);
    if (!width || !height || reducedMotion.matches) {
      heading.style.removeProperty('opacity');
      heading.style.removeProperty('transform');
      columns.forEach(column => column.style.removeProperty('transform'));
      return;
    }
    distance = Math.max(0, viewport.scrollHeight - height);
    if (preserveProgress) viewport.scrollTop = distance * progress;
    gap = clamp(Math.max(width * .024, height * .022), 9, 36);
    baseSizes = layout.map(lane => Math.min(width * lane.startWidth, height * .7));
    stage.style.setProperty('--drift-gap', `${gap}px`);
    columns.forEach((column, index) => column.style.setProperty('--column-width', `${baseSizes[index] ?? 0}px`));
    target = progress = distance ? clamp(viewport.scrollTop / distance, 0, 1) : 0;
    draw();
  }

  const resize = new ResizeObserver(measure);
  resize.observe(viewport);
  viewport.addEventListener('scroll', update, {passive: true});
  reducedMotion.addEventListener('change', measure);
  restart.addEventListener('click', () => {
    viewport.focus({preventScroll: true});
    viewport.scrollTop = 0;
  });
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
