// Flocks of light machines that go down in one hit. Shared by Allnight and Sixty Seconds. No drawing in here.
import {V, add, dist, wrap, len, spawn, struck, pop} from './rules.mjs'
const say = (g, id, more = {}) => g.events.push({id, ...more})
export const bugs = g => g.foes.filter(q => q.bug && q.hp > 0)
export const rail = {path: null} // the ride at The Falls puts its river here
// ---------- flocks ----------
// each flock circles you together, then the whole flock pours straight through where you are
export const flock = (g, from, N, more = {}) => { const f = {c: V(from.x, from.y, from.z), v: V(), a: g.rnd() * 6.283, st: 'come', t: 0, wait: 2.2 + g.rnd() * 1.6, turn: g.rnd() < .5 ? 1 : -1}; (g.flocks ||= []).push(f); for (let i = 0; i < N; i++) spawn(g, i % 4 ? 'dart' : 'claw', V(from.x + (g.rnd() - .5) * 22, from.y + (g.rnd() - .5) * 16, from.z + (g.rnd() - .5) * 14), {bug: 1, hp: 10, max: 10, who: g.hero, flock: f, n: i, ...more}); g.bugStep = bugStep; g.mow = 1; say(g, 'swarm', {p: from, n: N}); return f }
// keep the air full: a new flock comes out of `from` whenever there is room for one
export const keepFull = (g, dt, from, most, N) => { if ((g.flockT = (g.flockT ?? .8) - dt) > 0) return; g.flockT = .5; if (bugs(g).length <= most - N) { flock(g, from, N); g.flockT = 1.6 } }
export const flocks = (g, dt) => { const h = g.hero; if (!g.flocks) return; g.flocks = g.flocks.filter(f => { if (!g.foes.some(q => q.flock === f && q.hp > 0)) return false; f.t += dt; const R = g.ring || 40, x = f.c.x - h.p.x, z = f.c.z - h.p.z
  if (f.st === 'dive') { f.c = add(f.c, f.v, dt); if (f.t > 1.5) { f.st = 'come'; f.t = 0; f.wait = 1.4 + g.rnd() * 1.6; f.a = Math.atan2(x, z) } }
  else { f.a += dt * 1.15 * f.turn; const to = V(h.p.x + Math.sin(f.a) * R, h.p.y + 7 + Math.sin(g.t * .9 + f.a) * 6, h.p.z + Math.cos(f.a) * R), d = V(to.x - f.c.x, to.y - f.c.y, to.z - f.c.z), l = len(d) || 1, s = Math.min(l * 3, 105); f.c = add(f.c, V(d.x / l, d.y / l, d.z / l), s * dt); g.air?.(f.c); if (l < 22 && f.t > f.wait && h.st !== 'dead') { const e = V(h.p.x - f.c.x, h.p.y - f.c.y, h.p.z - f.c.z), m = len(e) || 1; f.st = 'dive'; f.t = 0; f.v = V(e.x / m * 68, e.y / m * 68, e.z / m * 68); say(g, 'swoop', {p: f.c}) } } return true }) }
export const bugStep = (g, q, dt) => { const h = g.hero; if (q.st !== 'hunt') { q.st = 'hunt'; q.at = 0 } let to
  if (q.slot) { const s = q.slot, r = (g.night.way || rail.path)(s.s); to = V(r.x + r.rx * s.x, (r.y || 0) + s.y + Math.sin(g.t * 3 + q.n) * 1.4, r.z + r.rz * s.x); q.p = to; q.v = V(-r.fx * 30, 0, -r.fz * 30); q.yaw = Math.atan2(-r.fx, -r.fz); if (s.s < g.night.s - 14) q.hp = 0; return }
  const f = q.flock, k = q.n * 2.4, w = f.st === 'dive' ? 7 : 12; to = V(f.c.x + Math.sin(g.t * 2.1 + k) * w, f.c.y + Math.sin(g.t * 1.7 + k * 1.7) * w * .6, f.c.z + Math.cos(g.t * 1.9 + k * 1.3) * w); const d = V(to.x - q.p.x, to.y - q.p.y, to.z - q.p.z), l = len(d) || 1, s = Math.min(l * 5, 125), e = 1 - Math.exp(-dt * 6); q.v = V(q.v.x + (d.x / l * s - q.v.x) * e, q.v.y + (d.y / l * s - q.v.y) * e, q.v.z + (d.z / l * s - q.v.z) * e); q.p = add(q.p, q.v, dt); const y = (g.world ? g.world.ground(q.p.x, q.p.z) : 0) + 3; if (q.p.y < y) { if (y - q.p.y > 12) q.p.z += dt * 90; else q.p.y = y } else if (g.world?.inside(q.p)) q.p.y += dt * 110
  if (len(q.v) > 4) q.yaw = wrap(q.yaw + wrap(Math.atan2(q.v.x, q.v.z) - q.yaw) * (1 - Math.exp(-dt * 9)))
  // one that reaches you stings a little and is gone
  if (f.st === 'dive' && !(g.stung > g.t) && dist(q.p, h.p) < 4.6 && struck(g, h, 3, null, q)) { g.stung = g.t + .3; q.hp = 0; g.calm = 0; say(g, 'kill', {p: q.p, kind: q.kind, by: 'self', v: q.v, bug: 1}) } }
// everything light within reach goes down with one swing. At full speed you go straight through them
export const mow = (g, p, r) => { let n = 0; for (const q of g.foes) if (q.bug && q.hp > 0 && dist(q.p, p) < r) { pop(g, q); n++ } return n }
