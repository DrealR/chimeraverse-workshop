// The game can classify an observation. An actual account still needs its own verifier.
import {welcome} from './rattle/laws.mjs'
export function greet(named,door,chainWhole){
  return welcome(Number(named===true),2*Number(door===true)+Number(chainWhole===true))
}
