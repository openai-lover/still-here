import type {Anchor,Round} from '../src/policy.ts'
export const range=(n:number,start=1)=>Array.from({length:n},(_,i)=>String(start+i))
export const balances=(ids:string[])=>new Map(ids.map(id=>[id,1n]))
export const roster=(height:number,ids:string[]):Round=>({height,historyValid:true,balances:balances(ids),enrolled:new Set(ids)})
export const fixtureAnchor:Anchor={chain:56,token:'illustration',createdBy:'local-core',core:'local-core',
 migration:{emitter:'local-core',token:'illustration',block:100,hash:'local-B'},pinnedHash:'local-B'}
export const pre=balances(range(39))
export const rounds=[roster(120,range(20)),roster(150,range(20,20))]
export const independent=[roster(120,range(20)),roster(150,range(20))]
