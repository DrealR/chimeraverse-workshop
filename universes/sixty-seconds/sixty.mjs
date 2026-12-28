// Sixty Seconds: why you fight, how you learn, and whether you won. No drawing in here.
// Mister Due wants the day too. His carrier fires in sixty seconds. The city's shield has no power,
// and every machine you smash gives it some. Fill it in time and the shot bounces back at him. Then finale.mjs: you finish the carrier.
import {newFight, spawn, pack, ace, nudge, callShip, solid, add, V, dist, clamp, mix, aimDir, LONG, say} from './rules.mjs'
import {flock, flocks, bugs} from './flock.mjs'
import {finale, inFinale} from './finale.mjs'
import {startSight, endSight} from './sight.mjs'
import {startGlass, endGlass, WHEN} from './glass.mjs'
export const NEED = {kill: .0062, bug: .0024, ace: .03, engine: .05, fall: -.03}
// what you learn, in order. Nothing shoots at you until all seven are done
export const LESSONS = ['fly', 'jet', 'strike', 'dodge', 'sight', 'surge', 'fox']

export const newSixty = (squad, seed, {school = false, help = 0, scare = false} = {}) => { const g = newFight(squad, seed)
  g.sixty = {st: 'count', t: 0, i: 0, n: 0, of: 0, power: 0, help, up: false, seen: {kills: 0, bugs: 0, aces: 0, engines: 0, falls: 0}, rings: [], marks: 0, seed, scareAt: scare ? WHEN[seed % WHEN.length] : 0}; g.foes = []; g.long = 1e9; g.brain = brain; g.soft = .4; g.duel = true; g.bugs = 0; g.hero.surge = 0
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
export const count = g => { const s = g.sixty, h = g.hero; endSight(g); endGlass(g); s.due = false; Object.assign(s, {st: 'count', t: 0, n: 0, wait: 0, rings: []}); g.guide = null; g.foes = []; g.flocks = null; g.bolts = []; g.fox = null; h.hp = 100; h.edge = 0; h.surge = 35; h.calls = 0; h.aim ||= aimDir(0, 0); for (let i = 0; i < 5; i++) dummy(g, ahead(g, 96 + i % 2 * 20, (i - 2) * 18, 6 + i % 3 * 9), i % 3 ? 'dart' : 'claw'); say(g, 'counting') }
const start = g => { const s = g.sixty; s.st = 'fight'; Object.assign(g, {t: 0, long: LONG, beat: 0, next: 0, pass: 0, score: 0, kills: 0, bugs: 0, aces: 0, engines: 0, falls: 0, felled: 0, broke: 0, calm: 0, gap: 0}); g.hero.best = g.hero.chain = 0; s.seen = {kills: 0, bugs: 0, aces: 0, engines: 0, falls: 0}; g.foes.forEach((q, i) => { q.st = 'hunt'; q.at = 0; q.cool = .8 + i * .3; q.who = null }); say(g, 'go') }
const charge = g => { const s = g.sixty, w = s.seen, d = k => { const n = g[k] - w[k]; w[k] = g[k]; return n }, was = s.power, more = 1 + s.help * .2
  const b = d('bugs'), k = d('kills') - b, a = d('aces'), e = d('engines'), f = d('falls'); if (s.up) return
  s.power = clamp(s.power + (k * NEED.kill + b * NEED.bug + a * NEED.ace + e * NEED.engine) * more + f * NEED.fall); if (f) say(g, 'drained')
  if (s.power >= 1) { s.up = true; say(g, 'shieldup', {t: g.t}) } else { const m = Math.floor(s.power * 4); if (m > s.marks) { s.marks = m; say(g, 'charged', {m}) } } }
// the minute. Something new about every eight seconds, and nobody is left alone for three
const from = (g, side) => { const h = g.hero, a = Math.atan2(h.aim.x, h.aim.z) + side; return V(clamp(h.p.x + Math.sin(a) * 120, -280, 280), clamp(h.p.y + 34, 60, 190), clamp(h.p.z + Math.cos(a) * 120, -280, 280)) }
export const BEATS = [[5, g => flock(g, from(g, .3), 12)], [12, g => { ace(g); say(g, 'beat', {k: 'ace'}) }], [20, g => callShip(g)], [27, g => flock(g, from(g, -.4), 14)], [33, g => { ace(g); ace(g); say(g, 'beat', {k: 'aces'}) }], [38, g => { g.sixty.due = true }], [43, g => { flock(g, from(g, .5), 14); flock(g, from(g, -.5), 14); say(g, 'beat', {k: 'swarm'}) }], [50, g => { ace(g); say(g, 'beat', {k: 'last'}) }]]
const minute = (g, dt) => { if (g.sixty.due && !['dead', 'hurt'].includes(g.hero.st) && !g.hero.pin && !g.hero.ride) { g.sixty.due = false; startSight(g, 'line'); return } if (g.sixty.scareAt && g.t >= g.sixty.scareAt && g.t < LONG - 6 && !['dead', 'hurt'].includes(g.hero.st) && !g.hero.pin && !g.hero.ride) { g.sixty.scareAt = 0; startGlass(g, g.sixty.seed); return } const n = g.foes.reduce((s, q) => s + (!q.bug && (q.kind === 'dart' || q.kind === 'claw')), 0), want = Math.round(mix(6, 22, clamp(g.t / 34)) * (g.squad ? 1.4 : 1)); if ((g.next -= dt) < 0 && n < want) { pack(g, 5); g.next = .55 } while (g.beat < BEATS.length && g.t >= BEATS[g.beat][0]) BEATS[g.beat++][1](g); flocks(g, dt); nudge(g, dt) }
const brain = (g, dt) => { const s = g.sixty; if (inFinale(g)) return finale(g, dt); if (s.st === 'count') { const n = Math.floor(s.t += dt); if (n > s.n) { s.n = n; if (n < 3) say(g, 'tick', {n: 3 - n}) } if (s.t >= 3) start(g); return } if (s.st !== 'fight') return teach(g, dt); charge(g); minute(g, dt) }
// you win if the shield is up, or if there is no carrier left to fire
export const saved = g => { charge(g); return g.sixty.up || !!g.shipDown || g.ship?.st === 'fall' }
export {callShip}
