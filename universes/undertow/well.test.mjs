import test from 'node:test'
import assert from 'node:assert/strict'
import {step, setPlace, V, spawn} from './rules.mjs'
import {newWell} from './well.mjs'
const ORDER = ['run', 'worm', 'head', 'take', 'try', 'plug', 'open', 'home', 'won']
const play = (seed, tier, every, auto, tools = 1) => { setPlace(2); const g = newWell(seed, tier), order = ['run'], when = []; let next = 1, last = 'run'; while (g.phase !== 'won' && g.t < 700) { const i = {}; if (g.t > next) { next = g.t + every; if (auto) g.hero.auto = 2.4; else i.light = 1; if (g.hero.water > 80) i.tide = 1; if (tools) i.drill = 1 } step(g, 1 / 60, i); g.events.length = 0; if (g.phase !== last) { order.push(last = g.phase); when.push(last + g.clock.toFixed(0)) } const b = g.boss; assert.ok([g.hero.p.x, g.hero.p.y, g.hero.v.y, b.head.y, b.dir.x, b.trail[60].x, g.fox.x].every(Number.isFinite), 'a number broke at ' + g.t + last) } if (process.env.SHOW) console.log(seed, tier, every, g.clock.toFixed(0), 'falls', g.falls, 'broke', g.broke, when.join(' ')); setPlace(0); return order }
for (const tier of [0, 2]) test('gate two opens by tapping one thing, tier ' + tier, () => { for (let s = 1; s < 7; s++) assert.deepEqual(play(s, tier, .3), ORDER) })
test('one slow button opens it', () => { for (let s = 1; s < 5; s++) assert.deepEqual(play(s, 0, 4, 1), ORDER) })
test('it can be done without ever pressing the drill', () => assert.deepEqual(play(2, 0, .3, 0, 0), ORDER))
test('the drill goes through a whole line', () => { setPlace(2); const g = newWell(1); g.phase = 'plug'; g.lock = 1e9; g.drill = 1; Object.assign(g.hero, {p: V(0, 0, 30), v: V(), jet: 0, ground: true, run: 0}); const L = [8, 13, 18].map(d => spawn(g, 'shark', V(0, 1, 30 - d), {wait: 9, far: d})); step(g, 1 / 60, {drill: 1, lz: -1, lx: 0}); for (let k = 0; k < 60; k++) step(g, 1 / 60, {lz: -1, lx: 0}); assert.ok(L.filter(q => !g.foes.includes(q)).length >= 2, g.foes.length + ' left'); assert.ok(g.hero.p.z < 12); setPlace(0) })
test('doing nothing loses nothing and never ends it', () => { setPlace(2); const g = newWell(4); g.hero.p = V(0, 0, 20); for (let k = 0; k < 5000; k++) step(g, 1 / 60, {}); assert.notEqual(g.phase, 'won'); setPlace(0) })
