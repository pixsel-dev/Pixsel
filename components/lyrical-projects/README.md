# Cassette project carousel

Open `index.html` from a static server. Scroll, swipe, or use the controls to browse. Tap or click the active tape to open its project details.

`cassette-carousel.js` exports `mountCassetteCarousel(root, {projects, image, initialIndex})`. Each project provides a `title`, `description`, `format`, and `color`. The function returns a cleanup callback for its event listeners. `index.html` shows the markup, and `preview.js` supplies the demo data.
