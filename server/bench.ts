import {decide} from '../src/policy.ts'
import {pre,fixtureAnchor,rounds} from '../fixtures/rounds.ts'
const values=[]
for(let i=0;i<=30;i++){
 const start=performance.now()
 for(let j=0;j<1000;j++)if(decide(fixtureAnchor,pre,rounds).eligible.size!==1)throw Error('Wrong policy result')
 values.push(performance.now()-start)
}
const cold=values.shift(), sorted=values.toSorted((a,b)=>a-b)
console.log(JSON.stringify({at:new Date().toISOString(),node:process.version,scope:'Milliseconds per 1,000 local policy evaluations, synthetic inputs only',cold,attempts:values.length,failures:0,median:(sorted[14]+sorted[15])/2,p95:sorted[28],values},null,2))
