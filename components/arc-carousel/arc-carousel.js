const carousel = document.querySelector('.arc-carousel');
const track = carousel.querySelector('.arc-track');
const cards = [...track.querySelectorAll('.arc-card')];
const status = carousel.querySelector('.arc-status');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = (value, length) => ((value % length) + length) % length;
const relative = (index, center) => wrap(index - center + cards.length / 2, cards.length) - cards.length / 2;

let position = cards.findIndex(card => card.hasAttribute('data-current'));
let target = position;
let frame = 0;
let cardWidth = 0;
let spacing = 0;
let drop = 0;
let gesture;
let wheelTravel = 0;
let lastWheelInput = -Infinity;
let lastWheelStep = -Infinity;

function draw() {
  for (const [index, card] of cards.entries()) {
    const offset = relative(index, position);
    const distance = Math.abs(offset);
    const centerLift = cardWidth * .055 * Math.max(0, 1 - distance);
    const x = offset * spacing;
    const y = drop * distance ** 1.62 - centerLift;
    const z = cardWidth * (.08 - .31 * Math.min(distance, 2.65));
    const tilt = Math.sign(offset) * Math.min(22 * distance, 56);
    const turn = Math.sign(offset) * Math.min(9 * distance, 22);
    card.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotate(${tilt}deg) rotateY(${turn}deg)`;
    card.style.zIndex = String(8 - Math.round(distance * 2));
    card.toggleAttribute('data-offstage', distance > 2.65);
  }
}

function settle() {
  position = target = wrap(target, cards.length);
  draw();
  for (const [index, card] of cards.entries()) {
    card.toggleAttribute('data-current', index === target);
    card.setAttribute('aria-hidden', String(index !== target));
  }
  status.textContent = `${target + 1} of ${cards.length}. ${cards[target].querySelector('img').alt}.`;
}

function goTo(next) {
  cancelAnimationFrame(frame);
  target = next;
  const start = position;
  const distance = target - start;
  if (reduceMotion.matches || Math.abs(distance) < .002) {
    settle();
    return;
  }
  const duration = Math.min(700, 440 + Math.abs(distance) * 130);
  const startTime = performance.now();

  function animate(now) {
    const time = Math.min(1, (now - startTime) / duration);
    position = start + distance * (1 - (1 - time) ** 4);
    if (time === 1) {
      settle();
      return;
    }
    draw();
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}

function measure() {
  cardWidth = cards[0].offsetWidth;
  spacing = Math.max(track.clientWidth * .365, cardWidth * 1.26);
  drop = Math.min(track.clientHeight * .10, cardWidth * .43);
  draw();
}

for (const arrow of carousel.querySelectorAll('[data-step]')) {
  arrow.addEventListener('click', () => goTo(target + Number(arrow.dataset.step)));
}

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goTo(target + (event.key === 'ArrowLeft' ? -1 : 1));
});

carousel.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey || gesture) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta) return;
  event.preventDefault();

  const now = performance.now();
  const newGesture = now - lastWheelInput > 150;
  lastWheelInput = now;
  if (newGesture || Math.sign(delta) !== Math.sign(wheelTravel)) wheelTravel = 0;
  if (!newGesture && now - lastWheelStep < 340) return;

  const pixels = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientHeight : 1;
  wheelTravel += delta * pixels;
  if (Math.abs(wheelTravel) < 42) return;
  goTo(target + Math.sign(wheelTravel));
  lastWheelStep = now;
  wheelTravel = 0;
}, {passive: false});

track.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  cancelAnimationFrame(frame);
  const card = event.target.closest('.arc-card');
  gesture = {id: event.pointerId, x: event.clientX, position, card: cards.indexOf(card)};
  track.setPointerCapture(event.pointerId);
});

track.addEventListener('pointermove', event => {
  if (gesture?.id !== event.pointerId) return;
  const distance = gesture.x - event.clientX;
  if (Math.abs(distance) < 6 && !track.classList.contains('is-dragging')) return;
  track.classList.add('is-dragging');
  if (reduceMotion.matches) return;
  position = gesture.position + distance / spacing;
  draw();
});

function release(event) {
  if (gesture?.id !== event.pointerId) return;
  const start = Math.round(gesture.position);
  const delta = gesture.x - event.clientX;
  let next = Math.round(position);
  if (event.type === 'pointerup') {
    if (Math.abs(delta) >= 32) {
      if (next === start) next = start + Math.sign(delta);
    } else if (Math.abs(delta) < 6 && gesture.card >= 0) {
      next += relative(gesture.card, next);
    }
  }
  gesture = undefined;
  track.classList.remove('is-dragging');
  goTo(next);
}

track.addEventListener('pointerup', release);
track.addEventListener('pointercancel', release);
track.addEventListener('lostpointercapture', release);
reduceMotion.addEventListener('change', () => {
  if (!reduceMotion.matches) return;
  cancelAnimationFrame(frame);
  settle();
});

measure();
settle();
track.classList.add('is-ready');
new ResizeObserver(measure).observe(track);
