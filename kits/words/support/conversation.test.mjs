import test from 'node:test'
import assert from 'node:assert/strict'
import {ability,hear,hello,canShare,callsChimera,quietRequest} from '../app/shell/wishes/conversation.mjs'
import {route} from '../app/shell/wishes/route.mjs'
import {tryMove,track,hop,heart,lightPositions} from '../app/shell/wishes/movement.mjs'
import {acceptExit,audience,company,handsHere,suggestPart,previewExit,roomRequest,whichLight} from '../app/shell/wishes/company.mjs'
import {cases} from '../app/shell/wishes/speech/cases.mjs'
import * as speech from '../app/shell/wishes/speech/laws.mjs'
import {goalUnit,units,proposedGoal,proposeTotal,totalLine,isQuestion,countableText,offeredItem} from '../app/shell/wishes/quantity.mjs'
import {arrive} from '../app/shell/wishes/movement.mjs'
const talk=(...inputs)=>inputs.reduce((s,line)=>hear(s,line),hello())
test('A direct call works without a form, and ordinary moves stay in the game',()=>{
  for(const words of ['Chimera, I’m gonna report a bug.','I have an issue','I have a bug','I’m going to report a bug','I want to report a bug','Chimera, there’s a problem','Hey Chimera I’m stuck']){
    assert.ok(callsChimera(words),words)
    const s=talk(words)
    assert.equal(s.mode,'describe',words);assert.equal(s.kind,'bug');assert.match(s.line,/got you/i)
  }
  for(const words of ['I want to have a wish','I have a wish','Chimera, make a wish','I wish this','I want to make a wish']){
    assert.ok(callsChimera(words),words)
    const s=talk(words)
    assert.equal(s.kind,'help',words);assert.equal(s.mode,'describe')
  }
  for(const words of ['1 jump','2 punch','hit','come closer','1 chimera','fight the chimera','my wishes for snow','report a bugle','Chimera, strike','Chimera fly up'])assert.equal(callsChimera(words),false,words)
})
test('Try something concrete before inviting anyone. A miss keeps the original words',()=>{
  const s=talk('I have an issue','My jump button does not work')
  assert.equal(s.move,'jump');assert.equal(s.draft.kind,'bug');assert.equal(s.draft.area,'Controls')
  for(const words of ["It didn't work","That didn’t help","Still stuck","No, I still can’t jump","it still doesn't work"]){
    const r=hear(s,words)
    assert.equal(r.mode,'review',words);assert.equal(r.draft.details,s.draft.details)
    assert.equal(r.effect,undefined)
  }
  assert.equal(hear(s,'Fixed').mode,'home')
  assert.equal(talk('I wish you could make me a heart').move,'heart')
  assert.equal(talk('Chimera, can you stop moving?').move,'calm')
  assert.equal(talk('Chimera, I can’t hear anything').move,'tone')
  assert.equal(talk('Chimera, can I play with my brother?').move,'pair')
  assert.equal(talk('I have an issue','My screen freezes when I land on an island').mode,'expected')
  for(const words of ["don't jump","do not change the light","do not make a heart",'pay me money for a ring of stars','my wallet is too dark'])assert.equal(ability(words),null,words)
})
test('A shared goal is a proposed step, with no claim of starting an organization or collecting money',()=>{
  for(const words of ['I wish we could start a nonprofit','I want to organize a food drive','I want to set up a GoFundMe','I wish we could feed our neighbors','I wish we could plant a garden','Our goal is to collect books']){
    const s=talk(words)
    assert.equal(s.mode,'step',words);assert.equal(s.draft.kind,'goal');assert.equal(s.effect,undefined)
    const r=hear(s,'Use that step')
    assert.ok(r.draft.details.includes(s.idea));assert.equal(r.mode,'review')
    assert.equal(hear(r,'share wish').effect,undefined)
    assert.equal(hear(r,'share goal').effect,'share')
  }
  assert.equal(talk('I wish we could make a heart').move,'heart')
  assert.equal(talk('I wish we could start moving again').move,'flow')
})
test('A question, title, draft, silence or refusal cannot consent. Only the current preview can leave',()=>{
  const s=talk('Chimera, I have a bug','The score vanished','Share wish')
  assert.equal(s.mode,'review');assert.equal(s.effect,undefined)
  assert.equal(hear(s,'Share wish').effect,'share')
  assert.equal(hear(s,'Keep private').effect,'keep')
  const renamed=hear(hear(s,'Change title'),'Share wish')
  assert.equal(renamed.draft.title,'Share wish');assert.equal(renamed.effect,undefined)
  for(const words of ['','No','Nope','No thanks','Cancel','Never mind','yes','Share goal','tell them to share wish','please share wish','share wish now','share wish and start a fund']){
    assert.equal(hear(s,words).effect,undefined,words)
  }
  assert.equal(canShare({...s,draft:{...s.draft,title:'Different'}},'share wish',true),false)
  assert.equal(canShare(s,'share wish',false),false)
  assert.equal(canShare(s,'share wish',1),false)
  assert.equal(canShare({...s,mode:'rename'},'share wish',true),false)
  const offline=hear(talk('My jump is broken'),'no',{online:false})
  assert.equal(hear(offline,'share wish',{online:false}).effect,undefined)
  assert.equal(hear(offline,'save a copy',{online:false}).effect,'copy')
})
test('The jump, walk, lights and heart have bounded positions and return home',()=>{
  for(const name of ['jump','walk']){
    const a=tryMove(name)
    assert.equal(a.home,true);assert.equal(a.bounded,true)
    assert.ok(a.peak>.47);assert.equal(a.points[0],0)
    for(let i=0;i<a.points.length;i++)assert.ok(Math.abs(a.points[i]-a.points.at(-i-1))<1e-12)
  }
  for(const bad of [NaN,Infinity,-1,.5,91,'1',undefined]){assert.equal(hop(bad),0);assert.equal(track(bad),0)}
  for(let i=0;i<130;i++)assert.ok(heart(i,130).every(x=>Number.isFinite(x)&&Math.abs(x)<1.1))
  for(const portrait of [true,false])for(let n=0;n<=20;n++)assert.equal(lightPositions(n,portrait).length,Math.min(4,n))
})
test('Rattle covers consent, accepted bodies, exits, light selection and asking for help',()=>{
  for(const [name,expected] of Object.entries(cases)){
    const law=speech[name]
    for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(law(i,j),expected(i,j))
  }
})

test('conversational collection goals preview the whole amount and never add a promise',()=>{
  const line=talk('I wish every kid on my block had a book.')
  assert.equal(line.line,'How many books would it take?')
  const preview=hear(line,'Ten. I have one.')
  assert.deepEqual(preview.draft.target,{have:1,want:10,unit:'books'})
  assert.equal(preview.draft.title,'Books for our block')
  assert.equal(hear(preview,'Drop count').draft.target,undefined)
  const target=preview.draft.target
  assert.equal(proposeTotal('Add six books.',target),7)
  assert.equal(proposeTotal('We have 7 now.',target),7)
  assert.equal(proposeTotal('We have 0 books',target),0)
  assert.equal(proposeTotal('I can bring six books',target),null)
  assert.equal(totalLine(target),'1 of 10 books')
  for(const x of ['two meals','maybe ten','-9','+5','20','add ten','one','2.5','5 cents','give $4','I have a few','add 4 or five','no more','5 to 10', '0x7','3e1','seven more next week'])assert.equal(proposeTotal(x,target),null,x)
  for(const x of ['Books for $50','Donate 7 books','Pay for 6 toys','10 books and 2 meals','Up to 5 kits','half a box'])assert.equal(goalUnit(x),null,x)
  for(const x of ['zero','12.5','1,000','10 to 15','10. I have 11','ten dollars','256','-1','+2','2/3','08','£1','ten donations'])assert.equal(proposedGoal(x,'books'),null,x)
  for(const unit of units){
    assert.deepEqual(proposedGoal('collect 10 '+unit,unit),{have:0,want:10,unit})
    assert.equal(goalUnit('one of these '+unit),unit)
  }
  assert.equal(talk('I wish we could collect 10 books').draft.target.want,10)
  const changed={...preview,draft:{...preview.draft,target:{...target,have:2}}}
  assert.equal(canShare(changed,'share goal',true),false)
})
test('two helpers arrive under gravity, settle apart and remain still on a quiet shore',()=>{
  for(const portrait of [true,false])for(const seat of [0,1]){
    const final=arrive(42,seat,portrait)
    for(let tick=0;tick<80;tick++){
      const [x,y,z]=arrive(tick,seat,portrait)
      assert.equal(y,hop(tick));assert.ok(Math.hypot(x,z-2.62)>.80)
      assert.deepEqual(arrive(tick,seat,portrait,true),final)
      if(tick>=42)assert.deepEqual([x,y,z],final)
    }
    assert.equal(final[1],0)
    assert.equal(Math.sign(final[0]),seat?1:-1)
  }
  for(const position of [-1,2,3,'0',null])assert.equal(arrive(0,position,true),null)
})

test('a question is never a count or permission to share or save',()=>{
  const t={unit:'books',want:100,have:1}
  for(const x of ['６⁵ books','10² books','2⁵ books','①⓪ books','10₁ books','Ten books?','We need 10 books？'])
    assert.equal(proposedGoal(x,'books'),null,x)
  for(const x of ['Add 6 books?','Add 6 books？！','Add 2³ books','We have ①⓪','5₀'])
    assert.equal(proposeTotal(x,t),null,x)
  for(const q of ['10 books for 30 euros','10 books for 30 rupees','Venmo 20 books',"I haven't collected 10 books","I can't bring ten books","We didn't get books"])
    assert.equal(goalUnit(q),null,q)
  const s=talk('I wish every kid on my block had a book.','Ten. I have one.')
  for(const q of ['Share goal?','Share goal？','Keep private?','Save a copy??','Keep it between us?'])
    assert.equal(hear(s,q).effect,undefined,q)
  assert.equal(talk('I wish we could collect 2² books').draft.target,undefined)
  assert.equal(talk('I wish every kid on my block had a book.','2² books').draft?.target,undefined)
})
test('a bad or changing count gives no proposal',()=>{
  const base={unit:'books',want:10,have:1}
  for(const bad of [{want:Infinity},{want:300},{want:10.2},{want:'9'},{have:11},{have:-5},{have:NaN},{have:3.6}])
    assert.equal(proposeTotal('set to 9',{...base,...bad}),null)
  let accesses=0
  const drift={...base,get have(){return accesses++?5:4}}
  assert.equal(proposeTotal('add 0',drift),null)
  assert.ok(accesses<=1)
})
test('empty and invalid layouts cannot draw extra lights or nonfinite points',()=>{
  for(const n of [-1,2.3,null,NaN,Infinity,'3'])assert.deepEqual(lightPositions(n,false),[])
  for(const x of [[0,0],[0,-1],[NaN,10],[2,10,Infinity]])assert.equal(heart(...x),null)
})

test('a money request or question cannot start counting in any supported spelling',()=>{
  for(const token of ['ｄｏｌｌａｒｓ','ｖｅｎｍｏ','ｐａｙ','paying','paid','buying','crowdfunding','pledged','￥','＄','purchases','ＰＡＹＩＮＧ','Go Fund Me','ｐａｙＰａｌ','pay\u200bment'])
    assert.equal(goalUnit('I wish we could get books by '+token),null,token)
  const ready=talk('I wish every kid on my block had a book.','Ten. I have one.')
  for(const mark of ['?','？','‽','؟','¿','⁇','⁈','⁉','❓','❔','﹖','⸘']){
    assert.equal(goalUnit('Need ten books'+mark),null,mark)
    assert.equal(proposedGoal('10 books'+mark,'books'),null,mark)
    assert.equal(hear(ready,'Share goal'+mark).effect,undefined,mark)
  }
  for(const text of ['Ten library books','Buyers and sellers need books','books for a pennywort garden'])assert.equal(goalUnit(text),'books')
})

test('a fuzzy amount stays a conversation, including letters split by invisible marks',()=>{
  for(const words of ['ma\u200bybe 10 books','ｎｏｔ 10 books','n\u200bever 10 books','we don＇t need 10 books',
    '10 books\ufe16','10–20 books','dоnate 10 books','a_dollar 5 books','10 or 20 books','10 to 20 books',
    'ten through twelve coats','ten or twenty books','③ books','＋5 books','euro\u200bs for books'])
    assert.equal(goalUnit(words),null,words)
  assert.equal(goalUnit('Ten picture books for the library'),'books')
  assert.deepEqual(proposedGoal('Ten. I have one.','books'),{unit:'books',have:1,want:10})
  const ready=talk('I wish every kid on my block had a book.','Ten. I have one.')
  assert.equal(hear(ready,'Share goal\ufe16').effect,undefined)
})

test('the two helper questions find the shore and existing offers from the game',()=>{
  for(const phrase of ['Chimera, who can I help?', 'Chimera, can I lend a hand?', 'How can I help?', 'I’d like to help', 'Who needs a Rattle?', 'Is anyone looking for help?']){
    assert.equal(callsChimera(phrase),true,phrase)
    assert.equal(talk(phrase).effect,'around',phrase)
  }
  for(const phrase of ['Chimera, which wishes am I helping with?', 'What am I helping with?', 'Show me my offers', 'Wishes I’m helping with','Who am I helping?']){
    assert.ok(callsChimera(phrase),phrase)
    assert.equal(talk(phrase).effect,'helping',phrase)
  }
  for(const phrase of ['I cannot help', 'I don’t want to help', 'Who can help me?', 'Other people can help', 'I need help', 'Take the jump', 'We were helping with a book drive']){
    assert.ok(!['helping','around'].includes(talk(phrase).effect),phrase)
  }
})
test('a helper question inside a draft, description, title or goal step is data',()=>{
  const title='Who can I help?'
  const draft=talk('I have an issue','My star blinked','A still sky')
  const rename=hear(hear(draft,'Change title'),title)
  assert.equal(rename.draft.title,title)
  const described=talk('I have a wish',title)
  assert.equal(described.draft.details,title)
  assert.equal(described.effect,undefined)
  const goal=talk('I wish we could collect ten books',title)
  assert.ok(goal.draft.details.endsWith(title))
  assert.equal(goal.effect,undefined)
  assert.equal(hear(draft,'Who am I helping?').effect,undefined)
})

test('the speaker can ask about privacy or step back without posting a new wish',()=>{
  const own={id:3,rev:7,role:'maker',shared:true,phase:'waiting',limit:1,seats:0,team:[]}
  for(const s of ['Chimera, who can see this?', 'Is my wish private?', 'Who can see the steps?'])assert.equal(roomRequest(s),'audience')
  assert.match(audience(own),/shared title/)
  assert.match(audience({...own,paused:true}),/off the shore/)
  assert.match(audience({...own,shared:false}),/Only your local profile/)
  const p=previewExit(own,roomRequest('Make this private again'))
  for(const words of ['no','okay','make private','Make it private？','stop sharing this','Make it private and invite everyone'])assert.equal(acceptExit(own,p,words),null,words)
  assert.equal(acceptExit({...own,rev:8},p,p.yes),null)
  assert.deepEqual(acceptExit(own,p,'Make it private'),{op:'hide'})
  assert.equal(previewExit({...own,role:'visitor'},'hide'),null)
  assert.equal(roomRequest('Release Star 9007199254740993'),null)
  assert.equal(company({...own,role:'other'}).incomplete,true)
  assert.deepEqual(company({...own,role:'waiting'}).exits,[])
  assert.equal(previewExit({...own,paused:true},'hide').op,'hide')
})

test('a sibling asks about this wish and finds the next step without borrowing a place',()=>{
  const own={id:3,rev:7,role:'maker',shared:true,phase:'waiting',paused:false,limit:1,seats:0,team:[],offers:[]}
  for(const text of ['Can my brother help too?', 'Can someone rattle on over?', 'How can we both help?'])
    assert.equal(roomRequest(text),'together')
  assert.equal(handsHere({...own,shared:false}).choice,'preview')
  assert.equal(handsHere(own).choice,'more')
  assert.equal(handsHere({...own,limit:2}).choice,null)
  const visitor={...own,kind:'help',role:'visitor',parts:['Walk through it']}
  assert.equal(handsHere(visitor).choice,'offer')
  assert.equal(handsHere({...visitor,seats:1}).choice,null)
  assert.equal(handsHere({...visitor,parts:[]}).choice,null)
  assert.equal(handsHere({...own,role:'visitor'}).choice,null)
  assert.equal(handsHere({...own,paused:true}).choice,null)
  assert.deepEqual(own.team,[])
  assert.deepEqual(own.offers,[])
})

const lit=(id,title)=>({id,title})
test('say which light by place or by name on this page only',()=>{
  const here=[lit(41,'Books for our block'),lit(72,'The book drive'),lit(8,'My jump stopped working'),lit(92,'Our trees')]
  for(const [phrase,id] of [['first light',41],['the second one',72],['Chimera, show me the second light',72],
    ['Number two',72],['open light 3',8],['fourth',92],['the last one',92],['the book drive',72],
    ['Open Books for our block',41],['the books for our block',41],['Open my jump',8],['Show me “Our trees”',92]]){
    assert.deepEqual(whichLight(phrase,here),{id},phrase)
  }
  assert.deepEqual(whichLight('the first one',here.slice(2)),{id:8})
  assert.deepEqual(whichLight('the last one',here.slice(2)),{id:92})
  assert.deepEqual(whichLight('open Café', [lit(1,'Cafe\u0301')]),{id:1})
})
test('several lights can answer to one name without picking a stranger',()=>{
  const pair=[lit(12,'The book drive'),lit(3,'Book drive at the park')]
  assert.match(whichLight('the book drive',pair).say,/more than one/i)
  assert.match(whichLight('open book drive',[pair[0],lit(4,'Book drive')]).say,/more than one/i)
  assert.match(whichLight('the third light',pair).say,/see|shown/i)
  for(const invalid of [[pair[0],pair[0]],[null],Array(2),[lit(1.5,'Test')],[lit(1,'')],Array(5).fill(pair[1])])
    assert.equal(whichLight('first',invalid)?.id,undefined)
  for(const changed of [[],pair.slice().reverse(),[lit(12,'Replaced'),pair[1]]])
    assert.match(whichLight('the first one',pair,changed).say,/changed/i)
  assert.deepEqual(whichLight('first',pair,[{...pair[0],rev:33},pair[1]]),{id:12})
})
test('choosing a light can only ask for a view, never act on words in its title',()=>{
  const group=[lit(901,'Share wish'),lit(902,'Let them in'),lit(4,'Bookkeeper')]
  for(const phrase of ['Share wish','Let them in','yes','no','go back','do not open the first light',
    'Open 2 then share','I have an issue','I wish the second one worked','the book','open 2.3','second or third','-1','02'])
    assert.equal(whichLight(phrase,group)?.id,undefined,phrase)
  assert.deepEqual(whichLight('Open Share wish',group),{id:901})
  assert.deepEqual(whichLight('Show me Let them in',group),{id:902})
  assert.equal(whichLight('Who needs help?',group),null)
})

test('asking for help leaves the kind open until the next words',()=>{
  for(const phrase of ['I need help','Chimera, can you help me?','I need a hand.','Chimera, could somebody help me?','Can I get help?', 'Who can help me?', 'Chimera, help me please']){
    assert.equal(callsChimera(phrase),true,phrase)
    const ask=talk(phrase)
    assert.equal(ask.mode,'describe',phrase)
    assert.equal(ask.kind,undefined,phrase)
    assert.equal(ask.effect,undefined)
    assert.match(ask.line,/help|trying/i)
    assert.equal(hear(ask,'I have a bug').kind,'bug')
    assert.equal(hear(ask,'I have a wish').kind,'help')
    assert.equal(hear(ask,'Collect ten books for our block').draft.kind,'goal')
    assert.equal(hear(ask,'How do I get back to town?').draft.kind,'help')
    assert.equal(hear(ask,'The screen went black').draft.kind,'bug')
  }
  for(const phrase of ['Chimera, I want to help','Can I help?','Who can I help?'])assert.equal(talk(phrase).effect,'around')
})
test('a report in plain words reaches the shore without steering the game',()=>{
  for(const phrase of ['I found a bug','Chimera, I’m having trouble','I ran into a glitch','I just found a problem','Chimera, can I report something?']){
    assert.equal(callsChimera(phrase),true,phrase)
    assert.equal(talk(phrase).mode,'describe',phrase)
    assert.equal(talk(phrase).kind,'bug',phrase)
  }
  for(const [phrase,move] of [['Chimera! The jump button is gone','jump'],['Chimera, nothing happens when I tap','touch'],['I found a bug. The screen went black',undefined],['Chimera, my screen is blank',undefined],['Chimera, the controls stopped responding','touch'],['I found a bug. My jump has another issue','jump']]){
    const report=talk(phrase)
    assert.equal(callsChimera(phrase),true,phrase);assert.equal(report.draft.kind,'bug',phrase)
    assert.equal(report.move,move,phrase);assert.equal(report.effect,undefined)
  }
  for(const phrase of ['Chimera, I have an idea','I have a suggestion','Can I make a suggestion?']){
    assert.equal(callsChimera(phrase),true,phrase);assert.equal(talk(phrase).kind,'help')
  }
  for(const phrase of ['Can you help me jump?','I need help with the jump button','Chimera, how do I jump?']){
    assert.ok(callsChimera(phrase),phrase);assert.equal(talk(phrase).move,'jump')
  }
  for(const phrase of ['Help my teammate','I found a bugle','I ran into a wall','Can I hit?','I have an idea for a jump','Chimera strike','jump','2 help','Chimera, stop','Chimera, do a flip'])assert.equal(callsChimera(phrase),false,phrase)
})
test('a wish description cannot open a list or turn into somebody else’s question',()=>{
  for(const phrase of ['My wishes','Who can help me?','I have an issue','I want to help','Can I get help?','My offers','Show me my wishes']){
    const described=talk('I have a wish',phrase)
    assert.equal(described.effect,undefined,phrase)
    assert.equal(described.draft?.details,phrase,phrase)
    assert.equal(hear(talk('I have a bug','Something happened','A better result'),phrase).effect,undefined)
  }
})

test('a clear collection target can name its destination without restating the number',()=>{
  for(const phrase of [
    'We want to collect ten books for our block.',
    'I wish we could collect ten books for my block',
    'We need 10 picture books for the library',
    'Our goal is ten books for the school',
    'We plan to gather ten books for our neighborhood',
    'I wish we could start a nonprofit that collects 10 books for our neighbourhood',
  ]){
    const goal=talk('I need help',phrase)
    assert.equal(goal.mode,'step',phrase)
    assert.deepEqual(goal.draft.target,{want:10,have:0,unit:'books'},phrase)
    assert.match(goal.line,/first step/i)
    assert.equal(goal.effect,undefined)
    const review=hear(goal,'Ask the librarian')
    assert.equal(review.draft.target.have,0)
    assert.ok(review.draft.details.startsWith(phrase))
    assert.equal(hear(review,'Drop count').draft.target,undefined)
  }
  assert.deepEqual(proposedGoal('Collect ten books for the school. We have two books.','books'),{want:10,have:2,unit:'books'})
  assert.deepEqual(proposedGoal('We want to bring six meals to the food bank','meals'),{want:6,have:0,unit:'meals'})
  for(const phrase of [
    'I can bring 10 books for our block', 'Will you collect ten books for our block?',
    'We want to collect about ten books for our block', 'Ten books for our block or library',
    'We plan to sell ten books for our school', 'We want to collect ten books for $20',
    'Ten books for 12 families','Ten books for every child', 'Ten books for our block per week',
    'We want to collect ten for the library', 'Collect 10 books and 10 coats for the shelter',
    'A nonprofit already collected ten books for our neighborhood', 'Ten books for our block. I can bring two.',
    'Donate ten books to the school','Our goal is ten books for our block. We have eleven books.'
  ])assert.equal(proposedGoal(phrase,'books'),null,phrase)
})

test('two players need the game, a direct request and a separate decision',()=>{
  for(const input of ['Chimera, can I play with my brother?', 'Chimera, could I play with my sister?', 'Can we play together?', 'Hey Chimera, can I play with a friend?']){
    assert.ok(callsChimera(input),input)
    const small=hear(hello(),input,{games:false})
    assert.equal(small.move,'pair',input)
    assert.equal(small.effect,undefined)
    assert.deepEqual(small.choices,['Make it a wish','Go back'])
    assert.match(small.line,/full game/i)
    const preview=hear(small,'Make it a wish',{games:false})
    assert.equal(preview.mode,'review')
    assert.equal(preview.effect,undefined)
    assert.equal(preview.draft.details,small.draft.details)
    for(const flag of [false,true,1,'yes'])assert.equal(hear(small,'Play together',{games:flag}).effect,undefined)
    const full=hear(hello(),input,{games:true})
    assert.equal(full.effect,undefined)
    assert.ok(full.choices.includes('Play together'))
    assert.equal(hear(full,'Play together?',{games:true}).effect,undefined)
    assert.equal(hear(full,'Play together',{games:false}).effect,undefined)
    assert.equal(hear(full,'Play together',{games:true}).effect,'pair')
    assert.equal(hear(full,'Still stuck',{games:true}).mode,'review')
  }
  for(const line of ['2 play','Fight my brother','play together','Chimera, play a tone','my brother jumped'])assert.equal(callsChimera(line),false,line)
})

test('guest stays a guest on every route, even with a conflicting invitation',()=>{
  for(const solo of [true,false])for(const frame of [true,false])
    for(const invite of [true,false])for(const visitor of [false,true]){
      const url={searchParams:new URLSearchParams('ignored=1')}
      if(invite)url.searchParams.set('visit','1')
      if(visitor)url.searchParams.set('guest','0') // presence alone makes a guest
      const p=route(url,{solo,frame})
      const visit=frame&&invite&&!visitor&&!solo
      const games=!solo&&!visitor&&(!frame||visit)
      assert.equal(p.guest,visitor)
      assert.equal(p.visiting,visit)
      assert.equal(p.games,games)
      const query=visitor?'?guest=1':visit?'?visit=1':''
      assert.equal(p.notes,'./journal.html'+query)
      assert.equal(p.shore,'./'+query)
      assert.equal(p.home,games&&!visit?'../':p.shore)
      const pair=hear(hello(),'Can we play together?',p)
      const ask=hear(pair,'Play together',p)
      assert.equal(ask.effect,games?'pair':undefined)
      if(visitor){
        assert.ok(!pair.offered)
        assert.ok(pair.choices.includes('Make it a wish'))
      }
    }
})

test('a question about how to ask opens the conversation before it becomes a description',()=>{
  for(const phrase of ['Chimera, how do I report a bug?', 'Could you help me report a glitch?',
    'I have a bug to report', 'Can you help me file an issue?', 'I’m having an issue',
    'How can I report a problem?', 'I’ve got a bug', 'Help me report this bug']){
    assert.ok(callsChimera(phrase),phrase)
    for(const s of [hello(),talk('I need help')]){
      const next=hear(s,phrase)
      assert.deepEqual([next.mode,next.kind,next.draft,next.effect],['describe','bug',undefined,undefined],phrase)
    }
  }
  for(const phrase of ['How do I make a wish?', 'Can you help me make a wish?', 'I’d like to make a wish']){
    assert.ok(callsChimera(phrase),phrase)
    assert.equal(talk(phrase).kind,'help',phrase)
  }
  for(const phrase of ['Chimera, my brother and I wanna help','Does anyone need a hand?',
    'Can I rattle over and help?', 'I’d like to lend a hand']){
    assert.ok(callsChimera(phrase),phrase)
    assert.equal(talk(phrase).effect,'around',phrase)
  }
  for(const phrase of ['Can somebody rattle over and help me?', 'Can you give me a hand?']){
    assert.ok(callsChimera(phrase),phrase)
    assert.equal(talk(phrase).mode,'describe',phrase)
    assert.equal(talk(phrase).effect,undefined)
  }
  for(const phrase of ['How do I report a bugle?', 'I have a bugle to report','Can I rattle?',
    'My brother and I wanna play','1 help','How can I make a turn?','The report names a bug'])
    assert.equal(callsChimera(phrase),false,phrase)
})

test('the first wish survives a failed try, including asking another Chimera for help',()=>{
  const pairs=[
    ['I have an issue','Jump is broken','It didn’t work for me'],
    ['I have a wish','I want to play with my brother','It still didn’t work'],
    ['I have a bug','My sound is gone','I still can’t hear it'],
    ['I have a wish','My screen is too dark','It’s still too dark'],
    ['I have a bug','I can’t see my friend','That didn’t fix it'],
    ['I have an issue','The music is gone','Thanks, but that didn’t help'],
    ['I have a bug','The jump button is gone','Nope, same problem'],
    ['I have a wish','A heart please','Can another Chimera help me?'],
    ['I have an issue','The controls are stuck','Can someone rattle over?'],
    ['I have a wish','I wish for green','Make it a wish'],
    ['I have an issue','The jump button is missing','I tried it but I still can’t jump'],
    ['I have a wish','A ring of stars','Share wish']
  ]
  for(const [intro,words,follow] of pairs)for(const online of [true,false]){
    const before=hear(talk(intro),words,{online,games:true})
    assert.equal(before.mode,'tried',words)
    const again=hear(before,follow,{online,games:true})
    assert.equal(again.mode,'review',follow)
    assert.deepEqual(again.draft,before.draft,follow)
    assert.equal(again.draft.details,words)
    assert.equal(again.move,undefined)
    assert.equal(again.effect,undefined)
    assert.equal(hear(again,'Share wish?',{online}).effect,undefined)
    assert.equal(hear(again,'Share wish',{online}).effect,online?'share':undefined)
    assert.equal(hear(again,'Keep private',{online}).effect,online?'keep':'copy')
  }
})

test('a request to retry is different from a request for company',()=>{
  const first=talk('I have an issue','My jump is broken')
  for(const words of ['Try again','Again','Rattle','Can we try again?']){
    const replay=hear(first,words)
    assert.equal(replay.mode,'tried',words)
    assert.equal(replay.move,'jump')
    assert.deepEqual(replay.draft,first.draft)
    assert.equal(replay.effect,undefined)
  }
  assert.equal(hear(first,'It worked').mode,'home')
  assert.equal(hear(first,'Stop').mode,'home')
})
test('a report about flashing or unwanted sound cannot start the example that bothered them',()=>{
  for(const words of ['Every time I jump the screen flashes','The lights flicker when I tap',
    'I hear a loud noise and the screen is strobing','The music is too loud',
    'Please mute the sound','I wish the jump wouldn’t flash','The noise hurts my ears']){
    const r=talk('I have a bug',words)
    assert.equal(r.mode,'expected',words)
    assert.equal(r.move,undefined)
    assert.equal(r.effect,undefined)
    assert.equal(r.draft.details,words)
  }
  assert.equal(talk('I can’t hear anything').move,'tone')
  assert.equal(talk('Chimera, can you stop moving?').move,'calm')
})

test('when a try fails, a plain request for help also keeps its subject',()=>{
  const attempt=talk('Jump is broken')
  for(const follow of ['I need help', 'Help me', 'Can you give me a hand?', 'Can someone help me?']){
    const next=hear(attempt,follow)
    assert.equal(next.mode,'review',follow)
    assert.equal(next.draft.details,'Jump is broken')
    assert.equal(next.effect,undefined)
  }
})
test('a direct complaint does not have to start with the word bug',()=>{
  for(const phrase of ['Chimera, the screen flashes after a jump','Chimera, the lights keep flickering',
    'Chimera, the sound is too loud','Chimera, the music hurts my ears']){
    assert.ok(callsChimera(phrase),phrase)
    const answer=talk(phrase)
    assert.equal(answer.mode,'expected')
    assert.equal(answer.draft.kind,'bug')
    assert.equal(answer.move,undefined)
  }
  assert.equal(callsChimera('jump'),false)
  assert.equal(callsChimera('flash'),false)
})

test('quieting the voice is local and a note or a title cannot do it',()=>{
  for(const mode of ['home','tried','review','room','company'])for(const line of ['mute','stop reading aloud','please stop speaking','turn off your voice'])
    assert.equal(quietRequest(mode,line),true)
  for(const mode of ['describe','expected','step','compose','rename','quantity'])
    assert.equal(quietRequest(mode,'stop reading aloud'),false)
  for(const line of ['unmute','don’t mute','our title is mute','mute and share wish'])
    assert.equal(quietRequest('tried',line),false)
})

test('ambiguous lettering leaves the request conversational. Only the original words can supply a number',()=>{
  for(const word of ['ma\u034fybe','pa\u0301y','m\u0585ney','m\u0254ney','n\u034fot','roug\u200bhly','do\u0301llars','d\u13a4nate']){
    const text=word+' ten books'
    assert.equal(goalUnit(text),null,word)
    assert.equal(proposedGoal(text,'books'),null,word)
  }
  assert.equal(goalUnit('Books for São Paulo 📚'),'books')
  for(const text of ['⑥ books','６ books','si\u034fx books','s\u0301ix books']){
    assert.equal(proposedGoal(text,'books'),null,text)
    assert.equal(proposeTotal(text,{unit:'books',have:1,want:10}),null,text)
  }
  assert.deepEqual(proposedGoal('Six books','books'),{unit:'books',have:0,want:6})
})

test('only the maker with a complete, empty private room can see the sharing preview',()=>{
  const privateRoom={id:4,rev:2,phase:'waiting',paused:false,role:'maker',shared:false,limit:1,seats:0,team:[],offers:[]}
  assert.equal(handsHere(privateRoom).choice,'preview')
  for(const extra of [{role:'visitor'},{role:'waiting'},{role:'helper'},{limit:0},{seats:null},{offers:{length:0}},{team:null}]){
    const reply=handsHere({...privateRoom,...extra})
    assert.equal(reply.choice,null)
    assert.equal(reply.incomplete,true)
    assert.doesNotMatch(reply.line,/share|preview|private/i)
  }
})

test('bringing something offers one part without a promise, a count or a seat',()=>{
  for(const unit of units){
    const way='Bring '+unit
    const wish={id:3,rev:4,role:'visitor',kind:'goal',shared:true,limit:2,seats:1,phase:'waiting',paused:false,
      target:{unit,want:8,have:2},parts:[way,'Check the count','Walk through it']}
    for(let n=1;n<=255;n++)assert.deepEqual(suggestPart(wish,'Chimera, I can bring '+n+' '+unit),{way})
    for(const marker of ['zero','−1','0','256','some','at least two','three or four'])
      assert.equal(suggestPart(wish,'I can bring '+marker+' '+unit),null)
    assert.equal(suggestPart(wish,'I can bring '+unit+'?'),null)
    assert.equal(suggestPart({...wish,seats:2},'I can bring '+unit),null)
    assert.deepEqual([wish.target.have,wish.seats,wish.rev],[2,1,4])
  }
})

test('read the original marks before offering a counter or changing its total',()=>{
  const amount={unit:'books',have:1,want:10}
  for(const tail of ['\u0000','\u0007','\u007f','\u0080','\u0009','\n','\u02b0','\u02bc',
      '💲','💴','💵','💶','💷','💳','💸','💰','🪙','🤑','\u037e','\u2e2e','\ua60f','\u{11143}','\u{1e95f}']){
    assert.equal(goalUnit('Need ten books'+tail),null,JSON.stringify(tail))
    assert.equal(proposedGoal('10 books'+tail,'books'),null,JSON.stringify(tail))
    assert.equal(proposeTotal('add 2 books'+tail,amount),null,JSON.stringify(tail))
  }
  assert.equal(goalUnit('10 books for our café'),'books')
  assert.equal(goalUnit('10 books for my sister’s school'),'books')
  assert.equal(proposedGoal('  10 books. ','books').want,10)
  assert.equal(proposeTotal('Add 2 books!',amount),3)
})
test('a different question mark cannot confirm a wish',()=>{
  const ready=talk('I wish every kid on my block had a book.','Ten. I have one.')
  assert.equal(hear(ready,'Share goal').effect,'share')
  for(const mark of ['\u037e','\u2e2e','\ua60f','\u{11143}','\u{1e95f}']){
    const reply=hear(ready,'Share goal'+mark)
    assert.equal(reply.effect,undefined)
    assert.match(reply.line,/Nothing changed/)
  }
})

test('keep the words while withholding a doubtful number through both conversational steps',()=>{
  const s=talk('I wish every kid on my block had a book.')
  assert.equal(s.unit,'books')
  for(const text of ['Ten\tbooks','Ten books\u037e','Ten books 💰','Ten books\u02bb']){
    const step=hear(s,text)
    assert.equal(step.draft.target,undefined,text)
    assert.equal(step.mode,'review')
    assert.equal(step.effect,undefined)
  }
  assert.equal(hear(s,'Chimera, ten books').draft.target.want,10)
  const wish=talk('I wish we could collect ten\tbooks for our block')
  assert.equal(wish.unit,null)
  assert.equal(wish.draft.target,undefined)
})

test('separators, invisible marks and estimates stay in the conversation even after whitespace folding',()=>{
  const ask=talk('I wish every kid on my block had a book.')
  const amount={unit:'books',have:1,want:15}
  for(const line of ['10 books\u2028','10\u2029books','10\u200b books','10 books\ufeff',
    '10+ books','10 + books','10＋ books','~10 books','≈10 books','±10 books','<10 books','≤10 books','>10 books','≥10 books',
    'ten+ books','ten books +','10 books ~','10 books\u2066']){
    assert.equal(countableText(line),false,line)
    assert.equal(goalUnit(line),null,line)
    assert.equal(proposedGoal(line,'books'),null,line)
    assert.equal(proposeTotal('add '+line,amount),null,line)
    assert.equal(offeredItem(line,'books'),false,line)
    const answer=hear(ask,line)
    assert.equal(answer.mode,'review')
    assert.equal(answer.draft.target,undefined,line)
    assert.equal(answer.effect,undefined)
  }
  assert.equal(hear(ask,'10 books 📚').mode,'review')
  assert.equal(hear(ask,'10 books.').draft.target.want,10)
  assert.equal(goalUnit('10 books for our café 📚'),'books')
})
test('questions in other scripts cannot confirm, offer or count a goal',()=>{
  const state=talk('I wish every kid on my block had a book.','Ten. I have one.')
  for(const q of ['\u1945','\u2cfa','\u2cfb','\ua6f7','\ufe16','\u{1fbc4}','\u{e003f}']){
    assert.equal(isQuestion('Share goal'+q),true,q)
    assert.equal(goalUnit('ten books'+q),null,q)
    assert.equal(hear(state,'Share goal'+q).effect,undefined)
    assert.match(hear(state,'Share goal'+q).line,/Nothing changed/)
  }
  assert.equal(hear(state,'Share goal').effect,'share')
})
