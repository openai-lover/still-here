import {readFileSync} from 'node:fs'
import {verify} from 'node:crypto'
import {verifyProof} from '@semaphore-protocol/core'
import {scope} from './roles.ts'
import {decide} from '../src/policy.ts'
import {fixtureAnchor,pre,rounds,independent} from '../fixtures/rounds.ts'
const evidence=JSON.parse(readFileSync(process.argv[2]||'evidence/public/proof.json','utf8'))
const rejected=decide(fixtureAnchor,pre,rounds),control=decide(fixtureAnchor,pre,independent)
let result='inconclusive',reason='Missing proof, local membership or issuer statement'
try{
 if(evidence.proof&&evidence.statement&&control.result==='verified'){
 const {proof,statement,signature,issuerKey}=evidence,r=JSON.parse(statement)
 const valid=evidence.case==='club-local-150'&&evidence.environment==='Local Node with synthetic members'&&
  r.service==='https://role.test'&&r.room==='club'&&r.policy==='before-v1'&&r.round===150&&r.expires===200&&r.size===control.eligible.size&&
  verify(null,Buffer.from(statement),issuerKey,Buffer.from(signature,'base64'))&&proof.merkleTreeRoot===r.root&&
  proof.scope===scope(r.round)&&proof.merkleTreeDepth===5&&await verifyProof(proof)
 result=valid?'verified':'rejected'
 reason=valid?'Local Semaphore proof and signed test roster agree. No real migration asserted.':'Wrong case, scope, issuer record or group proof'
 }
}catch{result='rejected';reason='Malformed record'}
console.log(JSON.stringify({result,reason,intersection:rejected.eligible.size,batch:rejected.reason,withoutEvent:decide({...fixtureAnchor,migration:undefined},pre,independent).reason,mainnet:'inconclusive'},null,2))
process.exit(result==='verified'?0:1)
