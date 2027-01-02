// Adapted from GAME-BABYLON-CAMPAIGN-009. Project milestones from the real
// build instead of maintaining an independent event log, balance or roster.
import {key,read} from './route.js'
import {lot,parts} from './lot.js'
export function brief(raw){
 const a=JSON.parse(raw),story=a?.story??0
 const state=a?.lot05B!==undefined||a?.n===15?lot(raw):null
 const stage=state?15:read(raw)
 const title=stage<4?'I · Bootstrap · Enclose Hall 04A':stage<12?'I · First light · Commission 04A':
  !story?'I · Perimeter · Clear both waves at 04A':
  stage<15?'I · Defense logged · Unlock 05B at Hall 04':
  story===1?'II · Travel to 05B via town map · +900 cr':
  state.list.length<41?'II · Expansion · '+state.list.length+'/41 · Arrival paid 900 cr':
  state.installed<4?'III · Rack A · '+(state.installed===3&&!state.paid?'Collect cycle 2':parts[state.installed][0])+(story===2?' · Finish for 1,750 cr':' · Bonus paid'):
  'III · Matrix online · 1,750 cr bonus paid'
 return {stage,story,title}
}
// Only called after a completed two-wave run or proximity to the expansion.
export function record(storage,raw,event){
 const {stage,story}=brief(raw)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 let next=story
 if(event==='secured'&&stage>=12)next=Math.max(story,1)
 else if(event==='arrival'&&stage===15&&story)next=Math.max(story,lot(raw).installed===4?3:2)
 else throw Error('Not eligible')
 if(story===next)return raw
 const data=JSON.parse(raw)
 if(next===3&&!data.hardware?.[1])throw Error('Missing cycle')
 const {supply,rush,stock,rackB,grid,backup,distribution,upgrade,dispatch,fabric,...build}=data
 const out=JSON.stringify({...build,story:next,supply,rush,stock,rackB,grid,backup,distribution,upgrade,dispatch,fabric})
 brief(out)
 storage.setItem(key,out)
 return out
}
