// A copy of a running fight, put back into the very same things.
//
//   const a=copy([fight]);  …the fight goes on…  back(a);      a second copy can lean on the first: copy([fight],{last:a})
//
// Rule: everything in here. A fight is a web: the picture, the minds and the rules all hold on to the same bodies. So nothing
// is ever swapped for a new one. Every thing keeps its place, and only what is written in it is set back.
// Some of a fight lives where nobody outside can see it: a die remembers its last throw inside its own function. weave.mjs
// makes each of those say what it holds, with `keep`. Mass: none. No page, no clock and no dice.
const PAGE=1024                                   // numbers in one page of a long list. A page nobody wrote on is shared between copies
const hidden=new WeakMap()                        // a thing somebody made → how to read and set what its maker still remembers
export function keep(it,read,write){if(it!==null&&(typeof it==='object'||typeof it==='function')){const was=hidden.get(it);if(was)was.push({read,write});else hidden.set(it,[{read,write}])}return it}
export const writers=it=>hidden.get(it)??null // who may set it again: the copy between two windows (one-world/whole.mjs)
export const told=it=>hidden.get(it)?.map(h=>h.read())??null // what the maker of this remembers now: {set, held}

const plain=o=>{const p=Object.getPrototypeOf(o);return p===Object.prototype||p===null}
const same=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return false;return true}
const LIST=1,THING=2,MAP=3,SET=4,ROW=5,LONG=6

// One thing, written down. If the last copy says the same, that very line is used again.
function row(o,was){
  if(o.length<=PAGE){if(was?.kind===ROW&&same(was.v,o))return was;return {kind:ROW,v:o.slice()}}
  const n=Math.ceil(o.length/PAGE),v=new Array(n),old=was?.kind===LONG?was.v:null,words=wide(o);let all=!!old
  for(let p=0;p<n;p++){const from=p*PAGE,to=Math.min(o.length,from+PAGE),q=old?.[p];if(q&&page(o,q,from,to,words)){v[p]=q;continue}v[p]=o.slice(from,to);all=false}
  return all?was:{kind:LONG,v}
}
// Bytes are compared four at a time where the list allows it. The bits are compared, so −0 and 0 are two different things.
const wide=o=>o.byteOffset%4===0?new Uint32Array(o.buffer,o.byteOffset,o.byteLength>>2):null
function page(o,q,from,to,words){
  const size=o.BYTES_PER_ELEMENT;if(words&&(to-from)*size%4===0){const w=new Uint32Array(q.buffer,q.byteOffset,q.byteLength>>2),at=from*size/4;for(let i=0;i<w.length;i++)if(w[i]!==words[at+i])return false;return true}
  for(let i=from;i<to;i++)if(!Object.is(o[i],q[i-from]))return false;return true
}

// Everything that can be reached from these. `skip` is what is not part of it: another town, or a mark that only ever counts up.
export function copy(roots,{skip,last,odd}={}){
  const all=new Map(),todo=[]
  const go=o=>{if(o===null||typeof o!=='object'&&typeof o!=='function'||all.has(o)||skip?.has(o))return;todo.push(o);all.set(o,null)}
  for(const o of roots)go(o)
  while(todo.length){
    const o=todo.pop(),was=last?.all.get(o);let line=null
    const shown=hidden.get(o),told=shown&&shown.map(({read})=>read())
    if(told)for(const t of told){for(const v of t.set)go(v);for(const v of t.held)go(v)}
    if(typeof o==='object'){
      if(Array.isArray(o)){if(!Object.isFrozen(o))line=was?.kind===LIST&&same(was.v,o)?was:{kind:LIST,v:o.slice(),gaps:o.includes(undefined)&&Object.keys(o).length!==o.length};for(let i=0;i<o.length;i++){const v=o[i];if(typeof v==='object'||typeof v==='function')go(v)}}
      else if(ArrayBuffer.isView(o))line=row(o,was?.told?null:was)
      else if(o instanceof Map){line={kind:MAP,v:[...o].flat()};if(was?.kind===MAP&&same(was.v,line.v))line=was;for(const v of line.v)go(v)}
      else if(o instanceof Set){line={kind:SET,v:[...o]};if(was?.kind===SET&&same(was.v,line.v))line=was;for(const v of line.v)go(v)}
      else if(plain(o)){
        const keys=Object.keys(o);let v
        if(shown){const some=keys.filter(k=>'value' in Object.getOwnPropertyDescriptor(o,k));v=some.map(k=>o[k]);if(!Object.isFrozen(o))line={kind:THING,keys:some,v}} // what a maker hands out may work its answer out when asked
        else{v=new Array(keys.length);for(let i=0;i<keys.length;i++)v[i]=o[keys[i]];if(!Object.isFrozen(o))line=was?.kind===THING&&!was.told&&same(was.keys,keys)&&same(was.v,v)?was:{kind:THING,keys:was?.kind===THING&&same(was.keys,keys)?was.keys:keys,v}}
        for(const x of v)if(typeof x==='object'||typeof x==='function')go(x)
      }else odd?.(o)
    }
    if(told)line={...line,told:told.map(t=>t.set)}
    if(line)all.set(o,line) // what cannot change keeps an empty line, so nobody walks through it twice
  }
  return {all}
}

export function back({all}){
  for(const [o,l] of all){
    if(!l)continue
    if(l.told)hidden.get(o).forEach((h,i)=>h.write(l.told[i]))
    if(l.kind===LIST){const v=l.v,n=v.length;if(l.gaps){o.length=0;for(const i of Object.keys(v))o[i]=v[i];o.length=n}else{if(o.length>n)o.length=n;for(let i=0;i<n;i++)o[i]=v[i]}}
    else if(l.kind===ROW)o.set(l.v)
    else if(l.kind===LONG)for(let p=0;p<l.v.length;p++)o.set(l.v[p],p*PAGE)
    else if(l.kind===MAP){o.clear();for(let i=0;i<l.v.length;i+=2)o.set(l.v[i],l.v[i+1])}
    else if(l.kind===SET){o.clear();for(const v of l.v)o.add(v)}
    else if(l.kind===THING){const now=Object.keys(o);if(l.keys.length!==now.length||l.told||!same(l.keys,now)){const mine=new Set(l.keys);for(const k of now)if(!mine.has(k)&&'value' in Object.getOwnPropertyDescriptor(o,k))delete o[k];if(!l.told&&!same(l.keys,Object.keys(o)))for(const k of l.keys)delete o[k]}for(let i=0;i<l.keys.length;i++)o[l.keys[i]]=l.v[i]}
  }
}

// How many bytes a set of copies holds, counting a shared line once. Numbers in a list are eight bytes, a thing's line is its slots.
export function weight(copies){
  const seen=new Set();let n=0
  for(const c of copies){n+=c.all.size*24;for(const l of c.all.values()){if(l===null||seen.has(l))continue;seen.add(l);n+=48;if(l.kind===ROW)n+=l.v.byteLength;else if(l.kind===LONG){n+=l.v.length*8;for(const p of l.v)if(!seen.has(p)){seen.add(p);n+=p.byteLength+64}}else if(l.v)n+=l.v.length*8+(l.keys&&!seen.has(l.keys)?(seen.add(l.keys),l.keys.length*8):0)}}
  return n
}
