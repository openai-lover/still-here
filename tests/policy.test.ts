import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decide,candidates} from '../src/policy.ts'
import {fixtureAnchor as a,pre,rounds,independent,roster,range,balances} from '../fixtures/rounds.ts'
for(const n of [0,1,19,20,21]) test('Intersection '+n,()=>{
 const r=[roster(120,range(21)),roster(150,range(21,22-n))]
 const d=decide(a,balances(range(42)),r)
 assert.equal(d.eligible.size,n)
 assert.equal(d.result,n>=20?'verified':'rejected')
})
test('Expired root, incorrect migration, fork and skipped history hold',()=>{
 for(const patch of [{pinnedHash:'fork'},{migration:undefined},{core:'wrong'},{token:'other'},{chain:97}])assert.equal(decide({...a,...patch},pre,independent).result,'inconclusive')
 assert.equal(decide(a,pre,[rounds[0]]).reason,'History incomplete')
 assert.equal(decide(a,pre,[independent[0],{...independent[1],historyValid:false}]).result,'inconclusive')
})
test('Registration reduces the public set',()=>{
 const r=decide(a,pre,[independent[0],{...independent[1],enrolled:new Set(range(4))}])
 assert.equal(r.eligible.size,4)
 assert.equal(r.result,'rejected')
})
test('Same wallet required at B−1 and renewal, B-only purchase ineligible',()=>{
 assert.equal(candidates(balances(['left']),roster(120,['right'])).size,0)
 assert.equal(candidates(new Map(),roster(120,['b-purchase'])).size,0)
 assert.equal(candidates(pre,roster(120,[])).size,0)
 assert.equal(decide(a,pre,independent).result,'verified')
})
test('Last two rounds alone conceal the danger. Two holds freeze new issuance.',()=>{
 const r=decide(a,pre,[...rounds,roster(180,range(20,20))],[120,150,180],1)
 assert.equal(r.eligible.size,1)
 assert.equal(r.stopNew,true)
})
