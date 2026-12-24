// Many lanterns changing shape together. One ball is one unit across. Each heads for its place, keeps its neighbours and never touches one.
const GAP = 1.75
const fill = (inside, n) => { // an even honeycomb cut to an outline
  for (let size = 4; ; size *= 1.01) {
    const out = [], rows = Math.ceil((1.6 * size) / (GAP * 0.866))
    for (let r = -rows; r <= rows; r++) for (let c = -rows; c <= rows; c++) {
      const x = (c + (r & 1) / 2) * GAP, y = r * GAP * 0.866
      if (inside(x / size, y / size)) out.push([x, y, 0])
    }
    if (out.length >= n) { const drop = out.length - n; return out.filter((_, i) => Math.floor(((i + 1) * drop) / out.length) === Math.floor((i * drop) / out.length)) }
  }
}
const wing = (x, y) => { const a = Math.abs(x); return a > 0.04 && (((a - 0.6) / 0.52) ** 2 + ((y - 0.18 - 0.35 * a) / 0.36) ** 2 < 1 || ((a - 0.4) / 0.34) ** 2 + ((y + 0.42) / 0.36) ** 2 < 1) }
const heart = (x, y) => (x * x + (y + 0.05) ** 2 - 0.8) ** 3 - x * x * (y + 0.05) ** 3 < 0
export const SHAPES = {
  ball: (n) => { const r = Math.sqrt((n * GAP * GAP * 0.92) / (4 * Math.PI)); return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, h = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * h * Math.sin(a), r * y, r * h * Math.cos(a)] }) },
  butterfly: (n) => fill(wing, n),
  wave: (n) => fill((x, y) => Math.abs(x) < 1.3 && Math.abs(y) < 0.7, n).map(([x, y]) => [x, 0, y]),
  heart: (n) => fill(heart, n),
}
const still = {}
export const goals = (name, n, t) => {
  const base = (still[name + n] ??= SHAPES[name](n))
  if (name === 'butterfly') { const f = 0.75 * Math.sin(t * 1.7); return base.map(([x, y]) => [x * Math.cos(f), y, Math.abs(x) * Math.sin(f)]) }
  if (name === 'wave') return base.map(([x, , z]) => [x, 2.6 * Math.sin(x * 0.2 - t * 1.3) + 1.4 * Math.sin(z * 0.28 + t), z])
  if (name === 'heart') { const k = 1 + 0.05 * Math.sin(t * 2); return base.map(([x, y]) => [x * k, y * k, 2.2 * Math.sin(x * 0.12 + t * 0.6)]) }
  return base
}
// split both crowds in half again and again the same way, so whoever stood together lands together
const line = (pts, ids) => {
  if (ids.length < 2) return ids
  const wide = [0, 1, 2].map((k) => { const v = ids.map((i) => pts[i][k]); return v.reduce((a, b) => Math.max(a, b), -Infinity) - v.reduce((a, b) => Math.min(a, b), Infinity) })
  const k = wide.indexOf(Math.max(...wide)), s = [...ids].sort((a, b) => pts[a][k] - pts[b][k]), h = s.length >> 1
  return [...line(pts, s.slice(0, h)), ...line(pts, s.slice(h))]
}
export const pair = (from, to) => {
  if (from.length !== to.length) throw RangeError('Each body needs one place')
  const a = line(from, from.map((_, i) => i)), b = line(to, to.map((_, i) => i)), who = []; a.forEach((i, k) => { who[i] = b[k] }); return who }

// Every neighbour is looked up by its three coordinates. A packed 32-bit
// number used to borrow from another axis at the edge of each 1,024-cell band.
const key = (x,y,z) => Math.max(Math.abs(x),Math.abs(y),Math.abs(z)) < 65536
  ? (x * 131072 + y) * 131072 + z : x + ',' + y + ',' + z
const close = (at, room, meet) => {
  const bins = new Map()
  at.forEach((p, i) => {
    const x = Math.floor(p[0]/room), y = Math.floor(p[1]/room), z = Math.floor(p[2]/room)
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) throw RangeError('Non-finite or out-of-range cell')
    const k = key(x,y,z), bin = bins.get(k)
    if (bin) bin.ids.push(i)
    else bins.set(k, {x,y,z,ids:[i]})
  })
  for (const {x,y,z,ids} of bins.values()) {
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) for (let c=-1; c<=1; c++) {
      const other = bins.get(key(x+a,y+b,z+c))
      if (other) for (const i of ids) for (const j of other.ids) if (i<j) meet(i,j)
    }
  }
}
export const nearest = (at) => {
  let best = Infinity
  close(at, 2, (i,j) => { best = Math.min(best, apart(at[i],at[j])) })
  // The neighbouring bins cover every distance up to two. For a sparse
  // constellation the minimum may be farther away than this search.
  if (best > 4) {
    const ordered = [...at].sort((a,b) => a[0]-b[0])
    for (let i=0; i<ordered.length; i++) for (let j=i+1; j<ordered.length; j++) {
      if ((ordered[j][0]-ordered[i][0])**2 >= best) break
      best = Math.min(best, apart(ordered[i],ordered[j]))
    }
  }
  return Math.sqrt(best)
}
export const step = (at, goal, dt, room, speed = 13) => {
  if (at.length !== goal.length) throw RangeError('Each body needs one place')
  if (!(room>0 && Number.isFinite(room) && dt>=0 && Number.isFinite(dt) && speed>=0 && Number.isFinite(speed))) throw RangeError('Invalid step')
  const out = at.map((p, i) => { const w = goal[i].map((g, k) => g - p[k]), far = Math.hypot(...w); if (far < 1e-6) return [...p]; const k = Math.min(1, (Math.min(speed, far * 3) * dt) / far); return p.map((x, j) => x + w[j] * k) })
  for (let turn = 0; turn < 5; turn++) close(out, room, (i, j) => {
    const a = out[i], b = out[j]; let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; const far = Math.hypot(x, y, z)
    if (far >= room) return
    if (far <= 1e-12) { x = 0; y = 0; z = 1 }
    const push = far <= 1e-12 ? room / 2 : (room - far) / 2 / far; a[0] -= x * push; a[1] -= y * push; a[2] -= z * push; b[0] += x * push; b[1] += y * push; b[2] += z * push
  })
  return out
}
// They are all the same lantern, so two neighbours trade places when that is a shorter way for the pair. Nobody stays stuck in the crowd.
const apart = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
export const trade = (at, who, goal, room) => {
  if (!(Number.isFinite(room) && room > 0 && Number.isFinite(room*1.3))) throw RangeError('Invalid trade distance')
  if (at.length !== goal.length || who.length !== at.length) throw RangeError('Each body needs one place')
  const used = new Uint8Array(goal.length)
  for (const i of who) {
    if (!Number.isInteger(i) || i < 0 || i >= goal.length || used[i]) throw RangeError('Each place needs one body')
    used[i] = 1
  }
  const out = [...who]
  close(at, room * 1.3, (i, j) => { const p = goal[out[i]], q = goal[out[j]]; if (apart(at[i], q) + apart(at[j], p) < apart(at[i], p) + apart(at[j], q) - 1e-6) [out[i], out[j]] = [out[j], out[i]] })
  return out
}
