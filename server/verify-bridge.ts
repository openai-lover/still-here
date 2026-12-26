import {check} from '../src/recheck.ts'
import receipt from '../evidence/public/bridge.json' with {type:'json'}
import assert from 'node:assert/strict'
const result=await check()
const copy=structuredClone(receipt)
copy.receipt.proof.points[0]='1'
await assert.rejects(check(copy))
const altered=structuredClone(receipt)
altered.trials[0].challenges=1
await assert.rejects(check(altered))
console.log(JSON.stringify(result.results,null,2))
process.exit(0)
