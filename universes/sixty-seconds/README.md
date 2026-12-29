# Hold the Sky

It was called Sixty Seconds until December 28, 2026. The folder and address keep the old name so links still work.

A place in the Chimeraverse. A carrier is coming for a city by day. The shield can stop its shot, but it has no power. Odell runs the shield from a light tower in the middle of town, and every machine you smash sends him some. Beat six waves to fill it. There is no clock.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs sixty-seconds

Then open http://127.0.0.1:8500/sixty-seconds/

**How it goes:** a short story, a practice where nothing can hurt you, then six waves with a rest between them. Never more than two machines strike at once, and you have three lives. When the shield is full, the shot bounces back and stuns the carrier. Then you go up, stand on the shield, break its engines and its core, and fly straight through it. That last fight cannot be lost. If you run out of lives, you get one more next time.

**Five cities, five bosses:** Goldwater has the Carrier. Glassport has the Lighthouse, with a beam that comes around. Lantern Row has the Moth, and only the lantern that glows can be hit. Whitecap has the Twins, who charge one at a time. Stormhold has the Crown, with shock waves and two cores. When you see Dodge! and press it, that attack always misses you.

**Bullet sight:** twice in a game, time nearly stops. You see every shot and the red line it will take. Lean left, right or back, or press Dodge and your robot picks. Then you throw the shots back. Nothing else moves, and a miss only costs a little armor.

**Controls:** keyboard, mouse, touch or controller. Hold W to fly, click or J to strike, hold right click or Shift for the jet, Space to dodge, R for Surge, F for ICUFox, Esc to stop. The view turns by itself if you leave the mouse alone. Phones get buttons.

**Files:** `play.mjs` starts everything. `sixty.mjs` is the practice, the waves and the shield. `cities.mjs` is what each city does to you. `finale.mjs` is the last fight and `bosses.mjs` is what each boss does in it. `sight.mjs` is the slow motion move. None of them draw anything; the files ending in `-look` do. `rules.mjs`, `flock.mjs`, `look.mjs` and `robot/` are shared with Allnight.

**Check the rules:** `node --test universes/sixty-seconds/*.test.mjs`

**Good to know:** your best score stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Shapes, motion and sound are made by code. How buildings hold together and break comes from the Chimeraverse builders, under the MIT license in `chimera/`. three.js is in `vendor/` under its own MIT license.

**Not tested yet:** a real phone and a real controller.

## Endless
- Once a city is safe, Endless opens there: four waves fill the shield, the fifth is a boss, and around again with the next boss. It keeps getting harder, and your best is kept.
- The list of waves is in `endless.mjs`.

## Odell
- He stands on the light tower and talks to you in short lines on the screen. Nothing stops while he talks.
- Some machines go after him instead of you. One hit pulls each one off, and he pays you back with Surge and armor.
- If nobody helps, his lamp goes out for a few seconds and the shield leaks a little. He is never hurt, and it never ends the game.
- Rules and lines in `keeper.mjs`, looks in `keeper-look.mjs`.

## The city shows the damage
- Go down and a building is hit: windows break, it smokes, and the blocks around it lose power.
- Odell's lamp goes out and the whole city goes dark until he lights it again.
- Fill the shield and every light comes back, from his tower out. The broken glass stays broken.
- It is only how things look. It never changes the fight. Rules in `hurt.mjs`, smoke in `hurt-look.mjs`.

## The firing squad
- When time slows down, enemy pilots with rifles stand all around you, so every bullet has somebody who fired it.
- The red line runs from the gun that is on you. Where they stand is `POSTS` in `sight.mjs`, how they look is `squad-look.mjs`.
