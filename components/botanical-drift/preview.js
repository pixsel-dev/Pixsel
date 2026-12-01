import {mountBotanicalDrift} from './botanical-drift.js';

const artwork = [
  ['anemone.webp', 'A mauve anemone with a wine-colored center in pale light'],
  ['blue-morpho.webp', 'A pale blue morpho with open wings in a lavender haze'],
  ['white-butterfly.webp', 'A translucent white butterfly near a pink blossom'],
  ['poppy.webp', 'Butter-yellow poppy petals glowing around orange stamens'],
  ['tortoiseshell.webp', 'An amber tortoiseshell butterfly seen in profile'],
  ['sweet-pea.webp', 'Blush sweet pea petals curving into lilac light'],
  ['cosmos.webp', 'Apricot cosmos petals around a sharply focused pollen center'],
  ['swallowtail.webp', 'A cream swallowtail with smoky markings against soft green'],
].map(([file, alt]) => ({src: new URL(`./assets/${file}`, import.meta.url).href, alt}));

const cover = {
  src: new URL('./assets/cover.webp', import.meta.url).href,
  alt: 'A translucent cream butterfly resting on a coral flower in soft afternoon light',
};

mountBotanicalDrift(document.querySelector('[data-gallery]'), artwork, {cover, title: 'Flowers & butterflies'});
