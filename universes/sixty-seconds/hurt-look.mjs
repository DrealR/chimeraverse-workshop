// The smoke over a building that was hit, and the numbers that turn the city's lights off and on
import {T, clock, table, NOISE} from './robot/kit.mjs'
import {hurtAt, hurtCut, hurtOn, eyeOn} from './look.mjs'
import {MOST, WIDE, stepHurt} from './hurt.mjs'
hurtOn.on = true
const EACH = 26
export const makeHurtLook = (scene, small) => { const each = small ? 16 : EACH, N = MOST * each, box = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry; g.index = box.index; g.setAttribute('position', box.attributes.position); const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = i / each | 0; a[i * 3 + 1] = (i % each) / each; a[i * 3 + 2] = i * .618 % 1 } g.setAttribute('puff', new T.InstancedBufferAttribute(a, 3)); g.instanceCount = N
  const from = Array.from({length: MOST}, () => new T.Vector4(0, -99, 0, 0)), u = {table, clock, eyeOn, from: {value: from}, haze: {value: new T.Vector3}, thick: {value: 559}}
  const m = new T.Mesh(g, new T.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 puff;uniform vec4 from[${MOST}];uniform vec3 eyeOn,haze;uniform float clock,thick;varying vec2 q;varying vec4 c;varying float s_;
void main(){vec4 F=from[int(puff.x+.5)];float a=fract(puff.y+clock*.07),r=puff.z*6.283;q=position.xy*2.;s_=puff.z*17.;
vec3 w=F.xyz+vec3(sin(r)*5.5*(1.-a)+a*a*44.+sin(a*7.+r)*2.*a,a*86.-1.,cos(r)*5.5*(1.-a)+a*a*16.+cos(a*6.+r)*2.*a);
vec3 o=w-cameraPosition,h=eyeOn-cameraPosition;float l=length(o),L=length(h);h/=L;float t=dot(o,h),off=length(o-h*t);
float open_=mix(1.,smoothstep(8.,26.,off),step(t,L+4.));
float k=smoothstep(0.,.07,a)*pow(1.-a,.9)*F.w*smoothstep(14.,46.,l)*open_;
vec3 smoke=mix(vec3(.022,.02,.024),haze*.3,.08+.6*a);float hot=smoothstep(.1,.01,a);
c=vec4(mix(mix(smoke,vec3(1.15,.3,.05),hot),haze*.8,(1.-exp(-l*l/(thick*thick)))*.8),k*mix(.8,.9,hot));
float z=mix(10.,38.,sqrt(a))*step(.004,k);float co=cos(r+a*1.4),si=sin(r+a*1.4);vec2 e=mat2(co,si,-si,co)*position.xy*z;vec4 p=viewMatrix*vec4(w,1.);p.xy+=e;gl_Position=projectionMatrix*p;}`, fragmentShader: `${NOISE}varying vec2 q;varying vec4 c;varying float s_;void main(){float r=length(q);if(r>1.)discard;float n=ns(q*2.1+s_)*.65+ns(q*4.6+s_*1.7)*.35;float a=smoothstep(1.,.15,r+(n-.5)*.7);gl_FragColor=vec4(c.rgb*(.72+.56*n),a*c.a);}`})); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m)
  return {all: [m], step: (H, dt, haze, thick) => { stepHurt(H, dt); u.haze.value.set(...haze); u.thick.value = thick; let any = 0; for (let i = 0; i < MOST; i++) { const q = H.list[i]; if (!q) { hurtAt.value[i].set(0, 0, 0, 0); from[i].w = 0; continue } any = 1; hurtAt.value[i].set(q.x, q.z, q.broke, q.dark); if (q.at) from[i].set(q.at.x, q.at.y, q.at.z, q.smoke); else from[i].w = q.smoke } m.visible = H.list.some(q => q.smoke > .01); hurtCut.value.set(H.cut, H.r, H.way, any || H.cut ? 1 : 0) }} }
