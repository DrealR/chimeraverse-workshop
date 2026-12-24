import test from 'node:test'
import assert from 'node:assert/strict'
import {greet} from './greeting.mjs'
import {welcome} from './rattle/laws.mjs'

test('four visible answers and eight input combinations',()=>{
  const expected=[0,0,0,0,1,1,2,3]
  for(const [n,v] of expected.entries())assert.equal(greet(!!(n&4),!!(n&2),!!(n&1)),v)
})
test('only three literal yes values allow entry',()=>{
  for(const value of [undefined,null,0,1,-1,'yes','true',[],{},false]){
    assert.equal(greet(value,true,true),0)
    assert.equal(greet(true,value,true),1)
    assert.equal(greet(true,true,value),2)
  }
  for(const bad of [-1,NaN,3.25,256])assert.throws(()=>welcome(1,bad),RangeError)
})
