// City gifts: beat a wave and the city you are holding sends you a power. You pick one of three, and they add up.
// Taking the same one again makes it stronger. The whole fight stands still while you choose. No drawing in here.
import {V, add, sub, dist, unit, mul, hurt, say} from './rules.mjs'
export const TOP = 2
// name, what it does, what a second one adds
export const GIFTS = {
  orbit: ['City lights', 'Two lights circle you. They burn machines and stop shots.', 'Two more lights circle you.'],
  chain: ['Chain lightning', 'Your third hit jumps to machines nearby.', 'It jumps to twice as many.'],
  comet: ['Comets', 'Machines you knock away blow up the ones around them.', 'The blasts get bigger.'],
  counter: ['Shock dodge', 'A perfect dodge blasts everything close to you.', 'The blast is wider and hits harder.'],
  mender: ['Patch up', 'Every machine you break fixes your armor.', 'It fixes twice as much.'],
  surge: ['Steady Surge', 'Your Surge bar fills up by itself.', 'It fills twice as fast.'],
  fox: ['Fast fox', 'ICUFox comes back twice as fast.', 'ICUFox comes back three times as fast.'],
  heart: ['One more life', 'You get up one more time.', 'You get up one more time.']}
export const has = (g, id) => g.sixty.gifts?.[id] || 0
// three you can still use. The first time, two of them are ones you can see at once
export const offer = g => { const s = g.sixty, left = Object.keys(GIFTS).filter(id => has(g, id) < TOP), o = []; if (!Object.keys(s.gifts).length) o.push('orbit', 'chain'); while (o.length < Math.min(3, left.length)) { const id = left[g.rnd() * left.length | 0]; if (!o.includes(id)) o.push(id) }
  if (!o.length) return; s.offer = {ids: o, t: 0, pick: null}; g.still = wait; say(g, 'offer', {ids: o}) }
// nothing moves until you pick. There is no hurry
const wait = (g, dt) => { const s = g.sixty, o = s.offer; o.t += dt; const id = o.ids[o.pick]; if (!id) return; s.gifts[id] = has(g, id) + 1; if (id === 'heart') s.lives++; s.offer = g.still = null; say(g, 'gift', {gift: id, level: s.gifts[id]}) }
const can = q => q.hp > 0 && !q.shut && !q.doomed && q.kind !== 'ship'
const boom = (g, p, r, dmg, not) => { for (const q of [...g.foes]) if (q !== not && can(q) && dist(q.p, p) < r + q.r) { const d = unit(sub(q.p, p)); hurt(g, q, q.bug ? 99 : dmg, mul(V(d.x, d.y + .25, d.z), 100)) } }
export const giftStep = (g, dt) => { const s = g.sixty, h = g.hero, w = s.power6 ||= {a: 0, orbs: [], burnt: new Map, flying: [], kills: 0}, n = id => has(g, id); let k
  if (h.st === 'dead') { w.orbs = []; return }
  // lights that circle you
  w.a += dt * 2.7; w.orbs = Array.from({length: n('orbit') * 2}, (_, i) => { const a = w.a + i / (n('orbit') * 2) * 6.283; return add(h.p, V(Math.sin(a) * 13, 2 + Math.sin(a * 2) * 2.5, Math.cos(a) * 13)) })
  for (const p of w.orbs) { for (const q of g.foes) if (can(q) && dist(q.p, p) < q.r + 5 && !(w.burnt.get(q.id) > g.t)) { w.burnt.set(q.id, g.t + .55); say(g, 'burn', {p: q.p}); hurt(g, q, q.bug ? 99 : 10, null) } g.bolts = g.bolts.filter(b => { if (!b.by.kind || dist(b.p, p) > 6) return true; say(g, 'burn', {p: b.p}); return false }) }
  // the third hit jumps
  const hit = h.st === 'strike' && h.done && h.to; if (k = n('chain')) if (hit && !w.hit && ['a3', 'counter', 'l4'].includes(h.move)) { let from = h.to, m = k * 2; for (const q of g.foes.filter(q => q !== h.to && can(q) && dist(q.p, h.to.p) < 70).sort((a, b) => dist(a.p, h.to.p) - dist(b.p, h.to.p))) { if (m-- <= 0) break; say(g, 'jump', {a: from.p, b: q.p}); from = {p: V(q.p.x, q.p.y, q.p.z)}; hurt(g, q, q.bug ? 99 : 22, null) } } w.hit = !!hit
  // what you knock away blows up where it breaks
  if (k = n('comet')) for (const q of w.flying) if (q.hp <= 0) { say(g, 'comet', {p: q.p, k}); boom(g, q.p, 22 + k * 14, 14 + k * 12, q) } w.flying = g.foes.filter(q => q.doomed && q.hp > 0)
  // a perfect dodge answers by itself
  if (k = n('counter')) if (h.edge > 1.4 && !w.edge) { say(g, 'shockwave', {p: h.p, k}); boom(g, h.p, 34 + k * 14, 14 + k * 10, h.mark) } w.edge = h.edge > 1.4
  const kills = g.kills - (g.bugs || 0); if (kills > w.kills) h.hp = Math.min(100, h.hp + (kills - w.kills) * 8 * n('mender')); w.kills = kills
  if (!h.dry && h.surge < 100) h.surge = Math.min(100, h.surge + dt * 5 * n('surge'))
  h.calls = Math.max(0, h.calls - dt * n('fox')) }
// ---------- endless ----------
// Four waves charge the shield, and the fifth is a boss. Then around again, with more machines and more pilots each time.
// It starts with this city's own boss, then goes through the others in order
export const isBoss = i => i % 5 === 4, bossAt = (city, i) => (city + (i / 5 | 0)) % 5
export const longWave = i => { const k = i / 5 | 0, m = Math.min(6, 4 + (k >> 1)), b = Math.min(18, 8 + k * 2), a = Math.min(3, 1 + (k >> 1)); return [{m, then: {m: Math.min(6, 3 + k)}}, {bugs: b, then: {m: Math.min(4, 1 + k), bugs: b}}, {m: 2 + Math.min(2, k), ace: a, sight: k % 2}, {m, bugs: b, then: {m: Math.min(5, 2 + k)}}, {five: 1}][i % 5] }
