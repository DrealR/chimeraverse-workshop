import test from 'node:test'
import assert from 'node:assert/strict'
import {step, setPlace, DEEP} from './rules.mjs'
import {newRaid, plan, today, owned, nextSword, SWORDS} from './raid.mjs'
const ORDER = ['raid', 'ship', 'sink', 'home', 'won']
const play = (day, tier, every, auto) => { const g = newRaid(day, tier), order = ['raid']; setPlace(g.place); let next = 1, last = 'raid', ship = 0; while (g.phase !== 'won' && g.t < 500) { const i = {}; if (g.t > next) { next = g.t + every; if (auto) g.hero.auto = 2.4; else i.light = 1 } step(g, 1 / 60, i); g.events.length = 0; if (g.phase !== last) { order.push(last = g.phase); if (last === 'ship') ship = g.clock } for (const s of g.ships) assert.ok([s.p.x, s.p.y, s.yaw, s.roll].every(Number.isFinite), 'ship broke'); assert.ok([g.hero.p.x, g.hero.p.y, g.fox.x].every(Number.isFinite), 'a number broke in ' + last); if (g.sky && !g.scene && g.phase !== 'won') assert.ok(g.hero.p.y > DEEP) } if (process.env.SHOW) console.log('day', day, 'place', g.place, 'kind', g.kind, 'tier', tier, 'every', every, 'ship at', ship.toFixed(0), 'end', g.clock.toFixed(0), 'falls', g.falls, 'broke', g.broke); setPlace(0); return order }
test('all sixteen attacks can be won by tapping one thing', () => { for (let d = 20000; d < 20016; d++) assert.deepEqual(play(d, 0, .3), ORDER, 'day ' + d) })
test('and later, when there are more of them', () => { for (let d = 20000; d < 20016; d++) assert.deepEqual(play(d, 3, .3), ORDER, 'day ' + d) })
test('one slow button wins every one', () => { for (let d = 20000; d < 20016; d++) assert.deepEqual(play(d, 0, 4, 1), ORDER, 'day ' + d) })
test('sixteen different days in a row, and never the same place twice running', () => { const L = Array.from({length: 16}, (_, i) => plan(20600 + i)); assert.equal(new Set(L.map(p => p.where + '/' + p.kind)).size, 16); for (let i = 1; i < 16; i++) assert.notEqual(L[i].where, L[i - 1].where) })
test('the day turns over at your own midnight', () => { const a = new Date(2026, 11, 26, 23, 59), b = new Date(2026, 11, 27, 0, 1); assert.equal(today(b) - today(a), 1); assert.equal(today(new Date(2026, 11, 26, 0, 1)), today(a)) })
test('swords only ever go up', () => { let was = 0; for (let n = 0; n < 40; n++) { assert.ok(owned(n) >= was); was = owned(n) } assert.equal(was, SWORDS.length); assert.equal(nextSword(0)[0], 'Gold'); assert.equal(nextSword(99), undefined) })
