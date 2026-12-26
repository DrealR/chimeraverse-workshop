import test from 'node:test'
import assert from 'node:assert/strict'
import {newBattle, run, hit, where, result, ROUNDS, COUNT, TURN} from './battle.mjs'
const play = (seed, act, dt = 1 / 60) => { const d = newBattle(seed); let n = 0; while (!d.over) { run(d, dt); act(d); assert.ok(++n < 1e5) } return d }
const due = (k, q) => COUNT + k * TURN * 2 + TURN + q.b
const each = f => d => d.lines.forEach((l, k) => l.forEach(q => !q.got && f(d, q, due(k, q))))
test('every line is fair to play', () => { for (let s = 0; s < 300; s++) newBattle(s).lines.forEach((l, k) => { assert.equal(l.length, ROUNDS[k].n); l.forEach((q, i) => { assert.ok(q.b >= 0 && q.b <= 6.5 && q.lane >= 0 && q.lane < 4); if (i) assert.ok(q.b - l[i - 1].b >= .5); if (i > 1) assert.ok(!(q.lane === l[i - 1].lane && q.lane === l[i - 2].lane)) }) }) })
test('on the beat wins with an S', () => { const d = play(3, each((d, q, t) => d.b >= t && hit(d, q.lane))), r = result(d); assert.deepEqual([r.won, r.rank, d.miss, r.hits], [true, 'S', 0, r.all]) })
test('a little late still wins', () => { const d = play(3, each((d, q, t) => d.b >= t + .22 && hit(d, q.lane))); assert.ok(result(d).won); assert.equal(d.miss, 0); assert.equal(d.sharp, 0) })
test('doing nothing loses', () => { const d = play(3, () => {}), r = result(d); assert.deepEqual([r.won, r.rank, r.hits, d.miss], [false, 'C', 0, r.all]) })
test('mashing every pad loses', () => { let i = 0; assert.ok(!result(play(3, d => hit(d, i++ % 4))).won) })
test('a press during his turn does nothing', () => { const d = newBattle(3); while (d.b < COUNT + 3) run(d, 1 / 60); hit(d, 0); assert.equal(d.miss + d.good + d.sharp, 0); assert.equal(where(d).turn, 'him') })
test('slow frames give the same result', () => { const d = play(3, each((d, q, t) => d.b >= t && hit(d, q.lane)), .05); assert.equal(d.miss, 0) })
