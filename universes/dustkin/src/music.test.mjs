import test from 'node:test'
import assert from 'node:assert/strict'
import {TUNES, pitch} from './music.mjs'
for (const [id, t] of Object.entries(TUNES)) test(`${id}: the tune is whole and fits its chords`, () => {
  assert.equal(t.chords.length, 8); for (const k of ['kick', 'snare', 'hat', 'tom', 'bass', 'pick']) assert.equal(t[k].length, 16, k)
  for (const s of ['a', 'b']) { assert.equal(t[s].length, 8); t[s].forEach((bar, i) => { assert.equal(bar.length, 8, s + i); for (const b of [0, 4]) if (bar[b] !== null) assert.ok([0, 2, 4].includes(((bar[b] - t.chords[i]) % 7 + 7) % 7), `${s}${i} beat ${b}: ${bar[b]} over ${t.chords[i]}`)
    const L = [...bar, ...t[s][(i + 1) % 8]].filter(v => v !== null); for (let k = 1; k < L.length; k++) assert.ok(Math.abs(L[k] - L[k - 1]) <= 7, 'no wild leaps'); for (const v of bar) if (v !== null) { const m = pitch(t, v) + t.up; assert.ok(m >= 54 && m <= 90, `${m}`) } }) } })
