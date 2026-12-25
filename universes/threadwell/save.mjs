// What you have done so far. It stays in this browser only.
import {UPS, clamp} from './rules.mjs'
const SAVE = 'threadwell.missions'
export const kept = (() => { try { const s = JSON.parse(localStorage.getItem(SAVE)) || {}; return {done: clamp(s.done | 0, 0, 5), ups: (Array.isArray(s.ups) ? s.ups : []).filter(k => UPS[k]), best: s.best || {}, found: (Array.isArray(s.found) ? s.found : []).filter(k => Number.isInteger(k) && k >= 0 && k < 15)} } catch { return {done: 0, ups: [], best: {}, found: []} } })()
export const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(kept)) } catch {} }
