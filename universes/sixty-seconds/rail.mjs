// The train line: one loop through The Blocks, over the river, past Downtown and back. s is how far along it you are.
const T = [], line = (a, b, c, d) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 2); for (let i = 0; i < n; i++) T.push([a + (c - a) * i / n, b + (d - b) * i / n]) }
const curve = (...p) => { const n = 400; for (let i = 0; i < n; i++) { const t = i / n, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; T.push([0, 1].map(k => w.reduce((s, v, j) => s + v * p[j * 2 + k], 0))) } }
line(-560, 680, -560, 180); curve(-560, 180, -560, -20, -480, -80, -330, -80); line(-330, -80, -130, -80); curve(-130, -80, -40, -80, 5, -40, 5, 60); line(5, 60, 5, 520); curve(5, 520, 5, 700, -90, 780, -230, 780); line(-230, 780, -400, 780); curve(-400, 780, -510, 780, -560, 760, -560, 680)
const PTS = [], N0 = T.length; let L = 0, left = 0; const cum = [0]; for (let i = 1; i <= N0; i++) { const a = T[i - 1], b = T[i % N0]; cum.push(L += Math.hypot(b[0] - a[0], b[1] - a[1])) }
for (let i = 0, j = 0; i < Math.floor(L / 2); i++) { const s = i * L / Math.floor(L / 2); while (cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = T[j], b = T[(j + 1) % N0]; PTS.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]) }
export const LEN = L, RAILY = 31.6
const N = PTS.length
export const railAt = s => { const t = ((s % L + L) % L) / L * N, i = Math.floor(t), f = t - i, g = k => PTS[(i + k + N) % N], a = g(0), b = g(1), c = g(-3), d = g(4); return {x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(d[0] - c[0], d[1] - c[1])} }
export const railDist = (x, z) => { if (x < -660 || x > 110 || z < -180 || z > 880) return 999; let d = 1e9; for (let i = 0; i < N; i += 5) { const p = PTS[i], q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < d) d = q } return Math.sqrt(d) }
// a train car seen from above: where a point is, measured from the middle of the car
export const CAR = 33, toCar = (c, p) => { const C = Math.cos(c.yaw), S = Math.sin(c.yaw), x = p.x - c.x, z = p.z - c.z; return {x: x * C - z * S, y: p.y - c.y, z: x * S + z * C} }, fromCar = (c, l) => { const C = Math.cos(c.yaw), S = Math.sin(c.yaw); return {x: c.x + l.x * C + l.z * S, y: c.y + l.y, z: c.z - l.x * S + l.z * C} }
export const carsAt = (s, n = 6) => Array.from({length: n}, (_, i) => ({...railAt(s - i * CAR), y: RAILY, top: i === 3 ? 3.2 : 8.9, i}))
