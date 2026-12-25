// The first thing you see: the planet, the welcome, and everything there is to do. The rest of the game loads behind it.
import {T} from './kit.mjs'
import {makeLens} from './fx.mjs'
import {makePlanet} from './planet.mjs'
import {MISSIONS, clamp} from './rules.mjs'
import {kept, keep} from './save.mjs'
import * as snd from './sound.mjs'
const $ = s => document.querySelector(s)
export const canvas = $('canvas'), touch = matchMedia('(pointer: coarse)').matches, small = touch || innerWidth < 700, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const gl = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); gl.toneMapping = T.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.info.autoReset = false
export const lens = makeLens(gl, small), planet = await makePlanet(gl, small); planet.calm = calm
export const view = {dpr: Math.min(devicePixelRatio || 1, small ? 1.25 : 1.15), hub: true, game: null, after: [], fit: () => { const w = innerWidth, h = innerHeight, d = view.dpr; gl.setPixelRatio(d); gl.setSize(w, h, false); lens.size(Math.round(w * d), Math.round(h * d)); planet.fit(w, h, d); for (const f of view.after) f(w / h) }}
addEventListener('resize', view.fit); view.fit()

// ---------- what is on the screen ----------
let page = 'home', ready; const game = new Promise(r => (ready = r)), pins = [], spot = {}
export const loaded = api => { view.game = api; $('#load').hidden = true; ready(api) }, progress = k => { $('#load i').style.transform = `scaleX(${k})` }
const hello = () => { const n = kept.done; $('#hello').textContent = n > 4 ? 'Welcome home. The sea is back because of you. Look at all that blue.' : n ? `Welcome back. ${n} of 5 waters ${n > 1 ? 'are' : 'is'} home, and the blue is spreading.` : 'Welcome. This planet had one great sea until Tideworks pulled it into the sky. That ring is all of it. Help us bring it home, or just look around.'
  $('#go').firstChild.textContent = n > 4 ? 'Play again' : 'Play'; $('#go span').textContent = n > 4 ? 'Any mission, any time' : n ? `Next: ${MISSIONS[n].name}` : 'Five missions to bring the sea back'; $('#roam span').textContent = kept.found.length ? `${kept.found.length} of 15 memories found` : 'No enemies. Find what people left behind' }
const pageTo = p => { page = p; $('#home').hidden = p !== 'home'; $('#missions').hidden = p !== 'missions'; $('#pins').hidden = p !== 'missions'; $('#title').classList.toggle('go-list', p === 'missions'); planet.look(p === 'missions' ? Math.min(4, kept.done) : null) }
const lists = () => { const make = (i, short) => { const m = MISSIONS[i], b = document.createElement('button'); b.disabled = i > kept.done; if (short) b.textContent = m.name; else { b.innerHTML = `<b>${i + 1}</b><span>${m.name}</span><i></i>`; b.lastChild.textContent = kept.best[i] ? `Rank ${kept.best[i].rank}` : i > kept.done ? 'Locked' : i === kept.done ? 'Next' : '' } b.onclick = () => go(i, api => api.brief(i)); b.onpointerenter = b.onfocus = () => page === 'missions' && !short && planet.look(i); return b }; $('#list').replaceChildren(...MISSIONS.map((_, i) => make(i))); pins.splice(0, 9, ...MISSIONS.map((_, i) => make(i, 1))); $('#pins').replaceChildren(...pins) }
export const hub = {show: (fresh_) => { view.hub = true; for (const q of ['#brief', '#stop', '#end', '#dance', '#crew', '#card', '#worlds']) $(q).hidden = true; $('#title').hidden = false; hello(); lists(); planet.set(kept.done); pageTo('home'); planet.S.yaw = -.12; planet.S.pitch = .1; planet.arrive(calm ? 4.4 : fresh_ ? 15 : 2.1); snd.air(0, 0, 0, false); snd.hold(false) }, hide: () => { view.hub = false; $('#title').hidden = true; $('#pins').hidden = true }}
// fly down to a place, then hand over to the game
let going = false; const veil = $('#veil'), wait = ms => new Promise(r => setTimeout(r, ms))
export const go = async (site, then) => { if (going) return; going = true; snd.wake(); planet.dive(site); $('#title').classList.add('off'); $('#pins').hidden = true; if (!calm) await wait(850); veil.style.opacity = 1; $('#landing').hidden = !!view.game; const api = await game; await wait(calm ? 60 : 330); $('#landing').hidden = true; hub.hide(); $('#title').classList.remove('off'); then(api); going = false; await wait(120); veil.style.opacity = 0 }
$('#go').onclick = () => { snd.wake(); pageTo('missions'); $('#list').children[Math.min(4, kept.done)].focus() }; $('#back').onclick = () => { pageTo('home'); $('#go').focus() }
$('#roam').onclick = () => go(0, a => a.wander(0)); $('#dances').onclick = () => go(3, a => a.dance(3)); $('#meet').onclick = () => go(2, a => a.crew(0))
// a picture of the planet as you have made it
$('#send').onclick = async () => {
  const S = {...planet.S}, w = 1500, h = 1000, k = document.createElement('canvas'), c = k.getContext('2d'); k.width = w; k.height = h; gl.setPixelRatio(1); gl.setSize(1420, 790, false); lens.size(1420, 790); planet.fit(1420, 790, 1); planet.arrive(4.1); planet.S.x = planet.S.y = 0; for (let i = 0; i < 2; i++) planet.step(0, 0, 0, 4.1); lens.draw(planet.scene, planet.cam); c.fillStyle = '#f1e8d6'; c.fillRect(0, 0, w, h); const W = w - 80, H = h - 210, r = Math.max(W / canvas.width, H / canvas.height), sw = W / r, sh = H / r; c.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 40, 40, W, H); view.fit(); Object.assign(planet.S, S)
  const F = 'Bahnschrift,"DIN Alternate","Roboto Condensed",system-ui,sans-serif', n = kept.done; c.fillStyle = '#1b2630'; c.font = `700 62px ${F}`; c.fillText('Greetings from Threadwell', 44, h - 82); c.font = `400 31px ${F}`; c.fillStyle = '#6a4a36'; c.fillText(n > 4 ? 'The sea is home.' : n ? `${n} of 5 waters are home.` : 'The sea is still in the sky. Come and help.', 46, h - 36); c.textAlign = 'right'; c.fillText(new Date().toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'}), w - 46, h - 36); c.fillStyle = '#1b2630'; c.fillText('threadwell-planet.vercel.app', w - 46, h - 86)
  const url = k.toDataURL('image/jpeg', .92); $('#card img').src = url; $('#save').href = url; $('#title').hidden = true; $('#card').hidden = false; $('#save').focus()
}
$('#card .shut').onclick = () => { $('#card').hidden = true; $('#title').hidden = false; $('#send').focus() }
// the two bigger games
$('#more').onclick = () => { snd.wake(); $('#title').hidden = true; $('#worlds').hidden = false; $('#worlds .door').focus({focusVisible: false}) }; $('#worlds .shut').onclick = () => { $('#worlds').hidden = true; $('#title').hidden = false; $('#more').focus() }
// drag the planet round
let hand = null; canvas.addEventListener('pointerdown', e => { if (view.hub && !going) { hand = {id: e.pointerId, x: e.clientX, y: e.clientY}; canvas.setPointerCapture(e.pointerId); planet.hold(true) } }); canvas.addEventListener('pointermove', e => { if (hand?.id === e.pointerId) { planet.turn((e.clientX - hand.x) * .0045, (e.clientY - hand.y) * .0045); hand.x = e.clientX; hand.y = e.clientY } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (hand?.id === e.pointerId) { hand = null; planet.hold(false) } })
addEventListener('keydown', e => { if (e.code !== 'Escape' || !view.hub) return; if (!$('#card').hidden) $('#card .shut').click(); else if (!$('#worlds').hidden) $('#worlds .shut').click(); else if (page === 'missions') $('#back').click() })
const soundWord = () => { $('#mute').textContent = snd.isOn() ? 'Sound is on' : 'Sound is off' }, flip = () => { snd.mute(); soundWord(); if (!view.hub) canvas.focus() }; $('#mute').onclick = flip; soundWord(); addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) flip() })
addEventListener('focus', () => snd.here(!document.hidden)); addEventListener('blur', () => snd.here(false)); document.addEventListener('visibilitychange', () => snd.here(!document.hidden)); addEventListener('pointerdown', () => snd.here(true))

// ---------- time ----------
const orbit = dt => { const tall = innerWidth < innerHeight, low = innerHeight < 480, card = !$('#card').hidden; planet.step(dt, card ? 0 : tall ? 0 : low ? .27 : .19, tall ? -.24 : 0, tall ? 7.6 : low ? 5.3 : 4.7); if (page === 'missions' && !going) pins.forEach((b, i) => { planet.pin(i, spot); b.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px)`; b.style.visibility = spot.on ? 'visible' : 'hidden' }) }
export const frame = real => { if (view.hub) { orbit(real); gl.info.reset(); lens.u.hurt.value = lens.u.flow.value = lens.u.split.value = 0; lens.draw(planet.scene, planet.cam) } else { view.game.tick(real); view.game.draw() } }
let last = 0, slow = 0, quick = 0, begun = 0; const loop = t => { requestAnimationFrame(loop); if (window.fight?.hold) return; const raw = t - last, real = Math.min(.05, raw / 1000 || .016); last = t; frame(real); if (raw < 200 && view.game) { slow += (raw - slow) * .04; if (++begun > 90 && ++quick > 50) { if (slow > 24 && view.dpr > .62) { view.dpr = Math.max(.62, view.dpr * .88); view.fit(); quick = 0 } else if (slow < 17.4 && view.dpr < Math.min(devicePixelRatio || 1, 1.15) && quick > 400) { view.dpr = Math.min(1.15, view.dpr * 1.08); view.fit(); quick = 0 } } } }
planet.set(kept.done, true); hub.show(true); frame(.016); performance.mark('planet'); requestAnimationFrame(loop)
setTimeout(() => import('./main.mjs'), 60)
