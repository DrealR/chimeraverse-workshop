// What the city gifts look like: the lights that circle you, the lightning, and the pictures on the cards.
import {T} from './robot/kit.mjs'
const P = {
  orbit: '<circle cx="32" cy="32" r="9" fill="currentColor"/><path d="M32 8a24 24 0 0 1 24 24M32 56A24 24 0 0 1 8 32"/><circle cx="56" cy="38" r="5" fill="currentColor"/><circle cx="8" cy="26" r="5" fill="currentColor"/>',
  chain: '<path d="M36 5 17 34h13l-5 25 23-33H34z" fill="currentColor"/>',
  comet: '<circle cx="40" cy="24" r="12" fill="currentColor"/><path d="M27 33 8 56M36 40 24 58M24 24 7 38"/>',
  counter: '<circle cx="32" cy="32" r="7" fill="currentColor"/><path d="M20 20a17 17 0 0 0 0 24M44 20a17 17 0 0 1 0 24M12 11a30 30 0 0 0 0 42M52 11a30 30 0 0 1 0 42"/>',
  mender: '<path d="M32 6 54 14v17c0 14-9 22-22 27C19 53 10 45 10 31V14z"/><path d="M32 20v22M21 31h22"/>',
  surge: '<rect x="14" y="14" width="36" height="44" rx="5"/><path d="M26 7h12"/><path d="M21 38h22v13H21z" fill="currentColor"/><path d="M32 32V20M26 25l6-6 6 6"/>',
  fox: '<path d="M9 10 24 21h16L55 10 53 36 32 56 11 36z"/><path d="M23 34v3M41 34v3M29 46h6l-3 4z" fill="currentColor"/>',
  heart: '<path d="M32 55C6 37 7 12 21 12c6 0 9 4 11 8 2-4 5-8 11-8 14 0 15 25-11 43z" fill="currentColor"/>'}
export const picture = id => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[id]}</svg>`
export const makeGifts = (scene, fx, calm) => {
  const hot = (r, g, b) => new T.MeshBasicMaterial({color: new T.Color(r, g, b)}), lights = Array.from({length: 4}, () => { const m = new T.Mesh(new T.IcosahedronGeometry(.62, 2), hot(1.7, 1.1, .4)); m.frustumCulled = false; m.visible = false; scene.add(m); return m })
  // lightning is a crooked chain of thin bright rods that is gone in a quarter of a second
  const N = 96, L = 8, rods = new T.InstancedMesh(new T.CylinderGeometry(.3, .3, 1, 5).rotateX(Math.PI / 2), hot(2.2, 4.6, 7), N), arcs = [], M = new T.Matrix4, Q = new T.Quaternion, Z = new T.Vector3(0, 0, 1), a = new T.Vector3, b = new T.Vector3, d = new T.Vector3, S = new T.Vector3; rods.frustumCulled = false; rods.count = 0; scene.add(rods)
  const near = p => Math.min(1, p.distanceTo(seen) / 45), seen = new T.Vector3
  const off = r => (Math.random() - .5) * r
  return {all: [...lights, rods],
    jump: (p, q) => { const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) * .16, pts = Array.from({length: L + 1}, (_, i) => { const k = i / L, w = i && i < L ? l : 0; return [p.x + (q.x - p.x) * k + off(w), p.y + (q.y - p.y) * k + off(w), p.z + (q.z - p.z) * k + off(w)] }); arcs.push({t: 0, pts}); if (arcs.length > N / L) arcs.shift() },
    step: (g, dt, on, eye) => { const orbs = on && !g.sight && ['fight', 'break', 'core'].includes(g.sixty.st) && g.sixty.power6?.orbs || []
      lights.forEach((m, i) => { const p = orbs[i]; m.visible = !!p; if (!p) return; m.position.set(p.x, p.y, p.z); if (dt > 0) fx.add(p, {x: 0, y: 0, z: 0}, .34, calm ? .1 : .22, [.95, .5, .14], 1, 0, 1, .1) })
      seen.copy(eye); let n = 0; for (let i = arcs.length; i--;) { const o = arcs[i]; o.t += dt; if (o.t > .24 || !on) { arcs.splice(i, 1); continue } const w = 1 - o.t / .24; for (let k = 0; k < L && n < N; k++) { a.set(...o.pts[k]); b.set(...o.pts[k + 1]); d.subVectors(b, a); const l = d.length() || .01; Q.setFromUnitVectors(Z, d.divideScalar(l)); M.compose(a.add(b).multiplyScalar(.5), Q, S.set(w * near(a), w * near(a), l)); rods.setMatrixAt(n++, M) } } rods.count = n; rods.instanceMatrix.needsUpdate = true }} }
