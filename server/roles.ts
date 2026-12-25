import {verify,randomBytes,createHash,type KeyObject} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {verifyProof,type SemaphoreProof} from '@semaphore-protocol/core'
import {policy} from '../src/policy.ts'
export const scope=(round:number,room='club')=>BigInt('0x'+createHash('sha256').update(JSON.stringify(['https://role.test',room,policy.role,round])).digest('hex')).toString()
export class Roles {
 db:DatabaseSync
 root:string
 round:number
 expires:number
 constructor(path:string,statement:string,signature:string,key:KeyObject,expectedRound:number){
   const r=JSON.parse(statement)
   if(!verify(null,Buffer.from(statement),key,Buffer.from(signature,'base64'))||r.policy!==policy.id||r.service!=='https://role.test'||r.room!=='club'||r.round!==expectedRound||r.size<policy.k)throw Error('Invalid issuer record')
   this.root=r.root;this.round=r.round;this.expires=r.expires
   this.db=new DatabaseSync(path)
   this.db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS used(scope TEXT,tag TEXT,PRIMARY KEY(scope,tag)); CREATE TABLE IF NOT EXISTS challenges(message TEXT PRIMARY KEY,session TEXT,expires INTEGER); CREATE TABLE IF NOT EXISTS roles(session TEXT PRIMARY KEY,expires INTEGER,round INTEGER)')
 }
 challenge(session:string,now:number){
   if(!session||now>=this.expires)throw Error('Role window closed')
   const message=BigInt('0x'+randomBytes(24).toString('hex')).toString()
   this.db.prepare('INSERT INTO challenges VALUES (?,?,?)').run(message,session,now+45)
   return message
 }
 async renew(session:string,p:SemaphoreProof,clock:()=>number) {
   if(p.merkleTreeRoot!==this.root||p.scope!==scope(this.round)||clock()>=this.expires||!await verifyProof(p))throw Error('Invalid proof, scope or period')
   this.db.exec('BEGIN IMMEDIATE')
   try {
     const now=clock()
     if(now>=this.expires||!this.db.prepare('DELETE FROM challenges WHERE session=? AND message=? AND expires>?').run(session,p.message,now).changes)throw Error('Wrong session or expired challenge')
     this.db.prepare('INSERT INTO used VALUES (?,?)').run(p.scope,p.nullifier)
     if(!this.db.prepare('INSERT INTO roles VALUES (?,?,?) ON CONFLICT(session) DO UPDATE SET expires=excluded.expires,round=excluded.round WHERE roles.round<excluded.round')
       .run(session,this.expires,this.round).changes)throw Error('Already renewed')
     this.db.exec('COMMIT')
   }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 active(now:number){return Number(this.db.prepare('SELECT count(*) AS total FROM roles WHERE expires>?').get(now)?.total)}
}
