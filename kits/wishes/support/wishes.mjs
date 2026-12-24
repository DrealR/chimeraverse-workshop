// One wish is a private question with a deliberately small shared surface.
// Host-supplied actor keys never appear in a player view. No network or clock here.
import {birth,step} from '../laws/wish.mjs'
import {join_wish,fulfilled,goal_count,take_offers} from './rattle/laws.mjs'

export const areas=Object.freeze(['Play','Controls','Sound','Picture','Connection','Together','Something else'])
const games=['Fight above the city','Two players','Settle It','The chamber']
export const ways=Object.freeze(['Try a fix','Rattle a fix','Walk through it'])
// Offers describe what a visitor can do here. They never change the count.
// Only a validated unit can enter a label. Walk through it also works on
// older desks, which sent the same three choices for every kind of wish.
function partsFor(w){
  switch(w.kind){
    case 'bug':return [...ways]
    case 'help':return ['Walk through it','Show an example','Try it together']
    case 'goal':{
      const t=w.target
      if(!t)return ['Plan a step','Check progress','Walk through it']
      const bring=units.includes(t.unit)&&countState(t.have,t.want)===1
      return [bring?'Bring '+t.unit:'Plan a step','Check the count','Walk through it']
    }
    default:return []
  }
}
export const phases=Object.freeze(['waiting','offered','reached','missed','verified'])
export class WishError extends Error {
  constructor(status,message){super(message);this.status=status}
}
export function requireWish(ok,status=400,message='Check the fields and try again.'){
  if(!ok)throw new WishError(status,message)
}
const need=requireWish,validId=v=>Number.isSafeInteger(v)&&v>0
const deny='Only the person who made this wish can do that.'
const hidden='This wish is no longer available here.'
const person=p=>typeof p==='string'&&p.length>0&&p.length<=128
const fields=(obj,names)=>need(obj&&Object.getPrototypeOf(obj)===Object.prototype&&
  Object.keys(obj).length===names.length&&names.every(n=>Object.hasOwn(obj,n)))
const clean=(s,max)=>{
  need(typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s))
  return s.trim()
}
const open=w=>!w.law.later&&w.law.phase!=='verified'
const find=(list,who)=>list.find(h=>h.who===who)
const tag=h=>'Star '+h.id
const available=w=>w.shared&&open(w)&&w.team.length<w.limit
export const takingOffers=w=>take_offers(available(w)?w.limit-w.team.length:0,w.offers.length)===1
const prior=(w,who)=>w.owner===who||!!find(w.team,who)
const listed=(w,who)=>prior(w,who)||!!find(w.offers,who)||available(w)||(w.shared&&open(w)&&w.kind==='goal')

const units=['books','meals','coats','trees','toys','kits','blankets','bags','bottles','boxes']
function countState(have,want){
  if(![have,want].every(n=>Number.isInteger(n)&&n>=0&&n<=255&&!Object.is(n,-0)))return 0
  return goal_count(have,want)
}
function targetCount(goal){
  fields(goal,['have','want','unit'])
  const {have,want,unit}=goal
  need(units.includes(unit)&&countState(have,want)>0)
  return {unit,want,have}
}
const full=w=>!w.target||countState(w.target.have,w.target.want)===2
const progress=w=>w.trail.filter(t=>t.op==='milestone'||t.op==='count').length

export function make(id,who,at,data){
  need(validId(id)&&person(who)&&validId(at))
  const measured=!!data&&Object.hasOwn(data,'target')
  const placed=!!data&&Object.hasOwn(data,'room')
  const marked=!!data&&Object.hasOwn(data,'spot')
  fields(data,['kind','area','title','details','shared','limit',...(measured?['target']:[]),...(placed?['room']:[]),...(marked?['spot']:[])])
  let spot
  if(marked){
    need(placed)
    fields(data.spot,['x','y'])
    const {x,y}=data.spot
    need([x,y].every(v=>Number.isInteger(v)&&v>=0&&v<255))
    spot={x,y}
  }
  if(placed)need(data.kind==='bug'&&games.includes(data.room))
  if(measured)need(data.kind==='goal')
  const {kind,area,shared,limit}=data
  need(['bug','help','goal'].includes(kind)&&areas.includes(area)&&typeof shared==='boolean'&&(limit===1||limit===2))
  const title=clean(data.title,90).replace(/\s+/g,' '),details=clean(data.details,1800)
  const law=birth(id,'play',kind==='bug'?'repair':kind==='goal'?'together':'answer')
  return {id,owner:who,born:at,updated:at,rev:1,kind,area,shared,limit,title,details,
    law,team:[],offers:[],trail:[],...(placed?{room:data.room}:{}),...(marked?{spot}:{}),...(measured?{target:targetCount(data.target)}:{})}
}

// A command always names the revision the player actually saw. A seat cannot
// be won by an offer, a fast click, a display name or a copied ticket number.
export function change(w,who,at,rev,command){
  return applyChange(w,who,at,rev,command,false)
}
function applyChange(w,who,at,rev,command,fromHistory){
  need(person(who)&&validId(at)&&at>=w.updated&&validId(rev))
  need(listed(w,who),404,hidden)
  const maker=w.owner===who,member=find(w.team,who),hand=find(w.offers,who)
  const op=command?.op,chosen=w.offers.find(h=>h.id===command?.id)
  const facts=Number(maker)+2*(rev===w.rev)+4*!!chosen+8*w.shared+
    16*!!(chosen&&chosen.who!==w.owner&&!find(w.team,chosen.who))+32*open(w)
  const seat=join_wish(facts,w.team.length)
  need(rev===w.rev,409,'A new step arrived. Read it before trying again.')
  const n={...w,updated:at,rev:w.rev+1}
  const onlyMaker=()=>need(maker,403,deny)
  const note=(text='')=>{n.trail=[...w.trail,{op,by:maker?'Maker':tag(member),at,text}]}
  const advance=(role,move)=>{
    n.law=step(w.law,role,move)
    need(n.law,409,'That step is no longer available.')
  }
  if(!['hide','share','resume','reopen','leave','remove','withdraw','decline'].includes(op))
    need(open(w),409,'This wish is resting.')
  switch(op){
    case 'share': case 'hide':
      fields(command,['op']);onlyMaker()
      need(w.shared===(op==='hide')&&(op==='hide'||open(w)),409)
      n.shared=!w.shared
      if(!n.shared){n.team=[];n.offers=[]}
      break
    case 'capacity':
      fields(command,['op','limit']);onlyMaker()
      need((command.limit===1||command.limit===2)&&command.limit>=w.team.length,409,'Release a seat first.')
      n.limit=command.limit
      break
    case 'offer':
      fields(command,['op','way'])
      need(!maker&&!hand&&!member&&takingOffers(w),409,'No open seat right now.')
      // Replay keeps the exact words accepted by the old desk. A live
      // request cannot claim that privilege or borrow another wish's role.
      need(partsFor(w).includes(command.way)||(fromHistory&&ways.includes(command.way)))
      n.offers=[...w.offers,{who,way:command.way,id:n.rev}]
      break
    case 'accept': case 'decline':
      fields(command,['op','id']);onlyMaker()
      need(chosen,409,'This offer is no longer waiting.')
      if(op==='accept'){
        need(seat>0&&seat<=w.limit,409,'All seats are taken.')
        n.team=[...w.team,chosen]
      }
      n.offers=w.offers.filter(h=>h!==chosen)
      break
    case 'withdraw':
      fields(command,['op']);need(hand,403)
      n.offers=w.offers.filter(h=>h!==hand)
      break
    case 'remove':
      fields(command,['op','id']);onlyMaker()
      need(w.team.some(h=>h.id===command.id),409)
      n.team=w.team.filter(h=>h.id!==command.id)
      break
    case 'leave':
      fields(command,['op']);need(member,403)
      n.team=w.team.filter(h=>h!==member)
      break
    case 'count':
      fields(command,['op','have']);onlyMaker()
      need(w.kind==='goal'&&w.target&&w.trail.length<200,409)
      need(countState(command.have,w.target.want)>0)
      need(w.target.have!==command.have,409,'That is already the current total.')
      if(['offered','reached'].includes(w.law.phase))advance('origin','miss')
      n.target={...w.target,have:command.have}
      note(command.have+' of '+w.target.want+' '+w.target.unit)
      break
    case 'milestone':
      fields(command,['op','text']);onlyMaker()
      need(w.kind==='goal'&&w.trail.length<200,409)
      if(['offered','reached'].includes(w.law.phase))advance('origin','miss')
      note(clean(command.text,600))
      break
    case 'review': {
      fields(command,['op']);onlyMaker()
      const count=progress(w),bug=w.kind==='bug'
      need(['waiting','missed'].includes(w.law.phase),409)
      need(bug||(w.kind==='goal'&&full(w)&&(count>0||w.target)),409)
      // The desk offers the original check or the count back to its maker.
      // Neither a new person nor a successful result is implied.
      advance('helper','offer')
      note(bug?'Try the same action again.':w.target?w.target.have+' of '+w.target.want+' '+w.target.unit:count+(count===1?' step recorded.':' steps recorded.'))
      break
    }
    case 'note': case 'answer': case 'rattle':
      fields(command,['op','text'])
      need(maker||member,403,'Join the wish before adding a step.')
      if(op==='answer'){
        need(member,403,'A helper offers an answer.')
        advance('helper',['reached','offered'].includes(w.law.phase)?'replace':'offer')
      }
      need(w.trail.length<200,409,'This wish is full. Save your notes and make a follow-up.')
      note(clean(command.text,1200))
      break
    case 'arrive': case 'confirm': case 'miss': case 'reopen': case 'pause': case 'resume':
      fields(command,['op']);onlyMaker()
      if(op==='confirm')need(full(w),409,'There is more to do before the goal is reached.')
      if(op==='confirm')need(fulfilled(phases.indexOf(w.law.phase),Number(maker)),409,'Try the answer first.')
      if(op==='miss')need(['offered','reached'].includes(w.law.phase),409)
      advance(op==='arrive'?'witness':'origin',op==='pause'?'later':op)
      if(op==='confirm')n.offers=[]
      note()
      break
    default: need(false)
  }
  return n
}

const card=h=>({id:h.id,name:tag(h),way:h.way})
export function view(w,who){
  if(!person(who)||!listed(w,who))return null
  const mine=who===w.owner,member=find(w.team,who),hand=find(w.offers,who)
  const role=mine?'maker':member?'helper':hand?'waiting':'visitor'
  const summary={id:w.id,rev:w.rev,kind:w.kind,area:w.area,title:w.title,born:w.born,
    shared:w.shared,limit:w.limit,seats:w.team.length,phase:w.law.phase,paused:w.law.later,role}
  if(w.kind==='goal')summary.steps=progress(w)
  if(w.target)summary.target={...w.target}
  if(role==='visitor')summary.parts=takingOffers(w)?partsFor(w):[]
  if(hand)summary.offer=card(hand)
  if(!mine&&!member)return summary
  const room={...summary,...(w.room?{room:w.room}:{}),details:w.details,updated:w.updated,team:w.team.map(card),
    name:mine?'Maker':tag(member),trail:w.trail.map(t=>({...t})),attempts:w.law.attempts}
  if(mine){
    room.offers=w.offers.map(card)
    if(w.spot)room.spot={...w.spot}
  }
  return room
}

export function board(wishes,who){
  const mine=[],helping=[],around=[]
  for(const w of wishes){
    const v=view(w,who)
    if(!v)continue
    const {details,team,offers,trail,parts,...row}=v
    if(offers)row.hands=offers.length
    if(v.role==='maker')mine.push(row)
    else if(v.role!=='visitor')helping.push(row)
    else around.push(row)
  }
  const latest=(a,b)=>b.id-a.id
  // Empty rooms first, then rooms where a second set of eyes could help.
  // A new offer or note never resets the age of a request.
  const priority=v=>v.seats===0?0:['waiting','missed'].includes(v.phase)?1:2
  return {mine:mine.sort(latest),helping:helping.sort(latest),
    around:around.sort((a,b)=>priority(a)-priority(b)||a.born-b.born||a.id-b.id)}
}

// Re-run the actual steps from the start. This checks the room and its
// permissions. It never claims that a player's reported bug was fixed.
export function replay(id,steps){
  need(Array.isArray(steps)&&steps.length,500,'The wish history is incomplete.')
  const [first,...rest]=steps
  need(first.rev===0,500)
  let w=make(id,first.who,first.at,first.data)
  for(const e of rest){
    w=applyChange(w,e.who,e.at,e.rev,e.data,true)
    const members=new Set([w.owner,...w.team.map(h=>h.who),...w.offers.map(h=>h.who)])
    need(members.size===1+w.team.length+w.offers.length&&w.team.length<=w.limit&&
      w.team.length<=2&&(w.shared||members.size===1),500,'This history needs review.')
  }
  return w
}
