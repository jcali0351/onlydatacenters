// Five native disclosures. Routes and the text-only index are present in the first response.
(() => {
  'use strict';
  const one = (selector,root=document) => root.querySelector(selector);
  const all = (selector,root=document) => [...root.querySelectorAll(selector)];
  const top = one('#odc-busbar');
  if (!top) return;
  top.toggleAttribute('data-idle-atlas',location.pathname==='/twin');
  const prefs = window.odcPreferences;
  const html = document.documentElement;
  const mobile = matchMedia('(max-width: 920px)');
  const compact = top.dataset.chrome === 'compact';
  const boards = all('.odc-switchboard');
  const dialog = one('#odc-console');
  const input = one('#odc-q');
  const resultBox = one('#odc-results');
  const controls = one('.odc-control-row');
  const theme = one('[data-theme-switch]');
  const sound = one('[data-audio-switch]');
  const motion = one('[data-motion-switch]');
  const isOpen = el => el.matches(':popover-open');
  const make = (name,value) => {
    const el = document.createElement(name);
    if (value != null) el.textContent = value;
    return el;
  };
  function layout() {
    if (mobile.matches || compact) {
      one('.odc-pref-target').append(controls);
      one('.odc-mobile-theme').append(theme);
    } else {
      if (isOpen(one('#odc-settings'))) one('#odc-settings').hidePopover();
      one('#odc-controls').append(controls);
      one('.odc-pair',controls).after(theme);
    }
    size();
  }
  function size() {
    html.style.setProperty('--odc-top', Math.ceil(top.getBoundingClientRect().height) + 'px');
  }
  layout();
  mobile.addEventListener('change',layout);
  new ResizeObserver(size).observe(top);
  function reflect() {
    for (const button of all('[data-lens-value]')) {
      button.setAttribute('aria-pressed',button.dataset.lensValue === prefs.get('lens'));
    }
    const light = prefs.get('theme') === 'light';
    theme.title = light ? 'Switch to dark' : 'Switch to Vellum';
    theme.setAttribute('aria-label',theme.title);
    motion.textContent = 'Motion: ' + (window.odcMotion.matches ? 'Off' : 'On');
    motion.disabled = prefs.system.matches;
    motion.title = motion.disabled ? 'Reduced motion is enabled on this device' : '';
    sound.textContent = 'Audio: ' + (prefs.get('audio') === 'on' ? 'On' : 'Off');
    boards.filter(isOpen).forEach(panel => preview(panel, panel.activeLink));
  }
  all('[data-lens-value]').forEach(button => button.addEventListener('click',() => {
    prefs.set('lens',button.dataset.lensValue);
  }));
  theme.addEventListener('click',() => prefs.set('theme',prefs.get('theme') === 'dark' ? 'light' : 'dark'));
  motion.addEventListener('click',() => prefs.set('motion',prefs.get('motion') === 'on' ? 'off' : 'on'));
  document.addEventListener('odc:preferences',reflect);
  reflect();
  let audio;
  function tick() {
    if (prefs.get('audio') !== 'on' || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(()=>{});
      const time = audio.currentTime;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(1570,time);
      tone.frequency.exponentialRampToValueAtTime(340,time+.024);
      gain.gain.setValueAtTime(.034,time);
      gain.gain.exponentialRampToValueAtTime(.0001,time+.03);
      tone.connect(gain).connect(audio.destination);
      tone.start(time);
      tone.stop(time+.032);
    } catch { prefs.set('audio','off'); }
  }
  sound.addEventListener('click',() => {
    prefs.set('audio',prefs.get('audio') === 'on' ? 'off' : 'on');
    tick();
  });

  // A short allowlist keeps counts and search records independent of future response fields.
  const labels = {
    facilities:'located sites', rated:'sites with matched MW', skus:'Foundry SKUs',
    countries:'engine countries', hardware:'rack studies', topics:'catalog terms',
    vendors:'vendors', quotes:'listed offers', photos:'licensed hardware photos',
    jobs:'board openings', threads:'forum topics'
  };
  const readings = {};
  const labelFor = key => key==='photos' && readings.photos===1 ? 'licensed hardware photo' : labels[key];
  const format = n => Number(n).toLocaleString(html.lang || 'en-US');
  const stale = (stamp,ttl) => !Number.isFinite(stamp) || stamp>Date.now() || Date.now()-stamp>=ttl;
  const ttl = 60000;
  const pulseKey = 'odc_pulse_v1';
  const fetchData = async url => {
    const response = await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('Unavailable');
    return response.json();
  };
  function showCount(field,k) {
    const n = readings[k];
    if(n==null){ field.replaceChildren();return; }
    const value = make('b',format(n));
    // This number already uses Intl. Only the following label should be translated.
    value.translate = false;
    field.dir = 'auto';
    field.replaceChildren(value,document.createTextNode(' '+labelFor(k)));
  }
  function pulse() {
    all('[data-pulse]').forEach(el => {
      const keys = el.dataset.pulse === 'compact'
        ? ['facilities','rated','skus','jobs']
        : ['facilities','rated','skus','vendors','quotes','photos','jobs'];
      el.replaceChildren(...keys.filter(k=>readings[k]!=null).map(k => {
        const field = make('span');
        field.dataset.reading = k;
        showCount(field,k);
        return field;
      }));
      if (!el.children.length) el.textContent = 'Coverage unavailable';
    });
    for (const panel of boards.filter(isOpen)) {
      const key = panel.activeLink?.dataset.population;
      showCount(one('.odc-count',panel),key);
    }
  }
  function readCounts(obj) {
    const counts = {};
    for (const k of Object.keys(labels)) {
      if (Number.isSafeInteger(obj?.[k]) && obj[k]>=0) counts[k] = obj[k];
    }
    return counts;
  }
  let lastPulse = 0;
  async function coverage() {
    if (!stale(lastPulse,ttl)) return;
    let saved;
    try { saved=JSON.parse(sessionStorage.getItem(pulseKey)); } catch {}
    if (saved && !stale(saved.at,ttl) && Number.isInteger(saved.data?.facilities)) {
      lastPulse=saved.at;
      Object.assign(readings,readCounts(saved.data));
    } else {
      try {
        const data=readCounts(await fetchData('/api/v1/intelligence/pulse'));
        lastPulse=Date.now();
        Object.assign(readings,data);
        try {sessionStorage.setItem(pulseKey,JSON.stringify({at:lastPulse,data}));} catch {}
      } catch {
        for (const key of Object.keys(readings)) delete readings[key];
      }
    }
    pulse();
  }
  coverage();
  // The static translation dictionaries can arrive after the first count response.
  new MutationObserver(() => {
    pulse();
    for (const board of boards) one('nav',board).setAttribute('aria-label',one('.odc-board-head strong',board).textContent);
    const searchLabel=one('[data-omni] span').textContent;
    one('[data-omni]').setAttribute('aria-label',searchLabel);
    dialog.setAttribute('aria-label',searchLabel);
    input.placeholder=searchLabel;
    for(const board of boards.filter(isOpen)) preview(board,board.activeLink);
  }).observe(html,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('pageshow',e=>{if(e.persisted)coverage();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)coverage();});

  // The SVG pack is first-party artwork. Import geometry only, never arbitrary HTML.
  const art = new Map();
  async function drawing(folder,name) {
    if (!/^[a-z0-9_-]+$/.test(name)) return null;
    const url='/static/svg/'+folder+'/'+name+'.svg';
    if (!art.has(url)) art.set(url,(async () => {
      const r=await fetch(url,{credentials:'omit'});
      if (!r.ok) return null;
      const svg=new DOMParser().parseFromString(await r.text(),'image/svg+xml').documentElement;
      if (svg.localName!=='svg' || svg.namespaceURI!=='http://www.w3.org/2000/svg') return null;
      for (const el of [svg,...svg.querySelectorAll('*')]) {
        if (!/^(svg|g|title|desc|path|rect|circle|line|polyline|polygon|ellipse|text|tspan)$/.test(el.localName)) return null;
        if ([...el.attributes].some(a => /^(on|style|href|xlink:)/i.test(a.name)||/url\(/i.test(a.value))) return null;
      }
      return document.importNode(svg,true);
    })().catch(()=>null));
    return (await art.get(url))?.cloneNode(true);
  }
  window.odcDrawing = drawing;
  async function preview(panel,link) {
    if (!link) return;
    panel.activeLink = link;
    const scope=one('.odc-scope',panel);
    const key=link.dataset.previewMode;
    one('.odc-preview strong',panel).textContent=one('span',link).textContent;
    one('.odc-preview p',panel).textContent=link.dataset[prefs.get('lens')];
    showCount(one('.odc-count',panel),link.dataset.population);
    if (scope.dataset.mode === key && scope.children.length) return;
    scope.dataset.mode=key;
    const graphic=await drawing('switchboard',key);
    if (graphic && scope.dataset.mode === key) scope.replaceChildren(graphic);
  }
  const triggers=all('[popovertarget^="odc-bay-"]:not([popovertargetaction])');
  let focusFirst=false;
  let opener;
  for(const button of triggers) {
    button.setAttribute('aria-expanded','false');
    button.addEventListener('click',e=>{
      focusFirst = e.detail===0 || button.hasAttribute('data-sector');
      opener=button;
      tick();
    });
  }
  function closeBoards() {
    for (const board of boards) if (isOpen(board)) board.hidePopover();
  }
  for(const board of boards) {
    const links=all('a',board);
    board.addEventListener('toggle',e=>{
      const open=e.newState==='open';
      triggers.filter(b=>b.getAttribute('popovertarget')===board.id).forEach(b=>b.setAttribute('aria-expanded',open));
      if (!open) return;
      coverage();
      if (board.dataset.channel==='05') {loadSource('jobs');loadSource('threads');}
      board.scrollTop=0;
      const link=one('a[aria-current="page"]',board) || links[0];
      preview(board,link);
      if (focusFirst) link.focus({preventScroll:!mobile.matches});
      focusFirst=false;
    });
    for(const link of links) {
      link.addEventListener('pointerenter',()=>preview(board,link));
      link.addEventListener('focus',()=>preview(board,link));
    }
    board.addEventListener('keydown',e=>{
      if (e.key==='Escape') {
        e.preventDefault();
        board.hidePopover();
        opener?.focus({preventScroll:true});
      }
    });
    let start;
    board.addEventListener('touchstart',e=>{
      const p=e.touches[0];
      start=mobile.matches && board.scrollTop<=0 && e.touches.length===1 ? [p.clientX,p.clientY] : null;
    },{passive:true});
    board.addEventListener('touchend',e=>{
      if (!start) return;
      const p=e.changedTouches[0];
      if (p.clientY-start[1]>65 && Math.abs(p.clientX-start[0])<55 && isOpen(board)) board.hidePopover();
      start=null;
    },{passive:true});
  }

  // Parse only complete engineering queries. Incomplete input stays searchable.
  function calculate(q) {
    const decimal=(v,n)=>v.toLocaleString(html.lang || 'en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
    let m=q.match(/^(\d+(?:\.\d+)?)\s*kw\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*v(?:\s*dc)?$/i);
    if(m && +m[2]>0 && Number.isFinite(+m[1]*1000/+m[2])) {
      const kw=+m[1],volts=+m[2];
      return [decimal(kw*1000/volts,2)+' A DC',kw+' kW × 1,000 ÷ '+volts+' V',
        volts===800 && kw>=40 && kw<=650 && Number.isInteger(kw) ? '/sim/800v-sst?kw='+kw : '/tools/rack-lab?hw=custom&kw='+kw];
    }
    m=q.match(/^(\d+(?:\.\d+)?)\s*mw\s*(?:at|@)\s*pue\s*=?\s*(\d+(?:\.\d+)?)$/i);
    if(m && +m[2]>=1 && Number.isFinite(m[1]*m[2])) return [
      decimal(m[1]*m[2],1)+' MW utility meter demand',+m[1]+' MW IT × '+(+m[2])+' PUE',
      '/tools/impact?mw='+Number(m[1])+'&pue='+Number(m[2])+'&util=100'];
    m=q.match(/^(\d+(?:\.\d+)?)\s*km\s*(?:fiber|fibre)$/i);
    if(m && +m[1]>0) {
      const ms=Number(m[1])*1.4682/299.792458;
      return [decimal(ms,3)+' ms one-way / '+decimal(2*ms,3)+' ms RTT',
        'G.652.D · assumed group index 1.4682 · propagation only','/sim/scale-across?km='+Number(m[1])+'&spans='+Math.ceil(+m[1]/80)];
    }
    return null;
  }
  const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').trim();
  const excluded = s => /(?:^|[^a-z0-9])(?:pdb|nets|ix|peeringdb)(?:$|[^a-z0-9])/i.test(s);
  const clean = v => typeof v==='string' && v.length>0 && !excluded(v);
  const slug = v => clean(v) && /^[a-zA-Z0-9_.-]{1,120}$/.test(v) && !/^\.{1,2}$/.test(v);
  const row=(name,section,href,keywords='')=>({name,section,href,keywords:norm([name,section,keywords].join(' '))});
  function tools() {
    return [row('ODC Matrix','Home','/'),...all('.odc-banks a').map(a=>row(
      one('span',a).textContent,one('.odc-board-head strong',a.closest('.odc-switchboard')).textContent,
      a.getAttribute('href'),[a.pathname,a.dataset.public,a.dataset.engineer].join(' ')
    ))];
  }
  const endpoints={
    sites:'/api/v1/intelligence/globe/points',catalog:'/api/v1/intelligence/catalog',racks:'/api/v1/intelligence/hardware',
    vendors:'/api/v1/foundry/search?scope=vendors',
    jobs:'/api/v1/jobs',threads:'/api/v1/forum/topics'
  };
  function project(key,data) {
    if (key==='sites') return data.filter(v=>clean(v.name)&&clean(v.id)).map(v=>row(v.name,
      ['Facility',v.city||v.town,v.cc].filter(clean).join(' · '),'/intel/globe?id='+encodeURIComponent(v.id),
      [v.operator,v.town,v.state].filter(clean).join(' ')));
    if (key==='racks') return data.filter(t=>slug(t.slug)&&clean(t.name)&&clean(t.vendor)).map(t=>row(
      t.name,'Rack study · '+t.vendor,'/tech/hardware?q='+encodeURIComponent(t.name),t.vendor));
    if (key==='catalog') return data.filter(t=>slug(t.slug)&&clean(t.name)).map(t=>row(
      t.name,'Component · '+t.category,'/tech/catalog?id='+encodeURIComponent(t.slug),t.category));
    if (key==='jobs') {
      const age=Date.parse(data.checked);
      if (!Number.isFinite(age) || Date.now()-age>72*3600000) return [];
      return data.jobs.filter(j=>clean(j.title)&&clean(j.employer)).map(j=>row(j.title,
        ['Job',j.employer,j.location].filter(clean).join(' '),'/jobs/?q='+encodeURIComponent(j.title),clean(j.group)?j.group:''));
    }
    if (key==='threads') return data.topics.filter(t=>slug(t.slug)&&clean(t.question)).map(t=>row(
      t.question,'Forum','/forum#'+t.slug,[t.anchor,t.channel].filter(clean).join(' ')));
    if (key==='vendors') return data.items.filter(v=>slug(v.vendor_id)&&clean(v.vendor_name)).map(v=>row(
      v.vendor_name,'Vendor','/tech/vendors/'+v.vendor_id));
    return data.items.filter(p=>slug(p.sku_id)&&clean(p.sku_name)&&clean(p.vendor_name)).map(p=>row(
      p.sku_name,'SKU · '+p.vendor_name,'/tech/hardware/'+p.sku_id,p.sku_id));
  }
  const cache=new Map();
  function loadSource(key,q='') {
    const token=key+'|'+norm(q);
    const old=cache.get(token);
    if (old && !stale(old.time,key==='sites'?300000:ttl)) return old.promise;
    const url=endpoints[key] || '/api/v1/foundry/search?q='+encodeURIComponent(q);
    const promise=fetchData(url).then(data=>{
      const rows=project(key,data);
      if (key==='jobs' || key==='threads') {
        readings[key]=rows.length;
        pulse();
      }
      return rows;
    }).catch(()=>{cache.delete(token);return null;});
    if(cache.size>=36) cache.delete(cache.keys().next().value);
    cache.set(token,{time:Date.now(),promise});
    return promise;
  }
  const summary=one('.odc-summary',dialog);
  let sequence=0, timer, cursor=0;
  function paint(rows,status,calc=false) {
    cursor=0;
    summary.textContent=status;
    resultBox.replaceChildren(...rows.map((r,i)=>{
      const link=make('a');
      link.href=r.href;
      link.className=i===0?'odc-picked':'';
      link.translate = false;
      const desc=make('span');
      desc.append(make('strong',r.name),make('small',r.section));
      link.append(desc,make('i',calc?'Open in Lab ↗':'↗'));
      return link;
    }));
    resultBox.scrollTop=0;
  }
  function search() {
    const seq=++sequence;
    clearTimeout(timer);
    const q=input.value.trim();
    const calc=calculate(q);
    if(calc) {paint([row(...calc)],'Quick calculation',true);return;}
    if(excluded(q)) {paint([],'No matching public records');return;}
    const term=norm(q);
    const words=term.split(/\s+/);
    const score=r=>norm(r.name).startsWith(term)?0:norm(r.name).includes(term)?1:2;
    const filter=rows=>rows.filter(r=>words.every(w=>r.keywords.includes(w))).sort((a,b)=>score(a)-score(b));
    const matches=filter(tools());
    if(!q) {paint(matches,'Tools and destinations · '+matches.length);return;}
    paint(matches,'Searching public records…');
    timer=setTimeout(async()=>{
      const sources=['sites','catalog','racks','vendors','jobs','threads','skus'];
      const groups=await Promise.all(sources.map(k=>loadSource(k,k==='skus'?q:'')));
      if (sequence!==seq || !dialog.open) return;
      const found=[...matches];
      groups.forEach((group,i)=>{
        if (group) found.push(...(sources[i]==='skus'?group:filter(group)).slice(0,8));
      });
      found.sort((a,b)=>score(a)-score(b));
      paint(found,(found.length ? found.length+' results shown':'No matches')+(groups.some(g=>g===null)?' · Some sources unavailable':''));
    },165);
  }
  function showConsole() {
    closeBoards();
    if(dialog.open) return;
    input.value='';
    dialog.showModal();
    search();
    input.focus();
  }
  one('[data-omni]').addEventListener('click',showConsole);
  input.addEventListener('input',search);
  dialog.addEventListener('close',()=>{sequence++;clearTimeout(timer);});
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
  });
  input.addEventListener('keydown',e=>{
    const results=all('a',resultBox);
    if (!results.length) return;
    if (e.key==='Enter') {e.preventDefault();results[cursor].click();return;}
    if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    results[cursor].classList.remove('odc-picked');
    cursor=(cursor+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;
    results[cursor].classList.add('odc-picked');
    results[cursor].scrollIntoView({block:'nearest'});
  });
  window.addEventListener('keydown',e=>{
    if (e.isComposing || e.repeat || e.altKey || e.defaultPrevented) return;
    const key=e.key.toLowerCase();
    const chord=(e.metaKey || e.ctrlKey) && key==='k';
    if (!chord && (e.metaKey || e.ctrlKey || e.shiftKey || !['/','m'].includes(key))) return;
    if (!chord && (e.target.closest?.('input,textarea,select,[contenteditable=true]')||e.target.isContentEditable)) return;
    if (one('dialog[open]:not(#odc-console,[data-arcade=page])')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (chord || key==='/') {showConsole();return;}
    const button=mobile.matches ? one('.odc-thumb [data-active]') : one('[data-sector]');
    button.focus({preventScroll:true});
    button.click();
  },true);
})();
