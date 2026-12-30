// What only happens in the city: traffic you can slip past, the night patrol, the roadblock and the train. Nothing is drawn here.
import {COURSE, clamp, mix, smooth, land, roadA, across, at, half, overGap, LIP, FAR, FINISH, bayAt, crossing, BLOCK} from './track.mjs'
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), say = (g, k, more) => g.ev.push({k, ...more})
// every car in the city drives itself, so there is nobody in them. long, wide: half the size of each kind
export const KINDS = [{long: 2.75, wide: 1.2, high: 1.9}, {long: 2.75, wide: 1.2, high: 1.8}, {long: 3.1, wide: 1.3, high: 2.7}, {long: 5.8, wide: 1.5, high: 3.7}]
// two lanes go your way on the right, two come toward you on the left. gap: how far apart they are
export const LANES = [{d: -4.6, v: 21, gap: 118}, {d: -11.9, v: 18, gap: 96}, {d: 4.6, v: -19, gap: 175}, {d: 11.9, v: -16, gap: 140}]
export const newCity = () => ({cars: [], next: LANES.map((l, i) => 260 + i * 34), n: 0, run: 0, runT: 0, cops: [], sent: 0, wait: 1.2, chase: 0, gone: 0, boards: [-13.4, -9.6, -5.8, 5.8, 9.6, 13.4].map(d => ({d, hit: 0})), train: 0, luck: 11})
const rnd = H => (H.luck = H.luck * 16807 % 2147483647) / 2147483647
const inTraffic = z => COURSE.traffic.some(([a, b]) => z > a && z < b), chasing = z => z > COURSE.chase[0] && z < COURSE.chase[1]
// the chase gets the stage to itself: no racer rams you while the patrol is after you
export const busy = (g, c) => c.z > COURSE.chase[0] - 120 && c.z < COURSE.block + 90

// ---------- steering for everyone who is not a person ----------
export const lane = (g, c, want) => {
  const H = g.city, w = half(c.z) - 2; want = clamp(want, -w, w)
  if (c.z > COURSE.block - 190 && c.z < COURSE.block + 4 && (c.me || c.i < 5)) return 0
  if (c.i > 4 && c.z > COURSE.block - 190 && c.z < COURSE.block) return c.i % 2 ? 9.6 : -9.6 // some of them go right through the boards
  const near = H.cars.filter(q => !q.hit && Math.abs(q.d) < w + 2 && q.z > c.z - 4 && q.z < c.z + (q.v < 0 ? 150 : 78)); if (!near.length) return want
  // look at every place across the road and take the best one that is open
  const d = across(c.x, c.z); let best = want, top = -1e9; for (let s = -w; s <= w; s += 1.6) { let k = -Math.abs(s - want) * .5 - Math.abs(s - d) * .42 - (s > 1 ? 2.5 : 0); for (const q of near) { const room = Math.abs(s - q.d) - KINDS[q.kind].wide - 1.9; if (room < 1) k -= (1 - room) * (q.v < 0 ? 26 : 20) * clamp(1.5 - (q.z - c.z) / (q.v < 0 ? 170 : 90), .25, 1.4) } for (const r of g.rocks) if (r.z > c.z - 2 && r.z < c.z + 95 && Math.abs(r.d - s) < r.r + 2.6) k -= 24; if (k > top) { top = k; best = s } }
  return best
}

// ---------- what Crafty can do: send a patrol car home ----------
export const chance = g => { const q = g.city.cops.find(q => q.st === 'warn' || q.st === 'lunge'); return q ? {kind: 'bust', cop: q} : null }
export const act = (g, a) => {
  if (a.kind !== 'bust') return false
  const q = a.cop, c = g.me; q.st = 'fly'; q.t = 0; q.vy = 17; q.vd = q.side * 15; g.slow = .7; g.cool = .5; g.city.wait = 1.1; c.charge = Math.min(100, c.charge + 18); g.stats.smashes++; g.stats.busted++; say(g, 'bust', {cop: q, side: -q.side, n: g.stats.busted}); return true
}
const slow = (g, k) => { const c = g.me; k = Math.min(.6, k * c.kit.hit); c.vx *= 1 - k; c.vz *= 1 - k; if (g.line) { g.line = null; g.cool = .6 } }

// ---------- everything, one small moment ----------
export const tick = (g, dt) => {
  const H = g.city, c = g.me, d = across(c.x, c.z), race = g.st === 'race' && !c.done; H.train += dt; H.runT = Math.max(0, H.runT - dt); if (!H.runT) H.run = 0
  // ---------- traffic ----------
  LANES.forEach((l, i) => { const edge = c.z + 460; if (H.next[i] < c.z + 60) H.next[i] = c.z + 60 + i * 30
    while (H.next[i] < edge) { const z = H.next[i], far = chasing(z) ? 1.9 : 1; H.next[i] += (l.gap + rnd(H) * l.gap * .8) * far; if (!inTraffic(z) || crossing(z) !== null) { rnd(H); continue } const r = rnd(H), kind = r < .34 ? 0 : r < .74 ? 1 : r < .92 ? 2 : i === 1 || i === 3 ? 3 : 2; H.cars.push({id: ++H.n, z, d: l.d, home: l.d, v: l.v, top: l.v, kind, tint: rnd(H), yaw: 0, spin: 0, hit: 0, y: 0, vy: 0, off: 0, past: z > c.z ? 0 : 1}) } })
  for (const q of H.cars) { const K = KINDS[q.kind], s = Math.sign(q.v) || 1; q.z += q.v * dt; const zone = COURSE.traffic.find(([a, b]) => q.z > a - 60 && q.z < b + 60)
    if (g.st !== 'ready' && s > 0) H.next[q.home < -8 ? 1 : 0] += 0
    if (q.hit) { q.hit += dt; q.v *= Math.exp(-.9 * dt); q.d += q.vd * dt; q.vd *= Math.exp(-2.2 * dt); q.spin += q.w * dt; q.w *= Math.exp(-1.7 * dt); q.vy -= 24 * dt; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) q.vy = Math.abs(q.vy) > 5 ? -q.vy * .3 : 0; q.d = clamp(q.d, -half(q.z) + 1, half(q.z) - 1) }
    else { // at the end of the busy part they turn off into a side street
      const out = !zone || s > 0 && q.z > zone[1] - 40 || s < 0 && q.z < zone[0] + 40; if (out && crossing(q.z) !== null || q.off) { q.off += dt; q.d += Math.sign(q.home) * Math.min(17, q.off * 22) * dt; q.v = s * Math.max(5, Math.abs(q.v) - 26 * dt); q.yaw += ((s > 0 ? -1 : 1) * Math.sign(q.home) * -1.25 * s - q.yaw) * Math.min(1, dt * 3.4) }
      else { const front = H.cars.find(o => o !== q && o.home === q.home && !o.off && (o.z - q.z) * s > 0 && (o.z - q.z) * s < 17); q.v += ((front ? front.v * .8 : q.top) - q.v) * Math.min(1, dt * 2)
        let away = 0; for (const o of g.cars) if (!o.me && !o.out) { const n = (o.z - q.z) * -s; if (n > -4 && n < (s > 0 ? 34 : 85) && Math.abs(across(o.x, o.z) - q.d) < 3.6) { away = 1; break } } const to = away && Math.abs(q.z - c.z) > 16 ? Math.sign(q.home) * (Math.abs(q.home) > 8 ? 14.4 : 7.6) : q.home; q.d += clamp((to - q.d) * 3, -7, 7) * dt } }
    for (const o of g.cars) { if (o.out || o.done || q.hit > 0 && q.hit < .5) continue; const dz = o.z - q.z, e = across(o.x, o.z) - q.d; if (Math.abs(dz) > K.long + 2.3) { if (o.me && !q.past && dz > 0 && race) { q.past = 1; const room = Math.abs(e) - K.wide - 1.35; if (!q.hit && room > -.2 && room < 2.6 && !c.safe && c.sp > 38 && c.y - land(c.x, c.z) < 2) { H.run = H.runT > 0 ? H.run + 1 : 1; H.runT = 3.2; g.stats.close++; c.push = Math.max(c.push, q.v < 0 ? .85 : .5); c.charge = Math.min(100, c.charge + (q.v < 0 ? 13 : 8)); say(g, 'close', {q, n: H.run, side: Math.sign(-e) || 1, head: q.v < 0}) } } continue }
      const lap = K.wide + 1.35 - Math.abs(e); if (lap <= 0 || o.y > land(o.x, o.z) + K.high) continue
      const w = Math.sign(e) || 1, a = roadA(o.z), side = lap < .85 && Math.abs(dz) < K.long + 1.2, head = q.v < -4 && !side
      if (side) { const p = lap; o.x += Math.cos(a) * w * p; o.z -= Math.sin(a) * w * p; const v = o.vx * Math.cos(a) - o.vz * Math.sin(a); if (v * w < 0) { o.vx -= Math.cos(a) * v * 1.2; o.vz += Math.sin(a) * v * 1.2 } q.past = 1; if (o.me) say(g, 'swipe', {q, side: -w}); continue }
      if (!o.me && lap < 1.7) { q.d = clamp(q.d - w * lap, -half(q.z) + .5, half(q.z) - .5); continue } // racers brush past, and the robot car gives way
      if (o.me && o.safe) { q.hit = .01; q.vd = -w * 9; q.w = -w * 5; q.vy = 5; continue }
      q.hit = .01; q.past = 1; q.vd = -w * (head ? 9 : 7); q.w = -w * (head ? 6 : 4.6); q.vy = head ? 8 : 6; q.v = head ? 10 : Math.max(q.v, o.sp * .8)
      if (head) { o.out = o.outMax = 1.25; o.vy = 12; o.y += .4; o.ground = false; o.airT = .2; o.sp *= .55; if (o.me) { g.line = null; H.run = 0 } } else { { const k = 1 - Math.min(.6, .28 * o.kit.hit); o.vx *= k; o.vz *= k } o.safe = Math.max(o.safe, .9); if (o.me) { if (g.line) { g.line = null; g.cool = .6 } H.run = 0 } }
      if (o.me) say(g, 'traffic', {q, head}); else if (Math.abs(o.z - c.z) < 110) say(g, 'fender', {car: o, q, head}) } }
  if (H.cars.some(q => q.z < c.z - 130 || Math.abs(q.d) > 78 || q.z > c.z + 700)) H.cars = H.cars.filter(q => !(q.z < c.z - 130 || Math.abs(q.d) > 78 || q.z > c.z + 700))
  // ---------- the night patrol: robot cars that want everybody to go home ----------
  if (!H.chase && c.z > COURSE.chase[0] && race) { H.chase = 1; H.wait = 1.5; for (const o of g.cars) o.atk = null; g.bombs.length = 0; say(g, 'patrol') }
  if (H.chase === 1) { H.wait -= dt; const up = H.cops.filter(q => q.st !== 'fly' && q.st !== 'back').length
    if (chasing(c.z) && c.z < COURSE.chase[1] - 130 && H.wait <= 0 && up < 1 && !c.out && H.sent < 6) { const side = H.sent++ % 2 ? -1 : 1; H.cops.push({id: H.sent, st: 'come', t: 0, z: c.z - 46, d: clamp(d + side * 7, -half(c.z) + 1.6, half(c.z) - 1.6), side, h: 0, vy: 0, vd: 0, spin: 0, lean: 0}) }
    if (c.z > COURSE.block && !H.gone) { H.gone = 1; H.chase = 2; say(g, 'lost') } }
  for (const q of H.cops) { q.t += dt; const w = half(c.z) - 1.6, go = (want, v) => { q.d += clamp((want - q.d) * 5, -v, v) * dt }
    if (q.st === 'fly') { q.vy -= 26 * dt; q.h = Math.max(0, q.h + q.vy * dt); q.d += q.vd * dt; q.z += Math.max(0, 52 - q.t * 22) * dt; q.spin += 7.5 * dt; if (q.t > 2.2) q.dead = 1; continue }
    if (q.st === 'back' || H.chase === 2 || c.out && q.st !== 'come') { q.st = 'back'; q.z += Math.max(0, 48 - q.t * 14) * dt; q.lean *= Math.exp(-4 * dt); q.spin *= Math.exp(-3 * dt); if (q.z < c.z - 90) q.dead = 1; continue }
    if (q.st === 'come') { if (Math.abs(d + q.side * 6) > w) q.side *= -1; q.z += (c.sp + clamp((c.z + 1.2 - q.z) * 1.7, -30, 27)) * dt; go(q.z < c.z - 12 ? clamp(d + q.side * 7, -w, w) : d + q.side * 6, 15); if (Math.abs(q.z - c.z) < 3.2 && Math.abs(q.d - d - q.side * 6) < 1.7) { q.st = 'warn'; q.t = 0; say(g, 'siren', {cop: q, side: q.side}) } }
    else { q.z += (c.sp + (c.z + 1 - q.z) * 4) * dt
      if (q.st === 'warn') { go(d + q.side * (6 + Math.sin(q.t * 4)), 12); q.lean += (.1 - q.lean) * dt * 9; if (q.t > .95) { q.st = 'lunge'; q.t = 0; say(g, 'lunge', {cop: q}) } }
      else { go(d + q.side * 1.2, 21); q.lean += (.26 - q.lean) * dt * 14; if (Math.abs(q.d - d) < 2.9) { const n = roadA(c.z); q.st = 'back'; q.t = 0; H.wait = 1.4; if (!c.safe) { slow(g, .16); c.safe = 1; c.vx -= Math.cos(n) * q.side * 11; c.vz += Math.sin(n) * q.side * 11; say(g, 'shove', {cop: q, side: q.side}) } } else if (q.t > .55) { q.st = 'back'; q.t = 0; q.spin = 5; H.wait = 1; g.stats.dodges++; c.charge = Math.min(100, c.charge + 14); say(g, 'shook', {cop: q}) } } } }
  if (H.cops.some(q => q.dead)) H.cops = H.cops.filter(q => !q.dead)
  // the ramp in front of it is a big one: it throws you right over
  for (const o of g.cars) { const was = o.rz ?? o.z, end = COURSE.block - 17; o.rz = o.z; if (was < end && o.z >= end && !o.out && Math.abs(across(o.x, o.z)) < 4.7 && o.y - land(o.x, o.z) > 1) { o.vy = 15; o.y = Math.max(o.y, land(o.x, o.z) + 3.4); o.ground = false; o.airT = .1; if (o.me) say(g, 'launch') } }
  // ---------- the roadblock: a ramp in the middle, boards on both sides that break ----------
  for (const o of g.cars) { const was = o.bz ?? o.z; o.bz = o.z; if (was >= COURSE.block || o.z < COURSE.block) continue; const e = across(o.x, o.z); if (o.y - land(o.x, o.z) > 1.7) { if (o.me) say(g, 'over_', {}); continue } for (const b of H.boards) if (!b.hit && Math.abs(b.d - e) < 3) { b.hit = .01; b.v = o.sp; if (o.me) { slow(g, .22); c.safe = .8 } say(g, 'boards', {b, me: o.me, car: o}) } }
  for (const b of H.boards) if (b.hit) b.hit += dt
}
