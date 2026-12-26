// Fixed historical contract reads. No member addresses or transaction authorization.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {parseEventLogs,type Address,type Hex} from 'viem'
import {abi,provider,registry,migrated} from './openfour.ts'
import {migration} from '../src/migration.ts'
import {vaultCuts} from '../src/vault.ts'
import discovery from '../evidence/public/sih.json' with {type:'json'}
const boundary=migration()
const token=boundary.anchor.token as Address
const item=discovery.observations.find(x=>x.standardTag&&x.token===token)!
const vault=item.vault as Address
const reader='https://bnb-mainnet.g.alchemy.com/public'
const blocks='https://bsc-dataseed.bnbchain.org'
const rpc=provider(reader),headers=provider(blocks)
let step='chain and event'
async function measure(){
 const tick=performance.now()
 assert.equal(await headers.getChainId(),56)
 assert.equal(await rpc.getChainId(),56)
 const top=await headers.getBlock({blockTag:'finalized'})
 assert(Number(top.number)>=boundary.B+1200)
 const m=await headers.getTransactionReceipt({hash:boundary.tx as Hex})
 assert.equal(m.status,'success')
 assert.equal(m.blockHash,boundary.anchor.pinnedHash)
 assert.equal(m.blockNumber,BigInt(boundary.B))
 const logs=parseEventLogs({abi:[migrated],strict:true,logs:m.logs.filter(l=>l.address.toLowerCase()===boundary.anchor.core.toLowerCase()&&!l.removed)})
 const filtered=logs.filter(x=>x.args.token===token&&x.args.vault===vault&&x.logIndex===item.migration.log)
 assert.equal(filtered.length,1)
 assert.equal(filtered[0].args.migrateModule,item.migrateModule)
 const cuts=[]
 for(const height of [boundary.B-1,...boundary.schedule]){
  step='historical state '+height
  const blockNumber=BigInt(height)
  const block=await headers.getBlock({blockNumber})
  await wait(1350)
  const [core,phase,supply,held]=await rpc.multicall({blockNumber,allowFailure:false,contracts:[
    {address:registry,abi,functionName:'openFourCore'},
    {address:vault,abi,functionName:'phase'},
    {address:token,abi,functionName:'totalSupply'},
    {address:token,abi,functionName:'balanceOf',args:[vault]}
  ] as const})
  assert.equal(core,boundary.anchor.core)
  assert.equal(phase,height<boundary.B?1:3)
  assert(supply>0n&&held<=supply)
  const check=await rpc.getBlock({blockNumber})
  assert.equal(block.hash,check.hash)
  assert.equal((await headers.getBlock({blockNumber})).hash,block.hash)
  cuts.push({height,hash:block.hash,phase,core,totalSupply:String(supply),vaultUnits:String(held)})
 }
 const record={chain:56,B:boundary.B,eventHash:m.blockHash,tx:boundary.tx,token,vault,reader,blocks,
   observedAt:new Date().toISOString(),finalized:Number(top.number),cuts,ms:Math.round(performance.now()-tick),
   scope:'Historical registry, phase, total supply and vault balance only. No individual holder, enrollment or chat data.'}
 step='saved cut comparison'
 vaultCuts(boundary,record)
 return record
}
try{console.log(JSON.stringify(await measure(),null,2))}
catch(e){console.log(JSON.stringify({status:'inconclusive',step,reason:e instanceof assert.AssertionError?'mismatch':'read unavailable'}));process.exitCode=1}
