// The land, the sky, the water and everybody in it. All of it is drawn by code; there are no model or picture files.
import * as T from './vendor/three.module.min.js'

import {clamp, smooth, mix, hash, noise, height, TIES} from './land.mjs'
export {clamp, smooth, mix, height}
let seed = 7
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647

// one small table of chance, looked up by every shader: far quicker than working it out for each dot
const table = {value: (() => { const n = 64, d = new Uint16Array(n * n); for (let i = 0; i < n * n; i++) d[i] = T.DataUtils.toHalfFloat(hash(i % n, Math.floor(i / n))); const t = new T.DataTexture(d, n, n, T.RedFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t })()}
const tab = (x, y) => hash(x & 63, y & 63), ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(tab(i, j), tab(i + 1, j), u), mix(tab(i, j + 1), tab(i + 1, j + 1), u), v) }
const fb = (x, y) => ns(x, y) * .5 + ns(x * 2.03 + 7, y * 2.03 + 7) * .27 + ns(x * 4.1 + 3, y * 4.1 + 3) * .15 + ns(x * 8.3, y * 8.3) * .08 // the same table, for the plants
const NOISE = `uniform sampler2D table;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(table,(i+f+.5)/64.).r;}
float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08;}`
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
export const SUN = new T.Vector3(-.5, .34, -.8).normalize()

// ---------- seen from space ----------
export const makeSpace = small => {
  const scene = new T.Scene, u = {table, green: {value: 0}, time: {value: 0}, sun: {value: new T.Vector3(-.75, .45, .55).normalize()}}
  const planet = new T.Mesh(new T.SphereGeometry(10, 96, 64), new T.ShaderMaterial({uniforms: u, vertexShader: 'varying vec3 n,p,w;void main(){p=normalize(position);n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float green,time;uniform vec3 sun;varying vec3 n,p,w;${NOISE}
    float s3(vec3 q){vec3 a=pow(abs(normalize(p)),vec3(3.));a/=a.x+a.y+a.z;return fb(q.xy*2.6+9.)*a.z+fb(q.yz*2.6+4.)*a.x+fb(q.zx*2.6+18.)*a.y;}
    void main(){vec3 v=normalize(cameraPosition-w);float h=s3(p*1.7),d=s3(p*vec3(3.,7.,3.)+h*3.);
    vec3 dry=mix(vec3(.24,.06,.02),vec3(.74,.31,.07),smoothstep(.34,.62,h));dry=mix(dry,vec3(.90,.55,.18),smoothstep(.48,.7,d)*.75);
    float vein=smoothstep(.035,.0,abs(s3(p*2.6+5.)-.47));dry*=1.-vein*.6;
    vec3 wet=mix(vec3(.03,.15,.04),vec3(.22,.36,.07),smoothstep(.36,.6,h));wet=mix(wet,vec3(.01,.20,.32),max(vein,smoothstep(.43,.38,h)));
    float reach=smoothstep(green*2.3-.35,green*2.3-.6,distance(p,normalize(vec3(.1,.25,1.))));vec3 c=mix(dry,wet,reach*step(.001,green));
    float l=smoothstep(-.18,.95,dot(n,sun));c*=mix(vec3(.02,.02,.05),vec3(1.12,1.,.86),pow(l,1.35));
    float cl=smoothstep(.54,.68,s3(p*2.2+vec3(time*.006,0.,0.)));c=mix(c,mix(vec3(.95,.62,.3),vec3(1.,.97,.92),green)*l,cl*mix(.22,.6,green));
    float rim=pow(1.-max(dot(n,v),0.),2.6);c+=mix(vec3(1.,.55,.22),vec3(.4,.8,.95),green)*rim*(l+.06)*1.1;gl_FragColor=vec4(c,1.);${END}}`}))
  const air = new T.Mesh(new T.SphereGeometry(10.9, 64, 48), new T.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float green;uniform vec3 sun;varying vec3 n,w;void main(){float r=pow(clamp(dot(normalize(w-cameraPosition),n)*1.9,0.,1.),2.4);gl_FragColor=vec4(mix(vec3(1.,.5,.18),vec3(.35,.75,1.),green)*r*smoothstep(-.5,.8,dot(n,sun)),r);${END}}`}))
  const N = small ? 900 : 1800, at = new Float32Array(N * 3), size = new Float32Array(N)
  for (let i = 0; i < N; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - z * z); at.set([r * Math.cos(a) * 300, z * 300, r * Math.sin(a) * 300], i * 3); size[i] = .8 + rnd() ** 6 * 4 }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('size', new T.BufferAttribute(size, 1))
  const stars = new T.Points(g, new T.ShaderMaterial({uniforms: {dpr: {value: 1}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'uniform float dpr;attribute float size;varying float s;void main(){s=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(size+1.)*dpr;}', fragmentShader: `varying float s;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d)*clamp(s*.45,.25,1.);gl_FragColor=vec4(vec3(1.,.93,.84)*a,a);${END}}`}))
  const deep = new T.Mesh(new T.SphereGeometry(400, 24, 16), new T.ShaderMaterial({uniforms: u, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;${NOISE}void main(){vec3 v=normalize(d);float b=fb(v.xy*3.+v.z*2.),k=smoothstep(.34,.0,abs(v.y*.8+v.x*.45+.12+(b-.5)*.5));vec3 c=mix(vec3(.010,.007,.016),vec3(.10,.035,.045),k*smoothstep(.3,.75,b));c+=vec3(.12,.06,.02)*k*smoothstep(.5,.85,fb(v.xy*7.+3.));gl_FragColor=vec4(c,1.);${END}}`})); deep.renderOrder = -2
  scene.add(deep, stars, planet, air)
  // threads of light left by the jets that fight above it
  const threads = []
  for (let i = 0; i < 6; i++) {
    const tilt = new T.Euler(rnd() * 1.5 - .5, rnd() * 6, rnd() * 1.6 - .8), pts = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * 2.6; pts.push(new T.Vector3(Math.cos(a) * (11.3 + i * .16), Math.sin(a * 3 + i) * .5, Math.sin(a) * (11.3 + i * .16))) }
    const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, .03 + rnd() * .02, 5), new T.ShaderMaterial({uniforms: {time: u.time, off: {value: rnd() * 9}, tint: {value: new T.Color(i % 2 ? '#ffd27a' : '#9fe8ff')}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying float k;void main(){k=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float time,off;uniform vec3 tint;varying float k;void main(){float h=fract(time*.07+off),d=h-k;float a=d>0.?exp(-d*4.):0.;a+=smoothstep(.012,0.,abs(d))*2.;gl_FragColor=vec4(tint*a*2.4,a);${END}}`}))
    m.rotation.copy(tilt); threads.push(m); scene.add(m)
  }
  return {scene, u, planet, stars, step: t => { u.time.value = t; planet.rotation.y = t * .012 }}
}

// ---------- on the ground ----------
export const makeLand = small => {
  const scene = new T.Scene, u = {table, time: {value: 0}, green: {value: 0}, flow: {value: 0}, level: {value: -4}, fogc: {value: new T.Color}, fogd: {value: .0085}, wet: {value: 0}, sun: {value: SUN}, burst: {value: 0}}
  scene.fog = new T.FogExp2('#e8a860', .0085)
  const sun = new T.DirectionalLight('#ffd9a0', 3.4), sky = new T.HemisphereLight('#ffd9a8', '#a0592c', 1.25)
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 1536, small ? 1024 : 1536); Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05
  scene.add(sun, sun.target, sky)

  // the sky
  const dome = new T.Mesh(new T.SphereGeometry(420, 32, 20), new T.ShaderMaterial({uniforms: u, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform float time,wet;uniform vec3 sun,fogc;varying vec3 d;${NOISE}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);
    vec3 top=mix(vec3(.30,.16,.24),vec3(.05,.22,.46),wet),mid=mix(vec3(.90,.45,.20),vec3(.30,.62,.74),wet);
    vec3 c=mix(fogc,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.75,y));
    c+=vec3(1.,.62,.28)*pow(s,9.)*.55+vec3(1.,.85,.6)*pow(s,90.)*.9+vec3(1.,.95,.85)*smoothstep(.9988,.9993,s)*5.;
    vec2 q=v.xz/(v.y+.16);float f=fb(q*1.1+vec2(time*.006,0.)),k=smoothstep(.5,.78,f)*smoothstep(.02,.2,v.y);
    float e=ns(q*1.1+sun.xz*.12+vec2(time*.006,0.))*.6+f*.4;vec3 lit=mix(vec3(1.,.72,.42),vec3(1.,.93,.86),wet),dark=mix(vec3(.55,.28,.24),vec3(.55,.62,.72),wet);
    c=mix(c,mix(lit,dark,smoothstep(.45,.85,e))*(1.+s*.5),k*.85);gl_FragColor=vec4(c,1.);${END}}`}))
  dome.renderOrder = 1; scene.add(dome)

  // sand that turns green from the well outward
  const seg = small ? 170 : 240, geo = new T.PlaneGeometry(330, 330, seg, seg); geo.rotateX(-Math.PI / 2)
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) / 165, z = p.getZ(i) / 165; x = 165 * x * (.35 + .65 * x * x); z = 165 * z * (.35 + .65 * z * z); p.setXYZ(i, x, height(x, z), z) } geo.computeVertexNormals() } // finer near the well
  const earth = new T.MeshLambertMaterial({color: '#ffffff'})
  earth.onBeforeCompile = s => {
    Object.assign(s.uniforms, {table, time: u.time, green: u.green, level: u.level})
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp,wn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;wn=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wp,wn;uniform float time,green,level;${NOISE}`).replace('#include <color_fragment>', `
      float r=length(wp.xz),up=normalize(wn).y,n1=fb(wp.xz*.11),n2=ns(wp.xz*2.7),n3=ns(wp.xz*9.);
      vec3 sand=mix(vec3(.60,.27,.10),vec3(.90,.55,.24),smoothstep(.25,.7,n1));float rip=sin(wp.x*1.7+wp.z*3.1+n1*16.)*.5+.5;sand*=.93+rip*.1*smoothstep(.93,.99,up)+n3*.05;
      vec3 rock=mix(vec3(.42,.15,.07),vec3(.74,.36,.16),smoothstep(.3,.7,ns(vec2(wp.y*.9,n1*3.))));vec3 c=mix(rock,sand,smoothstep(.72,.9,up));
      float bed=smoothstep(-.35,-1.5,wp.y);c=mix(c,vec3(.36,.18,.10)*(.7+.5*smoothstep(.03,.1,abs(ns(wp.xz*.9)-.5))),bed);
      float g=smoothstep(green,green-9.,r+n1*16.-6.)*smoothstep(.66,.86,up)*(1.-smoothstep(12.,22.,wp.y)*.6);
      vec3 grass=mix(vec3(.09,.24,.05),vec3(.36,.50,.11),smoothstep(.2,.8,n1+n2*.3-.1));c=mix(c,grass*(.85+n3*.25),g*.94*(1.-bed*.7));
      float edge=smoothstep(3.5,0.,abs(green-5.-(r+n1*16.-6.)))*step(1.,green)*(1.-smoothstep(70.,110.,green));c+=vec3(.55,.9,.35)*edge*.35;
      c*=mix(1.,.62,smoothstep(level+.5,level,wp.y));diffuseColor.rgb=c;`)
  }
  const ground = new T.Mesh(geo, earth); ground.receiveShadow = true; scene.add(ground)

  // water: it follows the riverbeds because the land is cut below its level
  const wgeo = new T.RingGeometry(3, 150, small ? 72 : 110, small ? 50 : 80); wgeo.rotateX(-Math.PI / 2)
  const water = new T.Mesh(wgeo, new T.ShaderMaterial({uniforms: u, transparent: true, vertexShader: 'uniform float time,level;varying vec3 w;void main(){vec3 p=position;float r=length(p.xz);p.y=level+sin(r*1.5-time*3.)*.05*exp(-r*.04)+sin(p.x*.8+time)*.03;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float time,flow,fogd;uniform vec3 sun,fogc;varying vec3 w;${NOISE}
    void main(){float r=length(w.xz);float edge=r+fb(w.xz*.3)*8.-4.;if(edge>flow)discard;vec3 v=normalize(cameraPosition-w);vec2 dir=normalize(w.xz);
    vec2 q=w.xz*.9-dir*time*1.8;float a=ns(q*1.3),b=ns(q*2.7+4.),c1=ns(q*1.3+vec2(.2,0.)),c2=ns(q*1.3+vec2(0.,.2));
    vec3 n=normalize(vec3((a-c1)*1.1,1.,(a-c2)*1.1));float f=pow(1.-max(dot(n,v),0.),3.);vec3 ref=reflect(-v,n);
    vec3 c=mix(vec3(.02,.30,.34),vec3(.55,.78,.84),clamp(f+.12,0.,1.));c+=vec3(1.,.78,.48)*pow(max(dot(ref,sun),0.),70.)*2.2;c+=smoothstep(.72,.86,b*.6+a*.45)*.22;
    c=mix(c,vec3(.92,1.,1.),smoothstep(3.5,0.,flow-edge)*.7+smoothstep(6.5,3.,r)*.35);float d=distance(cameraPosition,w);c=mix(c,fogc,1.-exp(-fogd*fogd*d*d));gl_FragColor=vec4(c,.9);${END}}`}))
  scene.add(water)

  const stone = new T.MeshLambertMaterial({color: '#c98d5a'}), dark = new T.MeshLambertMaterial({color: '#7b4526'})
  const lump = (s, d = 2) => { const g = new T.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x * 1.7 + s, y * 1.7 + z * 1.3 + s) - .5) * .42; p.setXYZ(i, x * k, y * k, z * k) } g.computeVertexNormals(); return g }
  const fuse = to => { // many still pieces of one color become one object
    const sets = new Map; for (const o of [...to.children]) if (o.isMesh && (o.material === stone || o.material === dark)) { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix); if (!sets.has(o.material)) sets.set(o.material, []); sets.get(o.material).push(g.index ? g.toNonIndexed() : g); to.remove(o) }
    for (const [m, list] of sets) { const g = new T.BufferGeometry; for (const k of ['position', 'normal']) { const all = new Float32Array(list.reduce((n, q) => n + q.attributes[k].array.length, 0)); let at = 0; for (const q of list) { all.set(q.attributes[k].array, at); at += q.attributes[k].array.length } g.setAttribute(k, new T.BufferAttribute(all, 3)) } const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o) }
  }
  const add = (g, m, x, y, z, sx = 1, sy = sx, sz = sx, to = scene) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; to.add(o); return o }

  // the well: round stones, and a cap held down by five threads
  for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) { const a = (i + row * .5) / 13 * 6.2832, r = 3.1 - row * .12; const o = add(lump(i * 3 + row, 1), row === 2 ? stone : i % 3 ? stone : dark, Math.cos(a) * r, -1.2 + row * 1.15, Math.sin(a) * r, .92, .72, .72); o.rotation.y = -a + Math.PI / 2 }
  const cap = new T.Group; cap.position.y = 2; scene.add(cap)
  { const prof = [[0, .62], [1.2, .58], [2.5, .34], [3.05, 0], [2.7, -.3], [0, -.34]].map(p => new T.Vector2(...p)); const top = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(24), 40), new T.MeshLambertMaterial({color: '#a9683a', side: T.DoubleSide})); top.castShadow = top.receiveShadow = true; cap.add(top)
    const ring = new T.Mesh(new T.TorusGeometry(1.5, .09, 10, 48), new T.MeshLambertMaterial({color: '#ffd27a', emissive: '#ff9d2e', emissiveIntensity: 1.6})); ring.rotation.x = Math.PI / 2; ring.position.y = .56; cap.add(ring); cap.userData.ring = ring }

  // the five threads and the stones they are tied to
  const ties = TIES.map(({a, x, z}, i) => {
    const y = height(x, z), post = new T.Group; post.position.set(x, y, z); post.rotation.y = -a + Math.PI / 2; scene.add(post)
    add(lump(60 + i * 5, 3), stone, 0, 1.4, 0, .85, 2.2, .7, post); add(lump(90 + i, 2), dark, .7, .1, .3, .8, .5, .7, post); add(lump(80 + i, 2), dark, -.7, 0, -.2, .6, .5, .6, post); fuse(post)
    const from = new T.Vector3(Math.cos(a) * 2.6, 2.3, Math.sin(a) * 2.6), to = new T.Vector3(x - Math.cos(a) * .5, y + 2.7, z - Math.sin(a) * .5), curve = new T.LineCurve3(from, to)
    const uu = {time: u.time, pull: {value: 0}, cut: {value: 0}, k: {value: i}}
    const vs = 'uniform float time,pull,cut,k;varying float a;void main(){a=uv.x;vec3 p=position;float b=sin(a*3.1416);p.y+=b*(sin(time*(2.+k*.3))*.05-(1.-pull)*.35);p+=normal*b*sin(time*46.+a*18.)*pull*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}'
    const line = (rad, br, al) => { const m = new T.Mesh(new T.TubeGeometry(curve, 40, rad, 6), new T.ShaderMaterial({uniforms: uu, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: vs, fragmentShader: `uniform float time,pull,cut;varying float a;void main(){if(a>1.-cut)discard;float s=.7+.3*sin(a*30.-time*5.);vec3 c=mix(vec3(1.,.62,.18),vec3(.6,1.,1.),pull);gl_FragColor=vec4(c*${br}*s*(1.+pull),${al});${END}}`})); m.frustumCulled = false; scene.add(m); return m }
    const parts = [line(.055, '2.2', '1.'), line(.2, '.38', '.4')], mark = glow('#ffc45a', 4); mark.position.copy(to); scene.add(mark)
    return {a, x, z, y, u: uu, parts, mark, post, grip: to, pull: 0, loose: false}
  })

  // dry scrub that was waiting, grass, flowers and round trees that come with the water
  const spots = (n, lo, hi, ok = () => true, near = .5) => { const out = []; for (let k = 0; out.length < n && k < n * 12; k++) { const a = rnd() * 6.2832, r = lo + (hi - lo) * rnd() ** near, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z); if (y > -.45 && ok(x, z, y)) out.push([x, y, z, r]) } return out }
  const plant = (g, colors, list, size, sway) => {
    const n = list.length, ig = new T.InstancedBufferGeometry; ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); const at = new Float32Array(n * 4), va = new Float32Array(n * 4)
    list.forEach((p, i) => { at.set([p[0], p[1] - .04, p[2], p[3] + fb(p[0] * .11, p[2] * .11) * 16 - 6], i * 4); va.set([rnd() * 6.2832, size * (.6 + rnd() * .8), rnd(), rnd()], i * 4) }); ig.setAttribute('at', new T.InstancedBufferAttribute(at, 4)); ig.setAttribute('va', new T.InstancedBufferAttribute(va, 4)); ig.instanceCount = n
    const m = new T.Mesh(ig, new T.ShaderMaterial({side: T.DoubleSide, uniforms: {...u, c1: {value: new T.Color(colors[0])}, c2: {value: new T.Color(colors[1])}, c3: {value: new T.Color(colors[2] || colors[1])}, sway: {value: sway}}, vertexShader: `uniform float time,green,sway;attribute vec4 at,va;varying float h,v,d;varying vec3 nn;
      void main(){float g=smoothstep(0.,9.,green-7.-at.w-va.w*5.);g=g*(1.+sin(g*3.1416)*.35);vec3 p=position*va.y*g;float c=cos(va.x),s=sin(va.x);p.xz=mat2(c,-s,s,c)*p.xz;nn=normal;nn.xz=mat2(c,-s,s,c)*nn.xz;h=clamp(uv.y,0.,1.);v=va.z;
      float w=sin(time*1.7+at.x*.35+at.z*.22)+.5*sin(time*3.1+at.x);p.xz+=vec2(.8,.4)*w*sway*h*h*va.y;vec4 q=viewMatrix*vec4(p+at.xyz,1.);d=length(q.xyz);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 c1,c2,c3,fogc,sun;uniform float fogd;varying float h,v,d;varying vec3 nn;void main(){vec3 c=mix(c1,mix(c2,c3,v),h);c*=.78+.5*max(dot(normalize(nn),sun),0.)+h*.22;c=mix(c,fogc,1.-exp(-fogd*fogd*d*d));gl_FragColor=vec4(c,1.);${END}}`})); m.frustumCulled = false; scene.add(m); return m
  }
  const blade = (() => { const g = new T.BufferGeometry, P = [], U = [], N = [], I = []; for (let b = 0; b < 2; b++) { const a = b * 1.9, c = Math.cos(a), s = Math.sin(a), o = P.length / 3; for (const [x, y] of [[-.055, 0], [.055, 0], [-.04, .5], [.04, .5], [0, 1]]) { P.push(x * c + y * y * .3 * s, y * (1 - b * .16), x * s - y * y * .3 * c); U.push(x, y); N.push(s * .4, .9, -c * .4) } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4) } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g })()
  plant(blade, ['#2c5a16', '#8fb535', '#c9cf52'], spots(small ? 9000 : 15000, 8.7, small ? 46 : 58, undefined, .85), small ? 1 : .9, .22)
  const petal = (() => { const g = new T.SphereGeometry(.16, 7, 5); g.scale(1, .7, 1); g.translate(0, .72, 0); const p = g.attributes.uv; for (let i = 0; i < p.count; i++) p.setXY(i, 0, 1); return g })()
  plant(petal, ['#ff7a4d', '#ff8a5c', '#fff0c4'], spots(small ? 500 : 1300, 9, 55), 1, .2)
  const grove = spots(small ? 34 : 60, 19, 84, (x, z) => Math.hypot(x - 13, z + 22) > 8 && Math.hypot(x + 13, z + 22) > 8 && !(Math.abs(x) < 9 && z > 0)), LEAF = 4
  const trunk = new T.CylinderGeometry(.13, .28, 1, 7); trunk.translate(0, .5, 0)
  const trunks = new T.InstancedMesh(trunk, new T.MeshLambertMaterial({color: '#8a5a34'}), grove.length), leaves = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({color: '#fff'}), grove.length * LEAF)
  for (const m of [trunks, leaves]) { m.castShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m) }
  const trees = grove.map(([x, y, z, r], i) => {
    const tall = 2.4 + rnd() * 2.4, c = new T.Color().setHSL(.22 + rnd() * .1, .5, .3 + rnd() * .12), puffs = []
    for (let k = 0; k < LEAF; k++) { const q = 1.05 + rnd() * .7; puffs.push([(rnd() - .5) * 2, tall + (rnd() - .3) * 1.4, (rnd() - .5) * 2, q]); leaves.setColorAt(i * LEAF + k, c) }
    return {x, y: y - .1, z, tall, puffs, r: r + noise(x, z) * 8, s: .8 + rnd() * .5, k: -1}
  })
  const tm = new T.Matrix4
  // a tree springs up when the green reaches it; once grown it costs nothing more
  const growTrees = green => { let any = false; trees.forEach((t, i) => { const k = clamp((green - t.r - 9) / 16); if (k === t.k) return; t.k = k; any = true; const e = Math.max(.0001, k <= 0 ? 0 : (1 - (1 - k) ** 3 * Math.cos(k * 7)) * t.s); tm.makeScale(e, e * t.tall, e).setPosition(t.x, t.y, t.z); trunks.setMatrixAt(i, tm); t.puffs.forEach((q, n) => { tm.makeScale(q[3] * e, q[3] * .82 * e, q[3] * e).setPosition(t.x + q[0] * e, t.y + q[1] * e, t.z + q[2] * e); leaves.setMatrixAt(i * LEAF + n, tm) }) }); if (any) { trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true; trunks.visible = leaves.visible = green > 20 } }
  for (const [x, y, z] of spots(26, 12, 72)) { const s = .3 + rnd() * .9; add(lump(rnd() * 90, 2), rnd() < .5 ? stone : dark, x, y, z, s * 1.4, s * .8, s).rotation.y = rnd() * 6 }
  fuse(scene)

  // the burst: a column and thousands of drops
  const col = new T.Mesh(new T.CylinderGeometry(1.5, 2.1, 1, 28, 20, true), new T.ShaderMaterial({uniforms: {...u, tall: {value: 0}}, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'uniform float time,tall;varying vec2 q;varying vec3 n;void main(){q=uv;n=normalize(normalMatrix*normal);vec3 p=position;float y=uv.y;p.xz*=.8+y*y*.5+sin(y*9.-time*9.)*.06;p.y=-1.4+y*tall;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float time;varying vec2 q;varying vec3 n;${NOISE}void main(){float a=fb(vec2(q.x*14.,q.y*5.-time*3.4)),e=1.-abs(n.z);vec3 c=mix(vec3(.18,.62,.72),vec3(.95,1.,1.),smoothstep(.35,.65,a)+e*.4);gl_FragColor=vec4(c,(.45+a*.5)*smoothstep(1.,.62,q.y));${END}}`})); col.visible = false; col.frustumCulled = false; scene.add(col)
  const D = small ? 1100 : 2600, dv = new Float32Array(D * 4), dg = new T.BufferGeometry; for (let i = 0; i < D; i++) { const a = rnd() * 6.2832, s = 1.2 + rnd() * rnd() * 7; dv.set([Math.cos(a) * s, 15 + rnd() * 7, Math.sin(a) * s, rnd()], i * 4) }
  dg.setAttribute('position', new T.BufferAttribute(new Float32Array(D * 3), 3)); dg.setAttribute('v', new T.BufferAttribute(dv, 4))
  const drops = new T.Points(dg, new T.ShaderMaterial({uniforms: {...u, power: {value: 0}, dpr: {value: 1}}, transparent: true, depthWrite: false, vertexShader: 'uniform float time,power,dpr;attribute vec4 v;varying float a;void main(){float life=3.3,t=fract(time/life+v.w)*life;float s=sqrt(max(power,0.));vec3 p=vec3(v.x*t,1.5+v.y*s*t-6.5*t*t,v.z*t);a=step(.02,power)*smoothstep(-1.2,0.,p.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(26.,(1.+fract(v.w*37.)*1.6)*dpr*95./-q.z);}',
    fragmentShader: `varying float a;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5||a<.05)discard;float hi=smoothstep(.2,0.,length(p+vec2(.13,.15)));vec3 c=mix(vec3(.75,.95,1.),vec3(.2,.62,.74),smoothstep(.1,.5,d))+hi*.8;gl_FragColor=vec4(c,a*.85*smoothstep(.5,.38,d));${END}}`})); drops.frustumCulled = false; scene.add(drops)

  // the two doors
  const door = (x, z, a, b, kind) => {
    const g = new T.Group, y = height(x, z); g.position.set(x, y, z); g.lookAt(0, y, 12); scene.add(g)
    for (let i = 0; i < 15; i++) { const t = i / 14 * Math.PI * 1.24 - .377, o = add(lump(120 + i + x, 2), i % 4 ? stone : dark, Math.cos(t) * 3.5, 3 + Math.sin(t) * 3.5, 0, .72, .62, .8, g); o.rotation.z = t }
    fuse(g)
    const m = new T.Mesh(new T.CircleGeometry(3.25, 48), new T.ShaderMaterial({uniforms: {table, time: u.time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}, kind: {value: kind}, open: {value: 0}}, transparent: true, side: T.DoubleSide, vertexShader: 'varying vec2 p;void main(){p=position.xy/3.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time,kind,open;uniform vec3 a,b;varying vec2 p;${NOISE}void main(){float r=length(p);if(r>open)discard;vec3 c;if(kind<.5){float f=fb(p*2.2+vec2(time*.12,0.));c=mix(b,a,smoothstep(-.7,.8,p.y));c=mix(c,vec3(1.,.96,.9),smoothstep(.45,.75,f)*.85);float l=abs(p.y-.15-p.x*.35);c+=vec3(1.,.9,.7)*smoothstep(.02,0.,l)*smoothstep(.0,.8,fract(p.x*.5-time*.35))*1.4;}
      else{float h=fb(vec2(p.x*2.+time*.5,1.))*.5-.35,h2=fb(vec2(p.x*3.+time*1.1,5.))*.4-.62;c=mix(vec3(1.,.8,.45),a,smoothstep(-.2,.9,p.y));c+=vec3(1.,.9,.6)*smoothstep(.2,.17,length(p-vec2(.25,.32)));if(p.y<h)c=b*.75;if(p.y<h2)c=b*.38;}
      c+=smoothstep(open-.14,open,r)*vec3(1.,.8,.5)*.9;gl_FragColor=vec4(c,1.);${END}}`})); m.position.y = 3; g.add(m); g.scale.setScalar(.001); g.visible = false
    return {g, m, x, z, y}
  }
  const doors = {sky: door(-13, -22, '#2f7fc4', '#ffc58a', 0), ground: door(13, -22, '#ef8b43', '#b5562a', 1)}

  // jets, and the threads they leave
  const jets = [0, 1, 2, 3, 4].map(i => {
    const g = new T.Group, body = new T.MeshLambertMaterial({color: i ? '#e9dfd2' : '#ff7a2e', emissive: i ? '#4a4038' : '#c2410c', emissiveIntensity: .55}), trim = new T.MeshLambertMaterial({color: i ? '#5b7f94' : '#fff1dc', emissive: i ? '#1d2b33' : '#7a6a58', emissiveIntensity: .7})
    const hull = new T.Mesh(new T.SphereGeometry(1, 14, 10), body); hull.scale.set(.42, .36, 2.3); g.add(hull)
    const fin = new T.Shape; fin.moveTo(0, .9); fin.quadraticCurveTo(1.6, -.2, 2.5, -1.1); fin.quadraticCurveTo(1.4, -1.15, 0, -.9); const fg = new T.ExtrudeGeometry(fin, {depth: .08, bevelEnabled: false}); fg.rotateX(Math.PI / 2)
    for (const s of [1, -1]) { const w = new T.Mesh(fg, trim); w.scale.x = s; w.rotation.z = s * .12; w.material.side = T.DoubleSide; g.add(w); const t = new T.Mesh(fg, body); t.scale.set(s * .36, 1, .45); t.position.z = 1.7; t.rotation.z = s * .9; g.add(t) }
    const fire = glow(i % 2 ? '#8fe6ff' : '#ffc06a', 3); fire.position.z = 2.5; g.add(fire); g.scale.setScalar(1.7); scene.add(g)
    const L = 70, pos = new Float32Array(L * 6), a = new Float32Array(L * 2), idx = []; for (let k = 0; k < L; k++) { a[k * 2] = a[k * 2 + 1] = 1 - k / L; if (k < L - 1) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2) }
    const tg = new T.BufferGeometry; tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('a', new T.BufferAttribute(a, 1)); tg.setIndex(idx)
    const trail = new T.Mesh(tg, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {c: {value: new T.Color(i % 2 ? '#8fe0ff' : '#ffc878')}}, vertexShader: 'attribute float a;varying float k;void main(){k=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c*k*k*.9,k);${END}}`})); trail.frustumCulled = false; scene.add(trail)
    return {g, trail, pts: Array.from({length: L}, () => new T.Vector3), i, fresh: true, t: 0}
  })
  const path = (i, t, v) => { const a = t * (.17 + i * .012) + i * 1.3; return v.set(Math.sin(a) * (62 + i * 9) + Math.sin(a * 2.3 + i) * 16, 44 + i * 6 + Math.sin(a * 1.7 + i * 2) * 11, Math.cos(a * 1.15) * (58 + i * 7) - 34) }
  const p1 = new T.Vector3, p0 = new T.Vector3, p2 = new T.Vector3, up = new T.Vector3, mat = new T.Matrix4
  let salute = -1
  const pass = (t, v) => v.set(-150 + t * 62, 15 + (t - 2.6) ** 2 * 3.4, -26 + Math.sin(t * .8) * 9)
  const fly = (t, dt) => {
    if (salute >= 0) { salute += dt; if (salute > 6.2) { salute = -1; jets[0].fresh = true } }
    for (const j of jets) {
      const f = j.i === 0 && salute >= 0 ? (s, v) => pass(salute + s, v) : (s, v) => path(j.i, t + s, v)
      f(-.25, p0); f(0, p1); f(.25, p2); const to = p2.clone().sub(p0).normalize(), turn = p2.clone().add(p0).addScaledVector(p1, -2).multiplyScalar(16)
      up.set(0, 9, 0).add(turn).normalize(); if (j.i === 0 && salute > 1.7 && salute < 3.5) up.applyAxisAngle(to, smooth(1.7, 3.5, salute) * 6.2832) // Crafty Fox rolls to say hello
      mat.lookAt(p1, p2, up); j.g.quaternion.setFromRotationMatrix(mat); j.g.position.copy(p1)
      if (j.fresh) { j.pts.forEach(q => q.copy(p1)); j.fresh = false } else if ((j.t += dt) > .045) { j.t = 0; j.pts.pop(); j.pts.unshift(p1.clone()) } else j.pts[0].copy(p1)
      const a = j.trail.geometry.attributes.position; j.pts.forEach((q, k) => { a.setXYZ(k * 2, q.x, q.y + .16, q.z); a.setXYZ(k * 2 + 1, q.x, q.y - .16, q.z) }); a.needsUpdate = true
    }
  }

  const dry = {fog: new T.Color('#e79a50'), sun: new T.Color('#ffcf90'), sky: new T.Color('#ffcf9c'), low: new T.Color('#9a5227')}, wet = {fog: new T.Color('#f3cf9f'), sun: new T.Color('#fff0d2'), sky: new T.Color('#bfe4ee'), low: new T.Color('#58702c')}
  const mood = k => { u.wet.value = k; scene.fog.color.lerpColors(dry.fog, wet.fog, k); u.fogc.value.copy(scene.fog.color); u.fogd.value = scene.fog.density = mix(.0088, .0052, k); sun.color.lerpColors(dry.sun, wet.sun, k); sky.color.lerpColors(dry.sky, wet.sky, k); sky.groundColor.lerpColors(dry.low, wet.low, k) }
  mood(0)
  return {scene, u, sun, cap, ties, growTrees, col, drops, doors, mood, fly, salute: () => { salute = 0; jets[0].fresh = true }}
}

// ---------- small things ----------
let dot
export function glow(color, size) {
  if (!dot) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); dot = new T.CanvasTexture(c) }
  const s = new T.Sprite(new T.SpriteMaterial({map: dot, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending})); s.scale.setScalar(size); return s
}
const ball = new T.SphereGeometry(1, 24, 18)
const part = (to, m, x, y, z, sx, sy = sx, sz = sx) => { const o = new T.Mesh(ball, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; to.add(o); return o }

// you: one drop of light with two eyes
export const makeDrop = color => {
  const g = new T.Group, b = new T.Group; g.add(b)
  const skin = new T.MeshPhongMaterial({color, shininess: 110, specular: '#cfffff', emissive: color, emissiveIntensity: .32})
  const geo = new T.SphereGeometry(1, 36, 28), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .2) { const k = 1 - smooth(.2, 1.05, y) * .45; p.setXYZ(i, p.getX(i) * k, y * (1 + smooth(.4, 1, y) * .38), p.getZ(i) * k) } } geo.computeVertexNormals()
  const body = new T.Mesh(geo, skin); body.scale.setScalar(.8); body.position.y = .76; body.castShadow = true; b.add(body)
  const ink = new T.MeshLambertMaterial({color: '#17202a'}), white = new T.MeshBasicMaterial({color: '#fff'}), eyes = []
  for (const s of [-1, 1]) { const e = part(b, ink, s * .27, .86, .7, .12, .17, .08); part(e, white, .3, .4, .75, .32, .26, .3); eyes.push(e) }
  const halo = glow(color, 3.6); halo.material.opacity = .35; halo.position.y = .8; g.add(halo)
  return {g, b, eyes, hop: 0, sq: 0, sv: 0}
}

// ---------- ICUFox ----------
// Flat planes like folded paper, one great eyepiece, tall ears with one bent, a yellow scarf, and a three-wheeled scout. Drawn fresh for this place.
const flat = (color, more = {}) => new T.MeshLambertMaterial({color, flatShading: true, side: T.DoubleSide, ...more})
const planes = tris => { const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(2), 3)); g.computeVertexNormals(); return g }
const mirror = tris => [...tris, ...tris.map(t => t.map(([x, y, z]) => [-x, y, z]).reverse())]
export const makeFox = () => {
  const fur = flat('#e0752e'), deep = flat('#b9521c'), cream = flat('#f7e8cd'), ink = flat('#2b2320'), gold = flat('#f4bd37'), steel = flat('#6a625b'), tread = flat('#5a4a40'), rust = flat('#cf5f28'), patch = flat('#d9cdb8'), lamp = new T.MeshBasicMaterial({color: '#fff3c4'})
  const g = new T.Group, b = new T.Group; g.add(b); const put = (to, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; to.add(o); return o }
  const bar = (p, q, r, m, to = b) => { const a = new T.Vector3(...p), c = new T.Vector3(...q), o = put(to, new T.CylinderGeometry(r, r, a.distanceTo(c), 7), m); o.position.copy(a).add(c).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.sub(a).normalize()); return o }
  // the scout: a narrow wedge, patched
  const N = [0, .82, 2.3], side = [[N, [.42, 1.02, .9], [.36, .5, 1]], [N, [0, 1.3, .8], [.42, 1.02, .9]], [N, [.36, .5, 1], [0, .42, 1]], [[.42, 1.02, .9], [0, 1.3, .8], [.62, 1.1, -1]], [[0, 1.3, .8], [0, 1.24, -1.1], [.62, 1.1, -1]], [[.42, 1.02, .9], [.62, 1.1, -1], [.36, .5, 1]], [[.36, .5, 1], [.62, 1.1, -1], [.5, .5, -1.1]], [[.62, 1.1, -1], [0, 1.24, -1.1], [.4, .85, -1.6]], [[.62, 1.1, -1], [.4, .85, -1.6], [.5, .5, -1.1]], [[0, 1.24, -1.1], [0, .85, -1.6], [.4, .85, -1.6]]]
  put(b, planes(mirror(side)), rust); put(b, planes([[[.13, 1.21, 1.05], [.36, 1.1, .55], [.05, 1.31, .5]], [[-.44, 1.0, .7], [-.56, 1.07, -.3], [-.47, .75, .3]], [[.57, 1.0, -.2], [.64, 1.06, -.8], [.52, .72, -.5]]].map(t => t.map(([x, y, z]) => [x * 1.03, y + .02, z]))), patch)
  const tire = new T.TorusGeometry(.5, .24, 6, 13), knob = new T.BoxGeometry(.5, .14, .15), hub = new T.CylinderGeometry(.24, .24, .4, 6), wheels = []
  for (const [x, z, s] of [[0, 2.35, .9], [-1.18, -.95, 1.12], [1.18, -.95, 1.12]]) { const w = new T.Group; w.position.set(x, .74 * s, z); w.scale.setScalar(s); b.add(w); put(w, tire, tread, 0, 0, 0, 0, Math.PI / 2); put(w, hub, patch, 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832, k = put(w, knob, tread, 0, Math.cos(a) * .71, Math.sin(a) * .71); k.rotation.x = a } w.r = .8 * s; wheels.push(w) }
  bar([-1.1, .8, -.95], [1.1, .8, -.95], .08, steel); bar([-.2, .7, 2.35], [-.3, .95, 1.1], .06, steel); bar([.2, .7, 2.35], [.3, .95, 1.1], .06, steel)
  bar([-.55, 1.1, -.95], [-.55, 2.75, -.95], .06, steel); bar([.55, 1.1, -.95], [.55, 2.75, -.95], .06, steel); bar([-.6, 2.72, -.95], [.6, 2.72, -.95], .06, steel); bar([.42, 1.1, -1.15], [.42, 3.7, -1.15], .05, steel)
  for (const x of [-.27, .27]) bar([x, .95, -1.2], [x, 1.05, -2.05], .13, steel); for (const x of [-.17, .19]) put(b, new T.CylinderGeometry(.13, .1, .12, 9), lamp, x, .92 + x * .2, 1.98, Math.PI / 2)
  const dish = new T.Group; dish.position.set(.42, 3.75, -1.15); b.add(dish); put(dish, new T.SphereGeometry(.46, 9, 4, 0, 6.2832, 0, 1.1), patch, 0, 0, -.3, Math.PI / 2); bar([0, 0, 0], [0, 0, .5], .035, steel, dish); put(dish, new T.OctahedronGeometry(.09), lamp, 0, 0, .52)
  // the rider
  const rider = new T.Group; rider.position.set(0, 1.2, -.35); b.add(rider); put(rider, new T.CylinderGeometry(.24, .36, .8, 7), ink, 0, .35); const arms = [-1, 1].map(s => bar([s * .28, .6, 0], [s * .34, .32, .72], .075, ink, rider)); bar([-.45, .3, .74], [.45, .3, .74], .045, steel, rider)
  put(rider, new T.TorusGeometry(.27, .12, 5, 9), gold, 0, .8, 0, Math.PI / 2); const flap = new T.Group; flap.position.set(-.1, .82, -.24); rider.add(flap); const ribbon = [0, 1, 2].map(i => put(flap, new T.BoxGeometry(.24 - i * .03, .04, .36), gold, 0, 0, -.18 - i * .33))
  const head = new T.Group; head.position.set(0, 1.22, .05); head.scale.setScalar(1.28); rider.add(head)
  const nose = [0, -.02, .74], brow = [0, .2, .3], crown = [0, .38, -.12], back = [0, .02, -.4], cheek = [.5, -.08, -.02], temple = [.3, .24, -.02], muzzle = [.15, .02, .36], chin = [0, -.17, .42], jaw = [.21, -.24, .04], under = [0, -.27, 0]
  put(head, planes(mirror([[nose, muzzle, brow], [brow, muzzle, temple], [brow, temple, crown], [crown, temple, back], [temple, cheek, back], [muzzle, cheek, temple]])), fur)
  put(head, planes(mirror([[nose, chin, muzzle], [muzzle, chin, jaw], [muzzle, jaw, cheek], [chin, under, jaw]])), cream); put(head, planes(mirror([[cheek, jaw, back], [jaw, under, back]])), deep)
  put(head, new T.IcosahedronGeometry(.075), ink, 0, 0, .75); put(head, planes([[[-.21, .15, .3], [-.12, .11, .39], [-.23, .07, .27]]].flatMap(t => [t])), ink, 0, .01, .02)
  const ears = [-1, 1].map(s => { const e = new T.Group; e.position.set(s * .2, .26, -.1); e.rotation.z = -s * .22; head.add(e); const tall = s < 0 ? .78 : .44, w = .15; put(e, planes([[[-w, 0, .06], [w, 0, .06], [0, tall, 0]], [[w, 0, .06], [0, 0, -.14], [0, tall, 0]], [[0, 0, -.14], [-w, 0, .06], [0, tall, 0]]]), fur); put(e, planes([[[-w * .55, .05, .075], [w * .55, .05, .075], [0, tall * .74, .03]]]), cream); if (s < 0) put(e, planes([[[-.045, tall * .72, .03], [.045, tall * .72, .03], [0, tall * 1.02, .005]]]), ink); else put(e, planes([[[-.085, tall * .72, .03], [.075, tall * .74, .02], [.36, tall * .62, .13]], [[.075, tall * .74, .02], [-.085, tall * .72, .03], [.3, tall * .86, -.05]]]), fur); return e })
  const eye = new T.Group; eye.position.set(.2, .17, .24); eye.rotation.y = .16; head.add(eye); put(eye, new T.CylinderGeometry(.18, .21, .26, 12), ink, 0, 0, .04, Math.PI / 2); put(eye, new T.CylinderGeometry(.145, .145, .04, 14), lamp, 0, 0, .17, Math.PI / 2); const shine = glow('#ffe9a0', .9); shine.position.z = .3; eye.add(shine); put(head, new T.TorusGeometry(.345, .03, 4, 14), ink, 0, .15, -.06, Math.PI / 2 - .12)
  const tail = []; let at = rider; for (let i = 0; i < 4; i++) { const h = new T.Group; h.position.set(0, i ? 0 : .12, i ? -.32 : -.34); at.add(h); put(h, new T.OctahedronGeometry([.17, .25, .27, .19][i]), i > 2 ? cream : fur, 0, 0, -.18).scale.z = 1.35; tail.push(h); at = h }
  const wire = new T.Mesh(new T.CylinderGeometry(.045, .045, 1, 5), new T.MeshBasicMaterial({color: '#ffe08a'})); wire.visible = false
  return {g, b, rider, head, ears, arms, tail, ribbon, wheels, dish, shine, wire}
}

// ---------- Siphons ----------
// Three stilts, a glass belly you can see your water in, and a hose.
export const makeSiphon = big => {
  const g = new T.Group, body = new T.Group; body.position.y = 2.5; g.add(body); const shell = flat(big ? '#5a2433' : '#54607a'), bone = flat('#c9c2b4'), ember = new T.MeshBasicMaterial({color: '#ff5a36'}), put = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o }
  const water = put(body, new T.SphereGeometry(.92, 18, 12), new T.MeshPhongMaterial({color: '#37c5da', emissive: '#0f6c80', emissiveIntensity: .8, shininess: 90})), glass = put(body, new T.SphereGeometry(1.08, 20, 14), new T.MeshPhongMaterial({color: '#bfe9f2', transparent: true, opacity: .26, shininess: 160, depthWrite: false})); glass.castShadow = false
  const cap = put(body, new T.SphereGeometry(1.14, 10, 5, 0, 6.2832, 0, 1.05), shell, 0, .1); put(body, new T.TorusGeometry(1.1, .12, 6, 16), shell).rotation.x = Math.PI / 2; put(body, new T.ConeGeometry(.25, .7, 6), bone, 0, 1.5)
  const eyes = [-1, 1].map(s => put(body, new T.OctahedronGeometry(.17), ember, s * .42, .42, .98)), alarm = glow('#ff5a36', 3); alarm.position.set(0, .4, 1.2); body.add(alarm)
  const hose = new T.Group; hose.position.set(0, -.55, .8); body.add(hose); for (let i = 0; i < 5; i++) put(hose, new T.TorusGeometry(.2 + i * .012, .085, 5, 9), i % 2 ? shell : bone, 0, 0, i * .2); const mouth = put(hose, new T.CylinderGeometry(.5, .2, .5, 9, 1, true), shell, 0, 0, 1.15); mouth.rotation.x = Math.PI / 2
  const legs = [0, 2.094, 4.189].map(a => { const h = new T.Group; h.rotation.y = a + Math.PI; body.add(h); const up = new T.Group; up.position.set(0, -.3, .85); h.add(up); const t = put(up, new T.CylinderGeometry(.13, .1, 1.5, 6), shell, 0, .05, .55); t.rotation.x = 1.15; const low = put(up, new T.CylinderGeometry(.1, .05, 2.6, 6), bone, 0, -1, 1.35); low.rotation.x = -.16; put(up, new T.IcosahedronGeometry(.17), shell, 0, .33, 1.18); return up })
  const pull = {time: {value: 0}, on: {value: 0}}, cg = new T.ConeGeometry(1, 1, 24, 8, true); cg.translate(0, -.5, 0); cg.rotateX(-Math.PI / 2)
  const draw = new T.Mesh(cg, new T.ShaderMaterial({uniforms: pull, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float time,on;varying vec2 q;void main(){float s=smoothstep(.55,1.,sin(q.x*37.7+q.y*9.)*.5+.5)*smoothstep(.2,.9,fract(q.y*2.5-time*2.6));gl_FragColor=vec4(.2,.72,.9,on*(s*.62+.13));${END}}`})); draw.visible = false; draw.frustumCulled = false; g.add(draw)
  const ring = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({color: '#ff6a3c', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false})); ring.rotation.x = -Math.PI / 2; g.add(ring)
  g.scale.setScalar(big ? 2.3 : 1); return {g, body, water, eyes, alarm, hose, legs, pull, draw, ring, cap, shell}
}

// sleeping drops, splashes and dust
export const makeBits = (scene, small) => {
  const N = 110, geo = new T.SphereGeometry(1, 14, 9), m = new T.InstancedMesh(geo, new T.MeshPhongMaterial({color: '#3fc3dc', emissive: '#147f96', emissiveIntensity: .75, shininess: 120, specular: '#eaffff'}), N); m.frustumCulled = false; m.castShadow = true; scene.add(m)
  const halo = new T.BufferGeometry, hp = new Float32Array(N * 4); halo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); halo.setAttribute('v', new T.BufferAttribute(hp, 4))
  const hm = new T.ShaderMaterial({uniforms: {dpr: {value: 1}, time: {value: 0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'uniform float dpr,time;attribute vec4 v;varying float a;void main(){vec4 q=modelViewMatrix*vec4(v.xyz+vec3(0.,.35,0.),1.);a=step(.01,v.w)*(.55+.2*sin(time*2.6+v.x));gl_Position=projectionMatrix*q;gl_PointSize=min(150.,v.w*dpr*900./-q.z);}', fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float k=pow(max(0.,1.-d),2.2)*a;gl_FragColor=vec4(vec3(.35,.95,1.)*k,k);${END}}`}), hs = new T.Points(halo, hm); hs.frustumCulled = false; scene.add(hs)
  const P = small ? 260 : 420, list = Array.from({length: P}, () => ({t: 0})), pg = new T.BufferGeometry, pp = new Float32Array(P * 3), pc = new Float32Array(P * 4); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('c', new T.BufferAttribute(pc, 4)); let next = 0
  const pm = new T.ShaderMaterial({uniforms: {dpr: hm.uniforms.dpr}, transparent: true, depthWrite: false, vertexShader: 'uniform float dpr;attribute vec4 c;varying vec4 k;void main(){k=c;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(90.,c.w*dpr*900./-q.z);}', fragmentShader: `varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||k.w<.001)discard;gl_FragColor=vec4(k.rgb+smoothstep(.45,0.,length(gl_PointCoord-vec2(.36,.34))*2.)*.4,smoothstep(1.,.55,d)*.85);${END}}`}), ps = new T.Points(pg, pm); ps.frustumCulled = false; scene.add(ps)
  const o = new T.Object3D, blue = [.3, .8, .92], sand = [.86, .55, .28]
  return {
    dpr: hm.uniforms.dpr,
    puddles: (all, t) => { hm.uniforms.time.value = t; for (let i = 0; i < N; i++) { const p = all[i], k = p ? Math.min(1, p.age * 3) * Math.cbrt(p.n / 25) : 0; if (p) { const y = height(p.x, p.z), w = 1 + Math.sin(t * 2.4 + p.x) * .06; o.position.set(p.x, y + .16 * k, p.z); o.scale.set(.62 * k * w, .4 * k / w, .62 * k * w); hp.set([p.x, y, p.z, k * 2], i * 4) } else { o.scale.setScalar(0); hp[i * 4 + 3] = 0 } o.updateMatrix(); m.setMatrixAt(i, o.matrix) } m.instanceMatrix.needsUpdate = halo.attributes.v.needsUpdate = true },
    splash: (x, y, z, n, power = 6, color = 'blue') => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random() * power; Object.assign(list[next = (next + 1) % P], {x, y, z, vx: Math.cos(a) * s, vy: (.4 + Math.random()) * power, vz: Math.sin(a) * s, t: 1, r: .1 + Math.random() * .2, c: color === 'blue' ? blue : sand, light: color !== 'blue'}) } },
    step: dt => { list.forEach((p, i) => { if (p.t > 0) { p.t -= dt * (p.light ? 1.3 : 1); p.vy -= (p.light ? 3 : 17) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.light) { p.vx *= .95; p.vz *= .95; p.r += dt * .7 } pp.set([p.x, p.y, p.z], i * 3); pc.set([...p.c, p.t > 0 ? p.r * Math.min(1, p.t * 2.5) : 0], i * 4) } }); pg.attributes.position.needsUpdate = pg.attributes.c.needsUpdate = true }
  }
}
export {T}
