// A fixed, historical, read-only observation. No per-holder output or query service.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {parseEventLogs,toEventSelector,zeroAddress} from 'viem'
import {abi,created,migrated,provider,registry,standard,transfer} from './openfour.ts'
import {checkBatch,replay,type Row} from './archive-replay.ts'
const token='0x4b527c9eb6EA4654b068b4050ff9Cb9a5B2e4444'
const creation='0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402'
const migration='0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06'
const A=126580587n,B=126584519n,T=B+1200n
const heights=[A,B-1n,B,T]
const portal='https://portal.sqd.dev/datasets/binance-mainnet/finalized-stream'
const rpc=provider(process.env.ARCHIVE_RPC||'https://bnb-mainnet.g.alchemy.com/public')
const headers=provider('https://bsc-dataseed.bnbchain.org')
const start=performance.now()
let step='chain'
async function inspect(){
 const boundaryOnly=process.argv[2]==='--boundary-only'
 assert(process.argv.length===(boundaryOnly?3:2))
 assert.equal(await headers.getChainId(),56)
 assert.equal(await rpc.getChainId(),56)
 const finalized=await headers.getBlock({blockTag:'finalized'})
 assert(finalized.number>T)
 const hashes=[]
 for(const blockNumber of heights)hashes.push((await headers.getBlock({blockNumber})).hash)
 const a=await headers.getTransactionReceipt({hash:creation}),m=await headers.getTransactionReceipt({hash:migration})
 assert.equal(a.status,'success')
 assert.equal(m.status,'success')
 assert.equal(a.blockHash,hashes[0])
 assert.equal(m.blockHash,hashes[2])
 step='registry'
 async function readCore(blockNumber:bigint){
  await wait(500)
  return rpc.readContract({address:registry,abi,functionName:'openFourCore',blockNumber})
 }
 const core=await readCore(A)
 assert.equal(core,await readCore(B))
 assert.notEqual(core,zeroAddress)
 const select=(receipt:typeof a)=>receipt.logs.filter(l=>l.address.toLowerCase()===core.toLowerCase()&&!l.removed)
 const births=parseEventLogs({abi:[created],logs:select(a),strict:true}).filter(e=>e.args.token===token)
 const moves=parseEventLogs({abi:[migrated],logs:select(m),strict:true}).filter(e=>e.args.token===token)
 assert.equal(births.length,1)
 assert.equal(moves.length,1)
 const c=births[0].args,b=moves[0].args
 assert.equal(c.vault,b.vault)
 assert.equal(c.presetId,b.presetId)
 assert.equal(c.migrateModule,b.migrateModule)
 assert.equal(c.encodedTags.slice(0,20),'0x01'+standard.slice(2))
 step='phase'
 const phases=[]
 for(const blockNumber of [B-1n,B]){
  await wait(500)
  phases.push(await rpc.readContract({address:c.vault,abi,functionName:'phase',blockNumber}))
 }
 assert.deepEqual(phases,[1,3])
 const result={chain:56,core,token,creation,migration,heights:heights.map(Number),hashes,phases,
  historicalRegistry:'matched at A and B',finalizedHeight:Number(finalized.number),observedAt:new Date().toISOString(),boundaryMs:performance.now()-start}
 if(boundaryOnly){
  step='canonical headers'
  for(const [i,blockNumber] of heights.entries())assert.equal((await headers.getBlock({blockNumber})).hash,hashes[i])
  return {...result,scope:'Event boundary only. No transfers or balances checked.',reproduce:'node server/archive.ts --boundary-only'}
 }
 step='indexed transfers'
 const indexStart=performance.now()
 const query={type:'evm',fromBlock:Number(A),toBlock:Number(T),fields:{block:{number:true,hash:true},log:{address:true,topics:true,data:true,logIndex:true}},logs:[{address:[token.toLowerCase()],topic0:[toEventSelector(transfer)]}]}
 const rows:Row[]=[]
 for(let page=0;page<8&&query.fromBlock<=query.toBlock;page++){
  if(page>0)await wait(3000)
  const res=await fetch(portal,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(query),signal:AbortSignal.timeout(20000)})
  if(!res.ok){
   step='index HTTP '+res.status
   throw Error('Index unavailable')
  }
  const part:Row[]=(await res.text()).trim().split('\n').map(r=>JSON.parse(r))
  const end=part.at(-1)?.header.number
  assert(end!==undefined&&end>=query.fromBlock&&end<=query.toBlock)
  rows.push(...part)
  query.fromBlock=end+1
 }
 const indexMs=performance.now()-indexStart
 const at=replay(rows,token,Number(A),Number(T),hashes[3])
 const cuts=[]
 for(const height of [B-1n,T]){
  step='transfer replay'
  const {balances,supply,events}=at(Number(height))
  step='supply'
  assert.equal([...balances.values()].reduce((a,b)=>a+b,0n),supply)
  await wait(700)
  assert.equal(await rpc.readContract({address:token,abi,functionName:'totalSupply',blockNumber:height}),supply)
  step='balance reconciliation'
  const wallets=[...balances.keys()]
  for(let i=0;i<wallets.length;i+=100){
   await wait(950)
   const slice=wallets.slice(i,i+100)
   const values=await rpc.multicall({blockNumber:height,batchSize:0,allowFailure:false,
    contracts:slice.map(addr=>({address:token,abi,functionName:'balanceOf',args:[addr]} as const))})
   checkBatch(balances,slice,values)
  }
  cuts.push({height:Number(height),totalSupplyBaseUnits:String(supply),indexedBalances:'matched',cumulativeTransfers:events})
 }
 step='canonical headers'
 for(const [i,blockNumber] of heights.entries())assert.equal((await headers.getBlock({blockNumber})).hash,hashes[i])
 return {...result,indexMs,cuts,portal,ms:performance.now()-start,
  scope:'Historical phase and token balances only. Third-party Transfer index reconciled to the archive at both cuts. No enrollment, identity, eligibility or role decision.',
  reproduce:'node server/archive.ts'}
}
try{console.log(JSON.stringify(await inspect(),null,2))}catch(e){console.log(JSON.stringify({result:'inconclusive',step,reason:e instanceof assert.AssertionError?'mismatch':'read unavailable'}));process.exitCode=1}
