// A local integrity and replay check for a trusted, freshly unpacked kit.
// The manifest is a content inventory. Authenticate the archive separately before running code.
import {readFileSync, readdirSync, lstatSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomBytes} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const root=dirname(fileURLToPath(import.meta.url))
const hash=v=>createHash('sha256').update(v).digest('hex')
const work=process.argv.includes('--work'), rust=process.argv.includes('--rattle')
assert.ok(process.argv.slice(2).every(x=>['--work','--rattle'].includes(x)),'Use --work or --rattle')
const read=name=>readFileSync(join(root,name))
const nameOK=k=>typeof k==='string'&&k.split('/').every(s=>/^[a-z0-9][a-z0-9._-]*$/i.test(s))
function walk(dir=''){
  const found=[]
  for(const item of readdirSync(join(root,dir),{withFileTypes:true})){
    const k=dir+item.name
    // Opening a folder in Finder can add this non-executable file.
    if(item.name==='.DS_Store'&&item.isFile()&&lstatSync(join(root,k)).nlink===1)continue
    assert.ok(nameOK(k)&&!item.isSymbolicLink(),'Unexpected path')
    if(item.isDirectory()){
      const sub=walk(k+'/')
      assert.ok(sub.length,'Empty directory')
      found.push(...sub)
    }else{
      assert.ok(item.isFile()&&lstatSync(join(root,k)).nlink===1,'Expected ordinary files')
      found.push(k)
    }
  }
  return found.sort()
}
const files=walk()
assert.ok(files.includes('inventory.json'),'Missing inventory')
const m=JSON.parse(read('inventory.json'))
assert.equal(m.version,1)
assert.ok(nameOK(m.entry)&&nameOK(m.rule)&&Array.isArray(m.tests)&&m.tests.length&&m.tests.every(f=>nameOK(f)&&f.endsWith('.test.mjs')))
assert.ok(!m.entry.endsWith('.test.mjs')&&m.entry.endsWith('.mjs'))
const names=Object.keys(m.files)
assert.deepEqual(files,[...names,'inventory.json'].sort(),'Missing or unexpected file')
for(const required of [m.entry,...m.tests,'check.mjs','replay.mjs','START.md','RESULT.md','laws/rattle/compile.mjs',
  ...['cases.mjs','laws.mjs','src/lib.rt'].map(v=>m.rule+'/'+v)])assert.ok(names.includes(required),'Missing '+required)
for(const k of names){
  if(work&&(k===m.entry||k==='RESULT.md'))continue
  assert.equal(hash(read(k)),m.files[k],'Changed outside the allowed edit: '+k)
}
assert.deepEqual(names.filter(k=>k.endsWith('.test.mjs')).sort(),[...m.tests].sort())
assert.ok(!['check.mjs','replay.mjs','laws/rattle/compile.mjs'].includes(m.entry))
assert.ok(!m.entry.startsWith(m.rule+'/'))
const run=(args)=>{
  const driver=args[0]==='laws/rattle/compile.mjs'
  const env=driver?Object.fromEntries(['PATH','HOME','TMPDIR','TMP','TEMP','RUSTUP_HOME','CARGO_HOME','SystemRoot'].filter(k=>process.env[k]).map(k=>[k,process.env[k]])):{HOME:root}
  // Child output belongs to the author. Only the final receipt on a separate
  // pipe counts. Every restricted run starts with a different request number.
  const ticket=driver?null:randomBytes(24).toString('hex')
  const r=spawnSync(process.execPath,args,{
    cwd:root,encoding:'utf8',timeout:120000,env:{...env,NODE_OPTIONS:'',NODE_PATH:'',NO_COLOR:'1'},
    ...(driver?{}:{stdio:['pipe','pipe','pipe','pipe'],input:ticket})
  })
  if(r.status!==0){
    process.stderr.write((r.stdout||'')+(r.stderr||''))
    throw r.error??Error('Replay failed')
  }
  if(driver)return r.stdout
  const receipt=r.output[3]??''
  assert.ok(receipt.startsWith(ticket+'\n'),'Incomplete child run')
  return receipt.slice(ticket.length+1)
}
const limits=['--permission','--allow-fs-read='+root]
const {source,names:ruleNames}=JSON.parse(run([...limits,'replay.mjs']))
assert.equal(source,hash(read(m.rule+'/src/lib.rt')))
assert.ok(Array.isArray(ruleNames)&&ruleNames.length&&ruleNames.every(k=>/^\w+$/.test(k)))
const declared=[...read(m.rule+'/src/lib.rt').toString().matchAll(/^pub fn (\w+)\(/gm)].map(match=>match[1])
assert.deepEqual(ruleNames,declared,'Receipt must name exactly the original rules in order')

// Each test file gets its own restricted process. In-process test events
// cannot be confused with bytes a test or an edit writes to standard output.
let count=0
for(const [i,file] of m.tests.entries()){
  const result=JSON.parse(run([...limits,'replay.mjs',String(i)]))
  assert.ok(result.file===file&&Number.isSafeInteger(result.passed)&&result.passed>0,'Incomplete tests')
  count+=result.passed
}
if(rust){
  const result=JSON.parse(run(['laws/rattle/compile.mjs','--in',m.rule]))
  assert.equal(result.source,source)
  assert.deepEqual(result.rules,ruleNames)
  assert.equal(result.pairs,ruleNames.length*65536)
}
console.log(JSON.stringify({kit:m.id,keeper:m.keeper,files:files.length,mode:work?'working':'original',tests:count,
  pairs:ruleNames.length*65536,body:rust?'rustc':'shipped tables',proof:'unchecked'}))
