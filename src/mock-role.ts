// Disposable chat simulation. Only run after checking the recorded signature,
// proof, room and window. This fixture cannot be exchanged for a live role.
export function replayRole(verified:boolean,now:number,expires:number,tag:string){
 const used=new Set<string>()
 let until=now+10,updates=0
 function renew(tick:number){
  if(!verified||tick>=expires||used.has(tag))return false
  used.add(tag)
  until=expires
  updates++
  return true
 }
 const renewed=renew(now+1),retried=renew(now+2)
 const activeAfterOriginalExpiry=until>now+11
 return {updates,renewed,retried,activeAfterOriginalExpiry,expiredAt:until}
}
