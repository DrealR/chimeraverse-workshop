// The stolen Cup. Somebody took it, and it was one of the ten other drivers. Nothing is drawn here.
// Every champion you race gives one clue. Each clue rules somebody out by something you can really see on the car or the driver.
// i: the place in RACERS. car: truck, bug or rail. Everything here has to match drivers.mjs and the RIG list in play.mjs.
export const WHO = [
  {i: 2, id: 'mule', name: 'Big Anvil', car: 'truck', ears: 1, scarf: '', goggles: 0, say: 'A bull in a purple truck. He throws other people’s cars.'},
  {i: 3, id: 'pepper', name: 'Pepper', car: 'bug', ears: 1, scarf: 'teal', goggles: 1, say: 'A raccoon with a mask. Everybody looks at that one first.'},
  {i: 4, id: 'nine', name: 'Nine', car: 'rail', ears: 1, scarf: 'cream', goggles: 0, say: 'A black cat. She has used eight of them.'},
  {i: 5, id: 'tumble', name: 'Tumble', car: 'bug', ears: 1, scarf: '', goggles: 0, say: 'An armadillo. When it goes wrong, he rolls.'},
  {i: 6, id: 'juno', name: 'Juno', car: 'rail', ears: 0, scarf: 'purple', goggles: 0, say: 'A flamingo. Looks down on everybody, even in a low car.'},
  {i: 7, id: 'brick', name: 'Brick', car: 'truck', ears: 1, scarf: '', goggles: 0, say: 'A boar in a green truck. He does not steer around things.'},
  {i: 8, id: 'dot', name: 'Dot', car: 'bug', ears: 1, scarf: 'yellow', goggles: 1, say: 'A puppy, all spots. Dot fetches things.'},
  {i: 9, id: 'rattle', name: 'Rattle', car: 'rail', ears: 0, scarf: '', goggles: 0, say: 'A snake. No hands. Nobody asks how.'},
  {i: 10, id: 'clover', name: 'Clover', car: 'bug', ears: 0, scarf: 'orange', goggles: 0, say: 'A frog. Two big eyes on top, so nothing gets past.'},
  {i: 11, id: 'boone', name: 'Boone', car: 'rail', ears: 1, scarf: '', goggles: 0, say: 'A beaver. He built his car out of a dock.'}]
export const THIEF = 'dot'
// where: which race. fits: could it be this one? no: what you hear when you tap somebody it still could be. talk: what they tell you
export const CLUES = [
  {where: 'desert', icon: 'dune', short: 'Not a truck', fits: w => w.car !== 'truck', ask: 'It was not a truck. Tap everybody who drives a truck.', no: w => `${w.name} drives a small car. It could still be ${w.name}.`,
    talk: [['mi', 'All right, foxes. The Cup went right past me in the night.'], ['mi', 'I only saw the tracks. They were thin. No truck makes tracks like that.'], ['cr', 'Not a truck! That helps already.']]},
  {where: 'forest', icon: 'tree', short: 'Two ears', fits: w => !!w.ears, ask: 'The thief has two ears. Tap everybody who has no ears.', no: w => `Look closely. ${w.name} has two ears. It could still be ${w.name}.`,
    talk: [['th', 'Somebody drove under my trees in the dark. With something shiny.'], ['th', 'Low branches. I saw two ears duck down.'], ['icu', 'Two ears. Not everybody out here has ears.']]},
  {where: 'hills', icon: 'mill', short: 'A scarf', fits: w => !!w.scarf, ask: 'The thief wears a scarf. Tap everybody who has no scarf.', no: w => `${w.name} wears a ${w.scarf} scarf. It could still be ${w.name}.`,
    talk: [['ga', 'From up there I see everything, little ground foxes.'], ['ga', 'The Cup, going over the hills. And a scarf, blowing behind it.'], ['cr', 'A scarf! Now we are getting somewhere.']]},
  {where: 'ice', icon: 'peak', short: 'Goggles', fits: w => !!w.goggles, ask: 'The thief wears goggles. Tap everybody who has no goggles.', no: w => `${w.name} has goggles. It could still be ${w.name}.`,
    talk: [['br', 'Somebody stopped here and asked for soup. Very polite, for a thief.'], ['br', 'The goggles were all frozen. I cleaned them on my fur.'], ['icu', 'Goggles, a scarf and two ears. That is almost nobody.']]},
  {where: 'city', icon: 'city', short: 'A yellow scarf', fits: w => w.scarf === 'yellow', ask: 'The scarf is yellow. Tap the one it cannot be.', no: w => `${w.name}’s scarf is yellow. Look at that.`,
    talk: [['ji', 'I never tell on anybody. But you passed me, so I will tell you one thing.'], ['ji', 'Under a street lamp, that scarf was yellow. Yellow as a lemon.'], ['icu', 'A yellow scarf. Crafty, who has a yellow scarf?'], ['cr', 'Oh no. Oh, I know exactly who.']]}]
export const INTRO = [['cr', 'Cousin! Wake up! The Dustkin Cup is gone!'], ['icu', 'Gone? It was on the shelf last night.'], ['cr', 'Somebody took it. And only ten other drivers were here.'], ['icu', 'Then it is one of the ten. The champions see everything out there.'], ['cr', 'So we race them, and we ask. The desert first!']]
export const ENDING = [['do', 'You caught me. I am sorry. Here is your Cup.'], ['icu', 'Dot. Why did you take it?'], ['do', 'My car has a number one on it. But I have never been first. Not one time.'], ['do', 'I only wanted to hold it. Then it got late, and I was scared to bring it back.'], ['cr', 'You could have asked us, Dot. We would have let you hold it.'], ['do', 'Really?'], ['icu', 'Really. Come up here. This buggy has room for three.'], ['do', 'It is so shiny!'], ['cr', 'All right. The Cup is home. Now everybody races for it, fair and square!']]
// n: how many clues you have. out: who you crossed off. tries: how often you finished this chapter without getting in front
export const fresh = () => ({n: 0, out: [], tries: 0, met: 0, done: 0})
export const read = q => q && q.n >= 0 && q.n <= CLUES.length && Array.isArray(q.out) ? {n: q.n | 0, out: q.out.filter(id => id !== THIEF && WHO.some(w => w.id === id)), tries: q.tries | 0, met: q.met ? 1 : 0, done: q.done | 0} : fresh()
// everybody the clues so far still allow
export const could = n => WHO.filter(w => CLUES.slice(0, n).every(c => c.fits(w)))
export const todo = s => { const ok = could(s.n); return WHO.filter(w => !ok.includes(w) && !s.out.includes(w.id)) }
export const cross = (s, id) => { if (todo(s).some(w => w.id === id)) { s.out.push(id); return true } return false }
// why this one is still a suspect: the newest clue first
export const why = (s, w) => s.n ? CLUES[s.n - 1].no(w) : w.say
export const where = s => s.n < CLUES.length ? CLUES[s.n].where : 'home'
// a race is over. In front of the champion, or your second time home, and the story goes on. Nobody gets stuck
export const finish = (s, ahead) => { if (!ahead && !s.tries) { s.tries = 1; return false } s.tries = 0; if (s.n < CLUES.length) s.n++; else s.done++; return true }
