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
  // Per-grapheme film-clock choreography. The original semantic headings and
  // paragraphs retain their exact DOM and natural line breaks. The transient
  // decorative layer is aria-hidden, pointer-inert and removed when settled.
  let glyphScene = null;
  const glyphEnds = [];
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', {granularity:'grapheme'}) : null;
  const profiles = [
    {step:24, line:86, start:100, dy:13, dx:0, settle:420, body:1120, bodyStep:12},
    {step:27, line:68, start:85, dy:6, dx:-11, settle:470, body:1160, bodyStep:11},
    {step:23, line:108, start:110, dy:11, dx:8, settle:500, body:1230, bodyStep:10}
  ];
  const clamp = x => Math.max(0, Math.min(1,x));
  function clearGlyphs() {
    if (!glyphScene) return;
    glyphScene.panel.removeAttribute('data-glyph-live');
    glyphScene.layer.remove();
    glyphScene = null;
  }
  function makeGlyphs(panel, index) {
    // Different scripts can depend on shaping across graphemes. Leave them
    // fully readable rather than rendering inaccurate split forms.
    if (!segmenter || !/^en(?:-|$)/i.test(document.documentElement.lang || 'en')
      || getComputedStyle(panel).direction !== 'ltr') return null;
    const layer = document.createElement('div');
    layer.className = 'hall-glyph-layer';
    layer.setAttribute('aria-hidden','true');
    const origin = panel.getBoundingClientRect(), profile = profiles[index];
    const items = [];
    for (const [group,element] of [panel.querySelector('.hall-title'),panel.querySelector('p')].entries()) {
      if (!element || !/^[\x20-\x7E\s]+$/.test(element.textContent)) return null;
      const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const lines = [];
      let order = 0, text;
      while ((text = walk.nextNode())) {
        const font = getComputedStyle(text.parentElement);
        for (const {segment,index:offset} of segmenter.segment(text.data)) {
          if (!segment.trim()) continue;
          const range = document.createRange();
          range.setStart(text,offset); range.setEnd(text,offset+segment.length);
          const box = range.getBoundingClientRect();
          if (!box.width || !box.height) continue;
          let line = lines.findIndex(y => Math.abs(y-box.top)<3);
          if (line < 0) {line = lines.length; lines.push(box.top);}
          const glyph = document.createElement('span');
          glyph.className = 'hall-glyph';
          glyph.textContent = segment;
          Object.assign(glyph.style, {
            left:(box.left-origin.left)+'px', top:(box.top-origin.top)+'px',
            fontFamily:font.fontFamily, fontSize:font.fontSize,
            fontStyle:font.fontStyle, fontWeight:font.fontWeight,
            fontStretch:font.fontStretch, letterSpacing:font.letterSpacing,
            lineHeight:box.height+'px', color:font.color,
            textShadow:font.textShadow
          });
          layer.append(glyph);
          items.push({glyph, group, at:(group?profile.body:profile.start)
            +order++*(group?profile.bodyStep:profile.step)+line*(group?50:profile.line),
            duration:group?310:profile.settle, dx:group?profile.dx*.35:profile.dx,
            dy:group?7:profile.dy, last:-1});
        }
      }
    }
    if (!items.length) return null;
    panel.append(layer);
    panel.setAttribute('data-glyph-live','');
    return {panel,layer,items,index,end:Math.max(...items.map(g=>g.at+g.duration))};
  }
  function glyphPaint(index, time) {
    const msec = (time-index*8)*1000;
    // Paused, blocked, scrubbing with motion off, hidden, and complete
    // states deliberately use the original fully readable semantic copy.
    if (motion.matches || document.documentElement.dataset.motion === 'off'
       || document.hidden || !visible || failed || video.paused || video.readyState < 3 || msec > 3000) {
      clearGlyphs(); return;
    }
    if (glyphScene && glyphScene.index !== index) clearGlyphs();
    if (!glyphScene && msec >= (glyphEnds[index] ?? Infinity)) return;
    if (!glyphScene) glyphScene = makeGlyphs(panels[index],index);
    if (!glyphScene) return;
    glyphEnds[index]=glyphScene.end;
    if (msec >= glyphScene.end) {clearGlyphs(); return;}
    for (const g of glyphScene.items) {
      const p = clamp((msec-g.at)/g.duration);
      if (p === g.last) continue;
      g.last=p;
      const ease=1-Math.pow(1-p,3);
      g.glyph.style.opacity=String(clamp(p*2.5));
      g.glyph.style.transform='translate3d('+(g.dx*(1-ease)).toFixed(2)+'px,'+(g.dy*(1-ease)).toFixed(2)+'px,0)';
      // Brief cyan edge luminance on each arriving character; settle to
      // the sampled white/cyan source styling rather than flashing colors.
      g.glyph.style.filter=p>0 && p<.82 ? 'brightness('+(1+.36*Math.sin(Math.PI*p)).toFixed(2)+')' : 'none';
    }
  }
  // Re-measure actual natural lines after responsive layout or font changes.
  // Width is checked, not height; overlay does not participate in layout.
  let glyphWidth=copy.getBoundingClientRect().width;
  if ('ResizeObserver' in window) new ResizeObserver(()=>{
    const next=copy.getBoundingClientRect().width;
    if (Math.abs(next-glyphWidth)>.5) {glyphWidth=next;glyphEnds.length=0;clearGlyphs();paint();}
  }).observe(copy);
  document.fonts?.ready.then(()=>{glyphEnds.length=0;clearGlyphs();paint();});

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
    glyphPaint(index,t);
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
