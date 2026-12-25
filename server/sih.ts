// Public observation only. Never use this output as a membership or issuance decision.
// Discovery: SIH Monitor -> PoolKey -> Core.tokens -> SQD. All event checks use BSC receipts.
import assert from 'node:assert/strict'
import {parseAbi,parseEventLogs,zeroAddress} from 'viem'
import {abi,created,migrated,provider,registry,standard} from './openfour.ts'

const monitor='0xB10715a584F2AEcF7A6222e41200c1f34401614c'
const manager='0xE1cE0c4f28B2793940200D57e6C488735F47ADaF'
const pool='0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b'
const sih=parseAbi([
 'function getPools() view returns(bytes32[])',
 'function poolIdToPoolKey(bytes32) view returns(address,address,address,address,uint24,bytes32)',
 'function stockOfToken(address) view returns(address)',
 'function untaxed(address) view returns(bool)'
])
const cases=[
 {token:'0x4b527c9eb6EA4654b068b4050ff9Cb9a5B2e4444',creation:'0x5399df9c491fe9bb43cbb048ba5bc3290e574185d5954f571dfc690204da2402',migration:'0x9710aca89949f83969a0b62c68a9d3a0ca3963a218f82d02042d355630a75c06',isStandard:true},
 {token:'0xE433b865fFe403Aa017d3A4fFd500b5Af8C6fFff',creation:'0xd1b9bdbd3111d9c95ffbd51c411acafae2d90959e79e3583abe0ee11bd299dd3',migration:'0x00c1352bf30ba1f32b53c916e63446a6b03f7f924a080ae2a7cb2b393ebf2030',isStandard:false}
] as const
const current=provider(process.env.BSC_RPC)
const archive=provider(process.env.ARCHIVE_RPC||'https://bsc-dataseed.bnbchain.org')
async function inspect(){
 const start=performance.now()
 assert.equal(await current.getChainId(),56)
 assert.equal(await archive.getChainId(),56)
 const tip=await current.getBlock({blockTag:'finalized'})
 const blockNumber=tip.number
 const core=await current.readContract({address:registry,abi,functionName:'openFourCore',blockNumber})
 assert.notEqual(core,zeroAddress)
 const ids=await current.readContract({address:monitor,abi:sih,functionName:'getPools',blockNumber})
 const observations=[]
 for(const {token,creation,migration,isStandard} of cases){
  const a=await archive.getTransactionReceipt({hash:creation})
  const b=await archive.getTransactionReceipt({hash:migration})
  const A=a.blockNumber,B=b.blockNumber
  assert(A<B && B<=blockNumber)
  for(const r of [a,b]){
   assert.equal(r.status,'success')
   assert.equal((await archive.getBlock({blockNumber:r.blockNumber})).hash,r.blockHash)
  }
  const select=(receipt:typeof a)=>receipt.logs.filter(l=>l.address.toLowerCase()===core.toLowerCase()&&!l.removed)
  const starts=parseEventLogs({abi:[created],logs:select(a),strict:true}).filter(l=>l.args.token===token)
  const moves=parseEventLogs({abi:[migrated],logs:select(b),strict:true}).filter(l=>l.args.token===token)
  assert.equal(starts.length,1)
  assert.equal(moves.length,1)
  const c=starts[0].args,m=moves[0].args
  assert.equal(c.vault,m.vault)
  assert.equal(c.presetId,m.presetId)
  assert.equal(c.migrateModule,m.migrateModule)
  assert.equal(c.encodedTags.slice(0,4),'0x01')
  const tag='0x'+c.encodedTags.slice(4,20)
  assert.equal(tag===standard,isStandard)
  const id=m.encodedMigratedData
  assert(ids.includes(id))
  const [x,y,hook,pm]=await current.readContract({address:pool,abi:sih,functionName:'poolIdToPoolKey',args:[id],blockNumber})
  assert.equal(pm,pool)
  const stock=await current.readContract({address:manager,abi:sih,functionName:'stockOfToken',args:[token],blockNumber})
  assert.notEqual(stock,zeroAddress)
  assert((x===token&&y===stock)||(y===token&&x===stock))
  const untaxed=await current.readContract({address:manager,abi:sih,functionName:'untaxed',args:[token],blockNumber})
  assert.equal(untaxed,isStandard)
  const phase=await current.readContract({address:c.vault,abi,functionName:'phase',blockNumber})
  assert.equal(phase,3)
  async function historical(height:bigint){
   try{
    const earlier=await archive.readContract({address:registry,abi,functionName:'openFourCore',blockNumber:height})
    return earlier===core?'matched':'different'
   }catch{return 'inconclusive'}
  }
  const atCreation=await historical(A),atMigration=await historical(B)
  assert(atCreation!=='different'&&atMigration!=='different')
  observations.push({token,tag,standardTag:isStandard,preset:String(m.presetId),vault:c.vault,migrateModule:c.migrateModule,
   creation:{tx:creation,height:Number(A),hash:a.blockHash,log:starts[0].logIndex},
   migration:{tx:migration,height:Number(B),hash:b.blockHash,log:moves[0].logIndex,version:m.migratedDataVersion},
   historicalRegistry:{atCreation,atMigration},finalizedState:{phase,untaxed,poolId:id,stock,hook},
   candidateCutoff:isStandard?Number(B-1n):null,
   qualification:isStandard?'Unverified. Requires full archive checks and registration.':'Excluded. Nonstandard token tag.'})
 }
 assert.equal((await current.getBlock({blockNumber})).hash,tip.hash)
 return {id:'openfour-56-sih',chain:56,observedAt:new Date().toISOString(),finalizedHeight:Number(blockNumber),finalizedHash:tip.hash,
  registry,core,monitor,manager,pool,observations,ms:performance.now()-start,
  scope:'Historical TokenCreated and MigrateExecuted receipts from the address returned by the current registry. The pool, phase and tax reads are at the finalized observation height. No historical balance, enrollment, cohort or badge claim.',
  reference:'https://github.com/four-meme-community/openfour-docs/blob/079a45e9c3358c9f357c84f336c7d915c9f0e9fc/docs/mechanisms/4stock-to-bstock-SIH.md',
  reproduce:'node server/sih.ts'}
}
try{console.log(JSON.stringify(await inspect(),null,2))}
catch(e){console.error(e instanceof assert.AssertionError?'Receipt or state mismatch':'RPC unavailable or malformed response');process.exitCode=1}
