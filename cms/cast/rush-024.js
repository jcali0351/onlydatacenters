// Victor Rush 024A. One record is saved alongside each game's own wallet.
// remaining covers both consecutive phases, so crossing a boundary loses no time.
export const price=120
export function readRush(s){
 if(s===undefined)return {v:1,count:0,rep:0,remaining:0}
 if(!s||s.v!==1||Object.keys(s).length!==4||!Number.isSafeInteger(s.count)||s.count<1||
    s.count>100000||s.rep!==Math.max(-100,-10*s.count)||!Number.isFinite(s.remaining)||
    s.remaining<0||s.remaining>75000)throw Error('Invalid Rush record')
 return s
}
export function purchase(s,credits,spare){
 const r=readRush(s)
 if(r.remaining||!Number.isSafeInteger(credits)||credits<price||!Number.isFinite(spare)||spare<price)throw Error('Order blocked')
 return readRush({v:1,count:r.count+1,rep:Math.max(-100,r.rep-10),remaining:75000})
}
function phase(t){
 return t>45000?'Rush +18% · '+Math.ceil((t-45000)/1000)+'s':t>0?'Cooldown · '+Math.ceil(t/1000)+'s':''
}
export function offer(parent,s,credits,spare,currency,commit){
 const box=document.createElement('div'),r=readRush(s)
 box.style.cssText='border:1px solid #336171;border-radius:8px;padding:9px;margin:7px 0;color:#d9f8ff;font:13px/1.45 system-ui;letter-spacing:0;text-transform:none'
 parent.append(box)
 const msg=document.createElement('div')
 msg.setAttribute('role','status')
 function btn(id,label,fn){
  const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label
  b.style.cssText='display:inline-block;min-height:43px;padding:6px 9px;margin:6px 5px 0 0;color:#d5f7ff;background:#103243;border:1px solid #38849b;border-radius:7px;font:600 12px system-ui;cursor:pointer'
  b.onclick=()=>{if(!b.disabled&&b.isConnected){b.disabled=true;fn()}}
  box.append(b);return b
 }
 function list(){
  box.replaceChildren(msg)
  const blocked=phase(r.remaining)||(credits<price?'Insufficient credits':spare<price?'Reserved for construction':'')
  msg.textContent='City reputation '+r.rep+(blocked?' · '+blocked:'')
  btn('rushReview','Rush · 120 cr',review).disabled=!!blocked
 }
 function review(){
  box.replaceChildren(msg)
  msg.textContent='Rush · +18% on foot for 30s, then 45s cooldown. Active play only. No stacking. '+currency+' '+credits+' → '+(credits-price)+' · City reputation '+r.rep+' → '+Math.max(-100,r.rep-10)
  btn('rushCancel','Cancel Rush',list).focus()
  btn('rushBuy','Confirm · 120 cr',()=>{
   try{commit(purchase(s,credits,spare))}
   catch{box.replaceChildren(msg);msg.textContent='Rush unavailable. Reopen the shop to refresh.'}
  })
 }
 list()
}
export function clock(){
 let tag,previous='',dirty=0
 return (s,dt,paused,save)=>{
  let t=0,rep=0
  if(s)try{
   readRush(s);rep=s.rep;t=s.remaining
   if(t>0&&!paused&&!document.hidden){
    const next=Math.max(0,t-dt*1000)
    dirty+=dt
    if(save&&(dirty>=1||next===0||next<=45000&&t>45000)){
     dirty=0
     if(!save({...s,remaining:next}))return 1
    }else s.remaining=next
    t=next
   }
  }catch{return 1}
  const label=t?phase(t)+' · City rep '+rep:''
  if(label!==previous){
   previous=label
   if(!tag){
    tag=document.createElement('output');tag.id='rushClock'
    tag.style.cssText='position:fixed;top:24%;left:50%;transform:translateX(-50%);z-index:60;padding:5px 10px;border-radius:12px;background:#061d2fed;color:#91f6ff;font:600 12px system-ui;white-space:nowrap;pointer-events:none'
    document.body.append(tag)
   }
   tag.hidden=!label;tag.textContent=label
  }
  return t>45000&&!paused?1.18:1
 }
}
