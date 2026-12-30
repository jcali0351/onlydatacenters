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
// FORUM-001: enhance server-rendered topics; never substitute fictional activity.
const feed=document.querySelector('.feed');
if(feed){
  document.body.classList.add('forum-signal-deck');
  feed.id='forum-topic-feed';
  feed.tabIndex=-1;
  const make=(tag,cls,label)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(label)el.textContent=label;
    return el;
  };
  const topics=[...feed.querySelectorAll('article.topic')];
  const counter=feed.querySelector('.bar b');
  if(counter){
    // The server supplies the completed query result, so counting up from zero is misleading.
    counter.textContent=String(topics.length);
    counter.setAttribute('aria-label',topics.length+' topics in view');
  }
  const skip=make('a','forum-skip','Skip to discussions');
  skip.href='#forum-topic-feed';
  document.body.prepend(skip);
  const navLinks=[...document.querySelectorAll('.side nav a[href]')];
  const hero=document.querySelector('.lead .width');
  if(hero){
    const actions=make('div','forum-hero-actions');
    const join=hero.querySelector('.join');
    if(join)actions.append(join);
    const browse=make('a','forum-browse','Browse discussions');
    browse.href='#forum-topic-feed';
    actions.append(browse);
    hero.append(actions);
    const kicker=hero.querySelector('small');
    if(kicker)kicker.textContent='ODC MATRIX / SIGNAL DECK';
  }
  const query=new URLSearchParams(location.search).get('q');
  const activeNav=navLinks.find(link=>link.getAttribute('aria-current')==='page');
  const allTopics=activeNav?.getAttribute('href')==='/forum'&&!query;
  if(allTopics){
    for(const link of navLinks){
      const channel=link.getAttribute('href').split('/').pop();
      const count=channel==='forum'?topics.length:topics.filter(t=>t.classList.contains(channel)).length;
      const badge=make('span','forum-channel-count',String(count));
      badge.setAttribute('aria-label',count+' topics');
      link.append(badge);
    }
  }
  let publishedTotal=0;
  for(const topic of topics){
    const summary=topic.querySelector('.discussion > summary');
    const thread=topic.querySelector('.thread');
    if(!summary||!thread)continue;
    // Only direct blockquotes are server-rendered accepted posts. Samples use .exchange.
    const published=[...thread.querySelectorAll(':scope > blockquote')];
    publishedTotal+=published.length;
    const count=published.length;
    const view=summary.querySelector('.view');
    if(view){
      view.textContent=count+' published '+(count===1?'reply':'replies');
      view.classList.add('forum-reply-count');
    }
    const latest=published.map(reply=>{
      const raw=reply.querySelector('small')?.textContent.trim().split(' · ').pop()||'';
      return {raw,time:Date.parse(raw)};
    }).filter(x=>Number.isFinite(x.time)).sort((a,b)=>b.time-a.time)[0];
    if(latest&&view){
      const activity=make('time','forum-reply-date','Latest '+new Date(latest.time).toISOString().slice(0,10));
      activity.dateTime=new Date(latest.time).toISOString();
      activity.title=latest.raw;
      view.append(activity);
    }
    const evidence=thread.querySelector('footer');
    if(evidence){
      evidence.classList.add('forum-evidence');
      evidence.setAttribute('aria-label','Source evidence and related ODC study');
      evidence.prepend(make('span','forum-evidence-label','SOURCE / EXPLORE'));
    }
    // Every topic uses an actual server slug. Prefer its unfiltered channel URL.
    const channelLink=navLinks.find(link=>link.getAttribute('href').split('/').some(c=>c&&topic.classList.contains(c)));
    const permalink=make('a','forum-permalink','Link to this discussion');
    const canonical=channelLink?.getAttribute('href')||'/forum';
    permalink.href=canonical+'#'+encodeURIComponent(topic.id);
    const discussionActions=make('div','forum-discussion-actions');
    discussionActions.append(permalink);
    if(evidence)evidence.after(discussionActions);else thread.prepend(discussionActions);
  }
  const bar=feed.querySelector('.bar');
  if(bar){
    const status=make('p','forum-feed-status',publishedTotal+' published '+(publishedTotal===1?'reply':'replies')+' across '+topics.length+' '+(topics.length===1?'topic':'topics')+' in view');
    bar.after(status);

    // The shared launcher can load before or after the forum. Give it a
    // toolbar slot so it never intercepts a tap on search or a topic.
    const dockLauncher=()=>{
      const launcher=document.querySelector('odc-dot');
      if(!launcher)return false;
      bar.append(launcher);
      return true;
    };
    if(!dockLauncher()){
      const observer=new MutationObserver(()=>{
        if(dockLauncher())observer.disconnect();
      });
      observer.observe(document.documentElement,{childList:true});
    }
  }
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
