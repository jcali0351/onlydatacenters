// Two conceptual energy conversions for the interactive Circuit drawings.
// These use the shared projection, controls, motion settings and print view.
(() => {
  'use strict';
  const previous = window.odcCutPlant;
  window.odcCutPlant = lib => {
    const {C,G,A,L,W,repeat,pt,line,box,flow,stud,base} = lib;
    const edge='#89b2cc',ink='#05192f',steel='url(#oc-steel)',alloy='url(#oc-chrome)';
    const copper='url(#oc-copper)', warm='#fb9068', darkGold='#9e643f';
    const at=(x,y,z,content)=>`<g transform="translate(${pt(x,y,z)})">${content}</g>`;
    const path=(d,color,w=1.4,fill='none',cls='')=>
      `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="${fill}" class="${cls}"/>`;
    const oval=(w,h,c,fill)=>`<ellipse rx="${w}" ry="${h}" stroke="${c}" fill="${fill}"/>`;
    const circuit=(d,c)=>path(d,c,3.5)+path(d,W,1.7,'none','oc-stream');
    const mini=art=>`<svg class="oc-section" viewBox="0 0 288 95" fill="none" stroke-linejoin="round"
      stroke-linecap="round" aria-hidden="true">${art}</svg>`;
    const ring=(x,y,z,r,c)=>at(x,y,z,oval(r,r*.47,c,ink)+oval(r*.74,r*.348,c,steel));

    // Viewed along the shaft, the swept blades rotate in their local plane.
    function rotor(x,r,c) {
      return at(x,80,21,`<g transform="matrix(.8 -.42 0 1 0 0)">
        <circle r="${r+1}" fill="${ink}" stroke="${edge}" stroke-width="1.8"/>
        <circle r="${r-1}" fill="#11314a" stroke="${c}"/>
        <g class="oc-spin">${repeat(13,i=>`<path transform="rotate(${i*360/13}) scale(${(r-2)/24})"
          d="M-3-5Q-9-14-3-23L2-23Q-3-13 2-5Z" fill="${c}" stroke="${W}" stroke-width=".45"/>`)}</g>
        <circle r="6" fill="${alloy}" stroke="${W}"/><circle r="2.5" fill="${ink}"/>
      </g>`);
    }
    function saddle(x){
      return box(x-11,41,4,22,79,4,steel,edge)+
        box(x-8,68,23,16,24,19,alloy,W)+stud(x,51,5,3)+stud(x,109,5,3);
    }
    const bed=()=>base(15)+repeat(2,j=>box(20,39+76*j,3,260,7,3,alloy,edge))+
      repeat(10,j=>line([[126+j*6,0,-4],[126+j*6,0,-11]],edge,1.9));
    const shaft=()=>saddle(31)+saddle(267)+line([[15,80,21],[285,80,21]],edge,9)+
      line([[15,80,23],[285,80,23]],W,2);
    function stages(hot) {
      const gas=hot?warm:C;
      const vanes=repeat(6,i=>{
        const radius=hot?14+i*2.55:27-i*2.55;
        const u=58+i*36;
        return line([[u-9,80,21],[u+5,80,21]],'#244c6b',radius*1.45)+
          rotor(u,radius,gas);
      });
      const stream=j=>{
        const sign=j?1:-1, a=80+sign*(hot?25:48), b=80+sign*(hot?48:25);
        return flow([[14,a,10],[45,a,10],[248,b,10],[286,b,10]],gas,4.4,1.7,j*.4);
      };
      return bed()+stream(1)+shaft()+vanes+stream(0);
    }
    function turbineLayer(i) {
      if(i===0)return stages(false);
      if(i===1)return bed()+box(39,16,8,14,128,8,copper,A)+
        repeat(4,j=>{
          const y=128-j*32;
          return box(55,y-13,11,178,26,10,steel,edge)+
            box(77,y-10,13,144,20,2,ink,edge)+
            flow([[12,y,15],[39,y,15],[66,y,15]],C,4)+
            box(65,y-7,18,17,14,9,copper,A)+
            line([[46,y+8,12],[66,y+8,12],[74,y,14]],A,3.5)+
            flow([[90,y,15],[224,y,15],[247,y,8],[287,y,8]],warm,6,1.6,j*.43)+
            repeat(6,k=>stud(116+k*18,y+7,15,1.5,edge))+
            line([[81,y,17],[96,y-5,17],[130,y,17],[96,y+5,17],[81,y,17]],A,3,'class="oc-lamp"');
        })+line([[24,147,8],[46,147,8],[46,24,8]],A,3);
      if(i===2)return stages(true);
      // Stationary stator slots surround the field rotor. The separate
      // output wave is an alternating voltage, not a moving gas stream.
      return bed()+shaft()+
        repeat(3,j=>{
          const x=93+j*45;
          return box(x-12,16,10,24,16,10,steel,edge)+
            line([[x,32,8],[x,54,8]], [A,C,L][j],3.5)+stud(x,24,12,5,[A,C,L][j]);
        })+
        box(61,99,29,170,13,28,alloy,edge)+
        repeat(9,k=>box(62+k*19,96,32,13,18,31,copper,A,darkGold))+
        line([[57,80,21],[236,80,21]],'#28637d',24)+
        line([[57,80,27],[236,80,27]],G,6,'class="oc-lamp"')+
        at(235,80,21,`<g transform="matrix(.8 -.42 0 1 0 0)">
          <circle r="30" stroke="${edge}" stroke-width="4" fill="${ink}"/>
          ${repeat(16,k=>`<rect transform="rotate(${k*22.5})" x="-3" y="-26" width="6" height="8" fill="${copper}" stroke="${A}"/>`)}
          <g class="oc-spin">${path('M0-15A15 15 0 0 0 0 15Z',C,1.5,'#22688e')+
            path('M0-15A15 15 0 0 1 0 15Z',A,1.5,darkGold)}</g>
          <circle r="5" stroke="${W}" fill="${alloy}"/></g>`)+
        box(61,51,14,170,12,14,steel,edge)+
        repeat(9,k=>box(62+k*19,49,16,13,16,15,copper,A,darkGold));
    }
    const turbine={
      name:'Gas turbine',title:'From fuel to AC',trace:'Trace the energy',order:[0,1,2,3],
      caption:'A single-shaft turbine drives a generator. Each layer isolates one step along the machine.',
      labels:['Compressor','Combustor','Turbine','Generator'],
      titles:['Compress the air','Release heat','Turn the shaft','Generate AC'],
      text:[
        'Blades on the shaft draw in air. Moving blades add energy and fixed vanes redirect the flow. Pressure rises as the air passes through the stages.',
        'Fuel burns in the compressed air. The hot gas carries energy into the turbine. Some air also helps cool the combustion chamber.',
        'Expanding gas pushes against turbine blades, turning the shaft. Part of the shaft power runs the compressor. The rest can drive the generator.',
        'The rotating magnetic field induces an alternating voltage in stationary coils. When a load is connected, current flows through the external circuit.'
      ],color:[C,A,warm,G],draw:turbineLayer,
      section:()=>mini(
        path('M27 49H219',edge,5)+path('M27 49H219',W,1.2)+
        path('M31 18L76 35V63L31 80Z',C,1.7,'#0d3750')+
        repeat(4,k=>path(`M${38+k*10} ${28+k*3}v${42-k*6}`,C,2))+
        path('M88 16H125L134 25L125 34H88Z',A,1.6,ink)+
        circuit('M5 22H17L76 9H105V16',C)+
        path('M96 25Q101 14 113 25Q103 35 96 25',A,2,warm,'oc-lamp')+
        circuit('M134 25H149V35',warm)+
        path('M140 35L177 18V80L140 63Z',warm,1.7,'#4c3032')+
        repeat(3,k=>path(`M${148+10*k} ${37-4*k}v${24+8*k}`,A,2))+
        path('M185 49H199',W,4)+
        `<circle cx="213" cy="49" r="17" fill="${ink}" stroke="${G}" stroke-width="2"/>`+
        path('M202 49q5 -17 11 0t11 0',G,2)+
        circuit('M230 49H236q6 -31 12 0t12 0t12 0t12 0',G))
    };

    function terminals(){
      return base(14)+box(27,35,7,246,87,7,steel,edge)+repeat(3,j=>{
        const x=62+j*88;
        return box(x-25,50,11,50,60,4,alloy,edge)+
          repeat(2,k=>stud(x+19*(k?-1:1),58,12,3))+
          at(x,80,12,oval(20,10,W,steel))+
          repeat(5,k=>at(x,80,17+k*5,oval(15-k*.9,6.9-k*.4,C,'#245977')))+
          at(x,80,42,oval(7,3.4,A,copper))+
          line([[x,80,42],[x,80,48]],A,6)+
          line([[x,80,49],[x,142,20]],A,3,'class="oc-lamp"');
      });
    }
    function windings(primary) {
      const count=primary?9:4, hue=primary?A:G, wire=primary?copper:alloy;
      const pitch=primary?3.3:7.6;
      return base(12)+repeat(3,j=>{
        const x=61+j*89;
        return box(x-33,35,4,66,89,4,steel,edge)+
          line([[x+16,99,9],[x+16,141,9]],hue,primary?3.5:6)+
          repeat(count,k=>{
            const z=7+k*pitch;
            return at(x,80,z,
              path(`M-31 0v${pitch}a31 14 0 0 0 62 0v-${pitch}`,darkGold,.6,wire)+
              oval(31,14,hue,wire)+oval(18,8.7,hue,ink));
          })+
          line([[x-14,60,7+pitch*(count-1)],[x-14,31,16],[x-14,17,7]],hue,primary?3.5:6)+
          ring(x-14,17,7,6,hue)+ring(x+16,141,9,6,hue);
      });
    }
    function laminatedCore(){
      // A flat explanatory view of the three limbs and their common yokes.
      const plate=z=>repeat(3,j=>box(46+j*89,34,z,30,92,3,steel,edge))+
        repeat(2,j=>box(36,16+j*110,z,228,18,3,steel,edge));
      return base(14)+repeat(6,k=>plate(3+3*k))+
        repeat(3,j=>repeat(2,k=>stud(61+j*89,25+110*k,19,4)))+
        repeat(2,j=>{
          const x=55+j*89, points=[[x,28,20],[x,131,20],[x+100,131,20],[x+100,28,20],[x,28,20]];
          return line(points,L,6)+line(points,W,2.35,'class="oc-lamp"');
        });
    }
    function transformerLayer(i) {
      if(i===0)return terminals();
      if(i===2)return laminatedCore();
      return windings(i===1);
    }
    const transformer={
      name:'Transformer',title:'Inside a transformer',trace:'Trace the transfer',order:[0,1,2,3],
      caption:'A three-phase step-down example. The windings are shown apart to reveal their common core.',
      labels:['Bushings','Primary','Steel core','Secondary'],
      titles:['Insulated terminals','Primary winding','A magnetic circuit','Lower-voltage output'],
      text:[
        'A bushing insulates a conductor where it passes through the grounded transformer tank. Each high-voltage terminal connects to a winding inside.',
        'Alternating voltage across the primary winding sets up changing magnetic flux in the core. The coils shown here share the core with the secondary windings.',
        'Stacked, insulated steel sheets guide magnetic flux through the winding sets and limit eddy currents. Power transfers magnetically between the separate circuits.',
        'Fewer turns on the secondary produce a lower voltage in this example. For the same transferred power, the lower-voltage side carries more current. Real units lose some power as heat.'
      ],color:[C,A,L,G],draw:transformerLayer,
      section:()=>mini(
        path('M10 47H70M218 47H278',edge,1)+
        path('M10 47q7 -53 14 0t14 0t14 0t14 0',C,2.4,'none','oc-lamp')+
        path('M218 47q7 -23 14 0t14 0t14 0t14 0',G,2.4,'none','oc-lamp')+
        path('M103 13H185V81H103Z',edge,11)+path('M103 13H185V81H103Z',ink,7)+
        path('M103 13H185V81H103Z',L,3,'none','oc-lamp')+
        repeat(7,k=>path(`M92 ${24+k*7}l22 4`,A,4))+
        repeat(3,k=>path(`M174 ${27+k*17}l22 5`,G,7))+
        path('M92 24H80V16H62M114 70H80V79H62',A,2)+
        path('M174 27H207V16H226M196 66H207V79H226',G,2))
    };
    return {...previous?.(lib), turbine, transformer};
  };
})();
