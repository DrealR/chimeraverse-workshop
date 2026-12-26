// The sounds of hitting things, built up sample by sample before the game starts: a crack, a punch, bent metal ringing, and electricity from the sword.
// Several takes of each, so no two hits in a row are the same. No recordings.
export const RATE = 44100
const maker = seed => { let s = seed * 7919 % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647 }
const {sin, exp, tanh, PI, min, max, abs, pow} = Math
// noise through a filter whose pitch can move while it plays
const filt = () => { let lo = 0, bd = 0; return (x, f, q) => { const k = 2 * sin(PI * min(f, 9000) / RATE); let hi = 0; for (let i = 0; i < 2; i++) { hi = x - lo - q * bd; bd += k * .5 * hi; lo += k * .5 * bd } return [lo, bd, hi] } }
const finish = (o, drive, peak = .92) => { let dc = 0, m = 0; for (let i = 0; i < o.length; i++) { const x = tanh(o[i] * drive); dc += (x - dc) * .003; o[i] = x - dc; m = max(m, abs(o[i])) } const n = o.length, tail = min(n, RATE * .06); for (let i = 0; i < n; i++) o[i] *= peak / m * min(1, i / 40) * min(1, (n - i) / tail); return o }
// how big, how long, and what is in it
const blow = (seed, {len, size, crack, crunch, punch, ring, spark, debris}) => {
  const r = maker(seed), n = Math.floor(len * RATE), o = new Float32Array(n), a = filt(), b = filt(), c = filt(), low = (52 - size * 16) * (.93 + r() * .14), top = 150 + r() * 40, f0 = (265 - size * 120) * (.88 + r() * .26)
  // plates do not ring like bells: their notes sit at uneven steps and die fast
  const modes = [1, 1.52, 2.09, 2.71, 3.38, 4.27, 5.12, 6.6].map((k, i) => ({w: 2 * PI * f0 * k * (.97 + r() * .06) / RATE, d: (.17 + size * .16) / (1 + i * .42), g: (.5 + r() * .7) / (1 + i * .38), p: r() * 6}))
  let ph = 0, pm = 0, zap = 0, bit = 0, bitF = 2000
  for (let i = 0; i < n; i++) { const t = i / RATE, x = r() * 2 - 1; let y = 0
    y += c(x, 6500, .7)[2] * crack * exp(-t / .0035)
    y += a(x, 500 + (5200 - size * 1500) * exp(-t / (.028 + size * .03)), .75)[0] * crunch * (1.25 * exp(-t / (.03 + size * .045)) + .16 * exp(-t / (.12 + size * .2)))
    ph += 2 * PI * (low + top * exp(-t / (.016 + size * .012))) / RATE; y += sin(ph) * punch * .5 * exp(-t / (.06 + size * .13)) * min(1, t / .002)
    // a second punch higher up, so it still lands on a phone's small speaker
    pm += 2 * PI * ((185 - size * 45) + 420 * exp(-t / .011)) / RATE; y += tanh(sin(pm) * 2.2) * punch * .8 * exp(-t / (.034 + size * .035)) * min(1, t / .001)
    if (ring) { let m = 0; for (const q of modes) m += sin(q.w * i + q.p) * q.g * exp(-t / q.d); y += m * ring * min(1, t / .003) * (.75 + .25 * x) }
    if (spark) { if (r() < .02 * exp(-t / .09)) zap = (r() < .5 ? -1 : 1) * (.5 + r()); zap *= .82; y += zap * spark }
    if (debris && t > .05) { if (r() < .0016 * exp(-t / (len * .3))) { bit = .4 + r() * .8; bitF = 700 + r() * 2600 } bit *= .9985; y += b(x, bitF, .16)[1] * bit * debris } else b(0, bitF, .16)
    o[i] = y }
  return finish(o, 1.5 + size * .5)
}
const slash = (seed, size) => { const r = maker(seed), len = .24 + size * .16, n = Math.floor(len * RATE), o = new Float32Array(n), a = filt(), b = filt(), peak = .42 + r() * .1, top = (3000 - size * 1300) * (.9 + r() * .2); let zap = 0; for (let i = 0; i < n; i++) { const u = i / n, x = r() * 2 - 1, e = u < peak ? pow(u / peak, 2.2) : pow(1 - (u - peak) / (1 - peak), 1.7), f = 320 + top * e; if (r() < .012 * e) zap = r() * 2 - 1; zap *= .8; o[i] = a(x, f, .5)[1] * e + b(x, f * .4, .8)[0] * e * (.4 + size * .8) + zap * .16 * e } return finish(o, 1.3) }
export const KINDS = {
  light: s => blow(s, {len: .42, size: .1, crack: .9, crunch: 1.5, punch: 1.25, ring: .2, spark: .4, debris: 0}),
  heavy: s => blow(s, {len: .85, size: .62, crack: 1, crunch: 2, punch: 1.7, ring: .26, spark: .5, debris: .28}),
  giant: s => blow(s, {len: 1.0, size: .85, crack: .7, crunch: 1.6, punch: 1.5, ring: .5, spark: .5, debris: .2}),
  wreck: s => blow(s, {len: 1.35, size: 1, crack: 1.1, crunch: 2.4, punch: 2.1, ring: .3, spark: .7, debris: .5}),
  swish: s => slash(s, .1), sweep: s => slash(s, 1)
}
export const TAKES = 5
export const makeStrikes = async rest => { const out = {}; let s = 3; for (const k in KINDS) { out[k] = []; for (let i = 0; i < TAKES; i++) { out[k].push(KINDS[k](s += 17)); if (rest) await rest() } } return out }
