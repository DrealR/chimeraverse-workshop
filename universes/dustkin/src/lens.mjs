// The camera's glass. The world is drawn with real light (brighter than a screen can show), and this turns it into a picture:
// soft shade where things meet, glow around bright light, sun rays, speed at the edges, and a color mood for each place.
import * as T from '../vendor/three.module.min.js'
import {HDR, SUN, CURVE} from './kit.mjs'
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', tri = new T.BufferGeometry; tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
const pass = (name, uniforms, fragmentShader) => { const m = new T.ShaderMaterial({name: 'lens-' + name, uniforms, vertexShader: V, fragmentShader: 'varying vec2 u;' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false}); return m }
// [lift, gain, how strong the colors are, how strong the glow is, dark corners, sun rays]
export const MOOD = {
  desert: {lift: [.0, .002, .012], gain: [1.05, 1.0, .95], sat: .98, con: 1.06, glow: .45, rays: .5, exp: .84},
  forest: {lift: [.0, .008, .01], gain: [1.02, 1.02, .95], sat: 1.0, con: 1.06, glow: .65, rays: .75, exp: .95},
  hills: {lift: [.004, .002, .01], gain: [1.03, 1.0, .97], sat: 1.0, con: 1.05, glow: .4, rays: .45, exp: .86},
  ice: {lift: [.004, .008, .02], gain: [1.01, 1.0, 1.02], sat: 1.04, con: 1.06, glow: .5, rays: .45, exp: .84},
  city: {lift: [.008, .002, .016], gain: [1.03, 1.0, .98], sat: 1.05, con: 1.07, glow: .62, rays: .6, exp: .9}
}
export const makeLens = ren => {
  const L = {on: HDR, shade: true, calm: false, speed: 0, mood: MOOD.desert, samples: 4}; if (!HDR) { L.size = () => {}; L.draw = (s, c) => { ren.setRenderTarget(null); ren.render(s, c) }; L.into = () => null; return L }
  const packed = ren.extensions.has('EXT_color_buffer_float'), kind = packed ? {type: T.UnsignedInt101111Type, format: T.RGBFormat} : {type: T.HalfFloatType}, small = {...kind, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false}
  const main = new T.WebGLRenderTarget(4, 4, {...small, depthBuffer: true, samples: L.samples}); main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
  const N = 6, down = Array.from({length: N}, () => new T.WebGLRenderTarget(2, 2, small)), up = Array.from({length: N - 1}, () => new T.WebGLRenderTarget(2, 2, small)), ao = new T.WebGLRenderTarget(2, 2, {type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), ray = new T.WebGLRenderTarget(2, 2, small)
  const px = new T.Vector2, lens = new T.Vector4, sunAt = new T.Vector3, v = new T.Vector3
  const mDown = pass('down', {t: {value: null}, px: {value: px}, first: {value: 0}}, `uniform sampler2D t;uniform vec2 px;uniform float first;vec3 g(float x,float y){vec3 c=texture2D(t,u+vec2(x,y)*px).rgb;if(first>.5){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.2,l);c/=1.+l*.08;}return c;}void main(){vec3 c=g(0.,0.)*.25;c+=(g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.))*.125;c+=(g(-2.,0.)+g(2.,0.)+g(0.,2.)+g(0.,-2.))*.0625;gl_FragColor=vec4(c,1.);}`)
  const mUp = pass('up', {t: {value: null}, b: {value: null}, px: {value: px}, k: {value: .8}}, `uniform sampler2D t,b;uniform vec2 px;uniform float k;vec3 g(float x,float y){return texture2D(t,u+vec2(x,y)*px).rgb;}void main(){vec3 c=g(0.,0.)*.25+(g(-1.,0.)+g(1.,0.)+g(0.,1.)+g(0.,-1.))*.125+(g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.))*.0625;gl_FragColor=vec4(texture2D(b,u).rgb+c*k,1.);}`)
  const mAo = pass('ao', {d: {value: null}, px: {value: px}, lens: {value: lens}}, `uniform sampler2D d;uniform vec2 px;uniform vec4 lens;
float far(vec2 q){float z=textureLod(d,q,0.).r*2.-1.;return 2.*lens.z*lens.w/(lens.w+lens.z-z*(lens.w-lens.z));}vec3 at(vec2 q){float z=far(q);return vec3((q*2.-1.)*lens.xy*z,-z);}
void main(){vec3 p=at(u);float z=-p.z;if(z>140.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec3 a=at(u+vec2(px.x,0.))-p,b=p-at(u-vec2(px.x,0.)),c=at(u+vec2(0.,px.y))-p,e=p-at(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,R=mix(.9,2.4,smoothstep(8.,60.,z)),s=0.;vec2 r=min(vec2(R/z)/lens.xy*.5,vec2(.16));for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,g=turn+f*15.;vec3 o=at(u+vec2(cos(g),sin(g))*r*f)-p;float l=dot(o,o);s+=max(0.,dot(o,n)-.012*z*.4-.02)/(l+.06)*max(0.,1.-l/(R*R*2.));}
float k=max(0.,1.-s*.34*sqrt(R));gl_FragColor=vec4(mix(k,1.,smoothstep(80.,140.,z)),z,0.,1.);}`)
  const mRay = pass('ray', {t: {value: null}, d: {value: null}, s: {value: sunAt}, wide: {value: 1.6}}, `uniform sampler2D t,d;uniform vec3 s;uniform float wide;void main(){vec2 w=(s.xy-u)*.92;float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),k=1.;vec3 c=vec3(0.);for(int i=0;i<16;i++){vec2 q=u+w*((float(i)+turn)/16.);vec2 e=(q-s.xy)*vec2(wide,1.);float near=smoothstep(.55,.0,length(e)),sky=step(.99995,texture2D(d,q).r);c+=min(texture2D(t,q).rgb,vec3(6.))*sky*near*k*step(0.,q.y)*step(q.y,1.)*step(0.,q.x)*step(q.x,1.);k*=.93;}gl_FragColor=vec4(c/16.*s.z,1.);}`)
  const U = {t: {value: main.texture}, glow: {value: null}, ao: {value: ao.texture}, ray: {value: ray.texture}, d: {value: main.depthTexture}, half_: {value: new T.Vector2}, px: {value: px}, lift: {value: new T.Vector3}, gain: {value: new T.Vector3(1, 1, 1)}, look: {value: new T.Vector4}, speed: {value: 0}, shade: {value: 1}, rays: {value: 0}, sharp: {value: .2}, lens: {value: lens}}
  const mEnd = pass('end', U, `${CURVE}\nuniform sampler2D t,glow,ao,ray,d;uniform vec2 half_,px;uniform vec3 lift,gain;uniform vec4 look,lens;uniform float speed,shade,rays,sharp;
float far(vec2 q){float z=textureLod(d,q,0.).r*2.-1.;return 2.*lens.z*lens.w/(lens.w+lens.z-z*(lens.w-lens.z));}
void main(){vec2 m=u-vec2(.5,.52);float e=dot(m,m);vec3 c=texture2D(t,u).rgb;
if(sharp>0.){vec3 n=min(texture2D(t,u+vec2(px.x,0.)).rgb,8.)+min(texture2D(t,u-vec2(px.x,0.)).rgb,8.)+min(texture2D(t,u+vec2(0.,px.y)).rgb,8.)+min(texture2D(t,u-vec2(0.,px.y)).rgb,8.);vec3 a=n*.25;c=max(vec3(0.),c+clamp((c-a)*sharp,-.12*a-.01,.12*a+.01));}
float z=far(u);
if(speed>.01){float k=speed*smoothstep(.07,.34,e)*smoothstep(9.,20.,z);if(k>.01){float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=vec3(0.);for(int i=0;i<7;i++)s+=min(texture2D(t,u-m*k*.05*(float(i)+turn)/7.).rgb,vec3(12.));c=mix(c,s/7.,min(1.,k*3.));}}
if(shade>0.){vec2 h=half_;float w=0.,a=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 q=texture2D(ao,u+(vec2(float(x),float(y))-.5)*h).rg;float k=max(0.,1.-abs(q.g-z)/(z*.04+.08))+.0001;a+=q.r*k;w+=k;}a/=w;a=mix(1.,a,shade);c*=mix(vec3(a),vec3(1.),(1.-a)*vec3(.18,.08,.1));}
c+=texture2D(glow,u).rgb*look.z;if(rays>0.)c+=texture2D(ray,u).rgb*rays;
c=film(c*look.w);c=c*c*(3.-2.*c)*(look.y-1.)*2.+c*(1.-(look.y-1.)*2.);c=c*gain+lift*(1.-c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,look.x+.12*(1.-smoothstep(.0,.5,abs(l-.4))));c*=1.-smoothstep(.18,.62,e)*.34;
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(max(c,0.)+(g-.5)/255.,1.);}`)
  const scene = new T.Scene, cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(tri, mEnd); quad.frustumCulled = false; scene.add(quad); scene.matrixWorldAutoUpdate = false
  const go = (m, to) => { quad.material = m; ren.setRenderTarget(to); ren.render(scene, cam) }
  // the glass is ground while the world is still being built, so the first picture does not wait for it
  L.early = () => { for (const [m, to] of [[mAo, ao], [mDown, down[0]], [mUp, up[0]], [mRay, ray], [mEnd, null]]) { quad.material = m; ren.setRenderTarget(to); ren.compile(scene, cam) } ren.setRenderTarget(null) }
  L.target = main; let W = 4, H = 4; L.size = (w, h) => { W = Math.max(8, Math.floor(w)); H = Math.max(8, Math.floor(h)); main.setSize(W, H); let a = W >> 1, b = H >> 1; ao.setSize(a, b); for (let i = 0; i < N; i++) { down[i].setSize(Math.max(1, a), Math.max(1, b)); up[i]?.setSize(Math.max(1, a), Math.max(1, b)); if (i === 1) ray.setSize(Math.max(1, a), Math.max(1, b)); a >>= 1; b >>= 1 } }
  L.draw = (world, eye) => {
    const auto = ren.autoClear; ren.info.autoReset = false; ren.info.reset(); ren.setRenderTarget(main); ren.render(world, eye); const calls = ren.info.render.calls, tris_ = ren.info.render.triangles; ren.shadowMap.autoUpdate = false; ren.autoClear = false
    const h = Math.tan(eye.fov * Math.PI / 360), M = L.mood; lens.set(h * eye.aspect, h, eye.near, eye.far)
    if (L.shade) { px.set(2 / W, 2 / H); mAo.uniforms.d.value = main.depthTexture; go(mAo, ao) }
    let from = main, w = W, k = H; for (let i = 0; i < N; i++) { px.set(1 / w, 1 / k); mDown.uniforms.t.value = from.texture; mDown.uniforms.first.value = i ? 0 : 1; go(mDown, down[i]); from = down[i]; w = down[i].width; k = down[i].height }
    for (let i = N - 2; i >= 0; i--) { const t = i === N - 2 ? down[N - 1] : up[i + 1]; px.set(1 / t.width, 1 / t.height); mUp.uniforms.t.value = t.texture; mUp.uniforms.b.value = down[i].texture; go(mUp, up[i]) }
    // the sun: how much of it is in the picture
    v.copy(SUN).transformDirection(eye.matrixWorldInverse); let r = 0; if (v.z < -.05 && !L.calm && L.rays_ !== 0) { sunAt.set(-v.x / v.z / lens.x * .5 + .5, -v.y / v.z / lens.y * .5 + .5, 1); const out = Math.max(Math.abs(sunAt.x - .5), Math.abs(sunAt.y - .5)); r = M.rays * Math.max(0, Math.min(1, (1.0 - out) / .45)) * (L.rays_ ?? 1); if (r > .01) { mRay.uniforms.t.value = down[0].texture; mRay.uniforms.t.value = main.texture; mRay.uniforms.d.value = main.depthTexture; mRay.uniforms.wide.value = eye.aspect; go(mRay, ray) } }
    U.glow.value = up[0].texture; U.half_.value.set(2 / W, 2 / H); px.set(1 / W, 1 / H); U.lift.value.set(...M.lift); U.gain.value.set(...M.gain); U.look.value.set(M.sat, M.con, M.glow * (L.calm ? .45 : 1) * .34, M.exp); U.speed.value = L.calm ? 0 : L.speed; U.shade.value = L.shade ? .9 : 0; U.rays.value = r > .01 ? r : 0; go(mEnd, null); ren.autoClear = auto; ren.shadowMap.autoUpdate = true; ren.info.render.calls = calls; ren.info.render.triangles = tris_ }
  return L
}
