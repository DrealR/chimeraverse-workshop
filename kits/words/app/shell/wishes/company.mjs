// Speak about the wish in front of you. This module cannot write to the
// journal. It describes the choice that the server will have to check again.
import {plain} from './conversation.mjs'
import {isQuestion,offeredItem,countableText} from './quantity.mjs'
import {step_back,pick_light,help_here} from './speech/laws.mjs'

const roles=['','maker','helper','waiting']
const actions=['','hide','remove','capacity','leave','withdraw']
const positive=n=>Number.isSafeInteger(n)&&n>0
// A running older desk has one list of repair roles. Offer only the
// neutral option for questions and goals until that desk is restarted.
// An explicit empty list means no open offer, never a fallback.
export function partsHere(w,legacy){
  if(w?.role!=='visitor')return []
  return handsHere(w,legacy).parts??[]
}
function offeredParts(w,legacy){
  if(!['bug','help','goal'].includes(w.kind))return []
  const listed=Object.hasOwn(w,'parts')
  const source=listed?w.parts:legacy
  if(!Array.isArray(source)||source.length>3)return []
  const parts=[]
  for(let i=0;i<source.length;i++){
    if(!Object.hasOwn(source,i))return []
    const part=source[i]
    if(typeof part!=='string'||!part||part.trim()!==part||parts.includes(part))return []
    parts.push(part)
  }
  return listed||w.kind==='bug'?parts:parts.filter(x=>x==='Walk through it')
}

// A first-person offer opens a preview. Only an existing part of the wish
// can cross that boundary. Never attach the sentence, an amount or a name.
const partWords=new Map([
  ['try a fix','Try a fix'],['rattle it','Rattle a fix'],['rattle a fix','Rattle a fix'],
  ['walk through it','Walk through it'],['walk you through it','Walk through it'],
  ['show an example','Show an example'],['show you an example','Show an example'],
  ['try it together','Try it together'],['try it with you','Try it together'],
  ['check the count','Check the count'],['check progress','Check progress'],
  ['plan a step','Plan a step']
])
export function suggestPart(w,input,legacy){
  if(w?.role!=='visitor'||typeof input!=='string'||input.length>140||isQuestion(input))return null
  const action=/^(?:i can|i could|i'll|let me) (.+)$/.exec(plain(input))?.[1]
  if(!action)return null
  const parts=partsHere(w,legacy)
  let way=partWords.get(action)
  if(action.startsWith('bring ')){
    const t=w.target
    if(w.kind!=='goal'||!t||!positive(t.want)||t.want>255||!Number.isInteger(t.have)||t.have<0||t.have>=t.want)return null
    if(!countableText(input)||!offeredItem(action.slice(6),t.unit))return null
    way='Bring '+t.unit
  }
  return way&&parts.filter(x=>x===way).length===1?{way}:null
}

const card=h=>positive(h?.id)&&h.name==='Star '+h.id&&typeof h.way==='string'&&h.way.trim().length>0
function complete(w){
  if(!w||!positive(w.id)||!positive(w.rev)||typeof w.shared!=='boolean')return false
  if(!w.shared)return w.role==='maker'
  if(![1,2].includes(w.limit)||!Number.isInteger(w.seats)||w.seats<0||w.seats>w.limit)return false
  if(w.role==='visitor')return true
  if(w.role==='waiting')return card(w.offer)
  if(w.role!=='maker'&&w.role!=='helper')return false
  const team=w.team
  if(!Array.isArray(team)||team.length!==w.seats||!Array.from(team).every(card))return false
  return new Set(team.map(h=>h.id)).size===team.length&&
    (w.role==='maker'||team.some(h=>h.name===w.name))
}
export function previewExit(w,op,id){
  const role=roles.indexOf(w?.role),choice=actions.indexOf(op)
  if(!w?.shared||role<1||choice<1||step_back(role,choice)!==choice)return null
  if(!complete(w))return null
  const base={wish:w.id,rev:w.rev,role:w.role,op,data:{}}
  if(op==='remove'){
    const h=w.team?.find(person=>person.id===id)
    if(!h)return null
    return {...base,data:{id},label:'Release '+h.name,yes:'Let '+h.name+' go',
      line:'Give '+h.name+'’s seat back?',why:'They’ll lose access to the steps. Their work stays here. They can offer again.'}
  }
  if(op==='capacity'){
    if(w.limit!==2||w.seats>=2||w.paused||w.phase==='verified')return null
    return {...base,data:{limit:1},label:'Close second seat',yes:'Keep one seat',
      line:'Make room for one helper?',why:'Anyone already helping stays. You can open the second seat again.'}
  }
  // The maker can still revoke a helper’s access while work is paused
  // or verified. The journal allows hide even when it rejects capacity.
  if(op==='hide')return {...base,label:'Make private',yes:'Make it private',
    line:'Take this wish off the shore?',why:'Helpers and offers will leave. You’ll keep the steps. People may remember what they’ve already seen.'}
  if(op==='leave')return {...base,label:'Leave this wish',yes:'Give up my seat',
    line:'Let someone else take your seat?',why:'Your steps stay with the wish. You’ll lose access to the conversation.'}
  return {...base,label:'Withdraw offer',yes:'Take back my offer',
    line:'Take back your offer?',why:'You can offer again if a seat is open.'}
}

// Never resolve a later “yes” against a new person who moved into that seat.
export function acceptExit(w,plan,input){
  if(!plan||typeof input!=='string'||isQuestion(input))return null
  const fresh=previewExit(w,plan.op,plan.data?.id)
  if(!fresh||fresh.wish!==plan.wish||fresh.rev!==plan.rev||fresh.role!==plan.role||
     fresh.yes!==plan.yes||plain(input)!==plain(fresh.yes))return null
  return {op:fresh.op,...fresh.data}
}
export function company(w,legacy){
  if(!complete(w))return {line:'I can’t tell who’s here yet.',why:'Let me check the wish again before we change anything.',exits:[],incomplete:true}
  const exits=['hide','capacity','leave','withdraw'].map(op=>previewExit(w,op)).filter(Boolean)
  if(!w.shared)return {line:'Just you and me.',why:'This wish is private. You decide whether to ask anyone else.',exits:[]}
  if(w.role==='visitor'){
    const {line,why,choice}=handsHere(w,legacy)
    if(choice==='offer')return {line:'Choose one way to help.',why:'Offer a hand first. The maker chooses who joins and sees the steps.',exits}
    if(w.seats<w.limit)return {line,why,exits}
    return {line:'All seats are taken for now.',why:'You can follow the wish here. Only the group sees the steps.',exits}
  }
  if(w.role==='waiting')return {line:'The maker has your offer.',why:'You offered to '+w.offer.way.toLowerCase()+'. They decide who joins.',exits}
  const list=w.team.map(h=>(h.name===w.name?'You':h.name)+' · '+h.way).join('\n')
  if(w.role==='maker')for(const h of w.team)exits.push(previewExit(w,'remove',h.id))
  return {line:w.role==='maker'?(w.seats?'Here’s who’s helping you.':'You’re the only one here so far.'):'You’re helping the maker.',
    why:list||'Only the people you let in can read the steps.',exits:exits.filter(Boolean)}
}

export function audience(w){
  if(!w.shared)return 'Only your local profile can open this wish.'
  if(w.paused||w.phase==='verified')return 'It’s off the shore. The maker and current helpers can read the steps. Anyone who already saw the title may remember it.'
  return 'People on this computer can see the shared title and progress. Only the maker and chosen helpers see the steps.'
}
// Keep a spoken request for company on the wish the player can see. Words
// are never a person's identity, an invitation address or an acceptance.
function together(t){
  if(/^(?:can we do this together|how can we both help|can (?:two people|two helpers|we both) help(?: here)?|does anyone want to help|i (?:want|need) another hand)$/.test(t))return true
  if(/^(?:can|could|would) (?:another chimera|somebody|someone|someone else|anyone) rattle (?:on )?over(?: (?:and|to) help)?$/.test(t))return true
  if(/^(?:can|could|how (?:do|can)) (?:i|we) (?:invite (?:someone|a friend|another chimera|my brother|my sister)|bring (?:someone else|a friend) in|send (?:it|this|this wish) to my (?:brother|sister|friend|sibling))$/.test(t))return true
  if(/^(?:my (?:brother|sister|sibling|friend) and i (?:want to|wanna) help|i (?:want|need) my (?:brother|sister|sibling|friend) to help)$/.test(t))return true
  const other=/^(?:can|could|how (?:do|can)) (?:i|we) (?:invite|send this to|ask) (.+?)(?: to help)?$/.exec(t)?.[1]||
    /^(?:can|could|would) (.+?) (?:help(?: me| us| with this(?: wish)?)?|join(?: us)?)(?: too)?$/.exec(t)?.[1]||
    /^(.+?) wants to help(?: too)?$/.exec(t)?.[1]
  if(!other)return false
  if(/^(?:my (?:other )?(?:brother|sister|sibling|friend)|another chimera|a second (?:person|helper)|someone else|another person|another helper|anyone else)$/.test(other))return true
  // A short first name just asks how to come over. Never quote or store it.
  return !/^(?:i|we|me|you|they|he|she|it|who|nobody|nothing|no|not|anyone|someone|somebody)$/.test(other)&&/^\p{L}[\p{L}'-]{1,24}$/u.test(other)
}
export function handsHere(w,legacy){
  const role=['','maker','helper','waiting','visitor'].indexOf(w?.role)
  const known=['waiting','offered','reached','missed','verified'].includes(w?.phase)
  const offers=role!==1||(Array.isArray(w.offers)&&w.offers.length<=32&&Array.from(w.offers).every(card))
  const privateRoom=w?.shared===false
  const alone=!privateRoom||(w.role==='maker'&&w.seats===0&&[1,2].includes(w.limit)&&
    Array.isArray(w.team)&&!w.team.length&&Array.isArray(w.offers)&&!w.offers.length)
  if(role<1||!known||!offers||!alone||typeof w.paused!=='boolean'||!complete(w))
    return {line:'I need to look at this wish again.',why:'No one has been invited.',choice:null,incomplete:true}
  const live=!w.paused&&w.phase!=='verified'
  const free=w.seats<w.limit
  const room=!live?0:!w.shared?1:w.limit===1?(free?2:3):(free?4:5)
  // The maker can have a spare seat while the offer list is full.
  // Send the visitor through Rattle's unavailable room in that case.
  const parts=role===4&&live&&free?offeredParts(w,legacy):[]
  const action=help_here(role,role===4&&!parts.length?0:room)
  const choice=action===1?'preview':action===2?'more':action===3?'offer':null
  const tell=(line,why)=>({line,why,choice})
  if(!live)return tell('This wish is resting.','Only the maker can bring it back. No one has been invited.')
  if(!w.shared)return tell('This wish is private. Want to see what you could share?',
    'You choose who gets to help. I haven’t sent anything.')
  if(w.role==='waiting')return tell('The maker has your offer.','You can follow the wish while they decide.')
  if(room===5)return tell('Two people are already helping.','That’s all the room we have. No one has been moved.')
  if(room===3&&w.role!=='maker')return tell('One person is helping now.','The maker can make room for one more.')
  if(w.role==='visitor'){
    if(choice!=='offer')return tell('This wish isn’t taking offers right now.',
      'You can still follow it here. Check back later.')
    return {...tell('You can offer a hand here.','The maker decides who joins. Each person needs their own profile on this device.'),parts}
  }
  if(w.role==='helper')return tell('You’re already helping.','Someone else can offer from their own profile on this device. The maker chooses.')
  if(room===3)return tell('You have a helper. Want room for one more?',
    'You’ll choose who joins. No one gets in just by asking.')
  return tell(w.limit-w.seats===2?'There’s room for two. You choose who joins.':'There’s room for one. You choose who joins.',
    'Have them open Wishes in their own browser profile on this device and say “Who needs help?” I haven’t sent anything.')
}

export function roomRequest(input){
  const t=plain(input)
  if(/^(?:who can see (?:this|my wish|this wish|the steps)|is (?:this|my wish) private)$/.test(t))return 'audience'
  if(/^(?:who(?: is|'s|s) (?:here|in here|in this wish|helping(?: me| us| here| with this)?|on my team)|who joined|(?:show me |meet )?(?:my helpers|our team|my team)|what can i do(?: here)?|(?:how (?:can|do) i|can i) (?:help(?: (?:here|you|with this(?: wish)?))?|join(?: this wish)?)|can i lend a hand)$/.test(t))return 'company'
  if(/^(?:what(?: is|'s) (?:a )?rattle(?: a fix)?|how do i rattle(?: a fix)?)$/.test(t)||(isQuestion(input)&&t==='rattle a fix'))return 'rattle'
  if(/^(?:(?:please )?(?:make|keep) (?:it |this |my wish |this wish )?private(?: again)?|stop sharing(?: this(?: wish)?)?|take (?:it|my wish) down)$/.test(t))return 'hide'
  if(/^(?:leave (?:this|the) wish|i (?:want to|need to) leave|give up my seat|step away)$/.test(t))return 'leave'
  if(/^(?:withdraw(?: my)? offer|take back my offer|cancel my offer)$/.test(t))return 'withdraw'
  if(/^(?:close (?:the )?second seat|just one helper|one helper is enough)$/.test(t))return 'capacity'
  if(together(t))return 'together'
  const release=t.match(/^(?:release|remove|let) star ([1-9]\d{0,15})(?: go)?$/)
  if(release){
    const id=Number(release[1])
    if(positive(id))return {op:'remove',id}
  }
  return null
}

// Keep a number local to the lights the speaker saw. A refresh may change
// counts without changing the question. A new order needs a fresh answer.
const lightNames=['one','two','three','four']
const places=['first','second','third','fourth']
const nameOf=s=>s.normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim()
  .replace(/^["“]|["”]$/g,'').replace(/^the /,'').replace(/[.!?,]+$/,'').trim()
const wholePage=rows=>Array.isArray(rows)&&rows.length<=4&&
  Array.from(rows).every(w=>positive(w?.id)&&typeof w.title==='string'&&w.title.trim())&&
  new Set(rows.map(w=>w.id)).size===rows.length
export function whichLight(input,shown,current=shown){
  if(typeof input!=='string'||!input.trim()||input.length>560)return null
  const t=plain(input)
  const cue=/^(?:open|show me|take me to|read me|look at) (.+)$/.exec(t)
  const hint=cue?cue[1]:t
  const ordinal=/^(?:the )?(first|second|third|fourth|last)(?: (?:one|light|wish|goal))?$/.exec(hint)
  const number=/^(?:the )?(?:(?:light|wish|goal|number) )?(one|two|three|four|[1-4])$/.exec(hint)
  if(!ordinal&&!number&&!cue&&!/^the .+/.test(hint))return null
  if(!wholePage(shown)||!wholePage(current)||current.length!==shown.length||
    shown.some((w,i)=>w.id!==current[i].id||w.title!==current[i].title))
    return {say:'The lights changed. Look again and tell me which one.'}
  const position=ordinal?(ordinal[1]==='last'?shown.length:places.indexOf(ordinal[1])+1):
    number?(Number(number[1])||lightNames.indexOf(number[1])+1):0
  const key=nameOf(hint)
  const indices=[]
  shown.forEach((w,i)=>{
    const title=nameOf(w.title)
    if(position?i+1===position:key&&(title===key||title.startsWith(key+' ')))indices.push(i+1)
  })
  const place=pick_light(indices[0]||0,indices.length)
  if(place)return {id:shown[place-1].id}
  if(!indices.length&&!ordinal&&!number&&!cue)return null
  if(indices.length>1)return {say:'More than one light has that name. Which number do you mean?'}
  return {say:'I can’t see that light here. Try a number shown here or touch a light.'}
}
