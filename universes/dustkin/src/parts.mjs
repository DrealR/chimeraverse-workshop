// The garage: what you can put on the buggy, how you earn it, and what it does to the drive.
// Every part that drives differently gives something and takes something. Nothing is ever sold.
export const PLAIN = {top: 0, pull: 1, boost: 0, burn: 1, turn: 1, heat: 1, hit: 1, fall: 1, draft: 1}
const races = n => ({how: n === 1 ? 'Finish 1 race' : `Finish ${n} races`, got: s => s.races >= n, near: s => [s.races, n]}), beat = (id, who) => ({how: `Beat ${who}`, got: s => !!s.beat[id]})
export const SLOTS = [['engine', 'Engine'], ['wheels', 'Wheels'], ['frame', 'Frame'], ['paint', 'Paint'], ['honk', 'Horn']]
export const PARTS = {
  engine: [
    {id: 'old', name: 'Old Faithful', say: 'Does everything well.'},
    {id: 'pepper', name: 'Hot Pepper', say: 'Boost hits harder, but the tank empties faster.', ...races(1), kit: {boost: 7, burn: 1.3}},
    {id: 'kettle', name: 'Big Kettle', say: 'Boost lasts much longer, but it is softer.', ...races(4), kit: {boost: -4, burn: .68}},
    {id: 'heart', name: 'Gold Heart', say: 'The highest top speed, but slow to get going.', ...beat('city', 'Jinx'), kit: {top: 1.5, pull: .72}}],
  wheels: [
    {id: 'mud', name: 'Mud Kings', say: 'Good on everything.'},
    {id: 'slick', name: 'Street Slicks', say: 'Faster, but they turn wide.', ...races(2), kit: {top: 1.1, turn: .87}},
    {id: 'hoof', name: 'Stag Hooves', say: 'They turn hard, but they are a bit slower.', ...beat('forest', 'Thorn'), kit: {turn: 1.17, top: -.8}},
    {id: 'cleat', name: 'Ice Cleats', say: 'Slides heat up fast, but they are a bit slower.', ...beat('ice', 'Bruma'), kit: {heat: 1.4, top: -.7}}],
  frame: [
    {id: 'pipe', name: 'Fox Frame', say: 'The one the cousins built.'},
    {id: 'ram', name: 'Ram Bar', say: 'Hits hardly slow you, but it is heavy to get going.', ...races(3), kit: {hit: .35, pull: .84}},
    {id: 'feather', name: 'Feather Frame', say: 'You fly longer, but hits slow you more.', ...beat('hills', 'Gale'), kit: {fall: .84, hit: 1.5}},
    {id: 'sail', name: 'Sand Sail', say: 'Catches the wind behind others fast, but turns a little wide.', ...beat('desert', 'Mirage'), kit: {draft: .55, turn: .94}}],
  paint: [
    {id: 'rust', name: 'Rust', ink: ['#db4a14', '#f2e2c4']}, {id: 'sea', name: 'Deep Sea', ink: ['#0f7f8c', '#fff1d6'], ...races(5)}, {id: 'berry', name: 'Berry', ink: ['#b3246b', '#ffe3c2'], ...races(8)}, {id: 'lime', name: 'Lime', ink: ['#7fae1c', '#20312a'], ...races(12)}, {id: 'night', name: 'Midnight', ink: ['#26264f', '#ffc83d'], how: 'Earn 6 stars', got: s => s.stars >= 6, near: s => [s.stars, 6]}, {id: 'gold', name: 'Cup Gold', ink: ['#ff9a0d', '#fff6dc'], how: 'Win the cup', got: s => s.gold}],
  honk: [
    {id: 'beep', name: 'Beep beep', say: 'It honks when you pass somebody.'}, {id: 'duck', name: 'Rubber Duck', say: 'Squeak.', ...races(6)}, {id: 'truck', name: 'Big Truck', say: 'Everybody moves.', ...races(10)}, {id: 'band', name: 'Brass Band', say: 'Five notes. Very proud.', how: 'Win 3 races', got: s => s.wins >= 3, near: s => [s.wins, 3]}, {id: 'bark', name: 'Dot’s Bark', say: 'Woof! Dot taught it to your horn.', how: 'Bring the stolen Cup home', got: s => !!s.tale}]}
const first = slot => PARTS[slot][0]
export const has = (p, s) => !p.got || p.got(s)
export const all = s => Object.keys(PARTS).flatMap(k => PARTS[k].filter(p => has(p, s)).map(p => k + '.' + p.id))
// what is really on the buggy: a part you do not have yet falls back to the first one
export const fitted = (on, s) => Object.fromEntries(Object.keys(PARTS).map(k => [k, PARTS[k].find(p => p.id === on?.[k] && has(p, s)) || first(k)]))
export const kitOf = fit => { const k = {...PLAIN}; for (const p of Object.values(fit)) for (const n in p.kit || {}) ['top', 'boost'].includes(n) ? k[n] += p.kit[n] : k[n] *= p.kit[n]; return k }
// five bars to look at, 0 to 1. The plain buggy is right in the middle
const bar = v => Math.max(.08, Math.min(1, v))
export const BARS = [['Speed', k => bar(.5 + k.top * .17)], ['Start', k => bar(.5 + (k.pull - 1) * 1.3)], ['Boost', k => bar(.5 + k.boost * .055)], ['Tank', k => bar(.5 + (1 / k.burn - 1) * .85)], ['Turning', k => bar(.5 + (k.turn - 1) * 2)], ['Tough', k => bar(.5 + (1 - k.hit) * .62)]]
// the next thing that racing will bring, for the end of a race
export const next = s => { let b = null; for (const k in PARTS) for (const p of PARTS[k]) if (p.near && !has(p, s)) { const [a, n] = p.near(s), left = n - a; if (!b || left < b.left) b = {left, p, slot: k} } return b }
