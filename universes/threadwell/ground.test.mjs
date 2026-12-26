import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGround} from './ground.mjs'
import {newWalk, step} from './rules.mjs'
// a round rock: this wide, this tall
const rock = (G, X, Z, r, h) => { for (let a = 0; a < 6.283; a += .1) for (let k = 0; k <= 1; k += .1) for (let y = 0; y <= 1; y += .05) G.dot(X + Math.cos(a) * r * k, h * y, Z + Math.sin(a) * r * k) }
const run = (r, h, x0 = 0, secs = 3) => { const g = newWalk(4); g.pads = []; g.land = makeGround(58); rock(g.land, 0, 0, r, h); Object.assign(g.hero.p, {x: x0, y: 0, z: 14}); g.hero.ground = true; let inside = 0, high = 0, off = 0; for (let i = 0; i < secs * 60; i++) { step(g, 1 / 60, {x: 0, z: -1, lx: 0, lz: -1, run: true}); const p = g.hero.p; if (Math.hypot(p.x, p.z) < r - .2 && p.y < h - .5) inside++; high = Math.max(high, p.y); off = Math.max(off, Math.abs(p.x)) } return {p: g.hero.p, inside, high, off} }
test('a big rock is solid, and you slip round it and keep going', () => { for (const r of [.8, 1.5, 3]) for (const x of [0, .5, -.7]) { const q = run(r, 3, x); assert.equal(q.inside, 0); assert.ok(q.p.z < -8, `stuck at ${q.p.z.toFixed(1)} on a rock ${r} wide`) } })
test('a little rock is a step up, not a wall and not a ghost', () => { const q = run(1.5, .5); assert.ok(q.high > .35, 'your feet go on top of it'); assert.ok(q.p.z < -20); assert.ok(q.off < .1, 'straight over') })
test('you can land on a rock and stand there', () => { const g = newWalk(4); g.pads = []; g.land = makeGround(58); rock(g.land, 0, 0, 2, 3); Object.assign(g.hero.p, {x: 0, y: 14, z: 0}); g.hero.v.y = -20; for (let i = 0; i < 120; i++) step(g, 1 / 60, {x: 0, z: 0, lx: 0, lz: -1}); assert.ok(Math.abs(g.hero.p.y - 3) < .25, `standing at ${g.hero.p.y}`) })
test('pulled inside a rock, you come out', () => { const g = newWalk(4); g.pads = []; g.land = makeGround(58); rock(g.land, 0, 0, 2, 3); Object.assign(g.hero.p, {x: .3, y: 0, z: 0}); g.hero.ground = true; for (let i = 0; i < 90; i++) step(g, 1 / 60, {x: 0, z: 0, lx: 0, lz: -1}); assert.ok(Math.hypot(g.hero.p.x, g.hero.p.z) > 1.9 || g.hero.p.y > 2.5) })
