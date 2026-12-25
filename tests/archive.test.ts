import test from 'node:test'
import assert from 'node:assert/strict'
import {pad,toHex,toEventSelector,zeroAddress,type Address} from 'viem'
import {checkBatch,replay,type Row} from '../server/archive-replay.ts'
import {transfer} from '../server/openfour.ts'
import observation from '../evidence/public/archive.json' with {type:'json'}
import earlier from '../evidence/public/sih.json' with {type:'json'}

const token=pad('0x11',{size:20}),left=pad('0x22',{size:20}),right=pad('0x33',{size:20})
function row(height:number,from:Address,to:Address,value:number):Row{
 return {header:{number:height,hash:'block'+height},logs:[{address:token,logIndex:1,
  topics:[toEventSelector(transfer),pad(from),pad(to)],data:toHex(value,{size:32})}]}
}
const source=()=>[row(1,zeroAddress,left,30),row(2,left,right,7),row(3,right,zeroAddress,3)]
const load=(rows:Row[])=>replay(rows,token,1,3,'block3')
test('The B−1 snapshot excludes a transfer in B. Burns change final supply.',()=>{
 const at=load(source())
 const first=at(1),last=at(3)
 assert.equal(first.balances.get(left),30n)
 assert(!first.balances.has(right))
 assert.equal(last.supply,27n)
 checkBatch(last.balances,[left,right],[23n,4n])
 assert.throws(()=>checkBatch(last.balances,[left,right],[23n]))
 assert.throws(()=>checkBatch(last.balances,[left,right],[22n,5n]))
 assert.throws(()=>at(2))
})
test('Refuse duplicate and unordered events, wrong token, missing mint, changed header or partial stream',()=>{
 for(const modify of [
  (r:Row[])=>r[1].logs!.push(r[1].logs![0]),
  (r:Row[])=>r.splice(1,0,r[0]),
  (r:Row[])=>r[1].logs![0].address=right,
  (r:Row[])=>r.shift(),
  (r:Row[])=>r[2].header.hash='fork',
  (r:Row[])=>r.pop()
 ]){
  const rows=source()
  modify(rows)
  assert.throws(()=>load(rows)(3))
 }
})
test('Historical evidence agrees with the independent standard SIH transaction record',()=>{
 const same=earlier.observations.find(item=>item.token===observation.token)
 assert(same?.standardTag)
 assert.equal(same.creation.tx,observation.creation)
 assert.equal(same.migration.tx,observation.migration)
 assert.equal(same.migration.hash,observation.hashes[2])
 const B=same.migration.height
 assert.deepEqual(observation.heights,[same.creation.height,B-1,B,B+1200])
 assert.deepEqual(observation.phases,[1,3])
 assert.deepEqual(observation.cuts.map(c=>c.height),[B-1,B+1200])
 assert(observation.cuts.every(c=>c.indexedBalances==='matched'))
 assert.equal(observation.cuts[1].cumulativeTransfers,3798)
 assert(!('wallets' in observation))
})
