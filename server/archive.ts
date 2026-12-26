// A fixed, historical, read-only observation. No per-holder output or query service.
import assert from 'node:assert/strict'
import {decide} from '../src/policy.ts'
import {migration as checkedBoundary,runLane} from '../src/migration.ts'
import {setTimeout as wait} from 'node:timers/promises'
import {parseEventLogs,toEventSelector,zeroAddress} from 'viem'
import {abi,created,migrated,provider,registry,standard,transfer} from './openfour.ts'
import {checkBatch,replay,type Row} from './archive-replay.ts'
const token='0x4b527c9eb6EA4654b068b4050ff9Cb9a5B2e4444'
const creation='0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402'
const migration='0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06'
const A=126580587n,B=126584519n,T=B+1200n
const native=process.argv[2]==='--rounds-rpc'
const rpcLogs=process.argv[3]==='drpc'?'https://bsc.drpc.org':'https://bsc-rpc.publicnode.com'
const three=native||process.argv[2]==='--rounds'
const heights=three?[A,B-1n,B,B+600n,T]:[A,B-1n,B,T]
const portal='https://portal.sqd.dev/datasets/binance-mainnet/finalized-stream'
const rpc=provider(process.env.ARCHIVE_RPC||'https://bnb-mainnet.g.alchemy.com/public')
const headers=provider('https://bsc-dataseed.bnbchain.org')
const start=performance.now()
let step='chain'
async function inspect(){
 const boundaryOnly=process.argv[2]==='--boundary-only'
 assert(process.argv.length===((boundaryOnly||three)?3:2)||(native&&process.argv[3]==='drpc'&&process.argv.length===4))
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
 if(native){
  step='public RPC transfer logs'
  const logs=provider(rpcLogs)
  assert.equal(await logs.getChainId(),56)
  for(let fromBlock=A;fromBlock<=T;fromBlock+=1000n){
   const toBlock=fromBlock+999n>T?T:fromBlock+999n
   const entries=await logs.getLogs({address:token,event:transfer,strict:true,fromBlock,toBlock})
   for(const e of entries){
    assert(!e.removed&&e.blockNumber>=fromBlock&&e.blockNumber<=toBlock)
    if(rows.at(-1)?.header.number!==Number(e.blockNumber))
     rows.push({header:{number:Number(e.blockNumber),hash:e.blockHash},logs:[]})
    const row=rows.at(-1)!
    assert.equal(e.blockHash,row.header.hash)
    row.logs!.push({address:e.address,logIndex:e.logIndex,data:e.data,topics:e.topics})
   }
   await wait(400)
  }
  const last=await logs.getBlock({blockNumber:T})
  assert.equal(last.hash,hashes.at(-1))
  if(rows.at(-1)?.header.number!==Number(T))rows.push({header:{number:Number(T),hash:last.hash}})
 }else for(let page=0;page<8&&query.fromBlock<=query.toBlock;page++){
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
 const at=replay(rows,token,Number(A),Number(T),hashes.at(-1)!)
 const cuts:{height:number,totalSupplyBaseUnits:string,indexedBalances:string,cumulativeTransfers:number}[]=[]
 const sets:Map<string,bigint>[]=[]
 for(const height of three?[B-1n,B+600n,T]:[B-1n,T]){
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
  if(three)sets.push(balances)
  cuts.push({height:Number(height),totalSupplyBaseUnits:String(supply),indexedBalances:'matched',cumulativeTransfers:events})
 }
 step='canonical headers'
 for(const [i,blockNumber] of heights.entries())assert.equal((await headers.getBlock({blockNumber})).hash,hashes[i])
 if(three){
  step='empty enrollment control'
  const source=checkedBoundary()
  assert.equal(source.B,Number(B))
  assert.equal(migration,source.tx)
  assert.equal(core,source.anchor.core)
  assert.equal(m.blockHash,source.anchor.pinnedHash)
  assert.equal(token,source.anchor.token)
  assert.equal(cuts[2].cumulativeTransfers,source.transfers)
  const rounds=source.schedule.map((height,i)=>{
    assert.equal(cuts[i+1].height,height)
    return {height,balances:sets[i+1],enrolled:new Set<string>(),historyValid:true}
  })
  const decision=decide(source.anchor,sets[0],rounds,source.schedule)
  const output=await runLane(decision,async()=>{throw Error('No registered members')})
  assert.equal(output.requests,0)
  assert.equal(output.status,'rejected')
  return {...result,indexMs,cuts,portal:native?rpcLogs:portal,ms:performance.now()-start,
   scope:'Real public balances at three heights with deliberately empty test enrollment. No inference about real holder eligibility or actual chat membership.',
   policy:output,reproduce:native?'node server/archive.ts --rounds-rpc'+(process.argv[3]?' drpc':''):'node server/archive.ts --rounds'}
 }
 return {...result,indexMs,cuts,portal,ms:performance.now()-start,
  scope:'Historical phase and token balances only. Third-party Transfer index reconciled to the archive at both cuts. No enrollment, identity, eligibility or role decision.',
  reproduce:'node server/archive.ts'}
}
try{console.log(JSON.stringify(await inspect(),null,2))}catch(e){console.log(JSON.stringify({result:'inconclusive',step,reason:e instanceof assert.AssertionError?'mismatch':'read unavailable'}));process.exitCode=1}
