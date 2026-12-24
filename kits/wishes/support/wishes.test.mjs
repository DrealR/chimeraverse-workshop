import assert from 'node:assert/strict'
import {test} from 'node:test'
import {make,change,view,board,replay,WishError} from './wishes.mjs'

const creator='own-private',a='first-private',b='second-private',c='third-private'
const data={kind:'bug',area:'Controls',title:'Cannot jump',details:'Secret reproduction steps',shared:true,limit:2}
const create=(p={},i=1)=>make(i,creator,100+i,{...data,...p})
const go=(s,who,op,extra={},rev=s.rev)=>change(s,who,s.updated+1,rev,{op,...extra})
const help=(s,who=a)=>go(s,who,'offer',{way:'Rattle a fix'})
const admit=(s,who=a)=>go(s,creator,'accept',{id:s.offers.find(o=>o.who===who).id})
const deny=(fn,status)=>assert.throws(fn,e=>e instanceof WishError&&(!status||e.status===status))
const room=()=>admit(help(create()))
const answer=()=>go(room(),a,'answer',{text:'Try a tap.'})

test('private by default in the form, private right through read, listing and commands',()=>{
  const w=create({shared:false})
  assert.equal(view(w,a),null)
  assert.deepEqual(board([w],a),{mine:[],helping:[],around:[]})
  deny(()=>help(w),404)
  const offered=help(go(w,creator,'share'))
  assert.equal(view(offered,a).role,'waiting')
  for(const other of [a,b]){
    assert.doesNotMatch(JSON.stringify(view(offered,other)),/Secret|private|offers|trail/)
    assert.doesNotMatch(JSON.stringify(board([offered],other)),/Secret|private|offers|trail/)
  }
  deny(()=>go(offered,a,'accept',{id:3}),403)
  deny(()=>go(offered,b,'note',{text:'let me in'}),403)
  deny(()=>help(offered),409)
  deny(()=>help(w,creator),409)
})
test('oldest unanswered rises, an offer does not take a seat or move it back',()=>{
  const left=help(create(),b),middle=create({},2),right=create({},3)
  const order=list=>board(list,c).around.map(w=>w.id)
  assert.deepEqual(order([right,middle,left]),[1,2,3])
  assert.deepEqual(order([right,middle,admit(left,b)]),[2,3,1])
  assert.deepEqual(order([create({shared:false},4),go(right,creator,'pause')]),[])
  assert.deepEqual(order([answer(),admit(help(middle))]),[2,1])
})
test('three offers, two places, the maker may choose the third first',()=>{
  const w=help(help(create()),b),p=help(w,c),first=admit(p,c)
  assert.equal(first.team[0].who,c)
  deny(()=>go(first,creator,'accept',{id:2},p.rev),409)
  const full=admit(first)
  deny(()=>admit(full,b),409)
  deny(()=>go(full,creator,'capacity',{limit:1}),409)
  assert.equal(view(full,b).details,undefined)
  assert.equal(view(full,'stranger'),null)
  assert.equal(admit(go(full,c,'leave'),b).team.length,2)
  assert.equal(view(go(full,creator,'remove',{id:2}),a).details,undefined)
})
test('only one seat until the maker asks for a second',()=>{
  const w=admit(help(help(create({limit:1})),b))
  deny(()=>admit(w,b),409)
  const expanded=go(w,creator,'capacity',{limit:2})
  assert.equal(admit(expanded,b).team.length,2)
  deny(()=>go(w,a,'capacity',{limit:2}),403)
  deny(()=>go(w,creator,'capacity',{limit:3}))
})
test('withdraw, decline, leave, hide and reshare do not pass a hidden room along',()=>{
  const w=help(create())
  assert.equal(go(w,a,'withdraw').offers.length,0)
  assert.equal(go(w,creator,'decline',{id:2}).offers.length,0)
  const joined=help(admit(w),b),hidden=go(joined,creator,'hide')
  assert.equal(view(hidden,a),null)
  assert.equal(view(hidden,b),null)
  assert.equal(view(go(hidden,creator,'share'),a).role,'visitor')
  assert.equal(view(go(joined,a,'leave'),a).role,'visitor')
  assert.doesNotMatch(JSON.stringify(view(joined,a)),/private|offers/)
})
test('Rattle is evidence, arrival is a separate act, only the maker can say it helped',()=>{
  const w=go(answer(),a,'rattle',{text:'I repeated the same tap.'})
  assert.equal(w.law.phase,'offered')
  deny(()=>go(w,creator,'confirm'),409)
  deny(()=>go(w,a,'arrive'),403)
  const seen=go(w,creator,'arrive')
  deny(()=>go(seen,a,'confirm'),403)
  const done=go(seen,creator,'confirm')
  assert.equal(done.law.phase,'verified')
  assert.equal(view(done,b),null)
  deny(()=>go(done,a,'note',{text:'late'}),409)
  assert.equal(go(done,creator,'reopen').law.phase,'missed')
  assert.equal(go(seen,creator,'miss').law.phase,'missed')
  const replacement=go(seen,a,'answer',{text:'Try the new timing.'})
  deny(()=>go(replacement,creator,'confirm'),409)
  assert.equal(replacement.law.phase,'offered')
})
test('a pause keeps the record, gives no new access and either side can step away',()=>{
  const paused=go(answer(),creator,'pause')
  assert.equal(view(paused,b),null)
  deny(()=>go(paused,a,'note',{text:'keep trying'}),409)
  assert.equal(go(paused,a,'leave').team.length,0)
  assert.equal(go(paused,creator,'resume').law.phase,'offered')
})
test('pure history replay, a stale approval never transforms into another offer',()=>{
  const s=[{who:creator,at:101,rev:0,data},{who:a,at:102,rev:1,data:{op:'offer',way:'Rattle a fix'}},
    {who:creator,at:103,rev:2,data:{op:'accept',id:2}}]
  assert.deepEqual(replay(1,s),room())
  deny(()=>replay(1,[...s,s[2]]),409)
  const w=room(),before=structuredClone(w)
  go(w,a,'note',{text:'hi'})
  assert.deepEqual(before,w)
})
test('no claimed identity, stray fields, control bytes, empty, oversized or unknown values',()=>{
  for(const bad of [{title:'   '},{title:'x'.repeat(91)},{details:'x'.repeat(1801)},{area:'toString'},
    {kind:'__proto__'},{title:'hide\u202e'},{shared:1},{who:a},{limit:0},{limit:3}])deny(()=>create(bad),400)
  for(const bad of [{op:'unknown'},{op:'note',text:'a',owner:creator},{op:'note',text:''},
    {op:'note',text:'x'.repeat(1201)},null])deny(()=>change(room(),a,150,3,bad))
  deny(()=>go(room(),creator,'answer',{text:'me'}))
})

test('an old confirmation cannot accept a replacement answer even if its phase matches',()=>{
  const first=go(answer(),creator,'arrive')
  const next=go(go(first,a,'answer',{text:'Start after the ring.'}),creator,'arrive')
  assert.equal(next.law.phase,first.law.phase)
  deny(()=>go(next,creator,'confirm',{},first.rev),409)
  assert.equal(next.law.phase,'reached')
  assert.equal(go(next,creator,'confirm').law.phase,'verified')
})

test('a bug may remember one named game room and only the maker and chosen helper see it',()=>{
  const at='Two players',entry={...data,room:at}
  const attached=create({room:at})
  assert.equal(view(attached,creator).room,at)
  assert.equal(board([attached],creator).mine[0].room,at)
  assert.equal(Object.hasOwn(view(attached,a),'room'),false)
  assert.equal(Object.hasOwn(view(help(attached),a),'room'),false)
  assert.equal(view(admit(help(attached)),a).room,at)
  assert.deepEqual(replay(1,[{who:creator,at:101,data:entry,rev:0}]),attached)
  for(const room of ['an address','outside.invalid','Other game',1,{},null])deny(()=>create({room}),400)
  deny(()=>create({kind:'help',room:at}),400)
  assert.equal(Object.hasOwn(create(),'room'),false)
})

test('the reporter alone can try again, miss, then confirm a private repair',()=>{
  const privateBug=create({shared:false})
  const attempt=go(privateBug,creator,'review')
  assert.equal(attempt.trail.at(-1).by,'Maker')
  deny(()=>go(attempt,creator,'confirm'),409)
  deny(()=>go(attempt,a,'arrive'),404)
  const miss=go(go(attempt,creator,'arrive'),creator,'miss')
  deny(()=>go(miss,creator,'confirm'),409)
  const fixed=go(go(go(miss,creator,'review'),creator,'arrive'),creator,'confirm')
  assert.equal(fixed.law.phase,'verified')
  assert.equal(fixed.shared,false)
  assert.equal(fixed.team.length,0)
  assert.equal(view(fixed,a),null)
  assert.ok(fixed.trail.every(t=>t.by==='Maker'))
  assert.equal(go(fixed,creator,'reopen').law.phase,'missed')
  deny(()=>go(answer(),creator,'review'),409)
  deny(()=>go(room(),a,'review'),403)
})

test('only the maker can see the optional screen point, even after a helper joins',()=>{
  const spot={x:86,y:254},entry={room:'The chamber',spot}
  const w=create(entry),two=admit(help(w))
  assert.deepEqual(view(two,creator).spot,spot)
  assert.deepEqual(board([two],creator).mine[0].spot,spot)
  assert.deepEqual(replay(1,[{who:creator,at:101,data:{...data,...entry},rev:0}]),w)
  for(const state of [w,help(w),two]){
    assert.equal(Object.hasOwn(view(state,a),'spot'),false)
    assert.equal(Object.hasOwn(view(state,b),'spot'),false)
    assert.ok(!JSON.stringify(board([state],a)).includes('"spot"'))
  }
  spot.x=4;view(two,creator).spot.y=12
  assert.deepEqual(view(two,creator).spot,{x:86,y:254})
  deny(()=>create({spot}),400)
  deny(()=>create({...entry,kind:'goal'}),400)
  for(const p of [null,'named',{},[1,2],{...spot,z:5},{x:1,y:1.2},{x:'2',y:0},{x:255,y:1},{x:1,y:-1}])
    deny(()=>create({...entry,spot:p}),400)
})
