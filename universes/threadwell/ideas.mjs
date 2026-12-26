// The big idea in each mission, with no pictures in it. Something to use in the fight, and one moment to remember at the end.
// 1 the ground is full of water: strike a vent and it blows. 2 steer a falling airship into the flagship. 3 ring the crystals, then ride the well up and out.
// 4 swords lock, the roof goes, and you dive to catch the robot sent to stop you. 5 it fights beside you, and you ride the sea home.
import {V, add, sub, mul, len, flat, unit, dot, lerp, clamp, mix, smooth, say, strike, pain, shoot, targets, aceAct, fall, win, floorAt} from './rules.mjs'
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ask = i => V(i.x || 0, 0, i.z || 0), up = {x: 0, y: 1, z: 0}
export const VENTS = [[13, 9], [-13, 13], [-12, -11], [10, -14]], SHARDS = [[12, -6], [-10, 11], [9, 15], [-13, -9]], HANG = 6.4
const VENT_REST = 9, SHARD_REST = 12

export const setIdeas = g => {
  g.power = 0; g.falls = 0; g.scene = null; g.vents = []; g.shards = []; g.flag = null; g.ally = null; g.got = 0
  if (g.plan.explore) return
  if (g.mission === 0) g.vents = VENTS.map(([x, z]) => ({x, z, wait: 0, at: 9}))
  if (g.mission === 2) g.shards = SHARDS.map(([x, z]) => ({x, z, wait: 0, at: 9, y: HANG}))
  if (g.plan.flag) g.flag = {p: V(0, 40, -44), a: -1.571, yaw: 0, hp: g.plan.flag, act: 'fly', at: 0, lit: 0}
}

// ---------- vents and crystals: things you strike that hit everybody else ----------
export const marks = g => [...g.vents.map((v, i) => ({kind: 'vent', i, v, r: 1.2, p: V(v.x, .9, v.z)})), ...g.shards.map((v, i) => ({kind: 'shard', i, v, r: 1.1, p: V(v.x, HANG, v.z)}))].filter(m => m.v.wait <= 0)
const under = (g, m, r) => g.leeches.filter(q => q.act !== 'sink' && flat(sub(q.p, m.p)) < r)
// should this strike go for a vent instead of a machine? Only if it is close, or there is somebody standing on it
export const markFor = (g, dir, foe) => { let best = null, top = 2; const c = add(g.hero.p, up, 1.2), near = foe ? len(sub(foe.p, c)) : 99
  for (const m of marks(g)) { const d = sub(m.p, c), L = len(d); if (L > 11) continue; const n = under(g, m, 6), big = n.some(q => q.kind === 'giant' && q.act !== 'tipped'), s = (big ? 9 : n.length * 2.5) + dot(unit(V(d.x, 0, d.z)), dir) * 3 - L * .35 - (near < 4 && !big ? 4 : 0) + (foe ? 0 : 2); if (s > top) { top = s; best = m } } return best }
export const hitMarks = (g, c, reach = 3) => { let any = false; for (const m of marks(g)) if (len(sub(m.p, c)) < m.r + reach) { any = true; m.kind === 'vent' ? blow(g, m.v) : ring(g, m) } return any }
export const tip = (g, q) => { if (q.act === 'tipped') return; q.act = 'tipped'; q.at = 0; q.v = V(); say(g, 'tipped', {p: {...q.p}}) }
const thrown = (g, m, r, dmg, lift) => { const h = g.hero, c = h.chain; for (const q of under(g, m, r)) { if (q.kind === 'giant') { tip(g, q); strike(g, {kind: 'giant', q, p: {...q.p}}, dmg, up, {big: 1}) } else if (q.p.y < 18) strike(g, {kind: q.kind, q, i: 0, p: {...q.p}}, dmg, unit(V(q.p.x - m.p.x, 0, q.p.z - m.p.z)), {big: 1, up: lift}) } h.chain = Math.max(h.chain, c) }
export const blow = (g, v) => { if (v.wait > 0) return; v.wait = VENT_REST; v.at = 0; const h = g.hero, m = {p: V(v.x, 0, v.z)}; say(g, 'geyser', {p: V(v.x, .5, v.z)}); thrown(g, m, 6.2, 44, 21); h.water = Math.min(100, h.water + 15)
  if (flat(sub(h.p, m.p)) < 4 && h.p.y < 9 && ['move', 'strike', 'land', 'guard'].includes(h.st)) { h.v = V(h.v.x * .3, 23, h.v.z * .3); h.ground = false; h.st = 'move'; h.move = null; h.hop = 1; h.air = g.fuel; h.safe = Math.max(h.safe, .9) } }
const ring = (g, m) => { m.v.wait = SHARD_REST; m.v.at = 0; m.v.down = 0; say(g, 'chime', {p: m.p, i: m.i}) }
const things = (g, dt) => { for (const v of g.vents) { v.wait -= dt; v.at += dt }
  for (const [i, v] of g.shards.entries()) { v.wait -= dt; v.at += dt; if (v.at < 3 && !v.down) { v.y = HANG - Math.max(0, v.at - .28) ** 2 * 42; if (v.y <= 1.5) { v.down = 1; v.y = 1.5; say(g, 'shatter', {p: V(v.x, .5, v.z), i}); thrown(g, {p: V(v.x, 0, v.z)}, 7, 58, 12) } } else if (v.wait <= 0 && v.down) { v.down = 0; v.at = 9; v.y = HANG } } }

// ---------- the giant walker: too tough to cut on its feet. It stands on vents to drink, and that is your chance ----------
export const giantStep = (g, dt, q) => {
  const h = g.hero, d = sub(h.p, q.p), L = flat(d), u = unit(V(d.x, 0, d.z)); q.at += dt; q.lit = Math.max(0, (q.lit || 0) - dt * 5); q.v.y = 0; const slow = k => { q.v.x *= Math.exp(-dt * k); q.v.z *= Math.exp(-dt * k) }, face = (x, z, v = 3) => { q.yaw += wrap(Math.atan2(x, z) - q.yaw) * (1 - Math.exp(-dt * v)) }, act = a => { q.act = a; q.at = 0; q.done = 0 }
  if (q.act === 'tipped') { slow(6); if (q.at > 5.5) act('walk') }
  else if (q.act === 'walk') { // off to the best vent or crystal, or after you
    const spots = marks(g), to = spots.sort((a, b) => flat(sub(a.p, q.p)) + flat(sub(a.p, h.p)) * .4 - flat(sub(b.p, q.p)) - flat(sub(b.p, h.p)) * .4)[0], e = to ? sub(to.p, q.p) : d, m = flat(e), v = unit(V(e.x, 0, e.z)), stop = to ? .8 : 9; face(v.x, v.z); const k = 1 - Math.exp(-dt * 3), s = m > stop ? 6.5 : 0; q.v.x += (v.x * s - q.v.x) * k; q.v.z += (v.z * s - q.v.z) * k
    if (m <= stop + .3 && to) { act('sip'); say(g, 'sip', {p: {...q.p}}) } else if (q.at > 3.4) act(L < 13 ? 'stamp' : 'volley') }
  else if (q.act === 'sip') { slow(6); face(u.x, u.z, 2); if (q.at > 6) act(L < 13 ? 'stamp' : 'volley') }
  else if (q.act === 'stamp') { slow(5); if (!q.done && q.at > 1.1) { q.done = 1; say(g, 'stomp', {p: V(q.p.x, 0, q.p.z)}); if (L < 5) pain(g, 14, q.p, 16); g.rings.push({p: V(q.p.x, 0, q.p.z), r: 3, max: 20, v: 17, dmg: 9, push: 9}) } if (q.at > 1.9) act('walk') }
  else { slow(6); face(u.x, u.z, 5); const n = Math.floor((q.at - .8) / .24); if (q.at > .8 && n >= q.done && q.done < 4) { q.done = n + 1; shoot(g, add(q.p, V(Math.sin(q.yaw) * 4, .4, Math.cos(q.yaw) * 4)), add(h.p, V(h.v.x * .3, 1.1, h.v.z * .3)), 25) } if (q.at > 2.3) act('walk') }
  q.p = add(q.p, q.v, dt); const R = flat(q.p), E = g.edge - 6; if (R > E) { q.p.x *= E / R; q.p.z *= E / R } if (g.hasWell && R < 5.5) { q.p.x *= 5.5 / (R || 1); q.p.z *= 5.5 / (R || 1) } for (const o of g.pads) { const x = q.p.x - o.x, z = q.p.z - o.z, m = Math.hypot(x, z) || .01, r = o.r + 3; if (m < r) { q.p.x = o.x + x / m * r; q.p.z = o.z + z / m * r } } q.p.y = 3.4
  if (L < 3.4 && h.p.y < 5 && q.act !== 'tipped' && h.st === 'move') { h.p.x += u.x * (3.4 - L); h.p.z += u.z * (3.4 - L) }
}

// ---------- the flagship: nothing you have can cut it. A falling airship can ----------
const flagStep = (g, dt) => { const F = g.flag; if (!F) return; F.at += dt; F.lit = Math.max(0, F.lit - dt * 1.4)
  if (F.act === 'sink') { F.v = (F.v || 0) + 7 * dt; F.p.y -= F.v * dt; if (F.at > 3.4 && g.phase === 'fight') { g.flag = null; win(g) } return }
  F.a += dt * .085; F.p = V(Math.cos(F.a) * 42, 40 + Math.sin(g.t * .6) * .8, Math.sin(F.a) * 42); F.yaw = -F.a; if (g.scene || g.phase !== 'fight') return; F.gun = (F.gun ?? 7) - dt; if (F.gun < 0) { F.gun = g.easy ? 9 : 6; for (const k of [-1, 0, 1]) shoot(g, add(F.p, V(k * 3, -6, 0)), add(g.hero.p, V(k * 3, 1, 0)), 24) } }
export const board = (g, q) => { g.scene = {kind: 'ride', q, t: 0, v: 5, dir: V(q.dir, .15, 0), from: {...g.hero.p}}; q.act = 'ride'; q.at = 0; g.bolts = []; g.hero.line = null; g.hero.move = null; say(g, 'board', {p: {...q.p}, left: g.flag.hp}) }
const rideStep = (g, dt, i) => { const s = g.scene, q = s.q, F = g.flag, h = g.hero; s.t += dt; q.at += dt
  const to = sub(F.p, q.p), L = len(to), want = unit(to), you = V(i.x || 0, (i.up ? 1 : 0) - (i.down ? 1 : 0), i.z || 0), steer = len(you) > .2 && s.t < 8 ? add(mul(want, .3 + smooth(2, 8, s.t)), you, .9) : want
  s.dir = unit(lerp(s.dir, unit(steer), 1 - Math.exp(-dt * (s.t > 8 ? 4 : 1.9)))); s.v += (27 - s.v) * (1 - Math.exp(-dt * .9)); q.p = add(q.p, s.dir, s.v * dt); q.p.y = clamp(q.p.y, 6, 46); const r = flat(q.p); if (r > 74) { q.p.x *= 74 / r; q.p.z *= 74 / r }
  q.yaw += wrap(Math.atan2(s.dir.x, s.dir.z) - q.yaw) * (1 - Math.exp(-dt * 5)); q.tilt = -s.dir.y; h.p = lerp(s.from, add(q.p, V(0, 3.1, 0)), smooth(0, .55, s.t)); h.yaw = q.yaw; Object.assign(h, {st: 'move', at: 0, move: null, ground: s.t > .5, v: V(), safe: 1, fly: s.t < .5, line: null})
  if (L < 13) { g.scene = null; F.hp--; F.lit = 1; g.leeches.splice(g.leeches.indexOf(q), 1); Object.assign(h, {ground: false, v: V(-s.dir.x * 16, 15, -s.dir.z * 16), safe: 2.2}); say(g, 'crash', {p: lerp(q.p, F.p, .5), left: F.hp}); if (F.hp <= 0) { F.act = 'sink'; F.at = 0; for (const o of g.leeches) say(g, 'pop', {p: {...o.p}, what: o.kind}); g.leeches = []; g.bolts = [] } } }

// ---------- swords lock ----------
export const canClash = (g, q) => g.plan.ace && !g.scene && q.act === 'combo' && g.clock - (q.clashed ?? -99) > 10
export const clash = (g, q) => { q.clashed = g.clock; g.scene = {kind: 'clash', q, t: 0}; g.bolts = []; say(g, 'clash', {p: add(lerp(g.hero.p, q.p, .5), up, 1.5)}) }
const clashStep = (g, dt, i) => { const s = g.scene, q = s.q, h = g.hero; s.t += dt; const d = unit(V(q.p.x - h.p.x, 0, q.p.z - h.p.z)), mid = lerp(h.p, q.p, .5), e = 1 - Math.exp(-dt * 10); h.p = lerp(h.p, V(mid.x - d.x * 1.15, h.p.y, mid.z - d.z * 1.15), e); const to = V(mid.x + d.x * 1.15, h.p.y, mid.z + d.z * 1.15); for (const k of 'xyz') q.p[k] += (to[k] - q.p[k]) * e
  h.yaw = Math.atan2(d.x, d.z); q.yaw = q.h.yaw = h.yaw + Math.PI; h.v = V(); for (const k of 'xyz') q.v[k] = 0; Object.assign(h, {st: 'strike', move: 'l1', at: .13, hits: 9, safe: .5}); Object.assign(q.h, {st: 'strike', move: 'l2', at: .12})
  const push = s.t > .35 && (i.light || i.heavy || i.tide || i.surge); if (!push && s.t < (g.easy ? 1.5 : 3)) return; g.scene = null; h.st = 'move'; h.move = null; h.want = null; if (push || g.easy) { aceAct(q, 'reel'); q.reel = 2.5; q.v.x = d.x * 15; q.v.z = d.z * 15; g.power = Math.min(1, g.power + .2); say(g, 'clashwin', {p: add(q.p, up, 1.3)}); strike(g, {kind: 'ace', q, p: add(q.p, up, 1.2)}, 45, d, {big: 1}) } else { aceAct(q, 'circle'); q.v.x = d.x * 12; q.v.z = d.z * 12; h.v = V(-d.x * 12, 3, -d.z * 12); say(g, 'apart') } }

// ---------- the dive: it falls, and you go after it ----------
export const SHAFT = 50, startFall = (g, q) => { const h = g.hero; for (const o of g.leeches) if (o !== q) say(g, 'pop', {p: {...o.p}, what: o.kind}); g.leeches = [q]; g.bolts = []; g.rings = []; g.tides = []; g.rockets = []; q.hp = 1; q.act = 'fall'; g.phase = 'scene'; g.scene = {kind: 'fall', q, t: 0, gap: 24, h: {...h.p}, was: {...q.p}, hoops: [0, 1, 2, 3, 4, 5].map(k => ({y: 4 - k * 15, x: SHAFT + Math.sin(k * 1.9) * 5, z: Math.cos(k * 1.4) * 5}))}; Object.assign(h, {line: null, move: null, safe: 99, ground: false}); say(g, 'falling', {p: {...q.p}}) }
const fallStep = (g, dt, i) => { const s = g.scene, q = s.q, h = g.hero; s.t += dt; const u = s.t - 1.3, set = (o, p) => { o.x = p.x; o.y = p.y; o.z = p.z }; Object.assign(h, {st: 'move', move: null, fly: true, ground: false, safe: 99}); q.at += dt; Object.assign(q.h, {st: 'hurt', at: .2, move: null, ground: false, fly: false})
  if (u < 0) { const k = smooth(0, 1.3, s.t); set(q.p, add(lerp(s.was, V(SHAFT, 2, 0), k), up, Math.sin(k * Math.PI) * 9)); h.p = add(lerp(s.h, V(SHAFT, 26, 0), k), up, Math.sin(k * Math.PI) * 11); h.yaw = Math.atan2(q.p.x - h.p.x, q.p.z - h.p.z + .01); s.y = 26; h.v = V(0, -8, 0); return }
  if (!s.caught) { const a = ask(i), aim = V(SHAFT + Math.sin(u * 1.25) * 5.5, 0, Math.sin(u * .9) * 5.5), off = V(aim.x - h.p.x, 0, aim.z - h.p.z), o = flat(off), help = g.easy ? 1 : flat(a) > .2 ? .25 : .55, v = add(mul(a, 13), mul(off, 2.6 * help)); s.vy = Math.min(17, (s.vy || 6) + dt * 9); s.y -= s.vy * dt; h.p = V(h.p.x + v.x * dt, s.y, h.p.z + v.z * dt); s.off = o
    if (i.dodge && !(s.dash > 0)) { s.dash = 1.1; say(g, 'dodge') } s.dash = (s.dash || 0) - dt; s.gap -= dt * (1.1 + 2.3 * clamp(1 - o / 6) + (s.dash > .5 ? 4 : 0) + (u > 8 ? 14 : 0)); set(q.p, V(aim.x, s.y - Math.max(1.4, s.gap), aim.z)); q.yaw += dt * 1.6; q.h.yaw = q.yaw; h.yaw = Math.PI / 2; h.v = V(0, -30, 0)
    for (const p of s.hoops) if (!p.got && s.y < p.y) { p.got = Math.hypot(h.p.x - p.x, h.p.z - p.z) < 4.6 ? 2 : 1; if (p.got === 2) { s.gap = Math.max(1.4, s.gap - 1.5); g.got++; say(g, 'ring', {p: V(p.x, p.y, p.z), n: g.got}) } }
    if (s.gap <= 1.5) { s.caught = s.t; s.low = {...h.p}; say(g, 'caught', {p: {...h.p}}) } return }
  const k = (s.t - s.caught) / 4.4, e = smooth(.18, 1, k); h.p = lerp(s.low, V(0, 24, 4), e); h.p.x += Math.sin(e * Math.PI) * 14; h.v = V(0, 26 * Math.sin(clamp(e) * Math.PI), 0); set(q.p, add(h.p, V(1.7 + e * .9, -.35 * (1 - e), .3))); h.yaw = mix(Math.PI / 2, 0, e); q.yaw = h.yaw; q.h.yaw = q.yaw; if (e > .55) q.h.st = 'move'
  if (k >= 1) { g.scene = null; g.leeches = []; g.ally = friend(q.p, q.h); done(g) } }
const done = g => { g.phase = 'clear'; g.at = 0; g.hero.safe = 9; g.hero.v = V(); say(g, 'clear') }

// ---------- the ride up out of the cave, on top of the water ----------
export const startRise = g => { const h = g.hero; for (const q of g.leeches) say(g, 'pop', {p: {...q.p}, what: q.kind}); g.leeches = []; g.bolts = []; g.rings = []; g.tides = []; g.phase = 'scene'; g.scene = {kind: 'rise', t: 0, from: {...h.p}, hoops: Array.from({length: 9}, (_, k) => ({y: 38 + k * 17, x: Math.sin(k * 1.15) * 5.2, z: Math.cos(k * .8 + .6) * 5.2}))}; Object.assign(h, {line: null, move: null, safe: 99}); say(g, 'rise', {p: V(0, 1, 0)}) }
const riseStep = (g, dt, i) => { const s = g.scene, h = g.hero; s.t += dt; const u = s.t - 1.6; Object.assign(h, {st: 'move', move: null, ground: false, safe: 99, fly: true})
  if (u < 0) { h.p = lerp(s.from, V(0, 4.5, 0), smooth(0, 1.4, s.t)); h.p.y += Math.sin(clamp(s.t / 1.4) * Math.PI) * 3; h.v = V(0, 3, 0); return }
  const a = ask(i), next = s.hoops.find(p => !p.got), off = next ? V(next.x - h.p.x, 0, next.z - h.p.z) : V(-h.p.x, 0, -h.p.z), help = g.easy ? 1 : flat(a) > .2 ? .15 : .45, v = add(mul(a, 14), mul(off, 3.2 * help)); s.vy = Math.min(21, (s.vy || 5) + dt * 9); h.p = V(h.p.x + v.x * dt, h.p.y + s.vy * dt, h.p.z + v.z * dt); const r = flat(h.p); if (r > 9) { h.p.x *= 9 / r; h.p.z *= 9 / r } h.v = V(v.x, s.vy, v.z); h.yaw = Math.PI
  if (next && h.p.y > next.y) { next.got = Math.hypot(h.p.x - next.x, h.p.z - next.z) < 4.2 ? 2 : 1; if (next.got === 2) { g.got++; say(g, 'ring', {p: V(next.x, next.y, next.z), n: g.got}) } }
  if (h.p.y > 188 && !s.out) { s.out = s.t; g.shards = []; say(g, 'out') } if (s.out && s.t > s.out + .55) { g.scene = null; h.p = V(0, 0, 9); h.ground = true; h.fly = false; h.st = 'move'; done(g) } }

// ---------- the sea comes home, with you on top of it ----------
export const CREST = 5.4, startSurf = g => { const h = g.hero; g.phase = 'scene'; const a = Math.atan2(h.p.z, h.p.x); g.scene = {kind: 'surf', t: 0, a, lane: 0, y: 0, vy: 0, from: {...h.p}, boats: Array.from({length: 9}, (_, k) => ({a: a + 1.1 + k * .52, r: 41 + Math.sin(k * 2.1) * 4}))}; Object.assign(h, {move: null, safe: 99, st: 'move'}); say(g, 'surf', {p: {...h.p}}) }
const surfStep = (g, dt, i) => { const s = g.scene, h = g.hero, u = s.t += dt; s.a += dt * .43 * smooth(.2, 1.6, u); const c = Math.cos(s.a), n = Math.sin(s.a), next = s.boats.find(b => !b.got), auto = next ? clamp((next.r - 41 - s.lane) * 1.4, -8, 8) : -s.lane, m = (i.x || 0) * c + (i.z || 0) * n; s.lane = clamp(s.lane + dt * (Math.abs(m) > .15 ? m * 11 + auto * .15 : auto * (g.easy ? 1 : .5)), -6, 6)
  if ((i.jump || i.light || i.dodge) && s.y <= 0) { s.vy = 13; s.y = .01; say(g, 'jump') } if (s.y > 0) { s.y += s.vy * dt; s.vy -= 25 * dt; if (s.y <= 0) { s.y = 0; say(g, 'splashdown', {p: {...h.p}}) } }
  const R = 41 + s.lane, at = V(c * R, CREST + s.y + Math.sin(u * 2.1) * .35, n * R); h.p = lerp(s.from, at, smooth(0, 1.4, u)); if (u < 1.4) h.p.y += Math.sin(u / 1.4 * Math.PI) * 6; h.yaw = Math.atan2(-n, c); Object.assign(h, {st: 'move', move: null, ground: s.y <= 0, fly: false, v: s.y > 0 ? V(-n * 9, s.vy, c * 9) : V(), safe: 99, lean: clamp(m * .3, -.3, .3)})
  if (g.ally) { const A = s.a - .03; Object.assign(g.ally.p, V(Math.cos(A) * (R + 5), CREST - .3, Math.sin(A) * (R + 5))); g.ally.h.yaw = g.ally.yaw = h.yaw; Object.assign(g.ally.h, {st: 'move', move: null, ground: true}); Object.assign(g.ally.v, {x: 0, y: 0, z: 0}) } const B = s.a + .01; Object.assign(g.fox, {x: Math.cos(B) * (R - 7), y: CREST - .5, z: Math.sin(B) * (R - 7), yaw: h.yaw, v: 9})
  for (const b of s.boats) if (!b.got && s.a > b.a) { b.got = Math.abs(b.r - R) < 3.6 ? 2 : 1; if (b.got === 2) { g.got++; say(g, 'ring', {p: V(Math.cos(b.a) * b.r, CREST + 2, Math.sin(b.a) * b.r), n: g.got}) } } if (u > 14.5) { g.scene = null; g.phase = 'won'; say(g, 'won') } }

// ---------- Drought, on your side ----------
export const friend = (p, h) => { const o = {...p}, v = V(); return {kind: 'ace', p: o, v, yaw: 0, act: 'near', at: 0, next: 1.5, h: {...(h || {}), p: o, v, st: 'move', move: null, at: 0, ground: false, hurt: 0, fly: false, yaw: 0}} }
const allyStep = (g, dt) => { const q = g.ally; if (!q || g.scene) return; const h = g.hero, e = q.h, go = (to, k) => { for (const a of 'xyz') { const was = q.p[a]; q.p[a] += (to[a] - was) * (1 - Math.exp(-dt * k)); q.v[a] = (q.p[a] - was) / Math.max(dt, .001) } }, face = p => { e.yaw += wrap(Math.atan2(p.x - q.p.x, p.z - q.p.z) - e.yaw) * (1 - Math.exp(-dt * 9)); q.yaw = e.yaw }; q.at += dt; q.next -= dt
  if (g.phase !== 'fight') { e.st = 'move'; e.move = null; const s = Math.sin(h.yaw), c = Math.cos(h.yaw); go(V(h.p.x + c * 2.6, h.p.y, h.p.z - s * 2.6), 4); e.yaw += wrap(h.yaw - e.yaw) * dt * 5; e.ground = h.ground; return }
  if (q.act === 'near') { e.st = 'move'; e.move = null; const a = g.t * .5, y = g.sky ? h.p.y + 1 : 0; go(V(h.p.x + Math.sin(a) * 6, y, h.p.z + Math.cos(a) * 6), 3); e.ground = !g.sky && q.p.y < .3; e.fly = g.sky; face(add(q.p, q.v)); if (q.next < 0) { const o = targets(g).filter(o => o.kind !== 'hauler').sort((a, b) => len(sub(a.p, q.p)) - len(sub(b.p, q.p)))[0]; if (o) { q.act = 'leap'; q.at = 0; q.o = o } else q.next = 1 } }
  else if (q.act === 'leap') { const o = targets(g).find(o => o.kind === q.o.kind && o.i === q.o.i && o.q === q.o.q); if (!o) { q.act = 'near'; q.next = .6; return } const d = unit(sub(o.p, q.p)), to = add(add(o.p, d, -(o.r + 1.3)), V(0, -1.2, 0)); to.y = Math.max(0, to.y); go(to, 11); face(o.p); e.ground = false; e.fly = true; e.st = 'move'; if (q.at > .4) { q.act = 'cut'; q.at = 0; q.hit = 0; e.st = 'strike'; e.move = 'l4'; e.at = .12 } }
  else { e.at += dt; e.st = 'strike'; if (!q.hit && e.at > .32) { q.hit = 1; const o = targets(g).find(o => o.kind === q.o.kind && o.i === q.o.i && o.q === q.o.q), c = [h.chain, h.chainT, g.power, h.water]; if (o) strike(g, o, 22, unit(sub(o.p, q.p)), {big: 1, up: 4}); [h.chain, h.chainT, g.power, h.water] = c } if (e.at > .8) { q.act = 'near'; q.next = 1.6; e.move = null } } }

// ---------- Surge: fill it by fighting well, then let it go ----------
export const surge = g => { const h = g.hero; if (g.power < 1 || h.surge > 0) return false; g.power = 0; h.surge = 8; h.hp = Math.min(g.max, h.hp + 25); h.water = 100; say(g, 'surge', {p: add(h.p, up, 1.2)}); const c = add(h.p, up, 1.2); for (const o of targets(g)) if (len(sub(o.p, c)) < 10 + o.r) strike(g, o, 26, unit(sub(o.p, c)), {big: 1, up: 12}); return true }
export const flood = g => { const t = g.titan; if (t.open) return; t.short = 1; t.pull = 0; say(g, 'flood', {p: {...t.tip}}); fall(g) }

export const SCENE = {ride: rideStep, clash: clashStep, fall: fallStep, rise: riseStep, surf: surfStep}
export const ideasStep = (g, dt) => { things(g, dt); flagStep(g, dt); allyStep(g, dt); g.hero.surge = Math.max(0, (g.hero.surge || 0) - dt) }
