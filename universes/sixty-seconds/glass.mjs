// Something behind the glass. Everything goes quiet in front of a tower, then it comes through the window at you.
// No drawing in here. The fight and the clock stand still, it cannot hurt you, and it can be turned off on the main page.
import {V, clamp, say} from './rules.mjs'
export const SET = V(0, 74, 356), IMPACT = {x: 2.2, y: 1.4}, OUT = 1.15, WAIT = 2.8 // SET is the middle of the window. Out of the window is +z
export const WHEN = [24, 46, 15, 30] // seconds into the minute. It moves every game, so you never know
export const startGlass = (g, seed = 1) => { const h = g.hero; g.glass = {st: 'hush', at: 0, t: 0, long: 2.9 + (seed * 37 % 10) / 10, tau: 0, rate: 0, out: 0, from: {p: h.p, yaw: h.yaw}, eyes: 0, ticks: 0, shown: false}; g.bolts = []; g.lances = []; h.to = null; h.want = 0; h.edge = 0; h.mark = null; h.pin = null; h.foot = false; g.still = glass; say(g, 'hush') }
export const endGlass = g => { const s = g.glass; if (!s) return; const h = g.hero; g.still = g.glass = null; h.p = s.from.p; h.yaw = s.from.yaw; h.v = V(); h.st = 'move'; h.at = 0; h.safe = Math.max(h.safe, 1.5) }
const smooth = u => (u = clamp(u)) * u * (3 - 2 * u)
const glass = (g, dt, I) => { const s = g.glass, h = g.hero; s.t += dt; s.at += dt; h.at += dt; h.safe = .5; h.jet = 0; h.lean = 0; h.fly = true; h.v = V(); h.hurt = 0; s.tau += dt * s.rate
  if (s.st !== 'out') { h.st = 'move'; h.p = V(SET.x - 5.6, SET.y - 4.4 + Math.sin(s.t * 1.7) * .25, SET.z + 10.5); h.yaw = Math.PI - .2 }
  if (s.st === 'hush') { const k = s.at / s.long; s.eyes = k > .4 && k < .56 ? smooth((k - .4) / .05) * (1 - smooth((k - .52) / .03)) : k > .95 ? 1 : 0; if (s.ticks < 1 && k > .3 || s.ticks < 2 && k > .62 || s.ticks < 3 && k > .76) { s.ticks++; say(g, 'tick2', {n: s.ticks}) }
    if (s.at >= s.long) { s.st = 'burst'; s.at = 0; s.rate = 1; s.eyes = 1; say(g, 'burst2', {p: V(SET.x + IMPACT.x, SET.y + IMPACT.y, SET.z)}) } }
  // the first instant is full speed. Then time catches, with the glass hanging in front of you, until you hit it
  else if (s.st === 'burst') { s.rate = s.at < .15 ? 1 : .055; h.st = s.at < .5 ? 'hurt' : 'move'; const auto = s.at > WAIT; if (s.at > .4 && (I.strike || I.dodge || I.surge) || auto) { s.st = 'out'; s.at = 0; s.rate = 1; s.own = !auto; g.score += auto ? 250 : 1000; g.aces++; h.surge = Math.min(100, h.surge + 30); h.st = 'strike'; h.move = 'l3'; h.at = 0; say(g, 'smash2', {own: !auto}) } }
  else if (s.st === 'out') { const u = smooth(s.at / .16); h.p = V(SET.x - 5.6 + u * 4.6, SET.y - 4.4 + u * 3.4, SET.z + 10.5 + u * 1.5); h.yaw = Math.PI - .2 + u * .5; if (s.at > .6) h.st = 'move'; if (!s.shown && s.at > .34) { s.shown = true; say(g, 'gone2', {p: V(SET.x + 2, SET.y + 1, SET.z - 5)}) } if (s.at >= OUT) { endGlass(g); say(g, 'back2') } } }
