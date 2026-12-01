let nextGallery = 0;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function addLight(photo, lamp, id) {
  const x = Number(lamp.x);
  const y = Number(lamp.y);
  const shape = `<ellipse cx="${x}" cy="${y}" rx="${Number(lamp.rx)}" ry="${Number(lamp.ry)}"/>`;
  photo.insertAdjacentHTML('beforeend', `<svg class="pull-cord-glow" viewBox="0 0 591.333 443.5" aria-hidden="true">
    <defs>
      <radialGradient id="${id}-spill"><stop stop-color="#fff5c7" stop-opacity=".83"/><stop offset=".45" stop-color="#ffe9a7" stop-opacity=".4"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-aura"><stop stop-color="#ffeaa7" stop-opacity=".32"/><stop offset="1" stop-color="#ffeaa7" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}-cone" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff1bd" stop-opacity=".26"/><stop offset="1" stop-color="#fff1bd" stop-opacity="0"/></linearGradient>
      <filter id="${id}-bloom" x="-60%" y="-120%" width="220%" height="340%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <ellipse cx="${x}" cy="${y}" rx="225" ry="180" fill="url(#${id}-aura)"/>
    <path d="M${x - 65} ${y} L18 422 L574 422 L${x + 65} ${y}Z" fill="url(#${id}-cone)" filter="url(#${id}-bloom)"/>
    <ellipse cx="296" cy="384" rx="274" ry="59" fill="url(#${id}-spill)"/>
    <g fill="#fff2bc" filter="url(#${id}-bloom)">${shape}</g>
    <g fill="#fff7d9">${shape}</g>
  </svg>`);
}

function attachCord(card, name, reduced, signal) {
  const photo = card.querySelector('.pull-cord-photo');
  const button = card.querySelector('.pull-cord-button');
  const paths = photo.querySelectorAll('.pull-cord-wire path');
  const state = card.querySelector('.pull-cord-state');
  let anchor = 0, rest = 0, x = 0, y = 0, vx = 0, vy = 0;
  let frame = 0, last = 0, drag = null, suppressClick = false;

  function draw() {
    const path = `M${anchor} 0 Q${anchor + x * .25} ${y * .55} ${anchor + x} ${y}`;
    paths.forEach(line => line.setAttribute('d', path));
    button.style.left = `${anchor + x}px`;
    button.style.top = `${y}px`;
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    x = vx = vy = 0;
    y = rest;
    draw();
  }

  function tick(time) {
    const dt = Math.min((time - (last || time - 16)) / 1000, .032);
    last = time;
    vx += (-x * 95 - vx * 10) * dt;
    vy += ((rest - y) * 155 - vy * 13) * dt;
    x += vx * dt;
    y += vy * dt;
    draw();
    if (Math.abs(x) + Math.abs(vx) + Math.abs(rest - y) + Math.abs(vy) < .35) {
      settle();
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  function spring() {
    if (reduced.matches) settle();
    else if (!frame) frame = requestAnimationFrame(tick);
  }

  function resize() {
    anchor = photo.clientWidth * .85;
    rest = Math.min(photo.clientHeight * .55, 220);
    if (!drag) settle();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(photo);
  resize();

  function toggle() {
    const on = photo.toggleAttribute('data-on');
    button.setAttribute('aria-pressed', String(on));
    state.textContent = on ? 'On' : 'Off';
  }
  button.setAttribute('aria-label', `Switch ${name} light`);
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    settle();
    drag = {id: event.pointerId, startX: event.clientX, startY: event.clientY, distance: 0, moved: 0};
    button.setPointerCapture(event.pointerId);
  }, {signal});
  button.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const horizontal = event.clientX - drag.startX;
    drag.distance = event.clientY - drag.startY;
    drag.moved = Math.max(drag.moved, Math.abs(horizontal), Math.abs(drag.distance));
    x = clamp(horizontal * .45, -24, 24);
    y = rest + clamp(drag.distance * .7, -10, Math.min(70, photo.clientHeight - rest + 6));
    draw();
  }, {signal});
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => {
      if (event.pointerId !== drag?.id) return;
      const threshold = clamp(photo.clientHeight * .21, 13, 26);
      suppressClick = type !== 'pointerup' || drag.moved >= 7;
      if (type === 'pointerup' && drag.distance >= threshold) toggle();
      drag = null;
      spring();
    }, {signal});
  }
  button.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) return;
    toggle();
    y = rest + 16;
    spring();
  }, {signal});
  reduced.addEventListener('change', settle, {signal});
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function mountPullCordCards(root, lamps) {
  const gallery = ++nextGallery;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const cleanups = lamps.map((lamp, index) => {
    const card = document.createElement('article');
    card.className = 'pull-cord-card';
    card.innerHTML = `<div class="pull-cord-photo">
      <img alt="" width="591" height="443">
      <svg class="pull-cord-wire" aria-hidden="true"><path/><path/></svg>
      <button type="button" class="pull-cord-button" aria-pressed="false">
        <span aria-hidden="true"></span>
      </button>
    </div>
    <div class="pull-cord-caption">
      <div class="pull-cord-name"><h2></h2><span class="pull-cord-price"></span></div>
      <p class="pull-cord-state" aria-live="polite">Off</p>
    </div>`;
    card.querySelector('h2').textContent = lamp.name;
    card.querySelector('.pull-cord-price').textContent = lamp.price;
    card.querySelector('img').src = lamp.src;
    root.append(card);
    addLight(card.querySelector('.pull-cord-photo'), lamp, `lamp-${gallery}-${index}`);
    const cleanup = attachCord(card, lamp.name, reduced, events.signal);
    return () => { cleanup(); card.remove(); };
  });
  return () => {
    events.abort();
    cleanups.forEach(cleanup => cleanup());
  };
}
