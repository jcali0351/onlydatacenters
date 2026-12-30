// An axonometric atlas of functional assemblies. Dimensions are illustration units.
const blue='#5bd7ff', aqua='#53ebca', lilac='#b9adff', gold='#ffbd79', steel='#89a7be';
const maps={
  gpu:['Trace the workload',[
    ['host','Host','Host interface','The host stages a batch of work in memory. PCIe links carry commands and data between the host and the accelerator board.'],
    ['fabric','Fabric','Accelerator links','High-speed links let processors exchange intermediate results. Moving data can limit throughput even when compute cores have room to spare.'],
    ['chips','Compute','Accelerator packages','Each package pairs parallel compute with nearby high-bandwidth memory. Short paths help feed the cores as they work on the batch.'],
    ['plates','Cooling','Cold plates','In this liquid-cooled example, a thermal interface transfers heat to a metal plate. Coolant carries that heat back to a manifold.']
  ]],
  server:['Trace a request',[
    ['net','Network','Network adapters','An adapter receives a packet, checks its frame and places the payload in host memory.'],
    ['dimm','Memory','Memory channels','Memory modules hold the request and working data. Multiple channels let a processor read and write in parallel.'],
    ['host','CPU sockets','Processor sockets','CPU cores run the application. The memory closest to each socket usually gives those cores the shortest path to data.'],
    ['bays','Drive bays','Local storage','When a request needs persistent data, the storage controller sends it to a drive. The result returns to memory before the server replies.']
  ]],
  switch:['Trace a packet',[
    ['optical','Optics','Optical transceivers','Incoming light reaches a photodetector. The receiver turns that optical signal into electrical data for the switch.'],
    ['lanes','Lanes','Electrical lanes','Matched groups of traces carry fast signals between the ports and the switch chip. Careful routing reduces interference and timing differences.'],
    ['asic','Switch chip','Forwarding silicon','The chip examines packet headers, looks up the destination and selects an output queue. A busy port can make packets wait or drop.'],
    ['fiber','Fiber pairs','Outbound fiber','The outgoing port converts its electrical signal back to light. A duplex link uses separate paths for sending and receiving.']
  ]],
  storage:['Trace a write',[
    ['net','Host links','Host interfaces','A storage request arrives over a host link. The interface delivers its address and payload to the storage controller.'],
    ['controller','Controller','Storage controllers','The controller maps a logical address to physical storage. In a redundant array, it may also create a mirror copy or calculate parity.'],
    ['backplane','Backplane','Drive backplane','Signals and power reach the drives through a shared connector board. The drive sled aligns each device with its socket.'],
    ['bays','Drive trays','Drive media','A drive stores the data on its media. Write acknowledgement depends on the cache policy and protection against power loss.']
  ]],
  cdu:['Follow coolant',[
    ['return','Return','Warm return header','Coolant warmed at the cold plates returns to the distribution unit. Multiple branches merge into a common return.'],
    ['filter','Filter','Filter and sensors','The filter traps particles before they can obstruct narrow passages. A rising pressure difference across the filter can indicate restriction.'],
    ['hx','Exchanger','Plate heat exchanger','Heat passes through thin metal plates to the facility loop. The two fluid circuits stay separate in this liquid-to-liquid design.'],
    ['pump','Supply','Pumps and supply','Pumps provide the pressure needed to move cooled fluid through the loop. A standby pump can maintain circulation if the duty pump stops.']
  ]],
  ups:['Trace backup power',[
    ['cells','Battery','Battery strings','During a utility interruption, stored energy supplies direct current. Available runtime depends on the load and battery condition.'],
    ['dcbus','DC link','DC bus and capacitors','The battery supports a common DC link. Capacitors buffer short changes in demand as the inverter draws power.'],
    ['inverter','Inverter','Inverter bridge','Switching devices convert DC into a controlled alternating waveform. A filter smooths the output before it reaches the load.'],
    ['outlets','AC output','Protected output','The inverter supplies the connected load until utility power returns or the batteries reach their discharge limit. This view follows a double-conversion UPS.']
  ]],
  pdu:['Trace distribution',[
    ['feed','Input','Incoming supply','A rack distribution unit receives power from an upstream supply. Its input rating limits the combined load of its branches.'],
    ['breaker','Protection','Branch protection','Each protected branch feeds a group of outlets. An overloaded branch can trip even when the total rack load looks acceptable.'],
    ['meter','Metering','Current sensing','Sensors measure current in the distribution paths. A metered unit can combine these readings with voltage measurements to report power.'],
    ['outlets','Outlets','Outlet banks','Outlet groups deliver power to equipment. Two power cords provide independent paths only when their upstream supplies are independent too.']
  ]],
  patch:['Trace a fiber',[
    ['trunk','Trunk','Incoming trunk','A protected trunk brings several optical fibers into the enclosure. Strain relief takes the pull of the outer cable off the individual fibers.'],
    ['tray','Routing','Slack management','Routing guides hold excess length in broad curves. A tight bend can increase optical loss even when a fiber looks intact.'],
    ['adapters','Couplers','Adapter bank','Adapters align the connector ends so that light can pass between fibers. This passive connection does not amplify or switch the signal.'],
    ['fiber','Jumpers','Patch cords','Short jumpers connect the panel to active ports. Labels and polarity records help match each transmitter to its intended receiver.']
  ]],
  blank:['Follow airflow',[
    ['inlet','Cold aisle','Air at the rack face','Supply air reaches the front of the rack. The cooling system works best when that air reaches equipment inlets without mixing with exhaust.'],
    ['panel','Blanking','Blanking panel','A solid insert closes an unused mounting position. It limits warm exhaust returning to the front through the empty space.'],
    ['fan','Air intake','Adjacent server intake','Fans in neighboring equipment pull cool air into the chassis. The blanking panel itself is passive and contains no fans.'],
    ['fins','Exhaust','Neighboring heat sinks','Air absorbs heat as it passes through fins and exits at the back. The panel helps keep intake and exhaust paths separate.']
  ]]
};

const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const corners=(x,y,w,d,z)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
const pt=([x,y,z=0])=>[+(x-.94*y).toFixed(2),+(.145*x+.42*y-z).toFixed(2)];
const polygon=(points,fill,line)=>'<polygon points="'+points.map(pt).join(' ')+'" fill="'+fill+'" stroke="'+line+'"/>';
function box(x,y,w,d,z,h,c='#15334d',edge=steel){
  const [a,b,f,l]=corners(x,y,w,d,z+h), [,,f0,l0]=corners(x,y,w,d,z);
  return polygon([b,f,f0,[x+w,y,z]],'#0c213a',edge)+polygon([l,f,f0,l0],'#081828',edge)+polygon([a,b,f,l],c,edge);
}
function wire(points,color,width=1,active=false){
  const d='M'+points.map(pt).join('L');
  return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none"/>'+
    (active?'<path class="xr-pulse" d="'+d+'" stroke="white" stroke-width="'+Math.max(1.5,width*.46)+'" fill="none"/>':'');
}
function loop(x,y,z,rx,ry,c,w=1,active=false){
  return '<ellipse transform="matrix(1 .145 -.94 .42 '+pt([x,y,z]).join(' ')+')" rx="'+rx+'" ry="'+ry+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+(active?'class="xr-pulse"':'')+'/>';
}
function pin(x,y,z,c,r=2){
  return '<circle cx="'+pt([x,y,z])[0]+'" cy="'+pt([x,y,z])[1]+'" r="'+r+'" fill="'+c+'" stroke="#081829"/>';
}
function chip(x,y,w,d,c){
  return box(x,y,w,d,1,5,'#103d4c',aqua)+box(x+3,y+3,w-6,d-6,6,3,'#163154',c)+
    rep(4,i=>rep(3,j=>polygon(corners(x+6+i*(w-11)/4,y+6+j*(d-11)/3,(w-16)/4,(d-16)/3,9.2),'#22517a',c)))+
    rep(14,i=>wire([[x+4+i*(w-7)/14,y+d,3],[x+4+i*(w-7)/14,y+d,6]],gold,1.45));
}
function contacts(x,y,w,n,c,z=1){
  return box(x,y,w,13,z,7,'#142d4a',steel)+rep(n,i=>box(x+3+i*(w-4)/n,y+11,(w-4)/n-2,4,z+.8,4.7,'#060f1a',c));
}
function rail(x,y,n,c,z=1,h=12){
  return rep(n,i=>box(x+i*9,y,5,94,z,h,'#214465',c)+wire([[x+i*9,y,z+h],[x+i*9,y+94,z+h]],c,1.15));
}
function cylinder(x,y,z,r,h,c){
  return '<g transform="translate('+pt([x,y,z]).join(' ')+')"><path d="M-'+r+' 0v-'+h+'h'+2*r+'v'+h+'a'+r+' '+r*.46+' 0 0 1 -'+2*r+' 0Z" fill="#12334b" stroke="'+c+'"/><ellipse cy="-'+h+'" rx="'+r+'" ry="'+r*.46+'" fill="#275477" stroke="'+c+'"/></g>'+loop(x,y,z+h,r*.55,r*.55,c);
}
function board(x,y,w,d){
  return box(x,y,w,d,0,2,'#0a414c','#4c9caa')+rep(5,i=>wire([[x+4,y+9+6*i,2],[x+24,y+9+6*i,2],[x+36,y+21+6*i,2],[x+w-8,y+21+6*i,2]],'#288093',.9));
}
function assembly(id){
  const pipe=(y,c)=>wire([[8,y,10],[336,y,10]],'#081622',12)+wire([[8,y,10],[336,y,10]],c,9,true);
  switch(id){
    case 'host':return board(10,8,323,123)+rep(2,i=>{
      const x=21+161*i;
      return rail(x,18,4,lilac)+chip(x+38,32,67,60,blue)+rail(x+113,18,4,lilac)+contacts(x+35,116,72,6,blue);
    });
    case 'chips':return board(11,7,322,125)+rep(4,i=>rep(2,j=>chip(22+i*79,16+j*61,61,47,aqua)));
    case 'fabric':case 'lanes':return rep(4,i=>{
      const x=14+i*82,c=i%2?lilac:blue;
      return rep(5,j=>{
        const tail=67+i*53+j*8,head=x+8+j*8,bend=29+(i<2?j:4-j)*4;
        return wire([[tail,17,4],[tail,bend,4],[head,bend+38,4],[head,116,4]],c,2.1,j%2===0);
      })+contacts(x,110,48,5,gold)+(id==='fabric'?chip(x+1,58,49,35,c):'');
    })+contacts(58,4,210,20,aqua);
    case 'plates':return pipe(16,blue)+pipe(129,gold)+rep(4,i=>{
      const x=29+i*80;
      return rep(2,j=>box(x,35+41*j,48,33,0,8,'#375267',gold))+
        wire([[x+9,16,11],[x+9,49,11],[x+39,49,11],[x+39,92,11],[x+9,92,11],[x+9,129,11]],aqua,5,true);
    });
    case 'net':return rep(3,i=>{
      const x=12+109*i;
      return board(x,12,101,102)+chip(x+25,33,50,48,blue)+contacts(x,106,101,4,aqua)+rep(4,j=>wire([[x+19+j*20,108,6],[x+39+j*7,77,6]],aqua,2,true));
    });
    case 'dimm':return rep(4,i=>rail(16+82*i,21,8,i%2?aqua:blue));
    case 'backplane':return board(12,9,320,119)+rep(8,i=>{
      const x=20+39*i;
      return wire([[173,16,3],[x+14,78,3],[x+14,113,3]],aqua,2,true)+contacts(x,101,31,5,gold);
    })+contacts(123,3,94,8,blue);
    case 'bays':return rep(8,i=>{
      const x=13+i*40;
      return box(x,12,35,121,1,17,'#203b57',steel)+box(x+3,18,29,96,18,2,'#103552',blue)+
        rep(7,j=>wire([[x+6,31+j*10,20],[x+26,31+j*10,20]],steel,1.6))+
        wire([[x+5,134,7],[x+24,134,7]],blue,2.4)+pin(x+29,134,8,aqua,2);
    });
    case 'controller':return rep(2,i=>board(14+i*163,11,153,109)+chip(31+i*163,24,55,60,lilac)+rail(98+i*163,20,6,blue)+contacts(34+i*163,113,109,8,gold));
    case 'optical':return rep(4,i=>{
      const x=12+i*81;
      return box(x,14,72,118,1,16,'#1a344f',steel)+rail(x+4,18,7,blue,17,7)+rep(2,j=>{
        const x0=x+4+j*33;
        return box(x0,130,30,6,3,11,'#233d55',j?lilac:aqua)+
          wire([[x0+4,137,9],[x0+26,137,9]],'#030b13',6)+
          wire([[x0+5,137,8],[x0+24,137,8]],j?lilac:aqua,1.3)+
          pin(x0+4,126,17,aqua,1.7);
      });
    });
    case 'asic':return board(9,10,325,119)+rep(12,i=>wire([[21,27+7*i,3],[315,27+7*i,3]],lilac,1,i%4===0))+
      rep(2,i=>rep(4,j=>box(55+i*199,14+27*j,30,20,3,9,'#222e59',lilac)))+chip(117,23,110,86,blue)+contacts(83,113,176,16,gold);
    case 'fiber':return rep(4,i=>rep(2,j=>{
      const x=14+i*80+j*23,c=j?lilac:aqua;
      return wire([[x+21,25,6],[x+21,49,6],[x+9,78,6],[x+9,110,6]],'#051222',9)+wire([[x+21,25,6],[x+21,49,6],[x+9,78,6],[x+9,110,6]],c,6,true)+
        box(x+12,8,18,22,2,9,'#232f60',lilac)+box(x,105,18,27,2,9,'#123c5c',c)+wire([[x+9,113,12],[x+9,127,12]],steel,3);
    }));
    case 'return':return pipe(48,gold)+pipe(95,aqua)+rep(8,i=>{
      const x=20+42*i;
      return wire([[x,17,10],[x,48,10]],gold,5,true)+cylinder(x,17,1,8,16,gold)+
        wire([[x,126,10],[x,95,10]],aqua,5,true)+cylinder(x,126,1,8,16,aqua);
    });
    case 'pump':return pipe(119,blue)+rep(2,i=>{
      const x=80+i*165;
      return wire([[x,54,10],[x,119,10]],i?steel:blue,9,!i)+cylinder(x,59,1,38,18,blue)+cylinder(x,59,19,25,18,i?steel:aqua)+rep(8,j=>loop(x,59,21+j*2,19,19,'#66bfcd'));
    });
    case 'filter':return pipe(75,blue)+rep(3,i=>cylinder(68+i*105,75,1,28,28,i===1?gold:blue)+rep(4,j=>loop(68+i*105,75,6+j*5,21,21,steel)));
    case 'hx':return rep(23,i=>box(50+i*11,19,7,100,1,23,'#193852',i%2?gold:aqua))+
      rep(2,i=>wire([[16,30+i*75,12],[330,30+i*75,12]],i?blue:gold,8,true));
    case 'cells':return rep(6,i=>rep(2,j=>{
      const x=15+i*53,y=19+j*56;
      return box(x,y,47,46,1,22,'#163145',aqua)+pin(x+8,y+19,24,gold,4)+pin(x+38,y+19,24,blue,4)+
        (i<5?wire([[x+38,y+19,24],[x+61,y+19,24]],gold,3,true):'');
    }));
    case 'dcbus':return rep(2,i=>box(16,24+75*i,310,18,0,7,'#ac7041',gold)+wire([[26,33+75*i,8],[316,33+75*i,8]],gold,3,true))+
      rep(8,i=>cylinder(30+40*i,69,1,13,28,blue));
    case 'inverter':return board(10,10,322,119)+rep(6,i=>box(17+52*i,24,43,49,2,12,'#17405d',blue)+rail(18+52*i,14,4,steel)+cylinder(36+52*i,112,2,12,16,gold));
    case 'outlets':return rep(2,j=>rep(8,i=>{
      const x=18+i*39,y=23+j*57;
      return box(x,y,32,39,1,11,'#0d253d',j?lilac:blue)+rep(3,k=>wire([[x+7+k*9,y+12+k%2*6,13],[x+7+k*9,y+22+k%2*6,13]],steel,3));
    }));
    case 'feed':return rep(3,i=>wire([[11,67,6],[85,67,6],[132,23+i*47,6],[318,23+i*47,6]],[gold,blue,aqua][i],9,true)+box(270,13+i*47,47,22,1,12,'#253850',steel))+box(12,46,59,42,1,18,'#17425c',blue);
    case 'breaker':return rep(8,i=>box(17+i*39,26,31,88,1,15,'#314561',steel)+box(21+i*39,54,23,35,16,8,'#153148',blue)+wire([[24+i*39,63,25],[40+i*39,63,25]],gold,3));
    case 'meter':return board(10,14,320,116)+rep(5,i=>wire([[29+i*44,20,4],[29+i*44,124,4]],gold,5,true)+loop(29+i*44,72,10,14,26,aqua,6))+chip(237,32,65,62,blue);
    case 'trunk':return rep(8,i=>wire([[158+i*4,12,6],[158+i*4,49,6],[20+i*42,94,6],[20+i*42,121,6]],i%2?lilac:blue,3,true)+
      box(12+i*42,113,16,18,1,10,'#102a43',i%2?lilac:blue))+
      box(144,9,54,36,0,13,'#233a50',steel)+rep(5,i=>wire([[149,16+i*6,13],[193,16+i*6,13]],blue,1.4));
    case 'tray':return rep(2,i=>cylinder(93+i*154,71,1,28,11,steel))+rep(6,i=>loop(171,73,6,116+i*5,36+i*4,i%2?lilac:blue,2.3))+loop(171,73,6,126,46,'white',2,true);
    case 'adapters':return rep(2,i=>rep(12,j=>{
      const x=17+26*j,y=22+62*i,c=i?aqua:lilac;
      return box(x,y,21,44,1,12,'#17364f',c)+box(x+3,y+36,14,12,3,7,'#031220',steel)+
        wire([[x+4,y+13,13],[x+17,y+13,13]],c,2);
    }));
    case 'panel':return box(11,35,318,66,0,6,'#203852',blue)+
      rep(2,i=>box(15+i*300,42,10,52,6,2,'#193045',steel)+rep(2,j=>pin(20+i*300,51+j*34,9,steel,2.5)))+
      rep(3,i=>wire([[38,42+i*26,6],[301,42+i*26,6]],'#395875',1.2));
    case 'inlet':return rep(7,i=>wire([[30+i*46,126,4],[30+i*46,28,4]],blue,4,true)+polygon([[21+i*46,34,4],[30+i*46,10,4],[39+i*46,34,4]],blue,blue));
    case 'fan':return rep(4,i=>cylinder(48+i*82,71,0,30,10,blue)+rep(7,j=>wire([[48+i*82,71,11],[48+i*82+19*Math.cos(j*.898),71+19*Math.sin(j*.898),11]],aqua,5))+pin(48+i*82,71,12,steel,4));
    case 'fins':return rep(4,i=>rail(16+81*i,19,8,gold));
  }
}

// Four linked glyphs summarize the functional path. The highlighted node
// corresponds to the assembly selected in the larger exploded figure.
const glyphs={
  chip:'M-14-14H14V14H-14ZM-8-8H8V8H-8ZM-8-19V-14M0-19V-14M8-19V-14M-8 14V19M0 14V19M8 14V19M-19-8H-14M-19 0H-14M-19 8H-14M14-8H19M14 0H19M14 8H19',
  memory:'M-16-14H16V11H-16ZM-10 11v5M-5 11v5M0 11v5M5 11v5M10 11v5M-10-8v12M-3-8v12M4-8v12M11-8v12',
  lines:'M-19-13H-12L0-2H19M-19-5H-13L-1 6H19M-19 3H-13L-1 14H19M-1-14H6L13-9H19',
  plate:'M-18-13H18V13H-18ZM-20-7H10V0H-10V7H20',
  network:'M-18-11H18V11H-18ZM-12-5H-3V5H-12ZM3-5H12V5H3Z',
  drive:'M-16-14H16V14H-16ZM-16 3H16M-10 9H-6M1 9H10M-10-8H10',
  optics:'M-19 0H-11M-11-13V13L8 0ZM9-13V13M9 0H19M0-10L6-17M1-17H6V-12',
  fiber:'M-18-13V13M-18-8H12V-13L18-8 12-3V-8M18 8H-12V3L-18 8-12 13V8',
  battery:'M-17-11H13V11H-17ZM13-5H18V5H13M-11-4V4M-15 0H-7M2 0H9',
  dc:'M-20-5H20M-20 5H-13M-8 5H-2M3 5H9M14 5H20',
  ac:'M-20 0C-16-21-5-21 0 0S16 21 20 0',
  outlets:'M-16-16H16V16H-16ZM-7-8V1M7-8V1M-3 9V6A3 3 0 0 1 3 6V9Z',
  breaker:'M-19 0H-9L11-14M10 0H19M-9 7V13H11V7',
  meter:'M-16 9A17 17 0 1 1 16 9ZM0 9L10-8M-10-3L-13-5M-2-7L-2-11',
  header:'M-19-12H19V-3H-19ZM-14-3V13M-5-3V13M5-3V13M14-3V13',
  filter:'M-19-14H19L6 2V13L-5 17V2ZM-13-7H13M-8-1H8',
  heat:'M-20-10H9V-16L18-10 9-4V-10M20 10H-9V16L-18 10-9 4V10M-10 0H10',
  pump:'M-16 0A16 16 0 1 0 16 0A16 16 0 1 0-16 0ZM-9-11V11L12 0Z',
  tray:'M-6-11H6A11 11 0 0 1 6 11H-6A11 11 0 0 1-6-11ZM-6-6H6A6 6 0 0 1 6 6H-6A6 6 0 0 1-6-6Z',
  panel:'M-19-9H19V9H-19ZM-14 0H-12M12 0H14',
  air:'M-17-9H10Q19-9 13-16M-19 0H19M-17 9H10Q19 9 13 16',
  fin:'M-18 15H18M-14 15V-12M-7 15V-12M0 15V-12M7 15V-12M14 15V-12'
};
const paths={
  gpu:['chip','lines','memory','plate'], server:['network','memory','chip','drive'],
  switch:['optics','lines','chip','fiber'], storage:['network','chip','lines','drive'],
  cdu:['header','filter','heat','pump'], ups:['battery','dc','ac','outlets'],
  pdu:['ac','breaker','meter','outlets'], patch:['fiber','tray','network','fiber'],
  blank:['air','panel','pump','fin']
};
function mini(type,active){
  return '<svg class="xr-circuit" viewBox="0 0 320 69" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    rep(3,i=>{
      const x=55+i*86;
      const d='M'+x+' 35h11l4-6 7 12 4-6h12';
      return '<path stroke="#41647f" d="'+d+'"/><path class="xr-run" stroke="'+aqua+'" d="'+d+'"/>';
    })+paths[type].map((glyph,i)=>'<g transform="translate('+(31+i*86)+' 35)" stroke="'+(active===i?aqua:steel)+'"><rect width="50" height="50" x="-25" y="-25" rx="8" fill="'+(active===i?'#103d48':'#0d2132')+'" stroke-width=".9"/><path transform="scale(.81)" d="'+glyphs[glyph]+'"/></g>').join('')+'</svg>';
}

const titles={
  gpu:'How accelerators share work', server:'Inside a host server',
  switch:'Inside an optical link', storage:'From request to flash',
  cdu:'Inside the coolant loop', ups:'When utility power drops',
  pdu:'From feed to outlet', patch:'Inside a fiber patch',
  blank:'Why rack gaps matter'
};

const num=i=>('0'+(i+1)).slice(-2);
const deck=(id,i)=>'<g class="xr-level" data-part="'+i+'" style="--tone:'+[lilac,blue,aqua,gold][i]+'">'+
    box(0,0,340,140,-10,10,'var(--face)','var(--edge)')+
    [[7,7],[333,7],[7,133],[333,133]].map(([x,y])=>loop(x,y,1,2.7,2.7,steel)).join('')+
    rep(12,j=>wire([[261+j*5,140,-5],[263+j*5,140,-5]],steel,1.25))+
    assembly(id)+'</g>';
const btn=(label,glyph,cls='')=>'<button type="button" class="xr-'+cls+'" aria-label="'+label+'">'+
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph+'"/></svg></button>';
const replay='M4 4v6h6M4 10a8 8 0 1 1 1 7';
const previous='M19 12H5m6-6-6 6 6 6',next='M5 12H19m-6-6 6 6-6 6';
const play='M6 4v16l13-8Z',pause='M8 5v14m8-14v14';

export function inspect(root,item,{motion=true}={}){
  const type=item.type;
  if(!Object.hasOwn(maps,type))throw new RangeError('Unknown assembly');
  const [trace,layers]=maps[type];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=0, timer=null, resume=false, paused=!motion||reduced.matches;
  root.innerHTML=`<div class="xr"><div class="xr-layout">
    <div class="xr-stage">
      <div class="xr-viewport">
        <div class="xr-figure">
          <svg class="xr-art" viewBox="0 0 750 586" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width=".76" aria-hidden="true">
            <path stroke="#65b3d2" opacity=".38" stroke-dasharray="3 7" d="M44 73V553 M175 22V478 M383 99V575 M515 38V509"/>
            <g class="xr-decks">${[3,2,1,0].map(i=>deck(layers[i][0],i)).join('')}</g>
            ${rep(4,i=>'<g class="xr-marker" data-part="'+i+'"><path/><circle r="3.4"/><text x="564" y="'+(85+i*135)+'">'+num(i)+'</text></g>')}
            <path stroke="#4c7692" opacity=".75" d="M18 25H32 M25 18V32M18 561H32M25 554V568M718 25H732M725 18V32M718 561H732M725 554V568"/>
          </svg>
          <div class="xr-list" role="group" aria-label="Select a functional layer">
            ${layers.map(([,label],i)=>'<button type="button" class="xr-tag" data-part="'+i+'" style="top:'+((80+135*i)/586*100)+'%"><span>'+num(i)+'</span> '+label+'</button>').join('')}
          </div>
        </div>
      </div>
      <div class="xr-controls"><label>Separation<input type="range" min="0" max="100" step="1" value="100" aria-label="Layer separation"></label>
        <output aria-live="off">100%</output>${btn('Reset diagram',replay,'reset')}
      </div>
    </div>
    <div class="xr-info">
      <div class="xr-head"><span>Functional view</span><button class="xr-motion" type="button"></button></div>
      <h3 class="xr-name"></h3>
      <div class="xr-caption">Select a layer to examine its role. Diagram not to scale.</div>
      <div class="xr-map"></div>
      <div class="xr-description" aria-live="polite" aria-atomic="true">
        <div class="xr-index"></div><h4></h4><p></p>
      </div>
      <div class="xr-buttons">${btn('Previous layer',previous,'prev')}<button type="button" class="xr-tour"></button>${btn('Next layer',next,'next')}</div>
    </div>
  </div></div>`;
  const host=root.firstElementChild;
  host.classList.toggle('xr-still',paused);
  const $=sel=>host.querySelector(sel), all=sel=>Array.from(host.querySelectorAll(sel));
  const slider=$('input'), levels=all('.xr-level'), markers=all('.xr-marker'), tags=all('.xr-tag');
  const icon=(d,text)=>'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>'+text;
  $('.xr-name').textContent=titles[type];
  if(Number.isInteger(item.u)&&item.u>0){
    const span=item.h>1?'–'+(item.u+item.h-1):'';
    $('.xr-head span').textContent='Schematic / U'+item.u+span;
  }
  let intro=0;
  function separate(amount=Number(slider.value)){
    const gap=41+94*amount/100;
    for(let i=0;i<4;i++){
      const y=44+(135-gap)*1.5+gap*i;
      levels[3-i].setAttribute('transform','translate(175 '+y+')');
      const marker=markers[i],origin=y+.145*340, label=80+i*135;
      marker.querySelector('path').setAttribute('d','M515 '+origin+'H533L555 '+label+'H578');
      marker.querySelector('circle').setAttribute('cx',515);
      marker.querySelector('circle').setAttribute('cy',origin);
    }
    $('output').textContent=amount+'%';
    if(amount===Number(slider.value))slider.setAttribute('aria-valuetext',amount+' percent separated');
  }
  function finishIntro(){
    if(!intro)return;
    cancelAnimationFrame(intro);
    intro=0;
    separate();
  }
  function controls(){
    host.classList.toggle('xr-still',paused);
    $('.xr-motion').innerHTML=paused?icon(play,'Motion off'):icon(pause,'Motion on');
    $('.xr-motion').setAttribute('aria-pressed',String(!paused));
    $('.xr-motion').setAttribute('aria-label',paused?'Motion off. Enable animation':'Motion on. Pause animation');
    $('.xr-tour').innerHTML=timer?icon(pause,'Pause tour'):paused?icon(next,'Step through'):icon(play,resume?'Resume tour':trace);
  }
  function show(n){
    active=(n+4)%4;
    const [,,title,description]=layers[active];
    $('.xr-index').textContent='Layer '+num(active)+' / 04';
    $('.xr-description h4').textContent=title;
    $('.xr-description p').textContent=description;
    $('.xr-map').innerHTML=mini(type,active);
    tags.forEach((tag,i)=>{
      tag.setAttribute('aria-pressed',String(i===active));
      levels[3-i].classList.toggle('xr-on',i===active);
      markers[i].classList.toggle('xr-on',i===active);
    });
    controls();
  }
  function stop(){
    finishIntro();
    if(timer!==null)clearInterval(timer);
    timer=null;controls();
  }
  function choose(index){resume=false;stop();show(index)}
  $('.xr-figure').onclick=e=>{
    const hit=e.target.closest('[data-part]');
    if(hit)choose(+hit.dataset.part);
  };
  $('.xr-list').onkeydown=e=>{
    const index=Number(e.target.dataset.part);
    if(!Number.isInteger(index))return;
    const keys={ArrowUp:index-1,ArrowLeft:index-1,ArrowDown:index+1,ArrowRight:index+1,Home:0,End:3};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    choose(keys[e.key]);tags[active].focus();
  };
  $('.xr-motion').onclick=()=>{paused=!paused;stop()};
  $('.xr-prev').onclick=()=>choose(active-1);
  $('.xr-next').onclick=()=>choose(active+1);
  $('.xr-tour').onclick=()=>{
    if(paused)return choose(active+1);
    if(timer){resume=true;return stop()}
    if(!resume)show(0);
    resume=false;
    timer=setInterval(()=>{
      if(!host.isConnected||document.hidden)return stop();
      show(active+1);
      if(active===3)stop();
    },7500);
    controls();
  };
  slider.oninput=()=>{finishIntro();separate()};
  $('.xr-reset').onclick=()=>{slider.value='100';separate();choose(0)};
  const reduce=e=>{if(e.matches){paused=true;stop()}};
  const hide=()=>{if(document.hidden)stop()};
  reduced.addEventListener('change',reduce);
  document.addEventListener('visibilitychange',hide);
  show(active);
  if(paused)separate();
  else{
    const start=performance.now();
    const spread=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/580));
      separate(Math.round(100-74*(1-t)**3));
      intro=t<1?requestAnimationFrame(spread):0;
    };
    spread(start);
  }
  return ()=>{
    cancelAnimationFrame(intro);
    clearInterval(timer);
    reduced.removeEventListener('change',reduce);
    document.removeEventListener('visibilitychange',hide);
    host.remove();
  };
}
