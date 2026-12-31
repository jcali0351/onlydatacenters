(function(root,factory){"use strict";if(typeof module==="object"&&module.exports)module.exports=factory();else root.ODCVoiceCast=factory();})(globalThis,function(){"use strict";
const roles=Object.freeze({activist:9,neighbor:9,organizer:6,planner:6,chair:6,councilor:6});
const idOK=/^[a-z0-9-]{1,64}$/;
function create({inventory,audioFactory,baseUrl,now=()=>performance.now(),onCaption=()=>{}}){
 const base=new URL(baseUrl),clips=new Map(),nextBySpeaker=new Map(),failed=new Map();
 for(const c of inventory){if(!idOK.test(c.id)||c.asset!=="voice/"+c.id+".wav"||clips.has(c.id)||typeof c.subtitle!=="string")throw Error("invalid voice inventory");clips.set(c.id,Object.freeze({...c}));}
 let opted=false,running=false,visible=true,volume=.8,active=null,epoch=0,globalNext=0,disposed=false;
 const cap=v=>{try{onCaption(v);}catch{}};
 function stop(){epoch++;const old=active;active=null;if(old){old.audio.onended=old.audio.onerror=null;try{old.audio.pause();old.audio.removeAttribute("src");old.audio.load();}catch{}}cap(null);}
 function enabled(){return opted&&running&&visible&&volume>0&&!disposed;}
 function settings(s={}){if(typeof s.opted==="boolean")opted=s.opted;if(typeof s.running==="boolean")running=s.running;if(typeof s.visible==="boolean")visible=s.visible;if(typeof s.volume==="number"&&Number.isFinite(s.volume))volume=Math.min(1,Math.max(0,s.volume));if(!enabled())stop();else if(active)active.audio.volume=volume;}
 function folk(role,ordinal){
  if(!Object.prototype.hasOwnProperty.call(roles,role)||!Number.isInteger(ordinal)||ordinal<0||ordinal>=roles[role])return null;
  const exact="folk-"+role+"-"+String(ordinal+1).padStart(2,"0");return clips.has(exact)?exact:clips.has(role+"-01")?role+"-01":null;
 }
 function roleCue(role){if(typeof role!=="string"||!idOK.test(role))return null;const id=role+"-01";return clips.has(id)?id:null;}
 function entityCue(type){if(typeof type!=="string"||!idOK.test(type))return null;const id="entity-"+type+"-01";return clips.has(id)?id:null;}
 async function offer(id,speaker){
  if(!enabled()||!idOK.test(speaker||"")||!clips.has(id))return false;
  const time=now();if(active||time<globalNext||time<(nextBySpeaker.get(speaker)||0)||time<(failed.get(id)||0))return false;
  const clip=clips.get(id),url=new URL(clip.asset,base);if(url.origin!==base.origin)return false;
  globalNext=time+4500;nextBySpeaker.set(speaker,time+30000);if(nextBySpeaker.size>256)nextBySpeaker.delete(nextBySpeaker.keys().next().value);
  let a;try{a=audioFactory();a.preload="none";a.volume=volume;}catch{return false;}
  let token=++epoch;active={audio:a,token};let didError=false;
  function finish(error=false){if(token!==epoch||active?.token!==token)return;if(error){didError=true;failed.set(id,now()+60000);}stop();}
  a.onended=()=>finish();a.onerror=()=>finish(true);
  try{a.src=url.href;await a.play();if(token!==epoch||!enabled()||active?.token!==token){try{a.pause();}catch{}return false;}
   cap({id,subtitle:clip.subtitle,zh:clip.zh||null,language:clip.language||"en-US"});return !didError;
  }catch{finish(true);return false;}
 }
 return Object.freeze({settings,stop,dispose(){disposed=true;stop();},offer,folk,roleCue,entityCue,get playing(){return !!active;}});
}
return Object.freeze({create,roles});});