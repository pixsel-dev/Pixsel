const fullTurn = Math.PI * 2;
const wrap = (value, period) => ((value % period) + period) % period;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

function cropToFrame(image, aspect, {focus = .5, quadrant}) {
  const [column, row] = quadrant ?? [0, 0];
  const divisor = quadrant ? 2 : 1;
  const tileWidth = image.naturalWidth / divisor;
  const tileHeight = image.naturalHeight / divisor;
  const edge = quadrant ? 2 : 0;
  const height = Math.min((tileWidth - edge * 2) / aspect, tileHeight - edge * 2);
  const width = height * aspect;
  return {
    x: tileWidth * column + (tileWidth - width) * .5,
    y: tileHeight * row + edge + (tileHeight - height - edge * 2) * focus,
    width,
    height,
  };
}

/** Mounts a rotating band of illustrated panels and returns its cleanup function. */
export function mountStampCarousel(root, artwork) {
  if (!root || artwork.length === 0) return () => {};
  root.classList.add('art-carousel');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.innerHTML = `
    <div class="art-stage" tabindex="0" aria-label="Artwork. Use the left and right arrow keys to browse.">
      <div class="art-fallback" aria-hidden="true"></div>
      <canvas aria-hidden="true"></canvas>
    </div>
    <p class="art-instruction">Scroll</p>
    <p class="art-announcement" role="status" aria-atomic="true"></p>
  `;

  const stage = root.querySelector('.art-stage');
  const canvas = stage.querySelector('canvas');
  const context = canvas.getContext('2d', {alpha: true});
  const fallback = stage.querySelector('.art-fallback');
  const announcement = root.querySelector('.art-announcement');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const signal = events.signal;
  const count = artwork.length;
  const interval = fullTurn / count;
  const panelArc = Math.min(interval * .82, 1.5);
  const aspect = 16 / 9;
  const slices = 144;
  const projectedX = new Float64Array(slices + 1);
  const projectedHalfHeight = new Float64Array(slices + 1);

  let width = 0;
  let height = 0;
  let ratio = 1;
  let focalLength = 0;
  let panelHeight = 0;
  let position = preference.matches ? 0 : root.clientWidth < 650 ? .055 : .14;
  let target = position;
  let speed = 0;
  let animation = 0;
  let previousTime = 0;
  let autoplay = count > 1 && !preference.matches;
  let resumeAfter = 0;
  let displayedIndex = -1;
  let lastWheelStep = -Infinity;
  let drag = null;

  const loadedImages = new Map();
  function loadImage(src) {
    if (loadedImages.has(src)) return loadedImages.get(src);
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
    const load = image.decode().then(() => image);
    loadedImages.set(src, load);
    return load;
  }
  const panels = artwork.map(item => {
    const panel = {image: null, crop: null};
    loadImage(item.src).then(image => {
      if (signal.aborted) return;
      panel.image = image;
      panel.crop = cropToFrame(image, aspect, item);
      draw();
    }).catch(() => {});
    return panel;
  });

  function showIndex(index, announce = false) {
    const item = artwork[index];
    if (displayedIndex !== index) {
      displayedIndex = index;
      const playbackHint = preference.matches || !context ? '' : ' Space pauses or resumes rotation.';
      stage.setAttribute('aria-label', item.alt + ' Use the arrow keys to browse.' + playbackHint);
      if (!fallback.hidden) {
        const [column, row] = item.quadrant ?? [0, 0];
        fallback.style.backgroundImage = 'url("' + new URL(item.src, document.baseURI).href.replaceAll('"', '%22') + '")';
        fallback.style.backgroundSize = item.quadrant ? '200% 200%' : 'cover';
        fallback.style.backgroundPosition = item.quadrant ? (column * 100) + '% ' + (row * 100) + '%' : 'center';
      }
    }
    if (announce) announcement.textContent = item.title + '. Panel ' + (index + 1) + ' of ' + count + '.';
  }

  function draw() {
    showIndex(wrap(Math.round(position), count));
    if (!context || !width || !height) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const centerY = height * .48;
    const halfView = Math.atan((width * .5 + 30) / focalLength);
    let hasVisibleArtwork = false;

    panels.forEach((panel, index) => {
      if (!panel.crop) return;
      const center = wrap((index - position) * interval + Math.PI, fullTurn) - Math.PI;
      const start = center - panelArc * .5;
      const end = center + panelArc * .5;
      if (end < -halfView || start > halfView) return;
      const {crop, image} = panel;
      const first = clamp(Math.floor((-halfView - start) / panelArc * slices), 0, slices - 1);
      const last = clamp(Math.ceil((halfView - start) / panelArc * slices), 1, slices);
      const sourceStep = crop.width / slices;
      const overscan = 1 / ratio;

      for (let slice = first; slice <= last; slice++) {
        const fraction = slice / slices;
        const angle = start + fraction * panelArc;
        const bow = .97 + .065 * Math.pow((fraction - .5) * 2, 2);
        projectedX[slice] = width * .5 + Math.tan(angle) * focalLength;
        projectedHalfHeight[slice] = panelHeight * .5 * bow / (.71 + .29 * Math.cos(angle));
      }

      // Clip the artwork once along the curve so the individual slices cannot
      // leave steps across the top and bottom of the panel as it moves.
      context.save();
      context.beginPath();
      context.moveTo(projectedX[first], centerY - projectedHalfHeight[first]);
      for (let slice = first + 1; slice <= last; slice++) {
        context.lineTo(projectedX[slice], centerY - projectedHalfHeight[slice]);
      }
      for (let slice = last; slice >= first; slice--) {
        context.lineTo(projectedX[slice], centerY + projectedHalfHeight[slice]);
      }
      context.closePath();
      context.clip();

      for (let slice = first; slice < last; slice++) {
        const x = projectedX[slice];
        const halfHeight = Math.max(projectedHalfHeight[slice], projectedHalfHeight[slice + 1]) + overscan;
        context.drawImage(image, crop.x + sourceStep * slice, crop.y, sourceStep, crop.height,
          x, centerY - halfHeight, projectedX[slice + 1] - x + overscan, halfHeight * 2);
      }
      context.restore();
      hasVisibleArtwork = true;
    });
    if (hasVisibleArtwork) fallback.hidden = true;
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2);
    const onPhone = width < 650;
    const panelWidth = Math.min(width * (onPhone ? .89 : .61), height * (onPhone ? 1.35 : 1.1));
    focalLength = panelWidth / (2 * Math.tan(panelArc * .5));
    panelHeight = panelWidth / aspect;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    draw();
  }

  function animate(time) {
    animation = 0;
    const elapsed = previousTime ? Math.min((time - previousTime) / 1000, .032) : 1 / 60;
    previousTime = time;
    if (autoplay && !drag && time >= resumeAfter) target += elapsed * .067;
    const lastPosition = position;
    speed += ((target - position) * 100 - speed * 18) * elapsed;
    position += speed * elapsed;

    if (Math.abs(target - position) < .001 && Math.abs(speed) < .002) {
      position = target;
      speed = 0;
    }
    if (lastPosition !== position) draw();
    if (autoplay || position !== target) schedule();
    else previousTime = 0;
  }

  function schedule() {
    if (!animation && (autoplay || position !== target) && !document.hidden && !preference.matches && context) {
      animation = requestAnimationFrame(animate);
    }
  }

  function move(destination, announce = false) {
    target = destination;
    resumeAfter = performance.now() + 850;
    if (preference.matches || !context) {
      cancelAnimationFrame(animation);
      animation = 0;
      previousTime = 0;
      position = target;
      speed = 0;
      draw();
    } else {
      schedule();
    }
    if (announce) showIndex(wrap(Math.round(target), count), true);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  schedule();

  root.addEventListener('keydown', event => {
    if (count < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === ' ' && !preference.matches && context) {
      event.preventDefault();
      if (event.repeat) return;
      autoplay = !autoplay;
      announcement.textContent = autoplay ? 'Rotation resumed.' : 'Rotation paused.';
      if (autoplay) {
        resumeAfter = 0;
        schedule();
      } else {
        target = position;
        speed = 0;
      }
      return;
    }
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    if (!forward && !backward) return;
    event.preventDefault();
    move(Math.round(target) + (forward ? 1 : -1), true);
  }, {signal});

  root.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || count < 2) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta || !event.cancelable) return;
    event.preventDefault();
    const step = event.deltaMode === 1 ? delta * 16 : event.deltaMode === 2 ? delta * height : delta;
    if (preference.matches || !context) {
      const now = performance.now();
      if (now - lastWheelStep < 220) return;
      lastWheelStep = now;
      move(Math.round(target) + Math.sign(delta), true);
    } else {
      move(target + clamp(step, -600, 600) / 480);
    }
  }, {passive: false, signal});

  stage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !event.isPrimary || count < 2) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, origin: target, axis: null};
  }, {signal});
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const x = drag.x - event.clientX;
    const y = drag.y - event.clientY;
    if (!drag.axis) {
      if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
      drag.axis = Math.abs(x) >= Math.abs(y) ? 'x' : 'y';
      stage.setPointerCapture(event.pointerId);
    }
    const distance = drag.axis === 'x' ? x : y;
    if (!preference.matches) move(drag.origin + distance / Math.max(width * .64, 130));
  }, {signal});

  function finishSwipe(event) {
    if (event.pointerId !== drag?.id || (event.type === 'lostpointercapture' && event.target !== stage)) return;
    const startingPoint = drag;
    drag = null;
    if (!startingPoint.axis) return;
    if (event.type !== 'pointerup') {
      move(Math.round(startingPoint.origin));
      return;
    }
    const distance = startingPoint.axis === 'x' ? startingPoint.x - event.clientX : startingPoint.y - event.clientY;
    if (Math.abs(distance) >= 24) {
      move(Math.round(startingPoint.origin) + Math.sign(distance), true);
    } else {
      move(Math.round(startingPoint.origin));
    }
  }

  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(event, finishSwipe, {signal});
  }

  preference.addEventListener('change', () => {
    autoplay = count > 1 && !preference.matches;
    displayedIndex = -1;
    move(Math.round(target));
    draw();
  }, {signal});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(animation);
      animation = 0;
      previousTime = 0;
    } else {
      schedule();
    }
  }, {signal});

  return () => {
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(animation);
    root.replaceChildren();
    root.classList.remove('art-carousel');
    root.removeAttribute('role');
    root.removeAttribute('aria-roledescription');
  };
}
