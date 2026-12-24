// Local runner for a reviewed checkout. Each kit has its own file inventory.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readdirSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const root=new URL('./kits/',import.meta.url)
const names=['body','fit','focus','lens','pair','places','welcome','wishes','words']
const flags=process.argv.slice(2)
assert(Number(process.versions.node.split('.')[0])>=24,'Please use Node 24 or newer')
assert(flags.length===0||flags.length===1&&flags[0]==='--rattle','Usage: node verify.mjs [--rattle]')
assert.deepEqual(readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort(),names)
const license=readFileSync(new URL('./LICENSE',import.meta.url))
let total=0,pairs=0
for(const name of names){
  const cwd=fileURLToPath(new URL(name+'/',root))
  const copy=readFileSync(new URL(name+'/LICENSE',root))
  assert(license.equals(copy),'License mismatch in '+name)
  const check=spawnSync(process.execPath,['check.mjs',...flags],{cwd,encoding:'utf8',timeout:180000})
  if(check.error)throw check.error
  if(check.status!==0){
    process.stderr.write(check.stderr)
    throw Error('Failed in '+name)
  }
  const result=JSON.parse(check.stdout)
  assert(result.kit===name&&result.mode==='original'&&result.tests>0&&result.pairs>0)
  assert.equal(result.body,flags.length?'rustc':'shipped tables')
  total+=result.tests
  pairs+=result.pairs
  console.log(name.padEnd(9),result.tests,'tests,',result.pairs,'input pairs')
}
console.log(names.length,'kits,',total,'tests,',pairs,flags.length?'input pairs with rule bodies':'input pairs with saved tables')
