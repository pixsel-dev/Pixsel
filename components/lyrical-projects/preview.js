import {mountCassetteCarousel} from './cassette-carousel.js';

const projects = [
  {title: 'Paper Orbit', description: 'A playful editorial home for stories about everyday discoveries.', format: 'Case study', color: '#34e225'},
  {title: 'Velvet Signal', description: 'A listening room that gives forgotten melodies a new stage.', format: 'Editorial', color: '#eb2f35'},
  {title: 'Tinyweather', description: 'A small weather journal for noticing the details of the day.', format: 'Digital diary', color: '#138d94'},
  {title: 'Amber Arcade', description: 'An interactive playground of tactile shapes and friendly challenges.', format: 'Interactive archive', color: '#3a53db'},
  {title: 'Quiet Current', description: 'A fictional studio for slow living and thoughtful objects.', format: 'Brand concept', color: '#873aaa'},
  {title: 'Sunday Static', description: 'A radio station broadcasting stories from imaginary neighborhoods.', format: 'Radio concept', color: '#cd654b'},
  {title: 'Lunar Pantry', description: 'A warm market for ingredients and recipes for after dark.', format: 'Market concept', color: '#e3a924'},
  {title: 'Topology Studio', description: 'A graphic design studio exploring movement through geometry.', format: 'Design concepts', color: '#5777e0'},
  {title: 'Motion Index', description: 'A collection of experiments in playful digital motion.', format: 'Motion study', color: '#9a59d7'},
  {title: 'Soft Circuit', description: 'A newsletter about gentle constraints and everyday technology.', format: 'Newsletter', color: '#16928d'},
  {title: 'Afterglow Club', description: 'An imagined gathering place for late-night readings and quiet conversation.', format: 'Community concept', color: '#a26635'},
];

mountCassetteCarousel(document.querySelector('.cassette-carousel'), {
  projects,
  image: new URL('./cassette.webp', import.meta.url).href,
  initialIndex: 2,
});
