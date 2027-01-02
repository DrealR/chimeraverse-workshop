// The whole race, with nothing drawn. Same input, same race.
import {COURSE, VINES, TREES, treeOver, LONG, FALL, STORM, clamp, mix, smooth, land, roadX, roadA, across, at, half, bounds, overGap, stormAt, canyon, START, FINISH, LIP, FAR, SHELF, lakeAt, ROCKS, DROPS, RINGS, POSTS, WHIRLS, RAMPS, RAMP} from './track.mjs'
import * as HILL from './hills-rules.mjs'
import * as ICE from './ice-rules.mjs'
import * as CITY from './city-rules.mjs'
import {PLAIN} from './parts.mjs'
export const G = 24, TOP = 54, FAST = 77
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), B = {lo: 0, hi: 0, wall: false}
// who is racing: where they line up, how fast they like to go, which way they take in the canyon
export const RACERS = [
  {id: 'you', name: 'You', grid: [0, 0], top: TOP},
  {id: 'mirage', name: 'Mirage', grid: [24, 0], top: 58},
  {id: 'mule', name: 'Big Anvil', grid: [12, -7], top: 52.4, heavy: 1},
  {id: 'pepper', name: 'Pepper', grid: [12, 7], top: 53, high: 1},
  {id: 'nine', name: 'Nine', grid: [0, -8.5], top: 51.6},
  {id: 'tumble', name: 'Tumble', grid: [0, 8.5], top: 52.2, high: 1},
  {id: 'juno', name: 'Juno', grid: [18, -3.5], top: 52.8, high: 1}, {id: 'brick', name: 'Brick', grid: [-12, 7], top: 51.8, heavy: 1}, {id: 'dot', name: 'Dot', grid: [18, 3.5], top: 52.6, high: 1},
  {id: 'rattle', name: 'Rattle', grid: [-10, -7], top: 52.4}, {id: 'clover', name: 'Clover', grid: [24, 9], top: 52, high: 1}, {id: 'boone', name: 'Boone', grid: [24, -9], top: 52.3}]
// a held slide pays in three steps: seconds held, then how long the kick lasts
export const HEAT = [.45, .9, 1.4], KICK = [0, .6, 1.05, 1.7], tier = t => t > HEAT[2] ? 3 : t > HEAT[1] ? 2 : t > HEAT[0] ? 1 : 0
// the three cups. Cup 1 is a friendly race. In the next two a few of them race you all the way to the line: they save their boost, get in your way, and hit sooner
export const HARD = [{chase: [], warn: .85, rest: 1, again: 0, sprint: 0}, {chase: ['pepper', 'juno'], warn: .75, rest: .8, again: .2, sprint: -1.6, tank: 2, hold: 1.1, wait: 3.2}, {chase: ['pepper', 'juno', 'rattle', 'boone'], warn: .66, rest: .65, again: .4, sprint: -.4, tank: 4.5, hold: 1.5, wait: 2.2}]
// rule: what is different today. last: you start behind everybody. dry: no boost
export const newRace = (level = 0, crew = false, rule = null, kit = null) => {
  const hard = HARD[level]
  const cars = RACERS.map((r, i) => { const z = START + r.grid[0] - (rule === 'last' && !i ? 34 : 0), x = at(r.grid[1], z); return {...r, ...(i === 1 ? {name: COURSE.champ} : {}), i, me: !i, kit: i ? PLAIN : {...PLAIN, ...kit}, x, y: land(x, z), z, vx: 0, vy: 0, vz: 0, yaw: 0, sp: 0, wheel: 0, hold: 0, slide: 0, drift: 0, heat: 0, loose: 0, draft: 0, rolled: 0, airT: 0, ground: true, pitch: 0, roll: 0, squash: 0, sv: 0, charge: i ? 0 : 35, boost: 0, push: 0, out: 0, safe: 0, knock: 0, spin: 0, lane: r.grid[1] * .8, chase: hard.chase.indexOf(r.id) + 1, place: i + 1, time: 0, atk: null, hp: r.id === 'mirage' ? 9 : r.heavy ? 3 : 1, outMax: 1.15, wing: 0, trick: 0, flip: 0, stuck: 0} })
  return {level, hard, rule, crew, lean: 0, wheel2: 0, pick: null, many: 0, stomp: null, t: 0, st: 'ready', count: 3.4, pace: 1, cars, me: cars[0], ev: [], line: null, cool: 0, can: null, helper: false, course: COURSE.id, rocks: ROCKS.map(r => ({...r, t: r.fall ? 0 : 9})), drops: DROPS.map(o => ({...o})), rings: RINGS.map(o => ({...o})), trees: TREES.map(o => ({...o})), logs: (COURSE.logs || []).map(([z, a]) => ({z, a, d: 0, up: 1})), herd: null, duel: null, hill: COURSE.id === 'hills' ? HILL.newHills() : null, ice: COURSE.id === 'ice' ? ICE.newIce() : null, city: COURSE.city ? CITY.newCity() : null, hold: false, posts: POSTS, whirls: WHIRLS.map(w => ({...w})), whale: null, bombs: [], foe: null, next: 5.5, last: '', slow: 0, over: null, maw: null, jumped: 0, ringRun: 0, stats: {slings: 0, swings: 0, knocks: 0, rings: 0, drops: 0, smashes: 0, dodges: 0, logs: 0, vines: 0, dives: 0, mills: 0, pulled: 0, surf: 0, snowed: 0, whales: 0, hops: 0, dips: 0, bank: 0, drifts: 0, kick: 0, drafts: 0, tricks: 0, piles: 0, stomps: 0, paybacks: 0, leaned: 0, close: 0, busted: 0, air: 0, passed: 0, best: 6}}
}
const say = (g, k, more) => g.ev.push({k, ...more})

const woods = () => COURSE.id === 'forest', wetAt = z => COURSE.ford && z > COURSE.ford[0] + 30 && z < COURSE.ford[1] - 30
// the ground, and any log floating on the river: round at the sides, easy to climb at the back
const ground = (g, x, z) => { let h = land(x, z); for (const r of RAMPS) { const q = z - r.z; if (q > 0 && q <= RAMP.long) { const e = Math.abs(across(x, z) - r.d); if (e < RAMP.wide + .9) h += RAMP.high * q / RAMP.long * smooth(RAMP.wide + .9, RAMP.wide, e) } } if (g.logs.length && wetAt(z)) for (const l of g.logs) { const dz = z - l.z; if (Math.abs(dz) > 14) continue; const e = Math.abs(across(x, z) - l.d); if (e < 3.7) h = Math.max(h, mix(h, COURSE.ford[2] + 1.5, smooth(3.7, 2.2, e) * smooth(-14, -7, dz) * smooth(14, 12, dz) * l.up)) } return h }

// ---------- steering for everyone who is not a person ----------
export const pilot = (g, c) => {
  const w = half(c.z), look = 14 + c.sp * .5; let lane = c.lane, zt = c.z + look * Math.cos(roadA(c.z))
  if (zt > SHELF[0] - 75 && zt < SHELF[1] + 10) lane = (c.high ?? true) ? 12.5 : clamp(lane, -14, -6); else if (canyon(zt) > .3) lane = clamp(lane, -7.5, 7.5); if (c.z > SHELF[0] && c.z < SHELF[1] && across(c.x, c.z) < 2 && c.y < land(at(8, c.z), c.z) - 4) lane = Math.min(lane, -8)
  for (const r of g.rocks) if (r.z > c.z - 2 && r.z < c.z + 115 && r.t > 0 && Math.abs(r.d - lane) < r.r + 3.2) { const s = lane === r.d ? 1 : Math.sign(lane - r.d); lane = r.d + s * (r.r + 3.6); if (Math.abs(lane) > w - 1) lane = r.d - s * (r.r + 3.6) }
  for (const t of g.trees) if (t.z > c.z - 2 && t.z < c.z + 135 && (t.t > 0 || c.me) && !(c.i > 1 && (Math.round(t.z) + c.i * 3) % 7 < 2)) lane = t.side * 9 // some of them do not look up
  if (c.me && g.over && woods()) lane = g.over.od; if (g.duel?.lock && g.duel.st === 'run' && c.me) { const o = g.cars[1], q = across(o.x, o.z); if (o.z > c.z - 4) lane = q > 0 ? q - 9 : q + 9 }
  if (c.me && g.helper && g.logs.length && c.z > COURSE.ford[0] && wetAt(c.z + 20)) { const l = g.logs.map(l => { const s = (l.z - c.z) / Math.max(20, c.sp), k = (l.a + (g.t + Math.max(0, s)) * 4.2) % 40; return {z: l.z, d: 20 - k, k} }).find(l => l.z > c.z - 8 && l.k > 5 && l.k < 34 && Math.abs(l.d) < 13); if (l) lane = l.d }
  if (c.me && g.helper) { const o = g.rings.find(o => !o.got && o.high && o.z > c.z + 6); if (overGap(c.z) && o) lane = (o.x - roadX(o.z)) }
  if (g.hill) { const s = HILL.steer(g, c); if (s !== null) return s; lane = HILL.lane(g, c, lane) }
  if (g.ice) lane = ICE.lane(g, c, lane)
  if (g.city) lane = CITY.lane(g, c, lane)
  const err = wrap(Math.atan2(at(lane, zt) - c.x, zt - c.z) - c.yaw); return clamp(-err * 2.7, -1, 1)
}

// ---------- one car, one small moment ----------
const GRIP = 1.8
const drive = (g, c, steer, boost, dt) => {
  const road = roadA(c.z), up_ = g.ice ? ICE.lift(g, c) : 0, L = (x, z) => ground(g, x, z) + up_; c.safe = Math.max(0, c.safe - dt); c.knock = Math.max(0, c.knock - dt); c.push = Math.max(0, c.push - dt)
  c.wheel += (steer - c.wheel) * Math.min(1, dt * 9)
  const flying = !c.ground && c.airT > .14; let tum = 0
  if (c.out > 0) { // tumbling: it rolls, the cousins land it back on its wheels, nothing is lost
    c.out -= dt; c.wheel = c.drift = 0; c.yaw += wrap(road - c.yaw) * dt * 4; const v = tum = mix(c.sp, 24, dt * 2.4); c.vx = Math.sin(road) * v; c.vz = Math.cos(road) * v; const d = across(c.x, c.z); c.vx -= clamp(d * .7, -10, 10); if (c.out <= 0) { c.out = 0; c.safe = 1.6; c.push = .5; if (c.me) say(g, 'upright') } }
  else {
    const heavy = c.heavy ? .85 : 1, line = c.me && g.line, k = clamp(c.sp / 16)
    c.hold = !flying && Math.abs(c.wheel) > .62 && c.sp > 28 ? c.hold + dt : 0
    if (!c.me) c.slide = c.hold > .3 ? Math.min(1, c.slide + dt * 4) : Math.max(0, c.slide - dt * 4)
    else { // your slide: hold a turn and it starts. Keep turning that way and it pays more and more. Let go and it kicks. A little hop does not end it
      const dir = Math.sign(c.wheel), same = dir === c.drift && Math.abs(c.wheel) > .12; const tug = g.hill?.tug && g.hill.tug.st !== 'done' || g.ice?.slab && g.ice.slab.st !== 'done'; if (tug) c.drift = 0; if (!tug && !c.drift && c.hold > .3) { c.drift = dir; c.heat = c.loose = 0; say(g, 'drift') }
      if (c.drift) { c.loose = same || flying && c.airT < .9 ? 0 : c.loose + dt; if (!flying) { const n = tier(c.heat); if (same) { const with_ = g.crew && g.lean * c.drift > .3; c.heat += dt * (with_ ? 1.6 : 1) * c.kit.heat; if (with_) g.stats.leaned += dt } c.charge = Math.min(100, c.charge + 15 * dt); if (tier(c.heat) > n) say(g, 'spark', {n: n + 1}) }
        if (c.loose > .12 || dir === -c.drift && Math.abs(c.wheel) > .12 || c.sp < 24) { const n = tier(c.heat); if (n) { c.push = Math.max(c.push, KICK[n]); g.stats.drifts++; g.stats.kick = Math.max(g.stats.kick, n); say(g, 'grip', {n}); if (g.crew) g.stomp = {t: .85, n} } c.drift = 0 } }
      c.slide = c.drift && !flying ? Math.min(1, c.slide + dt * 4) : Math.max(0, c.slide - dt * 4) }
    c.yaw -= c.wheel * (flying ? .5 : .92 + (c.me ? -.2 : .42) * c.slide) * k * heavy * c.kit.turn * dt
    let fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), f = c.vx * fx + c.vz * fz, l = c.vx * fz - c.vz * fx; const l0 = Math.abs(l); l *= Math.exp(-(flying ? .9 : c.knock ? 2.2 : (7 - 4.1 * c.slide) * (g.ice ? 1 - .5 * lakeAt(c.z) : 1)) * dt)
    if (!flying) f = Math.sign(f || 1) * Math.sqrt(f * f + Math.max(0, l0 * l0 - l * l) * .85) // a turn costs a little, never pays
    c.boost = boost && c.charge > 0 ? 1 : 0; if (c.boost) c.charge = Math.max(0, c.charge - 30 * c.kit.burn * dt)
    let top = c.top + c.kit.top + (c.boost ? 21 + c.kit.boost : 0) + (c.push > 0 ? 15 : 0) - (c.knock ? 22 : 0) - (c.tug ? 9 : 0) - (c.brake ? 34 : 0); if (line && g.line.kind === 'sling') top = Math.max(top, Math.min(88, g.line.car.sp + 24)); if (line && g.line.kind === 'swing') top += 13; if (line && g.line.kind === 'vine') top = 80; if (c.me && g.hill) top += Math.min(3, g.hill.flow) * 2.5; if (g.hill && c.z > 100 && c.z < 470) top = Math.max(top, 71); if (g.ice && c.z > COURSE.slope[0] && c.z < COURSE.slope[1]) top = Math.max(top, c.push > 0 || c.boost ? 78 : 66)
    if (c.z > LIP - 125 && c.z < LIP) top = Math.max(top, 69); if (c.z >= LIP && overGap(c.z)) top = c.me && woods() ? c.push > 0 || line ? 78 : 54 : c.me && g.ice ? (c.push > 0 ? 82 : 62) - (c.tug ? 14 : 0) : Math.max(top, 64); if (c.done) top = c.z > FINISH + 120 ? 0 : 26
    f += (top - f) * (1 - Math.exp(-(top > f ? (c.boost || c.push || line || top > 80 ? 1.5 : .62) * c.kit.pull : c.brake || c.done ? 1.1 : .5) * dt)); if (g.st === 'ready') f = 0
    const off = Math.abs(across(c.x, c.z)) - half(c.z); if (off > 0 && !flying) f *= Math.exp(-clamp(off / 16) * .5 * dt) // deep sand
    c.vx = fx * f + fz * l; c.vz = fz * f - fx * l
  }
  c.tug = Math.max(0, (c.tug || 0) - dt); c.x += c.vx * dt; c.z += c.vz * dt; c.sp = tum || Math.hypot(c.vx, c.vz) // the nudge back to the middle while you tumble is not speed
  // the river pushes everybody to the right. On a log you ride with it, high and dry and fast
  if (wetAt(c.z) && c.ground) { const l = g.logs.find(l => l.up > .6 && Math.abs(c.z - l.z) < 12 && Math.abs(across(c.x, c.z) - l.d) < 2.7), a = roadA(c.z), v = l ? 4.2 : 6 + 4 * Math.sin(c.z * .03); c.x -= Math.cos(a) * v * dt; c.z += Math.sin(a) * v * dt; if (l) { c.push = Math.max(c.push, .25); if (c.me) { c.charge = Math.min(100, c.charge + 26 * dt); if (!l.rode) { l.rode = 1; g.stats.logs++; say(g, 'log', {l}) } } } }
  // the edges of the road: slide along them, never stop dead
  bounds(c.z, c.y, B); const d = across(c.x, c.z), over = d > B.hi ? d - B.hi : d < B.lo ? d - B.lo : 0
  if (over) { const a = roadA(c.z), nx = Math.cos(a), nz = -Math.sin(a), s = Math.sign(over), out = (c.vx * nx + c.vz * nz) * s, pw = B.wall ? Math.min(1, 34 * dt / Math.abs(over)) : Math.min(1, dt * 3); c.x -= over * nx * pw; c.z -= over * nz * pw; if (out > 0) { const e = B.wall ? 1.25 : dt * 5; c.vx -= nx * out * s * e; c.vz -= nz * out * s * e } c.yaw += wrap(a - s * .05 - c.yaw) * Math.min(1, dt * (B.wall ? 7 : 3)); if (B.wall && out > 3 && c.me) say(g, 'scrape', {hard: out, side: s}) }
  // up and down
  const h = L(c.x, c.z), e = 1, hx = (L(c.x + e, c.z) - L(c.x - e, c.z)) / (2 * e), hz = (L(c.x, c.z + e) - L(c.x, c.z - e)) / (2 * e), slope = clamp(c.vx * hx + c.vz * hz, -34, 24)
  const gap = overGap(c.z) && c.y > -60, glide = gap && !c.ground, vine = c.me && woods(), kite = c.me && g.hill && glide; c.wing = clamp(c.wing + (glide && !vine && (!c.me || g.winged) ? 3 : -2.4) * dt)
  const sea = g.ice && glide; if (sea && c.me) ICE.fly(g, c, dt); else if (kite) HILL.fly(g, c, dt); else c.vy -= G * (glide ? vine || sea ? .7 : mix(.5, .3, c.wing) : c.vy < 0 && c.flip > 0 ? .85 : 1) * (glide || c.airT < .2 || overGap(c.z) ? 1 : c.kit.fall) * dt
  if (glide && vine) { // no wing here. If no bough catches you, the treetops do: springy, slow, and never a fall
    const need = mix(13, 1, clamp((c.z - LIP) / (FAR - LIP))); if (!g.line && c.y < need && c.vy < 0) { c.y = need; c.vy = 15; c.tug = .7; c.airT = Math.max(c.airT, .3); say(g, 'boughs') } }
  else if (sea) { if (!c.me) ICE.skim(g, c) }
  else if (glide && !kite) { const need = mix(16, 7, clamp((c.z - LIP) / (FAR - LIP))) + 6 + (COURSE.sky || 0); if (c.y < need) c.vy = Math.max(c.vy, (need - c.y) * 1.6); c.vy = Math.max(c.vy, -11) } // the wing always makes it across
  c.y += c.vy * dt
  // after a landing the tires hold on: bumps are driven over, not flown over, so you always get to drive before the next jump. A wooden ramp or the big jump still throws you
  c.grip = Math.max(0, (c.grip || 0) - dt); let held = 0; if (c.grip && c.ground && c.me && !c.out) c.charge = Math.min(100, c.charge + 5 * dt); if (g.ice && c.ground && c.y > h && c.y - h < 4 && ICE.seated(g, c)) c.y = h; else if (c.grip && c.ground && !gap && c.y > h && c.y - h < 2.2 && !(c.z > LIP - 115 && c.z <= LIP + 1)) { if (c.y - h < .25) c.y = h; else { c.y -= .25; c.vy = slope; held = 1 } }
  if (c.y <= h) { if (h - c.y > 6 && gap) c.y = h; const hit = slope - c.vy; if (!c.ground && c.airT > .22) { c.grip = c.me && g.hill?.dive ? 1 : GRIP; c.sv -= clamp(hit * .3, 0, 8); if (c.me) say(g, 'land', {hit, air: c.airT}); if (c.me && c.rolled && c.flip < .12 && !overGap(c.z)) { c.push = Math.max(c.push, 1.1); g.stats.tricks++; say(g, 'trick') } if (c.airT > .75) { c.push = Math.max(c.push, .4); if (c.me) c.charge = Math.min(100, c.charge + 7) } } c.y = h; c.vy = slope; c.ground = true; c.airT = 0; c.flip = 0; c.rolled = 0 }
  else if (!held) { if (c.ground && c.vy > 6 && c.me) say(g, 'leap'); c.ground = false; c.airT += dt; if (c.me) g.stats.air += dt }
  // how it leans, dips and settles
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), up = c.airT > .14 ? Math.atan2(c.vy, c.sp + 14) * .55 : Math.atan(hx * fx + hz * fz), lean = c.airT > .14 ? c.wheel * .22 : Math.atan(hx * fz - hz * fx) - c.wheel * .07 * clamp(c.sp / 30), k = Math.min(1, dt * (c.airT > .14 ? 3.2 : 13))
  c.pitch += (up - c.pitch) * k; c.roll += (lean - c.roll) * k; c.sv += (-c.squash * 190 - c.sv * 15) * dt; c.squash = clamp(c.squash + c.sv * dt, -.42, .25); if (c.flip > 0) c.flip = Math.max(0, c.flip - dt / .85)
  if (!c.done && c.i !== 1) for (const t of g.trees) if (t.t > FALL * .7 && Math.abs(t.z - c.z) < 3.7) { // a fallen tree is solid, always, even just after a crash: you stop against it and are thrown up and over
    const s = (t.d - across(c.x, c.z)) * t.side, mid = t.y + treeOver(t, across(c.x, c.z)), thick = 1.45 - .75 * s / LONG, top = mid + thick + 2.6 * smooth(24, 31, s), dz = c.z - t.z; if (mid - thick > c.y + 2.3 || c.y > top - .1) continue
    if (c.y > top - .8 && c.vy <= 0) { c.y = top; c.vy = 7; c.ground = false; continue } // coming down on top of it: it bounces off
    c.x -= c.vx * dt; c.z -= c.vz * dt; if (Math.abs(dz) < 2) c.z += (dz > 0 ? 30 : -30) * dt; c.vy = Math.max(c.vy, Math.sqrt(2 * G * (top + 1.6 - c.y))); c.ground = false; c.airT = Math.max(c.airT, .2)
    if (!c.out) { c.out = c.outMax = 1.3; c.sp *= .5; say(g, 'thump', {car: c}); if (c.me) { say(g, 'crash', {tree: 1}); g.line = null } } return }
  if (c.out || c.done) return
  c.stuck = g.st === 'race' && g.clock > 2 && c.sp < 13 && !c.brake ? c.stuck + dt : 0; if (c.stuck > .7) { c.stuck = 0; c.out = c.outMax = .8; c.vy = 9; c.ground = false; c.airT = .2; c.sp = 14; if (c.me) { g.line = null; say(g, 'hop') } return } // wedged against something: they hop it free
  for (const r of g.rocks) if (r.t > .8 && Math.abs(r.z - c.z) < 8) { const dx = c.x - r.x, dz = c.z - r.z, m = Math.hypot(dx, dz) || .01, R = r.r + 1.35; if (m > R || c.y > r.y + r.r * 1.25) continue; const nx = dx / m, nz = dz / m, vn = c.vx * nx + c.vz * nz; c.x = r.x + nx * R; c.z = r.z + nz * R; if (vn >= 0) continue
    if (-vn > c.sp * .74 && c.sp > 34 && !c.safe && c.id !== 'mirage') { c.out = c.outMax = 1.15; c.vy = 9; c.ground = false; c.airT = .2; c.sp *= .5; if (c.me) { say(g, 'crash'); g.line = null } } else { c.vx -= nx * vn * 1.35; c.vz -= nz * vn * 1.35; c.yaw += wrap(Math.atan2(c.vx, c.vz) - c.yaw) * .6; if (c.me) say(g, 'bump', {hard: -vn}) } }
}

// ---------- they fight back ----------
const soon = (g, t) => g.hard.again && Math.random() < g.hard.again ? .7 : t * g.hard.rest // in the harder cups the next one sometimes comes right behind the first
// a grudge: whoever gets you becomes your rival. They stay close and brag. Hit them back and your whole tank fills up
export const grudge = (g, o) => { if (!o || o.me || o.i === 1 || g.foe?.i === o.i || g.me.z > FINISH - 700) return; g.foe = {i: o.i, t: 0}; say(g, 'foe', {car: o}) }
const even = (g, o) => { if (g.foe?.i !== o.i) return; g.foe = null; if (!o.out) { o.out = o.outMax = 2; o.vy = 16; o.y += .4; o.ground = false; o.airT = .3; o.spin = o.knock = 0 } g.stats.paybacks++; g.me.charge = 100; g.me.push = Math.max(g.me.push, .6); say(g, 'payback', {car: o}) }
// a rival takes a big hit: most of them fly, the tough ones spin
export const smash = (g, o, side = 1) => {
  g.stats.smashes++; g.slow = .75; o.atk = null; o.hp--; g.me.charge = Math.min(100, g.me.charge + 16); g.cool = .5; g.next = g.clock + (overGap(g.me.z) ? .55 : soon(g, 2.2))
  if (o.hp > 0) { o.knock = 1.5; o.spin = 1; o.vx += side * 13; if (o.id === 'mirage') o.tug = 1.2 } else { o.hp = o.heavy ? 2 : 1; o.out = o.outMax = 2; o.vy = 16; o.y += .4; o.ground = false; o.airT = .3; o.lane = side * 9
    // a pileup: whoever is right next to a flying car goes with it
    let n = 1; for (const e of g.cars) if (e !== o && !e.me && e.i !== 1 && !e.heavy && !e.out && !e.done && Math.abs(e.z - o.z) < 11 && Math.abs(e.x - o.x) < 7 && n < 4) { n++; e.atk = null; e.out = e.outMax = 1.7 + n * .1; e.vy = 12 + n * 2; e.y += .3; e.ground = false; e.airT = .3; g.stats.smashes++; say(g, 'thump', {car: e, pile: 1}) } if (n > 1) { g.stats.piles++; g.slow = 1; say(g, 'pile', {n, car: o}) } }
  say(g, 'smash', {car: o, side, big: o.out > 0}); even(g, o)
}
const rough = (g, k) => { const c = g.me; if (c.out || c.safe) return; k = Math.min(.6, k * c.kit.hit); c.vx *= 1 - k; c.vz *= 1 - k; c.safe = 1.1; if (g.line) { g.line = null; g.cool = .6 } }
const fight = (g, dt) => {
  const c = g.me, d = across(c.x, c.z); if ((woods() || g.hill || g.ice) && c.z > LIP - 40) g.clash = 1; const busy = g.hill && HILL.busy(g, c) || g.ice && ICE.busy(g, c) || g.city && CITY.busy(g, c) || (g.duel && g.duel.st !== 'done') || woods() && (c.z > COURSE.duel - 230 && c.z < COURSE.duel + 30 || overGap(c.z) || c.z > COURSE.wreck - 60 && c.z < COURSE.wreck + 190) || g.cars.some(o => o.atk) || g.bombs.length || g.over, air = overGap(c.z)
  if (g.st !== 'race' || c.done) { for (const o of g.cars) o.atk = null; g.bombs.length = 0; return }
  // somebody always has their eye on you
  if (!busy && !c.out && !g.line && g.clock > g.next && c.z < FINISH - 130 && !(c.z > LIP - 330 && c.z < LIP + 14) && !(c.z > COURSE.takes - 105 && c.z < COURSE.takes + 45) && !g.trees.some(t => t.z > c.z - 5 && t.z < c.z + 190) && !(c.z > SHELF[0] - 90 && c.z < SHELF[1]) || (air && !g.clash && !c.ground && c.z > LIP + 40)) {
    let L = g.cars.filter(o => !o.me && !o.out && !o.done && !o.knock && Math.abs(o.z - c.z) < 95), who = null, kind = 'ram'
    if (air) { g.clash = 1; who = Math.abs(g.cars[1].z - c.z) < 60 ? g.cars[1] : null } else {
      const ahead = g.cars.filter(o => !o.me && !o.out && !o.done && !o.knock && o.z > c.z + 18 && o.z < c.z + 105), side = L.filter(o => o.id !== 'mirage' || c.z > FAR + 140); if (g.last !== 'bomb' && ahead.length && canyon(c.z) < .3) { kind = 'bomb'; who = ahead[Math.random() * ahead.length | 0] } else who = side.sort((a, b) => (canyon(c.z) > .3 ? (b.heavy || 0) - (a.heavy || 0) : 0) || Math.abs(a.z - c.z) - Math.abs(b.z - c.z))[0]; if (kind === 'ram' && g.foe) who = side.find(o => o.i === g.foe.i) || who }
    if (who) { g.last = kind; if (kind === 'ram') who.atk = {t: 0, st: 'come', side: Math.sign(across(who.x, who.z) - d) || 1}; else { who.atk = {t: 0, st: 'aim'}; say(g, 'aim', {car: who}) } } else g.next = g.clock + .8 }
  for (const o of g.cars) { const a = o.atk; if (!a) continue; a.t += dt; const lat = across(o.x, o.z) - d, dz = o.z - c.z, move = (want, v) => { const s = clamp((want - lat) * 5, -v, v) * dt, n = roadA(o.z); o.x += Math.cos(n) * s; o.z -= Math.sin(n) * s }
    if (o.out || c.out) { o.atk = null; g.next = g.clock + 1.5; continue }
    if (a.st === 'come') { const w = half(c.z) - 2; if (Math.abs(d + a.side * 6.4) > w) a.side *= -1; move(a.side * 6.4, 13); if (air) o.y += (c.y - o.y) * Math.min(1, dt * 4); if (Math.abs(dz) < 3 && Math.abs(lat - a.side * 6.4) < 1.6) { a.st = 'warn'; a.t = 0; say(g, 'warn', {car: o, side: a.side}) } else if (a.t > 5) { o.atk = null; g.next = g.clock + .6 } }
    else if (a.st === 'warn') { move(a.side * (6.4 + Math.sin(a.t * 3.6) * 1.3), 9); if (air) o.y += (c.y - o.y) * Math.min(1, dt * 6); if (a.t > g.hard.warn) { a.st = 'lunge'; a.t = 0; say(g, 'lunge', {car: o}) } }
    else if (a.st === 'lunge') { move(a.side * 1.6, 21); if (Math.abs(lat) < 3.1 && Math.abs(dz) < 4.6) { const n = roadA(c.z); o.atk = null; g.next = g.clock + 2.6 * g.hard.rest; rough(g, .2); c.vx -= Math.cos(n) * a.side * 12; c.vz += Math.sin(n) * a.side * 12; say(g, 'slammed', {car: o, side: a.side}); grudge(g, o) } else if (a.t > .55) { o.atk = null; o.knock = .9; o.spin = 1; g.next = g.clock + soon(g, 2.2); g.stats.dodges++; c.charge = Math.min(100, c.charge + 18); say(g, 'dodged', {car: o}) } }
    else if (a.t > .7) { o.atk = null; g.next = g.clock + 3 * g.hard.rest; if (dz > 10) for (let i = 0; i < 3; i++) { const T0 = clamp(dz / 34, .8, 1.7), back = dz / T0, tx = roadX(c.z + c.vz * T0) + (d + (i - 1) * 7.5); g.bombs.push({x: o.x, y: o.y + 2, z: o.z - 2, vx: (tx - o.x) / T0, vy: 7 + i * 2, vz: c.vz - back, t: -i * .12, by: o, back: 0}) } say(g, 'throw', {car: o}) } }
  for (const b of g.bombs) { b.t += dt; if (b.t < 0) { b.x = b.by.x; b.y = b.by.y + 2; b.z = b.by.z - 2; continue } if (b.back) { const o = b.by, m = Math.hypot(o.x - b.x, o.y + 1 - b.y, o.z - b.z) || 1, v = 95 * dt; if (m < 4 || o.out) { b.dead = 1; say(g, 'boom', {b, far: 1}); if (!o.out) smash(g, o, Math.random() < .5 ? 1 : -1); continue } b.x += (o.x - b.x) / m * v; b.y += (o.y + 1 - b.y) / m * v; b.z += (o.z - b.z) / m * v; continue }
    b.vy -= 30 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = land(b.x, b.z) + .8; if (b.y < h) { b.y = h; b.vy = Math.max(8, Math.abs(b.vy) * .75); say(g, 'bounce', {b}) }
    if (Math.abs(b.z - c.z) < 2.8 && Math.abs(b.x - c.x) < 2.5 && Math.abs(b.y - c.y - 1) < 3) { b.dead = 1; if (!c.safe && !c.out) { rough(g, .3); c.vy = 8; c.ground = false; c.airT = .2; say(g, 'boom', {b, hit: 1}); grudge(g, b.by) } } else if (b.z < c.z - 7 || b.t > 6) { b.dead = 1; say(g, 'boom', {b, near: Math.abs(b.x - c.x) < 6}) } }
  if (g.bombs.some(b => b.dead)) g.bombs = g.bombs.filter(b => !b.dead)
  // early on, Big Anvil shows everybody what kind of race this is: Nine goes over your head
  if (woods() && !g.shown && c.z > COURSE.wreck) { g.shown = 1; g.herd = {z: c.z + 42, t: 0}; g.slow = .9; g.next = g.clock + 4.5; say(g, 'herd') } if (g.herd) g.herd.t += dt
  if (!g.shown && c.z > COURSE.wreck && !c.out) { g.shown = 1; const o = g.cars[4], n = g.cars[2]; for (const [q, dd, z] of [[o, d - 2, 32], [n, d + 6, 34]]) { q.z = c.z + z; q.x = at(dd, q.z); q.y = land(q.x, q.z); q.yaw = roadA(q.z); q.atk = null; q.out = 0 } o.out = o.outMax = 2.1; o.vy = 21; o.ground = false; o.airT = .3; o.sp = 26; o.vz = 26; n.sp = 60; g.slow = 2.1; g.cool = 2; g.next = g.clock + 2.6; say(g, 'wreck', {car: o, by: n}) }
  // the storm takes Crafty off the back. He holds on to the line, and something is hunting him
  if (!g.taken && c.z > COURSE.takes && c.ground && !c.out) { g.taken = 1; g.line = null; g.over = {t: 0, n: 0, wait: .9, L: 9.5, lat: 0, v: 0, bites: 0, y: 2.6, vy: 6, od: d, hold: 0, under: 0, turn: d > 0 ? 3.2 : 0}; for (const o of g.cars) o.atk = null; g.bombs.length = 0; g.slow = .8; say(g, 'over') }
  const v = g.over; if (v && woods()) { // the owl has your driver. It weaves; stay under him, and Crafty's line gets shorter
    v.t += dt; c.safe = Math.max(c.safe, .3); v.wait = Math.max(0, v.wait - dt); const w = half(c.z) - 3.5, go = clamp(Math.sin(v.t * .95 + v.turn) * 9.5 + Math.sin(v.t * 2.1) * 2, -w, w)
    if (v.n < 4) { if (v.t > .8) { v.od += clamp((go - v.od) * 3, -9.5, 9.5) * dt; if (g.crew) v.od = clamp(v.od + g.wheel2 * 15 * dt, -w, w) } v.under = v.t > .8 && Math.abs(v.od - d) < 3.6 ? 1 : 0; v.hold = clamp(v.hold + (v.under ? .235 : -.05) * dt); if (v.hold > .3 + v.bites * .33 && v.bites < 2) { v.bites++; v.turn += 2.4; g.maw = {t: 0, side: 1, long: 1.2}; say(g, 'maw') } if (c.z > COURSE.duel - 60 || v.t > 12) v.hold = 1
      const k = v.hold >= 1 ? 4 : Math.floor(v.hold * 4); if (k > v.n) { v.n = k; say(g, 'pull', {n: k}) } v.lat = v.od - d; v.L += (9.2 - 6.4 * v.hold - v.L) * Math.min(1, dt * 5) }
    else { v.lat *= Math.exp(-7 * dt); v.L -= v.L * Math.min(1, dt * 5); if (v.L < .5) { g.over = null; g.next = g.clock + 1.5; c.charge = 100; c.push = 1.2; g.slow = .5; say(g, 'saved') } } }
  else if (v) { v.t += dt; c.safe = Math.max(c.safe, .3); v.wait = Math.max(0, v.wait - dt); const want = 9.5 - v.n * 2.1; v.L += (want - v.L) * Math.min(1, dt * 6); v.v += (c.wheel * 26 + g.lean * 24 - v.lat * 7 - v.v * 1.3) * dt; v.lat = clamp(v.lat + v.v * dt, -7, 7); v.vy -= 20 * dt; v.y += v.vy * dt; if (v.y < 0) { v.y = 0; v.vy = c.sp > 20 ? 2.2 + Math.random() * 3 : 0 }
    if (!g.maw && v.bites < 3 && v.t > 1.1 + v.bites * 2.5 && v.n < 4) { g.maw = {t: 0, side: v.bites % 2 ? -1 : 1, long: 2.1}; v.bites++; say(g, 'maw') } if (c.z > STORM[1] - 60 || v.t > 10) v.n = 4; if (v.n >= 4 && v.L < 2) { g.over = null; g.next = g.clock + 1.5; c.charge = 100; c.push = 1.2; g.slow = .5; say(g, 'saved') } }
  if (g.maw) { const m = g.maw, was = m.t; m.t += dt; if (was < .95 && m.t >= .95) say(g, 'snap'); if (m.t > m.long) g.maw = null }
}

// ---------- what Crafty can do right now ----------
export const chance = g => {
  const c = g.me; if (g.st !== 'race' || c.out || c.done || g.line) return null
  if (g.hill) { const a = HILL.chance(g); if (a !== undefined) return a }
  if (g.ice) { const a = ICE.chance(g); if (a !== undefined) return a }
  if (g.city) { const a = CITY.chance(g); if (a) return a }
  if (g.over && woods()) return g.over.under && g.over.wait <= 0 && g.over.n < 4 ? {kind: 'pull'} : null
  if (g.duel && g.duel.st !== 'done') return null
  if (g.over) return g.over.wait > 0 || g.over.n >= 4 ? null : {kind: 'pull'}
  const foe = g.cars.find(o => o.atk && (o.atk.st === 'warn' || o.atk.st === 'lunge')); if (foe) return {kind: 'counter', car: foe}
  const b = g.bombs.find(b => !b.back && b.t > 0 && b.z > c.z && b.z - c.z < 30 && Math.abs(b.x - c.x) < 7); if (b) return {kind: 'bat', bomb: b, car: b.by}
  if (g.stomp && c.ground) return {kind: 'stomp'}
  if (overGap(c.z) && !c.ground && woods()) { const p = VINES.find(p => !p.off && c.z > p.z - 52 && c.z < p.z - 9); if (p) return {kind: 'vine', post: p} } else if (overGap(c.z) && !c.ground && !g.winged) return {kind: 'wing'}
  if (c.airT > .22 && c.flip <= 0 && c.y - land(c.x, c.z) > 1.6 && (g.winged && overGap(c.z) ? c.z < FAR - 90 : true)) return {kind: 'flip'}
  if (g.cool > 0) return null
  if (g.ice) { const a = ICE.roll(g); if (a) return a }
  for (const p of g.posts) if (c.z > p.z - 85 && c.z < p.z - 14) return {kind: 'swing', post: p}
  const k = near(g); if (k.knock) return {kind: 'knock', car: k.knock}
  const car = k.list.includes(g.pick) ? g.pick : k.best; return car ? {kind: 'sling', car} : null
}
// everybody Crafty's line can reach, from left to right, and the closest of them
const near = g => {
  const c = g.me, list = []; let best = null, far = 64; for (const o of g.cars) { if (o.me || o.done || o.out || o.i === 1 && g.hill?.alt > 3) continue; const dz = o.z - c.z, dx = o.x - c.x; if (Math.abs(dz) < 6.5 && Math.abs(dx) < 8 && !o.knock) return {knock: o, list, best}; const m = Math.hypot(dx, dz); if (dz > 9 && (o.id !== 'mirage' || c.z > FAR + 140) && m < 64 && Math.abs(wrap(Math.atan2(dx, dz) - c.yaw)) < .5 && Math.abs(o.y - c.y) < 14) { list.push(o); if (m < far) { far = m; best = o } } }
  return {list, best}
}
// two players: Crafty picks who to hook
export const aim = (g, dir) => { if (g.can?.kind !== 'sling') return null; const c = g.me, side = o => -wrap(Math.atan2(o.x - c.x, o.z - c.z) - c.yaw), L = near(g).list.sort((a, b) => side(a) - side(b)), i = L.indexOf(g.can.car); if (i < 0 || L.length < 2) return null; g.pick = L[clamp(i + dir, 0, L.length - 1)]; g.can = chance(g); return g.pick }
export const crafty = g => {
  const a = chance(g), c = g.me; if (!a) return null
  if (g.hill && HILL.act(g, a) || g.ice && ICE.act(g, a) || g.city && CITY.act(g, a)) return a
  if (a.kind === 'pull' && woods()) { g.over.hold = Math.min(1, g.over.hold + .1); g.over.wait = .5; say(g, 'tug') }
  else if (a.kind === 'stomp') { const n = g.stomp.n; g.stomp = null; c.push = Math.max(c.push, KICK[n]) + .5; c.charge = Math.min(100, c.charge + 6 + n * 4); c.sv -= 7; g.stats.stomps++; say(g, 'stomp', {n, count: g.stats.stomps}) }
  else if (a.kind === 'vine') { const p = a.post; g.line = {kind: 'vine', post: p, t: 0, r: Math.hypot(c.x - p.x, c.y - p.y - 10.6, c.z - p.z)}; c.flip = 0; g.stats.vines++; say(g, 'vine', {n: g.stats.vines}) }
  else if (a.kind === 'pull') { g.over.n++; g.over.wait = g.crew ? .5 : .75; g.over.vy = 5; say(g, 'pull', {n: g.over.n}) }
  else if (a.kind === 'counter') smash(g, a.car, Math.sign(a.car.x - c.x) || 1)
  else if (a.kind === 'bat') { a.bomb.back = 1; g.cool = .3; say(g, 'bat', {b: a.bomb}) }
  else if (a.kind === 'wing') { g.winged = true; c.vy = Math.max(c.vy, 5); say(g, 'wing') }
  else if (a.kind === 'flip') { c.flip = 1; c.rolled = 1; c.charge = Math.min(100, c.charge + 16); g.cool = Math.max(g.cool, .3); say(g, 'flip') }
  else if (a.kind === 'swing') { g.line = {kind: 'swing', post: a.post, t: 0}; g.stats.swings++; say(g, 'hook') }
  else if (a.kind === 'knock') { const o = a.car, s = Math.sign(o.x - c.x) || 1; o.knock = 1.5; o.spin = 1; o.vx += s * 9; o.lane = clamp(o.lane + s * 5, -11, 11); c.charge = Math.min(100, c.charge + 12); g.cool = 1.1; g.stats.knocks++; say(g, 'knock', {car: o, side: s}); even(g, o) }
  else { g.line = {kind: 'sling', car: a.car, t: 0, side: Math.sign(c.x - a.car.x) || 1}; g.stats.slings++; say(g, 'hook', {car: a.car}) }
  return a
}
const pull = (g, dt) => {
  const L = g.line, c = g.me; if (!L) return; L.t += dt
  if (L.kind === 'vine') { // a real pendulum: the line gets shorter, so you come up on the far side
    const p = L.post, ax = p.x, ay = p.y + 10.6, az = p.z; L.r = Math.max(25, L.r - 27 * dt); const dx = c.x - ax, dy = c.y - ay, dz = c.z - az, m = Math.hypot(dx, dy, dz) || 1
    if (m > L.r) { const nx = dx / m, ny = dy / m, nz = dz / m, out = c.vx * nx + c.vy * ny + c.vz * nz; c.x = ax + nx * L.r; c.y = ay + ny * L.r; c.z = az + nz * L.r; if (out > 0) { c.vx -= nx * out; c.vy -= ny * out; c.vz -= nz * out } const s = Math.hypot(c.vx, c.vy, c.vz) || 1, k = Math.max(1, 66 / s); c.vx *= k; c.vy *= k; c.vz *= k }
    c.vy = clamp(c.vy, -30, 30); c.yaw += wrap(roadA(c.z) + clamp(c.vx * .006, -.3, .3) - c.yaw) * Math.min(1, dt * 5); if (c.z > az + 19 || L.t > 2.4 || c.ground) { g.line = null; c.vy = clamp(c.vy, 11, 15); c.vz = Math.max(c.vz, 60); c.push = .7; c.charge = Math.min(100, c.charge + 12); say(g, 'release') } }
  else if (L.kind === 'swing') { const a = roadA(c.z + 30); c.yaw += wrap(a - c.yaw) * Math.min(1, dt * 4.2); const k = Math.min(1, dt * 3.4), v = c.sp; c.vx = mix(c.vx, Math.sin(c.yaw) * v, k); c.vz = mix(c.vz, Math.cos(c.yaw) * v, k); if (c.z > L.post.z + 16 || L.t > 2.2) { g.line = null; g.cool = .8; c.push = 1; say(g, 'release') } }
  else { const o = L.car, dz = o.z - c.z; bounds(c.z, c.y, B); let side = L.side * 4.6, want = across(o.x, o.z) + side; if (want > B.hi - 1 || want < B.lo + 1) want -= 2 * side; c.yaw += wrap(Math.atan2(at(want, o.z + 6) - c.x, o.z + 6 - c.z) - c.yaw) * Math.min(1, dt * 3); o.tug = .5; if (dz < 5 || L.t > 2 || o.out) { g.line = null; g.cool = 2.4; c.push = 1; say(g, 'release', {car: o}) } }
}

// ---------- Thorn turns around and comes straight at you ----------
const face = (g, o, dt) => {
  const q = g.duel, c = g.me, d = across(c.x, c.z); let od = across(o.x, o.z); q.t += dt; o.out = o.knock = o.airT = o.spin = 0; o.ground = true; o.atk = null; const dz = o.z - c.z, was = q.d ?? d, w = half(c.z) + 3.5; q.d = d; q.v = mix(q.v || 0, dt > 0 ? (d - was) / dt : 0, Math.min(1, dt * 9)); const aim = clamp(d + q.v * clamp(dz / 95, 0, 1), -w, w) // he aims where you are headed
  if (q.st === 'turn') { const k = clamp(q.t / .75); o.z += Math.max(0, c.z + 175 - o.z) * Math.min(1, dt * 6); o.sp = mix(50, 8, k); od += (aim - od) * Math.min(1, dt * 3); o.yaw = roadA(o.z) + Math.PI * k * k * (3 - 2 * k); if (k >= 1) { q.st = 'run'; say(g, 'charge') } }
  else if (q.st === 'run') { o.sp = 37; o.z -= 37 * dt; if (dz > 88) od += clamp((aim - od) * 6, -18, 18) * dt; else if (!q.lock) { q.lock = 1; say(g, 'lock') } o.yaw = roadA(o.z) + Math.PI; if (dz < 74 && !q.sl) { q.sl = 1; g.slow = .8 }
    for (const e of g.cars) if (e.i > 1 && !e.out && Math.abs(e.z - o.z) < 4 && Math.abs(across(e.x, e.z) - od) < 3.6) { e.out = e.outMax = 1.8; e.vy = 15; e.ground = false; e.airT = .2; say(g, 'thump', {car: e, horns: 1}) }
    if (dz < 4 && !q.hit) { q.hit = 1; if (Math.abs(od - d) < 2.6 && c.y - o.y < 3.2) { c.out = c.outMax = 1.5; c.vy = 15; c.ground = false; c.airT = .2; c.sp *= .55; g.line = null; say(g, 'gored') } else { g.stats.dodges++; c.push = 1.1; c.charge = Math.min(100, c.charge + 40); say(g, 'dodge') } }
    if (dz < -26) { q.st = 'back'; q.t = 0 } }
  else { const k = clamp(q.t / .8); o.sp = mix(14, 52, k); o.yaw = roadA(o.z) + Math.PI * (1 + k * k * (3 - 2 * k)); if (k > .6) o.z += 40 * dt; if (k >= 1) { q.st = 'done'; o.yaw = roadA(o.z); o.vx = Math.sin(o.yaw) * 54; o.vz = Math.cos(o.yaw) * 54; o.vy = 0 } }
  o.x = at(od, o.z); o.y = land(o.x, o.z); o.vy = 0; o.pitch += ((q.st === 'run' ? -.1 : 0) - o.pitch) * Math.min(1, dt * 6); o.roll = 0; o.wheel = 0
}

// ---------- tuck in behind somebody and the air pulls you along ----------
const draft = (g, dt) => {
  const c = g.me, d = across(c.x, c.z); g.wake = null; if (g.st !== 'race' || c.done || c.out || !c.ground || c.sp < 38 || g.over || g.line) { c.draft = Math.max(0, c.draft - dt * 2); return }
  for (const o of g.cars) if (!o.me && !o.out && !(o.i === 1 && (g.hill?.alt > 3 || g.duel && g.duel.st !== 'done')) && o.z > c.z + 5 && o.z < c.z + 34 && Math.abs(across(o.x, o.z) - d) < 2.6 && (!g.wake || o.z < g.wake.z)) g.wake = o
  if (g.wake) { c.draft += dt; c.push = Math.max(c.push, .08); if (c.draft > .9 * c.kit.draft) { c.draft = -1.6; c.push = 1.2; c.charge = Math.min(100, c.charge + 12); g.stats.drafts++; say(g, 'draft', {car: g.wake}) } } else c.draft = c.draft < 0 ? Math.min(0, c.draft + dt) : Math.max(0, c.draft - dt * 2) }

// ---------- they get in your way: one move, then they have to hold their line for a while. Their wind pulls you along, and Crafty's line goes right around them ----------
const guard = (g, o, ahead, dt) => {
  const c = g.me, h = g.hard; o.rest = Math.max(0, (o.rest || 0) - dt)
  if (o.block > 0) { o.block -= dt; if (o.block <= 0) o.rest = h.wait } else if (!o.rest && ahead > 9 && ahead < 34 && c.sp > o.sp + 2 && !g.line && c.z > 700 && !overGap(c.z)) { const d = across(c.x, c.z); if (Math.abs(across(o.x, o.z) - d) < 9) { o.block = h.hold; o.lane = clamp(d, -half(o.z) + 3, half(o.z) - 3); say(g, 'block', {car: o}) } } }

// ---------- everybody, one frame ----------
const p4 = z => z > FAR + 350
const once = (g, I, dt) => {
  const c = g.me; g.t += dt; g.cool = Math.max(0, g.cool - dt)
  if (g.st === 'ready') { const n = Math.ceil(g.count); g.count -= dt; if (Math.ceil(g.count) !== n && g.count > 0) say(g, 'count', {n: Math.ceil(g.count)}); if (g.count <= 0) { g.st = 'race'; g.clock = 0; say(g, 'go'); if (I.boost) { c.push = 1.2; say(g, 'quick') } } }
  else if (g.st === 'race' && !c.done) g.clock += dt
  // two players: Crafty leans. While the owl has ICUFox, Crafty is the one at the wheel. If only ICUFox does anything, the buggy keeps to the middle and he swings the owl over
  const swap = g.crew && g.over && woods(); g.lean = g.crew && !swap ? I.lean || 0 : 0; g.wheel2 = swap ? I.steer : 0; if (g.wheel2) g.over.alone = 1; if (g.stomp && c.ground && (g.stomp.t -= dt) <= 0) g.stomp = null
  g.hold = !!I.hold; c.brake = I.brake && !g.helper; drive(g, c, g.helper || c.done ? pilot(g, c) : swap ? I.lean || (g.over.alone ? clamp(wrap(c.yaw - roadA(c.z + 25)) * 2.2 - across(c.x, c.z) * .05, -.7, .7) : 0) : I.steer, I.boost && !c.out && !c.done && g.st === 'race', dt); pull(g, dt)
  if (g.hill) HILL.tick(g, dt, grudge, even); if (g.ice) ICE.tick(g, dt, I); if (g.city) CITY.tick(g, dt)
  for (const l of g.logs) { const k = (l.a + g.t * 4.2) % 40; l.d = 20 - k; l.up = smooth(0, 4, k) * smooth(40, 36, k) }
  if (COURSE.duel && !g.duel && c.z > COURSE.duel && !g.over && !c.out && g.st === 'race') { g.duel = {st: 'turn', t: 0}; say(g, 'face') }
  for (const o of g.cars) if (o.i === 1 && g.duel && g.duel.st !== 'done') face(g, o, dt); else if (!o.me) {
    const ahead = o.z - c.z; let top = RACERS[o.i].top + g.level * 1.3
    if (o.id === 'mirage') { // she likes to stay where you can see her. On the last stretch it is a real race
      const p = c.z, want = p < COURSE.close[0] ? 80 : COURSE.duel && p > COURSE.duel - 330 && p < COURSE.duel ? 165 : p < COURSE.close[1] ? 95 : p < LIP - 310 ? 46 : p < FAR - 60 ? 4 : 34 + g.level * (g.hill ? 6 : 16); if (p > LIP - 80 && p < FAR - 50) o.lane = clamp(across(c.x, p) + (across(o.x, o.z) > across(c.x, p) ? 7 : -7), -14, 14); if (g.hill?.tug && g.hill.tug.st !== 'done' || g.ice?.slab && g.ice.slab.st !== 'done') top = clamp(58 + (24 - ahead) * 1.2, 30, 96); else top = p < FAR + 140 ? clamp(58 + (want - ahead) * .55, 36, 92) : (ahead > 0 ? COURSE.sprint[0] : COURSE.sprint[1]) + (g.hill ? 2 : .8) + g.level * (g.hill ? 3 : 4.2) - (g.hill?.down || g.ice?.down ? 1 : 0) }
    else { const want = Math.sin(g.t * .16 + o.i * 1.7) * 26 + 46 - o.i * 6 + (g.hill ? HILL.crowd(c.z) : g.ice ? ICE.crowd(c.z) : 0); const last = c.z > FINISH - 520; top += clamp((want - ahead) * .4, last ? -9 : -20, last ? 13 + g.level * 2 : 40); if (ahead < -8 && !last && !o.atk) top = Math.max(top, Math.min(86, c.sp + 13)) + (g.t < 9 ? 3 : 0) } // the pack stays around you: some just ahead, some on your tail
    if (o.chase && !o.out && c.z > FINISH - 1100) { // these ones came to win. Near the end they stay with you, then they go
      const go = c.z > FINISH - 560; top = go ? (ahead > 0 ? COURSE.sprint[0] : COURSE.sprint[1]) + g.hard.sprint - o.chase * .5 - (ahead > 45 ? 6 : 0) : clamp(c.sp + (16 - o.chase * 5 - ahead) * .5, 40, 90); if (go && !o.lit && ahead < 26 && ahead > -40) { o.lit = 1; o.push = 1.1; if (!g.rush) { g.rush = 1; say(g, 'rush', {car: o}) } }
      if (go && ahead < -6 - o.chase * 4 && (o.tank ??= g.hard.tank) > 0) { o.tank -= dt; o.push = Math.max(o.push, .1); top = Math.max(top, c.sp + 4) } } // the boost they saved
    if (g.foe?.i === o.i && !o.out && !c.out && c.z < FINISH - 620 && c.z < LIP - 200 !== c.z > FAR) top = clamp(c.sp + (11 - ahead) * .45, 36, 76) // your rival waits for you, just in front, where Crafty can reach
    if ((o.chase || g.level && o.i === 1 && c.z > FAR + 140) && !o.atk && !o.out) guard(g, o, ahead, dt)
    if (g.level && o.i === 1 && !g.wind2 && c.z > FAR + 300 && c.z < FINISH - 160 && ahead < -4 && ahead > -40 && !o.out && !o.knock) { g.wind2 = 1; o.push = .7 + g.level * .35; say(g, 'wind2', {car: o}) } // pass her, and she shows you what she saved
    if (o.atk && o.atk.st !== 'aim') { o.top = c.sp + clamp((c.z + .6 - o.z) * 2.4, -32, 34); top = o.top; const f = Math.min(1, dt * 5), v = o.top; o.vx = mix(o.vx, Math.sin(o.yaw) * v, f); o.vz = mix(o.vz, Math.cos(o.yaw) * v, f) }
    if (c.done && !o.done) top = Math.max(top, 54); o.top += (top - o.top) * Math.min(1, dt * 1.5); if (Math.random() < dt * .22) o.lane = (Math.random() - .5) * 17
    drive(g, o, g.st === 'ready' ? 0 : pilot(g, o), false, dt)
  }
  fight(g, dt); draft(g, dt)
  // cars push each other apart, softly
  for (let i = 0; i < g.cars.length; i++) for (let j = i + 1; j < g.cars.length; j++) { const a = g.cars[i], b = g.cars[j], dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dz) > 5 || Math.abs(dx) > 5 || Math.abs(a.y - b.y) > 3 || g.hill?.alt > 3 && (i === 1 || j === 1) || g.ice?.slab?.st === 'on' && (i === 1 || j === 1) || g.duel && g.duel.st !== 'done' && (i === 1 || j === 1)) continue; const s = Math.sin(a.yaw), k = Math.cos(a.yaw), fwd = dx * s + dz * k, side = dx * k - dz * s, ox = 2.9 - Math.abs(side), oz = 4.5 - Math.abs(fwd); if (ox <= 0 || oz <= 0) continue; const w = Math.sign(side) || 1, p = Math.min(ox, dt * 14) / 2; a.x -= w * k * p; b.x += w * k * p; a.z += w * s * p; b.z -= w * s * p; const rel = ((b.vx - a.vx) * k - (b.vz - a.vz) * s) * w; if (rel < 0) { a.vx += w * k * rel * .6; b.vx -= w * k * rel * .6; if (a.me && rel < -3) say(g, 'rub', {car: b, hard: -rel}) } }
  for (const o of g.cars) o.y = Math.max(o.y, land(o.x, o.z)) // nobody is ever pushed into the sand
  // things on the road
  for (const r of g.rocks) { if (r.fall && !r.t && c.z > r.z - 175) { r.t = .001; say(g, 'slide', {r}) } if (r.fall && r.t > 0) r.t = Math.min(9, r.t + dt) }
  for (const [i, t] of g.trees.entries()) { if (!t.t && c.z > Math.max(t.z - 200, i ? g.trees[i - 1].z + 3 : -1e9) && g.st === 'race') { // one at a time: he never calls the next tree while this one is still in front of you
    t.t = .001; say(g, 'timber', {t}) } if (t.t > 0 && t.t < 9) { const was = t.t; t.t += dt; if (was < FALL && t.t >= FALL) say(g, 'thud', {t}) } }
  for (const o of g.drops) if (!o.got && Math.abs(o.z - c.z) < 4 && Math.abs(o.x - c.x) < 3.6 && Math.abs(o.y - c.y - 1) < 4) { o.got = 1; g.stats.drops++; c.charge = Math.min(100, c.charge + 7); say(g, 'drop', {o}) }
  for (const o of g.rings) { o.y ??= 29 - Math.max(0, o.z - 3800) * .07; if (g.jumped === 1 && !o.got && !c.ground && !g.hill) o.y += (c.y + 1.2 - o.y) * Math.min(1, dt * 1.6); if (!o.got && Math.abs(o.z - c.z) < 2.5) { if (Math.abs(o.x - c.x) < 9 && !c.ground && (!g.hill || Math.abs(o.y - c.y - 1.2) < 9)) { o.got = 1; g.stats.rings++; c.charge = Math.min(100, c.charge + 14); say(g, 'ring', {o, n: g.stats.rings}) } } }
  for (const w of g.whirls) { const d = w.d + Math.sin(g.t * .55 + w.z) * 8 * w.way; w.x = at(d, w.z); w.y = land(w.x, w.z); for (const o of g.cars) if (!o.out && Math.abs(o.z - w.z) < 4 && Math.abs(o.x - w.x) < 5 && o.ground) { w.hit = 1; o.vy = w.way ? 15 : 19; o.y += .3; o.ground = false; o.airT = .1; if (o.me) { c.charge = Math.min(100, c.charge + 20); c.flip = 1; say(g, 'whirl', {w}) } } }
  if (!g.whale && c.z > COURSE.giant && g.st === 'race') { const T0 = 2.1, z = c.z + c.vz * T0 + 34; g.whale = {t: 0, z, x: roadX(z), long: 4.2}; say(g, 'whale') } if (g.whale) g.whale.t += dt
  if (!g.jumped && c.z > LIP - 2) { g.jumped = 1; g.lipT = g.t; say(g, 'jump') } if (g.jumped === 1 && !g.winged && !woods() && !g.hill && !g.ice && !c.ground && g.t - g.lipT > 1.5) { g.winged = true; say(g, 'wing', {self: 1}) } if (g.jumped === 1 && g.hill && !g.hill.kite && !c.ground && g.t - g.lipT > 1.1) HILL.act(g, {kind: 'kite'}); if (g.jumped === 1 && c.ground && c.z > FAR - 5) { g.jumped = 2; say(g, 'across') }
  g.slow = Math.max(0, g.slow - dt / Math.max(.2, g.pace)); if (!g.photo && c.z > FINISH - 34 && !c.done) { g.photo = Math.abs(g.cars[1].z - c.z) < 26 || g.cars.some(o => !o.me && !o.done && Math.abs(o.z - c.z) < 12) ? 1 : 2; if (g.photo === 1) { g.slow = 1.5; say(g, 'photo') } }
  g.pace += (g.slow > 0 ? .32 - g.pace : (g.jumped === 1 && !c.ground && !g.hill && !g.ice && c.z < FAR - (woods() ? 60 : 150) ? .62 : 1) - g.pace) * Math.min(1, dt / g.pace * (g.slow > 0 ? 14 : 5))
  // the finish, and who is where
  for (const o of g.cars) if (!o.done && o.z >= FINISH) { o.done = 1; o.time = g.clock ?? 0; o.end = g.cars.filter(q => q.done).length; if (o.me) say(g, 'finish', {place: o.end}) }
  const order = [...g.cars].sort((a, b) => (a.done && b.done ? a.end - b.end : a.done ? -1 : b.done ? 1 : b.z - a.z)); order.forEach((o, i) => { const was = o.place; o.place = i + 1; if (o.me && was !== o.place && g.st === 'race' && g.clock > 3 && !o.done) { say(g, was > o.place ? 'pass' : 'passed', {car: order[was > o.place ? i + 1 : i - 1]}); if (was > o.place) g.stats.passed++; g.stats.best = Math.min(g.stats.best, o.place) } })
  if (c.done && g.st === 'race' && g.t > (g.endT ??= g.t + 1.2)) g.st = 'over'
  if (g.foe) { const o = g.cars[g.foe.i], q = o.z - c.z; g.foe.t += dt; if (g.foe.t > 26 || q > 170 || q < -130 || c.z > FINISH - 560) g.foe = null } // and forgets, if you do
  if (g.rule === 'dry') c.charge = 0
  g.can = chance(g); g.many = g.crew && g.can?.kind === 'sling' ? near(g).list.length : 0
}
// the real time since the last picture, cut into small equal parts, so it moves the same on every screen
export const step = (g, I, dt) => { g.ev.splice(0, g.old || 0); const n = Math.max(1, Math.ceil(dt / (1 / 100))); for (let i = 0; i < n; i++) once(g, I, dt * g.pace / n); g.old = g.ev.length; return g.ev } // what your button did since the last picture stays in the list
export {stormAt}
