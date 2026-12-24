// Camera coordinates in plate radii. A bookmark carries one point. It has no player state.
import {revisit} from './look/laws.mjs'
const wide=Object.freeze({phase:'wide',x:0,y:0,z:0,zoom:1,roll:0,id:null})
const phases=['wide','sweep','pause','approach','found','release']
const valid=n=>Number.isSafeInteger(n)&&n>=0
const point=a=>Array.isArray(a)&&a.length===3&&[0,1,2].every(i=>Number.isFinite(a[i])&&Math.abs(a[i])<=1)
const ease=t=>t*t*(3-2*t)
function one(rows,id){
  if(!Array.isArray(rows)||!valid(id))return null
  let found=null
  for(const row of rows)if(row?.id===id){
    if(found)return null
    found=row
  }
  return point(found?.at)?found:null
}
export function bookmark(rows,id,tick){
  const row=one(rows,id)
  return row&&valid(tick)?Object.freeze({id,tick,at:Object.freeze([...row.at])}):null
}
// Evaluate this on the saved beat, reconstructed from moves. The simulation clock never reads the lens.
export function secondLook(mark,rows,tick,frame,{cancel=false,reduced=false}={}){
  if(!valid(frame)||!frame||frame>=180)return wide
  const row=one(rows,mark?.id)
  const facts=Number(!!row)+2*Number(valid(tick)&&mark?.tick===tick)+
    4*Number(!!row&&point(mark.at)&&mark.at.every((x,k)=>x===row.at[k]))+
    8*Number(cancel===false)
  const stage=revisit(facts,frame<50?1:frame<65?2:frame<115?3:frame<146?4:5)
  if(!stage)return wide
  const {id,at}=mark
  if(reduced)return {...wide,phase:'found',id}
  if(stage===1){
    const t=frame/50,d=Math.sin(Math.PI*t)**2
    return {id,phase:'sweep',x:.34*d,y:-.12*d,z:0,roll:.16*d,zoom:1+.37*d}
  }
  if(stage===2)return {...wide,phase:'pause',id}
  const t=stage===3?ease((frame-65)/50):stage===4?1:ease((180-frame)/34)
  return {id,phase:phases[stage],x:t*at[0],y:t*at[1],z:t*at[2],roll:-.09*Math.sin(Math.PI*t),zoom:1+1.36*t}
}
export function through(view,[x,y,z]){
  if(view.zoom===1&&view.roll===0)return [x,y]
  // Ease into parallax early, then cap it. At a two-radius separation the
  // denominator still has at least .12 left, even at full magnification.
  const depth=.44*(1-Math.exp(-2*(view.zoom-1)))
  const k=view.zoom/(1-(z-view.z)*depth)
  const c=Math.cos(view.roll),s=Math.sin(view.roll)
  return [(c*(x-view.x)-s*(y-view.y))*k,(s*(x-view.x)+c*(y-view.y))*k]
}
