// Four observed facts. A stopped or incomplete view stays wide. The last stage returns home.
export const cases={revisit:(facts,step)=>{
  if(facts!==15)return 0
  return [0,1,2,3,4,5][step]??0
}}
