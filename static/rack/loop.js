// Heat paths in the same lumped thermal model as the time series. The line
// speeds visualize duty, not measured fluid velocity or motor speed.
const airColor='#63e3c5', supply='#5ed8ff', hot='#ffad6e';
const count=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const nval=n=>Number.isFinite(n)?Math.max(0,n):0;
const power=n=>n>0&&n<.05?'<0.1 kW':Number(n.toFixed(1))+' kW';
function attr(el,k,v){if(el.getAttribute(k)!==String(v))el.setAttribute(k,v)}
function text(el,v){if(el.textContent!==v)el.textContent=v}
function rotor(radius,blades,name){
  return `<g transform="scale(${radius/20})">
    <g data-rotor="${name}" fill="currentColor" stroke="none">
      ${count(blades,i=>`<path transform="rotate(${360*i/blades})" d="M1-2Q-11-11-2-19Q5-21 9-17Q1-11 3-2Z"/>`)}
    </g>
    <circle r="4.3" fill="#143048" stroke="currentColor" stroke-width="1.6"/>
    <circle r="1.3" fill="#d5f6ff" stroke="none"/>
  </g>`;
}
function housing(w,h){
  return `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="#10273a" stroke="#7295ae" rx="4"/>
    ${count(4,i=>`<circle cx="${(i%2?1:-1)*(w/2-4)}" cy="${(i>=2?1:-1)*(h/2-4)}" r="1" fill="#b1cee0" stroke="none"/>`)}`;
}
function airHandler(){
  return housing(52,52)+`<circle r="21.5" stroke="#638099" fill="#081722"/>
    ${rotor(19,6,'fan')}
    <path stroke="#85acc7" stroke-width=".8" opacity=".5" d="M-15-15L15 15M-15 15L15-15"/>
    <circle r="13" stroke="#c3e2ef" opacity=".25" fill="none"/>`;
}
function rack(){
  return `${housing(50,62)}
  <g stroke-width=".85">
    ${count(5,i=>`<g transform="translate(0 ${10*i-20})">
      <rect x="-20" y="-4" width="40" height="8" fill="#06131f" rx="1" stroke="#5685a4"/>
      <path stroke="#7aa2be" d="${count(10,j=>'M'+(j*2-16)+'-2v4')}"/>
      <path stroke="currentColor" stroke-width="1.8" d="M6 0h5M14 0h1"/>
      </g>`)}
    <path stroke="#91b9cf" d="M-18 31v2h7v-2M18 31v2h-7v-2"/>
  </g>`;
}
function cdu(){
  return `${housing(60,54)}
    <path stroke="currentColor" stroke-width="3" d="M-29-15H0M-29 15H0M18-15H29M18 15H29"/>
    <rect x="2" y="-20" width="19" height="40" rx="2" fill="#071827" stroke="#82abbe"/>
    <path d="${count(6,i=>'M6 '+(i*6-13)+'l11-4')}" stroke="currentColor" stroke-width="2"/>
    <path d="M-13-14v28" stroke="currentColor" stroke-width="3"/>
    <g transform="translate(-12 0)">
      <circle r="12" fill="#0b1c2d" stroke="currentColor" stroke-width="1.4"/>
      ${rotor(9,5,'pump')}
    </g>`;
}
function cooler(){
  return `<path d="M-30-15H30L18 18H-18Z" stroke="#8bb7ce" fill="#123149"/>
    <path stroke="currentColor" stroke-width="1.5" d="${count(7,i=>'M'+(-26+i*2)+' '+(-11+i*4)+'h'+(52-i*4))}"/>
    <path d="M-22-14L-9 17H9L22-14M-16 18v6h-6M16 18v6h6" stroke="#96b4c7" stroke-width="2"/>
    <rect x="-32" y="-22" width="64" height="7" rx="1.5" stroke="#91b6cd" fill="#0d2638"/>
    ${count(2,i=>`<g transform="translate(${i*30-15} -22) scale(1 .38)">
      <ellipse rx="14" ry="14" fill="#061421" stroke="#80a3b9" stroke-width="1.6"/>
      ${rotor(12,5,'reject')}
    </g>`)}
    <path stroke="currentColor" stroke-width="2.5" d="M-32-15h5l12 30H-32"/>`;
}
function segment(i,color){
  return `<g data-channel="${i}" color="${color}">
    <path data-pipe stroke="#07111f" stroke-width="6"/>
    <path data-pipe stroke="currentColor" stroke-width="3"/>
    <path data-pipe data-travel stroke="#f1fcff" stroke-width="1.7" stroke-dasharray="5 27"/>
    <path data-arrow d="M-4-4L3 0-4 4" fill="none" stroke="currentColor" stroke-width="2.3"/>
    <text data-label text-anchor="middle" stroke="none" fill="currentColor" font-size="12"></text>
  </g>`;
}

export function loop(root){
  const labels=['Air cooling','Rack','CDU','Dry cooler'];
  const symbols=[airHandler(),rack(),cdu(),cooler()];
  root.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Heat paths" height="132"
    style="display:block;width:100%;height:132px;border:1px solid #28445e;border-radius:10px;box-sizing:border-box;background:#08192a;margin-block:12px"
    fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Inter,system-ui,sans-serif">
    <title></title><desc></desc>
    ${[hot,airColor,hot,supply,hot,supply].map((color,i)=>segment(i,color)).join('')}
    ${symbols.map((symbol,i)=>`<g data-unit="${i}">
      <text data-name y="-46" fill="#d9edf9" text-anchor="middle" font-weight="600">${labels[i]}</text>
      <g data-symbol>${symbol}</g>
      <text data-note y="51" text-anchor="middle" fill="currentColor" font-weight="600" style="font-variant-numeric:tabular-nums"></text>
    </g>`).join('')}
    <g data-flags fill="#071624" stroke="#fead7d">
      ${count(2,()=>'<g data-fault><circle r="8.5"/><path d="M-3-3L3 3M-3 3L3-3" stroke-width="1.7"/></g>')}
    </g>
  </svg>`;
  const svg=root.firstElementChild, desc=svg.querySelector('desc'),tip=svg.querySelector('title');
  const nodes=selector=>Array.from(svg.querySelectorAll(selector));
  const units=nodes('[data-unit]'),notes=nodes('[data-note]'),names=nodes('[data-name]');
  const channels=nodes('[data-channel]'),faults=nodes('[data-fault]');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const actors=[];
  let visible=false,destroyed=false,width=0,compact=false,latest=null;
  function animation(node,keyframes,duration,branch){
    if(!node.animate)return;
    const a=node.animate(keyframes,{iterations:Infinity,duration,easing:'linear'});
    a.pause();
    actors.push({a,branch,running:false,rate:1});
  }
  for(const el of nodes('[data-rotor]')){
    animation(el,[{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],
      el.dataset.rotor==='pump'?2100:2950,el.dataset.rotor==='fan'?0:1);
  }
  const pipes=channels.map((group,i)=>{
    const dash=group.querySelector('[data-travel]');
    animation(dash,[{strokeDashoffset:'0px'},{strokeDashoffset:'-32px'}],1150,i<2?0:1);
    return {dash,paths:group.querySelectorAll('[data-pipe]'),arrow:group.querySelector('[data-arrow]'),label:group.querySelector('[data-label]')};
  });
  function arrange(){
    const actual=Math.round(svg.clientWidth);
    if(!actual||width===actual)return;
    width=actual;
    const w=Math.max(274,width);
    compact=w<540;
    // Keep type upright and readable as the equipment and pipe spans change.
    const scale=Math.min(1,Math.max(.65,(w-75)/338));
    const pad=Math.min(w*.127,82), x=units.map((_,i)=>pad+i*(w-2*pad)/3);
    const half=[26,25,30,32];
    attr(svg,'viewBox','0 0 '+w+' 130');
    units.forEach((unit,i)=>{
      attr(unit,'transform','translate('+x[i]+' 65)');
      attr(unit.querySelector('[data-symbol]'),'transform','scale('+scale+')');
      attr(names[i],'font-size',compact?11:13);
      attr(notes[i],'font-size',compact?10.6:12);
    });
    text(names[0],compact?'Air':'Air cooling');
    const caption=['Exhaust','Intake','Warm return','Supply','Heat out','Cooled fluid'];
    pipes.forEach(({paths,arrow,label},i)=>{
      const j=Math.floor(i/2),low=i%2;
      const start=x[j]+scale*half[j],end=x[j+1]-scale*half[j+1],mid=(start+end)/2;
      const reverse=(j===0)!==Boolean(low),y=65+(low?15:-15)*scale;
      const d='M'+(reverse?end:start)+' '+y+'H'+(reverse?start:end);
      for(const path of paths)attr(path,'d',d);
      attr(arrow,'transform','translate('+mid+' '+y+') rotate('+(reverse?180:0)+')');
      attr(label,'x',mid);attr(label,'y',low?y+18:y-11);
      text(label,end-start>86?caption[i]:'');
    });
    for(const [j,f] of faults.entries()){
      attr(f,'transform','translate('+(x[2*j]+half[2*j]*scale*.87)+' '+(65-21*scale)+')');
    }
    if(latest)paint();
  }
  function paint(){
    if(destroyed||!latest)return;
    const {air,liquid,kw,removed,temp,source,fault,motion}=latest;
    const a=nval(air),l=nval(liquid),capacity=a+l;
    const rejected=Math.min(capacity,nval(removed)),load=nval(kw);
    // The two linear sinks share the same effective temperature, so their
    // shares of the removed heat follow the available capacity fractions.
    const duties=capacity?[rejected*a/capacity,rejected*l/capacity]:[0,0];
    const flow=duties.map(v=>v>.001),loss=[fault==='fan'&&!a,fault==='pump'&&!l];
    const mute='#57728a',running=visible&&!document.hidden&&motion!==false&&!media.matches;
    const liveNotes=[
      loss[0]?'Fan off':!a?'Offline':power(duties[0]),
      !load?(source==='none'?'No power':'Idle'):power(load),
      loss[1]?'Pump off':!l?'Offline':power(duties[1]),
      flow[1]?(compact?'Heat out':'To outside air'):'No flow'
    ];
    const tones=[flow[0]?airColor:mute,!load?mute:source==='battery'?'#ffb570':airColor,flow[1]?supply:mute,flow[1]?supply:mute];
    units.forEach((el,i)=>{
      attr(el,'color',tones[i]);
      attr(notes[i],'fill',i===0&&loss[0]||i===2&&loss[1]?hot:tones[i]===mute?'#a8bed1':tones[i]);
      text(notes[i],liveNotes[i]);
    });
    faults.forEach((f,i)=>attr(f,'visibility',loss[i]?'visible':'hidden'));
    pipes.forEach(({paths,label,dash,arrow},i)=>{
      const enabled=flow[i<2?0:1];
      attr(paths[1],'opacity',enabled?1:.24);
      attr(label,'fill',enabled?'currentColor':'#9cb3c6');
      attr(dash,'visibility',enabled&&running?'visible':'hidden');
      attr(arrow,'visibility',enabled?'visible':'hidden');
    });
    for(const actor of actors){
      const duty=duties[actor.branch],moving=running&&flow[actor.branch];
      if(moving){
        const rate=Math.round(20*(.3+2.6*duty/(duty+34)))/20;
        if(rate!==actor.rate){actor.a.updatePlaybackRate(rate);actor.rate=rate}
      }
      if(moving!==actor.running){
        if(moving)actor.a.play();else actor.a.pause();
        actor.running=moving;
      }
    }
    const delta=load-rejected;
    const balance=Math.abs(delta)<.05?'Heat in and out are balanced.':
      delta>0?power(delta)+' is accumulating as heat.':power(-delta)+' is being removed from stored heat.';
    const state=loss[0]?'Air cooling unavailable. ':loss[1]?'Liquid cooling unavailable. ':'';
    const description=state+'Rack at '+(Number.isFinite(temp)?temp.toFixed(1)+' °C':'modeled temperature')+
      ' with '+power(load)+' input. Air removes '+power(duties[0])+'. The liquid loop transfers '+power(duties[1])+
      ' through the coolant distribution unit to a dry cooler. '+balance;
    attr(svg,'aria-label',description);
    text(tip,description);
    text(desc,'Heat removal is split in proportion to available cooling capacity. Movement shows relative heat transfer, not fluid speed.');
  }
  const size=new ResizeObserver(arrange);
  const inView=new IntersectionObserver(entries=>{
    if(!svg.isConnected){destroy();return}
    visible=entries[entries.length-1].isIntersecting;
    paint();
  });
  function destroy(){
    if(destroyed)return;
    destroyed=true;
    size.disconnect();inView.disconnect();
    document.removeEventListener('visibilitychange',paint);
    media.removeEventListener('change',paint);
    for(const {a} of actors)a.cancel();
  }
  size.observe(svg);
  inView.observe(svg);
  media.addEventListener('change',paint);
  document.addEventListener('visibilitychange',paint);
  arrange();
  const update=state=>{if(!destroyed){latest=state;paint()}};
  update.destroy=destroy;
  return update;
}
