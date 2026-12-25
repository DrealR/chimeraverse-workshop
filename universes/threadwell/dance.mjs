// The robot's dance moves. Each one lasts eight beats and ends where it began, so any move can follow any other.
// pose(d, G, D) fills the same body targets the fight uses, and returns how the whole body turns over.
import {clamp, mix, smooth} from './rules.mjs'
export const BPM = 104, DANCES = ['Toprock', 'Wave', 'Robot', 'Moonwalk', 'Headspin', 'Freeze']
const {sin, cos, PI, floor, abs} = Math, TAU = PI * 2
const dip = b => .5 + .5 * cos(TAU * b) // lowest right on the beat
const ROBOT = [ // right hand, left hand, chest turn, head turn, lean
  [[-.66, 1.95, .12], [.6, 1.2, .2], .5, -.5, .1], [[-.6, 1.2, .2], [.66, 1.95, .12], .5, .6, -.1],
  [[-.6, 1.2, .2], [.66, 1.95, .12], -.55, .6, -.1], [[-.3, 1.36, .56], [.3, 1.36, .56], 0, 0, 0],
  [[-.3, 1.9, .42], [.3, 1.05, .48], 0, -.6, .12], [[-.3, 1.05, .48], [.3, 1.9, .42], 0, .6, -.12],
  [[-.74, 1.58, .02], [.74, 1.58, .02], .3, -.3, .16], [[-.62, 1.02, .1], [.62, 1.02, .1], -.3, .3, -.16]]
const MOVES = [
  (b, G, D) => { // Toprock: cross step, arms open and close
    const out = .5 - .5 * cos(PI * b), sg = floor(b / 2) % 2 ? 1 : -1, lift = abs(sin(PI * b)) * .16, go = sg < 0 ? D.rf : D.lf, stay = sg < 0 ? D.lf : D.rf
    go.set(mix(sg * .2, -sg * .17, out), .1 + lift, mix(-.05, .44, out)); stay.set(-sg * .2, .1, -.1); G[sg < 0 ? 'le' : 're'] = out * .6
    G.hy = .93 - .08 * dip(b); G.yaw = -sg * .4 * out; G.cy = -sg * .35 * out; G.cr = sg * .12 * out; G.pit = .12; G.cp = mix(.2, -.12, out); G.hyaw = sg * .3 * out; G.hp = .12 * dip(b)
    D.hand.set(mix(.12, -.72, out), mix(1.32, 1.5, out), mix(.42, .16, out)); D.lh.set(mix(-.12, .72, out), mix(1.42, 1.5, out), mix(.46, .16, out)) },
  (b, G, D) => { // Wave: it runs in one hand, through the chest and out of the other
    const f = b * PI * .5, w = k => sin(f - k); D.hand.set(-.72, 1.52 + .3 * w(0), .16); D.lh.set(.72, 1.52 + .3 * w(3.2), .16)
    G.cr = .24 * w(1.5); G.rol = .05 * w(1.5); G.px = .07 * w(1.9); G.cp = .02 + .13 * w(2.2); G.hy = .92 - .05 * dip(b); G.yaw = 0; G.cy = 0; G.hyaw = .55 * -w(.4); G.hp = .08 * w(2.4)
    D.lf.set(.25, .1, .06); D.rf.set(-.25, .1, .06); G.le = .35 * clamp(-w(1.5)); G.re = .35 * clamp(w(1.5)) },
  (b, G, D) => { // Robot: snap to a shape, hold it dead still
    const [r, l, cy, hy, rol] = ROBOT[floor(b) % 8]; D.hand.set(...r); D.lh.set(...l); const jolt = Math.exp(-(b % 1) * 14)
    G.cy = cy; G.yaw = cy * .25; G.hyaw = hy; G.cr = rol; G.cp = 0; G.pit = 0; G.hp = 0; G.hy = .95 - .05 * jolt; D.lf.set(.2, .1, .04); D.rf.set(-.2, .1, .04) },
  (b, G, D) => { // Moonwalk: slide back four beats, turn, slide home
    const p = b % 1, sg = floor(b) % 2 ? 1 : -1, u = smooth(.08, .92, p), flat = sg > 0 ? D.lf : D.rf, toe = sg > 0 ? D.rf : D.lf; flat.set(sg * .13, .1, mix(.3, -.3, u)); toe.set(-sg * .13, .17, mix(-.3, .3, u)); G[sg > 0 ? 're' : 'le'] = .75 * sin(PI * clamp(p * 1.15)); G.hy = .9 - .02 * dip(b); G.pit = .2; G.cp = .08; G.hp = -.1 + .14 * dip(b); G.yaw = 0; G.cy = sg * .16 * sin(PI * p); G.hyaw = 0
    D.hand.set(-.4, 1.02, .12 - sg * .24 * cos(PI * p)); D.lh.set(.4, 1.02, .12 + sg * .24 * cos(PI * p))
    const h = floor(b / 4), k = b % 4, far = 1.9 * smooth(0, 3.6, k); return {spin: PI * (h + smooth(3.3, 4, k)), slide: h ? far - 1.9 : -far} },
  (b, G, D) => { // Headspin
    const down = smooth(.7, 1.8, b), back = smooth(6.4, 7.5, b), over = down * (1 - back), wide = smooth(1.8, 2.6, b) * (1 - smooth(4, 4.8, b)), tuck = smooth(4, 4.8, b) * (1 - smooth(6, 6.5, b))
    G.hy = .92 - .22 * smooth(0, .7, b) * (1 - down) - .2 * smooth(7.2, 7.5, b) * (1 - smooth(7.5, 8, b)); G.pit = 0; G.cp = .1 * (1 - over); G.yaw = G.cy = G.hyaw = G.hp = 0
    const x = mix(mix(.17, .72, wide), .16, tuck), y = mix(mix(.1, .42, wide), .5, tuck) + over * (1 - wide) * (1 - tuck) * .1; D.lf.set(x, y, .12 + .1 * tuck); D.rf.set(-x, y, -.12 + .3 * tuck); G.le = G.re = over * 1.1
    D.hand.set(mix(-.5, -.52, over), mix(1.15, 1.92, over), mix(.3, .12, over)); D.lh.set(.52, mix(1.15, 1.92, over), mix(.3, .12, over)); if (tuck) { D.hand.lerp({x: -.2, y: 1.3, z: .4}, tuck); D.lh.lerp({x: .2, y: 1.3, z: .4}, tuck) }
    const s = clamp((b - 1.5) / 5.1); return {flip: PI * (down + back), spin: TAU * 6 * s * s * (3 - 2 * s), up: over * .02} },
  (b, G, D) => { // Freeze: kick up onto one hand and hold it
    const down = smooth(.8, 1.7, b), back = smooth(6.3, 7.3, b), over = down * (1 - back), k = clamp(floor(b) - 2, 0, 3) % 2, hit = Math.exp(-(b % 1) * 9) * over
    G.hy = .94 - .2 * smooth(0, .7, b) * (1 - down) - .18 * smooth(7, 7.3, b) * (1 - smooth(7.4, 8, b)); G.pit = 0; G.cp = -.2 * over; G.yaw = G.cy = 0; G.hyaw = .5 * over; G.hp = -.35 * over; G.cr = -.16 * over; G.rol = over * (.2 + .05 * hit)
    D.hand.set(mix(-.45, -.3, over), mix(1.1, 2.3, over), mix(.35, 0, over)); D.lh.set(mix(.45, .4, over), mix(1.1, 1.06, over), mix(.35, .1, over))
    const A = [[.62, .5, .3], [.2, .72, .42]], [l, r] = k ? [A[1], A[0]] : A; D.lf.set(mix(.18, l[0], over), mix(.1, l[1], over), mix(.1, l[2], over)); D.rf.set(mix(-.18, -r[0], over), mix(.1, r[1], over), mix(-.1, -r[2], over)); G.le = G.re = over
    return {flip: PI * (down + back), spin: TAU * smooth(2, 6, b), up: over * .3} }
]
export const pose = ({b, m}, G, D) => { const at = MOVES[m](((b % 8) + 8) % 8, G, D) || {}; G.tip = G.two = 0; return {flip: 0, spin: 0, up: 0, slide: 0, ...at} }
