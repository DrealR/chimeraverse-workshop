import test from 'node:test'
import assert from 'node:assert/strict'
import {newShow, fly, point, spin} from './show.mjs'
import {DEEP} from './rules.mjs'
const none = {x: 0, y: 0}
test('left alone it never stops moving, does every trick and stays in view', () => { const s = newShow(), seen = new Set; let still = 0, last = null; for (let k = 0; k < 90 * 60; k++) { fly(s, 1 / 60, none); seen.add(s.name); const J = s.jet; assert.ok([J.p.x, J.p.y, J.roll, J.pitch, s.cam.p.x].every(Number.isFinite)); assert.ok(s.cam.p.y > DEEP + 2); if (last) { const m = Math.hypot(J.p.x - last.x, J.p.y - last.y, J.p.z - last.z); assert.ok(m > .2 && m < 2, 'jump ' + m) } last = {...J.p}; const seenAt = s.view } assert.deepEqual([...seen].sort(), ['dive', 'loop', 'rest', 'roll', 'skim', 'sweep', 'weave']) })
test('it goes where you point, then takes over again', () => { const s = newShow(); for (let k = 0; k < 90; k++) { point(s, 1, 1); fly(s, 1 / 60, none) } assert.ok(s.at.x > 5 && s.at.y > 3.5 && s.mine > .95); for (let k = 0; k < 600; k++) fly(s, 1 / 60, none); assert.ok(s.mine < .02 && Math.abs(s.at.x) < .1) })
test('keys steer it both ways and it never goes under while you fly', () => { const s = newShow(); for (let k = 0; k < 120; k++) fly(s, 1 / 60, {x: -1, y: -1}); assert.ok(s.at.x < -5); assert.ok(s.jet.p.y > DEEP + .5) })
test('a tap is one full roll', () => { const s = newShow(); assert.ok(spin(s)); assert.ok(!spin(s)); for (let k = 0; k < 60; k++) fly(s, 1 / 60, none); assert.equal(s.spin, 0) })
test('softer has no rolls, loops or dives', () => { const s = newShow(); for (let k = 0; k < 3600; k++) { fly(s, 1 / 60, none, 6, true); assert.ok(Math.abs(s.jet.roll) < 1.3 && s.jet.p.y > DEEP) } })
