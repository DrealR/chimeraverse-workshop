// The jet from Undertow, the same shape and the same worn paint, flying around its planet.
import * as T from './vendor/three.module.min.js'
const YOURS = {plate: '#a59a8b', trim: '#d2491c', dark: '#2a2c31', eye: '#ffc03a', gem: ['#5a1a04', '#ff9a2a'], blade: ['#5aa8e8', '#dff4ff'], fire: ['#ffd9a0', '#3d6bff']}
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, N = 128
const tex = new T.DataTexture(new Uint8Array(N * N).map(() => rnd() * 255), N, N, T.RedFormat); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true
const table = {value: tex}, NOISE = `uniform sampler2D table;float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(table,(i+f+.5)/128.).r;}
float fb(vec2 p){return ns(p)*.54+ns(p*2.13+7.)*.29+ns(p*4.7+3.)*.17;}`
// each section is [height, half width, half depth, shift x, shift z, squareness, front pinch]
const loft = (rows, n = 16, cap = true) => {
  const p = [], idx = []; for (const [y, a, b, ox = 0, oz = 0, q = 1, nose = 0] of rows) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 1 / q, X = Math.sign(c) * Math.abs(c) ** e * a, Z = Math.sign(s) * Math.abs(s) ** e * b; p.push(ox + X, y, oz + Z + (s > 0 ? nose * (1 - Math.min(1, Math.abs(X) / (a || 1))) : 0)) }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c) }
  if (cap) for (const [r, flip] of [[0, 0], [rows.length - 1, 1]]) { const k = p.length / 3, [y, , , ox = 0, oz = 0] = rows[r]; p.push(ox, y, oz); for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; flip ? idx.push(a, b, k) : idx.push(b, a, k) } }
  // rows may run up or down; turn the faces outward either way
  if (rows[0][0] < rows[rows.length - 1][0]) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g
}
// a flat outline given thickness and a sharp edge: fins, blades, plates
const blade = (pts, thick, axis = 'x') => {
  const n = pts.length, c = pts.reduce((a, [x, y]) => [a[0] + x / n, a[1] + y / n], [0, 0]), p = [], put = (u, v, w) => axis === 'x' ? p.push(w, v, u) : p.push(u, v, w), idx = []
  for (const [x, y] of pts) put(x, y, 0); for (const s of [1, -1]) for (const [x, y] of pts) put(c[0] + (x - c[0]) * .62, c[1] + (y - c[1]) * .62, thick * s)
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i, j, i, 2 * n + j, i, 2 * n + i, 2 * n + j) } for (let i = 1; i < n - 1; i++) idx.push(n, n + i, n + i + 1, 2 * n, 2 * n + i + 1, 2 * n + i)
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g
}
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); g = g.clone().applyMatrix4(m); if (m.determinant() < 0) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } } return g }
const both = g => [g, at(g, 0, 0, 0, 0, 0, 0, [-1, 1, 1])]
// join many shapes into one, keeping hard edges hard and round parts round
const join = (list, angle = 38) => {
  const P = [], limit = Math.cos(angle * Math.PI / 180); for (let g of list.flat(9)) { g = g.index ? g.toNonIndexed() : g; for (const v of g.attributes.position.array) P.push(v) }
  const n = P.length / 9, F = new Float32Array(n * 3), A = new T.Vector3, B = new T.Vector3, C = new T.Vector3, near = new Map, out = new Float32Array(P.length), keep = []
  for (let f = 0; f < n; f++) { A.fromArray(P, f * 9); B.fromArray(P, f * 9 + 3).sub(A); C.fromArray(P, f * 9 + 6).sub(A); B.cross(C); keep.push(B.length()); B.toArray(F, f * 3) }
  const key = i => Math.round(P[i] * 2000) + ',' + Math.round(P[i + 1] * 2000) + ',' + Math.round(P[i + 2] * 2000); for (let i = 0; i < P.length; i += 3) { const k = key(i); let l = near.get(k); if (!l) near.set(k, l = []); l.push(i / 9 | 0) }
  for (let i = 0; i < P.length; i += 3) { const f = i / 9 | 0; A.fromArray(F, f * 3); const a = keep[f] || 1; C.set(0, 0, 0); for (const o of near.get(key(i))) { B.fromArray(F, o * 3); if (B.dot(A) / (a * (keep[o] || 1)) > limit) C.add(B) } if (!C.lengthSq()) C.set(0, 1, 0); C.normalize().toArray(out, i) }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(out, 3)); return g
}
const drum = (r, h, n = 14, r2 = r) => new T.CylinderGeometry(r2, r, h, n)

// metal that has been out in the weather: stained, scraped and pitted by the noise table
const metal = (color, {rough = .42, shine = .92, grain = 3, rust = '#5a2f18', worn = .5, ...more} = {}) => {
  const m = new T.MeshStandardMaterial({color, roughness: rough, metalness: shine, ...more}), u = {grain: {value: grain}, rust: {value: new T.Color(rust)}, worn: {value: worn}}
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, {table}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 op;varying vec3 on_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;on_=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\nuniform float grain,worn;uniform vec3 rust;varying vec3 op;varying vec3 on_;float grime,scrape;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 w3=abs(on_);vec2 gp=(w3.x>w3.y&&w3.x>w3.z?op.zy:w3.y>w3.z?op.xz:op.xy)*grain;grime=fb(gp+op.zx*.21*grain);scrape=smoothstep(.62,.8,ns(gp*vec2(2.,19.)))*.5+smoothstep(.66,.86,ns(gp*7.3+4.))*.4;float r_=smoothstep(.5,.72,grime)*worn;diffuseColor.rgb=mix(diffuseColor.rgb*(.62+.7*grime),rust,r_);diffuseColor.rgb+=scrape*.07;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(grime-.5)*.5+r_*.35-scrape*.14,.12,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-r_*.75;') }
  m.customProgramCacheKey = () => 'metal'; return m
}
// what the metal reflects: this sky, blue above and peach below, with one bright sun
let shone; export const shine = ren => { if (shone) return shone; const s = new T.Scene, m = new T.ShaderMaterial({side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.75,.36,.2),vec3(.10,.2,.5),smoothstep(-.7,.5,n.y));c+=vec3(6.,5.2,4.)*smoothstep(.9,.98,dot(n,normalize(vec3(-.5,.6,.7))));c+=vec3(.5,.7,.9)*smoothstep(.75,1.,n.z)*.6;gl_FragColor=vec4(c,1.);}'}); s.add(new T.Mesh(new T.SphereGeometry(5, 24, 16), m)); const p = new T.PMREMGenerator(ren), t = p.fromScene(s, .03, .1, 20).texture; p.dispose(); return shone = t }
export const makeJet = (ren, clock) => {
  const env = {envMap: shine(ren), envMapIntensity: 1.25}, L = YOURS, cream = metal(L.plate, {rough: .44, shine: .6, grain: 4, worn: .4, rust: '#4a4038', ...env}), trim = metal(L.trim, {rough: .46, shine: .35, grain: 5, worn: .35, rust: '#5a4a40', ...env}), dark = metal(L.dark, {rough: .5, grain: 5, worn: .2, rust: '#15161a', ...env}), gem = new T.MeshStandardMaterial({color: '#ffb21c', emissive: '#ff8a00', emissiveIntensity: .55, roughness: .12, metalness: .1, ...env})
  const g = new T.Group; const roll = new T.Group; g.add(roll); const part = (to, ...sets) => { const o = new T.Group; for (const [m, ...s] of sets) { const q = new T.Mesh(join(s), m); o.add(q) } to.add(o); return o }
  const z = s => at(s, 0, 0, 0, Math.PI / 2) // things drawn standing up, laid down with their top to the front
  const body = part(roll, [cream, z(loft([[1.15, .17, .15, 0, -.03, 1.5], [.7, .27, .22, 0, -.03, 1.7], [0, .36, .25, 0, 0, 1.9], [-.9, .4, .24, 0, 0, 2.2], [-1.5, .34, .2, 0, 0, 2.2]], 20)), both(z(loft([[.35, .1, .13, .36, .02, 2.6], [.2, .15, .17, .4, .02, 2.8], [-1, .15, .17, .4, .02, 2.6], [-1.3, .12, .13, .36, .02, 2.4]], 14)))], [trim, both(at(new T.BoxGeometry(.05, .05, 1.5), .22, .22, -.45)), z(loft([[1.2, .175, .16, 0, -.03, 1.5], [1.08, .195, .175, 0, -.03, 1.5]], 20, false))], [dark, both(z(loft([[.42, .11, .13, .4, .02, 2.6], [.34, .13, .15, .4, .02, 2.6]], 14))), both(at(drum(.13, .5, 14, .16), .19, 0, -1.62, Math.PI / 2)), at(new T.BoxGeometry(.3, .1, 1.1), 0, -.2, -.3), [0, 1, 2, 3, 4].map(i => at(new T.BoxGeometry(.5, .03, .05), 0, .225, -.6 - i * .13))])
  const nose = part(roll, [dark, z(loft([[3.35, .004, .004, 0, .05], [2.7, .05, .045, 0, .03], [1.9, .11, .1, 0, 0], [1.12, .17, .15, 0, -.03, 1.4]], 18))]), glass = part(roll, [gem, at(new T.SphereGeometry(1, 20, 14), 0, .2, .62, .12, 0, 0, [.13, .15, .52])], [dark, at(new T.TorusGeometry(1, .06, 6, 30), 0, .19, .62, Math.PI / 2 + .12, 0, 0, [.145, .54, .2])])
  const flatways = (pts, t) => at(blade(pts, t, 'z'), 0, 0, 0, Math.PI / 2)
  const wing = s => { const h = new T.Group; h.position.set(s * .34, 0, -.35); roll.add(h); const P = l => l.map(([x, y]) => [x * s, y]); part(h, [cream, flatways(P([[0, .75], [.5, .3], [1.75, -.75], [1.8, -1.05], [.9, -.95], [0, -.85]]), .05)], [trim, flatways(P([[1.15, -.23], [1.75, -.75], [1.81, -1.07], [1.2, -1]]), .06), flatways(P([[.1, .7], [.5, .33], [.5, .2], [.1, .5]]), .06)], [dark, flatways(P([[.8, .06], [.93, -.05], [.95, -.96], [.8, -.95]]), .058), at(loft([[.5, .02, .02], [.35, .05, .05], [-.4, .05, .05], [-.5, .03, .03]], 10), s * 1.05, -.1, -.35, Math.PI / 2)]); return {h, s} }, wings = [wing(1), wing(-1)]
  const fin = s => { const h = new T.Group; h.position.set(s * .3, .15, -1.05); h.rotation.z = -s * .32; roll.add(h); part(h, [trim, at(blade([[.45, 0], [-.35, 1], [-.65, 1.02], [-.5, 0]], .035, 'x'))], [cream, at(blade([[.45, 0], [.12, .4], [-.52, .4], [-.5, 0]], .045, 'x'))], [dark, at(blade([[-.02, .58], [-.14, .72], [-.57, .72], [-.55, .58]], .043, 'x'))]); return h }, fins = [fin(1), fin(-1)]
  const fire = [-1, 1].map(s => { const c = new T.CylinderGeometry(.13, .01, 1, 16, 10, true); c.translate(0, -.5, 0); const m = new T.Mesh(c, new T.ShaderMaterial({uniforms: {clock, k: {value: 1}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q;varying vec3 n,e;void main(){q=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float clock,k;varying vec2 q;varying vec3 n,e;void main(){float d=1.-q.y,f=pow(abs(dot(normalize(n),normalize(e)))+.0001,1.3);gl_FragColor=vec4(mix(vec3(2.6,2.2,1.5),vec3(.3,.8,2.8),smoothstep(.02,.45,d))*f*pow(max(0.,1.-d),1.4)*(1.1+.3*cos(d*30.-clock*40.))*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})); m.rotation.x = Math.PI / 2; m.position.set(s * .19, 0, -1.85); roll.add(m); return m })
  for (const w of wings) w.h.rotation.y = w.s * .1; fire.forEach(f => f.scale.set(1, 1.9, 1))
  return {g, roll, fire}
}
