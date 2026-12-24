// This table is independent of the implementation. Only the final cell means home.
const truth=[[0,0,0,0],[1,1,2,3]]
export const cases={welcome:(named,evidence)=>truth[named]?.[evidence]??0}
