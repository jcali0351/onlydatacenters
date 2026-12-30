// This synchronous preference read keeps first paint consistent across services.
(() => {
  'use strict';
  const root = document.documentElement;
  const keys = {theme:'odcTheme', lens:'odcLens', audio:'odcAudio', motion:'odcMotion'};
  const defaults = {theme:'dark', lens:'public', audio:'off', motion:'on'};
  const alternatives = {theme:'light', lens:'engineer', audio:'on', motion:'off'};
  const read = k => {
    try { return localStorage.getItem(keys[k]) === alternatives[k] ? alternatives[k] : defaults[k]; }
    catch { return defaults[k]; }
  };
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = new EventTarget();
  const state = Object.fromEntries(Object.keys(keys).map(key => [key,read(key)]));
  const sync = () => {
    const before = motion.matches;
    motion.matches = system.matches || state.motion === 'off';
    Object.assign(root.dataset, state, {motion:motion.matches ? 'off' : 'on'});
    if (before !== motion.matches) {
      motion.dispatchEvent(Object.assign(new Event('change'), {matches:motion.matches}));
      document.dispatchEvent(new Event('odc:motion'));
    }
    document.dispatchEvent(new Event('odc:preferences'));
  };
  const set = (key,value) => {
    if (!Object.hasOwn(keys,key) || ![alternatives[key],defaults[key]].includes(value)) return;
    state[key] = value;
    try { localStorage.setItem(keys[key],value); } catch {}
    sync();
  };
  function refresh() {
    Object.keys(keys).forEach(key => state[key] = read(key));
    sync();
  }
  window.odcMotion = motion;
  window.odcPreferences = Object.freeze({set, system, get:key=>state[key]});
  system.addEventListener('change',sync);
  window.addEventListener('storage', e => {if (!e.key || Object.values(keys).includes(e.key)) refresh();});
  window.addEventListener('pageshow', e => {if (e.persisted) refresh();});
  sync();

  // Stamp only an arrival or reload. This runs before the parser reaches the brand,
  // including pages where the script policy forbids inline code.
  const visit = performance.getEntriesByType('navigation')[0]?.type;
  const internal = document.referrer && new URL(document.referrer).origin === location.origin;
  if (!motion.matches && (visit === 'reload' || (!internal && visit !== 'back_forward'))) {
    const draw = new MutationObserver(() => {
      const brand = document.querySelector('[data-logo-draw]');
      if (!brand) return;
      draw.disconnect();
      if (!motion.matches) brand.dataset.logoAnim = 'play';
    });
    draw.observe(root,{childList:true, subtree:true});
    document.addEventListener('DOMContentLoaded', () => draw.disconnect(), {once:true});
  }

  let assets;
  window.odcAssets = () => assets ||= fetch('/static/odc-assets.json')
    .then(r => r.ok ? r.json() : {}).catch(() => ({}));

  function direction(event,activation) {
    if (!event.viewTransition) return;
    const transition = event.viewTransition;
    // Browsers can decline a transition during fast successive navigations or a download.
    // A skipped transition still leaves a fully rendered destination.
    transition.ready.catch(error => {
      if (!['AbortError','InvalidStateError','TimeoutError'].includes(error.name)) console.warn(error);
    });
    if (motion.matches) {transition.skipTransition(); return;}
    const previous = activation?.from?.index;
    const next = activation?.entry?.index;
    root.dataset.travel = next >= 0 && previous > next ? 'back' : 'forward';
    const clear = () => delete root.dataset.travel;
    transition.finished.then(clear,clear);
  }
  if ('onpagereveal' in window && window.navigation?.activation) {
    window.addEventListener('pagereveal', e => direction(e, window.navigation.activation));
    window.addEventListener('pageswap', e => direction(e, e.activation));
  }
})();
