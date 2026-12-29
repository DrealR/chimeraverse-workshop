// What only happens on the ice: the avalanche, the snowball, thin ice, Bruma's seesaw, the whales and the chute. Nothing is drawn here.
import {COURSE, clamp, mix, smooth, land, roadA, across, at, half, overGap, LIP, FAR, FINISH, HOLES, pipeAt, bend} from './track.mjs'
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), say = (g, k, more) => g.ev.push({k, ...more})
export const SEA = 0, BACK = 2.6, ARM = 12, THICK = 1.7, OPEN = 1.1 // the sea, how high a whale's back is, how far each of you sits from the middle of the slab
export const newIce = () => ({av: null, ball: null, balls: [], holes: HOLES.map(h => ({...h, t: 0})), slab: null, whale: null, old: [], n: 0, down: 0})
export const inSnow = z => COURSE.snow.some(([a, b]) => z > a && z < b)
const sliding = g => g.ice.slab && g.ice.slab.st !== 'done'
// set pieces get the stage to themselves: nobody rams you in the middle of one
export const busy = (g, c) => c.z < COURSE.slope[1] + 60 || c.z > COURSE.slab - 240 && c.z < FAR + 80 || pipeAt(c.z + 70) > 0 || !!g.ice.ball
// where the pack likes to be: ahead of you when there is snow to throw
export const crowd = z => z < COURSE.slope[1] ? 34 : inSnow(z + 60) ? 40 : z > FINISH - 340 ? -55 : z > LIP - 60 && z < FAR + 60 ? -20 : -8
// the slab lifts you while you are on it, and lets you down gently when it breaks
export const lift = (g, c) => { const T = c.me && g.ice.slab; return !T || T.st === 'leap' ? 0 : (THICK + ARM * Math.sin(T.a)) * (T.st === 'on' ? 1 : 1 - smooth(0, .5, T.t)) }
// your tires stay on the slab until she stamps
export const seated = (g, c) => { const T = c.me && g.ice.slab; return !!T && (T.st === 'on' ? !T.air : T.st === 'done' && T.t < .6) }

// ---------- steering for everyone who is not a person ----------
export const lane = (g, c, want) => {
  const H = g.ice, w = half(c.z) - 2
  if (c.me && overGap(c.z) && H.whale && !H.whale.used) return H.whale.d
  if (c.me && pipeAt(c.z) > .5) { const b = bend(c.z + 12); return Math.abs(b) > .05 ? -Math.sign(b) * 11 : 0 }
  for (const h of H.holes) if (h.t > 0 && h.z > c.z - 2 && h.z < c.z + 125 && Math.abs(h.d - want) < h.r + 2.4 && !(c.i > 1 && (Math.round(h.z) + c.i) % 5 === 0)) { const s = want >= h.d ? 1 : -1; want = h.d + s * (h.r + 3); if (Math.abs(want) > w) want = h.d - s * (h.r + 3) } // now and then somebody does not see it
  return want
}

// ---------- what Crafty can do. null: nothing. undefined: ask the usual rules ----------
const until = (c, floor, G) => { const q = Math.max(0, c.y - floor); return (c.vy + Math.sqrt(c.vy * c.vy + 2 * G * q)) / G }
export const chance = g => {
  const H = g.ice, c = g.me, T = H.slab
  if (sliding(g)) return T.air && !T.slam && c.vy < 3 && T.left < .5 ? {kind: 'slam', left: T.left / .5} : null
  if (overGap(c.z) && !c.ground) { const w = H.whale; return w && !w.used && !w.hop && c.vy < 0 && w.left < .5 ? {kind: 'hop', whale: w, left: w.left / .5} : null }
  if (H.ball) return null
}
export const roll = g => g.cool <= 0 && g.me.ground && inSnow(g.me.z) && !g.ice.ball ? {kind: 'roll'} : null
export const act = (g, a) => {
  const H = g.ice, c = g.me
  if (a.kind === 'slam') { H.slab.slam = 1; c.vy = Math.min(c.vy, -24); say(g, 'slam') }
  else if (a.kind === 'hop') { a.whale.hop = 1; say(g, 'ready2') }
  else if (a.kind === 'roll') { const d = across(c.x, c.z); H.ball = {t: 0, k: 0, r: .7, side: d > 3 ? -1 : 1, d, z: c.z, y: c.y, spin: 0, id: ++H.n}; say(g, 'roll') }
  else return false
  return true
}

const toss = (g, o, k = 1) => { o.atk = null; o.out = o.outMax = 1.9; o.vy = 16 * k; o.y += .4; o.ground = false; o.airT = .3 }
// ---------- over the sea: a whale comes up right where you will come down ----------
const shore = (c, low) => mix(low, land(at(0, FAR + 8), FAR + 8) + 1.5, smooth(FAR - 90, FAR - 12, c.z))
export const fly = (g, c, dt) => {
  const H = g.ice, floor = SEA + BACK; c.vy -= 16 * dt; let w = H.whale; const left = until(c, floor, 16), z = c.z + c.vz * left
  if (!w || w.used) { if (z < FAR - 50) { const n = g.stats.whales + g.stats.dips, d = across(c.x, c.z); w = H.whale = {z, d: clamp(d + (d > 3 ? -1 : d < -3 ? 1 : n % 2 ? 1 : -1) * (4.5 + n * 37 % 4), -11, 11), t: 0, left, used: 0, hop: 0, n}; say(g, 'rise', {w}) } else w = null }
  if (w) { w.t += dt; w.left = left; w.d += clamp(across(c.x, c.z) - w.d, -1.6, 1.6) * dt; if (left > .35) w.z += (z - w.z) * Math.min(1, dt * 5) }
  if (c.y <= floor && c.vy < 0) {
    c.y = floor; c.airT = Math.max(c.airT, .3); const on = w && Math.abs(across(c.x, c.z) - w.d) < 8.2 && Math.abs(c.z - w.z) < 16
    if (on) { const big = w.hop; c.vy = big ? 20 : 14.5; c.push = Math.max(c.push, big ? 2.2 : .3); c.charge = Math.min(100, c.charge + (big ? 20 : 8)); c.sv -= 7; g.stats.whales++; if (big) g.stats.hops++; say(g, 'spring', {w, big, n: g.stats.whales}) } else { c.vy = 14; c.tug = .8; g.stats.dips++; say(g, 'dip') }
    if (w) { w.used = 1; w.dive = 0; H.old.push(w); if (H.old.length > 2) H.old.shift(); H.whale = null } }
  c.y = Math.max(c.y, c.z > FAR - 90 ? shore(c, SEA + 1) : -9)
}
// everybody else skips over the water like a flat stone. Bruma's machine is a ship, so she sails
export const skim = (g, c) => { const low = shore(c, SEA + 1); if (c.y < low) { c.y = low; if (c.vy < 0) { c.vy = c.i === 1 ? 0 : 13; if (c.i !== 1) say(g, 'skim', {car: c}) } } }

// ---------- everything else, one small moment ----------
export const tick = (g, dt, I) => {
  const H = g.ice, c = g.me, d = across(c.x, c.z), bear = g.cars[1], race = g.st === 'race' && !c.done
  // the avalanche. It runs a little faster than you do, and the air in front of it pushes you along
  if (!H.av && c.z > COURSE.slope[0] && race) { H.av = {z: c.z - 54, v: 60, t: 0, surf: 0, got: []}; g.slow = 1.3; say(g, 'avalanche') }
  const A = H.av; if (A && !A.done) { A.t += dt; let gap = c.z - A.z; A.v = clamp(76 + (gap - 16) * .5, 54, 94); A.z += A.v * dt; if (c.out || c.safe) A.z = Math.min(A.z, c.z - 7); if (c.out) c.sp = Math.max(c.sp, 50); gap = c.z - A.z
    if (gap < 25 && !c.out) { c.push = Math.max(c.push, .12); c.charge = Math.min(100, c.charge + 16 * dt); A.surf += dt; g.stats.surf += dt; if (!A.told && A.surf > .5) { A.told = 1; say(g, 'surf') } }
    if (gap < 2.5 && !c.safe && !c.out) { c.out = c.outMax = 1.3; c.vy = 12; c.y += .4; c.ground = false; c.airT = .2; c.sp = Math.max(c.sp, 58); g.line = null; say(g, 'buried') }
    for (const o of g.cars) if (!o.me && o.i !== 1 && o.z < A.z + 1 && !o.out && A.got.length < 5 && !A.got.includes(o.i)) { A.got.push(o.i); toss(g, o, .8); say(g, 'swallow', {car: o}) }
    if (c.z > COURSE.slope[1]) { A.done = 1; say(g, 'settled') } } else if (A) A.v *= Math.exp(-1.4 * dt), A.z += A.v * dt, A.t += dt
  // the snowball: hold and it grows beside you, let go and it is thrown
  const b = H.ball; if (b) { b.t += dt; const was = b.k; b.k = Math.min(1, b.t / 1.5); b.r = .7 + b.k * 1.8; b.d = d + b.side * (1.9 + b.r); b.z = c.z + .4; b.y = land(at(b.d, b.z), b.z) + b.r * .92; b.spin += c.sp / b.r * dt; if (b.k === 1 && was < 1) say(g, 'full')
    if (!g.hold && b.t > .16 || !inSnow(c.z) || c.out || c.done) { H.ball = null; b.v = Math.max(c.sp, 40) + 40; b.max = 1 + Math.floor(b.k * 2.99); b.got = []; b.t = 0; H.balls.push(b); g.cool = .5; say(g, 'hurl', {b, n: b.max}) } }
  for (const b of H.balls) { b.t += dt; b.z += b.v * dt; b.spin += b.v / b.r * dt; const o = g.cars.filter(o => !o.me && !b.got.includes(o.i) && !o.out && !o.done && o.z > b.z - 2 && o.z < c.z + 190).sort((a, q) => a.z - q.z)[0]
    if (o) { b.d += clamp((across(o.x, o.z) - b.d) * 6, -40, 40) * dt; if (Math.abs(o.z - b.z) < 4.5 && Math.abs(across(o.x, o.z) - b.d) < 3 + b.r) { b.got.push(o.i); g.stats.smashes++; g.stats.snowed++; g.slow = Math.max(g.slow, .45); if (o.i === 1) { o.knock = 1.5; o.spin = 1; o.tug = 1.2 } else toss(g, o); say(g, 'snowed', {car: o, n: b.got.length}) } }
    b.y = land(at(b.d, b.z), b.z) + b.r * .92; if (b.got.length >= b.max || b.z > c.z + 200 || b.t > 5) { b.dead = 1; say(g, 'burst', {b, near: b.got.length > 0}) } }
  if (H.balls.some(b => b.dead)) H.balls = H.balls.filter(b => !b.dead)
  // thin ice: first it cracks, then it is gone. Some of it cracks right where you are headed
  for (const h of H.holes) { if (!h.t && c.z > h.z - 175 && race) { h.t = .001; if (h.aim) { h.d = clamp(d, -half(h.z) + h.r, half(h.z) - h.r); h.x = at(h.d, h.z) } say(g, 'crack', {h}) } else if (h.t) { const was = h.t; h.t += dt; if (was < OPEN && h.t >= OPEN) say(g, 'open', {h}) }
    if (h.t > OPEN) for (const o of g.cars) if (!o.out && !o.safe && !o.done && Math.abs(o.z - h.z) < h.r && Math.hypot(o.z - h.z, across(o.x, o.z) - h.d) < h.r && o.y < land(o.x, o.z) + 1.2) { if (o.me) { o.vy = 12; o.y += .4; o.ground = false; o.airT = .2; o.vx *= .62; o.vz *= .62; o.safe = 1.3; g.line = null; say(g, 'dunk') } else if (o.i !== 1) { toss(g, o, .9); say(g, 'plunge', {car: o}) } } }
  // Bruma jumps on the ice, a slab breaks off, and it slides with both of you on it. A seesaw: she stamps, you fly. Stomp as you land, and she flies
  if (!H.slab && c.z > COURSE.slab && race && !c.out) { H.slab = {st: 'leap', t: 0, a: 0, va: 0, to: 0, n: 0, hit: 0, air: 0, slam: 0, left: 9, by: 0, bv: 0, rear: 0, from: bear.z - c.z}; for (const o of g.cars) o.atk = null; g.bombs.length = 0; g.line = null; bear.out = 0; say(g, 'pounce') }
  const T = H.slab; if (T && T.st !== 'done') { T.t += dt; c.safe = Math.max(c.safe, .2); const a = roadA(c.z); c.yaw += wrap(a - c.yaw) * Math.min(1, dt * 4); if (Math.abs(d) > 5) { const s = -Math.sign(d) * Math.min(Math.abs(d) - 5, 9 * dt); c.x += Math.cos(a) * s; c.z -= Math.sin(a) * s }
    for (const o of g.cars) if (!o.me && o.i !== 1 && o.z > c.z - 24 && o.z < c.z + 50) { const e = across(o.x, o.z), w = 18 - Math.abs(e); if (w > 0) { const s = (e < 0 ? -1 : 1) * Math.min(w, 26 * dt); o.x += Math.cos(a) * s; o.z -= Math.sin(a) * s } } // nobody else fits on the slab
    const q = c.z + ARM * 2, bd = across(bear.x, bear.z), hold = (z, y) => { bear.z = z; bear.x = at(bd + clamp((d * .6 - bd) * 4, -14, 14) * dt, z); bear.y = land(bear.x, z) + y; bear.vy = 0; bear.vz = c.vz; bear.vx = c.vx; bear.sp = c.sp; bear.yaw = a; bear.ground = true; bear.airT = 0; bear.knock = 0 }
    if (T.st === 'leap') { const k = clamp(T.t / 1.15); hold(c.z + mix(T.from, ARM * 2, smooth(0, 1, k)), 60 * k * (1 - k)); if (k >= 1) { T.st = 'on'; T.t = 0; T.to = .1; T.va = .9; c.vy = 10; c.y += .4; c.ground = false; c.airT = .2; say(g, 'slab') } }
    else { T.va += ((T.to - T.a) * 110 - T.va * 9) * dt; T.a += T.va * dt; T.bv -= 42 * dt; T.by = Math.max(0, T.by + T.bv * dt); if (!T.by) T.bv = Math.max(0, T.bv); hold(q, THICK - ARM * Math.sin(T.a) + T.by); const wait = T.n ? 1.6 : 1.4; T.rear = T.air ? Math.max(0, T.rear - dt * 7) : smooth(wait - .45, wait - .06, T.t)
      if (!T.air && T.t > wait && c.ground) { T.n++; T.air = 1; T.slam = T.both = 0; T.va = 1.2; c.vy = 16; c.y += .5; c.ground = false; c.airT = .2; say(g, 'stamp', {n: T.n}) }
      else if (T.air) { T.left = until(c, land(c.x, c.z) + lift(g, c), 24); if (g.crew && I.boost && !T.wasB && T.left < .55 && c.vy < 3) T.both = 1
        if (c.ground) { T.air = 0; T.t = 0; if (T.slam) { T.hit += T.both ? 2 : 1; T.va = -5.5; T.bv = 13; g.slow = Math.max(g.slow, .3); say(g, 'tip', {n: T.hit, both: T.both}) } else say(g, 'laugh') } } T.wasB = I.boost
      const over = !T.air && (T.hit >= 2 || T.n >= 3 || c.z > COURSE.slab + 700); if (over) { T.st = 'done'; T.t = 0; T.z = c.z + ARM; if (T.hit >= 2) { H.down = 1; g.stats.pulled = 1; bear.out = bear.outMax = 2.2; bear.y += 2; bear.vy = 25; bear.ground = false; bear.airT = .3; bear.sp = 26; c.push = 1.6; c.charge = 100; g.slow = 1.1; say(g, 'fling') } else { bear.vz = 70; say(g, 'crumble') } } } } else if (T) T.t += dt
  for (const w of H.old) w.dive += dt
  // the chute: the walls pull you back down, and the outside of every bend is the fast way
  if (pipeAt(c.z) > .3 && c.ground && !c.out) { const p = pipeAt(c.z), a = roadA(c.z), b = bend(c.z + 6), s = -d * p * .3 * dt; c.x += Math.cos(a) * s; c.z -= Math.sin(a) * s; const high = Math.abs(b) > .05 && d * -Math.sign(b) > 5; if (high) { c.push = Math.max(c.push, .15); c.charge = Math.min(100, c.charge + 14 * dt); g.stats.bank += dt; if (!H.told && g.stats.bank > .4) { H.told = 1; say(g, 'bank') } } }
}
