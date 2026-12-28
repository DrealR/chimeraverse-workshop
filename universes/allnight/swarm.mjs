// Swarms: flocks of light machines that go down in one hit. You cut through them in chains. No drawing in here.
// And the ride at the end of The Falls: you sit on the front of the gold wave and smash everything in the river, all the way to the sea.
import {V, add, dist, clamp, wrap, len, spawn, struck, pop, aimDir} from './rules.mjs'
import {along, RUN} from './island.mjs'
const say = (g, id, more = {}) => g.events.push({id, ...more})
import {flock, keepFull, flocks, bugStep, mow, rail} from './flock.mjs'
export {flock, keepFull, flocks, mow}
// ---------- the ride ----------
export const DAMS = [620, 1240, 1800], END = RUN - 60, HOP = [930, 1010]
// the middle of the river with its corners rounded, which way it runs (f), and which way is right (r)
export const path = s => { const a = along(Math.max(0, s - 50)), b = along(s + 50), x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, fx: x / l, fz: z / l, rx: -z / l, rz: x / l} }
rail.path = path
export const SHAPES = [(i, N) => [0, (i / (N - 1) - .5) * 40, 15], (i, N) => { const a = i / (N - 1) * Math.PI; return [0, Math.cos(a) * 20, 12 + Math.sin(a) * 17] }, i => [i * 9, Math.sin(i * .8) * 17, 18 + Math.cos(i * .8) * 6], i => [(i >> 1) * 13, i % 2 ? 12 : -12, 15 + (i >> 1) * 2], (i, N) => { const u = i - (N - 1) / 2; return [Math.abs(u) * 10, u * 4.6, 16 + Math.abs(u) * 1.5] }]
export const startRide = g => { const n = g.night, h = g.hero; n.st = 'ride'; n.t = 0; n.s = 30; n.sp = 60; n.x = 0; n.y = 22; n.next = 190; n.row = 0; n.dams = DAMS.map((s, i) => ({s, i, st: 'up', t: 0, k: 0, shots: 0})); n.smashed = 0; g.flocks = null; g.foes.length = 0; g.bolts.length = 0; g.clear = null; g.slide = slide; g.bugStep = bugStep; h.st = 'move'; h.to = null; h.foot = h.ground = false; h.hp = 100; const r = path(n.s); h.p = V(r.x, 22, r.z); n.turn = Math.atan2(-r.fx, -r.fz); say(g, 'ride') }
const slide = (g, h, dt, I) => { const n = g.night, was = h.p; if (n.st !== 'ride') return
  n.sp += (125 + n.smashed * 16 + (I.boost ? 22 : 0) - n.sp) * (1 - Math.exp(-dt * 1.5)); n.s += n.sp * dt; const r = path(n.s), a = h.aim, side = a.x * r.rx + a.z * r.rz; h.wait2 = Math.max(0, (h.wait2 || 0) - dt); h.cut = Math.max(0, (h.cut || 0) - dt)
  // look where you want to go. The river itself turns you, so doing nothing still keeps you on it
  n.vx = (n.vx || 0) + (clamp(side * 1.6, -1, 1) * 62 + I.x * 58 - n.x * 1.3 - (n.vx || 0)) * (1 - Math.exp(-dt * 7)); if (I.dodge && !h.wait2) { h.st = 'dodge'; h.at = 0; h.wait2 = .5; h.safe = .5; n.vx = (Math.sign(I.x || n.vx) || 1) * 130; say(g, 'dodge', {p: h.p}) }
  n.x += n.vx * dt; if (Math.abs(n.x) > 25) { n.x = 25 * Math.sign(n.x); n.vx = 0 } const lift = n.s > HOP[0] - 60 && n.s < HOP[1] + 30 ? 30 : 0; n.y += (Math.max(lift, 15 + clamp(a.y + .16, -.05, .5) * 50) - n.y) * (1 - Math.exp(-dt * 4))
  h.p = V(r.x + r.rx * n.x, n.y + Math.sin(g.t * 5) * .5, r.z + r.rz * n.x); h.v = V((h.p.x - was.x) / dt, (h.p.y - was.y) / dt, (h.p.z - was.z) / dt); n.turn = Math.atan2(-r.fx, -r.fz); h.yaw = Math.atan2(h.v.x, h.v.z); h.lean += (clamp(n.vx / 90, -.7, .7) - h.lean) * (1 - Math.exp(-dt * 8)); h.jet += ((h.st === 'strike' ? 0 : 1) - h.jet) * (1 - Math.exp(-dt * 18)); h.fly = true; h.foot = false
  if (h.st === 'dead' || h.st === 'hurt' || h.st === 'zip' || h.st === 'strike' && h.at > .3 || h.st === 'dodge' && h.at > .36) h.st = 'move'
  if ((I.strike || I.hold) && !h.cut) { h.cut = .24; h.st = 'strike'; h.at = 0; h.move = ['a1', 'a2'][h.combo++ % 2]; h.done = 1; h.to = null; say(g, 'swing', {name: h.move}); mow(g, add(h.p, V(r.fx, 0, r.fz), 12), 21); for (const d of n.dams) if (d.st === 'up' && d.s - n.s < 95) d.hit = 1 }
  if (I.surge && h.surge >= 100) { h.surge = 0; h.dry = .5; h.safe = 1; h.st = 'strike'; h.at = 0; h.move = 'whirl'; h.done = 1; say(g, 'surge', {p: h.p}); say(g, 'boom', {p: h.p}); mow(g, h.p, 120); for (const d of n.dams) if (d.st === 'up' && d.s - n.s < 120) d.hit = 1 }
  h.dry = Math.max(0, (h.dry || 0) - dt); mow(g, h.p, 8.5) }
export const ride = (g, dt) => { const n = g.night, h = g.hero; g.calm = 0; n.gush = n.s + 130; h.safe = Math.max(h.safe, 0)
  // a new shape of machines every so often, never right on a dam
  while (n.next < n.s + 380 && n.next < END - 60) { const S = SHAPES[n.row % SHAPES.length], N = g.squad ? 12 : 10; if (!DAMS.some(d => n.next > d - 75 && n.next < d + 45)) for (let i = 0; i < N; i++) { const [s, x, y] = S(i, N), r = path(n.next + s); spawn(g, i % 3 ? 'dart' : 'claw', V(r.x + r.rx * x, y, r.z + r.rz * x), {bug: 1, hp: 10, max: 10, who: h, n: i, slot: {s: n.next + s, x, y: y + (n.next > HOP[0] - 40 && n.next < HOP[1] + 20 ? 16 : 0)}}) } n.row++; n.next += 74 }
  for (const d of n.dams) { d.t += dt; if (d.st !== 'up') continue; const off = d.s - n.s, r = path(d.s); if (off < 330 && !d.met) { d.met = 1; say(g, 'dam', {i: d.i}) }
    // it shoots at you on the way in
    if (d.shots < 2 && off < 290 - d.shots * 90) { d.shots++; const p = V(r.x, 24, r.z), t = off / (n.sp + 70), q = path(n.s + n.sp * t), x = n.x + n.vx * t * .3; for (const e of [-15, 0, 15]) { const to = V(q.x + q.rx * (x + e), n.y + 1, q.z + q.rz * (x + e)); g.bolts.push({p: V(p.x, p.y, p.z), v: V((to.x - p.x) / t, (to.y - p.y) / t, (to.z - p.z) / t), dmg: 6, by: {kind: 'dam'}, t: t + .4}) } say(g, 'gunfire', {p}) }
    if (off < 7) { d.st = 'gone'; d.t = 0; n.smashed++; for (const b of g.bolts) b.t = 0; mow(g, h.p, 90); if (d.hit) { n.sp += 70; h.hp = 100; h.surge = Math.min(100, h.surge + 40) } else { n.sp *= .45; struck(g, h, 10, null, null) } say(g, 'dambreak', {p: V(r.x, 20, r.z), i: d.i, hit: !!d.hit, left: 3 - n.smashed}) } }
  if (n.s >= END) { n.st = 'flood'; n.t = 0; n.time = g.t; g.slide = null; g.foes.length = 0; g.bolts.length = 0; const r = path(END); say(g, 'sea', {p: V(r.x, 4, r.z)}) } }
