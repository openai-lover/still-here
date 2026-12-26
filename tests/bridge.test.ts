import test from 'node:test'
import assert from 'node:assert/strict'
import {migration,runLane,cases} from '../src/migration.ts'
import archived from '../evidence/public/archive.json' with {type:'json'}
import receipt from '../evidence/public/bridge.json' with {type:'json'}
test('Changing a migration hash, phase, registry or snapshot invalidates the run',()=>{
 for(const patch of [{hashes:['x']},{phases:[1,1]},{historicalRegistry:'unknown'},{cuts:[]},{chain:97},{migration:''}])
  assert.throws(()=>migration({...archived,...patch}))
})
test('Only the independent 20-member control may request proof',async()=>{
 const a=migration()
 assert.deepEqual(a.schedule,[126585119,126585719])
 let invoked=0
 for(const [i,decision] of cases(a).entries()){
   const row=await runLane(decision,async()=>++invoked)
   assert.equal(row.requests,[0,1,0][i])
   assert.equal(row.requests,receipt.trials[i].challenges)
   assert.equal(row.requests,receipt.trials[i].updates)
   assert.equal(row.overlap,receipt.trials[i].overlap)
 }
 assert.equal(invoked,1)
})
