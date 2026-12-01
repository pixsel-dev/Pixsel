import {mountStampCarousel} from './stamp-carousel.js';

const light = new URL('./assets/olive-light.webp', import.meta.url).href;
const shade = new URL('./assets/olive-shade.webp', import.meta.url).href;

const artwork = [
  {title: 'Canopy Falls', src: light, quadrant: [0, 0], alt: 'A narrow waterfall falls through an olive valley under a pale sky.'},
  {title: 'Still Water', src: light, quadrant: [1, 0], alt: 'A pale moon lights a mountain lake and its wooded shoreline.'},
  {title: 'First Flight', src: light, quadrant: [0, 1], alt: 'A crane flies low over terraced fields in the morning mist.'},
  {title: 'Weathered Stone', src: light, quadrant: [1, 1], alt: 'Junipers grow between wind-carved rock formations.'},
  {title: 'River Wake', src: shade, quadrant: [0, 0], alt: 'A rowboat draws a narrow wake through a winding river.'},
  {title: 'Cloud Observatory', src: shade, quadrant: [1, 0], alt: 'A willow leans over a small stone observatory above a bank of fog.'},
  {title: 'Meadow Light', src: shade, quadrant: [0, 1], alt: 'Light falls across terraced hills and a meadow of white lupines.'},
  {title: 'Canopy Crossing', src: shade, quadrant: [1, 1], alt: 'A suspension footbridge spans a deep wooded canyon.'},
];

mountStampCarousel(document.querySelector('[data-carousel]'), artwork);
