# The Stars

The star map: one sky, and every planet on it is equal. Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs stars

Then open http://127.0.0.1:8500/stars/

Pick a planet and a small gold light flies there. Every planet on the map has its own button back to the stars, and the map opens beside the planet you came from.

**Hands:** mouse, touch, arrow keys and Enter, a controller, or One button (the planets light up one at a time, any press picks). Softer stops all movement and skips the flight. Sound is three soft tones, only when you press. If a device cannot draw 3D, the planets become plain colored circles and still work.

**Files:** `planets.mjs` is the list of planets and where they sit on each screen shape. `space.mjs` draws the sky and the planets, all by code. `jet.mjs` is Undertow's own jet, `buggy.mjs` is Dustkin's own buggy with both foxes, wearing whatever the player has won there. `map.mjs` is hands and the flight. `sound.mjs` is the sound. three.js is in `vendor/` under its MIT license.

**To add a planet:** add a line to `PLANETS` and a spot in each list in `SPOTS` (`planets.mjs`), give it a look in `LOOK` and `EXTRA` (`space.mjs`), and put a button to `'../stars/'` in the planet itself. `node --test` checks the folder is here, the way back is there, and nothing overlaps on ten screen sizes.

**Doors** are always the folder next door, never a web address.
**Good to know:** the browser remembers your last planet and your settings. No accounts, no chat, nothing loaded from other sites.
**Not tested:** a real phone, a real controller, the sound by ear, a real person.
