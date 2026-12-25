export const policy=Object.freeze({id:'before-v1',chain:56,role:'Before migration',minimum:1n,k:20,schedule:[120,150],expiry:200})
export type Anchor={chain:number,token:string,createdBy:string,core:string,migration?:{token:string,emitter:string,block:number,hash:string},pinnedHash:string}
export type Round={height:number,historyValid:boolean,balances:Map<string,bigint>,enrolled:Set<string>}
export function candidates(pre:Map<string,bigint>,round:Round) {
  return new Set([...round.enrolled].filter(id=>(pre.get(id)??0n)>=policy.minimum&&(round.balances.get(id)??0n)>=policy.minimum))
}
export function decide(anchor:Anchor,pre:Map<string,bigint>,rounds:Round[],schedule:readonly number[]=policy.schedule,previousHolds=0){
  const event=anchor.migration
  const hold=(reason:string)=>({result:'inconclusive' as const,reason,eligible:new Set<string>(),stopNew:previousHolds>=1})
  if(anchor.chain!==policy.chain||!event||event.emitter!==anchor.core||anchor.createdBy!==anchor.core||event.token!==anchor.token||event.hash!==anchor.pinnedHash||event.block>=schedule[0]) return hold('Migration unverified')
  if(rounds.length!==schedule.length||rounds.length<2||rounds.some((r,i)=>r.height!==schedule[i]||!r.historyValid||(i>0&&r.height<=schedule[i-1])))return hold('History incomplete')
  let eligible=candidates(pre,rounds[0])
  for(const r of rounds.slice(1)){
    const allowed=candidates(pre,r)
    eligible=new Set([...eligible].filter(a=>allowed.has(a)))
  }
  return eligible.size<policy.k?{result:'rejected' as const,reason:'Batch paused',eligible,stopNew:previousHolds>=1}:
    {result:'verified' as const,reason:'Proof window open',eligible,stopNew:false}
}
