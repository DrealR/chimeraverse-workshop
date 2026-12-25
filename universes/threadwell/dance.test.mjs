import test from 'node:test'
import assert from 'node:assert/strict'
import {pose, DANCES} from './dance.mjs'
const v = () => ({x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z }, lerp(o, k) { for (const n of 'xyz') this[n] += (o[n] - this[n]) * k }})
const at = (m, b) => { const G = {hy: .97, px: 0, pz: 0, pit: 0, rol: 0, yaw: 0, cp: 0, cy: 0, cr: 0, hp: 0, hyaw: 0, tip: 0, two: 0, le: 0, re: 0}, D = {hand: v(), bl: v(), lh: v(), lf: v(), rf: v()}, w = pose({b, m}, G, D); return {G, D, w} }
const turn = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
DANCES.forEach((name, m) => test(`${name} loops cleanly and stays a real body`, () => {
  let was
  for (let i = 0; i <= 800; i++) { const {G, D, w} = at(m, i / 100); for (const n of [...Object.values(G), ...Object.values(w), D.hand.y, D.lh.y, D.lf.y, D.rf.y]) assert.ok(Number.isFinite(n)); assert.ok(D.lf.y > .05 && D.rf.y > .05, 'feet at ' + i); assert.ok(G.hy > .6 && G.hy < 1.02, 'hips ' + G.hy); if (was) { assert.ok(turn(w.flip - was.flip) < .2 && turn(w.spin - was.spin) < .2, 'jumps at beat ' + i / 100); assert.ok(Math.abs(w.slide - was.slide) < .1) } was = w }
  const a = at(m, 0).w, z = at(m, 7.9999).w; assert.ok(turn(a.flip - z.flip) < .01 && turn(a.spin - z.spin) < .01); assert.ok(Math.abs(a.slide - z.slide) < .01 && Math.abs(a.up - z.up) < .01)
}))
