// Skiff keeps each place on the shore. These are pictures of a receipt.
// No date, helper count or passage of time can repair something or add a stone.
import {crossed,mended,pointed} from './bridge/laws.mjs'
const {sin,cos,PI,hypot,min}=Math
const phases=['waiting','offered','reached','verified','missed']
// The role on a card names the viewer. Only the maker can confirm in
// change(), and all permitted viewers see the same confirmed picture.
export function choice(w){
  const {id,kind,phase,target,steps}=w??{}
  return {id,kind,site:landmark({kind,phase,target,steps})}
}
export const canVisit=w=>landmark(w)!==null
export function landmark(w){
  const {kind,phase}=w??{}
  if(!['goal','bug'].includes(kind)||!phases.includes(phase))return null
  const goal=kind==='goal',fixed=!!mended(Number(goal),phases.indexOf(phase))
  if(!goal)return {kind:'crack',fixed}
  const target=w.target
  if(target==null){
    const n=w.steps
    if(!Number.isSafeInteger(n)||n<0)return null
    return {kind:'islands',fixed,lit:min(n,20),total:null}
  }
  const {have,want}=target
  if(!Number.isInteger(want)||want<1||want>255||!Number.isInteger(have)||have<0||have>want)return null
  return {kind:'bridge',fixed:fixed&&have===want,lit:crossed(have,want),total:min(want,20)}
}
// These coordinates are fractions of the visible game rectangle. They are
// made only from a deliberate point. Neither the game nor a helper sees them.
export function spot(value){
  const {x,y}=value??{}
  const byte=n=>Number.isInteger(n)&&n>=0&&n<255?n:255
  return pointed(byte(x),byte(y))?{x,y}:null
}
export function pointAt(rect,clientX,clientY){
  const {left,top,width,height}=rect
  if(![left,top,width,height,clientX,clientY].every(Number.isFinite)||width<=0||height<=0)return null
  const u=(clientX-left)/width,v=(clientY-top)/height
  if(u<0||u>1||v<0||v>1)return null
  return spot({x:Math.round(254*u),y:Math.round(254*v)})
}
export function spotFor(room,rows){
  if(!room)return null
  // Match the door. An older closed bug cannot speak for an open one.
  const closed=markAt(room,rows)==='closed'
  const matches=rows.filter(w=>w.room===room&&w.role==='maker'&&w.kind==='bug'&&
    phases.includes(w.phase)&&(w.phase==='verified')===closed&&spot(w.spot))
  const newest=matches.sort((a,b)=>b.id-a.id)[0]
  return newest?spot(newest.spot):null
}
export function markAt(room,rows){
  if(!room)return 'none'
  const bugs=rows.filter(w=>w.kind==='bug'&&w.room===room&&w.role==='maker')
  if(!bugs.length)return 'none'
  return bugs.every(w=>w.phase==='verified')?'closed':'open'
}
export function markerHit(rect,clientX,clientY,points,head){
  const {width:w,height:h,left,top}=rect
  if(!(w>0&&h>0)||![w,h,left,top,clientX,clientY].every(Number.isFinite))return null
  const x=clientX-left,y=clientY-top
  if(x<0||x>w||y<0||y>h)return null
  const near=(q,d)=>q&&q.z>0&&hypot(q.x*w-x,q.y*h-y)<d
  const i=points.findIndex(p=>near(p,33))
  return i>=0?i:near(head,h*.23)?-1:null
}
// A gently arched path ends at the foot of the glass ring.
export const path=t=>[.73+2.52*t+.71*sin(PI*t),.18+.53*sin(PI*t)+.24*t,1.33-9.04*t]
const amber=[1,.52,.13],sun=[3,1.49,.32],dusk=[.12,.28,.38],aqua=[.06,.71,.89]
const X=[1,0,0],Y=[0,1,0]
const delta=(a,b)=>b.map((v,i)=>v-a[i])
function strand(lines,p,q,d,col){
  const v=delta(p,q),length=hypot(...v)
  if(!length)return
  const dir=v.map(n=>n/length)
  for(const [point,k] of [[p,-1],[p,1],[q,1],[p,-1],[q,1],[q,-1]])
    lines.push(...point,k,...dir,d,...col,1)
}
const joint=[[0,1.23],[.15,.94],[-.09,.69],[.055,.44],[-.2,.23],[.12,-.02],[-.08,-.26],[.03,-.58],[-.17,-.74],[.02,-1.14]]
function seam({fixed},{stone,spark,lines},light){
  const x=1.17,y=1.48,z=-1.52
  const gap=fixed?.018:.115,c=fixed?amber:aqua
  // The matching teeth belong to two halves of a single weathered marker.
  for(const side of [-1,1])for(let j=1;j<joint.length;j++){
    const [ax,ay]=joint[j-1],[bx,by]=joint[j],edge=(ax+bx)*.5+side*gap
    const outer=side*(.81-.17*ay*ay),width=Math.abs(outer-edge)/2
    const at=[x+(outer+edge)*.5,y+(ay+by)*.5,z]
    stone(X,Y,at,[width,(ay-by)*.51,.24],0,[.2,.38,.44],.22+j*.07,0,.085,.2)
  }
  const line=(points,width)=>{
    let before=null
    for(const [u,v] of points){
      const p=[x+u,y+v,z+.26]
      if(before)strand(lines,before,p,width,c.map(n=>n*(fixed?.91:1.49)))
      if(!fixed)spark(p,.23,c.map(n=>n*.26*light))
      before=p
    }
  }
  line(joint,fixed?.017:.045)
  if(!fixed)for(const sign of [-1,1]){
    line([[.055,.44],[.32*sign,.55],[.46*sign,.49],[.69*sign,.66]],.019)
    line([[-.08,-.26],[.29*sign,-.33],[.49*sign,-.56]],.014)
  }
  for(let j=0;j<4;j++){
    const t=.53-.43*j
    if(fixed)strand(lines,[x-.21,y+t-.05,z+.28],[x+.21,y+t+.05,z+.28],.022,sun)
    else spark([x+.22*sin(j*2.4),y+t,z+.38],.074,[.12,2.5,3.1])
  }
}
export function buildSite(site,draw,time){
  const {kind,fixed,lit,total}=site??{}
  if(!Number.isFinite(time)||typeof fixed!=='boolean')return
  const {stone,spark}=draw,light=.88+.12*sin(time*1.7)
  if(kind==='crack')return seam({fixed},draw,light)
  const island=kind==='islands'
  if(island?total!==null:kind!=='bridge'||!Number.isInteger(total)||total<1||total>20)return
  const n=total??20
  if(!Number.isInteger(lit)||lit<0||lit>n||(!island&&fixed&&lit!==n))return
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,p=path(t),a=path(i/n),b=path((i+1)/n),d=delta(a,b)
    const length=hypot(d[0],d[2]),right=[-d[2]/length,0,d[0]/length]
    const k=i+1
    if(k>lit){
      if(total)for(const side of [-1,1])spark(p.map((x,j)=>x+right[j]*.62*side),.046,[.13,.57,.7])
      continue
    }
    if(island)p[0]+=.34*cos(i*PI)
    const span=island?.4:.60
    stone(right,Y,p,[span,.085,length*.43],0,i%2?[.98,.48,.17]:[.94,.7,.24],i*.147,0,.28,.37)
    for(const side of [-1,1]){
      const tip=p.map((x,j)=>x+right[j]*(span-.046)*side)
      tip[1]+=.13
      stone(X,Y,tip,[.052,.088,.052],0,amber,.18,2,.7,.77)
      spark(tip,.34,sun.map(x=>.14*x*light))
      if(!island&&k<lit){
        const next=path((k+.5)/n).map((x,j)=>x+right[j]*(span-.046)*side)
        next[1]+=.13
        strand(draw.lines,tip,next,.014,sun)
      }
    }
    const page=[p[0],p[1]+.097,p[2]]
    stone(right,Y,page,[span*.39,.017,min(.028,length*.11)],0,dusk,.12,0,.07,.18)
  }
  if(fixed)for(let i=0;i<48;i++){
    const a=i*PI/24+time*.18
    spark([3.25+1.46*cos(a),2.01+1.46*sin(a),-7.66],.074,sun)
  }
}

