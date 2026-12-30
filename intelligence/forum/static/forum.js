'use strict';
document.querySelector('#print').addEventListener('click',()=>window.print());
for(const topic of document.querySelectorAll('article')){
  const key='odc.forum.draft.'+topic.id,box=topic.querySelector('textarea'),note=topic.querySelector('output');
  const blocked='This browser has disabled storage. Copy your draft before leaving.';
  try{box.value=localStorage.getItem(key)||''}catch{note.textContent=blocked}
  box.oninput=()=>{note.textContent='Unsaved changes'};
  topic.querySelector('[data-save]').onclick=()=>{
    try{localStorage.setItem(key,box.value);note.textContent='Saved in this browser only.'}catch{note.textContent=blocked}
  };
  topic.querySelector('[data-clear]').onclick=()=>{
    if(box.value&&!confirm('Clear this draft from this device?'))return;
    try{localStorage.removeItem(key);box.value='';note.textContent='Draft cleared.'}catch{note.textContent=blocked}
  };
}
const counter=document.querySelector('.bar b'),n=Number(counter.textContent);
if(n&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const t0=performance.now();
  counter.textContent='0';
  requestAnimationFrame(function tick(t){
    const phase=Math.max(0,Math.min((t-t0)/520,1));
    counter.textContent=String(Math.round(n*phase));
    if(phase<1)requestAnimationFrame(tick);
  });
}

async function send(action,data){
  const res=await fetch('/api/v1/forum/'+action,{method:'POST',credentials:'omit',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const value=await res.json();
  if(!res.ok)throw Error(value.detail||'Unable to complete the request.');
  return value;
}
function work(challenge){
  return new Promise((resolve,reject)=>{
    const worker=new Worker('/forum-assets/pow-worker.js');
    const finish=n=>{clearTimeout(timer);worker.terminate();if(Number.isInteger(n))resolve(n);else reject(Error('Please try the anti-spam check again.'))};
    const timer=setTimeout(()=>finish(null),45000);
    worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish(null);worker.postMessage(challenge);
  });
}
function connect(button,note,box){
  if(!button)return;
  button.onclick=async()=>{
    if(button.id==='enroll'&&!document.querySelector('#invite').files.length){note.textContent='Select your invitation first.';return}
    button.disabled=true;
    if(box)box.readOnly=true;
    try{
      const PK=window.PublicKeyCredential;
      if(!PK?.parseCreationOptionsFromJSON||!PK?.parseRequestOptionsFromJSON)
        throw Error('A current browser with passkey support is required to submit.');
      const values=box?{mode:'reply',topic:box.closest('article').id,body:box.value.trim()}:{mode:'register',owner:button.id==='enroll'};
      note.textContent='Requesting a passkey…';
      const {token,options}=await send('options',values);
      const result=box?await navigator.credentials.get({publicKey:PK.parseRequestOptionsFromJSON(options)}):
        await navigator.credentials.create({publicKey:PK.parseCreationOptionsFromJSON(options)});
      const credential=result.toJSON();
      if(box){
        note.textContent='Checking the submission…';
        const nonce=await work(options.challenge);
        const receipt=await send('post',{...values,token,credential,nonce});
        note.textContent='Awaiting moderation. Receipt '+receipt.receipt.slice(0,12)+'. Your draft is still here.';
      }else{
        if(button.id==='enroll'){
          const file=document.querySelector('#invite').files[0];
          if(!file||file.size>100)throw Error('Select your private invitation file first.');
          const invitation=(await file.text()).trim();
          const owner=await send('register',{token,credential,invitation});
          if(owner.moderator)note.textContent='Moderator enrolled. Welcome, Tenshi. Use this passkey to open the queue.';
          document.querySelector('#invite').value='';
          return;
        }
        const {member}=await send('register',{token,credential});
        note.textContent='Registered as '+member+'. Open a topic below to reply.';
      }
    }catch(err){
      note.textContent=err.name==='NotAllowedError'?'Passkey request cancelled or unavailable.':err.message;
    }finally{button.disabled=false;if(box)box.readOnly=false}
  };
}
connect(document.querySelector('#join'),document.querySelector('#member'));
for(const button of document.querySelectorAll('[data-post]')){
  const panel=button.closest('details');
  connect(button,panel.querySelector('output'),panel.querySelector('textarea'));
}

const reviewNote=document.querySelector('#review-note'),queue=document.querySelector('#queue');
connect(document.querySelector('#enroll'),reviewNote);
function renderQueue(rows){
  queue.replaceChildren();
  for(const row of rows){
    const card=document.createElement('article');
    const title=document.createElement('strong'),text=document.createElement('p');
    title.textContent=row.topic+' · '+row.status+' · '+row.posted+' UTC';
    text.textContent=row.body;
    card.append(title,text);
    const choices=row.status==='published'?[['Withdraw','withdrawn']]:[['Approve','published'],['Reject','rejected']];
    for(const [title,action] of choices){
      const button=document.createElement('button');
      button.textContent=title;
      button.onclick=()=>review(button,action,row.id,card);
      card.append(button);
    }
    queue.append(card);
  }
}
async function review(button,action,reply,card){
  button.disabled=true;
  try{
    reviewNote.textContent='Verify your moderator passkey…';
    const args={mode:'moderate',action,reply};
    const {token,options}=await send('options',args);
    const passkey=await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(options)});
    const data=await send('moderate',{...args,token,credential:passkey.toJSON()});
    if(action==='queue'){
      renderQueue(data.queue);
      reviewNote.textContent=data.queue.length?'Pending replies appear first.':'No submissions yet.';
    }else{
      card.remove();
      reviewNote.textContent='Reply '+data.status+'. Reload to see the updated forum.';
    }
  }catch(err){reviewNote.textContent=err.message}finally{button.disabled=false}
}
const reviewButton=document.querySelector('#review');
reviewButton.onclick=()=>review(reviewButton,'queue');
function revealHash(){
  const target=document.getElementById(location.hash.slice(1));
  if(!target)return;
  if(target.matches('#moderation,#setup')){
    document.querySelector('#moderation').open=true;
    target.open=true;
  }else if(target.matches('.topic')){
    target.querySelector('.discussion').open=true;
  }
  target.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',revealHash);
revealHash();
let folded;
window.addEventListener('beforeprint',()=>{
  if(!folded)folded=[...document.querySelectorAll('.discussion:not([open])')];
  for(const item of folded)item.open=true;
});
window.addEventListener('afterprint',()=>{
  for(const item of folded||[])item.open=false;
  folded=null;
});
