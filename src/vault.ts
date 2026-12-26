import type {Source} from './migration.ts'
import archive from '../evidence/public/archive.json' with {type:'json'}
import discovery from '../evidence/public/sih.json' with {type:'json'}
import saved from '../evidence/public/vault-cuts.json' with {type:'json'}

// This validates one fixed, archived measurement. It is not a new RPC read.
export function vaultCuts(source:Source,record=saved){
 const {anchor,B,schedule}=source
 const item=discovery.observations.find(x=>x.token===anchor.token&&x.standardTag)
 const hashes=[archive.hashes[1],'0xe7ea806f8a54aaa94106771dbe221c1777ff9da4b61ba7f2099c24df8fd32525',archive.hashes[3]]
 if(!item||record.chain!==56||record.B!==B||record.eventHash!==anchor.pinnedHash||
    record.tx!==source.tx||record.token!==anchor.token||record.vault!==item.vault||
    !Number.isSafeInteger(record.finalized)||record.finalized<schedule[1]||record.cuts.length!==3)
  throw Error('Wrong migration')
 return record.cuts.map((r,i)=>{
  if(r.height!==[B-1,...schedule][i]||r.hash!==hashes[i]||r.phase!==[1,3,3][i]||
    r.core!==anchor.core||r.totalSupply!==archive.cuts[0].totalSupplyBaseUnits||
    r.vaultUnits!==(i===0?'210417875169188923634168603':'0'))throw Error('Unmatched vault observation')
  const supply=BigInt(r.totalSupply),held=BigInt(r.vaultUnits)
  return {height:r.height,phase:r.phase,share:Number((held*10000n+supply/2n)/supply)/100}
 })
}
