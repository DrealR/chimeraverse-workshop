// Bullet sight: time nearly stops, you see every shot and the line it will take, and you lean out of its way.
// Then you throw them all back. No drawing in here. While it runs, the rest of the fight and the clock stand still.
import {V, add, sub, dist, clamp, len, spawn, solid, say, hurt, shipPoint} from './rules.mjs'
export const SPD = 21, IN = 1.15, THROW = .55, LAND = 1.1, OUT = 1.75
// the firing squad: how big they are, where the end of the rifle is on one of them, and where they stand: [turned from straight ahead, how high, how far]
// the first eight are machines you can send it back to. The rest are there so that whichever way you look, somebody is shooting
export const SIZE = 2.75, MUZZLE = [-.1, 1.27, 1.66]
const POSTS = [[-.27, 2.5, 25], [.27, 4, 25], [-.68, 0, 24], [.68, 1.5, 24], [0, 11, 28], [-1.6, 10, 23], [1.6, 4, 23], [3.14, 12, 24], [-1.14, 4, 26], [1.14, 12, 26], [-2.12, 5, 25], [2.12, 11, 25], [-2.64, 9, 24], [2.64, 6, 24]]
// which way one of them faces: right, up and straight at you
export const stand = c => { if (c.r) return c; const d = c.f, l = Math.hypot(d.x, d.z) || 1; c.r = V(d.z / l, 0, -d.x / l); c.u = V(-d.x * d.y / l, l, -d.z * d.y / l); return c }
const muzzle = c => { const {r, u, f} = stand(c), [x, y, z] = MUZZLE.map(v => v * SIZE); return V(c.p.x + r.x * x + u.x * y + f.x * z, c.p.y + r.y * x + u.y * y + f.y * z, c.p.z + r.z * x + u.z * y + f.z * z) }
// Odell's tower and every building: nobody stands in one, and nothing is in the way of the shot
const blocked = (g, p, s) => { const tower = q => Math.hypot(q.x, q.z) < 9 && q.y < 84 && !inSky(s); for (const [x, y, z] of [[0, 0, 0], [0, 5, 0], [3, 2, 0], [-3, 2, 0], [0, 2, 3], [0, 2, -3]]) { const q = add(p, V(x, y, z)); if (solid(g, q) || tower(q)) return true } const e = add(s.p, V(0, 3, 0)), a = add(p, V(0, 3, 0)); for (let i = 1; i < 9; i++) { const q = add(a, sub(e, a), i / 9); if (solid(g, q) || tower(q)) return true } return false }
const inSky = s => s.kind === 'wall'
const squad = (g, s, rnd) => { const out = []; for (const [k, [a, y, d]] of POSTS.entries()) { if (inSky(s) && Math.abs(a) < .6) continue; const p = local(s, Math.sin(a) * d, y, Math.cos(a) * d); for (let n = 0; n < 9 && blocked(g, p, s); n++) p.y += 4; const e = sub(add(s.p, V(0, 3, 0)), add(p, V(0, 1.27 * SIZE, 0))), l = len(e) || 1; const c = {p, f: V(e.x / l, e.y / l, e.z / l), late: rnd() * .25, fires: [], front: Math.abs(a) < .9, turn: a}; c.m = muzzle(c); out.push(c) } return out }
// lean = the way that is safe. The last one is always all the way back
const WAVES = {lesson: ['right', 'left', 'back'], line: ['right', 'left', 'right', 'back'], wall: ['left', 'right', 'back', 'left', 'back']}, GAP = {lesson: 1.8, line: 1.5, wall: 1.25}
// a body part on a spring: it swings a little past, then settles
const spring = (o, k, v, to, w, z, dt) => { const n = Math.max(1, Math.ceil(dt / .009)), t = dt / n; for (let i = 0; i < n; i++) { o[v] += ((to - o[k]) * w * w - 2 * z * w * o[v]) * t; o[k] += o[v] * t } }
const smooth = u => (u = clamp(u)) * u * (3 - 2 * u)
// how far the firing squad would be pushed up out of the picture here. In front counts most: that is where you look for the gun
const crowd = (g, s) => { let n = 0; for (const [a, y, d] of POSTS) { const p = local(s, Math.sin(a) * d, y, Math.cos(a) * d); for (let k = 0; k < 9 && blocked(g, p, s); k++) { p.y += 4; n += Math.abs(a) < .9 ? 4 : 1 } } return n }
// an open piece of sky with a clear view in front, so no tower hides you or the bullets
const spot = g => { const h = g.hero, y0 = clamp(h.p.y, 70, 190), a0 = Math.atan2(h.aim?.x || 0, h.aim?.z || -1); const list = []; for (let up = 0; up < 10; up++) for (let i = 0; i < 12; i++) { const yaw = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5236, p = V(clamp(h.p.x, -260, 260), y0 + up * 22, clamp(h.p.z, -260, 260)); let n = up * .6 + i * .12; for (let k = 0; k < 12; k++) for (const [R, y] of [[7, 0], [13, 0], [13, 6], [17, 0], [17, 8], [24, 2], [25, 7]]) if (solid(g, add(p, V(Math.sin(k * .5236) * R, y, Math.cos(k * .5236) * R)))) n += R > 20 ? 2 : 6; for (let k = -1; k < 9; k++) for (const w of [-12, 0, 12]) if (solid(g, add(p, V(Math.sin(yaw) * k * 9 + Math.cos(yaw) * w, 3, Math.cos(yaw) * k * 9 - Math.sin(yaw) * w)))) n += 2; if (g.ship && dist(g.ship.p, p) < 120) n += 6; list.push({p, yaw, n}) }
  // the best places first, and the first one where everybody has room to stand where you can see them
  list.sort((a, b) => a.n - b.n); let best = null, bs = 1e9; for (const o of list) { if (o.n >= bs) break; const n = o.n + crowd(g, o); if (n < bs) { bs = n; best = o } } return {p: best.p, yaw: best.yaw} }
// your left, your up and straight ahead, from where you stand
export const local = (s, x, y, z) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return V(s.p.x - c * x + n * z, s.p.y + y, s.p.z + n * x + c * z) } // x is to your right
export const startSight = (g, kind) => { const h = g.hero, wall = kind === 'wall', o = wall ? {p: V(0, 386, 66), yaw: Math.PI} : spot(g), names = WAVES[kind], gap = GAP[kind], s = g.sight = {kind, ...o, from: V(h.p.x, h.p.y, h.p.z), t: 0, w: 0, i: 0, st: 'in', at: 0, choice: null, bend: {x: 0, b: 0, up: 0, c: 0, a: 0, dip: 0, vx: 0, vc: 0, va: 0}, clean: 0, stay: 0, wait: 0, rate: 1, shots: [], guns: [], waves: names.map((lean, i) => ({lean, hit: 2.1 + i * gap, big: i === names.length - 1}))}
  const rnd = g.rnd, r = (a, b) => a + rnd() * (b - a)
  g.bolts = []; g.lances = []; h.to = null; h.want = 0; h.edge = 0; h.mark = null; h.foot = false; h.pin = null
  // whoever was on top of you is pushed back out of the picture
  for (const q of g.foes) if (q.kind !== 'ship' && q.kind !== 'engine' && q.kind !== 'vault' && dist(q.p, s.p) < 75) { const d = sub(q.p, s.p), a = Math.atan2(d.x, d.z); q.p = add(s.p, V(Math.sin(a) * 120, 30, Math.cos(a) * 120)) }
  const crew = s.crew = squad(g, s, rnd), front = crew.filter(c => c.front), side = crew.filter(c => !c.front)
  if (!wall) for (let k = 0; k < 8; k++) { const c = crew[k], q = spawn(g, k % 3 ? 'dart' : 'claw', V(c.p.x, c.p.y + 3, c.p.z), {st: 'still', who: h, cool: 1e9, hide: true}); q.yaw = Math.atan2(c.f.x, c.f.z); q.v = V(); s.guns.push(q) }
  const src = k => wall ? shipPoint(g.ship, V(r(-26, 26), r(-7, 6), r(28, 46))) : front[k % front.length], last = s.waves[s.waves.length - 1].hit
  const shoot = (who, to, hit, wave) => { const src = who.m || who, d = sub(src, to), L = len(d) || 1; s.shots.push({src, to, n: V(d.x / L, d.y / L, d.z / L), L, hit, wave}); who.fires?.push(hit - L / SPD) }, put = (src, x, y, z, hit, wave = -1) => shoot(src, local(s, x, y, z), hit, wave)
  // the ones aimed at you: two or three together, where your body would have been
  s.waves.forEach((w, i) => { if (w.lean === 'back') for (const x of [-.55, 0, .55]) put(src(i + (x > 0 ? 3 : x < 0 ? 5 : 1)), x, 3 + Math.abs(x) * .3, .3, w.hit, i); else { const x = w.lean === 'right' ? .75 : -.75; for (const [dx, y] of [[0, 3.3], [.35, 2.2]]) put(src(i * 3 + (y > 3 ? 1 : 4)), -(x + Math.sign(x) * dx) * .9, y, .2, w.hit, i) } })
  // the ones that go by, close enough to feel
  const many = kind === 'lesson' ? 10 : 40; for (let k = 0; k < many; k++) { if (k % 5 > 2) { const c = side[(k * 3 + (k / 5 | 0)) % side.length], w = (k & 1 ? 1 : -1) * r(3.7, 8), {r: R} = stand(c); shoot(c, add(s.p, V(R.x * w, r(.5, 7), R.z * w)), r(1.3, last + 1), -1); continue } const a = r(-.5, 3.64), d = r(3.4, 9); put(src(k), Math.cos(a) * d, 2.4 + Math.sin(a) * d * .7, r(-1, 1), r(1.3, last + .6)) }
  const over = kind === 'lesson' ? 12 : 34; for (let k = 0; k < over; k++) put(src(k + 3), r(-2.4, 2.4), r(2.9, 5.2), r(-1.5, 1.5), last + r(.08, 1.15))
  g.still = sight; say(g, 'sightin', {kind, p: s.p}) }
export const endSight = g => { for (const q of g.sight?.guns || []) q.hide = false; g.still = g.sight = null; const h = g.hero; h.bend = null; if (h.st === 'sight') { h.st = 'move'; h.at = 0 } }
// where a shot is now, and which way it is going
export const shotAt = (s, b) => { const d = (b.hit - s.w) * SPD, p = add(b.to, b.n, d); if (s.st !== 'back' || s.at < THROW) return {p, on: d < b.L && d > -46, back: false}; const u = clamp((s.at - THROW) / (LAND - THROW)), q = add(b.to, b.n, d + (b.L - d) * u * u); return {p: q, on: d < b.L && d > -46 && u < 1, back: true} }
const WAY = {left: [-1, 0], right: [1, 0], back: [0, 1]}
export const bigLong = s => s.kind === 'lesson' ? 2.2 : 3.1
const sight = (g, dt, I) => { const s = g.sight, h = g.hero, B = s.bend; s.t += dt; s.at += dt; h.st = 'sight'; h.at = s.t; h.bend = B; h.fly = true; h.jet = 0; h.lean = 0; h.v = V(); h.hurt = Math.max(0, h.hurt - dt * 2.5); h.safe = .5; { const d = s.yaw - h.yaw; h.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 9)) }
  { const u = smooth(s.t / (IN * .8)); h.p = V(s.from.x + (s.p.x - s.from.x) * u, s.from.y + (s.p.y - s.from.y) * u, s.from.z + (s.p.z - s.from.z) * u) }
  if (s.t < IN) s.w += dt; else if (s.st === 'in') { s.st = 'run'; s.at = 0 }
  if (s.st === 'run') { const w = s.waves[s.i], left = w.hit - s.w, pick = I.dodge ? w.lean : I.x > .4 ? 'right' : I.x < -.4 ? 'left' : I.z < -.4 ? 'back' : null
    if (pick && w.own !== false && s.t > IN + .1) { if (s.choice !== pick) say(g, 'lean', {to: pick, good: pick === w.lean}); s.choice = pick }
    const ready = s.choice === w.lean; s.wait += dt
    // the closer it gets, the slower it goes, until you have moved. In practice, and for the last one, it waits for you
    const near = clamp(left / .9), want = ready ? 1 : (s.kind === 'lesson' || w.big) && left < .28 ? 0 : .3 + .7 * near; s.rate += (want - s.rate) * (1 - Math.exp(-dt * 10)); s.w = want ? s.w + dt * s.rate : Math.min(w.hit - .06, s.w + dt * s.rate)
    if (!ready && s.wait > (s.kind === 'lesson' ? 6 : w.big ? 3.6 : 99)) { s.choice = w.lean; w.own = false } // your robot knows the move too
    if (s.w >= w.hit) { const good = s.choice === w.lean, mine = good && w.own !== false; w.res = mine ? 'clean' : good ? 'shown' : 'graze'; if (mine) { s.clean++; if (s.kind !== 'lesson') { g.score += 150; h.surge = Math.min(100, h.surge + 8) } } if (!good) { h.hurt = 1; if (s.kind !== 'lesson') h.hp = Math.max(20, h.hp - 7) } say(g, good ? 'slip' : 'graze', {n: s.clean, side: w.lean, p: local(s, 0, 3, 0)}); s.stay = .5; s.held = good ? w.lean : null; if (s.kind === 'lesson') g.sixty.n = s.i + 1
      if (w.big) { s.st = 'big'; s.at = 0; say(g, 'bend', {long: bigLong(s)}) } else { s.i++; s.choice = null; s.wait = 0 } } }
  else if (s.st === 'big') { s.w += dt * (1.2 / bigLong(s)); if (s.at >= bigLong(s)) { if (s.kind === 'lesson') { endSight(g); h.safe = 1; g.sixty.n = 3; say(g, 'sightout', {kind: 'lesson'}); return } s.st = 'back'; s.at = 0; say(g, 'windup', {p: h.p}) } }
  else if (s.st === 'back') { const was = s.at - dt; if (was < THROW && s.at >= THROW) say(g, 'hurl', {p: local(s, 0, 3, 0)}); if (was < LAND && s.at >= LAND) { const n = Math.round(s.clean / s.waves.length * s.guns.length); const all = s.clean >= s.waves.length; s.crew.forEach((c, i) => { c.hit = i < s.guns.length ? i < n : all }); s.guns.forEach((q, i) => { if (i < n) { g.sight = s; hurt(g, q, 999, null) } else { const f = s.crew[i]?.f; if (f) q.p = V(q.p.x - f.x * 40, q.p.y + 14, q.p.z - f.z * 40); /* they back off before they come again */ q.hide = false; q.st = 'hunt'; q.at = 0; q.cool = 1 + i * .2; q.who = null } }); say(g, 'hurled', {n, kind: s.kind, clean: s.clean, of: s.waves.length, p: local(s, 0, 8, 60)}) } if (s.at >= OUT) { endSight(g); h.safe = 1.2; say(g, 'sightout', {kind: s.kind}); return } }
  s.stay -= dt; const go = s.st === 'big' ? 'back' : s.st === 'back' ? null : s.choice || (s.stay > 0 ? s.held : null), [x, b] = WAY[go] || [0, 0], e = 1 - Math.exp(-dt * (s.st === 'back' ? 7 : 11)), sway = s.st === 'run' ? Math.sin(s.t * 2.3) * .09 : 0; spring(B, 'x', 'vx', x + sway, 13, .72, dt); spring(B, 'c', 'vc', B.x + (x - B.x) * .35 - sway * .6, 11, .58, dt); spring(B, 'a', 'va', B.c, 8.5, .42, dt); B.dip += (Math.min(1, Math.abs(B.vx) / 7) - B.dip) * (1 - Math.exp(-dt * 12)); B.b += (b - B.b) * e; B.up = s.st === 'back' ? smooth(s.at / (THROW + .1)) * (1 - smooth((s.at - LAND) / .5)) : 0; B.spin = s.st === 'back' ? smooth((s.at - .12) / (THROW + .1)) : 0 }
