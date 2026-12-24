// A live pair has two disjoint sides of one split, two labels and compatible contents.
// Each person gives an independent yes. No other byte combination may reunite.
export const cases={reunite:(facts,voices)=>{
  const flags=Array.from({length:8},(_,i)=>Boolean(facts & (1<<i)))
  const [split,opposite,names,compatible,sameHome,sound,...unsupported]=flags
  return Number(split&&opposite&&names&&compatible&&sameHome&&sound&&!unsupported.some(Boolean)&&voices===3)
}}
