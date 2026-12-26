// The town: where things stand, who walks where, what you can walk up to, and the knight puzzle. No drawing in here.
import {clamp, mix} from './rules.mjs'
import {STORES, FRONT, ROOM, SHELF, thingAt, toyAt} from './stores.mjs'
export const TOWN = 5, BOARD = {x: -11.5, z: 2, n: 5, size: 1.5}
// solid things: boxes as [left, right, back, front], and the round fountain
export const WALLS = [[-27, -17, -5, 9], [FRONT, 24.5, -5, 9], [-18.5, 18.5, -48, -38], [-24.5, -FRONT, 10.5, 45.5], [FRONT, 24.5, 10.5, 45.5], [12.5, 24.5, 38.5, 41.5], [12.5, 24.5, -26.5, -23.5], [-24.5, -FRONT, -30.5, -7.5], [FRONT, 24.5, -30.5, -7.5], [4.6, 8.4, 43, 43.8], ...STORES.map(toyAt).map(({x, z}) => [x - .75, x + .75, z - .75, z + .75])], ROUND = {x: 0, z: 0, r: 2.7}
// every store is open: you can walk in as far as the stands. Up in the air the fronts are solid
const IN = 4.1
export const roomAt = (p, r = 0) => Math.abs(p.x) > FRONT - r && Math.abs(p.x) < FRONT + 9.3 ? STORES.find(s => s.side === Math.sign(p.x) && Math.abs(p.z - s.z) < ROOM) : undefined
export const block = (p, r = .6, open = true) => { const d = Math.hypot(p.x - ROUND.x, p.z - ROUND.z), R = ROUND.r + r; if (d < R) { const k = R / (d || .01); p.x = ROUND.x + (p.x - ROUND.x) * k + (d ? 0 : R); p.z = ROUND.z + (p.z - ROUND.z) * k }
  for (const [a, b, c, e] of WALLS) { const l = p.x - a + r, q = b + r - p.x, u = p.z - c + r, w = e + r - p.z, m = Math.min(l, q, u, w); if (m <= 0) continue; if (open) { const s = STORES.find(s => s.side === Math.sign(p.x) && s.z > c && s.z < e && a > -FRONT - 11 && Math.abs(b - a) > 10 && Math.abs(p.z - s.z) < ROOM + 1.4); if (s) { const z = clamp(p.z, s.z - ROOM + r, s.z + ROOM - r), x = Math.min(Math.abs(p.x), FRONT + IN - r); if (Math.hypot(p.z - z, Math.abs(p.x) - x) < m) { p.z = z; p.x = s.side * x; continue } } } if (m === l) p.x = a - r; else if (m === q) p.x = b + r; else if (m === u) p.z = c - r; else p.z = e + r } return p }
// everybody has a round to walk. They stop and turn to you when you come close.
export const ROUNDS = {rook: {speed: 1.8, stop: 4.2, path: [[-5.4, 10], [-5.4, -4], [-6, -16], [-4.6, -16], [-4.6, -10], [-5, -8]]}, drought: {speed: 2.6, stop: 4.4, path: [[4.6, 9], [5.8, 8.4], [5.8, -8], [5.8, -26], [4.4, -26], [4.4, -8]]}, icufox: {speed: 4, stop: 6.2, path: Array.from({length: 16}, (_, i) => [Math.sin(i / 16 * 6.2832) * 4.2, 26 + Math.cos(i / 16 * 6.2832) * 12])}}
export const newFolk = () => Object.fromEntries(Object.entries(ROUNDS).map(([k, {path}]) => [k, {x: path[0][0], z: path[0][1], yaw: Math.PI, v: 0, i: 1, near: false}]))
const wrap = x => Math.atan2(Math.sin(x), Math.cos(x))
export const folkStep = (folk, you, dt) => { for (const k in folk) { const f = folk[k], {speed, stop, path} = ROUNDS[k], d = Math.hypot(you.x - f.x, you.z - f.z), rides = k === 'icufox'; f.near = d < stop + (f.near ? .7 : 0)
  let [x, z] = path[f.i]; if (Math.hypot(x - f.x, z - f.z) < (rides ? 1.2 : .4)) { f.i = (f.i + 1) % path.length; [x, z] = path[f.i] }
  const want = f.near && !rides ? Math.atan2(you.x - f.x, you.z - f.z) : Math.atan2(x - f.x, z - f.z); if (!(f.near && rides)) f.yaw = wrap(f.yaw + wrap(want - f.yaw) * (1 - Math.exp(-dt * (rides ? 2.6 : 5)))); f.v = mix(f.v, f.near ? 0 : speed * clamp(Math.cos(wrap(want - f.yaw)), .1, 1), 1 - Math.exp(-dt * 6)); if (f.v < .02) f.v = 0; f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt } }
export const SPOTS = [{id: 'missions', x: 6.5, z: 44.8, r: 4, word: 'Pick a mission'}, {id: 'run', x: -6.5, z: 44.8, r: 3.4, word: 'Fly the rooftop run'}, {id: 'hall', x: 0, z: -33.5, r: 6, word: 'Hit the dance floor'}, {id: 'chess', x: BOARD.x, z: BOARD.z, r: 5.6, word: 'Play the knight puzzle'}, ...STORES.map(s => ({id: 'store', store: s, x: s.side * 11, z: s.z, r: 5.2, word: 'Look inside ' + s.full.split(':')[0]})), ...STORES.flatMap(s => SHELF.map((_, i) => ({id: 'thing', store: s, i, x: s.side * (FRONT + 3.2), z: thingAt(s, i).z, r: 1.8, word: 'Look closer'}))), ...STORES.map(s => ({id: 'show', store: s, ...toyAt(s), r: 2.7, word: 'What is ' + s.full.split(':')[0] + '?'}))]
export const PEOPLE = {
  rook: ['Grandmaster Rook', ['Welcome to town. The hat is a castle. Yes, I wear it to bed.', 'The knight is the only piece that can jump over the others. Come and try mine.', 'Slow is fine. Look at the whole board, then move.']],
  drought: ['Drought', ['I still practice every night. It is nicer with people around.', 'No swords in town. If you want to beat me, do it on the dance floor.', 'They built me to stop you. Nobody ever asked what I wanted. I wanted this.']],
  icufox: ['ICUFox', ['I see you! Welcome to town!', 'Every water you bring home, that fountain climbs. The trees like it too.', 'The board by the road has the missions. Pick one and I will be on the radio.']]}
// a store, a board or a floor you are standing at always beats somebody walking by
export const nearest = (folk, you) => { let best = null, top = 2; for (const k in folk) { const d = Math.hypot(you.x - folk[k].x, you.z - folk[k].z) / ROUNDS[k].stop / .8; if (folk[k].near && d < 1 && 1 + d < top) { top = 1 + d; best = {id: k, who: 1, word: 'Talk to ' + PEOPLE[k][0]} } }
  for (const s of SPOTS) { const d = Math.hypot(you.x - s.x, you.z - s.z) / s.r; if (d < 1 && d < top) { top = d; best = s } } return best }

// ---------- the knight puzzle: get to the star on a five by five board, round the pawns ----------
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], N = BOARD.n
export const knightMoves = (at, blocks) => JUMPS.map(([a, b]) => [at % N + a, Math.floor(at / N) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N).map(([x, y]) => y * N + x).filter(s => !blocks.includes(s))
export const fewest = (from, to, blocks) => { const seen = new Map([[from, 0]]), line = [from]; for (const s of line) { if (s === to) return seen.get(s); for (const m of knightMoves(s, blocks)) if (!seen.has(m)) { seen.set(m, seen.get(s) + 1); line.push(m) } } return -1 }
export const newPuzzle = n => { let r = (n + 1) * 7919; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, want = [1, 2, 3, 3, 4][Math.min(n, 4)], many = Math.min(2 + n, 6)
  for (let k = 0; k < 5000; k++) { const all = Array.from({length: N * N}, (_, i) => i).sort((a, b) => a - b); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] } const [at, star, ...rest] = all, blocks = rest.slice(0, many); if (fewest(at, star, blocks) === want) return {n, start: at, at, star, blocks, best: want, moves: 0} }
  return {n, start: 0, at: 0, star: 7, blocks: [], best: 1, moves: 0} }
export const jump = (p, to) => { if (p.at === p.star || !knightMoves(p.at, p.blocks).includes(to)) return false; p.at = to; p.moves++; return true }
export const squareAt = s => ({x: BOARD.x + (s % N - (N - 1) / 2) * BOARD.size, z: BOARD.z + (Math.floor(s / N) - (N - 1) / 2) * BOARD.size})
