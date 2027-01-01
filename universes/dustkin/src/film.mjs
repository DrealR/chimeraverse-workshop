// Your best moments, kept while you race and shown again with real film cameras. Nothing is drawn here.
// The race keeps the last few seconds. When something great happens those seconds are saved as a shot. At the end the best ones are the film.
import {clamp, mix, smooth} from './track.mjs'
const CAR = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'wheel', 'squash', 'sp', 'out', 'outMax', 'flip', 'spin', 'airT', 'boost', 'push', 'vx', 'vy', 'vz', 'charge', 'wing', 'drift', 'heat', 'knock', 'safe'], F = CAR.length, TURN = new Set(['yaw', 'pitch', 'roll']), JUMP = new Set(['out', 'flip', 'spin'])
const WORLD = ['hill', 'ice', 'city', 'herd', 'duel', 'whale', 'maw', 'over', 'trees', 'rocks', 'logs', 'whirls', 'drops', 'rings', 'bombs', 'line', 'jumped', 'photo', 'clock', 't']
const PRE = 1.5, POST = 1.8, KEEP = 5.4, TICK = 1 / 30
// how good a moment is. 0: not worth a shot
const WORTH = {pile: e => 6 + e.n, smash: e => e.big ? 4.5 : 0, payback: () => 8, yank: () => 9, fling: () => 9, strike: e => 5 + e.n, bust: () => 6, dodge: () => 8, launch: () => 7.5, jump: () => 7, wreck: () => 3, close: e => e.n > 2 ? 3 + e.n : 0, spring: e => e.big ? 5 : 0, perfect: e => e.n > 1 ? 4 + e.n : 0, trick: () => 3, saved: () => 5.5, settled: () => 5, lead: () => 6, finish: () => 6.5, traffic: e => e.head ? 4 : 0, gored: () => 4}
export const TITLE = {pile: 'Pileup', smash: 'Sent flying', payback: 'Payback', yank: 'Out of the sky', fling: 'Goodbye, bear', strike: 'Strike', bust: 'Night patrol, good night', dodge: 'Nerves', launch: 'Over the roadblock', jump: 'The big jump', wreck: 'Heads down', close: 'Thread the needle', spring: 'Whale bounce', perfect: 'Perfect landing', trick: 'All the way around', saved: 'Back on board', settled: 'Faster than a mountain', lead: 'Into the lead', finish: 'The line', traffic: 'Wrong side', gored: 'He got us'}
const flat = e => { const o = {k: e.k}; for (const k in e) { const v = e[k]; if (v && typeof v === 'object') { if (v.grid && v.hp !== undefined) o['@' + k] = v.i; else { const q = {}; for (const j in v) if (typeof v[j] !== 'object') q[j] = v[j]; else if (v[j]?.grid) q['@' + j] = v[j].i; o[k] = q } } else o[k] = v } return o }
const whole = (v, cars) => { if (!v || typeof v !== 'object') return v; const o = {}; for (const k in v) k[0] === '@' ? o[k.slice(1)] = cars[v[k]] : o[k] = whole(v[k], cars); return o }
const copy = v => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(copy); if (v.grid && v.hp !== undefined) return {car_: v.i}; const o = {}; for (const k in v) { const q = v[k]; o[k] = q && typeof q === 'object' ? copy(q) : q } return o }
const back = (v, cars) => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = back(v[i], cars); return v } if (v.car_ !== undefined) return cars[v.car_]; for (const k in v) if (v[k] && typeof v[k] === 'object') v[k] = back(v[k], cars); return v }
export const makeTape = () => {
  const ring = [], T = {shots: [], wait: null, ring}; let last = -9, lead = 99
  const save = () => { const w = T.wait; T.wait = null; const fr = ring.filter(f => f.t >= w.t - PRE && f.t <= w.end); if (fr.length < 20) return; T.shots.push({...w, fr}); T.shots.sort((a, b) => b.worth - a.worth); const seen = {}; T.shots = T.shots.filter(s => (seen[s.k] = (seen[s.k] || 0) + 1) < (s.k === 'finish' ? 2 : 3)).slice(0, 4) }
  // every step of the race comes through here
  T.add = g => {
    if (g.st !== 'race' && g.st !== 'over') return
    const ev = [...g.ev]; for (const e of ev) if (e.k === 'pass' && g.me.place === 1 && lead > 1 && g.clock > 12) ev.push({k: 'lead', car: e.car}); lead = g.me.place
    if (g.t - last >= TICK || ev.length) { const c = new Float32Array(g.cars.length * F); g.cars.forEach((o, i) => CAR.forEach((k, j) => { c[i * F + j] = +o[k] || 0 })); const w = {}; for (const k of WORLD) w[k] = copy(g[k]); ring.push({t: g.t, c, w, ev: ev.map(flat)}); last = g.t; while (ring.length && ring[0].t < g.t - KEEP) ring.shift() }
    for (const e of ev) { const worth = WORTH[e.k]?.(e) || 0; if (!worth) continue; if (!T.wait || worth > T.wait.worth) T.wait = {k: e.k, t: g.t, worth, car: e.car?.i ?? null, n: e.n, end: g.t + (e.k === 'jump' || e.k === 'launch' ? 2.6 : POST)} }
    if (T.wait && g.t >= T.wait.end) save()
  }
  // the race is over: the best three in the order they happened
  T.done = () => { if (T.wait) save(); return T.shots.slice(0, 3).sort((a, b) => a.t - b.t) }
  return T
}
// puts a race, with its cars, back to one moment of a shot. Gives back what happened since the moment before
export const show = (g, s, t, from = t) => {
  const fr = s.fr; let i = 0; while (i < fr.length - 2 && fr[i + 1].t <= t) i++; const A = fr[i], B = fr[i + 1], f = clamp((t - A.t) / Math.max(1e-4, B.t - A.t))
  g.cars.forEach((o, n) => { CAR.forEach((k, j) => { const a = A.c[n * F + j], b = B.c[n * F + j]; o[k] = JUMP.has(k) && b > a ? b : TURN.has(k) ? a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f : mix(a, b, f) }); o.ground = o.airT <= 0; o.atk = null })
  for (const k of WORLD) if (k in A.w) g[k] = back(copy(A.w[k]), g.cars)
  if (g.city && B.w.city) for (const q of g.city.cars) { const n = B.w.city.cars.find(o => o.id === q.id); if (n) for (const k of ['z', 'd', 'y', 'spin', 'yaw']) q[k] = mix(q[k], n[k], f) }
  const ev = []; for (const q of fr) if (q.t > from && q.t <= t) for (const e of q.ev) ev.push(whole(e, g.cars)); return ev
}
export const span = s => [s.fr[0].t, s.fr[s.fr.length - 1].t]
// how fast time goes: almost real, and slow where it happens
export const pace = (s, t) => { const d = t - s.t, long = s.k === 'jump' || s.k === 'launch'; return mix(.95, .24, smooth(-.3, -.05, d) * (1 - smooth(long ? .9 : .42, long ? 1.4 : .75, d))) }
// which camera: wheel (low, at the back wheel), front (ahead, looking back), side (standing at the road), line (at the finish)
export const angle = (s, t) => { const d = t - s.t; if (s.k === 'finish') return d < -.55 ? 'wheel' : 'line'; if (s.k === 'jump' || s.k === 'launch') return d < .12 ? 'wheel' : d < 1.2 ? 'side' : 'front'; return d < -.4 ? 'wheel' : d < .8 ? 'front' : 'side' }
