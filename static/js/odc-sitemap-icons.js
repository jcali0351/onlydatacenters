/* SITEMAP-002: original schematic icon system. Every mark is illustrative, not a factual or brand image.
   All geometry is bounded, deterministic and generated only for visible cards. */
(function(global){
'use strict';
const SPEC = Object.freeze({
  '/':'nexus', '/about.html':'identity', '/ai-hub.html':'neural', '/ai.html':'campus',
  '/calculators.html':'calculator', '/campus-3d.html':'isometric', '/careers.html':'career', '/chips.html':'chip',
  '/command.html':'console', '/compare.html':'compare', '/compute.html':'compute', '/contact.html':'contact',
  '/data.html':'database', '/debate.html':'debate', '/directory.html':'directory', '/field-guide.html':'field',
  '/engineering.html':'draft', '/decision-lab.html':'compare',
  '/glossary.html':'glossary', '/history.html':'timeline', '/inside.html':'rack', '/learn-answering.html':'response',
  '/learn-chips.html':'chip', '/learn-cloud.html':'cloud', '/learn-cooling.html':'thermal',
  '/learn-data-centers.html':'facility', '/learn-energy-per-answer.html':'energy', '/learn-power.html':'power',
  '/learn-siting.html':'siteplan', '/learn-training.html':'training', '/map.html':'map', '/methodology.html':'method',
  '/models.html':'model', '/near.html':'pin', '/neighbors.html':'community', '/news.html':'news',
  '/pipeline.html':'pipeline', '/places.html':'place', '/privacy.html':'shield', '/projects.html':'construction',
  '/remarkable.html':'landmark', '/satellite.html':'satellite', '/sources.html':'source', '/terms.html':'legal',
  '/what-runs-here.html':'workload', '/studio/':'studio', '/studio/arcade.html':'arcade', '/studio/engineer.html':'draft',
  '/tools.html':'toolkit', '/studio/circuit.html':'circuit', '/studio/rack.html':'rack', '/manufacturing.html':'factory',
  '/jobs/':'jobs', '/sitemap.html':'sitemap',
  '/careers/radar':'careerRadar', '/developers/mcp':'api', '/forensics/correlate':'forensics', '/forum':'forum',
  '/intel/globe':'globe', '/legal/covenants':'legal', '/legal/global-compliance':'shield',
  '/live/grid':'grid', '/live/inference':'inference', '/live/nerve':'nerve', '/live/pipeline':'timeline',
  '/orbital/sentinel':'satellite', '/policy/moratoriums':'policy', '/power/nuclear-btm':'reactor', '/radar':'radar',
  '/sim/800v-sst':'power', '/sim/frontier-arbitrage':'compare', '/sim/scale-across':'optical', '/spotter':'camera',
  '/tech/catalog':'catalog', '/tech/hardware':'chip', '/tech/hardware/compare':'compare', '/tech/stack':'stack',
  '/tech/teardown':'teardown', '/tech/vendors':'company', '/tools/bom-studio':'bom', '/tools/campus-builder':'isometric',
  '/tools/civic-brief':'civic', '/tools/compare':'compare', '/tools/compute-econ':'compute', '/tools/embeds':'embed',
  '/tools/fiscal-ledger':'ledger', '/tools/impact':'impact', '/tools/latency':'latency', '/tools/network-xray':'network',
  '/tools/permit-physics':'acoustic', '/tools/rack-lab':'rack', '/tools/site-finder':'siteplan', '/twin':'globe', '/verify':'verify',
  '/companies.html':'company'
});
const BRANCH = Object.freeze({pages:'directory',intelligence:'neural',companies:'company',places:'place',sites:'facility',index:'sitemap'});
const TONES = Object.freeze({
  nexus:'cyan',identity:'blue',neural:'violet',campus:'cyan',calculator:'blue',isometric:'cyan',career:'mint',chip:'violet',
  console:'cyan',compare:'blue',compute:'violet',contact:'mint',database:'blue',debate:'amber',directory:'blue',
  field:'mint',glossary:'blue',timeline:'amber',rack:'cyan',response:'violet',cloud:'blue',thermal:'mint',
  facility:'cyan',energy:'amber',power:'amber',siteplan:'mint',training:'violet',map:'blue',method:'mint',
  model:'violet',pin:'mint',community:'mint',news:'blue',pipeline:'amber',place:'mint',shield:'blue',construction:'amber',
  landmark:'cyan',satellite:'violet',source:'blue',legal:'amber',workload:'violet',studio:'cyan',arcade:'violet',draft:'blue',
  toolkit:'cyan',circuit:'amber',factory:'amber',jobs:'mint',sitemap:'cyan',careerRadar:'mint',api:'violet',forensics:'amber',
  forum:'blue',globe:'cyan',grid:'amber',inference:'violet',nerve:'mint',policy:'amber',reactor:'amber',radar:'cyan',
  optical:'violet',camera:'blue',catalog:'blue',stack:'cyan',teardown:'cyan',company:'blue',bom:'blue',civic:'amber',
  embed:'blue',ledger:'mint',impact:'mint',latency:'cyan',network:'blue',acoustic:'mint',verify:'mint'
});
const fnv=(value,basis)=>{let h=basis>>>0;for(let i=0;i<value.length;i++){h=Math.imul(h^value.charCodeAt(i),16777619)>>>0;}return h;};
const hex=n=>n.toString(16).padStart(8,'0');
function canonical(path){
  if(typeof path!=='string')return '/';
  return path.split(/[?#]/,1)[0]||'/';
}
function describe(path,key='pages'){
  path=canonical(path);const exact=Object.hasOwn(SPEC,path);
  let family = key==='branch' ? BRANCH[path.replace(/^\/branch\//,'')] : key==='companies' ? 'company' : key==='places' ? 'place' : key==='sites' ? 'facility' : SPEC[path];
  if (!family) {
    // New sitemap routes still use meaningful section iconography until reviewed.
    family=path.startsWith('/tech/')?'chip':path.startsWith('/tools/')?'toolkit':path.startsWith('/sim/')?'circuit':path.startsWith('/live/')?'radar':path.startsWith('/studio/')?'studio':path.startsWith('/careers/')?'career':path.startsWith('/legal/')?'legal':path.includes('learn-')?'field':'directory';
  }
  const identity=path,h=fnv(identity,2166136261),h2=fnv(identity.split('').reverse().join(''),0x9e3779b9);
  return Object.freeze({path,key,family,tone:TONES[family],exact,signature:hex(h)+hex(h2),seed:h,variant:h%4});
}
const path=(d,cls='i-line')=>'<path class="'+cls+'" d="'+d+'"/>';
const rect=(x,y,w,h,r=1,cls='i-line')=>'<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>';
const circle=(x,y,r,cls='i-line')=>'<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const line=(x,y,x2,y2,cls='i-line')=>path('M'+x+' '+y+'L'+x2+' '+y2,cls);
const group=(body,cls='i-main')=>'<g class="'+cls+'">'+body+'</g>';
const dots=(positions)=>positions.map(([x,y,r=2])=>circle(x,y,r,'i-dot')).join('');
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const trace=d=>path(d,'i-flow');
const grid=(x=19,y=11,w=70,h=46)=>rect(x,y,w,h,2,'i-pane')+repeat(5,i=>line(x+(i+1)*w/6,y,x+(i+1)*w/6,y+h,'i-faint'))+repeat(3,i=>line(x,y+(i+1)*h/4,x+w,y+(i+1)*h/4,'i-faint'));
function tower(x,y,w=19,h=26,dep=8){
  return path('M'+x+' '+y+'l'+w+' -8 '+dep+' 5 -'+w+' 8Z','i-glass')+
    path('M'+x+' '+y+'v'+h+'l'+w+' -8V'+(y-8)+'L'+x+' '+y+'Z','i-pane')+
    path('M'+(x+w)+' '+(y-8)+'l'+dep+' 5v'+h+'l-'+dep+' -5Z','i-metal')+
    repeat(Math.max(2,Math.floor(h/8)),i=>line(x+3,y+5+i*7,x+w-3,y-1+i*7,'i-faint'));
}
function rack(x=28,y=12,w=22,h=48){
  return rect(x,y,w,h,2,'i-pane')+path('M'+(x+w)+' '+y+'l6 -4v'+h+'l-6 4Z','i-metal')+
  path('M'+x+' '+y+'l6 -4h'+w+'l-6 4Z','i-glass')+
  repeat(5,i=>rect(x+3,y+5+i*8,w-6,5,1,'i-line')+circle(x+w-6,y+7+i*8,1,'i-dot'));
}
function schematic(d){const v=d.variant,h=d.seed, shift=v*3;
  switch(d.family){
    case 'nexus': return path('M56 6 99 31 56 58 13 31Z','i-pane')+path('M56 16 80 31 56 46 32 31Z','i-glass')+path('M38 42V20l18 13 18-13v22','i-heavy')+trace('M13 31H32M80 31H99M56 6V16M56 46V58')+dots([[13,31],[99,31],[56,6],[56,58]]);
    case 'identity': return tower(20,25,27,29,10)+tower(57,19,21,37,9)+path('M12 60H99','i-faint')+rect(44,7,30,7,1,'i-glass')+dots([[49,10],[56,10],[63,10]]);
    case 'neural': return path('M13 18 39 7 62 24 94 12M13 18 32 45 62 24 83 50 94 12M39 7 39 34 83 50M13 18 39 34 62 24 65 55M32 45 65 55 94 12','i-line')+[[13,18],[39,7],[62,24],[94,12],[32,45],[83,50],[39,34],[65,55]].map(([x,y],i)=>circle(x,y,i===2?6:3,'i-dot')).join('')+trace('M13 18 39 34 62 24 83 50');
    case 'campus': return path('M9 44 55 16 103 38 57 65Z','i-faint')+tower(21,27+shift,19,16,10)+tower(48,22,19,24,10)+tower(75,37-shift,15,13,9)+trace('M13 49 57 63 101 40')+dots([[57,63],[13,49]]);
    case 'calculator': return rect(31,7,49,55,4,'i-pane')+rect(38,13,35,13,2,'i-glass')+repeat(3,i=>rect(38+i*12,32,9,7,1,'i-line')+rect(38+i*12,43,9,7,1,'i-line'))+trace('M42 23H56l5-6h7')+circle(70,54,3,'i-dot');
    case 'isometric': return path('M56 5 97 24 56 43 15 24Z','i-glass')+path('M15 24v24l41 18V43M97 24v24L56 66','i-pane')+path('M56 5v17M35 15l42 20M15 35l41 19 41-19','i-line')+trace('M56 66V43L97 24')+dots([[15,24],[56,5],[97,24],[56,66]]);
    case 'career': return rect(22,27,68,32,4,'i-pane')+path('M45 27v-9h22v9M22 39h68M51 37h10v7H51Z','i-line')+circle(55,10,6,'i-dot')+trace('M28 53h18l6-5h12');
    case 'chip': return rect(31,13,50,46,4,'i-pane')+rect(40,22,32,28,2,'i-glass')+rect(47,29,18,14,1,'i-metal')+repeat(6,i=>line(37+i*7,13,37+i*7,6,'i-line')+line(37+i*7,59,37+i*7,65,'i-line'))+repeat(5,i=>line(31,20+i*8,21,20+i*8,'i-line')+line(81,20+i*8,91,20+i*8,'i-line'))+trace('M40 36H47V29H65v14')+dots([[47,29],[65,43]]);
    case 'console': return rect(13,10,86,50,3,'i-pane')+line(13,20,99,20)+dots([[20,15],[25,15],[30,15]])+path('M23 34l8 6-8 6M36 46h17','i-heavy')+repeat(3,i=>rect(63,29+i*9,25-v*2,4,1,'i-faint'))+trace('M63 51h25');
    case 'compare': return rect(14,10,34,46,3,'i-pane')+rect(64,10,34,46,3,'i-pane')+repeat(3,i=>rect(20+i*8,43-(i+1)*7,5,(i+1)*7,0,'i-glass')+rect(70+i*8,43-(3-i)*6,5,(3-i)*6,0,'i-glass'))+path('M48 25h16m-7-6 7 6-7 6M64 43H48m7-6-7 6 7 6','i-line')+trace('M48 25H64');
    case 'compute': return rack(22,11,24,47)+rack(58,11,24,47)+path('M18 61h79M45 35h13','i-line')+path('M93 17l-7 11h7l-6 13','i-heavy')+trace('M45 35H58');
    case 'contact': return rect(17,18,78,38,4,'i-pane')+path('M17 21 56 42l39-21M17 52l28-22m50 22L67 30','i-line')+path('M43 14h26','i-heavy')+trace('M17 21 56 42 95 21')+dots([[56,42]]);
    case 'database': return '<ellipse class="i-glass" cx="56" cy="15" rx="34" ry="10"/>'+path('M22 15v35c0 6 15 10 34 10s34-4 34-10V15M22 27c0 6 15 10 34 10s34-4 34-10M22 39c0 6 15 10 34 10s34-4 34-10','i-pane')+trace('M22 27c0 6 15 10 34 10s34-4 34-10')+dots([[72,29],[72,41],[72,53]]);
    case 'debate': return path('M14 13h50v30H39L25 53V43H14Z','i-pane')+path('M49 23h49v28H87v11L73 51H49Z','i-glass')+repeat(3,i=>line(22,22+i*6,46,22+i*6,'i-faint'))+path('M58 34h28m-28 7h20','i-line')+trace('M58 34H86');
    case 'directory': return rect(16,8,80,54,4,'i-pane')+line(16,20,96,20)+repeat(5,i=>rect(23,25+i*7,6,5,1,'i-glass')+line(35,28+i*7,58+(i+v)%4*8,28+i*7,'i-line'))+path('M78 27v26','i-faint')+dots([[86,30],[86,41],[86,52]]);
    case 'field': return path('M14 14l21-7 21 8 21-8 21 7V57l-21-7-21 8-21-8-21 7Z','i-pane')+path('M35 7v43M56 15v43M77 7v43','i-line')+trace('M20 40 31 29 45 39 62 23 78 34 92 19')+dots([[20,40],[62,23],[92,19]]);
    case 'glossary': return path('M13 16q23-9 43 2 20-11 43-2v40q-24-9-43 3-19-12-43-3Z','i-pane')+line(56,18,56,59)+path('M22 27h25M22 34h25M22 41h18M65 27h25M65 34h25M65 41h15','i-faint')+path('M71 16v14l5-4 5 4V15','i-glass');
    case 'timeline': return path('M11 41h90','i-heavy')+repeat(5,i=>circle(16+i*20,41,3,'i-dot')+line(16+i*20,41,16+i*20,14+(i+v)%3*6,'i-line')+rect(10+i*20,9+(i+v)%3*6,12,5,1,'i-glass'))+trace('M16 41h80')+path('M97 37l5 4-5 4','i-line');
    case 'rack': return rack(27,10,25,49)+rack(63,10,22,49)+trace('M52 40h11M52 23h11')+path('M19 64h77','i-faint');
    case 'response': return path('M14 13h51v28H41L25 52V41H14Z','i-pane')+path('M49 30h49v22H87l-8 8v-8H49Z','i-glass')+repeat(3,i=>circle(24+i*10,26,2,'i-dot'))+trace('M56 41h28')+path('M90 37l5 4-5 4','i-line');
    case 'cloud': return path('M32 43H22a10 10 0 0 1-1-20 19 19 0 0 1 34-9 14 14 0 0 1 24 8 11 11 0 1 1 5 21H32Z','i-pane')+path('M27 44v11H14M56 44v15M86 44v11h14','i-line')+dots([[14,55],[56,59],[100,55]])+trace('M56 44V59');
    case 'thermal': return rect(16,11,32,48,3,'i-pane')+repeat(5,i=>line(23,18+i*8,41,18+i*8,'i-line'))+circle(79,31,15,'i-glass')+circle(79,31,3,'i-dot')+path('M79 16q15 10 0 15M94 31q-10 15-15 0M79 46q-15-10 0-15M64 31q10-15 15 0','i-line')+trace('M48 18H64V24M64 43V52H48');
    case 'facility': {
      const kind=v;
      return path('M9 48 55 18 103 43 57 67Z','i-faint')+
      (kind===0?tower(24,23,31,29,10)+tower(66,29,16,21,8):kind===1?rack(23,13,18,44)+rack(48,11,18,44)+rack(73,13,15,44):kind===2?tower(17,30,23,19,11)+tower(44,20,25,26,12)+tower(73,34,16,14,9):tower(25,15,39,37,13)+rect(72,38,18,12,2,'i-pane'))+
      trace('M12 49 56 65 100 44')+dots([[12,49],[56,65],[100,44]]);
    }
    case 'energy': return circle(56,33,24,'i-pane')+path('M61 10 40 35h17l-7 22 23-30H56Z','i-heavy')+trace('M13 33h14M85 33h14')+dots([[13,33],[99,33]]);
    case 'power': return path('M13 16h18v37H13ZM81 16h18v37H81Z','i-pane')+repeat(3,i=>path('M31 '+(22+i*9)+'h14M67 '+(22+i*9)+'h14','i-line'))+path('M45 18c8-10 8 10 16 0s8 10 16 0M45 33c8-10 8 10 16 0s8 10 16 0M45 48c8-10 8 10 16 0s8 10 16 0','i-heavy')+trace('M13 16h18v18h14')+dots([[13,16],[99,53]]);
    case 'siteplan': return grid(15,9,82,53)+path('M23 49 37 20 76 16 89 49 52 57Z','i-glass')+repeat(3,i=>rect(37+i*14,25+i%2*9,10,13,1,'i-pane'))+trace('M23 49H89')+dots([[23,49],[89,49],[76,16]]);
    case 'training': return path('M13 21 37 11 57 23 80 11 99 23M13 21 37 43 57 23 80 43 99 23M37 11V43M80 11V43','i-line')+dots([[13,21],[37,11],[37,43],[57,23],[80,11],[80,43],[99,23]])+path('M17 59h78','i-faint')+trace('M19 55h16l8-5 9 3 9-6 12 5 14-8');
    case 'map': return path('M12 12h88v49H12Z','i-pane')+path('M17 28l16-10 13 8 12-6 16 8 13-6 8 5M18 47l14-7 9 6 12-8 15 5 12-7 16 8M36 18v39M76 18v39','i-faint')+path('M62 26c-9 0-12 10-6 17l6 8 6-8c6-7 3-17-6-17Z','i-glass')+circle(62,35,3,'i-dot')+trace('M23 45 38 36 55 42 62 35');
    case 'method': return rect(28,8,56,54,3,'i-pane')+rect(41,5,30,9,2,'i-glass')+repeat(4,i=>path('M36 '+(24+i*8)+'l3 3 5-6','i-line')+line(50,24+i*8,75,24+i*8,'i-faint'))+trace('M36 24l3 3 5-6');
    case 'model': return path('M56 8 87 25 87 51 56 65 25 51 25 25Z','i-pane')+path('M56 8v32l31-15M56 40 25 25M56 40v25M25 51l62-26M87 51 25 25','i-line')+dots([[56,8],[56,40],[25,25],[87,25],[56,65]])+trace('M56 8V40L87 51');
    case 'pin': return circle(56,32,27,'i-pane')+circle(56,32,19,'i-faint')+path('M56 15c-10 0-14 10-7 19l7 10 7-10c7-9 3-19-7-19Z','i-glass')+circle(56,25,4,'i-dot')+path('M13 32h18M81 32h18M56 3v8M56 59v8','i-line')+trace('M56 44v12');
    case 'community': return tower(15,30,17,20,8)+tower(78,30,17,20,7)+path('M38 58 56 44l18 14M38 58v5h36v-5','i-pane')+circle(56,20,7,'i-glass')+path('M42 43c2-14 26-14 28 0','i-line')+trace('M32 46 45 32M67 32 78 46');
    case 'news': return rect(18,9,76,53,3,'i-pane')+rect(25,16,62,8,1,'i-glass')+rect(25,30,24,21,1,'i-metal')+repeat(4,i=>line(55,31+i*6,86-(i%2)*13,31+i*6,'i-line'))+trace('M30 44l6-7 8 8');
    case 'pipeline': return path('M12 14h23v43H12ZM45 23h22v34H45ZM78 32h22v25H78Z','i-pane')+path('M35 35h10M67 40h11','i-heavy')+repeat(3,i=>rect(18+i*33,47,11,6,1,'i-glass'))+trace('M12 18H35V35H45V40H78')+dots([[12,18],[78,40]]);
    case 'place': {
      const yy=16+v*4,xx=24+(h%8);
      return grid(13,8,86,54)+path('M16 '+(yy+9)+'Q35 '+yy+' 51 '+(yy+10)+'T96 '+(yy+7)+'M16 '+(yy+22)+'Q36 '+(yy+12)+' 52 '+(yy+24)+'T96 '+(yy+19)+'M16 '+(yy+33)+'Q36 '+(yy+22)+' 55 '+(yy+36)+'T96 '+(yy+29),'i-faint')+
        path('M'+(xx+29)+' 19c-9 0-13 11-6 19l6 9 6-9c7-8 3-19-6-19Z','i-glass')+circle(xx+29,28,3,'i-dot')+trace('M'+xx+' 52L'+(xx+29)+' 47 89 51')+dots([[xx,52],[89,51]]);
    }
    case 'shield': return path('M56 6 86 17v17c0 15-13 27-30 33-17-6-30-18-30-33V17Z','i-pane')+path('M42 34l10 10 19-20','i-heavy')+path('M56 12 79 21v12','i-faint')+trace('M42 34l10 10 19-20');
    case 'construction': return path('M17 58h81M32 58V10h8v48M36 12h52L65 5 36 12M36 19h52M77 19v24','i-line')+path('M22 58v-8h29v8M66 44h22v13H66Z','i-pane')+trace('M36 12h52v7H36')+dots([[77,43],[36,12]]);
    case 'landmark': return tower(35,18,38,40,10)+path('M32 17 57 6 83 17 57 27Z','i-glass')+path('M15 62h82M14 15h13M14 15v13M99 15H86M99 15v13','i-line')+trace('M14 15H27M99 15H86');
    case 'satellite': return path('M15 45 46 14l12 12-31 31Z','i-pane')+path('M54 16 70 8l12 12-8 16Z','i-glass')+path('M78 38l16 16M87 41l13 13M30 14l-9-9M18 18 7 7','i-line')+path('M29 49c8 8 18 11 31 8M34 43c11 9 23 11 34 7','i-flow')+circle(60,30,4,'i-dot');
    case 'source': return rect(24,10,54,47,3,'i-pane')+path('M34 20h33M34 28h33M34 36h21','i-line')+path('M70 48c0-7 6-12 13-12s12 6 12 12-6 12-13 12H68','i-glass')+path('M63 45h15m-6-5 6 5-6 5','i-line')+trace('M63 45H78');
    case 'legal': return path('M56 9v44M23 19h66M23 19l-12 22h24Zm66 0-12 22h24ZM40 61h32M48 53h16','i-line')+rect(52,5,8,8,2,'i-glass')+path('M11 41q12 10 24 0M77 41q12 10 24 0','i-pane')+trace('M23 19h66');
    case 'workload': return rect(14,14,25,44,3,'i-pane')+rect(73,14,25,44,3,'i-pane')+circle(56,35,10,'i-glass')+repeat(3,i=>line(20,23+i*10,33,23+i*10,'i-line')+line(79,23+i*10,92,23+i*10,'i-line'))+trace('M39 35H46M66 35H73')+dots([[42,35],[70,35]]);
    case 'studio': return path('M12 18h88v44H12ZM12 18l12-10h76l-12 10','i-pane')+rect(20,27,41,28,2,'i-glass')+path('M26 49l12-12 16 7M71 28h21M71 36h21M71 44h21','i-line')+trace('M26 49l12-12 16 7');
    case 'arcade': return path('M20 21h72l12 34q-5 17-17 5L70 46H42L25 60Q13 72 8 55Z','i-pane')+path('M27 32v14M20 39h14','i-heavy')+circle(81,36,3,'i-dot')+circle(90,44,3,'i-dot')+path('M48 32h16M48 38h16','i-line')+trace('M42 46H70');
    case 'draft': return grid(12,8,88,53)+path('M25 49V21h51v28H25ZM25 21l25 14 26-14M50 35v14','i-line')+path('M84 15v38h12M84 38l6 15M16 16h9M16 16v8','i-heavy')+trace('M25 21l25 14 26-14');
    case 'toolkit': return rect(15,20,82,40,4,'i-pane')+path('M40 20v-8h32v8M15 35h82M47 31h18v8H47Z','i-line')+path('M28 43l13 11M41 43 28 54M72 44l12 10','i-heavy')+trace('M47 35h18');
    case 'circuit': return rect(13,9,86,54,3,'i-pane')+rect(44,22,24,24,2,'i-glass')+repeat(3,i=>path('M18 '+(17+i*14)+'h12l8 '+(i%2?-7:6)+'h6M68 '+(23+i*10)+'h10l7 '+(i%2?5:-5)+'h9','i-line'))+trace('M18 31h12l8-7h6M68 33h10l7 5h9')+dots([[18,17],[18,31],[18,45],[94,18],[94,38],[94,48]]);
    case 'factory': return path('M10 57V30l20-14v13l20-13v13l20-13v13h28v28Z','i-pane')+path('M82 29V8h8v21M17 57V41h15v16M46 57V41h13v16M74 57V41h15v16','i-line')+path('M85 7q-7-6-13 0','i-faint')+trace('M10 57H98');
    case 'jobs': return rect(15,10,81,52,3,'i-pane')+circle(30,26,6,'i-glass')+path('M20 42q10-15 20 0','i-line')+repeat(3,i=>line(49,22+i*11,84-i*4,22+i*11,'i-line'))+path('M71 51l5 5 10-12','i-heavy')+trace('M71 51l5 5 10-12');
    case 'sitemap': return rect(44,7,24,12,2,'i-glass')+path('M56 19v13H18v12M56 32v12M56 32h38v12','i-line')+rect(7,44,22,14,2,'i-pane')+rect(45,44,22,14,2,'i-pane')+rect(83,44,22,14,2,'i-pane')+trace('M56 19v13H18v12M56 32h38v12')+dots([[56,32]]);
    case 'careerRadar': return circle(56,34,27,'i-pane')+circle(56,34,19,'i-faint')+circle(56,34,10,'i-faint')+path('M56 7v54M29 34h54','i-faint')+path('M56 34 73 13A27 27 0 0 1 83 34Z','i-glass')+rect(47,25,18,13,2,'i-metal')+path('M52 25v-4h8v4','i-line')+dots([[35,40],[71,48],[73,13]]);
    case 'api': return rect(10,11,92,51,4,'i-pane')+line(10,21,102,21)+dots([[17,16],[23,16],[29,16]])+path('M35 30 22 39l13 9M77 30l13 9-13 9M62 28 50 50','i-heavy')+trace('M35 30 22 39l13 9');
    case 'forensics': return grid(14,10,84,50)+path('M20 46 35 29 48 41 63 18 79 33 92 23','i-line')+circle(66,31,15,'i-glass')+line(77,42,94,59,'i-heavy')+trace('M20 46 35 29 48 41 63 18')+dots([[35,29],[63,18],[79,33]]);
    case 'forum': return path('M12 12h62v28H40L25 52V40H12Z','i-pane')+path('M42 27h58v25H83l-9 10V52H42Z','i-glass')+repeat(3,i=>circle(24+i*9,25,2,'i-dot')+circle(59+i*9,40,2,'i-dot'))+trace('M51 44h38');
    case 'globe': return circle(56,34,27,'i-pane')+'<ellipse class="i-line" cx="56" cy="34" rx="13" ry="27"/><ellipse class="i-line" cx="56" cy="34" rx="27" ry="11"/>'+line(29,34,83,34,'i-line')+line(56,7,56,61,'i-faint')+path('M14 38Q56-8 97 43','i-flow')+dots([[31,29],[56,16],[79,42]]);
    case 'grid': return path('M11 57H101M20 57 35 10 50 57M28 32h15M24 43h23M65 57 79 16 93 57M71 37h16M69 46h20','i-line')+trace('M35 10 79 16M28 32 71 37M24 43 69 46')+dots([[35,10],[79,16]]);
    case 'inference': return path('M12 26 33 12 53 25 78 9 99 27M12 26 35 47 53 25 77 49 99 27','i-line')+circle(53,25,9,'i-glass')+dots([[12,26],[33,12],[78,9],[99,27],[35,47],[77,49]])+trace('M12 26 53 25 99 27')+path('M18 59h76','i-faint');
    case 'nerve': return grid(13,9,86,52)+path('M14 38h19l7-21 12 37 10-25 10 9h26','i-heavy')+trace('M14 38h19l7-21 12 37 10-25 10 9h26')+circle(62,29,3,'i-dot');
    case 'policy': return rect(24,9,64,53,3,'i-pane')+path('M37 19h38M37 26h38M37 33h20','i-line')+circle(68,45,11,'i-glass')+path('M60 53 76 37','i-heavy')+trace('M60 53 76 37');
    case 'reactor': return path('M12 57h88M22 57c10-12 9-26 4-42h26c-5 18-4 32 5 42ZM66 57q10-24 7-41h16q-2 23 8 41','i-pane')+path('M32 15q-8-8 3-10M84 14q8-9-3-10','i-faint')+trace('M12 57h88')+dots([[32,15],[84,14]]);
    case 'radar': return circle(56,34,27,'i-pane')+circle(56,34,19,'i-faint')+circle(56,34,10,'i-faint')+path('M56 7v54M29 34h54','i-faint')+path('M56 34 74 14A27 27 0 0 1 82 45Z','i-glass')+trace('M56 34 74 14')+dots([[36,44],[69,47],[48,19]]);
    case 'optical': return rect(12,20,20,28,3,'i-pane')+rect(80,20,20,28,3,'i-pane')+repeat(4,i=>path('M32 '+(25+i*6)+'Q54 '+(4+i*9)+' 80 '+(25+i*6),'i-line'))+trace('M32 31Q54 15 80 31')+dots([[22,28],[22,40],[90,28],[90,40]]);
    case 'camera': return path('M15 19h23l6-9h24l6 9h23v39H15Z','i-pane')+circle(56,38,15,'i-glass')+circle(56,38,8,'i-line')+circle(56,38,3,'i-dot')+rect(77,25,12,7,1,'i-glass')+trace('M41 38a15 15 0 0 1 15-15');
    case 'catalog': return rect(17,10,79,52,3,'i-pane')+repeat(3,i=>rect(24+i*23,19,17,13,2,'i-glass')+rect(24+i*23,39,17,13,2,'i-pane')+circle(32+i*23,25,2,'i-dot'))+trace('M24 32H87');
    case 'stack': return repeat(4,i=>path('M15 '+(17+i*11)+' 56 '+(4+i*11)+' 97 '+(17+i*11)+' 56 '+(30+i*11)+'Z',i===0?'i-glass':'i-pane'))+trace('M15 17 56 30 97 17M56 30v33')+dots([[56,30],[56,41],[56,52]]);
    case 'teardown': return repeat(4,i=>rect(25+i*12,8+i*11,48,18,2,i===0?'i-glass':'i-pane')+line(29+i*12,13+i*11,67+i*12,13+i*11,'i-faint'))+trace('M25 8 61 41')+dots([[25,8],[61,41]]);
    case 'company': {
      let x=14+v*4;return tower(x,22,24,31,8)+tower(53,14,24,39,9)+path('M12 62h90M'+(x+32)+' 36H53M86 35h12v14','i-line')+
      rect(91,49,11,8,1,'i-glass')+trace('M'+(x+32)+' 36H53M86 35h12v14')+dots([[53,36],[98,49]]);
    }
    case 'bom': return rect(21,8,70,55,3,'i-pane')+repeat(4,i=>rect(28,17+i*10,9,7,1,'i-glass')+line(45,20+i*10,70,20+i*10,'i-line')+rect(76,17+i*10,8,7,1,'i-faint'))+trace('M45 50h25');
    case 'civic': return path('M12 22 56 6l44 16ZM17 26h78M17 56h78M12 62h88','i-pane')+repeat(4,i=>rect(23+i*20,28,7,27,1,'i-line'))+trace('M12 22 56 6l44 16')+circle(56,17,3,'i-dot');
    case 'embed': return rect(12,10,88,52,4,'i-pane')+line(12,21,100,21)+rect(35,27,42,27,3,'i-glass')+path('M30 36h-11v14h11M82 36h11v14H82','i-line')+path('M48 36l-6 5 6 5M64 36l6 5-6 5','i-heavy')+trace('M30 36H19v14h11');
    case 'ledger': return rect(13,10,86,52,3,'i-pane')+line(13,22,99,22)+repeat(4,i=>line(13,30+i*8,99,30+i*8,'i-faint')+rect(72,25+i*8,8+(i+v)%3*5,4,1,'i-glass'))+line(43,22,43,62)+line(69,22,69,62)+trace('M72 49h18');
    case 'impact': return path('M10 53Q31 15 56 12t46 41','i-faint')+rect(44,23,24,34,2,'i-pane')+repeat(3,i=>path('M44 '+(29+i*10)+'h24','i-line'))+path('M41 30q-18 5-22 20M71 30q18 5 22 20','i-line')+trace('M41 30q-18 5-22 20M71 30q18 5 22 20')+dots([[19,50],[93,50]]);
    case 'latency': return path('M10 34h15l6-18 10 35 10-35 10 35 10-20h31','i-line')+path('M15 55h82M15 52v6M97 52v6','i-faint')+circle(25,34,3,'i-dot')+circle(87,31,3,'i-dot')+trace('M25 34l6-18 10 35 10-35 10 35 10-20h16');
    case 'network': return path('M14 16 49 9 97 18 70 48 20 55 14 16M14 16 70 48M49 9 20 55M49 9 70 48M97 18 20 55','i-line')+trace('M14 16 49 9 97 18 70 48 20 55')+dots([[14,16],[49,9],[97,18],[70,48],[20,55]]);
    case 'acoustic': return path('M21 28h11l17-15v42L32 40H21Z','i-pane')+path('M57 24q13 10 0 20M67 16q24 18 0 36M78 8q34 26 0 52','i-line')+trace('M57 24q13 10 0 20M67 16q24 18 0 36')+dots([[20,34],[99,34]]);
    case 'verify': return rect(27,8,58,54,3,'i-pane')+path('M37 19h36M37 27h36M37 35h20','i-line')+circle(71,48,13,'i-glass')+path('M64 48l5 5 9-12','i-heavy')+trace('M64 48l5 5 9-12');
    default: throw Error('No schematic for '+d.family);
  }
}
function fingerprint(d){
  // 16 visible nibble-height signal bars encode BOTH unsigned hashes exactly.
  const bars=[...d.signature].map((ch,i)=>{const n=parseInt(ch,16);return rect(12+i*5.5,84-(n+3),3.5,n+3,0,'i-id '+(i>7?'i-id2':''));}).join('');
  return path('M8 86H104M8 67v19M104 67v19','i-faint')+bars;
}
function svg(d){
  return '<svg viewBox="0 0 112 90" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">'+
    path('M14 2H98l12 12v48l-12 5H14L2 55V14Z','i-frame')+
    path('M8 16v-8h8M96 8h8v8M104 55v8h-8M8 55v8h8','i-corners')+
    group(schematic(d))+fingerprint(d)+'</svg>';
}
function element(d,small=false){
  const out=document.createElement('span');
  out.className='sm-ico sm-ico--'+d.tone+(small?' sm-ico--small':'');
  out.dataset.smIcon=d.signature;out.dataset.iconFamily=d.family;
  out.setAttribute('aria-hidden','true');out.innerHTML=svg(d);return out;
}
function decorateRow(anchor,row){
  if(!anchor.querySelector(':scope > .sm-ico')){
    const d=describe(row.path,row.key);const contents=document.createElement('span');contents.className='sm-result-copy';
    contents.append(...anchor.childNodes);anchor.append(element(d),contents);anchor.dataset.smIconFamily=d.family;anchor.classList.add('sm-icon-interactive');
  }
}
function keyFor(path){
  if(path.startsWith('/data-center-'))return 'sites';
  if(path.startsWith('/data-centers-in-'))return 'places';
  if(path==='/companies.html'||path.endsWith('-data-centers.html'))return 'companies';
  if(path.startsWith('/sitemap-')&&path.endsWith('.xml'))return 'branch';
  if(path.startsWith('/tools/')||path.startsWith('/tech/')||path.startsWith('/sim/')||path.startsWith('/live/')||path.startsWith('/intel/')||path.startsWith('/legal/')||path.startsWith('/careers/')||path.startsWith('/power/')||path.startsWith('/forensics/')||path.startsWith('/policy/')||path.startsWith('/orbital/')||path.startsWith('/developers/')||['/forum','/radar','/spotter','/twin','/verify'].includes(path))return 'intelligence';
  return 'pages';
}
function decorateLink(link){
  if(link.querySelector(':scope > .sm-ico'))return;
  const path=link.pathname; let key=keyFor(path),d;
  if(key==='branch'){
    const name=path.replace('/sitemap-','').replace('.xml','');d=describe('/branch/'+name,'branch');
  }else d=describe(path,key);
  const label=document.createElement('span');label.className='sm-icon-label';label.append(...link.childNodes);
  link.append(element(d,true),label);link.classList.add('sm-icon-interactive');
}
function decorateStatic(root){
  for(const button of root.querySelectorAll('.sm-node[data-map]')){
    if(button.querySelector(':scope > .sm-ico'))continue;
    const d=describe('/branch/'+button.dataset.map,'branch');const visual=element(d);
    button.insertBefore(visual,button.querySelector('strong'));button.classList.add('sm-icon-interactive');
  }
  for(const link of root.querySelectorAll('.sm-core-bank a[href],.sm-sources a[href]'))decorateLink(link);
  const home=root.querySelector('.sm-root a');
  if(home&&!home.querySelector(':scope > .sm-ico'))decorateLink(home);
}
const api=Object.freeze({describe,svg,SPEC,BRANCH,keyFor,decorateRow,decorateStatic});
if(typeof module==='object'&&module.exports)module.exports=api;
else {global.odcSitemapIcons=api;}
})(typeof globalThis!=='undefined'?globalThis:this);
