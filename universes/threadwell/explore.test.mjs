import test from 'node:test'
import assert from 'node:assert/strict'
import {MEMORIES, NAMES, BLURB, GATES, TALK} from './explore.mjs'
import {SCENES} from './life.mjs'
import {newWalk, newFight, step, floorAt, MORE} from './rules.mjs'
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
test('every place has a name, three memories, three scenes, a gate and people', () => { for (let n = 0; n < 5; n++) { assert.ok(NAMES[n] && BLURB[n]); assert.equal(MEMORIES[n].length, 3); assert.equal(SCENES[n].length, 3); assert.equal(TALK[n].length, 2); for (const s of SCENES[n]) { const l = s().flat(9); assert.ok(l.length > 6); for (const q of l) assert.ok(q.attributes.position.count > 0) } } })
test('there is something to stand on under every memory and everybody who talks', () => { for (let n = 0; n < 5; n++) { const g = newWalk(n); for (const [x, y, z] of [...MEMORIES[n], ...TALK[n]]) { assert.ok(Math.hypot(x, z) < g.edge, NAMES[n]); const f = floorAt(g, {x, y: y + .5, z}); assert.ok(y - f < 2.2, `${NAMES[n]} ${x},${z}: ${y} over ${f}`) } } })
test('gates are inside the edge, clear of the start, the memories and the decks', () => { GATES.forEach((q, n) => { const g = newWalk(n); assert.ok(Math.hypot(q[0], q[2]) < g.edge - 3); assert.ok(flat(q, [0, 0, n === 3 ? 12 : n === 2 ? 14 : 27]) > 6); for (const m of MEMORIES[n]) assert.ok(flat(q, m) > 6 || Math.abs(q[1] - m[1]) > 7); for (const p of g.pads) assert.ok(flat(q, [p.x, 0, p.z]) > p.r + 2) }) })
test('you can land on an island in the sky, and missions never see one', () => { for (const p of MORE[1]) { const g = newWalk(1); Object.assign(g.hero.p, {x: p.x, y: p.y + 6, z: p.z}); for (let i = 0; i < 400; i++) { g.hero.v.x = g.hero.v.z = 0; g.hero.v.y = Math.min(g.hero.v.y, -3); step(g, 1 / 60, {x: 0, z: 0, lx: 0, lz: -1}) } assert.ok(g.hero.p.y >= p.y - .01 && g.hero.p.y < p.y + 1, `${g.hero.p.y} on ${p.y}`) } for (let n = 0; n < 5; n++) assert.ok(!newFight(7, n).pads.some(p => MORE[n].includes(p))) })
