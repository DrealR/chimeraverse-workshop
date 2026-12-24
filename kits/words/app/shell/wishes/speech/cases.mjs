// Independent answers for visibility, helpers, exits, a named light and a reply.
export const cases={
  post_wish:(facts,reply)=>{
    const preview=facts&1,own=facts&2,current=facts&4,valid=facts&8,local=facts&16
    return Number(facts<32&&!!preview&&!!own&&!!current&&!!valid&&!!local&&reply===1)
  },
  helpers:(count,room)=>room===1?({0:0,1:1,2:2}[count]??0):0,
  step_back:(role,choice)=>[0,1,1,1,2,3][choice]===role?choice:0,
  pick_light:(place,matches)=>matches===1?([0,1,2,3,4][place]??0):0,
  hear_intent:(intent,mode)=>({1:[0,1,2,3,4,5,6],2:[0,0,0,0,0,5,6]})[mode]?.[intent]??0,
  play_pair:(doors,answer)=>Number(doors<4&&!!(doors&1)&&!!(doors&2)&&answer===1),
  game_door:(bits,guest)=>{
    if(guest||bits>7||!(bits&1))return 0
    return bits&2?(bits&4?2:0):1
  },
  help_here:(role,room)=>({1:[0,1,2,2],4:[0,0,3,0,3]})[role]?.[room]??0
}
