// Today's attack, with nothing drawn: raider ships come back for more water. The day picks the place, the kind of raid and the sky, so everybody gets the same one and it is new tomorrow.
import {V, add, sub, mul, len, flat, unit, clamp, mix, smooth, wrap, ease, DEEP, newBattle, say, spawn, pain, pop, go, shoot, solid, callDown} from './rules.mjs'
import {scene, rideHome, mover} from './gate.mjs'
import {RIM} from './well.mjs'
export const CARGO = 118, WHERE = [0, 3, 1, 2]
// how many attacks you have to stop for each sword. nothing here ever goes down
export const SWORDS = [['Blue', 0], ['Gold', 1], ['Green', 3], ['Violet', 6], ['Red', 10], ['White', 15]]
export const owned = n => SWORDS.filter(s => n >= s[1]).length, nextSword = n => SWORDS.find(s => n < s[1])
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5)
export const plan = day => { const n = Math.floor(day / 4), i = ((day % 4) + 4) % 4; return {where: WHERE[i], kind: (((i + n) % 3) + 3) % 3, mood: ((day % 3) + 3) % 3} }
const chest = h => add(h.p, V(0, 1.2, 0))
// a ship: z out of its nose, tanks along its back
export const onShip = (s, x, y, z) => { const cr = Math.cos(s.roll), sr = Math.sin(s.roll), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch), c = Math.cos(s.yaw), n = Math.sin(s.yaw), X = x * cr - y * sr, Y = x * sr + y * cr, Y2 = Y * cp - z * sp, Z = Y * sp + z * cp; return V(s.p.x + X * c + Z * n, s.p.y + Y2, s.p.z - X * n + Z * c) }
export const BAYS = [[4.2, -.4, -5], [2.6, -2.6]], bayAt = (s, i) => onShip(s, 0, 2.3, BAYS[s.tanks.length === 2 ? 1 : 0][i])
// [sharks, eels, walkers] in each wave, by place
const WAVES = {0: [[6, 0, 0], [7, 1, 0]], 1: [[6, 0, 0], [6, 2, 0]], 2: [[4, 0, 1], [4, 0, 2]], 3: [[6, 0, 0], [8, 0, 0]]}
const ROUTE = {0: [30, 22, 16], 1: [25, 18, 13], 2: [27, 8, 8], 3: [34, DEEP + 19, 17]}
const wave = (g, w, far = 26) => { const h = g.hero, a0 = Math.atan2(-h.p.x, -h.p.z) + (g.rnd() - .5), dry = g.place === 2; const at = (i, r) => { const a = a0 + i * .28; let p = V(h.p.x * .5 + Math.sin(a) * r, 0, h.p.z * .5 + Math.cos(a) * r), f = flat(p); if (f > 42) p = V(p.x * 42 / f, 0, p.z * 42 / f); return p }
  const [n, e, k] = w; for (let i = 0; i < n + g.tier; i++) { const p = at(i - n / 2, far + g.rnd() * 7); p.y = dry ? 1 : clamp(h.p.y + (g.rnd() - .4) * 10, g.sky ? DEEP + 4 : 4, g.sky ? DEEP + 34 : 36); spawn(g, 'shark', p) } for (let i = 0; i < e; i++) { const p = at(i * 3 - 1, far); p.y = h.p.y + 4; spawn(g, 'eel', p, {far: 14}) } for (let i = 0; i < k; i++) { const p = at(i * 2, 20); p.y = 32; solid(p, 3); spawn(g, 'walker', p, {act: 'drop', v: V(0, -8 - i * 5, 0)}) } }
const act = (s, a) => { s.act = a; s.at = 0; s.done = 0 }
const newShip = (g, i, n) => { const [r, y] = ROUTE[g.place], a = 3.4 + i * Math.PI; return {p: V(Math.sin(a) * r * 2.6, y + 16, Math.cos(a) * r * 2.6), yaw: a + 1.57, pitch: 0, roll: 0, a, v: 0, act: 'come', at: 0, done: 0, wait: 2.5 + i * 2, lit: 0, tanks: Array(n).fill(CARGO * (n === 2 ? .8 : 1) * (1 + g.tier * .08)), full: CARGO * (n === 2 ? .8 : 1) * (1 + g.tier * .08), side: i} }
const alive = g => g.ships.filter(s => s.act !== 'down')
const MISSION = {
  targets: (g, out) => { if (g.phase === 'ship') g.ships.forEach((s, n) => s.act !== 'down' && s.act !== 'come' && s.tanks.forEach((hp, k) => hp > 0 && out.push({kind: 'cargo', i: n * 3 + k, r: 2, p: bayAt(s, k)}))) },
  struck: (g, o, dmg) => { const s = g.ships[Math.floor(o.i / 3)], k = o.i % 3; s.lit = 1; s.tanks[k] -= dmg * (s.act === 'spent' ? 1.6 : 1); if (s.tanks[k] > 0) return false; s.tanks[k] = 0; const left = g.ships.reduce((n, q) => n + q.tanks.filter(v => v > 0).length, 0); say(g, 'cargo', {p: {...o.p}, left})
    if (s.tanks.every(v => v <= 0)) { act(s, 'down'); s.vy = 3; say(g, 'shipdown', {p: {...s.p}, left: alive(g).length}); if (!alive(g).length) { for (const q of [...g.foes]) pop(g, q); g.calls = []; scene(g, 'sink') } } else if (s.act !== 'spent') act(s, 'reel'); return true },
  bound: (p, g) => { const R = [80, 50, 46, 66][g.place], r = flat(p); if (r > R) { p.x *= R / r; p.z *= R / r } if (g.place === 1) p.z = Math.max(p.z, -44); if (g.sky) p.y = Math.max(p.y, DEEP + 2.6) },
  look: g => { const L = alive(g), s = L.sort((a, b) => len(sub(a.p, g.hero.p)) - len(sub(b.p, g.hero.p)))[0]; return s && g.phase === 'ship' ? s.p : g.foes[0]?.p || V(0, g.hero.p.y, 0) },
  direct: (g, dt) => { g.pull = 0; const L = WAVES[g.place]
    if (g.sky && (g.zap -= dt) < 0) { g.zap = g.phase === 'ship' ? 5 : 3.4; const h = g.hero; callDown(g, V(h.p.x + h.v.x * .3 + (g.rnd() - .5) * 6, DEEP, h.p.z + h.v.z * .3 + (g.rnd() - .5) * 6)) }
    if (g.phase === 'raid') { if (g.foes.length < 3 && (g.rest -= dt) < 0) { const w = L[g.wave]; if (w) { wave(g, g.kind === 0 ? [w[0] + 2, w[1], w[2]] : w); g.wave++; g.rest = .8; say(g, 'raid', {id: g.wave === 1 ? 'first' : 'more'}) } else { g.ships = g.kind === 1 ? [newShip(g, 0, 2), newShip(g, 1, 2)] : [newShip(g, 0, 3)]; go(g, 'ship'); say(g, 'raid', {id: g.kind === 1 ? 'pair' : 'ship'}); g.rest = 5 } } }
    else if (g.phase === 'ship') { if (g.foes.length < 2 && (g.rest -= dt) < 0) { g.rest = g.kind === 2 ? 6 : 10; wave(g, g.kind === 2 ? (g.place === 2 ? [2, 0, g.sent ? 0 : 1] : [3, g.sky || g.sent ? 0 : 1, 0]) : [3, 0, 0], 30); g.sent = 1 } } },
  boss: (g, dt) => { const h = g.hero, [R, Y, S] = ROUTE[g.place]; for (const s of g.ships) { s.at += dt; s.lit = Math.max(0, s.lit - dt * 4)
    if (s.act === 'down') { sinking(g, s, dt); continue }
    const near = s.act === 'spent' ? .3 : s.act === 'reel' ? .55 : s.act === 'come' ? 1.9 : 1, v = S * near; s.v += (v - s.v) * ease(dt, 2); const dir = s.side ? -1 : 1; s.a += dir * s.v / R * dt; const to = V(Math.sin(s.a + dir * .35) * R, Y + Math.sin(g.t * .6 + s.side * 2) * (g.place === 2 ? 1 : 4) + s.side * (g.place === 2 ? 3 : 7), Math.cos(s.a + dir * .35) * R), d = sub(to, s.p), turn = wrap(Math.atan2(d.x, d.z) - s.yaw)
    s.yaw += turn * ease(dt, 1.8); s.p.y += clamp(d.y, -14, 14) * ease(dt, 1.1); s.pitch = mix(s.pitch, clamp(-d.y * .03, -.3, .3), ease(dt, 2)); s.roll = mix(s.roll, clamp(-turn * .9, -.5, .5) + (s.act === 'reel' ? Math.sin(s.at * 12) * .25 * Math.exp(-s.at * 1.5) : 0), ease(dt, 4)); const pull = clamp(len(d) / 14, .4, 2.2); s.p.x += Math.sin(s.yaw) * s.v * pull * dt; s.p.z += Math.cos(s.yaw) * s.v * pull * dt
    if (s.act === 'come') { if (len(d) < 16 || s.at > 4) act(s, 'run') }
    else if (s.act === 'run') { s.wait -= dt * (1 + g.tier * .1); if (s.wait < 0 && h.st !== 'down') { act(s, 'spit'); say(g, 'gape', {p: {...s.p}}) } }
    else if (s.act === 'spit') { const n = 3 + (g.kind === 2) + (g.kind !== 1); if (s.done < n && s.at > .9 + s.done * .3) { s.done++; shoot(g, onShip(s, 0, 4.4, -1), add(chest(h), V((g.rnd() - .5) * 5, (g.rnd() - .5) * 3, (g.rnd() - .5) * 5)), 24) } if (s.at > 1.4 + n * .3) { act(s, 'spent'); say(g, 'raid', {id: 'spent'}) } }
    else if (s.act === 'spent') { if (s.at > 4) { act(s, 'run'); s.wait = 2.4 } }
    else if (s.act === 'reel' && s.at > 1.6) { act(s, 'run'); s.wait = 1.6 } } },
  scene: (g, dt) => { const h = g.hero, k = g.at, move = mover(g, dt); h.at = 0; h.hurt = 0; h.hover = true; h.wet = h.p.y < g.sea.b && !(g.place === 2 && flat(h.p) < g.sea.front); for (const s of g.ships) sinking(g, s, dt)
    if (g.phase === 'sink') { const s = g.ships.find(q => q.act === 'down' && q.at < 9) || g.ships[0]; h.v = V(); h.jet = Math.max(0, h.jet - dt * 5); h.fly = false; h.yaw += wrap(Math.atan2(s.p.x - h.p.x, s.p.z - h.p.z) - h.yaw) * ease(dt, 5); if (k > 1.5 && !g.freed) { g.freed = 1; say(g, 'freed', {p: {...s.p}}) } g.clearing = smooth(1.4, 3.2, k)
      if (k > 3.3) { Object.assign(g.sea, {a: DEEP, b: DEEP, front: 0, to: 0}); g.ships = []; h.ground = false; h.p = V(0, DEEP - 22, 0); h.yaw = Math.PI; g.phase = 'home'; g.at = 1.6; say(g, 'phase', {phase: 'home'}) } }
    else rideHome(g, dt, move) },
  goal: g => { switch (g.phase) { case 'raid': return {pic: 'shark', word: 'Stop the raiders', k: 1 - clamp((g.wave - clamp(g.foes.length / 9)) / 2)}; case 'ship': { let a = 0, b = 0; for (const s of g.ships) for (const t of s.tanks) { a += t; b += s.full } return {pic: 'ship', word: g.kind === 1 ? 'Break both ships' : 'Break its three tanks', k: a / b} } default: return null } }
}
const sinking = (g, s, dt) => { if (s.act !== 'down') return; if (g.scene) s.at += dt; const low = g.sky ? DEEP - 14 : 1.6; s.vy = Math.max(-13, s.vy - 9 * dt); if (s.p.y > low) { s.p.y += s.vy * dt; s.roll += dt * .5; s.pitch += dt * .16; s.p.x += Math.sin(s.yaw) * 5 * dt; s.p.z += Math.cos(s.yaw) * 5 * dt } const line = g.sky ? DEEP : 2.4; if (s.p.y < line && !s.hit) { s.hit = 1; say(g, g.sky ? 'seahit' : 'slam', {p: V(s.p.x, g.sky ? DEEP : 0, s.p.z)}) } }
export const newRaid = (day, tier = 0) => { const p = plan(day), g = newBattle(day % 9973 + 1, tier); Object.assign(g, {mission: MISSION, place: p.where, raid: 1, kind: p.kind, mood: p.mood, phase: 'raid', ships: [], rest: 1.6, zap: 5, lock: 1, turn: 0, gate: 0, fell: 1, clearing: 0, scene: 0, blue: 0, loot: null})
  Object.assign(g.boss, {p: V(0, -400, 0), y: 0, act: 'gone', gone: 1, lit: 0, whirl: 0, engines: [0, 0, 0, 0]}); const at = [V(0, 24, 44), V(0, 20, 34), V(0, 0, 30), V(0, DEEP + 15, 40)][p.where]; Object.assign(g.hero, {p: at, v: V(0, 0, p.where === 2 ? 0 : -16), yaw: Math.PI, ground: p.where === 2, jet: p.where === 2 ? 0 : 1}); Object.assign(g.fox, {x: 8, y: at.y, z: at.z + 6}); if (p.where === 2) g.sea = {a: -1, b: DEEP, front: RIM, to: RIM}; if (p.where === 3) Object.assign(g, {sky: 1, out: 1, top: DEEP + 47}); return g }
