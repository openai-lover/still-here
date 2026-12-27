import './style.css'
import './materials.css'
import {cases,migration} from './migration.ts'
import {rounds,range} from '../fixtures/rounds.ts'
import chain from '../evidence/public/chain.json'
import proof from '../evidence/public/proof.json'
const q=(s:string)=>document.querySelector<HTMLElement>(s)!
const dialog=document.querySelector('dialog')!
const [shared,safe,absent]=cases(migration())
const steps=[0,0,10000,21000]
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
      slot.style.setProperty('--arc',((point%2===0?1:-1)*(i===0?1:-1))*(point===0?6:2.5)+'cqw')
    }
    list.appendChild(slot)
  }
}
// The comparison is a separate synthetic group. The original badge never renews.
for(const [i] of Array.from(safe.eligible).entries()){
 const dot=document.createElement('i')
 const angle=i/safe.eligible.size*Math.PI*2
 dot.style.setProperty('--x',50+Math.cos(angle)*43+'%')
 dot.style.setProperty('--y',50+Math.sin(angle)*43+'%')
 dot.style.setProperty('--i',String(i))
 q('.group-dots').append(dot)
}
const tools=document.querySelector<HTMLDetailsElement>('[data-tools]')!
const run=q('[data-run]'),next=q('[data-next]'),reset=q('[data-restart]'),test=q('[data-fault]')
const menu=test.parentElement!,bar=run.parentElement!
let remaining=0,deadline=0
function paint(){
 const finished=step===3
 const mode=fault?'fault':finished?'done':step===0?'ready':playing?'playing':'manual'
 document.body.dataset.mode=mode
 const group=fault?absent:safe
 const common=shared.eligible.size
 const current=step===0?['How many wallets return?','Each dot can earn an early holder badge in that round.']:
  step===1?['One wallet would stand out.','A second badge could give it away. We pause the group before asking anyone for proof.']:
  fault?['No event. No renewal.','Without the OpenFour record, we can’t tell who held the token early. Even the second group must wait.']:
  step===2?['What if all 20 return?','Here’s a different group. Its 20 returning wallets meet our minimum for a private badge request.']:
  ['One badge renewed.','Only the separate group could request a proof. The original group stays paused.']
 q('#title').textContent=current[0]
 q('#detail').textContent=current[1]
 q('.board').classList.toggle('compare',step>0)
 q('.board').classList.toggle('split',step>=2)
 q('#count b').textContent=step?String(common):''
 q('#count span').textContent=step?'wallet in both rounds':''
 q('.other strong').textContent=fault?'?':String(group.eligible.size)
 q('#first-group').textContent=common+' shared · 0 requests'
 q('#second-group').textContent=fault?absent.reason:finished?'20 shared · 1 renewal':safe.eligible.size+' shared · 1 request'
 q('.control h3').textContent=fault?absent.reason:step===3?'One test badge renewed':'How the rule works'
 q('.control p').textContent=fault?'We removed the OpenFour migration event from a copy. The wallet balances stayed the same.':
   step===3?'A local Semaphore proof extended the second group’s badge from tick '+proof.beforeExpiry+' to '+proof.afterExpiry+'.':
   'OpenFour records the move to trading. We check who held the token just before that block and again at each renewal.'
 q('.control').classList.toggle('warning',fault)
 run.textContent=step===0?'Replay renewal':finished?'Replay':playing?'Pause':'Resume'
 run.title=run.textContent
 next.textContent=step===1?'Try another group':'Check the proof'
 test.textContent=fault?'Restore OpenFour event':'Remove OpenFour event'
 test.setAttribute('aria-pressed',String(fault))
 const parent=finished?bar:menu
 if(test.parentElement!==parent)parent.prepend(test)
 run.hidden=finished
 next.hidden=finished||step===0
 reset.hidden=step===0
 q('.intersect').setAttribute('aria-label',step===0?'Compare both rounds':finished?test.textContent:next.textContent!)
}
function pause(){
 clearTimeout(timer)
 if(playing)remaining=Math.max(1,deadline-performance.now())
 playing=false
}
function startStep(n:number,play:boolean){
 clearTimeout(timer)
 step=n;fault=false;playing=play&&n>0&&n<3
 remaining=playing||n===1||n===2?steps[n+1]-steps[n]:0
 if(!n)tools.open=false
 paint()
 if(playing)schedule()
}
function schedule(){
 deadline=performance.now()+remaining
 timer=window.setTimeout(()=>startStep(step+1,true),remaining)
}
run.onclick=()=>{
 if(step===0||step===3)startStep(1,true)
 else if(playing){pause();paint()}
 else{playing=true;paint();schedule()}
}
reset.onclick=()=>startStep(0,false)
next.onclick=()=>startStep(Math.min(3,step+1),false)
test.onclick=()=>{pause();step=3;fault=!fault;tools.open=false;paint();test.focus({preventScroll:true})}
q('.board').onclick=()=>{if(!window.getSelection()?.toString())(step===0?run:step===3?test:next).click()}
tools.ontoggle=()=>{if(tools.open&&playing){pause();paint()}}
q('[data-evidence]').onclick=()=>{pause();paint();selectPanel(false);dialog.showModal()}
q('[data-close]').onclick=()=>dialog.close()
q('#records').innerHTML=`
<h3>Verified historical cutoff</h3><p>OpenFour Core emitted MigrateExecuted in block 126584519. A separate archive replay checked 3,798 transfers. Verify migration compares three policy decisions using this saved event and synthetic members.</p><details><summary>Earlier chain sample</summary><h3>BSC 56 · ${chain.observedAt.slice(0,19)} UTC</h3>
<p>The registry returned Core <a href="https://bscscan.com/address/${chain.core}" target="_blank" rel="noreferrer">${chain.core.slice(0,10)}…${chain.core.slice(-6)}</a>. Blocks ${chain.from}–${chain.through} contained ${chain.created} TokenCreated event and ${chain.migrations} migrations. Mainnet eligibility remains unverified.</p></details>
<details><summary>How members qualify</summary><p>We require MigrateExecuted from Core. Balances at the end of block B−1 exclude buyers in B. Remove the event or break history and the batch waits. Two consecutive holds freeze new issuance.</p></details>
<details><summary>Semaphore proof and privacy limits</summary><p>The issuer checked 40 test registrations across two rounds. A separate role database accepted a session-bound proof in an independent 20-member group. A replay was rejected.</p><p>One run took ${proof.proofMs.toFixed(1)} ms to prove and ${proof.renewalMs.toFixed(1)} ms to verify and update. No public chat roles changed.</p>
<p>Recheck locally with <code>npm run verify:case</code>. The issuer sees wallets. The role service sees chat sessions. Collusion can link them.</p></details>`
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
  <details><summary>See saved vault balances</summary><div class="cuts" data-vault-cuts>${cuts.map((cut,i)=>`<div title="Block ${cut.height}"><span>${['Before · −1','+600 blocks','+1,200 blocks'][i]}</span><b>${cut.share}%</b><small>in vault · phase ${cut.phase}</small></div>`).join('')}</div></details>
  <h3>Who gets asked for proof?</h3>
  <div class="lanes">${results.map((r,i)=>`<div><span>${titles[i]}</span><strong>${r.requests}</strong><span>proof request${r.requests===1?'':'s'}</span><b>${descriptions[i]}</b></div>`).join('')}</div>
  <p class="role-test" data-role-test>Mock chat · ${roles[1].updates} renewal · Replay blocked</p>
  <p class="footnote">Test role expired after ${roles[1].expiredAt-source.schedule[1]} blocks. Saved vault reads and ${source.transfers.toLocaleString('en-US')} archived transfers. Synthetic members and holdings. One saved proof checked locally. No chat connected.</p>`
  result.dataset.state='measured'
 }catch{
  progress.textContent=''
  result.dataset.state='inconclusive'
  result.textContent='Check incomplete. The archive, test roster or proof could not be verified. No role decision.'
 }finally{verify.disabled=false}
}
