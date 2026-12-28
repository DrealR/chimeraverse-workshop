// The planets on the map, and where each one sits on any screen. Nothing is drawn here.
// To add a planet: add a line, add a spot for it in each of the three SPOTS lists, and give it a look in space.mjs.
export const PLANETS = [
  {id: 'threadwell', name: 'Threadwell', line: 'Bring the sea home', color: '#e08a55', size: .84},
  {id: 'undertow', name: 'Undertow', line: 'Take back the stolen sea', color: '#1d8f98', size: .98},
  {id: 'allnight', name: 'Allnight', line: 'Light up a dark city', color: '#2a2f63', size: .94},
  {id: 'dustkin', name: 'Dustkin', line: 'Race with the fox cousins', color: '#e3a45c', size: .93, gap: .1},
]
// across and down, as parts of the screen, for the middle of each planet
const SPOTS = {
  wide: [[.19, .43], [.42, .62], [.63, .34], [.845, .55]],
  low: [[.155, .45], [.39, .45], [.625, .45], [.855, .45]],
  tall: [[.29, .2], [.71, .37], [.29, .565], [.71, .75]],
}
export const shapeOf = (w, h) => w < h ? 'tall' : h < 500 ? 'low' : 'wide'
export const layout = (w, h) => {
  const s = shapeOf(w, h), r = s === 'tall' ? Math.min(w * .172, h * .088) : s === 'low' ? Math.min(h * .19, w * .09) : Math.min(h * .175, w * .1)
  return PLANETS.map((p, i) => ({id: p.id, x: SPOTS[s][i][0] * w, y: SPOTS[s][i][1] * h, r: r * p.size, gap: (p.gap || 0) * r}))
}
// the door to a planet is always the folder next door
export const door = id => `../${id}/`
// moving the light with keys or a controller: the closest planet in that direction
export const toward = (spots, from, dx, dy) => { let best = from, low = Infinity; spots.forEach((s, i) => { if (i === from) return; const x = s.x - spots[from].x, y = s.y - spots[from].y, along = x * dx + y * dy, side = Math.abs(x * dy - y * dx); if (along > 8 && along + side * 1.6 < low) { low = along + side * 1.6; best = i } }); return best }
