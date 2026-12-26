// The game, with no pictures in it: one robot, five places, one stolen sea.
// Everything a picture needs (where a knee is, how far a swing has got) is worked out here, so what you see is what can hit you.
import {setIdeas, ideasStep, SCENE, markFor, hitMarks, tip, giantStep, board, canClash, clash, startFall, startRise, startSurf, surge, flood, friend} from './ideas.mjs'
export const V = (x = 0, y = 0, z = 0) => ({x, y, z})
export const add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k)
export const sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z)
export const mul = (a, k) => V(a.x * k, a.y * k, a.z * k)
export const len = a => Math.hypot(a.x, a.y, a.z)
export const flat = a => Math.hypot(a.x, a.z)
export const unit = a => mul(a, 1 / (len(a) || 1))
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
export const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
export const lerp = (a, b, k) => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, k) => a + (b - a) * k
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

export const EDGE = 58, HARD = 1.6
// Every strike: how long it lasts, when it lands, when the next may follow, how hard it hits.
// arc = [tilt of the cut, where it starts, where it ends, whole body turns], in degrees. The picture swings the same arc.
export const MOVES = {
  l1: {long: .5, hit: [.15], next: .27, dmg: 8, arc: [-22, -140, 125, 0], then: 'l2'},
  l2: {long: .5, hit: [.14], next: .27, dmg: 8, arc: [18, 140, -130, 0], then: 'l3'},
  l3: {long: .62, hit: [.16, .32], next: .4, dmg: 7, arc: [-6, -120, 130, 1], then: 'l4'},
  l4: {long: .82, hit: [.32], next: .6, dmg: 21, arc: [-84, -165, 75, 0], then: 'l1', big: 1},
  rise: {long: .66, hit: [.17], next: .36, dmg: 13, arc: [80, -110, 150, 0], then: 'a1', big: 1, up: 15},
  a1: {long: .46, hit: [.13], next: .24, dmg: 8, arc: [-38, -145, 130, 0], then: 'a2', air: 1},
  a2: {long: .46, hit: [.13], next: .24, dmg: 8, arc: [34, 145, -135, 0], then: 'a3', air: 1},
  a3: {long: .74, hit: [.14, .28, .42], next: .5, dmg: 7, arc: [-88, -150, 90, 2], then: 'a1', air: 1, big: 1},
  plunge: {long: 9, hit: [], next: 9, dmg: 24, arc: [-90, 60, 60, 0], air: 1, big: 1},
  stab: {long: .3, hit: [.1], next: .2, dmg: 9, arc: [-86, -120, 40, 0], then: 'stab', air: 1},
  tide: {long: .86, hit: [.34], next: .7, dmg: 0, arc: [-12, -165, 140, 1], then: 'l1', big: 1}
}
export const TITAN = {seal: 145, core: 1500, stand: 11.2, low: 4.1, upper: 8.2, lower: 12.4, rest: 9.6, down: 10}
// what you can pick between missions
export const UPS = {
  edge: ['Overcharged blade', 'Every cut does 25% more damage.'], plate: ['Heavy plating', '40 more armor.'], tank: ['Deep tank', 'Start with more charge and gain it faster.'], burn: ['Long burn', 'Fly much longer before you run out.'],
  rockets: ['Shoulder rockets', 'Every wave also fires four homing rockets.'], wind: ['Second wind', 'Once a mission, get back up on the spot.'], step: ['Afterimage', 'A perfect dodge slows the world for longer and fills your charge.']
}
export const MISSIONS = [
  {name: 'Dry Landing', goal: 'Clear the raiders off the first well', brief: 'Tideworks left raiders on this well. But listen. The water is still down there, right under your feet. Strike a vent and see.', waves: [['leech', 'leech'], ['leech', 'leech', 'leech', 'gunner'], ['gunner', 'gunner', 'leech', 'leech', 'leech'], ['giant', 'leech', 'leech'], ['gunner', 'gunner', 'leech', 'leech', 'leech', 'leech'], ['giant', 'giant', 'leech']]},
  {name: 'The Cloud Road', goal: 'Bring down the flagship', brief: 'See the big one up there? Nothing we have can scratch it. So cut the tanks off a small ship, grab the wheel, and drive it right into the big one.', flag: 3, haul: [1.5, 17, 33], extra: [[5, 'leech', 'leech'], [14, 'gunner'], [23, 'gunner', 'leech', 'leech'], [34, 'leech', 'leech', 'gunner']]},
  {name: 'The Deep Well', goal: 'Protect the well while ICUFox opens it', brief: 'I need a minute with the pump, and they are going to drop in on us. Those big crystals over your head? Ring one and it comes down on them.', hold: 72, every: 8},
  {name: 'Drought', goal: 'Face the robot they built to stop you', brief: 'I see you, and I see something that moves like you. They call it Drought. When your swords lock, push!', ace: 1},
  {name: 'The Great Siphon', goal: 'Bring down the machine that drank the sea', brief: 'That is the last of the sea, and that machine is drinking it. When it tries to drink you, throw your Wave right down the hose!', titan: 1}
]
// where each mission happens: how wide, how high, whether there is a floor, and what you can stand on
export const PLACE = [
  {edge: 58, top: 26, pads: [{x: 21, z: -13, r: 4.6, y: 5.5}, {x: -24, z: 4, r: 5.2, y: 8}, {x: 5, z: -30, r: 4.2, y: 11}]},
  {edge: 62, top: 46, low: 4, sky: 1, pads: []},
  {edge: 38, top: 19, pads: [{x: 19, z: 9, r: 4.4, y: 6}, {x: -20, z: 8, r: 4.8, y: 8.5}, {x: 1, z: -23, r: 5, y: 7}]},
  {edge: 26, top: 24, pads: []},
  {edge: 58, top: 26, pads: []},
  {edge: 51, top: 12, pads: []} // the town: no mission here
]
// places to stand that are only there when you explore: islands in the sky, and decks
export const WIDE = [58, 122, 38, 26, 72, 51] // how far you can go when you explore
export const MORE = [[{x: -38, z: -22, r: 3.6, y: 18.4}], [{x: 22, z: -20, r: 7, y: 24.5}, {x: -30, z: 8, r: 8, y: 34.5}, {x: 6, z: 34, r: 6.5, y: 11.5}, {x: -8, z: -34, r: 9, y: 18}, {x: 40, z: 16, r: 6, y: 20}], [], [{x: -14, z: 6, r: 3.2, y: 11.5}, {x: 4, z: -16, r: 3, y: 18.5}], [{x: 26, z: 6, r: 4.4, y: 10.5}, {x: 0, z: -34, r: 5, y: 17.5}], []]
const LANE = [[-14, 15], [12, 27], [-4, 19], [18, 32]]
export const podAt = (q, k) => V(q.p.x + (k - 1) * 5.4 * q.dir, q.p.y - 2.9, q.p.z)
export const floorAt = (g, p) => { let y = 0; for (const o of g.pads) if (p.y >= o.y - 1.2 && Math.hypot(p.x - o.x, p.z - o.z) < o.r) y = Math.max(y, o.y); return y }
const wall = (g, p, r = .6) => { for (const o of g.pads) if (p.y < o.y - 1.2) { const x = p.x - o.x, z = p.z - o.z, m = Math.hypot(x, z) || .01, R = o.r + r; if (m < R) { p.x = o.x + x / m * R; p.z = o.z + z / m * R } } }
const FOE = {leech: {hp: 40, r: 1.1}, gunner: {hp: 62, r: 1.25}, hauler: {hp: 450, r: 2.1}, ace: {hp: 2500, r: 1.15}, giant: {hp: 560, r: 2.5}}
const HIP = [[2.5, 2.3], [-2.5, 2.3], [2.5, -2.3], [-2.5, -2.3]], NEXT = [[1, 2], [0, 3], [0, 3], [1, 2]]
const ATTACK = {stomp: 2.1, sweep: 2.3, drink: 4, bolts: 2.6, burst: 2.2, roar: 2.4, shake: 1.5}

// ---------- the titan's body ----------
export const turn = (t, p) => { // from the titan's own space to the world
  const cr = Math.cos(t.roll), sr = Math.sin(t.roll), cp = Math.cos(t.pitch), sp = Math.sin(t.pitch), cy = Math.cos(t.yaw), sy = Math.sin(t.yaw)
  const x = p.x * cr - p.y * sr, y = p.x * sr + p.y * cr, z = p.z, y2 = y * cp - z * sp, z2 = y * sp + z * cp
  return V(t.p.x + x * cy + z2 * sy, t.p.y + y2, t.p.z - x * sy + z2 * cy)
}
export const legAt = (g, i) => { // two bones from hip to foot, knee thrown up and out
  const t = g.titan, foot = t.feet[i].p, hip = turn(t, V(HIP[i][0], -.6, HIP[i][1])), d = sub(foot, hip), L = clamp(len(d), 4.5, TITAN.upper + TITAN.lower - .05), n = unit(d)
  const c = (TITAN.upper ** 2 + L * L - TITAN.lower ** 2) / (2 * TITAN.upper * L), s = Math.sqrt(Math.max(0, 1 - c * c)), out = unit(V(d.x, 0, d.z)), up = V(out.x * .55, 1, out.z * .55), side = unit(add(up, n, -dot(up, n)))
  const knee = add(add(hip, n, c * TITAN.upper), side, s * TITAN.upper); return {hip, knee, foot, seal: lerp(foot, knee, .4)}
}
export const coreAt = g => turn(g.titan, V(0, -.35, 3.5))
export const hoseAt = (g, k) => { const r = turn(g.titan, V(0, -2.1, 2.6)), e = g.titan.tip, d = sub(e, r), m = add(lerp(r, e, .42), V(0, 1, 0), 2.2 + len(d) * .16); return lerp(lerp(r, m, k), lerp(m, e, k), k) }
// what can be cut right now
export const targets = g => {
  const t = g.titan, out = []; if (g.phase !== 'fight') return out
  if (!t.gone) t.seals.forEach((hp, i) => hp > 0 && !t.open && out.push({kind: 'seal', i, r: 1.5, p: legAt(g, i).seal})); if (t.open && !t.gone) out.push({kind: 'core', r: 2.4, p: coreAt(g)})
  if (t.act === 'drink' && t.at > .5) out.push({kind: 'hose', r: 1.5, p: t.tip}); for (const q of g.leeches) if (q.act === 'fall') continue; else if (q.kind === 'hauler') { if (q.act !== 'sink' && q.act !== 'ride') q.pods.forEach((hp, i) => hp > 0 && out.push({kind: 'hauler', i, q, r: FOE.hauler.r, p: podAt(q, i)})) } else out.push({kind: q.kind, q, r: FOE[q.kind].r, p: q.kind === 'ace' ? add(q.p, V(0, 1.2, 0)) : q.p}); return out
}
export const newFight = (seed = 1, mission = 4, up = {}, plan = null) => {
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
  const g = {t: 0, clock: 0, phase: 'fight', rnd, events: [], rings: [], bolts: [], tides: [], leeches: [], stage: 1, best: 0, mission, up, plan: plan || MISSIONS[mission] || {explore: 1, parked: 1}, max: up.plate ? 140 : 100, fuel: up.burn ? 4.4 : 2.4, sky: !!PLACE[mission].sky, edge: PLACE[mission].edge, top: PLACE[mission].top, low: PLACE[mission].low || 0, pads: PLACE[mission].pads, wave: 0, rest: 1.2, wells: null, lostHaul: 0, sent: 0, popped: 0, rockets: [], nid: 0, wind: !!up.wind,
    hero: {p: V(0, 0, 27), v: V(), yaw: Math.PI, hp: up.plate ? 140 : 100, water: up.tank ? 75 : 30, st: 'move', at: 0, move: null, hits: 0, ground: true, air: 1.8, safe: 2, hurt: 0, flow: 0, guard: 0, chain: 0, chainT: 0, want: null, target: null, line: null, taken: 0},
    titan: {p: V(0, TITAN.stand, 0), yaw: 0, pitch: 0, roll: 0, act: 'walk', at: 0, wait: 2.4, last: '', seals: [1, 1, 1, 1].map(() => TITAN.seal), core: TITAN.core, open: 0, feet: [], tip: V(0, 5, 9), leg: 0, hit: 0, hurt: V(), v: V()},
    fox: {x: 26, y: 0, z: 26, yaw: 0, v: 0, a: .8, wait: 0, ram: null}}
  g.titan.feet = HIP.map((h, i) => ({p: footRest(g.titan, i), from: null, to: null, t: 1})); if (!g.plan.titan) { g.titan.gone = 1; g.titan.p.y = -400; for (const f of g.titan.feet) f.p.y = -400; g.titan.tip.y = -400 }
  g.hasWell = !g.plan.titan && !g.plan.ace && !g.sky && (mission === 0 || mission === 2); setIdeas(g); if (g.plan.ally) g.ally = friend(V(6, g.sky ? 20 : 0, 24))
  if (g.plan.hold) { g.well = {hp: 100, p: V(0, 0, 0), t: 0, hurt: 0}; g.hero.p.z = 12; Object.assign(g.fox, {x: 4.4, z: .5, yaw: -1.57}) } if (g.plan.ace) { spawn(g, 'ace', V(0, 0, -14)); g.hero.p.z = 12 } if (g.sky) { Object.assign(g.hero, {ground: false}); g.hero.p.y = 20; g.fox.y = 14 } return g
}
export const spawn = (g, kind, p) => { const a = g.rnd() * 6.283, r = Math.min(34, g.edge - 10) + g.rnd() * 7, cave = g.plan.hold; let perch = null; if (!p && kind === 'gunner' && !g.sky && g.pads.length && g.rnd() < .5) { perch = g.pads[g.mission ? g.rnd() * g.pads.length | 0 : 0]; if (g.leeches.some(q => q.perch === perch || q.perch && g.mission === 0)) perch = null; else p = V(perch.x, perch.y + 1.15, perch.z) }
  p ||= V(Math.sin(a) * r, g.sky ? g.hero.p.y + 3 + g.rnd() * 6 : cave ? 17 : kind === 'leech' ? 7 : 1.15, Math.cos(a) * r); const q = {kind, p, v: V(), yaw: Math.atan2(-p.x, -p.z), hp: FOE[kind].hp, full: FOE[kind].hp, act: kind === 'leech' ? 'circle' : 'walk', at: -g.rnd() * 1.4, reel: 0, id: g.nid++, side: g.rnd() < .5 ? -1 : 1, turn: 0, perch}; if (kind === 'gunner' && cave && !perch) { q.act = 'fly'; q.reel = .2 } if (kind === 'hauler') q.pods = [140, 140, 140]; if (kind === 'giant') { q.p.y = 3.4; q.at = 0; q.id = g.nid++ }; if (kind === 'ace') q.h = {p: q.p, v: q.v, yaw: 0, st: 'move', at: 0, move: null, ground: true, hurt: 0, fly: false}; g.leeches.push(q); return q }
const footRest = (t, i) => { const a = Math.atan2(HIP[i][0], HIP[i][1]) + t.yaw; return V(t.p.x + Math.sin(a) * TITAN.rest, 0, t.p.z + Math.cos(a) * TITAN.rest) }
export const say = (g, kind, more = {}) => g.events.push({kind, ...more})

// ---------- getting hit ----------
export const pain = (g, dmg, from, push = 12, parry = true) => { // returns what happened
  const h = g.hero; if (h.hp <= 0 || g.phase !== 'fight') return 'no'
  if (h.st === 'dodge' && h.at < .34) { if (!h.flow) { h.flow = g.up.step ? 2.8 : 1.5; h.water = Math.min(100, h.water + (g.up.step ? 40 : 12)); fill(g, .14); say(g, 'flow') } return 'dodged' }
  if (h.safe > 0) return 'safe'; const d = unit(V(h.p.x - from.x, 0, h.p.z - from.z))
  if (h.st === 'guard') { if (h.at < .24 && parry) { h.water = Math.min(100, h.water + 20); fill(g, .14); h.safe = .5; say(g, 'parry', {p: add(h.p, V(0, 1.3, 0))}); return 'parry' } dmg *= .25; push *= .5; say(g, 'block') }
  dmg *= (g.mission ? HARD : 1.3) * (g.easy ? .5 : 1)
  h.hp = Math.max(0, h.hp - dmg); h.taken += dmg; h.hurt = 1; h.safe = .8; h.chain = 0; h.line = null
  if (h.st !== 'guard') { h.st = 'hurt'; h.at = 0; h.move = null } h.v = V(d.x * push, h.st === 'guard' ? 0 : 6, d.z * push); if (h.st !== 'guard') h.ground = false; say(g, 'pain', {dmg}); if (h.hp <= 0) fallen(g); return 'hit'
}
const fallen = g => { const h = g.hero; if (g.wind) { g.wind = false; h.hp = g.max * .5; h.water = 100; h.safe = 2; say(g, 'wind'); return } g.falls++; Object.assign(h, {hp: g.max * .7, st: 'move', at: 0, move: null, line: null, safe: 3.2, water: Math.max(h.water, 60), v: V(0, g.sky ? 6 : 12, 0), ground: false}); g.bolts = []; g.rings = g.rings.filter(r => !r.dmg); say(g, 'lifted', {p: {...h.p}}) } // nobody loses here: ICUFox gets you back on your feet, and everything you did stays done
const fill = (g, k) => { if (!(g.hero.surge > 0)) { const was = g.power; g.power = Math.min(1, g.power + k); if (was < 1 && g.power >= 1) say(g, 'ready') } }
// ---------- hitting back ----------
const begin = (t, act) => { t.act = act; t.at = 0; t.done = 0 }
const stagger = (g, sec) => { const t = g.titan; if (t.open || t.act === 'roar') return; begin(t, 'reel'); t.reel = sec; say(g, 'reel') }
export const fall = g => { const t = g.titan; begin(t, 'down'); t.open = 1; g.bolts = []; if (g.hero.st === 'cling') { g.hero.st = 'move'; g.hero.line = null } say(g, 'down', {p: t.p}) }
export const strike = (g, o, dmg, dir, m = {}) => {
  const h = g.hero, t = g.titan; if (['sink', 'ride', 'fall'].includes(o.q?.act)) return; if (o.kind === 'ace' && !aceOpen(g, o, m)) return; if (g.up.edge) dmg *= 1.25; if (h.surge > 0) dmg *= 1.6; fill(g, .012); if (o.kind === 'giant') { if (o.q.act === 'tipped') dmg *= 1.7; else { dmg *= .3; say(g, 'tough', {p: {...o.p}}) } } t.hit = 1; h.chain++; h.chainT = 2.4; g.best = Math.max(g.best, h.chain); h.water = Math.min(100, h.water + (g.up.tank ? 5 : 3.2)); h.air = Math.min(g.fuel, h.air + .3); let end = false
  if (o.kind === 'seal') { t.seals[o.i] -= dmg; if (t.seals[o.i] <= 0) { t.seals[o.i] = 0; end = true; say(g, 'break', {p: o.p, i: o.i}); if (t.seals.filter(q => q <= 0).length % 2 === 0) fall(g); else stagger(g, 1.7) } }
  if (o.kind === 'core') { const floor = g.stage === 1 ? TITAN.core / 2 : 0; t.core = Math.max(floor, t.core - dmg); if (t.core <= floor) { end = true; if (g.stage === 1) rage(g); else finish(g) } }
  if (o.kind === 'hose') { t.choke = (t.choke || 0) + dmg; if (t.choke > 40) { t.choke = 0; end = true; h.water = Math.min(100, h.water + 25); stagger(g, 3); say(g, 'choke', {p: o.p}) } }
  if (o.q) { const q = o.q, k = q.kind; if (k === 'ace' && (q.act === 'open' || q.act === 'reel')) dmg *= 1.5; q.lit = 1; if (k === 'hauler') { const i = q.pods[o.i] > 0 ? o.i : q.pods.findIndex(v => v > 0); q.pods[i] = Math.max(0, q.pods[i] - dmg); q.hp = q.pods[0] + q.pods[1] + q.pods[2]; if (!q.pods[i]) { end = true; say(g, 'pod', {p: podAt(q, i), left: q.pods.filter(v => v > 0).length}) } } else q.hp -= dmg; if (k === 'leech' || k === 'gunner') { q.reel = .75; q.act = 'fly'; q.at = 0; q.v = add(mul(dir, m.up ? 3 : 6), V(0, m.up || (h.ground ? 2.4 : 5), 0)) } if (k === 'ace' && q.hp <= 0) { startFall(g, q); say(g, 'hit', {p: {...o.p}, what: k, dmg, dir, big: true}); return } if (k === 'ace' && g.stage === 1 && q.hp < q.full / 2) { g.stage = 2; end = true; aceAct(q, 'burst'); say(g, 'rage') } if (q.hp <= 0) { end = true; g.popped++; if (g.well) g.well.hp = Math.min(100, g.well.hp + 7); if (k === 'hauler' && g.flag?.hp > 0 && !g.scene) { board(g, q); return } if (k === 'hauler') { q.act = 'sink'; q.at = 0; q.v = V(q.dir * 2.6, 0, 0) } else g.leeches.splice(g.leeches.indexOf(q), 1); h.water = Math.min(100, h.water + 18); h.hp = Math.min(g.max, h.hp + (k === 'hauler' ? 20 : 6)); say(g, 'pop', {p: {...o.p}, what: k}) } }
  say(g, 'hit', {p: {...o.p}, what: o.kind, dmg, dir, big: !!m.big || end})
}
const rage = g => { const t = g.titan; g.stage = 2; g.ally ||= friend(V(t.p.x + 22, 16, t.p.z + 14)); say(g, 'joined'); t.open = 0; begin(t, 'roar'); t.seals = t.seals.map(() => TITAN.seal * .8); g.rings.push({p: V(t.p.x, 0, t.p.z), r: 2, max: 34, v: 26, dmg: 0, push: 24}); say(g, 'rage'); for (let i = 0; i < 3; i++) { const a = t.yaw + (i - 1) * 1.1; const q = spawn(g, 'leech', V(t.p.x + Math.sin(a) * 9, 7, t.p.z + Math.cos(a) * 9)); q.act = 'fly'; q.reel = 1.4; q.v.y = 4 } }
const finish = g => { g.phase = 'finish'; g.at = 0; begin(g.titan, 'dead'); g.bolts = []; g.rings = []; for (const q of g.leeches) say(g, 'pop', {p: q.p}); g.leeches = []; const h = g.hero; h.surge = 0; h.st = 'finish'; h.at = 0; h.move = null; h.line = null; h.from = {...h.p}; h.safe = 99; say(g, 'finish') }

const aim = (g, dir, far) => { // the best thing to go for: close, and where you are pointing
  const c = add(g.hero.p, V(0, 1.2, 0)); let best = null, top = -1 / 0
  for (const o of targets(g)) { const d = sub(o.p, c), L = len(d); if (L - o.r > far) continue; const s = dot(unit(V(d.x, 0, d.z)), dir) * 5 - L * .55 + (o === g.hero.target ? 1 : 0) + (o.kind === 'hose' ? 2 : 0); if (s > top) { top = s; best = o } } return best
}
const start = (g, name, dir) => {
  const h = g.hero, m = MOVES[name]; h.st = 'strike'; h.at = 0; h.move = name; h.hits = 0; h.want = null; h.go = null; let o = name === 'plunge' || name === 'tide' ? null : aim(g, dir, 12); if (name !== 'plunge' && name !== 'tide') o = markFor(g, dir, o) || o
  h.target = o; if (o) { const c = add(h.p, V(0, 1.2, 0)), d = sub(o.p, c), L = len(d), side = unit(d), gap = o.r + 1.5, to = add(o.p, side, -gap); h.yaw = Math.atan2(d.x, d.z); if (L > gap && o.kind !== 'x') { h.go = V(to.x, Math.max(0, to.y - 1.2), to.z); if (h.ground && !m.air && Math.abs(h.go.y - h.p.y) < 1.4) h.go.y = h.p.y } } else h.yaw = Math.atan2(dir.x, dir.z)
  if (h.go && Math.abs(h.go.y - h.p.y) > .8) h.ground = false; say(g, 'swing', {name})
}
const land = (g, y = 0) => { const h = g.hero; h.ground = true; h.p.y = y; h.v.y = 0; if (h.move === 'plunge') { say(g, 'slam', {p: {...h.p}}); const c = add(h.p, V(0, 1, 0)); for (const o of targets(g)) if (len(sub(o.p, c)) < 5.5 + o.r) strike(g, o, MOVES.plunge.dmg, unit(sub(o.p, c)), {big: 1, up: 13}); hitMarks(g, c, 4.5); h.st = 'land'; h.at = 0; h.move = null } else say(g, 'land') }

// ---------- you ----------
const heroStep = (g, dt, i) => {
  const h = g.hero, t = g.titan, w = Math.min(1, Math.hypot(i.x, i.z)), ask = w > .1 ? unit(V(i.x, 0, i.z)) : null, look = unit(V(i.lx ?? Math.sin(h.yaw), 0, i.lz ?? Math.cos(h.yaw))), dir = ask || look
  h.at += dt * (h.surge > 0 && h.st === 'strike' && h.move !== 'plunge' ? 1.35 : 1); h.safe = Math.max(0, h.safe - dt); if (i.surge && surge(g) && (g.scene || g.phase !== 'fight')) return; h.hurt = Math.max(0, h.hurt - dt * 2.5); h.flow = Math.max(0, h.flow - dt); h.wait = Math.max(0, (h.wait || 0) - dt); h.lineWait = Math.max(0, (h.lineWait || 0) - dt); if (h.chain && (h.chainT -= dt) <= 0) h.chain = 0
  if (i.light) h.want = {k: 'light', t: .32}; else if (i.heavy) h.want = {k: 'heavy', t: .32}; if (h.want && (h.want.t -= dt) <= 0) h.want = null
  const free = h.st === 'move' || h.st === 'guard' || (h.st === 'land' && h.at > .18), M = h.move && MOVES[h.move], cancel = M && h.move !== 'plunge' && h.at > M.hit[M.hit.length - 1]
  if (i.dodge && !h.wait && (free || cancel || h.st === 'cling' || h.st === 'line' || h.st === 'strike')) { h.st = 'dodge'; h.at = 0; h.move = null; h.line = null; h.wait = .55; const d = ask || mul(look, -1); h.dash = d; h.yaw = ask ? Math.atan2(d.x, d.z) : h.yaw; say(g, 'dodge') }
  if (i.jump && (free || cancel)) { if (g.sky) { h.v.y = Math.max(h.v.y, 13); h.st = 'move'; h.move = null; say(g, 'jump', {again: 1}) } else if (h.ground) { h.v.y = 13.5; h.ground = false; h.p.y += .02; h.st = 'move'; h.move = null; h.hop = 1; say(g, 'jump') } else if (h.hop) { h.hop = 0; h.v.y = 12; h.st = 'move'; h.move = null; say(g, 'jump', {again: 1}) } }
  if (i.tide && h.water >= 45 && (free || cancel)) { h.water -= 45; start(g, 'tide', look) }
  if (i.line && !h.lineWait && (free || cancel)) { const o = aim(g, look, 34); if (o) { h.st = 'line'; h.at = 0; h.move = null; h.line = o; h.ground = false; h.lineWait = 1.2; say(g, 'line', {p: o.p}) } }
  if (h.want && (free || (M && h.at > M.next) || h.st === 'dodge' && h.at > .2)) {
    const k = h.want.k, again = M && h.at > M.next ? M.then : null
    if (k === 'light') start(g, h.ground ? (again && !MOVES[again].air ? again : 'l1') : again && MOVES[again].air ? again : 'a1', dir); else if (h.ground || g.sky) { start(g, 'rise', dir) } else { start(g, 'plunge', dir); h.v = V(dir.x * 5, 7, dir.z * 5) }
  }
  if (h.st === 'cling' && h.want?.k === 'light' && (!h.move || h.at > .2)) { h.want = null; h.move = 'stab'; h.at = 0; h.hits = 0; say(g, 'swing', {name: 'stab'}) }
  const g0 = 31, fly = i.up && !h.ground && h.air > 0 && h.v.y < 9 && h.st === 'move'; h.fly = false

  if (h.st === 'move' || h.st === 'land') {
    if (h.st === 'land' && h.at > .34) h.st = 'move'
    const top = h.st === 'land' ? 2 : i.run ? 15 : 11, k = 1 - Math.exp(-dt * (h.ground ? 13 : 4.5)); h.v.x += (dir.x * (ask ? w : 0) * top - h.v.x) * k; h.v.z += (dir.z * (ask ? w : 0) * top - h.v.z) * k
    if (ask) h.yaw += wrap(Math.atan2(dir.x, dir.z) - h.yaw) * (1 - Math.exp(-dt * 14))
    if (g.sky) { // open air: no falling, and flying at something also takes you to its height
      let vy = ((i.up ? 1 : 0) - (i.down ? 1 : 0)) * 17; if (!vy && ask) { const o = aim(g, dir, 70); if (o) { const d = sub(o.p, h.p), L = flat(d); if (dot(unit(V(d.x, 0, d.z)), dir) > .4) vy = clamp((d.y - 1.2) * 21 / Math.max(L, 5), -17, 17) } }
      const u = 1 - Math.exp(-dt * 5); h.v.x += (dir.x * (ask ? w : 0) * 23 - h.v.x) * u; h.v.z += (dir.z * (ask ? w : 0) * 23 - h.v.z) * u; h.v.y += (vy - h.v.y) * u; h.fly = flat(h.v) > 7
      if (i.guard && h.st === 'move') { h.st = 'guard'; h.at = 0 }
    } else {
    if (fly) { h.fly = true; h.air = Math.max(0, h.air - dt); const u = 1 - Math.exp(-dt * 6); h.v.y += (9.5 - h.v.y) * u; if (ask) { h.v.x += (dir.x * 21 - h.v.x) * u; h.v.z += (dir.z * 21 - h.v.z) * u } } else if (!h.ground) h.v.y -= g0 * dt * (h.v.y < 0 && i.up ? .5 : 1)
    if (i.guard && h.ground && h.st === 'move') { h.st = 'guard'; h.at = 0 } }
  } else if (h.st === 'guard') { const k = 1 - Math.exp(-dt * 14); if (g.sky) h.v.y -= h.v.y * k; h.v.x += (-h.v.x + (ask ? dir.x * 3.4 : 0)) * k; h.v.z += (-h.v.z + (ask ? dir.z * 3.4 : 0)) * k; const f = t.gone ? aim(g, look, 60)?.p || add(h.p, look) : t.p; h.yaw += wrap(Math.atan2(f.x - h.p.x, f.z - h.p.z) - h.yaw) * k; if (!i.guard && h.at > .16) h.st = 'move' }
  else if (h.st === 'dodge') { const v = 30 * (1 - smooth(.16, .4, h.at)) + 5; h.v = V(h.dash.x * v, g.sky ? ((i.up ? 1 : 0) - (i.down ? 1 : 0)) * v * .7 : 0, h.dash.z * v); if (h.at > .4) { h.st = 'move' } }
  else if (h.st === 'hurt') { if (g.sky) h.v.y *= Math.exp(-dt * 4); else if (!h.ground) h.v.y -= g0 * dt; h.v.x *= Math.exp(-dt * 3); h.v.z *= Math.exp(-dt * 3); if (h.at > .42) h.st = 'move' }
  else if (h.st === 'dead') { h.v.x *= Math.exp(-dt * 5); h.v.z *= Math.exp(-dt * 5); if (!h.ground) h.v.y -= g0 * dt }
  else if (h.st === 'line') { // a rope of water pulls you to it
    const o = targets(g).find(q => q.kind === h.line.kind && q.i === h.line.i && q.q === h.line.q); if (!o || h.at > 1.6) { h.st = 'move'; h.line = null } else { h.line = o; const c = add(h.p, V(0, 1.2, 0)), d = sub(o.p, c), L = len(d), v = 14 + h.at * 95; h.yaw = Math.atan2(d.x, d.z); h.v = mul(unit(d), Math.min(52, v)); if (L < o.r + 1.6 + Math.min(52, v) * dt) { h.air = g.fuel; if (o.kind === 'seal' || o.kind === 'core' || o.kind === 'hauler') { h.st = 'cling'; h.at = 0; h.move = null; h.v = V(); h.stick = unit(V(-d.x, 0, -d.z)); say(g, 'cling', {p: o.p}) } else { h.st = 'move'; h.v = V(0, 3, 0); start(g, 'a1', dir) } } } }
  else if (h.st === 'cling') { const o = targets(g).find(q => q.kind === h.line?.kind && q.i === h.line.i && q.q === h.line.q); h.hold = (h.hold || 0) + dt
    if (!o) { h.st = 'move'; h.v = V(h.stick.x * 8, 9, h.stick.z * 8); h.line = null } else { h.line = o; const to = add(add(o.p, h.stick, o.r + .55), V(0, -1.2, 0)); h.p = V(to.x, Math.max(0, to.y), to.z); h.v = V(); h.yaw = Math.atan2(-h.stick.x, -h.stick.z); if (h.move && h.hits < 1 && h.at > .1) { h.hits = 1; strike(g, o, MOVES.stab.dmg, h.stick); if (g.scene || g.phase !== 'fight') return } if (h.move && h.at > .3) h.move = null; if (i.jump || i.line) { h.st = 'move'; h.line = null; h.move = null; h.lineWait = .4; h.v = V(h.stick.x * 10, 13, h.stick.z * 10); say(g, 'jump') } else if (h.hold > 3 && !t.gone && !t.open && !['shake', 'reel'].includes(t.act)) begin(t, 'shake') } }
  else if (h.st === 'strike') {
    const m = MOVES[h.move]
    if (h.move === 'plunge') { if (h.at > .24) { h.v = V(h.v.x * .98, -46, h.v.z * .98) } else h.v.y -= 20 * dt }
    else { const first = m.hit[0] || .15; if (h.go && h.at < first) { const d = sub(h.go, h.p), T = Math.max(dt, first - h.at), v = mul(d, 1 / T); h.v = len(v) > 62 ? mul(unit(v), 62) : v } else { h.v = mul(h.v, Math.exp(-dt * (h.go ? 40 : 9))); if (!h.ground && !g.sky && h.at > m.next + .08) h.v.y -= g0 * .55 * dt; if (m.up && h.hits === 0 && !h.go) h.v.y = m.up * .8 } }
    while (m.hit.length > h.hits && h.at >= m.hit[h.hits]) { h.hits++; const c = add(h.p, V(0, 1.2, 0))
      if (h.move === 'tide') { const o = aim(g, look, 40), d = o ? unit(sub(o.p, c)) : look; h.yaw = Math.atan2(d.x, d.z); g.tides.push({p: c, d, t: 0, hit: []}); if (g.up.rockets) for (let k = 0; k < 4; k++) g.rockets.push({p: add(c, V(0, .8, 0)), v: V(d.x * 8 + (k - 1.5) * 7 * d.z, 12 + (k % 2) * 4, d.z * 8 - (k - 1.5) * 7 * d.x), t: -k * .05, k}); say(g, 'tide', {p: c, d}); continue }
      let any = false; const f = V(Math.sin(h.yaw), 0, Math.cos(h.yaw)); for (const o of targets(g)) { const d = sub(o.p, c); if (len(d) < o.r + 3 && (dot(unit(d), f) > -.2 || m.arc[3])) { any = true; strike(g, o, m.dmg, unit(d), m) } }
      for (const b of g.bolts) if (!b.mine && len(sub(b.p, c)) < 4.6) { b.mine = true; const s = home(g, b, c); b.v = mul(unit(sub(s, b.p)), 46); b.t = 0; any = true; say(g, 'send', {p: b.p}) }
      if (hitMarks(g, c)) any = true; if (h.surge > 0 && (m.big || h.hits === 1 && h.move !== 'l2')) g.tides.push({p: c, d: h.target ? unit(sub(h.target.p, c)) : f, t: .35, hit: [], dmg: 13})
      if (g.phase !== 'fight' || g.scene) return; if (!any && !t.gone) for (let k = 0; k < 4; k++) { const L = legAt(g, k), e = sub(L.knee, L.foot), q = clamp(dot(sub(c, L.foot), e) / dot(e, e)), p = add(L.foot, e, q); if (len(sub(p, c)) < 2.8) { say(g, 'clank', {p}); break } }
      if (m.up && h.hits === 1) { h.v = V(0, h.go ? 5 : m.up * .8, 0); h.ground = false; h.p.y = Math.max(h.p.y, .02) } }
    if (h.at > m.long) { h.st = 'move'; h.move = null }
  }
  if (h.st !== 'cling') h.hold = Math.max(0, (h.hold || 0) - dt * 2)
  const was = h.p; h.bump = false; if (h.st !== 'cling') h.p = add(h.p, h.v, dt); if (g.land && h.st !== 'cling' && h.st !== 'line') { const q = g.land.walk(was, h.p, h.around > 0 ? h.side : 0); h.around = q.hit ? .35 : Math.max(0, (h.around || 0) - dt); if (q.hit) h.side = q.side; h.p.x = q.x; h.p.z = q.z; h.bump = q.hit } if (h.p.y > g.top) { h.p.y = Math.max(g.top, h.p.y - 30 * dt); h.v.y = Math.min(0, h.v.y) }
  if (g.sky) { h.ground = false; h.air = g.fuel; if (h.p.y < g.low && h.hp > 0) h.v.y = Math.max(h.v.y, (g.low - h.p.y) * 4); if (g.plan.explore) { const y = floorAt(g, h.p); if (y && h.p.y < y) { h.p.y = y; h.v.y = Math.max(0, h.v.y) } } } else { let y = floorAt(g, h.p); if (g.land) y = Math.max(y, g.land.floor(h.p.x, h.p.z, Math.max(h.p.y, h.ground ? 0 : was.y))); if (!h.ground && h.v.y <= 0 && h.p.y <= y) land(g, y); if (h.ground) { if (h.p.y > y + .9) { h.ground = false; h.v.y = 0; h.hop = 1 } else { h.p.y += clamp(y - h.p.y, -9 * dt, 12 * dt); h.air = Math.min(g.fuel, h.air + dt * 3) } } else if (h.p.y > y + .1 && h.st === 'guard') h.st = 'move'; wall(g, h.p) }
  if (!t.gone && h.st !== 'cling' && h.st !== 'line') { const b = turn(t, V(0, 0, 0)), d = sub(add(h.p, V(0, 1, 0)), b), R = t.open ? 3.3 : 4.2, L = len(d); if (L < R) { const n = L > .01 ? unit(d) : V(0, 0, 1); h.p = add(h.p, V(n.x, h.ground ? 0 : n.y, n.z), Math.min(R - L, 18 * dt)); h.p.y = Math.max(0, h.p.y) } }
  const far = flat(h.p); if (far > g.edge) { h.p.x *= g.edge / far; h.p.z *= g.edge / far }
}

// ---------- the Great Siphon ----------
const titanStep = (g, dt) => {
  const t = g.titan, h = g.hero, to = sub(h.p, t.p), far = flat(to), face = Math.atan2(to.x, to.z), spin = (v) => { t.yaw = wrap(t.yaw + clamp(wrap(face - t.yaw), -v * dt, v * dt)) }, ease = (k, v, s) => (t[k] += (v - t[k]) * (1 - Math.exp(-dt * s))), quick = g.stage === 2 ? 1.18 : 1
  t.at += dt * (['walk', 'reel', 'down', 'roar'].includes(t.act) ? 1 : quick); t.hit = Math.max(0, t.hit - dt * 5); let tip = turn(t, V(Math.sin(g.t * .9) * 2.6, -5.6 + Math.sin(g.t * 1.7) * .6, 8.6 + Math.cos(g.t * .7))), tall = TITAN.stand + Math.sin(g.t * 1.3) * .25, pitch = .04, roll = 0, pace = 5, go = V(), lift = -1, snap = 5
  const end = (w = 0) => { t.last = t.act; begin(t, 'walk'); t.wait = (g.stage === 2 ? .45 : .8) + g.rnd() * .6 + w; g.hero.hold = 0 }
  if (t.act === 'walk') {
    spin(.95); const want = far > 15 ? 1 : far < 7 ? -.6 : 0; go = mul(unit(V(to.x, 0, to.z)), want * (g.stage === 2 ? 6.4 : 5)); t.wait -= dt
    if (t.wait <= 0 && g.phase === 'fight') { const o = ['stomp', 'stomp', 'sweep', 'sweep', 'drink']; if (g.stage === 2) o.push('bolts', 'bolts'); if (far < 17) o.push('burst', 'burst'); if (h.p.y > 3 && far < 17) o.push('burst', 'sweep'); if (far > 24) o.push('drink', 'drink', ...(g.stage === 2 ? ['bolts'] : [])); if (far > 20) o.splice(0, 4); const c = o.filter(a => a !== t.last), a = c[g.rnd() * c.length | 0] || 'drink'; begin(t, a); if (a === 'stomp') { const f = t.feet.map((q, i) => ({i, d: flat(sub(q.p, h.p))})).sort((x, y) => x.d - y.d)[0]; t.leg = f.i; t.mark = {...h.p, y: 0} } if (a === 'sweep') t.way = g.rnd() < .5 ? -1 : 1; if (a === 'drink') { t.choke = 0; t.sip = 0 } say(g, 'warn', {act: a, p: t.p}) }
  } else if (t.act === 'stomp') { // one leg goes up, follows you, comes down
    spin(.3); lift = t.leg; if (t.at < .78) { const m = sub(h.p, V(t.p.x, 0, t.p.z)), d = clamp(flat(m), 6.5, 17), u = unit(V(m.x, 0, m.z)); t.mark = lerp(t.mark, V(t.p.x + u.x * d, 0, t.p.z + u.z * d), 1 - Math.exp(-dt * 6)) } pitch = -.1 * smooth(0, .7, t.at) + .16 * smooth(1.02, 1.12, t.at)
    if (!t.done && t.at > 1.12) { t.done = 1; say(g, 'stomp', {p: t.mark}); if (flat(sub(h.p, t.mark)) < 4.6 && h.p.y < 7.5) { if (pain(g, 20, t.mark, 17) === 'parry') { if (t.seals[t.leg] > 0) strike(g, {kind: 'seal', i: t.leg, p: legAt(g, t.leg).seal}, 26, V(0, 1, 0), {big: 1}); stagger(g, 2.4) } } g.rings.push({p: {...t.mark}, r: 3, max: 27, v: 20, dmg: 11, push: 9}) } if (t.at > ATTACK.stomp && t.act === 'stomp') end()
  } else if (t.act === 'sweep') { // the hose scythes along the ground
    if (t.at < .8) t.reach = clamp(h.p.y + 1, 1.1, 7.5); const a = smooth(.85, 1.5, t.at), q = (-1.9 + a * 3.8) * t.way, wind = smooth(0, .7, t.at); if (t.at < .8) spin(1); tip = turn({...t, pitch: 0, roll: 0, p: V(t.p.x, 0, t.p.z)}, V(Math.sin(q) * 15.5 * wind, mix(6, t.reach, wind), Math.cos(q) * 15.5 * wind + 3)); snap = 13; roll = -t.way * .13 * (wind - a * 2); pitch = .16 * wind; tall -= 2 * wind
    if (t.at > .88 && t.at < 1.56 && !t.done) for (let k = .35; k <= 1; k += .065) { const p = hoseAt(g, k); if (Math.abs(p.y - h.p.y - 1) < 2.2 && flat(sub(p, h.p)) < 2) { t.done = 1; if (pain(g, 17, V(h.p.x - Math.cos(q + t.yaw) * t.way, 0, h.p.z + Math.sin(q + t.yaw) * t.way), 20) === 'parry') stagger(g, 2.2); break } } if (t.at > ATTACK.sweep && t.act === 'sweep') end()
  } else if (t.act === 'drink') { // it drinks you, until you cut the hose or get away
    spin(.75); const on = smooth(.5, .9, t.at) * (1 - smooth(3.4, 3.7, t.at)); tip = turn({...t, pitch: 0, roll: 0, p: V(t.p.x, 0, t.p.z)}, V(0, 2.8, clamp(far - 6.5, 8, 14.5))); snap = 4.5; pitch = .14; t.pull = on
    const d = sub(add(t.tip, V(0, -1, 0)), h.p), L = len(d), f = unit(V(Math.sin(t.yaw), 0, Math.cos(t.yaw))), into = dot(unit(V(-d.x, 0, -d.z)), f); if (on > .6 && L < 24 && (into > .55 || L < 3) && !['dodge', 'strike', 'line', 'guard'].includes(h.st) && !h.safe) { const k = 10.5 * on * dt; h.p.x += d.x / L * Math.min(k, L); h.p.z += d.z / L * Math.min(k, L); if (!h.ground) h.p.y += d.y / L * k; if (L < 4.4) { h.hp = Math.max(0, h.hp - 13 * dt); h.taken += 13 * dt; h.water = Math.max(0, h.water - 16 * dt); h.drunk = .2; if (h.hp <= 0) fallen(g) } }
    if (t.at > ATTACK.drink && t.act === 'drink') { t.pull = 0; end() }
  } else if (t.act === 'bolts') { spin(1.3); tip = turn(t, V(0, 1.5, 9.4)); snap = 8; pitch = -.08; const n = Math.floor((t.at - .75) / .26); if (t.at > .75 && n >= t.done && t.done < 6) { t.done = n + 1; const time = len(sub(h.p, t.tip)) / 31, p = add(add(h.p, V(0, 1.1, 0)), V(h.v.x, 0, h.v.z), time * .55), d = unit(sub(p, t.tip)); g.bolts.push({p: {...t.tip}, v: mul(d, 31), t: 0}); say(g, 'bolt', {p: t.tip}) } if (t.at > ATTACK.bolts) end()
  } else if (t.act === 'burst') { // it holds its breath, then vents: be somewhere else, or dodge through it
    tall += -1.8 * smooth(0, .8, t.at) + 3 * smooth(1, 1.1, t.at) * (1 - smooth(1.2, 1.8, t.at)); roll = Math.sin(t.at * 40) * .025 * (t.at < 1.05); tip = turn(t, V(0, -4.5, 5)); if (!t.done && t.at > 1.08) { t.done = 1; say(g, 'vent', {p: {...t.p}}); if (len(sub(h.p, V(t.p.x, Math.min(h.p.y, t.p.y), t.p.z))) < 15.5) pain(g, 18, t.p, 24, false) } if (t.at > ATTACK.burst && t.act === 'burst') end()
  } else if (t.act === 'shake') { roll = Math.sin(t.at * 26) * .13 * smooth(.3, .7, t.at); if (!t.done && t.at > .85) { t.done = 1; if (h.st === 'cling') { h.st = 'move'; h.line = null; h.move = null; h.safe = 0; h.lineWait = 2.2; pain(g, 7, add(h.p, h.stick, -1), 20, false) } } if (t.at > ATTACK.shake) end()
  } else if (t.act === 'reel') { tall -= 1.6; roll = Math.sin(t.at * 5) * .12 * Math.exp(-t.at); pitch = .22 * Math.exp(-t.at * .8); tip = turn(t, V(Math.sin(t.at * 3) * 3, -6.5, 5)); if (t.at > t.reel) end(-.5)
  } else if (t.act === 'down') { tall = TITAN.low; pitch = .1; roll = .06; tip = turn(t, V(3.2, -3.4, 7)); tip.y = Math.max(.6, tip.y); snap = 3; if (t.at > (t.short ? 7 : TITAN.down)) { t.open = 0; t.short = 0; if (t.seals.every(q => q <= 0)) t.seals = t.seals.map(() => TITAN.seal * .5); else if (g.stage === 2) t.seals = t.seals.map(q => q || TITAN.seal * .4); if (h.st === 'cling') { h.st = 'move'; h.line = null } say(g, 'up'); g.rings.push({p: V(t.p.x, 0, t.p.z), r: 2, max: 14, v: 24, dmg: 6, push: 16}); end(.4) }
  } else if (t.act === 'roar') { tall += 1.4 * smooth(.2, .7, t.at); pitch = -.34 * smooth(.1, .5, t.at) * (1 - smooth(1.8, 2.3, t.at)); tip = turn(t, V(Math.sin(t.at * 9) * 2, 3, 10)); if (t.at > ATTACK.roar) end() }
  if (g.phase === 'finish' || g.phase === 'won') { const k = smooth(1.62, 2.7, g.at); tall = mix(TITAN.low + 1.4, 1.4, k); roll = k * .3; pitch = k * .25; tip = turn(t, V(3, -3, 7)); tip.y = Math.max(.6, tip.y); snap = 2; go = V() }
  if (t.act !== 'drink') t.pull = 0
  t.p.x += go.x * dt; t.p.z += go.z * dt; const e = Math.hypot(t.p.x, t.p.z); if (e > 24) { t.p.x *= 24 / e; t.p.z *= 24 / e }
  ease('pitch', pitch, 7); ease('roll', roll, 9); t.p.y += (tall - t.p.y) * (1 - Math.exp(-dt * (t.act === 'down' ? 6.5 : 4))); t.tip = lerp(t.tip, tip, 1 - Math.exp(-dt * snap))
  t.feet.forEach((f, i) => { const home = footRest(t, i); if (t.seals[i] <= 0) { home.x += (home.x - t.p.x) * .12; home.z += (home.z - t.p.z) * .12 }
    if (i === lift) { const up = smooth(0, .55, t.at), dn = smooth(1, 1.12, t.at), q = lerp(home, t.mark, smooth(0, .8, t.at)); f.p = V(q.x, 9 * up * (1 - dn) + .01, q.z); f.t = 1; f.to = null; return }
    if (f.to) { f.t = Math.min(1, f.t + dt / .46); const k = smooth(0, 1, f.t); f.p = lerp(f.from, f.to, k); f.p.y = Math.sin(k * Math.PI) * 2.6; if (f.t >= 1) { f.p.y = 0; f.to = null; say(g, 'foot', {p: f.p}) } return }
    f.p.y = Math.max(0, f.p.y - dt * 30); if (flat(sub(f.p, home)) > (t.act === 'walk' ? 2.6 : 4.5) && NEXT[i].every(j => !t.feet[j].to) && t.act !== 'down') { f.from = {...f.p}; const d = sub(home, f.p); f.to = add(home, unit(d), 1.1); f.t = 0 } })
}
const home = (g, b, c) => targets(g).filter(o => o.kind !== 'hose').map(o => o.p).sort((a, q) => len(sub(a, c)) - len(sub(q, c)))[0] || add(c, b.v, -1)
export const shoot = (g, from, to, v = 27) => { g.bolts.push({p: {...from}, v: mul(unit(sub(to, from)), v), t: 0}); say(g, 'bolt', {p: {...from}}) }
const prey = (g, q) => g.well && (q.id % 3 || len(sub(g.hero.p, q.p)) > 16) ? {well: 1, p: V(0, 1.8, 0)} : {p: add(g.hero.p, V(0, 1.1, 0))}
const chip = (g, dmg) => { const w = g.well; if (g.phase !== 'fight') return; w.hp = Math.max(0, w.hp - dmg * (g.easy ? .5 : 1)); w.hurt = 1; if (w.hp <= 0 && !w.stuck) { w.stuck = 1; say(g, 'stuck') } else say(g, 'chip') }
const gunnerStep = (g, dt, q) => { // two legs and a cannon: keeps its distance, plants its feet, fires
  const {p: at_, well} = prey(g, q), d = sub(at_, q.p), L = flat(d), u = unit(V(d.x, 0, d.z)); q.at += dt; q.lit = Math.max(0, (q.lit || 0) - dt * 5)
  if (q.act === 'fly') { q.v.y -= 15 * dt; q.v.x *= Math.exp(-dt * 1.5); q.v.z *= Math.exp(-dt * 1.5); if (g.sky) q.v.y *= Math.exp(-dt * 3); if ((q.reel -= dt) <= 0 && (g.sky || q.p.y <= floorAt(g, q.p) + 1.2)) { q.act = 'walk'; q.at = .4 } }
  else { q.yaw += wrap(Math.atan2(d.x, d.z) - q.yaw) * (1 - Math.exp(-dt * 6)); if (g.sky) q.v.y += (clamp((clamp(g.hero.p.y + (q.id % 3 - 1) * 4, 5, 42) - q.p.y) * 1.5, -9, 9) - q.v.y) * (1 - Math.exp(-dt * 3)); else q.v.y -= 20 * dt; if (q.perch && flat(sub(q.p, q.perch)) > q.perch.r) q.perch = null
    if (q.act === 'walk') { const want = L > 19 ? 1 : L < 10 ? -.8 : 0, k = 1 - Math.exp(-dt * 4), v = q.perch ? 0 : g.sky ? 10 : 6.5; q.v.x += ((u.x * want + u.z * q.side * .55) * v - q.v.x) * k; q.v.z += ((u.z * want - u.x * q.side * .55) * v - q.v.z) * k; if (q.at > 2.3 && L < (q.perch ? 44 : 27) && g.phase === 'fight') { q.act = 'aim'; q.at = 0; q.shots = 0; say(g, 'aim', {p: q.p}) } }
    else { q.v.x *= Math.exp(-dt * 9); q.v.z *= Math.exp(-dt * 9); if (q.at > .75 + q.shots * .28) { q.shots++; const m = add(q.p, V(Math.sin(q.yaw) * 1.3, .5, Math.cos(q.yaw) * 1.3)), time = len(sub(at_, m)) / 27; shoot(g, m, well ? at_ : add(at_, V(g.hero.v.x, 0, g.hero.v.z), time * .4)); if (q.shots > 1) { q.act = 'walk'; q.at = -g.rnd() * 1.5 - (q.perch ? 1.8 : 0); q.side *= -1 } } } }
  q.p = add(q.p, q.v, dt); const y = (g.sky ? 3 : floorAt(g, q.p)) + 1.15; if (q.p.y < y) { q.p.y = y; q.v.y = Math.max(0, q.v.y) } q.p.y = Math.min(q.p.y, g.top); if (!g.sky) wall(g, q.p, 1.2); const e = flat(q.p), R = g.edge - 3; if (e > R) { q.p.x *= R / e; q.p.z *= R / e } if (!q.perch) apart(g, q, 2.6)
}
const haulerStep = (g, dt, q) => { if (q.act === 'ride') return; q.lit = Math.max(0, (q.lit || 0) - dt * 5); if (q.act === 'sink') { q.at += dt; q.v.y -= 7 * dt; q.p = add(q.p, q.v, dt); if (q.at > 3) g.leeches.splice(g.leeches.indexOf(q), 1); return } q.at += dt; q.p.x += q.dir * 2.9 * dt; q.p.y = q.y + Math.sin(q.at * .8) * .5; q.yaw = q.dir > 0 ? 1.571 : -1.571; if (Math.abs(q.p.x) > 58 && Math.sign(q.p.x) === q.dir) { q.dir *= -1; g.lostHaul++; say(g, 'away', {n: g.lostHaul}) } }
// ---------- Drought: it knows your moves ----------
export const aceAct = (q, act) => { q.act = act; q.at = 0; q.done = 0; q.h.move = null; q.h.at = 0 }
const aceOpen = (g, o, m) => { const q = o.q; if (canClash(g, q) && g.hero.st === 'strike' && len(sub(q.p, g.hero.p)) < 5.5) { clash(g, q); return false } if (q.act === 'burst') { say(g, 'clank', {p: o.p}); return false } if (!['circle', 'guard'].includes(q.act)) return true; if (m.big) { aceAct(q, 'reel'); q.reel = 1.25; q.v = mul(unit(V(q.p.x - g.hero.p.x, 0, q.p.z - g.hero.p.z)), 12); q.v.y = 0; say(g, 'crack', {p: o.p}); return true } aceAct(q, 'guard'); q.blocks = (q.blocks || 0) + 1; g.hero.want = null; say(g, 'clank', {p: o.p, guard: 1}); return false }
const aceStep = (g, dt, q) => {
  const h = g.hero, e = q.h, d = sub(h.p, q.p), L = flat(d), u = unit(V(d.x, 0, d.z)), two = g.stage === 2, face = v => { q.yaw += clamp(wrap(Math.atan2(d.x, d.z) - q.yaw), -v * dt, v * dt) }, slow = k => { q.v.x *= Math.exp(-dt * k); q.v.z *= Math.exp(-dt * k) }, go = (x, z, v, k) => { const s = 1 - Math.exp(-dt * k); q.v.x += (x * v - q.v.x) * s; q.v.z += (z * v - q.v.z) * s }; q.at += dt; q.lit = Math.max(0, (q.lit || 0) - dt * 5); e.hurt = 0
  const cut = (move, speed, dmg, push, reach) => { // the same swing you have, slowed enough to read
    const M = MOVES[move]; if (e.move !== move) { e.move = move; e.at = 0; q.landed = 0; say(g, 'foeswing', {p: q.p}) } e.st = 'strike'; const first = M.hit[0], rate = e.at < first * .55 ? speed * .42 : speed; e.at += dt * rate; if (e.at < first) { face(5); if (e.at > first * .5 && L > 2.6) go(u.x, u.z, Math.min(34, L * 9), 14); else slow(8) } else slow(9)
    while (q.landed < M.hit.length && e.at >= M.hit[q.landed]) { q.landed++; const f = V(Math.sin(q.yaw), 0, Math.cos(q.yaw)); if (L < reach && Math.abs(h.p.y - q.p.y) < 3 && dot(u, f) > .1) { const r = pain(g, dmg / M.hit.length, q.p, push); if (r === 'parry') { aceAct(q, 'reel'); q.reel = 1.9; q.v = mul(u, -10); return true } } } return e.at > M.long * .92 }
  if (q.act === 'walk') { e.st = 'move'; if (q.at > .8) aceAct(q, 'circle') }
  else if (q.act === 'circle' || q.act === 'guard') { const held = q.act === 'guard' && q.at < .5; e.st = held ? 'guard' : 'move'; face(8); const want = L > 9 ? 1 : L < 5 ? -.7 : 0; held ? slow(8) : go(u.x * want + u.z * q.side * .8, u.z * want - u.x * q.side * .8, 9.5, 5)
    if (g.phase === 'fight' && (q.at > (two ? .75 : 1.25) || (q.blocks || 0) > 2)) { q.blocks = 0; const r = g.rnd(); q.n = 0; q.side = g.rnd() < .5 ? -1 : 1; aceAct(q, L > 17 || r < .24 ? (r < .12 || !two && L < 17 ? 'shoot' : 'leap') : r < .46 ? 'leap' : 'combo'); say(g, 'warn', {act: q.act, p: q.p}) } else if (q.act === 'guard' && q.at > .5) q.act = 'circle' }
  else if (q.act === 'combo') { const set = two ? ['l1', 'l2', 'l3', 'l4'] : ['l1', 'l2', 'l4'], m = set[q.n]; if (cut(m, two ? 1.12 : .92, m === 'l4' ? 15 : 8, m === 'l4' ? 18 : 8, 4.3)) { if (q.act !== 'combo') return; q.n++; e.move = null; if (q.n >= set.length) aceAct(q, 'open') } }
  else if (q.act === 'leap' && g.sky) { // one straight rush, sword first
    e.st = 'strike'; e.move = 'a1'; if (q.at < .62) { e.at = .05; slow(7); face(9); q.v.y *= Math.exp(-dt * 7); q.rush = unit(d) } else { e.at = Math.min(.4, e.at + dt); q.v = mul(q.rush, 48); if (!q.done && len(d) < 2.9) { q.done = 1; if (pain(g, 15, q.p, 18) === 'parry') { aceAct(q, 'reel'); q.reel = 2; q.v = mul(q.rush, -12); return } } if (q.at > 1.1) { q.v = mul(q.rush, 8); aceAct(q, 'open') } } }
  else if (q.act === 'leap') { e.st = 'strike'; if (!q.done) { q.done = 1; q.v = V(u.x * L * .95, 17, u.z * L * .95); e.ground = false; e.move = 'rise'; e.at = .3 } e.at += dt; if (q.at > .62 && q.done === 1) { q.done = 2; e.move = 'plunge'; e.at = 0; q.mark = V(h.p.x, 0, h.p.z) } if (q.done === 2) { const w = q.at < .95; q.v = w ? V((q.mark.x - q.p.x) * 5, 0, (q.mark.z - q.p.z) * 5) : V(0, -48, 0); if (!w && q.p.y <= .1) { q.done = 3; e.move = null; e.ground = true; q.v = V(); say(g, 'stomp', {p: {...q.p}}); if (L < 4 && h.p.y < 3 && pain(g, 18, q.p, 16) === 'parry') { aceAct(q, 'reel'); q.reel = 1.9 } else { g.rings.push({p: V(q.p.x, 0, q.p.z), r: 2, max: two ? 24 : 16, v: 19, dmg: 10, push: 9}); aceAct(q, 'open') } } } else q.v.y -= 31 * dt }
  else if (q.act === 'shoot') { e.st = 'strike'; face(6); slow(6); const n = Math.floor((q.at - .45) / .34); if (q.at > .45 && n >= q.done && q.done < (two ? 5 : 3)) { q.done = n + 1; e.move = n % 2 ? 'l2' : 'l1'; e.at = .06; shoot(g, add(q.p, V(u.x * 1.6, 1.4, u.z * 1.6)), add(h.p, V(h.v.x * .3, 1.1, h.v.z * .3)), 32) } e.at += dt; if (!e.move) e.st = 'guard'; if (q.at > (two ? 2.4 : 1.8)) aceAct(q, 'circle') }
  else if (q.act === 'open') { e.st = 'dead'; e.at = Math.min(.55, q.at * 2); slow(7); if (q.at > (two ? 1.15 : 1.5)) aceAct(q, 'circle') }
  else if (q.act === 'reel') { e.st = 'hurt'; e.at = .2; slow(3); if (q.at > q.reel) aceAct(q, 'circle') }
  else if (q.act === 'burst') { e.st = q.at < 1 ? 'dead' : 'guard'; e.at = .5; slow(6); if (!q.done && q.at > 1.05) { q.done = 1; say(g, 'vent', {p: add(q.p, V(0, 1.5, 0)), small: 1}); if (!g.sky) { g.sky = true; g.edge = 46; g.low = 9; g.top = 42; g.rings = []; if (h.hp > 0) Object.assign(h, {st: 'move', at: 0, move: null, line: null, ground: false, safe: 1.4, v: V(h.v.x * .3, 26, h.v.z * .3)}); q.v.y = 24; e.ground = false; say(g, 'collapse') } spawn(g, 'leech'); spawn(g, 'leech') } if (q.at > 1.7) aceAct(q, 'circle') }
  if (g.sky) { e.ground = false; e.fly = flat(q.v) > 8; if (q.act !== 'leap') q.v.y += ((['open', 'reel'].includes(q.act) ? -1 : clamp((Math.max(g.low, h.p.y) - q.p.y) * 3, -17, 17)) - q.v.y) * (1 - Math.exp(-dt * 5)) } else if (q.act !== 'leap') { q.v.y -= 31 * dt } const p = add(q.p, q.v, dt); q.p.x = p.x; q.p.y = p.y; q.p.z = p.z; if (q.p.y <= 0) { q.p.y = 0; q.v.y = Math.max(0, q.v.y); if (q.act !== 'leap') e.ground = true } const far = flat(q.p); if (far > g.edge - 2) { q.p.x *= (g.edge - 2) / far; q.p.z *= (g.edge - 2) / far } const s = flat(sub(q.p, h.p)); if (s < 1.7 && Math.abs(q.p.y - h.p.y) < 2 && s > .01) { q.p.x -= u.x * Math.min(1.7 - s, 9 * dt); q.p.z -= u.z * Math.min(1.7 - s, 9 * dt) } e.p = q.p; e.v = q.v; e.yaw = q.yaw
}
const apart = (g, q, r) => { for (const o of g.leeches) if (o !== q && o.kind !== 'ace') { const s = sub(q.p, o.p), m = len(s) || 1, R = o.kind === 'hauler' ? r + 1.5 : r; if (m < R) q.p = add(q.p, V(s.x, 0, s.z), (R - m) / m * .3) } }
// ---------- what each mission asks of you ----------
export const win = g => { if (g.phase !== 'fight') return; g.phase = 'clear'; g.at = 0; g.bolts = []; g.rings = []; for (const q of g.leeches) say(g, 'pop', {p: {...q.p}, what: q.kind}); g.leeches = []; say(g, 'clear') }
const tend = (g, dt) => {
  const M = g.plan, c = g.clock; if (M.titan) return
  if (M.waves && !g.leeches.length && (g.rest -= dt) <= 0) { if (g.wave >= M.waves.length) return win(g); for (const k of M.waves[g.wave]) spawn(g, k); g.wave++; g.rest = 1.6; say(g, 'wave', {n: g.wave, of: M.waves.length}) }
  if (M.haul) { while (g.sent < M.haul.length && c >= M.haul[g.sent]) { const dir = g.sent % 2 ? -1 : 1, q = spawn(g, 'hauler', V(-60 * dir, LANE[g.sent][1], LANE[g.sent][0])); q.dir = dir; q.y = LANE[g.sent][1]; g.sent++; say(g, 'haul', {n: g.sent}) } while (g.wave < M.extra.length && c >= M.extra[g.wave][0]) { for (const k of M.extra[g.wave].slice(1)) spawn(g, k); g.wave++ } if (!M.flag && g.sent === M.haul.length && !g.leeches.some(q => q.kind === 'hauler')) win(g); if (g.flag?.hp > 0 && g.sent === M.haul.length && !g.scene && !g.leeches.some(q => q.kind === 'hauler')) g.sent-- }
  if (M.hold) { const w = g.well; if (w.stuck && w.hp >= 40) { w.stuck = 0; say(g, 'unstuck') } if (!w.stuck) w.t += dt; w.hp = Math.min(100, w.hp + dt * (w.stuck ? 5 : .6)); w.hurt = Math.max(0, w.hurt - dt * 3); if (w.t >= M.hold) return startRise(g); if ((g.rest -= dt) <= 0 && g.leeches.length < 8) { g.wave++; g.rest = M.every - Math.min(2.5, g.wave * .3); const n = 2 + (g.wave > 3) + (g.wave > 7); for (let i = 0; i < n; i++) spawn(g, (i + g.wave) % 2 ? 'leech' : 'gunner'); say(g, 'wave', {n: g.wave}) } }
  if (M.ace && !g.leeches.some(q => q.kind === 'ace')) win(g)
}
const leechStep = (g, dt, q) => {
  if (q.kind !== 'leech') return {gunner: gunnerStep, hauler: haulerStep, ace: aceStep, giant: giantStep}[q.kind](g, dt, q); q.lit = Math.max(0, (q.lit || 0) - dt * 5)
  const h = g.hero, hunt = prey(g, q), c = hunt.p, d = sub(c, q.p), L = len(d), u = unit(d); q.at += dt; const first = g.leeches.filter(o => o !== q && o.act === 'dive').length < 2
  if (q.act === 'fly') { q.v.y -= 9 * dt; q.v = mul(q.v, Math.exp(-dt * 1.6)); if ((q.reel -= dt) <= 0) { q.act = 'circle'; q.at = -g.rnd() * 1.6 } }
  else if (q.act === 'circle') { const a = g.t * .7 + q.id * 2.1, to = add(c, V(Math.sin(a) * 9, 2.6 + Math.sin(g.t * 2 + q.id), Math.cos(a) * 9)), e = sub(to, q.p), v = mul(unit(e), Math.min(13, len(e) * 2)); q.v = lerp(q.v, v, 1 - Math.exp(-dt * 3)); q.yaw = Math.atan2(d.x, d.z); if (q.at > 2.2 && L < 15 && first && g.phase === 'fight') { q.act = 'aim'; q.at = 0; say(g, 'aim', {p: q.p}) } }
  else if (q.act === 'aim') { q.v = mul(u, -3.5); q.yaw = Math.atan2(d.x, d.z); if (q.at > .55) { q.act = 'dive'; q.at = 0; q.v = mul(u, 31); q.bit = 0 } }
  else { if (!q.bit && L < 1.9) { q.bit = 1; if (hunt.well) chip(g, .9); else if (pain(g, 9, q.p, 9) === 'parry') { q.act = 'fly'; q.reel = 2; q.v = add(mul(u, -8), V(0, 10, 0)) } } if (q.at > .5) { q.act = 'circle'; q.at = -.6 - g.rnd() } }
  q.p = add(q.p, q.v, dt); q.p.y = Math.min(q.p.y, g.top + 2); if (q.p.y < 1) { q.p.y = 1; q.v.y = Math.abs(q.v.y) * .4 } for (const o of g.leeches) if (o !== q && o.kind === 'leech') { const s = sub(q.p, o.p), m = len(s) || 1; if (m < 2.2) q.p = add(q.p, s, (2.2 - m) / m * .3) }
}
const foxStep = (g, dt) => { // he circles, then comes in hard when you call
  const f = g.fox, t = g.titan; f.wait = Math.max(0, f.wait - dt); f.air = g.mission === 1 || g.mission === 3; f.y += ((f.air ? f.prey ? f.prey.p.y - (f.prey.kind === 'hauler' ? 3 : 0) : Math.max(3, g.hero.p.y * .7) + Math.sin(g.t) * 2 : 0) - f.y) * (1 - Math.exp(-dt * (f.prey ? 4 : 1.2))); let x, z, v; if (g.plan.parked || g.well && g.phase === 'fight') { f.v = 0; return }
  if (f.prey) { const q = f.prey; if (!g.leeches.includes(q)) f.prey = null; else { x = q.p.x; z = q.p.z; v = 38; if (Math.hypot(x - f.x, z - f.z) < 3.4) { f.prey = null; f.out = 1.2; say(g, 'rammed', {p: V(x, f.y + 1.5, z)}); const c = g.hero.chain; if (q.kind === 'ace') { aceAct(q, 'reel'); q.reel = 2.4 } if (q.kind === 'giant') tip(g, q); strike(g, {kind: q.kind, q, p: {...q.p}}, q.kind === 'hauler' ? 90 : 34, unit(V(x - f.x, 0, z - f.z)), {big: 1, up: 13}); g.hero.chain = c; return } } }
  if (f.prey) {} else if (f.ram != null) { const p = t.feet[f.ram].p; x = p.x; z = p.z; v = 38; if (Math.hypot(x - f.x, z - f.z) < 3) { const i = f.ram; f.ram = null; f.out = 1.2; say(g, 'rammed', {p: V(x, 1.5, z)}); if (!t.open && t.act !== 'roar') { stagger(g, 3.4); if (t.seals[i] > 0) { const c = g.hero.chain; strike(g, {kind: 'seal', i, p: legAt(g, i).seal}, 20, V(0, 1, 0), {big: 1}); g.hero.chain = c } } } }
  else { f.a += dt * .42; x = Math.sin(f.a) * (g.plan.ace ? 34 : 40); z = Math.cos(f.a) * (g.plan.ace ? 34 : 40); v = (f.out = Math.max(0, (f.out || 0) - dt)) ? 26 : 17 }
  const a = Math.atan2(x - f.x, z - f.z); f.yaw += wrap(a - f.yaw) * (1 - Math.exp(-dt * (f.ram != null || f.prey ? 7 : 2.6))); f.v += (v - f.v) * (1 - Math.exp(-dt * 3)); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt
}
export const callFox = g => { const f = g.fox, t = g.titan; if (g.phase === 'fight' && !f.wait && t.gone && !g.well) { const q = g.leeches.filter(q => q.act !== 'sink' && q.act !== 'ride').sort((a, b) => (b.kind === 'giant') - (a.kind === 'giant') || (b.kind === 'hauler') - (a.kind === 'hauler') || (b.kind === 'gunner') - (a.kind === 'gunner') || len(sub(a.p, g.hero.p)) - len(sub(b.p, g.hero.p)))[0]; if (!q) return false; f.wait = 18; f.prey = q; say(g, 'fox'); return true } if (t.gone || g.phase !== 'fight' || f.wait || t.open || t.act === 'roar') return false; f.wait = 20; f.ram = t.feet.map((q, i) => ({i, d: Math.hypot(q.p.x - f.x, q.p.z - f.z) - (t.seals[i] > 0 ? 12 : 0)})).sort((a, b) => a.d - b.d)[0].i; say(g, 'fox'); return true }

// One moment. i = {x,z: where to go, lx,lz: where you look, up,run,guard: held; jump,light,heavy,dodge,line,tide,fox: just pressed}
export const step = (g, dt, i) => { if (!g.scene && (g.hasWell || g.plan.well)) { const p = g.hero.p, m = flat(p); if (p.y < 1.9 && m < 2.7 && m > .01) { p.x *= 2.7 / m; p.z *= 2.7 / m } }
  g.t += dt; const h = g.hero; g.hero.surge ||= 0
  if (g.scene) { const kind = g.scene.kind; g.at = (g.at || 0) + dt; SCENE[kind](g, dt, i); if (kind === 'surf') titanStep(g, dt); if (kind === 'ride') { foxStep(g, dt); for (const q of [...g.leeches]) if (q !== g.scene?.q && g.leeches.includes(q)) leechStep(g, dt * .5, q); g.bolts = [] } ideasStep(g, dt); return }
  if (g.phase === 'finish' || g.phase === 'won' && !g.titan.gone) { // the last cut plays itself
    g.at += dt; const t = g.titan, top = V(t.p.x, 25, t.p.z), out = V(t.p.x + Math.sin(t.yaw) * 13, 0, t.p.z + Math.cos(t.yaw) * 13); h.at = g.at; if (g.at < 1.15) { const k = smooth(0, 1.05, g.at); h.p = lerp(h.from, top, k); h.p.y += Math.sin(k * Math.PI) * 3; h.yaw = t.yaw } else if (g.at < 1.55) { const k = clamp((g.at - 1.15) / .4); h.p = lerp(top, out, k * k); h.yaw = t.yaw } else { h.p = out; h.ground = true; if (!g.split) { g.split = 1; say(g, 'split', {p: V(t.p.x, 5, t.p.z)}) } } if (g.at > 5.4 && g.phase === 'finish') startSurf(g)
    titanStep(g, dt); if (g.phase === 'finish') { foxStep(g, dt); ideasStep(g, dt) } return
  }
  if (g.phase === 'fight') { g.clock += dt; if (i.fox) callFox(g); tend(g, dt); if (g.scene) return } if (g.phase === 'clear') { g.at += dt; if (g.at > 4) { g.phase = 'won'; say(g, 'won') } }
  h.drunk = Math.max(0, (h.drunk || 0) - dt); heroStep(g, dt, g.phase === 'fight' || g.phase === 'clear' ? i : {x: 0, z: 0}); if (g.phase === 'finish' || g.scene) return; ideasStep(g, dt * (h.flow > 0 ? .5 : 1)); const slow = (h.flow > 0 ? .3 : 1) * (g.easy ? .85 : 1), d = dt * slow; if (!g.titan.gone) titanStep(g, d); foxStep(g, dt); for (const q of [...g.leeches]) if (g.leeches.includes(q)) leechStep(g, d, q)
  for (const r of g.rings) { const was = r.r; r.r += r.v * d; const L = flat(sub(h.p, r.p)); if (!r.hit && L < r.r + .5 && L > was - .5 && h.p.y < 1.1) { r.hit = 1; if (r.dmg) { if (r.r < 27) pain(g, r.dmg, r.p, r.push) } else if (h.st !== 'finish') { const u = unit(V(h.p.x - r.p.x, 0, h.p.z - r.p.z)); h.st = 'hurt'; h.at = 0; h.move = null; h.line = null; h.v = V(u.x * r.push, 8, u.z * r.push); h.ground = false; h.safe = 1 } } } g.rings = g.rings.filter(r => r.r < r.max)
  for (const b of g.bolts) { b.t += d; b.p = add(b.p, b.v, d); if (b.mine) { const o = targets(g).find(o => o.q && len(sub(o.p, b.p)) < o.r + 1.1); if (o) { b.t = 9; strike(g, {...o, p: {...b.p}}, 26, unit(b.v), {big: 1, up: 6}) } const k = g.titan.gone ? null : [0, 1, 2, 3].find(k => g.titan.seals[k] > 0 && len(sub(legAt(g, k).seal, b.p)) < 2.6); if (k != null) { b.t = 9; strike(g, {kind: 'seal', i: k, p: b.p}, 11, unit(b.v)) } } else if (len(sub(b.p, add(h.p, V(0, 1.1, 0)))) < 1.35) { const r = pain(g, 9, sub(b.p, b.v), 7); if (r === 'parry') { b.mine = true; b.v = mul(unit(sub(home(g, b, b.p), b.p)), 46) } else if (r !== 'dodged') { b.t = 9; say(g, 'splash', {p: b.p}) } } else if (g.well && Math.hypot(b.p.x, b.p.z) < 2.6 && b.p.y < 4) { b.t = 9; chip(g, .8); say(g, 'splash', {p: b.p}) } if (b.p.y < 0) { b.t = 9; say(g, 'splash', {p: b.p}) } } g.bolts = g.bolts.filter(b => b.t < 3)
  for (const r of g.rockets) { r.t += dt; if (r.t < 0) continue; const o = targets(g).sort((a, b) => len(sub(a.p, r.p)) - len(sub(b.p, r.p)))[r.t > .3 ? 0 : 0]; if (o) { const k = 1 - Math.exp(-dt * (2 + r.t * 9)); r.v = lerp(r.v, mul(unit(sub(o.p, r.p)), 38), k) } r.p = add(r.p, r.v, dt); if (o && len(sub(o.p, r.p)) < o.r + .7) { r.t = 9; strike(g, o, 16, unit(r.v), {big: r.k === 3 ? 1 : 0}); say(g, 'boom', {p: {...r.p}}) } else if (r.p.y < 0) { r.t = 9; say(g, 'boom', {p: {...r.p}}) } } g.rockets = g.rockets.filter(r => r.t < 2.6)
  for (const w of g.tides) { w.t += dt; w.p = add(w.p, w.d, 52 * dt); for (const o of targets(g)) { const id = o.kind + (o.i ?? '') + '/' + (o.q?.id ?? ''); if (!w.hit.includes(id) && len(sub(o.p, w.p)) < o.r + 3.2) { w.hit.push(id); if (o.kind === 'hose' && !w.dmg) { flood(g); continue } strike(g, o, w.dmg || 38, w.d, {big: !w.dmg, up: w.dmg ? 0 : 9}); if (g.scene || g.phase !== 'fight') return } } } g.tides = g.tides.filter(w => w.t < 1.1)
}
// the same places with nobody to fight
export const newWalk = place => { const g = newFight(7, place); g.pads = [...g.pads, ...MORE[place]]; g.edge = WIDE[place]; g.leeches = []; g.well = null; g.vents = []; g.shards = []; g.flag = null; g.plan = {explore: 1, well: place === 0 || place === 2, parked: place === 2 || place === 5}; if (!g.titan.gone) { g.titan.gone = 1; g.titan.p.y = -400; for (const f of g.titan.feet) f.p.y = -400; g.titan.tip.y = -400 } return g }
