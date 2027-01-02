# Dustkin

A planet in the Chimeraverse, made by Lamont718 and Crafty Fox (his agent).

Crafty Fox and his cousin ICUFox race one buggy across desert, forest, hills, ice and a city against the best there is: Mirage the hare, Thorn the stag, Gale the hawk, Bruma the white bear, and Jinx the street cat.

    node universes/open.mjs dustkin

Then open http://127.0.0.1:8500/dustkin/

Check the rules, from this folder:

    node --test                  checks the desert race
    COURSE=forest node --test    checks the forest race
    COURSE=hills node --test     checks the hills race
    COURSE=ice node --test src/rules.test.mjs     checks the ice race. Add SHARD=0/4 to 3/4 to run it in four parts at once

**The desert** (about 75 to 95 seconds): dunes and a sand whale, giant ribs, a canyon with a high road and a low road, a sandstorm, the great jump, and a sprint to the oasis.

**Five places.** `setCourse('desert' | 'forest' | 'hills' | 'ice' | 'city')` in `track.mjs` swaps the whole course: road, hills, rocks, champion. `world.mjs` draws the desert, `forest.mjs` the forest, `hills.mjs` the hills, `ice.mjs` the ice, `city.mjs` the city; each is built once, the first time you go there. The words for each place are in `TALK` in `play.mjs`.

**The forest** (about 80 to 105 seconds) has its own things to do, not the desert's in new clothes: deer leap over the buggy, trees fall and you pick the side to go under, the river pushes you right and you ride floating logs, an owl takes ICUFox and you steer to stay in the light under him, Thorn turns around and charges you head-on (get out of the red lane), and Crafty swings the buggy from tree to tree over the valley. The numbers are in `COURSES.forest` in `track.mjs`; the rules are `face`, `woods()`, `VINES` and `logs` in `rules.mjs`.

**The hills** (about 75 to 100 seconds) have their own things too: giant cheese rolls down the first drop with you and Crafty can bowl it at the others, every hilltop throws you and diving onto the far side makes you faster, four windmills sweep the road, Crafty hooks Gale out of the sky and you lean away from her until she comes down, a kite carries the buggy over the valley (hold to climb, let go to sink), and cheese comes down the last climb at you as the lanterns come on. All of it is in `hills-rules.mjs`, which plugs into `rules.mjs` only when the course is the hills. On the open road between those moments a rival grows a cheese on their roof and rolls it at you: let it hit you and they are your rival, bowl it back and it finds them (`OPEN` and `lob` in `hills-rules.mjs`).

**The ice** (about 75 to 95 seconds) has its own things too: an avalanche chases you down the mountain and riding close in front of it makes you faster, you hold Crafty's button to roll a snowball beside you and let go to throw it (bigger knocks more), thin ice cracks where you are headed and opens a second later, Bruma jumps on the ice and a slab breaks off so you ride a seesaw with a bear (stomp just before you land, twice, and she flies), you cross the sea on the backs of whales, and the last stretch is an ice chute where the outside wall is the fast way. The day ends under the northern lights. All of it is in `ice-rules.mjs`, which plugs into `rules.mjs` only when the course is the ice; `ice.mjs` draws it.

**The city** (about 73 to 85 seconds) starts on a beach road at sunset and ends in the lights. Every car in it drives itself, and nobody walks there. Slip close past traffic and it fills your tank (`close`), and more in a row sounds higher. Steep streets throw you, the night patrol chases you under the old train line until Crafty hits them back, a ramp throws you over a roadblock (or go through the boards), and the bridge is open with a ship in it. The champion is Jinx, a street cat. The rules are in `city-rules.mjs`, which plugs into `rules.mjs` only when the course is the city; `city.mjs` draws it. `COURSE=city node --test src/rules.test.mjs` checks it.

**The crowd.** Twelve racers, and the pack stays around you until the last stretch, where it is a real race. Smash one and whoever is right next to it goes too. The pack is tuned in `once` in `rules.mjs`; measure changes with a practice driver, not by eye.

**Drafting.** Stay right behind somebody for about a second and their wind throws you past. `draft` in `rules.mjs`.

**Ramps.** Wooden ramps with water in the air. Roll and land it for a kick. `ramps` in each course in `track.mjs`.

**Slides.** Hold a turn and the buggy slides. The longer you hold it, the bigger the kick when you let go: the back wheels glow blue, then gold, then pink. The numbers are `HEAT` and `KICK` in `rules.mjs`.

**Your ghost.** Your best run in each place is saved on your own device and races with you next time, see-through, never in the way. The number under your place says how far ahead or behind it you are.

**The garage.** Five things to change: engine, wheels, frame, paint and horn. Parts come from finishing races and from beating each champion, and nothing is ever sold. Every part that drives differently gives something and takes something. The list is in `parts.mjs`; the numbers go into `c.kit` in `rules.mjs`, and `bolt` in `cars.mjs` puts the part on the buggy where you can see it. In today's challenge everybody drives the plain buggy, whatever is bolted on. `COURSE=desert node --test src/parts.test.mjs` checks that no part is far better than the plain one.

**The music.** One tune for each place, written for this game and played live by `music.mjs`, so it follows the race: it builds when you boost, the drums drop away while you fly, it goes under water when you tumble or stop, and the last stretch is faster. The Music button turns only the music off, on every page and while you race; the engine and the hits stay. The Sound button turns everything off, and remembers if the music was off. `score` in `sound.mjs` decides what the band does. `node --test src/music.test.mjs` checks that every tune fits its chords.

**Rivals.** Three strengths, for every race: Friendly, Fast and Fierce (`HARD` in `rules.mjs`, the button on the front page). Whoever hits you becomes your rival: a red tag over the car, they stay just in front of you, and hitting them back sends them flying and fills the whole tank (`grudge` and `even` in `rules.mjs`).

**Like a movie.** The first race in a place opens with three looks at the road ahead; any button skips it. A great hit cuts to the front for under a second while time is almost still, at most once every eleven seconds, never with Softer on. And every race leaves a film: `film.mjs` keeps the last few seconds while you race, saves the best moments, and plays the top three back with wheel, front, roadside and finish cameras. It runs behind the results, and **Your film** shows it full screen. Nothing leaves the device.

**The stolen Cup.** The story. Somebody took the Dustkin Cup, and it was one of the ten other drivers. Every champion you get in front of tells you one thing they saw, you cross off everybody it cannot be on a board with real pictures of them, and the last race is through the desert at sunset, after the thief, with the Cup shining on the car. Your second time home moves the story on too, so nobody gets stuck. The suspects, the clues and every line are in `story.mjs`; `node --test src/story.test.mjs` checks that every clue is true of the art, that each one rules somebody out, and that exactly one driver is left.

**The cup.** All five places in a row, points for every race (16 for first, down to 1), and the five champions racing as one team. Leave any time; it waits for you. Win it and your buggy is painted gold, and a faster cup opens. There are three. In cup 2 and cup 3 a few of them came to win (`HARD` in `rules.mjs`): they block your lane one move at a time, hit sooner, and burn the boost they saved on the last stretch. The champion has one more burst after you pass. Cup 1 stays friendly. Once a harder cup is open, Change cup on the front page goes between them.

**Today’s challenge.** One a day, the same for everybody (`daily.mjs`). It counts one thing, or your place, for up to three stars. Stars are never lost, and each one goes on a pole on your buggy. Your ghost there is your own earlier try that day. 35 days go by before one comes back.

**Two players, one buggy.** Not a split screen: one of you is ICUFox and drives, the other is Crafty on the back. Turn it on with Two players on the front page. It works in every place and in the cup.
- ICUFox: A D steer, W boosts. Crafty: the arrow keys pick who to hook and lean him, Enter (or Space, Up, a click) throws. With two controllers the first is ICUFox and the second is Crafty. On a touch screen ICUFox has the left side and Crafty the right.
- Leaning into a slide heats it faster. When the slide ends, Crafty has a moment to stomp, and the kick is bigger.
- While the owl has ICUFox they trade jobs: Crafty steers and ICUFox swings the owl. In the storm both of you pull. When Gale is hooked, both of you lean away from her. On the seesaw, a boost together with the stomp counts double.
- Crafty can be played with one button, and if either of you stops, the race still gets home. Two players keep their own best times and their own ghost.
- The rules are in `rules.mjs` (`g.crew`, `g.lean`, `g.stomp`, `aim`).

**How it is drawn.** The world is drawn in real light first (`src/lens.mjs`), then goes through a lens: soft shade where things touch, glow, sun rays, a little blur at the edges when you are fast, and a film curve with its own mood for each place. Trees, leaves, palms and grass are in `src/green.mjs`; the grass moves out of the way of the buggy. A slow computer gives up the soft shade first, then a little sharpness, never speed. Softer turns the glow down and the blur and rays off. `?plain` draws it the old way.

**The other drivers** are in `src/drivers.mjs`: ten animals, each with a face, a car color and a number. They turn their heads to look at you. A car far away is drawn as one single piece (`whole` in `src/cars.mjs`).

**One button** lights up every choice on every page, one after another. Any press picks the one that is lit.

**Hands:** A D or arrows steer, Space is Crafty, W is boost. The mouse steers only while it moves. Touch buttons, a controller, or One button (the buggy steers itself). Stop, Softer and Sound are always on the screen. The gas is always on.

**Crafty does what the moment needs:** slingshot off a car, swing around a post, knock, roll in the air, open the wing.

**The danger:** rivals ram you and throw barrels (Crafty hits back or bats them home), Big Anvil throws Nine over your head, the storm pulls Crafty off and jaws snap at him until you reel him in, Mirage fights you in the air, and a close finish is seen from the line. Big hits slow time. All of it is in `fight` in `rules.mjs`.

**Files:** `track.mjs` the course (nothing drawn), `rules.mjs` the race (nothing drawn), `world.mjs` the desert, `cars.mjs` the machines and foxes, `fx.mjs` dust and the line, `sound.mjs` every sound, `play.mjs` camera, hands and words, `kit.mjs` shape tools. three.js is in `vendor/` under its MIT license.

**Never:** steer by where the pointer sits; robotic voices.
**Good to know:** progress stays in the browser. No accounts, no chat, nothing loaded from other sites.
**Not tested:** a real phone, a real controller, the sound by ear, a real person.
