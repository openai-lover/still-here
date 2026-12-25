import assert from 'node:assert/strict'
import {decodeEventLog,zeroAddress,type Address,type Hex} from 'viem'
import {transfer} from './openfour.ts'

export type Row={
 header:{number:number,hash:string}
 logs?:{address:string,logIndex:number,topics:[Hex,...Hex[]],data:Hex}[]
}

// Process a fixed stream once, in order. Keep balances in this private process.
export function replay(rows:Row[],token:Address,first:number,last:number,lastHash:string){
 assert.equal(rows.at(-1)?.header.number,last)
 assert.equal(rows.at(-1)?.header.hash,lastHash)
 const balances=new Map<Address,bigint>()
 let supply=0n,events=0,index=0,previous=first-1,priorCut=first-1
 return (cut:number)=>{
  assert(Number.isSafeInteger(cut)&&cut>priorCut&&cut<=last)
  while(index<rows.length){
   const row=rows[index]
   const height=row.header.number
   assert(Number.isSafeInteger(height)&&height>previous&&height<=last)
   if(height>cut)break
   let lastLog=-1
   for(const log of row.logs??[]){
    assert.equal(log.address.toLowerCase(),token.toLowerCase())
    assert(Number.isSafeInteger(log.logIndex)&&log.logIndex>lastLog)
    lastLog=log.logIndex
    events++
    const {from,to,value}=decodeEventLog({abi:[transfer],topics:log.topics,data:log.data,strict:true}).args
    if(from===zeroAddress)supply+=value
    else{
     const prev=balances.get(from)??0n
     assert(prev>=value)
     balances.set(from,prev-value)
    }
    if(to===zeroAddress)supply-=value
    else balances.set(to,(balances.get(to)??0n)+value)
   }
   previous=height
   index++
  }
  assert.equal([...balances.values()].reduce((a,b)=>a+b,0n),supply)
  priorCut=cut
  return {supply,events,balances:new Map(balances)}
 }
}

export function checkBatch(balances:Map<Address,bigint>,addresses:Address[],values:readonly bigint[]){
 assert.equal(values.length,addresses.length)
 for(const [i,address] of addresses.entries())assert.equal(values[i],balances.get(address))
}
