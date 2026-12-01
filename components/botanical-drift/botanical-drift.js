const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const interpolate = (start, end, progress) => start + (end - start) * progress;
const ease = value => value * value * (3 - 2 * value);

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
          <span>Scroll to explore</span><span class="drift-progress"></span>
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
  const embeddedTouch = window.parent !== window ? enableEmbeddedTouch(viewport) : null;
  const startingHeights = [.08, .79, .18];
  const endingInsets = [.055, .17, .08];
  const centers = [.19, .5, .81];
  const travel = [.05, 0, .055];
  let width = 0;
  let height = 0;
  let frame = 0;

  function draw() {
    frame = 0;
    if (!height || reducedMotion.matches) return;
    const distance = viewport.scrollHeight - viewport.clientHeight;
    const progress = distance > 0 ? clamp(viewport.scrollTop / distance, 0, 1) : 0;
    const spread = ease(clamp(progress / .75, 0, 1));
    const narrow = width < 520;
    const tile = Math.min(width * .285, height * (narrow ? .64 : .55)) * (1 + spread * .25);
    const gap = clamp(width * .028, 9, 40);
    const titleFade = ease(clamp((progress - .22) / .35, 0, 1));
    stage.style.setProperty('--drift-gap', `${gap}px`);
    stage.style.setProperty('--drift-title', 1 - titleFade);
    stage.style.setProperty('--drift-title-shift', `${-height * .075 * titleFade}px`);
    stage.style.setProperty('--drift-progress', progress);

    columns.forEach((column, index) => {
      if (!column.childElementCount) return;
      const middle = index === 1;
      const size = tile * (middle ? .88 : 1);
      const stack = column.childElementCount * size + (column.childElementCount - 1) * gap;
      const drift = index === 0 ? -travel[index] : travel[index];
      const x = width * (centers[index] + spread * drift) - size / 2;
      const start = height * startingHeights[index];
      const end = height * (1 - endingInsets[index]) - stack;
      const phase = progress + Math.sin(progress * Math.PI) * (middle ? .14 : index === 0 ? .055 : -.065);
      const y = interpolate(start, Math.min(start - height * .1, end), phase);
      column.style.setProperty('--column-width', `${size}px`);
      column.style.setProperty('--column-x', `${x}px`);
      column.style.setProperty('--column-y', `${y}px`);
    });
  }

  function update() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  const resize = new ResizeObserver(() => {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    viewport.style.setProperty('--drift-height', `${height}px`);
    update();
  });
  resize.observe(viewport);
  viewport.addEventListener('scroll', update, {passive: true});
  reducedMotion.addEventListener('change', update);
  draw();

  return () => {
    resize.disconnect();
    viewport.removeEventListener('scroll', update);
    reducedMotion.removeEventListener('change', update);
    cancelAnimationFrame(frame);
    embeddedTouch?.abort();
    viewport.remove();
    root.classList.remove('botanical-drift');
  };
}

function enableEmbeddedTouch(viewport) {
  viewport.dataset.embedded = '';
  const events = new AbortController();
  const options = {signal: events.signal};
  let finger = null;

  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    finger = {id: event.pointerId, y: event.clientY};
    viewport.setPointerCapture(event.pointerId);
  }, options);
  viewport.addEventListener('pointermove', event => {
    if (event.pointerId !== finger?.id) return;
    viewport.scrollTop += finger.y - event.clientY;
    finger.y = event.clientY;
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    viewport.addEventListener(type, event => {
      if (event.pointerId === finger?.id) finger = null;
    }, options);
  }
  return events;
}
