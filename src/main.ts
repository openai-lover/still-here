import './style.css'
import {cases,migration} from './migration.ts'
import {rounds,range} from '../fixtures/rounds.ts'
import chain from '../evidence/public/chain.json'
import proof from '../evidence/public/proof.json'
const q=(s:string)=>document.querySelector<HTMLElement>(s)!
const dialog=document.querySelector('dialog')!
const [shared,safe,absent]=cases(migration())
const steps=[0,8000,18000,27000,37000]
let step=0,playing=false,timer=0,fault=false
for(const [i,r] of rounds.entries()){
  const list=document.querySelectorAll('.grid')[i]
  let sequence=0
  for(const id of range(40)){
    const slot=document.createElement('i')
    slot.className=id==='40'?'spacer':(r.enrolled.has(id)?'member':'')+(shared.eligible.has(id)?' shared':'')
    if(r.enrolled.has(id)){
      const point=shared.eligible.has(id)?0:++sequence
      const ring=point<12?12:8
      const angle=(point%12)/ring*Math.PI*2
      const radius=ring===12?43:26
      slot.style.setProperty('--x',50+(i?-1:1)*Math.cos(angle)*radius+'%')
      slot.style.setProperty('--y',50+Math.sin(angle)*radius+'%')
      slot.style.setProperty('--delay',(point%5)*33+'ms')
    }
    list.appendChild(slot)
  }
}
function paint(){
 document.body.dataset.state=step===0&&!playing?'initial':'active'
 const tools=document.querySelector('details')!
 if(step>=2)tools.open=true

 const overlapped=step>0
 q('.board').classList.toggle('compare',overlapped)
 q('.intersect').setAttribute('aria-label',overlapped?'Separate the two rounds':'Compare the two rounds')
 q('#count b').textContent=overlapped?String(shared.eligible.size):''
 q('#count span').textContent=overlapped?'wallet in both rounds':''
 q('#title').textContent=step===0?'Both rounds have 20 wallets.':shared.reason+' · 1 shared wallet'
 q('#detail').textContent=step===0?'How many wallets appear in both groups?':
  'A linked chat badge would point to just one wallet. Existing roles expire on schedule.'
 q('.control h3').textContent=fault?absent.reason:step===4?'Independent group · 1 local renewal':step===3?'Independent group · '+safe.eligible.size+' in both':step===2?'No individual requests':'OpenFour sets the cutoff'
 q('.control p').textContent=fault?'Same balances. Without a Core migration, even the control group must wait.':
   step===4?'Semaphore proof verified. Test expiry moved from tick '+proof.beforeExpiry+' to '+proof.afterExpiry+'.':
   step===3?'This separate group may request a proof. The first batch stays paused.':step===2?'No proof, challenge or role update. After two holds, new issuance stops too.':'Check the same wallet at the end of the block before migration and again at renewal.'
 q('.control').classList.toggle('warning',fault)
 if(step>=2)q('#detail').textContent=q('.control h3').textContent+' · '+q('.control p').textContent
 q('[data-run]').textContent=playing?'Pause':step===0?'Compare rounds':step===4?'Replay renewal':'Resume'
 q('[data-next]').textContent=step===4?'First step':'Next step'
 q('[data-fault]').textContent=fault?'Restore OpenFour event':'Remove OpenFour event'
}
q('.intersect').onclick=()=>q('.board').classList.contains('compare')?q('[data-restart]').click():q('[data-next]').click()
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
 else if(step===0)step=1
 fault=false;playing=true;queue()
}
q('[data-restart]').onclick=()=>{pause();fault=false;step=0;document.querySelector('details')!.open=false;paint()}
q('[data-next]').onclick=()=>{pause();fault=false;step=(step+1)%steps.length;paint()}
q('[data-fault]').onclick=()=>{pause();step=4;fault=!fault;paint()}
q('[data-evidence]').onclick=()=>{pause();paint();selectPanel(false);dialog.showModal()}
q('[data-close]').onclick=()=>dialog.close()
q('#records').innerHTML=`
<h3>Verified historical cutoff</h3><p>OpenFour Core emitted MigrateExecuted in block 126584519. A separate archive replay checked 3,798 transfers. Verify migration compares three policy decisions using this saved event and synthetic members.</p><h3>Earlier sample · BSC 56 · ${chain.observedAt.slice(0,19)} UTC</h3>
<p>The registry returned Core <a href="https://bscscan.com/address/${chain.core}" target="_blank" rel="noreferrer">${chain.core.slice(0,10)}…${chain.core.slice(-6)}</a>. Blocks ${chain.from}–${chain.through} contained ${chain.created} TokenCreated event and ${chain.migrations} migrations. Mainnet eligibility remains unverified.</p>
<h3>Illustration · OpenFour cutoff</h3><p>We require MigrateExecuted from Core. Balances at the end of block B−1 exclude buyers in B. Remove the event or break history and the batch waits. Two consecutive holds freeze new issuance.</p>
<h3>Local replay · Semaphore 4.14.5</h3><p>The issuer checked 40 test registrations across two rounds. A separate role database accepted a session-bound proof in an independent 20-member group. A replay was rejected.</p><p>One run took ${proof.proofMs.toFixed(1)} ms to prove and ${proof.renewalMs.toFixed(1)} ms to verify and update. No public chat roles changed.</p>
<p>Recheck locally with <code>npm run verify:case</code>. The issuer sees wallets. The role service sees chat sessions. Collusion can link them.</p>`
paint()

function selectPanel(test:boolean){
 q('#records').hidden=test
 q('#testbench').hidden=!test
 q('.cap h2').textContent=test?'OpenFour migration':'Evidence'
}
const verify=q('[data-verify-now]') as HTMLButtonElement
verify.onclick=async()=>{
 pause();paint();selectPanel(true)
 const result=q('[data-verify-result]'),progress=q('#progress')
 result.replaceChildren()
 delete result.dataset.state
 progress.textContent='Checking the saved archive and Semaphore proof on this device…'
 verify.disabled=true
 dialog.showModal()
 try{
  const {check}=await import('./recheck.ts')
  const {source,results,cuts,roles}=await check()
  progress.textContent=''
  const titles=['One in common','All 20 in common','Same 20, no event']
  const descriptions=['Batch paused','Proof verified','Cutoff unknown']
  result.innerHTML=`<p class="anchor">BSC 56 · Saved migration at block <a target="_blank" rel="noreferrer" href="https://bscscan.com/tx/${source.tx}">${source.B}</a></p>
  <div class="cuts" data-vault-cuts>${cuts.map((cut,i)=>`<div title="Block ${cut.height}"><span>${['Before · −1','+600 blocks','+1,200 blocks'][i]}</span><b>${cut.share}%</b><small>in vault · phase ${cut.phase}</small></div>`).join('')}</div>
  <h3>Who gets asked for proof?</h3>
  <div class="lanes">${results.map((r,i)=>`<div><span>${titles[i]}</span><strong>${r.requests}</strong><span>proof request${r.requests===1?'':'s'}</span><b>${descriptions[i]}</b></div>`).join('')}</div>
  <p class="role-test" data-role-test>Mock chat · ${roles[1].updates} renewal · replay blocked · expired at +${roles[1].expiredAt-source.schedule[1]}</p>
  <p class="footnote">Saved vault reads and ${source.transfers.toLocaleString('en-US')} archived transfers. Synthetic members and holdings. One saved proof checked locally. No chat connected.</p>`
  result.dataset.state='measured'
 }catch{
  progress.textContent=''
  result.dataset.state='inconclusive'
  result.textContent='Check incomplete. The archive, test roster or proof could not be verified. No role decision.'
 }finally{verify.disabled=false}
}
