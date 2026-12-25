// Walking around in peace: three memories left in each place, and the lights that mark them.
import {T, clock} from './kit.mjs'
export const MEMORIES = [
  [[10, 1.5, 12, 'My father tied his boat up right here. One night the water went out, and it never came back.'], [-24, 9.6, 4, 'We used to count fish from the deck. Now the kids count ships.'], [5, 12.6, -30, 'Somebody painted WE ARE STILL HERE on that hull. Nobody has painted over it.']],
  [[22, 26, -20, 'From up here the old coast still shows. It looks like an open hand.'], [-30, 36, 8, 'The pilots say these clouds taste like salt. That is our sea in them.'], [6, 13, 34, 'I followed an airship for an hour just to hear the water moving inside.']],
  [[19, 7.6, 9, 'The crystals hum when the well is full. They have been quiet for nine years.'], [-20, 10.1, 8, 'We hid down here the first winter. The walls gave us enough light to read.'], [1, 8.6, -23, 'Put your hand on the stone. It is still wet. That is how I knew.']],
  [[18, 1.6, -12, 'They built this tower in the rain. Then they sold the rain back to us.'], [-14, 13, 6, 'I washed these windows. On the top floor they kept one glass of water, just to look at.'], [4, 20, -16, 'Drought used to practice up here alone, every night. It never once hit the railing.']],
  [[-20, 1.6, -18, 'This is the last of it. I come every morning to make sure.'], [26, 12, 6, 'My daughter asked me what a wave was. I brought her here, and we waited for one.'], [0, 19, -34, 'When it comes back, meet me at the old dock. Bring everybody.']]
]
export const NAMES = ['The dry sea', 'Above the clouds', 'The crystal cave', 'The storm tower', 'The last of the sea']
export const BLURB = ['A camp, a whale of bones, and ships with nowhere to go', 'Islands to land on, and something big swimming by', 'Glowing things, and stones that ring when you touch them', 'Rain, neon, and hot soup on the roof', 'Boats, dolphins, and people waiting for the tide']
// the gate to the next place: x, y, z, and which way it faces
export const GATES = [[-17, 0, 24, 1.4], [-12, 28, 14, .75], [12, 0, 20, -2.03], [-14, 0, -12, .53], [14, 0, 30, -1.78]]
// what people say when you walk up: x, y, z, how close, who, and the words
export const TALK = [
  [[17.5, 0, 22, 5.5, 'Ida', 'Sit down, there is room. We camp here so we will be first when the water comes back.'], [-8, 0, 1, 4.5, 'Wes', 'Walk inside her. She was here long before the boats. We keep her clean so nobody forgets.']],
  [[-8, 18, -34, 8, 'Juno', 'We moved up here when the sea did. The whales got here first.'], [-30, 34.5, 8, 7, 'Pilot Reed', 'Land on any island you like. Nobody up here ever locked a door.']],
  [[-9.7, 0, 18.8, 4.2, 'Ola', 'Shh. Chapter three. The whale is about to speak.'], [0, 0, 3, 5.5, 'A small sign', 'Walk into the tall stones. Each one has its own voice.']],
  [[9, 0, 13.6, 4, 'Marcus', 'Hot soup, free when it rains. So, always.'], [16, 0, -1.2, 3.4, 'A note on the glass', 'These tomatoes drink stolen rain. Do not tell Tideworks.']],
  [[-14, 0, 19, 5, 'Lou', 'Fishing? No. I just come to say hello to it.'], [0, 17.5, -34, 5, 'Bea', 'We came early. We did not want to miss the first wave.']]
]
export const makeLights = scene => {
  const list = [0, 1, 2].map(() => { const g = new T.Group, ball = new T.Mesh(new T.IcosahedronGeometry(.42, 1), new T.MeshBasicMaterial({color: new T.Color(1.2, 4.2, 5)})), beam = new T.Mesh(new T.CylinderGeometry(.5, .5, 70, 18, 1, true).translate(0, 35, 0), new T.ShaderMaterial({uniforms: {clock}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,e;varying float y;void main(){y=position.y/70.;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float clock;varying vec3 n,e;varying float y;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.);gl_FragColor=vec4(vec3(.12,.55,.75)*f*(1.-y)*(1.-y)*(.7+.15*sin(clock*2.)),1.);}'})); beam.renderOrder = 7; g.add(ball, beam); g.visible = false; scene.add(g); return {g, ball, beam} })
  return {show: (place, found) => list.forEach((l, i) => { const m = MEMORIES[place]?.[i]; l.g.visible = !!m && !found.includes(place * 3 + i); if (m) l.g.position.set(m[0], m[1], m[2]) }), hide: () => list.forEach(l => { l.g.visible = false }), quiet: yes => list.forEach(l => { l.beam.visible = !yes }), // on a quest the tall light belongs to the quest
    step: t => list.forEach((l, i) => { l.ball.position.y = Math.sin(t * 1.7 + i) * .22; l.ball.rotation.y = t; l.ball.scale.setScalar(1 + Math.sin(t * 3 + i) * .08) })}
}
