const lots=[-6,0,6,12,16,-38,-44,44,-58,58].map(x=>({x,z:-53})).sort((a,b)=>Math.abs(a.x+9)-Math.abs(b.x+9));
const price=40000;
// One fitted hall replaces one 2 MW game pod. Never add the rack itself as a second load.
function valid(plot){
  return !!(plot?.v===1&&Number.isInteger(plot.lot)&&lots[plot.lot]&&
    Object.keys(plot).every(k=>["v","lot","rack","indoor"].includes(k))&&
    (plot.rack===null||typeof plot.rack==="string"&&plot.rack.length>0)&&
    (plot.indoor===undefined||Number.isSafeInteger(plot.indoor)&&plot.indoor>=0&&plot.indoor<=90&&plot.rack!==null));
}
export function indoor(site,plot,tech){
  if(!valid(plot)||!online(plot,tech)||!(site.cash>=price)||(plot.indoor||0)>=90)return null;
  return {label:"Add indoor load · 2 MW · $40,000",cost:price,next:{...plot,indoor:(plot.indoor||0)+1}};
}
export function online(plot,tech){
  return !!(valid(plot)&&typeof plot.rack==="string"&&
    tech?.schema_ver==="1.0"&&Object.hasOwn(tech.racks||{},plot.rack)&&tech.racks[plot.rack]?.commissioned===true);
}
export function plan(site,plot,tech,available){
  if(plot!==undefined&&!valid(plot))return {reason:"Unsupported hall save"};
  if(tech!==undefined&&(!tech||tech.schema_ver!=="1.0"||!tech.racks))return {reason:"Unsupported Workbench save"};
  if(!plot){
    const lot=lots.findIndex(available);
    if(lot<0)return {reason:"No clear lot near the site"};
    if(!Number.isFinite(site.cash)||site.cash<price)return {reason:"Need $40,000 site cash"};
    return {label:"Build Hall 01 · $40,000",cost:price,next:{v:1,lot,rack:null}};
  }
  if(plot.rack!==null)return {reason:online(plot,tech)?"Installed · "+plot.rack:"Assigned rack unavailable"};
  if(!(site.power>=site.load&&site.cooling>=site.load))return {reason:"Add power and cooling to meet site load"};
  const rack=Object.keys(tech?.racks||{}).sort().find(id=>id&&tech.racks[id]?.commissioned===true);
  return rack?{label:"Install "+rack,cost:0,next:{...plot,rack}}:{reason:"Commission a rack in Hardware Workbench"};
}

export function campus({THREE:T,group,s,man,solid,story,tech,store}){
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
    hall.traverse(o=>{if(o.name==="Aisle equipment")return;o.geometry?.dispose();o.material?.dispose()});
    hall=null;
  }
  function draw(){
    remove();
    if(!valid(plot))return;
    const {x,z}=lots[plot.lot];hall=new T.Group();hall.position.set(x,0,z);group.add(hall);
    let parent=hall;
    const box=(a,b,c,w,h,d,color,lit=false)=>{
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.25}));
      o.position.set(a,b,c);parent.add(o);
    };
    box(0,.025,0,8,.05,6,0x657786);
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
    return reserve||a>3.8-r||b< -2.8+r||(b>2.8-r&&a>1.6-r)||!!(fitted&&a<.3+r&&Math.abs(b+1)<.55+r);
  }
  function open(){
    if(!s.on||dialog)return;
    const d=dialog=document.createElement("dialog");
    d.style.cssText="padding:24px;width:min(400px,84vw);box-sizing:border-box;background:#091927;color:#e5f8ff;border:1px solid #289abe;border-radius:16px;font:16px/1.5 system-ui";
    d.innerHTML='<small style="color:#65dcff">CAMPUS / 01</small><h2>Site construction</h2><p></p><p></p><p role="status"></p><button type="button"></button> <button type="button">Back</button>';
    const [balance,details,status]=d.querySelectorAll("p"),[action,back]=d.querySelectorAll("button");
    for(const b of [action,back])b.style.cssText="padding:12px;border-radius:8px;margin-top:8px;background:#7be4ff;color:#062134;font-weight:bold;min-height:44px";
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null};
    back.onclick=()=>d.close();
    d.addEventListener("keydown",e=>{e.stopPropagation();if(e.repeat)e.preventDefault()});
    function show(review=false){
      const t=tech(),base=plan(s,plot,t,free),upgrade=indoor(s,plot,t),p=upgrade||base;
      balance.textContent="Site cash $"+Math.floor(s.cash).toLocaleString("en-US")+" · Workbench "+(t?.credits??"unopened")+(t?" credits":"");
      details.textContent=plot&&hall?"Hall 01 · X "+hall.position.x+" / Z "+hall.position.z+" · "+s.power.toFixed(1)+" MW power / "+s.cooling.toFixed(1)+" MW cooling / "+s.load.toFixed(1)+" MW load. A fitted hall adds one 2 MW game load. Add power and cooling to serve it.":"Reserve the nearest clear 8 × 6 m lot. Existing pods stay online. Site cash pays for construction.";
      status.textContent=review?"Confirm this change to your saved site.":(base.reason||"")+(fitted?" · Indoor additions: "+(plot.indoor||0)+(s.cash<price?" · $40,000 per additional 2 MW":""):"");
      action.hidden=!p.next;
      if(!p.next)return;
      action.textContent=(review?"Confirm · ":"")+p.label;
      action.onclick=()=>{
        if(!review)return show(true);
        const check=upgrade?indoor(s,plot,tech()):plan(s,plot,tech(),free);
        if(!s.on||!d.open||JSON.stringify(check)!==JSON.stringify(p))return show();
        if(hall&&!fitted&&Math.abs(man.x-hall.position.x)<.85&&Math.abs(man.z-hall.position.z+1)<1.1){
          status.textContent="Step clear of the rack position first.";return;
        }
        const old=plot,cash=s.cash;
        plot=p.next;s.cash-=p.cost;
        let saved=false;
        try{saved=store()}finally{if(!saved){plot=old;s.cash=cash;status.textContent="Save failed. No changes made."}}
        if(saved){if(!hall)draw();show()}
      };
    }
    show();document.body.append(d);d.showModal();
  }
  return {open,blocks,load:()=>fitted?2*(1+(plot.indoor||0)):0,refresh(t){const next=online(plot,t);if(next!==fitted){fitted=next;draw()}},save:()=>plot,begin(value){plot=value;fitted=online(plot,tech());draw()},clear(){dialog?.close();plot=undefined;fitted=false;remove()}};
}
