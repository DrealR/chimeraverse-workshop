// The five cities, in order. Saving one opens the next, and each has one new danger. No drawing in here.
import {V, clamp, ace, say} from './rules.mjs'
import {flock} from './flock.mjs'
export const CITIES = [
  {name: 'Goldwater', line: 'He is coming at sunset. Hold the sky.'},
  {name: 'Glassport', line: 'Red beams cut the streets. Get off the line!', style: {glass: .72, tall: .86}, beam: [7, 6.5]},
  {name: 'Lantern Row', line: 'The lights are out. Every hit brings some back.', style: {tall: 1.05, open: .26}, swarms: [9, 16, 24, 36, 47], want: .8},
  {name: 'Whitecap', line: 'His pilots hunt in pairs. Watch for Dodge!', style: {glass: .16, tall: .95}, pilots: [6, 9.5]},
  {name: 'Stormhold', line: 'The storm drains the shield. Do not slow down!', style: {glass: .45, tall: 1.1}, leak: .0035, beam: [15, 11], want: 1.1}]
const side = (g, k) => { const h = g.hero, a = Math.atan2(h.aim.x, h.aim.z) + k; return V(clamp(h.p.x + Math.sin(a) * 120, -280, 280), clamp(h.p.y + 34, 60, 190), clamp(h.p.z + Math.cos(a) * 120, -280, 280)) }
// what this city does to you, on top of the minute every city shares
export const danger5 = (g, dt) => { const s = g.sixty, c = CITIES[s.city], w = s.own ||= {beam: c.beam?.[0], pilots: c.pilots?.[0], n: 0}, h = g.hero
  if (c.beam && g.t > w.beam && h.st !== 'dead') { w.beam = g.t + c.beam[1]; const a = g.rnd() * 6.283, x = h.p.x + h.v.x * .5, z = h.p.z + h.v.z * .5, f = [Math.sin(a) * 95, Math.cos(a) * 95]; g.lances.push({from: {p: V(x * .4, 330, z * .4), top: 1e3}, a: V(x - f[0], 0, z - f[1]), b: V(x + f[0], 0, z + f[1]), y: g.city.y0 + 14 + g.rnd() * 14, at: 0}); say(g, 'lance') }
  if (c.pilots && g.t > w.pilots) { w.pilots = g.t + c.pilots[1]; const was = g.foes.length; ace(g); ace(g); if (g.foes.length > was) say(g, 'beat', {k: 'aces'}) }
  if (c.swarms && w.n < c.swarms.length && g.t > c.swarms[w.n]) flock(g, side(g, w.n++ % 2 ? .6 : -.6), 12)
  if (c.leak && !s.up) s.power = Math.max(0, s.power - c.leak * dt) }
