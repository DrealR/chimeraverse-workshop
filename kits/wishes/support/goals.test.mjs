import {test} from 'node:test'
import assert from 'node:assert/strict'
import {make,change,view,board,replay} from './wishes.mjs'

const goal={kind:'goal',area:'Together',title:'Give a hundred books to our neighbors',
  details:'First step is to ask a library about spare books.',shared:true,limit:1}
const fresh=()=>make(1,'giver',1,goal)
const go=(w,who,op,stuff={})=>change(w,who,w.updated+1,w.rev,{op,...stuff})
const member=()=>go(go(fresh(),'one','offer',{way:'Walk through it'}),'giver','accept',{id:2})

test('a shared goal remains visible at capacity and tells only the public title and count',()=>{
  const w=go(member(),'giver','milestone',{text:'Private receipt for the first collection'})
  const v=view(w,'passerby')
  assert.equal(v.title,goal.title)
  assert.equal(v.steps,1)
  assert.equal(board([w],'passerby').around[0].seats,1)
  assert.doesNotMatch(JSON.stringify(v),/library|giver|Private|collection|receipt/)
  assert.throws(()=>go(w,'passerby','offer',{way:'Try a fix'}),{status:409})
  assert.equal(view(go(w,'giver','hide'),'passerby'),null)
})
test('offering, joining and writing notes never count as completing a goal',()=>{
  const w=go(member(),'one','note',{text:'I can ask around.'})
  assert.equal(view(w,'one').steps,0)
  assert.throws(()=>go(w,'one','milestone',{text:'I chose for you.'}),{status:403})
  assert.throws(()=>go(w,'giver','review'),{status:409})
  assert.throws(()=>go(w,'giver','confirm'),{status:409})
  assert.equal(w.law.phase,'waiting')
})
test('one person can finish a goal with an actual step, a fresh review and a separate yes',()=>{
  const commands=[{op:'milestone',text:'I did the first collection.'},{op:'review'},{op:'arrive'},
    {op:'milestone',text:'Another batch arrived.'}]
  const steps=[goal,...commands].map((data,i)=>({who:'giver',data,at:i+1,rev:i}))
  const changed=replay(1,steps)
  assert.throws(()=>go(changed,'giver','confirm'),{status:409})
  const included=go(go(changed,'giver','review'),'giver','arrive')
  const done=go(included,'giver','confirm')
  assert.equal(done.law.phase,'verified')
  assert.equal(view(done,'giver').steps,2)
  assert.equal(view(done,'passerby'),null)
  assert.equal(go(done,'giver','reopen').law.phase,'missed')
})
test('a shared goal accepts no payment or address fields and a help request cannot create progress',()=>{
  assert.throws(()=>make(1,'giver',1,{...goal,amount:5}),{status:400})
  assert.throws(()=>make(1,'giver',1,{...goal,wallet:'abc'}),{status:400})
  assert.throws(()=>go(make(1,'giver',1,{...goal,kind:'bug'}),'giver','milestone',{text:'first'}))
})
