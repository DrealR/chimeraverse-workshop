// The start screen's flight, with nothing drawn: the jet shows off by itself, and flies where you point the moment you steer.
import {DEEP, clamp, mix, smooth, wrap, ease} from './rules.mjs'
const SPEED = 48, R = 260, BASE = DEEP + 5.4, TAU = Math.PI * 2, bump = u => Math.sin(Math.PI * u), wave = u => Math.sin(TAU * u)
const keys = (u, K) => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return mix(K[i - 1][1], K[i][1], smooth(K[i - 1][0], K[i][0], u)); return K.at(-1)[1] }
// each trick: seconds long, and where it puts the jet: r to its right, y up, f forward. every one starts and ends at rest
const TRICKS = {
  sweep: [4, u => ({r: 6 * wave(u), y: 1.6 * bump(u) ** 2, f: 2 * bump(u) ** 2})],
  roll: [1.9, u => ({y: 1.5 * bump(u) ** 2, r: 0, f: 2 * bump(u) ** 2, roll: TAU * smooth(.1, .9, u)})],
  skim: [4.4, u => ({y: -4.2 * smooth(0, .25, u) * (1 - smooth(.72, 1, u)), r: 4 * wave(u) * bump(u), f: 3 * bump(u) ** 2})],
  loop: [3, u => { const a = TAU * smooth(0, 1, u), k = 3.1; return {y: k * (1 - Math.cos(a)), f: k * Math.sin(a), r: 0, nose: -a} }],
  dive: [4.2, u => ({y: keys(u, [[0, 0], [.18, 2.4], [.42, -9.6], [.56, -9.6], [.78, 5], [1, 0]]), r: 0, f: 0})],
  weave: [3.6, u => ({r: 4.5 * Math.sin(TAU * 2 * u) * bump(u), y: 0, f: 0})]
}
const ORDER = ['roll', 'sweep', 'loop', 'skim', 'dive', 'weave'], CALM = ['sweep']
// where the camera sits around the jet while it shows off: 0 is behind it, half a turn is in front
const VIEWS = [2.25, 1.5, .75, -.6, -1.4, -2.2, -1.4, -.6, .75, 1.5]
export const newShow = () => ({q: 0, n: 0, u: -.35, aim: {x: 0, y: 0}, at: {x: 0, y: 0}, v: {x: 0, y: 0}, free: 0, mine: 0, spin: 0, way: 1, view: 0, az: VIEWS[0], jet: null, cam: null, was: null, splash: 0})
export const point = (s, x, y) => { s.aim.x = clamp(x, -1, 1); s.aim.y = clamp(y, -1, 1); s.free = 3.5 }
export const spin = s => { if (s.spin) return false; s.spin = 1e-4; s.way = s.v.x < -1 ? -1 : 1; s.free = Math.max(s.free, 1.4); return true }
// i: {x, y} from keys or a stick. wide: how far the jet may go to each side and still be seen
export const fly = (s, dt, i, wide = 6.5, calm = false) => {
  if (Math.hypot(i.x, i.y) > .15) point(s, s.aim.x + i.x * dt * 2, s.aim.y + i.y * dt * 2)
  s.free = Math.max(0, s.free - dt); s.mine += ((s.free ? 1 : 0) - s.mine) * ease(dt, s.free ? 5 : 1.6); if (!s.free) { s.aim.x *= Math.exp(-dt * 2); s.aim.y *= Math.exp(-dt * 2) }
  const L = calm ? CALM : ORDER, [long, trick] = TRICKS[L[s.n % L.length]]; s.name = s.u >= 0 ? L[s.n % L.length] : 'rest'; s.u += dt / long; if (s.u >= 1) { s.u = -(calm ? 1.5 : .7) / long; s.n++ } const own = 1 - s.mine, t = s.u > 0 ? trick(s.u) : {r: 0, y: 0, f: 0}
  // yours: it chases the spot you point at, and leans into it
  const to = {x: s.aim.x * wide, y: s.aim.y * (s.aim.y < 0 ? 4.1 : 4.6)}; for (const k of ['x', 'y']) { s.v[k] += ((to[k] - s.at[k]) * 30 - s.v[k] * 9) * dt; s.at[k] += s.v[k] * dt }
  if (s.spin) { s.spin += dt / .85; if (s.spin >= 1) s.spin = 0 }
  s.q += dt * SPEED / R * (calm ? .7 : 1); const yaw = s.q + Math.PI / 2, F = {x: Math.sin(yaw), z: Math.cos(yaw)}, S = {x: -F.z, z: F.x}, bx = Math.sin(s.q) * R, bz = Math.cos(s.q) * R
  const r = s.at.x + t.r * own, y = Math.max(s.mine > .5 ? -4.2 : -99, s.at.y + t.y * own), f = t.f * own, o = s.was || {r, y, f}, vr = (r - o.r) / Math.max(dt, .001), vy = (y - o.y) / Math.max(dt, .001); s.was = {r, y, f}
  const J = s.jet ??= {bank: 0, nose: 0, turn: 0}, k = ease(dt, 9); J.bank += (clamp(vr * .085 + (calm ? .05 : .12), -1.25, 1.25) - J.bank) * k; J.nose += (clamp(-vy * .035, -.75, .75) * (t.nose ? 0 : 1) - J.nose) * k; J.turn += (clamp(-vr * .022, -.45, .45) - J.turn) * k
  Object.assign(J, {p: {x: bx + F.x * f + S.x * r, y: BASE + y, z: bz + F.z * f + S.z * r}, v: {x: F.x * SPEED + S.x * vr, y: vy, z: F.z * SPEED + S.z * vr}, yaw: yaw + J.turn, roll: J.bank + (t.roll || 0) * own + s.way * TAU * smooth(0, 1, s.spin), pitch: J.nose + (t.nose || 0) * own})
  // the camera: around the jet while it shows off, straight behind when you fly
  s.view += dt / (calm ? 14 : 6.5); const a = Math.floor(s.view), show = mix(VIEWS[a % VIEWS.length], VIEWS[(a + 1) % VIEWS.length], smooth(.35, 1, s.view - a)); s.az += (show * own - s.az) * ease(dt, 3.2)
  const A = yaw + Math.PI - s.az, D = mix(10.2, 11.5, s.mine), high = mix(1.1, 2.6, s.mine), hold = mix(.66, .12, s.mine), cy = Math.max(DEEP + 2.2, BASE + clamp(y, -4, 9) * hold + high), cx = bx + (J.p.x - bx) * hold, cz = bz + (J.p.z - bz) * hold
  s.cam = {p: {x: cx + Math.sin(A) * D, y: cy, z: cz + Math.cos(A) * D}, l: {x: cx, y: BASE + mix(2.7, 2, s.mine) + clamp(y, -4, 9) * hold, z: cz}, d: D, a: A}
  const low = J.p.y + 1.1 - DEEP, side = low < 0 ? -1 : 1; s.splash = s.side && s.side !== side ? side : 0; s.side = side; s.low = low; return s
}
