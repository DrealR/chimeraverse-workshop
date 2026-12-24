// Edges into the shared space and out of it. Only the maker may let a helper in
// or confirm the result. The host checks whose hand is up, at this revision.
export const cases={
  join_wish:(facts,seats)=>{
    const maker=(facts&1)!==0,current=(facts&2)!==0,hand=(facts&4)!==0,
      visible=(facts&8)!==0,distinct=(facts&16)!==0,open=(facts&32)!==0
    const free=new Map([[0,1],[1,2]])
    return facts<64&&maker&&current&&hand&&visible&&distinct&&open?(free.get(seats)??0):0
  },
  fulfilled:(phase,role)=>Number(['waiting','offered','reached','missed','verified'][phase]==='reached'&&role===1),
  goal_count:(have,want)=>!want||want-have<0?0:1+Number(want-have===0),
  take_offers:(free,pending)=>Number([1,2].includes(free)&&pending<=31)
}
