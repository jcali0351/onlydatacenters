// A share is a client-side project, not a published forum post. The server
// still handles member verification and moderator review for submitted text.
import {clean,decode,totals,encode} from './model.js?v=2';
import {normalize} from './power.js';
const rackPath='/studio/rack.html';
const tabs=['thermal','power','build'];
const number=n=>Number(n.toFixed(2));
function snapshot(token){
 const input=decode(token),layout=clean(input);
 const p={...layout,power:normalize(input.power),fault:['normal','pump','utility','fan','transfer'].includes(input.fault)?input.fault:'pump'};
 const t=totals(p);
 return {code:encode(p),summary:`${t.used}/${p.units}U · ${number(t.load)} kW requested at ${p.load}% compute load · ${t.capacity} kW cooling capacity`};
}
function linkTo(url,text){
 const a=document.createElement('a');a.href=url;a.textContent=text;return a;
}
function enhance(){
 const channel=document.querySelector('.feed');
 if(!channel)return;
 for(const id of ['sag','thermal']){
  const rail=channel.querySelector('#'+id+' .thread footer');
  const tab=id==='sag'?'power':'thermal';
  if(rail&&!rail.querySelector('[data-rack]')){
   const a=linkTo(rackPath+'#tab='+tab,tab==='power'?'Trace rack power in 3D ↗':'Simulate a pump trip ↗');
   a.dataset.rack='';rail.append(a);
  }
 }
 // Display only validated, same-origin project links in moderated replies.
 for(const paragraph of channel.querySelectorAll('.thread > blockquote > p')){
  const match=paragraph.textContent.match(/https:\/\/odcmatrix\.com\/studio\/rack\.html#rack=([A-Za-z0-9_-]{24,2300})&tab=(power|thermal|build)(?=\s|$|[.,)])/);
  if(!match)continue;
  try{
   const project=snapshot(match[1]);
   const a=linkTo(rackPath+'#rack='+project.code+'&tab='+match[2],'Open shared rack · '+project.summary+' ↗');
   a.target='_blank';a.rel='noopener';paragraph.after(a);
  }catch{ /* Leave ordinary text alone when a project is invalid. */ }
 }
 const params=new URLSearchParams(location.hash.slice(1));
 const incoming=params.get('study'),tab=params.get('tab');
 if(!incoming||!tabs.includes(tab))return;
 const thread=channel.querySelector(tab==='thermal'?'#thermal .discussion':'#sag .discussion');
 if(!thread)return;
 let project;
 try{project=snapshot(incoming)}catch{return}
 const body=thread.querySelector('.thread'),input=thread.querySelector('textarea');
 if(!body||!input)return;
 const link=rackPath+'#rack='+project.code+'&tab='+tab;
 const text=project.summary+'\n'+location.origin+link;
 if(text.length>input.maxLength)return;
 const card=document.createElement('aside'),heading=document.createElement('h3'),description=document.createElement('p'),status=document.createElement('output');
 heading.textContent='Your rack study';
 description.textContent=project.summary;
 const review=linkTo(link,'Review rack ↗');review.target='_blank';review.rel='noopener';
 const prepare=document.createElement('button');
 prepare.type='button';prepare.textContent='Add to draft';status.setAttribute('aria-live','polite');
 card.append(heading,description,review,document.createElement('br'),prepare,status);
 const evidence=body.querySelector('footer');
 if(evidence)evidence.after(card);else body.prepend(card);
 thread.open=true;
 requestAnimationFrame(()=>card.scrollIntoView({block:'center'}));
 prepare.onclick=()=>{
  const next=input.value?input.value+'\n\n'+text:text;
  if(next.length>input.maxLength){
   status.textContent=' Your existing draft is too long. Shorten it to add this study.';return;
  }
  if(!input.value.includes(link)){input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}))}
  const editor=input.closest('details');
  if(editor)editor.open=true;
  status.textContent=' Added to this draft only. Review before submitting.';
  prepare.disabled=true;
  input.focus();input.scrollIntoView({block:'center'});
 };
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance,{once:true});
else enhance();
