/* Silent Jobs-board background. Never touches the chart, metrics or listings. */
(() => {
  'use strict';
  const hero=document.querySelector('.careers-board .cb-intro');
  const video=hero?.querySelector('#cb-hero-film');
  const button=hero?.querySelector('.cb-film-toggle');
  const label=button?.querySelector('.cb-film-action');
  if(!hero||!video||!button||!label||!video.dataset.src||!video.canPlayType('video/mp4'))return;
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  let inView=false,userPaused=false,starting=false,failed=false;
  const blocked=()=>preference.matches||document.documentElement.dataset.motion==='off'||connection?.saveData===true;
  const mayPlay=()=>!blocked()&&!failed&&!document.hidden&&inView&&!userPaused;
  function setLabel(playing) {
    button.dataset.playing=String(playing);
    button.setAttribute('aria-label',playing?'Pause background film':'Play background film');
    label.textContent=playing?'Pause film':'Play film';
  }
  function stop(release=false) {
    video.pause();
    setLabel(false);
    if(release){
      video.hidden=true;
      if(video.hasAttribute('src')){video.removeAttribute('src');video.load();}
    }
  }
  async function start(){
    if(!mayPlay()||starting||!video.paused)return;
    starting=true;
    try{
      if(!video.hasAttribute('src'))video.src=video.dataset.src;
      video.muted=true;
      await video.play();
      if(!mayPlay())stop(blocked());
    }catch{
      setLabel(false);
      if(video.readyState<2)video.hidden=true;
    }finally{starting=false;}
  }
  function synchronize(){
    const disabled=blocked()||failed;
    button.hidden=disabled;
    if(disabled){stop(true);return;}
    if(!mayPlay()){stop(false);return;}
    start();
  }
  video.addEventListener('play',()=>setLabel(true));
  video.addEventListener('playing',()=>{
    if(!mayPlay()){stop(blocked());return;}
    video.hidden=false;
    setLabel(true);
  });
  video.addEventListener('pause',()=>setLabel(false));
  video.addEventListener('error',()=>{
    if(!video.hasAttribute('src'))return;
    failed=true;
    synchronize();
  });
  button.addEventListener('click',()=>{
    if(blocked()||failed)return;
    if(!video.paused||starting){userPaused=true;stop(false);}
    else{userPaused=false;synchronize();}
  });
  preference.addEventListener?.('change',synchronize);
  connection?.addEventListener?.('change',synchronize);
  document.addEventListener('visibilitychange',synchronize);
  new MutationObserver(synchronize).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      inView=entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>0);
      synchronize();
    },{threshold:0.01}).observe(hero);
  }else{
    const measure=()=>{const r=hero.getBoundingClientRect();inView=r.bottom>0&&r.top<window.innerHeight;synchronize();};
    window.addEventListener('scroll',measure,{passive:true});
    window.addEventListener('resize',measure,{passive:true});
    measure();
  }
  synchronize();
})();
