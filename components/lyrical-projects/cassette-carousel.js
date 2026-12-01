const keySteps = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1};
const labelNumber = number => String(number).padStart(2, '0');

export function mountCassetteCarousel(root, {projects, image, initialIndex = 0}) {
  const stage = root.querySelector('.cassette-stage');
  const title = root.querySelector('[data-project-title]');
  const description = root.querySelector('[data-project-description]');
  const format = root.querySelector('[data-project-format]');
  const count = root.querySelector('[data-project-count]');
  const previous = root.querySelector('[data-project-step="-1"]');
  const next = root.querySelector('[data-project-step="1"]');
  const dialog = root.querySelector('.cassette-dialog');
  const events = new AbortController();
  const listen = {signal: events.signal};
  const clamp = value => Math.max(0, Math.min(projects.length - 1, value));
  let index = clamp(initialIndex);
  let drag;
  let ignoreClick = false;
  let wheelDelta = 0;
  let lastWheelAt = -Infinity;
  let wheelUsed = false;

  root.style.setProperty('--cassette-image', `url("${image}")`);

  const tapes = projects.map((project, position) => {
    const tape = document.createElement('button');
    tape.type = 'button';
    tape.className = 'cassette-tape';
    tape.style.setProperty('--tape-color', project.color);
    tape.innerHTML = `<span class="cassette-face" aria-hidden="true">
      <img alt="" draggable="false">
      <span class="cassette-shell"></span>
      <span class="cassette-label"><strong>Project ${position + 1}</strong><small>DEMO TAPE<br>FICTIONAL CONCEPT</small></span>
      <span class="cassette-strip"><span>A / ${labelNumber(position + 1)}</span><span>PROJECT COLLECTION</span><span>60</span></span>
    </span>`;
    tape.querySelector('img').src = image;
    tape.addEventListener('click', () => {
      if (position === index) openProject();
      else select(position);
    }, listen);
    stage.append(tape);
    return tape;
  });

  function paint(progress) {
    tapes.forEach((tape, position) => tape.style.setProperty('--offset', position - progress));
  }

  function select(target) {
    const hadTapeFocus = tapes.includes(document.activeElement);
    index = clamp(target);
    const project = projects[index];

    paint(index);
    tapes.forEach((tape, position) => {
      const distance = Math.abs(position - index);
      tape.tabIndex = distance === 0 ? 0 : -1;
      tape.toggleAttribute('data-current', distance === 0);
      tape.toggleAttribute('data-outside', distance > 2);
      tape.setAttribute('aria-hidden', String(distance > 0));
      tape.setAttribute('aria-label', position === index ? `Open ${project.title}` : projects[position].title);
    });
    title.textContent = project.title;
    description.textContent = project.description;
    format.textContent = project.format;
    count.textContent = `${labelNumber(index + 1)} / ${labelNumber(projects.length)}`;
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === projects.length - 1));
    if (hadTapeFocus) tapes[index].focus({preventScroll: true});
  }

  function openProject() {
    const project = projects[index];
    dialog.querySelector('h2').textContent = project.title;
    dialog.querySelector('[data-dialog-description]').textContent = project.description;
    dialog.querySelector('[data-dialog-format]').textContent = project.format;
    dialog.showModal();
  }

  previous.addEventListener('click', () => { if (index > 0) select(index - 1); }, listen);
  next.addEventListener('click', () => { if (index < projects.length - 1) select(index + 1); }, listen);
  root.querySelector('[data-project-open]').addEventListener('click', openProject, listen);
  root.querySelector('[data-project-close]').addEventListener('click', () => dialog.close(), listen);

  root.addEventListener('keydown', event => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const step = keySteps[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    select(step ? index + step : event.key === 'Home' ? 0 : projects.length - 1);
  }, listen);

  root.addEventListener('wheel', event => {
    if (dialog.open || event.ctrlKey) return;
    event.preventDefault();
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const pixels = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1);
    if (event.timeStamp - lastWheelAt > 145 || pixels * wheelDelta < 0) {
      wheelDelta = 0;
      wheelUsed = false;
    }
    lastWheelAt = event.timeStamp;
    wheelDelta += pixels;
    if (!wheelUsed && Math.abs(wheelDelta) >= 28) {
      wheelUsed = true;
      select(index + Math.sign(wheelDelta));
    }
  }, {...listen, passive: false});

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, axis: null};
  }, listen);

  stage.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      stage.setPointerCapture(event.pointerId);
      stage.setAttribute('data-dragging', '');
    }
    drag.distance = drag.axis === 'x' ? -dx : -dy;
    const stride = drag.axis === 'x' ? stage.clientWidth * .53 : stage.clientHeight * .43;
    paint(clamp(index + Math.max(-1, Math.min(1, drag.distance / stride))));
  }, listen);

  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.axis) {
      ignoreClick = true;
      stage.removeAttribute('data-dragging');
      const moved = event.type === 'pointerup' && Math.abs(drag.distance) > 24;
      select(index + (moved ? Math.sign(drag.distance) : 0));
    }
    drag = undefined;
  }

  stage.addEventListener('pointerup', finishDrag, listen);
  stage.addEventListener('pointercancel', finishDrag, listen);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) finishDrag(event);
  }, listen);
  stage.addEventListener('pointerleave', event => {
    if (drag?.id === event.pointerId && !drag.axis) drag = undefined;
  }, listen);
  stage.addEventListener('click', event => {
    if (!ignoreClick || event.detail === 0) return;
    event.stopImmediatePropagation();
    ignoreClick = false;
  }, {...listen, capture: true});

  select(index);
  return () => events.abort();
}
