// What only happens in the hills: rolling cheese, diving, windmills, pulling Gale out of the sky, and flying the kite. Nothing is drawn here.
import {COURSE, clamp, mix, smooth, land, roadA, across, at, half, overGap, LIP, FAR, FINISH, MILLS, BALLOONS} from './track.mjs'
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), say = (g, k, more) => g.ev.push({k, ...more})
export const HUB = 15, SKY = 62
// the open road between the big moments. In each one, somebody ahead rolls a cheese back at you
export const OPEN = [[590, 800], [1945, 2020], [2585, 2700], [3020, 3260], [4470, 4560]]
export const newHills = () => ({wheels: [], open: -1, more: 0, drop: 0, climb: 0, dive: 0, flow: 0, mills: MILLS.map(m => ({...m, a: m.phase, past: 0})), tug: null, alt: 9, down: 0, kite: 0, lift: 0, balloons: BALLOONS.map(b => ({...b, hit: 0}))})
export const inRolls = z => COURSE.rolls.some(([a, b]) => z > a - 20 && z < b + 30)
const inMills = z => z > MILLS[0].z - 210 && z < MILLS.at(-1).z + 20
// set pieces get the stage to themselves: nobody rams you in the middle of one
export const busy = (g, c) => g.hill.wheels.length > 0 || g.hill.more > 0 && soonOpen(c.z, 0) || c.z < 520 || inRolls(c.z) || inMills(c.z) || c.z > COURSE.tug - 270 && c.z < FAR + 90 || c.z > COURSE.climb - 100

// where the pack likes to be: ahead of you when there is cheese about, so there is somebody to bowl at
const soonOpen = (z, early) => OPEN.some(([a, b]) => z > a - early && z < b)
export const crowd = z => z < 480 ? 62 : soonOpen(z, 330) ? 52 : z > COURSE.climb - 260 && z < FINISH - 330 ? 40 : z > FINISH - 340 ? -55 : z > LIP - 60 && z < FAR + 60 ? -34 : -8

// ---------- windmills ----------
// where a sail crosses the road at some height above it. Angles are measured from straight down
export const sails = (a, h = 1.4) => { const out = []; for (let k = 0; k < 4; k++) { const q = wrap(a + k * Math.PI / 2); if (Math.abs(q) < .85) out.push((HUB - h) * Math.tan(q)) } return out }

// ---------- steering for everyone who is not a person ----------
export const lane = (g, c, want) => {
  const H = g.hill, w = half(c.z) - 2, m = H.mills.find(m => m.z > c.z - 1 && m.z < c.z + 120)
  if (m && !(c.i > 1 && (c.i + MILLS.findIndex(q => q.z === m.z)) % 4 === 0)) { const t = (m.z - c.z) / Math.max(25, c.vz), S = sails(m.a + m.turn * t); let best = want, far = -1; for (let d = -w; d <= w; d += 3) { const k = Math.min(...S.map(s => Math.abs(s - d)), 9) - Math.abs(d - across(c.x, c.z)) * .16; if (k > far) { far = k; best = d } } want = best }
  for (const q of H.wheels) { if (q.wait) continue; const close = c.vz - q.v; if (q.bowl || Math.abs(q.z - c.z) > (q.v < 0 ? 110 : 34) || q.z < c.z - 6 || close < -8) continue; if (Math.abs(q.d - want) < 5) want = q.d + (want >= q.d ? 1 : -1) * 6; if (Math.abs(want) > w) want = q.d - Math.sign(want) * 6 }
  return want
}
export const steer = (g, c) => c.me && g.hill.tug?.st === 'pull' ? g.hill.tug.side * .85 : null // lean away from her

// ---------- what Crafty can do. null: nothing. undefined: ask the usual rules ----------
export const chance = g => {
  const H = g.hill, c = g.me, T = H.tug
  if (overGap(c.z) && !c.ground) return H.kite ? null : {kind: 'kite'}
  if (T && T.st === 'swoop') return T.t > .5 ? {kind: 'snag', car: g.cars[1]} : null
  if (T && T.st === 'pull') return null
  if (inRolls(c.z) && !c.ground && c.airT > .3) return !H.dive && c.y - land(c.x, c.z) > 1 ? {kind: 'dive'} : null
  if (g.cool <= 0) { const d = across(c.x, c.z), w = H.wheels.filter(w => !w.bowl && !w.wait && w.z > c.z - 5 && w.z < c.z + (w.v < 0 || w.by ? 46 : 20) && Math.abs(w.d - d) < (w.by ? 9 : 7.5)).sort((a, b) => a.z - b.z)[0]; if (w) return {kind: 'bowl', wheel: w} }
  if (H.wheels.some(w => w.by && !w.bowl && w.z > c.z + 8 && w.z < c.z + 130 && Math.abs(w.d - across(c.x, c.z)) < 16)) return null // a cheese is coming: Crafty waits for it, so an early press is not spent on something else
}
export const act = (g, a) => {
  const H = g.hill, c = g.me
  if (a.kind === 'kite') { H.kite = 1; c.vy = Math.max(c.vy, 6); say(g, 'kite') }
  else if (a.kind === 'snag') { H.tug.st = 'pull'; H.tug.t = 0; H.tug.side = across(c.x, c.z) > 0 ? -1 : 1; say(g, 'snag', {side: H.tug.side}) }
  else if (a.kind === 'dive') { H.dive = 1; c.flip = 0; c.vy = Math.min(c.vy, -8); say(g, 'dive') }
  else if (a.kind === 'bowl') { const w = a.wheel; w.bowl = 1; w.pins = 0; w.got = []; w.v = Math.max(c.sp, 40) + 42; g.cool = .5; say(g, 'bowl', {w, side: Math.sign(w.d - across(c.x, c.z)) || 1}) }
  else return false
  return true
}

const toss = (g, o, k = 1) => { o.atk = null; o.out = o.outMax = 1.9; o.vy = 16 * k; o.y += .4; o.ground = false; o.airT = .3 }
// ---------- the kite: hold to climb, let go to sink ----------
export const fly = (g, c, dt) => {
  const H = g.hill, F = COURSE.sky + 12, end = c.z > FAR - 90; if (!H.kite) { c.vy -= 11 * dt; return }
  let v = end ? -7 : g.hold ? 18 : -14; if (c.y > F + SKY) v = Math.min(v, -2); c.vy += (v - c.vy) * (1 - Math.exp(-2.8 * dt))
  if (c.y < F && !end) { c.vy = Math.max(c.vy, 13); if (H.lift <= 0) { H.lift = 1; c.tug = .5; say(g, 'updraft') } } H.lift -= dt
  if (end) c.y = Math.max(c.y, land(at(0, FAR + 8), FAR + 8) + 2.5)
  for (const b of H.balloons) if (!b.hit && Math.hypot(b.x - c.x, b.y - c.y - 1, b.z - c.z) < b.r + 1.8) { b.hit = 1; const s = Math.sign(c.y + 1 - b.y) || 1; c.vy = s * 20; c.tug = .8; say(g, 'balloon', {b}) }
}

// ---------- everything else, one small moment ----------
export const tick = (g, dt, grudge, even) => {
  const H = g.hill, c = g.me, d = across(c.x, c.z), gale = g.cars[1], race = g.st === 'race' && !c.done
  // the wheels are let go at the top. They race you to the bottom
  if (!H.drop && c.z > 62 && race) { H.drop = 1; [-11, 5, -4, 12, 0, -8, 9, 3].forEach((q, i) => H.wheels.push({id: i, z: 74 + i * 8, d: q, q, v: 24 + i * 2, top: 48 + i * 3.6, r: 3.3 + (i % 3) * .5, t: i * 1.3, y: 0, spin: 0})); g.slow = .7; say(g, 'wheels') }
  // and on the last climb they come down at you
  if (c.z > COURSE.climb && c.z < FINISH - 210 && race) { H.climb -= dt; if (H.climb <= 0) { H.climb = 1.05; const n = H.n = (H.n || 0) + 1, q = n % 3 === 0 ? clamp(d, -11, 11) : [-9, 7, 0, 11, -5][n % 5]; if (n === 1) say(g, 'rolling'); H.wheels.push({id: 20 + n, z: c.z + 185, d: q, q, v: -27, top: -27, r: 3.5, t: n, y: 0, spin: 0}) } }
  // a cheese with your name on it: you see it grow on their roof, then it comes. Let it hit you and you have a rival. Bowl it back and it finds them
  const at_ = OPEN.findIndex(([a, b]) => c.z > a && c.z < b); if (at_ !== H.open) { H.open = at_; H.more = at_ < 0 ? 0 : g.level ? 2 : 1; H.rest = 0 } H.rest = Math.max(0, (H.rest || 0) - dt)
  if (H.more && at_ >= 0 && !H.rest && race && !c.out && !g.line && (!H.tug || H.tug.st === 'done') && !H.wheels.some(w => w.wait || Math.abs(w.z - c.z) < 90) && !g.cars.some(o => o.atk) && !g.bombs.length) {
    const L = g.cars.filter(o => !o.me && o.i !== 1 && !o.out && !o.done && !o.knock && o.z > c.z + 24 && o.z < c.z + 120), o = L.find(o => o.i === g.foe?.i) || L.sort((a, b) => a.z - b.z)[0]
    if (o) { H.more--; H.rest = 2; H.n2 = (H.n2 || 0) + 1; H.wheels.push({id: 50 + H.n2, by: o, wait: g.hard.warn, z: o.z, d: across(o.x, o.z), q: 0, v: 0, top: 0, r: .6, t: 0, y: o.y + 3, spin: 0}); say(g, 'lob', {car: o}) } }
  for (const w of H.wheels) if (w.wait) { const o = w.by; w.wait -= dt; w.z = o.z; w.d = across(o.x, o.z); w.r = Math.min(3.3, w.r + dt * 3.6); w.y = o.y + 2.2 + w.r; if (o.out || o.z < c.z + 12) w.dead = 1; else if (w.wait <= 0) { w.wait = 0; w.r = 3.3; w.z -= 4; w.q = w.d; w.v = w.top = Math.max(8, c.sp - 42); say(g, 'lobbed', {car: o}) } }
  for (const w of H.wheels) { if (w.wait) continue; w.t += dt; w.z += w.v * dt; w.spin += w.v / w.r * dt; if (w.bowl) { const o = w.by && !w.pins && !w.by.out && !w.by.done && w.by.z > w.z - 2 ? w.by : g.cars.filter(o => !o.me && !w.got.includes(o.i) && (o.i !== 1 || H.alt < 3) && !o.out && !o.done && o.z > w.z - 2 && o.z < c.z + 190).sort((a, b) => a.z - b.z)[0]; if (o) { w.d += clamp((across(o.x, o.z) - w.d) * 6, -40, 40) * dt; if (Math.abs(o.z - w.z) < 4.5 && Math.abs(across(o.x, o.z) - w.d) < 5) { w.pins++; w.got.push(o.i); g.stats.smashes++; g.slow = Math.max(g.slow, .45); if (o.i === 1) { o.knock = 1.5; o.spin = 1; o.tug = 1.2 } else toss(g, o); say(g, 'strike', {car: o, n: w.pins}); even(g, o); if (w.by) w.dead = 1 /* it breaks on them */ } } if (w.z > c.z + 200) w.dead = 1 }
    else { w.v += (w.top - w.v) * dt * .5; if (w.by) { if (w.z > c.z + 26) w.q += clamp(d - w.q, -9 * dt, 9 * dt); w.d = w.q } else if (w.v > 0) { if (w.z > 700) w.q += (w.id % 2 ? 15 : -15) * dt; w.d = w.q + Math.sin(w.t * .9 + w.id) * 4.5 } if (Math.abs(w.q) > 60 || w.z < c.z - 60) w.dead = 1
      for (const o of g.cars) { if (o.out || o.safe || o.done || o === w.by) continue; const e = across(o.x, o.z) - w.d; if (Math.abs(o.z - w.z) > w.r + 1.2 || Math.abs(e) > 2.7 || o.y > w.y + w.r * .8) continue; const s = Math.sign(e) || 1, a = roadA(o.z); o.safe = 1.1; o.vx += Math.cos(a) * s * 13; o.vz -= Math.sin(a) * s * 13; if (!o.me) { if (w.v < 0) { o.knock = .9; o.spin = 1; toss(g, o, .8) } continue } const k = w.v < 0 ? .55 : w.by ? .65 : .8; o.vx *= k; o.vz *= k; if (w.v < 0) { o.vy = 11; o.ground = false; o.airT = .2; o.y += .3 } g.line = null; w.q -= s * 3; say(g, 'cheese', {w, side: -s}); if (w.by) grudge(g, w.by) } }
    const h = land(at(w.d, w.z), w.z) + w.r; w.y = h + (Math.abs(w.v) > 30 && !w.bowl ? Math.abs(Math.sin(w.t * 3.3)) * 1.5 : 0) }
  if (H.wheels.some(w => w.dead)) H.wheels = H.wheels.filter(w => !w.dead)
  // every hilltop here throws you. Do nothing and you come down on the next climb
  if (inRolls(c.z) && !c.ground && c.airT < .06 && !H.up && !c.out && race) { H.up = 1; c.vy = Math.max(c.vy, 0) + 10; say(g, 'toss') } if (c.ground) H.up = 0
  // over the rollers: come down on the far side of a hill and it throws you on
  H.air = c.ground ? H.air || 0 : c.airT; if (H.dive) { if (!c.ground) c.vy -= 78 * dt; else { const s = (land(at(d, c.z + 4), c.z + 4) - land(at(d, c.z - 2), c.z - 2)) / 6; H.dive = 0; if (s < -.06 && H.air > .35) { H.flow++; g.stats.dives++; c.push = Math.max(c.push, 1.6); c.charge = Math.min(100, c.charge + 14); say(g, 'perfect', {n: H.flow}) } else { H.flow = 0; c.vx *= .84; c.vz *= .84; say(g, 'thump2') } } } if (H.flow && !inRolls(c.z)) H.flow = 0
  // the sails
  H.mills.forEach((m, i) => { m.a += m.turn * dt; for (const o of g.cars) { const was = o.mz ?? o.z; if (was < m.z && o.z >= m.z) { const e = across(o.x, o.z), up = clamp(o.y - land(o.x, o.z) + 1.2, 1, 9), near = Math.min(...sails(m.a, up).map(s => Math.abs(s - e)), 30), hit = near < 2.9 && !o.out && !o.safe && o.i !== 1 && !o.done; if (hit) { toss(g, o, o.me ? .9 : 1.1); if (o.me) { o.out = o.outMax = 1.2; o.sp *= .7; g.line = null; say(g, 'sail', {m}) } else say(g, 'swat', {car: o}) } else if (o.me && !o.out) { g.stats.mills++; c.charge = Math.min(100, c.charge + 14); c.push = Math.max(c.push, .6); say(g, 'mill', {n: g.stats.mills, near}) } } } })
  for (const o of g.cars) o.mz = o.z
  // Gale rides the wind above everybody. Crafty can change that
  if (!H.tug && c.z > COURSE.tug && race && !c.out) { H.tug = {st: 'swoop', t: 0, hold: 0, side: 1, sw: 0}; for (const o of g.cars) o.atk = null; g.bombs.length = 0; g.line = null; say(g, 'swoop') }
  const T = H.tug; if (T && T.st !== 'done') { T.t += dt; c.safe = Math.max(c.safe, .2)
    // she comes down right in front of you, close enough to see her feathers
    { const z = c.z + 25, q = clamp(T.st === 'pull' ? d * .8 + T.side * 3.6 : d * .8, -half(z) + 2, half(z) - 2), k = Math.min(1, dt * 3.2); gale.z += clamp((z - gale.z) * k, -90 * dt, 90 * dt) + 0; gale.x += (at(q, gale.z) - gale.x) * k; gale.y = Math.max(gale.y, land(gale.x, gale.z)); gale.mz = gale.z }
    if (T.st === 'swoop') { if (T.t > 2.8 && !c.out) act(g, {kind: 'snag'}) }
    else { T.sw += dt; if (T.sw > 1.9) { T.sw = 0; T.side *= -1; say(g, 'veer', {side: T.side}) } const a = roadA(c.z), w2 = clamp(c.wheel + g.lean * .5, -1, 1), pull = w2 * T.side, v = T.side * 9 - w2 * 11, lim = half(c.z) - 1; T.good = pull > .3 ? 1 : 0; T.hold = clamp(T.hold + (T.good ? g.lean * T.side > .3 ? .38 : .29 : -.05) * dt); c.yaw += wrap(a - c.yaw) * Math.min(1, dt * 7)
      const s = d + v * dt > lim || d + v * dt < -lim ? 0 : v * dt; c.x += Math.cos(a) * s; c.z -= Math.sin(a) * s
      if (T.hold >= 1 || c.z > LIP - 200) { T.st = 'done'; if (T.hold >= .7) { H.down = 1; g.stats.pulled = 1; gale.out = gale.outMax = 1.8; gale.vy = 6; gale.ground = false; gale.airT = .3; c.push = 1.4; c.charge = 100; g.slow = 1; say(g, 'yank') } else say(g, 'loose') } } }
  const want = H.down || gale.atk ? 0 : T && T.st === 'pull' ? 9 - T.hold * 6 : T && T.st === 'swoop' ? 7.5 : overGap(gale.z) ? 0 : 8 + Math.sin(g.t * .9) * 1.5; H.alt += (want - H.alt) * Math.min(1, dt * (H.down ? 5 : 2))
}
