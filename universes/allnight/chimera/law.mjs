import {keep as keep_} from './kept.mjs'
// One law for every world: a place is made of small blocks. Each block has a
// weight, a stiffness, a strength and a toughness, and the world's gravity
// decides what can stand. Values are ordinary handbook figures in SI units,
// rounded. They set how worlds differ from each other. They are not a
// certified structural calculation.
export const EARTH=9.80665
const M=(id,name,density,young,strength,toughness,bounce)=>Object.freeze({id,name,density,young,strength,toughness,bounce})
export const materials=Object.freeze({
  glass: M(1,'glass', 2500, 70e9, 40e6,    9, .62),
  cedar: M(2,'cedar',  380,  9e9, 45e6,  350, .30),
  paper: M(3,'paper',  700,  3e9, 30e6,  900, .12),
  bronze:M(4,'bronze',8800,110e9,240e6,30000, .52),
  steel: M(5,'steel', 7850,200e9,400e6,60000, .58),
  stone: M(6,'stone', 2700, 50e9, 12e6,   60, .22),
  ice:   M(7,'ice',    917,  9e9,  1e6,    1, .35)
})
const byId=[];for(const m of Object.values(materials))byId[m.id]=m
export const materialOf=id=>byId[id]??materials.stone
const positive=(n,what)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<=0)throw new RangeError(what+' must be a positive number');return n}

// Greenhill, 1881: a round column buckles under its own weight at this height.
export function tallest(m,radius,gravity){
  positive(radius,'radius');positive(gravity,'gravity')
  return Math.cbrt(7.8373*m.young*radius*radius/(4*m.density*gravity))
}
export function radiusFor(m,height,gravity,safety=1){
  positive(height,'height');positive(gravity,'gravity');positive(safety,'safety')
  return safety*Math.sqrt(4*m.density*gravity*(height*height*height)/(7.8373*m.young))
}
// How high a plain stack can go before its lowest block crushes.
export const crushHeight=(m,gravity)=>m.strength/(m.density*positive(gravity,'gravity'))
// A knock travels at the speed of sound in the material. This is the delay.
export const soundDelay=(m,distance)=>distance/Math.sqrt(m.young/m.density)

export function makeGrid(X,Y,Z,cell=.125,shared=false){
  for(const n of [X,Y,Z])if(!Number.isSafeInteger(n)||n<1||n>2048)throw new RangeError('grid size')
  const cells=new Uint8Array(shared?new SharedArrayBuffer(X*Y*Z):X*Y*Z)
  const at=(x,y,z)=>x+X*(z+Z*y)
  return  keep_({X,Y,Z,cell,cells,at,
    inside:(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z,
    get:(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?cells[at(x,y,z)]:0,
    set(x,y,z,v){if(x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z)cells[at(x,y,z)]=v}},()=>({set:[X,Y,Z,cell,shared],held:[cells]}),v_=>{[X,Y,Z,cell,shared]=v_})
}
export function count(g){let n=0;for(let i=0;i<g.cells.length;i++)if(g.cells[i])n++;return n}
const around=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]

// Energy spreads block to block. Each one it breaks costs the toughness of
// its six faces. What arrives first breaks first, so the crack has a visible
// front that runs at the material's own speed.
export function strike(g,{x,y,z,energy}){
  for(const n of [x,y,z])if(!Number.isSafeInteger(n))throw new TypeError('strike a whole block')
  if(typeof energy!=='number'||!Number.isFinite(energy)||energy<0)throw new RangeError('energy')
  if(!g.get(x,y,z))return []
  const face=g.cell*g.cell,seen=new Set([g.at(x,y,z)]),out=[]
  let front=[{x,y,z,at:0}],left=energy
  while(front.length){
    front.sort((a,b)=>a.at-b.at||a.y-b.y||a.z-b.z||a.x-b.x)
    const c=front.shift(),id=g.get(c.x,c.y,c.z),m=materialOf(id)
    const cost=6*face*m.toughness
    if(left<cost)continue
    left-=cost;out.push({...c,id})
    for(const [i,j,k] of around){
      const X=c.x+i,Y=c.y+j,Z=c.z+k
      if(!g.get(X,Y,Z)||seen.has(g.at(X,Y,Z)))continue
      seen.add(g.at(X,Y,Z))
      const d=Math.hypot(X-x,Y-y,Z-z)*g.cell
      front.push({x:X,y:Y,z:Z,at:Math.max(c.at,soundDelay(m,d))})
    }
  }
  return out
}
// Blocks joined to the ground stay. Everything else is rubble: it drops, and
// where it cannot drop it rolls off to a lower neighbour until it heaps at
// rest. Matter is moved, never made or removed.
export function settle(g,broken=[],{gravity=EARTH}={}){
  positive(gravity,'gravity')
  const {X,Z,cells,at}=g,held=new Uint8Array(cells.length),loose=new Uint8Array(cells.length)
  for(const b of broken)if(g.get(b.x,b.y,b.z))loose[at(b.x,b.y,b.z)]=1
  const flood=()=>{
    held.fill(0);const queue=[]
    const hold=(x,y,z)=>{
      if(!g.inside(x,y,z))return
      const i=at(x,y,z)
      if(cells[i]&&!held[i]&&!loose[i]){held[i]=1;queue.push(x,y,z)}
    }
    for(let z=0;z<Z;z++)for(let x=0;x<X;x++)hold(x,0,z)
    for(let q=0;q<queue.length;q+=3)for(const [a,b,c] of around)hold(queue[q]+a,queue[q+1]+b,queue[q+2]+c)
  }
  flood()
  const rubble=[]
  for(let y=0;y<g.Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++){
    const i=at(x,y,z);if(cells[i]&&!held[i])rubble.push({x,y,z})
  }
  const open=(x,y,z)=>g.inside(x,y,z)&&!cells[at(x,y,z)]
  let longest=0,moving=true
  const moved=new Set()
  // Every move lowers one block, so the total height falls and this must end.
  while(moving){
    moving=false
    for(let n=0;n<rubble.length;n++){
      const p=rubble[n],from=p.y,id=cells[at(p.x,p.y,p.z)]
      const start=at(p.x,p.y,p.z);cells[start]=0
      for(;;){
        while(open(p.x,p.y-1,p.z))p.y--
        // The first way down turns with the block, so a heap spreads evenly.
        let rolled=false
        for(let k=0;k<4&&!rolled;k++){
          const [a,,c]=around[[0,1,4,5][(k+p.x+p.y+p.z+n)%4]]
          if(open(p.x+a,p.y,p.z+c)&&open(p.x+a,p.y-1,p.z+c)){p.x+=a;p.z+=c;p.y--;rolled=true}
        }
        if(!rolled)break
      }
      const end=at(p.x,p.y,p.z);cells[end]=id
      if(end!==start){moving=true;moved.add(n);longest=Math.max(longest,Math.sqrt(2*(from-p.y)*g.cell/gravity))}
    }
  }
  loose.fill(0);flood()
  let floating=0
  for(let i=0;i<cells.length;i++)if(cells[i]&&!held[i])floating++
  return {fallen:moved.size,floating,seconds:longest}
}
