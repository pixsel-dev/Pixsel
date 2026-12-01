# Postmarks Carousel

A rotating ring of curved image panels. Scroll, swipe, or use the arrow keys to turn the ring. Space pauses or resumes automatic rotation. The component follows the visitor’s reduced-motion preference.

Import `mountStampCarousel` from `stamp-carousel.js` and load `stamp-carousel.css`. Pass a root element and an array of artwork entries with `title`, `src`, and `alt`. Optionally supply a `quadrant` for a 2×2 image sheet and `focus` for vertical cropping. The mount function returns a cleanup function.

Serve this folder with any static server to run the example. The demo reuses the published flower and butterfly images from Botanical Drift. Pass your own image URLs to use different artwork.

[Usage prompt](prompt.md)
