import './style.css'
import {decide} from './policy.ts'
import {fixtureAnchor,pre,rounds,independent,range} from '../fixtures/rounds.ts'
import chain from '../evidence/public/chain.json'
import proof from '../evidence/public/proof.json'
const q=(s:string)=>document.querySelector<HTMLElement>(s)!
const dialog=document.querySelector('dialog')!
const shared=decide(fixtureAnchor,pre,rounds)
const safe=decide(fixtureAnchor,pre,independent)
const absent=decide({...fixtureAnchor,migration:undefined},pre,independent)
const steps=[0,8000,18000,27000,37000]
let step=0,playing=false,timer=0,fault=false
for(const [i,r] of rounds.entries()){
  const list=document.querySelectorAll('.grid')[i]
  for(const id of range(40)){
    const slot=document.createElement('i')
    slot.className=id==='40'?'spacer':(r.enrolled.has(id)?'member':'')+(shared.eligible.has(id)?' shared':'')
    list.appendChild(slot)
  }
}
function paint(){
 const overlapped=step>0
 q('.board').classList.toggle('compare',overlapped)
 q('#count b').textContent=overlapped?String(shared.eligible.size):''
 q('#count span').textContent=overlapped?'wallet in both rounds':''
 q('#title').textContent=step===0?'Two rounds meet the minimum.':shared.reason+' · 0 proofs requested'
 q('#detail').textContent=step===0?'Each dot marks a wallet eligible before migration and at renewal.':
  'A linked chat badge would point to just one wallet. Existing roles expire on schedule.'
 q('.control h3').textContent=fault?absent.reason:step===4?'Independent group · 1 local renewal':step===3?'Independent group · '+safe.eligible.size+' in both':step===2?'No individual requests':'OpenFour sets the cutoff'
 q('.control p').textContent=fault?'Same balances. Without a Core migration, even the control group must wait.':
   step===4?'Semaphore proof verified. Test expiry moved from tick '+proof.beforeExpiry+' to '+proof.afterExpiry+'.':
   step===3?'This separate group may request a proof. The first batch stays paused.':step===2?'No proof, challenge or role update. After two holds, new issuance stops too.':'Check the same wallet at the end of the block before migration and again at renewal.'
 q('.control').classList.toggle('warning',fault)
 q('[data-run]').textContent=playing?'Pause':step===0||step===4?'Replay renewal':'Resume'
 q('[data-next]').textContent=step===4?'First step':'Next step'
 q('[data-fault]').textContent=fault?'Restore OpenFour event':'Remove OpenFour event'
}
function pause(){clearTimeout(timer);playing=false}
function queue(){
 clearTimeout(timer)
 if(step===4)playing=false
 paint()
 if(playing) timer=window.setTimeout(()=>{step++;queue()},steps[step+1]-steps[step])
}
q('[data-run]').onclick=()=>{
 if(playing){pause();paint();return}
 if(step===4)step=0
 fault=false;playing=true;queue()
}
q('[data-restart]').onclick=()=>{pause();fault=false;step=0;paint()}
q('[data-next]').onclick=()=>{pause();fault=false;step=(step+1)%steps.length;paint()}
q('[data-fault]').onclick=()=>{pause();step=4;fault=!fault;paint()}
q('[data-evidence]').onclick=()=>{pause();paint();dialog.showModal()}
q('[data-close]').onclick=()=>dialog.close()
q('#records').innerHTML=`
<h3>Recorded · BSC 56 · ${chain.observedAt.slice(0,19)} UTC</h3>
<p>The registry returned Core <a href="https://bscscan.com/address/${chain.core}" target="_blank" rel="noreferrer">${chain.core.slice(0,10)}…${chain.core.slice(-6)}</a>. Blocks ${chain.from}–${chain.through} contained ${chain.created} TokenCreated event and ${chain.migrations} migrations. Mainnet eligibility remains unverified.</p>
<h3>Illustration · OpenFour cutoff</h3><p>We require MigrateExecuted from Core. Balances at the end of block B−1 exclude buyers in B. Remove the event or break history and the batch waits. Two consecutive holds freeze new issuance.</p>
<h3>Local replay · Semaphore 4.14.5</h3><p>The issuer checked 40 test registrations across two rounds. A separate role database accepted a session-bound proof in an independent 20-member group. A replay was rejected.</p><p>One run took ${proof.proofMs.toFixed(1)} ms to prove and ${proof.renewalMs.toFixed(1)} ms to verify and update. No public chat roles changed.</p>
<p>Recheck locally with <code>npm run verify:case</code>. The issuer sees wallets. The role service sees chat sessions. Collusion can link them.</p>`
paint()
