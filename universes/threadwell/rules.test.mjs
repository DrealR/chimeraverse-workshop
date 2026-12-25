import test from 'node:test'
import assert from 'node:assert/strict'
import {newFight, newWalk, step, targets, rank, sub, len, flat, unit, V, EDGE, MOVES, MISSIONS, UPS} from './rules.mjs'
// players: how fast they notice danger, how often they get it right, and what they know how to use
export const play = (seed, {react = .3, right = .75, know = true, mash = false, limit = 420, mission = 4, up = {}} = {}) => {
  let r = seed * 331; const roll = () => (r = r * 16807 % 2147483647) / 2147483647, g = newFight(seed, mission, up); let seen = '', plan = 0, press = 0, jump = 0, n = 0, choice = true, seenAce = '', okAce = true
  while (g.t < limit && !['won', 'lost'].includes(g.phase)) {
    const h = g.hero, t = g.titan, i = {x: 0, z: 0, lx: t.p.x - h.p.x, lz: t.p.z - h.p.z}; n++; press -= 1 / 60; const all = targets(g).map(o => ({...o, d: len(sub(o.p, h.p))})).sort((a, b) => a.d - b.d), o = all[0]
    if (o) { const d = unit(sub(o.p, h.p)); i.x = d.x; i.z = d.z; i.lx = d.x; i.lz = d.z; if (o.d < 11) { if (press <= 0) { press = mash ? .16 : .24 + roll() * .12; if (know && h.water > 60 && roll() < .1) i.tide = 1; else if (know && roll() < .12) i.heavy = 1; else i.light = 1 } } else { i.run = 1; if (know && press <= 0 && roll() < .04) i.line = 1 } }
    const key = t.act + g.rings.length, late = {stomp: [.9, 1.12], sweep: [.78, 1.3], burst: [.86, 1.08]}[t.act]; if (key !== seen) { seen = key; choice = roll() < right; plan = react * (.7 + roll() * .6) }
    if (!t.gone && !mash && choice && late && t.at > late[0] + plan * .3 && t.at < late[1] && flat(sub(h.p, t.p)) < 21 && !h.wait && t.act !== 'none') { i.dodge = 1; i.x = (h.p.x - t.p.x) / 9; i.z = (h.p.z - t.p.z) / 9 }
    if (!mash && choice && g.rings.some(q => q.dmg && !q.hit && flat(sub(h.p, q.p)) - q.r < 4 && flat(sub(h.p, q.p)) > q.r) && h.ground) i.jump = 1
    if (!mash && g.leeches.some(q => q.act === 'dive' && len(sub(q.p, h.p)) < 6) && choice && !h.wait) i.dodge = 1; if (know && n % 200 === 0) i.fox = 1; const A = g.leeches.find(q => q.kind === 'ace'); if (A) { if (A.act !== seenAce) { seenAce = A.act; okAce = roll() < right } const e = A.h, M = MOVES[e.move]; if (!mash && okAce && !h.wait && (A.act === 'combo' && M && e.at > M.hit[0] - .05 - (1 - react) * .02 && e.at < M.hit[0] && len(sub(A.p, h.p)) < 6 || A.act === 'leap' && (g.sky ? A.at > .68 && len(sub(A.p, h.p)) < 9 : A.at > .95 && A.p.y < 5))) i.dodge = 1; if (know && ['circle', 'guard'].includes(A.act) && i.light && roll() < .5) { i.light = 0; i.heavy = 1 } }
    const was = {...h.p}, st = h.st; step(g, 1 / 60, i); if (g.phase === 'fight') jump = Math.max(jump, st === 'cling' || h.st === 'cling' || h.st === 'line' ? 0 : len(sub(h.p, was))); g.events.length = 0
    assert.ok([h.p.x, h.p.y, h.p.z, h.hp, h.water, t.p.x, t.p.y, t.yaw, t.tip.x, t.tip.y, g.fox.x].every(Number.isFinite)); assert.ok(h.p.y >= 0 && h.p.y <= 50 && flat(h.p) < EDGE + 14 || g.phase !== 'fight', 'hero stays in the world ' + JSON.stringify([h.p, h.v, h.st, h.move, g.clock]))
  }
  return {why: g.why, won: g.phase === 'won', time: g.clock, hp: g.hero.hp, best: g.best, jump, stage: g.stage, rank: rank(g), g}
}
if (process.argv[1]?.endsWith('rules.test.mjs')) {
  test('a player who knows the moves can win', () => { let w = 0; for (let s = 1; s <= 20; s++) w += play(s).won; assert.ok(w >= 13, w + ' of 20') })
  test('only mashing attack usually loses', () => { let w = 0; for (let s = 1; s <= 20; s++) w += play(s, {mash: true, know: false}).won; assert.ok(w <= 8, w + ' of 20') })
  for (const [m, M] of MISSIONS.entries()) if (m < 4) { test(`mission ${m + 1}, ${M.name}: a fair player can win it`, () => { let w = 0; for (let s = 1; s <= 12; s++) w += play(s, {mission: m}).won; assert.ok(w >= 7, w + ' of 12') }); test(`mission ${m + 1}: doing nothing loses`, () => { const g = newFight(3, m); while (g.t < 300 && g.phase === 'fight') step(g, 1 / 60, {x: 0, z: 0}); assert.equal(g.phase, 'lost') }) }
  test('the cloud mission never touches a floor, and the duel ends in the air', () => { const a = play(2, {mission: 1}).g, b = play(2, {mission: 3}).g; assert.ok(a.sky && !a.hero.ground); assert.ok(b.sky && b.stage === 2) })
  test('you can stand on a ledge, and walking off drops you', () => { const g = newFight(3, 0), o = g.pads[0], h = g.hero; h.p = V(o.x, o.y + 3, o.z); h.v = V(); h.ground = false; const go = (i, n) => { for (let k = 0; k < n; k++) { g.leeches.length = 0; g.rest = 9; h.safe = 9; step(g, 1 / 60, i) } }; go({x: 0, z: 0}, 60); assert.ok(h.ground && Math.abs(h.p.y - o.y) < .01, 'stands at ' + h.p.y); go({x: 0, z: 1}, 80); assert.equal(h.p.y, 0) })
  test('walking around is peaceful in all five places', () => { for (let n = 0; n < 5; n++) { const g = newWalk(n), h = g.hero; for (let i = 0; i < 60 * 90; i++) { step(g, 1 / 60, {x: Math.sin(i / 90), z: Math.cos(i / 130), up: i % 200 < 90, jump: i % 100 === 0, light: i % 77 === 0, fox: i % 500 === 0}); assert.ok(Number.isFinite(h.p.x + h.p.y + h.p.z)) } assert.equal(h.hp, 100); assert.equal(g.phase, 'fight'); assert.equal(g.leeches.length, 0) } })
  test('every upgrade works in a full mission', () => { for (const k of Object.keys(UPS)) { const r = play(4, {mission: 0, up: {[k]: 1}}); assert.ok(['won', 'lost'].includes(r.g.phase), k) } })
  test('the hero never teleports', () => { for (let s = 1; s <= 6; s++) { const r = play(s); assert.ok(r.jump < 1.3, 'jump ' + r.jump) } })
  test('standing still loses', () => { const g = newFight(3); while (g.t < 200 && g.phase === 'fight') step(g, 1 / 60, {x: 0, z: 0}); assert.equal(g.phase, 'lost') })
  test('a guard at the right moment turns a stomp', () => { const g = newFight(5), t = g.titan; g.hero.p = V(0, 0, 12); g.hero.safe = 0; Object.assign(t, {act: 'stomp', at: 0, done: 0, leg: 0, mark: V(0, 0, 12)}); let ok = false; for (let k = 0; k < 90; k++) { step(g, 1 / 60, {x: 0, z: 0, guard: t.at > .98}); ok ||= g.events.some(e => e.kind === 'parry') } assert.ok(ok); assert.equal(g.hero.hp, 100) })
}
