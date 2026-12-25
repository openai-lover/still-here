import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash,generateKeyPairSync} from 'node:crypto'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {Issuer} from './issuer.ts'
import {Roles,scope} from './roles.ts'
import {decide} from '../src/policy.ts'
import {fixtureAnchor,balances,roster} from '../fixtures/rounds.ts'
import assert from 'node:assert/strict'
import type {SemaphoreProof} from '@semaphore-protocol/core'
const artifacts=new Map<string,Buffer>()
for(const [ext,hash] of [['wasm','74ee373fc66bf81ca89de52602b555f16ef0e54c0e36e5b69c6e109d146acfb5'],['zkey','a1431c24dc49e98d07d48e7bdacc002875bcb02a799d9156c6aa6bcbe0838926']]){
 const bytes=readFileSync(join(tmpdir(),'snark-artifacts/semaphore/4.13.0/semaphore-5.'+ext))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)
 artifacts.set('/group.'+ext,bytes)
}
const code=(await build({bundle:true,write:false,platform:'browser',minify:true,stdin:{resolveDir:process.cwd(),contents:`
import {Identity,Group,generateProof} from '@semaphore-protocol/core'
const member=new Identity()
window.commitment=member.commitment.toString()
window.prove=(members,message,scope)=>generateProof(member,new Group(members.map(BigInt)),BigInt(message),BigInt(scope),5,{wasm:'/group.wasm',zkey:'/group.zkey'})
`}})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome'})
const browserVersion=browser.version()
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 await page.route('**/*',r=>{
  const {origin,pathname}=new URL(r.request().url())
  if(origin!=='https://device.test')return r.abort()
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script src="/member.js"></script>'})
  if(pathname==='/member.js')return r.fulfill({contentType:'application/javascript',body:code})
  if(artifacts.has(pathname))return r.fulfill({contentType:'application/octet-stream',body:artifacts.get(pathname)!})
  return r.abort()
 })
 await page.goto('https://device.test')
 const commitment=await page.evaluate<string>('window.commitment')
 assert.ok(commitment)
 const {Identity}=await import('@semaphore-protocol/core')
 const wallets=Array.from({length:20},()=>privateKeyToAccount(generatePrivateKey()))
 const addresses=wallets.map(w=>w.address)
 const rows=[roster(120,addresses),roster(150,addresses)]
 const issuer=new Issuer(':memory:',new Set(addresses),fixtureAnchor.token,150)
 for(const [i,w] of wallets.entries()){
  const text=issuer.invite(w.address,i===0?BigInt(commitment):new Identity().commitment,120)
  await issuer.register(text,await w.signMessage({message:text}),121)
 }
 rows[1].enrolled=issuer.enrolled()
 const batch=decide(fixtureAnchor,balances(addresses),rows)
 assert.equal(batch.result,'verified')
 const keys=generateKeyPairSync('ed25519')
 const group=issuer.publish(batch.eligible,keys.privateKey,200)
 const roles=new Roles(':memory:',group.statement,group.signature,keys.publicKey,150)
 const start=performance.now()
 const challenge=roles.challenge('demo',150)
 const proof=await page.evaluate<SemaphoreProof>('window.prove('+JSON.stringify(group.members)+',"'+challenge+'","'+scope(150)+'")')
 const generated=performance.now()
 const outcomes=await Promise.allSettled([roles.renew('demo',proof,()=>153),roles.renew('demo',proof,()=>153)])
 const verified=performance.now()
 assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1)
 assert.equal(roles.active(160),1);assert.equal(roles.active(200),0)
 console.log(JSON.stringify({case:'club-browser-150',observedAt:new Date().toISOString(),browserVersion,
  scope:'In-browser proof with a synthetic prior roster. Local temporary test profile, network intercepted.',members:group.members.length,
  proofAndChallengeMs:generated-start,pairedVerificationMs:verified-generated,parallelOutcomes:outcomes.map(o=>o.status),activeBeforeExpiry:roles.active(160),activeAtExpiry:roles.active(200)},null,2))
 roles.db.close();issuer.db.close()
}finally{await browser.close()}
process.exit(0)
