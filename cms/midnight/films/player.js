const figure=document.querySelector("figure.odc-film");
if (!figure || !figure.querySelector("video").canPlayType("video/mp4")) return;
const original=films.findIndex(f=>f.id===figure.dataset.film);
if(original<0)return;
const reduced=window.odcMotion||matchMedia("(prefers-reduced-motion: reduce)");
const manual=()=>reduced.matches||navigator.connection?.saveData;
let modal, cinema, visible=false, selected=original;
const here=()=>visible&&!modal?.open&&!document.hidden;
function player(host,ondisplay){
  const v=host.querySelector("video"), play=host.querySelector(".of-play"), range=host.querySelector(".of-timeline");
  let film, wants=false, pending=0, frame=0, manualPause=false;
  const locked=()=>window.odcPreferences?.get("motion")==="off";
  v.muted=true;
  play.hidden=range.hidden=false;
  function state(){
    play.classList.toggle("of-playing",!v.paused);
    play.setAttribute("aria-label",(v.paused?"Play ":"Pause ")+film.title);
    cancelAnimationFrame(frame); progress();
  }
  function progress(){
    if(!range.matches(":active")){
      const t=pending??v.currentTime;
      range.value=t;
      range.style.setProperty("--t",t/(v.duration||8)*100+"%");
      range.setAttribute("aria-valuetext",Math.round(t*10)/10+" of 8 seconds");
    }
    if(!v.paused)frame=requestAnimationFrame(progress);
  }
  function source(){
    if(!v.hasAttribute("src"))v.src=film.movie;
  }
  function sync(){
    if(locked()){v.pause();play.disabled=range.disabled=true;return}
    if(!wants||!ondisplay()){v.pause();return}
    source();
    const active=film;
    v.play().catch(e=>{
      if(e.name!=="AbortError" && active===film){wants=false;state()}
    });
  }
  function seek(){
    if(v.readyState<1||pending==null)return;
    v.currentTime=pending;pending=null;
  }
  function choose(item,start,at=0){
    wants=false;
    v.pause();
    v.classList.remove("of-ready");
    v.removeAttribute("src");v.load();
    film=item;pending=at;manualPause=false;
    v.poster=item.still;
    host.querySelector("img").src=item.still;
    host.querySelector(".of-title").textContent=item.title;
    host.querySelector("figcaption").textContent=item.caption;
    v.setAttribute("aria-label",item.title);
    play.disabled=range.disabled=locked();
    v.setAttribute("aria-describedby",host.id+"-caption");
    host.querySelector("figcaption").id=host.id+"-caption";
    state();wants=start;
    if(at>0&&!manual())source();
    sync();
  }
  function stop(){wants=false;sync()}
  function preference(){
    if(v.error)return;
    play.disabled=range.disabled=locked();
    wants=!manual()&&!manualPause;
    sync();
  }
  play.addEventListener("click",()=>{wants=v.paused;manualPause=!wants;sync()});
  range.addEventListener("input",()=>{
    pending=Number(range.value);range.style.setProperty("--t",pending/8*100+"%");source();seek();
  });
  v.addEventListener("loadedmetadata",seek);
  v.addEventListener("loadeddata",()=>v.classList.add("of-ready"));
  v.addEventListener("seeked",state);
  v.addEventListener("play",state);
  v.addEventListener("pause",state);
  v.addEventListener("error",()=>{
    if(!v.hasAttribute("src"))return;
    stop();v.classList.remove("of-ready");play.disabled=range.disabled=true;
    play.setAttribute("aria-label","Video unavailable");
    host.querySelector(".of-title").textContent=film.title+" · Still image";
  });
  return {sync,choose,stop,preference,v};
}
figure.id="odc-article-film";
const inline=player(figure,here);
inline.choose(films[original],!manual());
const open=figure.querySelector(".of-library");
if(typeof HTMLDialogElement!=="undefined" && HTMLDialogElement.prototype.showModal){
  open.hidden=false;
  open.addEventListener("click",()=>{
    if(!modal)makeTheater();
    modal.showModal();
    inline.sync();
    pick(original,inline.v.currentTime,!manual());
  });
}
function pick(index,at=0,play=!manual()){
  selected=(index+films.length)%films.length;
  const item=films[selected];
  modal.querySelector("figure").dataset.film=item.id;
  cinema.choose(item,play,at);
  modal.querySelector(".of-count").textContent=String(selected+1).padStart(2,"0")+" / "+String(films.length).padStart(2,"0");
  const article=modal.querySelector("a");
  article.href=item.href;
  article.textContent=location.pathname.endsWith("/"+item.href)?"Back to article":"Read article";
  const list=modal.querySelector(".of-strip");
  [...list.children].forEach((button,i)=>{
    if(i===selected){
      button.setAttribute("aria-current","true");
      const r=button.getBoundingClientRect(),l=list.getBoundingClientRect();
      if(r.right>l.right)list.scrollLeft+=r.right-l.right;
      if(r.left<l.left)list.scrollLeft-=l.left-r.left;
    }else button.removeAttribute("aria-current");
  });
}
function makeTheater(){
  modal=document.createElement("dialog");
  modal.className="odc-theater";
  modal.setAttribute("aria-label","ODC Matrix field films");
  modal.innerHTML=`<div class="of-head"><strong>Field films</strong><span class="of-count"></span>
    <button type="button" class="of-close" aria-label="Close films" autofocus><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>
    <div class="of-info"><button type="button" aria-label="Previous film"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>
    <button type="button" aria-label="Next film"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><a href="#"></a></div>
    <div class="of-strip" role="group" aria-label="Choose a film"></div>`;
  const wide=figure.cloneNode(true);
  wide.id="odc-cinema-film";
  wide.querySelector(".of-library").remove();
  wide.querySelector("video").removeAttribute("src");
  wide.querySelector("figcaption").removeAttribute("id");
  wide.querySelector("figcaption").setAttribute("aria-live","polite");
  modal.querySelector(".of-head").after(wide);
  cinema=player(wide,()=>modal.open&&!document.hidden);
  const close=()=>modal.close();
  modal.querySelector(".of-close").addEventListener("click",close);
  modal.querySelector(".of-info a").addEventListener("click",e=>{
    if(location.pathname.endsWith("/"+films[selected].href)){e.preventDefault();close()}
  });
  modal.querySelectorAll(".of-info button").forEach((b,i)=>b.addEventListener("click",()=>pick(selected+(i?1:-1))));
  const list=modal.querySelector(".of-strip");
  films.forEach((item,i)=>{
    const button=document.createElement("button"),pic=document.createElement("img");
    button.type="button";pic.alt="";pic.src=item.still;
    button.append(pic,item.label);list.append(button);
    button.addEventListener("click",()=>pick(i));
  });
  modal.addEventListener("keydown",e=>{
    if(e.target.matches("input")||e.altKey||e.metaKey||e.ctrlKey)return;
    if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();pick(selected+(e.key==="ArrowRight"?1:-1))}
  });
  modal.addEventListener("close",()=>{cinema.stop();inline.sync()});
  modal.addEventListener("click",e=>{
    if(e.target!==modal)return;
    const b=modal.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
  });
  document.body.append(modal);
}
if("IntersectionObserver" in window){
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting&&entry.intersectionRatio>=.15;inline.sync()},{threshold:[0,.15]}).observe(figure);
}else{visible=true;inline.sync()}
document.addEventListener("visibilitychange",()=>{inline.sync();cinema?.sync()});
const preference=()=>{inline.preference();if(modal?.open)cinema.preference()};
reduced.addEventListener?.("change",preference);
let saving=!!navigator.connection?.saveData;
navigator.connection?.addEventListener?.("change",()=>{
  if(saving===!!navigator.connection.saveData)return;
  saving=!!navigator.connection.saveData;
  preference();
});
