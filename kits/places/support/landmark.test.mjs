import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spot,spotFor,pointAt,choice,canVisit,landmark,markerHit,markAt,buildSite,path} from '../app/shell/wishes/landmark.mjs'
import {cases} from '../app/shell/wishes/bridge/cases.mjs'
import {crossed,mended,pointed} from '../app/shell/wishes/bridge/laws.mjs'
const site=(have,want,phase='waiting')=>landmark({kind:'goal',target:{have,want},phase,steps:12,seats:2})
test('three small rules match every byte pair',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){
    assert.equal(crossed(a,b),cases.crossed(a,b))
    assert.equal(mended(a,b),cases.mended(a,b))
    assert.equal(pointed(a,b),cases.pointed(a,b))
  }
})
test('a goal builds only on whole units, and completion waits for its maker',()=>{
  for(let n=1;n<256;n++)for(let i=0;i<=n;i++){
    const q=site(i,n)
    assert.equal(q.total,Math.min(n,20));assert.equal(q.lit,Math.floor(i*q.total/n))
    assert.equal(q.fixed,false)
    assert.equal(site(i,n,'verified').fixed,i===n)
  }
  for(const t of [[3,2],[-1,2],[0,0],[6,256],[5.5,6],['5',6],[NaN,3]])assert.equal(site(...t),null)
  assert.equal(landmark({kind:'help',phase:'waiting'}),null)
  assert.deepEqual(landmark({kind:'goal',phase:'offered',steps:3}),{kind:'islands',lit:3,total:null,fixed:false})
  assert.equal(landmark({kind:'goal',phase:'waiting',steps:-1}),null)
})
test('only checking a fix closes a crack, and an unresolved bug in the same game keeps the mark open',()=>{
  const b={kind:'bug',room:'Two players',role:'maker',phase:'verified'}
  for(const phase of ['waiting','offered','missed','reached','verified']){
    const row={...b,phase}
    assert.equal(landmark(row).fixed,phase==='verified')
    assert.equal(markAt(b.room,[b,row]),phase==='verified'?'closed':'open')
  }
  assert.equal(markAt(b.room,[{...b,role:'helper'},{...b,room:'The chamber'}]),'none')
})
test('taps belong to the actual rectangle, even when the shore is inset',()=>{
  const rect={left:220,top:57,width:360,height:640},p={x:.5,y:.25,z:2},head={x:.5,y:.66,z:2}
  assert.equal(markerHit(rect,400,217,[p],head),0)
  assert.equal(markerHit(rect,400,217,[{...p,z:-1}],head),null)
  assert.equal(markerHit(rect,400,478,[p],head),-1)
  for(const r of [{...rect,width:0},{...rect,height:NaN},{...rect,left:Infinity}])assert.equal(markerHit(r,400,217,[p],head),null)
})
test('only built stones exist in the world and a seam makes whole triangles',()=>{
  function draw(site){
    const stones=[],lines=[],sparks=[]
    buildSite(site,{stone:(...a)=>stones.push(a.flat()),spark:(...a)=>sparks.push(a.flat()),lines},.25)
    for(const a of [stones.flat(),lines,sparks.flat()])assert.ok(a.every(Number.isFinite))
    assert.equal(lines.length%(6*12),0)
    return {stones,lines}
  }
  for(const n of [0,1,7,10])assert.equal(draw(site(n,10)).stones.length,n*4)
  const crack=phase=>draw(landmark({kind:'bug',phase}))
  assert.ok(crack('missed').lines.length>crack('verified').lines.length)
  assert.deepEqual(crack('offered'),crack('missed'))
  assert.ok(Math.abs(path(1)[0]-3.25)<1e-8)
})

test('the lights and the walk use the very same reading of a wish',()=>{
  const once=(v)=>{let seen=false;return ()=>{assert.equal(seen,false);seen=true;return v}}
  const reading=values=>Object.defineProperties({},Object.fromEntries(
    Object.entries(values).map(([k,v])=>[k,{get:once(v)}])))
  const row=reading({id:7,phase:'verified',kind:'goal',target:reading({have:3,want:3})})
  assert.deepEqual(choice(row),{id:7,kind:'goal',site:site(3,3,'verified')})
  for(const role of ['maker','helper','visitor'])
    assert.deepEqual(landmark({phase:'verified',kind:'goal',target:{have:3,want:3},role}),site(3,3,'verified'))
  for(const [have,want] of [[10,5],[200,300],[2.9,5],['5','5'],[1,0],[Infinity,10]]){
    const w={kind:'goal',phase:'verified',target:{have,want}}
    assert.equal(choice(w).site,null);assert.equal(canVisit(w),false)
  }
  assert.equal(landmark({kind:'goal',steps:10,target:false,phase:'waiting'}),null)
})
test('a broken picture cannot draw extra stones or a gold ring',()=>{
  let calls=0
  const draw={stone(){calls++},spark(){calls++},lines:[]},q=site(3,5)
  for(const x of [NaN,Infinity,-Infinity,4.3,-1,'5',undefined,null,21]){
    buildSite({...q,lit:x},draw,0)
    buildSite({...q,total:x},draw,0)
  }
  for(const patch of [{kind:'other'},{kind:'islands'},{lit:6},{total:0},{fixed:1},{fixed:true}])
    buildSite({...q,...patch},draw,0)
  buildSite(q,draw,Infinity)
  assert.equal(calls,0);assert.deepEqual(draw.lines,[])
})

test('an explicit tap marks the visible rectangle and never another room',()=>{
  const rect={left:40,top:16,width:300,height:900}
  assert.deepEqual(pointAt(rect,190,241),{x:127,y:64})
  assert.deepEqual(pointAt(rect,340,916),{x:254,y:254})
  assert.deepEqual(pointAt(rect,40,16),{x:0,y:0})
  for(const n of [39.99,340.1,Infinity,NaN])assert.equal(pointAt(rect,n,241),null)
  assert.equal(pointAt({...rect,width:0},40,16),null)
  for(const n of [255,-1,null,1.5,NaN,Infinity,'9'])assert.equal(spot({x:0,y:n}),null)
  const a={kind:'bug',role:'maker',room:'Two players',phase:'verified',id:7,spot:{x:211,y:45}}
  const b={...a,id:2,phase:'missed',spot:{x:0,y:184}}
  assert.deepEqual(spotFor(a.room,[a,b]),b.spot)
  assert.deepEqual(spotFor(a.room,[a,{...b,phase:'verified'}]),a.spot)
  assert.equal(spotFor('The chamber',[a,b]),null)
  assert.equal(spotFor(a.room,[a,{...b,spot:null}]),null)
  assert.equal(spotFor(a.room,[{...b,role:'helper'}]),null)
})
