import {toEventSelector,decodeEventLog} from 'viem'
import {migrated,created,standard} from './openfour.ts'
import chain from '../evidence/public/chain.json' with {type:'json'}
// Candidate discovery only. Confirm every event against RPC before using any boundary.
const portal='https://portal.sqd.dev/datasets/binance-mainnet/finalized-stream'
const fromBlock=Number(process.argv[2]||141000000)
const toBlock=Number(process.argv[3]||141392000)
let from=fromBlock
for(let i=0;i<48&&from<=toBlock;i++){
 const query={type:'evm',fromBlock:from,toBlock,fields:{block:{number:true,hash:true},log:{address:true,transactionHash:true,topics:true,data:true,logIndex:true}},logs:[{address:[chain.core.toLowerCase()],topic0:[toEventSelector(migrated),toEventSelector(created)]}]}
 let res:Response|undefined
 for(let j=0;j<3;j++){
 res=await fetch(portal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(query),signal:AbortSignal.timeout(40000)})
 if(res.ok)break
 if(res.status!==529)break
 await new Promise(r=>setTimeout(r,4000*(j+1)))
 }
 if(!res?.ok)throw Error('Status '+res?.status)
 for(const row of (await res.text()).trim().split('\n')){
  const {header,logs}=JSON.parse(row)
  from=header.number+1
  for(const l of logs||[]){
    const d=decodeEventLog({abi:[migrated,created],topics:l.topics,data:l.data})
    console.log(d.eventName,d.args.token,header.number,l.transactionHash,d.eventName==='TokenCreated'?('0x'+d.args.encodedTags.slice(4,20)===standard?'std':'other'):'moved')
  }
 }
 console.error('through',from-1)
 await new Promise(r=>setTimeout(r,950))
}
