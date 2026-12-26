// For anybody who plays with one button: this moves you, dashes for you and does the small strikes. You choose the big moves.
import {targets, sub, len, flat, unit, MOVES} from './rules.mjs'
import {marks} from './ideas.mjs'
export const makeHelper = () => { let press = 0, n = 0; return (g, dt) => {
  const h = g.hero, t = g.titan, i = {x: 0, z: 0, lx: -Math.sin(h.yaw), lz: -Math.cos(h.yaw)}; press -= dt; n++; if (g.scene || g.phase !== 'fight') return i
  const all = targets(g).map(o => ({...o, d: len(sub(o.p, h.p))})).sort((a, b) => a.d - b.d); let o = all[0]; const giant = g.leeches.find(q => q.kind === 'giant')
  if (g.plan.flag) o = all.find(o => o.kind === 'hauler' && Math.abs(o.p.x) < 55) || o
  if (giant && giant.act !== 'tipped') { const m = marks(g).sort((a, b) => flat(sub(a.p, giant.p)) - flat(sub(b.p, giant.p)))[0]; o = giant.act === 'sip' && m ? {...m, d: len(sub(m.p, h.p))} : all.find(o => o.kind !== 'giant') || o } else if (giant) o = all.find(o => o.kind === 'giant') || o
  if (!giant) { const m = marks(g).find(m => len(sub(m.p, h.p)) < 16 && g.leeches.filter(q => flat(sub(q.p, m.p)) < 6).length > 1); if (m) o = {...m, d: len(sub(m.p, h.p))} } // two of them near a vent or a crystal: use it
  if (g.well && o && o.kind !== 'giant' && len(o.p) > 30) o = all.sort((a, b) => flat(a.p) - flat(b.p))[0]
  if (o) { const d = unit(sub(o.p, h.p)), f = Math.hypot(d.x, d.z) || 1; i.lx = d.x; i.lz = d.z; if (o.d > 4) { i.x = d.x / f; i.z = d.z / f; i.run = true } if (g.sky) { i.up = d.y > .35; i.down = d.y < -.35 } if (o.d < 11 && press <= 0) { press = .3; const A = o.q?.kind === 'ace' && ['circle', 'guard'].includes(o.q.act); A ? (i.heavy = 1) : (i.light = 1) } else if (o.d > 16 && press <= 0 && h.lineWait <= 0 && o.kind !== 'vent' && o.kind !== 'shard') { press = .5; i.line = 1 } }
  // out of the way, most of the time
  const near = flat(sub(h.p, t.p)), late = !t.gone && {stomp: [.95, 1.1], sweep: [.9, 1.3], burst: [.95, 1.08]}[t.act]; if (late && t.at > late[0] && t.at < late[1] && near < 21 && !h.wait && h.st !== 'cling') { i.dodge = 1; i.x = (h.p.x - t.p.x) / 9; i.z = (h.p.z - t.p.z) / 9 }
  if (h.ground && g.rings.some(q => q.dmg && !q.hit && flat(sub(h.p, q.p)) - q.r < 4 && flat(sub(h.p, q.p)) > q.r)) i.jump = 1
  if (!h.wait && g.leeches.some(q => q.act === 'dive' && !q.bit && len(sub(q.p, h.p)) < 5)) i.dodge = 1
  const A = g.leeches.find(q => q.kind === 'ace'); if (A && !h.wait) { const e = A.h, M = MOVES[e.move]; if (A.act === 'combo' && A.n > 0 && M && e.at > M.hit[0] - .05 && e.at < M.hit[0] && len(sub(A.p, h.p)) < 6 || A.act === 'leap' && (g.sky ? A.at > .7 && len(sub(A.p, h.p)) < 9 : A.at > .95 && A.p.y < 5)) i.dodge = 1 }
  return i } }
