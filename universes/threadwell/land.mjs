// The shape of the land. The game and the picture both read it, so they always agree.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a, b, t) => a + (b - a) * t
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) }

// ---------- the shape of the land ----------
const river = (x, z) => { // how deep in a dry riverbed: 0 on the bank, 1 in the middle
  const r = Math.hypot(x, z), a = Math.atan2(z, x); let best = 0
  for (let k = 0; k < 3; k++) { const at = k * 2.0944 + .35 * Math.sin(r * .05 + k * 2), d = Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) * r, w = 1.5 + r * .035; best = Math.max(best, 1 - smooth(w * .55, w * 1.7, d)) }
  return best * smooth(5, 9, r)
}
export const height = (x, z) => {
  const r = Math.hypot(x, z), out = smooth(16, 62, r)
  const dune = 1 - Math.abs(noise(x * .021 + 9, z * .03 + 4) * 2 - 1)
  let h = (dune * dune * 8 + noise(x * .06, z * .06) * 1.6 - 1.5) * out + noise(x * .3, z * .3) * .16
  const m = noise(x * .023 + 31, z * .023 + 12), far = smooth(88, 122, r)
  h += far * (smooth(.46, .53, m) * 9 + smooth(.6, .66, m) * 8 + smooth(.72, .78, m) * 7 + noise(x * .12, z * .12) * 2)
  h = mix(h, -2.3, river(x, z)) // the riverbeds
  const pool = smooth(3.4, 4.6, r) * (1 - smooth(6.6, 8.6, r)) // and the pool round the well
  return mix(h, -2.1, pool)
}
// the five stones the threads are tied to, all on one ring round the well
export const TIES = [1.62, .86, 3.05, 4.74, 5.62].map(a => ({a, x: Math.cos(a) * 15, z: Math.sin(a) * 15}))
