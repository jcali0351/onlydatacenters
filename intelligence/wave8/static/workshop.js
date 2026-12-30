'use strict';
(()=>{
const data=JSON.parse(document.getElementById('inventory').textContent);
const {skus,vendors,rates,photos,categories}=data;
const url=new URL(location.href),p=url.searchParams,path=url.pathname,tail=path.split('/').pop();
const byId=new Map(skus.map(x=>[x.sku_id,x]));
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const E=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cash=n=>n==null?'Quote required':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const number=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const spec=r=>JSON.parse(r.specs_json);
const photo=r=>photos.find(x=>x.sku_id===r.sku_id);
const price=r=>rates.find(x=>x.sku_id===r.sku_id&&x.comparable);
const channel=q=>({OEM_DIRECT:'OEM direct',AUTHORIZED_DISTI:'Authorized distributor',GSA_PUBLIC_CONTRACT:'Public contract',
 SECONDARY_MARKET:'Secondary market',MW_BUDGETARY_BAND:'Budgetary band'})[q.channel_type]||'Unknown source';
const quoteValue=(q,n=1)=>{
 if(!q||q.availability_status==='quote_only_oem'||q.price_low_usd<=0)return 'Quote required';
 const value=v=>q.currency_code==='USD'?cash(n*v):number(n*v)+' '+E(q.currency_code);
 if(q.price_high_usd!=null&&q.price_high_usd<q.price_low_usd)return 'Check price range';
 return value(q.price_low_usd)+(q.price_high_usd>q.price_low_usd?' – '+value(q.price_high_usd):'');
};
function pricing(rows){
 if(!rows.length)return '<p>Supplier quote required.</p><p>Lead time unconfirmed.</p>';
 return '<div class="offers8" tabindex="0" role="region" aria-label="Seller offers"><table><thead><tr><th>Seller &amp; channel</th><th>Price &amp; basis</th><th>Lead time</th><th>Checked</th></tr></thead><tbody>'+
 rows.map(q=>'<tr><th scope="row"><a href="'+E(q.outbound_url)+'">'+E(q.vendor_name)+' ↗</a><br><small>'+channel(q)+'</small></th><td>'+
 quoteValue(q)+'<br><small>'+({per_unit:'per unit',per_rack:'per rack',per_kw:'per kW',per_mva:'per MVA',per_meter:'per meter'})[q.price_unit_basis]+
 (q.comparable?'':' · excluded from subtotal')+'</small></td><td>'+(q.est_lead_time_weeks==null?'Unconfirmed':E(q.est_lead_time_weeks)+' wk')+
 '</td><td>'+E(q.verified_at_utc.slice(0,10))+'</td></tr>').join('')+'</tbody></table></div>';
}
const label=r=>r.part_number||r.sku_name;
const cat=k=>categories[k];
const ref=r=>'/tech/hardware/'+r.sku_id;
const main=$('main');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('odc.'+k))??d}catch{return d}};
const persist=(k,v)=>{try{localStorage.setItem('odc.'+k,JSON.stringify(v))}catch{}};
let basket=read('parts',{}),pins=read('pins',[]),mode=read('layout','grid');
if(!Array.isArray(pins))pins=[];
pins=pins.filter(k=>byId.has(k)).slice(0,4);
const clamp=n=>Math.min(10000,Math.max(1,Math.trunc(Number(n)||1)));
if(!basket||typeof basket!=='object')basket={};
basket=Object.fromEntries(Object.entries(basket).filter(([k])=>byId.has(k)).slice(0,64).map(([k,v])=>[k,clamp(v)]));
if(p.has('bom'))basket=Object.fromEntries(p.get('bom').split(',').slice(0,64).map(s=>s.split(':')).filter(([k])=>byId.has(k)).map(([k,v])=>[k,clamp(v)]));
if(byId.has(p.get('add'))){
 const k=p.get('add');basket[k]=clamp((basket[k]||0)+clamp(p.get('qty')));
 persist('parts',basket);history.replaceState(null,'',path)
}
function saveFile(name,type,body){
 const u=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
function draw(r){
 const item=photo(r),s=spec(r);
 if(item)return '<img width="480" height="69" src="'+E(item.local_webp_thumb)+'" alt="'+E(r.sku_name)+'">';
 const cable=s.length_m;
 const n=r.category_slug==='enclosure_floor'?9:r.category_slug==='compute_rack'?8:0;
 const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
 const shell=n?`<g transform="translate(87 22)"><path fill="#0d3046" d="M0 0l48 10v88L0 87z"/><path fill="#0b2038" d="M48 10l26-13v88L48 98z"/><path d="M0 0l25-13 49 10-26 13z" fill="#1e5266"/><g transform="skewY(12)">${repeat(n,i=>'<path d="M4 '+(5+i*9)+'h39v6H4z" fill="'+(n===8?'#144569':'none')+'"/>'+(n===8?'<circle fill="#62ffdb" cx="37" cy="'+(8+i*9)+'" r="1"/>':''))}</g></g>`:
 cable?`<g stroke-width="3"><path d="M42 91Q8 38 100 28C253 5 197 110 101 100S24 32 117 35 236 87 145 95 51 59 72 54L172 67"/><path d="M19 78l31 7-3 13-31-7zM171 60l33 5-2 14-33-5z" fill="#22627e"/></g>`:
 r.category_slug==='network_optics'?`<g transform="translate(15 10)"><path fill="#1a5067" d="M25 65L151 9l46 13L71 79Z"/><path fill="#0f304c" d="M25 65v19l46 15 126-57V22L71 79ZM71 79v20"/><path d="M31 72l34 10v9L31 80ZM127 23l39 11M118 27l39 11M109 31l39 11"/><path d="M81 84l105-47" stroke="#38eaca"/></g>`:
 `<g transform="translate(55 36)"><path d="M0 0h116v57H0z" fill="#123752"/><path d="M116 0l17-12v58l-17 11M0 0l17-12h116"/>${repeat(3,i=>'<circle cx="'+(21+36*i)+'" cy="28" r="14"/><circle cx="'+(21+36*i)+'" cy="28" r="4"/>')}</g>`;
 return '<svg aria-hidden="true" viewBox="0 0 238 128" stroke="#77daff" stroke-width="1" fill="none">'+shell+'</svg>'
}
function values(r){
 const s=spec(r);
 return Object.entries({'Power':r.power_kw!=null?r.power_kw+' kW':null,'Cooling':s.cooling,'Input':r.voltage_bus,'Rack units':r.rack_u_height,
 'Height':r.height_mm&&r.height_mm+' mm','Width':r.width_mm&&r.width_mm+' mm','Depth':r.depth_mm&&r.depth_mm+' mm',
 'Rated cooling':r.cooling_capacity_kw&&r.cooling_capacity_kw+' kW','Mass':r.weight_kg&&r.weight_kg+' kg',
 'Form':s.form,'Rate':s.rate_gbps&&s.rate_gbps+' Gb/s','Reach':s.reach_m&&s.reach_m+' m','Length':s.length_m&&s.length_m+' m','Type':s.type,
 'Output ceiling':s.output_kw_max&&s.output_kw_max+' kW','Power rating':s.nameplate_kw&&s.nameplate_kw+' kW','Ports':s.ports,
 'Max. equipment':s.max_equipment_mm&&s.max_equipment_mm+' mm','Lead time':r.lead_time_weeks_low&&r.lead_time_weeks_low+' wk'}).filter(([_,v])=>v!=null)
}
const actions=r=>'<div class="tools8"><button data-pin="'+r.sku_id+'">Compare</button><button class="add8" data-add="'+r.sku_id+'">+ BOM</button><button type="button" class="odc-pin" data-workbench="'+r.sku_id+'">+ Pin to Workbench</button></div>';
function update(){
 $('#basket8').textContent='Bill of materials · '+Object.keys(basket).length;
 $('#duel8').textContent='Compare · '+pins.length;
 for(const b of all('[data-pin]')){const on=pins.includes(b.dataset.pin);b.textContent=on?'Pinned ✓':'Compare';b.setAttribute('aria-pressed',on)}
 for(const b of all('[data-add]'))b.textContent=basket[b.dataset.add]?'In BOM · '+basket[b.dataset.add]:'＋ BOM'
}
const isIndex=path==='/tech/hardware',legacy=isIndex&&(p.has('id')||p.has('racks'));
if(isIndex&&!legacy){
 const start=$('.form.six');
 if(start){let el=start;while(el){const next=el.nextElementSibling;el.remove();el=next}}
 $('main .intro p').textContent='Search equipment specifications, inspect dimensions and build a bill of materials. Rack power values are planning estimates.'
}else if(!legacy)main.replaceChildren();
main.insertAdjacentHTML('afterbegin','<div class="strip8"><a href="/tech/hardware">Hardware</a><a href="/tech/vendors">Vendors</a><a href="/tech/hardware?racks=1">Rack studies</a><a href="/tech/hardware/compare" id="duel8">Compare</a><a href="/tools/bom-studio" id="basket8">Bill of materials</a></div>');
if(!legacy)main.insertAdjacentHTML('beforeend','<section id="workshop"></section>');
const area=$('#workshop');
const out=s=>area.innerHTML=s;
const stage=r=>'<div class="figure8">'+draw(r)+'<small>'+(photo(r)?'Field photograph':'Category illustration')+'</small></div>';
const facts=r=>values(r).map(([k,v])=>'<div><dt>'+E(k)+'</dt><dd>'+E(v)+'</dd></div>').join('');
let offset=0,serial=0;
function list(){
 out('<div class="filter8"><input id="lookup8" aria-label="Search part numbers" placeholder="Search a manufacturer or part number" type="search" maxlength="100"><select id="category8" aria-label="Equipment category"><option value="">All equipment</option>'+Object.entries(categories).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><button id="layout8">Spec table</button></div><div class="status8" aria-live="polite" id="count8"></div><div id="rows8"></div><div class="tools8"><button id="prev8">← Previous</button><button id="next8">Next →</button></div>');
 const box=$('#lookup8');box.value=p.get('q')||'';
 if(Object.hasOwn(categories,p.get('category')))$('#category8').value=p.get('category');
 async function show(){
  const seq=++serial;
  try{
   const response=await fetch('/api/v1/foundry/search?'+new URLSearchParams({q:box.value,category:$('#category8').value,offset}));
   if(!response.ok)throw Error();
   const {items,total}=await response.json();
   if(seq!==serial)return;
   const render=()=>{
    if(seq!==serial)return;
    $('#count8').textContent=total?(offset+1)+'–'+(offset+items.length)+' of '+total+' items · '+vendors.length+' suppliers · '+rates.length+' price records · '+photos.length+(photos.length===1?' verified photo':' verified photos'):'No matching parts. Try a shorter identifier.';
    $('#prev8').disabled=offset===0;$('#next8').disabled=offset+24>=total;
    $('#layout8').textContent=mode==='grid'?'Spec table':'Visual cards';
    $('#rows8').className=mode==='grid'?'grid8':'table8';
    $('#rows8').innerHTML=items.map(r=>'<article><a class="product8" data-sku-transition="'+r.sku_id+'" href="'+ref(r)+'">'+(mode==='grid'?stage(r):'')+'<small>'+E(r.vendor_name)+' · '+cat(r.category_slug)+'</small><h2>'+E(r.sku_name)+'</h2></a><dl>'+facts(r)+'</dl><p>'+quoteValue(price(r))+(price(r)?' · '+channel(price(r)):'')+'</p>'+actions(r)+'</article>').join('');
    update()
   };
   if(window.odcReorder)window.odcReorder($('#rows8'),render);else render()
  }catch{$('#count8').textContent='Search is unavailable. Reload to try again.'}
 }
 let timer;
 box.oninput=()=>{offset=0;clearTimeout(timer);timer=setTimeout(show,130)};
 $('#category8').onchange=()=>{offset=0;show()};
 $('#layout8').onclick=()=>{mode=mode==='grid'?'table':'grid';persist('layout',mode);show()};
 for(const [k,j] of [['prev8',-24],['next8',24]])$('#'+k).onclick=()=>{offset+=j;show();area.scrollIntoView()};
 show()
}
function directory(){
 let supplier=vendors.find(v=>v.vendor_id===tail);
 if(supplier){
  out('<small>Manufacturer · '+E(supplier.hq_country_iso2)+'</small><h1 class="odc-vendor-name">'+E(supplier.vendor_name)+'</h1><p><a href="'+E(supplier.official_url)+'">Manufacturer website ↗</a></p><div class="list8">'+skus.filter(r=>r.vendor_id===tail).map(r=>'<a href="'+ref(r)+'">'+E(r.sku_name)+'</a>').join('')+'</div>');return
 }
 out('<h1>Vendor directory</h1><p>Manufacturers with documented parts in this catalog. Filter by headquarters or product line.</p><div class="filter8"><input placeholder="Find supplier" aria-label="Find supplier" id="supplier8"><select aria-label="Category" id="line8"><option value="">All categories</option>'+Object.entries(categories).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><select aria-label="Headquarters" id="hq8"><option value="">All countries</option>'+[...new Set(vendors.map(v=>v.hq_country_iso2))].sort().map(k=>'<option>'+k+'</option>').join('')+'</select></div><div class="list8"></div>');
 const render=()=>$('.list8').innerHTML=vendors.filter(v=>v.vendor_name.toLowerCase().includes($('#supplier8').value.toLowerCase())&&(!$('#hq8').value||v.hq_country_iso2===$('#hq8').value)&&(!$('#line8').value||JSON.parse(v.primary_categories_json).includes($('#line8').value))).map(v=>'<a href="/tech/vendors/'+v.vendor_id+'">'+E(v.vendor_name)+' · '+v.hq_country_iso2+'<br><small>'+skus.filter(r=>r.vendor_id===v.vendor_id).length+' items</small></a>').join('')||'No matching suppliers.';
 $('.filter8').oninput=()=>window.odcReorder?window.odcReorder($('.list8'),render):render();render()
}
function drawing(r){
 if(!r.width_mm||!r.height_mm||!r.depth_mm)return null;
 const w=r.width_mm,d=r.depth_mm,h=r.height_mm;
 const views=[[100,100,w,h,'Front'],[w+400,100,d,h,'Side'],[100,h+400,w,d,'Top']];
 let dxf='0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
 const svg=views.map(([x,y,a,b,name])=>{
  const pts=[[x,-y],[x+a,-y],[x+a,-y-b],[x,-y-b],[x,-y]];
  for(let i=0;i<4;i++){
   const [x1,y1]=pts[i],[x2,y2]=pts[i+1];
   dxf+='0\nLINE\n8\n'+name+'\n10\n'+x1+'\n20\n'+y1+'\n30\n0\n11\n'+x2+'\n21\n'+y2+'\n31\n0\n';
  }
  return `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="none" stroke="#2193bd" stroke-width="6"/><text x="${x}" y="${y+b+86}" font-family="monospace" font-size="57" fill="#218ec4">${name} · ${a}×${b}</text>`
 }).join('');
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(w+d+660)+' '+(h+d+630)+'">'+svg+'</svg>',dxf:dxf+'0\nENDSEC\n0\nEOF\n'}
}
function detail(r){
 const s=spec(r),image=photo(r),cad=drawing(r);
 const stageHTML=image?'<div id="lens8" tabindex="0"><img src="'+image.local_webp_stage+'" alt="'+E(r.sku_name)+'"></div><p>Hold or point to magnify · <a href="'+E(image.source_url)+'">'+E(image.attribution_text)+'</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">License</a></p>':stage(r);
 const ports=s.groups?'<div class="tools8">'+s.groups.map((g,i)=>'<button data-port="'+i+'">'+g+'</button>').join('')+'</div><p id="port8"></p>':'';
 const drawings=cad?'<h2>Envelope · mm</h2>'+cad.svg+'<p>Exterior only. Confirm service access, fittings and clearances with the manufacturer.</p><button id="svg8">Save SVG</button> <button id="dxf8">DXF · mm</button>':'';
 const prices=rates.filter(x=>x.sku_id===tail);
 out('<p><a href="/tech/vendors/'+r.vendor_id+'">'+E(r.vendor_name)+'</a> / '+cat(r.category_slug)+'</p><h1>'+E(r.sku_name)+'</h1><div class="duo8"><div class="diagram8"><div data-sku-transition="'+r.sku_id+'" id="odc-product">'+stageHTML+'</div>'+ports+drawings+'</div><article><h2>Specifications</h2><dl>'+facts(r)+'</dl><p>'+E(s.basis||s.assumptions||'')+'</p><p><a href="'+E(r.datasheet_url)+'">Manufacturer reference ↗</a></p><h2>Price &amp; delivery</h2>'+pricing(prices)+actions(r)+'<p><button id="json8">Download JSON</button></p></article></div>');
 $('#json8').onclick=()=>saveFile(tail+'.json','application/json',JSON.stringify({sku:r,prices,image},null,2));
 if(cad)for(const k of ['svg','dxf'])$('#'+k+'8').onclick=()=>saveFile(tail+'.'+k,k==='svg'?'image/svg+xml':'application/dxf',cad[k]);
 if(image){
  const el=$('#lens8');
  const zoom=e=>{
   const a=el.getBoundingClientRect(),x=100*(e.clientX-a.x)/a.width,y=100*(e.clientY-a.y)/a.height;
   el.style.background='url("'+image.local_webp_loupe+'") '+x+'% '+y+'% / 250% auto no-repeat';
   el.classList.add('zoom8');
  };
  el.onpointermove=el.onpointerdown=zoom;
  el.onpointerleave=el.onpointerup=el.onpointercancel=()=>{el.classList.remove('zoom8');el.style.background=''};
  for(const b of all('[data-port]'))b.onclick=()=>{$('#port8').textContent='Front panel · '+s.groups[b.dataset.port];el.dataset.highlight=b.dataset.port}
 }
}
function dockItems(items,x){
 const racks=items.filter(line=>byId.get(line.sku_id)?.category_slug==='compute_rack');
 const lineKw=racks.length===1?byId.get(racks[0].sku_id).power_kw:null;
 const priced=x.lines.some(line=>line.low_cents!=null);
 const payload=items.length>4?{bom_slug:'local-'+x.sha256}:
   {sku_ids:items.map(i=>i.sku_id),quantities:items.map(i=>i.quantity)};
 window.odcWorkbench.pin('gear',{...payload,total_kw:x.rack_kw||null,rack_kw:lineKw,
   subtotal_usd:priced?x.low_cents/100:null,partial:!x.complete_price});
}
let pinRequest=0;
async function dockPart(id,button){
 const bench=window.odcWorkbench;
 if(!bench||!byId.has(id))return;
 const existing=bench.get().gear;
 if(existing?.bom_slug)return bench.notice('Update the larger bill in BOM Studio, then pin it again.');
 const items=(existing?.sku_ids||[]).map((sku_id,i)=>({sku_id,quantity:existing.quantities[i]}));
 if(items.some(line=>line.sku_id===id))return bench.notice('Already pinned. Change quantities in BOM Studio.');
 if(items.length>=4)return bench.notice('For more than four items, load this selection in BOM Studio and pin the bill.');
 items.push({sku_id:id,quantity:1});
 const request=++pinRequest;
 button.disabled=true;
 try{
  const response=await fetch('/api/v1/foundry/check',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({items,link_m:0,floor:1000,rate:null})});
  if(!response.ok)throw Error();
  const result=await response.json();
  if(request===pinRequest)dockItems(items,result);
 }catch{bench.notice('Unable to check this part. The pinned bill is unchanged.')}
 finally{button.disabled=false}
}
function deliveryRows(x){
 const weeks=x.known_lead_weeks;
 const rows=x.lines.filter(r=>Number.isFinite(r.weeks));
 if(!rows.length)return '<p>Lead times are unavailable for this selection.</p>';
 rows.sort((a,b)=>b.weeks-a.weeks||a.sku_id.localeCompare(b.sku_id));
 return '<h2>Delivery window</h2><p>Longest reported lead · '+weeks+' weeks'+
   (x.complete_lead?'':' · Some lines have no estimate')+'</p><div class="gantt8">'+rows.map(r=>
   '<div>'+E(r.name)+' · '+r.weeks+' wk<i aria-hidden="true" style="--ratio:'+(weeks?r.weeks/weeks:0)+'"></i></div>').join('')+'</div>';
}
function bom(){
 out('<small>Procurement worksheet</small><h1>Bill of materials</h1><div class="filter8"><label>Link length · m<input id="length8" min="0" type="number" value="0"></label><label>Floor screen · kg/m²<input id="floor8" min="1" type="number" value="1000"></label><label>USD / kWh<input id="rate8" min="0" max="10" type="number" step=".01" placeholder="Optional"></label></div><div class="duo8"><div id="items8"></div><div id="result8" aria-live="polite"></div></div>');
 let latest=null;
 document.addEventListener('odc:workbench-load',event=>{
  const gear=event.detail.state.gear;
  event.detail.apply(()=>{
   if(gear?.bom_slug)return latest&&gear.bom_slug==='local-'+latest.sha256?
     'This larger bill is already open.':'This bill has changed. Reopen its original share link or pin the current version.';
   if(!gear?.sku_ids?.every(id=>byId.has(id)))return 'Some pinned parts are unavailable. The bill is unchanged.';
   const next={...basket};
   gear.sku_ids.forEach((id,i)=>next[id]=clamp(gear.quantities[i]));
   if(Object.keys(next).length>64)return 'This would exceed the 64-part limit. The bill is unchanged.';
   basket=next;persist('parts',basket);update();render();
   return 'Loaded pinned quantities. Other items were preserved.';
  });
 });
 const options=['length8','floor8','rate8'];
 for(const k of options){const el=$('#'+k);if(p.has(k))el.value=p.get(k);el.onchange=render}
 function render(){
  const items=Object.entries(basket).map(([sku_id,quantity])=>({sku_id,quantity}));
  const ticket=++serial;latest=null;
  $('#items8').innerHTML=items.map(({sku_id:k,quantity:n})=>{
    const r=byId.get(k),offer=price(r);
    return '<article class="item8"><div><a href="'+ref(r)+'">'+E(r.sku_name)+'</a><br><a href="'+E(r.datasheet_url)+'">'+E(r.vendor_name)+' ↗</a> · '+quoteValue(offer,n)+'</div><input type="number" value="'+n+'" min="1" max="10000" aria-label="Quantity for '+E(label(r))+'" data-qty="'+k+'"><button data-remove="'+k+'">Remove</button></article>'
  }).join('')+'<a href="/tech/hardware">＋ Choose equipment</a>';
  for(const b of all('[data-qty]'))b.onchange=()=>{basket[b.dataset.qty]=clamp(b.value);sync()};
  for(const b of all('[data-remove]'))b.onclick=()=>{delete basket[b.dataset.remove];sync()};
  const result=$('#result8');
  function sync(){persist('parts',basket);update();render()}
  if(!items.length){result.textContent='Select a part from the catalog to see costs and compatibility checks.';return}
  const args={items,link_m:Number($('#length8').value),floor:Number($('#floor8').value),rate:$('#rate8').value===''?null:Number($('#rate8').value)};
  result.textContent='Checking equipment…';
  fetch('/api/v1/foundry/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)}).then(res=>{if(!res.ok)throw Error();return res.json()}).then(x=>{
   if(ticket!==serial)return;
   const span=(l,h)=>cash(l/100)+(h>l?' – '+cash(h/100):'');
   result.innerHTML='<article><small>'+(x.complete_price?'Equipment total':'Partial subtotal · quotes outstanding')+'</small><h2 class="cost8">'+(x.lines.some(r=>r.offer)?span(x.low_cents,x.high_cents):'Awaiting quotes')+'</h2>'+
    Object.entries(x.category_cents).map(([k,v])=>'<p>'+cat(k)+' · '+(v.low?span(v.low,v.high):'')+(v.unpriced?' '+v.unpriced+' unpriced':'')+'</p>').join('')+
    '<p>Rack load '+number(x.rack_kw)+' kW · CDU capacity '+number(x.cooling_kw)+' kW</p>'+
    (x.required_cdus_n1?'<p>XDU 1350 units for N+1 at rated capacity · '+x.required_cdus_n1+'</p>':'')+
    (x.annual_rack_energy_usd!=null?'<p>Annual rack electricity at full load · '+cash(x.annual_rack_energy_usd)+'</p>':'')+
    deliveryRows(x)+'<h2>Compatibility</h2>'+x.issues.map(i=>'<p class="'+i.severity+'">'+E(i.message)+'</p>').join('')+
    '<p>Preliminary checks only. Confirm fit, protection and permitted loads with the project engineer.</p><div class="tools8"><button class="odc-pin" id="pin-bom8">+ Pin to Workbench</button><button id="csv8">CSV</button><button id="rfp8">RFP JSON</button><button id="print8">Print</button><button id="share8">Share</button></div><p id="copied8"></p><small>SHA-256 · '+x.sha256+'</small></article>';
   latest=x;
   $('#pin-bom8').onclick=()=>dockItems(items,x);
   $('#print8').onclick=()=>print();
   $('#rfp8').onclick=()=>saveFile('equipment.json','application/json',JSON.stringify(x,null,2));
   $('#csv8').onclick=()=>{
    const quote=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
    const rows=x.lines.map(r=>[r.sku_id,r.name,r.quantity,r.low_cents==null?'':r.low_cents/100,r.high_cents==null?'':r.high_cents/100,r.weeks,r.offer?.verified_at_utc,r.offer?.outbound_url||r.source].map(quote).join(','));
    saveFile('equipment.csv','text/csv','ID,Name,Quantity,Low USD,High USD,Lead weeks,Price checked,Source\r\n'+rows.join('\r\n'))
   };
   $('#share8').onclick=async()=>{
    const q=new URLSearchParams({bom:items.map(i=>i.sku_id+':'+i.quantity).join(',')});
    for(const k of options)q.set(k,$('#'+k).value);
    const value=location.origin+path+'?'+q;
    try{await navigator.clipboard.writeText(value);$('#copied8').textContent='Link copied'}catch{$('#copied8').textContent=value}
   }
  }).catch(()=>{if(ticket===serial)result.textContent='Check the units and quantities and try again.'})
 }
 render()
}

function compare(){
 const rows=pins.map(k=>byId.get(k));
 out('<h1>Hardware comparison</h1><p>Pin two to four items in the <a href="/tech/hardware">catalog</a>. Known dimensions use the same scale. Missing dimensions and costs stay blank.</p><div class="filter8"><label>USD / kWh<input id="power8" type="number" min="0" step=".01" value="0.1"></label><label>PUE<input id="pue8" min="1" step=".05" type="number" value="1.2"></label><label>Resale share · %<input id="residual8" min="0" max="100" type="number" value="0"></label></div><div class="grid8">'+rows.map(r=>'<article><a href="'+ref(r)+'">'+E(r.sku_name)+'</a>'+ (r.height_mm&&r.depth_mm?'<svg viewBox="0 0 1520 2600"><rect x="10" y="'+(2560-r.height_mm)+'" width="'+r.depth_mm+'" height="'+r.height_mm+'" stroke="currentColor" stroke-width="10" fill="var(--hover)"/></svg>':'')+'<dl>'+facts(r)+'</dl><div id="cost-'+r.sku_id+'"></div><div class="odc-comparison" id="compare-'+r.sku_id+'"></div><button data-pin="'+r.sku_id+'">Remove</button></article>').join('')+'</div>');
 const calc=()=>{
  for(const r of rows){
   const amt=price(r)?.price_low_usd,unit=+$('#power8').value,pue=+$('#pue8').value,res=+$('#residual8').value;
   const kwh=r.power_kw==null?null:r.power_kw*43800*pue*unit;
   const panel=$('#compare-'+r.sku_id);
   const valid=unit>=0 && pue>=1 && res>=0 && res<=100 && amt!=null && kwh!=null;
   const retained=amt*(1-res/100), total=retained+kwh;
   if(!valid || !total) panel.replaceChildren();
   else {
    if(!panel.children.length) panel.innerHTML='<small>Electricity share of net cost</small><strong></strong><i class="odc-ratio" aria-hidden="true"></i>';
    panel.querySelector('strong').textContent=number(kwh/total*100)+'%';
    panel.querySelector('i').style.setProperty('--ratio',kwh/total);
   }
   $('#cost-'+r.sku_id).textContent=unit<0||pue<1||res<0||res>100?'Check inputs':('Purchase · '+cash(amt)+' / Five-year power · '+(kwh===null?'Unknown':cash(kwh))+' / Net · '+(kwh===null||amt==null?'Incomplete':cash(amt*(1-res/100)+kwh)))
  }
 };
 $('.filter8').oninput=calc;calc()
}
main.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.workbench)dockPart(b.dataset.workbench,b);
 if(b.dataset.add){
  const k=b.dataset.add;
  if(!basket[k]&&Object.keys(basket).length>=64)return notice('Up to 64 different parts per worksheet.');
  basket[k]=clamp((basket[k]||0)+1);persist('parts',basket);update()
 }
 if(b.dataset.pin){
  const k=b.dataset.pin;
  if(pins.includes(k))pins=pins.filter(x=>x!==k);
  else if(pins.length<4)pins.push(k);else return notice('Unpin a part to compare another.');
  persist('pins',pins);if(tail==='compare')compare();update()
 }
});
if(!legacy){
 if(isIndex)list();
 else if(path.startsWith('/tech/vendors'))directory();
 else if(tail==='compare')compare();
 else if(tail==='bom-studio')bom();
 else if(byId.has(tail))detail(byId.get(tail))
}
update()
})();
