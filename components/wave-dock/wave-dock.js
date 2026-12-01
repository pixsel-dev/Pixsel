const items = [
  ['Home', 'home'],
  ['Explore', 'compass'],
  ['Saved', 'bookmark'],
  ['Profile', 'profile'],
];

const iconPaths = {
  home: 'M3.4 10.7 12 3.7l8.6 7v8.6a1 1 0 0 1-1 1h-4.8v-6.2H9.2v6.2H4.4a1 1 0 0 1-1-1z',
  compass: 'M20.6 12a8.6 8.6 0 1 1-17.2 0 8.6 8.6 0 0 1 17.2 0z M16.1 7.9l-2.2 6-6 2.2 2.2-6z',
  bookmark: 'M7.3 4h9.4A1.3 1.3 0 0 1 18 5.3v14.9l-6-4.1-6 4.1V5.3A1.3 1.3 0 0 1 7.3 4z',
  profile: 'M15.8 8a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 0 1 7.6 0z M4.6 20.2a7.5 7.5 0 0 1 14.8 0z',
};
const iconMasks = makeIconMasks(iconPaths);

function makeIconMasks(paths) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 120;
  const pen = canvas.getContext('2d');
  const masks = {};
  if (!pen) return masks;
  pen.scale(5, 5);
  pen.lineWidth = 1.7;
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  for (const [name, path] of Object.entries(paths)) {
    pen.clearRect(0, 0, 24, 24);
    pen.stroke(new Path2D(path));
    masks[name] = canvas.toDataURL();
  }
  return masks;
}

function renderKeys(nav) {
  nav.innerHTML = items.map(([label, icon], index) => {
    const glyph = `<span class="glyph glyph--${icon}" aria-hidden="true"><i class="line-icon" style="--icon-mask:url(${iconMasks[icon]})"></i></span>`;
    const content = `${glyph}<span>${label}</span>`;
    const face = `<span class="dock-key-face">${content}</span>`;
    return `<button class="nav-key" type="button" data-index="${index}" aria-pressed="false">${face}</button>`;
  }).join('');
}

export function mountWaveDock(stage) {
  const nav = stage.querySelector('.study-nav');
  renderKeys(nav);
  const buttons = [...nav.querySelectorAll('.nav-key')];
  const status = stage.querySelector('[role="status"]');
  let current = -1;

  function choose(index) {
    if (current === index) return;
    const label = items[index][0];
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    status.textContent = label + ' selected';
    stage.style.setProperty('--index', index);
    current = index;
  }

  nav.addEventListener('click', event => {
    const key = event.target.closest('.nav-key');
    if (!key) return;
    choose(Number(key.dataset.index));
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

  choose(1);
}
