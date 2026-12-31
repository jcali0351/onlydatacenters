// One silent backdrop, and a single on-demand player for the complete film shelf.
(() => {
  'use strict';
  const hub = document.querySelector('.studio-hub');
  if (!hub) return;
  // Keep the existing companion in the labs toolbar, clear of the rightmost card.
  const labs = hub.querySelector('#labs');
  function dock() {
    const dot = document.querySelector('html > odc-dot');
    if (!dot) return false;
    dot.dataset.dock = 'studio';
    labs.append(dot);
    return true;
  }
  if (!dock()) {
    const watch = new MutationObserver(() => { if (dock()) watch.disconnect(); });
    watch.observe(document.documentElement, {childList:true});
    window.addEventListener('pagehide', () => watch.disconnect(), {once:true});
  }
  const hero = hub.querySelector('.sh-hero video');
  const toggle = hub.querySelector('#sh-toggle');
  const open = hub.querySelector('#films');
  const dialog = hub.querySelector('#sh-library');
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const saver = navigator.connection;
  let inView = false, paused = false, failed = false;

  function transport() {
    toggle.hidden = failed || motion.matches || !!saver?.saveData;
    toggle.setAttribute('aria-label', (hero.paused ? 'Play' : 'Pause') + ' background video');
    toggle.classList.toggle('sh-paused', hero.paused);
  }
  function sync() {
    if (!inView || document.hidden || dialog.open || motion.matches || saver?.saveData || paused || failed) {
      hero.pause();
    } else {
      if (!hero.hasAttribute('src')) hero.src = hero.dataset.filmSrc;
      hero.play().catch(transport);
    }
    transport();
  }
  hero.muted = true;
  hero.addEventListener('error', () => { failed = true; transport(); });
  hero.addEventListener('play', transport);
  hero.addEventListener('pause', transport);
  toggle.addEventListener('click', () => { paused = !hero.paused; sync(); });
  motion.addEventListener('change', sync);
  saver?.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(hero);

  // Portrait cuts share their subject's entry. Only a selected cut gets a src.
  const collections = [
    ['In the server aisle', '/static/media/studio/', {
      robot:'Rack inspection robot', 'rack-door':'Opening a server rack', fiber:'Connecting optical fiber'
    }],
    ['Site tours', '/brand/', {
      'feature/campus-wide':'From grid to rack', 'feature/journey-wide':'Building a data center',
      'hall-wide':'Inside the server hall'
    }],
    ['Field films', '/brand/films/', {
      grid:'Power across the landscape', atlas:'Where campuses cluster', aisle:'Down the cold aisle',
      fiber:'A path through the cloud', compute:'Behind the rack door', silicon:'Inside an accelerator',
      cooling:'Cooling the chip', training:'Training a model'
    }],
    ['Engineering tours', '/static/media/tours/', {
      'tour-campus-wide':'Campus resilience', 'tour-cooling-wide':'Liquid cooling',
      'tour-optics-wide':'Optical links', 'tour-power-wide':'The power path'
    }],
    ['Equipment', '/static/media/categories/', {
      compute_rack:'Compute rack', enclosure_floor:'Equipment enclosure', network_switch:'Network switch',
      network_optics:'Optical transceiver', cooling_manifold:'Rack manifold', liquid_cooling:'Coolant distribution unit',
      power_800v_ups:'Power cabinet', power_distribution:'Power distribution unit', battery_storage:'Battery storage',
      generation_backup:'Standby generator', transformer_substation:'Substation transformer', metering_acoustics:'Power quality monitor'
    }],
    ['Infrastructure', '/static/media/heroes/', { campus:'Campus', grid:'Grid', hall:'Data hall' }],
    ['Atlas animations', '/brand/', {
      'card-campuses':'Campuses', 'card-directory':'Directory', 'card-hub':'AI hub', 'card-place':'Locations',
      'kpi-campuses':'Campus count', 'kpi-countries':'Countries', 'kpi-finished':'Full buildout',
      'kpi-sites':'Mapped sites', 'kpi-today':'Operating capacity'
    }]
  ];
  const list = dialog.querySelector('.sh-list');
  const movie = dialog.querySelector('video');
  const status = dialog.querySelector('[role="status"]');
  const title = dialog.querySelector('#sh-now');
  const [prev, next] = dialog.querySelectorAll('.sh-player button');
  const items = [];
  let current = 0;
  function choose(index, play = true) {
    items[current].button.removeAttribute('aria-current');
    current = (index + items.length) % items.length;
    const {button, url, label} = items[current];
    button.setAttribute('aria-current', 'true');
    if (button.offsetTop < list.scrollTop || button.offsetTop + button.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = button.offsetTop - list.clientHeight / 3;
    }
    title.textContent = label;
    status.hidden = true;
    const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
    movie.src = (tall ? url.replace(/-wide$/, '-tall') : url) + '.mp4';
    movie.muted = true;
    if (play) movie.play().catch(() => { /* Native controls remain available. */ });
  }
  function show() {
    if (dialog.open) return;
    if (!items.length) {
      for (const [group, base, clips] of collections) {
        const heading = document.createElement('h3');
        heading.textContent = group;
        list.append(heading);
        for (const [slug, label] of Object.entries(clips)) {
          const index = items.length;
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label;
          button.addEventListener('click', () => choose(index));
          items.push({button, label, url:base + slug});
          list.append(button);
        }
      }
    }
    dialog.showModal();
    sync();
    choose(current, !motion.matches && !saver?.saveData);
  }
  movie.addEventListener('error', () => { if (movie.hasAttribute('src')) status.hidden = false; });
  prev.addEventListener('click', () => choose(current - 1));
  next.addEventListener('click', () => choose(current + 1));
  dialog.addEventListener('close', () => {
    movie.pause();
    movie.removeAttribute('src');
    movie.load();
    open.focus({preventScroll:true});
    sync();
  });
  if (dialog.showModal) {
    open.hidden = false;
    open.addEventListener('click', show);
    if (location.hash === '#films') show();
    window.addEventListener('hashchange', () => { if (location.hash === '#films') show(); });
  }
})();
