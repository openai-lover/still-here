import {provider,registry,abi,migrated,created,standard} from './openfour.ts'
const c=provider(process.env.BSC_RPC)
if(await c.getChainId()!==56)throw Error('Expected chain 56')
const tip=await c.getBlock({blockTag:'finalized'})
const core=await c.readContract({address:registry,abi,functionName:'openFourCore',blockNumber:tip.number})
const width=BigInt(process.env.RANGE||'2000')
let top=BigInt(process.argv[2]||tip.number)
for(let n=0;n<20;n++){
 const from=top-width+1n
 const events=await c.getLogs({address:core,event:migrated,fromBlock:from,toBlock:top,strict:true})
 console.log('Through block',top,'migrations',events.length)
 for(const m of events.slice(-6).reverse()){
  const {token}=m.args
  const hits=await c.getLogs({address:core,event:created,args:{token},fromBlock:m.blockNumber-width+1n,toBlock:m.blockNumber,strict:true})
  if(!hits.length) continue
  const h=hits[0]
  console.log('Asset',token,'B',m.blockNumber,'creation',h.blockNumber,'preset',m.args.presetId,'is standard',('0x'+h.args.encodedTags.slice(4,20))===standard,'txs',h.transactionHash,m.transactionHash)
  if(('0x'+h.args.encodedTags.slice(4,20))===standard && m.blockNumber>h.blockNumber)process.exit(0)
 }
 top=from-1n
}
