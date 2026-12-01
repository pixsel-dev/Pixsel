import {createImageTrail, createStickerArt} from './image-trail.js';

const photos = new URL('./assets/photo-reactions.webp', import.meta.url).href;
const drawings = new URL('./assets/drawn-reactions.webp', import.meta.url).href;
const images = [
  {src: photos, quadrant: [0, 0]},
  {src: drawings, quadrant: [0, 0]},
  {src: photos, quadrant: [1, 0]},
  {src: drawings, quadrant: [1, 0]},
  {src: photos, quadrant: [0, 1]},
  {src: drawings, quadrant: [0, 1]},
  {src: photos, quadrant: [1, 1]},
  {src: drawings, quadrant: [1, 1]},
];

const surface = document.querySelector('.reaction-surface');
const preview = surface.querySelector('.sticker-preview');
preview.append(...images.slice(0, 6).map(image => {
  const sticker = document.createElement('div');
  sticker.className = 'preview-sticker';
  sticker.append(createStickerArt(image));
  return sticker;
}));

createImageTrail(surface, {images, spacing: 69, lifetime: 1320, maxStickers: 18});
