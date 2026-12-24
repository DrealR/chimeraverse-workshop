// A fixed 60 Hz move. A wish can choose a small motion, never a program.
export function hop(tick){
  if(!Number.isInteger(tick)||tick<0||tick>42)return 0
  const t=tick/60
  return Math.max(0,4.905*t*(.7-t))
}
export function track(tick){
  if(!Number.isInteger(tick)||tick<0||tick>90)return 0
  return Math.sin(Math.PI*tick/90)**2*.48
}
export function tryMove(name){
  const sample=name==='jump'?hop:name==='walk'?track:null
  if(!sample)return null
  const ticks=name==='jump'?42:90
  const points=Array.from({length:ticks+1},(_,i)=>sample(i))
  return {name,ticks,peak:Math.max(...points),home:Math.abs(points[ticks])<1e-9,
    bounded:points.every(x=>x>=0&&x<.61),points}
}
export function heart(i,n,r=1){
  if(!Number.isInteger(i)||!Number.isInteger(n)||i<0||n<=0||i>=n||!Number.isFinite(r)||r<=0)return null
  const a=2*Math.PI*i/n
  return [r*Math.sin(a)**3,r*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16]
}
export function lightPositions(count,portrait){
  if(!Number.isSafeInteger(count)||count<0)return []
  const span=portrait?.65:1.65
  return [[-span,1.34,2.05],[span,1.48,1.86],[-span*1.37,.72,1.33],[span*1.38,.86,1.13]].slice(0,Math.min(4,count))
}

// A helper enters from the far side of the water. x and z ease to rest,
// while vertical motion follows the same gravity as a player's jump.
export function arrive(tick,seat,portrait,still=false){
  if(seat!==0&&seat!==1||!Number.isInteger(tick)||tick<0)return null
  const k=still?42:Math.min(42,tick),u=1-k/42,s=u*u*(3-2*u)
  return [(seat?1:-1)*((portrait?.845:1.14)+1.56*s),hop(k),2.29-.2*seat-1.45*s]
}
