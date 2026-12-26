import test from 'node:test'
import assert from 'node:assert/strict'
import {step, targets, setPlace, newBattle, V, spawn} from './rules.mjs'
import {newGate} from './gate.mjs'
const play = (seed, tier, every, auto, whirl = 1) => { setPlace(1); const g = newGate(seed, tier), order = ['run']; let next = 1, last = 'run'; while (g.phase !== 'won' && g.t < 600) { const i = {}; if (g.t > next) { next = g.t + every; if (auto) g.hero.auto = 2.4; else i.light = 1; if (g.hero.water > 80) i.tide = 1; if (whirl) i.whirl = 1 } step(g, 1 / 60, i); g.events.length = 0; if (g.phase !== last) order.push(last = g.phase); assert.ok([g.hero.p.x, g.hero.p.y, g.hero.v.y, g.boss.p.y, g.fox.x].every(Number.isFinite), 'a number broke at ' + g.t + last) } if (process.env.SHOW) console.log(seed, tier, g.clock.toFixed(0), 'falls', g.falls, 'broke', g.broke, order.join(' ')); return {g, order} }
const ORDER = ['run', 'gyre', 'eye', 'take', 'try', 'valve', 'open', 'home', 'won']
for (const tier of [0, 2]) test('the gate can be opened by tapping one thing, tier ' + tier, () => { for (let s = 1; s < 7; s++) assert.deepEqual(play(s, tier, .3).order, ORDER) })
test('one slow button opens it', () => { for (let s = 1; s < 5; s++) assert.deepEqual(play(s, 0, 4, 1).order, ORDER) })
test('it can be done without ever using the whirlpool', () => assert.deepEqual(play(2, 0, .3, 0, 0).order, ORDER))
test('one whirlpool gathers a pack and breaks it', () => { setPlace(1); const g = newGate(1); g.phase = 'valve'; g.whirl = 1; g.hero.p = V(0, 20, 10); for (let i = 0; i < 12; i++) spawn(g, 'shark', V(Math.sin(i) * 14, 20 + i % 5, Math.cos(i) * 14 - 8), {wait: 9}); step(g, 1 / 60, {whirl: 1}); for (let k = 0; k < 200; k++) step(g, 1 / 60, {}); assert.ok(g.foes.length <= 2, g.foes.length + ' left'); setPlace(0) })
test('nothing earned is lost if you do nothing', () => { setPlace(1); const g = newGate(4); g.whirl = 1; for (let k = 0; k < 4000; k++) step(g, 1 / 60, {}); assert.equal(g.whirl, 1); setPlace(0) })
