/* Demand-rendered, metre-scale orthographic assembly. Patterned maps are generated locally. */
async function buildHall(canvas,choose,fail){
  const T=await import('../vendor/three.module.min.js');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,10,-10,.01,220);
  const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10);
  scene.add(new T.HemisphereLight(0xc8e2ff,0x7288ac,1.58));
  for(const [x,y,z,color,strength] of [[-5,9,2,0xfff9f0,2.22],[2,3,-5,0x80baff,2.8],[7,1,6,0x79c2ff,.65]]){
    const sun=new T.DirectionalLight(color,strength);
    sun.position.set(x,y,z);scene.add(sun);
  }
  let group,marker,selected=null,home=true,yaw,pitch,zoom,config,spanX,spanZ,targets=[];
  const mats=new Map();
  function mat(key,options={},flat=false){
    if(!mats.has(key))mats.set(key,flat?new T.MeshBasicMaterial(options):new T.MeshStandardMaterial({roughness:.47,metalness:.25,...options}));
    return mats.get(key);
  }
  function texture(key,w,h,draw,literal=false,alpha=false){
    if(mats.has(key))return mats.get(key);
    const panel=document.createElement('canvas');panel.width=w;panel.height=h;
    const g=panel.getContext('2d');
    const fill=(c,...v)=>{g.fillStyle=c;g.fillRect(...v)};
    const line=(color,x0,x1)=>{const a=g.createLinearGradient(x0,0,x1,0);color.forEach((c,i)=>a.addColorStop(i/(color.length-1),c));return a};
    const label=(word,size,x,y,c)=>{g.fillStyle=c;g.font='bold '+size+'px Consolas, monospace';g.textAlign='center';g.fillText(word,x,y)};
    draw(g,fill,line,label);
    const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return mat(key,{map,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide},literal);
  }
  const grilles=[0,1,2].map(style=>texture('servers'+style,256,768,(g,f,grad,label)=>{
    f('#111b2b',0,0,256,768);let seed=234+style;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    f(grad(['#07101d','#78869a','#273040','#0b1622'],0,256),0,0,256,29);
    label(['GPU • X8','ODC MATRIX','COMPUTE'][style],13,128,20,'#e7f3ff');
    for(let y=34,n=0;y<728;y+=32,n++){
      const light=n%6===0;
      f(grad(light?['#222c3a','#4e657d','#1f303e']:['#0c1823','#1b283b','#0a1521'],0,256),9,y,238,29);
      f(light?'#859ab5':'#3a4554',12,y,232,2);f('#03070e',17,y+5,179,19);
      for(let j=0;j<12;j++)f('#1a2634',20+j*15,y+6,9,17);
      for(let j=0;j<4;j++)f('#0a1017',20,y+8+j*4,176,2);
      for(const j of [0,1,2]){
        const c=rnd()<.12?'#ffb253':rnd()<.47?'#47ffff':'#6aff9d';
        if(rnd()>.28){g.shadowBlur=7;g.shadowColor=c;f(c,200+j*12,y+9,5,7);g.shadowBlur=0}
      }
      f('#a6bac9',11,y+6,3,17);f('#6c7990',239,y+6,3,17);
    }
    f('#080f18',9,741,238,20);f('#50d6ff',36,745,30,4);
  },true));
  const rear=texture('rear',256,768,(g,f)=>{
    f('#0a111e',0,0,256,768);
    for(let j=0;j<16;j++){
      const y=14+j*46;
      f('#313f51',18,y,220,42);f('#131c27',22,y+2,212,35);
      for(let i=0;i<4;i++){g.strokeStyle='#455368';g.lineWidth=3;g.beginPath();g.arc(51+i*50,y+19,15,0,6.29);g.stroke()}
      f('#53ffb8',203,y+26,9,6);
      f(j%3?'#4de7ff':'#ffb452',28,y+9,6,6);
      if(j%2===0){
        for(let k=0;k<3;k++){
          g.strokeStyle=['#1166ce','#2a9be7','#46c3ff'][k];g.lineWidth=2.6;
          g.beginPath();g.moveTo(40+k*9,y+6);g.bezierCurveTo(43,y-4,7+k*4,y,7+k*4,y+33);g.stroke();
        }
      }
    }
    for(let j=0;j<4;j++)f(['#1783c9','#97451f'][j%2],5+(j%2)*235+(j>1?5:0),14,4,735);
  },true);
  const cap=texture('cap',192,320,(g,f,grad)=>{
    f(grad(['#3a4958','#233041','#425062'],0,192),0,0,192,320);
    for(let n=0;n<2;n++){
      f('#0b1420',28,23+n*214,136,60);
      for(let x=0;x<12;x++)f('#314154',34+x*11,25+n*214,4,56);
    }
    f('#0e1825',79,128,34,64);f('#adbaca',27,98,51,6);
    for(const x of [6,182])for(const y of [6,310])f('#a8bbc9',x,y,4,4);
  });
  const tile=texture('tile',128,128,(g,f)=>{f('#32465b',0,0,128,128);f('#53677b',1,1,126,126);f('#8999a8',2,2,124,124);f('#a9b8c5',2,2,124,1);for(const x of [6,120])for(const y of [6,120])f('#49596c',x,y,2,2)});
  const vent=texture('vent',128,128,(g,f)=>{f('#6c7d8d',0,0,128,128);f('#344356',4,4,120,120);for(let i=0;i<24;i++)f('#708296',5+i*5,4,2,120);f('#93aabd',0,60,128,6)});
  const ao=texture('shadow',256,256,(g,f)=>{
    for(let i=0;i<40;i++)f('#0108150d',i,i,256-2*i,256-2*i)
  },true,true);
  const grid=texture('grid',2048,2048,(g,f)=>{
    for(let i=0;i<80;i++){
      const x=i*25.6,col=i%5?'#4374a649':'#558dc275';f(col,x,0,1,2048);f(col,0,x,2048,1);
    }
    g.globalCompositeOperation='destination-in';const a=g.createRadialGradient(1024,1024,150,1024,1024,1010);a.addColorStop(0,'white');a.addColorStop(1,'transparent');f(a,0,0,2048,2048);
  },true,true);
  const lit=(color)=>mat(color,{color},true);
  const gun=mat('gun',{color:0x172331}),trim=mat('trim',{color:0x536273}),silver=mat('silver',{color:0x98abba,metalness:.44});
  const water=mat('water',{color:0x008cfc,emissive:0x042b71}),copper=mat('copper',{color:0xe97227,emissive:0x451705}),graph=mat('graph',{color:0x071221});
  const edge=lit(0x60d9ff),accent=lit(0xffb468);
  // Both tools are local views. Neither changes the saved design or its calculations.
  const study=document.createElement('div');
  study.className='odc-hall-study';
  study.innerHTML='<div class="seg"><button type="button">Start orbit</button>'+
    '<button type="button" aria-pressed="false">Air heat</button></div><span hidden></span>';
  canvas.closest('#stage').after(study);
  const [orbit,air]=study.querySelectorAll('button'),legend=study.querySelector('span');
  const motion=window.odcMotion||matchMedia('(prefers-reduced-motion: reduce)');
  const heatMat=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  let heat,angleSpeed=0,spin=false,visible=false,requested=false,raf=0,last=0;
  const cold=new T.Color(0x5172e8),warm=new T.Color(0xfb7942),hot=new T.Color(0xfffbb8);
  function updateHeat(s){
    const list=HallModel.layout(s);
    const loads=list.map(r=>r.kw*(100-s.capture)/100);
    // Keep the scale constant when the user adjusts liquid capture.
    const ceiling=Math.max(s.density,...list.map(r=>r.kw)),ink=new T.Color();
    for(let i=0;i<list.length;i++){
      const t=loads[i]/ceiling;
      heat.setColorAt(i,t<=.5 ? ink.lerpColors(cold,warm,2*t) : ink.lerpColors(warm,hot,2*t-1));
    }
    heat.instanceColor.needsUpdate=true;
    const index=list.findIndex(r=>r.key===selected);
    legend.textContent='0–'+ceiling+' kW · '+(index<0?'Peak '+Math.max(...loads):selected+' · '+loads[index])+' kW to air';
  }
  function cycle(now){
    const dt=last ? Math.min(50,now-last) : 0;
    last=now;
    if(spin){
      angleSpeed+=(.00014-angleSpeed)*(1-Math.exp(-dt/270));
      yaw+=dt*angleSpeed;
    }
    const target=requested ? .63 : 0;
    heatMat.opacity+=(target-heatMat.opacity)*(1-Math.exp(-dt/83));
    if(Math.abs(heatMat.opacity-target)<.002)heatMat.opacity=target;
    heat.visible=!!heatMat.opacity;
    frame();
    if(spin||heatMat.opacity!==target)raf=requestAnimationFrame(cycle);
  }
  function sync(){
    cancelAnimationFrame(raf);last=0;
    orbit.disabled=motion.matches;
    if(motion.matches||!visible||document.hidden||canvas.hidden)spin=false;
    if(!spin)angleSpeed=0;
    orbit.textContent=spin?'Pause orbit':'Start orbit';
    air.setAttribute('aria-pressed',String(requested));
    legend.hidden=!requested;
    if(!heat)return;
    const target=requested ? .63 : 0;
    if(!motion.matches&&visible&&!document.hidden&&!canvas.hidden&&(spin||heatMat.opacity!==target)){
      raf=requestAnimationFrame(cycle);
    }else{
      heatMat.opacity=target;
      heat.visible=requested;
      frame();
    }
  }
  function stop(){if(spin){spin=false;sync()}}
  orbit.onclick=()=>{home=false;spin=!spin;sync()};
  air.onclick=()=>{requested=!requested;sync()};
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas);
  const draw=()=>renderer.render(scene,camera);
  function frame(){
    if(!spanX||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1.25,2);
    if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
      renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    }
    const aspect=w/h,ax=Math.abs(Math.cos(yaw)),az=Math.abs(Math.sin(yaw));
    const fitX=(spanX*ax+spanZ*az)/aspect,fitY=(spanZ*ax+spanX*az)*Math.sin(pitch)+3.18*Math.cos(pitch);
    const size=Math.max(fitX*1.1,fitY*1.035)/zoom;
    const center=new T.Vector3(0,1.03,0);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(72).add(center);
    camera.lookAt(center);camera.left=-size/2*aspect;camera.right=-camera.left;camera.top=size/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();draw();
  }
  function reset(){
    stop();home=true;yaw=-.59;pitch=.50;zoom=1;frame();
  }
  function rebuild(s){
    if(group){scene.remove(group);group.children.forEach(o=>o.dispose?.())}
    group=new T.Group();scene.add(group);targets=[];
    const batches=new Map(),dummy=new T.Object3D();
    function part(geometry,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const key=geometry.id+'-'+m.id;
      if(!batches.has(key))batches.set(key,{geometry,m,list:[]});
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
      batches.get(key).list.push(dummy.matrix.clone());
    }
    const box=(m,...a)=>part(cube,m,...a);
    const flat=(m,x,y,z,w,d)=>part(quad,m,x,y,z,w,d,1,-Math.PI/2);
    const spacing=.75,rowWidth=s.bays*spacing;
    const zs=Array.from({length:s.rows},(_,r)=>-r*2.4-(r%2)*.24).map(v=>v+(s.rows-1)*1.2+.12);
    spanX=rowWidth+2.7;spanZ=zs[0]*2+3.5;
    flat(grid,0,-.44,0,60,60);
    flat(ao,0,-.435,0,spanX*1.34,spanZ*1.32);
    box(gun,0,-.25,0,spanX,.34,spanZ);
    box(edge,0,-.12,0,spanX+.005,.019,spanZ+.005);
    box(trim,0,-.052,0,spanX+.02,.095,spanZ+.02);
    const nx=Math.round(spanX/.6),nz=Math.round(spanZ/.6);
    for(let k=0;k<nz;k++){
      const z=(k+.5-nz/2)*spanZ/nz;
      const cold=zs.some((v,i)=>i%2===0&&Math.abs(z-(v-1.32))<.5);
      for(let i=0;i<nx;i++){
        const x=(i+.5-nx/2)*spanX/nx;
        flat(cold&&Math.abs(x)<rowWidth/2?vent:tile,x,0,z,spanX/nx,spanZ/nz);
      }
    }
    for(const dir of [-1,1]){
      box(edge,dir*(rowWidth/2+.31),.007,0,.022,.01,spanZ-.54);
      for(let i=0;i<Math.floor(spanX*1.5);i++)box(lit(0xcef1ff),i*.64-spanX/2+.45,.004,dir*(spanZ/2-.2),.29,.006,.032);
    }
    const list=HallModel.layout(s);
    heat=new T.InstancedMesh(cube,heatMat,list.length);
    heat.visible=!!heatMat.opacity;
    heat.frustumCulled=false;
    group.add(heat);
    for(const {key,row:r,bay:b,kw} of list){
      const x=(b+.5-s.bays/2)*spacing,z=zs[r],dir=r%2?1:-1;
      const pos=new T.Vector3(x,kw?1.08:.04,z);
      dummy.position.copy(pos);dummy.rotation.set(0,0,0);
      if(kw)dummy.scale.set(.748,2.17,1.14);else dummy.scale.setScalar(0);
      dummy.updateMatrix();heat.setMatrixAt(r*s.bays+b,dummy.matrix);
      targets.push({key,pos,hit:new T.Box3().setFromCenterAndSize(pos,new T.Vector3(.745,kw?2.16:.08,1.13))});
      if(!kw){flat(graph,x,.03,z,.71,1.06);flat(tile,x,.035,z,.65,.99);continue}
      flat(ao,x,.012,z,1.13,1.83);
      box(graph,x,1.07,z,.738,2.13,1.11);
      box(trim,x,2.135,z,.733,.045,1.12);
      flat(cap,x,2.16,z,.708,1.098);
      for(const j of [-1,1]){
        part(quad,j===dir?grilles[(b+r)%3]:rear,x,1.095,z+j*.559,.679,2.00,1,0,j<0?Math.PI:0);
        box(gun,x-.353,1.094,z+j*.564,.029,2.12,.037);
        box(trim,x+.35,1.094,z+j*.56,.023,2.12,.035);
        box(s.racks[key]!=null?accent:edge,x,2.105,z+j*.579,.635,.018,.012);
        box(lit(0x3e89be),x,.08,z+j*.566,.555,.007,.012);
      }
      if(b===0||b===s.bays-1){
        const side=b===0?-1:1;
        const label=texture('row'+r,256,480,(g,f,grad,txt)=>{
          f(grad(['#344457','#1f3044','#203448','#142133'],0,256),0,0,256,480);
          f('#76d7ff',8,7,240,5);f('#437695',20,23,8,90);txt('ROW',18,68,51,'#addcf8');txt(key[0],58,67,103,'#f4fbff');
          for(let h=0;h<7;h++)f('#0a1522',20,407+h*6,211,3);
          txt('ODC  MATRIX',16,128,381,'#7298b7');
        },true);
        part(quad,label,x+side*.371,1.1,z,1.099,2.054,1,0,side*Math.PI/2);
      }
    }
    for(const [r,z] of zs.entries()){
      const d=r%2?1:-1;
      // Segregated busway, fibre ladder and paired coolant pipes, supported on end frames.
      for(const side of [-1,1]){
        const x=side*(rowWidth/2+.085);
        for(const a of [-.37,.37]){box(trim,x,1.29,z+a,.042,2.56,.042);box(silver,x,.05,z+a,.126,.1,.126)}
        box(silver,x,2.54,z,.06,.048,.93);
      }
      box(gun,0,2.56,z+d*.32,rowWidth+.27,.16,.145);
      box(accent,0,2.56,z+d*.32,rowWidth+.28,.048,.153);
      for(const a of [-1,1])box(silver,0,2.52,z+a*.14,rowWidth+.28,.062,.024);
      for(let j=0;j<=s.bays*3;j++)box(trim,-rowWidth/2+j*.25,2.50,z,.024,.024,.27);
      for(let j=0;j<5;j++)box(j%2===0?water:edge,0,2.55,z+(j-2)*.046,rowWidth+.26,.026,.032);
      if(s.capture>0){
        for(let j=0;j<2;j++){
          const gz=z-d*(.27+j*.135);
          part(tube,j?copper:water,0,2.63,gz,.083,rowWidth+.32,.083,0,0,Math.PI/2);
          for(const sign of [-1,1])part(tube,silver,sign*(rowWidth/2+.052),2.63,gz,.105,.076,.105,0,0,Math.PI/2);
        }
      }
      for(let b=0;b<s.bays;b++){
        if(!list[r*s.bays+b].kw)continue;
        const x=(b+.5-s.bays/2)*spacing;
        box(graph,x,2.32,z+d*.32,.036,.34,.049);
        if(s.capture>0)for(let j=0;j<2;j++)part(tube,j?copper:water,x,2.39,z-d*(.27+j*.135),.033,.46,.033);
      }
    }
    for(const {geometry,m,list} of batches.values()){
      const obj=new T.InstancedMesh(geometry,m,list.length);
      list.forEach((matrix,i)=>obj.setMatrixAt(i,matrix));obj.frustumCulled=false;group.add(obj);
    }
    if(home)reset();else frame();
  }
  marker=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0x8afaff,depthTest:false,transparent:true,opacity:.96}));
  marker.renderOrder=9;marker.visible=false;scene.add(marker);
  function update(s,key){
    const hash=[s.rows,s.bays,s.capture>0,Object.entries(s.racks).map(([k,x])=>k+(x?'on':'off')).sort().join('/')].join('-');
    if(hash!==config){config=hash;rebuild(s)}
    selected=key;
    updateHeat(s);
    const hit=targets.find(t=>t.key===selected);
    marker.visible=!!hit;
    if(hit){marker.position.copy(hit.pos);marker.scale.set(.77,hit.pos.y*2+.03,1.165)}
    frame();
  }
  const ray=new T.Raycaster();
  function pick(e){
    const r=canvas.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},camera);
    let k=null,best=Infinity;
    for(const t of targets){
      const p=ray.ray.intersectBox(t.hit,new T.Vector3());
      if(!p)continue;
      const dist=p.distanceTo(ray.ray.origin);
      if(dist<best){k=t.key;best=dist}
    }
    return k;
  }
  let start;
  canvas.onpointerdown=e=>{if(!e.isPrimary)return;stop();canvas.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY,yaw,pitch}};
  function move(y,p){stop();home=false;yaw=y;pitch=Math.max(.12,Math.min(1.5,p));frame()}
  canvas.onpointermove=e=>{
    if(start&&e.isPrimary)move(start.yaw-(e.clientX-start.x)*.009,start.pitch+(e.clientY-start.y)*.008);
    else if(!start&&e.pointerType==='mouse'){const k=pick(e);canvas.style.cursor=k?'pointer':'grab';canvas.title=k?'Edit '+k:'Drag to orbit'}
  };
  canvas.onpointerup=e=>{if(!start||!e.isPrimary)return;const tap=Math.hypot(e.clientX-start.x,e.clientY-start.y)<5;start=null;if(tap)choose(pick(e))};
  canvas.onpointercancel=()=>{start=null};
  function scale(n){stop();home=false;zoom=Math.max(.5,Math.min(3.8,zoom*n));frame()}
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(Math.max(-.3,Math.min(.3,-e.deltaY*.0015))))};
  canvas.onkeydown=e=>{
    const map={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]};
    if(map[e.key]){e.preventDefault();const [dx,dy]=map[e.key];move(yaw+dx,pitch+dy)}
    else if(e.key==='+'||e.key==='=')scale(1.18);else if(e.key==='-')scale(1/1.18);else if(e.key==='Home')reset()
  };
  new ResizeObserver(frame).observe(canvas);
  canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(raf);spin=false;study.remove();fail()});
  return {update,frame,control:k=>k==='reset'?reset():scale(k==='in'?1.25:.8)};
}
