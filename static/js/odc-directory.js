// Work from the complete filtered directory, independently of the table's page size.
(() => {
  'use strict';
  const host = document.querySelector('main .dc-dir');
  if (!host) return;
  document.documentElement.classList.add('odc-directory');
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const icons = [
    '<path d="M2 31l23-12 29 13-24 13zM5 36l25 12 21-11"/><path class="dg-fill" d="M8 19 21 12 34 18 21 25zM22 27l13-7 13 6-13 7z"/><path d="M8 19v11l13 6 13-7V18M21 25v11M22 27v10l13 6 13-7V26M35 33v10M12 24v5m4-3v5m11 1v5m4-3v5"/><path class="dg-beam" d="M34 14V6m6 10 5-6"/>',
    '<circle cx="28" cy="28" r="19"/><ellipse cx="28" cy="28" rx="9" ry="19"/><path d="M9 28h38M12 18q16 5 32 0M12 38q16-5 32 0"/><path class="dg-beam" d="M14 18C-21 58 66 31 49 15l-4-1"/><circle cx="42" cy="30" r="2.7" fill="currentColor"/>',
    '<path class="dg-fill" d="M4 23 27 10 52 22 29 35z"/><path d="M4 23v8l25 13 23-13v-9M29 35v9M9 29v8m5-5v8m5-6v9m5-6v8m10-8v8m5-11v9m5-11v8m5-11v8"/><path class="dg-beam" d="M14 23l13-7 14 6-13 7zM28 29V16m-8 4 14 6"/>',
    '<path d="M17 46V9h6v37M12 46h16M6 21V16h44v5zM6 16l14-9 30 9M17 22l6 6-6 6 6 6-6 6"/><path class="dg-beam" d="M40 22v9m-4 4 4-4 4 4"/><path class="dg-fill" d="M31 35h17v9H31z"/>'
  ];
  const labels = ['Matching sites','Countries','AI campuses','Under construction'];
  let pane, frame, previous = '', map, figures, readout, sortFocus, reveal;
  const fmt = new Intl.NumberFormat('en-US');
  // A 90 x 36 land mask sampled at four-degree intervals from the site's
  // Wave 3 land.json. No tile download, external requests or user geolocation.
  const land = atob('AAAD+/wAAAAAAAAAABA3/8A4AAAAAAAAMEAf8AABAfgAAD4j88f4AOAP///g///+OPGA/f/////D//8YEADv/////+AB/8OAAAn////wwAA//fgAJf////ggAAf/8AAH/////wAAAP/+AAH/7///gAAAP/8AActb///AAAAP/wAAYr7//6AAAAH/wAAfA///4gAAAB+gAAf/7//4AAAAA4AAB//9//4AAAAAYQAB//fP/gAAAAAeCAB//+HHEAAAAADAAB//oCDEAAAAAAOAB//8CBAAAAAAAPgA7/4ACAAAAAAAfwAB/wAAQAAAAAAf8AB/gACQwAAAAAf/AA/gABAOAAAAAf/AA/gAAACAAAAAP+AA/kAABoAAAAAH+AA/IAAD8BAAAAH+AAfIAAP8IAAAAH4AAeAAAf+AAAAAHwAAeAAAP+AAAAAHwAAIAAAIeAAAAAHgAAAAAAAMBAAAAOAAAAAAAAECAAAAMAAAAAAAAAEAAAAMAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAA');
  function locate(rows) {
    const ctx = map.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(3,0,0,3,0,0);
    ctx.clearRect(0,0,270,108);
    ctx.fillStyle = '#9edcfc66';
    for (let i=0; i<3240; i++) if (land.charCodeAt(i>>3) & 128 >> (i%8))
      ctx.fillRect(3*(i%90)+.55,3*Math.floor(i/90)+.55,1.9,1.9);
    const points = new Set();
    rows.forEach(({lat,lon}) => {
      if (Number.isFinite(lat) && Number.isFinite(lon))
        points.add(Math.round((lon+180)*.75)+','+Math.round((84-lat)*.75));
    });
    ctx.fillStyle='#80f5ff';
    ctx.shadowBlur=9;
    ctx.shadowColor='#0dd5ff';
    for (const pt of points) {
      const [x,y]=pt.split(',').map(Number);
      ctx.beginPath();
      ctx.arc(x,y,points.size<15?2.8:1.1,0,2*Math.PI);
      ctx.fill();
    }
    ctx.shadowBlur=0;
    const url = new URL('map.html',location.href);
    url.search = location.search;
    map.parentNode.href = url.href;
  }
  function mount(form) {
    pane = document.createElement('section');
    pane.className = 'dg-glass';
    pane.setAttribute('aria-label','Directory search');
    pane.innerHTML = '<div class="dg-results"><div class="dg-measures">' + labels.map((label,i) =>
      '<div class="dg-item"><svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icons[i] + '</svg><div><b aria-hidden="true"></b><span>' + label + '</span></div></div>').join('') +
      '</div><a class="dg-globe" aria-label="View these results on the world map" href="map.html"><canvas aria-hidden="true" width="810" height="324"></canvas><span>Map ↗</span></a></div>' +
      '<output class="dg-announcement" aria-live="polite"></output>';
    form.before(pane);
    pane.append(form);
    readout=pane.querySelector('output');
    figures=[...pane.querySelectorAll('.dg-item b')];
    map=pane.querySelector('canvas');
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'dg-reset';
    reset.textContent = 'Clear filters';
    reset.onclick=()=>{
      for (const name of ['q','cc','op','status']) form.elements[name].value='';
      form.elements.ai.checked=false;
      form.dispatchEvent(new Event('change',{bubbles:true}));
      form.elements.q.focus({preventScroll:true});
    };
    const field = form.querySelector('.dc-f-q');
    const search = document.createElement('div');
    search.className = 'dg-search';
    field.before(search);
    search.append(field,reset);
    if ('IntersectionObserver' in window) {
      const observer=new IntersectionObserver(([entry])=>host.classList.toggle('dg-active',entry.isIntersecting));
      observer.observe(pane);
    }
  }
  function update(rows) {
    const form = host.querySelector('.dc-filters');
    if (!form) return;
    if (!pane) mount(form);
    const key = JSON.stringify([...new FormData(form)]);
    if (previous === key) return;
    previous=key;
    pane.querySelector('.dg-reset').hidden = !['q','cc','op','status'].some(k=>form.elements[k].value.trim()) && !form.elements.ai.checked;
    const numbers=[rows.length,new Set(rows.map(r=>r.cc).filter(Boolean)).size,0,0];
    for(const row of rows) {
      if(row.ai) numbers[2]++;
      if(row.status==='Under construction') numbers[3]++;
    }
    readout.textContent=labels.map((label,i)=>label+' '+fmt.format(numbers[i])).join('. ');
    locate(rows);
    const start = performance.now();
    cancelAnimationFrame(frame);
    function roll(now) {
      const t = motion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/680));
      figures.forEach((node,i)=>node.textContent=fmt.format(Math.round(numbers[i]*(1-(1-t)**3))));
      if(t<1) frame=requestAnimationFrame(roll);
    }
    roll(start);
    reveal?.cancel();
    if(!motion.matches && map.animate) {
      reveal = map.animate([{clipPath:'inset(0 94% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:620,easing:'ease-out'});
    }
  }
  // The table is rebuilt by the existing filters, sort and pagination controls.
  function enhanceTable() {
    const table=host.querySelector('.dc-table');
    if (!table) return;
    for (const th of table.querySelectorAll('th[data-k]')) {
      const key=th.dataset.k;
      const button=document.createElement('button');
      button.type='button';
      button.textContent=th.textContent.replace(/[ ▴▾]+$/,'');
      if(th.classList.contains('on')) {
        const reverse=th.textContent.includes('▾');
        th.setAttribute('aria-sort',reverse===(key==='size')?'descending':'ascending');
      }
      button.onclick=()=>{sortFocus=key;};
      th.replaceChildren(button);
      if (sortFocus===key) {button.focus({preventScroll:true});sortFocus=null;}
    }
    for (const tr of table.tBodies[0].rows) {
      const status=tr.cells[4];
      const kind={'Operating':'on','Operating and expanding':'up','Under construction':'build','Closed':'off','Planned':'plan'}[status.textContent.trim()];
      if (kind) status.dataset.state=kind;
    }
  }
  motion.addEventListener('change',()=>{if (motion.matches) reveal?.cancel()});
  host.addEventListener('odc:directory',e=>{
    update(e.detail.rows);
    queueMicrotask(enhanceTable);
  });
})();
