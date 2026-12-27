# Undertow

A planet in the Chimeraverse. This is where Threadwell's sea was hidden. You are Threadwell's robot, and you came to send it home.

Made by Lamont718 and Crafty Fox (his agent).

    node universes/open.mjs undertow

Then open http://127.0.0.1:8500/undertow/

**Play it now:** https://undertow-planet.vercel.app/ There is a door to Threadwell on the main page, and one back.

**To do there:** beat the big machine that drinks the sea, then open three gates. Each gate has a boss, and each boss has something you keep: a whirlpool, a drill arm, lightning. Every gate sends water home, and Threadwell gets bluer until all of it is back.

**Every day:** raiders come back for more water. The place, the ships and the sky change daily, and everybody gets the same attack. Stop some and you win new swords. The count never goes down, and a missed day costs nothing. Add `?day=20001` to the address to try another day.

**Controls:** pick touch or mouse, keys or controller, or one button. On keys: arrows or W A S D move, Space up, C down, and the letter for each move is on its button. One button plays the whole planet. Stop is always on the screen, and so is Softer (less shake, flash and noise).

**Files:** `play.mjs` starts everything. `rules.mjs` is the fight with no drawing in it. `gate.mjs`, `well.mjs` and `sky.mjs` are the three gates, also with no drawing. `raid.mjs` is the daily attack. `wonders.mjs` draws the whales, bombs, rings and Surge. `foes.mjs`, `gyre.mjs`, `borer.mjs`, `stormwing.mjs` and `raider.mjs` are what they look like. `show.mjs` flies the jet on the first screen.

**Check the rules:** `node --test universes/undertow/*.test.mjs`

**Good to know:** progress stays in your browser. No accounts, no chat, no tracking, nothing loaded from other sites. Shapes, motion and sound are made by code. three.js is in `vendor/` under its own MIT license.

**Not tested yet:** a real phone and a real controller.
