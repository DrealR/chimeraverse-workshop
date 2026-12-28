// The sea: one set of rules for how water looks, given to every surface in the scene. Light dies with depth, far things sink into blue, and all of it follows the same moving wall of water the fight uses.
import * as T from '../vendor/three.module.min.js'
// shared by every material: plain objects are passed along by reference when three.js copies uniforms, so one change reaches all of them
export const seaA = {value: {x: 46, y: 46, z: 0, w: 0}} // height inside, height outside, edge, clock
export const seaB = {value: {x: 1, y: 0, z: 0, w: 1}} // ripples of light on or off, funnel, storm, how clear it is
export const SEA_IN = 'uniform vec4 seaA,seaB;\n'
export const SUN = new T.Vector3(-.5, .34, -.8).normalize()
export const SEA = `
const vec3 SUN=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
vec3 airCol(vec3 d){float h=max(d.y,0.),s=max(0.,dot(d,SUN));vec3 c=mix(vec3(.95,.42,.17),vec3(.16,.2,.29),smoothstep(0.,.42,h));c=mix(c,vec3(.035,.06,.11),smoothstep(.25,1.,h));float w=dot(normalize(d.xz+1e-4),normalize(SUN.xz));c=mix(c,vec3(.13,.17,.24)*(1.-h*.5),smoothstep(.75,-.5,w)*.8);c+=vec3(1.,.5,.2)*(pow(s,6.)*.45+pow(s,60.)*.9);return seaB.z<.5?c:seaB.z>2.5?mix(vec3(dot(c,vec3(.3,.4,.3)))*vec3(.36,.5,.62),c*vec3(.5,.42,.4),pow(s,4.)*.7):seaB.z<1.5?c.bgr*vec3(.42,.5,.62):mix(c.grb*vec3(.62,.72,.6),vec3(dot(c,vec3(.3,.4,.3)))*vec3(.6,.85,.75),.6);}
vec2 cut2(vec2 a,vec2 b){return vec2(max(a.x,b.x),min(a.y,b.y));}
vec2 below(float y,float dy,float h){if(abs(dy)<1e-3)return y<h?vec2(0.,1.):vec2(1.,0.);float t=clamp((h-y)/dy,0.,1.);return dy>0.?vec2(0.,t):vec2(t,1.);}
vec2 above(float y,float dy,float h){if(abs(dy)<1e-3)return y<h?vec2(1.,0.):vec2(0.,1.);float t=clamp((h-y)/dy,0.,1.);return dy>0.?vec2(t,1.):vec2(0.,t);}
// how much of the line from A to P runs through water
float wetPart(vec3 A,vec3 P){vec3 d=P-A;vec2 w=below(A.y,d.y,seaA.y);float L=max(0.,w.y-w.x);if(seaA.y-seaA.x<.01||seaA.z<.01)return L;float a=max(dot(d.xz,d.xz),1e-4),b=dot(A.xz,d.xz),c=dot(A.xz,A.xz)-seaA.z*seaA.z,q=b*b-a*c;if(q<=0.)return L;q=sqrt(q);vec2 o=cut2(cut2(w,above(A.y,d.y,seaA.x)),clamp(vec2(-b-q,-b+q)/a,0.,1.));return max(0.,L-max(0.,o.y-o.x));}
float seaTop(vec2 p){return length(p)<seaA.z?seaA.x:seaA.y;}
vec3 seaTint(vec3 d,float deep){vec3 c=mix(vec3(.006,.03,.048),vec3(.02,.2,.235),smoothstep(-.7,.75,d.y));c+=vec3(.1,.4,.36)*pow(max(0.,dot(d,normalize(SUN+vec3(0.,1.1,0.)))),5.)*.75;return c*exp(-deep*.016)*1.25;}
float ripple(vec3 P){vec2 p=P.xz*.34+P.y*.12;float t=seaA.w*.5;
vec2 q=vec2(sin(p.x*1.7+t+sin(p.y*1.3-t*.7)*1.4),sin(p.y*1.9-t*.8+sin(p.x*1.5+t*.6)*1.4));float r=1.-abs(sin(q.x*2.1+p.y*.4)*.5+sin(q.y*2.3-p.x*.4)*.5);return pow(r,6.);}
vec3 seaLook(vec3 c,vec3 P){vec3 A=cameraPosition,d=P-A;float L=max(length(d),.001);d/=L;float w=wetPart(A,P)*L,air=L-w,deep=max(0.,seaTop(P.xz)-P.y);
if(deep>0.){c*=exp(-deep*vec3(.026,.008,.0055));if(seaB.x>.5){float up=clamp(normalize(cross(dFdx(P),dFdy(P))).y,-1.,1.);c*=1.+ripple(P)*2.2*exp(-deep*.018)*(.35+.65*abs(up))*smoothstep(90.,20.,L);}}
c=c*exp(-w*vec3(.05,.0155,.0125)*seaB.w)+seaTint(d,max(0.,seaTop(A.xz)-A.y)*step(.0,seaTop(A.xz)-A.y))*(1.-exp(-w*.021*seaB.w));
return mix(c,airCol(vec3(d.x,max(d.y,.015),d.z))*.8,1.-exp(-air*air*.0000085));}
`
const C = T.ShaderChunk
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 seaP;\n#endif'
C.fog_vertex = '#ifdef USE_FOG\nseaP=cameraPosition+mvPosition.xyz*mat3(viewMatrix);\n#endif'
C.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 seaP;\n${SEA_IN}${SEA}\n#endif`
C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=seaLook(gl_FragColor.rgb,seaP);\n#endif'
for (const k of ['standard', 'basic', 'lambert', 'physical', 'points']) Object.assign(T.ShaderLib[k].uniforms, {seaA, seaB})

const WAVE = `float swell(vec2 p,float t){return sin(p.x*.045+t*.7)*.9+sin(p.y*.06-t*.55+p.x*.02)*.7+sin((p.x+p.y)*.11+t*1.1)*.32+sin((p.x*.8-p.y)*.19-t*1.4)*.18;}`
export const makeSea = (scene, small, NOISE, table) => {
  // the sky
  const sky = new T.Mesh(new T.SphereGeometry(1, 40, 24), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, uniforms: {seaA, seaB, table, still: {value: 1}}, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `${NOISE}\n${SEA_IN}${SEA}varying vec3 d;
void main(){vec3 D=normalize(d);vec3 c=airCol(D);float h=max(D.y,.02);vec2 p=D.xz/(h+.12);float t=seaA.w*.006;float a=fb(p*1.1+t),b=fb(p*2.9+a*1.6-t*2.),f=smoothstep(.4,.72,a*.62+b*.45);float s=max(0.,dot(D,SUN));
float lit=smoothstep(.62,.36,fb(p*2.9+SUN.xz*.16+a*1.6-t*2.)*.6+a*.4);vec3 dark=mix(vec3(.05,.065,.1),vec3(.2,.11,.1),pow(s,2.)),hot=mix(vec3(.2,.2,.26),vec3(1.9,.78,.26),pow(s,1.6)*.9+.08);c=mix(c,mix(dark,hot,lit*.85),f*smoothstep(.015,.14,D.y)*.93);
c+=vec3(3.,1.7,.8)*smoothstep(.9988,.9995,s)*(1.-f);vec3 P=cameraPosition+D*900.;if(D.y<0.&&cameraPosition.y>0.)P=cameraPosition+D*min(900.,(cameraPosition.y+30.)/max(-D.y,.001));gl_FragColor=vec4(wetPart(cameraPosition,P)>0.?seaLook(c,P):c,1.);}`}))
  sky.frustumCulled = false; sky.renderOrder = 10; // painted after the solid things, only where nothing covers it
  scene.add(sky)
  // the surface: rings from the middle out, with a band of them standing up as the wall when the sea is held back
  const seg = small ? 120 : 180, A = [], idx = []; for (let i = 0; i <= 14; i++) A.push(i / 14 * .9999); for (let i = 0; i <= 22; i++) A.push(1 + i / 22 * .9999); for (let i = 0; i <= 34; i++) A.push(2 + i / 34)
  const pos = []; for (const s of A) for (let k = 0; k <= seg; k++) pos.push(s, k / seg * Math.PI * 2, 0); for (let r = 0; r < A.length - 1; r++) for (let k = 0; k < seg; k++) { const a = r * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const u = {seaA, seaB, table}, top = new T.Mesh(g, new T.ShaderMaterial({uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: true, vertexShader: `${SEA_IN}${WAVE}varying vec3 W;varying float wall;void main(){float s=position.x,f=max(seaA.z,.5),t=seaA.w,r,y;wall=0.;
if(s<1.){r=s*f;y=seaA.x;}else if(s<2.){float k=s-1.;wall=1.;y=mix(seaA.x,seaA.y,k);r=f+sin(k*3.14)*2.2-k*3.;}else{float k=s-2.;r=f-3.*(1.-smoothstep(0.,.1,k))+k*22.+k*k*k*1150.;y=seaA.y;}
vec2 p=vec2(sin(position.y),cos(position.y))*r;float w=swell(p,t);float calm=smoothstep(900.,200.,r);if(wall>.5){float k=s-1.;float n=sin(position.y*22.+k*5.+t*1.7)*.5+sin(position.y*41.-k*9.-t*2.4)*.35;p*=1.+n*.7*sin(k*3.14)/max(f,1.);y+=w*k;}else y+=w*calm*(s<1.?step(1.,seaA.x):1.);
y-=seaB.y*30.*exp(-r*r/420.);W=vec3(p.x,y,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`, fragmentShader: `${NOISE}\n${SEA_IN}${SEA}varying vec3 W;varying float wall;
void main(){if(seaA.x<0.&&length(W.xz)<seaA.z-3.4)discard;float t=seaA.w;vec3 g=normalize(cross(dFdx(W),dFdy(W)));vec3 E=cameraPosition-W;float L=length(E);E/=L;bool under=wetPart(cameraPosition,W+E*.4)>.5;
vec2 q=wall>.5?vec2(atan(W.x,W.z)*30.,W.y*.55-t*7.):W.xz*.55;float e=.35,fade=smoothstep(260.,20.,L);vec2 m=q+(wall>.5?vec2(0.):vec2(t*.5,t*.35));if(wall>.5){q=vec2(atan(W.x,W.z)*max(seaA.z,8.)*.42,W.y*.075+t*.55);m=q;}float n0=fb(m)+fb(q*.37-t*.2),nx=fb(m+vec2(e,0.))+fb((q+vec2(e,0.))*.37-t*.2),ny=fb(m+vec2(0.,e))+fb((q+vec2(0.,e))*.37-t*.2);vec2 k=vec2(n0-nx,n0-ny)/e*(wall>.5?.9:.62)*(fade*.8+.2);
vec3 N=dot(g,E)<0.?-g:g;vec3 X=normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-3,0.,0.));if(abs(N.y)>.7)X=vec3(1.,0.,0.);vec3 Y=cross(N,X);N=normalize(N+X*k.x+Y*k.y);float nv=max(0.,dot(N,E));vec3 c;float a;
if(!under){float F=.03+.97*pow(1.-nv,5.);vec3 R=reflect(-E,N);R.y=abs(R.y);vec3 sky=airCol(R)+vec3(3.,1.5,.6)*pow(max(0.,dot(R,SUN)),260.)*2.;vec3 body=vec3(.006,.05,.062)+vec3(.02,.2,.19)*pow(max(0.,1.-abs(N.y)),2.)*.6+vec3(.015,.11,.1)*smoothstep(.8,1.3,n0);
float edge=wall>.5?max(smoothstep(7.,-1.,W.y-max(seaA.x,0.))*1.05,smoothstep(5.,0.,seaA.y-W.y)*.7)-.12:smoothstep(9.,0.,abs(length(W.xz)-seaA.z))*step(.5,seaA.z);float foam=smoothstep(.62,.95,fb(q*(wall>.5?vec2(1.6,1.):vec2(1.7))+vec2(0.,t*.2))*.75+edge*.5+max(0.,n0-1.12)*(wall>.5?.5:1.2+seaB.z));
c=mix(body,sky,F);c=mix(c,vec3(.75,.72,.68)*(.5+.5*max(0.,dot(N,SUN))+.12),foam*.85);a=mix(wall>.5?.62:.72,1.,max(F,foam));c=mix(c,seaLook(c,W),1.);}
else{vec3 I=-E;float w=dot(I,-N);float win=smoothstep(.60,.72,abs(w));vec3 R=refract(I,N,1.33);R=length(R)<.1?reflect(I,N):R;R.y=abs(R.y);vec3 sky=airCol(normalize(R))*1.5+vec3(4.,2.2,1.)*pow(max(0.,dot(normalize(R),SUN)),40.);vec3 tir=vec3(.01,.1,.12)*(.7+n0*.5);c=mix(tir,sky*vec3(.55,.9,.85),win*(wall>.5?.6:1.));c+=vec3(.25,.5,.45)*smoothstep(1.15,1.5,n0)*.5;c=seaLook(c,W);a=wall>.5?.8:.97;}
gl_FragColor=vec4(c,a);}`})); top.frustumCulled = false; top.renderOrder = 6; scene.add(top)
  // light coming down in shafts
  const RN = small ? 12 : 20, rg = new T.PlaneGeometry(1, 1, 1, 1).translate(0, -.5, 0), rays = new T.InstancedMesh(rg, new T.ShaderMaterial({uniforms: {seaA, seaB, table, on: {value: 1}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `${SEA_IN}varying vec2 q;varying float id,L;void main(){q=uv;vec3 o=instanceMatrix[3].xyz;id=o.y;vec3 b=vec3(o.x,0.,o.z);b.xz=mod(b.xz-cameraPosition.xz+70.,140.)-70.+cameraPosition.xz;vec3 d=normalize(vec3(SX,-1.6,SZ));vec3 v=normalize(cross(d,b+vec3(0.,cameraPosition.y,0.)-cameraPosition));vec3 W=vec3(b.x,seaA.y,b.z)-d*position.y*75.*1.+v*position.x*(5.+id*9.)*(1.-position.y*.9);L=length(W-cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`.replace('SX', (-SUN.x).toFixed(3)).replace('SZ', (-SUN.z).toFixed(3)), fragmentShader: `${NOISE}\n${SEA_IN}uniform float on;varying vec2 q;varying float id,L;void main(){float x=abs(q.x*2.-1.),t=seaA.w;float a=pow(max(0.,1.-x),1.6)*(.35+.9*ns(vec2(q.x*5.+id*40.,t*.25+id*9.)))*pow(max(0.,q.y),1.7)*smoothstep(2.,16.,L)*smoothstep(95.,40.,L);a*=.55+.45*sin(t*.4+id*30.);gl_FragColor=vec4(vec3(.16,.42,.4)*a*.26*on,1.);}`}), RN)
  const m = new T.Matrix4; for (let i = 0; i < RN; i++) rays.setMatrixAt(i, m.makeTranslation(((i * 61.7) % 140) - 70, (i * .618) % 1, ((i * 97.3) % 140) - 70)); rays.frustumCulled = false; rays.renderOrder = 7; scene.add(rays)
  // specks that drift past, so you can feel how fast you move
  const SN = small ? 420 : 900, sp = new Float32Array(SN * 3).map(() => Math.random() * 44), sg = new T.BufferGeometry; sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const snow = new T.Points(sg, new T.ShaderMaterial({uniforms: {seaA, seaB, on: {value: 1}, px: {value: 1}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `${SEA_IN}uniform float px;varying float a;void main(){vec3 p=position+vec3(sin(seaA.w*.3+position.y),seaA.w*-.25,cos(seaA.w*.25+position.x));p=mod(p-cameraPosition,44.)-22.+cameraPosition;float top=length(p.xz)<seaA.z?seaA.x:seaA.y;vec4 v=viewMatrix*vec4(p,1.);a=step(p.y,top)*step(0.,p.y)*smoothstep(22.,12.,-v.z)*smoothstep(.6,2.5,-v.z);gl_PointSize=px*(.05+fract(position.x*7.)*.07)/max(.3,-v.z);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform float on;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.4,.62,.6)*smoothstep(.5,.1,r)*a*on*.8,1.);}'})); snow.frustumCulled = false; snow.renderOrder = 8; scene.add(snow)
  return {sky, top, rays, snow, step: (g, time, cam, h) => { const s = g.sea, A = seaA.value; A.x = s.a; A.y = s.b; A.z = s.front; A.w = time; const top_ = Math.hypot(cam.position.x, cam.position.z) > s.front ? s.b : s.a, under = cam.position.y < top_; rays.visible = under && top_ > 20; snow.visible = under || s.front > 0; snow.material.uniforms.px.value = h * .9; return under }}
}
