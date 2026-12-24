import test from 'node:test'
import assert from 'node:assert/strict'
import {split,join,total} from './slime.mjs'
const slime=amount=>({x:3,y:4,vx:0,vy:0,amount,age:9})
test('splitting and joining never gains or loses any slime',()=>{
  for(let n=1;n<=500;n++){const parts=split(slime(n));assert.equal(total(parts),n);assert.ok(parts.every(p=>p.amount>0));if(parts[1])assert.equal(join(...parts).amount,n)}
})
test('the smallest slime stays whole',()=>assert.equal(split(slime(1)).length,1))
