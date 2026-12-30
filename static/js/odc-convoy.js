/* CONVOY · the only endpoints used here are the site's public directory files. */
(() => {
  'use strict';
  const $ = id => document.getElementById('cv-' + id);
  const {plants, land} = JSON.parse($('data').textContent);
  const url = new URL(location.href);
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = value => value.toLocaleString('en-US');
  const norm = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const compare = (a,b) => a.localeCompare(b,'en');
  const node = (tag, text) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const pageSize = 10;
  const searches = new Map(plants.map(p => [p.id,norm([p.maker,p.name,p.location,p.center,p.country,p.product,p.family].join(' '))]));
  let plant = plants.find(p => p.id === url.searchParams.get('plant')) ||
              plants.find(p => p.id === 'munters-newmarket') || plants[0];
  let site, sites = [], matches = plants, page = 0, paused = false;
  let distances = new Map();
  const globe = window.odcConvoyGlobe($('globe'), {land, onPick:id => select(id,false)});
  const fields = ['maker','country','family','status'];
  for (const k of fields) {
    const options = new Map(plants.map(p => [p[k],k === 'status' ? p.phase : p[k]]));
    [...options].sort((a,b) => compare(a[1],b[1])).forEach(([v,name]) => $(k).add(new Option(name,v)));
  }
  // Match only an exact public maker ID or name. A company can own several
  // locations, and a shared link can also identify one plant within that set.
  const requested = norm(url.searchParams.get('maker') || '');
  const manufacturer = requested && plants.find(p => p.vendor === requested || norm(p.maker) === requested);
  if (manufacturer) $('maker').value = manufacturer.maker;
  function syncMaker(address) {
    if ($('maker').value) address.searchParams.set('maker',plant.vendor || plant.maker);
    else address.searchParams.delete('maker');
  }
  const focuses = {
    compute_rack:'hall',enclosure_floor:'hall',generation_backup:'gen',liquid_cooling:'cool',
    metering_acoustics:'grid',network_optics:'fiber',power_800v_ups:'ups',transformer_substation:'grid'
  };
  function lab(p) {
    const focus = focuses[p.category];
    const params = new URLSearchParams({focus:focus || 'hall'});
    if (site) params.set('site',site.id);
    $('builder').href = '/studio/circuit.html?' + params;
    $('family-title').textContent = p.category ? p.family : 'Explore the campus';
    $('context').textContent = p.example ? 'Same manufacturer and category. The model’s production site is unconfirmed.' :
      p.category ? 'Explore the equipment family in a planning model.' : 'This plant’s product line is unconfirmed. Start with a model data hall.';
    $('equipment').href = p.example ? '/tech/hardware/'+p.example[0]+'#equipment-cutaway' :
      p.category ? '/tech/hardware?category='+encodeURIComponent(p.category) : '/tech/hardware';
    $('equipment').textContent = p.example ? p.example[1]+' ↗' : 'Browse hardware';
  }

  // Round locality-to-site figures. Regional centroids are never distance-ranked.
  function km(p, s) {
    if (p.precision !== 'city') return Infinity;
    const rad = Math.PI/180;
    const h = Math.sin((p.lat-s.lat)*rad/2)**2 +
              Math.cos(p.lat*rad)*Math.cos(s.lat*rad)*Math.sin((p.lon-s.lon)*rad/2)**2;
    return 12742 * Math.asin(Math.sqrt(Math.min(h,1)));
  }
  function distance(p) {
    const d = distances.get(p.id);
    if (!Number.isFinite(d)) return '—';
    return d < 10 ? '<10 km' : '≈' + fmt(Math.round(d / 10) * 10) + ' km';
  }
  function display(focus) {
    const p = plant;
    const routed = p.precision === 'city' && !!site;
    globe.update({points:matches,selected:p.id,destination:routed ? site : null,focus});
    $('name').textContent = p.maker;
    $('town').textContent = [p.name, norm(p.name).includes(norm(p.location)) ? '' : p.location, p.country].filter(Boolean).join(' · ');
    $('phase').dataset.phase = p.status;
    $('phase').textContent = p.phase + (p.date ? ' · reported ' + p.date : ' · report undated');
    $('product').textContent = p.product || (p.basis === 'group' ?
      'ABB reports medium-voltage equipment for five plants together. The product mix here is unspecified.' :
      p.basis === 'company' ? p.family + ' is a company category. This plant’s output is unspecified.' :
      'No product is specified for this location.');
    $('proof').href = p.source;
    $('proof').textContent = p.kind + ' source ↗';
    $('proof').title = 'Source checked ' + p.checked;
    $('place').href = p.georef;
    $('place').textContent = p.precision === 'city' ? 'Map point ↗' : 'Regional point ↗';
    $('place').title = p.center;
    $('vendor').hidden = !p.vendor;
    if (p.vendor) $('vendor').href = '/tech/vendors/' + p.vendor;
    $('km').textContent = routed ? distance(p) : (p.precision === 'city' ? 'Plant view' : 'Region only');
    $('distance').textContent = routed ? p.cc + ' → ' + site.cc + ' · Great circle' : p.country;
    $('caveat').textContent = p.precision !== 'city' ?
      'Only the region is known. Distance estimates require a town or city.' :
      'The arc estimates distance from the town to the site. It does not confirm a shipment or supplier relationship.';
    $('prev').disabled = $('next').disabled = matches.length < 2;
    $('feedback').textContent = '';
    url.searchParams.set('plant',p.id);
    if (site) url.searchParams.set('site',site.id);
    syncMaker(url);
    lab(p);
    history.replaceState(null,'',url);
  }
  function select(id,fromTable) {
    const i = matches.findIndex(p => p.id === id);
    if (i < 0) return;
    plant = matches[i];
    page = Math.floor(i/pageSize);
    display(true);
    table();
    if (fromTable) {
      $('name').focus({preventScroll:true});
      (matchMedia('(max-width: 850px)').matches ? $('name') : $('atlas')).scrollIntoView({block:'start'});
    }
  }
  const move = n => select(matches[(matches.indexOf(plant)+n+matches.length)%matches.length].id,false);
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('left').onclick = () => globe.rotate(-20);
  $('right').onclick = () => globe.rotate(20);
  $('reset').onclick = () => globe.reset();
  $('plus').onclick = () => globe.zoom(1.25);
  $('minus').onclick = () => globe.zoom(.8);
  function setMotion() {
    globe.pause(paused || motion.matches);
    const label = paused ? 'Resume globe motion' : 'Pause globe motion';
    $('pause').hidden = motion.matches;
    $('pause').textContent = paused ? '▶' : 'Ⅱ';
    $('pause').title = label;
    $('pause').setAttribute('aria-label',label);
  }
  $('pause').onclick = () => {paused = !paused;setMotion();};
  motion.addEventListener('change',setMotion);
  setMotion();
  $('link').onclick = async () => {
    const link = new URL(location.pathname,location.origin);
    link.searchParams.set('plant',plant.id);
    syncMaker(link);
    if (site) link.searchParams.set('site',site.id);
    try {
      await navigator.clipboard.writeText(link.href);
      $('feedback').textContent = 'Scenario link copied.';
    } catch {
      $('feedback').textContent = 'Copy the link from your address bar.';
    }
  };

  function table() {
    const body = $('table').querySelector('tbody');
    const rows = matches.slice(page*pageSize,(page+1)*pageSize);
    body.replaceChildren();
    for (const p of rows) {
      const tr = node('tr'), cell = node('td'), button = node('button',p.maker);
      button.onclick = () => select(p.id,true);
      button.setAttribute('aria-label',p.maker + ' · ' + p.name + ', ' + p.country);
      if (p === plant) {
        tr.className = 'cv-current';
        button.setAttribute('aria-current','true');
      }
      cell.append(button,node('small',p.name));
      const place = node('td',p.location);
      place.append(node('small',p.country));
      const product = node('td',p.family);
      product.append(node('small',p.product || (p.basis === 'group' ? 'Multi-plant category only' :
        p.basis ? 'Company category only' : 'Output unspecified')));
      const state = node('td'), phase = node('span',p.phase);
      phase.dataset.phase = p.status;
      state.append(phase,node('small',p.date || 'Undated'));
      const metric = node('td',distance(p));
      tr.append(cell,place,product,state,metric);
      body.append(tr);
    }
    $('page').textContent = rows.length ? (page*pageSize+1) + '–' + (page*pageSize+rows.length) + ' of ' + matches.length : '0 results';
    $('back').disabled = page === 0;
    $('more').disabled = (page+1)*pageSize >= matches.length;
    $('table').hidden = !rows.length;
  }
  function turn(n) {
    page += n;
    table();
    $('title').focus({preventScroll:true});
    $('register').scrollIntoView({block:'start'});
  }
  $('more').onclick = () => turn(1);
  $('back').onclick = () => turn(-1);

  function breakdown() {
    const counts = new Map();
    for (const p of matches) counts.set(p.country,(counts.get(p.country) || 0)+1);
    const n = matches.length, makers = new Set(matches.map(p => p.maker)).size;
    const noun = (x,s,plural=s+'s') => x+' '+(x===1 ? s : plural);
    $('results').textContent = n ? [noun(n,'plant'),noun(makers,'manufacturer'),noun(counts.size,'country','countries')].join(' · ') :
      'No plants match these filters.';
    $('hint').textContent = !n ? 'Clear the filters to return to all plants.' :
      ($('sort').value === 'distance' && site ? 'Distance to '+site.name+' · regional points listed last' :
       'Select a plant to see its sources and change the globe.');
    $('mix').replaceChildren();
    for (const [name,count] of [...counts].sort((a,b)=>b[1]-a[1] || compare(a[0],b[0])).slice(0,3)) {
      const track = node('span'), fill = node('i'), btn = node('button',name);
      fill.style.width = (100*count/n) + '%';
      track.append(fill);
      btn.append(track,node('b',count));
      btn.title = 'Filter by ' + name;
      btn.onclick = () => {$('country').value = name; filter();};
      $('mix').append(btn);
    }
  }
  function filter(recenter=false) {
    const q = norm($('q').value).split(/\s+/);
    matches = plants.filter(p => fields.every(k => !$(k).value || p[k] === $(k).value) &&
      (!$('strict').checked || !!p.product) && q.every(t => searches.get(p.id).includes(t)));
    const key = $('sort').value;
    matches.sort((a,b) => (key === 'distance' ? distances.get(a.id)-distances.get(b.id) : compare(a[key],b[key])) ||
      compare(a.maker,b.maker) || compare(a.name,b.name) || compare(a.id,b.id));
    page = 0;
    if (matches.length) {
      const changed = !matches.includes(plant);
      if (changed) plant = matches[0];
      display(recenter || changed);
    }
    $('atlas').hidden = $('lab').hidden = !matches.length;
    breakdown();
    table();
  }
  for (const k of [...fields,'q','strict','sort']) $(k).addEventListener('input', () => filter());
  $('clear').onclick = () => {
    for (const k of [...fields,'q']) $(k).value = '';
    $('strict').checked = false;
    $('sort').value = 'maker';
    filter(true);
  };
  $('near').disabled = true;
  $('near').onclick = () => {
    $('sort').value = 'distance';
    filter();
    $('title').focus({preventScroll:true});
    $('register').scrollIntoView({block:'start'});
  };

  // A small local combobox keeps thousands of directory options out of the DOM.
  const input = $('dest'), list = $('options');
  let found = [], cursor = -1;
  function closeList() {
    list.hidden = true;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
    input.value = site?.name || '';
    cursor = -1;
  }
  function choose(s) {
    site = s;
    closeList();
    $('city').textContent = [s.town,s.region,s.cc].filter(Boolean).join(' · ');
    $('profile').hidden = !s.path;
    if (s.path) $('profile').href = '/' + s.path;
    distances = new Map(plants.map(p => [p.id,km(p,s)]));
    $('near').disabled = $('sort').options[2].disabled = false;
    filter(true);
  }
  function lookup() {
    const q = norm(input.value === site?.name ? '' : input.value).split(/\s+/);
    found = sites.filter(s => q.every(t => s.key.includes(t))).slice(0,7);
    list.replaceChildren();
    found.forEach((s,i)=>{
      const opt = node('li',s.name);
      opt.append(node('small',[s.town,s.region,s.cc].filter(Boolean).join(' · ')));
      opt.id = 'cv-opt-'+i;
      opt.setAttribute('role','option');
      opt.onmousedown = e => e.preventDefault();
      opt.onclick = () => {choose(s);input.blur();};
      list.append(opt);
    });
    if (!found.length) list.append(node('li','No matching sites'));
    list.hidden = false;
    input.setAttribute('aria-expanded','true');
    input.removeAttribute('aria-activedescendant');
    cursor = -1;
  }
  input.onfocus = () => {input.select();lookup();};
  input.oninput = lookup;
  input.onclick = () => {if (list.hidden) lookup();};
  input.onblur = closeList;
  input.onkeydown = e => {
    if (e.key === 'Escape') {e.preventDefault();closeList();return;}
    if (e.key === 'Enter' && !list.hidden && found.length) {
      e.preventDefault();choose(found[Math.max(0,cursor)]);input.blur();return;
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) lookup();
    if (!found.length) return;
    const n=found.length;
    cursor = e.key === 'ArrowDown' ? (cursor+1)%n : (cursor<=0 ? n-1 : cursor-1);
    [...list.children].forEach((li,i) => li.setAttribute('aria-selected',String(cursor === i)));
    input.setAttribute('aria-activedescendant',list.children[cursor].id);
    list.children[cursor].scrollIntoView({block:'nearest'});
  };
  async function loadDirectory() {
    const read = async path => {
      const res = await fetch('/dc/'+path+'.json');
      if (!res.ok) throw new Error('No directory');
      return res.json();
    };
    const [points,pages] = await Promise.all([read('points'),read('pages').catch(()=>({}))]);
    const col = Object.fromEntries(points.cols.map((v,i)=>[v,i]));
    sites = points.rows.map(r => {
      const id = r[col.id], name = r[col.name], town = r[col.town], cc = r[col.cc], region = r[col.state];
      const path = pages.site?.[id];
      return {id,name,town,cc,region,lat:r[col.lat],lon:r[col.lon],
        key:norm([name,town,cc,region,r[col.operator],r[col.county]].join(' ')),
        path:/^[a-z0-9-]+\.html$/i.test(path) ? path : null};
    }).filter(s => s.name && Number.isFinite(s.lat) && Number.isFinite(s.lon) && Math.abs(s.lat)<=90 && Math.abs(s.lon)<=180);
    if (!sites.length) throw new Error('Empty directory');
    input.disabled = false;
    const target = url.searchParams.get('site') || 'microsoft-fairwater-wisconsin';
    const selected = sites.find(s => s.id === target);
    choose(selected || sites[0]);
    if (!selected) $('feedback').textContent = 'Site unavailable. Showing the first directory entry.';
  }
  $('app').hidden = false;
  filter(true);
  loadDirectory().catch(() => {
    input.placeholder = 'Site directory unavailable';
    $('caveat').textContent = 'Plant sources are still available. Reload to retry the site directory.';
  });
  if (!motion.matches) {
    const counters = [...document.querySelectorAll('.cv-totals dd')].map(el => [el,Number(el.textContent)]);
    const start = performance.now();
    function tick(t) {
      const k = motion.matches ? 1 : Math.min(1,Math.max(0,(t-start)/850));
      counters.forEach(([el,n]) => {el.textContent = Math.round(n*(1-(1-k)**3));});
      if (k<1) requestAnimationFrame(tick);
    }
    tick(start);
  }
})();
