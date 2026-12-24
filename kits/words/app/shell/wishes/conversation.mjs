// Words turn into a small set of moves. A title, a bug description and a note
// are always data. They never run a command or open another person's room.
import {goalUnit,proposedGoal,isQuestion,countableText} from './quantity.mjs'
import {post_wish,hear_intent,play_pair} from './speech/laws.mjs'
const simplify=s=>s.normalize('NFC').replace(/\s+/g,' ').trim()
const wake=/^(?:(?:hey|hi|okay|ok|yo)\s*[,!]?\s*)?(?:chimera|chimaera|kimera)\b[.!?,:\s-]*/i
export const spoken=s=>simplify(s).replace(wake,'').trim()
export const plain=s=>spoken(s).replace(/[’‘]/g,"'").toLowerCase().replace(/[.?!,]+$/,'').trim()
const greet=/^(?:hello|hi|hey|hello there|hey there|yo|are you there|what can you do|can we talk|talk to me)?$/
const bug=/\b(?:bugs?|glitch|issues?|problem|broken|stuck|crash(?:es|ed|ing)?|froze|freez(?:es|ing)|broke|wrong|won't|doesn't|didn't|not working|trouble|can't|cannot|isn't|lost|vanished|disappeared|fails?|failing|does not work|nothing happens|stopped (?:working|responding)|(?:screen|picture|display) (?:went|goes|is|turned) (?:black|blank)|(?:button|controls?|menu|icon) (?:is|are|went) (?:gone|missing))\b/
const unwanted=/\b(?:flash(?:es|ing|ed)|flicker(?:s|ing|ed)?|strob(?:e|es|ing)|too loud|hurts? my ears)\b/
export const quietRequest=(mode,t)=>['home','tried','browse','room','place','company','review'].includes(mode)&&
  /^(?:please )?(?:mute(?: the (?:sound|voice)| your (?:voice|replies))?|stop reading(?: aloud| out loud)?|stop (?:speaking|talking)|quiet please|turn off (?:your voice|reading|the sound))$/.test(t)
const request=/\b(?:wish|wishin|hope|wish for|if only|i want|i would like|i'd like|i wanna)\b/
const project=/\b(?:goal|non[ -]?profit|charit(?:y|ies)|campaign|community|fundrais(?:e|er|ing)|fund(?:s|ing)?|organi[sz](?:ation|e|ing)|go\s*fund\s*me|donat(?:e|ions?)|volunteer|neighbou?rhood|collect|food bank|food drive|book drive|together we|we could help|our school|our block|my block|every (?:kid|child|neighbo[u]?r|family|person)|homeless|start a|build a|raise money|(?:we could|we can|we want to|let's) (?:plant|grow|feed|clean|teach|rescue|rebuild|support|deliver|help|shelter|fund|adopt|provide|restore|improve|save))\b/
const genericBug=/^(?:(?:i(?:'m| am)? (?:have|got|want to|need to|wanna|gonna|would like to|going to|am going to|wish to)|i'd like to|there(?:'s| is)|can i|let me) )?(?:report |tell you about |file )?(?:an? |this |some )?(?:bug|issue|glitch|problem)(?: here| with the game)?$|^(?:something(?:'s| is) (?:wrong|broken)|i'm stuck|it doesn't work|it isn't working|i'm having trouble|i am having trouble|can i report something)$/
const genericWish=/^(?:(?:i |i'd |i am |i'm |can i |let me )(?:have |want |want to |wanna |would like to |like to |need to |want to have |want to make |make |make a |have a )?)?(?:a )?wish(?: for something| this| please)?$/
const negative=/^(?:no|nope|didn't help|didn't work|(?:it|that) (?:didn't|did not|doesn't|does not) (?:work|help)|no[,. ]+.*(?:can't|still|didn't|doesn't).*|not yet|not really|still stuck|still broken|try again|not fixed|i'm still stuck|i need more help)$/
const positive=/^(?:yes|yep|yeah|it worked|that worked|fixed|that helped|thank you|thanks|got it|all good|it works|done)$/
const cancel=/^(?:stop|back|forget it|never mind|nevermind|cancel|go back|start over|something else|let it go)$/
const help=/^(?:who needs (?:a hand|help)|i (?:can|want to) help|show me (?:the )?(?:shared )?(?:wishes|goals)|lend a hand|find a wish|other wishes|help someone|see wishes|can i help|who can i help|can i lend a hand|how (?:can|do) i help|i(?:'d| would) like to help|who needs (?:a )?rattle|is anyone looking for help)$/
const helping=/^(?:(?:show me )?(?:my offers|wishes i(?:'m| am) helping with)|which wishes am i helping with|what am i helping with|who am i helping)$/
const own=/^(?:my wishes|my goals|my wish|open (?:my )?wishes|what did i ask|show me my wishes|take me back|my lights)$/
// A person asking for a hand hasn't said whether anything broke.
const need=/^(?:please )?(?:help(?: me)?|i (?:need|want|could use) (?:some |a little )?(?:help|a hand)|(?:can|could|would) (?:you|someone|somebody|anyone) help me|can i get (?:some )?(?:help|a hand)|who can help me)(?: please)?$/
const explain=/^(?:(?:can|could|would) you help me \S|i need (?:help|a hand) (?:with|to|getting|finding|making|setting up)\b)/
const report=/^i (?:just )?(?:found|saw|hit|ran into|noticed) (?:a |an |another )?(?:bug|glitch|problem|issue)\b/
const pairQuestion=/^(?:can|could|may) (?:we|i) play (?:together|with (?:my |a )?(?:brother|sister|sibling|friend))$/
const measured=s=>/^(?:(?:we|i) (?:want|need|plan)|gather|bring|plant|deliver|provide|distribute)\b/.test(s)&&!!proposedGoal(s,goalUnit(s))
// These are opening questions only. Once someone is describing what happened,
// even the exact same words stay in the description.
const askBug=/^(?:(?:how (?:do|can|would) i|(?:(?:can|could|would) you )?help me) (?:file|report) (?:a |an |this )?|(?:i(?:'ve| have) got|i(?:'m| am) having) (?:a |an )?)(?:bug|issue|problem|glitch)$|^i have (?:a|an) (?:bug|issue|problem|glitch) to report$/
const askWish=/^(?:how (?:do|can|would) i|i(?:'d| would) like to|(?:(?:can|could|would) you )?help me) make a wish$/
const offerHand=/^(?:does anyone need (?:help|a hand)|can i rattle (?:on )?over (?:and|to) help|i(?:'d| would) like to lend a hand|my (?:sibling|brother|sister|friend) and i (?:want to|wanna|can) help)$/
const seekHand=/^(?:(?:can|could|would) (?:someone|somebody|anyone|another chimera) rattle (?:on )?over(?: (?:and|to) help(?: me)?)?|(?:can|could|would) you give me a hand)$/
const askAnother=/^(?:make (?:it|this) a wish|share (?:it|wish)|(?:can|could|would) (?:someone|somebody|anyone|another chimera|someone else) help(?: me)?|(?:can|could) (?:you|we) ask (?:someone|another chimera)(?: for help)?)$/
function missed(t){
  return negative.test(t)||/^(?:no|nope)[, ]+(?:same|it|that|the|nothing|still)\b/.test(t)||
    /\b(?:didn't|did not|doesn't|does not) (?:work|help|fix|solve)\b|\b(?:still (?:too|can't|cannot|won't|broken|stuck|missing|wrong|not working|doesn't|isn't)|same (?:problem|issue|bug))\b/.test(t)||
    /\b(?:elsewhere|in the game|another (?:place|game)|other game)\b/.test(t)
}
const idea=/^(?:i have (?:an idea|a suggestion)|can i make a suggestion)$/
function intent(t,mode){
  const meaning=need.test(t)||seekHand.test(t)?1:help.test(t)||offerHand.test(t)?2:helping.test(t)?3:own.test(t)?4:
    genericBug.test(t)||askBug.test(t)||report.exec(t)?.[0]===t?5:
    genericWish.test(t)||askWish.test(t)||t==='make a wish'||idea.test(t)?6:0
  return hear_intent(meaning,mode)
}
export const callsChimera=s=>{
  const t=plain(s)
  if(intent(t,1)||pairQuestion.test(t)||explain.test(t)||report.test(t)||/^(?:i wish\b|report a bug\b|i have an issue\b)/.test(t))return true
  return wake.test(simplify(s))&&(greet.test(t)||bug.test(t)||unwanted.test(t)||quietRequest('home',t)||request.test(t)||project.test(t)||measured(t)||/^how (?:can|do|would) (?:i|we) /.test(t))
}
const reply=(mode,line,choices=[],extra={})=>({mode,line,choices,...extra})
export const hello=(line='Hey. What’s on your mind?')=>reply('home',line,['I have an issue','I have a wish','Who needs help?'])
const cleanTitle=s=>s.replace(/^i (?:wish (?:that )?(?:we could |i could )?|want to |would like to |wanna |need help (?:with )?)/i,'').trim()
const titleOf=s=>{
  const t=cleanTitle(s)||s
  return t.charAt(0).toUpperCase()+t.slice(1)
}
const short=s=>s.length>88?s.slice(0,86).replace(/\s+\S*$/,'')+'…':s
function issue(){return reply('describe','Okay, I got you. What happened?',[],{kind:'bug'})}
function wish(){return reply('describe','I’m listening. What do you wish we could do?',[],{kind:'help'})}

export function ability(s){
  // A button or jump in a report is context. Avoid reenacting unwanted light or sound.
  if(unwanted.test(s)||/\b(?:flash|mute|silence|stop (?:the )?(?:sound|audio|music))\b/.test(s))return null
  if(/\b(?:don't|do not|never|please don't)\b/.test(s))return null
  if(/\b(?:cannot|can’t|can't|don't|do not|won't) (?:take|send|share|pay|buy|delete|do|turn|make|show|change|call|go|give|tell)\b/.test(s))return null
  if(/\b(?:pay|wallet|cash|venmo|transfer|money|donate|buy|charge|credit card|email|purchase|publish|post online|stream key|sign in|password)\b|[$€£]/.test(s))return null
  if(/\b(?:freez(?:e|es|ing)|crash(?:es|ed|ing)?|froze|vanished|disappeared)\b/.test(s))return null
  if(/\b(?:too much motion|motion sick|too fast|hold still|stop moving|stop spinning|slow down|calm|less motion|stay still)\b/.test(s))return 'calm'
  if(/\b(?:move again|motion on|start moving|wake the water|bring back the motion)\b/.test(s))return 'flow'
  if(/\b(?:too bright|dim|darker|less light)\b/.test(s))return 'dim'
  if(/\b(?:too dark|brighter|more light|light (?:it|the gate|this) up|light up)\b/.test(s))return 'glow'
  if(/\b(?:come closer|closer|too small|tiny|zoom in|hard to see|see you|bigger (?:text|letters)|read (?:it|this|the words)|can'?t see)\b/.test(s))return 'near'
  if(/\b(?:zoom out|back up|step back|move away|normal size|reset (?:the )?view)\b/.test(s))return 'back'
  if(/\b(?:sound|audio|hear|music|tone|volume|silent|noise|no sound|speaker)\b/.test(s))return 'tone'
  if(/\b(?:jumps?|jumping|hop|leap|land(?:ing)?|bounce)\b/.test(s))return 'jump'
  if(/\b(?:walk|move left|move right|movement|sideways|move around)\b/.test(s))return 'walk'
  if(/\b(?:tap|click|press|touch|button|controls?|keyboard|controller|keys?)\b/.test(s))return 'touch'
  if(pairQuestion.test(s)||/\b(?:two players?|2 players?|multiplayer|co-?op|play with (?:my |a )?(?:brother|sister|sibling|friend))\b/.test(s))return 'pair'
  if(/\b(?:heart|circle|ring of stars)\b/.test(s))return s.includes('heart')?'heart':'circle'
  if(/\b(?:look again|find me|find the light|find you|show me (?:the )?(?:stars|world)|camera|second look)\b/.test(s))return 'find'
  if(/\b(?:turn|glow|be|become|make|change|try|go|colour|color|you)\b/.test(s)||s.split(' ').length===1||/^i wish for \w+$/.test(s)){
    const name=s.match(/\b(blue|pink|amber|green|gold)\b/)?.[1]
    if(name)return name==='gold'?'amber':name
  }
  return null
}
const areaFor=(s,move)=>move==='tone'||/\b(?:music|sound|audio|noise|volume|too loud|mute)\b/.test(s)?'Sound':move==='pair'||/connect|multiplayer|lag|disconnect/.test(s)?'Connection':
  ['jump','walk','touch'].includes(move)?'Controls':move||/screen|pixel|graphic|image|light|see|video|colour|color|flicker|strob|flash/.test(s)?'Picture':/bug|play|game|fight/.test(s)?'Play':'Something else'
const moves={
  calm:'I’ve stilled the shore. Does that feel better?',
  flow:'The water is moving again. Is this better?',
  dim:'I turned down the light here. Is that easier on your eyes?',
  glow:'I lit the gate. Can you see better now?',
  near:'I came closer and made the words bigger. Better?',
  back:'I stepped back. How’s the view now?',
  jump:'I can jump here. Tap me to try it yourself. Is this where it broke?',
  walk:'I’ll take a step and come back. Is that how it should move?',
  touch:'Tap my light or press Space. I’ll tell you if it reaches me.',
  tone:'I played two notes here. Did you hear them?',
  pair:'Two people can share one screen. Want to play a round together?',
  heart:'I gathered the lights into a heart for you. Keep it?',
  circle:'The lights made a ring. Is that what you pictured?',
  find:'Follow my light. I’ll bring you back to the same spot.',
  blue:'How’s this blue?',pink:'How’s this pink?',amber:'There’s my warm glow again.',green:'How’s this green?'
}
function tryIt(draft,move,games){
  if(move==='pair'&&games!==true)return reply('tried','Two players is in the full game. Want to make a wish for someone to play with?',['Make it a wish','Go back'],{draft,move})
  const choices=move==='pair'?['Play together','Still stuck']:move==='touch'?['Still stuck','Go back']:
    move==='jump'?['Try the jump','It worked','Still stuck']:['That worked','Still stuck']
  return reply('tried',moves[move],choices,{draft,move,...(move==='pair'?{offered:true}:{})})
}
function plan(s){
  if(/book|read|library/.test(s))return 'Ask a library which books people need.'
  if(/food|meal|feed|hungry|pantry/.test(s))return 'Ask a local pantry what it needs most.'
  if(/music|guitar|song/.test(s))return 'Choose one song we can teach together.'
  if(/non[ -]?profit|charity|money|donat|fund|[$€£]/.test(s))return 'Name the people you want to help and one thing they need.'
  return 'Choose one small thing we can finish together.'
}
function beginGoal(raw,original){
  // The display copy has already folded whitespace and punctuation.
  // Let the untouched sentence decide whether the offer can be counted.
  const idea=plan(raw.toLowerCase()),unit=goalUnit(original)
  const block=unit==='books'&&/\b(?:our|my) block\b/i.test(raw)
  const title=block?'Books for our block':short(titleOf(raw))
  const draft={kind:'goal',title,area:'Together',details:raw}
  const target=proposedGoal(cleanTitle(raw),unit)
  if(target)draft.target=target
  const hint=unit&&!target?'How many '+unit+' would it take?':'What should our first step be?'
  return reply('step',block?hint:'Let’s start small. '+idea+' '+hint,['Use that step','Go back'],{draft,idea,unit})
}
function review(draft,online=true){
  const {title,kind,area}=draft
  return reply('review',online?'Shall I light a star for “'+title+'”?':
    'This shore is offline. I can give you a copy to keep.',online?['Share '+(kind==='goal'?'goal':'wish'),'Keep private','Change title',...(draft.target?['Drop count']:[])]:['Save a copy','Go back'],
    {draft,preview:JSON.stringify(draft),category:area})
}
export function canShare(s,word,online){
  const d=s?.draft
  const facts=Number(s?.mode==='review')+2*Number(!!d?.details?.trim())+
    4*Number(!!d&&JSON.stringify(d)===s.preview)+8*Number(!!d?.title?.trim()&&d.title.length<=90)+16*Number(online===true)
  return post_wish(facts,Number(word===(d?.kind==='goal'?'share goal':'share wish')))===1
}
export function hear(s,input,{online=true,games=false}={}){
  const words=spoken(input),t=plain(input)
  if((s.mode==='review'||s.mode==='declined')&&isQuestion(input))
    return {...s,line:'Nothing changed. Choose an answer when you’re ready.'}
  if(cancel.test(t))return {...hello('All right. I’m here.'),move:'back'}
  if(s.mode==='clarify'&&t==='make it a wish')return review(s.draft,online)
  if(s.mode==='rename'){
    if(!words||words.length>90)return {...s,line:'What title should the others see? Keep it under 91 letters.'}
    return review({...s.draft,title:words},online)
  }
  if(s.mode==='step'){
    if(!words)return s
    const first=t==='use that step'?s.idea:words
    const target=s.draft.target||(countableText(input)?proposedGoal(first,s.unit):null)
    return review({...s.draft,...(target?{target}:{}),details:(s.draft.details+'\n\nFirst step — '+first).slice(0,1800)},online)
  }
  if(s.mode==='expected'){
    if(!words)return s
    return review({...s.draft,details:(s.draft.details+'\n\nExpected — '+words).slice(0,1800)},online)
  }
  if(s.mode==='review'){
    if(t==='drop count'&&s.draft.target){
      const {target,...draft}=s.draft
      return review(draft,online)
    }
    if(t==='change title'||t==='rename')return reply('rename','What would you like to call it?',[],{draft:s.draft})
    if(t==='keep private'||t==='save privately')return {...s,effect:online?'keep':'copy'}
    if(t==='save a copy')return {...s,effect:'copy'}
    if(canShare(s,t,online))return {...s,effect:'share'}
    if(/^keep (?:it )?between us$/.test(t))return {...s,effect:online?'keep':'copy'}
    if(negative.test(t)||/^no[, ]+thanks$/.test(t))return reply('declined','Okay. Nothing was shared or saved. Do you want to keep it just for yourself?',online?['Keep private','Let it go']:['Save a copy','Let it go'],{draft:s.draft})
    return {...s,line:'I’ll wait for your choice. '+(online?'Say “'+s.choices[0]+'” to show “'+s.draft.title+'”, or keep it private.':'You can keep a copy here.')}
  }
  if(s.mode==='declined'){
    if(t==='keep private'||t==='save privately')return {...s,effect:online?'keep':'copy'}
    if(t==='save a copy')return {...s,effect:'copy'}
    if(negative.test(t))return hello('Let’s leave it there. What else is on your mind?')
    return review(s.draft,online)
  }
  if(s.mode==='tried'){
    if(askAnother.test(t)||intent(t,1)===1)return review(s.draft,online)
    if(s.move==='pair'&&t==='play together'){
      const doors=Number(s.offered===true)+2*Number(games===true)
      if(play_pair(doors,Number(!isQuestion(input))))return {...s,effect:'pair'}
      return tryIt(s.draft,s.move,games)
    }
    if(s.move==='jump'&&t==='try the jump')return {...s,effect:'jump'}
    if(/^(?:rattle|again|try again|can we try again)$/.test(t))return tryIt(s.draft,s.move,games)
    if(missed(t))return review(s.draft,online)
    if(positive.test(t))return hello(s.draft.kind==='bug'?'Glad that helped. What else can we try?':'There we go. What else do you wish for?')
  }
  const door=intent(t,s.mode==='describe'?(s.kind?0:2):1)
  if(door===1)return reply('describe','Of course. What are you trying to do?',[])
  if(door===2)return reply('browse','Who would you like to help?',[],{effect:'around'})
  if(door===3)return reply('browse','Let’s see where you offered a hand.',[],{effect:'helping'})
  if(door===4)return reply('browse','Let’s find your lights.',[],{effect:'mine'})
  if(door===5)return issue()
  if(door===6)return wish()
  if(!t||greet.test(t))return hello('I’m here. Tell me what’s going on.')
  const broken=bug.test(t)||unwanted.test(t)||s.kind==='bug'
  if(((project.test(t)||measured(words.toLowerCase()))&&!broken)||/^(?:my goal|our goal|i want to start (?:a|an|the) |i wish we could start (?:a|an|the) )/.test(t))return beginGoal(words,input)
  const move=ability(t)
  const draft={title:short(titleOf(words)),details:words,kind:broken?'bug':'help',area:areaFor(t,move)}
  if(move)return tryIt(draft,move,games)
  if(broken)return reply('expected','I can’t replay that from here yet. What did you expect to happen instead?',[],{draft})
  if(request.test(t)||explain.test(t)||s.mode==='describe'||/^how (?:do|can|would)/.test(t))
    return reply('expected','I can’t do that on this shore yet. What would a good result look like?',[],{draft})
  return reply('clarify','I’m not sure I understood. Do you want to try something here, or make it a wish?',
    ['Make it a wish','Show me a heart','Go back'],{draft})
}
export const previewWish=(draft,online)=>review(draft,online)
