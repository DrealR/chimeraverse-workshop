// Endless: the fight that never stops. No drawing in here.
// Four waves charge the shield, and the fifth is a boss. Then around again, with more machines and more pilots each time.
// It starts with this city's own boss, then goes through the others in order
export const isBoss = i => i % 5 === 4, bossAt = (city, i) => (city + (i / 5 | 0)) % 5
export const longWave = i => { const k = i / 5 | 0, m = Math.min(6, 4 + (k >> 1)), b = Math.min(18, 8 + k * 2), a = Math.min(3, 1 + (k >> 1)); return [{m, then: {m: Math.min(6, 3 + k)}}, {bugs: b, then: {m: Math.min(4, 1 + k), bugs: b}}, {m: 2 + Math.min(2, k), ace: a, sight: k % 2}, {m, bugs: b, then: {m: Math.min(5, 2 + k)}}, {five: 1}][i % 5] }
