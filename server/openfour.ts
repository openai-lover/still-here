import {createPublicClient,http,parseAbi,parseAbiItem,keccak256,toBytes} from 'viem'
import {bsc} from 'viem/chains'
export const registry='0x912CEf0C3aE9Ab6eB3Ec87cab69371cFb317Ab94'
export const abi=parseAbi(['function openFourCore() view returns(address)','function phase() view returns(uint8)','function balanceOf(address) view returns(uint256)','function totalSupply() view returns(uint256)','function decimals() view returns(uint8)'])
export const migrated=parseAbiItem('event MigrateExecuted(uint256 indexed presetId,address indexed caller,address indexed token,address vault,address migrateModule,bytes8 migrateTagId,uint256 totalRaised,uint256 remainingForSale,bytes32 hookDataHash,uint8 migratedDataVersion,bytes encodedMigratedData)')
export const created=parseAbiItem('event TokenCreated(uint256 requestId,uint256 indexed presetId,address indexed creator,address indexed token,string name,string symbol,uint256 maxSupply,uint256 saleAmount,uint256 raiseAmount,uint256 initialPrice,address quoteAsset,address vault,address curveModule,address tradeModule,address migrateModule,address customData,address tokenModule,string tokenMetaUri,uint256 flags,bytes encodedTags)')
export const transfer=parseAbiItem('event Transfer(address indexed from,address indexed to,uint256 value)')
export const standard=keccak256(toBytes('token.standard')).slice(0,18)
export function provider(rpc='https://bsc-rpc.publicnode.com') {
  return createPublicClient({chain:bsc,transport:http(rpc,{retryCount:0,timeout:40000})})
}
