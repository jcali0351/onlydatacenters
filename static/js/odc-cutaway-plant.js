// Functional sections of plant equipment. The paths illustrate mechanisms,
// not manufacturer-specific internal layouts, wiring or measured conditions.
'use strict';
window.odcCutPlant = ({C,G,A,L,W,repeat,pt,line,box,flow,stud,base,fitting,chip,fan}) => {
  const steel='url(#oc-steel)', copper='url(#oc-copper)', chrome='url(#oc-chrome)';
  const pcb='url(#oc-board)', edge='#85aecb', dark='#03172e';
  const at=(x,y,z,content)=>`<g transform="translate(${pt(x,y,z)})">${content}</g>`;
  const path=(d,c=W,w=1.4,fill='none',cls='')=>
    `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" class="${cls}"/>`;
  const lit=(d,c)=>path(d,c,3.6)+path(d,'#fff',1.6,'none','oc-stream');
  const mini=content=>`<svg class="oc-section" viewBox="0 0 288 95" fill="none" aria-hidden="true"
    stroke-linejoin="round" stroke-linecap="round">${content}</svg>`;
  const well=(x,y,z,r,h,c,metal=chrome)=>at(x,y,z,
    path(`M-${r} 0v${h}a${r} ${r*.47} 0 0 0 ${2*r} 0v-${h}`,c,.95,metal)+
    `<ellipse rx="${r}" ry="${r*.47}" fill="#103355" stroke="${c}"/>
     <ellipse rx="${r*.73}" ry="${r*.33}" fill="${dark}" stroke="${c}"/>`);
  const vents=(x,count)=>repeat(count,j=>line([[x+j*5,0,-4],[x+j*5,0,-13]],'#588ab0',2));
  const bar=(y,c)=>box(17,y,8,266,17,8,copper,A,'#894c30','#543025')+
    flow([[22,y+8,9],[278,y+8,9]],c,3.5)+repeat(6,k=>stud(27+k*49,y+8,10,4,W));
  function controlPanel(x,y,z,w,d,c){
    return box(x,y,z,w,d,5,'#091e33',edge)+
      box(x+4,y+5,z+1,w-8,d-10,1,'#0e3650',c)+
      repeat(9,j=>line([[x+10+j*(w-20)/8,y+10,z+2],[x+10+j*(w-20)/8,y+11+(d-29)*(.5+.5*Math.sin(j*1.3)),z+2]],c,3))+
      line([[x+9,y+d-11,z+2],[x+w-9,y+d-11,z+2]],c,1.8,'class="oc-lamp"');
  }

  function distribution(i){
    if(i===0)return base(19)+vents(220,10)+
      box(28,20,4,244,120,4,'#0d3048',edge)+
      repeat(2,j=>{
        const x=j?222:78,c=j?A:C;
        const pipe=[[x,117,5],[x,74,5],[x+(j?-21:21),51,5],[x+(j?-21:21),17,5]];
        return flow(j?pipe.reverse():pipe,c,12,2.4)+
          box(x-12,64,12,24,15,9,steel,W)+stud(x,71,14,6,c)+fitting(x,116,c);
      })+repeat(5,k=>line([[133+k*8,61,5],[133+k*8,119,5]],edge,1.7));
    if(i===1)return base(15)+
      repeat(2,j=>box(39+199*j,16,14,23,128,14,steel,edge))+
      repeat(22,k=>{
        const x=65+k*7.7, c=k%2?A:C;
        const plate=[[x+2,29,17],[x+2,130,17]];
        return box(x,22,16,4.8,116,16,'#447194',edge)+flow(k%2?plate.reverse():plate,c,2.6,2,k*.15);
      })+repeat(2,j=>repeat(2,k=>well(50+j*199,37+k*86,19,9,5,j?A:C)))+
      repeat(2,j=>repeat(7,k=>stud(52+k*33,10+j*140,1,3.1)));
    if(i===2)return base(18)+vents(72,9)+vents(205,9)+
      repeat(2,j=>{
        const x=83+134*j;
        return flow([[x,146,5],[x,18,5]],G,10)+
          box(x-32,44,11,64,70,10,steel,edge)+well(x,80,22,32,11,G)+
          at(x,80,22,`<g transform="scale(1 .47)"><g class="oc-spin">${repeat(7,k=>
            `<path transform="rotate(${k*360/7})" d="M-2 0Q-16 -14 -2 -22L3 -18Q-4 -12 2 0Z" fill="${G}"/>`)}</g>
            <circle r="5" fill="${dark}" stroke="${W}"/></g>`)+
          repeat(2,k=>box(x-11,26+k*94,11,22,12,9,steel,G));
      });
    return base(14)+repeat(2,j=>{
      const y=101-66*j,c=j?A:G;
      const main=[[15,y+11,10],[285,y+11,10]];
      return box(14,y,9,272,22,9,steel,c)+flow(j?main.reverse():main,c,6)+
        repeat(7,k=>{
          const x=29+40*k, tube=[[x,y+11,10],[x,y-17,10]];
          return flow(j?tube.reverse():tube,c,5)+well(x,y-17,14,8,10,c);
        });
    });
  }
  const cdu={
    name:'Cooling loops',title:'Inside a CDU',trace:'Follow the heat',order:[3,2,1,0],
    caption:'A liquid-to-liquid coolant distribution unit moves heat between two separate circuits.',
    labels:['Facility','Exchanger','Pumps','Rack loop'],
    titles:['Facility loop','Plate heat exchanger','Circulating pumps','Rack manifold'],
    text:[
      'Cooler facility water enters through the blue port. It takes up heat and leaves through the amber port for the plant to cool again.',
      'The two fluids flow through alternating passages. Heat travels through the thin walls between them while the liquids stay separate.',
      'Impellers keep coolant circulating through the rack and exchanger. The pumps supply the pressure needed to move liquid through narrow cold plates.',
      'A supply header divides coolant among the servers. The return header collects the warmer liquid and sends it back to the CDU.'
    ],color:[C,A,G,G],draw:distribution,
    section:()=>mini(
      path('M49 12H239V83H49Z',edge)+
      lit('M9 29H51L64 22L83 36L103 22L123 36L143 22L163 36L183 22L203 36L223 22L238 29H279',C)+
      lit('M279 66H238L223 59L203 73L183 59L163 73L143 59L123 73L103 59L83 73L64 59L51 66H9',A)+
      path('M49 47H239',W,2)+repeat(4,j=>path(`M${84+40*j} 55v-15m-4 4 4-4 4 4`,A,2))+
      path('M270 23l9 6-9 6M18 60l-9 6 9 6',W,2))
  };

  function backup(i){
    if(i===0)return base(19)+vents(203,14)+repeat(3,j=>{
      const x=15+j*95;
      return box(x,18,8,79,126,8,steel,edge)+
        repeat(2,k=>well(x+22+35*k,114,26,14,18,C))+
        repeat(8,k=>box(x+8+8*k,48,17,4,42,9,'#6799bb',W))+
        box(x+8,23,16,64,18,8,dark,edge)+
        repeat(3,k=>line([[x+19+k*20,27,17],[x+19+k*20,39,17]],A,4,'class="oc-lamp"'))+
        flow([[x+41,22,16],[x+41,8,16],[x+41,5,1]],A,4);
    });
    if(i===1)return base(12)+bar(123,A)+bar(20,G)+
      repeat(6,j=>{
        const x=43+j*43;
        return line([[x,37,7],[x,123,7]],edge,4)+
          well(x,82,24,18,22,L)+line([[x-7,82,25],[x+7,82,25]],W,2)+
          line([[x,75,25],[x,89,25]],W,2);
      });
    if(i===2)return base(16)+repeat(2,k=>repeat(6,j=>{
      const x=10+j*47,y=86-k*69;
      return box(x,y,20,42,57,20,steel,edge,'#10374e')+
        box(x+3,y+5,21,36,46,1,'#15344e',G)+
        repeat(2,n=>stud(x+10+n*22,y+41,22,4,n?C:A))+
        repeat(4,n=>line([[x+7,y+12+n*5,22],[x+33,y+12+n*5,22]],n<3?G:'#44687d',2))+
        (j<5?flow([[x+33,y+41,22],[x+56,y+41,22]],G,3,2,j*.3):'');
    }));
    return base(29)+repeat(3,j=>{
      const x=13+95*j;
      return box(x,16,7,82,119,7,pcb,C)+
        repeat(2,k=>repeat(7,n=>box(x+9+k*36+n*5,62,16,3,58,9,'#427190',edge)))+
        repeat(2,k=>box(x+9+35*k,22,14,29,28,7,dark,C))+
        fan(x+19,17+(x+19)*.2)+fan(x+52,17+(x+52)*.2)+
        line([[x+70,0,-12],[x+80,0,-12]],G,2.5,'class="oc-lamp"');
    });
  }
  const ups={
    name:'Backup power',title:'Inside an online UPS',trace:'Trace the circuit',order:[0,1,2,3],
    caption:'Functional power path through a double-conversion UPS. Batteries and power modules may be separate units.',
    labels:['Rectifier','DC link','Battery','Inverter'],
    titles:['AC to DC','The shared DC link','Battery reserve','DC to AC'],
    text:[
      'The rectifier converts incoming alternating current to direct current. With utility power available, it supplies the DC link and supports battery charging.',
      'Capacitors smooth rapid changes in voltage. This link lets the inverter draw power from the rectifier or the battery circuit.',
      'The battery connects to the DC link through a separate branch. When the input fails, stored energy keeps the inverter running for a limited time.',
      'Switching devices turn DC into a sequence of pulses. An output filter smooths them into an AC waveform for the equipment downstream.'
    ], color:[C,A,G,L],draw:backup,
    section:()=>mini(
      lit('M7 32q5-26 10 0t10 0t10 0t10 0H60',C)+
      path('M60 12H104V52H60ZM66 46L98 18M184 12H228V52H184ZM190 46L222 18',W)+
      path('M70 23q3-7 6 0t6 0M83 41h12m-12-5h12M193 23h12m-12 5h12M206 40q3-7 6 0t6 0',G)+
      lit('M104 32H184',A)+lit('M144 65V32',G)+path('M117 65H171V86H117ZM130 61h7M151 61h7',W)+
      repeat(5,k=>path(`M${124+10*k} 71v9`,G,5))+lit('M228 32H241q5-26 10 0t10 0t10 0t10 0',L))
  };

  function genset(i){
    if(i===0)return base(15)+
      repeat(2,j=>{
        const y=114-77*j,c=j?A:C;
        return box(18,y-15,11,264,30,11,steel,edge)+
          flow([[25,y,14],[274,y,14]],c,9,2.5)+
          repeat(6,k=>{
            const x=35+k*45;
            return flow([[x,y,14],[x,y+(j?22:-22),14],[x,y+(j?22:-22),1]],c,4.5,1.7,k*.27)+
              well(x,y,18,6,7,c);
          });
      })+vents(90,20);
    if(i===1)return base(30)+
      box(12,13,12,276,134,12,steel,W)+
      repeat(2,j=>repeat(6,k=>{
        const x=36+k*45,y=111-67*j;
        return well(x,y,20,20,9,A)+at(x,y,19,
          `<ellipse rx="12" ry="5" fill="${(j+k)%2?'#636673':'#ffc783'}" class="oc-lamp"/>`)+
          stud(x,y-21,14,3);
      }))+repeat(6,k=>box(21+k*45,0,-4,35,2,20,steel,edge,'#0d3551')+
        line([[38+k*45,0,-7],[38+k*45,0,-20]],A,4,'class="oc-heat"'));
    if(i===2)return base(14)+
      box(28,58,17,246,42,15,steel,edge)+
      repeat(15,k=>{
        const x=57+k*13;
        return at(x,80,18,
          `<ellipse transform="skewY(-16)" rx="15" ry="25" fill="${k%4===0?'#2c5875':'#974e30'}" stroke="${k%4===0?W:A}" stroke-width="2"/>`);
      })+at(252,80,18,
        `<g transform="skewY(-16) scale(.68 1)">
          <circle r="26" fill="${dark}" stroke="${W}" stroke-width="2"/>
          <g class="oc-spin">${repeat(8,k=>`<path transform="rotate(${45*k})" d="M-4 -7L-7 -19L7 -19L4 -7Z" fill="${k%2?G:C}"/>`)}</g>
          <circle r="5" fill="${W}"/></g>`)+
      repeat(3,k=>flow([[91+45*k,46,4],[91+45*k,17,4],[108+45*k,7,3]],C,3.8,2,k*.35));
    return base(20)+repeat(3,k=>{
      const x=28+k*64;
      return flow([[x+20,149,4],[x+20,12,4]],C,7,2,k*.46)+
        box(x,39,17,42,84,16,steel,W)+
        box(x+8,52,21,26,58,4,dark,edge)+
        box(x+5,77,29,32,15,8,'#3f8e9a',G)+stud(x+21,23,9,6);
    })+controlPanel(215,58,11,69,77,G)+vents(228,10);
  }
  const generator={
    name:'Generation',title:'Inside a generator set',trace:'Follow the energy',order:[0,1,2,3],
    caption:'In an engine-driven generator, fuel turns a shaft and the shaft drives an alternator.',
    labels:['Intake','Cylinders','Alternator','Breaker'],
    titles:['Air and fuel','Engine cylinders','Rotor and stator','Output breaker'],
    text:[
      'The intake carries air to each cylinder. A separate fuel system meters fuel into the engine. The two paths here represent air and fuel.',
      'Expanding gas pushes the pistons down. Connecting rods turn that motion into rotation at the crankshaft.',
      'The engine spins a magnetic field inside stationary windings. As the field changes through each winding, it induces an alternating voltage.',
      'A breaker connects the generator to downstream switchgear. It can interrupt fault current. Separate transfer equipment selects the source that feeds the load.'
    ],color:[A,A,C,G],draw:genset,
    section:()=>mini(
      path('M17 10V62H61V10ZM25 18H53V32H25ZM39 32L52 71H103',W)+
      path('M39 9V17',A,4,'none','oc-lamp')+
      `<g transform="translate(129 53)"><circle r="31" stroke="${edge}" stroke-width="3"/>
        <g class="oc-spin">${path('M-22-7H0V7H-22Z',A,1,A)+path('M0-7H22V7H0Z',C,1,C)}</g>
        <circle r="4" fill="${W}"/></g>`+
      path('M105 27Q130 1 154 27M105 78Q130 96 154 78',A,3)+
      lit('M161 51H179q10-49 20 0t20 0t20 0t20 0H280',G))
  };

  function sense(i){
    if(i===0)return base(19)+repeat(3,j=>{
      const x=45+j*102;
      return flow([[x,150,6],[x,8,6]],A,10,2.3,j*.45)+
        box(x-26,60,15,52,39,13,steel,C)+
        repeat(10,k=>line([[x-22+5*k,59,0],[x-22+5*k,59,16],[x-22+5*k,100,16]],A,2.3))+
        repeat(2,k=>well(x-12+k*24,18,13,9,10,W))+
        flow([[x+26,79,11],[x+39,79,11],[x+39,123,5]],C,3);
    });
    if(i===1)return base(12,pcb)+repeat(3,j=>{
      const x=23+95*j;
      return repeat(4,k=>flow([[x+k*13,141,1],[x+k*13,87,1],[x+k*13,24,1]],j===1?L:C,2,2,k*.22))+
        box(x-4,84,11,50,40,10,steel,W)+
        repeat(7,k=>line([[x+k*7,85,11],[x+k*7,121,11]],A,2))+
        box(x-2,32,7,46,29,6,dark,L)+
        repeat(8,k=>line([[x+k*5,24,4],[x+k*5,33,7]],W,1.8));
    });
    if(i===2)return base(12,pcb)+
      repeat(2,j=>repeat(9,k=>{
        const x=j?284:16,y=25+k*13;
        return flow([[x,y,2],[j?232:68,y,2],[j?211:89,46+8*k,2],[j?192:108,46+8*k,2]],j?G:L,2,1.9,k*.13);
      }))+chip(110,43,81,L)+
      repeat(2,j=>repeat(4,k=>box(42+194*j,20+k*33,8,26,22,7,dark,W)))+
      repeat(12,k=>stud(90+k*11,11,2,2.3,A));
    return base(18)+box(17,14,10,266,132,10,steel,edge)+
      controlPanel(32,32,15,134,95,G)+
      repeat(3,j=>repeat(3,k=>box(182+22*j,35+k*31,16,17,21,6,'#123151',W)))+
      repeat(5,k=>line([[261,37+k*18,12],[271,37+k*18,12]],k===1?A:G,3.5,'class="oc-lamp"'))+
      repeat(8,k=>box(58+24*k,0,-3,19,4,11,steel,edge,dark)+line([[64+24*k,0,-8],[72+24*k,0,-8]],A,3));
  }
  const meter={
    name:'Monitoring',title:'Inside a grid monitor',trace:'Trace a reading',order:[0,1,2,3],
    caption:'Meters and protective relays turn electrical waveforms into measurements.',
    labels:['Sensors','Sampling','Processor','Outputs'],
    titles:['Sensing the circuit','Signal conditioning','Digital processing','Display and contacts'],
    text:[
      'Current transformers sense the current in each phase. Voltage inputs provide a second signal. A meter needs both signals to calculate real power.',
      'Input circuits scale and filter the signals. An analog-to-digital converter samples each waveform at regular intervals.',
      'The processor combines samples of voltage and current to calculate power. A protective relay can also test the samples against configured fault criteria.',
      'A meter can display or transmit readings. A protective relay can also signal a breaker to open. The relay does not carry the main fault current.'
    ],color:[A,C,L,G],draw:sense,
    section:()=>mini(
      path('M8 49H280',edge)+lit('M8 49q10-52 20 0t20 0t20 0t20 0',C)+
      repeat(13,k=>{
        const x=101+k*7,y=49-26*Math.sin(k*Math.PI/3);
        return path(`M${x} 49V${y}`,L,1.8)+`<circle cx="${x}" cy="${y}" r="2.8" fill="${W}"/>`;
      })+path('M204 19H280V78H204Z',W)+
      repeat(6,k=>path(`M${215+11*k} 68v-${[13,21,19,29,31,38][k]}`,G,5)))
  };

  // Two-winding teaching example. The sensing transformers and breakers are
  // external equipment and the layers are functional, not a wiring diagram.
  function protection(i){
    if(i===0)return base(15)+
      repeat(2,j=>{
        const x=j?246:54,c=j?L:C;
        return repeat(3,k=>{
          const y=32+k*48;
          return well(x,y,15,21,11,c,copper)+
            flow([[j?192:10,y,17],[j?290:108,y,17]],c,6,2.1,k*.3)+
            line([[x,y-17,14],[x,y-24,7],[x+(j?17:-17),y-24,7]],c,2);
        });
      })+
      box(108,12,8,84,136,8,steel,W)+
      repeat(2,j=>{
        const x=114+j*40;
        return box(x,20,14,32,120,6,dark,edge)+
          repeat(13,k=>line([[x,27+k*8.7,14],[x,27+k*8.7,19],[x+32,27+k*8.7,19],
            [x+32,27+k*8.7,14]],j?L:C,3));
      });
    if(i===1)return base(12,pcb)+repeat(2,j=>{
      const x=12+147*j,c=j?L:C;
      return box(x,13,5,129,134,5,'#0b263b',edge)+
        repeat(3,k=>{
          const a=x+23+k*41;
          return flow([[a,135,6],[a,24,6]],c,3.5,2,k*.4)+
            well(a,122,12,11,6,c)+
            box(a-13,62,12,26,34,7,dark,c)+
            repeat(4,n=>line([[a-10+6*n,56,10],[a-10+6*n,63,12]],W,1.6))+
            box(a-14,18,11,28,23,6,steel,edge)+
            line([[a-8,30,12],[a+8,30,12]],c,3,'class="oc-lamp"');
        });
    });
    if(i===2)return base(12,pcb)+
      repeat(2,j=>repeat(3,k=>{
        const y=40+k*39;
        return flow([[j?281:19,y,2],[j?228:72,y,2],[j?205:95,54+k*26,2],
          [j?186:114,54+k*26,2]],j?L:C,3,2.2,k*.31)+
          box(j?244:33,y-9,7,23,18,6,dark,j?L:C);
      }))+chip(110,45,80,G)+
      flow([[150,38,2],[150,10,2]],A,4)+
      repeat(6,k=>stud(100+20*k,141,3,3.4));
    return base(19)+repeat(2,j=>{
      const x=13+j*143;
      return box(x,15,6,131,130,6,steel,edge)+
        flow([[x+65,137,7],[x+65,113,7],[x+26,95,7],[x+26,44,7]],A,4,2,j*.8)+
        box(x+13,24,12,105,46,6,dark,W)+
        repeat(2,k=>well(x+26+79*k,44,19,8,7,A))+
        line([[x+26,44,19],[x+89,62,30]],A,5)+
        line([[x+105,44,18],[x+105,17,7]],W,3)+
        repeat(4,k=>line([[x+65+k*13,85,8],[x+65+k*13,98,8]],k===3?A:G,4,'class="oc-lamp"'));
    })+vents(29,10)+vents(172,10);
  }
  const relay={
    name:'Protection',title:'Transformer protection',trace:'Follow the trip signal',order:[0,1,2,3],
    caption:'A two-winding example shows the relay, external sensors and breakers around a transformer.',
    labels:['Sensors','Inputs','Comparison','Trip output'],
    titles:['Current transformers','Matching the signals','Differential protection','Trip output'],
    text:[
      'Current transformers measure each phase on both sides of the power transformer. Their locations define the boundaries of the protected zone.',
      'The two windings can carry different currents in normal operation. The relay accounts for the transformer ratio and phase shift before comparing the signals.',
      'The compensated currents should nearly balance under load. The relay checks the imbalance against restraint criteria to distinguish internal faults from other conditions.',
      'When protection calls for a trip, the relay signals the relevant circuit breakers to open. The breakers interrupt the power circuit. The relay carries only the control signal.'
    ],color:[C,L,G,A],draw:protection,
    section:()=>mini(
      path('M6 22H25L43 11M46 22H121M167 22H242L260 11M263 22H282',W,2)+
      path('M121 22a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M167 22a14 14 0 1 0 -28 0a14 14 0 1 0 28 0',edge,2)+
      repeat(2,j=>{
        const x=j?209:79,c=j?L:C;
        return `<circle cx="${x}" cy="22" r="11" stroke="${c}" stroke-width="2"/>`+
          lit(`M${x} 33V59H${j?168:120}`,c);
      })+
      path('M120 43H168V75H120Z',G,1.6,dark)+path('M144 49L134 68H154Z',W,1.8)+
      lit('M144 75V86H35V32',A)+lit('M144 75V86H253V32',A)+
      path('M30 37l5-5 5 5M248 37l5-5 5 5',A,2))
  };

  function distribute(i){
    if(i===0)return base(21)+
      box(22,32,12,71,96,12,steel,W)+well(56,80,27,28,15,C)+
      repeat(5,k=>stud(56+13*Math.sin(k*1.257),80+13*Math.cos(k*1.257),28,4,W))+
      repeat(3,j=>{
        const y=36+44*j,c=[A,C,L][j];
        return flow([[92,58+j*22,10],[114,58+j*22,10],[149,y,10],[271,y,10]],c,7,2,j*.34)+
          box(234,y-11,15,37,22,14,steel,c)+stud(252,y,16,6);
      })+vents(160,12);
    if(i===1)return base(15)+repeat(6,j=>{
      const x=15+46*j;
      return flow([[x+18,146,4],[x+18,11,4]],[A,C,L][j%3],5,2,j*.4)+
        box(x,35,18,38,93,17,steel,W)+
        box(x+8,53,19,22,52,2,dark,edge)+
        box(x+6,79,26,26,19,7,'#1a7c91',G)+
        line([[x+11,62,21],[x+26,62,21]],G,3)+stud(x+19,116,19,4,W);
    });
    if(i===2)return base(14,pcb)+controlPanel(17,33,11,87,97,C)+
      repeat(3,j=>repeat(2,k=>{
        const x=141+j*57,y=114-k*67;
        return well(x,y,14,21,12,G,copper)+flow([[x,y+23,4],[x,y,18],[x,y-23,4]],A,5,1.8,j*.48);
      }))+vents(125,29);
    return base(17)+repeat(3,j=>{
      const y=113-j*44,c=[A,C,L][j];
      return box(12,y-4,4,276,40,4,steel,c)+repeat(6,k=>{
        const x=20+k*45;
        return box(x,y,11,36,30,7,dark,edge)+
          line([[x+4,y+6,12],[x+4,y+17,12],[x+10,y+24,12],[x+26,y+24,12],[x+32,y+17,12],[x+32,y+6,12],[x+4,y+6,12]],c,1.3)+
          repeat(3,m=>line([[x+10+m*8,y+(m===1?15:10),12],[x+10+m*8,y+(m===1?20:15),12]],W,2.5));
      });
    });
  }
  const pdu={
    name:'Rack distribution',title:'Inside a rack PDU',trace:'Follow the feed',order:[0,1,2,3],
    caption:'A metered rack power distribution unit splits one incoming feed into outlet groups.',
    labels:['Feed','Breakers','Metering','Outlets'],
    titles:['Input connection','Branch protection','Measuring each branch','Outlet banks'],
    text:[
      'The input cable brings AC power to the rack. The three colors distinguish phases in this example. Other rack PDUs accept a single phase.',
      'Each branch has its own protection. A breaker can disconnect an overloaded branch while the remaining groups stay connected.',
      'Current sensors track loading on each branch. The readings help operators spot uneven loading before they connect another server.',
      'Each bank supplies several equipment cords. Outlets on the same branch share its limit. An unused socket alone does not guarantee spare capacity.'
    ],color:[C,A,G,L],draw:distribute,
    section:()=>mini(
      lit('M8 47H56',W)+path('M56 18V77',W,3)+
      repeat(3,j=>{
        const y=18+j*29,c=[A,C,L][j];
        return lit(`M56 ${y}H91l25 -8V${y}H271`,c)+
          `<circle cx="153" cy="${y}" r="10" stroke="${G}" stroke-width="2"/>`+
          repeat(3,k=>path(`M${193+32*k} ${y-8}h18v16h-18Z`,edge,1.5,dark)+
            path(`M${199+32*k} ${y-2}v4m6 -4v4`,c,2));
      }))
  };
  return {cdu,ups,generator,meter,relay,pdu};
};

