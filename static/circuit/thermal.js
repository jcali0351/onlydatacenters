// Functional layers for a vapor-compression machine and an AC-coupled battery.
// DOE O&M Best Practices, section 9.4.3, and BESSIE, appendix A, table 14.
// https://www.energy.gov/sites/prod/files/2020/04/f74/omguide_complete_w-eo-disclaimer.pdf#page=173
// https://www.energy.gov/sites/default/files/2025-01/BESSIE_supply-chain-battery-report_111124_OPENRELEASE_SJ_1.pdf#page=87
// These projections explain processes, not assembly or wiring instructions.
(() => {
  'use strict';
  const previous = window.odcCutPlant;
  window.odcCutPlant = lib => {
    const {C,G,A,L,W,repeat,pt,line,box,flow,stud,base,face} = lib;
    const ink='#06182d',edge='#91b6d3',warm='#ff8a6c',steel='url(#oc-steel)';
    const board='url(#oc-board)',chrome='url(#oc-chrome)',copper='url(#oc-copper)';
    const at=(x,y,z,art)=>`<g transform="translate(${pt(x,y,z)})">${art}</g>`;
    const path=(d,stroke,width=1.5,fill='none',cls='')=>
      `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" class="${cls}"/>`;
    const arc=(r,c,fill='none',w=1)=>`<circle r="${r}" stroke="${c}" stroke-width="${w}" fill="${fill}"/>`;
    const live=(d,c)=>path(d,c,3.4)+path(d,W,1.6,'none','oc-stream');
    const mini=art=>`<svg class="oc-section" viewBox="0 0 288 95" aria-hidden="true"
      fill="none" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
    const vents=(x,n=7)=>repeat(n,j=>line([[x+j*6,0,-4],[x+j*6,0,-11]],edge,2));
    const plate=()=>base(16)+vents(30)+vents(225)+
      repeat(2,i=>box(15,15+120*i,3,270,9,3,steel,edge));
    const drum=(x,y,z,r,h,c)=>at(x,y,z,`<g transform="scale(1 .49)">
      ${path(`M-${r} 0v${h*2}a${r} ${r} 0 0 0 ${r*2} 0v-${h*2}`,c,1.5,chrome)}
      ${arc(r,c,ink,2)+arc(.8*r,edge,steel)}</g>`);
    function wheel(x,y,z,r,n,c){
      return at(x,y,z,`<g transform="scale(${r/40} ${r/80})">
        ${arc(41,edge,steel,2)+arc(37,c,ink,1.6)}
        <g class="oc-spin">${repeat(n,i=>`<path transform="rotate(${i*360/n})"
          d="M-5-5Q-18-25-4-33L6-30Q-5-20 4-5Z" fill="${c}" stroke="${W}" stroke-width=".8"/>`)}</g>
        ${arc(8,W,chrome,1.6)+arc(3,edge,ink)}
      </g>`);
    }
    const meter=(x,y,c,angle)=>at(x,y,23,`<g transform="skewY(11) scale(.89)">
      ${arc(17,edge,ink,2)+path('M-12 6A13 13 0 1 1 12 6',c,2)}
      ${repeat(7,i=>`<path d="M0-10v-2" stroke="${W}" transform="rotate(${i*36-108})"/>`)}
      <path d="M0 0V-10" stroke="${c}" stroke-width="2" transform="rotate(${angle})"/>
      ${arc(2,W,W)}</g>`);

    function compressor(){
      return plate()+
        // Motor, shaft and a cutaway impeller. The scroll collects discharge.
        box(23,46,11,95,68,11,steel,edge)+
        box(31,53,32,74,54,21,'#1e5377',C)+
        repeat(10,k=>box(36+6*k,56,35,3,48,3,chrome,edge))+
        line([[102,80,17],[156,80,17]],edge,10)+line([[102,80,19],[156,80,19]],W,2)+
        flow([[163,113,10],[177,132,10],[245,132,10],[268,111,10],[286,111,10]],warm,10,1.4)+
        drum(168,80,17,53,16,edge)+wheel(168,80,18,43,14,C)+
        at(168,80,19,path('M8-24C61-25 68 14 24 23C-43 39-89-14-30-26Q-8-30 29-31',A,4))+
        flow([[168,19,12],[168,46,12],[168,80,30]],C,9,1.9)+
        drum(168,80,32,12,14,C)+
        box(237,36,9,38,51,9,steel,edge)+
        repeat(3,i=>box(242+i*10,44,12,5,35,4,copper,A))+
        line([[22,76,18],[12,76,18],[12,23,8],[56,23,8]],A,3.2);
    }
    function condenser(){
      // The tubes sit beneath two fans. Heat crosses to the outdoor air.
      return plate()+
        box(24,25,8,250,110,7,ink,edge)+
        repeat(33,k=>box(32+7.2*k,27,12,2.6,105,4,steel,edge))+
        repeat(6,j=>{
          const y=123-j*17;
          const a=j%2 ? 19:279, b=298-a;
          return flow([[a,y,14],[b,y,14],[b,y-9,14]],j<3?warm:A,3,1.85,j*.2);
        })+
        repeat(2,j=>{
          const x=85+j*126;
          return box(x-58,28,18,116,103,3,steel,edge)+
            wheel(x,79,19,53,7,G)+at(x,79,21,`<g transform="scale(1 .5)">
              ${repeat(4,k=>arc(16+9*k,edge,'none',.9))}${path('M-52 0H52M0-52V52',edge,1.6)}</g>`)+
            repeat(4,k=>stud(x+(k%2?53:-53),k<2?36:123,19,2.7))+
            repeat(3,k=>line([[x-21+k*21,79,24],[x-21+k*21,79,49]],warm,2.7,'class="oc-heat"'));
        })+flow([[18,38,14],[18,19,7],[58,19,7]],A,5);
    }
    function expansion(){
      return plate()+box(95,34,9,110,91,9,steel,edge)+
        flow([[17,76,11],[86,76,11],[141,76,11]],A,13,1.9)+
        flow([[159,76,11],[214,76,11],[281,76,11]],C,13,1.3)+
        repeat(2,j=>{
          const x=j?212:73,c=j?C:A;
          return box(x,57,19,13,38,18,chrome,c)+
            line([[x+6,95,11],[x+6,95,22]],c,3)+
            meter(x+6,95,c,j?-42:52);
        })+
        box(115,43,19,70,62,10,ink,edge)+
        flow([[114,76,20],[135,76,20],[149,76,20]],A,6)+
        flow([[150,76,20],[185,76,20]],C,6)+
        face([[121,47,23],[179,47,23],[150,71,23]],copper,A)+
        face([[121,103,23],[179,103,23],[150,81,23]],chrome,W)+
        line([[150,94,22],[150,111,22]],W,4)+
        drum(150,110,24,14,12,L)+
        repeat(7,i=>stud(227+i*8,65+(i%2)*22,4,2.5,C));
    }
    function evaporator(){
      // Distinct, adjacent paths. The facility water never enters the compressor.
      return plate()+box(39,21,8,219,118,6,steel,edge)+
        repeat(8,i=>{
          const x=51+25*i;
          return box(x,26,17,21,108,10,'#123451',edge)+
            flow([[x+5,31,18],[x+5,129,18]],C,3.5,1.7,.2*i)+
            flow([[x+15,129,18],[x+15,87,18]],A,3.5,2.1,.25*i)+
            flow([[x+15,87,18],[x+15,31,18]],G,3.5,2.1,.25*i)+
            repeat(4,k=>stud(x+5,69+k*15,19,1.2+k*.42,W));
        })+
        flow([[19,19,13],[246,19,13]],C,7)+
        flow([[44,140,13],[277,140,13]],C,7)+
        flow([[279,127,22],[52,127,22]],A,6)+
        flow([[248,32,22],[22,32,22]],G,6)+
        repeat(4,j=>drum(j%2?278:23,[19,127,32,140][j],j===3?14:20,7,8,[C,A,G,C][j]));
    }
    const chiller={
      name:'Chiller',title:'Inside a chiller',trace:'Trace refrigerant',order:[0,1,2,3],
      caption:'An air-cooled chiller moves heat from a water loop to outdoor air. A separate refrigerant circulates inside.',
      labels:['Compressor','Condenser','Valve','Evaporator'],
      titles:['Raise vapor pressure','Release heat outdoors','Expansion valve','Cool the water'],
      text:[
        'A motor spins the impeller. It adds energy to low-pressure refrigerant vapor. The vapor leaves hotter and at a higher pressure, ready to give up heat outdoors.',
        'Fans pull air across finned tubes. Inside, hot vapor sheds heat and condenses to liquid. The condenser releases both the heat collected from the water and the work added by the compressor.',
        'The valve meters liquid into the low-pressure side. As the pressure falls, some liquid flashes to vapor. The cold mixture can now absorb heat from the warmer water.',
        'Warm return water gives up heat through metal walls. Refrigerant boils on the other side. Chilled water returns to the building and vapor heads back to the compressor.'
      ],color:[C,warm,A,G],draw:i=>[compressor,condenser,expansion,evaporator][i](),
      section:()=>mini(
        live('M100 71H38V42',C)+path('M22 41L29 9H47L54 41Z',W,1.7,ink)+
        path('M38 33V17m-6 7 6-7 6 7',C,2)+live('M47 19H102',warm)+
        path('M99 12H189V31H99Z',edge)+
        live('M102 19H111l6-6 11 13 11-13 11 13 11-13 11 13 6-7H188',warm)+
        live('M188 19H245V33',A)+path('M229 33H261L229 59H261Z',W,1.6,ink)+
        live('M245 59V71H189',C)+path('M99 60H189V81H99Z',edge)+
        live('M189 71H178l-6-6-11 13-11-13-11 13-11-13-11 13-6-7H99',C)+
        repeat(3,k=>path(`M${115+k*27} 10v-8m-3 3 3-3 3 3`,warm,1.6,'none','oc-lamp'))+
        repeat(3,k=>path(`M${115+k*27} 93v-9m-3 3 3-3 3 3`,G,1.6,'none','oc-lamp'))+
        path('M78 14l6 5-6 5M213 66l-6 5 6 5',W,2))
    };

    function cell(){
      const layers=[copper,'#2b6383','#cfeffc','#27756f',chrome];
      return plate()+box(47,28,7,205,91,7,steel,edge)+
        repeat(5,k=>{
          const x=62+k*38, c=[A,C,W,G,L][k];
          return box(x,36,19,24,75,12,layers[k],c)+
            repeat(8,i=>line([[x+4,43+i*8,20],[x+20,43+i*8,20]],k===2?edge:c,1.2));
        })+
        repeat(3,k=>flow([[107,49+23*k,23],[183,49+23*k,23]],G,2.8,2.4,k*.46))+
        flow([[74,38,20],[74,17,20],[134,17,20]],L,4)+
        flow([[166,17,20],[226,17,20],[226,38,20]],L,4)+
        box(134,9,25,32,16,10,steel,L)+
        line([[137,17,26],[142,12,26],[149,22,26],[155,12,26],[162,17,26]],W,2,'class="oc-lamp"')+
        drum(74,76,28,10,9,A)+drum(226,76,28,10,9,L)+
        at(74,76,29,path('M-5 0H5',W,1.8))+at(226,76,29,path('M-5 0H5M0-4V4',W,1.8));
    }
    function module(){
      return plate()+box(23,20,6,250,116,6,ink,edge)+
        repeat(2,row=>{
          const y=row?22:81;
          return repeat(7,i=>{
            const x=35+33*i;
            return box(x,y,23,28,39,18,steel,edge,'#133958')+
              box(x+3,y+3,24,22,33,1,chrome,edge)+
              stud(x+14,y+19,25,3.7,ink)+
              repeat(2,j=>drum(x+14,y+6+j*27,28,5,4,(i+j)%2?G:A));
          })+
          repeat(6,i=>box(49+i*33,y+4+(i%2)*27,29,33,5,2,copper,A));
        })+
        box(35,62,22,224,17,14,board,L)+
        repeat(7,i=>box(43+i*32,66,24,13,8,3,ink,L))+
        flow([[33,76,25],[264,76,25]],L,2.5)+
        repeat(2,j=>box(23+j*241,20,24,8,101,20,steel,edge));
    }
    function protection(){
      return plate()+
        repeat(2,j=>{
          const y=30+81*j, c=j?C:A;
          return box(21,y-8,10,256,16,10,copper,A,'#995d37','#6b422f')+
            flow(j?[[266,y,11],[32,y,11]]:[[32,y,11],[266,y,11]],c,3.4)+
            repeat(4,k=>stud(35+k*76,y,13,4,W));
        })+
        box(25,51,12,73,53,12,board,L)+
        repeat(3,k=>box(31,56+k*15,15,14,11,3,ink,edge))+
        box(54,62,16,29,28,4,steel,L)+
        repeat(6,i=>line([[59+4*i,65,17],[59+4*i,86,17]],L,1))+
        flow([[86,80,14],[137,80,14],[137,46,14]],L,2.8)+
        repeat(2,i=>{
          const y=30+i*81;
          return box(119,y-15,22,54,30,16,steel,edge)+
            repeat(2,k=>drum(131+k*30,y,27,6,5,A))+
            line([[131,y,29],[161,y,29]],A,4.6);
        })+
        box(200,20,18,41,20,10,chrome,W)+
        line([[205,30,19],[236,30,19]],A,3)+
        box(191,59,13,69,40,10,ink,edge)+
        repeat(9,k=>line([[198+7*k,67,16],[198+7*k,91,16]],k<6?G:'#315973',4));
    }
    function converter(){
      return plate()+
        repeat(2,j=>box(14+j*22,32,13,14,98,10,copper,A))+
        repeat(3,j=>{
          const y=112-j*37;
          return flow([[54,y,5],[81,y,5],[81,y,14],[227,y,14],[279,y,14]],[L,G,C][j],4,1.9,.35*j)+
            drum(72,y,28,14,23,C)+
            box(106,y-14,16,56,28,14,steel,edge)+
            repeat(2,k=>box(113+21*k,y-9,20,17,18,5,ink,L))+
            box(183,y-13,13,46,26,10,steel,edge)+
            repeat(6,i=>box(186+i*7,y-11,19,4,22,6,copper,A))+
            drum(263,y,18,8,10,[L,G,C][j]);
        })+
        repeat(13,i=>box(101+i*5,18,11,2,12,11,chrome,edge));
    }
    const battery={
      name:'Battery storage',title:'Inside a battery bank',trace:'Trace discharge',order:[0,1,2,3],
      caption:'A lithium-ion storage system supplies AC power. Each layer zooms out from the cell to the electrical system.',
      labels:['Cell','Module','Protection','Converter'],
      titles:['Two charge paths','From cells to modules','Rack protection and DC bus','Bidirectional converter'],
      text:[
        'During discharge, lithium ions cross a porous separator in the electrolyte. Electrons travel through the external load instead. Both movements allow the cell to deliver electrical energy.',
        'Cells form a module. A series connection adds cell voltages. Parallel paths add charge capacity. Sensors report cell voltages and temperatures to a battery management system.',
        'Modules form racks that feed common DC conductors called busbars. The battery manager can request isolation through contactors. Fuses provide a separate layer of overcurrent protection.',
        'During discharge, an inverter switches DC and filters the output to deliver AC power. During charging, the converter sends energy the other way. Power is a rate in kW. Stored energy is measured in kWh.'
      ],color:[G,A,L,C],draw:i=>[cell,module,protection,converter][i](),
      section:()=>mini(
        path('M12 17H61V80H12ZM27 17V11H46V17',edge,2,ink)+
        repeat(4,i=>path(`M20 ${70-i*13}h33`,i===3?'#2e5c77':G,8))+
        live('M61 30H83',A)+path('M83 23H108V37H83Z',W,1.5,ink)+
        live('M86 30H128V40H150',A)+live('M150 61H61',C)+
        path('M150 17H214V80H150ZM156 74L208 23',W,1.7,ink)+
        path('M159 30H179M159 35H179',A,2)+path('M184 65q5-12 10 0t10 0',G,2)+
        path('M214 48H282',edge,1)+live('M214 48q8-36 16 0t16 0t16 0t16 0',G)+
        path('M112 25l6 5-6 5M84 56l-6 5 6 5',W,2))
    };
    return {...previous?.(lib),chiller,battery};
  };
})();
