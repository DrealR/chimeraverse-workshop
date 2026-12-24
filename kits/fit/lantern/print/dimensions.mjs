// Mei's first lantern. The frame is reusable. The insert depends on four real measurements.
import {fit, bed} from './fit/laws.mjs'
import {cloneName} from '../../shared/names.mjs'
import assert from 'node:assert/strict'

export function design(input) {
  const sample = input === undefined
  const {width:w, height:h, thickness:t, pitch:p} = input ?? {width:40,height:40,thickness:10,pitch:32}
  assert.ok([w,h,t,p].every(Number.isFinite), 'Need finite mm measurements for width, height, thickness and hole pitch.')
  assert.ok(w === h && w >= 30 && w <= 42 && t >= 6 && t <= 18, 'Only a square 30–42 mm frame, 6–18 mm thick, fits this carrier.')
  assert.ok(w-p >= 6 && w-p <= 9, 'Corner lands must sit 3 to 4.5 mm from each edge. Redesign for this frame.')
  const boss = fit(Math.ceil(w), Math.ceil(t))/10 - (Math.ceil(t)-t)/2
  assert.ok(Math.abs(2*(boss-3)-t) < 1e-7 && boss>0, 'Miscentred fan')
  const copies=(name,n)=>{
    const list=[name]
    while (list.length<n) list.push(cloneName(name,list))
    return list
  }
  return {
    sample, units:'mm', width:w, height:h, thickness:t, pitch:p, boss,
    label:sample?'EXAMPLE 40 x 40 x 10 / 32. No physical fit verified.':'Based on supplied dimensions. Physical fit unverified.',
    files:{cage:copies('Cage.stl',2),clip:copies('Clip.stl',4),guard:copies('Guard.stl',2),carrier:['Carrier.stl'],bridge:['Lamp bridge.stl'],sleeve:copies('Sleeve.stl',4),drum:['Static drum.stl']},
    plate:256, margin:5, lamp:[0,0,0], fanTop:-16, drum:{faces:8,radius:13,width:9,height:18,pitchRadians:.85}
  }
}

export function plateOK(bounds) {
  const [x,y]=bounds.map(Math.ceil)
  return [x,y].every(i=>Number.isInteger(i)&&i>0&&i<256) && bed(x,y)===1
}

