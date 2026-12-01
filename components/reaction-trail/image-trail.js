const normalize = (number, min, max) => Math.max(min, Math.min(max, number));
const tilt = [0, -12, 9, -7, 13, -4, 6, -10];

export function createStickerArt(image) {
  const art = document.createElement('div');
  art.className = 'trail-art';
  art.setAttribute('aria-hidden', 'true');
  if (image.quadrant) {
    const [column, row] = image.quadrant;
    art.dataset.atlas = '';
    art.style.backgroundImage = 'url("' + new URL(image.src, document.baseURI).href.replaceAll('"', '%22') + '")';
    art.style.backgroundPosition = (column * 100) + '% ' + (row * 100) + '%';
  } else {
    const element = document.createElement('img');
    element.src = image.src;
    element.alt = '';
    element.decoding = 'async';
    art.append(element);
  }
  return art;
}

/**
 * Attach a trail to a focusable surface. Images can be {src} entries or
 * {src, quadrant: [column, row]} entries for equal cells of a 2×2 sticker sheet.
 */
export function createImageTrail(surface, {images = [], spacing = 68, lifetime = 1240, maxStickers = 18} = {}) {
  const layer = document.createElement('div');
  layer.className = 'image-trail-layer';
  layer.setAttribute('aria-hidden', 'true');
  surface.append(layer);

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const signal = events.signal;
  const delay = normalize(lifetime, 250, 4000);
  const step = normalize(spacing, 20, 240);
  const limit = Math.round(normalize(maxStickers, 1, 30));
  const running = new Map();
  let pack = images.slice();
  let index = 0;
  let lastPoint = null;
  let remainder = 0;
  let queuedPoint = null;
  let frame = 0;
  let activePointer = null;
  let keyboardPoint = null;

  function remove(node) {
    const animation = running.get(node);
    running.delete(node);
    animation?.cancel();
    node.remove();
  }

  function stamp(x, y, dx = 0, dy = 0) {
    if (!pack.length) return;
    surface.dataset.trailStarted = '';
    const image = pack[index % pack.length];
    const offset = tilt[index % tilt.length];
    index++;
    const node = document.createElement('div');
    node.className = 'trail-sticker';
    node.style.left = x + 'px';
    node.style.top = y + 'px';
    node.append(createStickerArt(image));
    layer.append(node);
    if (running.size >= limit) remove(running.keys().next().value);

    const travel = Math.hypot(dx, dy) || 1;
    const driftX = dx / travel * 17;
    const driftY = dy / travel * 13 + 10;
    const origin = 'translate(-50%, -50%)';
    const placement = origin + ' rotate(' + offset + 'deg)';
    const frames = media.matches ? [
      {opacity: 0, transform: origin},
      {opacity: 1, transform: origin, offset: .1},
      {opacity: 1, transform: origin, offset: .43},
      {opacity: 0, transform: origin},
    ] : [
      {opacity: 0, transform: placement + ' scale(.72)'},
      {opacity: 1, transform: placement + ' scale(1)', offset: .16},
      {opacity: .98, transform: placement + ' scale(.97)', offset: .48},
      {opacity: 0, transform: origin + ' translate(' + driftX + 'px,' + driftY + 'px) rotate(' + (offset * 1.7) + 'deg) scale(.79)'},
    ];
    const animation = node.animate(frames, {duration: media.matches ? Math.min(delay, 940) : delay, easing: 'ease-out', fill: 'both'});
    running.set(node, animation);
    animation.onfinish = () => remove(node);
  }

  function record() {
    frame = 0;
    if (!queuedPoint) return;
    const rect = surface.getBoundingClientRect();
    const point = {x: queuedPoint.x - rect.left, y: queuedPoint.y - rect.top};
    queuedPoint = null;
    if (point.x < 0 || point.x > rect.width || point.y < 0 || point.y > rect.height) {
      lastPoint = null;
      remainder = 0;
      return;
    }

    if (!lastPoint) {
      stamp(point.x, point.y);
    } else {
      const dx = point.x - lastPoint.x;
      const dy = point.y - lastPoint.y;
      const distance = Math.hypot(dx, dy);
      for (let passed = step - remainder; passed <= distance; passed += step) {
        const progress = passed / distance;
        stamp(lastPoint.x + dx * progress, lastPoint.y + dy * progress, dx, dy);
      }
      remainder = (remainder + distance) % step;
    }
    lastPoint = point;
  }

  function queue(event) {
    queuedPoint = {x: event.clientX, y: event.clientY};
    if (!frame) frame = requestAnimationFrame(record);
  }

  function resetPath() {
    cancelAnimationFrame(frame);
    frame = 0;
    queuedPoint = null;
    lastPoint = null;
    remainder = 0;
  }

  surface.addEventListener('pointermove', event => {
    if (!event.isPrimary || (event.pointerType !== 'mouse' && event.pointerId !== activePointer)) return;
    queue(event);
  }, {signal});

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType !== 'mouse') {
      activePointer = event.pointerId;
      surface.setPointerCapture(event.pointerId);
      resetPath();
    }
    queue(event);
  }, {signal});

  surface.addEventListener('pointerleave', () => {
    if (activePointer === null) resetPath();
  }, {signal});

  function release(event) {
    if (event.pointerId !== activePointer) return;
    if (event.type === 'pointerup' && frame) {
      cancelAnimationFrame(frame);
      record();
    }
    activePointer = null;
    resetPath();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, release, {signal});
  }

  surface.addEventListener('keydown', event => {
    if (event.target !== surface || event.altKey || event.ctrlKey || event.metaKey) return;
    const left = event.key === 'ArrowLeft';
    const right = event.key === 'ArrowRight';
    const up = event.key === 'ArrowUp';
    const down = event.key === 'ArrowDown';
    if (!left && !right && !up && !down) return;
    event.preventDefault();
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    keyboardPoint ??= {x: width / 2, y: height / 2};
    const dx = Number(right) - Number(left);
    const dy = Number(down) - Number(up);
    keyboardPoint.x = normalize(keyboardPoint.x + dx * step, 12, Math.max(width - 12, 12));
    keyboardPoint.y = normalize(keyboardPoint.y + dy * step, 12, Math.max(height - 12, 12));
    stamp(keyboardPoint.x, keyboardPoint.y, dx, dy);
  }, {signal});

  function clear() {
    for (const node of running.keys()) remove(node);
    resetPath();
    keyboardPoint = null;
    delete surface.dataset.trailStarted;
  }

  return {
    setImages(nextImages) {
      pack = nextImages.slice();
      index = 0;
      clear();
    },
    destroy() {
      events.abort();
      clear();
      layer.remove();
    },
  };
}
