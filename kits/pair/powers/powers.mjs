// A power is three words: the way it reaches you, what it is made of, and the shape it takes.
// Two powers never need a rule about each other. How a way lands on a body is written once, and every pair follows from it.
// Numbers marked * come from a measured property. The rest are first guesses, to be moved by play.
const own=(o,k)=>Object.hasOwn(o,k)
// How hard a tremor finds it to enter: density times the speed of sound, in kg per square metre and second.
export const BODIES=Object.freeze({flesh:{hard:1.6e6},fire:{hard:120},water:{hard:1.48e6},ice:{hard:3.5e6},stone:{hard:1.3e7},sand:{hard:4e5},metal:{hard:4.5e7},air:{hard:413},light:{hard:1},lightning:{hard:120},rubber:{hard:1.7e6},wood:{hard:2.4e6}})
const GROUND=BODIES.stone.hard,crosses=z=>4*z*GROUND/(z+GROUND)**2 // * the share of a wave that goes on where two things meet
const table=o=>Object.freeze(o)
export const WAYS=Object.freeze({
  heat:table({flesh:.7,fire:.1,water:.13,ice:1,stone:.35,sand:.4,metal:.6,air:.5,light:.05,lightning:.1,rubber:.8,wood:1}), // * a kilogram of water drinks 2.6 million joules before it is steam. A kilogram of ice gives up at a third of a million
  push:table({flesh:.8,fire:.75,water:.5,ice:.8,stone:.7,sand:.35,metal:.6,air:.2,light:.02,lightning:.3,rubber:.25,wood:.8}),
  soak:table({flesh:.4,fire:1,water:.2,ice:.3,stone:.35,sand:.95,metal:.4,air:.3,light:.1,lightning:.6,rubber:.2,wood:.35}), // water, and what it does to flame and to loose sand
  grit:table({flesh:.7,fire:.9,water:.5,ice:.8,stone:.6,sand:.35,metal:.6,air:.25,light:.9,lightning:.6,rubber:.25,wood:.8}), // loose sand smothers flame, and a cloud of it drinks light
  charge:table({flesh:.9,fire:.3,water:1,ice:.4,stone:.15,sand:.12,metal:.95,air:.2,light:.02,lightning:.1,rubber:.01,wood:.2}),
  wave:table(Object.fromEntries(Object.entries(BODIES).map(([k,b])=>[k,crosses(b.hard)]))),
  pull:table(Object.fromEntries(Object.keys(BODIES).map(k=>[k,k==='light'?.05:.75]))), // * gravity asks nobody what they are made of
  grip:table(Object.fromEntries(Object.keys(BODIES).map(k=>[k,k==='metal'?1:k==='lightning'?.5:0]))), // * a magnet turns a current, and holds iron
  light:table({flesh:.7,fire:.15,water:.25,ice:.2,stone:.7,sand:.75,metal:.15,air:.03,light:.05,lightning:.1,rubber:.8,wood:.8}), // clear things let it by, bright ones send it back
  cut:table({flesh:.9,fire:.1,water:.1,ice:.7,stone:.4,sand:.1,metal:.2,air:.03,light:0,lightning:.05,rubber:.7,wood:.8}),
})
// What a shape asks for besides the blow. `reach` in metres and `share` of the energy that sets out.
export const SHAPES=Object.freeze({burst:{reach:12,share:1},beam:{reach:120,share:.9},wall:{reach:6,share:.7},storm:{reach:60,share:.5},twin:{reach:25,share:.5},fist:{reach:9,share:1},step:{reach:30,share:.2},home:{reach:200,share:.35}})
export function power({way,body,shape}={}){
  if(!own(WAYS,way)||!own(BODIES,body)||!own(SHAPES,shape))throw new RangeError('A power is a way, a body and a shape from the table')
  const w=way!=='push'?way:body==='water'?'soak':body==='sand'?'grit':way // water wets what it pushes, and sand smothers it
  return Object.freeze({name:`${way} of ${body}, as a ${shape}`,way,by:w,body,shape,...SHAPES[shape]})
}
export const lands=(a,b)=>WAYS[a.by][b.body] // the share of a's blow that reaches b
export const edge=(a,b)=>{const back=lands(b,a),on=lands(a,b);return back>0?on/back:on>0?Infinity:1} // above 1, a has the better side
export function strike(a,b,energy){if(!Number.isFinite(energy)||energy<0)throw new RangeError('A blow has some energy');const on=energy*lands(a,b);return {lands:on,spills:energy-on}}
export const all=()=>Object.keys(WAYS).filter(w=>w!=='soak'&&w!=='grit').flatMap(way=>Object.keys(BODIES).flatMap(body=>Object.keys(SHAPES).map(shape=>power({way,body,shape}))))
