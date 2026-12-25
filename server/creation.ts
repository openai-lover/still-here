import {provider,registry,abi,created,standard} from './openfour.ts'
import {parseEventLogs} from 'viem'
// A discovery candidate in the public archive. Only a successful canonical receipt is evidence.
const hash='0xab2a8b8f68ef32344bf8879774cef61ce5dc40357bfd3889170d986b22ba85a6'
const c=provider(process.env.BSC_RPC),archive=provider(process.env.ARCHIVE_RPC||'https://bsc-dataseed.bnbchain.org')
const start=performance.now()
try {
 if(await c.getChainId()!==56||await archive.getChainId()!==56)throw Error('Unexpected network')
 const finalized=await c.getBlock({blockTag:'finalized'})
 const core=await c.readContract({address:registry,abi,functionName:'openFourCore',blockNumber:finalized.number})
 const receipt=await archive.getTransactionReceipt({hash})
 const block=await archive.getBlock({blockNumber:receipt.blockNumber})
 if(receipt.status!=='success'||block.hash!==receipt.blockHash||receipt.blockNumber>finalized.number)throw Error('Creation not canonical')
 const list=parseEventLogs({abi:[created],logs:receipt.logs.filter(l=>l.address.toLowerCase()===core.toLowerCase()),strict:true})
 if(list.length!==1)throw Error('Ambiguous creation')
 const {token,vault,encodedTags,presetId,migrateModule,tokenModule}=list[0].args
 if('0x'+encodedTags.slice(4,20)!==standard)throw Error('Nonstandard token')
 const phase=await c.readContract({address:vault,abi,functionName:'phase',blockNumber:finalized.number})
 let historicalRegistry='inconclusive'
 try{
 const earlier=await archive.readContract({address:registry,abi,functionName:'openFourCore',blockNumber:receipt.blockNumber})
 historicalRegistry=earlier===core?'matched':'different'
 }catch{}
 console.log(JSON.stringify({case:'openfour-56-creation',chain:56,observedAt:new Date().toISOString(),tx:hash,
 block:Number(block.number),hash:block.hash,core,token,vault,tokenModule,preset:String(presetId),migrateModule,tag:'token.standard',
 finalizedHeight:Number(finalized.number),finalizedHash:finalized.hash,phase,historicalRegistry,ms:performance.now()-start,
 scope:'Creation and current vault phase only. No verified migration, membership or transfer history.'},null,2))
}catch(e){console.error((e as Error).message.split('Details: ').pop()?.slice(0,140));process.exitCode=1}
