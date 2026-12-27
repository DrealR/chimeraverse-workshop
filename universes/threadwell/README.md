# Threadwell

A planet in the Chimeraverse. It is dry, because its sea was pulled into the sky. It hangs there as a ring of water, held up by five threads. Win a mission and one thread is cut, and part of the planet turns blue again.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs threadwell

Then open http://127.0.0.1:8500/threadwell/

**To do there:** walk the town, look inside a store for each of Lamont's projects, meet everybody, play five missions (tip a giant walker with a geyser, ram a flagship, ride the water up out of the ground, catch Drought in mid-air, surf the sea home), play today's mission, fly the rooftop run, finish five quests that call the sea home, find fifteen memories, dance, battle Drought on the dance floor, meet the crew, or save a postcard.

**How you play:** it asks first. Keys and mouse, a controller, mouse only, touch, or one button. One button plays all of it. Stop, Softer and Sound are always on the screen. Nobody loses: if you go down, ICUFox lifts you.

**Controls:** W A S D move, left click strike, right click heavy, Space jump and fly, C fly down, Shift dodge, Q block, E throw a line, R wave, G Surge, F call ICUFox, T dance, P pause, M sound. On a phone, the buttons are on the screen.

**Files:** `start.mjs` loads first (planet, welcome, menu). `main.mjs` is the game and loads behind it. `worker.mjs` does the long sums (`mud.mjs`, `strikes.mjs`) beside the page through `aside.mjs`. `rules.mjs` is the whole fight with no drawing in it. `ground.mjs` makes everything you can see solid (rocks, wrecks, docks), `ideas.mjs` is the big idea in each mission, `today.mjs` is the mission of the day and the rooftop run, `helper.mjs` plays along with one button, `hands.mjs` is how you play, `wonders.mjs` draws the big ideas, `strikes.mjs` is the sound of a hit, and `pictures.mjs` is the picture beside each line. `places.mjs` and `stage.mjs` are the five places. `hero.mjs`, `foes.mjs` and `titan.mjs` are the bodies and how they move. `town.mjs` is the town's rules (who walks where, the knight puzzle) and `street.mjs` draws it. `stores.mjs` holds every store and its facts, `road.mjs` lays the road, brick, rooms and painted light, `crowd.mjs` is the neighbors, `quests.mjs` is the five quests (story and rules, nothing drawn), `tale.mjs` draws what they need, `life.mjs` is everything that lives in the five places you can explore, `real.mjs` builds the real pieces inside and the moving piece out front that tells you what each store is, and `props.mjs` makes the big things on the roofs. `dance.mjs` is the dancing and `battle.mjs` is the dance battle.

**Check the rules:** `node --test universes/threadwell/*.test.mjs`

**Good to know:** progress stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Each store has a "Visit the site" button that opens Lamont's real project in a new tab; nothing opens unless you press it. Shapes, motion and sound are made by code. The land is two pictures made by `tools/planet-map.mjs`. three.js is in `vendor/` under its own MIT license.

**License:** the code is MIT. The pictures and the Mule model in `things/` are Lamont's own and are not: see `things/NOTICE.md`.

**Not tested yet:** a real phone, a real controller, and one person playing everything from start to finish.
