import test from 'node:test'
import assert from 'node:assert/strict'
import {design,plateOK} from './dimensions.mjs'
import {fit} from './fit/laws.mjs'
test('a nominal fan never stands in for measured hardware',()=>{
  assert.equal(design().sample,true)
  for (const x of [{},{width:40,height:40,thickness:10},{width:40,height:40,thickness:10,pitch:35},
    {width:40,height:35,thickness:10,pitch:32},{width:40,height:40,thickness:5.99,pitch:32},
    {width:42.001,height:42.001,thickness:12,pitch:34},{width:40,height:40,thickness:Infinity,pitch:32}]) assert.throws(()=>design(x))
})
test('screw shoulders centre a measured frame, including fractional depth',()=>{
  for (let t=6;t<=18;t+=0.125) {
    const d=design({width:39.8,height:39.8,thickness:t,pitch:32})
    assert.equal(d.sample,false)
    assert.ok(Math.abs(d.boss - (t/2+3))<1e-7)
  }
  assert.equal(fit(40,19),0)
  assert.deepEqual(design().files.cage,['Cage.stl','Cage-02.stl'])
})
test('two nominal 120 mm cages fit with 6 mm between, a 7 mm gap fails',()=>{
  assert.ok(plateOK([246,246]))
  for (const v of [0, -1, 246.01, 247, 256, NaN, Infinity]) assert.equal(plateOK([120,v]),false)
})
