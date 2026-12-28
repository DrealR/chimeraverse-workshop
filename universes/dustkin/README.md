# Dustkin

A planet in the Chimeraverse, made by Lamont718 and Crafty Fox (his agent).

Crafty Fox and his cousin ICUFox race one buggy across deserts, forest and hills against the best there is: Mirage the hare, Thorn the stag, and Gale the hawk.

    node universes/open.mjs dustkin

Then open http://127.0.0.1:8500/dustkin/

Check the rules, from this folder:

    node --test                  checks the desert race
    COURSE=forest node --test    checks the forest race
    COURSE=hills node --test     checks the hills race

**The desert** (about 75 to 95 seconds): dunes and a sand whale, giant ribs, a canyon with a high road and a low road, a sandstorm, the great jump, and a sprint to the oasis.

**Three places.** `setCourse('desert' | 'forest' | 'hills')` in `track.mjs` swaps the whole course: road, hills, rocks, champion. `world.mjs` draws the desert, `forest.mjs` the forest, `hills.mjs` the hills; each is built once, the first time you go there. The words for each place are in `TALK` in `play.mjs`.

**The forest** (about 80 to 105 seconds) has its own things to do, not the desert's in new clothes: deer leap over the buggy, trees fall and you pick the side to go under, the river pushes you right and you ride floating logs, an owl takes ICUFox and you steer to stay in the light under him, Thorn turns around and charges you head-on (get out of the red lane), and Crafty swings the buggy from tree to tree over the valley. The numbers are in `COURSES.forest` in `track.mjs`; the rules are `face`, `woods()`, `VINES` and `logs` in `rules.mjs`.

**The hills** (about 75 to 100 seconds) have their own things too: giant cheese rolls down the first drop with you and Crafty can bowl it at the others, every hilltop throws you and diving onto the far side makes you faster, four windmills sweep the road, Crafty hooks Gale out of the sky and you lean away from her until she comes down, a kite carries the buggy over the valley (hold to climb, let go to sink), and cheese comes down the last climb at you as the lanterns come on. All of it is in `hills-rules.mjs`, which plugs into `rules.mjs` only when the course is the hills.

**The crowd.** Twelve racers, and the pack stays around you until the last stretch, where it is a real race. Smash one and whoever is right next to it goes too. The pack is tuned in `once` in `rules.mjs`; measure changes with a practice driver, not by eye.

**Drafting.** Stay right behind somebody for about a second and their wind throws you past. `draft` in `rules.mjs`.

**Ramps.** Wooden ramps with water in the air. Roll and land it for a kick. `ramps` in each course in `track.mjs`.

**Slides.** Hold a turn and the buggy slides. The longer you hold it, the bigger the kick when you let go: the back wheels glow blue, then gold, then pink. The numbers are `HEAT` and `KICK` in `rules.mjs`.

**Your ghost.** Your best run in each place is saved on your own device and races with you next time, see-through, never in the way. The number under your place says how far ahead or behind it you are.

**The cup.** All three places in a row, points for every race (16 for first, down to 1), and the three champions racing as one team. Leave any time; it waits for you. Win it and your buggy is painted gold, and a faster cup opens. There are three.

**Two players, one buggy.** Not a split screen: one of you is ICUFox and drives, the other is Crafty on the back. Turn it on with Two players on the front page. It works in every place and in the cup.
- ICUFox: A D steer, W boosts. Crafty: the arrow keys pick who to hook and lean him, Enter (or Space, Up, a click) throws. With two controllers the first is ICUFox and the second is Crafty. On a touch screen ICUFox has the left side and Crafty the right.
- Leaning into a slide heats it faster. When the slide ends, Crafty has a moment to stomp, and the kick is bigger.
- While the owl has ICUFox they trade jobs: Crafty steers and ICUFox swings the owl. In the storm both of you pull. When Gale is hooked, both of you lean away from her.
- Crafty can be played with one button, and if either of you stops, the race still gets home. Two players keep their own best times and their own ghost.
- The rules are in `rules.mjs` (`g.crew`, `g.lean`, `g.stomp`, `aim`).

**One button** lights up every choice on every page, one after another. Any press picks the one that is lit.

**Hands:** A D or arrows steer, Space is Crafty, W is boost. The mouse steers only while it moves. Touch buttons, a controller, or One button (the buggy steers itself). Stop, Softer and Sound are always on the screen. The gas is always on.

**Crafty does what the moment needs:** slingshot off a car, swing around a post, knock, roll in the air, open the wing.

**The danger:** rivals ram you and throw barrels (Crafty hits back or bats them home), Big Anvil throws Nine over your head, the storm pulls Crafty off and jaws snap at him until you reel him in, Mirage fights you in the air, and a close finish is seen from the line. Big hits slow time. All of it is in `fight` in `rules.mjs`.

**Files:** `track.mjs` the course (nothing drawn), `rules.mjs` the race (nothing drawn), `world.mjs` the desert, `cars.mjs` the machines and foxes, `fx.mjs` dust and the line, `sound.mjs` every sound, `play.mjs` camera, hands and words, `kit.mjs` shape tools. three.js is in `vendor/` under its MIT license.

**Never:** steer by where the pointer sits; music; robotic voices.
**Good to know:** progress stays in the browser. No accounts, no chat, nothing loaded from other sites.
**Not tested:** a real phone, a real controller, the sound by ear, a real person.
