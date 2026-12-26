// Reconstruct a saved synthetic challenge in an isolated in-memory SQLite DB.
// No new account, signing, external service, or live role is used.
import assert from 'node:assert/strict'
import {createPublicKey} from 'node:crypto'
import type {SemaphoreProof} from '@semaphore-protocol/core'
import {check} from '../src/recheck.ts'
import saved from '../evidence/public/bridge.json' with {type:'json'}
import {Roles} from './roles.ts'
const {source,roles,results}=await check()
const [prior,now]=source.schedule
const {signature,statement,issuerKey,proof}=saved.receipt
const key=createPublicKey({format:'der',type:'spki',key:Buffer.from(issuerKey,'base64')})
const badges=new Roles(':memory:',statement,signature,key,now)
const p=proof as SemaphoreProof
const session='local-control'
badges.db.prepare('INSERT INTO roles VALUES(?,?,?)').run(session,now+10,prior)
const seed=()=>badges.db.prepare('INSERT INTO challenges VALUES(?,?,?)').run(p.message,session,now+45)
seed()
await assert.rejects(badges.renew('different-session',p,()=>now+1),/Wrong session/)
assert.equal(badges.active(now+11),0)
await badges.renew(session,p,()=>now+1)
await assert.rejects(badges.renew(session,p,()=>now+2),/Wrong session/)
seed() // negative test for an accidentally duplicated challenge
await assert.rejects(badges.renew(session,p,()=>now+3),/UNIQUE constraint failed: used.scope, used.tag/)
await assert.rejects(badges.renew(session,p,()=>now+100),/Invalid proof, scope or period/)
const changes=Number(badges.db.prepare('SELECT COUNT(*) AS n FROM roles WHERE round=?').get(now)?.n)
assert.equal(changes,roles[1].updates)
const active=[11,99,100].map(t=>badges.active(now+t))
assert.deepEqual(active,[1,1,0])
badges.db.close()
console.log(JSON.stringify({measuredAt:new Date().toISOString(),scope:'Local SQLite test only. Reconstructed synthetic challenge and stored proof. No chat service.',
 eventBlock:source.B,round:now,requests:results.map(r=>r.requests),updates:changes,
 rejected:['wrong session','consumed challenge','duplicate nullifier with restored challenge','expired round'],
 offsets:[11,99,100],active},null,2))
process.exit(0)
