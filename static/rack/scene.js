import * as T from '/studio/vendor/three.module.min.js';
import {chassis, indicator, U, plinth} from './chassis.js';

const V=(...p)=>new T.Vector3(...p);
const views={angle:[.445,.224],front:[0,0],rear:[Math.PI,0],side:[Math.PI/2,0]};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
function freeTree(object){
  const unique=new Set();
  object.traverse(m=>{
    if(m.geometry)unique.add(m.geometry);
    if(m.material){unique.add(m.material);if(m.material.map)unique.add(m.material.map)}
    if(m.isInstancedMesh)unique.add(m);
  });
  unique.forEach(r=>r.dispose());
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
  const camera=new T.OrthographicCamera(-1,1,1,-1,10,24000);
  const world=new T.Scene(),mark=indicator(),ghost=indicator();
  world.add(studio(),mark.group,ghost.group);mark.mark(null);ghost.mark(null);
  const priorTouch=canvas.style.touchAction;
  canvas.style.touchAction='none';
  const state={units:42,items:[],selected:null,mode:'real',view:'angle',motion:true,preview:null,heat:{}};
  const goal={yaw:views.angle[0],pitch:views.angle[1],zoom:1,panX:0,panY:0},pose={...goal};
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),hit=V();
  const pickBox=new T.Box3(V(-240,plinth,-445),V(240,plinth+42*U,488));
  const release=[],contacts=new Map();
  const listen=(target,type,fn,options)=>{
    target.addEventListener(type,fn,options);
    release.push(()=>target.removeEventListener(type,fn,options));
  };
  let w=1,h=1,rack,modelKey='',frame=0,timer=0,previous=0,interacting=false,visible=true,disposed=false,lost=false;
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
    orient();
    rack.animate(time,state.motion);
    renderer.render(world,camera);
    if(moving)invalidate();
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
  function update(next){
    if(disposed)return;
    const oldView=state.view;
    Object.assign(state,next);
    const {items,selected,units,mode,heat,preview,view}=state;
    const key=units+':'+items.map(i=>[i.id,i.type,i.u,i.h,i.kw].join('/')).join(',');
    if(!rack||key!==modelKey){
      const nextRack=chassis(units,items);
      if(rack){world.remove(rack.root);freeTree(rack.root)}
      rack=nextRack;world.add(rack.root);modelKey=key;
      pickBox.max.y=plinth+units*U;
    }
    rack.paint(mode,heat);
    mark.mark(items.find(item=>item.id===selected));
    ghost.mark(preview,preview?.valid?0x65ffd0:0xff6447,true);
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
    // Release GPU references before Three recreates its resource registry.
    // Otherwise disposing older batches after restoration targets dead handles.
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
    freeTree(world);renderer.dispose();canvas.style.touchAction=priorTouch;
  }
  return {update,zoom,reset,slotAt,dispose};
}
