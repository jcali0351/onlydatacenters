import * as T from '/studio/vendor/three.module.min.js';
import {chassis, indicator, U, plinth, front, back} from './chassis.js';
import {loadEquipmentPrototype, buildFittedAssetInstance} from './dot-assets.js';

const V=(...p)=>new T.Vector3(...p);
const views={angle:[.445,.224],front:[0,0],rear:[Math.PI,0],side:[Math.PI/2,0]};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const easeOutCubic=t=>1-Math.pow(1-clamp(t,0,1),3);

function freeTree(object){
  const unique=new Set();
  object.traverse(m=>{
    if(m.geometry)unique.add(m.geometry);
    if(m.material){
      const mats=Array.isArray(m.material)?m.material:[m.material];
      for(const mat of mats){
        unique.add(mat);
        if(mat.map)unique.add(mat.map);
      }
    }
    if(m.isInstancedMesh)unique.add(m);
  });
  unique.forEach(r=>{try{r.dispose()}catch{}});
}

function createStudioEnv(renderer){
  const env=new T.Scene();
  env.background=new T.Color(0x16293f);
  for(const [x,y,z,w,h,intensity,tint] of [
    [-3,4,3,4,3,3.2,0xfff5e6],
    [4,1,1,1.4,4,2.8,0x82dcff],
    [0,2,-4,5,1.4,3.4,0x55cbff],
    [0.5,5,0,3.2,3.2,2.2,0xe8f9ff],
    [-4,0,-1,0.8,3,1.8,0x9adfff]
  ]){
    const panel=new T.Mesh(
      new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(intensity),side:T.DoubleSide})
    );
    panel.position.set(x,y,z);
    panel.lookAt(0,0,0);
    env.add(panel);
  }
  const pmrem=new T.PMREMGenerator(renderer);
  const rt=pmrem.fromScene(env,0.04);
  pmrem.dispose();
  env.children.forEach(c=>{c.geometry.dispose();c.material.dispose()});
  return rt;
}

function studio(){
  const g=new T.Group();
  const key=(tint,power,x,y,z)=>{
    const light=new T.DirectionalLight(tint,power);
    light.position.set(x,y,z);g.add(light);
  };
  // Broad daylight key, two strip-box highlights, and the cool rear rim.
  g.add(new T.HemisphereLight(0xecf6ff,0x7389a9,1.85));
  key(0xfff6ee,2.1,-8,13,7);
  key(0x98d3ff,1.6,11,4,-9);
  key(0x7da5cf,1.6,8,6,11);
  key(0x5aafff,1.8,-8,-2,-8);
  const side=new T.PointLight(0x69ceff,320000,1800,2);
  side.position.set(870,1250,410);g.add(side);
  const bounce=new T.PointLight(0x37adff,220000,1650,2);
  bounce.position.set(-740,410,715);g.add(bounce);
  return g;
}

export function mount(canvas,{onSelect,onView}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.14;
  const envTarget=createStudioEnv(renderer);
  const camera=new T.OrthographicCamera(-1,1,1,-1,10,24000);
  const world=new T.Scene(),mark=indicator(),ghost=indicator();
  world.environment=envTarget.texture;
  const previewGroup=new T.Group();
  const realAssetsGroup=new T.Group();
  const linksGroup=new T.Group();
  const siblingsGroup=new T.Group();
  world.add(studio(),siblingsGroup,realAssetsGroup,linksGroup,mark.group,ghost.group,previewGroup);
  mark.mark(null);ghost.mark(null);
  const priorTouch=canvas.style.touchAction;
  canvas.style.touchAction='none';
  const state={units:42,items:[],selected:null,mode:'real',view:'angle',motion:true,preview:null,previewList:null,heat:{},rotations:{},hallLinks:[],hallRacks:[],activeRackId:'r1'};
  const goal={yaw:views.angle[0],pitch:views.angle[1],zoom:1,panX:0,panY:0},pose={...goal};
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),hit=V();
  const pickBox=new T.Box3(V(-240,plinth,-445),V(240,plinth+42*U,488));
  const release=[],contacts=new Map();
  const listen=(target,type,fn,options)=>{
    target.addEventListener(type,fn,options);
    release.push(()=>target.removeEventListener(type,fn,options));
  };

  // Real GLB prototype cache & live mounted device instances
  const loadedTypes=new Map();
  const loadingTypes=new Set();
  const mountedAssets=new Map(); // item.id -> { group, baseZ, baseY, anim, rotTargetRad, rotCurRad, url, type }
  const pendingAnims=new Map();  // item.id -> { start, duration, fromZ }
  const previewPool=[];

  let w=1,h=1,rack,modelKey='',linksKey='',siblingsKey='',frame=0,timer=0,previous=0,interacting=false,visible=true,disposed=false,lost=false;
  let glbEpoch=0,activeLinkCount=0,activeSiblingCount=0;

  function size(){
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);
    renderer.setSize(w,h,false);
    if(w>1&&h>1)boundPan();
    invalidate();
  }
  function orient(){
    const {yaw,pitch,panX,panY,zoom}=pose;
    const aspect=w/h;
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cv=Math.cos(pitch),sv=Math.sin(pitch);
    // The projected hull determines the scale at every azimuth. Fit the cables too.
    const bboxWidth=665*Math.abs(ca)+1184*Math.abs(sa);
    const bboxHeight=rack.H*cv+(1160*Math.abs(ca)+652*Math.abs(sa))*Math.abs(sv);
    const length=Math.max(bboxWidth/aspect,bboxHeight)*1.105/zoom;
    const offsetX=panX*length/h,offsetY=panY*length/h;
    camera.top=length/2+offsetY;
    camera.bottom=-length/2+offsetY;
    camera.left=-length*aspect/2+offsetX;
    camera.right=length*aspect/2+offsetX;
    const target=V(0,rack.H/2,0);
    camera.position.copy(target).addScaledVector(V(sa*cv,sv,ca*cv),7800);
    camera.lookAt(target);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function invalidate(){
    clearTimeout(timer);
    if(!disposed&&!lost&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);
  }
  function syncPreviewList(list){
    const entries=Array.isArray(list)?list:[];
    while(previewPool.length<entries.length){
      const ind=indicator();
      previewGroup.add(ind.group);
      previewPool.push(ind);
    }
    for(let i=0;i<previewPool.length;i++){
      const slot=entries[i];
      if(slot){
        previewPool[i].mark(slot,slot.valid?0x58ffd0:0xff6447,true);
      }else{
        previewPool[i].mark(null);
      }
    }
  }
  function ensureRealTypes(items){
    for(const item of items){
      if(loadedTypes.has(item.type)||loadingTypes.has(item.type))continue;
      loadingTypes.add(item.type);
      loadEquipmentPrototype(T,item.type).then(loaded=>{
        loadingTypes.delete(item.type);
        if(disposed||!loaded)return;
        loadedTypes.set(item.type,loaded);
        glbEpoch++;
        rebuildRack();
        invalidate();
      }).catch(()=>{loadingTypes.delete(item.type)});
    }
  }
  function rebuildRealAssets(items){
    while(realAssetsGroup.children.length){
      const child=realAssetsGroup.children[0];
      realAssetsGroup.remove(child);
    }
    mountedAssets.clear();
    const skipIds=new Set();
    for(const item of items){
      const loaded=loadedTypes.get(item.type);
      if(!loaded)continue;
      const isBlank=item.type==='blank',isNet=item.type==='switch'||item.type==='patch';
      const depth=isBlank?34:isNet?548:front-back-14;
      const height=item.h*U-4;
      const width=456;
      const baseY=plinth+(item.u-1+item.h/2)*U;
      const baseZ=front-depth/2-2;
      const inst=buildFittedAssetInstance(T,loaded,{width,height,depth});
      const holder=new T.Group();
      holder.add(inst);
      const deg=Number(state.rotations?.[item.id]||0);
      const rotTargetRad=deg*Math.PI/180;
      const pullOut=Math.abs(deg)>1?340:0;
      holder.position.set(0,baseY,baseZ+pullOut);
      holder.rotation.y=rotTargetRad;
      realAssetsGroup.add(holder);
      const anim=pendingAnims.get(item.id)||null;
      mountedAssets.set(item.id,{
        group:holder,baseY,baseZ,url:loaded.url,type:item.type,
        anim,rotTargetRad,rotCurRad:rotTargetRad,pullTarget:pullOut,pullCur:pullOut
      });
      skipIds.add(item.id);
    }
    return skipIds;
  }
  function rebuildRack(){
    if(disposed)return;
    const {items,units,mode,heat}=state;
    const skipIds=rebuildRealAssets(items);
    const nextRack=chassis(units,items,{skipIds});
    if(rack){world.remove(rack.root);freeTree(rack.root)}
    rack=nextRack;world.add(rack.root);
    pickBox.max.y=plinth+units*U;
    rack.paint(mode,heat);
  }
  function clearGroup(group){
    while(group.children.length){
      const c=group.children[0];
      group.remove(c);
      freeTree(c);
    }
  }
  function rebuildLinks(){
    clearGroup(linksGroup);
    activeLinkCount=0;
    const links=Array.isArray(state.hallLinks)?state.hallLinks:[];
    if(!links.length)return;
    const rackId=state.activeRackId||'r1';
    const byId=new Map(state.items.map(i=>[i.id,i]));
    const palette={
      fiber:{color:0x00e5ff,emissive:0x007fa8,radius:6,side:-1,zOff:front-28},
      copper:{color:0xf59e0b,emissive:0x784008,radius:6.5,side:-1,zOff:front-52},
      coolant:{color:0x38bdf8,emissive:0x0c5482,radius:11,side:1,zOff:back-22},
      power:{color:0xf43f5e,emissive:0x7f1328,radius:8.5,side:1,zOff:back-50}
    };
    const topTrayY=plinth+state.units*U+72;
    let laneIdx=0;
    for(const link of links){
      const involvesA=link.a_rack===rackId;
      const involvesB=link.b_rack===rackId;
      if(!involvesA&&!involvesB)continue;
      const itemA=involvesA?byId.get(link.a_item):null;
      const itemB=involvesB?byId.get(link.b_item):null;
      if(!itemA&&!itemB)continue;
      const spec=palette[link.medium]||palette.fiber;
      const lane=(laneIdx%5)*16;
      laneIdx++;
      const chX=spec.side*(264+lane);
      const yOf=it=>plinth+(it.u-1+(it.h||1)/2)*U;
      const pts=[];
      if(itemA&&itemB){
        const ya=yOf(itemA),yb=yOf(itemB);
        const portXa=spec.side*226,portXb=spec.side*226;
        pts.push(
          V(portXa,ya,spec.zOff),
          V(chX,ya,spec.zOff+spec.side*18),
          V(chX,(ya+yb)/2,spec.zOff+spec.side*34),
          V(chX,yb,spec.zOff+spec.side*18),
          V(portXb,yb,spec.zOff)
        );
      }else{
        const anchor=itemA||itemB;
        const ya=yOf(anchor);
        pts.push(
          V(spec.side*226,ya,spec.zOff),
          V(chX,ya,spec.zOff+spec.side*22),
          V(chX,topTrayY,spec.zOff+spec.side*22),
          V(spec.side*410,topTrayY,spec.zOff)
        );
      }
      const curve=new T.CatmullRomCurve3(pts,false,'catmullrom',0.35);
      const geom=new T.TubeGeometry(curve,24,spec.radius,8,false);
      const mat=new T.MeshStandardMaterial({
        color:spec.color,
        emissive:spec.emissive,
        emissiveIntensity:0.55,
        roughness:0.35,
        metalness:0.25
      });
      const tube=new T.Mesh(geom,mat);
      linksGroup.add(tube);
      const plugGeo=new T.CylinderGeometry(spec.radius*1.45,spec.radius*1.45,18,8);
      const plugMat=new T.MeshStandardMaterial({color:0xd8f3ff,roughness:0.3,metalness:0.7});
      for(const ep of [pts[0],pts[pts.length-1]]){
        const plug=new T.Mesh(plugGeo,plugMat);
        plug.rotation.z=Math.PI/2;
        plug.position.copy(ep);
        linksGroup.add(plug);
      }
      activeLinkCount++;
    }
  }
  function rebuildSiblings(){
    clearGroup(siblingsGroup);
    activeSiblingCount=0;
    const racks=Array.isArray(state.hallRacks)?state.hallRacks:[];
    if(racks.length<=1)return;
    const active=racks.find(r=>r.id===state.activeRackId)||racks[0];
    if(!active)return;
    const bayPitch=660;
    const rowPitch=2350;
    const neighbors=racks
      .filter(r=>r.id!==active.id)
      .sort((a,b)=>Math.hypot(a.bay-active.bay,a.row-active.row)-Math.hypot(b.bay-active.bay,b.row-active.row))
      .slice(0,8);
    const frameMat=new T.MeshStandardMaterial({color:0x0b1f38,roughness:0.55,metalness:0.45,transparent:true,opacity:0.46});
    const edgeMat=new T.LineBasicMaterial({color:0x22d3ee,transparent:true,opacity:0.45});
    const slotMat=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:0.32});
    for(const sib of neighbors){
      const g=new T.Group();
      const H=plinth+sib.units*U+70;
      const bodyGeo=new T.BoxGeometry(600,H,1020);
      const mesh=new T.Mesh(bodyGeo,frameMat);
      mesh.position.set(0,H/2,0);
      const wire=new T.LineSegments(new T.EdgesGeometry(bodyGeo),edgeMat);
      wire.position.copy(mesh.position);
      g.add(mesh,wire);
      for(const it of (sib.items||[])){
        const hOv=state.hallHeights?.[`${sib.id}:${it.id}`];
        const defH=it.type==='gpu'?8:it.type==='storage'||it.type==='cdu'?4:it.type==='ups'?3:it.type==='server'||it.type==='pdu'?2:1;
        const uH=Number.isInteger(hOv)&&hOv>=1?hOv:defH;
        const ih=uH*U-4;
        const bar=new T.Mesh(new T.BoxGeometry(470,Math.max(20,ih),920),slotMat);
        bar.position.set(0,plinth+(it.u-1+uH/2)*U,12);
        g.add(bar);
      }
      g.position.set((sib.bay-active.bay)*bayPitch,0,(sib.row-active.row)*rowPitch);
      siblingsGroup.add(g);
      activeSiblingCount++;
    }
  }
  function stepAssetAnimations(now,dt){
    let active=false;
    const smooth=state.motion;
    const rf=smooth?1-Math.exp(-0.012*dt):1;
    for(const [id,entry] of mountedAssets.entries()){
      const deg=Number(state.rotations?.[id]||0);
      entry.rotTargetRad=deg*Math.PI/180;
      entry.pullTarget=Math.abs(deg)>1?340:0;
      if(Math.abs(entry.rotTargetRad-entry.rotCurRad)>0.001){
        entry.rotCurRad+=smooth?(entry.rotTargetRad-entry.rotCurRad)*rf:(entry.rotTargetRad-entry.rotCurRad);
        active=true;
      }else{
        entry.rotCurRad=entry.rotTargetRad;
      }
      if(Math.abs(entry.pullTarget-entry.pullCur)>0.5){
        entry.pullCur+=smooth?(entry.pullTarget-entry.pullCur)*rf:(entry.pullTarget-entry.pullCur);
        active=true;
      }else{
        entry.pullCur=entry.pullTarget;
      }
      let slideZ=0;
      let liftY=0;
      if(entry.anim){
        if(!smooth){
          entry.anim=null;
          pendingAnims.delete(id);
        }else{
          const elapsed=now-entry.anim.start;
          if(elapsed<0){
            slideZ=entry.anim.fromZ;
            liftY=22;
            active=true;
          }else if(elapsed<entry.anim.duration){
            const k=1-easeOutCubic(elapsed/entry.anim.duration);
            slideZ=entry.anim.fromZ*k;
            liftY=22*k;
            active=true;
          }else{
            entry.anim=null;
            pendingAnims.delete(id);
          }
        }
      }
      entry.group.position.set(0,entry.baseY+liftY,entry.baseZ+entry.pullCur+slideZ);
      entry.group.rotation.y=entry.rotCurRad;
    }
    return active;
  }
  function draw(time){
    frame=0;
    if(!rack||disposed||lost||!visible||document.hidden)return;
    const dt=previous?Math.min(time-previous,45):34;previous=time;
    const smooth=state.motion&&!interacting;
    const f=smooth?1-Math.exp(-.015*dt):1;
    let moving=false;
    for(const key of Object.keys(goal)){
      const dx=goal[key]-pose[key];
      pose[key]=Math.abs(dx)<.0006?goal[key]:pose[key]+dx*f;
      if(pose[key]!==goal[key])moving=true;
    }
    const assetsAnimating=stepAssetAnimations(time,dt);
    orient();
    rack.animate(time,state.motion);
    renderer.render(world,camera);
    if(moving||assetsAnimating)invalidate();
    // Slow status pulses only while visible. Avoid a permanent 60fps scene.
    else if(state.motion&&rack.lights&&!interacting)timer=setTimeout(invalidate,state.mode==='power'?64:240);
  }
  function steer(view){
    if(!Object.hasOwn(views,view))return;
    const [yaw,pitch]=views[view];
    const delta=yaw-pose.yaw;
    goal.yaw=pose.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));goal.pitch=pitch;
    goal.panX=goal.panY=0;goal.zoom=1;
    invalidate();
  }
  function animatePlacements(ids=[]){
    const now=performance.now();
    const list=Array.isArray(ids)?ids:[];
    list.forEach((id,index)=>{
      const anim={start:now+index*85,duration:520,fromZ:520};
      pendingAnims.set(id,anim);
      const entry=mountedAssets.get(id);
      if(entry)entry.anim=anim;
    });
    invalidate();
  }
  function focusObject(item,{view:targetView=null,zoom:targetZoom=null}={}){
    if(targetView&&Object.hasOwn(views,targetView)){
      const [yaw,pitch]=views[targetView];
      const delta=yaw-pose.yaw;
      goal.yaw=pose.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
      goal.pitch=pitch;
      state.view=targetView;
      onView?.(targetView);
    }
    if(item&&rack){
      const itemY=plinth+(item.u-1+item.h/2)*U;
      const z=clamp(targetZoom??1.55,1.0,2.8);
      goal.zoom=z;
      const aspect=w/Math.max(1,h);
      const ca=Math.cos(goal.yaw),sa=Math.sin(goal.yaw),cv=Math.cos(goal.pitch),sv=Math.sin(goal.pitch);
      const bboxWidth=665*Math.abs(ca)+1184*Math.abs(sa);
      const bboxHeight=rack.H*cv+(1160*Math.abs(ca)+652*Math.abs(sa))*Math.abs(sv);
      const length=Math.max(bboxWidth/aspect,bboxHeight)*1.105/z;
      goal.panX=0;
      goal.panY=(itemY-rack.H/2)*h/Math.max(1,length);
      boundPan();
    }else if(Number.isFinite(targetZoom)){
      goal.zoom=clamp(targetZoom,.63,4.4);
      goal.panX=goal.panY=0;
    }
    invalidate();
  }
  function rotateRack(degrees){
    const rad=Number(degrees||0)*Math.PI/180;
    goal.yaw=pose.yaw+rad;
    state.view='orbit';
    onView?.('orbit');
    invalidate();
  }
  function setRotations(map){
    state.rotations={...(map||{})};
    invalidate();
  }
  function update(next){
    if(disposed)return;
    const oldView=state.view;
    Object.assign(state,next);
    const {items,selected,units,mode,heat,preview,previewList,view,hallLinks,hallRacks,activeRackId}=state;
    ensureRealTypes(items);
    const key=units+':'+glbEpoch+':'+items.map(i=>[i.id,i.type,i.u,i.h,i.kw].join('/')).join(',');
    if(!rack||key!==modelKey){
      rebuildRack();
      modelKey=key;
    }else{
      rack.paint(mode,heat);
    }
    const nextLinksKey=activeRackId+':'+key+':'+(hallLinks||[]).map(l=>[l.link_id,l.medium,l.a_rack,l.a_item,l.b_rack,l.b_item].join('/')).join(',');
    if(nextLinksKey!==linksKey){
      rebuildLinks();
      linksKey=nextLinksKey;
    }
    const nextSibKey=activeRackId+':'+(hallRacks||[]).map(r=>[r.id,r.row,r.bay,r.units,(r.items||[]).map(it=>`${it.id}@${it.u}x${state.hallHeights?.[`${r.id}:${it.id}`]||''}`).join(';')].join('/')).join(',');
    if(nextSibKey!==siblingsKey){
      rebuildSiblings();
      siblingsKey=nextSibKey;
    }
    mark.mark(items.find(item=>item.id===selected));
    ghost.mark(preview,preview?.valid?0x65ffd0:0xff6447,true);
    syncPreviewList(previewList);
    if(oldView!==view)steer(view);
    invalidate();
  }
  function slotAt(clientX,clientY){
    if(!rack)return null;
    const rect=canvas.getBoundingClientRect();
    if(clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom||!rect.width||!rect.height)return null;
    orient();
    pointer.set((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2);
    raycaster.setFromCamera(pointer,camera);
    if(!raycaster.ray.intersectBox(pickBox,hit))return null;
    return clamp(1+Math.floor((hit.y-plinth)/U),1,state.units);
  }
  function boundPan(){
    const margin=.14+Math.max(0,goal.zoom-1)*.46;
    goal.panX=clamp(goal.panX,-margin*Math.min(w,h),margin*Math.min(w,h));
    goal.panY=clamp(goal.panY,-margin*h,margin*h);
  }
  function zoom(factor,point=null){
    const before=goal.zoom;
    goal.zoom=clamp(before*factor,.63,4.4);
    const ratio=goal.zoom/before;
    let dx=0,dy=0;
    if(point){
      const rect=canvas.getBoundingClientRect();
      dx=point.x-rect.left-rect.width/2;
      dy=rect.top+rect.height/2-point.y;
    }
    // Retain the world point under the pointer as magnification changes.
    goal.panX=ratio*goal.panX+(ratio-1)*dx;
    goal.panY=ratio*goal.panY+(ratio-1)*dy;
    if(goal.zoom<=1)goal.panX=goal.panY=0;
    boundPan();invalidate();
  }
  const distance=()=>{
    const [a,b]=contacts.values();
    return b?Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)):1;
  };
  function start(e){
    if(e.button!==0&&e.button!==1&&e.button!==2)return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,pan:e.shiftKey||e.button!==0});
    interacting=true;
    if(contacts.size>1)contacts.forEach(v=>v.moved=true);
  }
  function move(e){
    const c=contacts.get(e.pointerId);
    if(!c)return;
    if(!c.moved&&Math.hypot(e.clientX-c.startX,e.clientY-c.startY)<4)return;
    const oldDistance=distance();
    const dx=e.clientX-c.x,dy=e.clientY-c.y;
    c.x=e.clientX;c.y=e.clientY;
    if(!c.moved&&!c.pan){onView?.('orbit');state.view='orbit'}
    c.moved=true;
    if(contacts.size>1){
      const [a,b]=contacts.values();
      zoom(distance()/oldDistance,{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    }
    if(c.pan||contacts.size>1){
      const s=contacts.size>1 ? .5 : 1;
      goal.panX-=dx*s;goal.panY+=dy*s;
      boundPan();
    }else{
      goal.yaw-=dx*.009;
      goal.pitch=clamp(goal.pitch+dy*.007,-.18,1.26);
    }
    invalidate();
  }
  function end(e){
    const c=contacts.get(e.pointerId);
    if(!c)return;
    contacts.delete(e.pointerId);interacting=contacts.size>0;
    if(e.type==='pointerup'&&!c.moved&&!c.pan){
      const u=slotAt(e.clientX,e.clientY);
      if(u!==null){
        const i=state.items.find(i=>u>=i.u&&u<i.u+i.h);
        onSelect?.(i?.id??null,u);
      }
    }
    invalidate();
  }
  function reset(){
    state.view='angle';steer('angle');onView?.('angle');
  }
  function getMetrics(){
    const urls=new Set();
    let animating=false;
    for(const entry of mountedAssets.values()){
      if(entry.url)urls.add(entry.url);
      if(entry.anim)animating=true;
    }
    return {
      realGlbCount:mountedAssets.size,
      totalItems:state.items.length,
      uniqueGlbUrls:[...urls],
      loadedTypes:[...loadedTypes.keys()],
      linkCount:activeLinkCount,
      siblingRackCount:activeSiblingCount,
      animating,
      pose:{
        yawDeg:Number((pose.yaw*180/Math.PI).toFixed(1)),
        pitchDeg:Number((pose.pitch*180/Math.PI).toFixed(1)),
        zoom:Number(pose.zoom.toFixed(2)),
        panY:Number(pose.panY.toFixed(1))
      }
    };
  }
  listen(canvas,'pointerdown',start);
  listen(canvas,'pointermove',move);
  listen(canvas,'pointerup',end);
  listen(canvas,'pointercancel',end);
  listen(canvas,'lostpointercapture',end);
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(canvas,'wheel',e=>{
    if(!(e.ctrlKey||e.metaKey||canvas===document.activeElement))return;
    e.preventDefault();zoom(e.deltaY>0?1/1.12:1.12,{x:e.clientX,y:e.clientY});
  },{passive:false});
  listen(canvas,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    if(dx||dy){
      if(e.shiftKey){goal.panX+=dx*32;goal.panY+=dy*32;boundPan()}
      else{
        onView?.('orbit');state.view='orbit';
        goal.yaw+=dx*Math.PI/18;
        goal.pitch=clamp(goal.pitch+dy*.1,-.18,1.26);
      }
      invalidate();
    }else if(e.key==='+'||e.key==='=')zoom(1.17);
    else if(e.key==='-')zoom(1/1.17);
    else if(e.key==='Home')reset();
    else return;
    e.preventDefault();
  });
  listen(canvas,'webglcontextlost',e=>{
    e.preventDefault();lost=true;clearTimeout(timer);
    freeTree(world);
    if(rack)world.remove(rack.root);
    rack=null;
  });
  listen(canvas,'webglcontextrestored',()=>{lost=false;update(state);size()});
  listen(document,'visibilitychange',invalidate);
  const resizeObserver=new ResizeObserver(size);
  resizeObserver.observe(canvas);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;invalidate()});
  intersection.observe(canvas);
  size();
  function dispose(){
    if(disposed)return;
    disposed=true;resizeObserver.disconnect();intersection.disconnect();
    release.forEach(remove=>remove());clearTimeout(timer);cancelAnimationFrame(frame);
    freeTree(world);envTarget.dispose();renderer.dispose();canvas.style.touchAction=priorTouch;
  }
  return {update,zoom,reset,slotAt,dispose,animatePlacements,focusObject,rotateRack,setRotations,getMetrics};
}
