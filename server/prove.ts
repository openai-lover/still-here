import {generateKeyPairSync} from 'node:crypto'
import {privateKeyToAccount,generatePrivateKey} from 'viem/accounts'
import {Identity,Group,generateProof} from '@semaphore-protocol/core'
import {Issuer} from './issuer.ts'
import {Roles,scope} from './roles.ts'
import {decide} from '../src/policy.ts'
import {balances,roster,fixtureAnchor} from '../fixtures/rounds.ts'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'renewal-'))
const wallet=Array.from({length:20},()=>privateKeyToAccount(generatePrivateKey()))
const addresses=wallet.map(a=>a.address)
const {publicKey,privateKey}=generateKeyPairSync('ed25519')
const authorized=new Set(addresses)
const start=performance.now()
const rounds=[120,150].map(t=>roster(t,addresses))
const issuers=[]
let identities:Identity[]=[]
for(const r of rounds){
  const issuer=new Issuer(join(dir,'issuer.db'),authorized,fixtureAnchor.token,r.height)
  issuers.push(issuer)
  identities=wallet.map(()=>new Identity())
  for(const [i,w] of wallet.entries()){
    const m=issuer.invite(w.address,identities[i].commitment,100)
    const sig=await w.signMessage({message:m})
    if(i===0)await assert.rejects(issuer.register(m,await wallet[1].signMessage({message:m}),101))
    await issuer.register(m,sig,101)
    if(i===0)await assert.rejects(issuer.register(m,sig,102))
  }
  r.enrolled=issuer.enrolled()
}
const enrollmentMs=performance.now()-start
const batch=decide(fixtureAnchor,balances(addresses),rounds)
assert.equal(batch.result,'verified')
const {statement,signature,members}=issuers[1].publish(batch.eligible,privateKey,200)
const open=()=>new Roles(join(dir,'roles.db'),statement,signature,publicKey,150)
const roles=open(),message=roles.challenge('member',151)
roles.db.prepare('INSERT INTO roles VALUES (?,?,?)').run('member',160,120)
const group=new Group(members.map(BigInt))
const t=performance.now()
const proof=await generateProof(identities[0],group,BigInt(message),BigInt(scope(150)),5)
const proofMs=performance.now()-t
await assert.rejects(roles.renew('other',proof,()=>152))
await assert.rejects(roles.renew('member',{...proof,scope:scope(150,'elsewhere')},()=>152))
await assert.rejects(roles.renew('member',{...proof,merkleTreeRoot:'1'},()=>152))
await assert.rejects(roles.renew('member',proof,()=>198))
const tick=performance.now()
await roles.renew('member',proof,()=>152)
const renewalMs=performance.now()-tick
roles.db.close()
const again=open()
await assert.rejects(again.renew('member',proof,()=>155))
const secondMessage=again.challenge('second',153)
const p2=await generateProof(identities[0],group,BigInt(secondMessage),BigInt(scope(150)),5)
await assert.rejects(again.renew('second',p2,()=>154))
assert.equal(again.active(165),1)
assert.equal(again.active(200),0)
console.log(JSON.stringify({case:'club-local-150',observedAt:new Date().toISOString(),environment:'Local Node with synthetic members',sdk:'Semaphore 4.14.5',members:20,signaturesChecked:40,proof,statement,signature,issuerKey:publicKey.export({format:'pem',type:'spki'}),beforeExpiry:160,afterExpiry:200,activeAt165:again.active(165),activeAt200:again.active(200),enrollmentMs,proofMs,renewalMs,scope:'One local run. No external chat privileges or mainnet balances.'},null,2))
for(const issuer of issuers)issuer.db.close()
again.db.close()
rmSync(dir,{recursive:true,force:true})
process.exit(0)
