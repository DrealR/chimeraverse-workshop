// A small non-financial vocabulary. A number in a story is not a measurement.
// Only an explicit goal and an exact amount can propose a count for review.
const items={book:'books',meal:'meals',coat:'coats',tree:'trees',toy:'toys',kit:'kits',
  blanket:'blankets',bag:'bags',bottle:'bottles',box:'boxes'}
export const units=Object.freeze(Object.values(items))
const nums='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const digits='([1-9][0-9]{0,2}|0|'+nums.join('|')+'|a hundred|one hundred)'
const names='('+Object.entries(items).flat().join('|')+')'
const cash=/[$£€¥¢]|\b(?:donat\w*|go\s*fund\s*me|bucks|cents?|dollars?|fund\w*|pounds?|transfer\w*|money|crypto|wallets?|pay(?:s|ing|ments?)?|paid|crowd[ -]?fund\w*|cash|us[dt]|eur|euros?|rupees?|venmo|paypal|zelle|pence|yuan|yen|charit(?:y|ies)|buy(?:s|ing)?|bought|purchas(?:e[ds]?|ing)|costs?|prices?|pledg(?:e[ds]?|ing))\b/
const normalized=s=>String(s).normalize('NFC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[!.,]+$/,'')
const n=x=>/^\d+$/.test(x)?Number(x):x?.endsWith('hundred')?100:nums.indexOf(x)
const plural=s=>Object.hasOwn(items,s)?items[s]:units.includes(s)?s:null
// Detect compatibility letters only for vetoes. Never turn circled digits
// or superscripts into a quantity by normalizing the accepted input.
const veto=s=>String(s).normalize('NFKD').toLowerCase().replace(/[\p{Cf}\p{M}]/gu,'').replace(/[’‘]/g,"'").replace(/_/g,' ')
const question=/[?？‽؟¿⁇⁈⁉❓❔﹖⸘՞፧\u037e\u1945\u2cfa\u2cfb\u2e2e\ua60f\ua6f7\ufe16\u{11143}\u{1e95f}\u{1fbc4}\u{e003f}]/u
// A Greek question mark normalizes to a semicolon. Check the original too.
export const isQuestion=s=>question.test(s)||question.test(veto(s))
const uncertain=/\d[.,:/]\d|[+\p{Pd}−]\s*\d|[%@]|\b(?:not|no|never|maybe|\w+n't|cannot|fewer|about|around|roughly|almost|over|more than|less than|at least|between|up to|half|or)\b/u
const range=new RegExp('\\b'+digits+'\\s+(?:to|through)\\s+'+digits+'\\b')
// Keep ordinary picture words such as 📚. Currency symbols, enclosed
// letters and modifier letters are not unambiguous counting language.
const unclearMark=/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Lm}\p{Sc}\u2460-\u24ff\u3200-\u32ff\u{1f100}-\u{1f18f}💰💱💲💳💴💵💶💷💸🪙🤑🏦🏧🧾]/u
// Read the unedited request first. A clean title may have already lost
// a line break, a formatting character or a sign of approximation.
const estimate=/[+~≈±<>≤≥≃≅≲≳∼]/u
export const countableText=s=>typeof s==='string'&&!unclearMark.test(s)&&!isQuestion(s)&&!estimate.test(veto(s))
function simple(s){
  // Whitespace folding, compatibility forms and money signs can lose their
  // meaning in a cleaned sentence. Keep such wishes as conversation.
  if(!countableText(s))return false
  const words=veto(s)
  // The counter understands a small English vocabulary. Accents may
  // fold for a veto. Unreadable letters leave the wish conversational.
  // Never feed the folded text to the positive number parser.
  const unclear=/\p{L}/u.test(words.replace(/[a-z]/g,''))
  return !cash.test(words)&&!unclear&&
    !/\p{N}/u.test(s.replace(/[0-9]/g,''))&&!uncertain.test(words)&&!range.test(words)
}
export function goalUnit(text){
  if(!simple(text))return null
  const line=normalized(text)
  const matches=Array.from(line.matchAll(new RegExp('\\b'+names+'\\b','g')),m=>plural(m[1]))
  const found=new Set(matches)
  return found.size===1?[...found][0]:null
}
// A visitor may name a quantity as they offer help. Keep only whether
// the item matches. An offer is never a delivery or a second counter.
export function offeredItem(text,unit){
  const line=normalized(text)
  if(!units.includes(unit)||goalUnit(text)!==unit)return false
  const one=Object.keys(items).find(k=>items[k]===unit)
  const match=new RegExp('^(?:(?:'+digits+'|a) )?(?:picture |new |warm |winter )?(?:'+unit+'|'+one+')$').exec(line)
  if(!match)return false
  if(!match[1])return true
  const count=n(match[1])
  return count>0&&count<=255
}
export function proposedGoal(text,unit){
  if(!units.includes(unit))return null
  if(!simple(text))return null
  const line=normalized(text)
  const oneWord=Object.keys(items).find(k=>items[k]===unit)
  // The place can qualify an explicit object. Don't discard the rest of
  // the sentence. A second amount, a rate or a promise needs clarification.
  const item=' (?:picture |new |warm |winter |of )?(?:'+unit+'|'+oneWord+')'
  const place=' (?:for|to) (?:the|our|my|a) (?:local )?(?:block|school|library|neighbou?rhood|community|shelter|food bank|pantry)'
  const action='(?:collect|gather|bring|plant|find|give|aim for|make|deliver|reach|provide|distribute|save)'
  const goal='(?:(?:we |i )?(?:need|want|(?:(?:want|need|plan) to )?'+action+') |(?:our |my )?goal (?:is |of )?|start a non[ -]?profit that collects )?'
  const ask=new RegExp('^'+goal+digits+'(?:'+item+'(?:'+place+')?)?(?:[.,!] (?:i|we) (?:have|already have|got) '+digits+'(?:'+item+')?)?$')
  const match=ask.exec(line)
  if(!match)return null
  const want=n(match[1]),have=match[2]?n(match[2]):0
  if(!Number.isInteger(want)||want<1||want>255||have<0||have>want)return null
  return {unit,want,have}
}
export function proposeTotal(text,target){
  if(!target)return null
  const {unit,want,have:current}=target
  if(!units.includes(unit)||!Number.isInteger(want)||want<1||want>255||
    !Number.isInteger(current)||current<0||current>want)return null
  if(!simple(text))return null
  const line=normalized(text)
  const singular=Object.keys(items).find(k=>items[k]===unit)
  const suffix='(?: (?:picture )?(?:'+singular+'|'+unit+'))?'
  const set=new RegExp('^(?:(?:we have|we now have|i have|we collected|our total is|set total to|set to|change it to|change the total to|total is|total) )?'+digits+suffix+'(?: (?:now|so far|in total|total))?$').exec(line)
  const add=new RegExp('^(?:add|we got|we received|we found|i found|we just got) '+digits+'(?: more)?'+suffix+'$').exec(line)
  if(!set&&!add)return null
  const have=set?n(set[1]):current+n(add[1])
  if(!Number.isSafeInteger(have)||have<0||have>want||have===current)return null
  return have
}
export const totalLine=p=>p.have+' of '+p.want+' '+p.unit
