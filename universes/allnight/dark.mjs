// One switch for night, and the light of the block, shared by everything that draws the city.
import {T, clock} from './robot/kit.mjs'
const v3 = () => new T.Vector3(0, -999, 0)
export const night = {value: 0}, toward = {value: new T.Color(.9, .05, -.43)}, zone = {value: new T.Vector4(0, -999, 0, 1)}, front = {value: 0}, leak = {value: 0}, cheer = {value: 0}, bulbs = Array.from({length: 16}, v3), glowMap = {value: null}
// pot: where the stolen light is now. head: how far down the train line the light has run. tA to tD: the lit cars, ahead of the vault and behind it
export const pot = {value: v3()}, head = {value: 1e4}, tA = {value: v3()}, tB = {value: v3()}, tC = {value: v3()}, tD = {value: v3()}, cars = {value: new T.Vector2}
const BOX = [-560, 430, 255]
// tops: how far the light has run from each rooftop vault. whole: the entire neighborhood
export const tops = {value: v3()}, whole = {value: 0}, bay = {value: 0}, glen = {value: 0}, gush = {value: 0}, yard = {value: 0}, grove = {value: 0}, lots = {value: (() => { const t = new T.DataTexture(new Uint8Array(256), 16, 16, T.RedFormat); t.needsUpdate = true; return t })()}, spill = {value: [0, 1, 2].map(() => new T.Vector4)}, roofAt = {value: [new T.Vector2, new T.Vector2, new T.Vector2]}
// the street lamps never move, so their light is worked out once: how much reaches each spot, and from which side
export const bake = lamps => { const N = 224, h = new Uint16Array(N * N * 4), R = BOX[2]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = BOX[0] + ((i + .5) / N * 2 - 1) * R, y = BOX[1] + ((j + .5) / N * 2 - 1) * R; let s = 0, a = 0, b = 0; for (const l of lamps) { const u = l.x - x, v = l.z - y, q = u * u + v * v; if (q > 14400) continue; const w = 62 / (110 + q), m = Math.sqrt(q + 60); s += w; a += w * u / m; b += w * v / m } const k = (j * N + i) * 4; [s, a, b, 1].forEach((v, n) => { h[k + n] = T.DataUtils.toHalfFloat(v) }) } const t = new T.DataTexture(h, N, N, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; glowMap.value = t }
export const wire = s => Object.assign(s.uniforms, {zone, front, leak, cheer, glowMap, pot, head, tA, tB, tC, tD, cars, tops, whole, bay, glen, gush, yard, grove, lots, spill, roofAt, beat: clock})
// potAt: the vault and the lit cars. litAt: 1 where the light has reached. fillAt: all of it, falling on walls and ground
// Downtown comes back one block at a time, so its light is kept per block
export const TOWN = `uniform sampler2D lots;
float inTown(vec3 w){return step(distance(w.xz,vec2(330.,130.)),335.);}
float townAt(vec3 w,float late){return smoothstep(0.,.3,textureLod(lots,((w.xz-vec2(330.,130.))/63.+8.5)/16.,0.).r*1.3-late*.038)*smoothstep(334.,300.,distance(w.xz,vec2(330.,130.)));}
vec3 streetAt(vec3 w){vec2 g=mod(w.xz-vec2(330.,130.)+31.5,63.)-31.5,e=31.5-abs(g),l=60./(60.+e*e);return vec3(1.15*(l.x+l.y)+.1,sign(g)*l);}
`
export const LIT = `${TOWN}uniform vec4 zone;uniform vec3 pot,tA,tB,tC,tD;uniform vec2 cars;uniform vec3 tops;uniform vec2 roofAt[3];uniform float front,leak,cheer,beat,head,whole,bay,glen,gush,yard,grove;uniform vec4 spill[3];uniform sampler2D glowMap;
float reach(vec3 w){return distance(w.xz,zone.xz);}
float lineAt(vec3 w){return w.z-head-abs(w.x+560.)*.55;}
float lineIn(vec3 w){return step(abs(w.x+560.),122.)*step(abs(w.z-430.),243.);}
float westIn(vec3 w){return step(w.x,-676.)*step(-805.,w.x)*step(abs(w.z-430.),243.);}
float topsAt(vec3 w){return max(tops.x-distance(w.xz,roofAt[0]),max(tops.y-distance(w.xz,roofAt[1]),tops.z-distance(w.xz,roofAt[2])));}
float inPort(vec3 w){return step(distance(w.xz,vec2(900.,720.)),345.);}
float inGlen(vec3 w){return step(distance(w.xz,vec2(-130.,-520.)),215.);}
float inGrove(vec3 w){return step(distance(w.xz,vec2(-960.,-330.)),290.);}
float groveAt(vec3 w){return grove-distance(w.xz,vec2(-960.,-330.));}
float inYard(vec3 w){return step(distance(w.xz,vec2(860.,-480.)),270.);}
float yardAt(vec3 w){return yard-distance(w.xz,vec2(860.,-480.));}
float nook(vec3 w){return max(inTown(w),max(max(inPort(w),inGlen(w)),max(inYard(w),inGrove(w))));}
float glenAt(vec3 w){return glen-distance(w.xz,vec2(-130.,-600.));}
float bayAt(vec3 w){return bay-distance(w.xz,vec2(900.,1000.));}
float spillAt(vec3 w){float s=0.;for(int i=0;i<3;i++){vec4 q=spill[i];float d=distance(w.xz,q.xy);s=max(s,q.w*(smoothstep(q.z,q.z*.4,d)*.55+exp(-pow((d-q.z)/11.,2.))*exp(-q.z*.008)*1.6));}return s;}
float litAt(vec3 w,float late){float o=0.;if(inTown(w)>.5)o=townAt(w,late);else if(inGrove(w)>.5)o=smoothstep(0.,12.,groveAt(w)-late)*step(1.,grove)*smoothstep(290.,235.,distance(w.xz,vec2(-960.,-330.)));else if(inYard(w)>.5)o=smoothstep(0.,12.,yardAt(w)-late)*step(1.,yard)*smoothstep(270.,215.,distance(w.xz,vec2(860.,-480.)));else if(inGlen(w)>.5)o=smoothstep(0.,12.,glenAt(w)-late)*step(1.,glen)*smoothstep(215.,170.,distance(w.xz,vec2(-130.,-520.)));else if(inPort(w)>.5)o=smoothstep(0.,12.,bayAt(w)-late)*step(1.,bay)*smoothstep(345.,275.,distance(w.xz,vec2(900.,720.)));else{float d=reach(w),e=max(smoothstep(0.,9.,topsAt(w)-late)*westIn(w),smoothstep(0.,9.,whole-distance(w.xz,vec2(-560.,430.))-late)*step(max(abs(w.x+560.),abs(w.z-430.)),245.));o=max(e,max(smoothstep(0.,9.,front-d-late)*smoothstep(zone.w+2.,zone.w-14.,d),smoothstep(0.,9.,lineAt(w)-late)*lineIn(w)));}return o;}
float rimAt(vec3 w){if(inGrove(w)>.5){float q=groveAt(w)/9.;return exp(-q*q)*step(2.,grove)*step(grove,410.);}if(inYard(w)>.5){float q=yardAt(w)/9.;return exp(-q*q)*step(2.,yard)*step(yard,410.);}if(inGlen(w)>.5){float q=glenAt(w)/8.;return exp(-q*q)*step(2.,glen)*step(glen,325.);}if(inPort(w)>.5){float q=bayAt(w)/9.;return exp(-q*q)*step(2.,bay)*step(bay,610.);}float d=reach(w),k=(front-d)/7.,j=lineAt(w)/9.,m=topsAt(w)/8.;return exp(-m*m)*westIn(w)*step(3.,max(tops.x,max(tops.y,tops.z)))+exp(-k*k)*smoothstep(zone.w+2.,zone.w-14.,d)*step(4.,front)+exp(-j*j)*lineIn(w);}
float barAt(vec3 w,vec3 n,vec3 a,vec3 b){vec3 e=b-a;vec3 l=a+e*clamp(dot(w-a,e)/dot(e,e),0.,1.)-w;float q=dot(l,l);return max(0.,dot(n,l)/sqrt(q)*.75+.25)*190./(150.+q);}
vec3 potAt(vec3 w,vec3 n){vec3 l=pot-w;float q=dot(l,l);vec3 s=vec3(1.,.56,.16)*leak*max(0.,dot(n,l)/sqrt(q)*.8+.2)*260./(190.+q);if(cars.x+cars.y>.01)s+=vec3(1.,.66,.32)*(cars.x*barAt(w,n,tA,tB)+cars.y*barAt(w,n,tC,tD));return s;}
vec3 fillAt(vec3 w,vec3 n){float p=litAt(w,0.);vec3 s=vec3(0.);if(p>0.){s=vec3(.07,.06,.10);vec3 m=texture2D(glowMap,(w.xz-vec2(${BOX[0]}.,${BOX[1]}.))/${BOX[2] * 2}.+.5).rgb;float up=w.y-zone.y-10.6;
if(inTown(w)>.5){m=streetAt(w);up=max(0.,w.y-28.)*.3;}else if(inGrove(w)>.5){float r_=distance(w.xz,vec2(-960.,-330.));m=vec3(1.35*exp(-r_*r_/34000.)+.4,0.,0.);up=max(0.,w.y-30.)*.25;s+=vec3(.0,.12,.05)*step(.6,n.y);}else if(inYard(w)>.5){float r_=distance(w.xz,vec2(860.,-480.));m=vec3(1.5*exp(-r_*r_/26000.)+.35,0.,0.);up=max(0.,w.y-30.);s+=vec3(.0,.16,.05)*step(.6,n.y);}else if(nook(w)>.5){vec2 g=mod(w.xz-vec2(764.,615.)+vec2(28.,30.),vec2(56.,60.))-vec2(28.,30.);float q=dot(g,g);m=vec3(1.9*95./(95.+q),-g/sqrt(q+60.)*1.1*95./(95.+q));up=max(0.,w.y-24.);}s+=vec3(1.,.62,.3)*(m.x*(.15+.62*max(0.,n.y)*step(up,0.))+.95*max(0.,dot(n.xz,m.yz)))/(1.+max(0.,up)*max(0.,up)*.012);
vec3 hue=mix(vec3(1.,.16,.5),mix(vec3(.1,.75,1.),vec3(1.,.55,.1),smoothstep(-.2,.5,sin(w.x*.052+1.))),smoothstep(-.3,.4,sin(w.z*.047+w.x*.021)));s+=hue*.26*exp(-max(0.,w.y-zone.y)*.035);s=min(s,vec3(1.05))*p;}
return s+potAt(w,n)+vec3(1.,.72,.36)*rimAt(w)*1.1;}
`
