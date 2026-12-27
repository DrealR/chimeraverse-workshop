// How you play, and the settings that follow you everywhere: touch, mouse only, keys or a controller, or one button for everything. Softer, and how fast the light moves.
import {PIC} from './pictures.mjs'
const $ = s => document.querySelector(s), ask = new URLSearchParams(location.search), get = k => { try { return localStorage.getItem('threadwell.' + k) } catch { return null } }, put = (k, v) => { try { localStorage.setItem('threadwell.' + k, v) } catch {} }
export const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const WAYS = ['touch', 'mouse', 'keys', 'one'], given = ask.get('way') || get('way')
const guess = touch ? 'touch' : 'keys'
// `guess` is true until somebody picks a way to play themselves
export const how = {way: WAYS.includes(given) ? given : guess, guess: !WAYS.includes(given), soft: get('soft') === null ? calm : get('soft') === '1', pace: +get('pace') || 1.4}
export const buttons = () => how.way === 'touch' || how.way === 'mouse', one = () => how.way === 'one', easy = () => one() || how.soft
export const PACES = [['turtle', 'Slow', 2.4], ['one', 'Medium', 1.4], ['dash', 'Fast', .85]]
const heard = []; export const onChange = f => heard.push(f), tell = () => { document.body.dataset.way = how.way; document.body.classList.toggle('soft', how.soft); for (const f of heard) f() }
export const guessWay = w => { how.way = w; tell() }, setWay = w => { how.guess = false; how.way = w; put('way', w); tell() }, dropWay = () => { how.guess = true; put('way', ''); guessWay(guess); first() }, setSoft = v => { how.soft = v; put('soft', v ? 1 : 0); tell() }, setPace = p => { how.pace = p; put('pace', p); tell() }
export const words = (pic, text) => `${PIC[pic] || ''}<span>${text}</span>`

// ---------- one button: a light walks over everything you can press, and any press chooses it ----------
const SCREENS = ['#how', '#stop', '#card', '#tale', '#brief', '#end', '#look', '#crew', '#dance', '#title'], seen = b => !b.disabled && !b.closest('[hidden]') && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden'
export const world = {ring: () => null, pick: () => false, back: () => {}, any: () => {}} // the game fills these in
const page = () => { const s = SCREENS.map($).find(s => s && !s.hidden); return s ? [...s.querySelectorAll('button,a[href]')].filter(seen) : null }
export const wake = () => { resting = mousing = false; moved = 0; first() }
export const ring = () => { const asked = !$('#how').hidden, own = asked ? null : world.ring(), L = own || page() || []; return [...L, ...(own || asked || $('#pause').hidden || !$('#stop').hidden ? [] : [$('#pause')]), ...(own ? [] : [$('#softer')])].filter(seen) }
// `resting`: nothing moves by itself. The light only comes out when somebody presses their switch, and goes away when a mouse is used
let lit = null, at = 0, k = -1, resting = true; const on = () => one() || !$('#how').hidden && how.guess
const light = e => { if (e === lit) return; lit?.classList.remove('lit'); lit = e; e?.classList.add('lit'); if (e && !world.ring()) e.scrollIntoView?.({block: 'nearest'}) }
export const choose = () => { world.any(); if (resting) return wake(); const e = lit; if (!e) return; if (world.pick(e)) return; light(null); k = -1; at = 9; e.click() }
export const scan = dt => { if (!on() || resting) return light(null); const L = ring(); at += dt; if (!L.length) return light(null); const i = L.indexOf(lit); if (i < 0) { k = Math.min(Math.max(k, 0), L.length - 1); if (!lit) k = 0; at = 0 } else if (at > how.pace) { k = (i + 1) % L.length; at = 0 } else k = i; light(L[k]) }
export const first = () => { light(null); k = -1; at = 9 }
// in this mode every key and every touch is the same one button. Escape always stops. Stop, Softer and the settings can still be pressed by a helper.
addEventListener('keydown', e => { if (!on() || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return; if (e.code === 'Escape') return; if (!one() && !['Space', 'Enter'].includes(e.code)) return; if (!one() && document.activeElement?.tagName === 'BUTTON') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) choose() }, true)
const free = e => e.target.closest?.('#side,#stop button,#how button,#card a'); let ate = 0, moved = 0, aimed = false, mousing = false
// a mouse that was moved onto a button means that button. A switch never moves the mouse, so it still picks whatever is lit
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (moved > 12) mousing = true; if (moved > 12 && on() && !resting) { resting = true; light(null) } } }, true)
addEventListener('pointerdown', e => { aimed = e.pointerType === 'mouse' && mousing && !!e.target.closest?.('button,a[href]'); moved = 0; if (!on() || aimed || free(e) || !one() && e.target.closest?.('button')) return; e.preventDefault(); e.stopImmediatePropagation(); ate = performance.now(); choose() }, true)
addEventListener('click', e => { if (one() && e.isTrusted && e.detail > 0 && !aimed && !free(e)) { e.preventDefault(); e.stopImmediatePropagation() } }, true)

// ---------- a controller ----------
let was = [], tilt = 0; export const pad = {on: false, x: 0, y: 0, lx: 0, ly: 0, held: [], hit: () => false}
export const readPad = () => { const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected); pad.on = !!p; if (!p) { pad.x = pad.y = pad.lx = pad.ly = 0; pad.held = []; pad.hit = () => false; was = []; return } const now = p.buttons.map(b => b.pressed), old = was, dead = v => Math.abs(v || 0) < .18 ? 0 : v; was = now; pad.held = now; pad.hit = n => !!now[n] && !old[n]; [pad.x, pad.y, pad.lx, pad.ly] = [0, 1, 2, 3].map(i => dead(p.axes[i])); const any = now.some((v, n) => v && !old[n]); if (any) world.any()
  if (one()) { if (pad.hit(9)) return world.back('stop'); if (any) choose(); pad.hit = () => false; return } if (world.ring() || world.playing?.()) return
  const hit = pad.hit; pad.hit = () => false; const s = pad.y > .6 || pad.x > .6 ? 1 : pad.y < -.6 || pad.x < -.6 ? -1 : 0, go = hit(13) || hit(15) ? 1 : hit(12) || hit(14) ? -1 : s && s !== tilt ? s : 0; tilt = s; const L = ring(); if (go && L.length) { const i = L.indexOf(document.activeElement); L[(i + go + L.length) % L.length].focus() } if (hit(0)) (L.includes(document.activeElement) ? document.activeElement : lit || L[0])?.click(); if (hit(1) || hit(9)) world.back(hit(9) ? 'stop' : 'back') }
export const handsStep = dt => { readPad(); scan(dt) }

// ---------- how do you play? ----------
const CARDS = {touch: ['touch', 'Touch', 'Thumbs on the screen'], mouse: ['touch', 'Mouse only', 'Point, and hold right to run'], keys: ['keys', touch ? 'Keys or controller' : 'Keys and mouse', touch ? 'If you have one plugged in' : 'Or a controller'], one: ['one', 'One button', 'Any key, tap or switch']}
export const askHow = then => { const box = $('#how'), list = touch ? ['touch', 'one', 'keys'] : ['keys', 'mouse', 'one']; first(); box.hidden = false; $('#ways').replaceChildren(...list.map(w => { const b = document.createElement('button'), [p, name, more] = CARDS[w]; b.innerHTML = `${PIC[p]}<b>${name}</b><small>${more}</small>`; b.dataset.way = w; b.setAttribute('aria-pressed', how.way === w); b.onclick = () => { setWay(w); if (w === 'one') return speed(then); box.hidden = true; first(); then?.() }; return b })); $('#how h2').textContent = 'How do you play?'; $('#how p').textContent = 'You can change this any time.'; if (matchMedia('(hover: hover)').matches && !how.guess) $('#ways').firstChild.focus({focusVisible: false}) }
// straight to one button, from the main page
export const askOne = then => { setWay('one'); speed(then) }
const speed = then => { const box = $('#how'); box.hidden = false; $('#how h2').textContent = 'How fast should the light move?'; $('#how p').textContent = 'Press when it is on the one you want.'; $('#ways').replaceChildren(...PACES.map(([p, name, sec]) => { const b = document.createElement('button'); b.innerHTML = `${PIC[p]}<b>${name}</b><small>${sec} seconds</small>`; b.setAttribute('aria-pressed', how.pace === sec); b.onclick = () => { setPace(sec); box.hidden = true; first(); then?.() }; return b })); first() }
tell()
