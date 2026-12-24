// Give each step a whole minimum. Never light one on a promise.
export const cases={
  crossed(have,want){
    if(!want||have>want)return 0
    const n=Math.min(want,20)
    let result=0
    for(let i=1;i<=n;i++)if(have>=Math.ceil(i*want/n))result++
    return result
  },
  mended(kind,phase){return Number([0,1].includes(kind)&&phase===3)},
  pointed(x,y){return Number(Math.max(x,y)<255)}
}
