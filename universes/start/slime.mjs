// The rule. A slime splits and joins, and nothing is ever lost.
export const size=s=>Math.sqrt(s.amount)
export const total=slimes=>slimes.reduce((sum,s)=>sum+s.amount,0)
export const split=s=>{
  if(s.amount<2)return [s]
  const small=Math.floor(s.amount/2),push=size(s)*.06
  return [{...s,amount:s.amount-small,vx:s.vx-push,age:0},{...s,amount:small,vx:s.vx+push,age:0}]
}
export const join=(a,b)=>{
  const amount=a.amount+b.amount,mix=k=>(a[k]*a.amount+b[k]*b.amount)/amount
  return {x:mix('x'),y:mix('y'),vx:mix('vx'),vy:mix('vy'),amount,age:0}
}
