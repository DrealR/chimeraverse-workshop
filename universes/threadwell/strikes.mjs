// The sounds of hitting things, built up sample by sample before the game starts: weight landing, plates crushing, the boom rolling away, pieces falling.
// Nothing in here slides down in pitch like a beep. Metal is noise shaken through a rack of plates, never a clean note.
// Several takes of each, so no two hits in a row are the same. No recordings.
export const RATE = 44100
const maker = seed => { let s = seed * 7919 % 2147483647 || 1; for (let i = 0; i < 5; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647 }
const {sin, cos, exp, tanh, PI, min, max, abs, pow, floor} = Math
// noise through a filter that can move while it plays
const filt = () => { let lo = 0, bd = 0, was = -1, k = 0; return (x, f, q) => { if (f !== was) { was = f; k = 2 * sin(PI * min(f, 9000) / RATE) } let hi = 0; for (let i = 0; i < 2; i++) { hi = x - lo - q * bd; bd += k * .5 * hi; lo += k * .5 * bd } return [lo, bd, hi] } }
// one plate: rings at f, dead after d seconds
const plate = (f, d, g) => { const R = exp(-1 / (d * RATE)), a = 2 * R * cos(2 * PI * f / RATE), b = -R * R, k = g * (1 - R) * sin(2 * PI * f / RATE) * 26; return [k, a, b] }
const finish = (o, drive, peak = .95) => { let dc = 0, m = 0; for (let i = 0; i < o.length; i++) { const x = tanh(o[i] * drive); dc += (x - dc) * .0016; o[i] = x - dc; m = max(m, abs(o[i])) } const n = o.length, tail = min(n, RATE * .12); for (let i = 0; i < n; i++) o[i] *= peak / m * min(1, i / 24) * min(1, (n - i) / tail); return o }
// the walls answer: a few late, dull copies, so one hit runs into the next instead of standing alone
const walls = (o, r, k) => { let lp = 0; for (const [t, g] of [[.029, .34], [.047, .28], [.071, .24], [.113, .2], [.171, .15]]) { const d = floor(t * (.9 + r() * .2) * RATE); lp = 0; for (let i = o.length - 1; i >= d; i--) { lp += (o[i - d] - lp) * .3; o[i] += lp * g * k } } return o }
// len: seconds. size: 0 a small machine, 1 a huge one. thump, crush, boom, metal, spark, debris: how much of each
const impact = (seed, {len, size, thump, crush, boom, metal, spark, debris, low = 1, bright = 1}) => {
  const r = maker(seed), n = floor(len * RATE), o = new Float32Array(n), a = filt(), b = filt(), c = filt(), e = filt()
  // the weight: two low notes too short and too low to hear as notes
  const w1 = 2 * PI * (62 - size * 20) * low * (.9 + r() * .2) / RATE, w2 = 2 * PI * (97 - size * 28) * low * (.9 + r() * .2) / RATE, long = .075 + size * .13
  const rack = Array.from({length: 30}, (_, i) => plate((210 + 4300 * pow((i + r()) / 30, 1.5)) * (1.1 - size * .3), (.0035 + r() * .0055) * (1 + size * .9), (.6 + r() * .8) / (1 + i * .03)))
  // plates do not break all at once: a handful of cracks close together, then stragglers
  const cracks = [0]; for (let i = 0; i < 7 + size * 13; i++) cracks.push(-Math.log(1 - r() * .97) * (.018 + size * .05)); if (debris) for (let i = 0; i < 5 + debris * 26; i++) cracks.push(.12 + pow(r(), 1.5) * len * .75)
  const at = cracks.sort((x, y) => x - y).map((t, i) => [floor(t * RATE), t < .1 ? .55 + r() * .6 : (.08 + r() * .22) * debris * (1 - t / len)]); const N = rack.length, K = new Float64Array(N), A = new Float64Array(N), B = new Float64Array(N), Y1 = new Float64Array(N), Y2 = new Float64Array(N); rack.forEach((p, i) => { [K[i], A[i], B[i]] = p }); let next = 0, push = 0, zap = 0, quiet = 0
  for (let i = 0; i < n; i++) { const t = i / RATE, x = r() * 2 - 1; while (next < at.length && at[next][0] <= i) push += at[next++][1]; push *= .9935
    const grit = x * push; let m = 0; if (push > 1e-5) quiet = 0; else quiet++; if (quiet < 4000) for (let j = 0; j < N; j++) { const v = grit * K[j] + A[j] * Y1[j] + B[j] * Y2[j]; Y2[j] = Y1[j]; Y1[j] = v; m += v }
    let y = (sin(w1 * i) + .7 * sin(w2 * i + .4)) * thump * exp(-t / long) * min(1, t / .0025)
    y += x * thump * .9 * exp(-t / .006)
    y += a(grit, (5200 - size * 1500) * bright, .8)[0] * crush * 2.2 + e(grit, 3000 * bright, .8)[2] * crush * .8 + m * metal * 1.5
    // the boom: air pushed out of the way, rolling off
    y += b(x, 70 + (520 - size * 120) * exp(-t / (.06 + size * .1)), .7)[0] * boom * 1.7 * (exp(-t / (.07 + size * .12)) + .14 * exp(-t / (len * .25))) * min(1, t / .004)
    if (spark) { if (r() < .03 * exp(-t / .12)) zap = r() * 2 - 1; zap *= .7; y += c(zap, 5200, .8)[1] * spark }
    o[i] = y }
  return finish(walls(o, r, .22 + size * .4), 1.25 + size * .4)
}
// a heavy blade through the air: it swells, passes, and is gone. all wind, with a low push under it
const slash = (seed, size) => { const r = maker(seed), len = .34 + size * .26, n = floor(len * RATE), o = new Float32Array(n), a = filt(), b = filt(), c = filt(), peak = .46 + r() * .12, top = (1500 - size * 600) * (.8 + r() * .4); for (let i = 0; i < n; i++) { const u = i / n, x = r() * 2 - 1, e = u < peak ? pow(u / peak, 2) : pow(1 - (u - peak) / (1 - peak), 1.6); o[i] = a(x, 260 + top * e, .9)[1] * e + b(x, 170 + 160 * e, .9)[0] * e * (1.2 + size) + c(x, 4200, 1.2)[1] * e * e * .16 } return finish(o, 1.1) }
export const KINDS = {
  light: s => impact(s, {len: .8, size: .3, thump: 1.15, crush: 1.05, boom: 1.1, metal: .9, spark: .3, debris: .12}),
  heavy: s => impact(s, {len: 1.4, size: .65, thump: 1.5, crush: 1.25, boom: 1.5, metal: 1.1, spark: .35, debris: .45}),
  giant: s => impact(s, {len: 1.5, size: .9, thump: 1.4, crush: .9, boom: 1.3, metal: 1.9, spark: .3, debris: .3, low: .95}),
  wreck: s => impact(s, {len: 2.5, size: 1, thump: 1.6, crush: 1.5, boom: 2.4, metal: 1.1, spark: .5, debris: .9, low: .88}),
  // steel on steel, for throwing an attack back
  clash: s => impact(s, {len: 1.2, size: .45, thump: 1.2, crush: 1.3, boom: 1, metal: 2.1, spark: 1.1, debris: .2, low: 1.1, bright: 1.7}),
  // their guns: a thud with grit, not a pew
  gun: s => impact(s, {len: .6, size: .5, thump: 1.3, crush: .5, boom: 1.3, metal: .25, spark: 0, debris: 0, low: 1.15, bright: .6}),
  swish: s => slash(s, .15), sweep: s => slash(s, 1)
}
export const TAKES = 6
export const makeStrikes = async rest => { const out = {}; let s = 3; for (const k in KINDS) { out[k] = []; for (let i = 0; i < TAKES; i++) { out[k].push(KINDS[k](s += 17)); if (rest) await rest() } } return out }
