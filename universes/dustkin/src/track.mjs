// The courses: where the road goes, and how high the sand is. Nothing is drawn here.
// The road always heads toward +z and bends left and right. `d` is how far you are from its middle (plus = left on the screen).
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const dots = new Float32Array(128 * 128).map(() => rnd())
export const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = i & 127, b = (i + 1) & 127, c = (j & 127) * 128, e = ((j + 1) & 127) * 128; return (dots[a + c] * (1 - u) + dots[b + c] * u) * (1 - v) + (dots[a + e] * (1 - u) + dots[b + e] * u) * v }

export const START = 0, Z0 = -420
export let COURSE, FINISH, Z1
// the great jump, the storm, and the split road in the canyon
export let LIP, FAR, STORM, SHELF, CANYON
const table = rows => z => { if (z <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (z < rows[i][0]) return mix(rows[i - 1][1], rows[i][1], smooth(rows[i - 1][0], rows[i][0], z)); return rows.at(-1)[1] }
const STEP = 2; let turn, base, CRESTS, n = 0, RX, RA
const pick = f => z => { const t = clamp((z - Z0) / STEP, 0, n - 1.001), i = t | 0; const L = f(); return L[i] + (L[i + 1] - L[i]) * (t - i) }
export const roadX = pick(() => RX), roadA = pick(() => RA), across = (x, z) => (x - roadX(z)) * Math.cos(roadA(z)), at = (d, z) => roadX(z) + d / Math.cos(roadA(z))
export const canyon = z => smooth(CANYON[0], CANYON[0] + 110, z) * (1 - smooth(CANYON[1] - 90, CANYON[1], z)), stormAt = z => smooth(STORM[0], STORM[0] + 90, z) * (1 - smooth(STORM[1] - 50, STORM[1] + 10, z))
const inShelf = z => z > SHELF[0] - 70 && z < SHELF[1] + 60
// the ice: a flat frozen lake, and a chute with round walls you can drive up. bend: how hard the road turns there, plus = left
const span = (r, z, k) => r ? smooth(r[0], r[0] + k, z) * (1 - smooth(r[1] - k, r[1], z)) : 0
export const pipeAt = z => span(COURSE.pipe, z, 60), lakeAt = z => span(COURSE.lake, z, 50), bend = z => roadA(z + 20) - roadA(z - 20)
export const half = z => COURSE.wide + 9 * smooth(SHELF[0] - 140, SHELF[0] - 60, z) * (1 - smooth(SHELF[1] + 10, SHELF[1] + 60, z)) - 3 * canyon(z) + 5 * smooth(LIP - 160, LIP - 80, z) * (1 - smooth(FAR + 50, FAR + 130, z)) // half the width of the road
// the city: water beside the bridge, a beach on the left at the start, and streets that cross every BLOCK
export const BLOCK = 150, CROSS = 11, bayAt = z => COURSE.city ? smooth(LIP - 335, LIP - 285, z) * (1 - smooth(FAR + 150, FAR + 200, z)) : 0, beachAt = z => COURSE.city ? 1 - smooth(COURSE.beach - 60, COURSE.beach + 10, z) : 0
export const crossing = z => { const k = Math.round(z / BLOCK) * BLOCK; return Math.abs(z - k) < CROSS && k > 60 && bayAt(k) < .01 && k < FINISH - 60 ? k : null }
// the old train line: it comes in from the right, runs over the road, and leaves to the left
export const railD = z => -190 * (1 - smooth(COURSE.rail[0], COURSE.rail[0] + 190, z)) + 210 * smooth(COURSE.rail[1] - 170, COURSE.rail[1] + 60, z)
// what only depends on z is worked out once for a whole row of ground
let rz = NaN, rx = 0, rc = 0, rw = 0, rk = 0, ry = 0
export const land = (x, z) => {
  if (z !== rz) { rz = z; rx = roadX(z); rc = Math.cos(roadA(z)); rw = half(z); rk = canyon(z); ry = base(z) }
  const d = (x - rx) * rc, e = Math.abs(d), w = rw, can = rk; let y = ry
  if (z > COURSE.hills[0] && z < COURSE.hills[1]) for (const [c, h, up, down, slant] of CRESTS) { const t = z - c - d * slant - 3 * Math.sin(d * .06 + c); if (t > -up && t < down) { const k = t < 0 ? ((t + up) / up) ** 1.7 : 1 - smooth(0, down, t); y += h * k * (1 - smooth(60, 150, e)) } }
  if (COURSE.rolls) for (const [a, b, long, h] of COURSE.rolls) if (z > a && z < b) y += h * (1 - Math.cos((z - a) / long * 6.2832)) / 2 * (1 - smooth(70, 170, e))
  if (COURSE.peaks) for (const [a, b, c, f, h] of COURSE.peaks) y -= h * smooth(w + 5, w + 150, e) * smooth(a, b, z) * (1 - smooth(c, f, z)) // the road runs over the very top
  if (z > LIP - 115 && z <= LIP + 1) y += 16 * clamp((z - LIP + 115) / 115) ** 1.9 * (1 - smooth(w + 2, w + 26, e)) // the ramp
  if (COURSE.city) { // flat streets, no wild hills
    const wet = bayAt(z), sand = d > 0 ? beachAt(z) : 0
    if (sand) y = mix(y, -9, sand * smooth(w + 16, w + 125, e))
    if (wet && e > w + 1.4) y = mix(y, -14, wet * smooth(w + 1.4, w + 2.6, e))
    if (z > LIP + 1.5 && z < FAR) y = Math.min(y, mix(y, -14, smooth(LIP + 1.5, LIP + 4, z) * (1 - smooth(FAR - 3, FAR, z))))
    return y
  }
  if (e > w) {
    const f = ns(x * .011 + 3, z * .011), q = 1 - Math.abs(2 * f - 1), wild = smooth(w, w + 95, e), calm = 1 - .75 * smooth(120, -60, z) - .55 * smooth(FINISH - 250, FINISH - 50, z) - .43 * COURSE.shore * smooth(FINISH + 130, FINISH + 230, z), shore = 1 - COURSE.shore * smooth(FINISH + 130, FINISH + 230, z)
    y += wild * calm * (q * q * 34 + ns(x * .031, z * .031) * 9) * (1 - .5 * stormAt(z)) * (1 - can) + smooth(w, w + 40, e) * 3.5 * shore
    if (can > 0) { const v = smooth(0, 15, e - w + (ns(x * .06, z * .06) - .7) * 9), s = v * 4, step = (Math.floor(s) + smooth(.25, .75, s % 1)) / 4; y += can * mix(v, step, .6) * (50 + 34 * ns(x * .008 + 9, z * .008)) + can * wild * 12 * f }
  }
  if (inShelf(z)) y += 13 * smooth(2, 3.6, d) * clamp((z - SHELF[0] + 70) / 70) * (1 - smooth(SHELF[1], SHELF[1] + 4, z)) // the high road
  if (COURSE.pipe) { const p = pipeAt(z), k = lakeAt(z) * (1 - smooth(170, 330, e)); if (p) y += p * 9.5 * Math.min(1.2, e / w) ** 2; if (k) y = mix(y, base(z), k) }
  const o = smooth(30, 120, e), a = LIP + 2 + o * (ns(x * .009, 4) * 130 - 90), b = FAR + o * (ns(x * .009, 9) * 130 - 40), gap = z > a && z < b + 1 ? smooth(a, a + 16, z) * (1 - smooth(b - 16, b, z)) : 0
  if (gap) y = mix(y, -165 + 14 * ns(x * .02, z * .02), gap)
  const f = COURSE.ford; if (f) { const k = smooth(f[0], f[0] + 60, z) * (1 - smooth(f[1] - 60, f[1], z)) * (1 - smooth(120, 230, e)); if (k) y = mix(y, f[2] - .5 - smooth(w, w + 16, e) * 6, k) } // the river crossing: shallow on the road, deep beside it
  return y
}
export const overGap = z => z > LIP - 1 && z < FAR + 4
// how far left and right you can go. On the low road the high one is a wall.
export const bounds = (z, y, out) => { const w = half(z), c = canyon(z) > .3; const p = pipeAt(z) > .3 || bayAt(z) > .2; out.hi = c || bayAt(z) > .2 ? w - 1.2 : p ? w + 1.2 : w + COURSE.verge; out.lo = -out.hi; out.wall = c || p; if (z > SHELF[0] - 30 && z < SHELF[1] && y < land(at(8, z), z) - 4) out.hi = .4; if (COURSE.city && bayAt(z) <= .2) { out.hi = w - .2; out.lo = -out.hi; out.wall = true } return out }

// ---------- the places ----------
// rocks: [z, d, size]. The ones with a 4th number come down the wall as you get near. drops of water fill your charge.
// posts: what Crafty can catch with his line, on the inside of the big bends. side: plus = left
// hills across the road: [where, how high, how long the climb is, how long the drop is, slant]
const row = (z, d, k = 5, gap = 13, bend = 0) => Array.from({length: k}, (_, i) => [z + i * gap, d + bend * i])
export const COURSES = {
  desert: {id: 'desert', champ: 'Mirage', sprint: [69, 71.5], finish: 4900, end: 5700, lip: 3640, far: 3950, storm: [2880, 3470], shelf: [2290, 2640], canyon: [1880, 2780], wide: 17, verge: 30, shore: 1, hills: [360, 4610], wreck: 520, giant: 1130, takes: 2965, close: [1500, 2900], trees: [],
    turn: [[260, 0], [470, 20], [700, -24], [960, 30], [1230, -28], [1460, 0], [1640, 10], [1880, 0], [2060, 40], [2230, -42], [2400, 14], [2540, -14], [2700, 36], [2850, 0], [3010, 26], [3190, -28], [3350, 14], [3470, 0], [4010, 0], [4170, -34], [4370, 34], [4560, -22], [4720, 0]],
    base: [[0, 0], [1500, 6], [1900, 0], [2780, -4], [3500, 12], [3640, 12], [3950, -8], [4900, -16], [5060, -16], [5130, -21]],
    crests: [[440, 5, 70, 46, .2], [600, 7, 80, 50, -.25], [770, 7.5, 80, 50, .3], [945, 9, 85, 56, -.2], [1110, 7, 75, 48, .25], [1310, 10.5, 95, 64, -.15], [1470, 6, 70, 50, .2], [3080, 5, 70, 60, .2], [3260, 6, 75, 60, -.2], [4120, 6, 70, 55, .2], [4330, 7, 80, 55, -.2], [4540, 7.5, 80, 60, .2]],
    rocks: [[520, -9, 2.4], [560, 12, 3], [690, 3, 2.2], [850, -12, 3.2], [880, 9, 2.2], [1040, -3, 2.6], [1190, 12, 3.4], [1215, -10, 2.4], [1420, 5, 2.6], [1960, -5, 2.2], [2110, 7, 2.6, 1], [2130, -6, 2.2, 1], [2350, -17, 2.8, 1], [2430, -6, 2.4, 1], [2510, -18, 3, 1], [2585, -8, 2.2, 1], [2745, 3, 2.4], [2960, -8, 2.6], [3030, 8, 3], [3140, -2, 2.6], [3200, 11, 2.6], [3330, -9, 3], [3390, 6, 2.4], [4200, 9, 2.6], [4250, -8, 2.8], [4420, 2, 2.4], [4470, -11, 2.8], [4640, 9, 2.4]],
    drops: [...row(300, 0), ...row(480, -4), ...row(640, 7, 4), ...row(800, 6, 4), ...row(985, 4), ...row(1150, -5), ...row(1350, -4, 4), ...row(1600, 0, 7, 14), ...row(1980, 5, 4), ...row(2160, -5, 4), ...row(2320, 13, 8, 26), ...row(2380, -11, 3), ...row(2550, -13, 3), ...row(2690, -5, 3), ...row(2920, 4), ...row(3100, 6, 4), ...row(3230, -5, 4), ...row(3360, -2, 4), ...row(3500, 0, 6, 15), ...row(4060, 0), ...row(4270, 4, 4), ...row(4390, -7, 4), ...row(4590, -3), ...row(4700, 5)],
    ramps: [[225, -8], [1575, 8], [1735, -8], [4065, -8], [4745, 7]],
    posts: [[1080, 1], [2150, -1], [2335, 1], [2800, -1], [4270, 1]], whirls: [[3000, 1], [3170, -1], [3310, 1]]},
  forest: {id: 'forest', champ: 'Thorn', sprint: [68.6, 71.2], finish: 5250, end: 6050, lip: 4000, far: 4310, storm: [3080, 3800], shelf: [1660, 2000], canyon: [1480, 2260], wide: 15, verge: 4.5, shore: 0, hills: [320, 4940], ford: [850, 1350, 1.2], logs: [[925, 0], [985, 13], [1045, 25], [1105, 6], [1165, 18], [1230, 30]], vines: [[80, 9, 54], [163, -9, 51], [243, 8, 45]], duel: 3752, wreck: 330, giant: 905, takes: 3165, close: [1450, 3000],
    trees: [[620, 1], [2490, -1], [2655, 1], [2815, -1], [2965, 1], [4790, -1]],
    turn: [[240, 0], [420, -26], [620, 24], [820, -14], [920, 0], [1240, 0], [1400, 30], [1560, -30], [1720, 20], [1880, -24], [2060, 34], [2240, -20], [2420, 0], [2560, 18], [2720, -18], [2880, 16], [3020, 0], [3160, -26], [3340, 30], [3520, -28], [3690, 22], [3800, 0], [4390, 0], [4550, 32], [4740, -34], [4920, 22], [5080, 0]],
    base: [[0, 0], [830, 9], [905, 1], [1300, 1], [1385, 6], [1500, 8], [1900, 0], [2300, 0], [2700, 14], [3000, 6], [3400, 2], [3800, 12], [4000, 12], [4310, -8], [5250, -14]],
    crests: [[400, 5, 60, 40, .2], [545, 6.5, 70, 45, -.2], [745, 7, 70, 45, .2], [1432, 6, 45, 40, -.2], [2410, 7.5, 75, 50, .2], [2575, 8, 70, 48, -.2], [2735, 8, 70, 48, .2], [2895, 8, 70, 46, -.15], [3420, 5, 65, 50, .2], [3600, 6, 70, 50, -.2], [4500, 6.5, 70, 50, .2], [4680, 7, 75, 50, -.2], [4880, 7, 60, 50, .2]],
    rocks: [[470, -8, 2.2], [520, 9, 2.6], [715, -4, 2.2], [800, 8, 2.6], [1465, -7, 2.6], [1560, 5, 2.2, 1], [1615, -5, 2.4, 1], [1730, -16, 2.6, 1], [1810, -6, 2.2, 1], [1890, -15, 2.8, 1], [2080, 4, 2.4, 1], [2150, -5, 2.4], [2370, 7, 2.6], [3130, -8, 2.4], [4480, 8, 2.4], [4560, -7, 2.6], [4640, 5, 2.2], [4940, -6, 2.4], [5010, 7, 2.4]],
    drops: [...row(260, 0), ...row(420, 5), ...row(570, 7, 4), ...row(760, -5, 4), ...row(960, 0, 8, 16), ...row(1180, 6, 3), ...row(1395, -4, 3), ...row(1510, 0, 4), ...row(1690, 13, 8, 24), ...row(1760, -11, 3), ...row(1920, -12, 3), ...row(2100, -3, 4), ...row(2300, 0, 5), ...row(2440, -8, 4), ...row(2600, 8, 4), ...row(2765, -8, 4), ...row(2915, 8, 4), ...row(3050, 0, 4), ...row(3200, -4, 4), ...row(3340, 3, 4), ...row(3610, 0, 5), ...row(3860, 0, 6, 15), ...row(4420, 0), ...row(4600, -4, 3), ...row(4740, -8, 4), ...row(4900, 4, 4), ...row(5070, 0, 5)],
    ramps: [[205, 7], [2325, -8], [3030, 7], [4400, -7], [5040, -7]],
    posts: [[660, 1], [1440, 1], [2090, 1], [3380, 1], [4590, 1]], whirls: [[3120, 0, 4], [3530, 0, -3], [3600, 0, 5], [4430, 0, -5]]},
  // the hills start at the very top. rolls: [from, to, how long one hill is, how high]. mills: [z, how fast the sails turn, where they start]
  hills: {id: 'hills', champ: 'Gale', sprint: [70.2, 73.4], finish: 5500, end: 6300, lip: 3500, far: 4400, storm: [9e4, 9.1e4], shelf: [-9e4, -8e4], canyon: [-9e4, -8e4], wide: 16, verge: 8, shore: 0, hills: [500, 5000], sky: 24, tug: 2790, climb: 4990, wreck: 1 / 0, giant: 1 / 0, takes: 1 / 0, close: [1900, 2780], trees: [],
    rolls: [[900, 1940, 130, 17], [4590, 4850, 130, 14]], mills: [[2170, .95, 0], [2300, -1.05, 1], [2430, 1.15, .4], [2560, -1.25, 1.2]], peaks: [[-420, -400, 70, 480, 118], [5000, 5400, 9e4, 9.1e4, 74]],
    turn: [[130, 0], [470, 0], [600, 26], [760, -28], [880, 0], [1040, 9], [1420, -10], [1800, 10], [1930, 0], [2020, 20], [2120, 0], [2600, 0], [2690, -20], [2790, 0], [4460, 0], [4600, 24], [4780, -26], [4930, 0], [5500, 0]],
    base: [[-330, 40], [-90, 149], [95, 150], [480, 20], [900, 14], [1940, 18], [2080, 14], [2660, 30], [3300, 38], [3500, 40], [4400, 30], [4590, 22], [4990, 18], [5400, 96], [5500, 98]],
    crests: [[640, 6, 70, 48, .2], [800, 7, 75, 50, -.2], [2050, 5, 60, 45, 0]],
    rocks: [[560, 9, 2.4], [690, -9, 2.6], [735, 6, 2.2], [850, -7, 2.4], [2700, -8, 2.4], [2745, 7, 2.6], [4480, -8, 2.6], [4545, 7, 2.4], [4900, -9, 2.4]],
    drops: [...row(200, -8), ...row(330, 7), ...row(510, 0), ...row(660, 6, 4), ...row(820, -4, 4), ...row(1960, 0, 4), ...row(2080, 0, 5), ...row(2220, -7, 4), ...row(2350, 7, 4), ...row(2480, -6, 4), ...row(2620, 0, 5), ...row(3280, 0, 5), ...row(3400, 0, 5, 14), ...row(4430, 0, 5), ...row(4520, 0, 4), ...row(4880, 0, 4), ...row(5060, 7, 4), ...row(5200, -7, 4), ...row(5340, 5, 4)],
    ramps: [[2060, 8], [2640, 8], [4440, 7], [4935, 8]],
    posts: [[560, 1], [735, -1], [2010, 1], [4590, 1], [4770, -1]], whirls: []},
  // the ice. slope: where the avalanche runs. snow: where Crafty can roll a snowball. holes: thin ice [z, d, size, 1 = it cracks where you are headed]
  ice: {id: 'ice', champ: 'Bruma', sprint: [70.4, 73], finish: 5560, end: 6360, lip: 3560, far: 4420, storm: [9e4, 9.1e4], shelf: [-9e4, -8e4], canyon: [-9e4, -8e4], wide: 16, verge: 7, shore: 0, hills: [180, 4770], slope: [66, 1000], snow: [[1070, 1960], [4500, 4730]], lake: [2010, 3230], slab: 2500, pipe: [4800, 5400], wreck: 1 / 0, giant: 1 / 0, takes: 1 / 0, close: [1800, 2490], trees: [],
    turn: [[140, 0], [300, 16], [480, -18], [660, 16], [840, -14], [980, 0], [1150, 24], [1330, -28], [1520, 28], [1700, -24], [1860, 12], [1980, 0], [2150, 10], [2380, -12], [2600, 0], [3230, 0], [3330, 14], [3440, 0], [4470, 0], [4590, -20], [4720, 0], [4800, 0], [4900, 34], [5030, -36], [5160, 36], [5290, -30], [5390, 0], [5560, 0]],
    base: [[-420, 264], [-70, 198], [50, 190], [980, 38], [1200, 34], [1950, 17], [2010, 16], [3230, 16], [3420, 24], [3560, 26], [4420, 5], [4520, 8], [4780, 44], [4830, 44], [5400, 7], [5560, 7]],
    crests: [[250, 5, 60, 46, .15], [430, 6, 65, 48, -.2], [600, 6, 65, 48, .2], [780, 6.5, 70, 50, -.15], [1240, 7, 75, 50, .2], [1430, 7.5, 80, 52, -.2], [1620, 8, 80, 54, .2], [1800, 6, 70, 50, -.2], [4590, 5, 60, 44, .2]],
    rocks: [[345, 9, 2.4], [520, -9, 2.6], [690, 8, 2.4], [880, -8, 2.6], [1110, 9, 2.4], [1290, -9, 2.8], [1480, 8, 2.6], [1660, -7, 2.4], [1760, 9, 2.6], [1900, -8, 2.4], [3300, 9, 2.6], [3380, -8, 2.4], [4555, 9, 2.4], [4660, -9, 2.6]],
    holes: [[2130, 0, 4.6, 1], [2205, 10, 4.6], [2235, -9, 4.6], [2325, 0, 4.8, 1], [2400, -10, 4.6], [2430, 8, 4.4], [2486, 0, 4.8, 1]],
    drops: [...row(190, 0), ...row(370, -7, 4), ...row(550, 7, 4), ...row(730, -5, 4), ...row(910, 0, 4), ...row(1060, 5, 4), ...row(1340, -5, 4), ...row(1540, 5, 4), ...row(1710, -4, 4), ...row(1870, 4, 4), ...row(2050, 0, 4), ...row(2160, -8, 4), ...row(2260, 9, 4), ...row(2350, -8, 4), ...row(2450, 9, 3), ...row(3260, 0, 4), ...row(3400, 0, 6, 15), ...row(4440, 0, 4), ...row(4600, -5, 4), ...row(4840, -12, 4), ...row(4940, 12, 5), ...row(5070, -12, 5), ...row(5200, 12, 5), ...row(5420, 0, 6)],
    ramps: [[1165, -8], [1560, -8], [1925, 7], [4475, 8]],
    posts: [[1240, -1], [1430, 1], [1610, -1], [4660, 1]], whirls: []},
  // the city. traffic: where cars drive. chase: where the night patrol is after you. block: the roadblock, with a ramp in the middle
  city: {id: 'city', city: 1, champ: 'Jinx', sprint: [71.3, 74.4], finish: 5340, end: 6140, lip: 3560, far: 3870, storm: [9e4, 9.1e4], shelf: [-9e4, -8e4], canyon: [-9e4, -8e4], wide: 16, verge: 1.2, shore: 0, hills: [1400, 2360], beach: 1260, rail: [2290, 3010], chase: [2340, 3075], block: 3104, traffic: [[230, 2900], [4120, 4860]], wreck: 1 / 0, giant: 1 / 0, takes: 1 / 0, close: [1500, 2360], trees: [],
    turn: [[170, 0], [420, -14], [700, 15], [980, -12], [1230, 0], [1400, 22], [1620, -22], [1830, 16], [2060, -20], [2280, 0], [2480, 22], [2700, -24], [2900, 12], [3040, 0], [3230, 0], [3330, 10], [3440, 0], [3960, 0], [4110, -22], [4320, 26], [4520, -14], [4700, 18], [4880, -16], [5060, 0], [5340, 0]],
    base: [[0, 4], [1240, 4], [1460, 13], [2260, 13], [2420, 6], [3200, 6], [3400, 11], [3560, 13], [3870, 3], [4080, 5], [5340, 6]],
    crests: [[1500, 6.5, 80, 46, 0], [1690, 7.5, 80, 48, 0], [1880, 7.5, 80, 48, 0], [2070, 8, 80, 50, 0]],
    rocks: [[560, 9, 2.2], [860, -9, 2.2], [1130, 0, 2.2], [1320, 8, 2.2], [2180, -8, 2.2], [3270, 8, 2.2], [4180, -9, 2.2], [4430, 8, 2.2], [4900, -8, 2.2]],
    drops: [...row(190, 0), ...row(340, -8), ...row(500, 0, 4), ...row(660, -8, 4), ...row(800, 0, 5), ...row(1010, 8, 4), ...row(1200, -8, 4), ...row(1390, 0, 4), ...row(1590, 0, 4), ...row(1780, -8, 4), ...row(1970, 0, 4), ...row(2240, 0, 5), ...row(2480, 8, 4), ...row(2650, -8, 4), ...row(2820, 0, 5), ...row(3200, 0, 4), ...row(3370, 0, 6, 15), ...row(3990, 0, 5), ...row(4240, 0, 4), ...row(4380, -8, 4), ...row(4560, 0, 5), ...row(4740, 8, 4), ...row(4960, 0, 5)],
    ramps: [[930, 8], [3074, 0], [4640, -8]],
    posts: [[800, -1], [1470, -1], [1930, -1], [2560, -1], [4390, -1], [4760, -1]], whirls: []}}
export const RAMP = {long: 13, high: 3.4, wide: 3.7}
export let ROCKS, DROPS, RINGS, POSTS, WHIRLS, RAMPS, TREES, VINES, MILLS, BALLOONS, HOLES
export const setCourse = id => { rz = NaN;
  const C = COURSE = COURSES[id]; FINISH = C.finish; Z1 = C.end; LIP = C.lip; FAR = C.far; STORM = C.storm; SHELF = C.shelf; CANYON = C.canyon; CRESTS = C.crests; turn = table(C.turn); base = table(C.base)
  n = (Z1 - Z0) / STEP + 2; RX = new Float64Array(n); RA = new Float64Array(n); for (let i = 0; i < n; i++) { RA[i] = turn(Z0 + i * STEP) * Math.PI / 180; RX[i] = i ? RX[i - 1] + Math.tan((RA[i] + RA[i - 1]) / 2) * STEP : 0 }
  ROCKS = C.rocks.map(([z, d, r, fall], id) => { const x = at(d, z); return {id, z, d, r, x, y: land(x, z), fall: fall ? 1 : 0, t: 0} })
  DROPS = C.drops.map(([z, d]) => { const x = at(d, z); return {x, y: land(x, z) + 1.3, z, got: 0} })
  // wooden ramps, with water hanging in the air just where you fly
  RAMPS = (C.ramps || []).map(([z, d]) => ({z, d, x: at(d, z), y: land(at(d, z), z)})); for (const r of RAMPS) for (let k = 1; k < 5; k++) { const z = r.z + RAMP.long + k * 14, x = at(r.d, z), t = k * 14 / 58; DROPS.push({x, y: Math.max(land(x, z) + 1.3, r.y + RAMP.high + 15 * t - 12 * t * t + 1), z, got: 0}) }
  // two ways through the sky over the great jump: gold on the left, blue on the right. They float at the height you fly
  // boughs that reach out over the valley. Crafty swings from them
  VINES = (C.vines || []).map(([z, d, y]) => ({z: LIP + z, side: Math.sign(d), d, x: at(d, LIP + z), y: y - 10.6}))
  RINGS = C.vines ? [120, 203, 280].map(z => ({x: at(0, LIP + z), z: LIP + z, high: 1, got: 0})) : [1, 0].flatMap(high => [0, 1, 2, 3].map(i => { const z = LIP + 65 + i * 62, d = (5 + i * 4) * (high ? 1 : -1); return {x: at(d, z), z, high, got: 0} }))
  // the kite's road through the sky: hoops that rise and sink, and balloons where a lazy line would go
  if (C.rolls) { const hoop = i => C.sky + 40 + 17 * Math.sin(i * .85), side = i => 7 * Math.sin(i * .9); RINGS = Array.from({length: 9}, (_, i) => { const z = LIP + 110 + i * 82; return {x: at(side(i), z), z, y: hoop(i), high: 1, got: 0} }); BALLOONS = [1.5, 3.5, 5.5, 7.5].map((i, k) => { const z = LIP + 110 + i * 82; return {x: at(side(i) + (k % 2 ? 3 : -3), z), z, y: hoop(i) + (k % 2 ? -21 : 21), r: 8} }) } else BALLOONS = []
  if (C.slab) RINGS = []
  if (C.city) for (const r of RINGS) r.y = 33 - Math.max(0, r.z - LIP - 160) * .07
  HOLES = (C.holes || []).map(([z, d, r, aim]) => ({z, d, r, aim: aim ? 1 : 0, x: at(d, z), y: land(at(d, z), z)}))
  MILLS = (C.mills || []).map(([z, turn, phase]) => ({z, turn, phase, x: at(0, z), y: land(at(0, z), z)}))
  POSTS = C.posts.map(([z, side]) => { const d = side * (half(z) + (canyon(z) > .3 ? .6 : 3)), x = at(d, z); return {z, side, x, y: land(x, z), top: 11} })
  WHIRLS = C.whirls.map(([z, way, d = 0]) => ({z, way, d, x: at(d, z), y: land(at(d, z), z)}))
  TREES = C.trees.map(([z, side]) => { const d = side * (half(z) + 5), x = at(d, z); return {z, side, d, x, y: land(at(0, z), z), t: 0} })
  return C
}
// a giant tree coming down across the road. It breaks high on its trunk, so one side of the road stays open under it
export const FALL = 1.5, LONG = 46, PIVOT = 8.6
export const treeTilt = t => mix(Math.PI / 2 - .04, -Math.atan(PIVOT / 33), clamp(t / FALL) ** 2.3)
// how high the trunk is above the road at a place across it, or a big number when it is not over that place
export const treeOver = (tr, d) => { const a = treeTilt(tr.t), s = (tr.d - d) * tr.side; return s < 0 || s > LONG * Math.cos(a) ? 99 : PIVOT + s * Math.tan(a) }
setCourse('desert')
