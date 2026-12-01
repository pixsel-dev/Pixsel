import {mountStampCarousel} from './stamp-carousel.js';

const artworkBase = 'https://raw.githubusercontent.com/pixsel-dev/Pixsel/98ccad9225f1b713f929adf59b9096a78e126d07/components/botanical-drift/assets/';

const artwork = [
  ['cover.webp', 'Butterfly and cosmos', 'A cream butterfly resting on a coral cosmos flower'],
  ['blue-morpho.webp', 'Blue morpho', 'A blue butterfly with open wings against soft lavender', .44],
  ['anemone.webp', 'Mauve anemone', 'A mauve anemone with a dark center in pale light', .42],
  ['tortoiseshell.webp', 'Tortoiseshell', 'An amber tortoiseshell butterfly among pale flowers', .47],
  ['poppy.webp', 'Yellow poppy', 'A yellow poppy with translucent petals and orange stamens', .44],
  ['sweet-pea.webp', 'Pink sweet pea', 'Pink sweet pea blossoms curved against a lilac background', .46],
  ['swallowtail.webp', 'Swallowtail', 'A cream swallowtail with dark wing markings against soft green', .53],
  ['cosmos.webp', 'Apricot cosmos', 'Apricot cosmos petals surrounding a bright yellow center', .45],
].map(([file, title, alt, focus]) => ({title, src: new URL(file, artworkBase).href, alt, focus}));

mountStampCarousel(document.querySelector('[data-carousel]'), artwork);
