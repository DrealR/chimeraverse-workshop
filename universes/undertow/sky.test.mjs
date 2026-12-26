import test from 'node:test'
import assert from 'node:assert/strict'
import {step, setPlace, V, spawn, newBattle, DEEP} from './rules.mjs'
import {newSky} from './sky.mjs'
const ORDER = ['run', 'wings', 'heart', 'take', 'try', 'ring', 'open', 'home', 'won']
const play = (seed, tier, every, auto, tools = 1) => { setPlace(3); const g = newSky(seed, tier), order = ['run'], when = []; let next = 1, last = 'run'; while (g.phase !== 'won' && g.t < 700) { const i = {}; if (g.t > next) { next = g.t + every; if (auto) g.hero.auto = 2.4; else i.light = 1; if (g.hero.water > 80) i.tide = 1; if (tools) i.storm = 1 } step(g, 1 / 60, i); g.events.length = 0; if (g.phase !== last) { order.push(last = g.phase); when.push(last + g.clock.toFixed(0)) } const b = g.boss; assert.ok([g.hero.p.x, g.hero.p.y, g.hero.v.y, b.p.y, b.roll, b.yaw, g.fox.x].every(Number.isFinite), 'a number broke at ' + g.t + last); if (g.out && !g.scene && g.phase !== 'won') assert.ok(g.hero.p.y > DEEP, 'fell in the sea during ' + last) } if (process.env.SHOW) console.log(seed, tier, every, g.clock.toFixed(0), 'falls', g.falls, 'broke', g.broke, when.join(' ')); setPlace(0); return order }
for (const tier of [0, 2]) test('gate three opens by tapping one thing, tier ' + tier, () => { for (let s = 1; s < 7; s++) assert.deepEqual(play(s, tier, .3), ORDER) })
test('one slow button opens it', () => { for (let s = 1; s < 5; s++) assert.deepEqual(play(s, 0, 4, 1), ORDER) })
test('it can be done without ever pressing lightning', () => assert.deepEqual(play(2, 0, .3, 0, 0), ORDER))
test('lightning jumps through a whole pack, anywhere', () => { const g = newBattle(1); g.wave = 9; g.storm = 1; g.hero.p = V(0, 20, 30); g.hero.run = 0; for (let i = 0; i < 7; i++) spawn(g, 'shark', V(i * 6 - 18, 20, 10), {wait: 9}); step(g, 1 / 60, {storm: 1}); for (let k = 0; k < 90; k++) step(g, 1 / 60, {}); assert.ok(g.foes.length === 0, g.foes.length + ' left') })
test('doing nothing loses nothing and never ends it', () => { setPlace(3); const g = newSky(4); g.storm = 1; for (let k = 0; k < 6000; k++) step(g, 1 / 60, {}); assert.notEqual(g.phase, 'won'); assert.equal(g.storm, 1); setPlace(0) })
