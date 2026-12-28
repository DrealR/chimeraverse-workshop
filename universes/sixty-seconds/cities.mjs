// The five cities, in order. Saving one opens the next, and each has one new danger. No drawing in here.
// waves: m = machines, bugs = a swarm, ace = pilots, sight = bullet sight first, boss = the boss flies in, then = a second group
import {V, say} from './rules.mjs'
export const CITIES = [
  {name: 'Goldwater', line: 'He is coming at sunset. Hold the sky.', waves: [{m: 4, then: {m: 3}}, {bugs: 10, then: {bugs: 12}}, {m: 2, ace: 1}, {m: 4, boss: 1, then: {m: 3}}, {ace: 1, sight: 1}, {m: 3, bugs: 8, then: {ace: 1, m: 2}}]},
  {name: 'Glassport', line: 'Red beams cut the streets. Get off the line!', style: {glass: .72, tall: .86}, beam: [7, 12], waves: [{m: 4, then: {m: 3}}, {m: 3, bugs: 8, then: {bugs: 10}}, {m: 2, ace: 1}, {m: 4, boss: 1, then: {m: 4}}, {ace: 2, sight: 1}, {m: 4, bugs: 8, then: {ace: 2}}]},
  {name: 'Lantern Row', line: 'The lights are out. Every hit brings some back.', style: {tall: 1.05, open: .26}, waves: [{m: 4, then: {m: 3}}, {bugs: 14, then: {bugs: 16}}, {m: 3, bugs: 10, then: {m: 3}}, {m: 4, boss: 1, then: {bugs: 16}}, {ace: 1, bugs: 14, sight: 1}, {m: 3, bugs: 16, then: {ace: 1, bugs: 16}}]},
  {name: 'Whitecap', line: 'His pilots hunt in pairs. Watch for Dodge!', style: {glass: .16, tall: .95}, waves: [{m: 4, then: {m: 3}}, {ace: 2}, {bugs: 10, then: {m: 4}}, {m: 3, boss: 1, then: {ace: 2}}, {ace: 2, sight: 1}, {m: 3, then: {ace: 3}}]},
  {name: 'Stormhold', line: 'The storm drains the shield. Do not slow down!', style: {glass: .45, tall: 1.1}, leak: .0012, beam: [9, 13], waves: [{m: 4, then: {m: 4}}, {ace: 1, bugs: 8, then: {bugs: 10}}, {m: 3, ace: 1, then: {m: 3}}, {m: 4, boss: 1, then: {m: 4}}, {ace: 2, sight: 1}, {m: 3, bugs: 10, then: {ace: 2, bugs: 10}}]}]
// what this city does to you, on top of the waves
export const danger5 = (g, dt) => { const s = g.sixty, c = s.long && s.wave > 5 ? {beam: [9, 12], ...CITIES[s.city]} : CITIES[s.city], w = s.own ||= {beam: c.beam?.[0]}, h = g.hero
  if (c.beam) w.beam ??= g.t + c.beam[0]
  if (!s.crew.length) { if (c.beam) w.beam = Math.max(w.beam, g.t + 3); return } // nothing happens while you catch your breath
  if (c.beam && g.t > w.beam && h.st !== 'dead') { w.beam = g.t + c.beam[1]; const a = g.rnd() * 6.283, x = h.p.x + h.v.x * .5, z = h.p.z + h.v.z * .5, f = [Math.sin(a) * 95, Math.cos(a) * 95]; g.lances.push({from: {p: V(x * .4, 330, z * .4), top: 1e3}, a: V(x - f[0], 0, z - f[1]), b: V(x + f[0], 0, z + f[1]), y: g.city.y0 + 14 + g.rnd() * 14, at: 0}); say(g, 'lance') }
  if (c.leak) s.power = Math.max(0, s.power - c.leak * dt) }
