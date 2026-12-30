// Kinetic progressively enhances server markup. Never replace the underlying readings.
(() => {
  'use strict';
  const root = document.documentElement;
  const brand = document.querySelector('[data-logo-draw]');
  if (!brand || !window.odcMotion) return;
  const screen = matchMedia('screen and (prefers-reduced-motion:no-preference)');
  const enabled = () => screen.matches && !odcMotion.matches && root.dataset.motion !== 'off';
  const listen = (event,fn) => document.addEventListener(event,fn,true);
  const each = (parent,selector,fn) => {
    if (parent.matches?.(selector)) fn(parent);
    parent.querySelectorAll(selector).forEach(fn);
  };

  let last = brand.dataset.logoAnim ? performance.now() : -Infinity, reset;
  function finish() {
    clearTimeout(reset);
    delete brand.dataset.logoAnim;
  }
  function play() {
    if (!enabled() || performance.now()-last < 1400) return;
    last=performance.now();
    brand.dataset.logoAnim='play';
    reset=setTimeout(finish,980);
  }
  brand.addEventListener('animationend',e=>{
    if (e.target.matches('.odc-lm-node:last-child')) {
      finish();
      window.odcFoley?.('lock');
    }
  });
  if (brand.dataset.logoAnim) {
    // A very late deferred load may have missed the animationend event.
    if (!brand.getAnimations?.({subtree:true}).some(a=>a.playState==='running')) finish();
    else reset=setTimeout(finish,980);
  }
  brand.addEventListener('pointerenter',e=>{if (e.pointerType!=='touch') play();});
  brand.addEventListener('focus',()=>{if (brand.matches(':focus-visible')) play();});
  addEventListener('pagehide',finish);

  let loading=false;
  window.odcEnableFoley=()=>{
    if (odcPreferences.get('audio')!=='on') return;
    if (window.odcFoley) return odcFoley('switch');
    if (loading) return;
    loading=true;
    const script=document.createElement('script');
    script.src='/static/js/odc-foley.js?v=kinetic-1';
    script.onerror=()=>{loading=false;odcPreferences.set('audio','off');};
    document.head.append(script);
  };
  let action, dragged=-Infinity;
  listen('click',e=>{
    if (!e.isTrusted) return;
    action=e.target.closest('button,a');
    if (!action || action.hasAttribute('data-audio-switch')) return;
    if (!window.odcFoley && odcPreferences.get('audio')==='on') window.odcEnableFoley();
    if (action.matches('[role=tab],[data-lens-value],[data-section],.filter8 button,.mf-scenes button,.odc-chapters button,[data-add]')) window.odcFoley?.('switch');
  });
  listen('input',e=>{
    if (!e.target.matches('input,select')) return;
    dragged=performance.now();
    if (e.target.type==='range') window.odcFoley?.('step');
  });

  // Keep the original native modal and popover open until the fallback exit settles.
  function canTransitionDisplay() {
    return CSS.supports('transition-behavior:allow-discrete') && CSS.supports('overlay:auto');
  }
  const dock=document.querySelector('#odc-dock');
  const fallback=!canTransitionDisplay();
  function close(el,done) {
    if (!enabled() || !fallback) return done();
    if (el.hasAttribute('data-closing')) return;
    el.setAttribute('data-closing','');
    setTimeout(()=>{
      if (!el.hasAttribute('data-closing')) return;
      el.removeAttribute('data-closing');
      done();
    },155);
  }
  window.odcClose=close;
  if (fallback) {
    const modal=document.querySelector('#odc-console');
    for (const type of ['cancel','submit']) modal.addEventListener(type,e=>{
      if (enabled()) {e.preventDefault();close(modal,()=>modal.close());}
    });
    listen('click',e=>{
      const b=e.target.closest('[popovertarget]');
      const pop=b?.popoverTargetElement;
      if (!enabled() || !pop?.matches(':popover-open') || !pop.matches('.odc-switchboard,#odc-settings')) return;
      // A floating board can be pinned by the same click.
      b.addEventListener('click',event=>{
        if (!event.defaultPrevented) {
          event.preventDefault();close(pop,()=>pop.hidePopover());
        }
      },{once:true});
    });
    listen('keydown',e=>{
      if (e.key!=='Escape' || !enabled()) return;
      const pop=document.querySelector('.odc-switchboard:popover-open,#odc-settings:popover-open');
      if (pop) {e.preventDefault();close(pop,()=>pop.hidePopover());}
    });
  }
  listen('odc:workbench-change',()=>{
    if (!dock || dock.hidden) return;
    window.odcFoley?.('step');
    if (!enabled() || !action?.isConnected || !dock.animate) return;
    const a=action.getBoundingClientRect(), b=dock.querySelector('b')?.getBoundingClientRect();
    if (!b || !a.width) return;
    const pill=document.createElement('i');
    pill.ariaHidden='true';
    pill.style.cssText='position:fixed;pointer-events:none;z-index:1009;inset:0 auto auto 0;width:30px;height:8px;border-radius:10px;background:var(--odc-on)';
    document.body.append(pill);
    const point=(r,f)=>'translate('+(r.x+r.width/2-15)+'px,'+(r.y+r.height/2-4)+'px) scale('+f+')';
    const flight=pill.animate([{transform:point(a,1)},{transform:point(b,.4)}],{duration:340,easing:'cubic-bezier(.35,.1,.22,1)'});
    flight.onfinish=()=>{pill.remove();dock.classList.add('odc-hit');setTimeout(()=>dock.classList.remove('odc-hit'),320);};
    flight.oncancel=()=>pill.remove();
    odcMotion.addEventListener('change',()=>flight.cancel(),{once:true,signal:AbortSignal.timeout(400)});
  });

  const cards='.grid8>article,.list8>a,.tl-card,.mx-why-card,.tw-cols-cards .tw-col';
  const rise='main .odc-instruments,main .mx-why-card,main .dc-hero-who,main .metrics,main .wb-stats,main .odc-video,main article>figure,main .dc-calc,main .tl-card,main .tw-cols-cards .tw-col,main .dc-section,main .odc-addenda';
  const digits='[data-pulse=compact] b[data-total],.dc-stats a>b,.catalogCount strong,.metric strong,.cb-counters strong,.wb-stats strong,#numbers strong,.tl-metric strong,.cc-kpis b,.fp-cout strong,.dc-c-res strong';
  const bars='.energyRail i,.pairedTrack i,.routeStrip i,.loadbar i,.catalogCount i,#contrast .strip i,.waterfall i,.track i,.gantt8 i,.odc-ratio';
  const drawings='.odc-blueprint svg,.odc-plate svg,.odc-drawing svg,main .bp-frame';
  const timelines=CSS.supports('(animation-timeline:view()) and (animation-range:entry)');
  const once=new WeakSet(), rolled=new Set(), running=new Set();
  let raf=0;
  const queue=new Map();
  function count(now) {
    for (const [el,v] of queue) {
      const t=Math.min(1,Math.max(0,(now-v.start)/600));
      if (!enabled() || !el.isConnected || t>=1 || el.textContent!==v.raw) {
        delete el.dataset.rollingValue;
        queue.delete(el);
      } else el.dataset.rollingValue=v.raw.replace(v.token,v.fmt.format(v.n*(1-(1-t)**3)));
    }
    raf=queue.size?requestAnimationFrame(count):0;
  }
  function reading(el) {
    if (!enabled() || el.querySelector('svg,button,img')) return;
    const raw=el.textContent, token=raw.match(/-?\d+(?:,\d{3})*(?:\.\d+)?/)?.[0];
    if (!token || !/^[\s$€£~≈<>+−-]*$/.test(raw.slice(0,raw.indexOf(token)))) return;
    const key=el.closest('[data-reading]')?.dataset.reading;
    const n=Number(el.dataset.total || token.replaceAll(',',''));
    if (key && rolled.has(key)) return;
    if (key) rolled.add(key);
    if (performance.now()-dragged < 700) {
      if (!el.classList.contains('odc-updated')) {
        el.classList.add('odc-updated');
        setTimeout(()=>el.classList.remove('odc-updated'),560);
      }
      return;
    }
    if (!n || !Number.isFinite(n) || queue.has(el)) return;
    const dp=token.split('.')[1]?.length || 0;
    const fmt=new Intl.NumberFormat(key?root.lang||'en-US':'en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});
    el.style.setProperty('--ink',getComputedStyle(el).color);
    queue.set(el,{start:performance.now(),raw,token,n,fmt});
    if (!raf) count(performance.now());
  }
  function arrive(el) {
    if (!el.isConnected) return;
    if (el.matches(digits)) reading(el);
    if (el.matches(bars)) el.setAttribute('data-grow','');
    if (!timelines && el.matches(rise)) el.classList.add('odc-rise');
  }
  const arrival=new IntersectionObserver(rows=>rows.forEach(r=>{
    if (r.isIntersecting) {arrival.unobserve(r.target);arrive(r.target);}
  }));

  // Draw only visible plates. An observer stays attached to each drawing to stop
  // the stream as soon as it leaves the viewport or its disclosure closes.
  const visible=new Set(), timers=new WeakMap();
  function stream(svg,on) {
    svg.classList.toggle('odc-running',on);
    if (on) running.add(svg); else running.delete(svg);
  }
  function plot(svg) {
    clearTimeout(timers.get(svg));
    svg.classList.remove('odc-plot');
    stream(svg,false);
    if (!visible.has(svg) || !enabled() || svg.dataset.paused || svg.closest('details:not([open])')) return;
    svg.classList.add('odc-plot');
    timers.set(svg,setTimeout(()=>{
      svg.classList.remove('odc-plot');
      if (enabled() && visible.has(svg) && !svg.dataset.paused) stream(svg,true);
    },985));
  }
  const plates=new IntersectionObserver(rows=>rows.forEach(({isIntersecting,target})=>{
    if (isIntersecting) visible.add(target);else visible.delete(target);
    plot(target);
  }));
  function instrument(svg) {
    const lines=svg.querySelectorAll(':is(.bp-frame,.bp-flow) path:not([stroke=none])');
    lines.forEach((p,i)=>p.style.setProperty('--pen',Math.min(300,i*26)+'ms'));
    if (svg.querySelector('.bp-flow path') && !svg.closest('button,a,summary')) {
      const b=document.createElement('button');
      b.className='odc-flow-pause';b.type='button';b.textContent='Pause flow';
      b.onclick=()=>{
        if (svg.dataset.paused) delete svg.dataset.paused; else svg.dataset.paused='true';
        b.textContent=svg.dataset.paused?'Play flow':'Pause flow';
        plot(svg);
      };
      svg.after(b);
    }
    plates.observe(svg);
  }
  listen('toggle',e=>{
    if (e.target.matches('details')) each(e.target,'svg',svg=>{if (once.has(svg)) plot(svg);});
    if (e.target.matches('.odc-switchboard:popover-open')) window.odcFoley?.('switch');
  });
  function resetMotion() {
    if (!enabled()) {
      finish();
      if (raf) {cancelAnimationFrame(raf);count(performance.now());}
      running.forEach(svg=>stream(svg,false));
    }
    visible.forEach(plot);
  }
  listen('odc:motion',resetMotion);
  screen.addEventListener('change',resetMotion);
  const all=[cards,rise,digits,bars,drawings].join(',');
  function scan(parent) {
    each(parent,all,el=>{
      if (el.matches('.bp-frame')) el=el.ownerSVGElement;
      if (!el) return;
      if (once.has(el)) return;
      once.add(el);
      if (el.matches(cards)) el.classList.add('odc-glass');
      if (el.matches(rise)) el.classList.add('odc-reveal');
      if (el.matches('svg') && el.querySelector('.bp-frame,.bp-flow')) instrument(el);
      else if (el.matches(digits+','+bars) || (!timelines && el.matches(rise))) arrival.observe(el);
    });
  }
  scan(document);
  new MutationObserver(changes=>{
    for (const m of changes) {
      if (m.target.matches?.(digits) && once.has(m.target) && !queue.has(m.target)) reading(m.target);
      for (const n of m.addedNodes) if (n.nodeType===1 && !n.matches('path,use,circle,rect,line,g,option')) scan(n);
      if (m.removedNodes.length && visible.size) visible.forEach(svg=>{
        if (!svg.isConnected) {visible.delete(svg);plates.unobserve(svg);plot(svg);}
      });
    }
  }).observe(document.body,{subtree:true,childList:true});

  let pointer;
  if (matchMedia('(hover:hover)').matches) listen('pointermove',e=>{
    if (pointer || !enabled()) return;
    const el=e.target.closest('.odc-glass');
    if (!el) return;
    pointer=requestAnimationFrame(()=>{
      pointer=0;
      const box=el.getBoundingClientRect();
      el.style.setProperty('--mx',e.clientX-box.left+'px');
      el.style.setProperty('--my',e.clientY-box.top+'px');
    });
  });
})();

// Match a single selected hero across documents, and matching visible rows within a page.
;(() => {
  'use strict';
  const root = document.documentElement;
  const moving = () => root.dataset.motion !== 'off' && matchMedia('screen and (prefers-reduced-motion:no-preference)').matches;
  function pair(event, destination) {
    const vt = event.viewTransition;
    if (!vt || !destination || !moving() || !/^\/(?:tech\/(hardware|vendors)|directory(?:\.html)?)$/.test(location.pathname)) return;
    const link = [...document.querySelectorAll('.product8,#workshop .list8>a[href^="/tech/vendors/"],.dc-dir tbody a')]
      .find(a => a.href.split('#')[0] === destination.split('#')[0]);
    const item = link?.closest('tr,article') || link;
    if (!item) return;
    item.style.viewTransitionName = 'odc-record';
    const clear = () => item.style.removeProperty('view-transition-name');
    vt.finished.then(clear,clear);
  }
  addEventListener('pageswap', e => pair(e,e.activation?.entry?.url));
  addEventListener('pagereveal', e => pair(e,window.navigation?.activation?.from?.url));

  // Match on stable URLs or catalogue slugs, never DOM order or user text.
  let running;
  window.odcReorder = (area, draw) => {
    if (running) { running.vt.skipTransition(); running.clear(); }
    if (!area.children.length || !moving() || !document.startViewTransition) return draw();
    area.dataset.reordered = '';
    const keys = new Map(), tagged = [];
    function tag() {
      const seen = new Set();
      for (const row of area.querySelectorAll(':scope > :is(article,a,.entry),.dc-table tbody tr')) {
        const box = row.getBoundingClientRect();
        if (box.top >= innerHeight) break;
        if (!box.width || box.bottom <= 0 || box.left >= innerWidth || box.right <= 0) continue;
        const key = row.href || row.querySelector('[data-diagram]')?.dataset.diagram || row.querySelector('a')?.href;
        if (!key || seen.has(key)) continue;
        if (!keys.has(key)) keys.set(key,'odc-item-'+keys.size);
        seen.add(key);
        tagged.push([row,keys.get(key)]);
        if (seen.size === 48) break;
      }
      for (const [row,name] of tagged) if (row.isConnected) row.style.viewTransitionName = name;
    }
    tag();
    if (!tagged.length) return draw();
    const vt = document.startViewTransition(() => {
      if (running?.vt !== vt) return;
      draw();
      tag();
    });
    const clear = () => {
      if (vt !== running?.vt) return;
      running = null;
      for (const [row] of tagged) row.style.removeProperty('view-transition-name');
    };
    running = {vt,clear};
    vt.ready.catch(()=>{});
    vt.finished.then(clear,clear);
  };
  document.addEventListener('odc:motion', () => { if (!moving()) running?.vt.skipTransition(); });

  if (!CSS.supports('animation-delay:calc(sibling-index() * 0.1s)')) {
    const grids = '#rows8,#entries,#disciplines,#cb-jobs,#workshop .list8,.feed > section';
    const stagger = parent => {
      for (const [i,item] of [...parent.children].slice(0,48).entries())
        item.style.setProperty('--sibling-index',Math.min(i,9));
    };
    document.querySelectorAll(grids).forEach(stagger);
    new MutationObserver(changes => {
      const pending = new Set();
      for (const {target,addedNodes} of changes) {
        if (target.matches(grids)) pending.add(target);
        else for (const node of addedNodes) if (node.nodeType === 1) {
          if (node.matches(grids)) pending.add(node);
          node.querySelectorAll(grids).forEach(el => pending.add(el));
        }
      }
      pending.forEach(stagger);
    }).observe(document.body,{childList:true,subtree:true});
  }

  // CSS places the hairline. Only the delta between the old and new anchors moves.
  if (!CSS.supports('anchor-scope:--odc-active-tab') || !window.KeyframeEffect ||
      !('pseudoElement' in KeyframeEffect.prototype)) return;
  const groups = '.odc-pair,#disciplines,#tabs,#labs,.tl-filters,.mx-track,.mf-scenes,.odc-chapters,.odc-model-tabs,.odc-lens-tabs';
  const active = 'button:is([aria-current=step],[aria-pressed=true],[aria-selected=true])';
  const slides = new Set();
  document.addEventListener('odc:motion', () => { if (!moving()) slides.forEach(a=>a.cancel()); });
  new MutationObserver(records => {
    if (!moving()) return;
    for (const {target:from,oldValue} of records) {
      const group = from.parentElement;
      if (!['true','step'].includes(oldValue) || !group?.matches(groups) || from.matches(active)) continue;
      const to = group.querySelector(':scope > '+active);
      if (!to?.offsetWidth || !from.offsetWidth) continue;
      const x = from.offsetLeft - to.offsetLeft;
      const y = from.offsetTop - to.offsetTop + (group.matches('.odc-chapters,#disciplines') ? 0 : from.offsetHeight - to.offsetHeight);
      const transform = 'translate('+x+'px,'+y+'px) scaleX('+from.offsetWidth/to.offsetWidth+')';
      const slide = group.animate([{transform},{transform:'none'}],{
        pseudoElement:'::after',duration:245,easing:'cubic-bezier(.22,1,.36,1)'
      });
      slides.add(slide);
      slide.onfinish = slide.oncancel = () => slides.delete(slide);
    }
  }).observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['aria-selected','aria-current','aria-pressed']});
})();

;(() => {
  const strips=document.querySelector('body.fiscal #contrast');
  if (strips) {
    const previous=[];
    function update(){
      strips.querySelectorAll('.strip i').forEach((bar,i)=>{
        const fraction=parseFloat(bar.style.getPropertyValue('--width'))/100;
        if (!Number.isFinite(fraction)) return;
        bar.style.setProperty('--prior',previous[i]||0);
        bar.style.setProperty('--fraction',fraction);
        previous[i]=fraction;
      });
    }
    update();
    new MutationObserver(update).observe(strips,{childList:true});
  }

  const stage=document.querySelector('.orbital #compare-images');
  const palette=document.getElementById('palette-switch');
  if (!stage || !palette) return;
  const control=document.createElement('button');
  control.id='odc-scan-control';
  control.type='button';
  control.setAttribute('aria-controls',stage.id);
  let stopped=false, visible=false;
  function reflect(){
    stage.dataset.sweep=!stopped && visible && !document.hidden?'running':'paused';
    control.textContent=stopped?'Resume sweep':'Pause sweep';
  }
  control.onclick=()=>{stopped=!stopped;reflect();};
  palette.after(control);
  reflect();
  document.addEventListener('visibilitychange',reflect);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reflect();}).observe(stage);
})();
