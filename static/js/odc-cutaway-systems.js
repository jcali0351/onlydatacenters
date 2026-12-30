// Functional groupings, not measured elevations. Shared projection and motion come from the inspector.
window.odcCutSystems = ({C,G,A,L,W,repeat,pt,line,box,flow,stud,base,fitting,chip,board,fan}) => {
  const steel='url(#oc-steel)', copper='url(#oc-copper)', pcb='url(#oc-board)';
  const edge='#86b7d3', dark='#06182b', blue='#154263';
  const lamp=(x,y,z,c=G)=>line([[x,y,z],[x+5,y,z]],c,2.3,'class="oc-lamp"');
  const handle=(x,y,z,w)=>line([[x,y,z],[x,y-5,z],[x+w,y-5,z],[x+w,y,z]],dark,5)+
    line([[x,y,z],[x,y-5,z],[x+w,y-5,z],[x+w,y,z]],W,2);
  const ribs=(x,y,z,count,length,col)=>repeat(count,k=>box(x+5.5*k,y,z,2.4,length,6,'#609cc1',col,'#30567a','#285170'));
  const grille=(x,y,z,w,d,id)=>`<defs><pattern id="oc-${id}" patternUnits="userSpaceOnUse" width="8" height="9.2" patternTransform="matrix(1 .2 .8 -.42 0 0)">
    <rect width="8" height="9.2" fill="#396381"/><path d="M.5 .4h3l1.5 2.5-1.5 2.5h-3L-1 2.9ZM4.5 5h3L9 7.5 7.5 10h-3L3 7.5Z" fill="#03192c"/>
    </pattern></defs>`+box(x,y,z,w,d,2,`url(#oc-${id})`,edge);
  const plugs=(x,y,z,n,col)=>repeat(n,j=>{
    const a=x+j*22;
    return box(a,y,z,18,17,11,'#214f73',edge,dark)+
      line([[a+3,y,z-4],[a+15,y,z-4]],'#5e879e',2)+lamp(a+4,y,z-8,j%3?col:G);
  });
  const path=(d,c=W,w=1.6)=>`<path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
  const trace=(d,c)=>path(d,c,3.2)+`<path d="${d}" stroke="white" stroke-width="1.5" class="oc-stream"/>`;
  const section=art=>`<svg class="oc-section" viewBox="0 0 288 95" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;

  function cabinet(i){
    if(i===0)return base(10)+grille(77,19,2,146,122,'roof')+
      repeat(2,k=>{
        const x=15+222*k;
        return box(x,21,3,48,118,3,dark,edge)+
          repeat(18,j=>line([[x+3,26+6*j,4],[x+18,26+6*j,4]],'#668da6',1.5)+
            line([[x+30,26+6*j,4],[x+45,26+6*j,4]],'#668da6',1.5))+
          repeat(3,j=>{
            const bx=x+24,by=46+j*27;
            return flow([[bx,by,3],[bx,by,21],[bx+(k?-13:13),by,31],[bx+(k?-55:55),by,31]],
              [C,L,G][j],4,2.8,j*.4);
          })+box(x+(k?-23:46),34,34,8,78,6,steel,W);
      });
    if(i===1)return repeat(2,k=>{
      const x=12+k*255;
      return box(x,0,0,21,160,11,steel,edge)+
        box(x+6,0,4,9,160,7,'#578bae',W)+
        repeat(3,j=>box(x-3,j*68,6,27,18,3,blue,C)+stud(x+10,j*68+9,7,3.5))+
        repeat(2,j=>{
          const y=141-j*137;
          return box(x,y,38,21,12,41,steel,W)+
            repeat(4,n=>box(x+5,y,34-n*8,11,1,4,dark,edge,dark))+
            line([[x,y,37],[x,y,0]],C,2);
        });
    })+repeat(2,j=>box(35,41+j*82,1,230,10,6,steel,edge))+
      repeat(2,j=>flow([[42+j*215,148,3],[42+j*215,12,3]],C,2.8,3.8));
    if(i===2)return box(0,0,0,300,160,9,steel,edge)+grille(14,14,1,272,132,'door')+
      repeat(2,k=>box(24+k*216,146,4,35,12,6,steel,W)+
        line([[27+k*216,152,5],[56+k*216,152,5]],W,3))+
      box(125,3,5,50,19,5,dark,edge)+handle(132,17,8,26)+stud(166,12,6,4,A)+
      repeat(4,j=>{
        const x=62+j*58;
        return line([[x,79,3],[x,79,40]],C,2.5,'class="oc-heat"')+
          line([[x-4,79,35],[x,79,40],[x+4,79,37]],C,1.7);
      });
    const foot=(x,y)=>`<g transform="translate(${pt(x,y,-14)})">
        <ellipse cy="13" rx="14" ry="5" fill="#081728" stroke="${W}"/>
        <path d="M-5 1v12q5 3 10 0V1" fill="url(#oc-chrome)" stroke="${edge}"/>
        <path d="M-6 6h12M-6 9h12" stroke="${W}"/></g>`;
    return repeat(2,k=>foot(18+k*264,142)+foot(18+k*264,8))+
      repeat(2,k=>box(k*268,24,0,32,112,15,steel,edge))+
      repeat(2,k=>box(0,k*136,0,300,24,15,steel,edge)+
        repeat(2,j=>stud(18+j*264,12+k*136,1,6,A)))+
      repeat(2,k=>box(82+k*115,24,-3,18,112,10,steel,edge)+
        repeat(7,j=>stud(91+k*115,36+j*14,-2,3)));
  }

  function server(i){
    if(i===0)return base(12)+repeat(2,j=>{
      const x=9+145*j;
      return box(x,53,4,137,99,4,'#0e304c',C)+
        ribs(x+40,73,12,11,60,edge)+
        repeat(2,k=>flow([[x+20+95*k,49,10],[x+20+95*k,147,10]],'url(#oc-temperature)',5,2.3,k*.37));
    })+repeat(8,j=>{
      const x=7+36*j;
      return box(x,1,21,33,39,33,steel,edge)+
        line([[x+6,19,22],[x+27,19,22]],j%2?C:G,2.2)+
        fan(x+17,(x+17)*.2-4-.42);
    });
    if(i===1)return base(11,pcb)+repeat(2,j=>{
      const x=6+147*j;
      return repeat(8,k=>line([[x+36+k*9,7,1],[x+36+k*9,30,1],[x+43+k*7,47,1]],G,1.25))+
        repeat(6,k=>box(x+38+k*11,125,7,7,15,7,'#427287',W))+
        chip(x+39,55,62,C)+repeat(2,m=>repeat(4,k=>{
          const a=x+m*112+k*7;
          return box(a,28,4,5,95,4,'#164262',edge)+
            box(a+1,33,19,3,85,15,'#1e9e91',G,'#135155','#145646')+
            repeat(5,h=>line([[a+4,37+h*16,14],[a+4,46+h*16,14]],dark,3));
        }));
    });
    if(i===2)return base(12,pcb)+box(8,111,13,284,30,13,blue,edge)+
      repeat(6,k=>{
        const x=9+k*47;
        return box(x,0,14,44,102,24,steel,edge)+
          box(x+4,16,15,36,73,2,'#164160','#6998b7')+
          repeat(5,n=>line([[x+10+n*6,23,16],[x+10+n*6,82,16]],'#497492',2))+
          flow([[x+21,92,17],[x+21,124,17]],k%2?G:C,3,1.8,k*.33)+
          handle(x+5,0,2,23)+lamp(x+34,0,6)+lamp(x+34,0,0,A);
      });
    return base(10)+repeat(2,j=>box(j*290,0,19,10,160,19,steel,W)+
      box(18+135*j,93,17,127,56,17,steel,edge)+
      repeat(10,k=>line([[26+135*j+k*7,101,18],[26+135*j+k*7,140,18]],'#6191ad',2.6))+
      box(102+j*135,104,19,31,32,2,dark,A)+
      repeat(3,k=>line([[109+j*135+k*8,113,20],[109+j*135+k*8,127,20]],W,2)))+
      repeat(3,k=>box(25+k*87,16,6,74,55,6,blue,edge)+
      repeat(4,n=>stud(33+k*87+n*19,42,7,3.6)))+
      repeat(2,j=>handle(15+232*j,0,-5,38));
  }

  function rack(i){
    if(i===0)return base(22)+repeat(2,k=>{
      const x=7+146*k;
      return box(x,35,7,139,112,7,steel,edge)+
        repeat(6,j=>{
          const a=x+14+j*22,b=x+48+j*8;
          return flow([[a,23,8],[a,63,8],[b,93,8],[b,132,8]],[C,L,G][j%3],4,2,j*.4);
        })+box(x+30,97,17,80,9,10,blue,W)+
        box(x+39,121,14,63,22,7,blue,edge)+
        repeat(2,j=>plugs(x+5,0,-2-j*12,6,j?G:C));
    });
    if(i===1)return base(17,pcb)+repeat(4,j=>{
      const x=7+j*73;
      return box(x,17,4,67,128,4,'#17445a',edge)+
        repeat(2,k=>flow([[x+16+k*31,137,5],[x+16+k*31,107,5],[x+24+k*15,95,5]],L,3,1.9,j*.36))+
        chip(x+12,56,43,L)+
        repeat(5,k=>box(x+6+k*12,25,10,8,13,6,steel,G))+
        handle(x+17,0,-8,28)+lamp(x+54,0,-8);
    });
    if(i===2)return base(14)+repeat(2,k=>{
      const y=79+41*k;
      return box(9,y,11,281,24,11,copper,A,'#874a29','#ad6330')+
        flow(k?[[288,y+11,13],[12,y+11,13]]:[[12,y+11,13],[288,y+11,13]],k?G:A,4,3)+
        repeat(4,j=>box(30+j*72,y-2,16,19,28,5,steel,W)+stud(39+j*72,y+12,17,4));
    })+repeat(4,j=>{
      const x=7+j*73;
      return box(x,0,19,67,67,32,steel,edge)+
        ribs(x+9,8,25,10,50,W)+fan(x+18,(x+18)*.2-3)+
        handle(x+38,0,-4,21)+lamp(x+40,0,9);
    });
    return base(11)+repeat(2,k=>{
      const y=26+k*74, col=k?A:C;
      const run=[[24,y,10],[279,y,10]];
      return box(8,y-11,12,285,22,12,steel,edge)+
        flow(k?run.reverse():run,col,9,2.9)+
        repeat(5,j=>{
          const x=39+j*51, branch=[[x,y,13],[x,y+23,13],[x,y+23,26]];
          return flow(k?branch.reverse():branch,col,5,1.9,.3*j)+
            box(x-6,y+17,27,12,12,7,steel,W)+stud(x,y+23,28,4,col);
        });
    });
  }

  function network(i){
    if(i===0)return base(12)+repeat(3,j=>{
      const x=14+j*94;
      return grille(x,21,2,84,116,'vent-'+j)+
        repeat(2,k=>flow([[x+22+k*39,20,4],[x+22+k*39,136,4]],'url(#oc-temperature)',3,2.8,j*.4));
    })+repeat(11,k=>line([[300,14+k*13,-4],[300,14+k*13,-9]],'#6390af',2.6))+
      repeat(2,k=>handle(k*229+17,0,-6,37));
    if(i===1)return board(L)+ribs(112,49,24,15,61,W)+
      repeat(2,k=>repeat(6,n=>{
        const y=43+n*13;
        const lane=[[10,y,9],[40,y,9],[61,55+n*9,9],[101,55+n*9,9]];
        return flow(k?lane.map(([x,v,z])=>[300-x,v,z]).reverse():lane,n%2?L:G,2.4,1.8,.21*n);
      }));
    if(i===2)return base(13,pcb)+repeat(4,j=>{
      const x=12+70*j;
      return repeat(3,k=>{
        const a=x+k*22,b=92+j*30+k*6;
        return flow([[b,147,3],[b,125+k*4,3],[a+10,89+k*5,3],[a+10,55,3]],j%2?L:C,2.5,2.3,.45*k)+
          box(a,0,16,20,65,26,steel,edge)+
          repeat(3,m=>line([[a+5+m*5,11,17],[a+5+m*5,55,17]],'#73aac7',2))+
          repeat(2,m=>box(a+2,-3,14-m*12,16,6,9,dark,edge,dark)+lamp(a+7,-3,9-m*12,m?G:C));
      });
    });
    return base(16)+repeat(2,k=>{
      const x=5+k*217;
      return box(x,0,11,73,146,26,steel,edge)+
        grille(x+6,44,13,61,91,'supply-'+k)+
        box(x+8,0,6,25,4,15,dark,W,dark)+
        repeat(3,n=>line([[x+14+n*6,0,2],[x+14+n*6,0,-4]],W,1.8))+
        handle(x+39,0,-5,26)+lamp(x+50,0,5,A);
    })+repeat(4,k=>{
      const x=82+k*34;
      return box(x,0,16,32,144,32,steel,edge)+
        fan(x+16,(x+16)*.2)+flow([[x+16,14,17],[x+16,132,17]],C,3,2.1,k*.42);
    });
  }
  function quiet(i){
    if(i===0)return box(0,0,0,300,160,15,steel,W,'#112d49','#173e59')+
      box(8,8,2,284,144,2,'#0c2439',edge)+
      box(13,13,3,274,134,1,steel,'#456b8b')+
      repeat(2,k=>box(22+213*k,149,6,43,11,7,blue,edge)+
        line([[26+213*k,154,7],[61+213*k,154,7]],W,3))+
      box(106,20,6,88,23,4,dark,edge)+handle(117,37,11,53)+stud(184,31,7,5,A)+
      line([[0,0,-7],[300,0,-7],[300,160,-7]],'#07182c',3)+
      line([[0,0,-9],[300,0,-9],[300,160,-9]],C,1);
    if(i===1)return box(0,0,0,300,160,8,steel,W)+
      box(9,8,4,282,144,5,dark,edge)+
      repeat(3,j=>{
        const x=17+j*91;
        return box(x,15,9,83,130,5,'#203a59','#859eca')+
          repeat(11,k=>line([[x+5+k*7.3,21,10],[x+5+k*7.3,139,10]],'#41577a',3))+
          repeat(2,k=>stud(x+41,21+k*118,11,3.5,L));
      })+
      repeat(4,k=>line([[53+k*64,77,39],[53+k*64,77,12]],L,2.5,'class="oc-heat"'));
    if(i===2)return base(10)+repeat(2,j=>{
      const x=j*143+7;
      return box(x,6,2,136,147,2,dark,edge)+
        repeat(2,k=>box(x+30*k,48+k*54,17,106,12,15,blue,W)+
          line([[x+5+30*k,54+k*54,18],[x+101+30*k,54+k*54,18]],L,3))+
        flow([[x+32,11,6],[x+32,28,6],[x+121,28,6],[x+121,80,6],
          [x+15,80,6],[x+15,133,6],[x+109,133,6],[x+109,147,6]],'url(#oc-temperature)',5,3.7,j*.4);
    });
    return base(13)+repeat(3,j=>{
      const x=8+96*j;
      return box(x,0,20,91,83,34,steel,edge)+
        repeat(2,k=>fan(x+24+42*k,(x+24+42*k)*.2-3))+
        repeat(8,k=>line([[x+11+10*k,18,21],[x+11+10*k,72,21]],'#5685a6',2.7))+
        repeat(2,k=>flow([[x+24+42*k,86,9],[x+24+42*k,148,9]],A,4,2.3,k*.42));
    });
  }

  function liquid(i){
    if(i===0)return box(0,0,0,300,160,9,steel,W)+repeat(2,j=>{
      const x=j?256:44,c=j?A:C;
      const tube=[[x,100,7],[x,55,7],[x+(j?-28:28),27,7],[x+(j?-71:71),27,7]];
      return flow(j?tube.reverse():tube,c,11,2.8)+
        box(x+(j?-89:62),10,15,27,34,15,steel,W)+
        line([[x+(j?-81:70),27,16],[x+(j?-70:81),27,16]],c,5)+
        fitting(x,100,c);
    })+repeat(2,j=>box(105,75+34*j,6,90,13,6,blue,edge)+
      repeat(4,k=>stud(115+k*23,81+34*j,7)));
    if(i===1)return box(0,0,0,300,160,9,steel,edge)+repeat(2,j=>{
      const x=12+j*144;
      return box(x,18,8,132,124,8,copper,A,'#915338','#724b37')+
        box(x+13,30,10,106,100,2,dark,W)+
        repeat(9,k=>box(x+28,36+10*k,15,76,4,5,'#fcc181','#fcdcaa','#9a6638'))+
        repeat(4,k=>flow([[x+22,43+20*k,14],[x+110,43+20*k,14]],'url(#oc-temperature)',3,1.8,.33*k))+
        flow([[x+22,33,14],[x+22,125,14]],C,6)+flow([[x+110,125,14],[x+110,33,14]],A,6)+
        repeat(2,k=>stud(x+7+118*k,24,10,3.5,W)+stud(x+7+118*k,136,10,3.5,W));
    });
    if(i===2)return base(9,pcb)+repeat(2,j=>{
      const x=j*144+12;
      return repeat(2,k=>repeat(5,n=>box(x+6+k*104,23+n*24,7,16,14,7,blue,G)))+
        repeat(9,k=>line([[x+34+8*k,15,1],[x+34+8*k,44,1]],L,1.7))+
        chip(x+31,49,70,L)+
        repeat(3,k=>line([[x+45+21*k,79,15],[x+45+21*k,79,46]],A,2.4,'class="oc-heat"'));
    });
    return base(10)+repeat(2,k=>box(k*286,0,18,14,160,18,steel,W)+handle(17+212*k,0,-4,54))+
      repeat(2,k=>{
        const x=k*138+20;
        return box(x,18,5,123,120,6,pcb,edge)+
          repeat(4,j=>flow([[x+24+25*j,113,6],[x+24+25*j,86,6],[x+13+25*j,57,6],[x+13+25*j,32,6]],j%2?L:G,3,2.7,.4*j))+
          plugs(x+5,9,12,5,G)+box(x+9,107,14,105,20,9,dark,edge)+
          repeat(18,j=>line([[x+16+5.4*j,112,15],[x+16+5.4*j,122,15]],A,2.4));
      });
  }
  return {
    quiet:{
      name:'Acoustics',title:'Inside a quiet cabinet',trace:'Explore the enclosure',order:[0,1,2,3],
      caption:'A sound-control concept with the panels laid flat.',
      labels:['Door','Lining','Baffles','Rear fans'],
      titles:['Solid door','Acoustic lining','Air passages','Rear ventilation'],
      text:[
        'A solid panel blocks a direct path for fan noise. The dark seam shows where a seal can help close the gap around a door.',
        'Sound reflecting between hard walls can escape through vents. Absorptive lining reduces some of that reflected energy inside the cabinet.',
        'Baffles turn the air path around corners. Sound has a less direct route out, but each bend also adds resistance to the airflow.',
        'Fans on the rear path help remove warm air. A quieter enclosure still needs enough airflow to carry away the heat from the equipment.'
      ],color:[C,L,G,A],draw:quiet,
      section:()=>section(path('M67 78V11H225V29M225 66V78H98M101 11V47H156V11M187 78V37',W,3)+
        path('M75 70V18M108 19V40H149V19M180 69V37',L,4)+
        trace('M26 86H86V60H170V25H203V48H265l-8 -5m8 5-8 5',A)+
        path('M225 34v28M218 39l14 18M218 57l14-18',C))
    },
    liquid:{
      name:'Compute node',title:'Inside a liquid-cooled node',trace:'Explore the node',order:[0,1,2,3],
      caption:'One direct-to-chip layout with the connections separated.',
      labels:['Hoses','Cold plates','Compute','Tray'],
      titles:['Supply and return','Cold plates','Compute packages','Tray connections'],
      text:[
        'The supply hose brings cooler liquid to the node. A separate return carries warmer liquid away. The fittings connect these paths to the rack loop.',
        'A metal plate sits against each cooled package. The narrow passages shown in section expose more metal to the moving coolant.',
        'The chips release heat as they process data. Heat crosses a thin thermal interface into the cold plates, keeping the liquid separate from the electronics.',
        'Electrical connectors link the tray to other equipment. The colored traces here represent data paths, distinct from the coolant hoses above.'
      ],color:[C,G,A,L],draw:liquid,
      section:()=>section(path('M22 13v49H266V13M37 13v14H251V13M45 81H243',W)+
        trace('M30 7v37h114',C)+trace('M144 44h115V7',A)+
        repeat(2,j=>path(`M${57+108*j} 72h66`,L,10)+
          repeat(5,k=>path(`M${62+108*j+14*k} 60v-11`,A,3))+
          `<path class="oc-heat" d="M${90+108*j} 72V39" stroke="${A}" stroke-width="3"/>`))
    },
    cabinet:{
      name:'Cabinet',title:'Inside a cabinet',trace:'Build the frame',order:[3,1,2,0],
      caption:'The roof and door lie flat here to show the openings.',
      labels:['Cable entry','Rails','Door','Base'],
      titles:['Roof cable entry','Mounting rails','Perforated door','Base and feet'],
      text:[
        'Bundles pass through brush strips in the roof. The bristles close some of the space around cables and help limit air leakage.',
        'Uprights provide rows of mounting holes. A pair of slide rails can support a server while a technician pulls it forward for service.',
        'Air passes through the holes in the door to reach the equipment fans. Solid blanking panels cover unused rack positions to reduce recirculation.',
        'The base transfers equipment weight to the feet. A floor sees concentrated loads at these contact points, even if the cabinet occupies a much larger area.'
      ],color:[L,C,G,A],draw:cabinet,
      section:()=>section(path('M81 76V11H206V76ZM89 76v6h16v-6m77 0v6h16v-6M60 85H225')+
        repeat(3,j=>path(`M94 ${19+j*19}h99v12H94Z`,edge)+trace(`M39 ${25+j*19}H251l-7 -5m7 5-7 5`,C))+
        path('M112 7V2h65V7',L,3))
    },
    server:{
      name:'Server',title:'Inside a server',trace:'Explore the server',order:[3,2,1,0],
      caption:'An air-cooled example with two processor sockets.',
      labels:['Fan wall','Mainboard','Drives','Chassis'],
      titles:['Fan wall and ducts','Processors and memory','Drive bays','Chassis and power'],
      text:[
        'A row of fans pushes air through the server. Ducts steer the flow between heat-sink fins so the air can pick up heat before leaving the chassis.',
        'The two large packages are processors. Narrow memory modules sit beside each socket, keeping the electrical paths to the processors short.',
        'Each drive slides into a connector on the backplane. The backplane carries power and data, so individual drives can use a shared wiring harness.',
        'The chassis holds the board and power modules in alignment. Side rails guide it into a rack and transfer its weight to the uprights.'
      ],color:[C,G,L,A],draw:server,
      section:()=>section(path('M16 22h255v53H16ZM36 22v53M255 22v53M62 69h168')+
        repeat(2,j=>path(`M${81+j*77} 65h54`,A,6)+repeat(8,k=>path(`M${84+77*j+k*7} 59v-24`,edge,3)))+
        repeat(2,j=>trace(`M6 ${36+j*14}H281`,j?G:C)))
    },
    rack:{
      name:'Compute rack',title:'Inside a compute rack',trace:'Explore the rack',order:[0,1,2,3],
      caption:'A liquid-cooled example grouped by function.',
      labels:['Fabric','Compute','Power','Manifolds'],
      titles:['Network fabric','Accelerator trays','Power distribution','Liquid distribution'],
      text:[
        'The switch connects compute trays to neighboring systems. The bundles show separate links that can carry different parts of a distributed workload.',
        'Each accelerator has nearby memory. Fast links let accelerators exchange intermediate results while they work on different pieces of a calculation.',
        'Power modules feed shared metal bars. Each tray draws from the supply bar and completes the circuit through a return conductor.',
        'Supply and return manifolds connect multiple trays in parallel. Coolant picks up heat at the chips, then flows back toward a heat exchanger.'
      ],color:[C,L,A,G],draw:rack,
      section:()=>section(path('M58 8h172v79H58Z')+trace('M34 8V80',C)+trace('M254 80V8',A)+
        repeat(3,j=>path(`M78 ${15+25*j}h132v15H78Z`,edge)+
          trace(`M34 ${23+25*j}H144`,C)+trace(`M144 ${23+25*j}H254`,A)+
          path(`M120 ${18+25*j}v10m24-10v10m24-10v10`,W,6)))
    },
    switch:{
      name:'Switch',title:'Inside a network switch',trace:'Explore the switch',order:[2,1,3,0],
      caption:'A fixed-port switch with pluggable interfaces.',
      labels:['Vents','Switch chip','Ports','Power & fans'],
      titles:['Ventilation','Forwarding silicon','Port cages','Power and fans'],
      text:[
        'Vents give air a path through the enclosure. The fan direction must match the aisle layout so hot exhaust leaves on the intended side.',
        'The switch chip reads each packet header and chooses where to send the packet. The fins above the chip spread heat into the moving air.',
        'Metal cages hold removable cable ends or optical modules. Copper lanes on the board connect their electrical contacts to the switch chip.',
        'Power supplies convert the incoming feed to the voltages the board needs. Fan cartridges move air over the switch chip and the port modules.'
      ],color:[C,L,G,A],draw:network,
      section:()=>section(path('M114 18h60v60h-60Z')+repeat(4,j=>{
        const y=14+j*22,z=80-j*22;
        return path(`M10 ${y-5}h23v10H10ZM255 ${z-5}h23v10h-23Z`,edge)+
          trace(`M33 ${y}H85L115 ${26+j*14}L173 ${68-j*14}L203 ${z}H255`,[G,C,L,A][j]);
      }))
    }
  };
};
