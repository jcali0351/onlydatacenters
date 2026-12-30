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
const channel=q=>q.seller_vendor_id==='cdw'?'Verified APC reseller':q.listing_id.startsWith('apc-list-')?'OEM list':({OEM_DIRECT:'OEM direct',AUTHORIZED_DISTI:'Authorized distributor',GSA_PUBLIC_CONTRACT:'Public contract',
 SECONDARY_MARKET:'Secondary market',MW_BUDGETARY_BAND:'Budgetary band'})[q.channel_type]||'Unknown source';
const quoteValue=(q,n=1,raw=false)=>{
 const schedule=raw&&['GSA_PUBLIC_CONTRACT','OEM_DIRECT','AUTHORIZED_DISTI'].includes(q?.channel_type)&&q.contract_ref;
 if(!q||(!schedule&&q.availability_status==='quote_only_oem')||q.price_low_usd<=0)return 'Quote required';
 if(!raw&&q.comparable&&q.unit_low_cents!=null){
  return cash(n*q.unit_low_cents/100)+(q.unit_high_cents>q.unit_low_cents?' – '+cash(n*q.unit_high_cents/100):'');
 }
 const value=v=>q.currency_code==='USD'?cash(n*v):number(n*v)+' '+E(q.currency_code);
 if(q.price_high_usd!=null&&q.price_high_usd<q.price_low_usd)return 'Check price range';
 return value(q.price_low_usd)+(q.price_high_usd>q.price_low_usd?' – '+value(q.price_high_usd):'');
};
function pricing(rows){
 if(!rows.length)return '<p>Supplier quote required.</p><p>Lead time unconfirmed.</p>';
 return '<div class="offers8" tabindex="0" role="region" aria-label="Seller offers"><table><thead><tr><th>Seller &amp; channel</th><th>Price &amp; basis</th><th>Lead time</th><th>Checked</th></tr></thead><tbody>'+
 rows.map(q=>'<tr><th scope="row"><a href="'+E(q.outbound_url)+'">'+E(q.vendor_name)+' ↗</a><br><small>'+channel(q)+(q.contract_ref?' · '+E(q.contract_ref):'')+'</small></th><td>'+
 quoteValue(q,1,true)+'<br><small>'+({per_unit:'per unit',per_rack:'per rack',per_kw:'per kW',per_mva:'per MVA',per_meter:'per meter'})[q.price_unit_basis]+
 (!q.comparable?' · excluded from subtotal':q.basis_quantity!=null&&['per_kw','per_mva'].includes(q.price_unit_basis)?
   ' × '+number(q.basis_quantity)+' = '+quoteValue(q)+' per item':'')+'</small></td><td>'+(q.est_lead_time_weeks==null?'Unconfirmed':E(q.est_lead_time_weeks)+' wk')+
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
 return Object.entries({'Power':r.power_kw!=null?r.power_kw+' kW':null,'Cooling':s.cooling,'Bus':r.voltage_bus,'Rack units':r.rack_u_height,
 'Supply input':s.input_voltage,'Supply output':s.output_voltage,'Rating basis':s.rating_basis,'EPA class':s.epa_class,
 'Max. input':s.maximum_input_a&&number(s.maximum_input_a)+' A','Phases':s.phases,
 'NOₓ rate':s.nox_g_hp_hr!=null?number(s.nox_g_hp_hr)+' g/hp·h':null,
 'NOₓ concentration':s.nox_mg_nm3!=null?number(s.nox_mg_nm3)+' mg/Nm³':null,
 'Rating':s.rating_kva&&number(s.rating_kva)+' kVA','Storage':s.energy_kwh&&number(s.energy_kwh)+' kWh',
 'Maximum rating':s.rating_mva_max&&number(s.rating_mva_max)+' MVA','Range':s.scope,
 'Efficiency':r.efficiency_pct&&number(r.efficiency_pct)+'%','Floor load':r.footprint_load_kg_m2&&number(r.footprint_load_kg_m2)+' kg/m²',
 'Current':s.rated_amps&&number(s.rated_amps)+' A','Approach':s.approach_c!=null?s.approach_c+' °C':null,
 'Height':r.height_mm&&r.height_mm+' mm','Width':r.width_mm&&r.width_mm+' mm','Depth':r.depth_mm&&r.depth_mm+' mm',
 'Rated cooling':r.cooling_capacity_kw&&r.cooling_capacity_kw+' kW','Mass':r.weight_kg&&r.weight_kg+' kg',
 'Form':s.form,'Rate':s.rate_gbps&&s.rate_gbps+' Gb/s','Reach':s.reach_m&&s.reach_m+' m','Length':s.length_m&&s.length_m+' m','Type':s.type,
 'Output ceiling':s.output_kw_max&&s.output_kw_max+' kW','Power rating':s.nameplate_kw&&s.nameplate_kw+' kW','Ports':s.ports,
 'Max. equipment':s.max_equipment_mm&&s.max_equipment_mm+' mm','Lead time':r.lead_time_weeks_low&&r.lead_time_weeks_low+' wk'}).filter(([_,v])=>v!=null)
}
const actions=r=>'<div class="tools8"><button data-pin="'+r.sku_id+'">Compare</button><button class="add8" data-add="'+r.sku_id+'">+ BOM</button><button type="button" class="odc-pin" data-workbench="'+r.sku_id+'">+ Pin to Workbench</button></div>';
function transitionNames(){
 for(const card of all('[data-sku-transition]')){
  const id=card.dataset.skuTransition;
  if(!/^[a-z0-9_-]+$/i.test(id))continue;
  card.style.viewTransitionName=window.odcMotion?.matches?'none':'sku-hero-'+id;
 }
}
document.addEventListener('odc:motion',transitionNames);
function update(){
 transitionNames();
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
// Both category headers deep-link to the same eight public equipment families.
function categoryHeader(filter) {
 const heading=$('main h1'), title=heading?.textContent;
 if(Object.hasOwn(categories,p.get('category')))filter.value=p.get('category');
 function headingText(){
  if(heading)heading.textContent=filter.value?title+' · '+cat(filter.value):title;
 }
 filter.addEventListener('change',()=>{
  headingText();
  const next=new URL(location.href);
  if(filter.value)next.searchParams.set('category',filter.value);
  else next.searchParams.delete('category');
  history.replaceState(history.state,'',next);
 });
 headingText();
}
function historicalBids(){
 const ref=data.transformerBids,box=$('#bidStudy11');
 if(!box||!ref)return;
 box.hidden=$('#category8').value!=='transformer_substation';
 if(box.hidden||box.childElementCount)return;
 const values=[...ref.unit_bids_usd].sort((a,b)=>a-b);
 box.innerHTML='<div><small>Historical bids · March 2024</small><h2>What did a 2.5 MVA transformer cost?</h2>'+
  '<p>Fayetteville received 12 unit bids for the same transformer specification. These historical prices stay outside your bill.</p>'+
  '<label>Display prices <select id="bidBasis11"><option value="mva">Per MVA</option><option value="unit">Per transformer</option></select></label></div>'+
  '<figure><figcaption>Low to high · USD</figcaption><div id="bidBars11"></div><output id="bidRange11" aria-live="polite"></output></figure>'+
  '<details><summary>View the bids and delivery estimates</summary><p>'+E(ref.basis)+'</p><p>'+E(ref.lead_time_note)+'</p>'+
  '<p id="bidList11"></p><a href="'+E(ref.outbound_url)+'">'+E(ref.source)+' · item '+E(ref.item)+' ↗</a></details>';
 const drawBids=()=>{
  const unit=$('#bidBasis11').value==='unit',factor=unit?1:ref.mva_per_unit;
  const prices=values.map(n=>cash(n/factor));
  $('#bidBars11').innerHTML=values.map((n,i)=>'<i aria-hidden="true" style="height:'+100*n/values.at(-1)+'%;--i:'+i+'" title="'+prices[i]+'"></i>').join('');
  $('#bidRange11').textContent=prices[0]+' – '+prices.at(-1)+(unit?' per transformer':' per MVA');
  $('#bidList11').textContent=prices.join(' · ');
 };
 $('#bidBasis11').onchange=drawBids;
 drawBids();
}
function list(){
 out('<div class="filter8"><input id="lookup8" aria-label="Search part numbers" placeholder="Search a manufacturer or part number" type="search" maxlength="100"><select id="category8" aria-label="Equipment category"><option value="">All equipment</option>'+Object.entries(categories).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><button id="layout8">Spec table</button></div><div class="status8" aria-live="polite" id="count8"></div><div id="rows8"></div><div class="tools8"><button id="prev8">← Previous</button><button id="next8">Next →</button></div>');
 const box=$('#lookup8');box.value=p.get('q')||'';
 $('#count8').insertAdjacentHTML('afterend','<article id="bidStudy11" hidden></article>');
 categoryHeader($('#category8'));
 async function show(){
  historicalBids();
  const seq=++serial;
  try{
   const response=await fetch('/api/v1/foundry/search?'+new URLSearchParams({q:box.value,category:$('#category8').value,offset}));
   if(!response.ok)throw Error();
   const {items,total}=await response.json();
   if(seq!==serial)return;
   $('#count8').textContent=total?(offset+1)+'–'+(offset+items.length)+' of '+total+' items · '+vendors.length+' suppliers · '+rates.length+' price records · '+photos.length+(photos.length===1?' verified photo':' verified photos'):'No matching parts. Try a shorter identifier.';
   $('#prev8').disabled=offset===0;$('#next8').disabled=offset+24>=total;
   $('#layout8').textContent=mode==='grid'?'Spec table':'Visual cards';
   $('#rows8').className=mode==='grid'?'grid8':'table8';
   $('#rows8').innerHTML=items.map(r=>{
     const offer=price(r),refs=rates.filter(q=>q.sku_id===r.sku_id&&q.contract_ref&&q.channel_type!=='AUTHORIZED_DISTI');
     const legend=offer?quoteValue(offer)+' · '+channel(offer):refs.length?
       '<a href="'+ref(r)+'">'+refs.length+' public-sector '+(refs.length===1?'price':'prices')+' ↗</a>':quoteValue();
     return '<article><a class="product8" data-sku-transition="'+r.sku_id+'" href="'+ref(r)+'">'+(mode==='grid'?stage(r):'')+'<small>'+E(r.vendor_name)+' · '+cat(r.category_slug)+'</small><h2>'+E(r.sku_name)+'</h2></a><dl>'+facts(r)+'</dl><p>'+legend+'</p>'+actions(r)+'</article>'
   }).join('');
   update()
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
 const types={OEM:'Manufacturer',AUTHORIZED_DISTI:'Distributor',PUBLIC_CONTRACT:'Public contract',
   SECONDARY_MARKET:'Secondary market',EPC_INTEGRATOR:'Systems integrator'};
 const suppliers=vendors.map(v=>{
  const ids=new Set(rates.filter(o=>o.seller_vendor_id===v.vendor_id).map(o=>o.sku_id));
  const products=skus.filter(r=>r.vendor_id===v.vendor_id||ids.has(r.sku_id));
  const lines=new Set([...JSON.parse(v.primary_categories_json),...products.map(r=>r.category_slug)]);
  return {...v,products,lines,kind:types[v.vendor_type]};
 });
 const supplier=suppliers.find(v=>v.vendor_id===tail);
 if(supplier){
  const v=supplier, products=v.products;
  const details=v.summary_public!==v.vendor_name?'<p>'+E(v.summary_public)+'</p>':'';
  out('<small>'+E(v.kind)+' · Headquarters '+E(v.hq_country_iso2)+'</small><h1>'+E(v.vendor_name)+'</h1>'+details+
    '<p>'+[...v.lines].map(k=>'<a href="/tech/hardware?category='+encodeURIComponent(k)+'">'+E(cat(k))+'</a>').join(' · ')+'</p>'+
    '<p><a href="'+E(v.official_url)+'">Official website ↗</a> · Checked '+E(v.verified_at_utc.slice(0,10))+'</p>'+
    (v.gsa_contract_numbers?'<p>Contract references · '+E(v.gsa_contract_numbers)+'</p>':'')+
    '<h2>Catalog equipment</h2><div class="list8">'+(products.map(r=>'<a href="'+ref(r)+'">'+E(r.sku_name)+
    '<br><small>'+E(cat(r.category_slug))+'</small></a>').join('')||'<p>No individual equipment records are linked to this supplier yet.</p>')+'</div>');
  return
 }
 const options=items=>Object.entries(items).map(([k,v])=>'<option value="'+E(k)+'">'+E(v)+'</option>').join('');
 out('<h1>Vendor directory</h1><p>Browse equipment makers, distributors and public purchasing programs. Country codes identify headquarters.</p>'+
   '<div class="filter8"><input type="search" placeholder="Find supplier" aria-label="Find supplier" id="supplier8">'+
   '<select aria-label="Category" id="line8"><option value="">All categories</option>'+options(categories)+'</select>'+
   '<select aria-label="Supplier type" id="type8"><option value="">All supplier types</option>'+options(types)+'</select>'+
   '<select aria-label="Headquarters" id="hq8"><option value="">All countries</option>'+
   [...new Set(vendors.map(v=>v.hq_country_iso2))].sort().map(k=>'<option>'+E(k)+'</option>').join('')+'</select></div><div class="list8"></div>');
 categoryHeader($('#line8'));
 const filter=()=>$('.list8').innerHTML=suppliers.filter(v=>
   v.vendor_name.toLowerCase().includes($('#supplier8').value.toLowerCase().trim())&&
   (!$('#type8').value||v.vendor_type===$('#type8').value)&&
   (!$('#hq8').value||v.hq_country_iso2===$('#hq8').value)&&
   (!$('#line8').value||v.lines.has($('#line8').value))).map(v=>
   '<a href="/tech/vendors/'+v.vendor_id+'">'+E(v.vendor_name)+' · '+E(v.hq_country_iso2)+'<br><small>'+E(v.kind)+' · '+
   (v.products.length?v.products.length+' linked':'Directory only')+'</small></a>').join('')||'No matching suppliers.';
 $('.filter8').oninput=filter;filter()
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
 const license=image?.license_url?' · <a href="'+E(image.license_url)+'">License</a>':'';
 const stageHTML=image?'<div id="lens8" tabindex="0"><img src="'+image.local_webp_stage+'" alt="'+E(r.sku_name)+'"></div><p>Hold or point to magnify · <a href="'+E(image.source_url)+'">'+E(image.attribution_text)+'</a> · '+E(image.license_code)+license+'</p>':stage(r);
 const ports=s.groups?'<div class="tools8">'+s.groups.map((g,i)=>'<button data-port="'+i+'">'+g+'</button>').join('')+'</div><p id="port8"></p>':'';
 const drawings=cad?'<h2>Envelope · mm</h2>'+cad.svg+'<p>Exterior only. Confirm service access, fittings and clearances with the manufacturer.</p><button id="svg8">Save SVG</button> <button id="dxf8">DXF · mm</button>':'';
 const prices=rates.filter(x=>x.sku_id===tail);
 out('<p><a href="/tech/vendors/'+r.vendor_id+'">'+E(r.vendor_name)+'</a> / '+cat(r.category_slug)+'</p><h1>'+E(r.sku_name)+'</h1><div class="duo8"><div class="diagram8"><div data-sku-transition="'+r.sku_id+'" id="odc-product">'+stageHTML+'</div>'+ports+drawings+'</div><article><h2>Specifications</h2><dl>'+facts(r)+'</dl><p>'+E(s.basis||s.assumptions||'')+'</p><p><a href="'+E(r.datasheet_url)+'">Manufacturer reference ↗</a></p><h2>Price &amp; delivery</h2>'+pricing(prices)+actions(r)+'<p><button id="json8">Download JSON</button></p></article></div>');
 if(r.summary_public!==r.sku_name){
   $('#workshop h1').insertAdjacentHTML('afterend','<p class="pub">'+E(r.summary_public)+'</p><p class="eng">'+E(r.summary_engineer)+'</p>');
 }
 if(r.category_slug==='generation_backup'&&s.nox_basis){
   const sound=Object.entries(s.noise_dba_at_7m_by_enclosure||{}).map(([k,v])=>E(k)+' · '+E(v)+' dB(A)').join(' / ');
   $('#workshop article dl').insertAdjacentHTML('afterend','<p>'+E(s.nox_basis)+'</p>'+
     (sound?'<p>Optional enclosures at 7 m, full load · '+sound+'. <a href="'+E(s.enclosure_source_url)+'">Enclosure data ↗</a></p>':'')+
     '<p><a href="/tools/permit-physics">Model air and sound ↗</a> Check the duty cycle and units before entering a factor.</p>');
 }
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
function coverage(bill,span){
 const count=bill.lines.filter(line=>line.offer).length,total=bill.lines.length;
 const title=count+' of '+total+' lines priced';
 const palette=['#48dfcd','#5db7ff','#ac9bff','#efbf6a','#eb91b0','#88d086','#afc6e8','#6cd4f3'];
 const entries=Object.entries(bill.category_cents).sort((a,b)=>(b[1].low||0)-(a[1].low||0)||a[0].localeCompare(b[0]));
 const legend=entries.map(([key,v],i)=>{
   const width=v.low?100*v.low/bill.low_cents:0;
   const unpriced=v.unpriced?'<small>'+v.unpriced+' unpriced</small>':'';
   return '<div><span>'+E(cat(key))+'</span><b>'+(v.low?span(v.low,v.high):'Quote required')+'</b>'+unpriced+
     (width?'<div class="rail11"><i style="width:'+width+'%;background:'+palette[i]+'"></i></div>':'')+'</div>';
 }).join('');
 const progress=(100*count/total).toFixed(3);
 return '<div class="coverage11"><svg width="50" height="50" viewBox="0 0 50 50" fill="none" stroke-width="4" aria-hidden="true">'+
   '<circle cx="25" cy="25" r="21" stroke="var(--rule)"/><circle class="arc11" cx="25" cy="25" r="21" pathLength="100" transform="rotate(-90 25 25)" stroke="var(--cool)" stroke-dasharray="'+progress+' 100"/>'+
   '<text x="25" y="29" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">'+Math.round(+progress)+'%</text></svg>'+
   '<div><strong>'+title+'</strong><small>'+(count?'Category shares use the low subtotal.':'No price is assumed for missing quotes.')+'</small></div></div>'+
   '<div class="lead11 shares11">'+legend+'</div>';
}
function animateSubtotal(node,bill,span){
 const reduce=()=>document.documentElement.dataset.motion==='off'||window.odcMotion?.matches||
   matchMedia('(prefers-reduced-motion:reduce), print').matches||navigator.connection?.saveData;
 if(!bill.low_cents||reduce())return;
 const final=node.textContent;
 const visual=document.createElement('span');
 visual.setAttribute('aria-hidden','true');
 const exact=document.createElement('span');
 exact.className='exact11';exact.textContent=final;
 node.replaceChildren(exact,visual);
 const begin=performance.now();
 function step(now){
   if(!node.isConnected)return;
   const t=Math.min(1,Math.max(0,(now-begin)/550));
   if(t===1||reduce()){node.textContent=final;return}
   const f=1-(1-t)**3;
   visual.textContent=span(Math.round(bill.low_cents*f),Math.round(bill.high_cents*f));
   requestAnimationFrame(step);
 }
 step(begin);
}
function leadChart(bill){
 const known=bill.lines.filter(line=>line.weeks!=null).sort((a,b)=>b.weeks-a.weeks);
 const outstanding=bill.lines.length-known.length;
 if(!known.length)return '<h2>Delivery schedule</h2><p>Awaiting lead times for all '+outstanding+' lines. No delivery date is estimated.</p>';
 const longest=bill.known_lead_weeks;
 return '<h2>Longest known lead · '+longest+' weeks</h2><p>Assumes parallel orders. '+
   (outstanding?outstanding+' lines still need lead times.':'Installation time is excluded.')+'</p>'+
   '<div class="lead11">'+known.map(line=>'<div><span>'+E(line.name)+'</span><b>'+line.weeks+' wk</b>'+
     '<div class="rail11"><i style="width:'+(longest?100*line.weeks/longest:0)+'%" class="'+(line.weeks===longest?'critical11':'')+'"></i></div></div>').join('')+'</div>';
}
function handoffs(items,bill){
 const links=[],mw=bill.rack_kw/1000;
 if(mw>=.01&&mw<=100000){
  links.push(['Fiscal ledger','/tools/fiscal-ledger#it_mw='+mw],['Permit study','/tools/permit-physics#it_mw='+mw]);
 }
 const racks=items.map(i=>byId.get(i.sku_id)).filter(r=>r.category_slug==='compute_rack');
 const kw=racks.length===1?racks[0].power_kw:null;
 if(Number.isInteger(kw)&&kw>=40&&kw<=650)links.push(['800 V lab','/sim/800v-sst?kw='+kw]);
 if(!links.length)return '';
 return '<h2>Study this load</h2><p>Use '+number(mw)+' MW of IT load in the site tools.'+
   (links.some(([,url])=>url.startsWith('/sim/'))?' The power lab uses one '+number(kw)+' kW rack.':'')+
   ' Review the other assumptions in each tool.</p><div class="tools8">'+links.map(([title,url])=>
   '<a data-study11 href="'+url+'">'+title+' ↗</a>').join('')+'</div>';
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
 $('.filter8').insertAdjacentHTML('beforeend','<label>Price basis<select id="basis8"><option value="">General offers only</option><option value="dir-6121">Include Texas DIR-CPO-6121</option><option value="ny-ogs-21040">Include NY OGS PM21040</option><option value="apc-list">Include APC public-sector list</option></select></label>');
 const options=['length8','floor8','rate8','basis8'];
 for(const k of options){const el=$('#'+k);if(p.has(k))el.value=p.get(k);el.onchange=render}
 function render(){
  const items=Object.entries(basket).map(([sku_id,quantity])=>({sku_id,quantity}));
  const ticket=++serial;latest=null;
  $('#items8').innerHTML=items.map(({sku_id:k,quantity:n})=>{
    const r=byId.get(k),basis=$('#basis8').value,offer=price(r)||rates.find(q=>basis&&q.sku_id===k&&q.contract_ref&&q.listing_id.startsWith(basis+'-'));
    const source=offer?'<br><a href="'+E(offer.outbound_url)+'">'+E(offer.contract_ref||'Seller price')+' ↗</a>':'';
    return '<article class="item8"><div><a href="'+ref(r)+'">'+E(r.sku_name)+'</a><br><a href="'+E(r.datasheet_url)+'">'+E(r.vendor_name)+' ↗</a> · '+quoteValue(offer,n,!!offer?.contract_ref)+source+'</div><input type="number" value="'+n+'" min="1" max="10000" aria-label="Quantity for '+E(label(r))+'" data-qty="'+k+'"><button data-remove="'+k+'">Remove</button></article>'
  }).join('')+'<a href="/tech/hardware">＋ Choose equipment</a>';
  for(const b of all('[data-qty]'))b.onchange=()=>{basket[b.dataset.qty]=clamp(b.value);sync()};
  for(const b of all('[data-remove]'))b.onclick=()=>{delete basket[b.dataset.remove];sync()};
  const result=$('#result8');
  function sync(){persist('parts',basket);update();render()}
  if(!items.length){result.textContent='Select a part from the catalog to see costs and compatibility checks.';return}
  const args={items,link_m:Number($('#length8').value),floor:Number($('#floor8').value),rate:$('#rate8').value===''?null:Number($('#rate8').value)};
  if($('#basis8').value)args.schedule=$('#basis8').value;
  result.textContent='Checking equipment…';
  fetch('/api/v1/foundry/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)}).then(res=>{if(!res.ok)throw Error();return res.text()}).then(raw=>{
   if(ticket!==serial)return;
   const x=JSON.parse(raw);
   const span=(l,h)=>cash(l/100)+(h>l?' – '+cash(h/100):'');
   result.innerHTML='<article><small>'+(x.complete_price?'Equipment total':'Partial subtotal · quotes outstanding')+'</small><h2 class="cost8">'+(x.lines.some(r=>r.offer)?span(x.low_cents,x.high_cents):'Awaiting quotes')+'</h2>'+
    (x.notice?'<p>'+E(x.notice)+'</p>':'')+
    coverage(x,span)+
    '<p>Rack load '+number(x.rack_kw)+' kW · CDU capacity '+number(x.cooling_kw)+' kW</p>'+
    (x.required_cdus_n1?'<p>Matching CDU units for N+1 at rated capacity · '+x.required_cdus_n1+'</p>':'')+
    (x.annual_rack_energy_usd!=null?'<p>Annual rack electricity at full load · '+cash(x.annual_rack_energy_usd)+'</p>':'')+
    leadChart(x)+handoffs(items,x)+
    '<h2>Compatibility</h2>'+x.issues.map(i=>'<p class="'+i.severity+'">'+E(i.message)+'</p>').join('')+
    '<p>Preliminary checks only. Confirm fit, protection and permitted loads with the project engineer.</p><div class="tools8"><button class="odc-pin" id="pin-bom8">+ Pin to Workbench</button><button id="csv8">CSV</button><button id="rfp8">RFP JSON</button><button id="print8">Print</button><button id="share8">Share</button></div><p id="copied8"></p><small>SHA-256 · '+x.sha256+'</small></article>';
   result.querySelector('article').insertAdjacentHTML('beforeend','<a class="stamp11" href="/verify#bom-'+x.sha256+'">Check RFP JSON against this stamp ↗</a>');
   for(const link of result.querySelectorAll('[data-study11]'))link.onclick=()=>{if(window.odcWorkbench)dockItems(items,x)};
   latest=x;
   animateSubtotal(result.querySelector('.cost8'),x,span);
   $('#pin-bom8').onclick=()=>dockItems(items,x);
   $('#print8').onclick=()=>print();
   $('#rfp8').onclick=()=>saveFile('equipment.json','application/json',raw);
   $('#csv8').onclick=()=>{
    const quote=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
    const rows=x.lines.map(r=>[r.sku_id,r.name,r.quantity,r.low_cents==null?'':r.low_cents/100,r.high_cents==null?'':r.high_cents/100,r.weeks,r.offer?.verified_at_utc,r.offer?.outbound_url||r.source,r.offer?.contract_ref].map(quote).join(','));
    saveFile('equipment.csv','text/csv','ID,Name,Quantity,Low USD,High USD,Lead weeks,Price checked,Source,Price restrictions\r\n'+rows.join('\r\n'))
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

const metrics11={
 depth:['Depth · mm',r=>r.depth_mm],
 height:['Height · mm',r=>r.height_mm],
 mass:['Mass · kg',r=>r.weight_kg],
 floor:['Floor load · kg/m²',r=>r.footprint_load_kg_m2],
 cost:['Purchase · USD, low',r=>price(r)?.unit_low_cents==null?null:price(r).unit_low_cents/100],
 lead:['Lead time · weeks',r=>price(r)?.est_lead_time_weeks],
 efficiency:['Efficiency · %',r=>r.efficiency_pct,true],
 cooling:['CDU rating · kW',r=>r.cooling_capacity_kw,true],
 output:['Output ceiling · kW',r=>spec(r).output_kw_max,true],
 power:['Rated draw · kW',r=>r.power_kw],
 perkw:['USD / kW of rated draw',r=>r.power_kw&&price(r)?.unit_low_cents?price(r).unit_low_cents/100/r.power_kw:null]
};
function pareto(rows){
 const options=Object.entries(metrics11).map(([key,[name]])=>'<option value="'+key+'">'+name+'</option>').join('');
 const stage=$('#trade11');
 stage.innerHTML='<h2>Trade-offs</h2><div class="filter8"><label>Horizontal axis<select id="x11">'+options+'</select></label>'+
  '<label>Vertical axis<select id="y11">'+options+'</select></label></div><div id="plot11" aria-live="polite"></div>';
 const axisX=$('#x11'),axisY=$('#y11'),plot=$('#plot11');
 const pairs=[['power','cooling'],['depth','height'],['mass','output'],['mass','efficiency'],['cost','lead'],['power','mass']];
 const [xDefault,yDefault]=pairs.find(([x,y])=>rows.filter(r=>[x,y].every(k=>Number.isFinite(metrics11[k][1](r)))).length>=2)||pairs[1];
 axisX.value=xDefault;axisY.value=yDefault;
 function paint(){
  const [xLabel,x,getMoreX]=metrics11[axisX.value],[yLabel,y,getMoreY]=metrics11[axisY.value];
  if(axisX.value===axisY.value){plot.textContent='Choose two different measures.';return}
  const data=rows.map((r,i)=>({name:r.sku_name,x:x(r),y:y(r),index:'ABCD'[i]})).filter(d=>Number.isFinite(d.x)&&Number.isFinite(d.y));
  if(data.length<2){
   plot.textContent='These measures are available together for '+data.length+' of '+rows.length+' selections. Choose two measures with at least two documented pairs.';
   return
  }
  const scoreX=d=>getMoreX?-d.x:d.x,scoreY=d=>getMoreY?-d.y:d.y;
  for(const a of data)a.front=!data.some(b=>scoreX(b)<=scoreX(a)&&scoreY(b)<=scoreY(a)&&(b.x!==a.x||b.y!==a.y));
  function axis(k,span){
   const values=data.map(d=>d[k]),lo=Math.min(...values),hi=Math.max(...values);
   return {min:lo,max:hi,scale:v=>lo===hi?span/2:span*(v-lo)/(hi-lo)};
  }
  const X=axis('x',304),Y=axis('y',138),px=d=>72+X.scale(d.x),py=d=>164-Y.scale(d.y);
  const front=data.filter(d=>d.front).sort((a,b)=>a.x-b.x);
  const direction=(name,more)=>name+' · '+(more?'higher':'lower')+' preferred';
  const points=data.filter((d,i)=>data.findIndex(a=>a.x===d.x&&a.y===d.y)===i);
  const tick=v=>v.toLocaleString('en-US',{notation:'compact',maximumSignificantDigits:4});
  plot.innerHTML='<div class="scatter11"><svg viewBox="0 0 420 206" aria-hidden="true">'+
    '<path class="axes11" d="M56 10V177H401M72 26H376M72 95H376M72 164H376M72 26V164M224 26V164M376 26V164"/>'+
    '<text x="50" y="30" text-anchor="end">'+tick(Y.max)+'</text><text x="50" y="169" text-anchor="end">'+tick(Y.min)+'</text>'+
    '<text x="72" y="197" text-anchor="middle">'+tick(X.min)+'</text><text x="376" y="197" text-anchor="middle">'+tick(X.max)+'</text>'+
    '<polyline class="front11" points="'+front.map(d=>px(d)+','+py(d)).join(' ')+'"/>'+
    points.map(d=>'<circle class="'+(d.front?'best11':'')+'" cx="'+px(d)+'" cy="'+py(d)+'" r="6"><title>'+E(d.name)+'</title></circle>').join('')+
    '</svg><div><small>'+E(direction(xLabel,getMoreX))+'<br>'+E(direction(yLabel,getMoreY))+'</small>'+
    data.map(d=>'<p><b class="'+(d.front?'best11':'')+'">'+d.index+' · '+E(d.name)+'</b><br>'+number(d.x)+' / '+number(d.y)+(d.front?' · Frontier':'')+'</p>').join('')+
    '</div></div><p>On the frontier, no other selection improves one measure without worsening the other. '+
    (rows.length>data.length?(rows.length-data.length)+' omitted for missing data. ':'')+'Compare equipment with the same purpose and rating conditions.</p>';
 }
 stage.onchange=paint;paint()
}
function compare(){
 const rows=pins.map(k=>byId.get(k));
 const visible=rows.filter(r=>r.height_mm&&r.depth_mm);
 const depth=Math.max(1,...visible.map(r=>r.depth_mm)),height=Math.max(1,...visible.map(r=>r.height_mm));
 const pad=Math.max(depth,height)*.06;
 function elevation(r){
  if(!r.height_mm||!r.depth_mm)return '<p class="elevation11">Side dimensions unavailable</p>';
  const width=depth+2*pad,top=height+pad-r.height_mm;
  return '<svg class="elevation11" role="img" aria-label="Side view · '+r.depth_mm+' mm deep × '+r.height_mm+' mm high" viewBox="0 0 '+width+' '+(height+2*pad)+'">'+
   '<path d="M0 '+(height+pad)+'H'+width+'" stroke="currentColor" vector-effect="non-scaling-stroke"/>'+
   '<rect x="'+pad+'" y="'+top+'" width="'+r.depth_mm+'" height="'+r.height_mm+'" stroke="currentColor" vector-effect="non-scaling-stroke" fill="currentColor" fill-opacity=".16"/></svg>';
 }
 out('<h1>Hardware comparison</h1><p>Pin two to four items in the <a href="/tech/hardware">catalog</a>. Side views use one scale for depth and height.</p>'+
   (rows.length>=2?'<section id="trade11"></section>':'')+
   '<h2>Five-year ownership costs</h2><p>Assumes 43,800 hours at rated draw. PUE applies to IT equipment. The purchase range includes only comparable offers.</p>'+
   '<div class="filter8"><label>USD / kWh<input id="power8" type="number" min="0" step="any" required value="0.1"></label>'+
   '<label>PUE<input id="pue8" type="number" min="1" step="any" required value="1.2"></label>'+
   '<label>Resale share · %<input id="residual8" type="number" min="0" max="100" step="any" required value="0"></label></div>'+
   '<div class="grid8">'+rows.map((r,i)=>'<article><a href="'+ref(r)+'">'+'ABCD'[i]+' · '+E(r.sku_name)+'</a>'+elevation(r)+
    '<dl>'+facts(r)+'</dl><div id="cost-'+r.sku_id+'"></div><button data-pin="'+r.sku_id+'">Remove</button></article>').join('')+'</div>');
 if(rows.length>=2)pareto(rows);
 const calc=()=>{
  const valid=all('#workshop .filter8 input').every(el=>el.checkValidity());
  const unit=+$('#power8').value,pue=+$('#pue8').value,res=+$('#residual8').value;
  for(const r of rows){
   const offer=price(r),it=['compute_rack','network_optics'].includes(r.category_slug);
   const energy=r.power_kw==null?null:r.power_kw*43800*(it?pue:1)*unit;
   const net=cents=>cash(cents/100*(1-res/100)+energy);
   const total=offer&&energy!=null?net(offer.unit_low_cents)+(offer.unit_high_cents>offer.unit_low_cents?' – '+net(offer.unit_high_cents):''):'Incomplete';
   $('#cost-'+r.sku_id).textContent=valid?'Purchase · '+quoteValue(offer)+' / Five-year electricity · '+(energy==null?'Unknown':cash(energy))+' / Net · '+total:'Check inputs';
  }
 };
 $('#power8').closest('.filter8').oninput=calc;calc()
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
