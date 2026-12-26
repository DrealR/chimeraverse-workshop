// the fight itself: machines hurt you, a dash on time pays, and holding Strike keeps swinging
import test from 'node:test'
import assert from 'node:assert/strict'
import {newBattle, step, spawn, threat, V} from './rules.mjs'
const ready = seed => { const g = newBattle(seed); g.phase = 'swarm'; g.wave = 9; Object.assign(g.hero, {p: V(0, 24, 0), v: V(), safe: 0, jet: 0}); return g }
const arena = (seed, player) => { const g = ready(seed); let hurt = 0, perfect = 0, lit = 0; for (let k = 0; k < 60 * 40; k++) { while (g.foes.length < 5) { const a = g.rnd() * 6.283; spawn(g, 'shark', V(Math.sin(a) * 20, 24, Math.cos(a) * 20)) } lit = threat(g) ? lit + 1 : 0; step(g, 1 / 60, {lx: 0, lz: -1, ...player(g, lit)}); for (const e of g.events.splice(0)) { if (e.kind === 'pain') hurt++; if (e.kind === 'flow') perfect++ } } return {g, hurt, perfect} }
const sum = (f, k) => [1, 2, 3, 4].reduce((a, s) => a + arena(s, f)[k], 0), mash = () => ({hold: 1}), dash = (g, lit) => ({hold: lit < 1, dodge: lit === 14})
test('only holding Strike gets you hurt', () => assert.ok(sum(mash, 'hurt') >= 8, 'hurt ' + sum(mash, 'hurt')))
test('dashing when it lights up gets you hurt much less', () => { const a = sum(mash, 'hurt'), b = sum(dash, 'hurt'); assert.ok(b < a * .7, `${b} against ${a}`) })
test('holding Strike breaks machines', () => assert.ok(sum(mash, 'g') && arena(1, mash).g.broke > 8))
test('a dash while the button is lit is always perfect, and the strike after it hits hard', () => { const g = ready(2), q = spawn(g, 'shark', V(0, 25, -9)); q.gun = 0; q.act = 'coil'; q.at = .6; assert.ok(threat(g)); step(g, 1 / 60, {dodge: 1, lx: 0, lz: -1}); assert.ok(g.events.some(e => e.kind === 'flow')); let hit = 0; for (let k = 0; k < 90; k++) { step(g, 1 / 60, {light: k === 20, lx: 0, lz: -1}); hit += g.events.splice(0).some(e => e.kind === 'counter') } assert.equal(hit, 1); assert.equal(g.foes.length, 0) })
test('the easier fight for one button and Softer hurts less', () => { const f = easy => { const g = ready(1); g.easy = easy; const q = spawn(g, 'shark', V(0, 25.2, -1)); q.gun = 0; q.act = 'dart'; step(g, 1 / 60, {}); return g.hero.hp }; assert.ok(f(true) > f(false)) })
