import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {getAddress,isHash,parseEventLogs,zeroAddress,type Address} from 'viem'
import {abi,created,migrated,registry,provider,standard,transfer} from './openfour.ts'
const opts={type:'string'} as const
const {values:v}=parseArgs({options:{chain:opts,token:opts,creation:opts,migration:opts,height:opts,minimum:opts}})
const client=provider(process.env.BSC_RPC)
const start=performance.now()
async function verify(){
 if(v.chain!=='56'||!v.token||!isHash(v.creation??'')||!isHash(v.migration??'')||!v.height||!v.minimum)throw Error('Supply chain 56, token, creation and migration hashes, height and minimum in base units')
 const token=getAddress(v.token)
 const T=BigInt(v.height),minimum=BigInt(v.minimum)
 if(minimum<1n||await client.getChainId()!==56)throw Error('Invalid chain or threshold')
 const tip=await client.getBlock({blockTag:'finalized'})
 if(T>tip.number)throw Error('Renewal block pending')
 const initial=await client.getTransactionReceipt({hash:v.creation as Address})
 const migration=await client.getTransactionReceipt({hash:v.migration as Address})
 const A=initial.blockNumber,B=migration.blockNumber
 if(A>=B||B>T||initial.status!=='success'||migration.status!=='success')throw Error('Invalid event order or receipt')
 const [first,last]=await Promise.all([A,B].map(blockNumber=>client.readContract({address:registry,abi,functionName:'openFourCore',blockNumber})))
 if(first!==last)throw Error('Historical Core changed')
 const find=(receipt:typeof initial)=>parseEventLogs({abi:[created,migrated],logs:receipt.logs.filter(l=>l.address.toLowerCase()===first.toLowerCase()),strict:true}).filter(l=>l.args.token===token)
 const born=find(initial).filter(l=>l.eventName==='TokenCreated')
 const moves=find(migration).filter(l=>l.eventName==='MigrateExecuted')
 if(born.length!==1||moves.length!==1)throw Error('Migration unverified')
 const c=born[0].args,m=moves[0].args
 if(c.presetId!==m.presetId||c.vault!==m.vault||c.migrateModule!==m.migrateModule||c.encodedTags.slice(0,4)!=='0x01'||'0x'+c.encodedTags.slice(4,20)!==standard)throw Error('Unsupported asset or module mismatch')
 if(await client.readContract({address:c.vault,abi,functionName:'phase',blockNumber:B})!==3)throw Error('Phase not migrated')
 const hashes=await Promise.all([A,B-1n,B,T].map(blockNumber=>client.getBlock({blockNumber}).then(block=>block.hash)))
 if(hashes[0]!==initial.blockHash||hashes[2]!==migration.blockHash)throw Error('Receipt hash mismatch')
 const excluded=new Set([first,registry,token,c.vault,c.migrateModule,c.tokenModule,c.tradeModule,c.curveModule,zeroAddress])
 const balances=new Map<Address,bigint>(),replayed=new Set<string>()
 let supply=0n,expected=A
 const rows:Set<string>[]=[]
 for(const height of [B-1n,T]){
  for(let left=expected;left<=height;left+=2000n){
    const right=left+1999n<height?left+1999n:height
    const events=await client.getLogs({address:token,event:transfer,fromBlock:left,toBlock:right,strict:true})
    for(const log of events){
      const id=log.blockHash+'/'+log.logIndex
      if(log.removed||replayed.has(id))throw Error('Duplicate or orphaned transfer')
      replayed.add(id)
      const {from,to,value}=log.args
      if(from===zeroAddress)supply+=value
      else {
        const old=balances.get(from)??0n
        if(old<value)throw Error('Missing transfer history')
        balances.set(from,old-value)
      }
      if(to===zeroAddress)supply-=value
      else balances.set(to,(balances.get(to)??0n)+value)
    }
    expected=right+1n
  }
  const actual=await client.readContract({address:token,abi,functionName:'totalSupply',blockNumber:height})
  if(supply!==actual||supply!==[...balances.values()].reduce((a,b)=>a+b,0n))throw Error('Supply mismatch')
  const candidates=new Set<string>()
  for(const [wallet,value] of balances){
    const amount=await client.readContract({address:token,abi,functionName:'balanceOf',args:[wallet],blockNumber:height})
    if(amount!==value)throw Error('Historical balance mismatch')
    if(value<minimum||excluded.has(wallet))continue
    if(!await client.getCode({address:wallet,blockNumber:height}))candidates.add(wallet)
  }
  rows.push(candidates)
 }
 for(const [i,blockNumber] of [A,B-1n,B,T].entries())if((await client.getBlock({blockNumber})).hash!==hashes[i])throw Error('Reorg detected')
 const shared=[...rows[0]].filter(a=>rows[1].has(a)).sort()
 const digest=createHash('sha256').update(JSON.stringify([56,token,hashes,minimum.toString(),shared])).digest('hex')
 const decimals=await client.readContract({address:token,abi,functionName:'decimals',blockNumber:T})
 return {result:'verified',scope:'Standard token balance snapshots only. No member registration.',chain:56,token,core:first,creation:v.creation,migration:v.migration,heights:[A,B-1n,B,T].map(String),hashes,minimum:v.minimum,decimals,events:replayed.size,candidates:shared.length<20?'suppressed':shared.length,digest:shared.length<20?null:digest,ms:performance.now()-start}
}
try {console.log(JSON.stringify(await verify(),null,2))}catch(e){
 const reason=e instanceof Error&&!e.message.includes('\n')?e.message:'Archive RPC unavailable or response invalid'
 console.log(JSON.stringify({result:'inconclusive',reason}));process.exitCode=1
}
