// After the shield holds: the shot bounced back and the carrier is stunned. Break its engines, break its core, then fly straight through it.
// No drawing in here. The shield is under you like a floor, and there is no clock and no way to lose, except in Endless.
import {V, add, sub, dist, clamp, len, spawn, shoot, say, shipPoint} from './rules.mjs'
import {flock, flocks, bugs} from './flock.mjs'
import {startSight, endSight} from './sight.mjs'
import {bring, bossOf, bossStart, bossStep, hulls, HOME, DOME} from './bosses.mjs'
export const AT = HOME, CORE = V(0, 14, 26), R = DOME.R, TOPS = DOME.TOPS, FROM = 150, TO = -210
export const inFinale = g => ['break', 'core', 'ram', 'won'].includes(g.sixty?.st)
// how high the shield is over a spot
export const domeAt = p => TOPS * Math.sqrt(Math.max(0, 1 - (p.x * p.x + p.z * p.z) / (R * R)))
// outside the hull, or pushed to just outside it. k makes it bigger or smaller
export const clearHull = (g, p, k = 1) => { const s = g.ship; if (!s || g.sixty.st === 'ram' || g.sixty.st === 'won') return p; for (const H of hulls(g)) { const c = Math.cos(H.yaw), n = Math.sin(H.yaw), w = sub(p, H.p), d = V(w.x * c - w.z * n, w.y, w.x * n + w.z * c), [a, b, l] = H.size, e = Math.hypot(d.x / a, (d.y - 3) / b, d.z / l) / k; if (e >= 1 || e < .01) continue; const x = d.x / e, z = d.z / e; p = V(H.p.x + x * c + z * n, H.p.y + 3 + (d.y - 3) / e, H.p.z - x * n + z * c) } return p }
export const startFinale = g => { const s = g.sixty, h = g.hero; endSight(g); if (!g.ship) bring(g); const S = g.ship, k = s.long ? s.wave / 5 | 0 : 0, more = 1 + k * .15; s.more = more; Object.assign(s, {st: 'break', at: 0, gun: 2.4, next: 1.2, power: 1, up: true}); Object.assign(s, {wall: false, b: null, slips: 0}); Object.assign(g, {soft: s.long ? .5 + k * .22 : .4, over: false, long: 1e9, top: 520, bolts: [], lances: [], fox: null, flocks: null, shipBrain: hold, clear: p => clearHull(g, p, 1.12)})
  Object.assign(S, {p: V(AT.x, AT.y, AT.z), v: V(), yaw: 0, tip: .05, hp: 1, st: 'stun'}); g.foes = g.foes.filter(q => q === S || q.kind === 'engine' && q.hp > 0); if (!g.foes.includes(S)) g.foes.push(S)
  for (const q of g.foes) if (q.kind === 'engine') { q.shut = false; q.armor = undefined; q.hp = q.max = Math.round(68 * more); q.boss = 1; q.part = 'pod'; q.p = shipPoint(S, q.o) } s.left = pods(g); bossStart(g)
  for (const m of g.mates) { m.p = V((m.i - 1) * 24, 370, 130); m.v = V(); m.st = 'move'; m.tgt = null }
  Object.assign(h, {p: V(0, 372, 112), v: V(0, 0, -50), yaw: Math.PI, st: 'move', to: null, last: null, hp: 100, hits: 0, edge: 0, want: 0}); h.surge = Math.max(h.surge, 50); say(g, 'open', {left: s.left}) }
// you hit a part from the side that faces away from the hull
const outside = (g, q) => { if (bossOf(g).id === 'carrier') return V(Math.sign(q.o.x) * .84, .34, .42); const c = q.ship || g.ship, d = sub(q.p, c.p), l = Math.hypot(d.x, d.z) || 1; return V(d.x / l * .9, bossOf(g).id === 'moth' ? -.12 : .38, d.z / l * .9) } // under the wing, never behind it
const pods = g => g.foes.filter(q => q.kind === 'engine' && q.hp > 0).length
const hold = (g, S, dt) => { const s = g.sixty, w = s.st === 'ram' ? .3 : 1; S.v = V(); S.p = V(AT.x + Math.sin(g.t * .7) * 3 * w, AT.y + Math.sin(g.t * 1.1) * 2.5 * w, AT.z); S.tip = .05 + Math.sin(g.t * .8) * .02 * w; S.at += dt; if (s.st === 'break' || s.st === 'core') bossStep(g, S, dt) }
// what to fly at when nothing is close
export const goal = g => { const s = g.sixty; if (s.st === 'core' && s.core) return s.core.p; if (s.st !== 'break') return null; let b = null, bd = 1e9; for (const q of g.foes) if (q.kind === 'engine' && q.hp > 0 && !q.shut) { const d = dist(q.p, g.hero.p); if (d < bd) { bd = d; b = q.p } } return b }
export const finale = (g, dt) => { const s = g.sixty, h = g.hero, S = g.ship; s.at += dt; g.calm = 0; flocks(g, dt)
  if (s.st === 'break' || s.st === 'core') { // the shield holds you up, the hull keeps you out
    const y = domeAt(h.p) + 9; if (h.p.y < y) { h.p.y = y; if (h.v.y < 0) h.v.y = 0; if (!(s.rip > g.t)) { s.rip = g.t + .8; say(g, 'ripple', {p: h.p}) } } if (h.st === 'move') h.p = clearHull(g, h.p, .86)
    // you fight from the open side of whatever you are breaking, so nothing hides you
    { const q = h.to; if (q?.part && q.hp > 0 && h.st === 'strike' && dist(q.p, h.p) < 45) { const d = q.part === 'core' ? V(.35, .42, .84) : outside(g, q), to = add(q.p, d, q.r + 5), k = 1 - Math.exp(-dt * 14); h.p = add(h.p, sub(to, h.p), k) } }
    if ((s.next -= dt) < 0) { const [most, gap] = bossOf(g).bugs; s.next = gap; if (bugs(g).length < most) flock(g, shipPoint(S, V(0, -14, 20)), g.squad ? 12 : 8) }
    if ((s.gun -= dt) < 0 && h.st !== 'dead') { s.gun = s.st === 'core' ? 1.9 + (bossOf(g).id === 'carrier' ? 0 : .7) : bossOf(g).guns; const p = shipPoint(S, V(0, -8, 54)), t = dist(p, h.p) / 105, to = add(h.p, h.v, t * .5), d = sub(to, p), l = len(d) || 1; for (const k of [-.16, 0, .16]) { const c = Math.cos(k), n = Math.sin(k); shoot(g, p, V((d.x * c + d.z * n) / l * 105, d.y / l * 105, (d.z * c - d.x * n) / l * 105), 6, {kind: 'gun'}) } say(g, 'fan', {p}) } }
  if (s.st === 'break') { const n = pods(g); if (n < s.left) { s.left = n; s.next = Math.min(s.next, .6); h.hp = 100 } if (!n && s.b?.twins && s.b.dock < 1) return; if (!n && !s.wall) { if (h.st !== 'dead') { s.wall = true; g.flocks = null; startSight(g, 'wall') } } else if (!n) { s.st = 'core'; s.at = 0; s.core = spawn(g, 'vault', shipPoint(S, CORE), {boss: 1, part: 'core', r: 7, hp: 136 * s.more, max: 136 * s.more}); say(g, 'coreopen', {p: s.core.p}) } }
  else if (s.st === 'core') { const q = s.core; q.p = shipPoint(S, CORE); if (q.hp <= 0 && s.b?.cores > 1) { s.b.cores--; s.wall = false; s.st = 'break'; s.at = 9; g.flocks = null; g.foes = g.foes.filter(o => o !== q); say(g, 'secondcore', {p: q.p}) } else if (q.hp <= 0) { s.st = 'ram'; s.duck = 0; s.b && (s.b.waves = []); s.at = 0; s.go = 0; s.held = 1; g.foes = g.foes.filter(o => o === S); g.flocks = null; g.bolts = []; g.fox = null; g.slide = ram; h.hp = h.surge = 100; h.to = null; say(g, 'ramready', {p: q.p}) } }
  else if (s.st === 'won' && s.at > 7.5 && !g.over) { g.over = true; say(g, 'over') } }
// you back off to a clean line. Then one strike, and you go in the nose and out the tail
const ram = (g, h, dt, I) => { const s = g.sixty, S = g.ship, e = k => 1 - Math.exp(-dt * k), was = h.p; h.st = 'move'; h.fly = true; h.foot = false; h.lean *= 1 - e(5)
  if (s.st === 'won') { h.v = V(0, 0, h.v.z * Math.exp(-dt * 2.6)); h.p = add(h.p, h.v, dt); h.p.y += (AT.y + 6 - h.p.y) * e(2); h.jet += (0 - h.jet) * e(6); return }
  if (!s.go) { const to = V(0, AT.y + 8, AT.z + FROM); h.p = add(h.p, sub(to, h.p), e(4)); h.v = V(0, 0, -4); h.yaw = Math.PI; h.jet += (0 - h.jet) * e(10); if (!I.strike && !I.hold) s.held = 0; if (s.at > .9 && (I.strike || I.hold && !s.held) || s.at > 4.5) { s.go = 1; s.at = 0; s.z = h.p.z; say(g, 'ram', {p: h.p}) } return }
  h.v = V(0, 0, -(70 + Math.min(1, s.at * 2.2) ** 2 * 270)); h.jet += (1 - h.jet) * e(20); h.p = V(h.p.x * (1 - e(8)), h.p.y + (S.p.y + 2 - h.p.y) * e(8), was.z + h.v.z * dt); h.yaw = Math.PI; const z = h.p.z - S.p.z
  if (z < 62 && s.go < 2) { s.go = 2; say(g, 'pierce', {p: V(h.p.x, h.p.y, h.p.z)}) } if (z < -56 && s.go < 3) { s.go = 3; say(g, 'through', {p: V(h.p.x, h.p.y, h.p.z)}); S.hp = 0; g.score += 2500; s.st = 'won'; s.at = 0; s.wreck = V(S.p.x, S.p.y, S.p.z); say(g, 'carrierdown', {p: s.wreck}) } }
