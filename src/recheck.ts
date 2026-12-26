import {verifyProof,type SemaphoreProof} from '@semaphore-protocol/core'
import {cases,migration,runLane} from './migration.ts'
import {vaultCuts} from './vault.ts'
import {replayRole} from './mock-role.ts'
import saved from '../evidence/public/bridge.json' with {type:'json'}
const bytes=(s:string)=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
const utf=(s:string)=>new TextEncoder().encode(s)
export async function check(record=saved){
 const source=migration()
 const cuts=vaultCuts(source)
 const now=source.schedule[1]
 const {statement,signature,issuerKey,proof}=record.receipt
 const signed=JSON.parse(statement)
 if(source.B!==record.B||source.tx!==record.tx||source.schedule.join()!==record.schedule.join()||
  signed.service!=='https://role.test'||signed.room!=='club'||signed.policy!=='before-v1'||signed.round!==now||
  signed.expires!==now+100||signed.root!==proof.merkleTreeRoot||proof.merkleTreeDepth!==5||record.trials.length!==3)
  throw Error('Wrong role or archive')
 const decisions=cases(source)
 const results=[]
 for(const [i,decision] of decisions.entries()){
  const t=record.trials[i]
  const run=await runLane(decision,async()=>{
   if(signed.size!==decision.eligible.size)throw Error('Wrong roster')
   const key=await crypto.subtle.importKey('spki',bytes(issuerKey),'Ed25519',false,['verify'])
   if(!await crypto.subtle.verify('Ed25519',key,bytes(signature),utf(statement)))throw Error('Bad statement')
   const scope=await crypto.subtle.digest('SHA-256',utf(JSON.stringify([signed.service,signed.room,'Before migration',now])))
   const decimal=new Uint8Array(scope).reduce((n,b)=>256n*n+BigInt(b),0n).toString()
   if(proof.scope!==decimal||!await verifyProof(proof as SemaphoreProof))throw Error('Invalid Semaphore proof')
   return true
  })
  if(t.kind!==['intersection','control','removed'][i]||t.status!==run.status||t.overlap!==run.overlap||
     t.registrations!==40||![t.requests,t.proofs,t.challenges,t.updates].every(n=>n===run.requests))
   throw Error('Counter mismatch')
  results.push(run)
 }
 if(results.map(v=>v.requests).join()!=='0,1,0'||!results[1].value)throw Error('Missing control')
 const roles=results.map(r=>replayRole(r.value===true,now,signed.expires,proof.nullifier))
 if(roles.some((r,i)=>r.updates!==record.trials[i].updates||r.retried||r.activeAfterOriginalExpiry!==r.renewed)||
    roles[1].expiredAt!==now+100)throw Error('Role mismatch')
 return {source,results,cuts,roles}
}
