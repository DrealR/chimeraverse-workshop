// A still, one line per body. Positions are signed hundredths of a millimetre.
// The three colours are ordinary bytes. Time is an integer simulation tick at 60 Hz.
// This is a passive reader. It has no device commands, lamps, ports or network access.
import { LIMIT } from './body.mjs'
import { nearest } from '../../mirror-drum/flock.mjs'
export const DIAMETER=120
const scale=DIAMETER*100
const pattern=/^(\d{4}) ([+-]\d{7}) ([+-]\d{7}) ([+-]\d{7}) #([a-f0-9]{6}) (\d{10})\n$/
const size='0001 +0000000 +0000000 +0000000 #000000 0000000000\n'.length
function check(ok){if(!ok)throw RangeError('Invalid lantern plan')}
const pad=(n,d)=>{check(Number.isSafeInteger(n)&&n>=0&&n<10**d);return String(n).padStart(d,'0')}
function encode(row){
  check(row.at?.length===3&&row.colour?.length===3)
  const rgb=row.colour.map(n=>{check(Number.isInteger(n)&&n>=0&&n<256);return n.toString(16).padStart(2,'0')})
  const at=row.at.map(v=>{check(Number.isFinite(v));const q=Math.round(v*scale);return (q<0?'-':'+')+pad(Math.abs(q),7)})
  return [pad(row.id,4),...at,'#'+rgb.join(''),pad(row.tick,10)].join(' ')+'\n'
}
const count=t=>{
  check(typeof t==='string'&&t.length>0&&t.length%size===0&&t.length<=LIMIT*size)
  return t.length/size
}
// A receiver reads only its own fixed-width record. The sender validates the complete file.
export function readOwn(text,id) {
  check(Number.isInteger(id)&&id>=1&&id<=count(text))
  const record=text.slice((id-1)*size,id*size)
  const m=pattern.exec(record)
  check(m&&Number(m[1])===id)
  const row={id,at:m.slice(2,5).map(v=>Number(v)/scale),colour:m[5].match(/../g).map(t=>parseInt(t,16)),tick:Number(m[6])}
  check(encode(row)===record)
  return row
}
export function readPlan(text) {
  const rows=Array.from({length:count(text)},(_,i)=>readOwn(text,i+1))
  check(rows.every(row=>row.tick===rows[0].tick))
  check(nearest(rows.map(row=>row.at))>1)
  return rows
}
export function writePlan(rows) {
  check(Array.isArray(rows)&&rows.length>0&&rows.length<=LIMIT&&rows.every((row,i)=>row.id===i+1))
  const text=rows.map(encode).join('')
  check(readPlan(text).length===rows.length)
  return text
}
