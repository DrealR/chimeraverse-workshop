// The music. Every tune here was written for this game and is played live, note by note, so it can follow the race:
// it builds when you boost, the drums drop away while you fly, and the last stretch is faster.
// Numbers in a tune are steps of its own scale (0 is home, 7 is home one octave up). A dot is a rest. One line is one bar.
const T = (...bars) => bars.map(b => b.split(' ').map(q => q === '.' ? null : +q))
export const TUNES = {
  // the desert: a fast string tune in an old desert scale
  desert: {bpm: 132, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 0, 3, 1, 1, 0], lead: 'string', arp: 'string', up: 12, kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', tom: '......x.......x.', bass: '0.00..0.0.00..4.', pick: '0.2.4.2.0.2.4.2.',
    a: T('0 . 1 2 2 . 4 .', '4 5 4 3 2 . 0 .', '1 . 2 3 3 . 5 .', '4 3 2 1 0 . . .', '5 . 5 6 7 . 5 .', '5 4 3 4 5 . 3 .', '3 2 1 2 3 2 1 .', '2 1 0 1 0 . . .'),
    b: T('7 . . 6 7 8 9 .', '9 8 7 6 4 . . .', '8 . . 7 8 . 10 .', '9 8 7 8 7 . . .', '10 . 9 8 7 . 5 .', '8 7 5 4 3 . 5 .', '5 4 3 4 3 2 1 .', '0 . 2 . 4 . 7 .')},
  // the forest: wood on wood, and deep drums
  forest: {bpm: 118, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 0, 3, 0, 6, 3, 0, 4], lead: 'wood', arp: 'wood', up: 12, kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.', tom: 'x..x..x...x.x.x.', bass: '0.....0...4.0...', pick: '0...2.4...2.4...',
    a: T('0 . 2 . 4 . 2 4', '4 . 3 2 0 . . .', '3 . 5 . 7 . 5 3', '4 . 2 . 0 . . .', '6 . 5 . 3 . 1 .', '3 . 4 5 5 . 3 .', '4 . 4 2 0 . 2 .', '1 . 3 . 4 . . .'),
    b: T('7 . 7 6 4 . . .', '7 8 9 8 7 . 4 .', '10 . 9 7 5 . 7 .', '9 . 8 . 7 . . .', '8 . 6 . 8 . 10 .', '7 . 5 . 3 . 5 .', '4 5 4 2 0 . 2 .', '4 . 6 . 4 . 1 .')},
  // the hills: a village dance
  hills: {bpm: 138, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 4, 5, 3, 0, 3, 4, 0], lead: 'reed', arp: 'string', up: 12, kick: 'x.......x.......', snare: '....x..x....x...', hat: 'x.x.x.x.x.x.x.xx', tom: '................', bass: '0...4...0...4...', pick: '....2.4.....2.4.',
    a: T('4 . 4 5 4 2 0 .', '1 . 2 3 4 . 1 .', '2 . 2 4 5 . 2 .', '3 4 5 4 3 . 0 .', '4 . 4 5 7 . 4 .', '5 . 7 5 3 . 5 .', '4 . 3 2 1 2 3 .', '2 . 1 . 0 . . .'),
    b: T('7 . 9 . 7 . 4 .', '8 . 6 . 4 . 6 .', '7 . 9 . 9 8 7 .', '7 . 5 . 3 . 5 .', '4 5 7 9 9 . 7 .', '10 . 9 7 7 . 5 .', '6 . 4 . 6 7 8 .', '7 . . . 7 . . .')},
  // the ice: bells far apart, over a quick beat
  ice: {bpm: 128, root: 52, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 2, 6, 0, 5, 3, 4], lead: 'bell', arp: 'bell', up: 12, kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', tom: '................', bass: '0..0..0.0..0..0.', pick: '0.2.4.7.4.2.4.2.',
    a: T('7 . . 4 . . 2 .', '9 . . 7 . . 5 .', '6 . . 4 . . 2 4', '3 . . 1 3 . . .', '4 . . 7 . . 9 .', '9 . 8 7 7 . . .', '7 . . 5 . . 3 .', '4 . . 6 8 . . .'),
    b: T('11 . 9 . 7 . 9 .', '9 . 7 . 5 . 7 .', '11 . 9 . 9 8 6 .', '8 . . . 10 . 8 .', '9 . 7 . 11 . 9 .', '12 . 11 9 9 . 7 .', '10 . 7 . 5 . 7 .', '8 . 6 . 4 . . .')},
  // the city: a warm synth and a bass that never stops
  city: {bpm: 120, root: 54, scale: [0, 2, 3, 5, 7, 8, 10], chords: [5, 6, 0, 0, 5, 6, 2, 4], lead: 'synth', arp: 'pluck', up: 0, kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', tom: '..............xx', bass: '0.000.000.000.00', pick: '0.2.4.2.7.4.2.4.',
    a: T('9 . . 7 . 7 9 .', '8 . . 8 . 7 6 .', '7 . . . 4 . . .', '. . 4 6 7 . 8 .', '9 . . 7 . 9 11 .', '10 . . 8 . 7 6 .', '9 . . 11 . 9 . .', '8 . . . 6 . . .'),
    b: T('12 . 11 . 9 . 7 .', '10 . 8 . 10 . . .', '11 . 9 . 7 . . .', '7 8 9 11 11 . . .', '12 . 11 . 9 . 11 .', '13 . 12 . 10 . 8 .', '11 . . . 9 . . .', '8 . 6 . 8 . 11 .')}}
export const pitch = (tune, step) => { const n = tune.scale.length, o = Math.floor(step / n); return tune.root + 12 * o + tune.scale[step - o * n] }
const FORM = ['a', 'b', 'a', '', 'b'], BASE = 261.63

// ---------- the instruments: each is made once, as one note, and then played at any height ----------
const TAU = Math.PI * 2, MAKE = {
  // a plucked string: a burst of noise going round and round, getting softer
  string: r => { const n = Math.round(r / BASE - .5), x = new Float32Array(r * 1.5 | 0), y = new Float32Array(n); let s = 7, last = 0; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; y[i] = s / 1073741823 - 1 } for (let i = 0; i < n; i++) y[i] = (y[i] + y[(i + 1) % n] + y[(i + 2) % n]) / 3; for (let i = 0; i < x.length; i++) { const k = i % n, v = y[k]; x[i] = v; y[k] = .4985 * (v + last); last = v } return x },
  wood: r => sum(r, .8, [[1, 1, 7], [3.93, .34, 18], [9.4, .12, 38]], .001), bell: r => sum(r, 2.4, [[1, .8, 1.7], [2.0, .4, 2.4], [3.01, .22, 3.6], [5.43, .13, 6]], .002),
  reed: r => held(r, 1.2, [1, .5, .62, .24, .3, .1, .14, .06], .03, 5.2, .0035), synth: r => held(r, 1.6, Array.from({length: 16}, (_, i) => 1 / (i + 1) ** 1.25), .012, 0, 0, 1.006), pluck: r => { const x = held(r, .8, Array.from({length: 14}, (_, i) => 1 / (i + 1) ** 1.15), .002, 0, 0, 1.004); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / r * 6.5); return x },
  pad: r => held(r, 4.6, Array.from({length: 9}, (_, i) => 1 / (i + 1) ** 1.7), .35, 0, 0, 1.007), bass: r => { const x = held(r, .8, Array.from({length: 12}, (_, i) => 1 / (i + 1) ** 1.3), .003, 0, 0, 1); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / r * 3.2); return x },
  kick: r => { const x = new Float32Array(r * .32 | 0); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / r; p += TAU * (46 + 120 * Math.exp(-t * 34)) / r; x[i] = Math.sin(p) * Math.exp(-t * 11) + (t < .004 ? (1 - t / .004) * .3 : 0) } return x },
  tom: r => { const x = new Float32Array(r * .4 | 0); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / r; p += TAU * (92 + 60 * Math.exp(-t * 22)) / r; x[i] = Math.sin(p) * Math.exp(-t * 9) } return x },
  snare: r => noise(r, .24, t => Math.exp(-t * 19), .55, 185), hat: r => noise(r, .06, t => Math.exp(-t * 75), .97), open: r => noise(r, .26, t => Math.exp(-t * 15), .96), crash: r => noise(r, 1.8, t => Math.exp(-t * 2.6), .9), clap: r => noise(r, .22, t => Math.exp(-t * 20) * (t < .03 ? .4 + .6 * (t % .01 < .004) : 1), .72)}
const level = x => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] /= m || 1; const n = Math.min(500, x.length); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x }
const sum = (r, d, parts, a) => { const x = new Float32Array(r * d | 0); for (const [m, v, k] of parts) for (let i = 0; i < x.length; i++) { const t = i / r; x[i] += v * Math.sin(TAU * BASE * m * t) * Math.exp(-t * k) * Math.min(1, t / a) } return x }
const held = (r, d, parts, a, shake, deep, wide = 0) => { const x = new Float32Array(r * d | 0); for (const w of wide > 1 ? [1 / wide, 1, wide] : [1]) { const n = 2048, one = new Float32Array(n + 1); for (let i = 0; i <= n; i++) parts.forEach((v, k) => { one[i] += v * Math.sin(TAU * i / n * (k + 1)) }); let p = w === 1 ? 0 : w * .37 % 1; for (let i = 0; i < x.length; i++) { const t = i / r; p = (p + BASE * w * (1 + deep * Math.sin(TAU * shake * t)) / r) % 1; x[i] += one[p * n | 0] * Math.min(1, t / a) * Math.min(1, (d - t) / Math.min(.4, d * .3)) } } return x }
const noise = (r, d, shape, high, body = 0) => { const x = new Float32Array(r * d | 0); let s = 11, a = 0, b = 0; for (let i = 0; i < x.length; i++) { s = s * 16807 % 2147483647; const v = s / 1073741823 - 1, t = i / r; b = high * (b + v - a); a = v; x[i] = b * shape(t) + (body ? .7 * Math.sin(TAU * body * t) * Math.exp(-t * 26) : 0) } return x }

// ---------- the band ----------
export const band = (c, dest) => {
  const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, lid = c.createBiquadFilter(), main = G(0, dest); lid.type = 'lowpass'; lid.frequency.value = 9000; lid.Q.value = .4; lid.connect(main)
  const bus = {drums: G(0, lid), bass: G(0, lid), pad: G(0, lid), arp: G(0, lid), lead: G(0, lid), extra: G(0, lid)}, echo = c.createDelay(1), back = c.createGain(), wet = G(.3, lid), cut = c.createBiquadFilter(); back.gain.value = .34; cut.type = 'lowpass'; cut.frequency.value = 2600; echo.connect(cut); cut.connect(back); back.connect(echo); cut.connect(wet); { const s = c.createGain(); s.gain.value = .55; bus.lead.connect(s); bus.arp.connect(s); s.connect(echo) }
  const bufs = {}, buf = k => { if (!bufs[k]) { const x = level(MAKE[k](c.sampleRate)), b = c.createBuffer(1, x.length, c.sampleRate); b.getChannelData(0).set(x); bufs[k] = b } return bufs[k] }
  const hit = (k, t, v, to, rate = 1, long = 0) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf(k); s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); if (long) { g.gain.setValueAtTime(v, t + long); g.gain.linearRampToValueAtTime(0, t + long + .07); } s.connect(g).connect(to); s.start(t); if (long) s.stop(t + long + .09) }, hz = m => 440 * 2 ** ((m - 69) / 12) / BASE
  const VOL = {string: .95, wood: .95, reed: .42, bell: .68, synth: .4, pluck: .42}
  let tune = TUNES.desert, n = 0, fast = 1
  const len = () => 60 / tune.bpm / 4 / fast
  // one sixteenth of a bar
  const play = (n, t) => {
    const i = n % 16, bar = Math.floor(n / 16), sec = FORM[Math.floor(bar / 8) % FORM.length], ch = tune.chords[bar % 8], S = len(), D = bus.drums, turn = bar % 8 === 7, on = k => tune[k][i] === 'x'
    if (on('kick') && !(turn && i > 11)) hit('kick', t, .62, D); if (on('snare')) hit('snare', t, i % 8 === 4 ? .55 : .24, D); if (on('hat')) hit('hat', t, i % 4 === 0 ? .3 : .2, D); if (on('tom')) hit('tom', t, .34, D, i % 8 < 4 ? 1.15 : .86); if (turn && i > 11) hit('tom', t, .4 + (i - 12) * .06, D, 1.5 - (i - 12) * .2)
    if (n % 128 === 0) hit('crash', t, .24, D, .9); if (i % 4 === 2) hit('open', t, .13, bus.extra); if (i % 8 === 4) hit('clap', t, .3, bus.extra)
    const b = tune.bass[i]; if (b !== '.') { let m = pitch(tune, ch + +b); while (m > 47) m -= 12; while (m < 33) m += 12; hit('bass', t, .3, bus.bass, hz(m), S * (tune.bpm > 119 ? 1.5 : 3)) }
    if (i === 0) for (const k of [0, 2, 4]) { let m = pitch(tune, ch + k); while (m > 66) m -= 12; while (m < 54) m += 12; hit('pad', t, .13, bus.pad, hz(m), S * 15.5) }
    const p = tune.pick[i]; if (p !== '.') hit(tune.arp, t, VOL[tune.arp] * (i % 4 === 0 ? .55 : .42), bus.arp, hz(fold(pitch(tune, ch + +p) + 12, 60, 79)))
    if (sec && i % 2 === 0) { const L = tune[sec][bar % 8], v = L[i / 2]; if (v !== null) { let k = i / 2 + 1; while (k < 8 && L[k] === null) k++; const m = pitch(tune, v) + tune.up, d = Math.min(6, (k - i / 2) * 2) * S * .92, F = VOL[tune.lead], held_ = tune.lead === 'reed' || tune.lead === 'synth'; hit(tune.lead, t, F * (i % 8 ? .88 : 1), bus.lead, hz(m), held_ ? d : 0); if (Math.floor(bar / 8) % FORM.length === 2) hit(tune.lead, t, F * .3, bus.lead, hz(m + 12), held_ ? d : 0) } }
  }
  const fold = (m, a, b) => { while (m > b) m -= 12; while (m < a) m += 12; return m }
  const set = (v, k = .12) => { const t = c.currentTime; for (const q in v) { const p = q === 'main' ? main.gain : q === 'lid' ? lid.frequency : bus[q].gain; p.setTargetAtTime(v[q], t, k) } }
  let at = 0, live = false
  return {bus, main, set, play, len, buf, get tune() { return tune }, get live() { return live },
    pick: id => { tune = TUNES[id] || TUNES.desert; echo.delayTime.value = Math.min(.95, 60 / tune.bpm * .75) }, pace: v => { fast = v },
    // make every note this tune needs, a little at a time, so nothing ever stops to wait for it
    ready: async () => { for (const k of ['kick', 'snare', 'hat', 'open', 'clap', 'tom', 'crash', 'bass', 'pad', tune.lead, tune.arp]) if (!bufs[k]) { buf(k); await new Promise(r => setTimeout(r, 12)) } },
    begin: (from = 0) => { n = from; at = c.currentTime + .06; live = true }, end: () => { live = false },
    tick: () => { if (!live || c.state !== 'running') return; const now = c.currentTime; if (at < now - .15) { n += Math.ceil((now - at) / len()); at = now + .04 } while (at < now + .24) { play(n++, at); at += len() } }}
}
