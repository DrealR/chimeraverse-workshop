// node --test undertow/   plays whole battles with no picture
import test from 'node:test'
import assert from 'node:assert/strict'
import {newBattle, step, targets, wetAt, clear, CITY, WALL} from './rules.mjs'
const play = (seed, tier, every, auto) => { const g = newBattle(seed, tier), order = []; let next = 1, last = ''; while (g.phase !== 'won' && g.t < 600) { const i = {}; if (g.t > next) { next = g.t + every; if (auto) g.hero.auto = 2.4; else i.light = 1; if (g.hero.water > 80) i.tide = 1 } step(g, 1 / 60, i); g.events.length = 0; if (g.phase !== last) order.push(last = g.phase); assert.ok([g.hero.p.x, g.hero.p.y, g.hero.v.y, g.boss.p.y].every(Number.isFinite), 'a number broke at ' + g.t) } return {g, order} }
const ORDER = ['swarm', 'free', 'drain', 'bottom', 'boss', 'crash', 'final', 'finish', 'won']
for (const tier of [0, 1, 2, 3]) test('tapping one thing wins, tier ' + tier, () => { for (let s = 1; s < 7; s++) { const {g, order} = play(s, tier, .3); assert.deepEqual(order, ORDER); assert.ok(g.clock > 60 && g.clock < 300, 'took ' + g.clock) } })
test('one slow button wins', () => { for (let s = 1; s < 5; s++) assert.deepEqual(play(s, 0, 4, 1).order, ORDER) })
test('doing nothing never ends the battle or loses anything', () => { const g = newBattle(3); for (let k = 0; k < 9000; k++) { step(g, 1 / 60); g.events.length = 0 } assert.equal(g.phase, 'swarm'); assert.ok(g.falls > 0 && g.hero.hp >= 0) })
test('going down keeps everything you earned', () => { const g = newBattle(1); g.hero.auto = 9; for (let k = 0; k < 500; k++) step(g, 1 / 60); const n = g.broke; assert.ok(n > 0); Object.assign(g.hero, {st: 'down', hp: 0, at: 0, auto: 0}); for (let k = 0; k < 150; k++) step(g, 1 / 60); assert.equal(g.hero.hp, 100); assert.ok(g.broke >= n) })
test('the wall of water is water you can swim in', () => { const g = newBattle(1); Object.assign(g.sea, {a: -1, front: WALL}); assert.equal(wetAt(g, {x: 0, y: 1, z: 0}), false); assert.equal(wetAt(g, {x: 95, y: 1, z: 0}), true) })
test('a building stops the camera', () => { const o = CITY[0]; assert.ok(clear({x: 0, y: 3, z: 0}, {x: o.x, y: 3, z: o.z}) < 1) })
