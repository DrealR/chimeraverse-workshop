// Odell runs the shield. He stands on the light tower in the middle of town, and all the power you win goes through his lamp.
// Some machines go after him instead of you. One hit pulls a machine off him, and then it is your fight again.
// He is never killed and he never ends the game: at worst his lamp goes out for a moment. No drawing in here.
import {V, add, sub, dist, unit, mul, clamp, say, spawn} from './rules.mjs'
export const DECK = 54, LAMP = V(0, 63, 0), TOWER = 9 // where he stands, his light, and how close you can fly to the tower
export const LINES = {
  hello: ['Odell here, on the light tower. You smash them, I run the shield.', 'I put the shield on a truck and drove all night. New city, same deal.', 'Not one light on in this whole row. Mine stays on.', 'My coffee froze. The shield did not.', 'Last city. I am not coming down until it is over.'],
  long: ['Me again. I brought a bigger coffee this time.'], learn: ['Take your time. Nothing can hurt you yet.'],
  half: ['Halfway! I can feel this tower humming.'], almost: ['Almost full. Do not stop now.'], full: ['That is full! Hold on to something!'],
  raid: ['They found me! Get them off my tower!', 'I have company up here!', 'They want my lamp! A little help?'],
  thanks: ['That was close. Here, some Surge for you.', 'You again! I like that. Take some Surge.', 'I never even put my wrench down. Take some Surge.'],
  dark: ['My lamp is out! I am fine. Give me a second.'], back: ['There. Light is back on.'],
  boss: ['That is a big one. Keep going, I need more power.'], down: ['Get up! I can still see you.'], home: ['You got it! Now I need power all over again.']}
const talk = (g, id, i) => { const k = g.sixty.keeper, L = LINES[id]; k.said[id] = (k.said[id] ?? -1) + 1; say(g, 'radio', {line: L[(i ?? k.said[id]) % L.length], who: id}) }
export const makeKeeper = () => ({p: V(0, DECK, 0), v: V(), hp: 100, out: 0, raid: null, saved: 0, lost: 0, said: {}, wait: 0})
export const radio = talk
// which waves they come for him, and how many. The first time it is only one
const raiders = s => { const i = s.wave; return s.long ? i % 5 === 1 || i % 5 === 3 ? Math.min(3, 1 + (i / 5 | 0)) : 0 : i === 1 ? 1 : i === 2 && s.city ? 2 : i === 5 ? s.city > 2 ? 3 : 2 : 0 }
export const planRaid = g => { const s = g.sixty, k = s.keeper; k.wait = raiders(s) ? 3.5 : 0; k.n = raiders(s) }
const send = g => { const s = g.sixty, k = s.keeper, a0 = g.rnd() * 6.283; k.raid = []; for (let i = 0; i < k.n; i++) { const a = a0 + i * 2.1, q = spawn(g, i % 2 ? 'claw' : 'dart', V(Math.sin(a) * 150, 172, Math.cos(a) * 150), {st: 'still', who: k, cool: 1 + i * .6, hp: 42, max: 42, turn: a, raider: true}); q.gain = 0; s.crew.push(q); k.raid.push(q) } say(g, 'raid', {n: k.n}); talk(g, 'raid') }
// nothing flies through the tower
const around = q => { const r = Math.hypot(q.p.x, q.p.z); if (q.p.y > DECK + 18 || r >= TOWER) return; const x = r > .01 ? q.p.x / r : 1, z = r > .01 ? q.p.z / r : 0; q.p.x = x * TOWER; q.p.z = z * TOWER }
export const aside = g => { around(g.hero); for (const m of g.mates) around(m); for (const q of g.foes) if (q.kind !== 'ship' && q.kind !== 'engine') around(q) }
export const keeperStep = (g, dt) => { const s = g.sixty, k = s.keeper, h = g.hero
  if (k.out > 0 && (k.out -= dt) <= 0) { k.hp = 100; talk(g, 'back'); say(g, 'relit') }
  if (k.wait > 0 && s.crew.length && !g.sight && (k.wait -= dt) <= 0) send(g)
  if (!k.raid) { if (!k.out) k.hp = Math.min(100, k.hp + dt * 12); return }
  for (const q of k.raid) if (q.who === k && (q.st !== 'still' || q.hp <= 0)) { q.who = h; q.raider = false; if (q.hp > 0) q.cool = Math.max(q.cool, 1); say(g, 'pulled', {p: q.p}) } // you hit it, so now it wants you
  k.raid = k.raid.filter(q => q.raider && q.hp > 0)
  if (!k.raid.length) { k.raid = null; k.saved++; h.surge = Math.min(100, h.surge + 35); h.hp = Math.min(100, h.hp + 35); g.score += 500; talk(g, 'thanks', k.saved - 1); say(g, 'thanks'); return }
  for (const q of k.raid) { const r = Math.hypot(q.p.x, q.p.z), in_ = r < 60; q.turn += dt * .8; const at = V(Math.sin(q.turn) * 27, in_ ? LAMP.y + 5 + Math.sin(q.turn * 2) * 5 : 172, Math.cos(q.turn) * 27), d = sub(at, q.p), l = Math.hypot(d.x, d.y, d.z) || 1, want = mul(d, clamp(l * 2, 0, 74) / l), e = 1 - Math.exp(-dt * 4); q.v = add(q.v, sub(want, q.v), e)
    q.near = r < 42 && q.p.y < LAMP.y + 26; if (!q.near || g.sight || q.cool > 0) continue; q.cool = 1.5; k.hp -= 5.5 - s.help * .8; say(g, 'pelt', {a: V(q.p.x, q.p.y, q.p.z), b: add(LAMP, V(0, -3, 0)), first: k.hp > 94}) }
  if (k.hp > 0) return
  // the lamp goes out. They are done with him and come for you, and the shield leaks a little
  k.hp = 0; k.out = 7; k.lost++; for (const q of k.raid) { q.raider = false; q.who = h; q.st = 'hunt'; q.at = 0; q.cool = 1.2 } k.raid = null; if (!s.long) s.power = Math.max(0, s.power - .08); talk(g, 'dark'); say(g, 'dark') }
