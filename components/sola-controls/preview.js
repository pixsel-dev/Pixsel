import {mountShopNavigation} from './shop-navigation.js';

const root = document.querySelector('.shop-preview');
const dialog = root.querySelector('dialog');
dialog.querySelector('button').addEventListener('click', () => dialog.close());
const sections = {
  shop: {title: 'Shop lamps', copy: 'Browse the Luma, Sunny, and Halo table lamps.'},
  studio: {title: 'The studio', copy: 'Sola designs table lamps for everyday rooms.'},
  stories: {title: 'Stories', copy: 'A softer glow for the places you spend your evenings.'},
};

mountShopNavigation(root, view => {
  const section = sections[view];
  if (!section) return;
  dialog.querySelector('h1').textContent = section.title;
  dialog.querySelector('p').textContent = section.copy;
  if (!dialog.open) dialog.showModal();
});
