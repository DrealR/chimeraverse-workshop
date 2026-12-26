// What you have done so far. It stays in this browser only.
import {QUESTS} from './quests.mjs'
import {UPS, clamp} from './rules.mjs'
const SAVE = 'threadwell.missions'
export const kept = (() => { try { const s = JSON.parse(localStorage.getItem(SAVE)) || {}; return {done: clamp(s.done | 0, 0, 5), ups: (Array.isArray(s.ups) ? s.ups : []).filter(k => UPS[k]), best: s.best || {}, days: (Array.isArray(s.days) ? s.days : []).filter(Number.isInteger), run: +s.run > 0 ? +s.run : 0, seen: (Array.isArray(s.seen) ? s.seen : []).filter(k => Number.isInteger(k) && k >= 0 && k < 27), duel: 'SABC'.includes(s.duel || '-') ? s.duel : '', found: (Array.isArray(s.found) ? s.found : []).filter(k => Number.isInteger(k) && k >= 0 && k < 15), quests: (Array.isArray(s.quests) ? s.quests : []).filter(k => Number.isInteger(k) && k >= 0 && k < 5), at: Object.fromEntries(Object.entries(s.at || {}).filter(([n, i]) => QUESTS[n] && Number.isInteger(i) && i > 0 && i < QUESTS[n].steps.length))} } catch { return {done: 0, ups: [], best: {}, days: [], run: 0, duel: '', seen: [], found: [], quests: [], at: {}} } })()
export const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(kept)) } catch {} }
