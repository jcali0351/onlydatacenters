/* State visualization around the genuine contact widget; no network requests. */
(function(){
"use strict";
const hero=document.querySelector(".sd-hero"),section=document.querySelector(".sd-content");
if(!hero||!section)return;
const form=section.querySelector("form.tw-form"),status=hero.querySelector("#sd-route-status");
if(!form||!status)return;
const input=(name)=>form.elements.namedItem(name);
const name=input("f_your_name"),email=input("f_email"),phone=input("f_phone"),subject=input("f_subject"),message=input("f_message");
const required=[name,email,message],button=form.querySelector(".tw-submit"),note=form.querySelector(".tw-form-note"),error=form.querySelector(".tw-form-error");
if(required.some(x=>!x)||!subject||!phone||!button||!note||!error)return;
const group=section.querySelector(".sd-intents"),buttons=Array.from(group.querySelectorAll("button[data-subject]"));
const progress=section.querySelector("#sd-progress"),count=section.querySelector("#sd-progress-count");
let chosen="",suggested="",lastPhase="",observing=false,scheduled=false;
const addHint=(el,id,content,cls="")=>{
 const hint=document.createElement("small");hint.className="sd-field-hint "+cls;hint.id=id;hint.textContent=content;
 el.closest(".tw-field").append(hint);
 const ids=(el.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean);ids.push(id);el.setAttribute("aria-describedby",ids.join(" "));
 return hint;
};
addHint(phone,"sd-phone-hint","Optional");
addHint(subject,"sd-subject-hint","Optional. A short summary helps us route your message.");
const counter=addHint(message,"sd-message-count","0 / 5,000 characters","sd-msg-counter");
function validity(){return required.filter(el=>el.value.trim()&&el.checkValidity()).length;}
function phase(p,t){
 if(lastPhase===p&&status.textContent===t)return;
 hero.dataset.phase=p;section.dataset.phase=p;status.textContent=t;section.querySelector("#sd-mini-status").textContent=t;lastPhase=p;
}
function errors(){
 form.querySelectorAll(".tw-field").forEach((field,i)=>{
  const el=field.querySelector("input,textarea,select");
  const err=field.querySelector(".tw-err");
  if(!el)return;
  let ids=(el.getAttribute("aria-describedby")||"").split(/\s+/).filter(x=>x&&!x.startsWith("sd-native-error-"));
  if(err){err.id="sd-native-error-"+i;ids.push(err.id);el.setAttribute("aria-invalid","true");}
  else el.removeAttribute("aria-invalid");
  if(ids.length)el.setAttribute("aria-describedby",ids.join(" "));
  else el.removeAttribute("aria-describedby");
 });
}
function update(){
 const sent=form.classList.contains("tw-sent");
 group.hidden=sent;
 const n=sent?required.length:validity();progress.value=n;count.textContent=n+" of 3 completed";
 const chars=message.value.length.toLocaleString("en-US")+" / 5,000 characters";if(counter.textContent!==chars)counter.textContent=chars;
 errors();
 if(button.disabled){phase("sending","Sending your message…");return;}
 if(form.classList.contains("tw-sent")){phase("sent","Message accepted");return;}
 if(!error.hidden&&error.textContent.trim()){phase("error","Message not sent — review the notice");return;}
 if(form.querySelector(".tw-invalid")){phase("error","Check the highlighted fields");return;}
 if(n===3){phase("ready","Required details ready");return;}
 if(document.activeElement===message||message.value.trim()){phase("compose","Composing your message");return;}
 if(name.value||email.value||document.activeElement===name||document.activeElement===email){phase("identity","Adding your details");return;}
 phase("idle","Ready to compose");
}
function schedule(){if(scheduled)return;scheduled=true;Promise.resolve().then(()=>{scheduled=false;update();});}
function choose(btn){
 const value=btn.dataset.subject;
 if(!subject.value.trim()||subject.value===suggested){
  subject.value=value;suggested=value;chosen=value;
  section.querySelector("#sd-intent-help").textContent="Subject suggested. You can edit it before sending.";
 }else{
  chosen=value;
  section.querySelector("#sd-intent-help").textContent="Your existing subject is unchanged.";
 }
 const prompts = {
  "General feedback":"Which page or tool did you try? What would make it more useful?",
  "Partnership or sponsor inquiry":"Tell us about your organization and what you would like to work on together.",
  "Advertising inquiry":"Tell us what you would like to advertise and your goals. This is an inquiry, not a commitment.",
  "Data correction":"Which facility or page? What should change? Include a source if you have one.",
  "Missing data center":"Share the site name, city, operator and a link to a public source.",
  "Methodology question":"Which figure or method would you like to understand?"
 };
 message.placeholder=prompts[chosen]||"What would you like us to know?";
 buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.subject===chosen)));
 schedule();
}
buttons.forEach(b=>b.addEventListener("click",()=>choose(b)));
group.hidden=false;section.classList.add("is-enhanced");
form.addEventListener("input",e=>{
 const el=e.target;if(!el.matches("input,textarea"))return;
 // Clear local errors only after this field becomes valid. Native server errors can be corrected without losing input.
 const field=el.closest(".tw-field");
 if(field&&el.checkValidity()){
  field.classList.remove("tw-invalid");field.querySelectorAll(".tw-err").forEach(x=>x.remove());el.removeAttribute("aria-invalid");
 }
 if(el===subject&&subject.value!==suggested){message.placeholder="";chosen="";buttons.forEach(b=>b.setAttribute("aria-pressed","false"));}
 if(form.classList.contains("tw-sent")){form.classList.remove("tw-sent");note.textContent="";}
 schedule();
});
form.addEventListener("focusin",schedule);form.addEventListener("focusout",schedule);
form.addEventListener("reset",()=>{message.placeholder="";chosen="";suggested="";buttons.forEach(b=>b.setAttribute("aria-pressed","false"));schedule();});
// Capture guard: native widget owns transport and acceptance; no double submits.
form.addEventListener("submit",e=>{
 if(button.disabled){e.preventDefault();e.stopImmediatePropagation();return;}
 if(form.classList.contains("tw-sent")){form.classList.remove("tw-sent");note.textContent="";}
 schedule();
},true);
const observer=new MutationObserver(schedule);
observer.observe(button,{attributes:true,attributeFilter:["disabled"]});
observer.observe(form,{attributes:true,attributeFilter:["class"]});
observer.observe(form.querySelector(".tw-fields"),{childList:true,subtree:true});
observer.observe(note,{childList:true,characterData:true,subtree:true});
observer.observe(error,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
if("IntersectionObserver" in window){
 const io=new IntersectionObserver(entries=>{for(const entry of entries){hero.classList.toggle("is-active",entry.isIntersecting&&!document.hidden);observing=entry.isIntersecting;}});
 io.observe(hero);
 const formIO=new IntersectionObserver(entries=>{for(const entry of entries)section.classList.toggle("is-active",entry.isIntersecting&&!document.hidden);});formIO.observe(form);
 document.addEventListener("visibilitychange",()=>hero.classList.toggle("is-active",observing&&!document.hidden));
}
update();
})();

/* Connect each visible diagram to form state. No field content is copied. */
(() => {
  const hero = document.querySelector('.sd-hero'), panel = document.querySelector('.sd-content');
  const map = hero?.querySelector('.sd-map'), route = map?.querySelector('.sd-route');
  const mini = panel?.querySelector('.sd-mini-route');
  if (!route || !mini || !('IntersectionObserver' in window)) return;

  const node = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [name,value] of Object.entries(attrs)) el.setAttribute(name,value);
    return el;
  };
  // Separate optical lanes behind the original station outlines.
  const lanes = node('g', {'class':'sd-lanes','aria-hidden':'true',fill:'none','stroke-linecap':'round'});
  for (const [i,path] of ['M100 107h46l25-25h49l27 25h79','M100 107h46l25 25h49l27-25h79'].entries()) {
    const lane = node('g',{'class':i ? 'sd-lower' : 'sd-upper'});
    for (const part of ['beam','tip']) lane.append(node('path',{'class':'sd-'+part,d:path,pathLength:100}));
    lanes.append(lane);
  }
  route.after(lanes);
  map.classList.add('sd-wired');

  // Graphical companion to the native progress element. Each node is one required field.
  const trace = node('svg',{viewBox:'0 0 84 24',width:84,height:24,'class':'sd-mini-trace','aria-hidden':'true'});
  const wave = 'M8 12h12l4-6 6 12 4-6h16l4-6 6 12 4-6h12';
  for (const cls of ['sd-track','sd-fill']) trace.append(node('path',{d:wave,'class':cls,pathLength:100,fill:'none'}));
  for (const cx of [8,42,76]) trace.append(node('circle',{cx,cy:12,r:4}));
  mini.append(trace);
  const progress = panel.querySelector('#sd-progress');
  const sync = () => {
    const n = panel.dataset.phase === 'sent' ? 3 : progress.value;
    if (trace.dataset.n !== String(n)) trace.dataset.n = String(n);
  };
  new MutationObserver(sync).observe(progress,{attributes:true,attributeFilter:['value']});
  sync();

  const replay = hero.querySelector('.sd-replay');
  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', () => {
      if (map.classList.contains('sd-in-view')) {
        // A finished CSS animation may have left getAnimations() entirely.
        map.classList.remove('sd-in-view');
        getComputedStyle(map.querySelector('.sd-tip')).animationName;
        map.classList.add('sd-in-view');
      }
    });
  }
  const visible = new Set();
  const wake = el => el.classList.toggle('sd-in-view', visible.has(el) && !document.hidden);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .12) visible.add(entry.target);
      else visible.delete(entry.target);
      wake(entry.target);
    }
  },{threshold:[0,.12]});
  observer.observe(map); observer.observe(mini);
  document.addEventListener('visibilitychange',()=>{wake(map);wake(mini);});
})();
