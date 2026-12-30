// A single playback policy for the approved hall tour, equipment orbits and chapter tours.
(() => {
  'use strict';
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const saver = navigator.connection;
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const el = (tag, cls, label) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    return node;
  };
  const player = (video, button, track, note, label) => {
    let base, responsive, visible = false, key, scenes = [], current = -1;
    let requested = null, pending = null, frame = 0, failed = false;
    const allowed = () => !motion.matches && (requested ?? !saver?.saveData);
    // Eight seconds per chapter is only the poster fallback, before metadata arrives.
    const duration = () => Number.isFinite(video.duration) && video.duration > 0 ? video.duration : scenes.length * 8;
    function update() {
      if (!scenes.length) return;
      const position = (pending ?? video.currentTime) / duration() * scenes.length;
      const idx = Math.max(0,Math.min(Math.floor(position), scenes.length - 1));
      if (idx !== current) {
        scenes.forEach((item,i) => {
          if (i === idx) item.setAttribute('aria-current','step');
          else item.removeAttribute('aria-current');
          item.style.setProperty('--mx-time',i < idx ? 1 : 0);
        });
        note.textContent = scenes[idx].dataset.note;
        current = idx;
      }
      scenes[idx].style.setProperty('--mx-time',Math.min(1,position-idx).toFixed(4));
    }
    function tick() {
      update();
      if (!video.paused && !motion.matches && scenes.length && visible && !document.hidden)
        frame = requestAnimationFrame(tick);
    }
    function state() {
      const playing = !video.paused;
      const action = playing ? 'Pause' : 'Play';
      const name = action + ' ' + label;
      button.classList.toggle('running',playing);
      button.setAttribute('aria-label', name);
      if (!button.querySelector('svg')) button.textContent = action;
      button.disabled = motion.matches || failed;
      button.title = failed ? 'Video unavailable' : motion.matches ? 'Motion is off' : name;
      cancelAnimationFrame(frame);
      tick();
    }
    function source() {
      if (!video.hasAttribute('src')) video.src = key+'.mp4';
    }
    function sync() {
      if (!key || document.hidden || !visible || failed || !allowed()) {
        video.pause();
        state();
        return;
      }
      source();
      seek();
      const attempt = key;
      video.play().catch(error => {
        if (error.name === 'AbortError' || attempt !== key) return;
        requested = false;
        state();
      });
    }
    function seek() {
      if (video.readyState < 1 || pending == null || motion.matches) return;
      video.currentTime = pending;
      pending = null;
    }
    function change(resize = false) {
      const next = base + (responsive ? (portrait.matches ? '-tall' : '-wide') : '');
      if (key === next && resize) return;
      pending = resize && video.currentTime ? video.currentTime : null;
      video.pause();
      delete video.dataset.settled;
      video.classList.remove('visible');
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      key = next;
      failed = false;
      current = -1;
      video.poster = key+'.webp';
      state();
      sync();
    }
    button.addEventListener('click',() => {requested = video.paused; sync();});
    function scrub(time) {
      pending = Math.max(0,Math.min(duration()-.01,time));
      if (!motion.matches && (!saver?.saveData || requested)) {
        source();
        if (video.readyState < 1 && video.paused) video.load();
        seek();
      }
      update();
    }
    track?.addEventListener('click',event => {
      const idx = scenes.indexOf(event.target.closest('button'));
      if (idx >= 0) scrub(idx * duration() / scenes.length + .08);
    });
    track?.addEventListener('keydown',event => {
      if (!scenes.length || event.altKey || event.ctrlKey || event.metaKey) return;
      const direction = {ArrowLeft:-1,ArrowRight:1}[event.key];
      if (!direction) return;
      event.preventDefault();
      scrub((pending ?? video.currentTime) + direction * (track.matches(':dir(rtl)') ? -1 : 1));
    });
    video.muted = true;
    video.addEventListener('playing',() => video.dataset.settled = '');
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('durationchange',update);
    video.addEventListener('loadeddata',() => video.classList.add('visible'));
    video.addEventListener('seeked',update);
    video.addEventListener('play',state);
    video.addEventListener('pause',state);
    video.addEventListener('error',() => {
      if (!video.hasAttribute('src')) return;
      failed = true;
      video.classList.remove('visible');
      state();
    });
    portrait.addEventListener('change',() => {if (responsive) change(true);});
    motion.addEventListener('change',sync);
    let saving = !!saver?.saveData;
    saver?.addEventListener?.('change',() => {
      if (saving === !!saver.saveData) return;
      saving = !!saver.saveData;
      if (requested !== false) requested = null;
      sync();
    });
    document.addEventListener('visibilitychange',sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        sync();
      },{threshold:[0,.01]}).observe(video);
    } else visible = true;
    return (url, chapters = null) => {
      base = url;
      responsive = !!chapters;
      if (Array.isArray(chapters)) {
        track.replaceChildren(...chapters.map((chapter,i) => {
          const item = el('button');
          item.type = 'button';
          item.append(el('span','','0'+(i+1)),' '+chapter.title);
          item.dataset.note = chapter.note;
          return item;
        }));
      }
      if (track) track.hidden = note.hidden = !responsive;
      scenes = responsive && track ? [...track.querySelectorAll('button')] : [];
      change();
    };
  };

  const forumFilm = document.querySelector('main > .odc-forum-film');
  if (forumFilm) {
    const toggle = forumFilm.querySelector('.odc-play');
    toggle.hidden = false;
    player(forumFilm.querySelector('video'),toggle,null,null,'forum background')('/brand/hall',true);
  }
  const hero = document.querySelector('main > .hero:has(.mx-tour)');
  if (hero) {
    const top = document.getElementById('odc-busbar');
    const controls = hero.querySelector('.mx-tour');
    const video = hero.querySelector('.mx-film video');
    function arrangeCopy() {
      const lead = hero.querySelector('.hero-text .lead');
      if (!lead || lead.isContentEditable || lead.textContent.length < 390) return;
      const intro = el('section','mx-intro');
      const stats = hero.nextElementSibling;
      (stats?.querySelector('.dc-stats') ? stats : hero).after(intro);
      intro.append(lead);
    }
    function resize() {
      hero.style.setProperty('--mx-header',(top?.getBoundingClientRect().height || 0)+'px');
    }
    if (document.readyState === 'complete') arrangeCopy();
    else window.addEventListener('load',arrangeCopy,{once:true});
    resize();
    if (top) new ResizeObserver(resize).observe(top);
    if (video.canPlayType('video/mp4')) {
      controls.hidden = false;
      player(video, controls.querySelector('.mx-play'), controls.querySelector('.mx-track'),
             controls.querySelector('.mx-note'), 'data center tour')('/brand/hall',true);
    }
  }

  const titles = {
    compute_rack:'Compute rack', network_optics:'Optical transceiver', network_switch:'Network switch',
    liquid_cooling:'Coolant distribution unit', cooling_manifold:'Rack manifold',
    power_800v_ups:'Power cabinet', power_distribution:'Power distribution unit',
    transformer_substation:'Substation transformer', generation_backup:'Standby generator',
    metering_acoustics:'Power quality monitor', enclosure_floor:'Equipment enclosure',
    battery_storage:'Battery storage',
    'tour-power':'Power path', 'tour-optics':'Optical links',
    'tour-cooling':'Liquid cooling', 'tour-campus':'Campus resilience'
  };
  const placements = {
    '/tools/bom-studio':'tour-power', '/live/grid':'tour-power', '/tools.html':'tour-power',
    '/sim/800v-sst':'tour-power', '/sim/scale-across':'tour-optics', '/ai-hub.html':'tour-optics',
    '/studio/':'tour-campus', '/jobs/':'tour-campus', '/tech/catalog':'tour-cooling',
    '/learn-cooling.html':'tour-cooling', '/chips.html':'tour-cooling', '/learn-chips.html':'tour-cooling',
    '/ai.html':'tour-campus', '/inside.html':'tour-campus', '/tech/stack':'tour-power',
    '/field-guide.html':'tour-campus'
  };
  const caption = 'Studio Engineering Reference Footage — Equipment Class Overview';
  function stage(assets, initial, choose) {
    const tours = assets.tours || {};
    const names = new Set([...(assets.categories || []), ...Object.keys(tours)]);
    if (!names.has(initial)) return;
    const figure = el('figure','odc-video');
    const frame = el('div','odc-film-viewport');
    const button = el('button','odc-play','Play');
    button.type = 'button';
    const movie = el('video');
    movie.setAttribute('muted','');
    movie.loop = movie.playsInline = true;
    movie.disablePictureInPicture = true;
    movie.preload = 'none';
    movie.setAttribute('aria-hidden','true');
    frame.append(movie,button);
    const desc = el('figcaption');
    const title = el(choose ? 'select' : 'strong','odc-film-name');
    const notes = el('p','odc-note');
    const track = el('div','odc-chapters');
    track.setAttribute('role','group');
    track.setAttribute('aria-label','Tour chapters');
    desc.append(el('small','odc-film-label',caption),title,track,notes);
    figure.append(frame,desc);
    const load = player(movie,button,track,notes,'equipment video');
    function select(key) {
      if (!names.has(key) || key === figure.dataset.clip) return;
      figure.dataset.clip = key;
      const tour = Object.hasOwn(tours,key);
      figure.classList.toggle('odc-chaptered',tour);
      if (choose) title.value = key;
      else title.textContent = titles[key] || key.replaceAll(/[_-]/g,' ');
      load('/static/media/'+(tour ? 'tours/' : 'categories/')+key,tour ? tours[key] : null);
    }
    if (choose) {
      title.setAttribute('aria-label','Equipment footage');
      for (const key of names) {
        title.add(new Option((tours[key] ? 'Tour · ' : '')+(titles[key] || key.replaceAll('_',' ')),key));
      }
      title.addEventListener('change',() => select(title.value));
      const filter = document.querySelector('#category8,#line8');
      filter?.addEventListener('change',() => select(filter.value || initial));
      if (filter?.value && names.has(filter.value)) initial = filter.value;
    }
    select(initial);
    return figure;
  }
  function mount(assets) {
    for (const host of document.querySelectorAll('[data-odc-tour],[data-odc-category]')) {
      const media = stage(assets,host.dataset.odcTour || host.dataset.odcCategory,false);
      if (media) host.replaceChildren(media);
    }
    const foundry = path === '/tech/hardware' || path === '/tech/vendors';
    const primary = foundry ? assets.categories?.includes('compute_rack') ? 'compute_rack' : assets.categories?.[0]
      : path.startsWith('/legal/') ? 'tour-campus' : placements[path];
    if (!primary || document.querySelector('main .odc-video,main [data-film]')) return;
    const media = stage(assets,primary,foundry);
    if (!media) return;
    const main = document.querySelector('main');
    if (!main) return;
    if (path === '/tech/hardware') {
      const graph = main.querySelector(':scope > .screen');
      if (graph) {
        const pair = el('div','odc-instruments');
        const chart = el('div','odc-trace');
        const detail = graph.nextElementSibling;
        graph.before(pair);
        chart.append(graph);
        if (detail?.classList.contains('fine')) chart.append(detail);
        pair.append(media,chart);
        window.dispatchEvent(new Event('resize'));
        return;
      }
    }
    if (path === '/tech/vendors') {
      const container = main.querySelector('#workshop');
      const h1 = container?.querySelector('h1');
      if (!h1) return;
      const pair = el('div','odc-instruments odc-directory');
      const copy = el('div','odc-intro');
      const summary = h1.nextElementSibling;
      h1.before(pair);
      copy.append(h1,summary);
      pair.append(copy,media);
      return;
    }
    if (path === '/tools/bom-studio') {
      const basket = main.querySelector('#workshop');
      if (basket) basket.append(media);
    } else if (path === '/studio/') {
      main.querySelector('nav')?.after(media);
    } else if (path === '/jobs/') {
      main.querySelector('.cb-results')?.after(media);
    } else if (path === '/tools.html') {
      // Keep the engineering tour below the tools when the full-length hero is present.
      if (main.querySelector('.mx-feature')) main.querySelector('#library')?.after(media);
      else main.querySelector('.tl-intro')?.append(media);
    } else if (path === '/ai-hub.html' && main.querySelector('.mx-feature')) {
      main.querySelector('#mf-content > .wrap')?.append(media);
    } else if (['/sim/800v-sst','/sim/scale-across','/tech/stack'].includes(path) || path.startsWith('/legal/')) {
      main.append(media);
    } else {
      const lead = main.querySelector(':scope > .intro,:scope > .w4-head,.dc-lead,.lead,h1');
      (lead || main.firstElementChild)?.after(media);
    }
  }
  if ((!forumFilm && path !== '/') || document.querySelector('[data-odc-tour],[data-odc-category]')) {
    const start = () => window.odcAssets().then(mount);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
  }
})();
