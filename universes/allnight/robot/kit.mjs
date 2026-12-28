// Shared tools for making things: shapes pulled through cross sections, worn metal, living water.
import * as T from '../vendor/three.module.min.js'
import {SEA, SEA_IN, seaA, seaB} from './sea.mjs'
export {T}
let seed = 11; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const N = 128, dots = new Float32Array(N * N).map(() => rnd())
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), t = (a, b) => dots[(a & 127) + (b & 127) * N]; return (t(i, j) * (1 - u) + t(i + 1, j) * u) * (1 - v) + (t(i, j + 1) * (1 - u) + t(i + 1, j + 1) * u) * v }
export const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.03 + 7, y * 2.03 + 3) * .27 + noise(x * 4.1 + 1, y * 4.1 + 9) * .15 + noise(x * 8.3, y * 8.3) * .08
const tex = new T.DataTexture(new Uint8Array(N * N).map((_, i) => dots[i] * 255), N, N, T.RedFormat); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true
// where the warrior is on screen, so iron in the way can thin out: x, y, distance, wide-or-tall
export const peek = {value: new T.Vector4(0, 0, -1, 1)}
export const table = {value: tex}, clock = {value: 0}
export const NOISE = `uniform sampler2D table;float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(table,(i+f+.5)/128.).r;}
float fb(vec2 p){return ns(p)*.54+ns(p*2.13+7.)*.29+ns(p*4.7+3.)*.17;}`

// ---------- shapes ----------
// each section is [height, half width, half depth, shift x, shift z, squareness, front pinch]
export const loft = (rows, n = 16, cap = true) => {
  const p = [], idx = []; for (const [y, a, b, ox = 0, oz = 0, q = 1, nose = 0] of rows) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 1 / q, X = Math.sign(c) * Math.abs(c) ** e * a, Z = Math.sign(s) * Math.abs(s) ** e * b; p.push(ox + X, y, oz + Z + (s > 0 ? nose * (1 - Math.min(1, Math.abs(X) / (a || 1))) : 0)) }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c) }
  if (cap) for (const [r, flip] of [[0, 0], [rows.length - 1, 1]]) { const k = p.length / 3, [y, , , ox = 0, oz = 0] = rows[r]; p.push(ox, y, oz); for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; flip ? idx.push(a, b, k) : idx.push(b, a, k) } }
  // rows may run up or down; turn the faces outward either way
  if (rows[0][0] < rows[rows.length - 1][0]) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g
}
// a flat outline given thickness and a sharp edge: fins, blades, plates
export const blade = (pts, thick, axis = 'x') => {
  const n = pts.length, c = pts.reduce((a, [x, y]) => [a[0] + x / n, a[1] + y / n], [0, 0]), p = [], put = (u, v, w) => axis === 'x' ? p.push(w, v, u) : p.push(u, v, w), idx = []
  for (const [x, y] of pts) put(x, y, 0); for (const s of [1, -1]) for (const [x, y] of pts) put(c[0] + (x - c[0]) * .62, c[1] + (y - c[1]) * .62, thick * s)
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i, j, i, 2 * n + j, i, 2 * n + i, 2 * n + j) } for (let i = 1; i < n - 1; i++) idx.push(n, n + i, n + i + 1, 2 * n, 2 * n + i + 1, 2 * n + i)
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g
}
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); g = g.clone().applyMatrix4(m); if (m.determinant() < 0) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } } return g }
export const both = g => [g, at(g, 0, 0, 0, 0, 0, 0, [-1, 1, 1])]
// which corners sit in the same spot: whole numbers in a table, not text, so a page opens sooner
const corners = (P, fine) => { const n = P.length / 3, Q = new Int32Array(P.length), size = 1 << Math.ceil(Math.log2(n * 2 + 2)), at_ = new Int32Array(size).fill(-1), next = new Int32Array(n).fill(-1), last = new Int32Array(n), first = new Int32Array(n)
  for (let i = 0; i < P.length; i++) Q[i] = Math.round(P[i] * fine)
  for (let v = 0; v < n; v++) { const x = Q[v * 3], y = Q[v * 3 + 1], z = Q[v * 3 + 2]; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & size - 1; let o; while ((o = at_[h]) >= 0 && (Q[o * 3] !== x || Q[o * 3 + 1] !== y || Q[o * 3 + 2] !== z)) h = h + 1 & size - 1; if (o < 0) { at_[h] = last[v] = first[v] = v } else { first[v] = o; next[last[o]] = v; last[o] = v } }
  return {first, next} }
const flat_ = gs => { let n = 0; for (const g of gs) n += (g.index ? g.index.count : g.attributes.position.count) * 3; const P = new Float32Array(n); let k = 0; for (const g of gs) { const a = g.attributes.position.array, q = g.index?.array; if (q) for (let i = 0; i < q.length; i++) { const j = q[i] * 3; P[k++] = a[j]; P[k++] = a[j + 1]; P[k++] = a[j + 2] } else { P.set(a, k); k += a.length } } return P }
// join many shapes into one, keeping hard edges hard and round parts round
export const join = (list, angle = 38) => {
  const P = flat_(list.flat(9)), limit = Math.cos(angle * Math.PI / 180), n = P.length / 9, F = new Float32Array(n * 3), big = new Float64Array(n), out = new Float32Array(P.length), {first, next} = corners(P, 2000)
  for (let f = 0; f < n; f++) { const i = f * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; big[f] = Math.sqrt(x * x + y * y + z * z); F[f * 3] = x; F[f * 3 + 1] = y; F[f * 3 + 2] = z }
  for (let v = 0; v < first.length; v++) { const f = v / 3 | 0, X = F[f * 3], Y = F[f * 3 + 1], Z = F[f * 3 + 2], a = big[f] || 1; let x = 0, y = 0, z = 0; for (let u = first[v]; u >= 0; u = next[u]) { const o = u / 3 | 0, p = F[o * 3], q = F[o * 3 + 1], r = F[o * 3 + 2]; if ((p * X + q * Y + r * Z) / (a * (big[o] || 1)) > limit) { x += p; y += q; z += r } } const m = x * x + y * y + z * z; if (!m) y = 1; const k = 1 / (m ? Math.sqrt(m) : 1); out[v * 3] = x * k; out[v * 3 + 1] = y * k; out[v * 3 + 2] = z * k }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(out, 3)); return g
}
export const drum = (r, h, n = 14, r2 = r) => new T.CylinderGeometry(r2, r, h, n)

// ---------- stuff ----------
// metal that has been out in the weather: stained, scraped and pitted by the noise table
export const metal = (color, {rough = .42, shine = .92, grain = 3, rust = '#5a2f18', worn = .5, ...more} = {}) => {
  const m = new T.MeshStandardMaterial({color, roughness: rough, metalness: shine, ...more}), u = {grain: {value: grain}, rust: {value: new T.Color(rust)}, worn: {value: worn}}
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, {table, peek}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 op;varying vec3 on_;varying vec4 scr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;on_=normal;').replace('#include <project_vertex>', '#include <project_vertex>\nscr=gl_Position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\nuniform float grain,worn;uniform vec3 rust;uniform vec4 peek;varying vec3 op;varying vec3 on_;varying vec4 scr;float grime,scrape;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(scr.w<peek.z-1.6){vec2 s_=scr.xy/scr.w-peek.xy;s_.x*=peek.w;float k_=smoothstep(.62,.26,length(s_*vec2(1.,.8)))*.86;vec2 d_=mod(floor(gl_FragCoord.xy),4.);float o_=mod(d_.x*5.+d_.y*9.+mod(d_.x*d_.y,3.)*3.,16.)/16.;if(o_<k_)discard;}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 w3=abs(on_);vec2 gp=(w3.x>w3.y&&w3.x>w3.z?op.zy:w3.y>w3.z?op.xz:op.xy)*grain;grime=fb(gp+op.zx*.21*grain);scrape=smoothstep(.62,.8,ns(gp*vec2(2.,19.)))*.5+smoothstep(.66,.86,ns(gp*7.3+4.))*.4;float r_=smoothstep(.5,.72,grime)*worn;diffuseColor.rgb=mix(diffuseColor.rgb*(.62+.7*grime),rust,r_);diffuseColor.rgb+=scrape*.07;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(grime-.5)*.5+r_*.35-scrape*.14,.12,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-r_*.75;') }
  m.customProgramCacheKey = () => 'metal'; return m
}
// water held in a shape: dark and deep inside, bright where it turns away from you, always moving
export const water = ({deep = '#04222e', lit = '#3fd8ff', glow = 1, grain = 3, flow = 1.4, alpha = 1, side = T.FrontSide, skin = ''} = {}) => new T.ShaderMaterial({
  uniforms: {table, clock, seaA, seaB, deep: {value: new T.Color(deep)}, lit: {value: new T.Color(lit)}, glow: {value: glow}, grain: {value: grain}, flow: {value: flow}, alpha: {value: alpha}, fogc: {value: new T.Color('#000')}}, transparent: alpha < 1, depthWrite: alpha >= 1 || !!skin, side,
  vertexShader: 'varying vec3 p,n,e,W;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);W=cameraPosition+q.xyz*mat3(viewMatrix);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader: `${NOISE}\n${SEA_IN}${SEA}\nvarying vec3 W;uniform float clock,glow,grain,flow,alpha;uniform vec3 deep,lit;varying vec3 p,n,e;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float f=pow(1.-abs(dot(N,normalize(e))),2.2);vec2 q=vec2(p.x+p.z,p.y)*grain;float a=fb(q+vec2(0.,clock*flow)),b=fb(q*1.7+a*2.-vec2(clock*flow*.6,0.));float v=pow(1.-abs(b-.5)*2.,7.);vec3 c=deep*(.6+a)+lit*(f*1.15+v*.75)*glow;float top=max(0.,N.y);c+=vec3(.5,.55,.6)*top*.07;c=seaLook(c,W);gl_FragColor=vec4(c,mix(alpha,1.,min(1.,f+v*.4)*step(alpha,.999)));}`
})
export const lamp = (color, k = 4) => new T.MeshBasicMaterial({color: new T.Color(color).multiplyScalar(k)})
