# Threadwell

A planet in the Chimeraverse. It is dry, because its sea was pulled into the sky. It hangs there as a ring of water, held up by five threads. Win a mission and one thread is cut, and part of the planet turns blue again.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs threadwell

Then open http://127.0.0.1:8500/threadwell/

**To do there:** play five missions, explore in peace and find fifteen memories, dance, meet the crew, save a postcard, or go on to the two bigger games in the same war: [Dawnwing](https://dawnwing.vercel.app) in the sky and [Seedrunner](https://seedrunner.vercel.app) on the ground.

**Controls:** W A S D move, left click strike, right click heavy, Space jump and fly, C fly down, Shift dodge, Q block, E throw a line, R wave, F call ICUFox, T dance, P pause, M sound. On a phone, the buttons are on the screen.

**Files:** `start.mjs` loads first (planet, welcome, menu). `main.mjs` is the game and loads behind it. `rules.mjs` is the whole fight with no drawing in it. `places.mjs` and `stage.mjs` are the five places. `hero.mjs`, `foes.mjs` and `titan.mjs` are the bodies and how they move. `dance.mjs` is the dancing.

**Check the rules:** `node --test universes/threadwell/*.test.mjs`

**Good to know:** progress stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Shapes, motion and sound are made by code. The land is two pictures made by `tools/planet-map.mjs`. three.js is in `vendor/` under its own MIT license.

**Not tested yet:** a real phone, and one person playing all five missions from start to finish.
