// What you can bump into. If you can see a rock, a wreck or a post, it is solid: this reads the shapes that are really drawn and fills in a grid.
// Each square of the grid is a stack of 32 layers, and a layer is either full or empty. Nothing is drawn here.
export const CELL = .4, LAYER = .4, STEP = .8 // you can step up on anything shorter than this
export const makeGround = edge => {
  const R = edge + 1.5, N = Math.ceil(R * 2 / CELL), full = new Uint32Array(N * N), top = new Float32Array(N * N), at = (x, z) => { const i = Math.floor((x + R) / CELL), j = Math.floor((z + R) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i }
  let any = false
  const dot = (x, y, z) => { if (y < .12 || y >= 32 * LAYER) return; const c = at(x, z); if (c < 0) return; any = true; full[c] |= 1 << Math.floor(y / LAYER); if (y > top[c]) top[c] = y }
  const G = {
    edge, get any() { return any }, dot,
    tri: (a, b, c) => { // a triangle, as a lot of dots
      if (Math.max(a[1], b[1], c[1]) < .12 || Math.min(a[1], b[1], c[1]) > 32 * LAYER || Math.min(a[0], b[0], c[0]) > R || Math.max(a[0], b[0], c[0]) < -R || Math.min(a[2], b[2], c[2]) > R || Math.max(a[2], b[2], c[2]) < -R) return
      const L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), n = Math.min(400, Math.ceil(Math.max(L(a, b), L(b, c), L(c, a)) / .3)) || 1
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; dot(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v) } },
    // the highest thing under a pair of feet at this height
    floor: (x, z, y) => { const c = at(x, z); if (c < 0 || !full[c]) return 0; const m = Math.min(31, Math.floor((y + (y < .1 ? STEP : LAYER) - .01) / LAYER)); let k = 31 - Math.clz32(full[c] & (m >= 31 ? -1 : (1 << m + 1) - 1)); if (k < 0) return 0; return top[c] < (k + 1) * LAYER ? top[c] : (k + 1) * LAYER },
    // is there something in the way of a body standing here?
    hit: (x, z, y, r = .5) => { const lo = Math.ceil((y + (y < .1 ? STEP : LAYER) - .01) / LAYER), hi = Math.min(31, Math.floor((y + 2.1) / LAYER)); if (lo > 31 || hi < lo) return false; let m = 0; for (let k = lo; k <= hi; k++) m |= 1 << k; for (const [i, j] of RIM) { const c = at(x + i * r, z + j * r); if (c >= 0 && full[c] & m) return true } return false },
    // go from one place to another, and slide along whatever is in the way
    walk: (from, to, side = 0) => {
      const X = to.x - from.x, Z = to.z - from.z, n = Math.max(1, Math.ceil(Math.hypot(X, Z) / .3)); let {x, z} = from, y = to.y, hit = false
      if (G.hit(x, z, y)) { // already inside something (you were pulled or dropped there): the shortest way out
        for (let r = .4; r < 6; r += .4) for (let k = 0; k < 16; k++) { const a = k * .3927, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (Math.hypot(p, q) < edge && !G.hit(p, q, y)) { const d = Math.min(1, .5 / r); return {x: x + (p - x) * d, z: z + (q - z) * d, hit: true, side} } }
        return {x: to.x, z: to.z, hit: false, side: 0} }
      for (let i = 0; i < n; i++) { const a = X / n, b = Z / n; if (!G.hit(x + a, z + b, y)) { x += a; z += b; continue }
        hit = true; const s = Math.hypot(a, b) || 1; let went = false; const w = side || (free(x, z, a / s, b / s, 1, y) >= free(x, z, a / s, b / s, -1, y) ? 1 : -1); for (const t of [.35, .7, 1.05, 1.4, 1.75, -.35, -.7, -1.05, -1.4, -1.75].map(t => t * w)) { const c = Math.cos(t), d = Math.sin(t), e = Math.max(.55, Math.abs(c)), p = (a * c - b * d) * e, q = (a * d + b * c) * e; if (!G.hit(x + p, z + q, y)) { x += p; z += q; went = true; side = Math.sign(t); break } } if (!went) break }
      return {x, z, hit, side: hit ? side : 0} }
  }
  // which way round is shorter: how soon the way ahead opens if you go to this side
  const free = (x, z, a, b, s, y) => { for (let k = .4; k < 7; k += .4) if (!G.hit(x + a * 1.2 - b * k * s, z + b * 1.2 + a * k * s, y)) return -k; return -9 }
  return G
}
const RIM = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]
// read everything solid under these parts of the picture
export const readGround = (edge, roots, T) => {
  const G = makeGround(edge), v = new T.Vector3, m = new T.Matrix4
  const one = (o, M) => { const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, g = k => { v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(M); return [v.x, v.y, v.z] }; for (let k = 0; k + 2 < n; k += 3) G.tri(g(k), g(k + 1), g(k + 2)) }
  const visit = o => { if (o.userData.soft) return; if (o.isInstancedMesh) { if (o.userData.solid) { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); v.setFromMatrixPosition(m); if (Math.hypot(v.x, v.z) - s.radius * m.getMaxScaleOnAxis() < edge + 1) one(o, m) } } } else if (o.isMesh && o.castShadow && o.material.isMeshStandardMaterial && !o.material.transparent) one(o, o.matrixWorld); for (const c of o.children) visit(c) }
  for (const r of roots) { r.updateMatrixWorld(true); visit(r) }
  return G
}
