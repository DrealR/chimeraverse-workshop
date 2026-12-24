// One point is one lantern diameter. Body identity never travels with a traded destination.
import { SHAPES, pair, trade, step, nearest } from '../../mirror-drum/flock.mjs'
import { cloneName } from '../../shared/names.mjs'
import { shade } from './rattle/laws.mjs'

export const ROOM=1.25, RATE=60, LIMIT=1000
const byte=n=>Number.isInteger(n) && n>=0 && n<=255
const checkColour=c=>Array.isArray(c) && c.length===3 && [0,1,2].every(k=>byte(c[k]))

// Never average the averages. Four red bodies and one blue always count four to one,
// even if the four travel as a single group before meeting the blue.
export function mix(colours) {
  const n=colours.length
  if(!n || n>LIMIT || !Array.from(colours).every(checkColour)) throw RangeError('One RGB triple per body')
  return Object.freeze([0,1,2].map(k=>{
    const sum=colours.reduce((a,c)=>a+c[k],0)
    return shade(Math.floor(sum/n),Math.floor(256*(sum%n)/n))
  }))
}

function pool(n) {
  if(n===1) return [[0,0,0]]
  const places=Array.from({length:n},(_,i)=>{
    const a=i*2.399963229728653,r=1.06*Math.sqrt(i+.5)
    return [r*Math.cos(a),r*Math.sin(a),0]
  })
  return places.sort((a,b)=>a[0]-b[0])
}

// Each destination belongs to exactly one group. The free bodies share the unbound pool.
const shapes={...SHAPES,bridge(n) {
  const cols=Math.ceil(Math.sqrt(n*3.6))
  return Array.from({length:n},(_,i)=>{
    const col=i%cols, level=Math.floor(i/cols)
    const x=col-(cols-1)/2
    return [x*1.75,1.75*((Math.ceil(n/cols)-1)/2-level)+Math.cos(Math.PI*x/cols)*cols*.27-cols*.15,0]
  })
}}
function arrange(groups,at,home) {
  const routes=groups.map(group=>{
    let places=group.shape?shapes[group.shape](group.ids.length):pool(group.ids.length)
    const span=nearest(places)
    if(span<1.5) places=places.map(p=>p.map(x=>x*1.5/span))
    const xs=places.map(p=>p[0])
    return {free:!group.shape,ids:group.ids,places,left:Math.min(...xs),right:Math.max(...xs)}
  })
  let x=1.25
  for(const r of routes) {
    r.places=r.places.map(([u,v,w])=>[r.free?u+home.x:u-r.left+x,v,w])
    r.who=pair(r.ids.map(i=>at[i]),r.places)
    if(!r.free)x+=r.right-r.left+3
  }
  return routes
}

export function bodies(colours) {
  if(!Array.isArray(colours) || !colours.length || colours.length>LIMIT || !Array.from(colours).every(checkColour))
    throw RangeError('Give 1 to 1000 bodies their own RGB colours')
  const originals=colours.map(c=>Object.freeze([...c])), ids=originals.map((_,i)=>i)
  const index=id=>{
    if(!Number.isInteger(id)||id<1||id>ids.length) throw RangeError('Unknown body')
    return id-1
  }
  const names=new Map()
  const radius=1.06*Math.sqrt(ids.length)+1.2
  const home=Object.freeze({x:-radius-1.2,y:0,z:0,radius})
  let at=pool(ids.length).map(([x,y,z])=>[x+home.x,y,z]),members=ids.map(()=>null),routes=[],tick=0,minGap=nearest(at)
  const frame=()=>Object.freeze(at.map((p,i)=>{
    const group=members[i]
    return Object.freeze({id:i+1,at:Object.freeze([...p]),colour:group?.colour??originals[i],original:originals[i],
      name:group?.name??null,mission:group?.mission??null,tick})
  }))
  function change(next) {
    const free=ids.filter(i=>!next[i])
    const groups=Array.from(new Set(next.filter(Boolean)))
    if(free.length) groups.push({ids:free})
    routes=arrange(groups,at,home)
    members=next
  }
  function join(selection,mission,shape='butterfly') {
    if(!Array.isArray(selection)||selection.length<2||selection.length>ids.length||new Set(selection).size!==selection.length)
      throw RangeError('Choose distinct bodies')
    if(typeof mission!=='string'||!mission.trim()||mission.length>100)throw Error('A Chimera needs a mission')
    if(!['butterfly','heart','ball','bridge'].includes(shape))throw RangeError('Unknown shape')
    const chosen=new Set()
    for(const id of selection){
      const i=index(id)
      for(const j of members[i]?.ids??[i])chosen.add(j)
    }
    const groupIds=ids.filter(i=>chosen.has(i))
    const key=JSON.stringify([groupIds,mission.trim()])
    const name=names.get(key)??(names.size?cloneName('Chimera',[...names.values()]):'Chimera')
    const group={name,mission:mission.trim(),shape,ids:groupIds,colour:mix(groupIds.map(i=>originals[i]))}
    change(members.map((old,i)=>chosen.has(i)?group:old))
    names.set(key,name)
    return name
  }
  function split(id) {
    const selected=id===undefined?null:members[index(id)]
    if(id!==undefined&&!selected) return false
    if(!members.some(Boolean))return false
    change(members.map(group=>!selected||group===selected?null:group))
    return true
  }
  function advance() {
    if(!routes.length){tick++;return 0}
    const targets=new Array(ids.length),assignments=[]
    for(const r of routes){
      const who=trade(r.ids.map(i=>at[i]),r.who,r.places,ROOM)
      assignments.push(who)
      r.ids.forEach((i,k)=>{targets[i]=r.places[who[k]]})
    }
    const next=step(at,targets,1/RATE,ROOM)
    const gap=nearest(next)
    let maxMove=0,far=0
    for(const i of ids) {
      const [x,y,z]=next[i], [u,v,w]=at[i], [a,b,c]=targets[i]
      maxMove=Math.max(maxMove,Math.hypot(x-u,y-v,z-w))
      far=Math.max(far,Math.hypot(x-a,y-b,z-c))
    }
    // For a pair along straight segments, squared distance equals the interpolation
    // of the endpoint squares minus t*(1-t)*|deltaA-deltaB|². Bound that last
    // term by maxMove². A rejected step changes neither the slots nor the clock.
    if(!(Math.min(gap,minGap)**2-maxMove**2>1)) throw Error('Step would put bodies too close')
    minGap=gap
    at=next
    routes.forEach((r,i)=>{r.who=assignments[i]})
    tick++
    if(far<1e-5) routes=[]
    return far
  }
  const inside=(p)=>Math.hypot(p[0]-home.x,p[1],p[2])<=home.radius
  return Object.freeze({join,split,advance,frame,home,inside,get count(){return at.filter(inside).length},get tick(){return tick},get gap(){return minGap},get moving(){return !!routes.length}})
}
