/* SITEMAP-001: same-origin XML, bounded result DOM; no analytics or API. */
(() => {
  'use strict';
  const root = document.querySelector('.sm');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const MAPS = [
    ['pages','Pages & guides','/sitemap-pages.xml'],
    ['intelligence','Intelligence & tools','/sitemap-intelligence.xml'],
    ['companies','Companies','/sitemap-companies.xml'],
    ['places','Places','/sitemap-places.xml'],
    ['sites','Facilities','/sitemap-sites.xml']
  ];
  const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
  const BATCH = 48;
  const mapByKey = new Map(MAPS.map(row => [row[0],row]));
  const nodes = [...root.querySelectorAll('[data-map]')];
  const countNodes = new Map([...root.querySelectorAll('[data-count]')].map(e => [e.dataset.count,e]));
  let entries = [], loaded = new Set(), failed = [], filtered = [], visible = BATCH, generation = 0, loading = false;
  const fmt = n => n.toLocaleString();
  const normalize = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
  function validURL(raw) {
    try {
      const u = new URL(raw);
      if (u.origin !== location.origin || u.username || u.password || u.hash || u.search || !['http:','https:'].includes(u.protocol)) return null;
      return u;
    } catch { return null; }
  }
  function caption(url,key) {
    let slug;
    try { slug = decodeURIComponent(url.pathname); } catch { slug = url.pathname; }
    if (slug === '/') return 'ODC Matrix home';
    slug = slug.replace(/\.html$/i,'').replace(/^\/|\/$/g,'');
    if (key === 'sites') slug = slug.replace(/^data-center-/i,'');
    if (key === 'places') slug = slug.replace(/^data-centers-in-/i,'');
    if (key === 'companies') slug = slug.replace(/-data-centers$/i,'');
    return slug.replace(/\//g,' / ').replace(/[-_]+/g,' ').replace(/\b[a-z]/g,c => c.toUpperCase());
  }
  async function xml(path, expected) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(path,{credentials:'same-origin',signal:controller.signal,cache:'no-cache'});
      if (!response.ok) throw new Error('HTTP '+response.status);
      // Parse exact sitemap namespace; never interpret markup as HTML or execute script.
      const text = await response.text();
      if (text.length > 8_000_000) throw new Error('Oversized sitemap');
      const doc = new DOMParser().parseFromString(text,'application/xml');
      if (doc.querySelector('parsererror') || doc.documentElement.localName !== expected || doc.documentElement.namespaceURI !== NS) throw new Error('Invalid sitemap XML');
      return doc;
    } finally { clearTimeout(timer); }
  }
  async function load() {
    const run = ++generation;
    loading = true; entries = []; loaded = new Set(); failed = []; visible=BATCH;
    counts(); apply(); $('sm-alert').hidden=true; $('sm-retry').disabled=true;
    let allowed;
    try {
      const index = await xml('/sitemap-index.xml','sitemapindex');
      allowed = new Set([...index.getElementsByTagNameNS(NS,'loc')].map(e => validURL(e.textContent.trim())?.pathname).filter(Boolean));
      if ([...allowed].some(path => !MAPS.some(row => row[2] === path))) failed.push('Additional source listed in XML index (open the index to browse it)');
    } catch {
      // The fixed known sources are same-origin, and their own XML must still validate.
      allowed = new Set(MAPS.map(row => row[2]));
      if (run !== generation) return;
      failed.push('XML index (using known source files)');
    }
    if(run !== generation) return;
    const seen = new Set();
    const groups = await Promise.all(MAPS.map(async ([key,name,path]) => {
      if (!allowed.has(path)) return {key, error:name+' (not listed in index)'};
      try {
        const doc = await xml(path,'urlset');
        const rows = [];
        for (const loc of doc.getElementsByTagNameNS(NS,'loc')) {
          if (loc.parentElement?.localName !== 'url') continue;
          const u = validURL(loc.textContent.trim());
          if (!u) continue;
          const title = caption(u,key);
          rows.push({key,name,title,path:u.pathname,search:normalize(title+' '+u.pathname+' '+name)});
        }
        return {key, rows};
      } catch { return {key,error:name}; }
    }));
    if(run !== generation) return;
    for(const group of groups) {
      if (group.error) { failed.push(group.error); continue; }
      loaded.add(group.key);
      for(const row of group.rows) if(!seen.has(row.path)) {seen.add(row.path); entries.push(row);}
    }
    loading=false; $('sm-retry').disabled=false;
    $('sm-alert').hidden = !failed.length;
    $('sm-alert-text').textContent = failed.length ? 'Some sitemap sources could not be loaded: '+failed.join(', ')+'. Counts and results reflect the available sources only. Core links remain below.' : '';
    counts(); apply();
  }
  function counts() {
    const values = new Map(MAPS.map(row => [row[0],0]));
    for(const row of entries) values.set(row.key,values.get(row.key)+1);
    $('sm-total').textContent = loaded.size ? fmt(entries.length) + (loaded.size < MAPS.length ? '+' : '') : '—';
    $('sm-loaded').textContent = loading && !loaded.size ? '—' : loaded.size+'/'+MAPS.length;
    for(const [key,el] of countNodes) el.textContent = loaded.has(key) ? fmt(values.get(key)) : '—';
  }
  function apply() {
    const selected = $('sm-filter').value;
    const tokens = normalize($('sm-query').value.trim()).split(/\s+/).filter(Boolean);
    filtered = entries.filter(row => (selected === 'all' || selected === row.key) && tokens.every(t=>row.search.includes(t)));
    const sort = $('sm-sort').value;
    const cmp = (a,b) => a.title.localeCompare(b.title,undefined,{numeric:true,sensitivity:'base'}) || a.path.localeCompare(b.path);
    if(sort==='az') filtered.sort(cmp);
    if(sort==='za') filtered.sort((a,b)=>cmp(b,a));
    if(sort==='branch') filtered.sort((a,b)=>MAPS.indexOf(mapByKey.get(a.key))-MAPS.indexOf(mapByKey.get(b.key)) || cmp(a,b));
    for(const button of nodes) button.setAttribute('aria-pressed',String(button.dataset.map===selected));
    const status = $('sm-status');
    if(loading) status.textContent='Reading the live XML sitemap index and branches…';
    else if(!loaded.size) status.textContent='No XML sources available. Use the core navigation or retry.';
    else status.textContent=fmt(filtered.length)+' matching '+(filtered.length===1?'page':'pages')+' of '+fmt(entries.length)+' available indexed URLs'+(failed.length?' (partial index).':'.');
    paint();
  }
  function paint() {
    const list=$('sm-results'), frag=document.createDocumentFragment();
    for(const row of filtered.slice(0,visible)) {
      const li=document.createElement('li'), a=document.createElement('a');
      // The origin was checked before entry creation; use a path rather than raw input.
      a.href=location.origin+row.path;
      for(const [tag,cls,content] of [['span','sm-result-kind',row.name],['strong','',row.title],['span','sm-result-url',row.path]]) {
        const el=document.createElement(tag);
        if(cls) el.className=cls;
        el.textContent=content;
        a.append(el);
      }
      window.odcSitemapIcons?.decorateRow(a,row);
      li.append(a); frag.append(li);
    }
    list.replaceChildren(frag);
    $('sm-visible').textContent = loading ? '' : filtered.length ? 'Showing '+fmt(Math.min(visible,filtered.length))+' of '+fmt(filtered.length) : 'No matching pages. Try another term or branch.';
    $('sm-more').hidden=visible>=filtered.length;
  }
  const reset = () => {visible=BATCH;apply();};
  $('sm-app').hidden=false; $('sm-core-actions').hidden=false;
  $('sm-search').addEventListener('submit',e=>{e.preventDefault();reset();});
  $('sm-query').addEventListener('input',reset);
  $('sm-clear').addEventListener('click',()=>{$('sm-query').value='';$('sm-filter').value='all';reset();$('sm-query').focus();});
  $('sm-filter').addEventListener('change',reset);
  $('sm-sort').addEventListener('change',reset);
  $('sm-more').addEventListener('click',()=>{visible+=BATCH;paint();});
  $('sm-retry').addEventListener('click',load);
  for(const button of nodes) button.addEventListener('click',()=>{
    $('sm-filter').value=button.dataset.map; $('sm-query').value=''; reset();
    $('sm-directory').scrollIntoView({block:'start',behavior:'instant'});
    $('sm-query').focus({preventScroll:true});
  });
  for(const button of root.querySelectorAll('[data-core]')) button.addEventListener('click',()=>{
    for(const detail of root.querySelectorAll('.sm-core-card')) detail.open=button.dataset.core==='open';
  });
  window.odcSitemapIcons?.decorateStatic(root);
  load();
})();
