import * as T from '/studio/vendor/three.module.min.js';

// Mechanical dimensions in millimetres. Ears, trays and cables are illustrative.
export const U = 44.45, plinth = 90, front = 485, back = -435;
const vec = (...p)=>new T.Vector3(...p);
const color = v=>new T.Color(v);
const each = (n,fn)=>{for(let i=0;i<n;i++)fn(i)};
const stroke = (c,x,y,w,h,tone)=>{c.strokeStyle=tone;c.strokeRect(x,y,w,h)};
const fill = (c,x,y,w,h,tone)=>{c.fillStyle=tone;c.fillRect(x,y,w,h)};
function wash(c,x,y,w,h,shades,across=false){
  const g=c.createLinearGradient(x,y,x+(across?w:0),y+(across?0:h));
  shades.forEach((tone,i)=>g.addColorStop(i/(shades.length-1),tone));
  fill(c,x,y,w,h,g);
}
function text(c,line,x,y,size,tone='#efeff1'){
  c.font='bold '+size+'px monospace';
  c.fillStyle=tone;c.fillText(line,x,y);
}
function studs(c,x,y,r){
  c.fillStyle='#040a0e';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  fill(c,x-r/2,y-1,r,2,'#afb8bf');fill(c,x-1,y-r/2,2,r,'#afb8bf');
}
function grate(c,x,y,w,h,pitch=12){
  fill(c,x,y,w,h,'#2e343a');
  c.beginPath();
  for(let row=0;row*pitch<h-pitch*.68;row++){
    for(let col=(row%2+1)*pitch/2;col<w-pitch*.43;col+=pitch){
      const a=x+col,b=y+pitch*(row+.56);
      c.moveTo(a+pitch*.415,b);c.arc(a,b,pitch*.415,0,Math.PI*2);
    }
  }
  c.fillStyle='#060b0f';c.fill();
  wash(c,x,y,w,h,['#0008','#0000','#b5ccde13','#0002'],true);
}
function canvasMap(w,h,draw){
  const surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  draw(surface.getContext('2d'),w,h);
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function railArt(n){
  return canvasMap(64,n*84,(c,w,h)=>{
    wash(c,0,0,w,h,['#d3dae0','#747e86','#8799a7','#455361','#a5b5c3'],true);
    each(n,i=>{
      const y=i*84;
      fill(c,0,y,w,2,'#d4f4ff');fill(c,0,y+2,w,1,'#162533');
      text(c,String(n-i).padStart(2,'0'),2,y+51,22,'#132430');
      [12,42,72].forEach(s=>{
        fill(c,36,y+s-8,18,17,'#c4cbd2');fill(c,36,y+s-10,18,17,'#121c25');
      });
    });
  });
}
function topArt(){
  return canvasMap(640,1024,(c,w,h)=>{
    wash(c,0,0,w,h,['#354758','#131f2d','#38495a'],true);
    for(const x of [40,345])for(const y of [38,755]){
      grate(c,x,y,255,230);stroke(c,x-2,y-2,259,234,'#0a1119');
    }
    for(const x of [30,w-30])for(let y=15;y<h;y+=165)studs(c,x,y,6);
    for(const x of [95,475]){fill(c,x,343,70,340,'#060b13');stroke(c,x,343,70,340,'#677984')}
    text(c,'O D C    M A T R I X',181,553,23,'#9ba9b2');
    each(16,i=>fill(c,202+i*15,455,5,32,'#080e13'));
  });
}
function switchPorts(c,count,h,patch){
  const dx=864/count;
  each(count,i=>{
    const x=68+i*dx;
    fill(c,x,18,dx-3,h-36,'#a5b5bb');
    each(patch?1:2,j=>{
      const unit=(h-36)/(patch?1:2),y=18+unit*j;
      fill(c,x+3,y+4,dx-9,unit-8,'#050e15');
      fill(c,x+6,y+unit-11,dx-15,3,i%3?'#587685':'#18f3db');
    });
    text(c,String(i+1),x+4,14,12);
  });
}
function drive(c,x,y,w,h,accent){
  fill(c,x,y,w,h,'#070e14');
  grate(c,x+5,y+5,w-10,h-10,8);
  wash(c,x+6,y+h-19,w-12,12,['#687480','#1e2328','#324252']);
  fill(c,x+w-24,y+h-19,18,12,accent);
  fill(c,x+9,y+8,11,4,'#84fcd5');
}
function panelArt(type,units,rear){
  const height=Math.min(880,Math.round(98*units));
  return canvasMap(1024,height,(c,w,h)=>{
    wash(c,0,0,w,h,['#7a8b99','#253341','#141c23','#44515d']);
    fill(c,0,0,w,4,'#aab9c2');fill(c,0,h-6,w,6,'#05090f');
    for(const x of [21,1003])for(const y of [22,h-22])studs(c,x,y,8);
    if(type==='blank'){
      wash(c,48,10,928,h-20,['#101a25','#242c36','#101720']);return;
    }
    if(rear){
      const r=Math.max(1,Math.round(units/2));
      each(r,i=>{
        const row=(h-12)/r,y=6+i*row;
        grate(c,53,y+5,910,row-10);
        for(const x of [56,797]){
          fill(c,x,y+6,163,row-12,'#3d4a58');
          fill(c,x+8,y+row/2-26,67,52,'#080c11');
          stroke(c,x+7,y+row/2-27,69,54,'#94a6b6');
          grate(c,x+85,y+11,71,row-22);
          fill(c,x+4,y+11,8,8,'#67ffbf');
        }
        if(row>110)each(5,k=>{
          const cx=312+97*k,cy=y+row/2;
          c.beginPath();c.arc(cx,cy,44,0,Math.PI*2);c.fillStyle='#070d11';c.fill();
          c.save();c.translate(cx,cy);
          each(9,()=>{c.rotate(Math.PI*2/9);fill(c,4,-3,36,6,'#384450')});
          c.restore();
          c.beginPath();c.arc(cx,cy,15,0,Math.PI*2);c.fillStyle='#172734';c.fill();
        });
      });return;
    }
    if(['switch','patch'].includes(type))switchPorts(c,24,h,type==='patch');
    else if(type==='gpu'){
      // Eight individual sleds, alternating latch and ID strips, hot-swap bays.
      const cap=Math.round(h*.16);
      grate(c,54,9,916,cap-14,11);
      fill(c,54,cap,916,6,'#799097');
      // Recessed compute identity plate.
      wash(c,70,cap*.25,236,cap*.54,['#233244','#151e27']);
      fill(c,80,cap*.31,8,cap*.41,'#7be5bf');
      text(c,'ACCELERATOR',99,cap*.62,25,'#d5e4ee');
      fill(c,748,cap*.46,164,5,'#07222e');
      each(8,i=>fill(c,748+i*21,cap*.46,12,5,i<6?'#7be8e5':'#336574'));
      each(8,i=>{
        const x=54+115*i,b=cap+9,bh=h*.64;
        fill(c,x,b,111,bh,'#04070a');
        wash(c,x+3,b+4,105,bh-8,['#616f7d','#3e4a57','#293239'],true);
        grate(c,x+9,b+60,93,bh-129,10);
        fill(c,x+8,b+10,94,41,'#080d11');
        fill(c,x+15,b+17,80,9,'#82919f');
        fill(c,x+15,b+27,80,8,'#26303d');
        text(c,'G'+String(i+1).padStart(2,'0'),x+12,b+bh-29,19);
        fill(c,x+61,b+bh-44,39,16,'#52dec2');
        fill(c,x+1,b+95,3,bh-207,'#8495a1');
        stroke(c,x+12,b+62,86,bh-135,'#0c151b');
        each(3,j=>fill(c,x+12+j*14,b+76,8,5,j?'#76ffcb':'#30acfa'));
      });
      const y=h*.825;
      each(6,i=>drive(c,54+153*i,y,149,h-y-12,'#7b98aa'));
    }else if(type==='storage'||type==='server'){
      const cols=type==='storage'?6:5,rows=Math.min(6,units);
      each(cols,i=>each(rows,j=>drive(c,55+915/cols*i,9+(h-18)/rows*j,915/cols-4,(h-18)/rows-4,type==='server'?'#55b5ed':'#ed9949')));
    }else{
      grate(c,55,12,914,h-24);
      const lcd=type==='cdu'?'FLOW':type==='pdu'?'PWR':'UPS';
      const y=h/2-48;
      fill(c,96,y-9,290,114,'#34404a');fill(c,110,y,261,96,'#080c13');
      fill(c,126,y+16,146,64,'#004065');text(c,lcd,141,y+61,32,'#66e5ff');
      each(3,i=>fill(c,296,y+15+i*25,52,13,i?'#455162':'#71c9d3'));
      if(type==='pdu')each(8,i=>{fill(c,426+i*64,y,53,96,'#bfc5ca');fill(c,430+i*64,y+20,45,48,'#182631')});
    }
    // Mounting rails and subtle lateral reflection.
    wash(c,0,0,w,h,['#020c1644','#dcf7ff16','#ffffff00','#02090f33'],true);
  });
}
function shadowArt(){
  return canvasMap(512,512,(c,w,h)=>{
    c.shadowBlur=49;c.shadowColor='#000';
    each(4,()=>fill(c,84,84,344,344,'#020913'));
  });
}
function glowArt(){
  return canvasMap(64,64,(c)=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(.14,'#ffffff9f');g.addColorStop(.44,'#ffffff28');g.addColorStop(1,'#ffffff00');
    fill(c,0,0,64,64,g);
  });
}

// Static metalwork is instanced by finish. Tubes are merged into a single draw.
function builder(root){
  const metal=[],rubber=[],bright=[],paths=[],faces=new Map(),lights=[];
  const connect=(mat,geo)=>{const m=new T.Mesh(geo,mat);root.add(m);return m};
  const box=(x,y,z,w,h,d,tint,batch=metal)=>batch.push([x,y,z,w,h,d,tint]);
  const tube=(points,radius,tint,n=16)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
    const geo=new T.TubeGeometry(curve,n,radius,7,false);
    paths.push({geo,c:color(tint)});
  };
  const lamp=(x,y,z,tint,size=27)=>{
    box(x,y,z,8,4,2,tint,bright);
    lights.push([x,y,z,tint,size]);
  };
  function finish(){
    const draw=(dataset,m)=>{
      if(!dataset.length){m.dispose();return}
      const inst=new T.InstancedMesh(new T.BoxGeometry(1,1,1),m,dataset.length);
      dataset.forEach(([x,y,z,w,h,d,c],k)=>{
        inst.setMatrixAt(k,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
        inst.setColorAt(k,color(c));
      });
      root.add(inst);
    };
    draw(metal,new T.MeshStandardMaterial({metalness:.5,roughness:.38}));
    draw(rubber,new T.MeshStandardMaterial({metalness:.08,roughness:.72}));
    draw(bright,new T.MeshBasicMaterial());
    if(paths.length){
      const merged=new T.BufferGeometry(),p=[],n=[],colors=[],idx=[];
      for(const {geo,c} of paths){
        const offset=p.length/3;
        p.push(...geo.attributes.position.array);n.push(...geo.attributes.normal.array);
        for(let i=0;i<geo.attributes.position.count;i++) colors.push(c.r,c.g,c.b);
        for(const i of geo.index.array)idx.push(i+offset);
        geo.dispose();
      }
      merged.setAttribute('position',new T.Float32BufferAttribute(p,3));
      merged.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      merged.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      merged.setIndex(idx);
      connect(new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.38}),merged);
    }
    for(const entry of faces.values())entry.build();
    if(lights.length){
      const lampMat=new T.MeshBasicMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,map:glowArt(),side:T.DoubleSide,opacity:.8});
      const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1),lampMat,lights.length);
      lights.forEach(([x,y,z,c,size],k)=>{
        glow.setMatrixAt(k,new T.Matrix4().makeScale(size,size,1).setPosition(x,y,z+Math.sign(z)*2));
        glow.setColorAt(k,color(c));
      });
      root.add(glow);
      return lampMat;
    }
    return null;
  }
  // One face texture per equipment type/height. Instancing retains per-device tint.
  function face(key,mapFn,x,y,z,w,h,rotation=0,id=null){
    if(!faces.has(key)){
      const list=[];
      const entry={list,ids:[],inst:null,build(){
        const m=new T.MeshBasicMaterial({map:mapFn()});
        const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,list.length);
        list.forEach((matrix,k)=>{
          inst.setMatrixAt(k,matrix);inst.setColorAt(k,color(0xffffff));
        });
        root.add(inst);entry.inst=inst;
      }};
      faces.set(key,entry);
    }
    const transform=new T.Matrix4().makeRotationY(rotation);
    transform.scale(vec(w,h,1));transform.setPosition(x,y,z);
    faces.get(key).list.push(transform);faces.get(key).ids.push(id);
  }
  return {metal,rubber,bright,box,face,lamp,tube,finish,connect,faces};
}
function steelwork(b,units,H){
  const {box,rubber,bright,face,connect,tube}=b;
  const end=plinth+units*U,mid=(end+plinth)/2;
  const graphite=0x283344,edge=0x8a9bab,steel=0x455669;
  // Leveling feet, ventilated base and cable roof.
  for(const x of [-249,249])for(const z of [-410,410]){
    box(x,10,z,69,20,56,0x0c151f,rubber);
    box(x,30,z,44,35,44,edge);
  }
  box(0,61,0,593,54,1032,graphite);
  box(0,42,0,594,4,1033,0x748395);
  each(46,i=>box(-225+i*10,65,517,6,25,3,0x091017,rubber));
  box(0,H-26,0,596,52,1034,graphite);
  box(0,H-3,0,598,6,1036,0x73869a);
  const lid=connect(new T.MeshBasicMaterial({map:topArt()}),new T.PlaneGeometry(583,1018));
  lid.rotation.x=-Math.PI/2;lid.position.y=H+.4;
  // Original nameplate and status bar printed on the top cap.
  face('cap',()=>canvasMap(1180,98,(c,w,h)=>{
    wash(c,0,0,w,h,['#384656','#162231','#0a121a']);
    text(c,'ODC  MATRIX',64,66,45);
    text(c,units+'U   /   RACK',734,64,31,'#abc6d5');
    each(12,i=>fill(c,439+i*18,41,7,24,'#677789'));
    for(const x of [17,w-17])studs(c,x,46,9);
  }),0,H-27,517.6,567,45);
  box(-255,H-26,519,5,26,2,0x5ceaff,bright);
  box(245,H-26,519,35,5,2,0x50d6ff,bright);
  // Dark perforated liner and mounting rails at the far end of empty slots.
  face('inside',()=>canvasMap(480,1920,(c,w,h)=>{
    grate(c,0,0,w,h);
    wash(c,0,0,w,h,['#02070af0','#0307119f','#020710e9'],true);
  }),0,mid,back+2,488,end-plinth);
  for(const sign of [-1,1]){
    // Opaque far side, with the near service panel removed for inspection.
    face('liner',()=>canvasMap(512,1024,(c,w,h)=>{
      wash(c,0,0,w,h,['#060e16','#152739','#081320'],true);
      each(10,i=>{fill(c,10,15+i*101,w-20,6,'#0b161f');fill(c,10,21+i*101,w-20,1,'#283645')});
      for(const x of [35,430])grate(c,x,0,48,h,10);
      fill(c,0,0,w,h,'#0308186f');
    }),sign*290,mid,0,966,units*U,-sign*Math.PI/2);
    // Recessed outer posts with satin-bevel highlights.
    for(const side of [-1,1]){
      const x=sign*283,z=side*493;
      box(x,mid,z,29,units*U,46,graphite);
      box(x+sign*13,mid,z+side*21,4,units*U,4,edge);
      box(x-sign*12,mid,z+side*20,4,units*U,7,0x667789);
      box(x,mid,z+side*23,5,units*U,2,0x0b1117,rubber);
      box(sign*250,mid,side>0?479:-449,33,units*U,32,steel);
      face('rails',()=>railArt(units),sign*250,mid,side>0?496:-466,33,units*U,side>0?0:Math.PI);
    }
    // Uprights at mounting depth and edge-mounted vertical cable combs.
    box(sign*265,mid,-301,25,units*U,42,0x415064);
    box(sign*243,mid,-274,25,units*U,35,0x1b2638);
    box(sign*258,mid,236,23,units*U,52,0x425467);
    box(sign*271,mid,253,6,units*U,6,edge);
    box(sign*252,mid,-390,21,units*U,49,0x0c1623);
    face('duct',()=>canvasMap(86,units*34,(c,w,h)=>{
      wash(c,0,0,w,h,['#5e7083','#192532','#384859'],true);
      each(units,i=>fill(c,17,i*34+7,w-34,18,'#0a1219'));
    }),sign*279,mid,-301,42,units*U,sign*Math.PI/2);
    for(const y of [plinth+25,mid,end-25]){
      box(sign*278,y,0,34,46,977,0x334253);
      box(sign*294,y+20,0,3,5,979,0x708191);
      box(sign*295,y-20,0,3,4,979,0x1b2b3b);
      for(const z of [-448,444])box(sign*297,y,z,5,16,15,edge);
    }
    for(const z of [-403,410])for(let y=plinth+2*U;y<end-30;y+=5*U){
      box(sign*271,y,z,39,12,100,0x0e1a25);
      box(sign*286,y,z,15,22,23,0x5a6b7c);
      if(z===410){
        box(sign*287,y,381,9,17,118,0x111b29);
        box(sign*292,y,380,3,11,46,0x6a7380);
      }
    }
    // Two monitored vertical power strips behind the frame.
    box(sign*247,mid,-481,36,units*U,26,0x202b39);
    const cord=sign===1?0x2475af:0xd56525;
    box(sign*261,mid,-499,6,units*U-6,15,cord);
    each(units,i=>{
      const y=plinth+(i+.5)*U;
      box(sign*240,y,-497,24,26,9,0x080f17,rubber);
      if(i%4===0)box(sign*241,y+16,-501,16,3,5,0x61dbca,bright);
    });
    // Straps and a vertical bundle of fiber jumpers along the side.
    each(5,i=>tube([[sign*264,end-18,350+i*12],[sign*279,end-97,351+i*12],[sign*270,mid,371+i*12],[sign*277,plinth+130,350+i*12],[sign*220,plinth+31,282+i*12]],4.4,[0x2590de,0x2a6fb9,0x49c2cb,0x14477b,0x2175c6][i],18));
  }
  // Contact penumbra and reflected pool of light on the presentation floor.
  const mat=new T.MeshBasicMaterial({map:shadowArt(),transparent:true,depthWrite:false,opacity:.92});
  const foot=connect(mat,new T.PlaneGeometry(948,1550));
  foot.rotation.x=-Math.PI/2;foot.position.set(0,1,0);
  const halo=connect(new T.MeshBasicMaterial({map:glowArt(),transparent:true,depthWrite:false,color:0x137eac,opacity:.52,blending:T.AdditiveBlending}),new T.PlaneGeometry(2200,2700));
  halo.rotation.x=-Math.PI/2;halo.position.y=.5;
  halo.renderOrder=-2;foot.renderOrder=-1;
}

function wallArt(type,units){
  const height=Math.min(512,units*50);
  return canvasMap(980,height,(c,w,h)=>{
    wash(c,0,0,w,h,['#465464','#566677','#263849','#38495b','#758597'],true);
    wash(c,0,0,w,h,['#02070ed1','#02091612','#d1e1f011','#080f18a4']);
    if(h>90){
      grate(c,54,14,156,h-44,10);
      grate(c,767,14,156,h-44,10);
      fill(c,403,h*.45-17,174,34,'#a9b6be');
      each(22,i=>fill(c,412+i*4,h*.45-10,i%3+1,21,'#22262b'));
      text(c,type.toUpperCase(),516,h*.45+7,15,'#1a2027');
      each(6,i=>fill(c,229,22+i*9,68,3,'#253342'));
      if(h>160){
        for(const y of [16,h-56]){
          wash(c,35,y,908,15,['#232d38','#8e9fa9','#55616c','#273343']);
          for(const x of [55,402,899])studs(c,x,y+7,5);
        }
        for(const x of [268,652]){
          each(8,i=>{
            const y=48+i*12;
            fill(c,x,y,51,6,'#232d36');
            fill(c,x,y+6,51,2,'#6a7884');
          });
        }
        each(11,i=>fill(c,393+i*18,h-95,7,5,'#0e171f'));
      }
    }
    for(const x of [23,192,329,766,955])studs(c,x,h-10,4);
    fill(c,0,h-4,w,4,'#101d2b');
  });
}
function device(b,item){
  const {box,tube,lamp,face,rubber}=b;
  const {u,h,id,type}=item;
  const base=plinth+(u-1)*U,y=base+h*U/2,height=h*U-3;
  const isBlank=type==='blank',isNet=type==='switch'||type==='patch';
  const depth=isBlank?18:isNet?555:front-back;
  const tail=front-depth;
  const accent={gpu:0x65e1c9,storage:0xfdae58,server:0x6fbcff,switch:0x6deeff,patch:0x82d8f1,pdu:0xeba354,cdu:0x5ccfed,ups:0x86b5d6}[type]||0xa0b2c4;
  box(0,y,front-depth/2,449,height,depth,0x1e2c3b);
  box(0,y,front-5,466,height,10,0x415065);
  face(type+'/'+h,()=>panelArt(type,h,false),0,y,front+1,466,height,0,id);
  if(isBlank)return;
  face('rear/'+h,()=>panelArt(type,h,true),0,y,tail-1,448,height,Math.PI,id);
  for(const sign of [-1,1]){
    face('wall/'+type+h,()=>wallArt(type,h),sign*225,y,front-depth*.5,depth-8,height,sign*Math.PI/2,id);
    // Nested telescoping slide rails.
    if(!isNet){
      const sy=base+14;
      box(sign*230,sy,12,8,21,855,0x58616e);
      box(sign*236,sy+3,13,6,11,801,0xadb9c1);
      box(sign*240,sy-2,13,2,6,722,0x334456);
      for(const z of [-264,256])box(sign*241,sy,z,5,19,16,0x2c3c47);
    }
    // Physical handles, latch blocks and indicator windows.
    let handle=Math.min(106,height-16);
    box(sign*213,y,front+11,11,handle,12,0xb5c3d0);
    box(sign*216,y,front+17,5,handle-6,4,0x607283);
    for(const offset of [-1,1])box(sign*214,y+offset*(handle/2-1),front+7,14,7,16,0x202937,rubber);
    if(h>=3){
      box(sign*189,base+height-17,front+4,36,8,4,accent);
      box(sign*213,base+27,front+4,9,19,4,0x182332,rubber);
    }
    box(sign*206,base+5,front+3,35,4,7,0x8497a8);
    if(type!=='patch'){
      // A/B feeds bend from rear connector to nearest vertical PDU outlets.
      const r=Math.max(1,Math.round(h/2)),right=sign===1;
      const x=right?178:-178,delta=right?0:4;
      each(r,i=>{
        const v=base+(i+.5)*U*h/r;
        const endY=base+(Math.floor((i+.5)*h/r)+.5)*U;
        box(x,v,tail-16,29,21,28,0x0d151e,rubber);
        box(sign*240,endY,-511,23,17,20,0x273c51);
        tube([[x,v,tail-28],[x,v-2,tail-69],[sign*192,v-12,-562-delta],[sign*225,v-15,-577-delta],[sign*244,endY-4,-555],[sign*240,endY,-518]],5.1,right?0x258dda:0xea772c);
        lamp(x-sign*19,v+12,tail-3,0x66ffd6,21);
      });
    }
  }
  if(type==='gpu'){
    // Hot-swap sled rails and alternating status lamps.
    each(8,i=>{
      const x=(i-3.5)*52.1;
      box(x-23.8,y,front+2,2,height*.64,4,0x9aa6b1);
      box(x,y+height*.245,front+7,31,10,12,0x0c1217,rubber);
      box(x,y+height*.245+4,front+13,26,3,2,0x9fadb2);
      lamp(x-12,y-height*.258,front+4,i%3===1?0x85fcd7:0x2eaafa);
    });
  }else if(isNet){
    each(8,i=>lamp((i-3.5)*59,base+8,front+4,i%3===1?0x47ffbe:0x4bceff,21));
  }else{
    lamp(-167,y-11,front+6,0x47c5ff,24);lamp(-179,y-11,front+6,0x8bffad,24);
  }
  if(type==='cdu'){
    for(const sign of [-1,1]){
      const x=103+sign*34;
      const barrel=(z,r,l,tint)=>{
        const material=new T.MeshStandardMaterial({color:tint,metalness:.56,roughness:.38});
        const mesh=b.connect(material,new T.CylinderGeometry(r,r,l,12));
        mesh.rotation.x=Math.PI/2;mesh.position.set(x,y,z);
      };
      barrel(front+7,24,17,0x98a5af);barrel(front+20,17,13,sign<0?0x209fec:0xc65949);
      barrel(front+27,13,3,0x1e3448);
    }
  }
}
function dressing(b,items,end){
  const {box,tube,rubber}=b;
  const center=i=>plinth+(i.u-1+i.h/2)*U;
  const network=items.filter(i=>['switch','patch'].includes(i.type)).sort((a,b)=>b.u-a.u);
  network.forEach((device,index)=>{
    const y=center(device);
    // Clip leads into the nearest side comb, then run down the cable manager.
    for(const sign of [-1,1])each(5,i=>{
      const x=sign*(187-i*16.36),v=y+(device.type==='switch'?device.h*6:0);
      const tint=[0x1280ff,0x078cfa,0x4dd6fa,0x23b8b6,0x57c6f7][(i+index)%5];
      box(x,v,front+9,13,10,18,0x92a8af);
      box(x,v,front+22,9,8,15,tint,rubber);
      const side=sign*(276+i*5),high=front+54+i*9;
      tube([[x,v,front+29],[x,v-3,high],[sign*225,v-7-i,high+26],[side,v-12-i,high+4],[side,v-12-i,front+43],[side,v-3-i,front-42],[sign*276,v-11,403]],3.4,tint,20);
    });
    // Short patch loops between the center jacks.
    const next=network[index+1];
    if(index%2||!next||Math.abs(center(next)-y)>6*U)return;
    each(6,i=>{
      const x=(i-2.5)*16.36,v=center(next),tint=i%2?0x1da2df:0x23ceb3;
      for(const cy of [y,v])box(x,cy,front+14,11,10,29,0x58bbcf);
      tube([[x,y,front+24],[x,y,front+58],[x,(y+v)/2,front+91],[x,v,front+58],[x,v,front+24]],3.4,tint);
    });
  });
  const control=items.find(i=>i.type==='cdu');
  const liquid=items.filter(i=>i.type==='gpu');
  if(!control||!liquid.length)return;
  for(const sign of [-1,1])for(const run of [-1,1]){
    const x=sign*273,z=-132+run*32;
    const tint=run<0?0x258add:0xc75439;
    const mainY=center(control)+run*16;
    tube([[x,plinth+38,z],[x,end-45,z]],14,tint,3);
    for(const item of [control,...liquid]){
      const yy=item===control?mainY:center(item)+run*18;
      box(x,yy,z,34,30,30,0x98acb9);
      box(x+sign*11,yy,z,23,18,15,tint,rubber);
      // Bulkhead, retaining nut and colored ferrule. Tube ends inside both sockets.
      const endpoint=z+run*98,mate=yy-52;
      box(sign*231,mate,endpoint,13,58,62,0x17202d);
      box(sign*242,mate,endpoint,17,45,46,0x7491a7);
      box(sign*255,mate,endpoint,13,35,35,0x182331);
      box(sign*268,mate,endpoint,16,31,31,0xa7b5bf);
      box(sign*280,mate,endpoint,9,22,22,tint);
      tube([[x+sign*15,yy,z],[sign*319,yy-5,z+22*run],[sign*338,yy-24,z+72*run],[sign*315,yy-49,z+96*run],[sign*280,mate,endpoint]],8.5,tint);
      for(const shift of [-25,25])box(x,yy+shift,z,32,8,32,0x81909d);
      if(item.type==='gpu'){
        box(x,yy+58,z,31,29,30,0x202b37);
        box(x+sign*17,yy+58,z,4,16,6,tint);
      }
    }
    for(const y of [plinth+55,end-63])box(x,y,z,30,14,32,0xaebac9);
  }
}

// A/B are logical routes, projected onto the posts in front and rear views.
// There is no inference of upstream redundancy from the number of wires.
function paths(root,items,units){
  const deck=new T.Group();
  const runs=[],pulses=[];
  root.add(deck);
  const y0=plinth+8,len=units*U-16;
  for(const sign of [-1,1]){
    const tint=sign<0?0x2fe1ff:0xffbc54;
    for(const z of [front+48,back-79]){
      const x=sign*273;
      runs.push([x,y0+len/2,z,7,len,7,tint]);
      for(const item of items){
        if(!(item.kw>0))continue;
        const y=plinth+(item.u-1+item.h/2)*U;
        runs.push([sign*225,y,z,96,4,4,tint],[sign*176,y,z,13,13,13,tint]);
        pulses.push({x:sign*175,y,z});
      }
      for(let v=0;v<len;v+=234)pulses.push({x,y:y0+v,z,v});
    }
  }
  function lineSet(list,opacity,factor){
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity});
    const inst=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,list.length);
    list.forEach(([x,y,z,w,h,d,c],i)=>{
      const s=factor;
      inst.setMatrixAt(i,new T.Matrix4().makeScale(w+(w<24?s:0),h+(h<24?s:0),d+s).setPosition(x,y,z));
      inst.setColorAt(i,color(c));
    });
    inst.renderOrder=4;deck.add(inst);
  }
  lineSet(runs,.23,12);lineSet(runs,.94,0);
  const dots=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshBasicMaterial({color:0xfff8df,transparent:true,depthWrite:false}),
    pulses.length);
  dots.renderOrder=5;deck.add(dots);
  const matrix=new T.Matrix4();
  const advance=time=>{
    pulses.forEach(({x,y,z,v},i)=>{
      if(v!==undefined){
        const position=y0+(v+time*.35)%len;
        matrix.makeScale(8,30,9).setPosition(x,position,z);
      }else{
        const off=(time*.0008+y*.002)%1;
        matrix.makeScale(16,6,7).setPosition(Math.sign(x)*(264-81*off),y,z);
      }
      dots.setMatrixAt(i,matrix);
    });
    dots.instanceMatrix.needsUpdate=true;
  };
  return {deck,advance};
}
function overlay(b,items){
  const geo=new T.BoxGeometry(1,1,1);
  const m=new T.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,side:T.FrontSide});
  const inst=new T.InstancedMesh(geo,m,items.length||1);
  inst.count=items.length;
  items.forEach(({u,h},i)=>inst.setMatrixAt(i,new T.Matrix4().makeScale(471,h*U-4,front-back+6).setPosition(0,plinth+(u-1+h*.5)*U,(front+back)*.5)));
  inst.renderOrder=3;
  b.add(inst);
  return (mode,heat)=>{
    inst.visible=mode==='heat'||mode==='power';
    if(!inst.visible)return;
    const max=Math.max(...items.map(i=>i.kw),.01);
    items.forEach((item,i)=>{
      let tint=0x112333;
      if(mode==='heat'){
        const t=heat?.[item.id];
        tint=!Number.isFinite(t)?0x30404b:t>40?0xff493c:t>=32?0xffb334:t>=25?0x20f5da:0x288eff;
      }else if(item.kw>0){
        tint=color(0x1b70dd).lerp(color(0xffbd3f),Math.sqrt(item.kw/max));
      }
      inst.setColorAt(i,color(tint));
    });
    if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  };
}
export function chassis(units,items,opts={}){
  const root=new T.Group(),b=builder(root),H=plinth+units*U+52;
  const skip=opts?.skipIds;
  steelwork(b,units,H);
  items.forEach(item=>{if(!skip?.has(item.id))device(b,item)});
  dressing(b,items,H-52);
  const lights=b.finish();
  const bus=paths(root,items,units),tint=overlay(root,items);
  function paint(mode,heat){
    tint(mode,heat);
    bus.deck.visible=mode==='power';
  }
  function animate(time,motion){
    if(lights)lights.opacity=motion ? .74+.18*Math.cos(time*.0035) : .74;
    if(bus.deck.visible)bus.advance(motion?time:0);
  }
  return {root,H,paint,animate,lights};
}

export function indicator(){
  const group=new T.Group();
  const line=new T.MeshBasicMaterial({color:0x46e6ff,transparent:true,opacity:.95,depthWrite:false});
  const haze=new T.MeshBasicMaterial({color:0x17bfff,transparent:true,opacity:.08,depthWrite:false});
  const box=new T.BoxGeometry(1,1,1);
  const parts=[];
  const add=(mat,fn)=>{
    const obj=new T.Mesh(box,mat);obj.renderOrder=mat===line?6:5;group.add(obj);
    parts.push(h=>{const [x,y,z,w,t,d]=fn(h);obj.position.set(x,y,z);obj.scale.set(w,t,d)});
  };
  // Keep the face visible through the selection. Corners mark the occupied U span.
  for(const sign of [-1,1]){
    for(const z of [front+33,back-27]){
      add(line,h=>[0,sign*h/2,z,465,4,5]);
      add(line,h=>[sign*232,0,z,5,h,5]);
    }
    // Join front and rear selection edges across both side panels.
    for(const xy of [-1,1]){
      add(line,h=>[sign*254,h/2*xy,front+33,44,4,4]);
      add(line,h=>[sign*254,h/2*xy,back-27,44,4,4]);
      add(line,h=>[sign*272,h/2*xy,28,4,4,980]);
    }
    for(const z of [front+33,back-27])add(line,h=>[sign*272,0,z,4,h,4]);
  }
  add(haze,h=>[0,0,28,544,h,980]);
  function mark(item,tint=0x44e3ff,ghost=false){
    group.visible=!!item;
    if(!item)return;
    group.position.y=plinth+(item.u-1+item.h/2)*U;
    line.color.set(tint);haze.color.set(tint);haze.opacity=ghost ? .36 : .08;
    parts.forEach(fn=>fn(item.h*U-1));
  }
  return {group,mark};
}
