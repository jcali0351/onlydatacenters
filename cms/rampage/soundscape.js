import {roomTone} from './cast/s22-mix.js'
// Everything you hear in Total Demolition that is not a single hit: the mixing desk, the recorded shots and blasts,
// and the air of the place. Server halls hum and chatter, coolers and generators run, wind, birds, the city, drones,
// fires and your own boots. See FOLEY.json, WEAPON-ASSETS.md and the S22 Foley inventory.
// Nothing in this file can stop the game: without audio, or without a recording, the older synthesised sound plays.
const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const SCALE=[0,3,5,7,10,12,15,17,19,22,24]; // minor pentatonic, so any two beeps get along
const note=(n,base=440)=>base*2**(SCALE[n%SCALE.length]/12);

export function createSoundscape({ac,noise,touch=false,recordings={},fetchFile}){
  const now=()=>ac.currentTime,gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g};
  // ------------------------------------------------------------ the desk: effects and air, one gentle limiter, one volume
  const limit=ac.createDynamicsCompressor();limit.threshold.value=-13;limit.knee.value=10;limit.ratio.value=9;limit.attack.value=.002;limit.release.value=.16;
  const master=gain(.9,ac.destination);limit.connect(master);
  const fx=gain(1,limit),air=gain(1.4,limit),duck=gain(1,air); // the air drops for a moment after something loud
  // Street echo: three soft returns off the houses, darker each time.
  const send=gain(.2,limit),tail=ac.createConvolver();{const n=ac.sampleRate*(touch?.9:1.6)|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/ac.sampleRate,k=.55*Math.exp(-t*5.2)*(t>.012?1:0)+[.085,.17,.29].reduce((a,e,j)=>a+(t>e+c*.011&&t<e+c*.011+.03?.9/(j+1):0),0);lp+=((Math.random()*2-1)-lp)*Math.max(.06,.5*Math.exp(-t*3));d[i]=lp*k}}tail.buffer=b}
  tail.connect(send);
  const echo=ac.createDelay(1);echo.delayTime.value=.23;const eb=gain(.34,echo),el=ac.createBiquadFilter();el.type="lowpass";el.frequency.value=2600;echo.connect(el);el.connect(eb);const wet=gain(.4,duck);el.connect(wet); // a little digital echo for the machines
  const bed=roomTone(ac,duck,'./cast/')
  document.addEventListener('click',e=>{if(e.target.closest?.('button'))bed.play('click',.07)})
  const me={x:0,z:0,yaw:0};
  function where(x,z){const dx=x-me.x,dz=z-me.z,d=Math.hypot(dx,dz),r=dx*Math.cos(me.yaw)-dz*Math.sin(me.yaw);return{d,pan:d<1?0:clamp(r/d*.85,-.9,.9)}}
  function strip(to,pan=0,lp=0){const p=ac.createStereoPanner();p.pan.value=pan;p.connect(to);if(!lp)return p;const f=ac.createBiquadFilter();f.type="lowpass";f.frequency.value=lp;f.connect(p);return f}

  // ------------------------------------------------------------ recordings
  const clips={};let asked=false,loaded=0;
  function load(){if(asked||!fetchFile)return;asked=true;
    fetchFile('s29-hinge.mp3').then(b=>ac.decodeAudioData(b)).then(buf=>{clips.hinge=[buf]}).catch(()=>{})
    for(const k in recordings)for(const f of recordings[k])fetchFile(f).then(b=>ac.decodeAudioData(b)).then(b=>{(clips[k]??=[]).push(b);loaded++}).catch(()=>{})}
  const last={};
  // Contact feedback is local to the effects bus. Never queue missed cues.
  const contacts=new Set(),due=new Map();
  let quiet=false,muted=false;
  function silence(){bed.gate(false);for(const s of contacts)s.stop();contacts.clear()}
  function feedback(k,x,z){
    if(quiet||muted||document.hidden||ac.state!=="running")return;
    const group=k==="hurt"?"body":k==="clang"||k==="ping"?"steel":"stone";
    const time=now();
    if(time<(due.get(group)||0)||contacts.size>=4)return;
    due.set(group,time+(group==="body"?.24:group==="steel"?.14:.115));
    const v=({hurt:.44,clang:.24,ping:.12,bonk:.21,thud:.32,crack:.23,crash:.34})[k]??.18;
    if(k==='thud'&&where(x,z).d<8&&bed.play('drop',.095))return;
    if(!play(group,v,{x,z,wetness:0,rate:k==="ping"?1.12:k==="thud"?.84:1,contact:true})){
      puff(.095,group==="steel"?1350:520,110,v*.48,{type:"lowpass",to:fx});
    }
  }
  function play(k,v=1,{rate=1,x,z,wetness=.5,to=fx,at=0,contact=false}={}){
    const set=clips[k];if(!set?.length||v<.012)return false;let i=Math.random()*set.length|0;if(set.length>1&&i===last[k])i=(i+1)%set.length;last[k]=i;
    let pan=0,lp=0,vol=v;if(x!==undefined){const w=where(x,z);pan=w.pan;vol*=1/(1+(w.d/17)**1.5);lp=w.d>9?clamp(17000*Math.exp(-w.d/34),900,17000):0;if(vol<.012)return true}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=set[i];s.playbackRate.value=rate*R(.965,1.035);g.gain.value=vol;s.connect(g);g.connect(strip(to,pan,lp));if(wetness){const q=ac.createGain();q.gain.value=wetness;g.connect(q);q.connect(tail)}if(contact){contacts.add(s);s.onended=()=>contacts.delete(s)}s.start(now()+at);return true}

  // ------------------------------------------------------------ small synthesised things
  function blip(f,t,v,{type="sine",to=duck,at=0,slide=1,echoes=.0,pan=0}={}){const o=ac.createOscillator(),g=ac.createGain(),n=now()+at;o.type=type;o.frequency.setValueAtTime(f,n);if(slide!==1)o.frequency.exponentialRampToValueAtTime(f*slide,n+t);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.004);g.gain.setValueAtTime(v,n+t*.55);g.gain.exponentialRampToValueAtTime(.0004,n+t);o.connect(g);const p=strip(to,pan);g.connect(p);if(echoes){const e=ac.createGain();e.gain.value=echoes;g.connect(e);e.connect(echo)}o.start(n);o.stop(n+t+.02)}
  function puff(t,f0,f1,v,{type="bandpass",q=1,to=duck,at=0,pan=0}={}){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=now()+at;s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0004,n+t);s.connect(f);f.connect(g);g.connect(strip(to,pan));s.start(n,Math.random());s.stop(n+t)}
  const loopNoise=()=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;s.start(0,Math.random());return s},glide=(p,v,t=.25)=>p.setTargetAtTime(v,now(),t);

  // ------------------------------------------------------------ machines you stand near. Each voice follows the nearest one of its kind.
  function voice(build){const p=ac.createStereoPanner(),g=ac.createGain();g.gain.value=0;g.connect(p);p.connect(duck);const v={g,p,...build(g)};v.follow=(s,far,loud)=>{if(!s){glide(g.gain,0,.4);return 0}const w=where(s.x,s.z),k=clamp(1-w.d/far,0,1)**1.8*(s.level??1);glide(g.gain,k*loud);glide(p.pan,w.pan);return k};return v}
  const osc=(f,type,v,to)=>{const o=ac.createOscillator(),g=gain(v,to);o.type=type;o.frequency.value=f;o.connect(g);o.start();return o};
  const band=(f,q,v,to)=>{const b=ac.createBiquadFilter();b.type="bandpass";b.frequency.value=f;b.Q.value=q;b.connect(gain(v,to));const s=loopNoise();s.connect(b);return{b,s}};
  const hall=voice(g=>{const o=[osc(60,"sine",.34,g),osc(120,"sine",.4,g),osc(120.7,"triangle",.16,g),osc(241,"sine",.1,g),osc(361.5,"sine",.055,g),osc(722,"sine",.018,g)],n=[band(330,1.3,.6,g),band(1150,1.1,.26,g),band(4200,.9,.08,g)];return{o,n,f0:o.map(x=>x.frequency.value),spin(k){o.forEach((x,i)=>glide(x.frequency,this.f0[i]*(i<2?1:k),1.6))}}});
  const cooler=voice(g=>{const wob=ac.createOscillator(),wg=ac.createGain(),n=band(520,.8,.7,g);wob.frequency.value=7.3;wg.gain.value=130;wob.connect(wg);wg.connect(n.b.frequency);wob.start();return{o:osc(93,"triangle",.26,g),n}});
  const diesel=voice(g=>{const f=ac.createBiquadFilter();f.type="lowpass";f.frequency.value=210;f.Q.value=2;f.connect(gain(1,g));const o=osc(27,"sawtooth",.75,f),chug=ac.createOscillator(),cg=ac.createGain(),n=band(150,1,1.1,g),am=gain(.5,g);chug.frequency.value=13.5;cg.gain.value=.4;chug.connect(cg);cg.connect(am.gain);chug.start();const s=loopNoise(),h=ac.createBiquadFilter();h.type="bandpass";h.frequency.value=900;h.Q.value=.7;s.connect(h);h.connect(am);return{o,n}});
  const rotor=voice(g=>{const f=ac.createBiquadFilter();f.type="bandpass";f.frequency.value=900;f.Q.value=.6;f.connect(gain(1,g));return{a:osc(182,"sawtooth",.4,f),b:osc(189,"sawtooth",.4,f),c:osc(366,"square",.14,f),n:band(2600,1.4,.22,g)}});
  const tracks=voice(g=>{const f=ac.createBiquadFilter();f.type="lowpass";f.frequency.value=320;f.connect(gain(1,g));return{o:osc(34,"sawtooth",.9,f),p:osc(17,"square",.5,f),n:band(1700,2,.12,g)}});
  const train=voice(g=>({o:osc(41,"sawtooth",.18,g),n:band(210,.8,1.3,g),m:band(2300,3,.1,g)}));
  // Outdoors: two layers of wind that breathe, and the city far off.
  const windF=ac.createBiquadFilter(),windG=gain(0,duck);windF.type="bandpass";windF.frequency.value=380;windF.Q.value=.5;windF.connect(windG);loopNoise().connect(windF);
  const leafF=ac.createBiquadFilter(),leafG=gain(0,duck);leafF.type="highpass";leafF.frequency.value=3600;leafF.connect(leafG);loopNoise().connect(leafF);
  const cityF=ac.createBiquadFilter(),cityG=gain(0,duck);cityF.type="lowpass";cityF.frequency.value=140;cityF.connect(cityG);loopNoise().connect(cityF);

  // ------------------------------------------------------------ the beeps: a hall talks to itself
  const talk={
    status(v,p){const a=R(6)|0;blip(note(a,880),.07,v,{type:"triangle",echoes:.7,pan:p});blip(note(a+pick([1,2,3]),880),.09,v,{type:"triangle",at:.09,echoes:.7,pan:p})},
    arpeggio(v,p){let a=R(4)|0;const n=4+R(5)|0,s=pick([.075,.09,.12]);for(let i=0;i<n;i++){blip(note(a,587),s*.8,v*.8,{type:"square",at:i*s,echoes:.5,pan:p});a=clamp(a+pick([-1,1,1,2,3]),0,10)}},
    data(v,p){const n=10+R(18)|0;for(let i=0;i<n;i++)blip(pick([1270,1070,2225,2025,1650]),.028,v*.5,{type:"square",at:i*.031,pan:p})},
    drive(v,p){const n=3+R(9)|0;for(let i=0;i<n;i++)puff(.022,R(1800,3400),900,v*2.4,{q:7,at:i*R(.045,.075),pan:p})},
    relay(v,p){puff(.018,2600,1100,v*3.4,{q:4,pan:p});puff(.02,1500,700,v*2.6,{q:4,at:.055,pan:p})},
    scan(v,p){blip(R(500,800),.5,v*.45,{type:"sine",slide:pick([2.6,.4]),echoes:.8,pan:p})},
    post(v,p){blip(1046,.16,v*.9,{type:"square",pan:p,echoes:.3})},
    morse(v,p){let t=0;for(let i=0;i<5+R(5);i++){const l=pick([.05,.05,.14]);blip(1318,l,v*.55,{at:t,pan:p,echoes:.35});t+=l+.05}},
    turbine(v,p){blip(R(180,240),1.7,v*.5,{type:"triangle",slide:1.9,pan:p})}};
  const chat=["status","status","status","arpeggio","arpeggio","data","drive","drive","relay","relay","scan","post","morse","turbine"];
  function bird(v,p){const f=R(2300,4300),n=2+R(5)|0,k=pick([.8,1.25,1.4]);for(let i=0;i<n;i++)blip(f*R(.94,1.06),R(.05,.1),v,{slide:k*R(.95,1.05),at:i*R(.1,.17),pan:p})}
  function crow(v,p){for(let i=0;i<2+R(2);i++)puff(.2,1150,820,v*2.2,{q:5,at:i*.34,pan:p})}
  function horn(v,p){for(const f of[311,370,415,494])for(const[t,l]of[[0,.9],[1.15,.35],[1.7,1.5]])blip(f,l,v*.22,{type:"sawtooth",at:t,pan:p,to:hornF})}
  const hornF=ac.createBiquadFilter();hornF.type="lowpass";hornF.frequency.value=1100;hornF.connect(duck);{const q=gain(.8,tail);hornF.connect(q)}

  // One update every tenth of a second is plenty: the audio clock smooths what lies between.
  let beepT=1.5,birdT=2,crackT=0,hornT=R(20,50),alarmT=0,acc=0,gust=.4,gustT=0,calm=1;
  function step(dt,w){
    me.x=w.x;me.z=w.z;me.yaw=w.yaw;acc+=dt;if(acc<.1)return;const d=acc;acc=0;const near=(a)=>{let b=null,m=1e9;for(const s of a){const q=(s.x-w.x)**2+(s.z-w.z)**2;if(q<m){m=q;b=s}}return b};
    calm+=((w.quiet?1:0)-calm)*Math.min(1,d*(w.quiet?.25:3));
    const h=near(w.halls)
    if(!quiet&&!muted){bed.gate(true);bed.mix(h?(21-where(h.x,h.z).d)/10:0)}
    const hk=hall.follow(h,46,.115);if(h)hall.spin(.35+.65*(h.level??1));
    cooler.follow(near(w.coolers),18,.075);diesel.follow(near(w.diesels),24,.1);const dr=near(w.drones),rk=rotor.follow(dr,34,.13);if(dr&&rk){const s=1+(dr.v||0)*.03+Math.sin(now()*3)*.02;glide(rotor.a.frequency,182*s,.1);glide(rotor.b.frequency,189*s,.1)}
    tracks.follow(near(w.tanks),55,.17);train.follow(w.train,120,.16);
    if((gustT-=d)<0){gustT=R(2,6);gust=R(.25,1)}glide(windG.gain,.03+.05*gust,1.6);glide(windF.frequency,260+330*gust,1.6);glide(leafG.gain,(.004+.012*gust)*w.trees,1.2);glide(cityG.gain,.075,2);
    if((beepT-=d)<0&&h){const p=where(h.x+R(-14,14),h.z+R(-7,7)),v=.095*hk**.7;beepT=R(.22,1.6)*(touch?1.5:1);if(v>.003&&(h.level??1)>.4)talk[pick(chat)](v,p.pan)}
    if((birdT-=d)<0){birdT=R(1.6,7);if(calm>.6)(Math.random()<.12?crow:bird)(R(.008,.022)*calm,R(-.8,.8))}
    if(w.train&&(hornT-=d)<0){hornT=R(45,110);horn(.2,where(w.train.x,w.train.z).pan)}
    const f=near(w.fires);if(f&&(crackT-=d)<0){const p=where(f.x,f.z),v=clamp(1-p.d/24,0,1)**2;crackT=R(.02,.1);if(v>.02){puff(R(.01,.05),R(900,4200),500,v*R(.05,.22),{q:2.5,pan:p.pan});if(Math.random()<.3)puff(.5,420,160,v*.12,{q:.7,pan:p.pan})}}
    if(w.fault&&(alarmT-=d)<0){alarmT=1.15;const p=where(w.fault.x,w.fault.z),v=.075*clamp(1-p.d/45,0,1);if(v>.004){blip(987,.12,v,{type:"square",pan:p.pan,echoes:.3});blip(784,.16,v,{type:"square",at:.15,pan:p.pan,echoes:.3})}}
  }
  const deck={road:[190,90,.17],grass:[950,300,.1],rubble:[1700,420,.17]};
  function boot(on,run){if(on==='road'&&bed.play(run?'heavy':'road',.13))return;const[a,b,v]=deck[on]||deck.road;puff(.075,a*R(.9,1.15),b,v*(run?1.25:.8),{type:on==="road"?"lowpass":"bandpass",q:.8,to:fx,pan:R(-.12,.12)});puff(.028,R(2200,3600),900,.018,{q:1.5,to:fx})}
  // The site speaking to you, not to itself
  const cue={tool:()=>{blip(1174,.045,.05,{type:"triangle",to:fx});blip(1568,.05,.045,{type:"triangle",to:fx,at:.05})},build:()=>{puff(.35,300,90,.35,{type:"lowpass",to:fx});[0,2,3,5].forEach((n,i)=>blip(note(n,523),.1,.05,{type:"triangle",at:.18+i*.07,echoes:.5,to:fx}))},fixed:()=>[3,5,8].forEach((n,i)=>blip(note(n,523),.12,.055,{type:"triangle",at:i*.08,echoes:.5,to:fx})),contract:()=>[0,2,3,5,3,5,8].forEach((n,i)=>blip(note(n,523),i===6?.5:.1,.07,{type:"triangle",at:i*.1,echoes:.6,to:fx})),pickup:()=>{blip(1318,.05,.04,{type:"triangle",to:fx});blip(1760,.07,.035,{type:"triangle",to:fx,at:.045})},land:()=>puff(.09,700,180,.12,{type:"lowpass",to:fx}),loot:()=>[0,3,5].forEach((n,i)=>blip(note(n,784),.09,.05,{type:"triangle",at:i*.055,echoes:.35,to:fx})),epic:()=>[0,3,5,8].forEach((n,i)=>blip(note(n,523),.22,.06,{type:"triangle",at:i*.07,echoes:.7,to:fx})),legend:()=>{[0,2,3,5,7,8].forEach((n,i)=>blip(note(n,523),i>4?.7:.16,.07,{type:"triangle",at:i*.075,echoes:.8,to:fx}));blip(130,.9,.12,{type:"sine",to:fx})},level:()=>{[0,3,5,8,5,8].forEach((n,i)=>blip(note(n,392),i===5?.9:.14,.08,{type:"triangle",at:i*.09,echoes:.8,to:fx}));blip(98,.8,.14,{type:"sine",to:fx})},equip:()=>{puff(.06,1800,500,.16,{type:"bandpass",to:fx});blip(660,.05,.04,{type:"triangle",to:fx,at:.05})},learn:()=>[0,5].forEach((n,i)=>blip(note(n,659),.14,.055,{type:"triangle",at:i*.07,echoes:.5,to:fx})),denied:()=>{blip(220,.1,.06,{type:"square",to:fx});blip(174,.16,.06,{type:"square",to:fx,at:.11})}};
  function loud(k=1){const n=now();duck.gain.cancelScheduledValues(n);duck.gain.setTargetAtTime(clamp(1-.75*k,.15,1),n,.015);duck.gain.setTargetAtTime(1,n+.12+.35*k,.5+.5*k)}
  return{fx,air,tail,load,play,feedback,step,boot,
    hinge(x,z){
      if(quiet||muted||document.hidden||ac.state!=='running'||contacts.size>=4||now()<(due.get('hinge')||0))return
      const d=where(x,z).d
      if(d>=13)return
      due.set('hinge',now()+.55)
      play('hinge',.22*(1-d/13),{x,z,contact:true,wetness:0})
    },cue:k=>cue[k]?.(),loud,talk,bird,horn,has:k=>!!clips[k]?.length,get loaded(){return loaded},
    volume(v){muted=v<=0;if(muted)silence();glide(master.gain,.9*v,.05)},hush(q){quiet=q;if(q)silence();glide(air.gain,q?0:1.4,q?.08:.4)}};
}
