// Four-layer teaching diagrams. All geometry is original and schematic.
(() => {
  'use strict';
  const C = '#53d7ff', G = '#56ebcd', A = '#ffb671', L = '#aea5ff', W = '#cfedff';
  const specs = [
    {
      name:'Liquid cooling', title:'Inside a cold plate', trace:'Follow the heat', order:[3,2,1,0],
      caption:'Heat travels up from the chip. Coolant carries it away.',
      labels:['Ports','Channels','Interface','Processor'],
      titles:['Supply and return','Microchannels','Thermal interface','Processor package'],
      text:[
        'The blue inlet brings cooler liquid to the plate. The warm return sends heat back to a heat exchanger. The two streams stay separate at the ports.',
        'Coolant splits across narrow channels in the copper plate. Thin fins add surface area, helping heat move from metal into the flowing liquid.',
        'A thin layer of thermal material fills small gaps between the chip package and the plate. Heat crosses this layer by conduction.',
        'The processor turns electrical power into heat. A metal lid spreads that heat over a larger area before it reaches the cold plate.'
      ], color:[C,G,A,A]
    },
    {
      name:'Rack power', title:'Inside a power shelf', trace:'Follow the power', order:[0,1,2,3],
      caption:'One AC-fed design, from the rack input to the chip.',
      labels:['AC input','Converters','DC bus','Regulators'],
      titles:['Incoming AC','Power modules','DC busbars','Voltage regulators'],
      text:[
        'AC power enters the shelf through protected inputs. Each feed supplies a group of power modules. The channels below show one possible arrangement.',
        'Power supplies convert AC to regulated DC. Several modules can share the load. The fans at the front move air through their heat sinks.',
        'Wide copper bars distribute DC to the server trays. Separate conductors carry supply and return current. The taps connect each tray to the bars.',
        'Converters on the server board step the bus voltage down again. Local regulators supply the low voltages that the processor and memory use.'
      ], color:[A,C,A,G]
    },
    {
      name:'Fiber optics', title:'Inside an optical link', trace:'Follow the signal', order:[0,1,2,3],
      caption:'From an electrical signal to a pulse of light.',
      labels:['Switch chip','Lanes','Optics','Fiber pairs'],
      titles:['Switch silicon','Electrical lanes','Optical transceivers','Duplex fiber'],
      text:[
        'A switch reads a packet and chooses an output port. Its high-speed interfaces send the bits toward the selected optical module.',
        'Pairs of copper traces carry the electrical signal across the board. Matching the lengths within a pair helps both signals arrive together.',
        'A transmitter encodes the data on light. In the other direction, a photodetector converts incoming light back into an electrical signal.',
        'This example uses two strands per link. One sends light while the other receives it. The moving highlights indicate direction, with time slowed for clarity.'
      ], color:[L,C,G,L]
    }
  ];
  const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
  // Oblique projection shared by surfaces, components, fittings and traces.
  const pt = (x,y,z=0) => [+(x+.8*y).toFixed(2), +(.20*x-.42*y-z).toFixed(2)].join(',');
  const line = (points,col,w=1,extra='') => `<path d="M${points.map(p=>pt(...p)).join('L')}" stroke="${col}" stroke-width="${w}" fill="none" ${extra}/>`;
  const face = (points,fill,edge,w=.85) => `<path d="M${points.map(p=>pt(...p)).join('L')}Z" fill="${fill}" stroke="${edge}" stroke-width="${w}"/>`;
  function box(x,y,z,w,d,h,top='#133755',edge='#89b4cf',front='#092039',side='#103252'){
    const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],e=[x,y+d,z];
    const f=[x,y,z-h],g=[x+w,y,z-h],k=[x+w,y+d,z-h];
    return face([a,b,g,f],front,edge)+face([b,c,k,g],side,edge)+face([a,b,c,e],top,edge);
  }
  function flow(pts,col,w=4,speed=2,delay=0){
    return line(pts,'#031120',w+2)+line(pts,col,w)+
      line(pts,'#f4ffff',Math.max(1.4,w*.44),`class="oc-stream" style="--sec:${speed}s;--delay:-${delay}s"`);
  }
  function stud(x,y,z,r=3,col='#9bc5dc'){
    return `<g transform="translate(${pt(x,y,z)})"><ellipse rx="${r}" ry="${r*.52}" fill="#04192e" stroke="${col}" stroke-width=".95"/><path d="M-1.6 .7l3.2 -1.4" stroke="${col}"/></g>`;
  }
  function base(h=16,top='url(#oc-steel)',edge='#94b8cf'){
    return box(0,0,0,300,160,h,top,edge)+
      [[9,10],[291,10],[9,150],[291,150]].map(p=>stud(...p,0,3.3)).join('')+
      repeat(4,i=>line([[8+i*5,0,-4],[8+i*5,0,4-h]],'#5290b6',1.6))+
      line([[284,0,-6],[292,0,-6]],G,2.6,'class="oc-lamp"');
  }
  function fitting(x,y,col){
    const collar=(z,r,h,c)=>`<g transform="translate(${pt(x,y,z)})">
      <path d="M-${r} 0v${h}a${r} ${r*.46} 0 0 0 ${r*2} 0v-${h}" fill="url(#oc-chrome)" stroke="${c}"/>
      <ellipse rx="${r}" ry="${r*.46}" fill="#153953" stroke="${c}" /></g>`;
    return collar(6,23,6,'#9fbfd4')+collar(18,18,12,col)+collar(24,19,6,col)+collar(35,15,11,W)+
      `<g transform="translate(${pt(x,y,35)})"><ellipse rx="11" ry="5.2" fill="#001225" stroke="${col}" stroke-width="2"/>
      <ellipse rx="7" ry="3" fill="${col}" class="oc-lamp"/></g>`;
  }
  function chip(x,y,size,ink){
    const w=size,d=size*.85;
    return box(x-7,y-7,4,w+14,d+14,4,'#13455c','#47b1cf')+
      repeat(16,i=>line([[x+w*i/16,y-7,4],[x+w*i/16,y,4]],A,1.25))+
      repeat(12,i=>line([[x+w,y+d*i/12,4],[x+w+7,y+d*i/12,4]],A,1.25))+
      box(x,y,13,w,d,9,'url(#oc-chip)',ink,'#163553','#144267')+
      repeat(4,i=>repeat(3,j=>box(x+6+i*(w-10)/4,y+6+j*(d-10)/3,13.5,(w-15)/4,(d-14)/3,.5,'#185579',ink)))+
      line([[x+5,y+4,14],[x+w-4,y+4,14],[x+w-4,y+d-4,14]],ink,1.6);
  }
  function board(ink){
    return base(10,'url(#oc-board)')+
      repeat(2,j=>repeat(8,i=>{
        const a=j?292:8,b=j?244:56,c=j?191:109;
        return line([[a,30+13*i,1],[b,30+13*i,1],[b+(j?-18:18),47+i*9,1],[c,47+i*9,1]],i%3?ink:'#7baad1',1.1);
      }))+
      repeat(2,j=>repeat(4,i=>box(54+j*169,20+i*32,6,23,23,6,'#0c233e',ink)))+
      repeat(13,i=>box(94+i*9,8,3,5,8,3,'#80c9db','#a4cddd'))+
      repeat(18,i=>line([[78+8*i,0,-3],[78+8*i,0,-8]],A,3.5))+
      chip(107,43,86,ink);
  }
  function fan(x,y){
    return `<g transform="translate(${x} ${y}) skewY(11.31)">
      <circle r="13" fill="#03172c" stroke="#acd7ef"/><circle r="11" fill="none" stroke="#35779e"/>
      <g class="oc-spin">${repeat(7,i=>`<path transform="rotate(${i*360/7})" d="M0 0Q-7 -5 -1 -10Q4 -9 2 -6Z" fill="#559cc0"/>`)}</g>
      <circle r="3.3" fill="#092039" stroke="#c1e6ff"/></g>`;
  }
  function cooling(i){
    if(i===0)return base(18)+
      box(25,26,1,250,108,1,'#0b2b46','#5281a6')+
      repeat(8,j=>line([[99+j*14,39,2],[99+j*14,121,2]],'#285776',1.4))+
      flow([[57,81,2],[121,81,2],[136,65,2],[147,65,2]],C,7)+
      flow([[154,95,2],[171,95,2],[184,81,2],[244,81,2]],A,7)+
      fitting(55,81,C)+fitting(245,81,A)+
      repeat(12,j=>line([[300,18+j*11,-5],[300,18+j*11,-13]],'#628faf',2));
    if(i===1)return base(16,'url(#oc-copper)','#ffd09c')+
      box(16,16,1,268,128,1,'#112e44',A)+
      repeat(14,j=>box(44,22+j*8.7,7,212,3.8,6,'#f7bb79','#ffd6a3','#a7633a','#8b4f33'))+
      repeat(7,j=>flow([[33,30+j*17.4,4],[266,30+j*17.4,4]],'url(#oc-temperature)',3,2.3,j*.33))+
      flow([[33,25,6],[33,137,6]],C,10)+flow([[266,137,6],[266,25,6]],A,10);
    if(i===2)return base(9,'url(#oc-copper)','#ffc88e')+
      box(38,20,3,224,120,3,'#385d75','#aed2df')+
      box(86,29,5,128,102,2,'url(#oc-pad)',W)+
      repeat(16,j=>line([[90+j*7.9,34,6],[90+j*7.9,126,6]],'#acdbee',.8))+
      repeat(3,j=>line([[105+j*44,80,6],[105+j*44,80,50]],A,2.8,'class="oc-heat"'));
    return board(A)+repeat(3,j=>line([[123+27*j,72,15],[123+27*j,72,60]],A,2.8,'class="oc-heat"'));
  }
  function power(i){
    if(i===0)return base(22)+repeat(3,j=>{
      const x=j*95+16;
      return box(x,27,11,78,112,11,'#103759','#77aacd')+
        repeat(2,k=>flow([[x+21+36*k,145,12],[x+21+36*k,102,12],[x+33+12*k,83,12],[x+33+12*k,45,12]],k?C:A,6,1.9,k*.9))+
        box(x+11,30,17,56,34,7,'#1d4e70','#84b8d6')+
        repeat(3,k=>box(x+15+17*k,35,23,13,22,6,'#0b243e','#abcee3'))+
        repeat(3,k=>line([[x+19+k*17,42,24],[x+19+k*17+6,42,24]],A,3))+
        repeat(2,k=>box(x+6+35*k,0,-3,30,3,15,'#021629','#5886a7','#061528'))+
        repeat(6,k=>line([[x+10+k*11,0,-7],[x+10+k*11,0,-13]],W,1.7));
    });
    if(i===1)return repeat(3,j=>{
      const x=2+100*j;
      return box(x,0,0,96,160,35,'url(#oc-steel)','#aac7db')+
        repeat(11,k=>box(x+9+7.3*k,20,5,3.5,79,5,'#86bad4','#8ec6e5'))+
        repeat(7,k=>line([[x+96,14+20*k,-6],[x+96,14+20*k,-28]],'#44769a',3))+
        repeat(2,k=>box(x+11+40*k,109,9,33,34,9,'#143f62',A))+
        fan(x+20,(x+20)*.2+17)+fan(x+52,(x+52)*.2+17)+
        line([[x+74,0,-10],[x+85,0,-10]],G,2.6,'class="oc-lamp"')+
        line([[x+73,0,-24],[x+88,0,-24]],'#759abc',4);
    });
    if(i===2)return base(11)+repeat(2,j=>{
      const y=31+72*j;
      const p=[[16,y+13,11],[284,y+13,11]];
      return box(10,y,10,280,26,10,'url(#oc-copper)','#ffce92','#975332','#542d25')+
        flow(j?p.reverse():p,j?G:A,3,2.6)+
        repeat(6,k=>box(25+k*47,y+3,12,15,20,2,'#5d788a',W)+stud(32+k*47,y+13,13,4.5));
    });
    return board(G)+repeat(2,j=>repeat(5,k=>box(23+237*j,16+26*k,7,18,18,7,'#295268','#8de3cf')));
  }
  function optical(i){
    if(i===0)return board(L)+repeat(4,j=>flow([[119+20*j,39,4],[119+20*j,24,4],[96+35*j,13,4],[96+35*j,0,4]],L,2.6,2,j*.5));
    if(i===1)return base(10,'url(#oc-board)')+
      repeat(4,j=>{
        const x=30+j*72;
        return repeat(5,k=>{
          const a=x+k*6, b=91+j*32+k*6;
          return flow([[b,148,2],[b,113-k*6,2],[a,83-k*6,2],[a,20,2]],j%2?L:C,2.6,2.5,k*.5);
        })+box(x-5,6,5,37,15,5,'#123f69',C)+repeat(7,k=>line([[x+k*4.6,7,6],[x+k*4.6,18,6]],A,1.8));
      });
    if(i===2)return base(12)+repeat(4,j=>{
      const x=13+70*j;
      return box(x,0,21,62,134,21,'url(#oc-steel)',W)+
        repeat(7,k=>box(x+6+7.4*k,32,26,4,91,5,'#66b9de','#8cd6e9'))+
        repeat(2,k=>box(x+6+k*27,0,17,22,5,13,'#0a2031',G,'#031629')+
          line([[x+10+k*27,0,10],[x+24+k*27,0,10]],k?L:G,4,'class="oc-lamp"'));
    });
    return base(12)+repeat(4,j=>repeat(2,k=>{
      const x=19+j*70+k*23;
      const wire=[[x,139,6],[x,115,6],[x+14,84,6],[x+14,69,6],[x-2,43,6],[x-2,16,6]];
      return flow(k?wire.reverse():wire,k?L:G,6,2.6,j*.4)+
        repeat(2,m=>box(x-8,m?134:3,9,14,21,9,m?'#2363b3':'#27669b',m?L:G))+
        line([[x-1,8,10],[x-1,18,10]],W,3);
    }));
  }
  function gradients(){
    const metal=(id,colors,vertical=false)=>`<linearGradient id="oc-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">
      ${colors.map((c,j)=>`<stop offset="${j/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    return `<defs>${metal('steel',['#153755','#1e486b','#0f2c4d','#234f6d'])}
      ${metal('copper',['#845235','#e5a969','#965137','#f5b577'])}
      ${metal('board',['#123f4e','#0b2b45','#0c3a43'])}
      ${metal('chip',['#6aacc8','#1a537c','#bce8ff'])}
      ${metal('pad',['#6295aa','#cae7eb','#7296ae'])}
      ${metal('chrome',['#153453','#8cc6df','#123355','#497e9c','#132a46'])}
      ${metal('temperature',[C,G,A])}
      </defs>`;
  }
  // Side elevations remain useful when the motion preference is off.
  function section(type) {
    const path=(d,color,w=2)=>`<path d="${d}" stroke="${color}" stroke-width="${w}"/>`;
    const live=(d,col)=>path(d,col,4)+`<path class="oc-stream" d="${d}" stroke="#fff" stroke-width="1.8"/>`;
    let art;
    if(type===0) art=path('M21 12V65H267V12M41 12V30H247V12',W)+
      path('M20 68H268M60 73H228',A,3)+path('M96 82H192','#fea26f',10)+
      repeat(17,i=>path(`M${48+i*12} 64v-15`,A,4))+
      live('M31 7V40H141',C)+live('M141 40H257V7',A)+
      repeat(5,i=>`<path class="oc-heat" d="M${96+i*24} 80v-31" stroke="${A}" stroke-width="2.5"/>`);
    if(type===1)art=path('M7 48H281','#3c6480')+
      live('M5 47q10 -40 20 0t20 0t20 0t20 0h17',A)+
      path('M99 22H164V74H99ZM107 66L156 30',W)+path('M110 38q5 -9 10 0t10 0M134 57h20M134 62h20',C,2)+
      live('M165 47H281',G)+path('M193 40H273M193 54H273',A);
    if(type===2)art=live('M5 48h16V29h18v19h26V29h15v19h25',C)+
      path('M105 20H154V75H105ZM117 35L142 48L117 61ZM142 35V61',W)+
      path('M154 32H281M154 63H281','#4b6795',2)+live('M154 43H281',G)+live('M281 53H154',L);
    return `<svg class="oc-section" viewBox="0 0 288 95" fill="none" aria-hidden="true" stroke-linejoin="round">${art}</svg>`;
  }
  const lib={C,G,A,L,W,repeat,pt,line,face,box,flow,stud,base,fitting,chip,board,fan};
  const extra={...window.odcCutSystems?.(lib), ...window.odcCutPlant?.(lib), ...window.odcCutLinks?.(lib)};
  const id={cooling:0,power:1,link:2};
  for(const [name,entry] of Object.entries(extra)){
    id[name]=specs.length;
    specs.push(entry);
  }
  function selectFamily(r,s){
    const key=r.sku_id;
    switch(r.category_slug){
      case 'compute_rack':
        if(['Rack','Cabinet','Cluster','Pod'].includes(s.scope))return 'rack';
        return s.cooling==='Liquid'&&extra.liquid?'liquid':'server';
      case 'enclosure_floor':return /soundproof/i.test(r.sku_name)&&extra.quiet?'quiet':'cabinet';
      case 'generation_backup':return 'generator';
      case 'liquid_cooling':return 'cdu';
      case 'power_800v_ups':return 'ups';
      case 'transformer_substation':return key==='sel-sel-487e'&&extra.relay?'relay':undefined;
      case 'metering_acoustics':return key.includes('-pdu-')?'pdu':'meter';
      case 'network_optics':
        if(s.type==='Twinax')return 'dac';
        if(s.type==='Active optical cable')return 'aoc';
        if(/^arista-sfp-(?:(?:1|10)g-t(?:-rp)?|10g-mra-t)$/.test(key))return 'ethernet';
        return s.form?'optic':'switch';
    }
  }
  const path=location.pathname;
  const product=path.startsWith('/tech/hardware/')&&document.querySelector('#inventory');
  const sku=product?JSON.parse(product.textContent).skus.find(s=>s.sku_id===path.split('/').pop()):null;
  const facts=sku?JSON.parse(sku.specs_json):{};
  const chosen=sku?selectFamily(sku,facts):null;
  const related={
    rack:['power','cooling'],server:['power','link'],liquid:['cooling','power'],
    quiet:['server','pdu'],relay:['meter','ups'],
    cabinet:['server','pdu'],switch:['optic','link'],optic:['link','switch'],ethernet:['switch','dac'],
    dac:['switch','optic'],aoc:['link','dac'],generator:['ups','pdu'],meter:['ups','pdu'],
    pdu:['power','cabinet'],cdu:['cooling','rack'],ups:['generator','power']
  };
  // On a detail page, keep the product's primary diagram first and distinguish
  // the two related topics from any hardware built into the particular unit.
  const topics=sku?[chosen,...(related[chosen]||[])].map(k=>id[k]).filter(Number.isInteger):[0,1,2];
  if(sku&&id[chosen]===undefined)return;
  const symbol=k=>[0,id.cdu].includes(k)?0:[1,id.pdu,id.ups,id.generator,id.meter,id.relay].includes(k)?1:
    [id.rack,id.server,id.liquid,id.cabinet,id.quiet].includes(k)?3:2;
  const root=document.createElement('section');
  root.className='odc-cut';
  root.setAttribute('aria-label','Interactive engineering drawings');
  const qs=s=>root.querySelector(s);
  const buttons=['M12 2Q5 10 5 15a7 7 0 0 0 14 0Q19 10 12 2ZM9 14q0 4 4 4',
    'M14 2L4 14h7l-1 8 10-13h-7Z',
    'M2 7h7l5 10h8M2 17h7l5-10h8M18 3l4 4-4 4M18 13l4 4-4 4',
    'M3 3h18v7H3ZM3 14h18v7H3ZM6 6.5h2M6 17.5h2'];
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${d}"/></svg>`;
  root.innerHTML=`<div class="oc-bar"><div role="group" aria-label="Equipment" class="oc-tabs">
    ${topics.map(i=>`<button type="button" data-oc-type="${i}">${icon(buttons[symbol(i)])}${specs[i].name}</button>`).join('')}
    </div><button type="button" class="oc-pause"></button></div>
    <div class="oc-body">
      <div class="oc-stage">
        <div class="oc-drawing"></div>
        <div class="oc-control"><label>Separation <input type="range" min="0" max="100" step="1" value="100" aria-label="Layer separation"></label>
        <button type="button" class="oc-replay">${icon('M4 5v6h6M4 11a8 8 0 1 1 2 7')}Replay</button></div>
      </div>
      <div class="oc-side">
        <div class="oc-code"></div><h2></h2><p class="oc-caption"></p>
        <div class="oc-mini"></div>
        <div class="oc-info" aria-live="polite" aria-atomic="true"></div>
        <div class="oc-actions"><button type="button" class="oc-trace"></button>
          <button type="button" class="oc-next" aria-label="Next step">${icon('M4 12h16m-7-7 7 7-7 7')}</button>
        </div>
      </div>
    </div>`;
  const range=qs('input'),pause=qs('.oc-pause'),trace=qs('.oc-trace'),replay=qs('.oc-replay');
  const motion=window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  let type=-1,part=1,playing=false,paused=false,inView=false,entered=false,progress=0;
  let frame=0,previous=0,opening=-1,printed=false;
  const still=()=>motion.matches||paused||printed;
  const awake=()=>inView&&!document.hidden&&!still();
  const arrows=icon('M6 4l13 8-13 8Z');
  const cancel=()=>{playing=false;progress=0;sync()};
  const layers=()=>root.querySelectorAll('.oc-piece');
  function position(amount){
    const spread=amount/100;
    layers().forEach(p=>{
      const i=+p.dataset.ocId;
      const y=126+i*115+(1-spread)*(1.5-i)*83;
      p.setAttribute('transform',`translate(52 ${y})`);
      const y0=y-7.2, end=116+i*115;
      qs('#oc-lead-'+i).setAttribute('d',`M480 ${y0}H499L540 ${end-8}H557`);
      qs('#oc-dot-'+i).setAttribute('cy',y0);
    });
    range.value=Math.round(amount);
  }
  function select(i){
    part=i;
    const s=specs[type];
    root.style.setProperty('--oc-ink',s.color[i]);
    for(const item of root.querySelectorAll('[data-oc-id]')){
      const active=+item.dataset.ocId===i;
      item.classList.toggle('oc-chosen',active);
      if(item.tagName==='BUTTON')item.setAttribute('aria-pressed',active);
    }
    qs('.oc-info').innerHTML=`<h3><span>0${i+1}</span> ${s.titles[i]}</h3><p>${s.text[i]}</p>`;
    if(sku&&type===id[chosen])modelDetail(i);
  }
  function modelDetail(i){
    const mini=qs('.oc-mini');
    if(['cabinet','quiet'].includes(chosen)&&sku.rack_u_height&&sku.height_mm&&sku.width_mm&&sku.depth_mm){
      if(i!==1){mini.innerHTML=specs[type].section();return}
      const scale=Math.min(76/sku.height_mm,186/(sku.width_mm+sku.depth_mm));
      const w=sku.width_mm*scale,d=sku.depth_mm*scale,h=sku.height_mm*scale;
      const x=(288-w-d-34)/2,y=(81-h)/2;
      const u=Number(sku.rack_u_height);
      // Use the recorded external dimensions. The ticks count positions only.
      mini.innerHTML=`<svg class="oc-section" viewBox="0 0 288 95" fill="none" aria-hidden="true">
        <g transform="translate(${x} ${y})" stroke="${C}">
        <rect width="${w}" height="${h}"/><rect x="${w+34}" width="${d}" height="${h}"/>
        <path d="M-8 0v${h}m-4 0h8m-8 -${h}h8M${w+34} ${h/2}h${d}" stroke="${W}"/>
        ${repeat(u,k=>`<path d="M3 ${3+(h-6)*(k+.5)/u}h${w-6}" stroke-width=".7"/>`)}
        </g><g fill="${W}" font-family="monospace" font-size="11" text-anchor="middle">
        <text x="${x+w/2}" y="93">${u}U</text><text x="${x+w+34+d/2}" y="93">${sku.depth_mm} mm</text></g></svg>`;
    }
  }
  function show(index,start=1){
    const s=specs[index];
    if(index===type){if(part!==start){cancel();select(start)}return}
    type=index;
    const draw=s.draw || [cooling,power,optical][index];
    if(qs('.oc-picker select'))qs('.oc-picker select').value=String(index);
    root.querySelectorAll('[data-oc-type]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ocType===type));
    qs('.oc-code').textContent='FIG. '+String(type+1).padStart(2,'0')+'   /   '+(sku&&index!==id[chosen]?'RELATED SYSTEM':'SCHEMATIC');
    qs('h2').textContent=s.title;
    qs('.oc-caption').textContent=s.caption;
    qs('.oc-mini').innerHTML=s.section?s.section():section(type);
    const group=repeat(4,i=>`<g class="oc-piece" data-oc-id="${i}" stroke-linejoin="round" stroke-linecap="round"><g class="oc-part">${draw(i)}</g></g>`);
    qs('.oc-drawing').innerHTML=`<svg viewBox="0 0 750 562" class="oc-art" aria-hidden="true">
      ${gradients()}
      <g stroke="#67a6cf" fill="none" stroke-width=".85" opacity=".57">
       <path stroke-dasharray="3 7" d="M52 88V529M352 138V555M480 70V511M180 20V460"/>
       <path d="M24 27h14m-7 -7v14M718 27h14m-7 -7v14M24 534h14m-7 -7v14M718 534h14m-7 -7v14"/>
      </g>
      <g class="oc-assembly">${group}</g>
      ${repeat(4,i=>`<g class="oc-lead" data-oc-id="${i}">
        <path id="oc-lead-${i}" stroke="currentColor" stroke-width="1.2" fill="none" pathLength="100"/>
        <circle id="oc-dot-${i}" r="3.1" cx="480" fill="currentColor"/></g>`)}
      </svg><div class="oc-labels" role="group" aria-label="Inspect a layer">
        ${s.labels.map((l,i)=>`<button type="button" data-oc-id="${i}" style="--row:${i}"><span>0${i+1}</span>${l}</button>`).join('')}
      </div>`;
    // Paint bottom to top while retaining top-first keyboard order.
    const groupRoot=qs('.oc-assembly');
    Array.from(groupRoot.children).reverse().forEach(g=>groupRoot.append(g));
    select(start);
    playing=false;progress=0;
    opening=still()?-1:0;
    position(100);
    sync();
  }
  function advance(){
    const order=specs[type].order;
    const n=order.indexOf(part)+1;
    if(playing && n===4){cancel();return}
    select(order[n%4]);
  }
  function step(t){
    frame=0;
    if(!awake())return;
    const dt=previous?Math.min(t-previous,100):0;
    previous=t;
    if(opening>=0){
      opening=Math.min(1,opening+dt/1040);
      position(100-96*(1-opening)**3);
      if(opening===1)opening=-1;
    }
    if(playing){
      progress+=dt;
      if(progress>=4400){progress=0;advance()}
    }
    if(!frame&&(opening>=0||playing))frame=requestAnimationFrame(step);
  }
  function sync(){
    if(still()){
      if(opening>=0){opening=-1;position(100)}
      playing=false;
    }
    pause.disabled=motion.matches;
    pause.innerHTML=motion.matches?'Still':paused?arrows+'Play motion':icon('M8 5v14M16 5v14')+'Pause motion';
    replay.disabled=still();
    root.classList.toggle('oc-running',awake());
    root.classList.toggle('oc-still',still());
    trace.innerHTML=still()?'Start at step 1':playing?icon('M8 5v14M16 5v14')+'Stop trace':arrows+specs[type].trace;
    if(frame)cancelAnimationFrame(frame);
    frame=previous=0;
    if(awake()&&(opening>=0||playing))frame=requestAnimationFrame(step);
  }
  range.addEventListener('input',()=>{opening=-1;position(+range.value)});
  root.addEventListener('click',e=>{
    const t=e.target.closest('button,[data-oc-id]');
    if(!t)return;
    if(t.dataset.ocType!==undefined)show(+t.dataset.ocType);
    if(t.dataset.ocId!==undefined){cancel();select(+t.dataset.ocId)}
    if(t===replay){opening=0;sync()}
    if(t===pause){paused=!paused;sync()}
    if(t===trace){
      if(playing)cancel();
      else{select(specs[type].order[0]);playing=!still();progress=0;sync()}
    }
    if(t.matches('.oc-next')){cancel();advance()}
  });
  function activate(topic,layer=1){
    show(topic,layer);
    const io=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      if(inView&&!entered){entered=true;root.classList.add('oc-seen')}
      sync();
    });
    io.observe(root);
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('beforeprint',()=>{printed=true;sync()});
    window.addEventListener('afterprint',()=>{printed=false;sync()});
  }
  function bindProduct(){
    const heading=document.querySelector('#workshop h1');
    if(!heading)return;
    root.id='equipment-cutaway';
    root.dataset.family=chosen;
    const band=document.createElement('div');
    band.className='oc-facts';
    const notice=document.createElement('div');
    const note=document.createElement('small');
    note.textContent='Illustrative assembly · exact parts and layout vary';
    const jump=document.createElement('a');
    jump.textContent='Specifications and sources ↓';
    jump.href='#equipment-reference';
    heading.nextElementSibling.id='equipment-reference';
    notice.append(note,jump);
    band.append(notice);
    const fields=[
      ['Type',facts.type],['Form',facts.form],['Rate',facts.rate_gbps,' Gb/s'],['Reach',facts.reach_m,' m'],
      ['Length',facts.length_m,' m'],['Ports',facts.ports],['Fabric',facts.bandwidth_tbps,' Tb/s'],
      ['Rack space',sku.rack_u_height,'U'],['Width',sku.width_mm,' mm'],['Depth',sku.depth_mm,' mm'],
      ['Max. equipment',facts.max_equipment_mm,' mm'],['Rated cooling',sku.cooling_capacity_kw,' kW'],
      [facts.scenario?'Study power':'Power',sku.power_kw,' kW'],['Cooling',facts.cooling],['Bus',sku.voltage_bus],
      ['Power rating',facts.nameplate_kw,' kW'],['Max. output',facts.output_kw_max,' kW'],['Frequency',facts.frequency_hz,' Hz'],
      ['Speed',facts.rpm,' rpm'],['Height',sku.height_mm,' mm'],
      ['Mass',sku.weight_kg,' kg']
    ];
    for(const [label,value,unit=''] of fields.filter(f=>f[1]!=null&&f[1]!=='').slice(0,3)){
      const block=document.createElement('div');
      const k=document.createElement('small'), v=document.createElement('b');
      k.textContent=label;v.textContent=(typeof value==='number'?value.toLocaleString('en-US'):value)+unit;
      block.append(k,v);band.append(block);
    }
    root.append(band);
    if(band.childElementCount===1){
      const model=document.createElement('b');
      model.textContent=sku.part_number||sku.sku_name;
      band.append(model);
    }
    heading.after(root);
    activate(id[chosen],specs[id[chosen]].order[0]);
    if(location.hash==='#equipment-cutaway')root.scrollIntoView({block:'start'});
  }
  function addPicker(){
    const label=document.createElement('label');
    label.className='oc-picker';
    label.textContent='Explore equipment';
    const picker=document.createElement('select');
    picker.innerHTML=specs.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('');
    label.append(picker);
    qs('.oc-bar').after(label);
    picker.addEventListener('change',()=>show(+picker.value));
  }
  function illustrateCards(){
    const rows=document.querySelector('#rows8');
    if(!rows)return;
    const inventory=JSON.parse(document.querySelector('#inventory').textContent);
    const lookup=new Map(inventory.skus.map(item=>[item.sku_id,item]));
    // Reuse one SVG master per family, including on pages with many related parts.
    const bank=document.createElementNS('http://www.w3.org/2000/svg','svg');
    bank.setAttribute('aria-hidden','true');
    bank.setAttribute('width','0');bank.setAttribute('height','0');
    bank.style.position='absolute';
    bank.innerHTML=gradients();
    rows.before(bank);
    const masters=new Set();
    function render(){
      for(const a of rows.querySelectorAll('.product8[data-sku-transition]')){
        const frame=a.querySelector('.figure8');
        if(!frame||frame.querySelector('img,.oc-sketch'))continue;
        const item=lookup.get(a.dataset.skuTransition);
        if(!item)continue;
        const name=selectFamily(item,JSON.parse(item.specs_json));
        const family=extra[name];
        if(!family)continue;
        if(!masters.has(name)){
          const assembly=repeat(4,k=>`<g id="oc-mini-${name}-${k}">${family.draw(k)}</g>`);
          bank.querySelector('defs').insertAdjacentHTML('beforeend',assembly);
          masters.add(name);
        }
        const pieces=repeat(4,k=>{
          const i=3-k;
          return `<use href="#oc-mini-${name}-${i}" y="${110+115*i}" style="--packed:${(1.5-i)*47}px"/>`;
        });
        frame.innerHTML=`<svg class="oc-sketch" viewBox="-56 -6 540 565" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${pieces}</svg>
          <small>Explore layers ↗</small>`;
      }
    }
    new MutationObserver(render).observe(rows,{childList:true});
    render();
  }
  if(path==='/tech/hardware'){illustrateCards();return}
  const sample=document.querySelector('[data-odc-cutaway]');
  if(sku){
    bindProduct();
  }else if(sample){
    sample.append(root);
    addPicker();
    activate(0);
    if(path==='/studio/circuit.html'){
      const inspect=key=>{if(Object.hasOwn(id,key))show(id[key]);};
      document.addEventListener('odc:inspect',e=>inspect(e.detail));
      if(sample.dataset.equipment)inspect(sample.dataset.equipment);
    }
  }else if(path==='/tech/stack'){
    const stack=document.querySelector('main .xray');
    if(!stack)return;
    stack.after(root);
    addPicker();
    const follow=()=>{
      const tab=Number(document.querySelector('#tabs [aria-pressed=true]')?.dataset.tab||0);
      const node=Number(document.querySelector('#nodes [aria-pressed=true]')?.dataset.node||0);
      const target=([[1,1,id.pdu,id.ups,id.ups,1,1,1,1],
        [0,0,0,id.cdu,id.cdu,id.cdu,0,0],[id.rack,id.optic,id.switch,id.switch,2,2,2]])[tab][node]??[1,0,2][tab];
      const layer=([ [0,0,0,0,0,0,2,1,3],[3,1,0,0,0,0,0,0],[0,1,2,0,3,3,3] ])[tab][node]||0;
      if(type===-1)activate(target,layer);else show(target,layer);
    };
    follow();
    for(const id of ['tabs','nodes'])document.getElementById(id).addEventListener('click',follow);
  }else if(path==='/tools/rack-lab'){
    const inputs=document.querySelector('main .controls');
    if(!inputs)return;
    inputs.closest('.split').after(root);
    const cool=document.querySelector('#cool');
    addPicker();
    const match=()=>cool.value==='dlc'?0:1;
    activate(match());
    const circuit=document.querySelector('#rackviz');
    const study=document.createElement('div');
    study.className='oc-facts';
    root.append(study);
    let mode=cool.value;
    function adjustFlow(){
      const snapshot=circuit.study;
      if(!snapshot)return;
      const {racks,cooling,load,heat,flow,cdus}=snapshot;
      if(cooling!==mode){mode=cooling;show(match())}
      const label=cool.options[cool.selectedIndex].textContent;
      study.replaceChildren();
      for(const [key,value] of [['Rack Lab scenario',label],['IT load',load],['Heat to liquid',heat],['Coolant flow',flow],['Duty CDUs',cdus]]){
        const block=document.createElement('div');
        const k=document.createElement('small'),v=document.createElement('b');
        k.textContent=key;
        v.textContent=typeof value==='number'?value.toLocaleString('en-US',{maximumFractionDigits:1})+
          (key==='Coolant flow'?' L/min':key==='Duty CDUs'?'':' kW'):value;
        block.append(k,v);study.append(block);
      }
      root.style.setProperty('--oc-rate',String(cooling==='dlc'?0.65+Math.min(2,flow/(300*racks)):1));
    }
    adjustFlow();
    circuit.addEventListener('odc:rack-update',adjustFlow);
  }else if(path==='/tech/catalog'){
    const entries=document.querySelector('#entries');
    if(!entries)return;
    const mapped=new Map([['plate',[0,1]],['pg25',[0,0]],['bus',[1,2]],['vrm',[1,3]],
      ['osfp',[id.optic,2]],['uec',[id.switch,1]],['hollow',[2,3]],['ups',[id.ups,0]],
      ['cdu',[id.cdu,2]],['nvlink',[id.rack,0]],['nvme',[id.server,2]],['powerloop',[id.cdu,0]]]);
    addPicker();
    function appendButton(card){
      const data=mapped.get(card.querySelector('.odc-plate')?.dataset.diagram);
      if(!data||data[0]===undefined||card.querySelector('.oc-open'))return;
      const btn=document.createElement('button');
      btn.className='oc-open';btn.type='button';btn.textContent='Explore cutaway';
      btn.setAttribute('aria-expanded','false');
      card.querySelector('.buttons')?.append(btn);
      btn.onclick=()=>{
        if(root.parentNode===card){
          root.remove();btn.setAttribute('aria-expanded','false');return;
        }
        entries.querySelector('.oc-open[aria-expanded=true]')?.setAttribute('aria-expanded','false');
        card.append(root);
        btn.setAttribute('aria-expanded','true');
        if(type===-1)activate(...data);else show(...data);
        qs('.oc-tabs [aria-pressed=true]').focus({preventScroll:true});
        root.scrollIntoView({block:'nearest'});
      };
    }
    const refresh=()=>entries.querySelectorAll('details.entry').forEach(appendButton);
    refresh();
    new MutationObserver(refresh).observe(entries,{childList:true});
  }else{
    const pages={
      '/learn-power.html':[1,id.transformer,0],'/learn-cloud.html':[1,2,2],
      '/learn-data-centers.html':[1,id.rack,0],'/learn-training.html':[2,id.server,1],
      '/learn-answering.html':[1,id.switch,0],'/learn-siting.html':[1,id.turbine,2],
      '/inside.html':[1,1,1],'/learn-cooling.html':[1,0,1],'/learn-chips.html':[4,0,3],'/field-guide.html':[2,2,2]
    };
    const [before,topic,layer]=pages[path]||[];
    const wrap=document.querySelector('main .html-block .wrap');
    if(!wrap||topic===undefined)return;
    const next=wrap.querySelectorAll('h2:not(.tc-h)')[before];
    if(next)next.before(root);else wrap.append(root);
    if(specs.length>3)addPicker();
    activate(topic,layer);
    if(path.startsWith('/learn-')||path==='/inside.html'||path==='/field-guide.html'){
      const entry=document.createElement('a');
      const focus=path==='/learn-power.html'?'grid':path==='/learn-siting.html'?'plant':
        [id.switch,2].includes(topic)?'fiber':path==='/learn-cooling.html'?'cool':topic===0?'gpu':'hall';
      entry.href='/studio/circuit.html?focus='+focus;
      entry.textContent='Explore this system in the 3D campus builder →';
      const line=document.createElement('p');line.append(entry);root.after(line);
    }
  }
})();
