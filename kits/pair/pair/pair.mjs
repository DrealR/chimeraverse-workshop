import {reunite} from './rattle/laws.mjs'
// The brothers. A copy is a brother: one becomes two, both whole, and nothing is added.
// The first of them eats. Whatever stuff he eats he becomes, as much as he ate and no more. Never a person.
import {BODIES,WAYS,power} from '../powers/powers.mjs'
const OWN=Object.freeze({fire:'heat',water:'push',ice:'cut',stone:'push',sand:'push',metal:'cut',air:'push',light:'light',lightning:'charge',rubber:'push',wood:'push'}) // * how each stuff likes to be used
const FORGETS=.12,KNOWS=.5 // * a meal of his whole weight costs him this much of his own shape. Below KNOWS he cannot find his way back alone
const amount=(v,what)=>{if(!Number.isFinite(v)||v<0)throw new RangeError(`${what} is a number from 0 up`);return v}
// A display label can be chosen twice. The split is a local, immutable event, carried
// through ordinary state updates. A replay constructs its own tree from its own moves.
// An imported JSON document cannot acquire another player's branch by naming it.
const branch=Symbol('local branch')
const now=(who,change)=>Object.freeze({...who,...change})
function share(kg,light,fork=null,side=null){
  return Object.freeze({kg,light,fork,side})
}
const valid=a=>Boolean(a?.[branch])&&a.kg===a[branch].kg&&a.light===a[branch].light
const pair=(a,b)=>Boolean(a?.[branch]?.fork)&&a[branch].fork===b?.[branch]?.fork
const distinct=(a,b)=>valid(a)&&valid(b)&&a[branch].side!==b[branch].side
const named=(a,b)=>typeof a.name==='string'&&typeof b.name==='string'&&
  a.name.trim().length>0&&b.name.trim().length>0&&a.name.trim()!==b.name.trim()
export const somebody=({name,kg,light=0,knows=[],from=name})=>Object.freeze({
  name,from,kg:amount(kg,'Weight'),light:amount(light,'Light'),knows:Object.freeze([...knows]),
  is:null,shape:1,[branch]:share(kg,light)
})
export function split(who,name){
  if(!valid(who)||!named(who,{name}))throw new RangeError('A brother has his own name and an intact share')
  const halve=value=>{
    if(value/2*2!==value)throw new RangeError('That share cannot split evenly')
    return value/2
  }
  const kg=halve(who.kg),light=halve(who.light)
  const is=who.is&&Object.freeze({...who.is,kg:halve(who.is.kg)})
  const fork=Object.freeze({parent:who[branch]})
  return [who.name,name].map((label,side)=>now(who,{name:label,kg,light,is,[branch]:share(kg,light,fork,side)}))
}
// Close one fork at a time. The returned parent has no claim on either former half.
export function join(a,b,{yes=[]}={}){
  if(!a||!b)return null
  const compatible=!a.is||!b.is||a.is.stuff===b.is.stuff
  const facts=[pair(a,b),distinct(a,b),named(a,b),compatible,a.from===b.from,valid(a)&&valid(b)]
    .reduce((bits,f,i)=>bits+(f===true?1<<i:0),0)
  const voices=Array.isArray(yes)&&yes.length===2?Number(yes[0]===true)+2*Number(yes[1]===true):0
  if(!reunite(facts,voices))return null
  const ate=a.is||b.is,is=ate&&Object.freeze({stuff:ate.stuff,kg:(a.is?.kg??0)+(b.is?.kg??0)})
  return now(a,{kg:a.kg+b.kg,light:a.light+b.light,knows:Object.freeze([...new Set([...a.knows,...b.knows])]),
    shape:Math.max(a.shape,b.shape),is,[branch]:a[branch].fork.parent})
}

export function eat(who,{stuff,kg,alive=false}){if(!Object.hasOwn(BODIES,stuff))throw new RangeError('Nobody knows that stuff');amount(kg,'A meal')
  if(alive||stuff==='flesh')return {who,left:kg,gave:null,why:'That is somebody. He does not eat somebody.'}
  const took=Math.min(kg,who.kg),shape=who.shape*(1-FORGETS*(who.kg?took/who.kg:0));return {who:now(who,{is:took?Object.freeze({stuff,kg:took}):null,shape}),left:kg-took,gave:who.is,why:''}}
export function use(who,shape,kg){amount(kg,'What he gives');const none=why=>({who,move:null,gave:{stuff:null,kg:0},why});if(!who.is)return none('He is only himself.')
  if(who.shape<KNOWS)return none('He forgot his own shape. A brother has to remind him.')
  const {stuff}=who.is,out=Math.min(kg,who.is.kg),rest=who.is.kg-out;return {who:now(who,{is:rest>1e-9?Object.freeze({stuff,kg:rest}):null}),move:power({way:OWN[stuff],body:stuff,shape}),gave:{stuff,kg:out},why:''}}
export function reaches(who,way){if(!Object.hasOwn(WAYS,way))throw new RangeError('Nobody knows that way');const on=WAYS[way],much=who.is?who.is.kg/who.kg:0;return much*(who.is?on[who.is.stuff]:0)+(1-much)*on.flesh} // the share of a blow that gets to him. Where he is not covered he is still himself
export const remind=(who,by)=>pair(who,by)&&distinct(who,by)&&by.from===who.from&&named(who,by)&&by.shape>=KNOWS?now(who,{shape:1}):who

// They run as one. Then the hindmost throws the rest, and the next, and the next. Speeds, first thrower to last thrown.
export function relay({kg,brothers,light,run=0}){if(!(amount(kg,'Weight')>0)||!Number.isInteger(brothers)||brothers<1||!Number.isFinite(run))throw new RangeError('A throw needs weight, whole brothers and a real speed');amount(light,'Light');const m=kg/brothers,push=light/Math.max(1,brothers-1),out=[];let v=run
  for(let left=brothers-1;left>0;left--){const rest=m*left,apart=Math.sqrt(2*push*(m+rest)/(m*rest));out.push(v-apart*rest/(m+rest));v+=apart*m/(m+rest)}
  return [...out,v]}
