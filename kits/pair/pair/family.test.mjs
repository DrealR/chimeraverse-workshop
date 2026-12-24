import test from 'node:test'
import assert from 'node:assert/strict'
import {somebody,split,join,remind,eat} from "./pair.mjs"
const root=(name='sun')=>somebody({name,kg:80,light:1000,from:'sky',knows:['home']})
const yes={yes:[true,true]}

test('two people sharing a house, a name or a story have independent roots',()=>{
  const a=root(),b=root('moon')
  assert.equal(join(a,b,yes),null)
  const [left,right]=split(a,'star'),[other,answer]=split(root(),'star')
  for(const [p,q] of [[left,answer],[right,other],[left,{...right,name:'star',from:'different'}],[left,JSON.parse(JSON.stringify(right))]])assert.equal(join(p,q,yes),null)
  let lost=right
  for(let n=0;n<8;n++)lost=eat(lost,{stuff:'ice',kg:40}).who
  assert.equal(remind(lost,other),lost)
  assert.equal(remind(lost,left).shape,1)
})
test('a joined body plus either of its old branches cannot create a third half',()=>{
  const source=root(),[a,b]=split(source,'star'),all=join(a,b,yes)
  assert.deepEqual([all.light,all.kg],[1000,80])
  for(const first of [source,all])for(const old of [a,b])assert.equal(join(first,old,yes),null)
  assert.equal(join(a,{...a,name:'new label'},yes),null)
  const [again,fresh]=split(all,'star')
  assert.equal(join(again,b,yes),null)
  assert.equal(join(a,fresh,yes),null)
  assert.deepEqual([join(again,fresh,yes).light,join(again,fresh,yes).kg],[1000,80])
})
test('rejoin a tree from the outside in. A refusal changes neither branch',()=>{
  const [a,b]=split(root(),'star'),[x,y]=split(b,'dawn')
  assert.equal(join(a,y,yes),null)
  assert.equal(join(x,b,yes),null)
  for(const bad of [false,null,[],[true,1],[true,true,true],{0:true,1:true}]){
    assert.equal(join(x,y,{yes:bad}),null)
  }
  const inner=join(y,x,yes)
  assert.deepEqual([inner.light,inner.kg],[500,40])
  const both=join(a,inner,yes)
  assert.deepEqual([both.light,both.kg],[1000,80])
  assert.deepEqual([a.light,x.light,y.light],[500,250,250])
})
test('a body from a different split of the same starting state cannot be substituted',()=>{
  const a=root(),[l]=split(a,'star'),[,r]=split(a,'star')
  assert.equal(join(l,r,yes),null)
  assert.equal(join(l,{...r,name:'dawn'},yes),null)
})
test('underflow cannot silently eat the last crumb of mass or light',()=>{
  for(const [kg,light] of [[Number.MIN_VALUE,1],[1,Number.MIN_VALUE],[Number.MIN_VALUE*3,1]]){
    assert.throws(()=>split(somebody({name:'only',kg,light}),'second'),RangeError)
  }
})
test('ten successive splits and 1,024 independent hands return exactly the light they started with',()=>{
  let row=[root()]
  for(let i=0;i<10;i++)row=row.flatMap((p,j)=>split(p,'voice-'+i+'-'+j))
  assert.equal(row.length,1024)
  for(let i=0;i<10;i++){
    assert.deepEqual([row.reduce((sum,p)=>sum+p.kg,0),row.reduce((sum,p)=>sum+p.light,0)],[80,1000])
    row=Array.from({length:row.length/2},(_,k)=>join(row[2*k],row[2*k+1],yes))
  }
  assert.deepEqual([row[0].kg,row[0].light],[80,1000])
})
