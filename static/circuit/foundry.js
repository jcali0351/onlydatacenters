/* Foundry → CIRCUIT. Manufacturer locations are evidence about the company,
   never the origin of a part. Tests compare these plant IDs to the atlas seed. */
(() => {
  'use strict';
  const routes = {
    compute_rack:['hall','server hall'], enclosure_floor:['hall','server hall'],
    generation_backup:['gen','standby generator'], liquid_cooling:['cool','cooling loop'],
    metering_acoustics:['grid','substation'], network_optics:['fiber','fiber exchange'],
    power_800v_ups:['ups','UPS gallery'], transformer_substation:['grid','substation']
  };
  // Only exact vendor IDs in both published registers qualify. The city
  // dropdown opens the corroborating evidence and location precision.
  const locations = {
    "caterpillar":[["alpharetta","Alpharetta · US"],["lafayette","Lafayette · US"],["larne","Larne · GB"]],
    "hpe":[["kutna-hora","Kutná Hora · CZ"]],
    "lenovo":[["whitsett","Whitsett · US"]],
    "schneider-electric":[["columbia","Columbia · US"],["dunavecse","Dunavecse · HU"],["el-paso","El Paso · US"],["mt-juliet-1","Mt. Juliet 1 · US"],["mt-juliet-2","Mt. Juliet 2 · US"],["red-oak","Red Oak · US"],["sant-boi-de-llobregat","Sant Boi de Llobregat · ES"]],
    "sel":[["lake-zurich","Lake Zurich · US"],["lewiston","Lewiston · US"],["moscow","Moscow · Circuit boards · US"],["moscow-2","Moscow · Electronic devices · US"],["pullman","Pullman · US"],["west-lafayette","West Lafayette · US"]],
    "supermicro":[["san-jose","San Jose · US"]],
    "vertiv":[["ambernath","Ambernath · IN"],["anderson","Anderson · US"],["burnfoot","Burnfoot · IE"],["ironton","Ironton · US"],["johor","Johor region · MY"],["monterrey","Monterrey · MX"],["nove-mesto","Nové Mesto · SK"],["pelzer","Pelzer · US"],["pune","Pune · IN"],["ras-al-khaimah","Ras Al Khaimah · AE"]]
  };
  const $ = selector => document.querySelector(selector);
  const path = location.pathname;
  const slug = path.split('/').pop();
  const create = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  function link(text, href, cls='') {
    const a = create('a',cls,text);
    a.href = href;
    return a;
  }
  const station = focus => '/studio/circuit.html?focus=' + focus;
  const count = n => n === 1 ? '1 plant' : n + ' plants';
  const mapped = vendor => Object.hasOwn(locations,vendor) ? locations[vendor] : [];
  const map = vendor => '/manufacturing.html?maker=' + encodeURIComponent(vendor);
  const route = key => Object.hasOwn(routes,key) ? routes[key] : ['hall','server hall'];
  const workshop = $('#workshop');
  function art() {
    const figure = create('div','cf-art');
    figure.setAttribute('aria-hidden','true');
    figure.innerHTML = `<svg viewBox="0 0 166 108" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round">
      <path opacity=".32" d="M6 86 91 44l69 34-85 27zM8 50h7m-3-4v8m134-37h8m-4-4v8M17 15h8m-4-4v8"/>
      <path stroke-dasharray="3 4" opacity=".46" d="M34 31v53m45-35v52m49-73v50M79 7v36"/>
      <path fill="currentColor" fill-opacity=".12" d="m33 74 49-24 46 22-49 25z"/>
      <path d="M33 74v5l46 24 49-25v-6M79 103v-6"/>
      <path stroke="var(--cf-glow)" d="M57 77 39 86H9m101-21 17-9h29"/>
      <path class="cf-flow" stroke-width="2.7" stroke-linecap="round" d="M9 86h30l18-9m53-12 17-9h29"/>
      <circle cx="8" cy="86" r="2.4"/><circle cx="157" cy="56" r="2.4"/>
      <g fill="var(--odc-pane)">
        <path d="M44 49 87 28l28 14v23L72 86 44 72Z"/>
        <path d="M44 49 72 63l43-21M72 63v23"/>
        <path d="m48 56 20 10m-20-4 20 10m-20-4 20 10m8-11 35-18m-35 24 35-18m-35 24 35-18" opacity=".75"/>
        <g class="cf-lid">
          <path d="M34 30 83 6l45 22v6L79 58 34 36Z"/>
          <path d="M34 30 79 52l49-24M79 52v6"/>
          <path fill="currentColor" fill-opacity=".14" d="M49 30 82 13l31 15-34 17z"/>
          <path stroke="var(--cf-glow)" d="M59 30 83 18l18 9-23 12Z"/>
          <path stroke="var(--cf-glow)" d="m66 30 16-8 11 5-15 8Z" fill="var(--cf-glow)" fill-opacity=".18"/>
        </g>
      </g>
    </svg>`;
    return figure;
  }
  function panel(title, description) {
    const box = create('aside','cf-box');
    box.setAttribute('aria-label','Equipment links and 3D simulation');
    const copy = create('div','cf-copy');
    const label = create('strong','',title);
    const note = create('span','',description);
    copy.append(label,note);
    const actions = create('div','cf-actions');
    box.append(art(),copy,actions);
    return {box,copy,label,note,actions};
  }
  function vendorLink(vendor, host) {
    const rows = mapped(vendor);
    if (!rows.length) return;
    const go = link('View map ↗',map(vendor));
    const address = create('div','cf-select');
    if (rows.length > 1) {
      const pick = create('select');
      pick.setAttribute('aria-label','Choose a manufacturing location');
      pick.add(new Option('All '+count(rows.length),''));
      for (const [id,city] of rows) pick.add(new Option(city,id));
      pick.onchange = () => {
        go.href = map(vendor)+(pick.value ? '&plant='+encodeURIComponent(vendor+'-'+pick.value) : '');
      };
      address.append(pick);
    } else {
      go.textContent = rows[0][1]+' ↗';
      go.href += '&plant='+encodeURIComponent(vendor+'-'+rows[0][0]);
    }
    address.append(go);
    host.append(address);
  }
  function profile(product, vendor, items) {
    const maker = vendor.vendor_id;
    const records = mapped(maker);
    const [focus,stationName] = route(product?.category_slug || items[0]?.category_slug);
    const headline = records.length ? vendor.vendor_name+' · '+count(records.length)+' in the atlas' :
      product ? 'Explore the '+stationName : 'Explore the catalog in 3D';
    const text = records.length ? 'Explore the manufacturer’s facilities. The assembly site of each model remains unconfirmed.' :
      'Study an illustrative installation. Use the manufacturer’s documentation for product specifications.';
    const {box,actions} = panel(headline,text);
    vendorLink(maker,actions);
    if (!product && items.length) {
      const sample = items[0];
      const see = link('Inspect layers →','/tech/hardware/'+sample.sku_id+'#equipment-cutaway');
      see.title = 'Example · '+sample.sku_name;
      actions.append(see);
    }
    const build = link('Open '+stationName+' in 3D ↗',station(focus),'cf-launch');
    actions.append(build);
    const anchor = product ? $('#workshop .duo8') : $('#workshop .list8');
    if (!anchor) return;
    anchor.before(box);
    // The existing layer explorer and specifications stay in their original order.
    if (product) {
      const crumb = $('#workshop > p');
      if (!crumb) return;
      const shortcuts = create('span','cf-shortcuts');
      if (records.length) shortcuts.append(link(count(records.length)+' ↗',map(maker)));
      shortcuts.append(link('3D campus ↗',station(focus)));
      crumb.append(shortcuts);
    }
  }
  function cards(host,render) {
    if (!host) return;
    render();
    new MutationObserver(render).observe(host,{childList:true});
  }
  function directory() {
    const list = $('#workshop .list8');
    if (!list) return;
    cards(list,()=>{
      for (const a of list.querySelectorAll('a[href^="/tech/vendors/"]')) {
        const n = mapped(a.pathname.split('/').pop()).length;
        if (n && !a.querySelector('.cf-count')) {
          a.append(create('span','cf-count',count(n)+' on file'));
        }
      }
    });
  }
  function index(skus) {
    const group = $('#category8'), list = $('#rows8');
    if (!group || !list) return;
    const action = link('','', 'cf-index');
    const update = () => {
      const [focus,name] = route(group.value);
      action.href = station(focus);
      action.textContent = 'Explore '+name+' in 3D ↗';
    };
    group.addEventListener('change',update);
    update();
    group.closest('.filter8').append(action);
    cards(list,()=>{
      for(const a of list.querySelectorAll('a.product8[data-sku-transition]')){
        const use = skus.get(a.dataset.skuTransition);
        const parent = a.closest('article');
        if (!use || !parent || parent.querySelector('.cf-extra')) continue;
        const n = mapped(use.vendor_id).length;
        const extra = create('div','cf-extra');
        extra.append(link('Open layers','/tech/hardware/'+use.sku_id+'#equipment-cutaway'));
        if (n) extra.append(link(count(n)+' · '+use.vendor_name,map(use.vendor_id)));
        const [focus,name] = route(use.category_slug);
        const build = link('3D ↗',station(focus));
        build.setAttribute('aria-label','Explore the '+name+' in the 3D campus');
        extra.append(build);
        parent.append(extra);
      }
    });
  }
  function compare(skus) {
    // Comparison replaces its complete workspace after a pin change.
    cards(workshop,()=>{
      for (const btn of workshop.querySelectorAll('article button[data-pin]')) {
        const sku = skus.get(btn.dataset.pin);
        if (!sku || btn.parentNode.querySelector('.cf-extra')) continue;
        const actions = create('div','cf-extra');
        const n = mapped(sku.vendor_id).length;
        if (n) actions.append(link(count(n)+' · '+sku.vendor_name,map(sku.vendor_id)));
        const [focus,name] = route(sku.category_slug);
        actions.append(link('3D '+name+' ↗',station(focus)));
        btn.before(actions);
      }
    });
  }
  function rackLab() {
    const controls = $('main .controls'), row = controls?.closest('.split');
    if (!row) return;
    const {box,note,actions} = panel('Simulate this rack study','');
    const go = link('Open in 3D ↗',station('hall'),'cf-launch');
    actions.append(link('BOM Studio','/tools/bom-studio'),go);
    row.after(box);
    function sync() {
      const params = new URLSearchParams({focus:'hall'});
      const skipped = [], taken = [];
      for (const [id,key,min,max,unit,label] of [
        ['racks','racks',1,64,' racks','rack count'], ['kw','kw',5,150,' kW/rack','rack power'],
        ['use','load',10,100,'% load','load']
      ]) {
        const n = Number(controls.querySelector('#'+id)?.value);
        if (Number.isInteger(n) && n >= min && n <= max) {
          params.set(key,String(n));
          taken.push(n === 1 && key === 'racks' ? '1 rack' : n+unit);
        } else skipped.push(label+' (whole numbers from '+min+' to '+max+unit+')');
      }
      const cooling = {air:'air',door:'rear',dlc:'liquid'}[controls.querySelector('#cool')?.value];
      if (cooling) {
        params.set('cooling',cooling);
        taken.push({air:'air cooling',rear:'rear-door cooling',liquid:'liquid cooling'}[cooling]);
      } else skipped.push('immersion cooling');
      note.textContent = 'Transfer '+taken.join(' · ')+'. '+(skipped.length ?
        'The builder uses defaults for '+skipped.join(', ')+'.' :
        'Other settings use builder defaults.');
      go.href = '/studio/circuit.html?'+params;
    }
    controls.addEventListener('input',sync);
    controls.addEventListener('change',sync);
    $('#rackviz')?.addEventListener('odc:rack-update',sync);
    sync();
  }
  function init() {
    const main = $('main');
    if (!main || main.hasAttribute('data-circuit-links')) return;
    main.setAttribute('data-circuit-links','');
    if (path === '/tools/rack-lab') return rackLab();
    if (path === '/tech/teardown') {
      const {box,actions} = panel('From rack to processor','Explore how power and coolant reach the accelerator in a working 3D model.');
      actions.append(link('Rack & Pod Lab','/tools/rack-lab'),link('Open GPU in 3D ↗',station('gpu'),'cf-launch'));
      $('#view')?.after(box);
      return;
    }
    const inventory = $('#inventory');
    if (!inventory || !workshop) return;
    const {skus,vendors} = JSON.parse(inventory.textContent);
    const byId = new Map(skus.map(item=>[item.sku_id,item]));
    const before = $('.strip8 #duel8');
    if (before) before.before(link('Manufacturing','/manufacturing.html'));
    if (path === '/tech/vendors') return directory();
    if (path === '/tech/hardware') return index(byId);
    if (path === '/tech/hardware/compare') return compare(byId);
    const product = path.startsWith('/tech/hardware/') ? byId.get(slug) : null;
    const maker = product?.vendor_id || slug;
    const supplier = vendors.find(v=>v.vendor_id === maker);
    if (supplier) profile(product,supplier,skus.filter(s=>s.vendor_id === maker));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
