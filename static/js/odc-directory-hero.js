(() => {
  'use strict';
  const grid = document.querySelector('main [data-directory-film]');
  if (!grid) return;
  const video = grid.querySelector('#dh-video');
  if (!video.canPlayType('video/mp4')) return;
  const cover = grid.querySelector('.dh-cover');
  const steps = Array.from(cover.querySelectorAll('.dh-step'));
  const starts = steps.map(step => Number(step.dataset.time));
  const controls = cover.querySelector('.dh-transport');
  const toggle = controls.querySelector('button');
  const scrub = controls.querySelector('input');
  const time = controls.querySelector('span');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const policy = window.odcMotion;
  const network = navigator.connection;
  const blocked = () => reduced.matches || policy?.matches ||
    document.documentElement.dataset.motion === 'off' || network?.saveData;
  let visible = false, manual = null, failed = false, pending = null;
  let selected = -1, frame = 0, glyphs = null, effects = [], request = 0;
  const active = () => visible && !document.hidden && !failed && (manual ?? !blocked());
  const length = () => Number.isFinite(video.duration) ? video.duration : 12;
  const animatable = () => !blocked() && active() && !video.paused;
  function clearInk() {
    for (const a of effects) a.cancel();
    effects = [];
    glyphs?.remove();
    glyphs = null;
  }
  // The paragraph stays in normal flow. A short highlight follows its rendered glyphs,
  // including wraps, without splitting words into separate accessibility nodes.
  function accent(step, index) {
    clearInk();
    if (!animatable() || !Element.prototype.animate) return;
    const word = step.querySelector('strong');
    const text = word.firstChild;
    if (text?.nodeType !== Node.TEXT_NODE || word.childNodes.length !== 1 || text.length > 40) return;
    const box = step.getBoundingClientRect();
    const style = getComputedStyle(word);
    const layer = document.createElement('span');
    layer.className = 'dh-ink';
    layer.setAttribute('aria-hidden','true');
    layer.inert = true;
    const range = document.createRange();
    const marks = [];
    let offset = 0;
    for (const letter of text.data) {
      range.setStart(text, offset);
      offset += letter.length;
      range.setEnd(text, offset);
      if (!letter.trim()) continue;
      const pos = range.getBoundingClientRect();
      const mark = document.createElement('i');
      mark.textContent = letter;
      mark.style.font = style.font;
      mark.style.lineHeight = pos.height + 'px';
      mark.style.left = (pos.x - box.x) + 'px';
      mark.style.top = (pos.y - box.y - step.clientTop) + 'px';
      layer.append(mark);
      marks.push(mark);
    }
    glyphs = layer;
    step.append(layer);
    const first = ['translateY(5px) scaleY(.45)','rotateY(76deg) translateX(3px)','translateY(-4px) scale(1.16)'][index];
    effects = marks.map((mark,i) => {
      const order = index === 1 ? Math.abs(i - marks.length/2) * 2 : index === 2 ? marks.length-i : i;
      return mark.animate([
        {transform:first,opacity:0},
        {transform:'none',opacity:1,offset:.42},
        {transform:'none',opacity:0}
      ], {duration:480,delay:order*23,easing:'ease-out'});
    });
    Promise.allSettled(effects.map(effect => effect.finished)).then(() => {
      if (layer === glyphs) { layer.remove(); glyphs = null; effects = []; }
    });
  }
  function position() {
    const t = pending ?? video.currentTime;
    const i = t >= starts[2] ? 2 : t >= starts[1] ? 1 : 0;
    if (i !== selected) {
      selected = i;
      steps.forEach((step,n) => {
        step.toggleAttribute('data-current',i === n);
        const button = step.querySelector('button');
        if (n === i) button.setAttribute('aria-current','step');
        else button.removeAttribute('aria-current');
      });
      accent(steps[i],i);
    }
    const progress = (t-starts[i])/((starts[i+1] ?? length())-starts[i]);
    steps[i].style.setProperty('--dh-progress', Math.max(0,Math.min(1,progress)).toFixed(4));
    if (Math.abs(scrub.valueAsNumber - t) >= .05) scrub.value = t.toFixed(1);
    scrub.style.setProperty('--dh-played',(100*t/length()).toFixed(2)+'%');
    const stamp = String(Math.floor(t)).padStart(2,'0') + ' / 12';
    if (time.textContent !== stamp) time.textContent = stamp;
  }
  function tick() {
    frame = 0;
    position();
    if (animatable()) frame = requestAnimationFrame(tick);
  }
  function update() {
    const playing = !video.paused && active();
    cover.toggleAttribute('data-playing',playing);
    cover.toggleAttribute('data-animate',!blocked());
    const label = playing ? 'Pause film' : 'Play film';
    toggle.setAttribute('aria-label',label);
    toggle.title = label;
    cancelAnimationFrame(frame);
    if (!animatable()) clearInk();
    tick();
  }
  function load() {
    if (!video.hasAttribute('src')) video.src = video.dataset.film;
  }
  function sync() {
    const token = ++request;
    if (!active()) { video.pause(); update(); return; }
    load();
    video.play().catch(() => {
      if (token !== request) return;
      manual = false;
      video.pause();
      update();
    });
  }
  function seek() {
    if (pending !== null && video.readyState >= 1) {
      video.currentTime = pending;
      pending = null;
    }
    position();
  }
  function select(t) {
    pending = Math.min(t, length() - .042);
    if (!video.hasAttribute('src')) {
      // Seeking a poster is an explicit request for a still, not autoplay consent.
      manual = false;
      load();
      video.load();
    }
    seek();
  }
  function preference() {
    if (blocked() && manual === true) manual = null;
    sync();
  }
  video.muted = true;
  video.addEventListener('loadedmetadata',seek);
  video.addEventListener('seeked',position);
  video.addEventListener('timeupdate',position);
  video.addEventListener('playing',() => {
    update();
    if (animatable() && !glyphs) accent(steps[selected],selected);
  });
  video.addEventListener('pause',update);
  video.addEventListener('error',() => {
    failed = true;
    sync();
    video.removeAttribute('src');
    video.load();
    controls.hidden = true;
    steps.forEach(step => {
      const button = step.querySelector('button');
      button.disabled = true;
      button.setAttribute('aria-hidden','true');
      step.removeAttribute('data-current');
    });
  },{once:true});
  toggle.addEventListener('click',() => { manual = video.paused; sync(); });
  scrub.addEventListener('input',() => select(scrub.valueAsNumber));
  steps.forEach((step,i) => {
    const b = step.querySelector('button');
    b.disabled = false;
    b.removeAttribute('aria-hidden');
    b.addEventListener('click',() => select(starts[i]+.04));
  });
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',preference);
  policy?.addEventListener('change',preference);
  network?.addEventListener('change',preference);
  window.addEventListener('resize',clearInk,{passive:true});
  controls.hidden = false;
  update();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(cover);
  } else {
    visible = true;
    sync();
  }
})();
