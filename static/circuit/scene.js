import * as T from '/studio/vendor/three.module.min.js';
import {equipment} from './equipment.js';
import {modes,paths} from './model.js';

const V=(...args)=>new T.Vector3(...args);
const position=i=>V(((i%4)-1.5)*10,0,(Math.floor(i/4)-1)*10);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const home={turn:.39,pitch:.57,zoom:1};
const toScreen=(v,w,h)=>[(v.x+1)*w/2,(1-v.y)*h/2];
const surface=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.74,...options});
const solid=(color,options={})=>new T.MeshBasicMaterial({color,...options});
const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geometry,material);
  m.position.set(x,y,z);parent.add(m);return m;
};
function border(parent,w,d,y,color,alpha=1) {
  const pts=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>V(x*w/2,y,z*d/2));
  const l=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({color,transparent:alpha<1,opacity:alpha}));
  parent.add(l);return l;
}
export function mount(canvas,labels,callbacks) {
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-25,25,20,-20,.1,200);
  const key=new T.DirectionalLight(0xfff1d9,2.45);
  key.position.set(-22,38,19);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:95});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00025;key.shadow.normalBias=.025;
  const rim=new T.DirectionalLight(0x9bdfff,1.45);rim.position.set(10,12,-25);
  scene.add(new T.HemisphereLight(0xe1f6ff,0x55759d,1.85),key,rim);
  const grounds=new T.Group();scene.add(grounds);
  mesh(grounds,new T.BoxGeometry(41.5,.9,31.5),surface(0x172c42),0,-.57);
  const deck=mesh(grounds,new T.BoxGeometry(41.8,.18,31.8),surface(0x344959),0,-.11);
  deck.receiveShadow=true;
  border(grounds,41.52,31.52,-.58,0x4d9fbe);
  border(grounds,41.6,31.6,.01,0x789aac);
  border(grounds,40.7,30.7,.01,0x96c2cc,.52);
  const gridLines=[];
  for(let i=-20;i<=20;i++){
    gridLines.push(i,0,-15,i,0,15);
    if(Math.abs(i)<=15) gridLines.push(-20,0,i,20,0,i);
  }
  const gridGeo=new T.BufferGeometry();
  gridGeo.setAttribute('position',new T.Float32BufferAttribute(gridLines,3));
  scene.add(new T.LineSegments(gridGeo,new T.LineBasicMaterial({color:0x8db7ce,opacity:.13,transparent:true})));
  const pads=[],cache=new Map(),spins=[];
  const baseGeo=new T.BoxGeometry(8.56,.07,8.56),baseMat=surface(0x263b50);
  for(let i=0;i<12;i++){
    const g=new T.Group();g.position.copy(position(i));grounds.add(g);
    const base=mesh(g,baseGeo,baseMat);base.receiveShadow=true;
    const ring=border(g,8.58,8.58,.08,0x7195ac,.8);
    const cross=new T.Group();g.add(cross);
    for(let j=0;j<2;j++)mesh(cross,new T.BoxGeometry(j?1.2:.09,.035,j?.09:1.2),solid(0x7396ae),0,.06);
    pads.push({g,ring,cross});
  }
  const network=new T.Group();scene.add(network);
  const flows=[];
  const marker=new T.Group();scene.add(marker);
  const halo=mesh(marker,new T.RingGeometry(4.38,4.58,48),solid(0x65e6ff,{side:T.DoubleSide,transparent:true,opacity:.28}));
  halo.rotation.x=-Math.PI/2;
  const selection=border(marker,8.85,8.85,.14,0xb7f5ff);
  const chevrons=[];
  for(const x of [-1,1])for(const z of [-1,1]){
    const points=[V(x*3.35,.21,z*4.36),V(x*4.36,.21,z*4.36),V(x*4.36,.21,z*3.35)];
    const tube=mesh(marker,new T.TubeGeometry(new T.CatmullRomCurve3(points),10,.108,6,false),solid(0x88ffff));
    chevrons.push(tube);
  }
  let mode='power',selected=0,layout=[],paused=false,inView=true,drag=null,raf=0,prev=0,elapsed=0;
  let dirty=true,width=0,height=0,target={...home},camera={...home},aim=V(),towards=V(),ease=false;
  const ray=new T.Raycaster(),floor=new T.Plane(V(0,1,0),-.05);
  const reduced=()=>window.odcMotion?.matches || paused;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    dirty=true;width=w;height=h;r.setSize(w,h,false);request();
  }
  function updateCamera(){
    const {turn,pitch,zoom}=camera;
    const x=Math.abs(Math.cos(turn)),z=Math.abs(Math.sin(turn));
    const across=42*x+32*z,depth=42*z+32*x;
    const span=Math.max(across*height/width,depth*Math.sin(pitch)+6*Math.cos(pitch))*1.008/zoom;
    cam.top=span/2;cam.bottom=-span/2;cam.right=span*width/height/2;cam.left=-cam.right;
    cam.position.set(Math.sin(turn)*80*Math.cos(pitch),80*Math.sin(pitch),Math.cos(turn)*80*Math.cos(pitch)).add(aim);
    cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    labels.forEach((el,i)=>{
      const p=position(i);p.y=layout[i]?.length?1.2:.2;
      if(layout[i]){p.z+=3.4*Math.cos(turn);p.x+=3.4*Math.sin(turn);}
      const [u,v]=toScreen(p.project(cam),width,height);
      el.style.left=u.toFixed(1)+'px';el.style.top=v.toFixed(1)+'px';
      el.hidden=u<5 || v<5 || u>width-5 || v>height-5 || (zoom>1.9 && i!==selected);
    });
  }
  function render(ms){
    raf=0;
    if(!inView||document.hidden||!width||!height)return;
    const dt=Math.min(.05,Math.max(0,(ms-prev)/1000));prev=ms;
    if(ease){
      dirty=true;
      const k=reduced()?1:1-Math.exp(-dt*8);
      let diff=0;
      for(const key of Object.keys(home)){
        camera[key]+=(target[key]-camera[key])*k;diff+=Math.abs(target[key]-camera[key]);
      }
      aim.lerp(towards,k);if(diff+aim.distanceTo(towards)<.001)ease=false;
    }
    if(!reduced()){
      elapsed+=dt;
      for(const motor of spins)motor.rotation.y+=dt*motor.userData.spin;
    }
    halo.material.opacity=reduced()?.28:.27+.13*Math.sin(elapsed*3.2);
    for(const f of flows)f.curve.getPointAt((elapsed*f.speed+f.start)%1,f.dot.position);
    if(dirty){updateCamera();dirty=false;}
    r.render(scene,cam);
    if(ease||!reduced()&&(!prev||flows.length||spins.length))request();
  }
  function request(){if(!raf&&inView&&!document.hidden)raf=requestAnimationFrame(render);}
  function refocus(){
    towards.copy(target.zoom>1.25?position(selected):V());
    towards.y=target.zoom>1.25?1.75:1;
    ease=true;request();
  }
  function view(action){
    if(action==='home') target={...home};
    if(action==='plan')target={turn:0,pitch:Math.PI/2-.001,zoom:1};
    if(action==='close')target={turn:home.turn,pitch:.57,zoom:2.55};
    if(action==='left'||action==='right')target.turn+=action==='left'?-.32:.32;
    if(action==='in'||action==='out')target.zoom=clamp(target.zoom*(action==='in'?1.25:.8),.75,3.9);
    refocus();
  }
  // The illustrative links use street corridors between pads. Split into short
  // horizontal and vertical segments so a connection never crosses a building.
  function connect(a,b,tint){
    const x=position(a),y=position(b),lane=mode==='heat'?.26:mode==='data'?-.28:0;
    const p=(xx,zz)=>V(xx,.32+lane*.45,zz);
    const points=[];
    if(x.z===y.z && Math.abs(x.x-y.x)===10){
      const sign=Math.sign(y.x-x.x);
      points.push(p(x.x+sign*3.65,x.z+lane),p(y.x-sign*3.65,y.z+lane));
    }else if(x.x===y.x && Math.abs(x.z-y.z)===10){
      const sign=Math.sign(y.z-x.z);
      points.push(p(x.x+lane,x.z+sign*3.65),p(y.x+lane,y.z-sign*3.65));
    }else{
      const sign=x.z===10?-1:1,by=y.z===-10?1:-1;
      const mid=x.x+(x.x===15?-5:5)+lane;
      points.push(p(x.x,x.z+sign*3.75),p(x.x,x.z+sign*5+lane),p(mid,x.z+sign*5+lane),
        p(mid,y.z+by*5+lane),p(y.x,y.z+by*5+lane),p(y.x,y.z+by*3.75));
    }
    const curve=new T.CurvePath();
    points.slice(1).forEach((pt,i)=>{if(pt.distanceTo(points[i])>.01)curve.add(new T.LineCurve3(points[i],pt));});
    if(!curve.curves.length)return;
    const len=curve.getLength();
    for(const [rad,alpha] of [[.24,.21],[.115,1]]){
      mesh(network,new T.TubeGeometry(curve,Math.max(16,Math.ceil(len*7)),rad,7,false),
        solid(tint,{transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}));
    }
    const n=Math.ceil(len/3.8);
    for(let j=0;j<n;j++){
      const dot=mesh(network,new T.SphereGeometry(.17,8,6),solid(0xfaffff));
      flows.push({curve,dot,start:(j+.45)/n,speed:3/len});
    }
  }
  // Lift the illustrative trace clear of the roofs. Its endpoints refer to
  // exhibits, not to physical terminals, conductor routing or a transit time.
  function trace(a,b,tint){
    const from=position(a),to=position(b);
    const heights={plant:4.1,grid:4.7,ups:3.8,hall:4.45,cool:3.4,fiber:4.8,gen:4.4,gpu:2.4};
    from.y=heights[layout[a]];to.y=heights[layout[b]];
    const mid=from.clone().lerp(to,.5);
    mid.y+=Math.min(6,from.distanceTo(to)*.29);
    const line=new T.QuadraticBezierCurve3(from,mid,to);
    for(const [radius,alpha] of [[.25,.13],[.079,.95]]){
      mesh(network,new T.TubeGeometry(line,32,radius,6,false),
        solid(tint,{transparent:true,opacity:alpha,depthWrite:false}));
    }
    for(const end of [from,to]){
      const beacon=mesh(network,new T.SphereGeometry(.15,10,8),solid(0xffffff));
      beacon.position.copy(end);
    }
    const speed=5/line.getLength();
    for(const [rad,alpha] of [[.42,.25],[.19,1]]){
      const dot=mesh(network,new T.SphereGeometry(rad,10,7),solid(alpha===1?0xffffff:tint,{transparent:true,opacity:alpha,depthWrite:false}));
      flows.push({curve:line,dot,start:.28,speed});
    }
  }
  function update(state,layer,index,still){
    const rebuild=layout.join()!==state.layout.join();
    mode=layer;selected=index;paused=still;
    const tint=modes[mode].tint;
    layout=state.layout.slice();
    const path=paths(state,mode);
    if(rebuild)spins.length=0;
    pads.forEach((pad,i)=>{
      const type=layout[i];
      if(rebuild){
        if(pad.type!==type){
          if(pad.content)pad.g.remove(pad.content);
          pad.content=null;pad.type=type;
          if(type){
            if(!cache.has(type))cache.set(type,equipment(T,type));
            pad.content=cache.get(type).clone(true);pad.content.position.y=.055;
            pad.g.add(pad.content);
          }
        }
        pad.content?.traverse(m=>{if(m.userData.spin)spins.push(m);});
      }
      pad.cross.visible=!type;
      pad.ring.material.color.set(path.includes(type)?tint:0x658199);
      pad.ring.material.opacity=path.includes(type)?.9:.48;
    });
    if(rebuild)r.shadowMap.needsUpdate=true;
    marker.position.copy(position(index));halo.material.color.set(tint);selection.material.color.set(tint);
    chevrons.forEach(m=>m.material.color.set(tint));
    flows.length=0;
    for(const m of network.children){m.geometry.dispose();m.material.dispose();}
    network.clear();
    path.slice(1).forEach((type,i)=>{
      const prev=path[i];
      const targets=layout.flatMap((t,n)=>t===type?[n]:[]);
      const origins=layout.flatMap((t,n)=>t===prev?[n]:[]);
      if(!targets.length||!origins.length)return;
      const nearest=(list,n)=>list.reduce((a,b)=>position(a).distanceTo(position(n))<position(b).distanceTo(position(n))?a:b);
      const arcs=new Set();
      for(const n of origins)arcs.add(n*12+nearest(targets,n));
      for(const n of targets)arcs.add(nearest(origins,n)*12+n);
      for(const pair of arcs){
        const a=Math.floor(pair/12),b=pair%12;
        connect(a,b,tint);
        if(a===selected||b===selected||(origins.length===1&&targets.length===1))trace(a,b,tint);
      }
    });
    refocus();
  }
  function pick(e){
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-b.left)/width-1,y:1-2*(e.clientY-b.top)/height},cam);
    const hit=ray.intersectObjects(pads.map(p=>p.g),true)[0];
    if(hit){
      let n=hit.object;
      while(n.parent!==grounds&&n.parent)n=n.parent;
      const idx=pads.findIndex(p=>p.g===n);if(idx>=0)return idx;
    }
    const pt=ray.ray.intersectPlane(floor,V());
    return pt?pads.findIndex(p=>Math.abs(pt.x-p.g.position.x)<4.8&&Math.abs(pt.z-p.g.position.z)<4.8):-1;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:camera.turn,pitch:camera.pitch,active:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.active&&Math.hypot(dx,dy)<5)return;
    drag.active=true;
    dirty=true;
    camera.turn=target.turn=drag.angle-dx*.009;
    camera.pitch=target.pitch=clamp(drag.pitch+dy*.007,.22,1.569);
    request();
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.active){const id=pick(e);if(id>=0)callbacks.pick(id);}
    drag=null;
  });
  for(const t of ['lostpointercapture','pointercancel'])canvas.addEventListener(t,()=>{drag=null;});
  canvas.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.shiftKey)return;
    e.preventDefault();view(e.deltaY<0?'in':'out');
  },{passive:false});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();callbacks.fallback();},{once:true});
  const sizeObserver=new ResizeObserver(resize);
  const visibleObserver=new IntersectionObserver(([e])=>{inView=e.isIntersecting;request();});
  sizeObserver.observe(canvas);visibleObserver.observe(canvas);
  document.addEventListener('visibilitychange',request);
  window.odcMotion?.addEventListener('change',request);
  resize();
  function dispose(){
    inView=false;cancelAnimationFrame(raf);
    sizeObserver.disconnect();visibleObserver.disconnect();
    document.removeEventListener('visibilitychange',request);
    window.odcMotion?.removeEventListener('change',request);
    r.dispose();
  }
  return {update,view,pick,pause(v){paused=v;request();},dispose};
}
