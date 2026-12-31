/* Total Demolition — original HUD kit, wave 1. Classic script; exposes window.TDHUD. */
(function (global) {
  'use strict';
  const ICONS = {"health":"<path d=\"M12 3 20 6v6c0 5-3.5 7.7-8 9-4.5-1.3-8-4-8-9V6z\"/><path d=\"M12 8v8M8 12h8\"/>","uptime":"<rect x=\"4\" y=\"3.5\" width=\"16\" height=\"7\" rx=\"1.5\"/><rect x=\"4\" y=\"13.5\" width=\"16\" height=\"7\" rx=\"1.5\"/><path d=\"M8 7h.1M8 17h.1M12 7h4.5M12 17h4.5\"/>","heat":"<path d=\"M13 2.8c.8 4.2 5.5 6 5.5 11.2a6.5 6.5 0 0 1-13 0c0-2.8 1.6-4.7 3-6 .1 2.2 1 3.3 2 3.7-.1-3.4.6-6.3 2.5-8.9z\"/><path d=\"M12 14c1.8 2 2.5 2.7 2.5 3.7a2.5 2.5 0 0 1-5 0c0-1 1-2 2.5-3.7z\"/>","power":"<path d=\"M13.5 2.5 5 13.5h6l-1 8 9-11.5h-6z\"/>","dozer":"<path d=\"M3 6h7v9H3zM10 10h6l2 5H10zM20 7v11h-3M18 13h-1\"/><rect x=\"2\" y=\"15\" width=\"15\" height=\"5\" rx=\"2.5\"/><path d=\"M5.5 17.5h.1M9.5 17.5h.1M13.5 17.5h.1\"/>","wrench":"<path d=\"M20.5 4.2a5.5 5.5 0 0 1-7.3 7.1L6.5 18a2.2 2.2 0 0 1-3.1-3.1l6.8-6.7a5.5 5.5 0 0 1 7.1-7.3l-3.3 3.3.5 2.6 2.6.5z\"/>","hammer":"<path d=\"m4 5 4-2 11 5-1.5 4-4-1-6.8 10.5-2.7-1.7 6.5-10.4L4 7.8z\"/><path d=\"m15 6.2-1.6 3.8\"/>","pulse":"<path d=\"M3 10h12l2-3h4v7h-6l-2 3H9l-2 4H3.5l2-5H3z\"/><path d=\"M7 10V7h5v3M18 12h1\"/>","drone":"<circle cx=\"5\" cy=\"6\" r=\"2.5\"/><circle cx=\"19\" cy=\"6\" r=\"2.5\"/><circle cx=\"5\" cy=\"18\" r=\"2.5\"/><circle cx=\"19\" cy=\"18\" r=\"2.5\"/><path d=\"m7 8 3 2m7-2-3 2m-7 6 3-2m7 2-3-2\"/><path d=\"m12 8.5 3.5 3.5-3.5 3.5L8.5 12z\"/>","coolant":"<path d=\"M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7\"/><path d=\"m9 4 3 2 3-2M9 20l3-2 3 2M3.5 10.5l3-1.5-.5-3M20.5 10.5l-3-1.5.5-3M3.5 13.5l3 1.5-.5 3M20.5 13.5l-3 1.5.5 3\"/>","core":"<path d=\"m12 2 8.7 5v10L12 22l-8.7-5V7z\"/><path d=\"m12 7 4.3 2.5v5L12 17l-4.3-2.5v-5z\"/><path d=\"M12 2v5m8.7 0-4.4 2.5M20.7 17l-4.4-2.5M12 22v-5m-8.7 0 4.4-2.5M3.3 7l4.4 2.5\"/>","battery":"<rect x=\"5\" y=\"5\" width=\"14\" height=\"16\" rx=\"2\"/><path d=\"M9 5V2.8h6V5m-2 3-3 5h4l-3 5\"/>","mission":"<path d=\"M5 21V3m0 1h13l-3 4.5 3 4.5H5\"/><path d=\"M3 21h5\"/>","check":"<path d=\"m4.5 12.5 4.7 4.7L19.5 6.8\"/>","close":"<path d=\"m6 6 12 12M18 6 6 18\"/>","warning":"<path d=\"M12 3 22 20H2z\"/><path d=\"M12 9v5m0 3h.1\"/>","crate":"<path d=\"m12 3 9 4.5v9L12 21l-9-4.5v-9zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6\"/>","move":"<path d=\"M8 4 4 8l4 4M4 8h15M16 12l4 4-4 4m4-4H5\"/>"};
  const SHAPES = {"common":"<circle cx=\"12\" cy=\"12\" r=\"7\"/>","uncommon":"<path d=\"m12 3 9 9-9 9-9-9z\"/>","rare":"<path d=\"M12 3 21 20H3z\"/>","epic":"<path d=\"m7 3 10 0 5 9-5 9H7l-5-9z\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"currentColor\"/>","legendary":"<path d=\"m12 1.8 2.8 6.4 7 .7-5.3 4.7 1.6 6.9L12 17l-6.1 3.5 1.6-6.9L2.2 8.9l7-.7z\" fill=\"currentColor\" fill-opacity=\".35\"/>"};

  const RARITIES = ['common','uncommon','rare','epic','legendary'];
  const instances = new Set();
  let seq = 0, primary = null;
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const num = (n,d=0) => { const v=Number(n); return Number.isFinite(v)?v:d; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
  const rarity = r => RARITIES.includes(String(r||'').toLowerCase()) ? String(r).toLowerCase() : 'common';
  function svgBody(body,cls='') { return '<svg xmlns="http://www.w3.org/2000/svg" class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+body+'</svg>'; }
  function icon(name,cls='') { return svgBody(Object.prototype.hasOwnProperty.call(ICONS,name)?ICONS[name]:ICONS.crate,cls); }
  function badge(r) { r=rarity(r); return '<span class="tdhud-rarity">'+svgBody(SHAPES[r])+cap(r)+'</span>'; }
  function formatPower(v) {
    if(v>=1000) return {n:+(v/1000).toFixed(2),u:'GW'};
    return {n:+v.toFixed(v<100?1:0),u:'MW'};
  }
  const powerText=v=>{const p=formatPower(v);return p.n+' '+p.u;};
  function cardHTML(item,emptyText='Select an item to inspect it.') {
    if(!item) return '<div class="tdhud-detail-empty">'+esc(emptyText)+'</div>';
    const r=rarity(item.rarity);
    const stats=Object.entries(item.stats||{});
    return '<article class="tdhud-card tdhud-'+r+'"><div class="tdhud-card-top">'+badge(r)+'<span class="tdhud-sub">'+esc(item.type||'Item')+(num(item.qty,1)>1?' · ×'+esc(item.qty):'')+'</span></div>'+
      '<div class="tdhud-card-art" aria-hidden="true">'+icon(item.icon)+'</div><h3>'+esc(item.name)+'</h3>'+
      (item.description?'<p>'+esc(item.description)+'</p>':'')+
      (stats.length?'<dl class="tdhud-stats">'+stats.map(([k,v])=>'<div class="tdhud-stat"><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+'</article>';
  }
  function resolve(el) {
    if(typeof el==='string') el=document.querySelector(el);
    if(!el || !el.nodeType) throw new Error('TDHUD: mount element not found');
    return el;
  }
  function renderCard(el,item) { el=resolve(el); el.classList.add('tdhud'); el.innerHTML=cardHTML(item); return el; }
  function title(id,name,ic,extra='') {
    return '<h2 class="tdhud-title" id="'+id+'"><span class="tdhud-title-main">'+icon(ic)+esc(name)+'</span>'+extra+'</h2>';
  }

  function create(target,options={}) {
    const root=resolve(target);
    for(const old of Array.from(instances)) if(old.element===root) old.destroy();
    const id='tdhud-'+(++seq);
    const components=options.components || ['vitals','growth','weapons','toasts','mission','inventory'];
    const has=c=>components.includes(c);
    const thresholds=Object.assign({warning:.5,critical:.25,heatWarning:.7,heatCritical:.9},options.thresholds||{});
    const growthMin=Math.max(.001,num(options.growthMin,10));
    const growthMax=Math.max(growthMin*1.01,num(options.growthMax,1000));
    let milestones=(options.milestones||[10,30,100,300,1000]).map(Number).filter(v=>v>=growthMin&&v<=growthMax);
    if(!options.milestones && (growthMin!==10||growthMax!==1000)) milestones=[growthMin,growthMax];
    const state={
      health:{value:100,max:100},uptime:{value:100,max:100},heat:{value:0,max:100},
      growth:growthMin,weapons:[null,null,null],hotkeys:['1','2','3'],equipped:0,
      items:Array(options.capacity||12).fill(null),selected:-1,mission:null
    };
    state.weapons=Array(Math.max(1,num(options.weaponSlots,3))).fill(null);
    state.hotkeys=state.weapons.map((_,i)=>String((options.hotkeys||[])[i]||i+1));
    let destroyed=false, pick=-1, cooldownTimer=null, pointer=null, suppressClick=false;
    const cooldowns=state.weapons.map(()=>({remaining:0,total:0,end:0}));
    const toasts=[];
    let toastSeq=0, toastPaused=false, toastHover=false, toastFocus=false;
    const originalClass=root.className;
    root.classList.add('tdhud');

    const panel=(name,label,ic,body,extra='')=>'<section class="tdhud-panel tdhud-panel-'+name+'" aria-labelledby="'+id+'-'+name+'">'+title(id+'-'+name,label,ic,extra)+body+'</section>';
    const parts={
      vitals:panel('vitals','Operator status','health','<div class="tdhud-stack">'+['health','uptime','heat'].map(k=>'<div class="tdhud-vital tdhud-'+k+'" data-tdhud-vital="'+k+'"><div class="tdhud-vital-head"><span class="tdhud-label">'+icon(k)+({health:'Health',uptime:'Site uptime',heat:'Heat'}[k])+'</span><span class="tdhud-value"></span></div><div class="tdhud-track" role="meter" aria-label="'+({health:'Health',uptime:'Site uptime',heat:'Heat'}[k])+'" aria-valuemin="0"><span class="tdhud-fill"></span></div><div class="tdhud-status"></div></div>').join('')+'</div>'),
      growth:panel('growth','Power growth','power','<div class="tdhud-growth-value"><span class="tdhud-growth-number"></span><span class="tdhud-growth-unit"></span><span class="tdhud-growth-tag">Log scale</span></div><div class="tdhud-track tdhud-growth-rail" role="progressbar" aria-label="Power growth" aria-valuemin="'+growthMin+'" aria-valuemax="'+growthMax+'"><span class="tdhud-fill"></span>'+milestones.map(v=>'<span class="tdhud-tick'+([10,100,1000].includes(v)?'':' tdhud-small')+'" data-tdhud-milestone="'+v+'" style="left:'+logp(v)*100+'%" aria-hidden="true"></span>').join('')+'<span class="tdhud-growth-marker" aria-hidden="true"></span></div><ol class="tdhud-ticks" aria-label="Power milestones">'+milestones.map((v,i)=>'<li data-tdhud-milestone="'+v+'" class="'+(options.milestones||i===0||i===milestones.length-1||v===100?'':'tdhud-minor')+'" style="left:'+logp(v)*100+'%">'+esc(powerText(v))+'</li>').join('')+'</ol><div class="tdhud-next"><span class="tdhud-growth-next"></span><span>'+esc(powerText(growthMin))+' → '+esc(powerText(growthMax))+'</span></div>'),
      weapons:panel('weapons','Equipment','hammer','<div class="tdhud-weapons" role="group" aria-label="Equipment slots"></div><p class="tdhud-hint tdhud-sub" style="margin:12px 0 0">Tap to equip, or drop an inventory item onto a slot.</p>'),
      mission:panel('mission','Active mission','mission','<div class="tdhud-mission"></div>'),
      toasts:panel('toasts','Loot recovered','crate','<div class="tdhud-toasts"></div><div class="tdhud-actions"><button type="button" class="tdhud-btn tdhud-pause" aria-pressed="false">Pause notifications</button></div>'),
      inventory:panel('inventory','Inventory','battery','<p class="tdhud-hint" id="'+id+'-help">Tap or click to inspect. Drag to reorder; on touch, hold then drag. Arrow keys, Home and End navigate. M picks up or moves an item; Escape cancels.</p><div class="tdhud-inventory-body"><div><div class="tdhud-grid" role="listbox" aria-labelledby="'+id+'-inventory" aria-describedby="'+id+'-help"></div><div class="tdhud-actions"><button type="button" class="tdhud-btn tdhud-move" aria-pressed="false">'+icon('move')+'Move selected</button><button type="button" class="tdhud-btn tdhud-equip">Equip selected</button></div></div><div class="tdhud-detail"></div></div>','<span class="tdhud-count tdhud-inventory-count"></span>')
    };
    function logp(v){return clamp(Math.log(Math.max(v,growthMin)/growthMin)/Math.log(growthMax/growthMin),0,1);}
    let markup;
    if(options.layout==='flat' || options.components && options.components.length<=2) {
      markup='<div class="tdhud-col">'+components.filter(c=>parts[c]).map(c=>parts[c]).join('')+'</div>';
    } else {
      const groups=[['vitals','growth'],['mission','toasts'],['weapons']];
      const known=['vitals','growth','mission','toasts','weapons','inventory'];
      markup='<div class="tdhud-layout">'+groups.map(g=>{const s=g.filter(has).map(c=>parts[c]).join('');return s?'<div class="tdhud-col">'+s+'</div>':'';}).join('')+'<div class="tdhud-grid-wide">'+(has('inventory')?parts.inventory:'')+'</div></div>';
    }
    root.innerHTML=markup+'<div class="tdhud-sr tdhud-live" role="status" aria-live="polite" aria-atomic="true"></div><div class="tdhud-sr tdhud-live-toast" role="status" aria-live="polite" aria-atomic="true"></div><div class="tdhud-sr tdhud-live-mission" role="status" aria-live="polite" aria-atomic="true"></div>';
    const $=s=>root.querySelector(s);
    const $$=s=>Array.from(root.querySelectorAll(s));
    function announce(message,channel='.tdhud-live') {
      const el=$(channel); if(!el)return;
      // Separate text nodes allow repeated identical announcements.
      el.replaceChildren(document.createTextNode(message));
    }
    function emit(type,detail,cb) {
      root.dispatchEvent(new CustomEvent('tdhud:'+type,{bubbles:true,detail}));
      if(typeof options[cb]==='function') options[cb](detail);
    }
    function setVital(k,value,max) {
      const old=state[k];
      const m=Math.max(.0001,num(max,old.max));
      const v=clamp(num(value,old.value),0,m);
      state[k]={value:v,max:m};
      const p=v/m;
      let level='normal';
      if(k==='heat'){if(p>=thresholds.heatCritical)level='critical';else if(p>=thresholds.heatWarning)level='warning';}
      else{if(p<=thresholds.critical)level='critical';else if(p<=thresholds.warning)level='warning';}
      const previous=old.level;
      state[k].level=level;
      const label={health:'Health',uptime:'Site uptime',heat:'Heat'}[k];
      const text=level==='critical'?(k==='heat'?'Critical — overheating':'Critical — '+label.toLowerCase()+' low'):level==='warning'?(k==='heat'?'Warning — running hot':'Warning — '+label.toLowerCase()+' reduced'):({health:'Stable',uptime:'Online',heat:'Nominal'}[k]);
      const el=$('[data-tdhud-vital="'+k+'"]');
      if(el){
        el.classList.toggle('tdhud-warning',level==='warning');
        el.classList.toggle('tdhud-critical',level==='critical');
        el.dataset.tdhudState=level;
        el.querySelector('.tdhud-value').innerHTML=esc(+v.toFixed(1))+' <small>/ '+esc(+m.toFixed(1))+(k==='uptime'?'%':'')+'</small>';
        const bar=el.querySelector('.tdhud-track');
        bar.setAttribute('aria-valuemax',String(m));bar.setAttribute('aria-valuenow',String(v));
        bar.setAttribute('aria-valuetext',(+v.toFixed(1))+' of '+(+m.toFixed(1))+'. '+text);
        bar.style.setProperty('--tdhud-p',String(p));
        el.querySelector('.tdhud-status').innerHTML=(level==='normal'?'':icon('warning'))+esc(text);
      }
      if(previous && previous!==level) announce(label+': '+text+'.');
      return api;
    }
    function setGrowth(value) {
      const v=clamp(num(value,state.growth),growthMin,growthMax);
      const actual=Math.max(0,num(value,state.growth));
      state.growth=actual>=0&&actual<growthMin?actual:v;
      const p=logp(v), f=formatPower(state.growth);
      const rail=$('.tdhud-growth-rail');
      if(rail){
        $('.tdhud-growth-number').textContent=f.n;
        $('.tdhud-growth-unit').textContent=f.u;
        rail.style.setProperty('--tdhud-p',String(p));
        rail.setAttribute('aria-valuenow',String(v));
        rail.setAttribute('aria-valuetext',powerText(state.growth)+' of '+powerText(growthMax)+(state.growth<growthMin?'; below the '+powerText(growthMin)+' starting milestone':''));
        $$('[data-tdhud-milestone]').forEach(t=>t.classList.toggle('tdhud-reached',v>=Number(t.dataset.tdhudMilestone)));
        const next=milestones.find(m=>m>v);
        $('.tdhud-growth-next').innerHTML=next?'Next milestone: <b>'+esc(powerText(next))+'</b>':'<b>Maximum capacity reached</b>';
      }
      return api;
    }
    function validSlot(i){return Number.isInteger(i)&&i>=0&&i<state.weapons.length;}
    function cooldownLeft(i){
      const c=cooldowns[i];
      return c.end?Math.max(0,(c.end-Date.now())/1000):c.remaining;
    }
    function refreshCooldowns(){
      $$('.tdhud-weapon').forEach(el=>{
        const i=Number(el.dataset.tdhudWeapon), item=state.weapons[i];
        const c=cooldowns[i], left=cooldownLeft(i);
        el.style.setProperty('--tdhud-cd',String(left>0&&c.total>0?clamp(left/c.total,0,1):0));
        el.classList.toggle('tdhud-cooling',left>0);
        const s=el.querySelector('.tdhud-equipment-state');
        const status=!item?'Empty':left>0?'Cooldown '+left.toFixed(1)+' s':'Ready';
        const detail=item&&item.ammo!=null?' · '+item.ammo:'';
        const text=(state.equipped===i&&item?'Equipped · ':'')+status+detail;
        if(s.textContent!==text)s.textContent=text;
        s.classList.toggle('tdhud-cdtext',left>0);
      });
    }
    function renderWeapons(){
      const box=$('.tdhud-weapons'); if(!box)return;
      const active=document.activeElement;
      const focus=active&&box.contains(active)?Number(active.dataset.tdhudWeapon):-1;
      box.innerHTML=state.weapons.map((item,i)=>{
        const r=item?rarity(item.rarity):'common';
        return '<button type="button" class="tdhud-weapon tdhud-'+r+'" data-tdhud-weapon="'+i+'" aria-pressed="'+(state.equipped===i)+'" aria-keyshortcuts="'+esc(state.hotkeys[i])+'"><span class="tdhud-weapon-art">'+icon(item?item.icon:'crate')+'<span class="tdhud-cooldown" aria-hidden="true"></span></span><span class="tdhud-weapon-info"><span class="tdhud-weapon-name">'+esc(item?item.name:'Empty slot')+'</span><span class="tdhud-sub tdhud-equipment-state"></span>'+(item?badge(r):'')+'</span><kbd class="tdhud-key">'+esc(state.hotkeys[i])+'</kbd></button>';
      }).join('');
      refreshCooldowns();
      if(focus>=0){const b=box.querySelector('[data-tdhud-weapon="'+focus+'"]');if(b)b.focus({preventScroll:true});}
      // Cooldown overlays sit above the icon; restore readability by using a translucent overlay.
    }
    function syncTimer(){
      const running=cooldowns.some(c=>c.end>Date.now());
      if(running&&!cooldownTimer&&!destroyed){
        cooldownTimer=setInterval(()=>{
          cooldowns.forEach(c=>{if(c.end&&c.end<=Date.now()){c.end=0;c.remaining=0;}});
          refreshCooldowns();
          if(!cooldowns.some(c=>c.end)){clearInterval(cooldownTimer);cooldownTimer=null;}
        },100);
      }else if(!running&&cooldownTimer){clearInterval(cooldownTimer);cooldownTimer=null;}
    }
    function setWeapon(i,item){
      if(!validSlot(i))return api;
      state.weapons[i]=item?Object.assign({},item):null;
      cooldowns[i]={remaining:0,total:0,end:0};
      renderWeapons();syncTimer();return api;
    }
    function startCooldown(i,seconds){
      if(!validSlot(i)||!state.weapons[i])return api;
      const s=Math.max(0,num(seconds));
      cooldowns[i]={remaining:s,total:s,end:s>0?Date.now()+s*1000:0};
      refreshCooldowns();syncTimer();return api;
    }
    // Manual cooldown: the game supplies remaining and total seconds.
    function setCooldown(i,remaining,total){
      if(!validSlot(i))return api;
      const r=Math.max(0,num(remaining));
      cooldowns[i]={remaining:r,total:Math.max(r,num(total,r)),end:0};
      refreshCooldowns();syncTimer();return api;
    }
    function equip(i,notify=true){
      if(!validSlot(i)||!state.weapons[i])return api;
      state.equipped=i;
      $$('.tdhud-weapon').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tdhudWeapon)===i)));
      refreshCooldowns();
      if(notify)emit('equip',{slot:i,item:state.weapons[i]},'onEquip');
      return api;
    }
    function use(i=state.equipped){
      if(!validSlot(i)||!state.weapons[i]||cooldownLeft(i)>0)return false;
      emit('use',{slot:i,item:state.weapons[i]},'onUse');
      if(num(state.weapons[i].cooldown)>0)startCooldown(i,state.weapons[i].cooldown);
      return true;
    }
    function columns(){
      const g=$('.tdhud-grid');if(!g)return 1;
      return Math.max(1,getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length);
    }
    function renderInventory(focus=false){
      if(!has('inventory'))return;
      const g=$('.tdhud-grid');
      const hadFocus=focus||root.contains(document.activeElement)&&g.contains(document.activeElement);
      const tab=state.selected>=0&&state.selected<state.items.length?state.selected:0;
      g.innerHTML=state.items.map((item,i)=>{
        const r=item?rarity(item.rarity):'common';
        const label='Slot '+(i+1)+': '+(item?item.name+', '+cap(r)+(num(item.qty,1)>1?', quantity '+item.qty:'') : 'Empty');
        return '<div role="option" class="tdhud-cell '+(item?'tdhud-'+r:'tdhud-empty')+(pick===i?' tdhud-picked':'')+'" data-tdhud-index="'+i+'" aria-label="'+esc(label)+'" aria-selected="'+(state.selected===i)+'" tabindex="'+(i===tab?'0':'-1')+'">'+(item?(state.selected===i?icon('check','tdhud-selected-mark'):'')+(num(item.qty,1)>1?'<span class="tdhud-qty" aria-hidden="true">×'+esc(item.qty)+'</span>':'')+icon(item.icon,'tdhud-cell-icon')+'<span class="tdhud-cell-name" aria-hidden="true">'+esc(item.name)+'</span><span aria-hidden="true">'+badge(r)+'</span>':'<span class="tdhud-cell-name" aria-hidden="true">Empty</span>')+'</div>';
      }).join('');
      const item=state.items[state.selected]||null;
      $('.tdhud-detail').innerHTML=cardHTML(item);
      $('.tdhud-inventory-count').textContent=state.items.filter(Boolean).length+' / '+state.items.length+' slots';
      const move=$('.tdhud-move');
      move.disabled=!item&&pick<0;
      move.setAttribute('aria-pressed',String(pick>=0));
      move.innerHTML=icon('move')+(pick>=0?'Cancel move':'Move selected');
      $('.tdhud-equip').disabled=!item||item.equippable===false;
      if(hadFocus){const c=g.children[tab];if(c)c.focus({preventScroll:true});}
    }
    function setInventory(items,capacity){
      const arr=Array.isArray(items)?items:[];
      const n=Math.max(arr.length,Math.floor(num(capacity,state.items.length)),1);
      state.items=Array.from({length:n},(_,i)=>arr[i]?Object.assign({},arr[i]):null);
      pick=-1;
      if(state.selected>=state.items.length)state.selected=-1;
      renderInventory();return api;
    }
    function select(i,focus=false,notify=true){
      if(!Number.isInteger(i)||i<-1||i>=state.items.length)return api;
      state.selected=i;renderInventory(focus);
      if(notify)emit('select',{index:i,item:state.items[i]||null},'onSelect');
      return api;
    }
    function move(from,to,focus=false){
      if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=state.items.length||to>=state.items.length||!state.items[from])return api;
      if(from!==to){
        [state.items[from],state.items[to]]=[state.items[to],state.items[from]];
        emit('move',{from,to,items:state.items.slice()},'onMove');
      }
      pick=-1;select(to,focus);
      announce((state.items[to]?state.items[to].name:'Item')+' moved to slot '+(to+1)+'.');
      return api;
    }
    function equipInventory(index,slot=state.equipped){
      const item=state.items[index];
      if(!item||item.equippable===false||!validSlot(slot))return false;
      setWeapon(slot,item);equip(slot);
      announce(item.name+' equipped in slot '+state.hotkeys[slot]+'.');
      return true;
    }
    function togglePick(){
      if(pick>=0){pick=-1;announce('Move cancelled.');}
      else if(state.items[state.selected]){pick=state.selected;announce('Choose a destination slot. Escape cancels.');}
      renderInventory(true);
    }
    function activateCell(i,focus=false){
      if(pick>=0){if(pick===i){pick=-1;select(i,focus);}else move(pick,i,focus);}
      else select(i,focus);
    }

    function setMission(m){
      const prev=state.mission;
      state.mission=m?JSON.parse(JSON.stringify(m)):null;
      const box=$('.tdhud-mission');
      const objectives=(state.mission&&state.mission.objectives||[]).map(o=>{
        const target=Math.max(1,num(o.target,1));
        const current=clamp(num(o.current,o.done?target:0),0,target);
        const done=o.done!=null?!!o.done:current>=target;
        return Object.assign({},o,{current:done?target:current,target,done});
      });
      const p=objectives.length?objectives.reduce((a,o)=>a+(o.done?1:o.current/o.target),0)/objectives.length:0;
      const pct=Math.round(p*100);
      if(box){
        if(!state.mission)box.innerHTML='<p class="tdhud-sub">No active mission.</p>';
        else box.innerHTML='<h3 class="tdhud-mission-name">'+esc(state.mission.title)+'</h3>'+(state.mission.description?'<p class="tdhud-hint">'+esc(state.mission.description)+'</p>':'')+
        '<div class="tdhud-progress-label"><span>'+objectives.filter(o=>o.done).length+' of '+objectives.length+' objectives</span><b>'+pct+'%</b></div>'+
        '<div class="tdhud-track" style="--tdhud-accent:var(--tdhud-amber);--tdhud-p:'+p+'" role="progressbar" aria-label="Mission progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span class="tdhud-fill"></span></div>'+
        '<ul class="tdhud-objectives">'+objectives.map(o=>'<li class="tdhud-objective'+(o.done?' tdhud-done':'')+'"><span class="tdhud-check" aria-hidden="true">'+(o.done?icon('check'):'')+'</span><div class="tdhud-objective-body"><span class="tdhud-objective-text"><span class="tdhud-sr">'+(o.done?'Completed: ':'Incomplete: ')+'</span>'+esc(o.text)+(o.optional?' (optional)':'')+'</span>'+(num(o.target,1)>1?'<span class="tdhud-sub">'+esc(o.current)+' / '+esc(o.target)+'</span><div class="tdhud-track" role="progressbar" aria-label="'+esc(o.text)+'" aria-valuemin="0" aria-valuemax="'+o.target+'" aria-valuenow="'+o.current+'"><span class="tdhud-fill" style="--tdhud-p:'+o.current/o.target+'"></span></div>':'')+'</div></li>').join('')+'</ul>'+
        (state.mission.reward?'<div class="tdhud-reward">'+icon('core')+'<span>Reward: '+esc(state.mission.reward)+'</span></div>':'');
      }
      if(JSON.stringify(prev)!==JSON.stringify(state.mission)){
        announce(state.mission?'Mission '+state.mission.title+'. '+pct+' percent. '+objectives.map(o=>o.text+': '+(o.done?'completed':o.current+' of '+o.target)).join('. '):'No active mission.','.tdhud-live-mission');
      }
      return api;
    }

    const toastBox=$('.tdhud-toasts');
    if(toastBox&&options.floatingToasts){
      // Fixed children are constrained by container containment; disable containment only when requested.
      root.style.containerType='normal';
    }
    function floatingMount(){
      // A separate wrapper avoids containment and lets notifications float above the game.
      if(!toastBox||!options.floatingToasts)return;
    }
    floatingMount();

    function paused(){return toastPaused||toastHover||toastFocus;}
    function toast(data){
      if(typeof data==='string')data={name:data};
      data=data||{};
      const qty=Math.max(1,num(data.qty,1));
      const r=rarity(data.rarity);
      const key=data.id!=null?String(data.id):String(data.name||'Loot')+'|'+r;
      const duration=Math.max(500,num(data.duration,num(options.toastDuration,4500)));
      let t=toasts.find(t=>t.key===key);
      if(t){
        t.qty+=qty;t.remaining=duration;t.last=Date.now();
      }else{
        t={tid:++toastSeq,key,qty,name:String(data.name||'Loot'),icon:data.icon||'crate',rarity:r,remaining:duration,last:Date.now()};
        toasts.push(t);
        const max=Math.max(1,num(options.maxToasts,4));
        while(toasts.length>max)toasts.shift();
      }
      renderToasts();ensureToastTimer();
      announce('Picked up '+data.name+' ×'+qty+', '+cap(r)+'.','.tdhud-live-toast');
      return t.tid;
    }
    let toastTimer=null;
    let floatingRoot=null;
    const toastHost=(()=>{
      if(!options.floatingToasts)return toastBox;
      floatingRoot=document.createElement('div');
      floatingRoot.className='tdhud tdhud-floating';
      floatingRoot.style.containerType='normal';
      floatingRoot.innerHTML='<div class="tdhud-toasts"></div>';
      document.body.appendChild(floatingRoot);
      const panel=$('.tdhud-panel-toasts');if(panel)panel.hidden=true;
      return floatingRoot.firstElementChild;
    })();
    function renderToasts(){
      if(!toastHost)return;
      const active=document.activeElement;
      const focused=active&&toastHost.contains(active)?active.closest('[data-tdhud-toast]')?.dataset.tdhudToast:null;
      toastHost.innerHTML=toasts.length?toasts.map(t=>'<div class="tdhud-toast tdhud-'+t.rarity+'" data-tdhud-toast="'+t.tid+'"><span class="tdhud-toast-icon">'+icon(t.icon)+'</span><div class="tdhud-toast-body"><b>'+esc(t.name)+' ×'+esc(t.qty)+'</b>'+badge(t.rarity)+'</div><button type="button" class="tdhud-btn tdhud-dismiss" data-tdhud-dismiss="'+t.tid+'" aria-label="Dismiss '+esc(t.name)+' notification">'+icon('close')+'</button></div>').join(''):(options.floatingToasts?'':'<div class="tdhud-toast-placeholder">No recent pickups.</div>');
      if(focused){
        const b=toastHost.querySelector('[data-tdhud-dismiss="'+focused+'"]')||toastHost.querySelector('button')||root.querySelector('.tdhud-pause');
        if(b)b.focus({preventScroll:true});
      }
    }
    function ensureToastTimer(){
      if(toastTimer||destroyed||!toasts.length)return;
      toasts.forEach(t=>t.last=Date.now());
      toastTimer=setInterval(()=>{
        const now=Date.now();let changed=false;
        for(let i=toasts.length-1;i>=0;i--){
          const t=toasts[i],dt=Math.max(0,now-t.last);t.last=now;
          if(!paused()&&!document.hidden)t.remaining-=dt;
          if(t.remaining<=0){toasts.splice(i,1);changed=true;}
        }
        if(changed)renderToasts();
        if(!toasts.length){clearInterval(toastTimer);toastTimer=null;}
      },200);
    }
    function dismissToast(tid){
      const i=toasts.findIndex(t=>t.tid===tid);
      if(i>=0){toasts.splice(i,1);renderToasts();}
      return api;
    }
    function clearToasts(){toasts.length=0;toastFocus=false;renderToasts();if(toastTimer)clearInterval(toastTimer);toastTimer=null;return api;}

    const cleanups=[];
    function on(el,type,fn,opts){if(!el)return;el.addEventListener(type,fn,opts);cleanups.push(()=>el.removeEventListener(type,fn,opts));}

    on(root,'click',e=>{
      if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();return;}
      const cell=e.target.closest('[data-tdhud-index]');
      if(cell&&root.contains(cell)){activateCell(Number(cell.dataset.tdhudIndex));return;}
      const w=e.target.closest('[data-tdhud-weapon]');
      if(w&&root.contains(w)){equip(Number(w.dataset.tdhudWeapon));return;}
      if(e.target.closest('.tdhud-move')){togglePick();return;}
      if(e.target.closest('.tdhud-equip')){equipInventory(state.selected);return;}
      if(e.target.closest('.tdhud-pause')){
        toastPaused=!toastPaused;const b=$('.tdhud-pause');
        b.setAttribute('aria-pressed',String(toastPaused));
        b.textContent=toastPaused?'Resume notifications':'Pause notifications';
      }
    });
    if(toastHost){
      on(toastHost,'click',e=>{const b=e.target.closest('[data-tdhud-dismiss]');if(b)dismissToast(Number(b.dataset.tdhudDismiss));});
      on(toastHost,'pointerenter',()=>toastHover=true);
      on(toastHost,'pointerleave',()=>toastHover=false);
      on(toastHost,'focusin',()=>toastFocus=true);
      on(toastHost,'focusout',e=>{if(!e.relatedTarget||!toastHost.contains(e.relatedTarget))toastFocus=false;});
    }
    on(root,'keydown',e=>{
      const cell=e.target.closest('[data-tdhud-index]');
      if(!cell)return;
      const i=Number(cell.dataset.tdhudIndex), n=state.items.length;
      let next=i;
      switch(e.key){
        case 'ArrowRight':next=Math.min(n-1,i+1);break;
        case 'ArrowLeft':next=Math.max(0,i-1);break;
        case 'ArrowDown':next=Math.min(n-1,i+columns());break;
        case 'ArrowUp':next=Math.max(0,i-columns());break;
        case 'Home':next=0;break;
        case 'End':next=n-1;break;
        case 'Enter':case ' ':e.preventDefault();activateCell(i,true);return;
        case 'm':case 'M':e.preventDefault();if(pick<0){state.selected=i;togglePick();}else activateCell(i,true);return;
        case 'Escape':if(pick>=0){e.preventDefault();pick=-1;renderInventory(true);announce('Move cancelled.');}return;
        default:return;
      }
      e.preventDefault();
      if(pick>=0){
        // While moving, navigate without changing the picked-up source.
        Array.from($('.tdhud-grid').children).forEach((c,j)=>c.tabIndex=j===next?0:-1);
        $('.tdhud-grid').children[next].focus();
      }else select(next,true);
    });

    // Pointer dragging: mouse starts after a small movement; touch starts after a hold.
    function clearDrop(){$$('.tdhud-dragover').forEach(e=>e.classList.remove('tdhud-dragover'));}
    function dropTarget(x,y){
      const el=document.elementFromPoint(x,y);
      if(!el)return null;
      const t=el.closest('[data-tdhud-index],[data-tdhud-weapon]');
      return t&&root.contains(t)?t:null;
    }
    function beginDrag(){
      if(!pointer||pointer.dragging)return;
      pointer.dragging=true;
      const ghost=document.createElement('div');
      ghost.className='tdhud-ghost';
      ghost.setAttribute('aria-hidden','true');
      ghost.innerHTML=icon(state.items[pointer.from].icon);
      const holder=document.createElement('div');
      holder.className='tdhud tdhud-ghost-holder';
      holder.style.containerType='normal';
      holder.appendChild(ghost);document.body.appendChild(holder);
      pointer.ghost=holder;
      positionGhost(pointer.x,pointer.y);
      pointer.cell.classList.add('tdhud-dragging');
      try{root.setPointerCapture(pointer.id);}catch(_){}
    }
    function positionGhost(x,y){
      if(pointer&&pointer.ghost){pointer.ghost.style.left=(x+10)+'px';pointer.ghost.style.top=(y+10)+'px';}
    }
    function endDrag(cancel=false){
      if(!pointer)return;
      const p=pointer;clearTimeout(p.timer);
      const target=!cancel&&p.dragging?dropTarget(p.x,p.y):null;
      pointer=null;
      if(p.ghost)p.ghost.remove();
      p.cell.classList.remove('tdhud-dragging');clearDrop();
      if(p.dragging){
        suppressClick=true;setTimeout(()=>suppressClick=false,350);
        try{root.releasePointerCapture(p.id);}catch(_){}
        if(target){
          if(target.hasAttribute('data-tdhud-index'))move(p.from,Number(target.dataset.tdhudIndex));
          else equipInventory(p.from,Number(target.dataset.tdhudWeapon));
        }
      }
    }
    on(root,'pointerdown',e=>{
      suppressClick=false;
      if(e.button!==0||pointer)return;
      const cell=e.target.closest('[data-tdhud-index]');
      if(!cell)return;
      const i=Number(cell.dataset.tdhudIndex);if(!state.items[i])return;
      pointer={id:e.pointerId,from:i,cell,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,dragging:false,type:e.pointerType,timer:null};
      if(e.pointerType!=='mouse')pointer.timer=setTimeout(beginDrag,350);
    });
    on(document,'pointermove',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;
      pointer.x=e.clientX;pointer.y=e.clientY;
      const distance=Math.hypot(pointer.x-pointer.startX,pointer.y-pointer.startY);
      if(!pointer.dragging&&distance>8){
        if(pointer.type==='mouse')beginDrag();else{endDrag(true);return;}
      }
      if(pointer&&pointer.dragging){
        e.preventDefault();positionGhost(pointer.x,pointer.y);clearDrop();
        const t=dropTarget(pointer.x,pointer.y);if(t)t.classList.add('tdhud-dragover');
      }
    });
    on(document,'pointerup',e=>{if(pointer&&e.pointerId===pointer.id){pointer.x=e.clientX;pointer.y=e.clientY;endDrag(false);}});
    on(document,'pointercancel',e=>{if(pointer&&e.pointerId===pointer.id)endDrag(true);});
    on(root,'touchmove',e=>{if(pointer&&pointer.dragging&&e.cancelable)e.preventDefault();},{passive:false});
    on(root,'contextmenu',e=>{if(e.target.closest('[data-tdhud-index]'))e.preventDefault();});

    if(options.hotkeysEnabled){
      on(document,'keydown',e=>{
        if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
        const t=e.target;
        if(t&&t.closest&&t.closest('input,select,textarea,[contenteditable="true"]'))return;
        const i=state.hotkeys.findIndex(k=>k.toLowerCase()===e.key.toLowerCase());
        if(i>=0)equip(i);
      });
    }
    if(options.isolateEvents){
      ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','keydown','keyup','click'].forEach(type=>on(root,type,e=>e.stopPropagation()));
    }
    function setLargeText(enabled){
      root.classList.toggle('tdhud-large',!!enabled);
      if(floatingRoot)floatingRoot.classList.toggle('tdhud-large',!!enabled);
      return api;
    }
    function destroy(){
      if(destroyed)return;
      endDrag(true);destroyed=true;
      if(cooldownTimer)clearInterval(cooldownTimer);
      if(toastTimer)clearInterval(toastTimer);
      cleanups.forEach(fn=>fn());
      if(floatingRoot)floatingRoot.remove();
      root.innerHTML='';root.className=originalClass;root.style.containerType='';
      instances.delete(api);if(primary===api)primary=null;
    }
    const api={
      element:root,setHealth:(v,m)=>setVital('health',v,m),setUptime:(v,m)=>setVital('uptime',v,m),setHeat:(v,m)=>setVital('heat',v,m),
      setGrowth,setWeapon,setWeapons(list){state.weapons.forEach((_,i)=>setWeapon(i,(list||[])[i]||null));return api;},
      startCooldown,setCooldown,equip:i=>equip(i),use,setInventory,select:i=>select(i),move:(a,b)=>move(a,b),
      setMission,toast,dismissToast,clearToasts,setLargeText,destroy,
      getState:()=>JSON.parse(JSON.stringify(state))
    };
    instances.add(api);
    setVital('health',100);setVital('uptime',100);setVital('heat',0);
    setGrowth(growthMin);renderWeapons();renderInventory();renderToasts();
    if(has('mission'))$('.tdhud-mission').innerHTML='<p class="tdhud-sub">No active mission.</p>';
    return api;
  }
  function main(){
    if(!primary){
      let el=document.querySelector('[data-tdhud]');
      if(!el){el=document.createElement('div');document.body.appendChild(el);}
      primary=create(el);
    }
    return primary;
  }
  const TDHUD={
    create,renderCard,icon,
    init(target,options){if(primary)primary.destroy();primary=create(target||document.querySelector('[data-tdhud]'),options);return primary;}
  };
  ['setHealth','setUptime','setHeat','setGrowth','setWeapon','setWeapons','startCooldown','setCooldown','equip','use','setInventory','select','move','setMission','toast','dismissToast','clearToasts','setLargeText','getState','destroy'].forEach(k=>{
    TDHUD[k]=(...args)=>main()[k](...args);
  });
  global.TDHUD=TDHUD;
})(window);
