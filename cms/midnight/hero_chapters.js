// Home only. The original hall film is the timeline, including while scrubbing.
(() => {
  'use strict';
  const copy = document.querySelector('main > .hero [data-hall-copy]');
  if (!copy) return;
  const hero = copy.closest('.hero');
  const video = hero.querySelector('.mx-film video');
  const tour = hero.querySelector('.mx-tour');
  const track = tour.querySelector('.mx-track');
  const play = tour.querySelector('.mx-play');
  const note = tour.querySelector('.mx-note');
  const stops = [...track.querySelectorAll('button')];
  const panels = [...copy.children];
  if (stops.length !== 3 || panels.length !== stops.length) return;
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const connection = navigator.connection;
  const header = document.getElementById('odc-busbar');
  let visible = !('IntersectionObserver' in window);
  let failed = false, requested = null, pending = null, source, active = -1, frame;
  const position = () => pending ?? video.currentTime;
  const allowed = () => !motion.matches && !failed && visible && !document.hidden
    && (requested ?? !connection?.saveData);
  function paint() {
    const t = position();
    const index = Math.min(2, Math.floor(t / 8));
    if (index !== active) {
      stops.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        panels[i].toggleAttribute('data-active', i === index);
        button.style.setProperty('--mx-time', i < index ? 1 : 0);
      });
      note.textContent = stops[index].dataset.note;
      active = index;
    }
    stops[index].style.setProperty('--mx-time', Math.min(1, t / 8 - index).toFixed(4));
  }
  function tick() {
    paint();
    if (allowed() && !video.paused) frame = requestAnimationFrame(tick);
  }
  function state() {
    const running = !video.paused && !failed;
    const label = (running ? 'Pause' : 'Play') + ' data center tour';
    play.classList.toggle('running', running);
    play.disabled = motion.matches || failed;
    play.title = failed ? 'Video unavailable' : motion.matches ? 'Motion is off' : label;
    play.setAttribute('aria-label', play.title);
    cancelAnimationFrame(frame);
    tick();
  }
  function seek() {
    if (pending == null || motion.matches || failed || video.readyState < 1) return;
    video.currentTime = pending;
    pending = null;
  }
  function load() {
    if (!video.hasAttribute('src')) video.src = source + '.mp4';
  }
  function sync() {
    if (!allowed()) {
      video.pause();
      state();
      return;
    }
    load();
    seek();
    const asset = source;
    video.play().catch(error => {
      if (error.name === 'AbortError' || source !== asset) return;
      requested = false;
      state();
    });
  }
  function scrub(time) {
    pending = Math.max(0, Math.min(23.99, time));
    if (!motion.matches && !failed && (!connection?.saveData || requested)) {
      load();
      seek();
    }
    paint();
  }
  function orient() {
    const next = portrait.matches ? '/brand/hall-tall' : '/brand/hall-wide';
    if (source === next) return;
    if (source) pending = position();
    source = next;
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    video.classList.remove('visible');
    delete video.dataset.settled;
    video.poster = source + '.webp';
    failed = !video.canPlayType('video/mp4');
    state();
    sync();
  }
  track.addEventListener('click', event => {
    const i = stops.indexOf(event.target.closest('button'));
    if (i >= 0) scrub(i * 8 + .55);
  });
  track.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = {ArrowLeft:-1, ArrowRight:1}[event.key];
    if (!step) return;
    event.preventDefault();
    scrub(position() + step * (track.matches(':dir(rtl)') ? -1 : 1));
  });
  play.addEventListener('click', () => {
    requested = video.paused;
    sync();
  });
  video.addEventListener('playing', () => { video.dataset.settled = ''; });
  video.addEventListener('loadedmetadata', seek);
  video.addEventListener('loadeddata', () => video.classList.add('visible'));
  for (const evt of ['timeupdate','seeking','seeked']) video.addEventListener(evt, paint);
  for (const evt of ['play','pause']) video.addEventListener(evt, state);
  video.addEventListener('error', () => {
    if (!video.hasAttribute('src')) return;
    failed = true;
    video.classList.remove('visible');
    sync();
  });
  portrait.addEventListener('change', orient);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  connection?.addEventListener?.('change', sync);
  if (header) {
    const measure = () => hero.style.setProperty('--mx-header', header.getBoundingClientRect().height + 'px');
    measure();
    new ResizeObserver(measure).observe(header);
  }
  video.muted = true;
  tour.hidden = false;
  hero.setAttribute('data-hall-ready', '');
  orient();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && e.intersectionRatio > 0;
      sync();
    }, {threshold:[0,.01]}).observe(video);
  }
})();
