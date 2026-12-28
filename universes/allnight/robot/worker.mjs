// makes the sounds of hitting things beside the page, so nobody waits for them
import {makeStrikes} from './strikes.mjs'
const t = await makeStrikes(); postMessage(t, Object.values(t).flat().map(a => a.buffer))
