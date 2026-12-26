import test from 'node:test'
import assert from 'node:assert/strict'
import {migration} from '../src/migration.ts'
import {vaultCuts} from '../src/vault.ts'
import {replayRole} from '../src/mock-role.ts'
import saved from '../evidence/public/vault-cuts.json' with {type:'json'}

test('The vault series uses the original B−1 and both renewal cuts',()=>{
 const source=migration()
 assert.deepEqual(vaultCuts(source),[
   {height:126584518,phase:1,share:21.04},
   {height:126585119,phase:3,share:0},
   {height:126585719,phase:3,share:0}
 ])
 for(const patch of [{chain:97},{vault:''},{token:''},{tx:''},{eventHash:''},{B:saved.B+1},
  {finalized:source.schedule[1]-1},{cuts:saved.cuts.slice(1)}])
   assert.throws(()=>vaultCuts(source,{...saved,...patch}))
 for(const patch of [{hash:saved.cuts[0].hash},{height:saved.B},{phase:1},{core:''},{totalSupply:'1'},{vaultUnits:'1'}]){
  const record=structuredClone(saved)
  Object.assign(record.cuts[1],patch)
  assert.throws(()=>vaultCuts(source,record))
 }
})

test('Only verified, unexpired proof can extend a simulated chat badge once',()=>{
 assert.deepEqual(replayRole(true,100,200,'example'),{
  updates:1,renewed:true,retried:false,activeAfterOriginalExpiry:true,expiredAt:200
 })
 for(const r of [replayRole(false,100,200,'example'),replayRole(true,100,101,'example')]){
  assert.equal(r.activeAfterOriginalExpiry,false)
  assert.equal(r.updates,0)
  assert.equal(r.expiredAt,110)
 }
})

test('SQLite enforces session, expiry, one-use challenge and one-use proof',async()=>{
 const {execFileSync}=await import('node:child_process')
 const report=JSON.parse(execFileSync(process.execPath,['server/rehearse.ts'],{encoding:'utf8',timeout:30000}))
 assert.deepEqual(report.requests,[0,1,0])
 assert.equal(report.updates,1)
 assert.deepEqual(report.active,[1,1,0])
 assert.equal(report.rejected.length,4)
})
