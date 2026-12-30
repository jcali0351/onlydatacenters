/* CIRCUIT · enhance the existing record in place. Keep source and estimate labels with each figure. */
(() => {
  'use strict';
  if (window.odcCircuitProfile) return;
  window.odcCircuitProfile = true;
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const number = (value, places=0) => value.toLocaleString('en-US', {maximumFractionDigits:places});
  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    item.className = cls;
    if (text) item.textContent = text;
    return item;
  };
  const link = (href, label, cls='') => {
    const l = el('a',cls,label);
    l.href = href;
    return l;
  };

  // Orthographic symbols share the same grid. The plant and cooling artwork are
  // examples of each process, never an inference about a site's real equipment.
  function drawing(index) {
    const p = (x,y,h) => [72+x-y,81+.45*(x+y)-h].map(n=>+n.toFixed(1)).join(',');
    const deck = ['#19456a','#0f2a46','#102139','#5794be'];
    const steel = ['#437ca0','#174c70','#112e50','#88cdec'];
    const dark = ['#21516d','#0a2940','#081b34','#4a89ac'];
    const hot = ['#ffd195','#cb793f','#804725','#ffbd6f'];
    const cool = ['#85f0ff','#2995b5','#1774a2','#8cf0ff'];
    const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
    function block(x,y,z,w,d,h,[top,left,right,line]=steel) {
      const a=p(x,y,z+h), b=p(x+w,y,z+h), c=p(x+w,y+d,z+h), e=p(x,y+d,z+h);
      const f=p(x+w,y,z), g=p(x+w,y+d,z), k=p(x,y+d,z);
      return `<g stroke="${line}"><path d="M${a} L${b} ${c} ${e}Z" fill="${top}"/>
        <path d="M${b} L${c} ${g} ${f}Z" fill="${right}"/><path d="M${e} L${c} ${g} ${k}Z" fill="${left}"/></g>`;
    }
    function post(x,y,z,r,h,color) {
      return `<g transform="translate(${p(x,y,z)})"><path d="M-${r},0 q${r},${r} ${2*r},0v-${h}h-${2*r}Z" fill="#134264" stroke="${color}"/>
        <ellipse cy="-${h}" rx="${r}" ry="${r/2}" fill="#1a2f4c" stroke="${color}"/></g>`;
    }
    function fan(x,y,h) {
      return `<g transform="translate(${p(x,y,h)}) scale(1 .52)" stroke="#58cbef">
        <circle r="12" fill="#072037"/><circle r="10" fill="none"/><g class="cp-rotor">
        ${repeat(6,i=>`<path transform="rotate(${i*60})" d="M0,0Q-7,-4 -3,-9Q4,-8 0,0" fill="#97dff7" stroke="none"/>`)}
        </g><circle r="2.2" fill="#194a64"/></g>`;
    }
    function wire(color,width,points) {
      return `<path stroke="${color}" stroke-width="${width}" fill="none" d="M${points.map(v=>p(...v)).join(' L')}"/>`;
    }
    let shape = block(-31,-31,-5,62,62,5,deck);
    if (index===0) {
      shape += block(-18,-18,0,40,29,29,dark) +
        repeat(3,i=>post(-9+12*i,-10,29,5,29,'#8cceeb') + post(-9+12*i,-10,52,5,3,'#ffb461')) +
        repeat(4,i=>block(22,-16+7*i,5,1,4,14,steel)) +
        block(-18,11,0,40,12,14,steel) + repeat(8,i=>block(-16+4.8*i,23,4,2,1,7,dark)) +
        wire('#ffc483',2,[[-28,8,4],[-28,8,23],[-18,8,23]]) + post(-24,16,0,6,17,'#86d6f0');
    } else if (index===1) {
      shape += block(-18,-17,0,36,34,28,steel) +
        repeat(10,i=>block(18,-15+3*i,2,4,1,23,dark)) +
        repeat(10,i=>block(-15+i*3,17,2,1,5,23,dark)) +
        repeat(3,i=>post(-11+11*i,-7,28,3,19,'#ffbd78') +
          repeat(5,j=>post(-11+11*i,-7,31+3*j,4,1,'#95d9ef'))) +
        repeat(3,i=>post(-11+11*i,7,28,2,8,'#89d3e4')) +
        wire('#ffbd78',1.3,[[-11,-7,47],[-20,-7,55],[-27,-7,55]]);
    } else if (index===2) {
      shape += block(-24,-21,0,46,35,27,steel) + block(-25,-22,26,48,37,2,dark) +
        repeat(3,i=>block(-20+14*i,-15,28,10,22,4,steel) +
          repeat(5,j=>block(-19+14*i,-13+4*j,32,8,1,1,dark))) +
        repeat(7,i=>block(22,-19+4.5*i,3,1,2,19,dark)) +
        repeat(5,i=>block(-22+9*i,14,1,7,6,16,dark)+block(-21+9*i,20,12,5,1,1,cool)) +
        block(-24,21,0,46,4,2,deck);
    } else if (index===3) {
      shape += repeat(3,i=>{
        const x=-23+i*16;
        return block(x,-10,0,13,22,48,dark) +
          repeat(9,j=>block(x+1,12,3+5*j,11,1,3,steel)+block(x+9,13,4+5*j,2,1,1,j%3?cool:hot)) +
          block(x+6,-3,48,2,2,6,cool);
      }) + block(-20,-4,54,45,5,2,cool);
    } else {
      shape += block(-23,-14,0,46,28,26,dark) +
        repeat(7,i=>block(-22,14,2+3*i,44,1,1,steel)) +
        repeat(6,i=>block(23,-12+4*i,2,1,2,21,steel)) +
        block(-24,-15,26,48,30,2,steel) + fan(-11,0,28) + fan(11,0,28) +
        wire('#65f5db',2.5,[[-20,14,12],[-20,22,12],[-5,22,12],[-5,22,1]]) +
        wire('#ffbe7d',2.5,[[5,22,1],[5,22,12],[20,22,12],[20,14,12]]);
    }
    return `<svg viewBox="0 0 144 121" aria-hidden="true" stroke-width=".85" stroke-linejoin="round" stroke-linecap="round">${shape}</svg>`;
  }

  function steps({cx={},s={},e}) {
    const plant=cx.plants, grid=cx.substation, water=cx.water?.stress;
    const power = e?.power_mw, plan = e?.power_mw_planned;
    const read = (value,unit,places=0) => Number.isFinite(value) ? number(value,places)+unit : 'Unreported';
    const osm = 'OpenStreetMap', epoch = 'Epoch AI estimate';
    return [
      ['Generation',read(plant?.count,''),'Power plants mapped within 50 km',
        'Power plants feed the electric grid. Nearby generators can serve many customers. Proximity alone cannot identify this site’s supplier.',osm,'#infrastructure'],
      ['Substation',read(grid?.kv,' kV'),grid && Number.isFinite(grid.km) ? 'Mapped substation · '+number(grid.km,1)+' km away' : 'Nearby transmission voltage',
        'Transformers change voltage before power reaches the campus. A nearby substation does not establish which utility circuit serves this building.',osm,'#infrastructure'],
      ['Data hall',power>0 ? read(power,' MW',2) : plan>0 ? read(plan,' MW',2) : read(s.area_m2,' m²'),
        power>0 ? 'Estimated facility power' : plan>0 ? 'Planned facility power' : 'Mapped ground footprint',
        'A facility draws power for computers, fans, pumps and electrical losses. Building area alone cannot tell you how much electricity it uses.',
        power>0 || plan>0 ? epoch : osm,'#specs'],
      ['Servers',e?.it_power_mw>0 ? read(e.it_power_mw,' MW',2) : 'Unreported','Estimated IT power',
        'Power supplies convert electricity for processors and memory. The IT load excludes the building’s cooling equipment and other overhead.',
        e?.it_power_mw>0 ? epoch : 'Facility specifications','#specs'],
      ['Cooling',water || 'Unreported','Water stress in the local river basin',
        'Moving heat out of racks can require air, water or both. Basin stress describes local demand for water. It does not identify the cooling system or water use here.',
        water ? 'WRI Aqueduct 4.0' : 'Site context',water ? '#cp-water' : '#sources']
    ];
  }

  function install(record) {
    const {host,r}=record;
    const hero=host?.querySelector('.fp-hero'), tiles=host?.querySelector('.fp-tiles');
    if (!r?.id || !hero || !tiles || host.querySelector('.cp-panel')) return;
    const id=encodeURIComponent(r.id), notes=steps(record);
    host.classList.add('cp-profile');
    const water=host.querySelector('.dc-wchips');
    if (water) water.id='cp-water';
    const intro=hero.querySelector('.fp-intro') || hero;
    if (intro.querySelector('h1')?.textContent.length>40) intro.classList.add('cp-long-name');
    const tools=el('div','cp-tools');
    const studio=link('/studio/circuit.html?site='+id,'Open in 3D ↗','cp-studio');
    studio.title='Explore a hypothetical build for this location';
    tools.append(studio,link('/manufacturing.html?site='+id,'Factory atlas'),link('#cp-path','Trace power ↓'));
    const actions=intro.querySelector('.fp-actions');
    if (actions) actions.before(tools); else intro.append(tools);
    const compare=hero.querySelector('.dc-cmpbtn');
    if (compare) tools.append(compare);
    const planner=hero.querySelector('.dc-3dlink');
    if (planner && actions) {
      planner.textContent='Campus planner';
      actions.append(planner);
    }
    function satellite() {
      if (!host.querySelector('#from-space')) return false;
      if (!hero.querySelector('[href="#from-space"]')) (actions || tools).prepend(link('#from-space','Satellite history','cp-history'));
      return true;
    }
    if (r.ai && !r.approx && !satellite()) {
      const listener = new MutationObserver(()=>{ if (satellite()) listener.disconnect(); });
      listener.observe(host,{childList:true});
      setTimeout(()=>listener.disconnect(),30000);
    }

    const backdrop=el('div','cp-backdrop');
    backdrop.setAttribute('aria-hidden','true');
    const movie=el('video','cp-film');
    movie.muted=true;
    movie.loop=true;
    movie.playsInline=true;
    movie.preload='none';
    backdrop.append(movie);
    hero.prepend(backdrop);
    const toggle=el('button','cp-toggle');
    toggle.type='button';
    const filmControls=el('div','cp-film-controls');
    filmControls.append(toggle,el('span','cp-caption','Illustrative server hall'));
    hero.append(filmControls);
    const panel=el('section','cp-panel');
    panel.id='cp-path';
    panel.setAttribute('aria-labelledby','cp-title');
    panel.innerHTML='<div class="cp-chain"><h2 id="cp-title">From grid to rack</h2>'+
      '<p class="cp-disclaimer">Select a stage. This diagram illustrates a typical power path. Actual connections and equipment are unconfirmed.</p>'+
      '<div class="cp-steps" role="group" aria-label="Infrastructure stages"></div></div>'+
      '<div id="cp-reading" class="cp-readout" aria-live="polite" aria-atomic="true">'+
      '<div class="cp-label"></div><strong></strong><p class="cp-unit"></p><p class="cp-explain"></p>'+
      '<div class="cp-links"><a class="cp-source"></a><a class="cp-focus">Inspect in 3D ↗</a></div></div>';
    tiles.before(panel);

    let paused=false, screen=false;
    const still=()=>paused || motion.matches;
    function update() {
      const freeze=still(), canPlay=!freeze && !document.hidden && screen && !navigator.connection?.saveData;
      host.classList.toggle('cp-still',freeze);
      toggle.hidden=motion.matches;
      toggle.textContent=paused ? '▷  Resume motion' : 'Ⅱ  Pause motion';
      if (canPlay) {
        if (!movie.hasAttribute('src')) movie.src='/static/media/heroes/hall.mp4';
        movie.play().catch(()=>{});
      } else movie.pause();
    }
    toggle.addEventListener('click',()=>{paused=!paused;update();});
    document.addEventListener('visibilitychange',update);
    motion.addEventListener('change',update);
    update();
    const viewport=new IntersectionObserver(([entry])=>{screen=entry.isIntersecting;update();});
    viewport.observe(hero);
    const activity=new IntersectionObserver(([entry])=>panel.classList.toggle('cp-sleep',!entry.isIntersecting));
    activity.observe(panel);

    // Keep the exact source text in the DOM for screen readers, selection, search and print.
    function animate(item) {
      const raw=item.textContent, m=raw.match(/^([\d,]+)(\.\d+)?(.*)$/);
      if (!m || still()) return;
      const value=Number((m[1]+(m[2]||'')).replaceAll(',','')), digits=(m[2]||'.').length-1;
      if (!Number.isFinite(value) || !value) return;
      const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:digits});
      const start=performance.now();
      function tick(now) {
        const f=Math.min(1,(now-start)/680);
        if (f===1 || still() || item.textContent!==raw || !item.isConnected) {
          item.removeAttribute('data-cp-display');
          return;
        }
        item.setAttribute('data-cp-display',format.format(value*(1-(1-f)**3))+m[3]);
        requestAnimationFrame(tick);
      }
      tick(start);
    }
    const observe=new IntersectionObserver(entries=>{
      for (const item of entries) if (item.isIntersecting) {
        observe.unobserve(item.target);
        animate(item.target);
      }
    });
    tiles.querySelectorAll('.fp-tile > b').forEach(n=>observe.observe(n));
    const list=panel.querySelector('.cp-steps'), out=panel.querySelector('.cp-readout');
    const controls=notes.map(([stage],i)=>{
      const control=el('button','cp-stage');
      control.type='button';
      control.setAttribute('aria-controls','cp-reading');
      control.innerHTML=drawing(i);
      control.append(el('span','',stage));
      control.addEventListener('click',()=>select(i));
      control.addEventListener('keydown',event=>{
        const step={ArrowLeft:-1,ArrowRight:1,Home:-i,End:notes.length-i-1}[event.key];
        if (step===undefined) return;
        event.preventDefault();
        const next=(i+step+notes.length)%notes.length;
        controls[next].focus();
        select(next);
      });
      list.append(control);
      return control;
    });
    function select(i) {
      const [title,value,unit,explanation,source,anchor]=notes[i];
      controls.forEach((control,n)=>control.setAttribute('aria-pressed',String(n===i)));
      out.querySelector('.cp-label').textContent='0'+(i+1)+' / '+title;
      const previous=out.querySelector('strong'), reading=el('strong','',value);
      previous.replaceWith(reading);
      observe.unobserve(previous);
      observe.observe(reading);
      out.querySelector('.cp-unit').textContent=unit;
      out.querySelector('.cp-explain').textContent=explanation;
      const proof=out.querySelector('.cp-source');
      proof.href=host.querySelector(anchor) ? anchor : '#sources';
      proof.textContent=(value==='Unreported' ? 'Review the record' : source)+' ↓';
      const module=['plant','grid','hall','gpu','cool'][i];
      out.querySelector('.cp-focus').href=studio.href+'&focus='+module;
    }
    select(notes[0][1]!=='Unreported' ? 0 : 2);
  }
  // The script can arrive before or after the main record event.
  const present=window.odcCircuitRecord;
  delete window.odcCircuitRecord;
  const ready=record=>requestAnimationFrame(()=>install(record));
  if (present) ready(present);
  else {
    document.addEventListener('dc:record',event=>ready(event.detail),{once:true});
    const host=document.querySelector('.dc-record:has(.fp-tiles)');
    if (host) {
      const id=new URLSearchParams(location.search).get('id') || host.dataset.id;
      ready({host,r:{id,ai:!!host.querySelector('.dc-tag.ai')}});
    }
  }
})();
