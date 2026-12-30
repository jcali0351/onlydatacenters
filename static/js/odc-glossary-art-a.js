(function(){
'use strict';
const art=window.ODCGlossaryArt=window.ODCGlossaryArt||Object.create(null);
const C='#58d8ff',G='#6bf3c6',A='#ffbd7a',W='#edf7ff',D='#132b40',L='#3b6279';
const T=(x,y,s,c=W,sz=9,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="system-ui,sans-serif" font-size="'+sz+'" font-weight="600" letter-spacing=".6" text-anchor="'+anchor+'">'+s+'</text>';
const line=(d,stroke=C,width=1.5,extra='')=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" '+extra+'/>';
const box=(x,y,w,h,fill=D,stroke=L,r=3,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
const dot=(x,y,r=3,fill=C,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
const poly=(points,fill,stroke=L,extra='')=>'<polygon points="'+points+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1" '+extra+'/>';
const arr=(d,color=C,extra='')=>line(d,color,1.7,extra);
const iso=(x,y,w=36,h=45,d=12,fill='#193c54')=>poly(x+','+y+' '+(x+w)+','+y+' '+(x+w+d)+','+(y-d)+' '+(x+d)+','+(y-d),'#28516c')+poly((x+w)+','+y+' '+(x+w+d)+','+(y-d)+' '+(x+w+d)+','+(y+h-d)+' '+(x+w)+','+(y+h),'#102b40')+box(x,y,w,h,fill,L,1);
const chip=(x,y,w=62,h=52,label='')=>box(x,y,w,h,'#16364a',C,5)+box(x+7,y+7,w-14,h-14,'#0e2432',L,2)+Array.from({length:7},(_,i)=>line('M'+(x+6+i*(w-12)/6)+' '+(y-4)+' v4 M'+(x+6+i*(w-12)/6)+' '+(y+h)+' v4',L,2)).join('')+T(x+w/2,y+h/2+3,label,C,9,'middle');
const rack=(x,y,w=18,h=68)=>iso(x,y,w,h,7)+Array.from({length:6},(_,i)=>box(x+3,y+5+i*(h-10)/6,w-6,4,'#102336','#486a7b',1)+dot(x+w-5,y+7+i*(h-10)/6,1.15,i%3===0?G:C)).join('');
const flow=(d,cl,stroke=C,width=2)=>line(d,stroke,width,'class="'+cl+'" stroke-dasharray="5 8"');
const fig=(i,term,body,rules,keys)=>{
 const p='ga-'+String(i).padStart(2,'0');
 const pref=rules.replace(/\.A\b/g,'.'+p+' .A').replace(/\.B\b/g,'.'+p+' .B').replace(/\.Q\b/g,'.'+p+' .Q').replace(/\$a/g,p+'-a').replace(/\$b/g,p+'-b').replace(/\$q/g,p+'-q');
 const k=keys.replace(/\$a/g,p+'-a').replace(/\$b/g,p+'-b').replace(/\$q/g,p+'-q');
 art[term]='<svg class="'+p+'" viewBox="0 0 300 180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+p+'-bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#0d1d30"/><stop offset="1" stop-color="#06111e"/></linearGradient><radialGradient id="'+p+'-halo"><stop stop-color="#0e6586" stop-opacity=".30"/><stop offset="1" stop-color="#0e6586" stop-opacity="0"/></radialGradient><pattern id="'+p+'-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#45769c" stroke-opacity=".11"/></pattern></defs><style>'+pref+' '+k+' .odc-glossary-figure:not(.is-active) .'+p+' .A,.odc-glossary-figure:not(.is-active) .'+p+' .B,.odc-glossary-figure:not(.is-active) .'+p+' .Q{animation-play-state:paused!important} @media(prefers-reduced-motion:reduce){.'+p+' .A,.'+p+' .B,.'+p+' .Q{animation:none!important}}</style><rect width="300" height="180" rx="12" fill="url(#'+p+'-bg)"/><rect width="300" height="180" rx="12" fill="url(#'+p+'-grid)"/><ellipse cx="150" cy="90" rx="138" ry="87" fill="url(#'+p+'-halo)"/><path d="M9 26V9H28 M272 9h19v17 M291 154v17h-19 M28 171H9v-17" stroke="#39617a" stroke-width="1.2" fill="none"/>'+body+'</svg>';
};
fig(1,'Accelerator',
 box(27,34,246,113,'#0d2639','#36586d',5)+chip(100,57,92,66,'ACCELERATOR')+
 Array.from({length:4},(_,i)=>box(36,46+i*23,44,12,'#1c3748',L,2)+line('M80 '+(52+i*23)+' H100',L,1)+line('M192 '+(52+i*23)+' H214',L,1)+box(214,46+i*23,45,12,'#102f44','#477d97',2)+flow('M80 '+(52+i*23)+' H100','A')+flow('M192 '+(52+i*23)+' H214','B',G)).join('')+
 '<g class="Q">'+box(124,75,42,31,'none',C,2)+line('M128 82h34 M128 89h34 M128 96h34',C,1)+'</g>'+T(32,25,'INPUT')+T(213,25,'OUTPUT',G)+T(149,161,'PARALLEL HARDWARE',C,9,'middle'),
 '.A{animation:$a 1.05s linear infinite}.B{animation:$b 1.05s linear infinite}.Q{animation:$q 2s ease-in-out infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{50%{opacity:.42}}');
fig(2,'AI campus',
 poly('30,109 173,26 272,81 131,164','#18354a','#50758c')+line('M45 113L179 35 250 76 M72 128l132-77 M108 148l133-80','#385d75',2)+
 [{x:73,y:91},{x:125,y:61},{x:122,y:119},{x:177,y:88}].map(({x,y})=>iso(x,y,43,30,13)+Array.from({length:3},(_,j)=>box(x+5+j*12,y+8,7,15,'#103246','#496d81',1)+dot(x+8+j*12,y+13,1.5,C)).join('')).join('')+
 box(224,114,29,20,'#473322',A,2)+line('M238 114v-13 M231 102h14',A,2)+flow('M239 134 190 155 93 151 47 123','A',A,2)+flow('M84 78 137 48 191 77 142 108 84 78','B',C,2)+
 T(24,29,'AI CAMPUS')+T(229,149,'POWER',A,8)+T(151,174,'COMPUTE  ·  NETWORK  ·  UTILITY',W,8,'middle'),
 '.A{animation:$a 2.3s linear infinite}.B{animation:$b 1.7s linear infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:26}}');
fig(3,'Backup generator',
 box(37,50,226,97,'#122d40','#3c6680',6)+iso(52,71,130,62,12)+box(58,80,77,43,'#102234','#46647b',2)+
 Array.from({length:5},(_,i)=>line('M66 '+(86+i*7)+' H127','#4f7183',2)).join('')+
 box(142,82,31,40,'#213848','#456c86',2)+dot(157,102,11,'#0d2031','stroke="#ffbd7a"')+
 '<g class="A">'+line('M157 92v20 M147 102h20',A,3)+'</g>'+
 box(193,67,55,52,'#263948',L,3)+T(220,82,'ATS',W,10,'middle')+line('M204 98h10 l14-10 M229 98h9',A,2)+flow('M174 101 H193 M248 91h20','B',G,3)+
 dot(223,110,3,G,'class="Q"')+T(37,33,'GRID LOSS',A)+T(166,36,'STANDBY TO LOAD')+T(150,160,'ENGINE  →  ALTERNATOR  →  TRANSFER',C,8,'middle'),
 '.A{transform-origin:157px 102px;animation:$a 2s linear infinite}.B{animation:$b .8s linear infinite}.Q{animation:$q 2s ease-in-out infinite}', '@keyframes $a{to{transform:rotate(360deg)}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{50%{opacity:.35}}');
fig(4,'Bandwidth (memory)',
 chip(34,58,68,66,'GPU')+box(197,46,65,90,'#162e44',C,4)+Array.from({length:5},(_,i)=>box(206,54+i*15,47,10,'#285873','#6695ac',2)+T(229,62+i*15,'HBM',W,7,'middle')).join('')+
 Array.from({length:8},(_,i)=>line('M103 '+(66+i*7)+' H197','#426b80',1)+flow('M103 '+(66+i*7)+' H197',i%2?'A':'B',i%2?G:C,1.8)).join('')+
 T(150,34,'MEMORY BUS',C,10,'middle')+T(150,151,'BYTES / SECOND',W,10,'middle')+T(150,163,'WIDER BUS · HIGHER THROUGHPUT',L,7,'middle'),
 '.A{animation:$a 1s linear infinite}.B{animation:$b .8s linear infinite}', '@keyframes $a{to{stroke-dashoffset:26}}@keyframes $b{to{stroke-dashoffset:-26}}');
fig(5,'Campus',
 poly('37,104 149,26 270,89 155,164','#172e3a','#4a6c7c')+poly('50,104 148,39 255,92 155,150','#233b43','#66808c')+
 line('M63 104L148 51 241 94 M88 120l84-57 M119 136l83-57','#708596',5)+
 iso(66,84,50,27,15)+iso(126,61,46,29,14)+iso(164,104,47,28,13)+
 Array.from({length:4},(_,i)=>dot(43+i*12,110+i*6,3,'#4c9072')+dot(185+i*12,54+i*6,3,'#4c9072')).join('')+
 '<g class="A">'+box(119,127,14,6,G,'#286c72',1)+box(122,124,6,3,G,G,1)+'</g>'+
 T(45,29,'SHARED SITE',W,11)+T(196,151,'ROADS',G,8)+T(32,159,'MULTIPLE FACILITIES',C,8),
 '.A{animation:$a 5s cubic-bezier(.4,0,.2,1) infinite}', '@keyframes $a{0%,100%{transform:translate(0,0);opacity:.95}50%{transform:translate(80px,-51px);opacity:1}}');
fig(6,'Cold plate',
 iso(69,79,141,57,22,'#244f66')+poly('69,79 210,79 232,57 91,57','#3e6b83','#83b6cc')+
 box(81,89,118,38,'#183346','#7bb8c6',3)+
 flow('M91 99 H189 V110 H91 V121 H189','A',C,4)+
 line('M49 99H81 M199 121H249',C,7)+flow('M49 99H81 M199 121H249','B',G,2)+
 box(105,44,77,46,'#284250','#64a1b6',2)+box(119,54,49,23,'#152b3c','#8bc5d9',3)+T(144,69,'DIE',W,9,'middle')+
 '<g class="Q">'+line('M124 79v10 M144 79v10 M164 79v10',A,2)+'</g>'+
 T(25,84,'IN',C,9)+T(249,138,'OUT',G,9)+T(150,157,'HEAT → COOLANT CHANNELS',W,9,'middle'),
 '.A{animation:$a 1.15s linear infinite}.B{animation:$b 1.15s linear infinite}.Q{animation:$q 1.8s ease infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{50%{transform:translateY(4px);opacity:.5}}');
fig(7,'Colocation',
 box(25,35,250,116,'#10283a','#4b7084',4)+box(35,45,110,86,'#142c42','#53b9d4',3)+box(155,45,110,86,'#112d3b','#56c3a3',3)+
 [49,83,169,203].map((x,i)=>rack(x,57,21,61)).join('')+T(90,142,'TENANT A',C,8,'middle')+T(210,142,'TENANT B',G,8,'middle')+
 line('M35 48V131 M145 48V131 M155 48V131 M265 48V131','#648197',1,'stroke-dasharray="2 4"')+
 flow('M47 44H255','A',A,3)+flow('M47 130H255','B',C,3)+T(151,23,'SHARED POWER + COOLING',W,9,'middle')+T(150,162,'SEPARATE TENANT CAGES',W,8,'middle'),
 '.A{animation:$a 2s linear infinite}.B{animation:$b 1.4s linear infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:26}}');
fig(8,'Compute',
 box(25,58,55,65,'#122b40','#48677c',5)+T(52,73,'INPUT',W,9,'middle')+Array.from({length:4},(_,i)=>box(36,81+i*8,33,5,i%2?'#20566a':'#1c3a54',L,1)).join('')+
 line('M80 90h28 M192 90h28',L,3)+flow('M80 90h28','A')+flow('M192 90h28','B',G)+
 chip(108,50,84,82,'')+Array.from({length:9},(_,i)=>box(119+i%3*22,60+Math.floor(i/3)*22,17,17,'#225d75','#508ca0',2,'class="Q" style="animation-delay:'+(i*.12)+'s"')).join('')+
 box(220,58,55,65,'#102c38','#5dc6a9',5)+T(247,73,'RESULT',W,9,'middle')+line('M232 100l8 8 18-17',G,3)+
 T(150,30,'PROCESSING OPERATIONS',C,11,'middle')+T(150,157,'DATA  →  LOGIC  →  RESULT',W,9,'middle'),
 '.A{animation:$a .9s linear infinite}.B{animation:$b .9s linear infinite}.Q{animation:$q 2s ease-in-out infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{25%,55%{fill:#5dd7ef}75%{fill:#225d75}}');
fig(9,'Cooling tower',
 poly('91,145 108,95 107,58 96,34 204,34 193,58 192,95 209,145','#1e4154','#82b5c7')+
 '<ellipse cx="150" cy="34" rx="54" ry="13" fill="#19394b" stroke="#7aa4b8"/>'+
 box(113,110,74,19,'#183947','#527e8e',2)+Array.from({length:7},(_,i)=>line('M'+(118+i*9)+' 115v11','#5b9aaf',1.2)).join('')+
 line('M55 132h57 M187 132h60',C,7)+flow('M55 132h57','B',A,2.5)+flow('M187 132h60','B',C,2.5)+
 Array.from({length:4},(_,i)=>'<g class="A" style="animation-delay:'+i*.25+'s">'+line('M'+(127+i*15)+' 28q-8-8 0-16t0-15','#9be8ff',3,'opacity=".72"')+'</g>').join('')+
 flow('M139 105V54 M160 105V54','Q','#c4eff9',1.4)+T(25,145,'WARM',A,8)+T(231,145,'COOL',C,8)+T(150,164,'EVAPORATIVE HEAT REJECTION',W,8,'middle'),
 '.A{animation:$a 2s ease-out infinite}.B{animation:$b 1.2s linear infinite}.Q{animation:$q 1.2s linear infinite}', '@keyframes $a{0%{transform:translateY(8px);opacity:.2}55%{opacity:.8}100%{transform:translateY(-8px);opacity:0}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{to{stroke-dashoffset:-26}}');
fig(10,'CPU',
 chip(71,40,159,102,'')+
 Array.from({length:4},(_,i)=>box(86+(i%2)*60,55+Math.floor(i/2)*38,49,30,'#173b50','#62a3ba',3,'class="A" style="animation-delay:'+i*.22+'s"')+T(110+i%2*60,73+Math.floor(i/2)*38,'CORE '+(i+1),W,8,'middle')).join('')+
 box(205,55,12,68,'#244e5e','#6aa0ad',2)+T(210,131,'I/O',W,7,'middle')+
 line('M38 69h33 M38 112h33 M230 93h32',L,2)+flow('M38 69h33 M38 112h33','B',C)+flow('M230 93h32','Q',G)+
 T(150,24,'GENERAL-PURPOSE PROCESSOR',W,9,'middle')+T(150,157,'FETCH  ·  DECODE  ·  EXECUTE',C,8,'middle'),
 '.A{animation:$a 2s ease-in-out infinite}.B{animation:$b 1.15s linear infinite}.Q{animation:$q 1.15s linear infinite}', '@keyframes $a{30%,50%{fill:#337e95}75%{fill:#173b50}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{to{stroke-dashoffset:-26}}');
fig(11,'Data hall',
 poly('25,137 150,35 276,137 150,167','#203b52','#5d89a2')+
 [70,96,122].map((x,i)=>rack(x,52+i*13,18,68)).join('')+[171,195,219].map((x,i)=>rack(x,76-i*13,18,68)).join('')+
 poly('144,60 156,60 177,137 123,137','#254f64','#97bdce')+
 Array.from({length:4},(_,i)=>line('M'+(145-i*5)+' '+(70+i*17)+'h'+(10+i*10),'#5da4bc',1.4)).join('')+
 flow('M148 137V66','A',C,2.6)+flow('M132 98l-54 23 M168 98l54 23','B',A,2.5)+
 T(150,24,'SERVER ROOM',W,11,'middle')+T(150,159,'COLD AISLE',C,8,'middle')+T(55,150,'HOT',A,8)+T(219,150,'HOT',A,8),
 '.A{animation:$a 1.1s linear infinite}.B{animation:$b 1.2s linear infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:-26}}');
fig(12,'Dry cooler',
 iso(48,79,203,50,13)+poly('48,79 251,79 264,66 61,66','#274b62','#76a2b7')+
 Array.from({length:2},(_,i)=>'<ellipse cx="'+(108+i*84)+'" cy="77" rx="29" ry="18" fill="#0d2133" stroke="#5e8da4"/><g class="A" style="transform-origin:'+(108+i*84)+'px 77px">'+Array.from({length:3},(_,j)=>'<path d="M'+(108+i*84)+' 77q-6-16 11-17l15 8q-19-5-26 9" fill="#5fbfd8" opacity=".8" transform="rotate('+j*120+' '+(108+i*84)+' 77)"/>').join('')+'</g>').join('')+
 Array.from({length:12},(_,i)=>line('M'+(57+i*16)+' 90v27','#84aabb',1.3)).join('')+
 line('M58 130v15h-25 M239 130v15h26',C,5)+flow('M33 145h25v-15 M239 130v15h26','B',C,2)+flow('M107 52V27 M191 52V27','Q',G,2)+
 T(151,20,'AMBIENT AIR',G,9,'middle')+T(151,164,'FANS + FINNED COILS',W,9,'middle'),
 '.A{animation:$a 1.8s linear infinite}.B{animation:$b 1.1s linear infinite}.Q{animation:$q 1.1s linear infinite}', '@keyframes $a{to{transform:rotate(360deg)}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{to{stroke-dashoffset:-26}}');
fig(13,'Edge data center',
 iso(115,69,63,58,15)+rack(124,81,19,38)+rack(150,81,19,38)+
 box(27,36,53,32,'#18374a',L,4)+box(35,42,37,20,'#0a1929',C,2)+line('M53 63v5 M43 68h20',L,2)+
 box(220,36,53,32,'#18374a',L,4)+T(246,55,'PLANT',W,9,'middle')+
 box(225,129,43,23,'#172b3b',L,3)+T(246,144,'CITY',W,8,'middle')+
 box(27,129,53,24,'#172b3b',L,3)+T(54,144,'DEVICE',W,8,'middle')+
 flow('M80 53L115 88 M220 53L178 88 M225 141L178 111 M80 141L115 111','A',C,2.2)+
 '<circle cx="150" cy="98" r="43" class="B" fill="none" stroke="'+G+'" stroke-width="1.4" opacity=".6"/>'+
 T(150,24,'LOCAL PROCESSING',C,10,'middle')+T(150,164,'SHORTER DATA PATHS',W,9,'middle'),
 '.A{animation:$a .95s linear infinite}.B{transform-origin:150px 98px;animation:$b 2.5s ease-out infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{0%{transform:scale(.8);opacity:.8}100%{transform:scale(1.5);opacity:0}}');
fig(14,'Fine-tuning',
 box(31,46,71,89,'#152e49','#5989a4',4)+T(66,59,'BASE MODEL',W,8,'middle')+
 Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>dot(47+j*19,75+i*20,4,'#377294')).join('')).join('')+
 box(198,46,71,89,'#153447','#57cdaf',4)+T(233,59,'TUNED',G,8,'middle')+
 Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>dot(214+j*19,75+i*20,4,(i+j)%3===0?G:'#4388a1','class="'+((i+j)%3===0?'Q':'')+'"')).join('')).join('')+
 box(119,43,62,35,'#29434b',A,3)+T(150,56,'DOMAIN',A,8,'middle')+T(150,68,'EXAMPLES',W,8,'middle')+
 chip(123,90,54,38,'LEARN')+flow('M102 103h21 M177 103h21','A',C,2.5)+flow('M150 78v12','B',A,2.5)+T(150,154,'ADAPT EXISTING WEIGHTS',W,9,'middle'),
 '.A{animation:$a 1.1s linear infinite}.B{animation:$b 1.1s linear infinite}.Q{animation:$q 1.8s ease-in-out infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{to{stroke-dashoffset:-26}}@keyframes $q{50%{opacity:.4}}');
fig(15,'FLOP',
 box(34,57,87,46,'#152c42','#6d9db3',5)+T(77,83,'1.25',W,20,'middle')+box(179,57,87,46,'#152c42','#6d9db3',5)+T(222,83,'2.50',W,20,'middle')+
 dot(150,80,18,'#234962','stroke="#7fdcf4"')+T(150,87,'+',C,24,'middle')+
 line('M121 80h11 M168 80h11 M150 98v23',C,2)+flow('M121 80h11 M168 80h11 M150 98v23','A',C,2)+
 box(99,121,102,29,'#203f4b','#73d6bc',4,'class="B"')+T(150,141,'3.75',G,17,'middle')+
 T(150,32,'ONE FLOATING-POINT OPERATION',W,10,'middle')+T(150,165,'1 FLOP  •  ADDITION EXAMPLE',C,8,'middle'),
 '.A{animation:$a .8s linear infinite}.B{animation:$b 1.8s ease-in-out infinite}', '@keyframes $a{to{stroke-dashoffset:-26}}@keyframes $b{50%{fill:#31616b;stroke:#a5ffe0}}');
fig(16,'FLOP/s',
 '<path d="M50 130a100 100 0 0 1 200 0" fill="none" stroke="#1d344b" stroke-width="16"/><path d="M50 130a100 100 0 0 1 200 0" fill="none" stroke="#5fbcdf" stroke-width="12" stroke-dasharray="175 315"/>'+
 Array.from({length:9},(_,i)=>{const t=Math.PI-i*Math.PI/8;return line('M'+(150+86*Math.cos(t))+' '+(130-86*Math.sin(t))+' L'+(150+95*Math.cos(t))+' '+(130-95*Math.sin(t)),W,1.3);}).join('')+
 '<g class="A" style="transform-origin:150px 130px">'+poly('145,130 152,51 155,130',A,A)+dot(150,130,6,A)+'</g>'+
 box(110,115,80,26,'#122a3c','#41697f',3)+T(150,130,'FLOP/s',C,12,'middle')+
 T(150,25,'COMPUTATIONAL RATE',W,10,'middle')+T(150,158,'OPERATIONS PER SECOND',W,9,'middle'),
 '.A{animation:$a 3.4s ease-in-out infinite}', '@keyframes $a{0%,100%{transform:rotate(-40deg)}60%{transform:rotate(52deg)}}');
})();
