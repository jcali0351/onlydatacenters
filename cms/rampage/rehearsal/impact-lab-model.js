// Ported from the private Impact Lab prototype (TD-FX-01, lab.js SHA-256 in README.md). Its nine cues, seed,
// random sequence, particle recipes, limits and motion are kept number for number, in its own stage units.
// tests/logic.test.mjs checks that against the original. No drawing here, and no game logic: pictures only.
export const LAB_SEED=2026,LIMITS={full:{particles:180,chunks:16,swarm:8},reduced:{particles:54,chunks:6,swarm:4}},MAX_RINGS=10;
// anchor: where the cue happens on the lab's stage. emit: [x,y,colour,full count,reduced count,kind,spread]. ring: [x,y,colour,radius,kind,life]
export const CUES={
  plasma:{color:"#70eaff",anchor:[500,330],life:1.6,emit:[[500,329,"#74efff",62,18,"spark",1.3],[500,330,"#d8faff",22,6,"mote",1]],ring:[500,442,"#70eaff",105,"ring",1.2]},
  thermal:{color:"#ffb36b",anchor:[504,330],life:2.2,emit:[[504,320,"#ffb36b",50,15,"dust",.75],[490,341,"#ffddab",28,7,"mote",.9]],ring:[500,442,"#ffb36b",75,"ring",1.2]},
  swarm:{color:"#c8a4ff",anchor:[300,449],life:1.55,emit:[[280,449,"#c8a4ff",35,9,"mote",.7]],ring:[325,465,"#c8a4ff",72,"ring",1.2]},
  impact:{color:"#e9faff",anchor:[545,447],life:4,emit:[[545,447,"#e9faff",64,16,"spark",1.4],[545,448,"#93a8bb",35,9,"dust",.75]],ring:[545,447,"#c6f2ff",122,"mark",4]},
  flux:{color:"#ff9ed0",anchor:[500,329],life:1.6,emit:[[500,329,"#ff9ed0",42,12,"flux",1.1]],ring:[490,444,"#ff9ed0",88,"ring",1.2]},
  collapse:{color:"#78ffc8",anchor:[785,429],life:2.1,emit:[[785,429,"#78ffc8",23,7,"spark",.75]],ring:[822,445,"#78ffc8",70,"ring",1.7]},
  spider:{color:"#d7c67e",anchor:[225,370],life:2,emit:[[225,370,"#ffe197",36,10,"mote",.8]],ring:[225,428,"#d7c67e",100,"ring",1.2]},
  facade:{color:"#ffd0a5",anchor:[850,280],life:3.2,emit:[[850,280,"#a6b8c5",62,15,"dust",.85],[872,265,"#bdefff",43,10,"glass",1.25],[835,294,"#ffd0a5",20,5,"spark",.8]],ring:[828,355,"#b9dae8",85,"mark",3.2]},
  flyover:{color:"#b6eaff",anchor:[510,311],life:2.7,emit:[[510,222,"#b6eaff",28,7,"mote",.65],[510,400,"#a7bed1",28,7,"dust",.55]],ring:[510,440,"#b6eaff",85,"ring",2]}};
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export const fall=t=>({drop:smooth(t/1.2),settle:Math.sin(t*13)*Math.exp(-t*3.5)}); // the display robot's fall and damped bounce
export function createModel({reduced=false,seed=LAB_SEED,strict=false}={}){
  const lim=LIMITS[reduced?"reduced":"full"];let s=seed>>>0,particles=[],chunks=[],rings=[],falls=[],id=0;
  const rng=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
  // The lab drops new particles when full. A fight never stops, so here the oldest make room; "strict" keeps the lab's rule.
  function emit([x,y,color,full,few,kind,spread],at,share){
    let n=Math.max(1,Math.round((reduced?few:full)*share));if(strict)n=Math.min(n,lim.particles-particles.length);else{n=Math.min(n,lim.particles);const over=particles.length+n-lim.particles;if(over>0)particles.splice(0,over)}
    for(let i=0;i<n;i++){const a=rng()*Math.PI*2,mag=(18+rng()*90)*spread;particles.push({x:x+(rng()-.5)*8,y:y+(rng()-.5)*8,vx:Math.cos(a)*mag,vy:Math.sin(a)*mag*.65-14,size:1+rng()*(kind==="dust"?5:2.2),age:0,life:.52+rng()*(kind==="dust"?1.8:.85),kind,color,at,id:id++})}
  }
  return{limits:lim,get particles(){return particles},get chunks(){return chunks},get rings(){return rings},
    cue(name,at={},share=1){const c=CUES[name];if(!c)return false;
      if(name==="collapse"){falls.push({age:0,at,share});if(falls.length>8)falls.shift()}
      if(name==="facade"){const n=Math.max(1,Math.round(lim.chunks*share));if(strict)chunks=[];else if(chunks.length+n>lim.chunks)chunks.splice(0,chunks.length+n-lim.chunks);
        for(let i=0;i<n;i++)chunks.push({x:786+(i%4)*35+16,y:143+Math.floor(i/4)*25+12,fx:700+rng()*240,fy:315+rng()*45,arc:5+rng()*26,w:19+rng()*12,h:13+rng()*13,age:0,duration:1.05+rng()*.65,angle:(rng()-.5)*4,color:i%2?"#55768a":"#37566a",at,id:id++})}
      for(const e of c.emit)emit(e,at,share);const[x,y,color,radius,kind,life]=c.ring;rings.push({x,y,color,radius,kind,life,age:0,at});if(rings.length>MAX_RINGS)rings.shift();return true},
    step(dt){
      for(const f of falls){f.age+=dt;if(f.age>2.1){f.done=true;emit([831,446,"#b8f4df",12,3,"dust",.6],f.at,f.share)}}falls=falls.filter(f=>!f.done);
      for(const p of particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.45,dt);p.vy+=p.kind==="dust"?-4*dt:48*dt}
      particles=particles.filter(p=>p.age<p.life);for(const r of rings)r.age+=dt;rings=rings.filter(r=>r.age<r.life);for(const c of chunks)c.age+=dt;if(!strict)chunks=chunks.filter(c=>c.age<c.duration+3.2)},
    signature(){let h=2166136261>>>0;for(const p of particles)for(const v of[p.x,p.y,p.vx,p.vy,p.size,p.life])h=Math.imul(h^Math.round(v*1000),16777619)>>>0;return h.toString(16).padStart(8,"0")},
    clear(){particles=[];chunks=[];rings=[];falls=[]}};
}
