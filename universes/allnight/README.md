# Allnight

A place in the Chimeraverse. This city's lights never went out, until Mister Due took them. You are a robot that folds into a jet, and you came to bring the light back.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs allnight

Then open http://127.0.0.1:8500/allnight/

**To do there:** ten missions on one island. Light the block, catch the light train, win the rooftops and hold them in Blackout. Sink the ships at The Harbor, ride the light down The Falls, wake the great ship at The Crash, climb the great tree in The Garden, and break the Collector over Downtown. What you light stays lit. Then Mister Due comes down himself, and if you beat him, the city gets its first morning.

**Sixty Seconds** is a second, quicker game on the same main page. A carrier is coming for the city by day. The shield can stop it, but it has no power, and every machine you smash gives it some. It starts with a short story and a practice where nothing shoots at you.

**Controls:** keyboard, mouse, touch or controller. Hold W to fly, click or J to strike, hold right click or Shift for the jet, Space to dodge or go up, R for Surge, F for ICUFox, Esc to stop. The view turns by itself if you leave the mouse alone. Phones get buttons.

**Files:** `play.mjs` starts everything. `rules.mjs` is flying and fighting with no drawing in it, and `sixty.mjs` is the story, practice and shield. Each place has one file for its rules and one ending in `-look` for how it is drawn: `night`, `harbor`, `falls`, `crash`, `garden`, `downtown`. `due-look.mjs` is Mister Due. `island.mjs` is the map. `robot/` is the robot, its jet, effects and sounds, shared with Undertow.

**Check the rules:** `node --test universes/allnight/*.test.mjs`

**Good to know:** progress stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Shapes, motion and sound are made by code. How buildings hold together and break comes from the Chimeraverse builders, under the MIT license in `chimera/`. three.js is in `vendor/` under its own MIT license.

**Not tested yet:** a real phone and a real controller.
