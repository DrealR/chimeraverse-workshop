// The dance battle. Drought dances a line of steps, then you answer it on the beat. Five rounds. Every step you catch wakes up the crowd. A step you skip just goes by.
// Everything but makeBoard is plain rules with no drawing in it.
export const ROUNDS = [ // dance move, how many steps, how fast, and if the steps stay on the screen for your turn
  {m: 0, n: 4, bpm: 96}, {m: 1, n: 5, bpm: 100}, {m: 2, n: 6, bpm: 104}, {m: 3, n: 8, bpm: 108}, {m: 4, n: 5, bpm: 108, hide: true}]
export const COUNT = 4, TURN = 8, NEAR = .34, SHARP = .15 // all in beats
const LAST = COUNT + ROUNDS.length * TURN * 2
const line = ({n}, k, rnd) => { // steps fall on the beat; later rounds add half beats. The last beat is always free
  const at = new Set([0]), spots = []; for (let i = 1; i <= (k < 2 ? 6 : 13); i++) spots.push(k < 2 ? i : i / 2)
  while (at.size < n) at.add(spots[Math.floor(rnd() * spots.length)])
  let was = -1, twice = 0; return [...at].sort((a, b) => a - b).map(b => { let lane; do lane = Math.floor(rnd() * 4); while (lane === was && twice); twice = lane === was ? 1 : 0; was = lane; return {b, lane} }) }
export const newBattle = (seed = 1) => { let s = seed >>> 0; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  return {b: 0, power: 0, chain: 0, best: 0, sharp: 0, good: 0, skip: 0, over: false, events: [], lines: ROUNDS.map((r, k) => line(r, k, rnd).map(q => ({...q, said: false, got: ''})))} }
// whose turn is it, and how far into it
export const where = d => { if (d.b < COUNT) return {round: 0, turn: 'count', at: d.b}; const t = Math.min(d.b, LAST - .0001) - COUNT, k = Math.floor(t / (TURN * 2)), r = t - k * TURN * 2; return {round: k, turn: r < TURN ? 'him' : 'you', at: r % TURN} }
const due = (k, q) => COUNT + k * TURN * 2 + TURN + q.b
const mark = (d, k, i, got) => { const q = d.lines[k][i]; q.got = got; d[got]++; d.chain = got === 'skip' ? 0 : d.chain + 1; d.best = Math.max(d.best, d.chain); d.power = Math.max(0, Math.min(1, d.power + {sharp: .055, good: .04, skip: 0}[got])); d.events.push({kind: got, lane: q.lane, round: k, i}) }
export const hit = (d, lane) => { if (d.over) return; let near = null
  d.lines.forEach((l, k) => l.forEach((q, i) => { const off = Math.abs(d.b - due(k, q)); if (!q.got && off <= NEAR && (!near || off < near.off)) near = {k, i, q, off} })); if (!near) return
  if (lane === -1 || near.q.lane === lane) mark(d, near.k, near.i, near.off <= SHARP ? 'sharp' : 'good') } // -1 is one button for all four, and the other arrow does nothing at all
export const run = (d, dt) => { if (d.over) return; d.b += dt * ROUNDS[where(d).round].bpm / 60
  d.lines.forEach((l, k) => l.forEach((q, i) => { if (!q.said && d.b >= due(k, q) - TURN) { q.said = true; d.events.push({kind: 'him', lane: q.lane, round: k, i}) } if (!q.got && d.b > due(k, q) + NEAR) mark(d, k, i, 'skip') }))
  if (d.b >= LAST) { d.over = true; d.events.push({kind: 'over'}) } }
export const result = d => ({hits: d.sharp + d.good, all: ROUNDS.reduce((a, r) => a + r.n, 0), full: d.power >= 1})

// ---------- what you see: the steps on a line, a light that runs along it, and four pads ----------
const ARROW = ['←', '↓', '↑', '→'], NAME = ['Left', 'Down', 'Up', 'Right']
export const makeBoard = (box, onHit) => { const $ = s => box.querySelector(s); let shown = -1, was = '', marks = []
  const pads = ARROW.map((w, i) => { const b = document.createElement('button'); b.textContent = w; b.setAttribute('aria-label', NAME[i]); b.onpointerdown = e => { e.preventDefault(); onHit(i) }; b.onclick = e => { if (!e.detail) onHit(i) }; return b }); $('.pads').replaceChildren(...pads)
  const blink = (el, c) => { el.classList.remove('him', 'sharp', 'good', 'skip'); void el.offsetWidth; el.classList.add(c) }
  return {reset: () => { shown = -1; was = '' }, press: i => { pads[i].classList.add('down'); setTimeout(() => pads[i].classList.remove('down'), 110) },
    event: e => { if (e.kind === 'over') return; blink(pads[e.lane], e.kind); if (e.round === shown) { marks[e.i].className = e.kind; marks[e.i].style.opacity = 1 } },
    draw: (d, easy) => { const w = where(d), key = w.round + w.turn
      if (shown !== w.round) { shown = w.round; marks = d.lines[shown].map(q => { const i = document.createElement('i'); i.textContent = ARROW[q.lane]; i.style.left = (q.b + .5) / TURN * 100 + '%'; return i }); $('.steps').replaceChildren(...marks) }
      if (was !== key) { was = key; const hide = ROUNDS[shown].hide && !easy; box.dataset.turn = w.turn; $('.whose').textContent = w.turn === 'count' ? 'Watch Drought, then do it back' : `Round ${shown + 1} of 5. ` + (w.turn === 'him' ? hide ? 'Remember this one' : 'Watch Drought' : hide ? 'Your turn, from memory' : 'Your turn'); marks.forEach((m, i) => { if (!d.lines[shown][i].got) { m.className = w.turn === 'him' && d.lines[shown][i].said ? 'him' : ''; m.style.opacity = w.turn === 'you' && hide ? 0 : 1 } }) }
      $('.now').style.transform = `translateX(${((w.turn === 'count' ? 0 : w.at + .5) / TURN * 100).toFixed(2)}%)`; $('.pull i').style.transform = `scaleX(${d.power.toFixed(3)})` } } }
