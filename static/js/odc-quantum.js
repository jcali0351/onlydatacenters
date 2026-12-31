// All entries ship in the HTML. Filter state stays in this tab.
(() => {
  'use strict';
  const hub = document.querySelector('main.qh');
  if (!hub) return;
  // Keep the native launcher in the reserved slot on this page.
  const slot = hub.querySelector('.qh-slot');
  function positionLauncher() {
    const dot = document.querySelector('html > odc-dot:not([data-dock])');
    if (!dot || !dot.shadowRoot?.querySelector('#launch')) return false;
    if (dot.shadowRoot.querySelector('dialog[open]') || dot.matches(':focus-within')) return true;
    dot.dataset.dock = 'quantum';
    slot.append(dot);
    return true;
  }
  if (!positionLauncher()) {
    const observer = new MutationObserver(() => {
      if (positionLauncher()) observer.disconnect();
    });
    observer.observe(document.documentElement, {childList: true});
    window.setTimeout(() => observer.disconnect(), 8000);
  }

  const $ = id => hub.querySelector('#qh-' + id);
  const query = $('query');
  const filters = hub.querySelector('.qh-filters');
  const selectors = [...filters.querySelectorAll('[data-filter]')];
  const order = $('sort');
  const grid = hub.querySelector('.qh-grid');
  const items = [...grid.children];
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const terms = items.map(row => normalize(row.textContent));
  const byName = (a,b) => a.dataset.name.localeCompare(b.dataset.name, 'en');
  function arrange() {
    const key = order.value;
    const group = (a,b) => a.dataset[key].localeCompare(b.dataset[key], 'en') || byName(a,b);
    const sorted = items.slice();
    if (key) sorted.sort(key === 'up' ? byName : key === 'down' ? (a,b) => byName(b,a) : group);
    grid.replaceChildren(...sorted);
  }
  function match() {
    const words = normalize(query.value).trim().split(/\s+/);
    let count = 0;
    items.forEach((row,i) => {
      row.hidden = !words.every(w => terms[i].includes(w)) ||
        selectors.some(s => s.value && row.dataset[s.dataset.filter] !== s.value);
      if (!row.hidden) count++;
    });
    $('count').textContent = count ? count + ' of ' + items.length + ' organizations' :
      'No matches. Try a broader search or reset filters.';
  }
  function reset() {
    query.value = order.value = '';
    selectors.forEach(s => {s.value = '';});
    arrange();
    match();
  }
  query.addEventListener('input', match);
  selectors.forEach(s => s.addEventListener('change', match));
  order.addEventListener('change', arrange);
  $('reset').addEventListener('click', () => {reset();query.focus();});
  // Let direct links reach an entry even after visitors narrow the list.
  function reveal(hash) {
    const entry = items.find(el => '#' + el.id === hash);
    if (entry?.hidden) {
      reset();
      entry.scrollIntoView({block:'start'});
    }
  }
  hub.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(link.hash);
  });
  window.addEventListener('hashchange', () => reveal(location.hash));
  window.addEventListener('pageshow', () => {arrange();match();reveal(location.hash);});
  filters.hidden = false;
})();
