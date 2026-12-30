(function () {
  'use strict';
  const art = window.ODCGlossaryArt = window.ODCGlossaryArt || Object.create(null);
  const C='#39cde8', W='#d9e9f3', M='#8198b4', A='#f6b86b', G='#62e4b2', D='#192d40';
  const rect=(x,y,w,h,f='#182c40',s='#3d6078',r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="1"/>';
  const path=(d,s=C,w=1.5,fill='none',extra='')=>'<path d="'+d+'" stroke="'+s+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
  const ln=(x,y,x2,y2,s=M,w=1,extra='')=>path('M'+x+' '+y+' L'+x2+' '+y2,s,w,'none',extra);
  const circ=(x,y,r,f=C,s='none',extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" '+extra+'/>';
  const tx=(x,y,t,f=M,a='start',size=8,extra='')=>'<text x="'+x+'" y="'+y+'" fill="'+f+'" font-size="'+size+'" text-anchor="'+a+'" font-family="ui-monospace,Consolas,monospace" letter-spacing=".65" '+extra+'>'+t+'</text>';
  const group=(v,x='')=>'<g '+x+'>'+v+'</g>';
  const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const iso=(x,y,w,h,d,fill='#17364a',edge='#45728a')=>path(`M${x} ${y} l${d} -${d} h${w} l-${d} ${d}z`,edge,.9,'#294b60')+rect(x,y,w,h,fill,edge,0)+path(`M${x+w} ${y} l${d} -${d} v${h} l-${d} ${d}z`,edge,.9,'#0d2133');
  function card(id,body){
    const b='gb'+id, cl=k=>'class="'+b+'-'+k+'"', delay=i=>'style="animation-delay:'+i+'s"';
    const defs='<defs><linearGradient id="'+b+'-base" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#172a3c"/><stop offset=".6" stop-color="#091420"/><stop offset="1" stop-color="#0a1b2b"/></linearGradient><linearGradient id="'+b+'-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#355b6f"/><stop offset="1" stop-color="#132638"/></linearGradient><linearGradient id="'+b+'-heat"><stop stop-color="#44cce7" stop-opacity=".12"/><stop offset="1" stop-color="#f6b86b" stop-opacity=".82"/></linearGradient><pattern id="'+b+'-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" stroke="#94b4cd" stroke-opacity=".085" fill="none" stroke-width=".6"/></pattern><filter id="'+b+'-glow"><feGaussianBlur stdDeviation="1.6" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    const css='<style>@keyframes '+b+'walk{to{stroke-dashoffset:-40}}@keyframes '+b+'signal{0%,100%{opacity:.36}45%,65%{opacity:1}}@keyframes '+b+'lift{0%,100%{transform:translateY(0);opacity:.4}50%{transform:translateY(-5px);opacity:1}}@keyframes '+b+'scan{0%{transform:translateX(0);opacity:0}15%,80%{opacity:1}100%{transform:translateX(44px);opacity:0}}.'+b+'-flow{stroke-dasharray:6 5;animation:'+b+'walk 2.4s linear infinite;animation-play-state:paused}.'+b+'-pulse{animation:'+b+'signal 2.8s ease-in-out infinite;animation-play-state:paused}.'+b+'-lift{animation:'+b+'lift 3s ease-in-out infinite;animation-play-state:paused}.'+b+'-scan{animation:'+b+'scan 2.7s ease-in-out infinite;animation-play-state:paused}.odc-glossary-figure.is-active svg .'+b+'-flow,.odc-glossary-figure.is-active svg .'+b+'-pulse,.odc-glossary-figure.is-active svg .'+b+'-lift,.odc-glossary-figure.is-active svg .'+b+'-scan{animation-play-state:running}@media(prefers-reduced-motion:reduce){.'+b+'-flow,.'+b+'-pulse,.'+b+'-lift,.'+b+'-scan{animation:none!important}}</style>';
    const bg='<rect x="0" y="0" width="300" height="180" rx="8" fill="url(#'+b+'-base)"/><rect x="0" y="0" width="300" height="180" rx="8" fill="url(#'+b+'-grid)"/>'+path('M13 32V13H32 M268 13H287V32 M13 148V167H32 M268 167H287V148','#547188',1)+ln(16,158,284,158,'#31495d',.7);
    return '<svg viewBox="0 0 300 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+defs+css+bg+body({b,cl,delay,glow:'filter="url(#'+b+'-glow)"'})+'</svg>';
  }
  // Capability boundary: the frontier moves as model research advances, not a universal score.
  art['Frontier model']=card(17,({cl,delay,glow})=>{
    let s=tx(20,26,'CAPABILITY FRONTIER',W)+path('M34 138V42 M34 138H271','#627d93',1)+tx(30,43,'HIGH',M,'end',7)+tx(269,149,'TIME',M,'end',7);
    s+=path('M34 127L67 119 99 106 131 85 163 74 194 55 230 43 267 30',C,1.8,'none',cl('flow'));
    s+=path('M34 138L34 127 67 119 99 106 131 85 163 74 194 55 230 43 267 30V138Z','#265c73',.5,'#1b4458');
    s+=arr(6,i=>{const x=62+i*36, y=[126,115,98,83,64,49][i];return rect(x-11,y,22,138-y,'#213d51','#405f74',1)+circ(x,y,2.5,i===5?G:C,'none',cl('pulse')+' '+delay(-i*.42));});
    s+=path('M189 58 L233 35',W,1,'none','stroke-dasharray="2 3"')+circ(233,35,7,'none',C,cl('pulse')+' '+glow)+tx(254,28,'LATEST',G,'end',7)+tx(46,153,'EARLIER MODELS',M,'start',7);return s;
  });
  // Ten 100 MW blocks connected to one illustrative 1 GW bus.
  art['Gigawatt (GW)']=card(18,({cl,delay})=>{
    let s=tx(22,25,'POWER SCALE',W)+tx(278,25,'1 GW = 1,000 MW',C,'end',10);
    s+=rect(24,45,252,102,'#102536','#55748a',6)+path('M35 96H265',C,3)+path('M35 96H265',W,1,'none',cl('flow'));
    s+=arr(10,i=>{const x=43+(i%5)*47,y=i<5?57:109;return rect(x,y,29,25,'#213f54','#5c7c93',2)+rect(x+5,y+6,19,11,'#16445a','#3fcbe5',1)+ln(x+14,y+(i<5?25:0),x+14,96,C,1)+circ(x+14,y+(i<5?25:0),2,C,'none',cl('pulse')+' '+delay(-i*.25))+tx(x+14,y+21,'100',W,'middle',6);});
    return s+tx(150,154,'TEN × 100 MW',M,'middle',7);
  });
  // Parallel arithmetic lanes illustrated by separate core groups on a processor package.
  art['GPU']=card(19,({cl,delay,glow,b})=>{
    let s=tx(20,26,'PARALLEL PROCESSING',W)+iso(77,46,126,87,13,'url(#'+b+'-metal)','#65869a');
    s+=rect(89,55,102,65,'#11283a','#718fa3',3)+arr(24,i=>{const x=94+i%6*15,y=61+Math.floor(i/6)*13;return rect(x,y,11,9,'#19485c','#4ae1ed',1)+circ(x+5.5,y+4.5,1.8,C,'none',cl('pulse')+' '+delay(-i*.07));});
    s+=arr(4,i=>path('M25 '+(62+i*17)+'H57L77 '+(70+i*12),C,1.3,'none',cl('flow')+' '+delay(-i*.2))+path('M203 '+(70+i*12)+'L226 '+(62+i*17)+'H274',G,1.2,'none',cl('flow')+' '+delay(-i*.3)));
    s+=arr(9,i=>rect(79+i*13,134,7,5,A,'#8c6e48',0))+tx(25,54,'TASKS',M)+tx(274,54,'RESULTS',G,'end')+tx(150,151,'MANY CORES • MANY WORK ITEMS',W,'middle',7);return group(s,glow);
  });
  // A reference-normalized unit, not a claim that all accelerators perform identically in real workloads.
  art['H100-equivalent (H100e)']=card(20,({cl,delay,b})=>{
    let s=tx(20,25,'NORMALIZED ACCELERATOR CAPACITY',W)+iso(28,53,63,41,9,'#1c3b50')+rect(40,62,38,24,'#0f293a',C)+tx(60,77,'REF',W,'middle',10)+ln(100,79,124,79,C,2)+rect(124,54,151,50,'#102235','#42657d',5);
    s+=tx(136,67,'REFERENCE UNIT',M)+tx(136,90,'1 H100e',C,'start',14)+path('M235 79h27',C,2,'none',cl('flow'));
    s+=arr(4,i=>rect(30+i*61,118,47,19,i===3?'#22564c':'#183b4d',i===3?G:C,2)+tx(54+i*61,131,['DEVICE','WORKLOAD','METRIC','UNITS'][i],W,'middle',6.5)+path('M'+(77+i*61)+' 127h13',i===3?'none':M,1,'none',i===3?'':cl('flow')+' '+delay(-i*.4)));
    return s+tx(150,150,'COMPARE USING THE SAME ASSUMPTIONS',M,'middle',7);
  });
  // Vertical DRAM dies linked by through-silicon vias, above a wider interposer.
  art['HBM']=card(21,({cl,delay,b})=>{
    let s=tx(20,25,'HIGH-BANDWIDTH MEMORY',W)+iso(44,123,189,17,15,'#14384b','#5b8ea0')+tx(142,149,'SILICON INTERPOSER',M,'middle',7);
    s+=iso(165,87,62,25,8,'#2a485b','#7a97ac')+tx(196,103,'LOGIC',W,'middle',9);
    s+=arr(6,i=>{const y=111-i*13;return iso(57,y,76,9,14,'url(#'+b+'-metal)',i===5?C:'#6592a8')+arr(5,j=>circ(64+j*12,y+4,1.4,'#68cde4','none',cl('pulse')+' '+delay(-i*.22-j*.08)));});
    s+=arr(4,i=>path('M'+(70+i*15)+' 46V124L'+(170+i*9)+' 129',C,1,'none',cl('flow')+' '+delay(-i*.25)));
    s+=path('M147 43h18v20',M,1)+tx(170,43,'STACKED',W)+tx(170,54,'DRAM DIES',W)+tx(147,78,'TSVs',G,'start',7);return s;
  });
  // A globe with connected regional infrastructure, not a specific firm's geographic footprint.
  art['Hyperscaler']=card(22,({cl,delay,glow})=>{
    let s=tx(20,25,'GLOBAL INFRASTRUCTURE',W)+circ(150,90,50,'#153247','#54768b')+group(path('M100 90H200 M150 40V140 M107 67Q150 84 193 67 M107 113Q150 96 193 113 M150 40C120 56 120 124 150 140 M150 40C180 56 180 124 150 140','#52819a',.8),'opacity=".7"');
    [[111,66,35,42],[188,72,232,42],[115,112,35,120],[186,113,232,120]].forEach(([x,y,u,v],i)=>{s+=path('M'+x+' '+y+'Q'+((x+u)/2)+' '+(y-10)+' '+(u+16)+' '+(v+13),C,1.5,'none',cl('flow')+' '+delay(-i*.5))+circ(x,y,3,C,'none',cl('pulse')+' '+glow)+iso(u,v,30,16,5,'#1b4152','#6892a6')+arr(3,j=>rect(u+4+j*8,v+4,5,8,'#49bacd','#2f6e85',1));});
    s+=tx(150,151,'REGIONS  /  CAPACITY  /  SERVICES',M,'middle',7);return s;
  });
  // Nonconductive liquid carries heat away from submerged electronics.
  art['Immersion cooling']=card(23,({cl,delay,b})=>{
    let s=tx(20,25,'DIELECTRIC LIQUID BATH',W)+rect(32,52,175,90,'#12334a','#6b96aa',7)+path('M32 63H207V142H32Z','#2d7685',1,'#153f52');
    s+=arr(4,i=>{const x=47+i*37;return iso(x,74,24,51,7,'#274858','#709aa9')+arr(4,j=>rect(x+4,81+j*10,16,4,'#48bdd0','#477b8f',1))+path('M'+(x+12)+' 123V88',C,1.3,'none',cl('flow')+' '+delay(-i*.4));});
    s+=path('M39 65H197 M44 130H195',C,1.4,'none',cl('flow'))+path('M208 73h23v-16h28v66h-51',C,2,'none',cl('flow'))+rect(239,66,24,42,'#1b4052','#69a4b3',2)+arr(5,i=>ln(242,71+i*7,260,71+i*7,A,.9))+tx(276,139,'HEAT',A,'end',7)+tx(276,149,'EXCHANGER',M,'end',7)+tx(43,151,'SUBMERGED SERVERS',W,'start',7);return s;
  });
  // A prompt moves through a model and produces output tokens sequentially.
  art['Inference']=card(24,({cl,delay,b})=>{
    let s=tx(20,26,'MODEL INFERENCE',W)+rect(22,53,67,76,'#122c3f','#698499',4)+tx(55,65,'PROMPT',M,'middle',7)+arr(4,i=>rect(30,74+i*11,31+(i%2)*13,6,'#315465','#436b80',1));
    s+=iso(119,67,58,43,11,'url(#'+b+'-metal)','#73b7c8')+rect(128,75,40,27,'#173045',C)+tx(148,91,'MODEL',W,'middle',8);
    s+=path('M89 91H119 M177 91H210',C,2,'none',cl('flow'));
    s+=rect(210,53,67,76,'#142e3f','#698499',4)+tx(244,65,'OUTPUT',M,'middle',7)+arr(5,i=>rect(217,75+i*9,30+(i%3)*6,5,i<3?'#397f85':'#27616c',G,1)+circ(219+((i%3)*6),77+i*9,1.4,G,'none',cl('pulse')+' '+delay(-i*.35)));
    return s+tx(150,149,'INPUT → MODEL → GENERATED RESULT',M,'middle',7);
  });
  // Utility grid interconnection requests travel through review, studies, agreement and connection.
  art['Interconnection queue']=card(25,({cl,delay})=>{
    let s=tx(20,25,'UTILITY CONNECTION PROCESS',W)+path('M35 76H266',M,2)+path('M35 76H266',C,1.5,'none',cl('flow'));
    const stages=['FILE','STUDY','AGREE','CONNECT'];
    s+=arr(4,i=>{const x=37+i*75;return circ(x,76,12,'#122f42',i===3?G:C)+tx(x,79,String(i+1),W,'middle',9)+tx(x,101,stages[i],M,'middle',7);});
    s+=arr(5,i=>rect(25+i*28,115,22,13,'#20404f',i===0?G:'#55758a',2)+tx(36+i*28,124,'REQ',W,'middle',5.5)+circ(36+i*28,133,2,i===0?G:A,'none',cl('pulse')+' '+delay(-i*.22)));
    s+=path('M165 121h78v-12',A,1.3,'none','stroke-dasharray="3 4"')+tx(280,143,'QUEUE ≠ APPROVAL',A,'end',7)+tx(23,151,'REQUESTS IN REVIEW',M,'start',7);return s;
  });
  // IT demand is the electricity delivered to compute, storage and network equipment, excluding cooling.
  art['IT load']=card(26,({cl,delay})=>{
    let s=tx(20,25,'IT EQUIPMENT DEMAND',W)+rect(30,52,67,87,'#152a3c','#678499',3)+tx(63,65,'FACILITY',M,'middle',7)+path('M48 81h30v26H48z',M,1,'#223e51')+tx(63,98,'kW',W,'middle',10);
    s+=path('M97 96H127V64H146 M127 96H146 M127 96V128H146',C,2,'none',cl('flow'))+circ(127,96,4,C,'none',cl('pulse'));
    s+=arr(3,i=>{const y=49+i*32;return rect(147,y,126,26,'#183749','#578698',3)+rect(153,y+6,53,14,'#112a39','#42748b',2)+arr(5,j=>circ(159+j*9,y+13,1.5,C,'none',cl('pulse')+' '+delay(-j*.1-i*.3)))+tx(266,y+16,['COMPUTE','STORAGE','NETWORK'][i],W,'end',7);});
    s+=path('M87 144H273',A,1,'none','stroke-dasharray="3 5"')+tx(273,154,'COOLING NOT INCLUDED',A,'end',7);return s;
  });
  // Stylized transformer processing stack: tokens, attention connections, blocks and predictions.
  art['Large language model (LLM)']=card(27,({cl,delay})=>{
    let s=tx(20,25,'LANGUAGE MODEL',W);
    s+=arr(5,i=>rect(25+i*31,40,25,15,'#25495a','#5f9aa9',2)+tx(37.5+i*31,50,['A','DATA','CENTER','IS','…'][i],W,'middle',6));
    s+=arr(4,i=>arr(3,j=>path('M'+(38+i*31)+' 56Q'+(55+i*27)+' 65 '+(70+j*32)+' 75',i===j?C:'#36596e',i===j?1.4:.8,'none',i===j?cl('flow')+' '+delay(-i*.2):'')));
    s+=arr(3,i=>rect(40+i*5,75+i*16,130,13,'#234154','#6794a8',2)+tx(105+i*5,84+i*16,['ATTENTION','TRANSFORM','TRANSFORM'][i],W,'middle',6));
    s+=path('M171 120H196V93H211',C,2,'none',cl('flow'))+rect(210,75,66,59,'#152e42','#7490a1',3)+tx(242,88,'NEXT',M,'middle',7)+arr(3,i=>rect(217,94+i*9,40-i*10,5,i===0?G:'#355769','none',1)+circ(219+i*2,96+i*9,1.3,C,'none',cl('pulse')+' '+delay(-i*.35)));
    return s+tx(150,150,'TOKEN CONTEXT → PREDICTION',M,'middle',7);
  });
  // Round-trip response time is a measured interval, differentiated from throughput.
  art['Latency']=card(28,({cl,delay,glow})=>{
    let s=tx(20,25,'REQUEST / RESPONSE',W)+iso(28,57,49,36,7,'#1f3a4e')+rect(36,65,33,19,'#102639',C)+tx(52,78,'CLIENT',W,'middle',7)+iso(221,57,44,36,7,'#203e50')+arr(3,i=>rect(226,63+i*9,33,6,'#173445','#75a2b3',1))+tx(244,108,'SERVER',W,'middle',7);
    s+=path('M82 62H217',C,1.8,'none',cl('flow'))+path('M217 92H82',G,1.8,'none',cl('flow'))+path('M212 58l6 4-6 4 M87 88l-6 4 6 4',W,1)+tx(150,53,'REQUEST',C,'middle')+tx(150,103,'RESPONSE',G,'middle');
    s+=ln(85,130,216,130,A,1.4)+ln(85,124,85,136,A,1)+ln(216,124,216,136,A,1)+circ(86,130,3,A,'none',cl('pulse')+' '+glow)+circ(216,130,3,A,'none',cl('pulse')+' '+delay(-1.1))+tx(150,145,'ROUND-TRIP TIME',A,'middle',7);return s;
  });
  // Closed loop carries coolant through cold plate, pump, and heat exchanger.
  art['Liquid cooling']=card(29,({cl,delay,b})=>{
    let s=tx(20,25,'CLOSED COOLANT LOOP',W)+iso(48,75,87,43,12,'url(#'+b+'-metal)','#7f9aaa')+rect(59,85,61,21,'#133c4e',C,3)+path('M66 101v-10h9v10h9v-10h9v10h9v-10h11',C,1.4,'none',cl('flow'))+tx(91,126,'COLD PLATE',W,'middle',7);
    s+=path('M57 75V55H155V72',C,3,'none',cl('flow'))+path('M135 98H180V124H250V97',A,3,'none',cl('flow'));
    s+=circ(155,84,12,'#254655','#60a5b5')+path('M148 84l10-6v12z',C,1,'#55cee1')+tx(155,106,'PUMP',M,'middle',7);
    s+=rect(223,55,49,42,'#1c4152','#80a3ae',3)+arr(6,i=>ln(229,61+i*6,266,61+i*6,A,1.5))+path('M155 72V42H247V55',C,2,'none',cl('flow'))+tx(248,110,'HEAT',A,'middle',7)+tx(248,117,'EXCHANGER',M,'middle',6);
    return s+tx(150,151,'COOLANT TRANSPORTS HEAT',M,'middle',7);
  });
  // Instantaneous power: 1,000 kW flowing into a load, not accumulated energy.
  art['Megawatt (MW)']=card(30,({cl,delay,glow})=>{
    let s=tx(20,25,'INSTANTANEOUS POWER',W)+path('M30 112h240',M,1);
    s+=arr(10,i=>rect(28+i*24,84,19,24,'#19465b',C,2)+path('M'+(34+i*24)+' 102v-13h6v13',i===9?G:C,1.4,'none',cl('pulse')+' '+delay(-i*.15)));
    s+=path('M35 75H265',C,2,'none',cl('flow'))+tx(150,53,'1 MW',C,'middle',22,'font-weight="700"')+tx(150,66,'1,000 kW',W,'middle',10)+tx(150,130,'TEN × 100 kW',M,'middle',8)+tx(150,150,'POWER AT THIS MOMENT',W,'middle',7);return group(s,glow);
  });
  // Energy is power integrated over time: area under the simplest constant-power curve.
  art['Megawatt-hour (MWh)']=card(31,({cl,delay,b})=>{
    let s=tx(20,25,'ENERGY = POWER × TIME',W)+path('M40 135V42 M40 135H267',M,1.2)+tx(30,45,'MW',M,'end',7)+tx(268,149,'HOURS',M,'end',7);
    s+=rect(40,65,207,70,'#18475b',C,0)+arr(6,i=>path('M'+(40+i*34.5)+' 65v70',C,.6,'none','opacity=".32"'));
    s+=path('M40 65H247',C,2.2,'none',cl('flow'))+path('M40 135H247V65',G,1.3,'none',cl('pulse'));
    s+=tx(33,69,'1',W,'end',8)+tx(40,148,'0',M,'middle',7)+tx(247,148,'1',W,'middle',8)+tx(150,96,'1 MWh',W,'middle',18,'font-weight="700"')+tx(150,112,'1 MW FOR 1 HOUR',C,'middle',8);return s;
  });
  // Nodes and weighted connections, with propagation moving from one layer to the next.
  art['Neural network']=card(32,({cl,delay,glow})=>{
    let s=tx(20,25,'WEIGHTED NODE NETWORK',W);
    const layers=[[42,[64,91,118]],[104,[51,78,105,132]],[168,[51,78,105,132]],[248,[72,113]]];
    for(let i=0;i<layers.length-1;i++){const [x,ys]=layers[i],[xx,yys]=layers[i+1];ys.forEach((y,j)=>yys.forEach((yy,k)=>{const active=(j+k+i)%4===0;s+=path('M'+x+' '+y+'L'+xx+' '+yy,active?C:'#38566b',active?1.4:.75,'none',active?cl('flow')+' '+delay(-i*.55-j*.2):'opacity=".75"');}));}
    layers.forEach(([x,ys],i)=>ys.forEach((y,j)=>{s+=circ(x,y,7,'#15364b',i===3?G:'#6ab5c5')+circ(x,y,3.2,i===3?G:C,'none',cl('pulse')+' '+delay(-i*.5-j*.08)+' '+glow);}));
    s+=tx(42,149,'INPUT',M,'middle',7)+tx(136,149,'HIDDEN LAYERS',W,'middle',7)+tx(248,149,'OUTPUT',G,'middle',7);return s;
  });
}());