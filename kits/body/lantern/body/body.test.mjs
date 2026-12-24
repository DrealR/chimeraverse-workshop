import test from 'node:test'
import assert from 'node:assert/strict'
import {bodies,mix} from './body.mjs'
import {readOwn,readPlan,writePlan} from './plan.mjs'
import {shade} from './rattle/laws.mjs'
import {cases} from './rattle/cases.mjs'
const red=[255,0,0],blue=[0,0,255],white=[255,255,255]
const colours=n=>Array.from({length:n},(_,i)=>[i%256,(i*11+37)%256,(i*7+18)%256])
const ids=n=>Array.from({length:n},(_,i)=>i+1)
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
test('all 65,536 colour roundings are half up and do not roll white into black',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++)assert.equal(shade(a,b),cases.shade(a,b))
  for(const n of [1,2,3,8,127,255,256,511,999,1000]){
    const c=colours(n)
    assert.deepEqual(mix(c),[0,1,2].map(k=>Math.round(c.reduce((a,b)=>a+b[k],0)/n)))
  }
})
test('four red joining one blue still count four to one after forming two teams',()=>{
  const input=[[...red],red,red,red,blue,white]
  const h=bodies(input)
  input[0][2]=255
  assert.equal(h.join([2,1,3,4],'Hold the arch'),'Chimera')
  assert.equal(h.join([5,6],'Catch the light'),'Chimera-02')
  assert.ok(h.split(5))
  assert.equal(h.join([4,5],'Carry the light'),'Chimera-03')
  const five=h.frame().slice(0,5)
  assert.ok(five.every(b=>b.name==='Chimera-03'))
  for(const b of five)assert.deepEqual(b.colour,[204,0,51])
  assert.equal(h.frame()[5].name,null)
  h.split(2)
  assert.deepEqual(h.frame().map(b=>b.colour),[red,red,red,red,blue,white])
  assert.equal(h.join([1,2,3,4],'Hold the arch'),'Chimera')
})
test('bad choices change neither time, places, colour nor membership',()=>{
  const h=bodies([red,blue,white]),before=h.frame()
  for(const list of [[0,2],[1,1],[1,5],[1.2,3],[],[2]])assert.throws(()=>h.join(list,'Test'))
  assert.throws(()=>h.join([1,2],' '));assert.throws(()=>h.join([1,2],'Test','shell'))
  assert.throws(()=>h.split(NaN));assert.deepEqual(h.frame(),before)
  assert.throws(()=>{before[0].original[0]=0})
  for(const c of [[],Array(2),Array(1001).fill(red),[[NaN,0,0]],[[0,0,256]],[[0,1]],[[2,'2',3]]])assert.throws(()=>bodies(c))
})
test('two shapes can join midway, split while moving, and arrive without two bodies sharing space',()=>{
  const c=colours(24),h=bodies(c)
  h.join(ids(14),'Gather the wing')
  h.join(ids(10).map(i=>i+14),'Gather the heart','heart')
  let lo=Infinity
  for(let tick=0;tick<580;tick++){
    if(tick===28)h.join([7,17],'Make a single wing')
    if(tick===77)h.split(1)
    const before=h.frame()
    h.advance()
    const after=h.frame()
    assert.deepEqual(after.map(b=>b.id),ids(24))
    for(let i=0;i<24;i++)for(let j=0;j<i;j++){
      const a=before[i].at.map((v,k)=>v-before[j].at[k]),d=after[i].at.map((v,k)=>v-after[j].at[k]-a[k])
      const dot=(x,y)=>x.reduce((v,r,i)=>v+r*y[i],0)
      const t=Math.max(0,Math.min(1,-dot(a,d)/dot(d,d)||0))
      lo=Math.min(lo,Math.hypot(...a.map((v,k)=>v+t*d[k])))
    }
  }
  console.log('continuous closest',lo.toFixed(5))
  assert.ok(lo>1);assert.equal(h.moving,false)
  assert.deepEqual(h.frame().map(b=>b.colour),c)
})
test('a single passive record and the game agree even when another line is corrupt',()=>{
  const h=bodies(colours(8))
  h.join(ids(8),'One wing');for(let i=0;i<45;i++)h.advance()
  const text=writePlan(h.frame()),rows=readPlan(text)
  assert.equal(writePlan(rows),text)
  for(const b of h.frame()){
    const own=readOwn(text,b.id)
    assert.deepEqual(own,rows[b.id-1]);assert.deepEqual(own.colour,b.colour);assert.equal(own.tick,h.tick)
    assert.ok(distance(own.at,b.at)*120<=.009)
  }
  const broken='!'+text.slice(1)
  assert.deepEqual(readOwn(broken,8),rows[7])
  for(const bad of [broken,text.slice(1),text+text,'',text.replace('0000000045','0000000046'),text.replace('#','!')])assert.throws(()=>readPlan(bad))
  for(const bad of [0,9,1.5,Infinity])assert.throws(()=>readOwn(text,bad))
  rows[2].at=rows[0].at;assert.throws(()=>writePlan(rows))
})
test('the lights actually cross the shell, return, and keep their original colours',()=>{
  const h=bodies(colours(8)),counts=new Set([h.count])
  h.join(ids(8),'Carry the light','bridge')
  assert.equal(h.count,8)
  for(let i=0;i<420;i++){h.advance();counts.add(h.count)}
  assert.equal(h.count,0)
  assert.ok(counts.size>2)
  h.split();assert.equal(h.count,0)
  for(let i=0;i<420;i++)h.advance()
  assert.equal(h.count,8)
  assert.deepEqual(h.frame().map(b=>b.colour),colours(8))
})
