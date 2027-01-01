const lots=[-6,0,6,12,16,-38,-44,44,-58,58].map(x=>({x,z:-53})).sort((a,b)=>Math.abs(a.x+9)-Math.abs(b.x+9));
const price=40000;
// One fitted hall replaces one 2 MW game pod. Never add the rack itself as a second load.
function valid(plot){
  return !!((plot?.v===1&&!Object.hasOwn(plot,"phase")||plot?.v===2&&
    (plot.rack===null?["lot","shell"]:["mounted","power","cooling","online"]).includes(plot.phase)&&
    (plot.phase==="online"||plot.indoor===undefined))&&Number.isInteger(plot.lot)&&lots[plot.lot]&&
    Object.keys(plot).every(k=>["v","lot","rack","indoor","phase"].includes(k))&&
    (plot.rack===null||typeof plot.rack==="string"&&plot.rack.length>0)&&
    (plot.indoor===undefined||Number.isSafeInteger(plot.indoor)&&plot.indoor>=0&&plot.indoor<=90&&plot.rack!==null));
}
export function indoor(site,plot,tech){
  if(!valid(plot)||!online(plot,tech)||!(site.cash>=price)||(plot.indoor||0)>=90)return null;
  return {label:"Add indoor load · 2 MW · $40,000",cost:price,next:{...plot,indoor:(plot.indoor||0)+1}};
}
export function online(plot,tech){return mounted(plot,tech)&&(plot.v===1||plot.phase==="online")}
function mounted(plot,tech){
  return !!(valid(plot)&&typeof plot.rack==="string"&&
    tech?.schema_ver==="1.0"&&Object.hasOwn(tech.racks||{},plot.rack)&&tech.racks[plot.rack]?.commissioned===true);
}
export function plan(site,plot,tech,available){
  if(plot!==undefined&&!valid(plot))return {reason:"Unsupported hall save"};
  if(tech!==undefined&&(!tech||tech.schema_ver!=="1.0"||!tech.racks))return {reason:"Unsupported Workbench save"};
  if(!plot){
    const lot=lots.findIndex(available);
    if(lot<0)return {reason:"No clear lot near the site"};
    return {label:"Prepare lot · no charge",cost:0,next:{v:2,phase:"lot",lot,rack:null}};
  }
  if(plot.phase==="lot"){
    if(!available(lots[plot.lot]))return {reason:"Stand outside the lot and check that the pad is clear."};
    if(!(site.cash>=price))return {reason:"Need $40,000 site cash"};
    return {label:"Build Hall 01 · $40,000",cost:price,next:{...plot,phase:"shell"}};
  }
  if(plot.rack!==null){
    if(!mounted(plot,tech))return {reason:"Assigned rack unavailable"};
    if(online(plot,tech))return {reason:"Online · "+plot.rack+" · Resume to collect normal site income."};
    const target=site.load+2;
    if(plot.phase==="mounted"||site.power<target)return {kind:"power",short:site.power<target};
    if(plot.phase==="power"||site.cooling<target)return {kind:"cool",short:site.cooling<target};
    return {label:"Commission Hall 01 · +2 MW",cost:0,next:{...plot,phase:"online"}};
  }
  if(!(site.power>=site.load&&site.cooling>=site.load))return {reason:"Restore existing site utilities first"};
  const rack=Object.keys(tech?.racks||{}).sort().find(id=>id&&tech.racks[id]?.commissioned===true);
  return rack?{label:"Install "+rack,cost:0,next:{...plot,v:2,phase:"mounted",rack}}:{reason:"Commission a rack in Hardware Workbench"};
}

export function campus({THREE:T,group,s,man,solid,story,tech,store,utility}){
  let plot,hall,dialog,fitted=false;
  const free=({x,z})=>{
    if(Math.abs(x)===44||Math.abs(man.x-x)<5&&Math.abs(man.z-z)<4)return false;
    for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++)
      if(solid(x+i,z+j,0,.74,4,0.4)||story()&&!story().clearOf(x+i,z+j))return false;
    return true;
  };
  function remove(){
    if(!hall)return;
    group.remove(hall);
    hall.traverse(o=>{if(o.userData.sharedStock){if(o.isInstancedMesh)o.dispose();return}if(o.name==="GPU blade shelf"){o.dispose();return}if(o.name==="Aisle equipment"||o.name==="Display stock")return;if(o.isInstancedMesh)o.dispose();o.material?.map?.dispose();o.geometry?.dispose();o.material?.dispose()});
    hall=null;
  }
  function draw(){
    remove();
    if(!valid(plot))return;
    const {x,z}=lots[plot.lot];hall=new T.Group();hall.position.set(x,0,z);group.add(hall);hall.userData.standby=!online(plot,tech());
    let parent=hall;
    const box=(a,b,c,w,h,d,color,lit=false)=>{
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.25}));
      o.position.set(a,b,c);parent.add(o);
    };
    box(0,.025,0,8,.05,6,0x657786);
    if(plot.phase==="lot"){
      for(const i of [-1,1])for(const j of [-1,1])box(i*3.9,.45,j*2.9,.09,.9,.09,0xffc75c,true);
      return;
    }
    // Right-hand parts store. One instanced batch, independent of paid inventory.
    const pieces=[];
    function piece(x,y,z,w,h,d,color){pieces.push([x,y,z,w,h,d,color])}
    for(const [z,d] of [[-1.72,2.16],[2.22,1.16]])piece(1.76,1.75,z,.12,3.4,d,0x253f53);
    piece(1.76,3,.5,.12,.9,2.28,0x253f53);
    for(const z of [-.64,1.64])piece(1.76,1.31,z,.15,2.52,.05,0xffb842);
    piece(2.78,.059,0,1.9,.012,5.48,0x344a59);
    for(const x of [1.96,3.61])for(const z of [-2.63,-1.78])piece(x,1.24,z,.06,2.4,.06,0x85909b);
    for(const y of [.22,.71,1.2,1.69,2.18]){
      piece(2.78,y,-2.2,1.65,.05,.87,0x455663);
      piece(2.78,y,-1.756,1.65,.052,.02,0xc98632);
    }
    // West service wall, local +X faces the aisle. Keep the removable bins last.
    piece(-3.31,.118,.3,.75,.136,2.36,0x101b24);
    piece(-3.31,.598,.3,.82,.824,2.4,0x172633);
    piece(-3.31,1.08,.3,.90,.14,2.42,0x445866);
    piece(-3.735,1.71,.3,.055,1.12,2.4,0x162736);
    piece(-3.31,2.29,.3,.90,.06,2.42,0x3e5262);
    piece(-2.89,2.255,.3,.036,.012,2.32,0xb7e2ec);
    for(const z of [-.5,.3,1.1]){
      for(let i=0;i<3;i++){
        const y=.326+i*.272;
        piece(-2.892,y,z,.022,.258,.778,0x344c5a);
        piece(-2.874,y+.071,z,.018,.041,.51,0x0c1924);
        piece(-2.859,y+.087,z,.024,.012,.51,0x8da3ac);
      }
      piece(-3.31,1.161,z,.75,.022,.708,0x101b22);
    }
    for(const z of [-.89,-.1,.7,1.49]){
      piece(-2.912,1.705,z,.045,1.11,.033,0x627b86);
      piece(-3.31,1.705,z,.79,1.11,.018,0x243946);
    }
    for(const y of [.245,1.715])for(let i=0;i<4;i++){
      const x=2.22+.37*i;
      piece(x,y+.136,-2.15,.34,.27,.62,i%2?0x237aa3:0x275170);
      piece(x,y+.21,-1.83,.36,.025,.036,0x52c2e1);
      piece(x,y+.13,-1.833,.16,.064,.02,0xecf3f3);
    }
    const bins=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65}),pieces.length);
    pieces.forEach(([x,y,z,w,h,d,c],i)=>{bins.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));bins.setColorAt(i,new T.Color(c))});
    bins.name="Stockroom";hall.add(bins);
    const strip=document.createElement("canvas");strip.width=2048;strip.height=112;
    const ink=strip.getContext("2d");ink.fillStyle="#101e28";ink.fillRect(0,0,2048,112);
    ["UPS + BATTERY","LIQUID GPU  /  4U","COOLANT UNIT"].forEach((name,i)=>{
      const x=32+i*682;
      ink.fillStyle="#50ddf7";ink.fillRect(x,14,6,84);
      ink.font="bold 29px system-ui";ink.fillText("0"+(i+1)+"    /    DISPLAY ONLY",x+28,39);
      ink.font="bold 48px system-ui";ink.fillStyle="#f5fbff";ink.fillText(name,x+28,94,595);
    });
    const plate=new T.Mesh(new T.PlaneGeometry(2.36,.129),new T.MeshBasicMaterial({map:new T.CanvasTexture(strip)}));
    plate.rotation.y=Math.PI/2;plate.position.set(-2.858,1.08,.3);hall.add(plate);
    const sign=document.createElement("canvas");sign.width=512;sign.height=96;
    const ctx=sign.getContext("2d");ctx.fillStyle="#102536";ctx.fillRect(0,0,512,96);
    ctx.fillStyle="#ffbe42";ctx.font="bold 52px system-ui";ctx.textAlign="center";ctx.fillText("01   /   STORES",256,67);
    for(const [x,y,z,r] of [[1.69,2.84,.5,-Math.PI/2],[2.78,2.36,-1.76,0]]){
      const label=new T.Mesh(new T.PlaneGeometry(1.62,.304),new T.MeshBasicMaterial({map:new T.CanvasTexture(sign)}));
      label.position.set(x,y,z);label.rotation.y=r;hall.add(label);
    }
    if(!fitted){
      const ghost=new T.Mesh(new T.BoxGeometry(.6,2.06,1.1),new T.MeshBasicMaterial({color:0x46eaff,transparent:true,opacity:.25,depthWrite:false}));
      ghost.position.set(0,1.08,-1);hall.add(ghost);
      for(const i of [-1,1])box(i*.3,1.08,-.45,.025,2.06,.025,0x46eaff,true);
    }
    box(0,3.65,0,8,.26,6,0x263946);
    box(0,1.8,-2.9,8,3.6,.2,0x496074);
    for(const sign of [-1,1]){
      box(sign*3.9,1.8,0,.2,3.6,6,0x405769);
      box(sign*2.8,1.8,2.9,2.4,3.6,.2,0x718896);
      box(sign*1.62,1.8,2.99,.07,3.5,.02,0x29d9ff,true);
      box(sign*2,3.48,0,.11,.05,5,0xbfffff,true);
    }
    box(0,3.57,3,8,.085,.03,0x09c6f1,true);
    if(fitted){
      parent=new T.Group();parent.name="Fitted rack";parent.position.set(0,.05,-1);hall.add(parent);
      box(0,1.03,0,.6,2.06,1.1,0x101c29);
      for(let i=0;i<12;i++)box(.19,.21+i*.14,.56,.09,.025,.02,0x45ffd4,true);
    }
  }
  function blocks(x,z,r,reserve=false){
    if(!hall)return false;
    const a=Math.abs(x-hall.position.x),b=z-hall.position.z;
    if(a>=4+r||Math.abs(b)>=3+r)return false;
    if(plot.phase==="lot")return reserve;
    const dx=x-hall.position.x;
    if(dx< -2.84+r&&Math.abs(b-.3)<1.21+r)return true;
    if(hall.userData.cart&&Math.abs(dx-2.78)<.69+r&&Math.abs(b-2.22)<.475+r)return true;
    if(Math.abs(dx-1.76)<.06+r&&(b<-.64+r||b>1.64-r)||dx>1.92-r&&b< -1.74+r)return true;
    return reserve||a>3.8-r||b< -2.8+r||(b>2.8-r&&a>1.6-r)||!!(fitted&&a<.3+r&&Math.abs(b+1)<.55+r);
  }
  function proposal(t){
    const p=plan(s,plot,t,free);
    if(p.kind){
      const power=p.kind==="power";
      const link=p.short?utility(p.kind,lots[plot.lot]):{cost:0,label:power?"Connect power":"Connect cooling"};
      return link.reason?link:{...link,next:{...plot,phase:power?"power":"cooling"}};
    }
    if(p.next?.phase==="mounted"&&(!hall||man.y>1.6||Math.abs(man.x-hall.position.x)>3.2||Math.abs(man.z-hall.position.z)>2.35))
      return {reason:"Enter the cyan doorway from the +Z side. Stand inside, facing the rack preview."};
    return p;
  }
  let tick=null;
  function leave(){
    if(!tick)return;
    tick=null;
    const old=dialog;dialog=null;old.close();old.remove();
  }
  function open(live=false){
    if(!s.on||dialog)return;
    const d=dialog=document.createElement("dialog");
    d.style.cssText="padding:24px;width:min(400px,84vw);box-sizing:border-box;background:#091927;color:#e5f8ff;border:1px solid #289abe;border-radius:16px;font:16px/1.5 system-ui";
    d.innerHTML='<small style="color:#65dcff">CAMPUS / 01</small><h2>Site construction</h2><p></p><p></p><p role="status"></p><button type="button"></button> <button type="button">Back</button>';
    const [balance,details,status]=d.querySelectorAll("p"),[action,back]=d.querySelectorAll("button");
    for(const b of [action,back])b.style.cssText="padding:12px;border-radius:8px;margin-top:8px;background:#7be4ff;color:#062134;font-weight:bold;min-height:44px";
    d.style.maxHeight="85dvh";d.style.overflow="auto";
    if(live){d.id="buildHUD";d.setAttribute("aria-label","Hall 01 construction");back.textContent="Close"}
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null};
    back.onclick=()=>live?leave():d.close();
    d.addEventListener("keydown",e=>{if(!live)e.stopPropagation();if(e.repeat&&(!live||e.code==="Enter"||e.code==="Space"))e.preventDefault()});
    let reviewing=false,stamp="",refreshIn=0;
    function show(review=false){
      const t=tech(),base=proposal(t),upgrade=indoor(s,plot,t),p=upgrade||base;
      const signature=JSON.stringify(p);
      if(live&&review&&reviewing&&signature!==stamp)review=false;
      reviewing=review;stamp=signature;
      balance.textContent="Site cash $"+Math.floor(s.cash).toLocaleString("en-US")+" · Workbench "+(t?.credits??"unopened")+(t?" credits":"");
      details.textContent=plot&&hall?"Hall 01 · X "+hall.position.x+" / Z "+hall.position.z+" · "+s.power.toFixed(1)+" MW power / "+s.cooling.toFixed(1)+" MW cooling / "+s.load.toFixed(1)+" MW load. A fitted hall adds one 2 MW game load. Add power and cooling to serve it.":"Reserve the nearest clear 8 × 6 m lot. Existing pods stay online. Site cash pays for construction.";
      status.textContent=review?"Confirm this change to your saved site.":(base.reason||"")+(online(plot,t)?" · Indoor additions: "+(plot.indoor||0)+(s.cash<price?" · $40,000 per additional 2 MW":""):"");
      const phase=plot?.phase||(fitted?"online":hall?"shell":"start");
      d.querySelector("small").textContent="HALL 01  /  "+({start:"01  PREPARE",lot:"02  ENCLOSE",shell:"03  FIT OUT",mounted:"04  POWER",power:"04  COOLING",cooling:"05  COMMISSION",online:"ONLINE"}[phase]||"CHECK SAVE");
      if(phase==="shell"){
        const dx=hall.position.x-man.x,dz=hall.position.z+3-man.z;
        const angle=Math.atan2(dx,-dz)+man.yaw;
        const turn=Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI);
        details.textContent="Cyan entrance · "+Math.round(Math.hypot(dx,dz))+" m away · "+(Math.abs(turn)<8?"ahead":Math.abs(turn)+"° "+(turn>0?"right":"left"))+". Stand inside to fit the rack. Parts display through the amber doorway on the right.";
      }
      if(phase==="shell"&&!p.next)details.textContent+=" Use Hardware Workbench to seat and commit two 4U servers, then a 42U frame with PDU, servers and switch. Commit the rack before fitting.";
      if(phase==="online")details.textContent+=" Serving "+s.served.toFixed(1)+" MW across the site.";
      if(live){
        balance.textContent="$"+Math.floor(s.cash).toLocaleString("en-US")+" site cash · "+s.served.toFixed(1)+" MW served";
        details.textContent=phase==="shell"?details.textContent.split(". Stand")[0]:phase==="start"?"Reserve a clear lot. Existing pods stay online.":phase==="lot"?"Enclose the marked pad, then walk inside.":phase==="online"?"Hall online · "+plot.rack:"Power "+s.power.toFixed(1)+" / Cooling "+s.cooling.toFixed(1)+" MW";
        status.textContent=review?"Confirm or close to cancel":phase==="online"?"Site income active · "+(plot.indoor||0)+" indoor additions":p.reason||"";
      }
      if(live&&phase==="shell"&&p.next)details.textContent="Inside Hall 01 · Rack ready to fit";
      action.hidden=!p.next;
      action.disabled=!p.next;
      if(p.install)status.textContent=review?"Install and link this utility using site cash?":"Additional site capacity required.";
      if(!p.next)return;
      action.textContent=(review?"Confirm · ":"")+p.label;
      action.onclick=()=>{
        if(!review)return show(true);
        const check=upgrade?indoor(s,plot,tech()):proposal(tech());
        if(!s.on||!d.open||JSON.stringify(check)!==JSON.stringify(p))return show();
        if(p.next.phase==="mounted"&&Math.abs(man.x-hall.position.x)<.85&&Math.abs(man.z-hall.position.z+1)<1.1){
          status.textContent="Step clear of the rack position first.";return;
        }
        const old=plot,cash=s.cash;
        const undo=p.install?.();plot=p.next;s.cash-=p.cost;
        let saved=false;
        try{saved=store()}finally{if(!saved){undo?.();plot=old;s.cash=cash;status.textContent="Save failed. No changes made."}}
        if(saved){if(!hall||old?.phase==="lot")draw();show()}
      };
    }
    show();
    if(live){
      document.getElementById("hud").append(d);d.show();if(d.contains(document.activeElement))document.activeElement.blur();
      tick=dt=>{if((refreshIn-=dt)<=0){refreshIn=.45;show(reviewing)}};
    }else{document.body.append(d);d.showModal()}
  }
  return {open,leave,get building(){return !!tick},update:dt=>tick?.(dt),advance(){if(tick)dialog.querySelector("button").click()},blocks,load:()=>fitted&&(plot.v===1||plot.phase==="online")?2*(1+(plot.indoor||0)):0,refresh(t){const next=mounted(plot,t);if(next!==fitted){fitted=next;draw()}if(hall)hall.userData.standby=!online(plot,t)},save:()=>plot,begin(value){plot=value;fitted=mounted(plot,tech());draw()},clear(){leave();dialog?.close();plot=undefined;fitted=false;remove()}};
}
