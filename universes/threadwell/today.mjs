// Two reasons to come back. Today's mission is new every day and is the same for everybody. The rooftop run is a lap of the town in the air.
export const dayOf = (d = new Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)
const maker = n => { let r = (n * 7919 + 13) % 2147483647; for (let k = 0; k < 4; k++) r = r * 16807 % 2147483647; return () => (r = r * 16807 % 2147483647) / 2147483647 }
const PLACES = [0, 2, 1, 3]
const TWIST = { // what makes this one different, and the one line ICUFox says about it
  giants: ['The big walkers', 'Big walkers today, more than one! They stop to drink. That is when you get them.', [0, 2]],
  swarm: ['The swarm', 'So many of them! Get them all in one place, then let them have it.', [0, 1, 2, 3]],
  friends: ['Side by side', 'Drought wants to come along today. Go and show them what two of you can do.', [0, 1, 2, 3]],
  storm: ['Cannon day', 'Lots of cannons out there. Strike the shots and they go right back.', [0, 1, 3]]}
export const planFor = day => { const rnd = maker(day), place = PLACES[(day % 4 + 4) % 4], kinds = Object.keys(TWIST).filter(k => TWIST[k][2].includes(place)), twist = kinds[Math.floor(((day % 60) + 60) / 4) % kinds.length], T = TWIST[twist], n = (k, w) => Array(k).fill(w)
  const waves = {giants: [[...n(3, 'leech')], ['giant', ...n(2, 'leech')], ['giant', 'giant'], ['giant', 'giant', ...n(2, 'gunner')]], swarm: [n(4, 'leech'), n(6, 'leech'), [...n(5, 'leech'), ...n(2, 'gunner')], n(8, 'leech')], friends: [['leech', 'leech', 'gunner'], ['gunner', 'gunner', 'leech', 'leech'], [...n(3, 'gunner'), ...n(3, 'leech')], [...(place === 0 || place === 2 ? ['giant', 'giant'] : n(3, 'gunner')), ...n(3, 'leech')]], storm: [n(3, 'gunner'), [...n(3, 'gunner'), 'leech'], n(4, 'gunner'), [...n(5, 'gunner'), 'leech', 'leech']]}[twist].map(w => rnd() < .5 ? w : [...w, 'leech'])
  return {day, place, twist, name: T[0], goal: 'Clear every wave', brief: T[1], waves, ally: twist === 'friends' ? 1 : 0, daily: 1} }

// ---------- the rooftop run: two laps of fourteen rings over the town ----------
export const RINGS = [[0, 4, 36], [-5, 6.5, 27], [5, 8.5, 19], [-4, 10, 11], [4.8, 11, 0], [6, 9, -10], [-5, 7, -19], [0, 5, -29], [7, 7.5, -21], [-3, 9.5, -12], [7, 10.5, 2], [-6, 8.5, 14], [5, 6, 25], [0, 4, 38]].flatMap((p, i, l) => i === l.length - 1 ? l.concat(l) : []).map(([x, y, z]) => ({x, y, z}))
export const newRun = () => ({k: 0, t: 0, on: false, over: false, ev: []})
export const runStep = (r, p, dt) => { if (r.over) return; if (r.on) r.t += dt; const o = RINGS[r.k]; if (Math.hypot(p.x - o.x, p.y + 1.2 - o.y, p.z - o.z) < 3.3) { r.on = true; r.k++; r.ev.push({k: 'ring', p: o, n: r.k}); if (r.k === RINGS.length) { r.over = true; r.ev.push({k: 'done', t: r.t}) } } }
export const runSteer = (r, h) => { const o = RINGS[Math.min(r.k, RINGS.length - 1)], x = o.x - h.p.x, z = o.z - h.p.z, d = Math.hypot(x, z) || 1, y = o.y - 1.2 - h.p.y; return {x: x / d * Math.min(1, d / 3), z: z / d * Math.min(1, d / 3), run: true, up: y > .2, jump: y > .8 && h.ground} }
