import {run} from './aside.mjs'
onmessage = async e => postMessage(await run(...e.data))
