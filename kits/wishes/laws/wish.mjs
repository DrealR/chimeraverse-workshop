// A wish belongs to its source. A transport receipt never speaks for it.
// This module has no access to a chat, a clock, a file, a device or a service.
import data from './wish.json' with {type:'json'}

function freeze(v){
  if(v&&typeof v==='object'&&!Object.isFrozen(v)){
    for(const item of Object.values(v))freeze(item)
    Object.freeze(v)
  }
  return v
}
export const law=freeze(data)
export const media=Object.freeze(Object.keys(law.media))
const valid=(set,k)=>typeof k==='string'&&Object.hasOwn(set,k)
const slot=n=>Number.isSafeInteger(n)&&n>0
const count=(a,f)=>a.reduce((n,t)=>n+Number(f(t)),0)

// The caller assigns opaque small numbers in one room. A slot holds no
// username, answer, free text or transferable permission.
export function birth(id,via,aim='answer',tick=1){
  if(!slot(id)||!slot(tick)||!valid(law.media,via)||!valid(law.aims,aim))return null
  return freeze({id,aim,first:via,via,born:tick,changed:tick,rev:0,phase:'waiting',later:false,
    attempts:0,misses:0,checked:0,route:[via],tried:[],keeper:law.media[via].name+' '+id})
}

// A failed or amended offer has to travel again. Moving to another medium
// changes neither the keeper nor the previous evidence. It starts a new try.
export function step(s,role,move,via=s?.via,tick=s?.changed+1){
  if(!s||!valid(law.moves,s.phase)||!valid(law.media,via)||!slot(tick)||tick<=s.changed||
      typeof move!=='string'||!Number.isSafeInteger(s.rev)||s.rev<0||s.rev>=Number.MAX_SAFE_INTEGER)return null
  const next={...s,changed:tick,rev:s.rev+1}
  if(move==='later'||move==='resume'){
    if(role!=='origin'||s.phase==='verified'||(move==='later')===s.later||via!==s.via)return null
    return freeze({...next,later:move==='later'})
  }
  if(s.later)return null
  if(!valid(law.moves[s.phase],move))return null
  const [who,to]=law.moves[s.phase][move]
  if(who!==role)return null
  const carrying=move==='offer'||move==='replace'
  if(!carrying&&via!==s.via)return null
  if(carrying){
    next.via=via
    next.attempts++
    if(!s.route.includes(via))next.route=[...s.route,via]
    if(!s.tried.includes(via))next.tried=[...s.tried,via]
  }
  if(to==='missed')next.misses++
  if(to==='reached')next.checked++
  return freeze({...next,phase:to})
}

export function hint(s){
  if(!s)return ''
  if(s.later)return 'Give the person time. Return when they choose.'
  switch(s.phase){
    case 'waiting':return 'Offer one part the other side can check.'
    case 'offered':return law.media[s.via].check
    case 'reached':return 'Let the person who asked say whether it helped.'
    case 'missed':return 'Keep the wish. Change one thing and try again.'
    case 'verified':return 'Keep the lesson while it still fits.'
    default:return ''
  }
}

// Count a crossing once at the root. A branch counts the wishes it actually
// encountered. A move from voice to text does not create two people.
export function tree(states){
  const children=media.flatMap(via=>{
    const list=states.filter(s=>s.route.includes(via))
    if(!list.length)return []
    return [{via,name:law.media[via].name,visited:list.length,
      born:count(list,s=>s.first===via),
      open:count(list,s=>s.via===via&&s.phase!=='verified'&&!s.later),
      later:count(list,s=>s.via===via&&s.later),
      helped:count(list,s=>s.via===via&&s.phase==='verified')}]
  })
  const waiting=states.filter(s=>!s.later&&s.phase!=='verified')
    .sort((a,b)=>a.changed-b.changed||a.id-b.id)
  return freeze({name:law.family,total:states.length,open:waiting.length,
    later:count(states,s=>s.later),helped:count(states,s=>s.phase==='verified'),
    misses:states.reduce((n,s)=>n+s.misses,0),attempts:states.reduce((n,s)=>n+s.attempts,0),
    stages:Object.fromEntries(Object.keys(law.phases).map(p=>[p,count(states,s=>s.phase===p)])),
    next:waiting[0]?.id??null,children})
}

// Local state and immutable tickets. A pass keeps the place. Forget removes
// both the earlier evidence and any lesson earned from that source.
export function family(limit=96){
  if(!slot(limit)||limit>1024)throw RangeError('Choose one to 1024 places.')
  const own=new Map()
  let tick=0
  const current=s=>!!s&&own.get(s.id)===s
  function open(id,via,aim='answer'){
    const old=own.get(id)
    if(old)return old.first===via&&old.aim===aim?old:null
    if(own.size>=limit)return null
    const s=birth(id,via,aim,tick+1)
    if(!s)return null
    tick++;own.set(id,s);return s
  }
  function move(ticket,role,action,via){
    if(!current(ticket))return null
    const next=step(ticket,role,action,via,tick+1)
    if(!next)return null
    tick++;own.set(ticket.id,next);return next
  }
  function forget(ticket){
    if(!current(ticket))return false
    return own.delete(ticket.id)
  }
  const list=()=>Object.freeze(Array.from(own.values()))
  // Suggestions carry the checked method, never the original answer. This is
  // a projection, so forgetting or reopening immediately withdraws its vote.
  function memory(from,aim){
    const checked=list().filter(s=>s.phase==='verified'&&s.first===from&&s.aim===aim)
    if(!checked.length)return null
    const newest=checked.sort((a,b)=>b.changed-a.changed)[0]
    return freeze({via:newest.via,check:law.media[newest.via].check,
      examples:count(checked,s=>s.via===newest.via)})
  }
  function inherit(a,b){
    if(!current(a)||!current(b)||a===b||a.phase!=='verified'||b.phase!=='verified'||a.via===b.via)return null
    return freeze({ways:[a.via,b.via],checks:[law.media[a.via].check,law.media[b.via].check]})
  }
  return Object.freeze({open,move,forget,memory,inherit,list,read:id=>own.get(id)||null,tree:()=>tree(list())})
}
