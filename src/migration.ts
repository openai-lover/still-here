import archive from '../evidence/public/archive.json' with {type:'json'}
import boundary from '../evidence/public/boundary.json' with {type:'json'}
import discovery from '../evidence/public/sih.json' with {type:'json'}
import {decide,type Anchor,type Round} from './policy.ts'
import {pre,rounds,independent} from '../fixtures/rounds.ts'

// Compare a saved event, a phase check and a transfer replay. These are
// independent observations of one token, not live reads or authenticated feeds.
export function migration(a=archive,b=boundary,d=discovery){
 const item=d.observations.find(x=>x.token===a.token&&x.standardTag)
 if(!item)throw Error('No standard token')
 const event=item.migration,B=event.height
 if(![a,b].every(x=>x.chain===56&&x.core===d.core&&x.token===item.token&&x.migration===event.tx&&
  x.creation===item.creation.tx&&x.historicalRegistry==='matched at A and B'&&x.finalizedHeight>=B+1200&&
  x.heights.join() === [item.creation.height,B-1,B,B+1200].join()&&x.phases.join()==='1,3'&&
  x.hashes.length===4&&x.hashes[0]===item.creation.hash&&x.hashes[2]===event.hash&&
  x.hashes.every((h,i)=>/^0x[a-f0-9]{64}$/.test(h)&&h===b.hashes[i]))||
  d.chain!==56||event.log!==50||event.version!==2||a.cuts.length!==2||
  !a.cuts.every((x,i)=>x.indexedBalances==='matched'&&x.height===[B-1,B+1200][i]&&
   x.cumulativeTransfers===[2885,3798][i]&&BigInt(x.totalSupplyBaseUnits)>0n))throw Error('Unmatched archive')
 const anchor:Anchor={chain:a.chain,core:a.core,createdBy:d.core,token:a.token,pinnedHash:b.hashes[2],
  migration:{block:B,token:item.token,hash:event.hash,emitter:d.core}}
 return {anchor,B,schedule:[B+600,B+1200],transfers:a.cuts[1].cumulativeTransfers,tx:event.tx}
}
export type Source=ReturnType<typeof migration>
export function cases(source:Source){
 const {anchor,schedule}=source
 const atHeights=(input:Round[])=>input.map((r,i)=>({...r,height:schedule[i]}))
 return [
  decide(anchor,pre,atHeights(rounds),schedule),
  decide(anchor,pre,atHeights(independent),schedule),
  decide({...anchor,migration:undefined},pre,atHeights(independent),schedule)
 ]
}
export async function runLane<T>(decision:ReturnType<typeof decide>,request:()=>Promise<T>){
 let requests=0
 const get=async()=>{requests++;return await request()}
 const value=decision.result==='verified'?await get():null
 return {status:decision.result,overlap:decision.eligible.size,requests,value}
}
