// Offline local test identities. Prints a public proof and aggregate counters only.
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {privateKeyToAccount,generatePrivateKey} from 'viem/accounts'
import {Identity,Group,generateProof} from '@semaphore-protocol/core'
import {migration,runLane} from '../src/migration.ts'
import {decide} from '../src/policy.ts'
import {balances,roster} from '../fixtures/rounds.ts'
import {Issuer} from './issuer.ts'
import {Roles,scope} from './roles.ts'
const {anchor,schedule,B,tx}=migration()
const [prior,current]=schedule
const {publicKey,privateKey}=generateKeyPairSync('ed25519')
const trials=[]
let receipt
for(const kind of ['intersection','control','removed']){
 const members=Array.from({length:39},()=>privateKeyToAccount(generatePrivateKey()))
 const wallets=members.map(w=>w.address)
 const snapshots=[]
 let signer:Identity|undefined
 const issuers:Issuer[]=[]
 let registrations=0
 for(const height of schedule){
  const offset=kind==='intersection'&&height===current?19:0
  const selected=members.slice(offset,offset+20)
  const allowed=selected.map(w=>w.address)
  const issuer=new Issuer(':memory:',new Set(allowed),anchor.token,height)
  issuers.push(issuer)
  for(const [i,w] of selected.entries()){
   const id=new Identity()
   if(i===0)signer=id
   const message=issuer.invite(w.address,id.commitment,height-2)
   await issuer.register(message,await w.signMessage({message}),height-1)
   registrations++
  }
  snapshots.push({...roster(height,allowed),enrolled:issuer.enrolled()})
 }
 const decision=decide(kind==='removed'?{...anchor,migration:undefined}:anchor,balances(wallets),snapshots,schedule)
 let challenges=0,proofs=0,updates=0
 const result=await runLane(decision,async()=>{
  const {statement,signature,members:leaves}=issuers[1].publish(decision.eligible,privateKey,current+100)
  const roles=new Roles(':memory:',statement,signature,publicKey,current)
  roles.db.prepare('INSERT INTO roles VALUES (?,?,?)').run('control',current+10,prior)
  const message=roles.challenge('control',current)
  challenges++
  const proof=await generateProof(signer!,new Group(leaves.map(BigInt)),BigInt(message),BigInt(scope(current)),5)
  proofs++
  await roles.renew('control',proof,()=>current+1)
  updates=Number(roles.db.prepare('SELECT COUNT(*) AS n FROM roles WHERE round=?').get(current)?.n)
  assert.equal(roles.active(current+11),1)
  assert.equal(roles.active(current+100),0)
  await assert.rejects(roles.renew('control',proof,()=>current+2))
  roles.db.close()
  return {proof,statement,signature,issuerKey:publicKey.export({format:'der',type:'spki'}).toString('base64')}
 })
 if(result.value)receipt=result.value
 for(const issuer of issuers)issuer.db.close()
 const {status,overlap,requests}=result
 trials.push({kind,status,overlap,registrations,requests,challenges,proofs,updates})
}
assert.deepEqual(trials.map(t=>[t.requests,t.challenges,t.proofs,t.updates]),[[0,0,0,0],[1,1,1,1],[0,0,0,0]])
assert.deepEqual(trials.map(t=>t.status),['rejected','verified','inconclusive'])
console.log(JSON.stringify({observedAt:new Date().toISOString(),scope:'Recorded BSC migration, simulated rosters and balances. Local test roles only. Clock ticks use block numbers.',B,tx,schedule,trials,receipt},null,2))
process.exit(0)
