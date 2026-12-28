// Hold the Sky: why you fight, how you learn, and whether you won. No drawing in here.
// Mister Due wants the day too. The city's shield has no power, and every machine you smash gives it some.
// Beat six waves and it is full, so his shot bounces back at him. Then finale.mjs: you finish his boss. No clock: you have three lives.
import {newFight, spawn, ace, solid, add, V, dist, clamp, aimDir, say} from './rules.mjs'
import {flock, flocks, bugs} from './flock.mjs'
import {finale, inFinale, startFinale} from './finale.mjs'
import {startSight, endSight} from './sight.mjs'
import {bring} from './bosses.mjs'
import {CITIES, danger5} from './cities.mjs'
import {longWave, isBoss, bossAt} from './endless.mjs'
import {makeKeeper, planRaid, keeperStep, aside, radio} from './keeper.mjs'
export const LIVES = 3
// what you learn, in order. Nothing shoots at you until all seven are done
export const LESSONS = ['fly', 'jet', 'strike', 'dodge', 'sight', 'surge', 'fox']

export const newSixty = (squad, seed, {school = false, help = 0, city = 0, long = false} = {}) => { const g = newFight(squad, seed, {...CITIES[city].style, street: true, shapes: true})
  g.sixty = {st: 'count', t: 0, i: 0, n: 0, of: 0, power: 0, city, help, up: false, rings: [], marks: 0, long, keeper: makeKeeper()}; g.foes = []; g.long = 1e9; g.brain = brain; g.soft = .4; g.duel = true; g.bugs = 0; g.hero.surge = 0
  if (school) lesson(g, 0); else count(g); return g }

// a clear spot in the air near p, so a ring or a practice machine is never inside a tower
const clear = (g, p, r = 12) => { const q = V(p.x, p.y, p.z); for (let n = 0; n < 40; n++) { if (![[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, 0, r], [0, 0, -r], [0, -r, 0]].some(o => solid(g, add(q, V(...o))))) break; q.y += 6 } return q }
// ahead of you, or toward the middle of town if you are near the edge
const ahead = (g, far, side = 0, up = 0) => { const h = g.hero, a = Math.max(Math.abs(h.p.x + h.aim.x * far), Math.abs(h.p.z + h.aim.z * far)) > 270 ? Math.atan2(-h.p.x, -h.p.z) : Math.atan2(h.aim.x, h.aim.z), c = Math.cos(a), s = Math.sin(a); return V(h.p.x + s * far + c * side, clamp(h.p.y + up, 34, 170), h.p.z + c * far - s * side) }
// a far ring you can see from here, with no tower in the way
const far = g => { const h = g.hero, a0 = Math.atan2(h.aim.x, h.aim.z); let best = null, bs = 99; for (let i = 0; i < 24; i++) for (const y of [70, 110, 150]) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .262, r = V(h.p.x + Math.sin(a) * 190, y, h.p.z + Math.cos(a) * 190); if (Math.max(Math.abs(r.x), Math.abs(r.z)) > 300) continue; let n = 0; for (let k = 1; k <= 24; k++) { const p = V(h.p.x + (r.x - h.p.x) * k / 24, h.p.y + (r.y - h.p.y) * k / 24, h.p.z + (r.z - h.p.z) * k / 24); if (solid(g, p) || solid(g, add(p, V(0, 8, 0))) || solid(g, add(p, V(0, -8, 0)))) n++ } const s = n + i * .02 + y * .001; if (s < bs) { bs = s; best = r } } return clear(g, best || ahead(g, 190)) }
const dummy = (g, p, kind = 'dart') => spawn(g, kind, clear(g, p, 6), {st: 'still', who: g.hero, cool: 1e9})
const lesson = (g, i) => { const s = g.sixty, h = g.hero; endSight(g); h.aim ||= aimDir(0, 0); s.st = LESSONS[i]; s.i = i; s.t = s.n = s.wait = 0; s.rings = []; g.foes = []; g.guide = null; h.surge = 0; h.calls = 0; h.edge = 0; h.mark = null
  if (s.st === 'fly') { s.of = 3; s.rings = [[52, 0, 4], [100, 22, 12], [150, 0, 20]].map(r => clear(g, ahead(g, ...r))) }
  else if (s.st === 'jet') { s.of = 1; s.rings = [far(g)] }
  else if (s.st === 'strike') { s.of = 3; for (let k = 0; k < 3; k++) dummy(g, ahead(g, 48 + k * 10, (k - 1) * 20, k * 5)) }
  else if (s.st === 'dodge') { s.of = 1; s.tries = 0; s.was = false; dummy(g, ahead(g, 34, 0, 4), 'claw') }
  else if (s.st === 'sight') { s.of = 3; s.shown = false }
  else if (s.st === 'surge') { s.of = 1; h.surge = 100; ringOf(g, 9, 36) }
  else { s.of = 1; ringOf(g, 7, 42, 46) }
  say(g, 'lesson', {i, name: s.st}) }
const ringOf = (g, n, r, far = 0) => { const c = far ? ahead(g, far, 0, 4) : g.hero.p; for (let k = 0; k < n; k++) { const a = k / n * 6.283; dummy(g, V(c.x + Math.sin(a) * r, clamp(c.y + (k % 3 - 1) * 8, 20, 170), c.z + Math.cos(a) * r), k % 3 ? 'dart' : 'claw') } }
const teach = (g, dt) => { const s = g.sixty, h = g.hero; s.t += dt
  if (s.wait > 0) { if ((s.wait -= dt) <= 0) s.i + 1 < LESSONS.length ? lesson(g, s.i + 1) : count(g); return }
  h.hp = 100; if (s.st !== 'surge') h.surge = 0; if (s.st !== 'fox') h.calls = Math.max(h.calls, .1)
  const had = s.n; g.guide = s.rings[s.n] || null
  if (s.st === 'fly' || s.st === 'jet') { const r = s.rings[s.n]; if (s.st === 'jet') { s.fold = h.jet > .5 && h.st === 'move' ? (s.fold || 0) + dt : s.fold || 0; if (s.fold > .9 || r && dist(r, h.p) < 24 && s.fold > .2) s.n = 1; else if (r && dist(r, h.p) < 24) s.rings = [far(g)] } else if (r && dist(r, h.p) < 17) { say(g, 'ringed', {p: r, n: s.n + 1}); s.n++ } }
  else if (s.st === 'strike') { s.n = Math.min(3, 3 - g.foes.filter(q => q.hp > 0 && q.st === 'still').length) }
  // one machine comes at you, slowly, again and again. It cannot hurt you. After three tries any dodge counts
  else if (s.st === 'dodge') { h.safe = Math.max(h.safe, .1); let q = g.foes.find(q => q.hp > 0); if (!q) q = dummy(g, ahead(g, 34, 0, 4), 'claw'); q.who = h; if (h.edge > 0 || s.tries > 2 && h.st === 'dodge') s.n = 1; else if (q.st === 'still' || q.st === 'hunt') { q.cool = 9; const d = dist(q.p, h.p), to = ahead(g, 30, 0, 4); q.st = 'still'; q.v = V((to.x - q.p.x) * 3, (to.y - q.p.y) * 3, (to.z - q.p.z) * 3); if (s.was) { s.was = false; s.tries++; s.pause = 1 } if ((s.pause = (s.pause ?? 1.2) - dt) < 0 && d < 50) { q.st = 'wind'; q.at = 0; s.was = true; say(g, 'warn', {p: q.p, you: true}) } } else if (q.st === 'wind') q.at -= dt * .55 }
  else if (s.st === 'sight') { if (!s.shown && s.t > .5) { s.shown = true; startSight(g, 'lesson') } }
  else if (s.st === 'surge') { h.surge = 100; if (h.move === 'whirl' && h.st === 'strike') s.n = 1; else if (g.foes.length < 3) ringOf(g, 9, 36) }
  else { if (g.fox) s.n = 1; else if (g.foes.length < 3) ringOf(g, 7, 42, 46) }
  if (s.n >= s.of) { s.wait = s.st === 'fox' ? 3 : s.st === 'surge' ? 1.6 : 1; s.rings = []; g.guide = null; say(g, 'learned', {i: s.i}) } else if (s.n > had && s.st === 'strike') say(g, 'ringed', {n: s.n}) }

// three seconds to look at what is coming. They hold still until the clock starts
export const count = g => { const s = g.sixty, h = g.hero; endSight(g); s.due = false; Object.assign(s, {st: 'count', hold: s.city ? 1.8 : 0, own: null, t: 0, n: 0, wait: 0, rings: []}); g.guide = null; g.foes = []; g.flocks = null; g.bolts = []; g.fox = null; h.hp = 100; h.edge = 0; h.surge = 35; h.calls = 0; h.aim ||= aimDir(0, 0); for (let i = 0; i < 5; i++) dummy(g, ahead(g, 96 + i % 2 * 20, (i - 2) * 18, 6 + i % 3 * 9), i % 3 ? 'dart' : 'claw'); for (const q of g.foes) { q.shut = true; q.armor = 0 } say(g, 'counting') }
const start = g => { const s = g.sixty; s.st = 'fight'; Object.assign(s, {wave: -1, rest: 0, crew: [], waves: s.long ? [] : CITIES[s.city].waves, lives: LIVES + s.help, last: 0}); Object.assign(g, {t: 0, long: 1e9, score: 0, kills: 0, bugs: 0, aces: 0, engines: 0, falls: 0, felled: 0, broke: 0, calm: 0, gap: 0}); g.hero.best = g.hero.chain = 0; g.foes.forEach((q, i) => { q.st = 'hunt'; q.at = 0; q.cool = 1.2 + i * .5; q.who = null; q.shut = false; q.armor = undefined; meaty(g, q) }); say(g, 'go'); next(g) }
// ---------- the waves ----------
// No clock. Beat a wave, catch your breath, and the next one comes. Every machine in a wave carries its share of the shield
const from = (g, side) => { const h = g.hero, a = Math.atan2(h.aim.x, h.aim.z) + side; return V(clamp(h.p.x + Math.sin(a) * 120, -280, 280), clamp(h.p.y + 34, 60, 190), clamp(h.p.z + Math.cos(a) * 120, -280, 280)) }
const WORTH = q => q.kind === 'ace' ? 3 : q.bug ? .35 : 1
// everything that is new since `had` joins the wave
const join = (g, had, part) => { const s = g.sixty, all = g.foes.filter(q => !had.has(q) && q.kind !== 'ship' && q.kind !== 'engine'), sum = all.reduce((n, q) => n + WORTH(q), 0) || 1; for (const q of all) { q.gain = part * WORTH(q) / sum; s.crew.push(q) } }
const next = g => { const s = g.sixty, h = g.hero, i = ++s.wave; let w = s.long ? s.waves[i] = longWave(i) : s.waves[i] || {m: 3, extra: 1}, first = i === 0; s.at = 0; s.now = w; s.slow = null; h.hp = s.long && i > 4 ? Math.min(100, h.hp + 40) : 100; g.soft = (s.city ? .38 : .3) + Math.min(i, 5) * .07 + (s.long ? Math.max(0, i - 3) * .05 : 0); if (s.long) { s.power = isBoss(i) ? 1 : i % 5 / 4; s.marks = i % 5 } if (w.five) return bossTime(g); planRaid(g); // hits get harder wave by wave
  const had = new Set(first ? [] : g.foes), part = (s.long ? .25 : w.extra ? .1 : 1 / s.waves.length) / (w.then ? 2 : 1); s.then = w.then; s.part = part
  if (w.boss) { bring(g); radio(g, 'boss'); for (const q of g.foes) if (q.kind === 'engine') { q.shut = true; q.armor = 0 } } // nobody can break the boss before the shield is up
  if (w.sight) { s.due = true; s.half = part; return } fill(g, w, first); join(g, had, part); say(g, 'wave', {n: s.long ? i + 1 : Math.min(i + 1, s.waves.length), of: s.long ? 0 : s.waves.length, w}) }
const fill = (g, w, first) => { if (!first) for (let k = 0; k < (w.m || 0); k++) dummy(g, ahead(g, 92 + k % 2 * 18, (k - (w.m - 1) / 2) * 20, 6 + k % 3 * 9), k % 3 ? 'dart' : 'claw').st = 'hunt'; for (const q of g.foes) if (q.max < 30 && q.hp > 0) meaty(g, q); g.foes.forEach((q, k) => { if (q.st === 'hunt' && q.cool > 1e3) q.cool = 1 + k * .4 }); for (let k = 0; k < (w.ace || 0); k++) ace(g); if (w.bugs) flock(g, from(g, w.side ?? .35), w.bugs) }
// it takes a whole combo to break one, so every one of them is a fight
const HP = 60, meaty = (g, q) => { if (!q.bug && (q.kind === 'dart' || q.kind === 'claw')) q.hp = q.max = HP + (g.sixty.long ? Math.max(0, g.sixty.wave - 7) * 6 : 0) }
// one or two come at you at a time. The rest circle and wait their turn
const turns = g => { const s = g.sixty, on = q => q.hp > 0 && !q.bug && ['wind', 'lunge', 'fire'].includes(q.st), most = (s.wave < 2 ? 1 : s.long ? Math.min(5, 2 + (s.wave / 5 | 0)) : 2) + g.mates.length, free = most - g.foes.filter(on).length; let n = 0; for (const q of g.foes.filter(q => !q.bug && q.st === 'hunt' && q.kind !== 'ship' && q.kind !== 'engine' && !(q.cool > .05)).sort((a, b) => dist(a.p, g.hero.p) - dist(b.p, g.hero.p))) if (n++ >= free) q.cool = .3 + n * .1 }
// ---------- a boss in Endless ----------
// the shield is full, so his shot bounces back, and up you go. With a screen, play.mjs shows the shot first (s.film)
const bossTime = g => { const s = g.sixty; s.up = true; s.rest = 2.6; s.crew = []; s.then = null; s.boss = bossAt(s.city, s.wave); g.flocks = null; g.lances = []; say(g, 'shieldup', {t: g.t}) }
const meet = g => { if (!g.sixty.film) return startFinale(g); g.still = () => {}; say(g, 'bosstime') }
// it is down. You drop back into the street, the shield is spent
const comeDown = g => { const s = g.sixty, h = g.hero; Object.assign(s, {st: 'fight', up: false, power: 0, marks: 0, boss: null, b: null, core: null, wreck: null, duck: 0, ok: 0, crew: [], downed: (s.downed || 0) + 1, at: 0, rest: 2.4}); Object.assign(g, {ship: null, shipBrain: null, shipDown: 0, slide: null, clear: null, top: 0, foes: [], bolts: [], lances: [], flocks: null, fox: null})
  Object.assign(h, {p: clear(g, V(0, 46, 60), 14), v: V(), yaw: Math.PI, st: 'move', to: null, last: null, edge: 0, mark: null, want: 0, jet: 0, hp: 100, safe: 1}); g.mates.forEach((m, i) => { m.p = clear(g, V((i - 1) * 20, 60, 80), 8); m.v = V(); m.st = 'move'; m.tgt = null }); s.keeper.raid = null; s.keeper.wait = s.keeper.out = 0; say(g, 'home5', {n: s.downed}); radio(g, 'home') }
// a life for every time you go down. True once you are out of them
const spent = (g, dt) => { const s = g.sixty; if (g.falls > s.last) { s.last = g.falls; s.lives--; say(g, 'life', {left: s.lives}); if (s.lives > 0 && !s.up) radio(g, 'down'); if (s.lives <= 0) s.lost = 1.6 } if (!(s.lost > 0)) return false; if ((s.lost -= dt) <= 0) { g.over = true; say(g, 'over') } return true }
const waves = (g, dt) => { const s = g.sixty, h = g.hero; s.at += dt
  if (spent(g, dt)) return
  if (s.up) { h.safe = Math.max(h.safe, .1); if ((s.rest -= dt) <= 0) { if (s.long) return meet(g); g.over = true; say(g, 'over') } return }
  if (s.due) { if (s.at > .8 && !['dead', 'hurt'].includes(h.st) && !h.pin && !h.ride) { s.due = false; s.half /= 2; startSight(g, 'line'); join(g, new Set(g.foes.filter(q => !g.sight.guns.includes(q))), s.half); s.slow = true } return }
  if (s.slow) { s.slow = null; const had = new Set(g.foes); fill(g, s.now); join(g, had, s.half); say(g, 'wave', {n: s.wave + 1, of: s.long ? 0 : s.waves.length, w: s.now}) }
  if (!s.crew.length) { h.safe = Math.max(h.safe, .1); if (g.ship) g.ship.cool = Math.max(g.ship.cool, 2.5) } // nothing hurts you while you catch your breath
  s.crew = s.crew.filter(q => { if (q.hp > 0 && g.foes.includes(q)) return true; s.power = Math.min(1, s.power + q.gain); return false }); const m = Math.floor(s.power * 4 + .001); if (m > s.marks && m < 4) { s.marks = m; say(g, 'charged', {m}); if (m > 1 && !s.long) radio(g, m === 2 ? 'half' : 'almost') }
  if (s.power > .995 && !s.long) { s.power = 1; s.up = true; s.rest = 2.6; g.flocks = null; g.lances = []; say(g, 'shieldup', {t: g.t}); radio(g, 'full'); return }
  if (CITIES[s.city].style) danger5(g, dt); flocks(g, dt); turns(g); keeperStep(g, dt)
  // some waves come in two groups
  if (s.then && !s.crew.length) { if (!s.gap) s.gap = 1; if ((s.gap -= dt) <= 0) { s.gap = 0; const w = s.then, had = new Set(g.foes); s.then = null; fill(g, w); join(g, had, s.part); say(g, 'more') } return }
  // a wave is over when it is empty. A slow one lets the next in, but never a crowd
  if (!s.crew.length || s.at > 45 && s.crew.length < 3) { if (!s.rest) { s.rest = 2.4; if (!s.long) h.hp = Math.max(h.hp, 60); if (s.long || s.waves[s.wave + 1]) say(g, 'cleared', {left: s.long ? 99 : s.waves.length - s.wave - 1}) } s.rest -= dt; if (s.rest <= 0) { s.rest = 0; next(g) } } }
const brain = (g, dt) => { const s = g.sixty; if (inFinale(g)) { if (s.long) { if (s.st === 'won' && s.at > 6) return comeDown(g); if (spent(g, dt)) return } return finale(g, dt) } aside(g); if (s.st === 'count') { if (!s.hi) { s.hi = true; radio(g, s.long ? 'long' : 'hello', s.long ? 0 : s.city) } if (s.hold > 0) { s.hold -= dt; return } const n = Math.floor(s.t += dt); if (n > s.n) { s.n = n; if (n < 3) say(g, 'tick', {n: 3 - n}) } if (s.t >= 3) start(g); return } if (s.st !== 'fight') return teach(g, dt); waves(g, dt) }
// you win if the shield is up
export const saved = g => g.sixty.up
export {bring as callShip}
