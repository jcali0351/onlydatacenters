// Five native disclosures. Routes and the text-only index are present in the first response.
(() => {
  'use strict';
  const one = (selector,root=document) => root.querySelector(selector);
  const all = (selector,root=document) => [...root.querySelectorAll(selector)];
  const make = (name,value) => {
    const el = document.createElement(name);
    if (value != null) el.textContent = value;
    return el;
  };
  const top = one('#odc-busbar');
  if (!top) return;
  top.toggleAttribute('data-idle-atlas',location.pathname==='/twin');
  const prefs = window.odcPreferences;
  const html = document.documentElement;
  const mobile = matchMedia('(max-width: 920px)');
  const compact = top.dataset.chrome === 'compact';
  const boards = all('.odc-switchboard');
  // Older static exports and engine templates still have the previous Foundry menu.
  const atlasPath = '/manufacturing.html';
  const vendors = one('.odc-bank a[href="/tech/vendors"]');
  if (vendors && !one(`.odc-bank a[href="${atlasPath}"]`)) {
    const link = make('a');
    link.href = atlasPath;
    link.dataset.previewMode = 'globe';
    link.dataset.population = '';
    link.dataset.public = 'Explore the factories behind data center equipment and see what their makers report.';
    link.dataset.engineer = 'Filter plants by manufacturer, equipment category and status, then check each source and date.';
    if (location.pathname === atlasPath) link.setAttribute('aria-current','page');
    const arrow = make('i','↗');
    arrow.setAttribute('aria-hidden','true');
    link.append(make('span','Manufacturing Atlas'),arrow);
    vendors.after(link);
  }
  // Support the existing static exports and the independently served engines.
  const circuitPath='/studio/circuit.html';
  const studio=one('.odc-bank a[href="/studio/"]');
  if(studio&&!one('.odc-bank a[href="/studio/circuit.html"]')){
    const link=make('a'),arrow=make('i','↗');
    link.href=circuitPath;
    Object.assign(link.dataset,{previewMode:'studio-3d',population:'',
      public:'Build a campus and follow electricity, heat and data through its equipment.',
      engineer:'Compare IT demand, supply capacity, UPS losses and heat rejection under load.'});
    arrow.setAttribute('aria-hidden','true');
    link.append(make('span','Circuit · 3D Builder'),arrow);
    studio.after(link);
  }
  const rackPath='/studio/rack.html';
  if(location.pathname==='/forum'||location.pathname.startsWith('/forum/')){
    import('/static/rack/discussion.js').catch(()=>{}); // Forum remains readable if the optional lab is offline.
  }
  const circuitLink=one('.odc-bank a[href="/studio/circuit.html"]');
  if(circuitLink&&!one('.odc-bank a[href="/studio/rack.html"]')){
    const link=make('a'),arrow=make('i','↗');
    link.href=rackPath;
    Object.assign(link.dataset,{previewMode:'rack-xray',population:'',
      public:'Fill a 3D cabinet, explore its components and watch what happens when cooling stops.',
      engineer:'Place hardware by rack unit, trace A/B feeds, simulate faults and export your inventory.'});
    if(location.pathname===rackPath)link.setAttribute('aria-current','page');
    arrow.setAttribute('aria-hidden','true');
    link.append(make('span','Rack Studio · 3D'),arrow);
    circuitLink.after(link);
  }
  function circuitModule(name){
    const file='/static/circuit/'+name;
    const style=make('link'),script=make('script');
    style.rel='stylesheet';style.href=file+'.css?v=1';
    script.src=file+'.js?v=1';
    document.head.append(style,script);
  }
  if(one('.dc-record')||location.pathname==='/site.html'||location.pathname.startsWith('/data-center-')){
    document.addEventListener('dc:record',e=>{
      if(!window.odcCircuitProfile)window.odcCircuitRecord=e.detail;
    },{once:true});
    circuitModule('profile');
  }
  if(/^\/(?:tech\/(?:hardware|vendors)(?:\/|$)|tech\/teardown\/?$|tools\/rack-lab\/?$)/.test(location.pathname)){
    circuitModule('foundry');
  }
  const selector=one('main nav[aria-label="Choose your mode"]');
  if(selector&&!one('a[href*="circuit.html"]',selector)){
    const entry=make('a'),pic=make('span'),img=make('img');
    entry.href=circuitPath;pic.className='image';img.alt='';img.src='/static/circuit/campus.webp';
    pic.append(img);
    entry.append(pic,make('small','Interactive model'),make('h2','Circuit'),
      make('p','Place equipment in 3D, follow power to the GPU and see how your campus handles a grid outage.'),
      make('b','Build a campus →'));
    selector.prepend(entry);
    selector.style.gridTemplateColumns='repeat(auto-fit,minmax(min(100%,320px),1fr))';
  }
  if(selector&&!one('a[href*="rack.html"]',selector)){
    const entry=make('a'),pic=make('span'),img=make('img');
    entry.href=rackPath;pic.className='image';img.alt='';img.src='/static/rack/rack.png';
    pic.append(img);
    entry.append(pic,make('small','3D equipment lab'),make('h2','Rack Studio'),
      make('p','Fit equipment into a cabinet, explore its internals, then test power and cooling failures.'),
      make('b','Build a rack →'));
    selector.prepend(entry);
  }
  if(location.pathname===circuitPath){
    const footer=one('#circuit footer'),link=make('a','Rack Studio ↗');
    link.href=rackPath;footer?.append(link);
  }
  if(location.pathname==='/tools/rack-lab'||location.pathname.startsWith('/tech/hardware')){
    const strip=one('.strip8');
    if(strip&&!strip.querySelector('a[href="/studio/rack.html"]')){
      const link=make('a','Build a 3D rack ↗');link.href=rackPath;strip.append(link);
    }
  }
  // Let static lessons load the same four-layer engineering plates as the studio.
  if(/^\/learn-(?:power|cloud|data-centers|training|answering|siting)\.html$/.test(location.pathname)
    && !one('script[src*="/odc-cutaway.js"]')){
    const css=make('link');
    css.rel='stylesheet';css.href='/static/css/odc-cutaway.css?v=1';document.head.append(css);
    for(const file of ['js/odc-cutaway-systems','js/odc-cutaway-plant','js/odc-cutaway-links',
                       'circuit/anatomy','circuit/thermal','js/odc-cutaway']){
      const script=make('script');script.async=false;script.src='/static/'+file+'.js?v=14';
      document.head.append(script);
    }
  }
  // SITEMAP-001: bridge former exported headers/footers until the next export.
  const siteMapPath = '/sitemap.html';
  const sourceLink = one('#odc-bay-05 .odc-bank a[href="/sources.html"]');
  if (sourceLink && !one('.odc-bank a[href="/sitemap.html"]')) {
    const siteMapLink = make('a');
    siteMapLink.href = siteMapPath;
    siteMapLink.dataset.previewMode = 'bom-stack';
    siteMapLink.dataset.population = '';
    siteMapLink.dataset.public = 'Explore the full website, its core navigation and every indexed page.';
    siteMapLink.dataset.engineer = 'Browse the XML sitemap branches, search canonical destinations and follow site links.';
    if (location.pathname === siteMapPath) siteMapLink.setAttribute('aria-current','page');
    const arrow = make('i','\u2192');
    arrow.setAttribute('aria-hidden','true');
    siteMapLink.append(make('span','Site Map'),arrow);
    sourceLink.parentElement.querySelector('strong').after(siteMapLink);
  }
  // ENGINEER-001: older Foundry menus predate the Engineering Brief.
  const briefPath = '/engineering.html';
  const rackLab = one('#odc-bay-02 .odc-bank a[href="/tools/rack-lab"]');
  if (rackLab && !all('#odc-bay-02 .odc-bank a[href]').some(a => a.origin === location.origin && a.pathname === briefPath)) {
    const brief = make('a');
    brief.href = briefPath;
    brief.dataset.previewMode = 'studio-3d';
    brief.dataset.population = '';
    brief.dataset.public = 'Carry an explicit local project brief across the Matrix engineering tools.';
    brief.dataset.engineer = 'Validate scenario assumptions, capture docked context, export and review six engineering steps.';
    if (location.pathname === briefPath) brief.setAttribute('aria-current','page');
    const arrow = make('i','\u2197');
    arrow.setAttribute('aria-hidden','true');
    brief.append(make('span','Engineering Brief'),arrow);
    rackLab.after(brief);
  }
  // DECISION-001: older Foundry menus predate the Decision Lab.
  const labPath = '/decision-lab.html';
  const briefLink = one('#odc-bay-02 .odc-bank a[href="/engineering.html"]');
  if (briefLink && !all('#odc-bay-02 .odc-bank a[href]').some(a => a.origin === location.origin && a.pathname === labPath)) {
    const lab = make('a');
    lab.href = labPath;
    lab.dataset.previewMode = 'fiscal-bars';
    lab.dataset.population = '';
    lab.dataset.public = 'Compare three data center designs and see which costs least and what would change that.';
    lab.dataset.engineer = 'Test power, water and cost assumptions with ranges, tipping points and 2,000 what-if runs.';
    if (location.pathname === labPath) lab.setAttribute('aria-current','page');
    const arrow = make('i','\u2197');
    arrow.setAttribute('aria-hidden','true');
    lab.append(make('span','Decision Lab'),arrow);
    briefLink.after(lab);
  }
  // CONTACT-002: fill Contact Us in older native menu shells.
  const contactPath = '/contact.html';
  const mapMenuLink = one('#odc-bay-05 .odc-bank a[href="/sitemap.html"]');
  const contactBank = mapMenuLink?.closest('.odc-bank');
  if (contactBank && !all('a[href]',contactBank).some(link => link.pathname === contactPath && link.origin === location.origin)) {
    const contactLink = make('a');
    contactLink.href = contactPath;
    contactLink.dataset.previewMode = 'optics';
    contactLink.dataset.population = '';
    contactLink.dataset.public = 'Send feedback, corrections or partnership inquiries.';
    contactLink.dataset.engineer = 'Include a public source and site page for data corrections.';
    if (location.pathname === contactPath) contactLink.setAttribute('aria-current','page');
    const arrow = make('i','\u2192');
    arrow.setAttribute('aria-hidden','true');
    contactLink.append(make('span','Contact Us'),arrow);
    mapMenuLink.before(contactLink);
  }
  const ownFooter = one('footer.tc-footer') || (all('footer').length === 1 ? one('footer') : null);
  if (ownFooter && !all('a[href]',ownFooter).some(link => link.pathname === siteMapPath)) {
    const terms = all('a[href]',ownFooter).find(link => link.pathname === '/terms.html');
    const link = make('a','Site map');
    link.href = siteMapPath;
    if (terms?.parentElement?.tagName === 'LI') {
      const item = make('li');
      item.append(link);
      terms.parentElement.after(item);
    } else {
      ownFooter.append(link);
    }
  }
  // Load the film treatment only for registered pages. Keep standalone maps,
  // games and the existing homepage movie out of the loading path.
  if (one('.odc-bank a[aria-current="page"]') && !location.pathname.startsWith('/studio/') &&
      !['/twin','/intel/globe',atlasPath,'/tools.html','/ai-hub.html','/forum',siteMapPath].includes(location.pathname)) {
    const films=document.createElement('script');
    films.src='/static/js/odc-heroes.js?v=kinetic-1';
    document.head.append(films);
  }
  function dismiss(panel) {
    const hide=()=>{ if (isOpen(panel)) panel.hidePopover(); };
    if (window.odcClose) window.odcClose(panel,hide); else hide();
  }
  const dialog = one('#odc-console');
  const input = one('#odc-q');
  const resultBox = one('#odc-results');
  const controls = one('.odc-control-row');
  const theme = one('[data-theme-switch]');
  const sound = one('[data-audio-switch]');
  const motion = one('[data-motion-switch]');
  const isOpen = el => el.matches(':popover-open');
  function layout() {
    if (mobile.matches || compact) {
      one('.odc-pref-target').append(controls);
      one('.odc-mobile-theme').append(theme);
    } else {
      if (isOpen(one('#odc-settings'))) dismiss(one('#odc-settings'));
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
  function tick() {
    if (prefs.get('audio') === 'on') window.odcFoley?.('switch');
  }
  sound.addEventListener('click',() => {
    prefs.set('audio',prefs.get('audio') === 'on' ? 'off' : 'on');
    if (prefs.get('audio') === 'on') window.odcEnableFoley?.();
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
    value.dataset.total = n;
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
  // Destination geometry is keyed by canonical path, independent of translated names.
  const symbols={
    '/twin': 'M3 9l9-5 9 5-9 5zM3 9v7l9 5 9-5V9M12 14v7M7.5 6.5l9 5v7',
    '/map.html': 'M2.5 5.5l6-3 7 3 6-3v16l-6 3-7-3-6 3zM8.5 2.5v16M15.5 5.5v16',
    '/directory.html': 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM3 7h4M3 12h4M3 17h4M11 8h5M11 12h5M11 16h3',
    '/intel/globe': 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0zM12 2.5c5 5 5 14 0 19-5-5-5-14 0-19zM2.5 12h19',
    '/ai.html': 'M2 21h20M4 21V6l9-3v18M13 10h7v11M8 9h1M8 13h1M8 17h1M16.5 14h.5M16.5 17.5h.5',
    '/places.html': 'M19 9c0 4.8-7 11-7 11S5 13.8 5 9a7 7 0 0 1 14 0zM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0zM6 22h12',
    '/near.html': 'M3 10.5L21 3l-7.5 18-2.2-8.3z',
    '/orbital/sentinel': 'M21.5 12a9.5 9.5 0 1 1-9.5-9.5M17 12a5 5 0 1 1-5-5M12 12l7-8M18 16h.1',
    '/live/nerve': 'M3.1 9a9.4 9.4 0 0 1 17.8 0M3.1 15a9.4 9.4 0 0 0 17.8 0M2 12h5.5L10 7l3.5 10 2.5-5h6',
    '/satellite.html': 'M8 10l6-6 6 6-6 6zM9 9L5 5 2 8l4 4zM15 15l4 4-3 3-4-4zM3 15a6 6 0 0 0 6 6M6.5 14.5a3 3 0 0 0 3 3M17 7l4-4',
    '/live/pipeline': 'M3 3v17h18M7 5h6v2H7zM11 10h8v2h-8zM15 15h6v2h-6z',
    '/radar': 'M17 5a8.5 8.5 0 1 0 3.5 9M17 2v4h-4M12 8v4l3 2M20 8v3M18.5 9.5h3',
    '/forensics/correlate': 'M8 3h8M10 3v6L3.5 18.5A1.6 1.6 0 0 0 5 21h14a1.6 1.6 0 0 0 1.5-2.5L14 9V3M7 14h10M10 17.5h.1M14 18h.1',
    '/tools/compare': 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    '/compare.html': 'M3 4h18v16H3zM3 9h18M12 9v11M6.5 13h2M15.5 13h2M6.5 16.5h2M15.5 16.5h2',
    '/what-runs-here.html': 'M4 3.5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zM10 7l5.5 3.5L10 14zM12 17.5V21M8 21h8',
    '/tech/hardware': 'M3 4h18v6H3zM3 14h18v6H3zM6.5 7h.1M6.5 17h.1M13 7h4M13 17h4',
    '/tech/vendors': 'M2 9l2-6h16l2 6a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0zM4 12v9h16v-9M9 21v-6h6v6',
    '/manufacturing.html': 'M2 21V11l7-4v5l7-4v4h5l-1-9h-3l-1 9M21 12v9H2M6 16h1m3 0h1m3 0h3',
    '/chips.html': 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
    '/tech/catalog': 'M3 3h7v7H3zM17.5 2.5l4 7h-8zM10 17.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0zM17.5 13.5l4 4-4 4-4-4z',
    '/tech/teardown': 'M7 9V3h10v6M7 15v6h10v-6M3 12h18M10 6h4M10 18h4M3 5v3M21 5v3M3 16v3M21 16v3',
    '/tech/stack': 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    '/inside.html': 'M3 3h18v18H3zM8 8h8v8H8zM3 3l5 5M21 3l-5 5M3 21l5-5M21 21l-5-5M3 10l5 1M3 14l5-1M21 10l-5 1M21 14l-5-1',
    '/field-guide.html': 'M2 4q5-1.5 10 1.5Q17 2.5 22 4v15q-5-1.5-10 1.5Q7 17.5 2 19zM12 5.5v15M16 4v7l2-1.5 2 1.5V4',
    '/tools/bom-studio': 'M8 5H5v16h14V5h-3M9 2.5h6v5H9zM8 12l1 1 2-2M14 12h2M8 17l1 1 2-2M14 17h2',
    '/tech/hardware/compare': 'M12 3v18M7 21h10M5 6h14M5 6l-3 8h6zM19 6l-3 8h6zM2 14q3 5 6 0M16 14q3 5 6 0',
    '/tools/rack-lab': 'M3 4h7v13H3zM14 4h7v13h-7zM5.5 8h2M5.5 12h2M16.5 8h2M16.5 12h2M6.5 17v4h11v-4',
    '/sim/800v-sst': 'M14 2 5 13h6l-1 9 9-11h-6zM2 5h5M4.5 2.5v5M17 19h5',
    '/live/grid': 'M3 9V5q0-2 2-2h14q2 0 2 2v4M2 13h5l3-6 4 10 3-6 1 2h4M3 17v2q0 2 2 2h14q2 0 2-2v-2',
    '/power/nuclear-btm': 'M2 21h20M3 21Q6 14 5 8h8q-1 6 2 13M16 11h3q0 6 2 10M6 17h6M8 5q0-3 3-3M13 5q0-2 2-2h3',
    '/tools/campus-builder': 'M2 21h20M4 21V5l9-2v18M13 12h7v9M7.5 9h2m-2 4h2m-2 4h2M16 6h6m-3-3v6',
    '/sim/scale-across': 'M2 9h4v6H2M6 12h3m6 0h3m0-3h4m-4 0v6h4M12 11.9v.2M8 5l1.5 2M12 3v3m4-1-1.5 2M8 19l1.5-2M12 21v-3m4 1-1.5-2',
    '/tools/network-xray': 'M3 3h5v5H3zM16 16h5v5h-5zM3 16h5v5H3zM16 3h5v5h-5zM8 5.5h8M5.5 8v8m13-8v8M8 18.5h8M8 16l8-8',
    '/tools/latency': 'M12 6a8 8 0 1 0 8 8 8 8 0 0 0-8-8ZM9 2h6m-3 0v4m6 2 2-2m-8 8 4-4M7 14h1m4 4v1m4-5h1',
    '/live/inference': 'M20.5 12a9 9 0 1 1-10-9M11.5 3C6.5 7 6.5 17 11.5 21M15 13q0 5-3.5 8M3 12h8m2-6q4 0 5-4 1 4 4 4-3 1-4 5-1-4-5-5Z',
    '/tools/compute-econ': 'M9 19H5V5h14v4M8 5V2m4 3V2m4 3V2M5 8H2m3 4H2m3 4H2m6 3v3M9 13V9h4M22 16.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM16.5 14.5v4',
    '/tools.html': 'M21 6a6 6 0 0 1-7.5 7.5L6 21a2.1 2.1 0 0 1-3-3l7.5-7.5A6 6 0 0 1 18 3l-4 4 3 3z',
    '/sim/frontier-arbitrage': 'M12 2v2m0 5v3m0 5v5M4 4h14l3 2.5L18 9H4zM20 12H6l-3 2.5L6 17h14zM8 22h8',
    '/tools/site-finder': 'M15 8.5c0 5-6.5 11-6.5 11S2 13.5 2 8.5a6.5 6.5 0 1 1 13 0ZM11 8.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM21 16.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM20 19.5l2.5 2.5',
    '/calculators.html': 'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM8 6h8v3H8zM8 13h.2m3.8 0h.2m3.8 0v5m-8 0h.2m3.8 0h.2',
    '/policy/moratoriums': 'M2 8l10-6 10 6H2ZM5 11v6m4.5-6v6m5-6v6m4.5-6v6M4 18h16M2 21h20',
    '/legal/covenants': 'M12 2q3.5 3 8 3v6q0 7-8 11-8-4-8-11V5q4.5 0 8-3ZM8 12l3 3 5-6',
    '/legal/global-compliance': 'M8 5H5v17h14V5h-3M9 2h6l1 5H8zM9 18v-4m3 4v-8m3 8v-6',
    '/tools/fiscal-ledger': 'M5 3h15v18H5zM2 7h5m-5 5h5m-5 5h5M10 8h7m-7 4h7m-7 4h7M13 8v8',
    '/tools/permit-physics': 'M3 8h6a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3',
    '/tools/civic-brief': 'M3 10h18v3H3zM6 13l1 8h10l1-8M5 21h14M7 10V6l4-2m0 0 2-1m-3 13h4',
    '/tools/impact': 'M2 12l7-6 7 6M4 11v10h10V11M8 21v-5h3v5M19 21v-7m-2 0h5l-3-6h2l-3-6-3 6h2l-1 2',
    '/neighbors.html': 'M16 13.5V5a2.5 2.5 0 0 1 5 0v8.5a4 4 0 1 1-5 0ZM18.5 11v7M2 9q3 3 0 6m3-9q5 6 0 12M8 3q7 9 0 18',
    '/debate.html': 'M3 3h13v11H9l-5 4v-4H3zM19 8h2v10h-1v4l-5-4h-4M7 7h5M7 10h3',
    '/studio/': 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM11.5 4v16M5.5 9v6l4-3ZM14 10l3-1.7 3 1.7v4l-3 1.7-3-1.7ZM14 10l3 1.8 3-1.8M17 12v3.7',
    '/studio/arcade.html': 'M8 5.5h8q4 0 4.7 4l1.1 6.4c.5 3.1-2.2 4.3-4.1 2.2l-2.6-3H8.9l-2.6 3c-1.9 2.1-4.6.9-4.1-2.2l1.1-6.4q.7-4 4.7-4ZM5.4 10.5h4M7.4 8.5v4M15 11.8h.2M17.4 9.3h.2',
    '/studio/rack.html':'M4 2H20V8H4ZM4 9H20V15H4ZM4 16H20V22H4ZM7 5H9M7 12H9M7 19H9',
    '/studio/circuit.html':'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5M12 12v10',
    '/studio/engineer.html': 'M3.5 15v-1.5A8.5 8.5 0 0 1 9 5.6M15 5.6a8.5 8.5 0 0 1 5.5 7.9V15M10 11 9 4h6l-1 7M3 15h18l1 3q-10 3-20 0ZM6.6 11v1M17.4 11v1',
    '/campus-3d.html': 'M2 10l7-3.5 7 3.5v8l-7 3.5L2 18ZM2 10l7 3.5 7-3.5M9 13.5v8M9 6.5V5l6-3 7 3.5V15l-6 3M22 5.5l-6 3V10M5.5 14.5v2M12.5 14.5v2',
    '/ai-hub.html': 'M12 7.5l4 2.3v4.4l-4 2.3-4-2.3V9.8ZM12 7.5V5M8 9.8 5.5 8.4M8 14.2l-2.5 1.4M12 16.5V19M16 14.2l2.5 1.4M16 9.8l2.5-1.4M10.5 3.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM2.5 7.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM2.5 16.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM10.5 20.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM18.5 16.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0ZM18.5 7.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0Z',
    '/learn-chips.html': 'M7 5h10q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V7q0-2 2-2ZM9 9h6v6H9ZM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3M19 8h3m-3 4h3m-3 4h3',
    '/learn-cooling.html': 'M12 2C9 6 4 10 4 14a8 8 0 0 0 16 0c0-4-5-8-8-12ZM12 9v9M8 11.2l8 4.6M8 15.8l8-4.6',
    '/glossary.html': 'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1ZM12 6v14M5 14l2-5 2 5M6 12.5h2M15 9l4-.5M15 12l4-.5M15 15l3-.4',
    '/forum': 'M4 3h11q2 0 2 2v7q0 2-2 2H8l-5 4v-4q-1 0-1-2V5q0-2 2-2ZM6 7h7M6 10h4M20 8q2 0 2 2v11l-4-3h-6q-2 0-2-1.5',
    '/jobs/': 'M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M2 11q3 2 8 2M14 13q5 0 8-2M10 12h4v3h-4Z',
    '/careers/radar': 'M9.5 19a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM12 16.5v-2q0-4-4-4H5V4M2 7l3-3 3 3M12 14.5q0-7 8.5-11.5M15 3h6v6',
    '/spotter': 'M3.5 7h3l2-3h7l2 3h3Q22 7 22 9v9q0 2-2 2H4q-2 0-2-2V9q0-2 1.5-2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM18.5 10h.2',
    '/news.html': 'M4 20h16q2 0 2-2V8h-4M4 20q-2 0-2-2V4h16v14q0 2 2 2M5.5 8h9M5.5 11.5h3v4.8h-3ZM12 11.5h2.5M12 15.5h2.5',
    '/developers/mcp': 'M8 3v5M16 3v5M5 8h14v3a7 7 0 0 1-14 0ZM12 18v4M8.5 12H10M14 12h1.5',
    '/verify': 'M11 21H5q-2 0-2-2V5q0-2 2-2h9l3 3M6.5 8h6M6.5 12h3M11 17l8-8 3 3-8 8-4 1ZM17 11l3 3',
    '/tools/embeds': 'M4 3.5h16q2 0 2 2v13q0 2-2 2H4q-2 0-2-2v-13q0-2 2-2ZM2 8h20M5 5.8h.2M8 11.5l-3 2.7L8 17M16 11.5l3 2.7-3 2.8M13 11l-2 6.5',
    '/data.html': 'M3 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0ZM3 6v11.5Q3 21 11 21M3 12q0 3.5 8 3.5M19 6v5M13 17h9M18 13l4 4-4 4',
    '/methodology.html': 'M9.5 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM10.5 7 4 21M13.5 7 20 21M3 12q9 7 18 0M12 13v4',
    '/sources.html': 'M7 3h14v14H7ZM17 21H3V7M10.5 8h2l-1 4h-2l1-4ZM16 8h2l-1 4h-2l1-4Z',
  };
  const channels={
    '01':'M20.7 12a8.7 8.7 0 1 1-17.4 0 8.7 8.7 0 0 1 17.4 0ZM12 3.3c-5.6 4-5.6 13.4 0 17.4 5.6-4 5.6-13.4 0-17.4ZM3.6 11h16.8M2 17Q10 21 22 9',
    '02':'M12 2 3 6v12l9 4 9-4V6ZM3 6l9 4 9-4M12 10v12M6 10l3 1.3M6 13l3 1.3M6 16l3 1.3M15 12l3-1.4m-3 5 3-1.4',
    '03':'M2 12h4l4-10 4 20 4-10h4M4 6h2M18 18h2',
    '04':'M2 9l10-6 10 6v1H2ZM5 12v6m4.5-6v6m5-6v6m4.5-6v6M2 21h20',
    '05':'M12 2 2.5 7v10l9.5 5 9.5-5V7ZM2.5 7l9.5 5 9.5-5M12 12v10M7 4.6l9.5 5V14M7 14v-2',
  };
  function glyph(d) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    svg.classList.add('odc-glyph');
    const path=document.createElementNS(ns,'path');
    path.setAttribute('pathLength','100');
    path.setAttribute('d',d);
    svg.append(path);
    return svg;
  }
  // Decorative line work for each bank: routes, traces, waves, skyline and folded planes.
  const patterns={
    '01':'M8 38Q60 -18 115 38Q144 2 177 38Q250 -25 310 38M62 38Q136 -27 213 38Q235 5 267 38',
    '02':'M4 26H75l18-18h54l14 14h55l13-13h68M37 32h42L97 15h46l14 14h62l13-13h43M122 42h103l15-15h72',
    '03':'M3 25q17-10 34 0t34 0T105 25q15-40 30 0t30 0 30 0 30 0q15-17 30 0t30 0h30M23 25h273',
    '04':'M4 39h36V26h12v13h9V19h18v20h26V17l25-12 25 12v22h24V27h8V13h20v26h11V16h14v23h7V24h25v15h48M104 18h52m-41 6v14m10-14v14m10-14v14m10-14v14',
    '05':'M8 33l62-23 61 23 61-23 62 23 59-22M8 40 70 17 131 40 192 17 254 40 313 18M71 33l61-23 61 23 61-23 58 22'
  };
  function signature(channel) {
    const svg=glyph(patterns[channel]);
    svg.classList.replace('odc-glyph','odc-signature');
    svg.setAttribute('viewBox','0 0 320 48');
    const path=svg.firstElementChild;
    svg.append(path.cloneNode());
    return svg;
  }
  for (const button of all('.odc-channels .odc-channel',top)) {
    one('i',button).replaceChildren(glyph(channels[button.dataset.channel]));
  }

  // Count only displayed readings. The accessible number remains the final, localized value.
  const rolling=new WeakMap();
  function roll(values) {
    if (!values.length || window.odcMotion.matches) return;
    const numbers=new Intl.NumberFormat(html.lang || 'en-US');
    const start=performance.now();
    const token={};
    const active=values.filter(value=>Number(value.dataset.total)>0);
    for (const value of active) rolling.set(value,token);
    function frame(now) {
      const t=window.odcMotion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/560));
      let more=false;
      for (const value of active) {
        if (rolling.get(value)!==token) continue;
        if (t===1 || !value.isConnected || !value.closest(':popover-open')) {
          value.removeAttribute('data-rolling');
          rolling.delete(value);
        } else {
          value.dataset.rolling=numbers.format(Math.floor(Number(value.dataset.total)*(1-(1-t)**3)));
          more=true;
        }
      }
      if (more) requestAnimationFrame(frame);
    }
    frame(start);
  }

  async function preview(panel,link) {
    if (!link) return;
    const changed=panel.activeLink!==link;
    if (changed) {
      panel.activeLink?.removeAttribute('data-previewing');
      panel.activeLink=link;
      link.setAttribute('data-previewing','');
    }
    const scope=one('.odc-scope',panel);
    const key=link.dataset.previewMode;
    const title=one('.odc-preview strong',panel);
    const description=one('.odc-preview p',panel);
    title.textContent=one('span',link).textContent;
    description.textContent=link.dataset[prefs.get('lens')];
    const count=one('.odc-count',panel);
    showCount(count,link.dataset.population);
    if (mobile.matches) return;
    if (changed && !window.odcMotion.matches) {
      roll(all('b',count));
      for (const el of [title,description]) {
        el.getAnimations().forEach(a=>a.cancel());
        el.animate([{opacity:.56,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
                   {duration:195,easing:'ease-out'});
      }
    }
    if (scope.dataset.mode===key && scope.firstElementChild) return;
    // A later destination may win while an uncached illustration is loading.
    const graphic=await drawing('switchboard',key);
    if (panel.activeLink!==link) return;
    scope.dataset.mode=key;
    if (graphic) scope.replaceChildren(graphic);
    else scope.replaceChildren(glyph(symbols[link.getAttribute('href')] || channels[panel.dataset.channel]));
  }
  // Keep the native popover for Escape, outside click and keyboard navigation.
  // Hover is a temporary preview. Click or keyboard focus keeps a preview open.
  const triggers=all('[popovertarget^="odc-bay-"]:not([popovertargetaction])');
  const hoverDevice=matchMedia('(any-hover:hover) and (any-pointer:fine)');
  let focusFirst=false, opener, floating=null, enterTimer, leaveTimer;
  const cancelEnter=()=>clearTimeout(enterTimer);
  const cancelLeave=()=>clearTimeout(leaveTimer);
  function closeFloating() {
    cancelLeave();
    if (floating && isOpen(floating) && !floating.contains(document.activeElement)) dismiss(floating);
    floating=null;
  }
  function leave() {
    cancelLeave();
    // Allow diagonal travel over the coverage strip and the small gap below it.
    if (floating) leaveTimer=setTimeout(closeFloating,300);
  }
  function closeBoards() {
    cancelEnter();
    cancelLeave();
    floating=null;
    for (const board of boards) if (isOpen(board)) dismiss(board);
  }
  mobile.addEventListener('change',closeBoards);
  window.addEventListener('blur',()=>{cancelEnter();closeFloating();});
  document.addEventListener('keydown',cancelEnter,true);
  document.addEventListener('pointerdown',cancelEnter,true);
  const initialLink=board=>one('a[aria-current="page"]',board) || one('nav a',board);
  for(const button of triggers) {
    const board=document.getElementById(button.getAttribute('popovertarget'));
    button.setAttribute('aria-expanded','false');
    if (top.contains(button)) {
      button.addEventListener('pointerenter',e=>{
        if (e.pointerType!=='mouse' || e.buttons || mobile.matches || !hoverDevice.matches) return;
        cancelLeave();
        cancelEnter();
        if (isOpen(board)) return;
        enterTimer=setTimeout(()=>{
          if (!button.matches(':hover') || dialog.open || isOpen(board) ||
              one('dialog[open]:not([data-arcade=page])') || one('.odc-switchboard:focus-within')) return;
          focusFirst=false;
          opener=button;
          floating=board;
          board.showPopover({source:button});
        },90);
      });
      button.addEventListener('pointerleave',()=>{cancelEnter();leave();});
    }
    button.addEventListener('click',e=>{
      cancelEnter();
      cancelLeave();
      const pin=floating===board && isOpen(board);
      floating=null;
      opener=button;
      tick();
      focusFirst=e.detail===0 || button.hasAttribute('data-sector');
      if (pin) {
        e.preventDefault();
        if (focusFirst) initialLink(board).focus({preventScroll:true});
        focusFirst=false;
      }
    });
  }
  for(const board of boards) {
    const links=all('.odc-bank a',board);
    const head=one('.odc-board-head',board);
    head.prepend(glyph(channels[board.dataset.channel]));
    one('button',head).before(signature(board.dataset.channel));
    board.addEventListener('pointerenter',()=>{cancelEnter();cancelLeave();});
    board.addEventListener('pointerleave',leave);
    board.addEventListener('focusin',()=>{cancelLeave();floating=null;});
    board.addEventListener('toggle',()=>{
      const open=isOpen(board);
      triggers.filter(b=>b.getAttribute('popovertarget')===board.id).forEach(b=>b.setAttribute('aria-expanded',open));
      if (!open) {
        if (floating===board) floating=null;
        board.activeLink?.removeAttribute('data-previewing');
        board.activeLink=null;
        return;
      }
      coverage();
      if (board.dataset.channel==='05') {loadSource('jobs');loadSource('threads');}
      board.scrollTop=0;
      const link=initialLink(board);
      preview(board,link);
      roll(all('.odc-pulse b',board));
      if (focusFirst) link.focus({preventScroll:!mobile.matches});
      focusFirst=false;
    });
    for(const link of links) {
      const d=symbols[link.getAttribute('href')];
      if (d) link.prepend(glyph(d));
      link.addEventListener('pointerenter',e=>{if (e.pointerType!=='touch') preview(board,link);});
      link.addEventListener('focus',()=>preview(board,link));
    }
    board.addEventListener('keydown',e=>{
      if (e.key==='Escape') {
        e.preventDefault();
        dismiss(board);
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
      if (p.clientY-start[1]>65 && Math.abs(p.clientX-start[0])<55 && isOpen(board)) dismiss(board);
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
    if (e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) (window.odcClose || ((el,done)=>done()))(dialog,()=>dialog.close());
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
    if (e.target?.localName === 'odc-dot') return;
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

// DOT-004 · shared ODC Matrix command center
if (window.top === window && !document.querySelector('odc-dot')) {
  const dotScript = document.createElement('script');
  dotScript.src = '/static/dot/odc-dot.js?v=4a4a9bbd97';
  dotScript.async = true;
  document.head.append(dotScript);
}
