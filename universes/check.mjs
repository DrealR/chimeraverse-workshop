// node universes/check.mjs   Looks at every universe before a pull request.
import {readdirSync,readFileSync,statSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./',import.meta.url)),wrong=[],called=new Map
const folders=readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name)
for(const f of folders){
  const say=m=>wrong.push(`${f}: ${m}`),dir=join(root,f)
  if(!/^[a-z0-9-]+$/.test(f))say('use small letters, numbers and dashes in the folder name')
  if(!existsSync(join(dir,'index.html')))say('needs an index.html')
  let p;try{p=JSON.parse(readFileSync(join(dir,'place.json'),'utf8'))}catch{say('needs a place.json that opens');continue}
  if(f!=='start'&&p.name==='First Slime')say('still has the starter name')
  for(const k of ['name','maker'])if(typeof p[k]!=='string'||!p[k].trim())say(`place.json needs a ${k}`)
  if(!/^#[0-9a-f]{6}$/i.test(p.color??''))say('color looks like #59d9c2')
  if(!Array.isArray(p.nicknames)||!Array.isArray(p.near)){say('nicknames and near are lists');continue}
  for(const n of p.near)if(!folders.includes(n))say(`near names "${n}", which is not here`)
  for(const n of new Set([p.name,...p.nicknames].map(x=>String(x).toLowerCase().trim()))){if(called.has(n))say(`"${n}" is already ${called.get(n)}`);else called.set(n,f)}
  for(const e of readdirSync(dir,{recursive:true})){const s=statSync(join(dir,e));if(s.isFile()&&s.size>5e6)say(`${e} is over 5 MB`);if(/(^|\/)\.env|\.pem$|\.key$/.test(e))say(`${e} looks like a secret`)}
}
console.log(wrong.length?wrong.join('\n'):`${folders.length} universe${folders.length>1?'s':''} ready: ${folders.join(', ')}`)
process.exitCode=wrong.length?1:0
