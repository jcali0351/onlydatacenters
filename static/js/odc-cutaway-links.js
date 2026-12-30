// Pluggables, passive assemblies and permanently terminated optical links.
window.odcCutLinks=({C,G,A,L,W,repeat,box,line,pt,flow,chip,stud})=>{
  const housing=()=>box(0,0,0,300,160,14,'url(#oc-steel)',W)+
    repeat(19,j=>box(42+j*12,14,8,6,132,8,'#83b2cd','#9addff','#17384f','#204966'))+
    [[18,19],[18,141],[282,19],[282,141]].map(([x,y])=>stud(x,y,0,6)).join('')+
    line([[0,22,0],[0,0,0],[300,0,0],[300,22,0]],C,2);
  function circuit(copper){
    return box(0,0,0,300,160,9,'url(#oc-board)',C)+
      repeat(18,i=>box(278,8+i*8,1,22,4,1,'#d89755','#fac384'))+
      repeat(8,i=>flow([[275,16+i*18,2],[240,16+i*18,2],[222,38+i*12,2],[193,38+i*12,2]],i%2?C:G,2.6,2.4,i*.12))+
      repeat(6,i=>flow([[111,50+i*10,2],[79,50+i*10,2],[53,29+i*19,2],[12,29+i*19,2]],copper?A:L,3,1.9,i*.25))+
      chip(115,49,75,copper?A:G)+
      repeat(9,i=>box(86+14*i,14,4,8,13,4,'#5b92b2',W));
  }
  function engine(copper){
    return box(0,0,0,300,160,14,'url(#oc-steel)','#70b2d1')+
      repeat(copper?4:2,j=>{
        const y=copper?18+j*34:25+j*73;
        const ink=copper?A:j?L:G;
        const pts=[[275,y+8,10],[208,y+8,10],[151,y+8,10],[21,y+8,10]];
        return flow(j%2?pts.reverse():pts,ink,8,2.3,j*.3)+
          box(115,y-7,13,82,30,13,'#215278',ink)+
          (copper?repeat(8,i=>box(128+7*i,y-3,17,3,21,5,'#d78c40','#ffcd94')):
          box(133,y,19,43,16,6,ink,W)+box(82,y-4,13,17,24,12,'url(#oc-chrome)',W));
      });
  }
  function nose(copper){
    const n=copper?1:2;
    return box(0,0,0,300,160,16,'url(#oc-steel)','#aacde6')+repeat(n,i=>{
      const x=copper?54:12+i*147,w=copper?192:130;
      return box(x,0,23,w,124,28,'url(#oc-steel)',W)+
        box(x+8,0,19,w-16,2,20,'#093050','#6d99b6','#041222')+
        (copper?repeat(8,j=>box(x+23+19*j,0,17,10,8,9,A,A,'#e3aa65')):line([[x+38,0,9],[x+w-38,0,9]],i?L:G,7,'class="oc-lamp"'))+
        line([[x+10,20,24],[x+w-10,20,24]],C,3);
    });
  }
  function plugs(copper){
    return repeat(2,j=>{
      const x=j*184;
      return box(x,12,0,116,134,22,'url(#oc-steel)',W)+
        repeat(12,i=>box(x+6+i*9,0,1,6,46,3,'#df9858','#ffbc77'))+
        box(x+8,51,4,100,88,4,'url(#oc-board)',G)+
        repeat(8,i=>flow([[x+16+12*i,45,5],[x+16+12*i,69,5],[x+33+7*i,94,5],[x+33+7*i,132,5]],copper?A:G,3,2.6,i*.14))+
        (copper?box(x+25,94,10,64,32,6,'#164665',W):chip(x+40,74,36,L));
    });
  }
  function cable(copper,outer){
    const col=copper?A:G;
    let s='';
    for(let i=3;i>=0;i--){
      const y=20+i*39;
      const pts=[[5,y,0],[85,y,0],[120,y-12,0],[203,y-12,0],[247,y,0],[294,y,0]];
      s+=line(pts,'#8ebddb',outer?17:12)+line(pts,'#123658',outer?15:10);
      if(outer)s+=line(pts,'#365c77',3);
      else if(copper)s+=repeat(2,k=>flow(pts.map(([x,y])=>[x,y+(k?-5:5),0]),k?A:W,3,2.3,i*.45));
      else s+=flow(i%2?pts.reverse():pts,i%2?L:col,5,2.5,i*.42);
    }
    return s+repeat(2,j=>box(j*262,1,12,38,156,24,'url(#oc-chrome)',W)+
      repeat(6,k=>line([[j*262+4+k*6,5,13],[j*262+4+k*6,151,13]],'#132f49',2)));
  }
  const miniature=copper=>()=>`<svg class="oc-section" viewBox="0 0 288 95" fill="none" stroke="${W}" aria-hidden="true">
    <path d="M8 20H52V75H8ZM236 20H280V75H236ZM15 28H42V65H15ZM246 28H273V65H246Z"/>
    ${repeat(4,i=>`<path d="M53 ${32+i*11}H235" stroke="${copper?A:i%2?L:G}" stroke-width="4"/>
    <path class="oc-stream" d="M${i%2?'235':'53'} ${32+i*11}H${i%2?'53':'235'}" stroke-width="2"/>`)}
    ${repeat(2,i=>`<path d="M${18+i*231} 36v20m7 -20v20m7 -20v20" stroke="${C}" stroke-width="3"/>`)}
    </svg>`;
  const module=copper=>({
    name:copper?'Copper SFP':'Transceiver',title:copper?'Inside a copper module':'Inside a transceiver',
    trace:'Trace the signal',order:[1,2,3,0],caption:copper?'An electrical link from the host port to twisted pair.':'Electrical lanes meet an optical path. The port layout shown is an example.',
    labels:['Housing','Host board',copper?'Magnetics':'Light engine',copper?'Copper jack':'Optical port'],
    titles:['Metal housing','Host interface',copper?'Transformer coupling':'Optical conversion',copper?'Twisted pair socket':'Optical coupling'],
    text:['The shell aligns the module in the port cage. It also conducts heat to the cage or a heat sink. The signal stays on the circuit board.',
      'Contacts at the edge of the board connect to the switch. Paired traces carry high-speed electrical signals between the host and the module.',
      copper?'The Ethernet interface drives electrical symbols onto copper pairs. Transformer windings couple the signal while isolating the two sides.':'The transmitter modulates light with data. A receiver converts incoming light back to an electrical signal. Some modules use separate paths for each direction.',
      copper?'Spring contacts in the socket connect to the cable plug. The pairs stay twisted along the cable to reduce interference.':'The connector aligns the fiber with the optical engine. Duplex, parallel and single-fiber modules use different strand arrangements. Check the part reference before pairing ends.'],
    color:[C,G,copper?A:L,C],draw:i=>[housing,circuit,engine,nose][i](copper),section:miniature(copper)
  });
  const assembly=copper=>({
    name:copper?'Twinax':'Optical cable',title:copper?'Inside a twinax cable':'Inside an active optical cable',
    trace:'Trace the link',order:[0,1,2,3],caption:copper?'A short electrical link between two equipment ports.':'Light travels between two permanently attached converter ends.',
    labels:['End plugs',copper?'Copper pairs':'Fibers',copper?'Shielding':'Protection','Shells'],
    titles:[copper?'Edge contacts':'Built-in optics',copper?'Differential pairs':'Fiber strands',copper?'Screen and jacket':'Protective jacket','Plug housings'],
    text:[copper?'The plug fits a switch or adapter cage. Electrical contacts transfer the host signal directly into cable pairs.':'Each end contains electronics and optics. The switch sees an electrical interface while light travels inside the cable.',
      copper?'Each lane uses two conductors. The receiver reads the difference between them, helping reject noise that reaches both conductors together.':'Light carries data through the glass cores. The paths shown represent both directions. Actual lane counts vary by assembly.',
      copper?'A conductive shield limits interference between nearby pairs. The outer jacket keeps the shield and conductors together.':'A jacket and strength members protect the fibers. A tight bend can increase loss, so the cable needs space at the rear of the rack.',
      'The metal housings align the connectors and retain the cable in each port. Both ends are part of one assembly. A breakout may have several plugs at one end.'],
    color:[C,copper?A:G,L,C],draw:i=>[()=>plugs(copper),()=>cable(copper,false),()=>cable(copper,true),housing][i](),section:miniature(copper)
  });
  return {optic:module(false),ethernet:module(true),dac:assembly(true),aoc:assembly(false)};
};
