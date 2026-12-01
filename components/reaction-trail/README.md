# Reaction Trail

A pointer and touch trail that places fading reaction stickers at even intervals along a path.

Load `image-trail.css` and import `createImageTrail` from `image-trail.js`. Give the surface a positioned layout and make it focusable for arrow-key input. Pass an array of images as the `images` option. Each image has a source URL and can optionally include a zero-based 2×2 sprite-sheet quadrant. The API also accepts `spacing`, `lifetime`, and `maxStickers`. Call `destroy()` when the effect is removed.

Serve this folder with any static server to run the example. The original sticker sheets are in `assets/`.

[Usage prompt](prompt.md)
