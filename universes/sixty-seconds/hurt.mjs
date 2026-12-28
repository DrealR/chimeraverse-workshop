// What the fight does to the city. No drawing in here, and it never changes the fight: nothing in it can hit you or help you.
// You go down: a building near you is hit, its windows break, it smokes, and the blocks around it lose power.
// Odell's lamp goes out: the whole city loses power until he has it lit again. The shield fills: every light comes back, from his tower out.
import {CELL} from './rules.mjs'
export const MOST = 5, WIDE = 96, FAR = 460, SPEED = 210
export const makeHurt = () => ({list: [], cut: 0, r: 0, way: 0, heal: false, lost: 0, still: false})
// the highest block still standing in the middle of a tower, or null if it is gone
export const top = t => { for (let y = t.h - 1; y >= 0; y--) for (let n = 0, x = t.w >> 1, z = t.d >> 1; n < 5; n++) { const a = x + [0, 1, -1, 0, 0][n], b = z + [0, 0, 0, 1, -1][n]; if (t.c.get(a, y, b)) return {x: t.x + (a + .5) * CELL, y: t.y0 + (y + 1) * CELL, z: t.z + (b + .5) * CELL} } return null }
// from where you are, is it hidden behind Odell's tower?
const hidden = (t, eye) => { if (!eye) return false; const a = Math.atan2(t.cx - eye.x, t.cz - eye.z) - Math.atan2(-eye.x, -eye.z); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .1 }
// the standing building closest to p that is not already hurt
const pick = (H, g, p, min, eye, see) => { let best = null, bd = 1e9; for (const t of g.city.towers) { if (t.h < 6 || hidden(t, eye) || H.list.some(q => q.t === t || Math.hypot(q.x - t.cx, q.z - t.cz) < 70)) continue; const d = Math.hypot(t.cx - p.x, t.cz - p.z), up = top(t); if (d < min || d >= bd || !up || up.y < CELL * 5 || see && !see(up)) continue; bd = d; best = t } return best }
export const strike = (H, g, p, min = 0, eye = null, see = null) => { if (H.list.length >= MOST) return null; const t = see && pick(H, g, p, min, eye, see) || pick(H, g, p, min, eye); if (!t) return null; const q = {t, x: t.cx, z: t.cz, dark: 0, to: 1, broke: 1, smoke: 0, burn: 1, at: top(t)}; H.list.push(q); H.lost++; return q }
export const darken = H => { H.cut = 1; H.way = 1; H.r = 0; H.heal = false }
export const light = (H, all = false) => { H.way = 0; H.r = 0; H.heal = all; H.go = true }
export const stepHurt = (H, dt) => { if (H.cut || H.go) H.r = Math.min(FAR, H.r + SPEED * dt)
  if (H.heal) for (const q of H.list) if (H.r > Math.hypot(q.x, q.z)) { q.to = 0; q.burn = 0 }
  if (!H.way && H.r >= FAR) { H.cut = 0; H.go = H.heal = false }
  for (const q of H.list) { q.dark += Math.max(-dt * 1.2, Math.min(dt * 1.2, q.to - q.dark)); q.smoke += Math.max(-dt * .16, Math.min(dt * .7, q.burn - q.smoke)); if ((q.look = (q.look || 0) - dt) < 0) { q.look = .4; q.at = top(q.t); if (!q.at) q.burn = 0 } } }
