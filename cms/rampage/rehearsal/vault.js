// The Progression Lab's loadout, inventory, upgrades and finishes, in the rehearsal's pause menu. Every button is one of the lab's own actions.
const KIND={gear:"Gear",core:"Core",skin:"Finish"};
export function vaultPanel({E,get,changed,restart}){
  const el=document.createElement("section");el.id="labKit";el.setAttribute("aria-label","Vault and loadout");let sel=null,sure=false,seen="";
  const make=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props)k in e?e[k]=props[k]:e.setAttribute(k,props[k]);e.append(...kids);return e};
  const note=make("p",{id:"kitSay"});note.setAttribute("role","status");
  function run(cmd,p){const r=get().act(cmd,p);note.textContent=r.msg;seen="";changed(r)}
  const button=(key,text,fn,o={})=>{const b=make("button",{type:"button",textContent:text,onclick:fn,...o});b.dataset.key=key;return b};
  function cell(s,x,key,sub,fn,on){const c=E.C[x.id],b=make("button",{type:"button",className:"cell t-"+c.tier,onclick:fn},make("i",{textContent:c.icon,ariaHidden:"true"}),make("b",{textContent:c.name}),make("small",{textContent:sub}));b.dataset.key=key;if(on!==undefined)b.setAttribute("aria-pressed",on);return b}
  el.draw=()=>{const s=get().raw(),lv=E.level(s.xp),k=JSON.stringify([s,sel,sure]);if(k===seen)return;seen=k;
    if(!E.get(s,sel))sel=s.loadout.primary??s.inventory[0]?.uid;const focus=el.contains(document.activeElement)?document.activeElement.dataset.key:null,worn=u=>Object.values(s.loadout).includes(u),x=E.get(s,sel),c=x&&E.C[x.id],redraw=()=>{seen="";el.draw()};
    const slots=make("div",{className:"kit-slots"},...E.SLOTS.map(n=>{const y=E.get(s,s.loadout[n]);return y?cell(s,y,"s-"+n,n+", rating "+E.rating(s,y.uid),()=>{sel=y.uid;redraw()}):make("div",{className:"kit-none"})}));
    const grid=make("div",{className:"kit-grid"},...s.inventory.map(y=>{const d=E.C[y.id];return cell(s,y,"i-"+y.uid,worn(y.uid)?"Equipped":E.attached(s,y.uid)?"Attached":lv<d.lv?"Level "+d.lv:d.kind==="gear"?"Rank "+y.rank:KIND[d.kind],()=>{sel=y.uid;redraw()},y.uid===sel)}),...Array.from({length:E.CAP-s.inventory.length},()=>make("div",{className:"kit-none"})));
    const side=make("div",{className:"kit-item"});if(x){side.append(make("h3",{textContent:c.name}));const acts=make("div",{className:"kit-acts"});
      if(c.kind==="gear"){const cost=E.cost(s,sel),locked=lv<c.lv;side.append(make("p",{textContent:"Rank "+x.rank+", rating "+E.rating(s,sel)+(locked?". Unlocks at level "+c.lv+".":". Rating is for show and never changes damage.")}));
        acts.append(button("equip",worn(sel)?"Equipped":"Equip",()=>run("equip",{uid:sel}),{className:"go",disabled:worn(sel)||locked}),button("up",cost?"Upgrade: "+cost.credit+" salvage, "+cost.shards+(cost.shards===1?" shard":" shards"):"Top rank",()=>run("upgrade",{uid:sel}),{disabled:!cost||locked||s.credit<cost.credit||s.shards<cost.shards}));side.append(acts);
        for(const kind of["core","skin"]){const on=x[kind]&&E.get(s,x[kind]),label=kind==="core"?"Power core":"Rifle finish";if(kind==="skin"&&c.slot!=="primary"&&!on)continue;
          if(on){side.append(make("label",{textContent:label+": "+E.C[on.id].name}),button("off-"+kind,"Remove "+E.C[on.id].name,()=>run("detach",{uid:sel,kind})));continue}
          const free=s.inventory.filter(y=>E.C[y.id].kind===kind&&!E.attached(s,y.uid)&&lv>=Math.max(c.lv,E.C[y.id].lv)),pick=make("select",{disabled:!free.length,onchange:e=>e.target.value&&run("attach",{uid:sel,mod:e.target.value})},make("option",{value:"",textContent:free.length?"Choose one":"None available yet"}),...free.map(y=>make("option",{value:y.uid,textContent:E.C[y.id].name})));pick.dataset.key="on-"+kind;side.append(make("label",{textContent:label},pick))}
      }else{side.append(make("p",{textContent:(c.kind==="core"?"Adds "+c.rate+" to a gear item's rating.":"Changes how your rifle looks. Nothing else.")+(lv<c.lv?" Unlocks at level "+c.lv+".":" Pick a gear item, then attach it there.")}));side.append(acts)}
      const can=!worn(sel)&&!E.attached(s,sel)&&!x.core&&!x.skin;acts.append(button("bin","Recycle for "+(4+x.rank)+" salvage",()=>run("recycle",{uid:sel}),{disabled:!can}))}
    side.append(note);
    el.replaceChildren(make("div",{className:"kit-head"},make("h2",{textContent:"Vault"}),make("span",{textContent:"Level "+lv}),make("span",{textContent:s.credit+" salvage"}),make("span",{textContent:s.shards+" core shards"}),make("span",{textContent:"Energy "+s.energy+" of "+E.MAX}),button("new",sure?"Press again to start over":"Start over",()=>{if(sure){sure=false;sel=null;note.textContent="Started over.";restart()}else sure=true;redraw()})),
      make("div",{className:"kit-body"},make("div",{},make("h3",{textContent:"Loadout"}),slots,make("h3",{textContent:"Inventory, "+s.inventory.length+" of "+E.CAP}),grid),side));
    if(focus)el.querySelector(`[data-key="${focus}"]`)?.focus();
  };return el}
