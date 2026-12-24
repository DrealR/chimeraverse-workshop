import {test} from 'node:test'
import assert from 'node:assert/strict'
import {make,change,view,replay} from './wishes.mjs'
import {cases} from './rattle/cases.mjs'
import * as rules from './rattle/laws.mjs'
const first={kind:'goal',title:'Books for our block',area:'Together',details:'Private library notes.',
  shared:true,limit:2,target:{unit:'books',want:10,have:1}}
const start=(data={})=>make(7,'maker',1,{...first,...data})
const go=(w,op,data={},who='maker',rev=w.rev)=>change(w,who,w.updated+1,rev,{op,...data})
test('only a chosen unit and bounded total can leave with the public preview',()=>{
  const w=start(),v=view(w,'passer')
  assert.deepEqual(v.target,first.target)
  v.target.have=8
  assert.equal(view(w,'passer').target.have,1)
  assert.doesNotMatch(JSON.stringify(v),/notes|library|maker/)
  assert.equal(view(go(w,'hide'),'passer'),null)
  for(const p of [{have:-1},{have:11},{want:256},{want:0},{want:'2'},{have:5.7},{unit:'dollars'},{unit:'books today'},{url:'other'},{unit:'hours'}, {have:NaN},{have:true}]){
    assert.throws(()=>start({target:{...first.target,...p}}),{status:400})
  }
  assert.throws(()=>start({kind:'bug'}),{status:400})
  assert.throws(()=>start({target:null}),{status:400})
})
test('only the maker records a total and a duplicate or stale change never adds gifts',()=>{
  const w=go(go(start(),'offer',{way:'Walk through it'},'friend'),'accept',{id:2})
  assert.throws(()=>go(w,'count',{have:7},'friend'),{status:403})
  const noted=go(w,'note',{text:'I can bring six.'},'friend')
  assert.equal(view(noted,'passer').target.have,1)
  const seven=go(noted,'count',{have:7})
  assert.equal(seven.target.have,7);assert.equal(view(seven,'friend').steps,1)
  assert.equal(view(seven,'passer').target.have,7)
  assert.throws(()=>go(seven,'count',{have:7}),{status:409})
  assert.throws(()=>go(seven,'count',{have:10},'maker',noted.rev),{status:409})
  for(const have of [false,1.1,-2,11,256,'8',null])assert.throws(()=>go(seven,'count',{have}),{status:400})
  assert.throws(()=>go(seven,'review'),{status:409})
  const tried=go(go(seven,'answer',{text:'We are done'},'friend'),'arrive')
  assert.throws(()=>go(tried,'confirm'),{status:409})
})
test('a corrected count needs a fresh review. Ten of ten is never automatic success',()=>{
  let w=start()
  const log=[{who:'maker',at:1,rev:0,data:first}]
  const doIt=(op,data={})=>{
    log.push({who:'maker',at:w.updated+1,rev:w.rev,data:{op,...data}})
    w=go(w,op,data)
  }
  doIt('count',{have:7});doIt('count',{have:10})
  assert.notEqual(w.law.phase,'verified')
  doIt('review');doIt('arrive');doIt('count',{have:9})
  assert.throws(()=>go(w,'confirm'),{status:409})
  doIt('count',{have:10});doIt('review');doIt('arrive');doIt('confirm')
  assert.deepEqual(replay(7,log),w)
  assert.equal(w.law.phase,'verified')
  assert.throws(()=>go(w,'count',{have:9}))
  assert.equal(view(go(w,'reopen'),'passer').target.have,10)
})
test('counted goals check every pair without changing the older untargeted replay',()=>{
  const {target,...data}=first
  const old=make(9,'maker',1,data)
  assert.ok(!Object.hasOwn(old,'target'))
  assert.throws(()=>go(old,'count',{have:7}))
  assert.equal(typeof rules.goal_count,'function')
  for(let a=0;a<256;a++)for(let b=0;b<256;b++)assert.equal(rules.goal_count(a,b),cases.goal_count(a,b))
  const full=start({target:{...target,have:10}})
  assert.equal(go(full,'review').law.phase,'offered')
})

test('the visible offer requires room in both the team and the waiting line',()=>{
  let mismatch=0
  for(let free=0;free<=255;free++)for(let pending=0;pending<=255;pending++){
    const actual=rules.take_offers(free,pending)
    assert.equal(actual,cases.take_offers(free,pending))
    // Dropping the pending limit would leave cards up after the last place.
    if(actual!==Number(free===1||free===2))mismatch++
  }
  assert.equal(mismatch,448)
})
