// Progressive enhancement for the Funding desk. Nothing here submits or saves data.
(() => {
  'use strict';
  const hub = document.querySelector('main.gd');
  if (!hub) return;
  // Keep the native launcher in the reserved slot on these two pages.
  const slot = hub.querySelector('.gd-slot');
  function positionLauncher() {
    const dot = document.querySelector('html > odc-dot:not([data-dock])');
    if (!dot || !dot.shadowRoot?.querySelector('#launch')) return false;
    if (dot.shadowRoot.querySelector('dialog[open]') || dot.matches(':focus-within')) return true;
    dot.dataset.dock = 'grants';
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

  const get = name => hub.querySelector('#gd-' + name);
  const search = get('search');
  if (search) {
    const entries = [...hub.querySelectorAll('.gd-notice')];
    const {status, kind, geo} = {status: get('status'), kind: get('kind'), geo: get('geo')};
    function filter() {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      let total = 0;
      for (const entry of entries) {
        const d = entry.dataset;
        const active = status.value === 'Open at review'
          ? ['Open', 'Rolling'].includes(d.status)
          : !status.value || d.status === status.value;
        const text = entry.textContent.toLowerCase();
        entry.hidden = !(active && (!kind.value || kind.value === d.kind)
          && (!geo.value || geo.value === d.geo) && words.every(word => text.includes(word)));
        if (!entry.hidden) total++;
      }
      get('count').textContent = total ? total + ' of ' + entries.length + ' opportunities'
        : 'No results. Reset the filters or try a broader keyword.';
    }
    search.addEventListener('input', filter);
    for (const field of [status, kind, geo]) field.addEventListener('change', filter);
    get('reset').addEventListener('click', () => {
      search.value = status.value = kind.value = geo.value = '';
      filter();
      search.focus();
    });
    hub.querySelector('.gd-filters').disabled = false;
    filter();
  }

  const size = get('size');
  if (size) {
    const dollars = n => '$' + n.toLocaleString('en-US');
    function calculate() {
      const supplies = 40 * Number(size.value);
      get('kits').textContent = dollars(supplies);
      get('total').value = dollars(4 * 500 + supplies);
    }
    function clearExercise() {
      size.value = '20';
      for (const box of hub.querySelectorAll('.gd-rubric input')) box.checked = false;
      calculate();
    }
    get('clear').addEventListener('click', () => {
      clearExercise();
      size.focus();
    });
    get('print').addEventListener('click', () => window.print());
    size.addEventListener('change', calculate);
    size.disabled = false;
    get('worksheet-tools').hidden = false;
    clearExercise();
  }
})();
