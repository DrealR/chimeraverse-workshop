// The sounds are made beside the page while you are already looking at it. If the browser will not allow that, they are made here a little at a time.
import {makeStrikes} from './strikes.mjs'
export const strikes = rest => new Promise((ok, no) => { let w = null, over = false; const here = () => { if (over) return; over = true; w?.terminate(); makeStrikes(rest).then(ok, no) }; try { w = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'}); w.onmessage = e => { if (over) return; over = true; ok(e.data); w.terminate() }; w.onerror = here } catch { here() } })
