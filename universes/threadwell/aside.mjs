// Long sums done beside the page, so it stays quick to click. If the browser will not allow that, they are done here a little at a time.
import {makeMud} from './mud.mjs'
import {makeStrikes} from './strikes.mjs'
const JOBS = {mud: makeMud, strikes: (_, rest) => makeStrikes(rest)}
export const aside = (job, data, rest) => new Promise((ok, no) => { let w = null; const here = () => { w?.terminate(); JOBS[job](data, rest).then(ok, no) }; try { w = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'}); w.onmessage = e => { ok(e.data); w.terminate() }; w.onerror = here; w.postMessage([job, data]) } catch { here() } })
export const run = (job, data) => JOBS[job](data)
