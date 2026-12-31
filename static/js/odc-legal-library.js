// The page starts with the full register. Filters and selected IDs live in memory only.
(() => {
  'use strict';
  const hub = document.querySelector('main.ll');
  if (!hub) return;
  // Keep the native launcher in the reserved slot on this page.
  const slot = hub.querySelector('.ll-slot');
  function positionLauncher() {
    const dot = document.querySelector('html > odc-dot:not([data-dock])');
    if (!dot || !dot.shadowRoot?.querySelector('#launch')) return false;
    if (dot.shadowRoot.querySelector('dialog[open]') || dot.matches(':focus-within')) return true;
    dot.dataset.dock = 'legal-library';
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

  const $ = id => hub.querySelector('#ll-' + id);
  const query = $('query');
  const dialog = $('dialog');
  const compare = $('compare');
  const chosen = new Set();
  const entries = [...hub.querySelectorAll('.ll-record')];
  const groups = [...hub.querySelectorAll('.ll-group')];
  const fields = ['region', 'place', 'kind', 'review', 'topic'];
  const normalize = text => text.toLowerCase().replace(/\s+/g, ' ').trim();
  const index = entries.map(row => normalize([...row.querySelectorAll('header span,h3,.ll-state,.ll-summary,dd,li,.ll-meta')]
    .map(n => n.textContent).concat(row.dataset.region, row.closest('section').querySelector('h2').textContent).join(' ')));
  const pick = row => row.querySelector('.ll-pick');

  function filter() {
    const words = normalize(query.value).split(' ');
    let visible = 0;
    entries.forEach((row, i) => {
      row.hidden = fields.some(k => $(k).value && row.dataset[k] !== $(k).value)
        || !words.every(word => index[i].includes(word));
      if (!row.hidden) visible++;
    });
    groups.forEach(group => { group.hidden = !group.querySelector('article:not([hidden])'); });
    $('count').textContent = visible ? visible + ' of ' + entries.length + ' records'
      : 'No matching records. Clear filters or try a different search.';
  }
  function reset() {
    query.value = '';
    fields.forEach(k => { $(k).value = ''; });
    filter();
  }
  function reveal(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target || !hub.contains(target)) return;
    if (target.matches('.ll-group') || target.closest('[hidden]')) reset();
  }
  query.addEventListener('input', filter);
  fields.forEach(k => $(k).addEventListener('change', filter));
  $('reset').addEventListener('click', () => {
    reset();
    query.focus();
  });
  hub.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => reveal(link.hash));
  });
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target && hub.contains(target) && target.closest('[hidden]')) {
      reset();
      target.scrollIntoView();
    }
  });
  $('controls').hidden = false;
  reset();
  if (!dialog.showModal) return;

  function refresh() {
    compare.toggleAttribute('data-chosen', chosen.size > 0);
    compare.textContent = 'Compare (' + chosen.size + ')';
    for (const row of entries) {
      const on = chosen.has(row);
      const button = pick(row);
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Selected ✓' : 'Compare';
    }
  }
  function open() {
    const pair = dialog.querySelector('.ll-pair');
    pair.replaceChildren();
    for (const row of chosen) {
      const block = document.createElement('section');
      block.dataset.review = row.dataset.review;
      block.dataset.kind = row.dataset.kind;
      for (const node of row.querySelectorAll('header,h3,.ll-state,.ll-summary,dl,.ll-meta,.ll-links')) {
        const copy = node.cloneNode(true);
        copy.removeAttribute('id');
        block.append(copy);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove ' + row.querySelector('h3').textContent);
      remove.addEventListener('click', () => {
        chosen.delete(row);
        refresh();
        open();
        $('close').focus();
      });
      block.append(remove);
      pair.append(block);
    }
    $('message').textContent = [
      'Choose Compare on two records to review their scope and dates together.',
      'Select one more record to compare. You can change filters between selections.',
      'Two records selected. Remove one to choose a different source.'
    ][chosen.size];
    $('clear').hidden = !chosen.size;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const row of entries) {
    const button = pick(row);
    button.hidden = false;
    button.addEventListener('click', () => {
      if (chosen.has(row)) chosen.delete(row);
      else if (chosen.size === 2) return open();
      else chosen.add(row);
      refresh();
      if (chosen.size === 2) open();
    });
  }
  compare.addEventListener('click', open);
  $('clear').addEventListener('click', () => {
    chosen.clear();
    refresh();
    dialog.close();
  });
  $('close').addEventListener('click', () => dialog.close());
  compare.hidden = false;
  refresh();
})();
