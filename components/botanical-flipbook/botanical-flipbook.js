import {LeafThrough} from './vendor/leafthrough-engine.js';

const viewer = document.querySelector('.book-viewer');
const previous = document.querySelector('[data-previous]');
const next = document.querySelector('[data-next]');
const position = document.querySelector('.book-position');
const message = document.querySelector('.book-message');
const artwork = new URL('../botanical-drift/assets/', document.baseURI);
const pageWidth = 960;
const pageHeight = Math.round(pageWidth * 1.377);
const coverInk = '#4b303f';
const pageTone = '#f7eee1';

const plates = [
  ['anemone', 'Pink anemone with a dark center'],
  ['blue-morpho', 'Blue morpho among lavender flowers'],
  ['poppy', 'Yellow poppy with sunlit petals'],
  ['tortoiseshell', 'Tortoiseshell butterfly on blossoms'],
  ['cosmos', 'Peach cosmos with translucent petals'],
  ['swallowtail', 'Swallowtail butterfly with wings spread'],
  ['sweet-pea', 'Pink sweet pea flowers on slender stems'],
  ['white-butterfly', 'White butterfly resting on a pink flower'],
];

async function photo(name) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = new URL(`${name}.webp`, artwork).href;
  await image.decode();
  return image;
}

function paper(color) {
  const canvas = document.createElement('canvas');
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const ink = canvas.getContext('2d');
  ink.fillStyle = color;
  ink.fillRect(0, 0, canvas.width, canvas.height);
  return ink;
}

function cloth() {
  const ink = paper(coverInk);
  const tile = document.createElement('canvas');
  tile.width = tile.height = 24;
  const thread = tile.getContext('2d');
  const stitch = 6;
  for (let y = 0; y < tile.height; y += stitch) {
    for (let x = 0; x < tile.width; x += stitch) {
      const horizontal = (x + y) % (stitch * 2) === 0;
      thread.fillStyle = '#210e1b55';
      if (horizontal) thread.fillRect(x, y + 4, stitch, 2);
      else thread.fillRect(x + 4, y, 2, stitch);
      thread.fillStyle = '#f6d8cd26';
      if (horizontal) thread.fillRect(x, y + 2, stitch, 1);
      else thread.fillRect(x + 2, y, 1, stitch);
    }
  }
  ink.fillStyle = ink.createPattern(tile, 'repeat');
  ink.fillRect(0, 0, pageWidth, pageHeight);
  return ink;
}

function print(ink, image, x, y, width, height, focus = .5) {
  const scale = Math.max(width / image.width, height / image.height);
  const croppedWidth = width / scale;
  const croppedHeight = height / scale;
  ink.drawImage(image, (image.width - croppedWidth) * focus, (image.height - croppedHeight) / 2,
    croppedWidth, croppedHeight, x, y, width, height);
}

function cover(image) {
  const ink = cloth();
  ink.fillStyle = '#f8ecdd';
  ink.font = '500 155px Neco, Georgia, serif';
  ink.fillText('In Bloom', 80, 186, 802);
  print(ink, image, 80, 260, 800, pageHeight - 340, .63);
  return {src: ink.canvas, alt: 'In Bloom cover with a pale butterfly on a red flower'};
}

function plate(image, alt, inset) {
  const ink = paper(pageTone);
  if (inset) {
    const margin = 78;
    const size = pageWidth - margin * 2;
    print(ink, image, margin, (pageHeight - size) / 2, size, size);
  } else {
    print(ink, image, 0, 0, pageWidth, pageHeight);
  }
  return {src: ink.canvas, alt};
}

function backCover() {
  const ink = cloth();
  ink.fillStyle = '#f8ecdd';
  ink.font = '500 48px Neco, Georgia, serif';
  ink.textAlign = 'center';
  ink.fillText('In Bloom', pageWidth / 2, pageHeight - 122);
  return {src: ink.canvas, alt: 'In Bloom back cover'};
}

async function start() {
  const [coverImage, images] = await Promise.all([
    photo('cover'),
    Promise.all(plates.map(async ([name, alt]) => ({image: await photo(name), alt}))),
    document.fonts.load('500 48px Neco').catch(() => []),
  ]);
  const pages = [cover(coverImage), ...images.map(({image, alt}, index) => plate(image, alt, index % 2 === 1)), backCover()];
  const book = new LeafThrough(viewer, {
    pages,
    label: 'In Bloom botanical book',
    paper: {
      backColor: pageTone,
      grainScale: 1.8,
      grainStrength: .12,
      inkGloss: .065,
      metalness: 0,
      roughness: .84,
      showThrough: .025,
    },
    interaction: {keyboard: 'global'},
  });

  function updateControls() {
    const visible = book.visiblePages;
    const first = visible[0];
    const last = visible.at(-1);
    position.textContent = first === 0 ? 'Cover' :
      first === pages.length - 1 ? 'Back cover' :
        first === last ? `${first + 1} / ${pages.length}` : `${first + 1}–${last + 1} / ${pages.length}`;
    previous.disabled = first === 0;
    next.disabled = book.layout === 'spread' && last === pages.length - 1;
  }

  book.addEventListener('pagechange', updateControls);
  book.addEventListener('ready', () => {
    if (window.parent !== window) window.parent.postMessage('pixsel:preview-ready', '*');
  }, {once: true});
  previous.addEventListener('click', () => book.prev());
  next.addEventListener('click', () => book.next());
  updateControls();
}

start().catch(error => {
  console.error(error);
  message.textContent = 'The book could not load. Refresh to try again.';
  message.hidden = false;
  if (window.parent !== window) window.parent.postMessage('pixsel:preview-failed', '*');
});
