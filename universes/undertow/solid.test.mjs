import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGround} from './solid.mjs'
import {newBattle, setPlace, step} from './rules.mjs'
const rock = (G, X, Z, r, h) => { for (let a = 0; a < 6.283; a += .1) for (let k = 0; k <= 1; k += .1) for (let y = 0; y <= 1; y += .05) G.dot(X + Math.cos(a) * r * k, h * y, Z + Math.sin(a) * r * k) }
const dry = (r, h, x = 0) => { setPlace(0); const g = newBattle(3); g.phase = 'boss'; g.boss.tanks = [240, 240, 240]; g.boss.act = 'sleep'; g.sea = {a: -9, b: 40, front: 90, to: 90}; g.land = makeGround(84); rock(g.land, 0, 33, r, h); Object.assign(g.hero, {p: {x, y: 0, z: 47}, v: {x: 0, y: 0, z: 0}, ground: true, wet: false, st: 'move', jet: 0, run: 0}); return g }
const run = (g, i, r, h, secs) => { let inside = 0, high = 0; for (let k = 0; k < secs * 60; k++) { g.hero.safe = 9; step(g, 1 / 60, i); const p = g.hero.p; if (Math.hypot(p.x, p.z - 33) < r - .3 && p.y < h - .6) inside++; high = Math.max(high, p.y) } return {inside, high, p: g.hero.p} }
const N = {x: 0, z: -1, lx: 0, lz: -1}
test('a big stone is solid, and you slip round it and keep going', () => { for (const r of [1, 2, 3]) for (const x of [0, .5, -.7]) { const q = run(dry(r, 4, x), N, r, 4, 3); assert.equal(q.inside, 0); assert.ok(q.p.z < 25, `stuck at ${q.p.z.toFixed(1)}`) } })
test('a small stone is a step up', () => { const q = run(dry(1.5, .5), N, 1.5, .5, 1.6); assert.ok(q.high > .3); assert.ok(q.p.z < 30) })
test('one button gets past a wreck by itself', () => { const g = dry(4, 6); for (let x = -9; x <= 9; x++) rock(g.land, x, 33, 1.5, 3); let hits = 0; for (let k = 0; k < 60 * 20; k++) { g.hero.safe = 9; step(g, 1 / 60, {x: 0, z: 0, lx: 0, lz: -1, light: k % 60 === 0}); hits += g.events.splice(0).filter(e => e.kind === 'hit').length } assert.ok(hits > 3, 'it never reached the machine') })
test('a corner of waist-high stones never stops you', () => { const g = dry(1, 1.6); for (const [x, z] of [[-1.5, 34], [1.5, 34], [-2.6, 35.5], [2.6, 35.5]]) rock(g.land, x, z, 1, 1.6); const q = run(g, N, 1, 1.6, 2.5); assert.ok(q.p.z < 29, `stuck at ${q.p.z.toFixed(1)}`) })
