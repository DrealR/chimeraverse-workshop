// The whole battle with nothing drawn in it. The sea is one of the fighters: `sea` says how high it stands inside a circle, how high outside, and where the edge is.
export const V = (x = 0, y = 0, z = 0) => ({x, y, z})
export const add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z), mul = (a, k) => V(a.x * k, a.y * k, a.z * k)
export const len = a => Math.hypot(a.x, a.y, a.z), flat = a => Math.hypot(a.x, a.z), unit = a => mul(a, 1 / (len(a) || 1)), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
export const lerp = (a, b, k) => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, r) => 1 - Math.exp(-dt * r)

export const EDGE = 74, DEEP = 46, WALL = 92
// the same cuts as Threadwell: how long, when they land, when the next may follow, how hard
export const MOVES = {
  l1: {long: .5, hit: [.15], next: .27, dmg: 8, arc: [-22, -140, 125, 0], then: 'l2'},
  l2: {long: .5, hit: [.14], next: .27, dmg: 8, arc: [18, 140, -130, 0], then: 'l3'},
  l3: {long: .62, hit: [.16, .32], next: .4, dmg: 7, arc: [-6, -120, 130, 1], then: 'l4'},
  l4: {long: .82, hit: [.32], next: .6, dmg: 21, arc: [-84, -165, 75, 0], then: 'l1', big: 1},
  rise: {long: .66, hit: [.17], next: .36, dmg: 16, arc: [80, -110, 150, 0], then: 'a1', big: 1, up: 15},
  a1: {long: .46, hit: [.13], next: .24, dmg: 8, arc: [-38, -145, 130, 0], then: 'a2', air: 1},
  a2: {long: .46, hit: [.13], next: .24, dmg: 8, arc: [34, 145, -135, 0], then: 'a3', air: 1},
  a3: {long: .74, hit: [.14, .28, .42], next: .5, dmg: 7, arc: [-88, -150, 90, 2], then: 'a1', air: 1, big: 1},
  counter: {long: .56, hit: [.17], next: .34, dmg: 44, arc: [-14, -150, 140, 1], then: 'a1', air: 1, big: 1},
  plunge: {long: 9, hit: [], next: 9, dmg: 26, arc: [-90, 60, 60, 0], air: 1, big: 1},
  ram: {long: .5, hit: [.14, .24], next: .3, dmg: 12, arc: [-12, -120, 130, 1], then: 'a2', air: 1, big: 1},
  drill: {long: .92, hit: [.12, .22, .32, .42, .52], next: .7, dmg: 15, arc: [-4, -8, 8, 0], then: 'l1', big: 1},
  storm: {long: .8, hit: [.24], next: .6, dmg: 0, arc: [86, -150, 60, 0], then: 'l1', big: 1},
  whirl: {long: .8, hit: [.3], next: .7, dmg: 0, arc: [4, -170, 170, 2], then: 'l1', big: 1},
  tide: {long: .86, hit: [.34], next: .7, dmg: 0, arc: [-12, -165, 140, 1], then: 'l1', big: 1}
}
export const HP = {shark: 22, eel: 60, walker: 125, tank: 240, core: 720, bomb: 1, chain: 80}
const WAVES = [[6, 0], [8, 1], [9, 1]], GUARDS = [[1, 3], [2, 4]]

// the drowned city: x, z, half width, half depth, height, turn
const OLD = [[-31, -20, 5, 4, 17, .3], [-40, 6, 6, 5, 27, -.2], [-27, 31, 4.5, 4.5, 12, .5], [33, -24, 5.5, 4.5, 30, -.35], [42, 8, 5, 6, 20, .15], [30, 33, 4, 5, 15, -.6], [-6, -46, 6, 4.5, 23, .1], [16, -52, 4, 4, 34, .4], [-52, -32, 5, 6, 36, .2], [56, -36, 6, 5, 25, .7], [-58, 28, 5, 5, 31, -.4], [55, 36, 5.5, 4.5, 33, .25], [-22, -62, 5, 5, 15, .6], [-14, 58, 6, 4, 19, -.1], [64, -6, 4, 5, 38, 0], [-68, -4, 5, 4.5, 22, .3]]
// the street to the first gate runs along z, and opens into a square around the middle
const STREET = []; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const z = 72 + i * 19, k = (i * 3 + (s > 0 ? 1 : 0)) % 5; STREET.push([s * (25 + (k % 3) * 2), z + (s > 0 ? 5 : 0), 6 + k % 2, 7, [31, 18, 38, 24, 35][k], s * (k - 2) * .05]); if (i % 2 === 0) STREET.push([s * 47, z + 8, 7, 8, [40, 33, 43][i % 3], s * .1]) }
STREET.push([-46, 34, 7, 6, 26, .4], [47, 30, 6, 7, 34, -.4], [-56, -4, 6, 7, 37, .1], [56, -8, 6, 6, 29, -.15], [-46, -38, 6, 6, 40, .5], [47, -40, 7, 5, 38, -.5])
// the crater of the second gate: a ring of iron pumps that hold the sea back
export const PUMPS = Array.from({length: 8}, (_, i) => { const a = (i + .5) * Math.PI / 4; return [Math.sin(a) * 51, Math.cos(a) * 51, 3, 3, 33, 0] })
export const CITIES = [OLD, STREET, PUMPS, []].map(L => L.map(([x, z, w, d, y, r]) => ({x, z, w, d, y, r, c: Math.cos(r), s: Math.sin(r)})))
export const CITY = [...CITIES[0]], setPlace = n => { CITY.splice(0, CITY.length, ...CITIES[n]) }
const local = (o, p) => { const x = p.x - o.x, z = p.z - o.z; return [x * o.c - z * o.s, x * o.s + z * o.c] }
export const floorAt = p => { let y = 0; for (const o of CITY) if (p.y >= o.y - 1.3) { const [x, z] = local(o, p); if (Math.abs(x) < o.w && Math.abs(z) < o.d) y = Math.max(y, o.y) } return y }
export const solid = (p, r) => { for (const o of CITY) if (p.y < o.y - 1.3 + (r > 1 ? r : 0)) { let [x, z] = local(o, p); const W = o.w + r, D = o.d + r; if (Math.abs(x) < W && Math.abs(z) < D) { if (W - Math.abs(x) < D - Math.abs(z)) x = Math.sign(x) * W; else z = Math.sign(z) * D; p.x = o.x + x * o.c + z * o.s; p.z = o.z - x * o.s + z * o.c } } }
// how far a line can run from a to b before a building stops it, 0 to 1
export const clear = (a, b, r = .7) => { for (let i = 1; i <= 24; i++) { const p = lerp(a, b, i / 24); for (const o of CITY) if (p.y < o.y + r) { const [x, z] = local(o, p); if (Math.abs(x) < o.w + r && Math.abs(z) < o.d + r) return (i - 1) / 24 } } return 1 }
export const levelAt = (g, p) => Math.hypot(p.x, p.z) > g.sea.front ? g.sea.b : g.sea.a
export const wetAt = (g, p, up = 1) => levelAt(g, p) > p.y + up
export const say = (g, kind, more = {}) => g.events.push({kind, ...more})

// the whale they chained up: where it is held, and the three chains
export const PEN = V(3, 17, 33), HOLDS = [[-2.3, -.6, 1.5, -13, 38], [2.3, -.6, 1.5, 17, 40], [0, .2, -7, 8, 17]]
const newWhale = () => ({p: {...PEN}, v: V(), yaw: 1.2, pitch: 0, act: 'held', at: 0, chains: [HP.chain, HP.chain, HP.chain], a: 0, rams: 0, leap: 0})
export const onWhale = (w, x, y, z) => { const c = Math.cos(w.yaw), s = Math.sin(w.yaw); return V(w.p.x + x * c + z * s, w.p.y + y - z * Math.sin(w.pitch), w.p.z - x * s + z * c) }
export const holdAt = (w, i, k) => { const [x, y, z, ax, az] = HOLDS[i]; return lerp(onWhale(w, x, y, z), V(ax, .4, az), k) }
export const newBattle = (seed = 1, tier = 0) => {
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
  return {t: 0, clock: 0, phase: 'swarm', at: 0, rnd, tier, events: [], rings: [], bolts: [], tides: [], whirls: [], whirl: 0, drill: 0, storm: 0, chains: [], calls: [], hoops: [], whale: newWhale(), sky: 0, place: 0, marks: [], foes: [], nid: 0, wave: 0, rest: 1.4, broke: 0, best: 0, falls: 0, drip: 0, pull: 0,
    sea: {a: DEEP, b: DEEP, front: 0, to: 0},
    hero: {p: V(0, 24, 52), v: V(0, -2, -18), yaw: Math.PI, hp: 100, water: 40, st: 'move', at: 0, move: null, hits: 0, ground: false, air: 2.4, safe: 2, hurt: 0, flow: 0, chain: 0, chainT: 0, want: null, chase: null, auto: 0, vy: 0, jet: 1, run: 1, power: 0, surge: 0, boost: 0, charged: 0},
    boss: {p: V(0, 0, 0), y: 6.4, yaw: 0, pitch: 0, act: 'sleep', at: 0, wait: 3, wake: 0, mouth: 0, legs: 1, tanks: [HP.tank, HP.tank, HP.tank], core: HP.core, lit: 0, v: V(), feet: Array.from({length: 6}, (_, i) => ({p: rest({p: V(), yaw: 0}, i), t: 1, from: null, to: null})), lift: -1, turn: 0},
    fox: {x: 18, y: 26, z: 58, yaw: 3, v: 10, a: .6, wait: 0, prey: null, save: 0}}
}
// where the big machine's parts are in the world
export const HIPS = [.62, 1.57, 2.5, -2.5, -1.57, -.62]
const rest = (b, i) => { const a = HIPS[i] + b.yaw, r = i % 3 === 1 ? 13.5 : 12.5; return V(b.p.x + Math.sin(a) * r, 0, b.p.z + Math.cos(a) * r) }
export const onBoss = (b, x, y, z) => { const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch), Y = y * cp - z * sp, Z = y * sp + z * cp, s = Math.sin(b.yaw), c = Math.cos(b.yaw); return V(b.p.x + x * c + Z * s, b.p.y + b.y + Y, b.p.z - x * s + Z * c) }
export const TANKS = [[-5.6, 2.6, -1.2], [5.6, 2.6, -1.2], [0, 5.6, -4]], tankAt = (g, i) => onBoss(g.boss, ...TANKS[i]), coreAt = g => onBoss(g.boss, 0, 0, 7)
export const targets = g => { const out = [], b = g.boss; for (const q of g.foes) out.push({kind: q.kind, q, r: q.kind === 'walker' ? 1.9 : 1, p: q.kind === 'walker' ? V(q.p.x, q.p.y + (q.act === 'kneel' || q.act === 'stuck' ? 1.8 : 3), q.p.z) : q.p}); if (g.phase === 'boss') b.tanks.forEach((hp, i) => hp > 0 && out.push({kind: 'tank', i, r: 2, p: tankAt(g, i)})); if (g.phase === 'free') g.whale.chains.forEach((hp, i) => hp > 0 && out.push({kind: 'chain', i, r: 1.6, p: holdAt(g.whale, i, .42)})); if (g.phase === 'final') out.push({kind: 'core', r: 2.6, p: coreAt(g)}); g.mission?.targets(g, out); return out }
const same = (a, b) => a && b && a.kind === b.kind && a.i === b.i && a.q === b.q, chest = h => V(h.p.x, h.p.y + 1.2, h.p.z)

export const spawn = (g, kind, p, more = {}) => { const hp = HP[kind] * (1 + g.tier * .12), q = {kind, p, v: V(), yaw: Math.atan2(g.hero.p.x - p.x, g.hero.p.z - p.z), pitch: 0, hp, full: hp, act: 'swim', at: 0, id: g.nid++, slot: g.rnd() * 6.283, lift: (g.rnd() - .5) * 9, far: 11 + g.rnd() * 8, lit: 0, legs: 0, roll: 0, wait: 1.5 + g.rnd() * 3, ...more}; if (kind === 'shark' && q.id % 3 === 2) { q.gun = 1; q.far = Math.max(q.far, 15) } if (kind === 'eel') q.trail = Array.from({length: 60}, (_, i) => ({...add(p, V(0, 0, -i * .4))})); g.foes.push(q); return q }

// ---------- getting hit, and hitting ----------
export const pain = (g, dmg, from, push = 11, by = null) => {
  const h = g.hero; if (h.st === 'down' || g.scene || g.ride || g.phase === 'finish' || g.phase === 'won') return 'no'
  if (h.st === 'dodge' && h.at < .4) { perfect(g, by); return 'dodged' }
  if (h.safe > 0) return 'safe'; const d = unit(sub(h.p, from)); h.hp -= dmg * (1 + g.tier * .15) * (g.easy ? .6 : 1.25) * (h.surge > 0 ? .5 : 1); h.hurt = 1; h.safe = 1; h.chain = 0; h.chase = null; h.st = 'hurt'; h.at = 0; h.move = null; h.jet = 0; h.v = V(d.x * push, 5, d.z * push); h.ground = false; say(g, 'pain', {dmg})
  if (h.hp <= 0) { h.hp = 0; h.st = 'down'; h.at = 0; g.falls++; g.fox.save = 1; say(g, 'down') } return 'hit'
}
// is something about to hit you? the Dash button lights on this, and a dash while it is lit is always a perfect one
export const threat = g => { const h = g.hero, c = chest(h), near = (p, r) => len(sub(p, c)) < r; for (const q of g.foes) if (!q.gun && !q.hit && (q.act === 'dart' && near(q.p, 17) || q.act === 'coil' && q.at > .5 && near(q.p, 17) || q.act === 'lunge' && near(q.p, 17) || q.act === 'rev' && q.at > .85 && near(q.p, 17) || q.act === 'fuse' && q.at > .3 && near(q.p, 9))) return {by: q}; const k = g.calls.find(k => !k.done && k.t > .5 && flat(sub(k.p, c)) < 5.2); if (k) return {by: null, call: k}; const b = g.bolts.find(b => !b.mine && near(b.p, 9)); if (b) return {by: null}; if (g.boss.act === 'dive' && !g.boss.done && g.boss.p && near(g.boss.p, 34)) return {by: null}; return null }
// Surge: hits, perfect dashes and rings fill it
export const fill = (g, k) => { const h = g.hero; if (h.surge > 0 || h.power >= 1) return; h.power = Math.min(1, h.power + k); if (h.power >= 1) say(g, 'charged') }
const surge = g => { const h = g.hero; h.surge = 8; h.power = 1; h.safe = Math.max(h.safe, 1); h.hp = Math.min(100, h.hp + 15); say(g, 'surge', {p: chest(h)}); for (const o of targets(g)) if (o.q && len(sub(o.p, h.p)) < 15) strike(g, o, 14, unit(sub(o.p, h.p)), {big: 1, up: 5}) }
// a bomb: hit it and it flies at them, and takes everything near it along
const toss = (g, q, dir) => { if (q.act === 'thrown') return; const L = targets(g).filter(o => o.q?.kind !== 'bomb' && len(sub(o.p, q.p)) < 62), n = o => (o.q ? 0 : 5) + L.filter(k => len(sub(k.p, o.p)) < 9).length * 2 - len(sub(o.p, q.p)) * .12; q.goal = L.sort((a, b) => n(b) - n(a))[0] || null; q.act = 'thrown'; q.at = 0; q.v = mul(dir, 38); say(g, 'toss', {p: {...q.p}}) }
export const bombs = (g, n, c, r = 12) => { for (let i = 0; i < n; i++) { const a = g.rnd() * 6.283; spawn(g, 'bomb', V(c.x + Math.sin(a) * r, Math.max(g.sky ? DEEP + 4 : 3, c.y + (g.rnd() - .3) * 5), c.z + Math.cos(a) * r)) } }
const blast = (g, q, mine) => { const i = g.foes.indexOf(q), p = {...q.p}; if (i < 0) return; g.foes.splice(i, 1); g.broke++; say(g, 'blast', {p}); if (!mine && len(sub(chest(g.hero), p)) < 6.5) pain(g, 8, p, 14); g.mission?.blast?.(g, p); const was = g.phase
  for (const o of targets(g)) { if (len(sub(o.p, p)) > 9 + o.r) continue; if (o.q?.kind === 'bomb') { if (o.q.act !== 'thrown') { o.q.act = 'fuse'; o.q.at = .92; o.q.mine = 1 } continue } strike(g, o, o.q ? 48 : 45, unit(sub(o.p, p)), {big: 1, up: 6}); if (g.scene || g.phase !== was) return } }
const bombStep = (g, dt, q) => { const h = g.hero, wet = !!g.sky || wetAt(g, q.p, 0), d = sub(chest(h), q.p), L = len(d) || 1, low = g.sky ? DEEP + 3 : 2.4; q.at += dt; q.lit = Math.max(0, q.lit - dt * 5); q.spin = (q.spin || 0) + dt * (q.act === 'thrown' ? 14 : 1); let v = V()
  if (q.act === 'thrown') { const o = q.goal && targets(g).find(o => same(o, q.goal)); if (o) { const e = sub(o.p, q.p); if (len(e) < o.r + 2 || q.at > 1.7) return blast(g, q, 1); q.v = lerp(q.v, mul(unit(e), 54), ease(dt, 7)) } else if (q.at > .6) return blast(g, q, 1); q.p = add(q.p, q.v, dt); q.p.y = Math.max(low - 1, q.p.y); return }
  if (q.act === 'fly') { q.v = mul(q.v, Math.exp(-dt * 2)); if (q.at > .6) { q.act = 'swim'; q.at = 0 } q.p = add(q.p, q.v, dt); return }
  if (q.act === 'fuse') { if (q.at > (q.mine ? 1.05 : 1.2)) return blast(g, q, q.mine) } else { const near = g.easy ? 8 : 4.6; v = mul(d, (L > near ? 7.5 : -2) / L); if (!g.easy && L < near + .6 && q.at > 2 && h.st !== 'down' && busy(g) < 4) { q.act = 'fuse'; q.at = 0; say(g, 'fuse', {p: {...q.p}}) } }
  for (const o of g.foes) if (o !== q && o.kind === 'bomb') { const s = sub(q.p, o.p), m = len(s) || 1; if (m < 5) v = add(v, s, 5 / m) } q.v = lerp(q.v, v, ease(dt, 2)); q.p = add(q.p, q.v, dt); solid(q.p, 1.3); q.p.y = Math.max(low, wet && !g.sky ? Math.min(q.p.y, DEEP - 1.5) : q.p.y); if (!wet) q.p.y += (3 - q.p.y) * ease(dt, 1.5) }
// catch a bolt with a perfect dash, and your next strike throws it back
const caught = (g, c) => { c.done = 1; c.t = Math.max(c.t, 1.2); g.hero.charged = 7; say(g, 'caught', {p: chest(g.hero)}) }
const sendBack = g => { const h = g.hero, c = chest(h); h.charged = 0; const L = targets(g).filter(o => len(sub(o.p, c)) < 95 && o.q?.kind !== 'bomb').sort((a, b) => (a.q ? 1 : 0) - (b.q ? 1 : 0) || len(sub(a.p, c)) - len(sub(b.p, c))).slice(0, 5); if (!L.length) return; say(g, 'sendback', {p: c}); g.chains.push({L, t: 0, n: 0, from: c}); g.mission?.zapped?.(g) }
// rings of fast water on the way to a gate
export const hoops = L => L.map(([x, y, z]) => ({p: V(x, y, z), r: 5.6, got: 0})), nextHoop = g => g.hoops.find(o => !o.got && o.p.z < g.hero.p.z - 10)
const hoopStep = (g, dt) => { const h = g.hero; h.boost = Math.max(0, h.boost - dt); for (const o of g.hoops) { const ahead = h.p.z > o.p.z; if (o.ahead && !ahead && !o.got && Math.hypot(h.p.x - o.p.x, h.p.y + 1 - o.p.y) < o.r + 1.8) { o.got = .001; h.boost = 1.5; h.hp = Math.min(100, h.hp + 5); fill(g, .11); say(g, 'hoop', {p: {...o.p}, n: g.hoops.filter(q => q.got).length, all: g.hoops.length}) } o.ahead = ahead; if (o.got) o.got = Math.min(1, o.got + dt * 2) } }
const perfect = (g, by) => { const h = g.hero; if (h.flow) return; h.flow = 1.5; h.counter = 1.9; h.foe = by; h.safe = Math.max(h.safe, 1.3); h.hp = Math.min(100, h.hp + 8); h.water = Math.min(100, h.water + 15); fill(g, .14); for (const q of g.foes) if (q !== by && q.act === 'coil') { q.act = 'swim'; q.at = 0; q.wait = 1 + g.rnd() * 1.5 } say(g, 'flow') }
export const pop = (g, q) => { const i = g.foes.indexOf(q); if (i < 0) return; g.foes.splice(i, 1); g.broke++; const h = g.hero; h.water = Math.min(100, h.water + 11); h.hp = Math.min(100, h.hp + (q.kind === 'walker' ? 20 : g.easy ? 5 : 2)); say(g, 'pop', {p: {...(q.kind === 'walker' ? add(q.p, V(0, 2.6, 0)) : q.p)}, what: q.kind}) }
export const strike = (g, o, dmg, dir, m = {}) => {
  const h = g.hero, b = g.boss; if (o.q?.kind === 'bomb') { if (!g.foes.includes(o.q) || o.q.act === 'thrown') return; toss(g, o.q, dir) } if (h.surge > 0) dmg *= 1.6; else fill(g, .013); h.chain++; h.chainT = 2.6; g.best = Math.max(g.best, h.chain); h.water = Math.min(100, h.water + 2.6); let end = false
  if (o.kind === 'tank') { b.tanks[o.i] -= dmg; b.lit = 1; if (b.tanks[o.i] <= 0) { b.tanks[o.i] = 0; end = true; crack(g, o) } }
  else if (o.kind === 'core') { b.core -= dmg * (b.act === 'spent' ? 1.6 : .7); b.lit = 1; if (b.core <= 0) { end = true; finish(g) } }
  else if (o.kind === 'chain') end = unchain(g, o, dmg)
  else if (o.q?.kind === 'bomb') end = true
  else if (!o.q) end = g.mission.struck(g, o, dmg, dir)
  else { const q = o.q; if (!g.foes.includes(q)) return; q.hp -= dmg * (q.act === 'stuck' || q.act === 'kneel' ? 1.5 : 1); q.lit = 1
    if (q.kind === 'shark') { q.act = 'fly'; q.at = 0; q.v = add(mul(dir, m.up ? 4 : 7), V(0, m.up || (h.ground ? 2.6 : 3), 0)) }
    if (q.kind === 'walker' && !q.cut && q.hp < q.full * .55) { q.cut = 1; q.act = 'kneel'; q.at = 0; end = true; say(g, 'leg', {p: {...q.p}}) } if (q.hp <= 0) { end = true; pop(g, q) } }
  say(g, 'hit', {p: {...o.p}, what: o.kind, dmg, dir, big: !!m.big || end})
}
const unchain = (g, o, dmg) => { const w = g.whale; w.chains[o.i] -= dmg; w.tug = 1; if (w.chains[o.i] > 0) return false; w.chains[o.i] = 0; const left = w.chains.filter(v => v > 0).length; say(g, 'chain', {p: {...o.p}, left}); if (!left) { w.act = 'free'; w.at = 0; g.freeAt = g.at; for (const q of [...g.foes]) pop(g, q); g.hero.hp = 100; say(g, 'whalefree', {p: {...w.p}}) } return true }
// a tank breaks: the machine loses its grip and the wall of water comes closer
const crack = (g, o) => { const b = g.boss, left = b.tanks.filter(v => v > 0).length; b.act = 'reel'; b.at = 0; g.bolts = []; say(g, 'tank', {p: {...o.p}, left}); if (left) g.sea.to = left === 2 ? 72 : 54; else { g.phase = 'crash'; g.at = 0; g.rings = []; g.marks = []; for (const q of [...g.foes]) pop(g, q); say(g, 'crash') } }
const finish = g => { g.phase = 'finish'; g.at = 0; g.bolts = []; g.rings = []; g.marks = []; for (const q of [...g.foes]) pop(g, q); const h = g.hero; Object.assign(h, {st: 'finish', at: 0, move: null, chase: null, auto: 0, from: {...h.p}, safe: 99, jet: 1, ground: false}); g.boss.act = 'dead'; g.boss.at = 0; say(g, 'finish') }

export const aim = (g, dir, far) => { const c = chest(g.hero); let best = null, top = -1 / 0; for (const o of targets(g)) { const d = sub(o.p, c), L = len(d); if (L - o.r > far) continue; const s = dot(unit(V(d.x, 0, d.z)), dir) * 5 - L * .55 + (same(o, g.hero.target) ? 1.5 : 0) + (o.q && o.q.id === g.hero.pick || same(o, g.hero.mark) ? 40 : 0) + (o.kind === 'tank' ? 3 : 0); if (s > top) { top = s; best = o } } return best }
const start = (g, name, dir, wet) => {
  const h = g.hero, m = MOVES[name]; if (h.charged > 0 && !['tide', 'whirl', 'drill', 'storm'].includes(name)) sendBack(g); h.st = 'strike'; h.at = 0; h.move = name; h.hits = 0; h.want = null; h.go = null; h.chase = null; h.run = 0; const o = name === 'plunge' || name === 'tide' || name === 'whirl' || name === 'drill' || name === 'storm' ? null : name === 'counter' && targets(g).find(o => o.q && o.q === h.foe) || aim(g, dir, name === 'counter' ? 40 : wet ? 19 : 13)
  h.target = o; if (o) { const c = chest(h), d = sub(o.p, c), L = len(d), side = unit(d), gap = o.r + 1.4, to = add(o.p, side, -gap); h.yaw = Math.atan2(d.x, d.z); if (L > gap) { h.go = V(to.x, Math.max(0, to.y - 1.2), to.z); if (h.ground && !m.air && Math.abs(h.go.y - h.p.y) < 1.6) h.go.y = h.p.y } } else h.yaw = Math.atan2(dir.x, dir.z)
  if (h.go && Math.abs(h.go.y - h.p.y) > .8) h.ground = false; say(g, 'swing', {name})
}

// the whirlpool: finds the thickest pack, drags everything into one spinning knot, then bursts
const crowd = (g, p) => targets(g).filter(o => len(sub(o.p, p)) < 16).length
const castWhirl = (g, look) => { const h = g.hero, c = chest(h), L = targets(g).filter(o => len(sub(o.p, c)) < 60).sort((a, b) => crowd(g, b.p) - crowd(g, a.p) || len(sub(a.p, c)) - len(sub(b.p, c))), near = L[0] ? L.filter(o => len(sub(o.p, L[0].p)) < 16) : [], p = near.length ? mul(near.reduce((a, o) => add(a, o.p), V()), 1 / near.length) : add(c, look, 14); p.y = Math.max(3, p.y); if (len(sub(p, h.p)) > 1) h.yaw = Math.atan2(p.x - h.p.x, p.z - h.p.z); g.whirls.push({p, t: 0, long: 2.3, r: 22}); say(g, 'whirl', {p}) }
const whirlStep = (g, dt) => { for (const w of g.whirls) { w.t += dt; for (const q of g.foes) { const d = sub(w.p, q.p), L = len(d); if (L > w.r || w.t > w.long) continue; const u = unit(d), k = smooth(0, .4, w.t); q.pulled = 1; if (q.kind === 'walker') { q.act = 'kneel'; q.at = .3; q.p.x += u.x * Math.min(L, 9) * dt; q.p.z += u.z * Math.min(L, 9) * dt } else { q.act = 'fly'; q.at = 0; const s = 20 * k * clamp(L / 5, .4, 1); q.v = V(u.x * L * 2.6 * k + u.z * s, u.y * L * 2.6 * k + Math.sin(g.t * 5 + q.id) * 2, u.z * L * 2.6 * k - u.x * s) } }
  if (w.t > w.long && !w.done) { w.done = 1; say(g, 'whirlburst', {p: w.p}); for (const o of targets(g)) { const d = sub(o.p, w.p); if (len(d) < 11 + o.r) strike(g, o, o.q ? 48 : 70, unit(d), {big: 1, up: 6}) } } } g.whirls = g.whirls.filter(w => w.t < w.long + .5) }
// lightning: it jumps to the nearest machine, and from there to the next, and the next
const castStorm = (g, look) => { const c = chest(g.hero), L = []; let from = c, far = 48; for (let n = 0; n < 8; n++) { const o = targets(g).filter(o => !L.some(q => same(q, o))).map(o => ({o, d: len(sub(o.p, from)) - o.r})).filter(q => q.d < far).sort((a, b) => a.d - b.d)[0]; if (!o) break; L.push(o.o); from = o.o.p; far = 27 } if (L[0]) g.hero.yaw = Math.atan2(L[0].p.x - c.x, L[0].p.z - c.z); g.chains.push({L, t: 0, n: 0, from: c}); say(g, 'storm', {p: c, to: L[0] ? {...L[0].p} : add(c, add(look, V(0, .5, 0)), 16)}) }
const chainStep = (g, dt) => { for (const c of g.chains) { c.t += dt; while (c.n < c.L.length && c.t >= c.n * .085) { const o = c.L[c.n++], now = targets(g).find(q => same(q, o)) || o; say(g, 'arc', {a: c.from, b: {...now.p}, n: c.n}); c.from = {...now.p}; if (targets(g).some(q => same(q, o))) strike(g, now, now.q ? 46 : 62, unit(sub(now.p, chest(g.hero))), {big: 1, up: 5, storm: 1}); if (g.scene || g.phase === 'finish') { g.chains = []; return } } } g.chains = g.chains.filter(c => c.n < c.L.length) }
// a mark in the air: a beat later, lightning comes down it
export const callDown = (g, p) => { g.calls.push({p: {...p}, t: 0}); say(g, 'call', {p: {...p}}) }
const callStep = (g, dt) => { for (const c of g.calls) { c.t += dt; if (c.t > 1.15 && !c.done) { c.done = 1; say(g, 'down1', {p: c.p}); if (flat(sub(g.hero.p, c.p)) < 3.8) pain(g, 9, add(c.p, V(0, g.hero.p.y, 0)), 13) } } g.calls = g.calls.filter(c => c.t < 1.5) }
// ---------- you ----------
// i = {x, z: where to go; lx, lz: where you look; up, down: held; jump, light, heavy, dodge, tide, fox: just pressed}
const heroStep = (g, dt, i) => {
  const h = g.hero; let w = Math.min(1, Math.hypot(i.x || 0, i.z || 0)), ask = w > .1 ? unit(V(i.x, 0, i.z)) : null; const look = unit(V(i.lx ?? Math.sin(h.yaw), 0, i.lz ?? Math.cos(h.yaw))), real = wetAt(g, h.p, .6), wet = real || !!g.sky
  const quick = h.surge > 0 && h.st === 'strike' && h.move !== 'plunge' ? 1.3 : 1; h.at += dt * quick; h.charged = Math.max(0, h.charged - dt); if (h.surge > 0) { h.surge = Math.max(0, h.surge - dt); h.power = h.surge / 8; if (!h.surge) say(g, 'surgeend') } h.safe = Math.max(0, h.safe - dt); h.hurt = Math.max(0, h.hurt - dt * 2.5); h.flow = Math.max(0, h.flow - dt); h.counter = Math.max(0, (h.counter || 0) - dt); if (i.lx !== undefined) g.face = Math.atan2(look.x, look.z); h.wait = Math.max(0, (h.wait || 0) - dt); if (h.chain && (h.chainT -= dt) <= 0) h.chain = 0
  if (real !== h.wet) { if (h.wet !== undefined && Math.abs(h.v.y) > 3) say(g, real ? 'plungein' : 'burst', {p: {...h.p}, v: Math.abs(h.v.y)}); h.wet = real; if (real) h.ground = false } if (g.sky) h.ground = false
  if (h.st === 'down') { h.v = mul(h.v, Math.exp(-dt * 3)); if (!wet && !h.ground) h.v.y -= 25 * dt; h.p = add(h.p, h.v, dt); if (h.p.y < 0) { h.p.y = 0; h.ground = true } if (h.at > 2.1) { Object.assign(h, {st: 'move', at: 0, hp: 100, safe: 3, water: Math.max(60, h.water), v: V(0, 15, 0), ground: false}); g.fox.save = 0; say(g, 'up') } return }
  if (i.light) h.want = {k: 'light', t: .34}; else if (i.heavy) h.want = {k: 'heavy', t: .34}; else if (i.hold && !h.want && !h.chase && (h.st === 'move' || h.st === 'strike') && (!ask || aim(g, ask, 19))) h.want = {k: 'light', t: .1}; if (h.want && (h.want.t -= dt) <= 0) h.want = null
  const free = h.st === 'move' || (h.st === 'land' && h.at > .18), M = h.move && MOVES[h.move], cancel = M && h.move !== 'plunge' && h.at > M.hit[M.hit.length - 1]
  // nothing close? the strike carries you to the nearest one
  if (ask) h.chase = null; if (h.chase) { const o = targets(g).find(o => same(o, h.chase)) || targets(g).sort((a, b) => len(sub(a.p, h.p)) - len(sub(b.p, h.p)))[0] || (g.way ? {kind: 'way', r: 3, p: g.way} : null); if (!o) h.chase = null; else if (o.kind === 'way' && len(sub(o.p, h.p)) < 9) h.chase = null; else { h.chase = o; const d = sub(o.p, chest(h)); if (o.kind !== 'way' && len(d) - o.r < (wet ? 17 : 12)) h.want = {k: 'light', t: .3}; else { ask = unit(V(d.x, 0, d.z)); w = 1; h.vy = clamp(d.y * 1.6, -22, 22); if (!wet && (d.y > 5 || h.stuck > .2)) i = {...i, up: 1, jump: h.ground} } } }
  const dir = ask || look
  if (i.dodge && !h.wait && (h.st !== 'hurt' || h.at > .16) && h.st !== 'dodge' && !(h.move === 'plunge')) { h.st = 'dodge'; h.at = 0; h.move = null; h.wait = .5; const d = ask || mul(look, -1); h.dash = d; if (ask) h.yaw = Math.atan2(d.x, d.z); say(g, 'dodge'); const T = threat(g); if (T) { perfect(g, T.by); if (T.call) caught(g, T.call) } }
  if (i.jump && (free || cancel) && !wet) { if (h.ground) { h.v.y = 14; h.ground = false; h.p.y += .02; h.st = 'move'; h.move = null; h.hop = 1; say(g, 'jump') } else if (h.hop) { h.hop = 0; h.v.y = 13; h.st = 'move'; h.move = null; say(g, 'jump', {again: 1}) } }
  if (i.surge && h.power >= 1 && !h.surge && h.st !== 'hurt') { surge(g); if (g.scene || g.phase === 'finish') return }
  h.spinWait = Math.max(0, (h.spinWait || 0) - dt); if (i.whirl && g.whirl && !h.spinWait && h.st !== 'hurt') { h.spinWait = 9; start(g, 'whirl', look, wet) }
  h.boreWait = Math.max(0, (h.boreWait || 0) - dt); if (i.drill && g.drill && !h.boreWait && h.st !== 'hurt') { h.boreWait = 7; const o = aim(g, look, 45) || targets(g).sort((a, b) => len(sub(a.p, h.p)) - len(sub(b.p, h.p)))[0], d = o ? unit(sub(o.p, chest(h))) : look; start(g, 'drill', d, wet); if (h.ground) d.y = d.y > .2 ? d.y : 0; h.bore = unit(d); if (h.bore.y > .2) h.ground = false; h.safe = Math.max(h.safe, 1); say(g, 'bore', {p: chest(h), d: h.bore}) }
  h.stormWait = Math.max(0, (h.stormWait || 0) - dt); if (i.storm && g.storm && !h.stormWait && h.st !== 'hurt') { h.stormWait = 8; start(g, 'storm', look, wet) }
  if (i.tide && h.water >= 40 && (free || cancel)) { h.water -= 40; start(g, 'tide', look, wet) }
  if (h.want && (free || (M && h.at > M.next) || h.st === 'dodge' && h.at > .2)) {
    const k = h.want.k, again = M && h.at > M.next ? M.then : null, near = aim(g, dir, wet ? 19 : 13)
    if (k === 'light' && h.counter > 0 && targets(g).length) { h.counter = 0; start(g, 'counter', dir, wet); say(g, 'counter', {p: chest(h)}) }
    else if (k === 'light' && !near && !ask && !targets(g).length && g.way) { h.st = 'move'; h.move = null; h.want = null; h.chase = {kind: 'way', r: 3, p: g.way} }
    else if (k === 'light' && !near && !ask && targets(g).length) { h.st = 'move'; h.move = null; h.chase = targets(g).sort((a, b) => (same(b, h.mark) ? 1 : 0) - (same(a, h.mark) ? 1 : 0) || (b.q && b.q.id === h.pick) - (a.q && a.q.id === h.pick) || len(sub(a.p, h.p)) - len(sub(b.p, h.p)))[0]; h.want = null; say(g, 'chase') }
    else if (k === 'light') start(g, h.jet > .6 && near ? 'ram' : h.ground ? (again && !MOVES[again].air ? again : 'l1') : again && MOVES[again].air ? again : 'a1', dir, wet)
    else if (h.ground || wet) start(g, 'rise', dir, wet); else { start(g, 'plunge', dir, wet); h.v = V(dir.x * 5, 7, dir.z * 5) }
  }
  const G = 31; h.fly = false; h.hover = wet
  if (h.st === 'move' || h.st === 'land') {
    if (h.st === 'land' && h.at > .34) h.st = 'move'
    if (ask) h.yaw += wrap(Math.atan2(dir.x, dir.z) - h.yaw) * ease(dt, wet ? 8 : 14)
    if (wet) { // open water: no falling, and swimming at something takes you to its depth. keep going and you fold into the jet
      h.run = ask || i.up || i.down ? Math.min(1.2, h.run + dt) : Math.max(0, h.run - dt * 3); const fast = h.boost > 0 ? 54 : h.run > .4 ? 36 : 21; let vy = ((i.up ? 1 : 0) - (i.down ? 1 : 0)) * 20
      if (!vy && h.chase) vy = h.vy; else if (!vy && ask) { const o = aim(g, dir, 70); if (o) { const d = sub(o.p, h.p), L = flat(d); if (dot(unit(V(d.x, 0, d.z)), dir) > .5) vy = clamp((d.y - 1.2) * 21 / Math.max(L, 5), -17, 17) } if (i.tilt) vy = -Math.sin(i.tilt) * fast * w * dot(dir, look) }
      const u = ease(dt, 4.5); h.v.x += (dir.x * (ask ? w : 0) * fast - h.v.x) * u; h.v.z += (dir.z * (ask ? w : 0) * fast - h.v.z) * u; h.v.y += (vy - h.v.y) * u; h.fly = len(h.v) > 7
    } else {
      const top = h.st === 'land' ? 2 : 13; h.run = h.ground ? 0 : Math.max(0, h.run - dt * .5); if (h.ground) { const k = ease(dt, 13); h.v.x += (dir.x * (ask ? w : 0) * top - h.v.x) * k; h.v.z += (dir.z * (ask ? w : 0) * top - h.v.z) * k }
      else { const up = i.up && h.air > 0 && h.v.y < 11; if (up) { h.fly = true; h.air -= dt; h.v.y += (11 - h.v.y) * ease(dt, 6) } else h.v.y -= G * dt * (h.v.y < 0 && i.up ? .5 : .85); const k = ease(dt, ask ? 4.5 : 1.2), s = up ? 23 : Math.max(top, h.jet > .5 ? 30 : 0); if (ask || h.jet < .5) { h.v.x += (dir.x * (ask ? w : 0) * s - h.v.x) * k; h.v.z += (dir.z * (ask ? w : 0) * s - h.v.z) * k } }
    }
  } else if (h.st === 'dodge') { const v = 32 * (1 - smooth(.16, .4, h.at)) + 5; h.v = V(h.dash.x * v, wet ? ((i.up ? 1 : 0) - (i.down ? 1 : 0)) * v * .7 : h.ground ? 0 : h.v.y * .9, h.dash.z * v); if (h.at > .4) h.st = 'move' }
  else if (h.st === 'hurt') { if (wet) h.v.y *= Math.exp(-dt * 4); else if (!h.ground) h.v.y -= G * dt; h.v.x *= Math.exp(-dt * 3); h.v.z *= Math.exp(-dt * 3); if (h.at > .4) h.st = 'move' }
  else if (h.st === 'strike') {
    const m = MOVES[h.move]
    if (h.move === 'plunge') { if (h.at > .24) h.v = V(h.v.x * .98, -46, h.v.z * .98); else h.v.y -= 20 * dt; if (wet && h.at > .5) { h.st = 'move'; h.move = null } }
    // the drill arm: straight through everything in the line
    else if (h.move === 'drill' && h.at < .56) { h.v = mul(h.bore, h.at < .1 ? -4 : 46); h.yaw = Math.atan2(h.bore.x, h.bore.z) }
    else { const first = m.hit[0] || .15; if (h.go && h.at < first) { const d = sub(h.go, h.p), T = Math.max(dt, (first - h.at) / quick), v = mul(d, 1 / T); h.v = len(v) > 90 ? mul(unit(v), 90) : v } else { h.v = mul(h.v, Math.exp(-dt * (h.go ? 40 : 9))); if (!h.ground && !wet && (!h.go || h.at > m.next + .08)) h.v.y -= G * .55 * dt; if (m.up && h.hits === 0 && !h.go) h.v.y = m.up * .8 } }
    while (h.move && m.hit.length > h.hits && h.at >= m.hit[h.hits]) { h.hits++; const c = chest(h)
      if (h.move === 'whirl') { castWhirl(g, look); continue } if (h.move === 'storm') { castStorm(g, look); continue }
      if (h.move === 'tide') { const o = aim(g, look, 45), d = o ? unit(sub(o.p, c)) : look; h.yaw = Math.atan2(d.x, d.z); const hit = []; for (const a of [-.34, 0, .34]) g.tides.push({p: {...c}, d: unit(V(d.x * Math.cos(a) + d.z * Math.sin(a), d.y, d.z * Math.cos(a) - d.x * Math.sin(a))), t: 0, hit}); say(g, 'tide', {p: c, d}); continue }
      const f = V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); if (h.surge > 0 && h.hits === 1 && h.move !== 'drill') { const o = h.target; g.tides.push({p: {...c}, d: o ? unit(sub(o.p, c)) : f, t: 0, hit: [], dmg: 12}); say(g, 'wavelet', {p: c}) } for (const o of targets(g)) { const d = sub(o.p, c); if (len(d) < o.r + 3.2 && (dot(unit(d), f) > -.2 || m.arc[3] || h.move === 'drill')) strike(g, o, m.dmg, unit(d), m); if (g.phase === 'finish') return }
      for (const b of g.bolts) if (!b.mine && len(sub(b.p, c)) < 5) { b.mine = true; const s = targets(g).map(o => o.p).sort((a, q) => len(sub(a, c)) - len(sub(q, c)))[0] || add(c, b.v, -1); b.v = mul(unit(sub(s, b.p)), 50); b.t = 0; say(g, 'send', {p: b.p}) }
      if (m.up && h.hits === 1 && !wet) { h.v = V(0, h.go ? 5 : m.up * .8, 0); h.ground = false; h.p.y = Math.max(h.p.y, .02) } }
    if (h.st === 'strike' && h.at > m.long) { h.st = 'move'; h.move = null }
  }
  const J = h.st === 'move' && h.run > .4 && (wet || !h.ground) && len(h.v) > 13 ? 1 : 0; if (J && !h.folding) say(g, 'fold'); h.folding = J; h.jet += clamp(J - h.jet, -dt * 7, dt * 4)
  // the pull of the drain, and the shove of the wall coming in
  if (g.pull && wet) { const r = Math.max(6, flat(h.p)); h.v.y -= g.pull * 22 * dt; h.v.x += h.p.z / r * g.pull * 26 * dt; h.v.z -= h.p.x / r * g.pull * 26 * dt }
  const from = h.p; h.p = add(h.p, h.v, dt); const top = g.top ?? DEEP + 34; if (h.p.y > top) { h.p.y = top; h.v.y = Math.min(0, h.v.y) }
  if (!(h.go && h.st === 'strike' && h.at < .24)) { solid(h.p, .6)
    // the wreck, the pipes and the fallen stones: you go round them, or over (g.land is read from what is drawn)
    if (g.land && !(wet && (h.chase || !ask))) { const q = g.land.walk(from, h.p, h.side || 0), far = Math.hypot(h.p.x - from.x, h.p.z - from.z), got = Math.hypot(q.x - from.x, q.z - from.z)
      // stopped by something no taller than you? up and over it, without asking
      h.held = q.hit && h.ground && ask && h.st === 'move' && got < far * .5 ? (h.held || 0) + dt : 0; if (h.held > .05 && [1, 2].some(k => !g.land.hit(q.x + dir.x * k * .6, q.z + dir.z * k * .6, h.p.y + 3.4))) { h.held = 0; h.v.y = 15; h.ground = false; h.p.y += .02; h.hop = 1 }
      h.p.x = q.x; h.p.z = q.z; h.side = q.side; h.stuck = q.hit && !wet ? Math.min(1, (h.stuck || 0) + dt) : Math.max(0, (h.stuck || 0) - dt * .5) } }
  const y = Math.max(floorAt(h.p), g.land && !wet ? g.land.floor(h.p.x, h.p.z, h.p.y) : 0); if (wet) { if (h.p.y < y + .3) { h.p.y = y + .3; h.v.y = Math.max(0, h.v.y) } h.air = 2.4 }
  else if (!h.ground && h.v.y <= 0 && h.p.y <= y) { h.ground = true; h.p.y = y; const hard = h.v.y < -24; h.v.y = 0; h.jet = 0; if (h.move === 'plunge') { say(g, 'slam', {p: {...h.p}}); const c = add(h.p, V(0, 1, 0)); for (const o of targets(g)) if (len(sub(o.p, c)) < 6 + o.r) strike(g, o, MOVES.plunge.dmg, unit(sub(o.p, c)), {big: 1, up: 13}); h.st = 'land'; h.at = 0; h.move = null } else { if (hard && h.st === 'move') { h.st = 'land'; h.at = 0 } say(g, 'land', {p: {...h.p}, hard}) } }
  else if (h.ground) { if (h.p.y > y + .7) { h.ground = false; h.v.y = 0; h.hop = 1 } else { h.p.y = y; h.air = Math.min(2.4, h.air + dt * 3) } }
  const far = flat(h.p); if (g.mission) g.mission.bound(h.p, g); else if (far > EDGE + 6) { h.p.x *= (EDGE + 6) / far; h.p.z *= (EDGE + 6) / far }
  const b = g.boss, c = V(b.p.x, b.p.y + b.y, b.p.z), d = sub(chest(h), c), L = len(d), R = g.phase === 'final' ? 5 : 5.6; if (L < R && h.st !== 'finish' && !g.scene) { const n = L > .01 ? unit(d) : V(0, 0, 1); h.p = add(h.p, V(n.x, h.ground ? 0 : n.y, n.z), Math.min(R - L, 26 * dt)); h.p.y = Math.max(0, h.p.y) }
}

// ---------- them ----------
const busy = g => g.foes.filter(q => ['coil', 'dart', 'rev', 'lunge', 'fuse'].includes(q.act)).length
const sharkStep = (g, dt, q) => {
  const h = g.hero, low = g.sky ? DEEP + 2.5 : 1.5, wet = !!g.sky || wetAt(g, q.p, 0), eel = q.kind === 'eel'; q.at += dt; q.lit = Math.max(0, q.lit - dt * 5); q.legs += clamp((wet ? 0 : 1) - q.legs, -dt * 3, dt * 3); q.wait -= dt; let want = null, k = 3
  if (q.act === 'fly') { q.roll += dt * 9; q.v = mul(q.v, Math.exp(-dt * (wet ? 2.2 : .8))); if (!wet) q.v.y -= 24 * dt; if (q.at > .7 && (wet || q.p.y < 1.1)) { q.act = 'swim'; q.at = 0; q.roll = 0 } }
  else { q.roll *= Math.exp(-dt * 6)
    if (q.act === 'swim') { const turn = g.t * (wet ? .75 : .4) * (q.id % 2 ? 1 : -1), a = g.face === undefined ? q.slot + turn : g.face + Math.sin(q.slot + turn) * 1.05, to = V(h.p.x + Math.sin(a) * q.far, wet ? Math.max(low, h.p.y + 1 + q.lift + Math.sin(g.t * 1.3 + q.id) * 1.5) : 1, h.p.z + Math.cos(a) * q.far); want = sub(to, q.p); const L = len(want); want = mul(unit(want), Math.min(wet ? 22 : 11, L * 2.2)); if (q.wait < 0 && busy(g) < (g.easy ? 2 : 3) + (g.tier > 1) && L < 9 && h.st !== 'down' && h.safe < .6) { q.act = 'coil'; q.at = 0; q.face = unit(sub(chest(h), q.p)); say(g, 'coil', {p: {...q.p}}) } }
    else if (q.act === 'coil') { const d = unit(sub(chest(h), q.p)); want = mul(d, -3.5); q.face = d; if (q.at > .75 && q.gun) { q.act = 'swim'; q.at = 0; q.wait = 2 + g.rnd() * 2; shoot(g, add(q.p, d, 1.6), chest(h), 27) } else if (q.at > .75) { q.act = 'dart'; q.at = 0; q.hit = 0; q.v = mul(d, wet ? 32 : 21); if (!wet) q.v.y = Math.max(5, q.v.y); say(g, 'dart', {p: {...q.p}}) } }
    else if (q.act === 'dart') { if (!wet) q.v.y -= 16 * dt; else if (!g.easy && !q.hit && q.at < .5) { const d = sub(chest(h), q.p); if (len(d) > 3) q.v = mul(unit(lerp(unit(q.v), unit(d), ease(dt, 5))), 32) } if (!q.hit && len(sub(chest(h), q.p)) < 1.9) { q.hit = 1; pain(g, eel ? 9 : 6, q.p, 9, q) } if (q.at > (eel ? 1.1 : .8)) { q.act = 'swim'; q.at = 0; q.wait = (g.easy ? 2.6 : 1.4) + g.rnd() * (g.easy ? 3 : 2) } } }
  if (want) { const u = ease(dt, k); q.v = lerp(q.v, want, u); if (!wet && q.p.y > 1.2) q.v.y -= 20 * dt }
  for (const o of g.foes) if (o !== q && o.kind === 'shark') { const s = sub(q.p, o.p), m = len(s) || 1; if (m < 2.4) q.p = add(q.p, s, (2.4 - m) / m * .5 * Math.min(1, dt * 9)) }
  q.p = add(q.p, q.v, dt); solid(q.p, 1.1); const y = .95 * (wet ? 1 : 1); if (q.p.y < y) { q.p.y = y; q.v.y = Math.max(0, q.v.y) } if (q.p.y > DEEP - .5 && wet && !g.sky) q.p.y = DEEP - .5
  if (q.act !== 'fly') { const d = q.act === 'coil' ? q.face : q.v, f = Math.hypot(d.x, d.z); if (f > .3) { const w = wrap(Math.atan2(d.x, d.z) - q.yaw); q.yaw += w * ease(dt, 8); q.bank = clamp(w * 1.6, -.9, .9); q.pitch += (clamp(-Math.atan2(d.y, f), -.9, .9) - q.pitch) * ease(dt, 6) } }
  if (eel) { q.gone = (q.gone || 0) + len(q.v) * dt; while (q.gone > .4) { q.gone -= .4; q.trail.unshift({...q.p}); q.trail.pop() } }
}
const walkerStep = (g, dt, q) => {
  const h = g.hero, d = sub(h.p, q.p), L = flat(d); q.at += dt; q.lit = Math.max(0, q.lit - dt * 5); q.wait -= dt; q.spin = (q.spin || 0) + dt * (q.act === 'rev' ? 10 + q.at * 40 : q.act === 'lunge' ? 50 : q.act === 'stuck' ? 6 : 3); const slow = q.cut ? .6 : 1; let v = 0
  if (q.act === 'swim') q.act = 'walk'; if (q.act === 'drop') { q.v.y -= 30 * dt; q.p.y += q.v.y * dt; if (q.p.y <= 0) { q.p.y = 0; q.act = 'walk'; q.at = 0; say(g, 'stomp', {p: {...q.p}}); g.rings.push({p: V(q.p.x, 0, q.p.z), r: 1, max: 9, v: 20, dmg: 0}) } return }
  if (q.act === 'walk') { q.yaw += wrap(Math.atan2(d.x, d.z) - q.yaw) * ease(dt, 2.4); v = L > 9 ? 6 * slow : 0; if (q.wait < 0 && L < 17 && busy(g) < 2 && h.st !== 'down') { q.act = 'rev'; q.at = 0; say(g, 'rev', {p: {...q.p}}) } }
  if (q.act === 'rev') { if (q.at < .8) q.yaw += wrap(Math.atan2(d.x, d.z) - q.yaw) * ease(dt, 6); const s = V(Math.sin(q.yaw), 0, Math.cos(q.yaw)); q.mark = add(q.p, s, 12); g.marks.push({x: q.p.x + s.x * 7, z: q.p.z + s.z * 7, r: 3.4, k: clamp(q.at / 1.15)}); if (q.at > 1.15) { q.act = 'lunge'; q.at = 0; q.hit = 0; say(g, 'lunge', {p: {...q.p}}) } }
  if (q.act === 'lunge') { v = 27; if (!q.hit && L < 3.4 && h.p.y < 5) { q.hit = 1; pain(g, 12, q.p, 15, q) } if (q.at > .45) { q.act = 'stuck'; q.at = 0; say(g, 'stuck', {p: add(q.p, V(Math.sin(q.yaw) * 3, .4, Math.cos(q.yaw) * 3))}) } }
  if (q.act === 'stuck' && q.at > 2.3 || q.act === 'kneel' && q.at > 3) { q.act = 'walk'; q.at = 0; q.wait = 1.4 + g.rnd() * 1.6 }
  q.go = v; q.p.x += Math.sin(q.yaw) * v * dt; q.p.z += Math.cos(q.yaw) * v * dt; for (const o of g.foes) if (o !== q && o.kind === 'walker') { const s = sub(q.p, o.p), m = flat(s) || 1; if (m < 6) { q.p.x += s.x / m * (6 - m) * dt * 4; q.p.z += s.z / m * (6 - m) * dt * 4 } } solid(q.p, 2); const c = flat(sub(q.p, g.boss.p)); if (c < 15) { q.p.x += (q.p.x - g.boss.p.x) / c * (15 - c); q.p.z += (q.p.z - g.boss.p.z) / c * (15 - c) }
}
export const shoot = (g, from, to, v) => { g.bolts.push({p: {...from}, v: mul(unit(sub(to, from)), v), t: 0}); say(g, 'bolt', {p: {...from}}) }
const bossStep = (g, dt) => {
  const b = g.boss, h = g.hero, to = sub(h.p, b.p), want = Math.atan2(to.x, to.z), L = flat(to); b.at += dt; b.lit = Math.max(0, b.lit - dt * 4); const act = a => { b.act = a; b.at = 0; b.done = 0 }; let mouth = 0, y = 7.6, pitch = 0
  b.wake += clamp((g.phase === 'swarm' ? 0 : 1) - b.wake, -dt, dt * .5); b.legs += clamp((g.phase === 'final' || g.phase === 'finish' || g.phase === 'crash' && g.at > 2.4 ? 0 : 1) - b.legs, -dt * .8, dt)
  if (g.phase === 'swarm') y = 5.4; else if (g.phase === 'drain' || g.phase === 'bottom') { mouth = 1; y = 9; pitch = -.42; b.yaw += wrap(want - b.yaw) * ease(dt, .5) }
  else if (g.phase === 'boss') { const n = 3 - b.tanks.filter(v => v > 0).length
    if (b.act === 'sleep' || b.act === 'walk') { b.act = 'walk'; b.yaw += wrap(want - b.yaw) * ease(dt, 1); const v = L > 16 ? 5 : 0; b.p.x += Math.sin(b.yaw) * v * dt; b.p.z += Math.cos(b.yaw) * v * dt; b.wait -= dt; if (b.wait < 0 && h.st !== 'down') { act(L < 17 && b.last !== 'stomp' ? 'stomp' : 'spit'); b.last = b.act; b.mark = {x: h.p.x, z: h.p.z}; b.leg = [0, 1, 2, 3, 4, 5].sort((p, q) => len(sub(b.feet[p].p, h.p)) - len(sub(b.feet[q].p, h.p)))[0]; say(g, b.act === 'stomp' ? 'raise' : 'gape', {p: coreAt(g)}) } }
    else if (b.act === 'stomp') { y = 8.4; if (b.at < 1) { b.mark.x += (h.p.x - b.mark.x) * dt * 1.5; b.mark.z += (h.p.z - b.mark.z) * dt * 1.5 } if (b.at < 1.25) g.marks.push({x: b.mark.x, z: b.mark.z, r: 4.6, k: b.at / 1.25}); else if (!b.done) { b.done = 1; const p = V(b.mark.x, 0, b.mark.z); b.feet[b.leg].p = {...p}; say(g, 'stomp', {p, big: 1}); if (flat(sub(h.p, p)) < 4.6 && h.p.y < 5) pain(g, 13, p, 16); g.rings.push({p, r: 3, max: 26, v: 19, dmg: 7}) } if (b.at > 2.3) { act('walk'); b.wait = 1.8 - n * .4 } }
    else if (b.act === 'spit') { mouth = 1; b.yaw += wrap(want - b.yaw) * ease(dt, 2); const k = Math.floor((b.at - .9) / .32); if (k >= b.done && b.done < 4 + n) { b.done++; const a = coreAt(g); shoot(g, a, add(chest(h), V((g.rnd() - .5) * 5, g.rnd() * 2, (g.rnd() - .5) * 5)), 24) } if (b.at > 3.2 + n * .3) { act('walk'); b.wait = 1.6 - n * .3 } }
    else if (b.act === 'reel') { y = 4.6; pitch = .2 + Math.sin(b.at * 11) * .05 * Math.exp(-b.at); mouth = .5; if (b.at > 2.6) { act('walk'); b.wait = .9 } } }
  else if (g.phase === 'crash') { y = mix(5, 12, smooth(2.4, 5, g.at)); pitch = .2; mouth = .4 }
  else if (g.phase === 'final') { y = 0; const f = V(Math.sin(b.yaw) * Math.cos(b.pitch), -Math.sin(b.pitch), Math.cos(b.yaw) * Math.cos(b.pitch)); let v = 9, tx = null; pitch = null
    if (b.act === 'reel' || b.act === 'walk' || b.act === 'sleep') { act('roam'); b.wait = 1.6; b.p.y += b.y; b.y = 0 }
    if (b.act === 'roam') { const a = g.t * .32; tx = V(Math.sin(a) * 17, 21 + Math.sin(g.t * .5) * 6, Math.cos(a) * 17); v = 12; b.wait -= dt; if (b.wait < 0 && h.st !== 'down') { act('line'); say(g, 'gape', {p: coreAt(g), big: 1}) } }
    else if (b.act === 'line') { mouth = 1; tx = h.p; v = 1.5; if (b.at > 1.5) { act('charge'); b.hit = 0; say(g, 'charge', {p: coreAt(g)}) } }
    else if (b.act === 'charge') { mouth = 1; v = 34; if (b.at < .35) tx = h.p; if (!b.hit && len(sub(chest(h), coreAt(g))) < 5.2) { b.hit = 1; pain(g, 12, b.p, 20) } if (b.at > 1.5) act('spent') }
    else if (b.act === 'spent') { mouth = .8; v = 2 * Math.exp(-b.at); if (b.at > 4) { act('roam'); b.wait = 1.8; if (g.foes.length < 3) for (let k = 0; k < 3; k++) spawn(g, 'shark', add(coreAt(g), V((k - 1) * 3, 0, 0)), {act: 'fly', v: V((k - 1) * 9, 4, 0)}); bombs(g, 1, coreAt(g), 5); say(g, 'spew', {p: coreAt(g)}) } }
    if (tx) { const d = sub(tx, b.p), F = flat(d); b.turn = wrap(Math.atan2(d.x, d.z) - b.yaw); b.yaw += b.turn * ease(dt, b.act === 'roam' ? 1.1 : 2.6); b.pitch += (clamp(-Math.atan2(d.y, F), -.8, .8) - b.pitch) * ease(dt, 1.8) } b.speed = (b.speed || 0) + (v - (b.speed || 0)) * ease(dt, 3); b.p = add(b.p, f, b.speed * dt); b.p.y = clamp(b.p.y, 9, DEEP - 9); const r = flat(b.p); const R = b.p.y > 34 ? 44 : 21; if (r > R) { const k = Math.max(R / r, 1 - dt * 3); b.p.x *= k; b.p.z *= k } }
  else if (g.phase === 'finish') { mouth = 1; pitch = null; b.p.y -= dt * 1.5 * smooth(1, 3, g.at) }
  b.mouth += (mouth - b.mouth) * ease(dt, 4); if (g.phase !== 'final' && g.phase !== 'finish') { b.y += (y - b.y) * ease(dt, 2.6); b.pitch += (pitch - b.pitch) * ease(dt, 2.2); const r = flat(b.p); if (r > 14) { b.p.x *= 14 / r; b.p.z *= 14 / r } }
  // six feet: one lifts only while its neighbors stand
  b.feet.forEach((f, i) => { const R = rest(b, i); if (f.t < 1) { f.t = Math.min(1, f.t + dt * 2.6); f.p = lerp(f.from, f.to, smooth(0, 1, f.t)); f.p.y = Math.sin(f.t * Math.PI) * 2.6; if (f.t === 1) say(g, 'foot', {p: {...f.p}}) } else if (b.legs > .9 && !(b.act === 'stomp' && b.leg === i) && len(sub(f.p, R)) > 3.2 && b.feet[(i + 1) % 6].t === 1 && b.feet[(i + 5) % 6].t === 1) { f.from = {...f.p}; f.to = add(R, V(Math.sin(b.yaw), 0, Math.cos(b.yaw)), 1); f.t = 0 } })
}
const foxStep = (g, dt) => { const f = g.fox, h = g.hero; f.wait = Math.max(0, f.wait - dt); let x, z, y, v = 15
  const dry = levelAt(g, {x: f.x, z: f.z}) < 1
  if (h.st === 'down') { x = h.p.x; z = h.p.z; y = h.p.y; v = 60 } else if (f.prey) { const o = targets(g).find(o => same(o, f.prey)); if (!o) f.prey = null; else { x = o.p.x; z = o.p.z; y = o.p.y - 1; v = 44; if (len(sub(o.p, V(f.x, f.y + 1, f.z))) < 4) { f.prey = null; say(g, 'rammed', {p: {...o.p}}); for (const q of targets(g)) if (len(sub(q.p, o.p)) < 9) strike(g, q, q.q ? 45 : 50, unit(sub(q.p, V(f.x, f.y, f.z))), {big: 1, up: 12}) } } }
  if (x === undefined) { f.a += dt * .4; const r = g.phase === 'finish' || g.phase === 'won' ? 14 : 30; x = h.p.x * .4 + Math.sin(f.a) * r; z = h.p.z * .4 + Math.cos(f.a) * r; if (g.lead) { x = g.lead.x; z = g.lead.z; v = 40 } y = dry ? 0 : g.sky ? DEEP + .4 + Math.sin(g.t * 2) * .3 : Math.min(levelAt(g, h.p) - 3, Math.max(3, h.p.y + 3)) }
  const a = Math.atan2(x - f.x, z - f.z); f.turn = wrap(a - f.yaw); f.yaw += f.turn * ease(dt, v > 30 ? 8 : 2.4); f.v += (Math.min(v, Math.hypot(x - f.x, z - f.z) * 5) - f.v) * ease(dt, 4); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt; f.y += (y - f.y) * ease(dt, f.prey || h.st === 'down' ? 5 : 1.6); const p = V(f.x, f.y, f.z); if (!f.prey) solid(p, 2); f.x = p.x; f.z = p.z; f.dry = dry && f.y < 2 }
export const callFox = g => { const f = g.fox, L = targets(g); if (f.wait || !L.length || g.hero.st === 'down') return false; const n = o => L.filter(q => len(sub(q.p, o.p)) < 9).length; f.prey = L.sort((a, b) => (b.kind === 'walker') - (a.kind === 'walker') || n(b) - n(a))[0]; f.wait = 16; say(g, 'fox'); return true }

// ---------- the order of the battle ----------
export const go = (g, phase) => { g.phase = phase; g.at = 0; say(g, 'phase', {phase}) }
const around = (g, r, y) => { const a = Math.atan2(g.hero.p.x, g.hero.p.z) + 3.14 + (g.rnd() - .5) * 2.6; return V(g.hero.p.x * .5 + Math.sin(a) * r, y, g.hero.p.z * .5 + Math.cos(a) * r) }
const director = (g, dt) => {
  const s = g.sea, h = g.hero; g.drip = Math.max(0, g.drip - dt * .06); g.pull = 0
  if (g.phase === 'swarm') { if (g.foes.length < 2 && (g.rest -= dt) < 0) { const w = WAVES[g.wave]; if (!w) { if (!g.foes.length) { go(g, 'free'); g.rest = 2.5 } } else { const c = around(g, 30, clamp(h.p.y + 4, 12, 34)); for (let i = 0; i < w[0] + g.tier; i++) spawn(g, 'shark', add(c, V((g.rnd() - .5) * 12, (g.rnd() - .5) * 8, (g.rnd() - .5) * 12))); for (let i = 0; i < w[1]; i++) spawn(g, 'eel', add(c, V(0, 5, 0)), {far: 14}); if (g.wave) bombs(g, 1 + g.wave, c); g.wave++; g.rest = .8; say(g, 'wave', {n: g.wave}) } } }
  else if (g.phase === 'free') { // break the chains, and it swims
    if (g.whale.act === 'held') { if (g.foes.length < 2 && !g.sentry && (g.rest -= dt) < 0) { g.sentry = 1; const c = V(PEN.x, PEN.y + 5, PEN.z - 16); for (let i = 0; i < 4 + g.tier; i++) spawn(g, 'shark', add(c, V((g.rnd() - .5) * 16, (g.rnd() - .5) * 8, (g.rnd() - .5) * 8))); bombs(g, 2, c, 8) } } else if (g.at - g.freeAt > 5) go(g, 'drain') }
  else if (g.phase === 'drain') { // the machine wakes, opens its mouth, and the sea goes down it from the middle out
    g.pull = smooth(.6, 2, g.at) * (g.at < 7 ? 1 : 0); if (g.at > 1.4 && s.a > 0) { s.a = -1; s.front = 0; s.to = WALL; say(g, 'drain') } if (g.at > 1.4) { s.front = WALL * smooth(1.4, 6.6, g.at) ** 1.25; g.drip = 1 } if (g.at > 7.6) { g.wave = 0; g.rest = .3; go(g, 'bottom') } }
  else if (g.phase === 'bottom') { if (g.foes.length < 2 && (g.rest -= dt) < 0) { const w = GUARDS[g.wave]; if (!w) { if (!g.foes.length) { go(g, 'boss'); g.boss.act = 'walk'; g.boss.wait = 2.2; say(g, 'roar', {p: coreAt(g)}) } } else { for (let i = 0; i < w[0]; i++) { const p = around(g, 20 + i * 6, 34); solid(p, 3); spawn(g, 'walker', p, {act: 'drop', v: V(0, -8 - i * 6, 0)}) } for (let i = 0; i < w[1] + g.tier; i++) spawn(g, 'shark', around(g, 24, 1)); bombs(g, 1 + g.wave, around(g, 20, 4), 4); g.wave++; g.rest = .8; say(g, 'wave', {n: 3 + g.wave}) } } }
  else if (g.phase === 'boss') s.front += (s.to - s.front) * ease(dt, 1.3)
  else if (g.phase === 'crash') { const from = 54; if (g.at > 1.2) s.front = from * (1 - smooth(1.2, 4.2, g.at) ** 1.3); if (g.at > 1.2 && g.at < 5 && h.wet) h.v.y += 26 * dt; if (g.at > 4.25 && s.a < 0) { s.a = s.b; s.front = 0; say(g, 'full') } if (g.at > 5.2) go(g, 'final') }
}
// the whale: held, free, waiting out in the wall of water, and back again when you need it
const whaleStep = (g, dt) => { const w = g.whale, h = g.hero, b = g.boss; if (g.mission) return; w.at += dt; w.tug = Math.max(0, (w.tug || 0) - dt * 2); let to = null, v = 9, r = 2
  if (w.act === 'held') { w.p = add(PEN, V(Math.sin(g.t * .7) * .7, Math.sin(g.t * 1.1) * .8 + w.tug * Math.sin(g.t * 22) * .3, Math.cos(g.t * .6) * .6)); w.yaw = 1.2 + Math.sin(g.t * .5) * .16 + w.tug * Math.sin(g.t * 17) * .05; w.pitch = Math.sin(g.t * .9) * .12; return }
  if (g.phase === 'finish' || g.phase === 'won') { const k = (w.leap += dt) - 3.4, f = h.dirF || V(0, 0, 1), q = Math.atan2(f.x, f.z) + 3.89, d = V(-Math.sin(q), 0, -Math.cos(q)), s = V(-d.z, 0, d.x), u = k < 0 ? 0 : (k % 5.6) / 3; const c = add(add(V(h.p.x, 0, h.p.z), d, k > 5.6 ? 44 : 34), s, 11 + mix(-15, 15, clamp(u))), y = DEEP - 11 + 23 * Math.sin(Math.PI * clamp(u)), was = w.p.y; w.p = V(c.x, y, c.z); w.yaw = Math.atan2(s.x, s.z); w.pitch = -Math.atan2(23 * Math.PI * Math.cos(Math.PI * clamp(u)), 30); w.v = mul(s, 10); if (k > 0 && (was < DEEP) !== (y < DEEP)) say(g, 'breach', {p: V(c.x, DEEP, c.z)}); return }
  if (g.phase === 'free') { w.a += dt * .8; to = add(h.p, V(Math.sin(w.a) * 13, 3, Math.cos(w.a) * 13)); to.y = clamp(to.y, 9, DEEP - 6); v = 14 }
  else if (g.phase === 'final') { w.a += dt * .3; to = V(Math.sin(w.a) * 34, 27, Math.cos(w.a) * 34); v = 13; const k = b.core / HP.core
    if (w.act !== 'ram' && w.rams < 2 && k < [.72, .38][w.rams] && b.act !== 'charge' && h.st !== 'down') { w.act = 'ram'; w.at = 0; w.rams++; say(g, 'whalecome', {p: {...w.p}}) }
    if (w.act === 'ram') { to = coreAt(g); v = 38; r = 5; if (len(sub(onWhale(w, 0, 0, 7), to)) < 7 || w.at > 5) { w.act = 'free'; b.core = Math.max(70, b.core - 80); b.act = 'spent'; b.at = -1.2; b.lit = 1; for (const q of [...g.foes]) if (len(sub(q.p, to)) < 14) pop(g, q); say(g, 'whaleram', {p: to}) } } }
  else { w.a += dt * .16; const R = Math.max(40, g.sea.front + (g.phase === 'crash' ? -8 : 13)); to = V(Math.sin(w.a) * R, 18, Math.cos(w.a) * R); v = g.phase === 'drain' || g.phase === 'crash' ? 42 : 13 }
  const d = sub(to, w.p), L = len(d); w.v = lerp(w.v, mul(unit(d), Math.min(v, L * 1.6)), ease(dt, r)); w.p = add(w.p, w.v, dt); if (flat(w.v) > .6) { w.yaw += wrap(Math.atan2(w.v.x, w.v.z) - w.yaw) * ease(dt, 3); w.pitch += (clamp(-Math.atan2(w.v.y, flat(w.v)), -.7, .7) - w.pitch) * ease(dt, 3) } }
const beast = q => q.kind === 'walker' ? walkerStep : q.kind === 'bomb' ? bombStep : sharkStep
const finishStep = (g, dt) => { const h = g.hero, b = g.boss, k = g.at; h.at = k; h.wet = h.p.y < DEEP; h.hover = true; const was = h.p.y; if (!h.path) { const c = coreAt(g), f = unit(sub(c, b.p)); h.path = [h.from, add(c, f, 7), {...b.p}, add(b.p, f, -16), V(b.p.x - f.x * 22, DEEP + 2, b.p.z - f.z * 22), V(b.p.x - f.x * 24, DEEP + 17, b.p.z - f.z * 24)]; h.dirF = f }
  const T = [0, .9, 1.25, 1.6, 2.5, 3.5], P = h.path; if (k < 3.5) { let i = 0; while (i < 4 && k > T[i + 1]) i++; const u = (k - T[i]) / (T[i + 1] - T[i]), q = i === 4 ? 1 - (1 - u) ** 2 : u, p = lerp(P[i], P[i + 1], q); h.v = mul(sub(p, h.p), 1 / dt); if (len(h.v) > 90) h.v = mul(unit(h.v), 90); h.p = p; if (len(h.v) > 2) h.yaw = Math.atan2(h.v.x, h.v.z); h.jet = 1; h.fly = true } else { h.jet = Math.max(0, h.jet - dt * 4); h.fly = false; h.v = V(); h.st = 'move'; h.p.y += Math.sin(k * 1.4) * dt * .5 }
  if (was < DEEP && h.p.y >= DEEP) say(g, 'burst', {p: {...h.p}, v: 60}); if (k > 1.25 && !g.split) { g.split = 1; say(g, 'split', {p: {...b.p}}) } if (k > 2.7 && !g.blown) { g.blown = 1; say(g, 'blow', {p: {...b.p}}) } if (k > 7.5) go(g, 'won') }
export const step = (g, dt, i = {}) => {
  g.t += dt; g.at += dt; g.marks = []; const h = g.hero; if (g.scene) { g.mission.scene(g, dt); foxStep(g, dt); for (const q of [...g.foes]) beast(q)(g, dt, q); return } if (g.phase === 'won') { h.hover = true; h.jet = 0; foxStep(g, dt); whaleStep(g, dt); return } if (g.phase === 'finish') { finishStep(g, dt); if (g.phase === 'finish') bossStep(g, dt); foxStep(g, dt); whaleStep(g, dt); return }
  g.clock += dt; if (h.auto > 0) { h.auto -= dt; const o = targets(g).length || g.way; if (o && !h.want && !h.chase && (h.st === 'move' || h.st === 'strike')) i = {...i, light: 1} } if (g.one && h.auto > 0 && !h.wait && !h.flow && !i.dodge && threat(g)) i = {...i, dodge: 1, light: 0}; if (i.fox) callFox(g); g.mission ? g.mission.direct(g, dt) : director(g, dt); if (g.scene) return; if (g.ride) g.mission.ride(g, dt, i); else heroStep(g, dt, i); hoopStep(g, dt); whirlStep(g, dt); chainStep(g, dt); if (g.scene) return; callStep(g, dt); const d = dt * (h.flow > 0 ? .3 : 1); g.mission ? g.mission.boss(g, d) : bossStep(g, d); foxStep(g, dt); whaleStep(g, dt)
  for (const q of [...g.foes]) if (g.foes.includes(q)) beast(q)(g, d, q)
  for (const r of g.rings) { const was = r.r; r.r += r.v * d; const L = flat(sub(h.p, r.p)); if (!r.hit && r.dmg && L < r.r + .5 && L > was - .5 && h.p.y < 1.1 && h.ground) { r.hit = 1; pain(g, r.dmg, r.p, 10) } } g.rings = g.rings.filter(r => r.r < r.max)
  for (const b of g.bolts) { b.t += d; b.p = add(b.p, b.v, d); if (b.mine) { const o = targets(g).find(o => len(sub(o.p, b.p)) < o.r + 1.4); if (o) { b.t = 9; strike(g, o, 22, unit(b.v), {big: 1}) } } else if (len(sub(b.p, chest(h))) < 1.4) { const r = pain(g, 7, sub(b.p, b.v), 7); if (r !== 'dodged') { b.t = 9; say(g, 'splash', {p: b.p}) } } if (b.p.y < 0) { b.t = 9; say(g, 'splash', {p: b.p}) } } g.bolts = g.bolts.filter(b => b.t < 3)
  for (const w of g.tides) { w.t += dt; w.p = add(w.p, w.d, 52 * dt); for (const o of targets(g)) { const id = o.kind + (o.i ?? '') + '/' + (o.q?.id ?? ''); if (!w.hit.includes(id) && len(sub(o.p, w.p)) < o.r + 3.6) { w.hit.push(id); strike(g, o, w.dmg || 26, w.d, {big: 1, up: 9}) } if (g.phase === 'finish') return } } g.tides = g.tides.filter(w => w.t < 1.1)
}
// how far along the battle is, for the bar on top
export const goal = g => { if (g.mission) return g.mission.goal(g); const n = g.foes.length; switch (g.phase) { case 'swarm': return {pic: 'shark', word: 'Break the swarm', k: 1 - (g.wave + (n ? -clamp(n / 10) : 0)) / 3}; case 'free': return g.whale.act === 'held' ? {pic: 'whale', word: 'Break its chains', k: g.whale.chains.reduce((a, b) => a + b, 0) / HP.chain / 3} : {pic: 'whale', word: 'It is free!', k: null}; case 'drain': return {pic: 'drain', word: 'It is drinking the sea', k: null}; case 'bottom': return {pic: 'drill', word: 'Cut down the drills', k: 1 - clamp((g.wave - clamp(n / 7)) / 2)}; case 'boss': return {pic: 'tank', word: 'Break its three tanks', k: g.boss.tanks.reduce((a, b) => a + b, 0) / HP.tank / 3}; case 'crash': return {pic: 'wave', word: 'Here comes the sea', k: null}; case 'final': return {pic: 'core', word: 'Strike it in the mouth', k: clamp(g.boss.core / HP.core)}; default: return null } }
