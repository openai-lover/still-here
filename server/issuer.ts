import {randomBytes,sign,type KeyObject} from 'node:crypto'
import {verifyMessage,type Address,type Hex} from 'viem'
import {Group} from '@semaphore-protocol/core'
import {DatabaseSync} from 'node:sqlite'
import {policy} from '../src/policy.ts'
export const registrationDomain='https://issuer.test'
export class Issuer {
  db:DatabaseSync
  eligible:Set<string>
  token:string
  round:number
  constructor(path:string,eligible:Set<string>,token:string,round:number) {
    this.db=new DatabaseSync(path)
    this.db.exec('CREATE TABLE IF NOT EXISTS registrations(epoch TEXT,address TEXT,commitment TEXT,PRIMARY KEY(epoch,address),UNIQUE(epoch,commitment)); CREATE TABLE IF NOT EXISTS nonces(message TEXT PRIMARY KEY,expires INTEGER)')
    this.eligible=eligible
    this.token=token
    this.round=round
  }
  get epoch(){return [policy.id,policy.chain,this.token,this.round].join('/')}
  invite(address:Address,commitment:bigint,now:number){
    if(!this.eligible.has(address)||commitment<=0n)throw Error('Wallet must qualify at both snapshots')
    const message=JSON.stringify([registrationDomain,this.epoch,address,commitment.toString(),now+60,randomBytes(24).toString('hex')])
    this.db.prepare('INSERT INTO nonces VALUES (?,?)').run(message,now+60)
    return message
  }
  async register(message:string,signature:Hex,now:number){
    const [domain,epoch,address,commitment,until]=JSON.parse(message)
    if(domain!==registrationDomain||epoch!==this.epoch||now>=until||!this.eligible.has(address)||!await verifyMessage({address,message,signature}))throw Error('Unauthorized registration')
    this.db.exec('BEGIN IMMEDIATE')
    try {
      if(!this.db.prepare('DELETE FROM nonces WHERE message=? AND expires>?').run(message,now).changes)throw Error('Nonce already used')
      this.db.prepare('INSERT INTO registrations VALUES (?,?,?)').run(epoch,address,commitment)
      this.db.exec('COMMIT')
    }catch(e){this.db.exec('ROLLBACK'); throw e}
  }
  enrolled(){return new Set(this.db.prepare('SELECT address FROM registrations WHERE epoch=?').all(this.epoch).map(r=>String(r.address)))}
  publish(common:Set<string>,key:KeyObject,expires:number){
    if(common.size<policy.k)throw Error('Batch paused')
    const members=this.db.prepare('SELECT address,commitment FROM registrations WHERE epoch=?').all(this.epoch)
       .filter(r=>common.has(String(r.address))).map(r=>String(r.commitment)).sort()
    if(members.length!==common.size)throw Error('Incomplete membership')
    const group=new Group(members.map(BigInt))
    const statement=JSON.stringify({service:'https://role.test',room:'club',policy:policy.id,round:this.round,expires,root:group.root.toString(),size:members.length})
    return {statement,signature:sign(null,Buffer.from(statement),key).toString('base64'),members}
  }
}
