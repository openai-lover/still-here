import {provider,registry,abi,migrated,created,standard} from './openfour.ts'
import {keccak256} from 'viem'
const start=performance.now()
const c=provider(process.env.BSC_RPC)
if(await c.getChainId()!==56)throw Error('Chain mismatch')
const {number:tip, hash}=await c.getBlock({blockTag:'finalized'})
const core=await c.readContract({address:registry,abi,functionName:'openFourCore',blockNumber:tip})
const registryCode=await c.getCode({address:registry,blockNumber:tip})
const coreCode=await c.getCode({address:core,blockNumber:tip})
if(!registryCode||!coreCode) throw Error('Missing deployed code')
const fromBlock=tip-8999n
const logs=await c.getLogs({address:core,event:migrated,fromBlock,toBlock:tip,strict:true})
const tokens=await c.getLogs({address:core,event:created,fromBlock,toBlock:tip,strict:true})
if((await c.getBlock({blockNumber:tip})).hash!==hash)throw Error('Hash changed')
console.log(JSON.stringify({id:'openfour-56-recent',environment:'BSC mainnet',chain:56,observedAt:new Date().toISOString(),
 from:Number(fromBlock),through:Number(tip),hash,registry,registryCodeHash:keccak256(registryCode),core,coreCodeHash:keccak256(coreCode),
 created:tokens.length,standard:tokens.filter(t=>'0x'+t.args.encodedTags.slice(4,20)===standard).length,migrations:logs.length,
 sampleCreated:tokens.find(t=>'0x'+t.args.encodedTags.slice(4,20)===standard)?.transactionHash??null,
 sampleMigration:logs[0]?.transactionHash??null,ms:performance.now()-start,reproduce:'node server/read.ts',scope:'Finalized window only. Does not establish eligibility.'},null,2))
