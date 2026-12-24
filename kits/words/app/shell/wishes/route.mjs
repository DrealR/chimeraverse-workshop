// Skiff keeps a rehearsal tab on its own shore. Invitations carry no identity.
// Only ordinary game windows and their invited shore can return to the game.
import {game_door} from './speech/laws.mjs'
export function route(url,{solo,frame}){
  const params=url.searchParams,guest=params.has('guest')
  const bits=Number(solo===false)+2*Number(frame===true)+4*Number(params.has('visit'))
  const door=game_door(bits,Number(guest)),visiting=door===2
  const query=guest?'?guest=1':visiting?'?visit=1':''
  const shore='./'+query,notes='./journal.html'+query
  return Object.freeze({guest,visiting,games:door!==0,shore,notes,home:door===1?'../':shore})
}
