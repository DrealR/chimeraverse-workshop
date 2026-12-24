// The trusted checker runs this in a separate read-only process.
// It accepts no helper code or fixture paths from the command line.
import assert from 'node:assert/strict'
import {run as runTests} from 'node:test'
import {readFileSync,writeSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

// Only this disposable child sees the frozen assertion object. The parent's
// test framework and any subsequent run keep their normal Node defaults.
Object.freeze(assert)
const root=dirname(fileURLToPath(import.meta.url))
const {rule,tests}=JSON.parse(readFileSync(join(root,'inventory.json')))
assert.ok(process.permission&&!process.permission.has('fs.write')&&!process.permission.has('child'))
assert.ok(rule.split('/').every(k=>/^[a-z0-9][a-z0-9._-]*$/i.test(k)))
// Consume the request before loading a module. Keep these references local.
const ticket=readFileSync(0,'utf8'),send=writeSync,stringify=JSON.stringify
assert.ok(/^[0-9a-f]{48}$/.test(ticket))
// Encode only primitives. A formatter inherited by an ordinary object or
// array in the code under test must never be consulted for the receipt.
const done=message=>send(3,ticket+'\n'+message)
if(process.argv.length===2){
  const source=createHash('sha256').update(readFileSync(join(root,rule,'src/lib.rt'))).digest('hex')
  const load=name=>import(pathToFileURL(join(root,rule,name)))
  const {sourceId,...laws}=await load('laws.mjs')
  const {cases}=await load('cases.mjs')
  assert.equal(sourceId,source,'Body and generated table differ')
  const names=Object.keys(cases)
  assert.ok(names.length>0)
  assert.deepEqual(Object.keys(laws).sort(),[...names].sort())
  for(const k of names){
    for(let a=0;a<256;a++)for(let b=0;b<256;b++){
      const expected=cases[k](a,b)
      assert.ok(Number.isInteger(expected)&&expected>=0&&expected<=255)
      if(laws[k](a,b)!==expected)throw Error(k+' disagrees at '+a+','+b)
    }
  }
  let list=''
  for(let i=0;i<names.length;i++)list+=(i?',':'')+stringify(names[i])
  done('{"source":'+stringify(source)+',"names":['+list+']}')
}else{
  const id=Number(process.argv[2]),file=tests[id]
  assert.ok(process.argv.length===3&&Number.isSafeInteger(id)&&id>=0&&typeof file==='string')
  const stream=runTests({files:[join(root,file)],isolation:'none',concurrency:1,timeout:90000})
  let passed=0,failed=false,events=0
  for await(const {type,data:d} of stream){
    if(type==='test:fail'){
      failed=true
      const code=d.details?.error?.cause?.code??d.details?.error?.code??'FAILED'
      console.error('not ok '+d.name+' '+code)
    }
    // An empty file can produce a synthetic pass with no source line.
    if(type==='test:pass'){
      if(d.file!==join(root,file)||!Number.isSafeInteger(d.line)||d.line<=0)failed=true
      events++
    }
    if(type!=='test:summary')continue
    const c=d.counts
    if(passed||!d.success||!c||!(c.tests>0)||c.passed!==c.tests||
      [c.failed,c.skipped,c.cancelled,c.todo].some(n=>n!==0))failed=true
    passed=c?.passed
  }
  assert.ok(!failed&&passed>0&&events===passed,'Incomplete tests')
  done('{"file":'+stringify(file)+',"passed":'+stringify(passed)+'}')
}
