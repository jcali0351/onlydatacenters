// Shared across the static export and both read-only engines. Never reads a Studio save.
(() => {
  'use strict';
  const key = 'odc_workbench_v1';
  const dock = document.getElementById('odc-dock');
  const toast = document.querySelector('.odc-status');
  if (!dock) return;
  const path = location.pathname;
  // A BOM stamp is a file integrity check. It never goes through the corrections form.
  if (path === '/verify') {
    const mountVerifier = () => {
      document.getElementById('odc-bom-check')?.remove();
      const match = /^#bom-([a-f0-9]{64})$/.exec(location.hash);
      const main = document.querySelector('main');
      if (!main || !match) return;
      const expected = match[1];
      const panel = document.createElement('section');
      panel.id = 'odc-bom-check';
      panel.className = 'wb-fields wb-pad';
      panel.innerHTML = '<h2>Check a bill of materials</h2>'+
        '<p>Select the original RFP JSON. This check runs on your device. A match confirms the contents against the printed stamp, without checking current prices or supplier identity.</p>'+
        '<label>Expected SHA-256 <code dir="ltr" style="overflow-wrap:anywhere"></code></label>'+
        '<label>RFP JSON <input type="file" accept="application/json,.json"></label>'+
        '<p role="status"></p>';
      panel.querySelector('code').textContent = expected;
      const input = panel.querySelector('input');
      const status = panel.querySelector('[role=status]');
      input.addEventListener('change',async () => {
        const file = input.files[0];
        if (!file) {status.textContent = ''; return;}
        if (file.size>1024*1024) {status.textContent='Choose a report smaller than 1 MB.';return;}
        input.disabled=true;
        status.textContent='Checking the report…';
        try {
          const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());
          const stamp=',"sha256":"'+expected+'"}';
          if (!text.endsWith(stamp) || !Array.isArray(JSON.parse(text).lines)) throw Error();
          const bytes=new TextEncoder().encode(text.slice(0,-stamp.length)+'}');
          const digest=await crypto.subtle.digest('SHA-256',bytes);
          const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
          if (actual!==expected) throw Error();
          status.textContent='Match. The report contents agree with this stamp.';
        } catch {
          status.textContent='No match. Check that you selected the unedited RFP JSON for this stamp.';
        } finally {input.disabled=false;}
      });
      main.prepend(panel);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mountVerifier,{once:true});
    else mountVerifier();
    window.addEventListener('hashchange',mountVerifier);
  }
  const root = document.documentElement;
  const code = v => typeof v === 'string' && /^[a-zA-Z0-9_.-]{1,100}$/.test(v) ? v : null;
  const clean = (v,n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n) : '';
  const num = (v,min = 0,max = 1e9) => Number.isFinite(v) && v>=min && v<=max ? v : null;
  const int = (v,min,max) => Number.isInteger(v) ? num(v,min,max) : null;
  const choice = (v,options) => options.includes(v) ? v : null;
  function sanitize(raw) {
    const out = {};
    const s = raw?.site, g = raw?.gear, x = raw?.scenario;
    if (code(s?.facility_id) && clean(s.name,160)) {
      out.site = {facility_id:s.facility_id,name:clean(s.name,160),region:clean(s.region,120),
        mw:num(s.mw),year:int(s.year,2020,2032)};
    }
    if (g && typeof g === 'object') {
      const ids = Array.isArray(g.sku_ids) ? g.sku_ids : [];
      const slug = code(g.bom_slug);
      if (slug || (ids.length && ids.length<=4 && ids.every(code) && ids.length===new Set(ids).size)) {
        const lines = slug ? {bom_slug:slug} : {sku_ids:ids.slice(),
          quantities:ids.map((_,i)=>int(g.quantities?.[i],1,10000) || 1)};
        out.gear = {...lines, total_kw:num(g.total_kw,.0001), rack_kw:num(g.rack_kw,.0001),
          subtotal_usd:num(g.subtotal_usd,0,1e15), partial:g.partial === true};
      }
    }
    if (num(x?.target_mw,.000001,100000) && num(x?.pue,1,5) &&
        choice(x.cooling_mode,['air','dlc','door','bath'])) {
      out.scenario = {target_mw:x.target_mw,pue:+x.pue.toFixed(4),cooling_mode:x.cooling_mode,
        rack_kw:num(x.rack_kw,5,1000),racks:int(x.racks,1,64),utilization:int(x.utilization,1,100),
        climate:choice(x.climate,['cool','temperate','hot']),rejection:choice(x.rejection,['wet','dry','hybrid']),
        bus:choice(x.bus,['415V AC','48V DC','800V DC']),hw:code(x.hw)};
    }
    return out;
  }
  function read() {
    try {return sanitize(JSON.parse(localStorage.getItem(key)));} catch {return {};}
  }
  const node = (tag,text,cls) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  };
  const button = (text,fn,cls) => {
    const b = node('button',text,cls);
    b.type = 'button';
    b.addEventListener('click',fn);
    return b;
  };
  let state = read(), collapsed = false, timer, banner;
  const format = n => n.toLocaleString(document.documentElement.lang || 'en-US',{maximumFractionDigits:5});
  function notice(message) {
    clearTimeout(timer);
    toast.textContent = message;
    timer = setTimeout(()=>toast.replaceChildren(),4300);
  }
  function write(data) {
    state = sanitize(data);
    let saved = true;
    try {
      if (Object.keys(state).length) localStorage.setItem(key,JSON.stringify(state));
      else localStorage.removeItem(key);
    } catch { saved = false; }
    render();
    document.dispatchEvent(new CustomEvent('odc:workbench-change'));
    return saved;
  }
  function pin(slot,record) {
    const selected = sanitize({[slot]:record});
    if (!Object.hasOwn(selected,slot)) {notice('This selection is missing a required value.'); return false;}
    collapsed = false;
    notice(write({...state,...selected}) ? 'Pinned to Workbench' : 'Pinned on this page only. Storage is unavailable.');
    return true;
  }
  function describe() {
    const {site,gear,scenario} = state;
    const bits = [];
    if (site) {
      bits.push(site.name);
      if (site.mw != null) bits.push(format(site.mw)+' MW site'+(site.year?' · '+site.year:''));
    }
    if (scenario) bits.push(format(scenario.target_mw)+' MW IT','PUE '+format(scenario.pue));
    if (gear) {
      const n = gear.sku_ids?.length;
      bits.push(n ? n+' SKU'+(n===1?'':'s') : 'BOM');
      if (!scenario && gear.total_kw) bits.push(format(gear.total_kw)+' kW IT');
    }
    return bits.join(' · ');
  }
  const fiscal = '/tools/fiscal-ledger', permit = '/tools/permit-physics', reporting = '/legal/global-compliance';
  const bom = '/tools/bom-studio', rack = '/tools/rack-lab', dc = '/sim/800v-sst', fiber = '/sim/scale-across';
  function loadCase() {
    const {gear,scenario} = state;
    const updates = [];
    const set = (id,value) => {
      const control = document.getElementById(id);
      if (!control || value == null || !Number.isFinite(value)) return;
      if ((control.min && value < +control.min) || (control.max && value > +control.max)) return;
      control.value = value;
      updates.push(control);
    };
    const mw = scenario?.target_mw ?? (gear?.total_kw ? gear.total_kw/1000 : null);
    if (mw == null) return 'Pin a rack or IT scenario. Site power alone does not establish IT demand.';
    if (path===reporting) {
      set('it_kw',+(mw*1000).toFixed(5));
    } else {
      set('it_mw',mw);
      if (!updates.length) return 'IT load is outside this worksheet’s range. Inputs are unchanged.';
      set('pue',scenario?.pue);
      if (path === fiscal) set('utilization',scenario?.utilization);
    }
    if (!updates.length) return 'The worksheet is still loading. Try again when the inputs appear.';
    updates[0].dispatchEvent(new Event('input',{bubbles:true}));
    return path===reporting ? 'Loaded installed IT capacity. Annual readings are unchanged.'
      : 'Loaded '+format(mw)+' MW IT'+(scenario ? ' at PUE '+format(scenario.pue) : ' · existing PUE retained')+'.';
  }
  async function load(event) {
    const target = event.currentTarget;
    const status = target.nextElementSibling;
    target.disabled = true;
    try {
      let action = null;
      if ([fiscal,permit,reporting].includes(path)) action = loadCase;
      else document.dispatchEvent(new CustomEvent('odc:workbench-load',{detail:{
        state:sanitize(state),apply:fn=>{action = fn;}
      }}));
      const message = action ? await action() : 'Wait for the tool to finish loading.';
      if (status) status.textContent = message;
      notice(message);
    } catch {notice('Could not load this selection. Check the current equipment and inputs.');}
    finally {target.disabled = false;}
  }
  function offer() {
    if (!document.querySelector('main')) return;
    const {site,gear,scenario} = state;
    const compatible = path===bom ? gear : path===fiber ? (site||gear) :
      [rack,dc,fiscal,permit,reporting].includes(path) && (gear || scenario || site);
    if (!compatible) {banner?.remove(); banner = null; return;}
    if (!banner?.isConnected) {
      banner = node('div',null,'odc-load odc-ui');
      const anchor = document.querySelector('main .w4-head, main > .intro, #workshop > h1');
      if (anchor) anchor.after(banner);
      else document.querySelector('main').prepend(banner);
    }
    const description = path===bom ? 'Merge pinned quantities into this bill. Other items stay in place.'
      : path===reporting ? 'Use rack capacity only. Enter annual readings separately.' : describe();
    const label = node('span',description);
    label.setAttribute('role','status');
    banner.replaceChildren(button('Load Docked Context',load),label);
  }
  function render() {
    const active = Object.keys(state).length>0;
    dock.hidden = !active;
    dock.replaceChildren();
    root.style.setProperty('--odc-work',active ? '40px' : '0px');
    root.toggleAttribute('data-workbench',active);
    offer();
    if (!active) return;
    const summary = describe();
    const title = button('',() => {
      collapsed = !collapsed;
      render();
      dock.firstElementChild.focus({preventScroll:true});
    },'odc-dock-summary');
    title.append(node('b','Workbench'),node('span',summary));
    title.setAttribute('aria-expanded',String(!collapsed));
    title.title = summary;
    const actions = node('div',null,'odc-dock-actions');
    actions.hidden = collapsed;
    for (const [text,url] of [['Open in BOM',bom],['Test in 800V',dc],['Run Fiscal',fiscal],['Run Permit',permit]]) {
      const a = node('a',text);
      a.href = url;
      actions.append(a);
    }
    actions.append(button('Clear',()=> {
      if (write({})) notice('Workbench cleared');
      else notice('Storage is unavailable. Workbench cleared on this page.');
    }));
    dock.append(title,actions);
  }
  window.odcWorkbench = Object.freeze({get:()=>sanitize(state),pin,notice});
  window.addEventListener('storage',e=>{if (!e.key || e.key===key) {state=read();render();}});
  window.addEventListener('pageshow',e=>{if (e.persisted) {state=read();render();}});
  collapsed = matchMedia('(max-width:920px)').matches;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',render,{once:true});
  else render();
})();
