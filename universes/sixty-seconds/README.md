# Sixty Seconds

A place in the Chimeraverse. A carrier is coming for a city by day. The shield can stop its shot, but it has no power, and every machine you smash gives it some. You have one minute.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs sixty-seconds

Then open http://127.0.0.1:8500/sixty-seconds/

**How it goes:** a short story, a practice where nothing can hurt you, then the minute. If the shield is full, the shot bounces back and stuns the carrier. Then you go up, stand on the shield, break its engines and its core, and fly straight through it. The part after the minute has no clock and cannot be lost. If the shield was too weak, the next try is a little easier.

**Five cities, five bosses:** Goldwater has the Carrier. Glassport has the Lighthouse, with a beam that comes around. Lantern Row has the Moth, and only the lantern that glows can be hit. Whitecap has the Twins, who charge one at a time. Stormhold has the Crown, with shock waves and two cores. When you see Dodge! and press it, that attack always misses you.

**Bullet sight:** twice in a game, time nearly stops. You see every shot and the red line it will take. Lean left, right or back, or press Dodge and your robot picks. Then you throw the shots back. The clock waits, and a miss only costs a little armor.

**Controls:** keyboard, mouse, touch or controller. Hold W to fly, click or J to strike, hold right click or Shift for the jet, Space to dodge, R for Surge, F for ICUFox, Esc to stop. The view turns by itself if you leave the mouse alone. Phones get buttons.

**Files:** `play.mjs` starts everything. `sixty.mjs` is the practice, the minute and the shield. `cities.mjs` is what each city does to you. `finale.mjs` is the last fight and `bosses.mjs` is what each boss does in it. `sight.mjs` is the slow motion move. None of them draw anything; the files ending in `-look` do. `rules.mjs`, `flock.mjs`, `look.mjs` and `robot/` are shared with Allnight.

**Check the rules:** `node --test universes/sixty-seconds/*.test.mjs`

**Good to know:** your best score stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Shapes, motion and sound are made by code. How buildings hold together and break comes from the Chimeraverse builders, under the MIT license in `chimera/`. three.js is in `vendor/` under its own MIT license.

**Not tested yet:** a real phone and a real controller.
