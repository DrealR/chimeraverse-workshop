import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {PLANETS, layout, door, toward} from './planets.mjs'
const SIZES = [[1920, 1080], [1536, 874], [1024, 768], [1000, 560], [390, 844], [320, 568], [768, 1024], [844, 390], [667, 375], [568, 320]]
test('every planet is a folder that is really here, and every door stays inside the universe', () => { for (const p of PLANETS) { assert.ok(existsSync(new URL(door(p.id) + 'index.html', import.meta.url)), p.id); assert.match(door(p.id), /^\.\.\/[a-z0-9-]+\/$/) } })
test('every planet has a way back to the stars', () => { for (const [id, f] of [['threadwell', 'start.mjs'], ['undertow', 'play.mjs'], ['allnight', 'play.mjs'], ['dustkin', 'src/play.mjs']]) assert.ok(readFileSync(new URL(`../${id}/${f}`, import.meta.url), 'utf8').includes("'../stars/'"), id) })
test('planets fit on every screen and never touch', () => { for (const [w, h] of SIZES) { const L = layout(w, h); L.forEach((a, i) => { assert.ok(a.x - a.r > 0 && a.x + a.r < w && a.y - a.r > 0 && a.y + a.r + 50 < h, `${a.id} ${w}x${h}`); assert.ok(a.r * 2 >= 56, `${a.id} too small ${w}x${h}`); for (const b of L.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 10, `${a.id} ${b.id} ${w}x${h}`) }) } })
test('arrow keys can reach every planet from every other', () => { for (const [w, h] of SIZES) { const L = layout(w, h); for (let s = 0; s < 4; s++) { const seen = new Set([s]), q = [s]; while (q.length) { const a = q.pop(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = toward(L, a, x, y); if (!seen.has(b)) { seen.add(b); q.push(b) } } } assert.equal(seen.size, 4, `${w}x${h} from ${s}`) } } })
