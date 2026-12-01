const items = [
  ['Index', 'grid'],
  ['Work', 'case'],
  ['Journal', 'book'],
  ['Contact', 'mail'],
];

function renderKeys(nav) {
  nav.innerHTML = items.map(([label, icon], index) => {
    const glyph = `<span class="glyph glyph--${icon}" aria-hidden="true"></span>`;
    const content = `${glyph}<span>${label}</span>`;
    return `<button class="nav-key" type="button" data-index="${index}" aria-pressed="false">${content}</button>`;
  }).join('');
}

export function mountIrisMenu(stage) {
  const nav = stage.querySelector('.study-nav');
  renderKeys(nav);
  const buttons = [...nav.querySelectorAll('.nav-key')];
  const status = stage.querySelector('[role="status"]');
  let current = -1;
  const toggle = stage.querySelector('.iris-toggle');
  const panel = stage.querySelector('.iris-options');
  const readout = stage.querySelector('.iris-readout');

  function choose(index) {
    if (current === index) return;
    const label = items[index][0];
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    status.textContent = label + ' selected';
    readout.textContent = label;
    current = index;
  }

  function setIris(open, restoreFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? 'Close' : 'Menu';
    panel.inert = !open;
    panel.setAttribute('aria-hidden', String(!open));
    stage.toggleAttribute('data-menu-open', open);
    if (restoreFocus) toggle.focus({preventScroll: true});
  }

  nav.addEventListener('click', event => {
    const key = event.target.closest('.nav-key');
    if (!key) return;
    choose(Number(key.dataset.index));
    setIris(false, true);
  });

  nav.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const start = buttons.indexOf(document.activeElement);
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
      (start + direction + buttons.length) % buttons.length;
    buttons[index].focus({preventScroll: true});
  });

  toggle.addEventListener('click', () => setIris(toggle.getAttribute('aria-expanded') !== 'true'));
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setIris(false, true);
    }
  });
  new ResizeObserver(() => {
    const x = toggle.offsetLeft + toggle.offsetWidth / 2;
    const y = toggle.offsetTop + toggle.offsetHeight / 2;
    const radius = Math.hypot(Math.max(x, stage.clientWidth - x), Math.max(y, stage.clientHeight - y));
    stage.style.setProperty('--iris-x', x + 'px');
    stage.style.setProperty('--iris-y', y + 'px');
    stage.style.setProperty('--iris-radius', Math.ceil(radius + 2) + 'px');
  }).observe(stage);

  choose(0);
}
