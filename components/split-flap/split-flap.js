const items = [
  ['Home', 'house'],
  ['Projects', 'stack'],
  ['Journal', 'notebook'],
  ['Contact', 'message'],
];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const iconPaths = {
  house: 'M2.5 11.5 12 3.5l9.5 8 M5 10v9.5h14V10 M10 19.5V14h4v5.5',
  stack: 'm3.2 8 8.8-4.7L20.8 8 12 12.7 3.2 8z M3.2 12.1l8.8 4.7 8.8-4.7 M3.2 16.2l8.8 4.7 8.8-4.7',
  notebook: 'M7 3.5h11A1.5 1.5 0 0 1 19.5 5v14A1.5 1.5 0 0 1 18 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z M3.5 7.5h4 M3.5 12h4 M3.5 16.5h4 M10.5 8.5h5.3 M10.5 12h4',
  message: 'M6.3 4.5h11.4A2.8 2.8 0 0 1 20.5 7.3v7.4a2.8 2.8 0 0 1-2.8 2.8H12L7 21v-3.5h-.7a2.8 2.8 0 0 1-2.8-2.8V7.3a2.8 2.8 0 0 1 2.8-2.8z M8 9.5h8 M8 13h5',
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
    return `<button class="nav-key" type="button" data-index="${index}" aria-pressed="false">${content}</button>`;
  }).join('');
}

export function mountSplitFlap(stage) {
  const nav = stage.querySelector('.study-nav');
  renderKeys(nav);
  const buttons = [...nav.querySelectorAll('.nav-key')];
  const status = stage.querySelector('[role="status"]');
  let current = -1;
  const board = stage.querySelector('.flip-display');
  let flipEffects = [];

  function choose(index) {
    if (current === index) return;
    const label = items[index][0];
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    status.textContent = label + ' selected';
    flipEffects.forEach(animation => animation.cancel());
    flipEffects = paintFlaps(board, items[current]?.[0], label);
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

  choose(0);
}

function paintFlaps(board, previous, label) {
  const slotCount = 8;
  const centered = word => word.padStart(Math.floor((slotCount - word.length) / 2) + word.length).padEnd(slotCount);
  const word = centered(label.toUpperCase());
  const old = previous != null ? centered(previous.toUpperCase()) : word;
  const effects = [];
  const cells = document.createDocumentFragment();

  function half(side, character) {
    const panel = document.createElement('div');
    panel.className = 'flap-half flap-' + side;
    const type = document.createElement('span');
    type.textContent = character;
    panel.append(type);
    return panel;
  }

  [...word].forEach((letter, index) => {
    const tile = document.createElement('div');
    tile.className = 'flap-cell';
    const animate = old[index] !== letter && !reduceMotion.matches;
    tile.append(half('top', letter), half('bottom', animate ? old[index] : letter));
    if (animate) {
      const card = document.createElement('div');
      card.className = 'flap-turn';
      card.append(half('top', old[index]), half('bottom', letter));
      tile.append(card);
    }
    cells.append(tile);
  });
  board.replaceChildren(cells);

  [...board.children].forEach((tile, index) => {
    const card = tile.querySelector('.flap-turn');
    if (!card) return;
    const bottom = tile.querySelector(':scope > .flap-bottom');
    const timing = {delay: index * 29, duration: 440, fill: 'both'};
    const turn = card.animate([
      {transform: 'rotateX(0deg)', easing: 'ease-in'},
      {transform: 'rotateX(-96deg)', offset: .53, easing: 'cubic-bezier(.16,.58,.5,1)'},
      {transform: 'rotateX(-180deg)', offset: .88},
      {transform: 'rotateX(-176deg)', offset: .94},
      {transform: 'rotateX(-180deg)'},
    ], timing);
    const front = card.firstElementChild.animate([
      {filter: 'brightness(1)'}, {filter: 'brightness(.57)', offset: .52}, {filter: 'brightness(.57)'},
    ], timing);
    const back = card.lastElementChild.animate([
      {filter: 'brightness(.7)'}, {filter: 'brightness(.7)', offset: .54}, {filter: 'brightness(1)', offset: .83},
      {filter: 'brightness(1)'},
    ], timing);
    effects.push(turn, front, back);
    turn.finished.then(() => {
      bottom.firstElementChild.textContent = word[index];
      card.remove();
    }).catch(() => {});
  });
  return effects;
}
