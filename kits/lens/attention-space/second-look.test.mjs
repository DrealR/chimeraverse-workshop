import test from 'node:test'
import assert from 'node:assert/strict'
import {bookmark, secondLook, through} from './second-look.mjs'
const scene=()=>[{id:0,at:[-.8,.1,.7]},{id:1,at:[.68,.47,-.1]},{id:2,at:[.45,-.92,-.6]}]
const home={phase:'wide',x:0,y:0,z:0,zoom:1,roll:0,id:null}

test('first the whole field, then exactly the light we chose, then home',()=>{
  const a=scene(),before=structuredClone(a),mark=bookmark(a,1,97)
  assert.deepEqual(secondLook(mark,a,97,0),home)
  assert.equal(secondLook(mark,a,97,33).phase,'sweep')
  assert.equal(secondLook(mark,a,97,55).phase,'pause')
  assert.equal(secondLook(mark,a,97,89).phase,'approach')
  const v=secondLook(mark,[...a].reverse(),97,125)
  assert.deepEqual(through(v,a[1].at),[0,0])
  assert.equal(v.phase,'found')
  assert.equal(v.id,1)
  assert.deepEqual(secondLook(mark,a,97,180),home)
  assert.deepEqual(secondLook(mark,a,97,130,{cancel:true}),home)
  assert.deepEqual(a,before)
})
test('when two lights trade places, the nearest light is the wrong answer',()=>{
  const rows=scene(),mark=bookmark(rows,1,97)
  const copy=scene()
  ;[copy[1].at,copy[2].at]=[copy[2].at,copy[1].at]
  for(const [arr,tick] of [[rows,98],[copy,97],[rows.slice(2),97],[[...rows,rows[1]],97],[[],97],[null,97]]){
    assert.deepEqual(secondLook(mark,arr,tick,130),home)
  }
  for(const bad of [NaN,-1,1.2,2**55,undefined,'97'])assert.equal(bookmark(rows,1,bad),null)
  assert.equal(bookmark([...rows,rows[1]],1,97),null)
  assert.equal(bookmark([{id:1,at:[0,0,NaN]}],1,97),null)
  assert.ok(Object.isFrozen(mark.at))
  assert.equal('reply' in secondLook(mark,rows,97,120),false)
})
test('nearer edges travel faster. Flat translation fails this comparison',()=>{
  const a=scene(),m=bookmark(a,0,1)
  const wide=secondLook(m,a,1,0),sweep=secondLook(m,a,1,33)
  const travel=z=>Math.abs(through(sweep,[0,0,z])[0]-through(wide,[0,0,z])[0])
  assert.ok(travel(.7)>travel(-.7)*1.2)
  for(let f=0;f<=180;f++)for(const p of a)assert.ok(through(secondLook(m,a,1,f),p.at).every(Number.isFinite))
})
test('reduced motion keeps the star indicated at normal size and position',()=>{
  const rows=scene(),mark=bookmark(rows,2,30)
  for(let f=1;f<180;f++){
    const view=secondLook(mark,rows,30,f,{reduced:true})
    assert.equal(view.id,2)
    for(const p of rows)assert.deepEqual(through(view,p.at),p.at.slice(0,2))
  }
})
