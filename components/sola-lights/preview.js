import {mountPullCordCards} from './pull-cord-cards.js';

const lamps = [
  {name: 'Luma', file: 'luma.webp', price: '$100', x: 297, y: 184, rx: 164, ry: 12},
  {name: 'Sunny', file: 'sunny.webp', price: '$120', x: 294, y: 199, rx: 151, ry: 12},
  {name: 'Halo', file: 'halo.webp', price: '$85', x: 292, y: 142, rx: 115, ry: 115},
].map(lamp => ({...lamp, src: new URL(`./assets/${lamp.file}`, import.meta.url).href}));

mountPullCordCards(document.querySelector('.lamp-preview-grid'), lamps);
