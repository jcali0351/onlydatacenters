// Private Student Hub. Filter existing HTML, with no network or saved selections.
(() => {
  'use strict';
  const hub = document.querySelector('main.student-hub');
  if (!hub) return;
  // Reuse the native in-flow launcher on this long directory, without duplicating it.
  const slot = hub.querySelector('.hub-assistant');
  function positionLauncher() {
    const dot = document.querySelector('html > odc-dot:not([data-dock])');
    if (!dot || !dot.shadowRoot?.querySelector('#launch')) return false;
    if (dot.shadowRoot.querySelector('dialog[open]') || dot.matches(':focus-within')) return true;
    dot.dataset.dock = 'students';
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

  const byId = id => hub.querySelector('#' + id);
  const all = selector => [...hub.querySelectorAll(selector)];
  const programs = all('.program-card');
  const funding = all('.funding-card');
  const presets = all('[data-preset]');
  const query = byId('program-search');
  const selected = new Set();
  const dialog = byId('compare-dialog');
  const filters = {
    country: byId('country-filter'), region: byId('region-filter'),
    type: byId('credential-filter'), provider: byId('provider-filter'),
    mode: byId('mode-filter'), subject: byId('subject-filter')
  };
  const aid = {
    category: byId('fund-category'), country: byId('fund-country'), status: byId('fund-status')
  };
  const element = (type, text) => {
    const node = document.createElement(type);
    if (text) node.textContent = text;
    return node;
  };
  let category = '';
  let opener;
  const matches = (fields, data) => Object.entries(fields).every(([key, field]) =>
    !field.value || data[key].split('|').includes(field.value));

  function filterPrograms() {
    const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const card of programs) {
      const data = card.dataset;
      const group = !category || category === data.group || category === data.relevance ||
        (category === 'Adjacent' && data.relevance !== 'Direct data center');
      card.hidden = !(group && words.every(w => data.search.includes(w)) && matches(filters, data));
      if (!card.hidden) count++;
    }
    byId('program-count').textContent = count + ' of ' + programs.length + ' listings shown';
    byId('program-empty').hidden = count > 0;
    for (const button of presets)
      button.setAttribute('aria-pressed', String(button.dataset.preset === category));
  }

  function reset(subject = '') {
    category = query.value = '';
    Object.values(filters).forEach(field => { field.value = ''; });
    filters.subject.value = subject;
    filterPrograms();
  }
  byId('directory-filters').disabled = false;
  byId('clear-programs').addEventListener('click', () => reset());
  query.addEventListener('input', filterPrograms);
  Object.values(filters).forEach(field => field.addEventListener('change', filterPrograms));
  presets.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.preset;
    filterPrograms();
  }));
  for (const button of all('.path-filter')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      reset(button.dataset.subject);
      const heading = byId('dir-title');
      heading.focus({preventScroll: true});
      heading.scrollIntoView({block: 'start', behavior: 'instant'});
    });
  }

  function filterFunding() {
    let count = 0;
    for (const card of funding) {
      card.hidden = !matches(aid, card.dataset);
      if (!card.hidden) count++;
    }
    byId('funding-count').textContent = count + ' of ' + funding.length + ' funding resources shown';
    byId('funding-empty').hidden = count > 0;
  }
  byId('funding-filters').disabled = false;
  Object.values(aid).forEach(field => field.addEventListener('change', filterFunding));
  const clear = element('button', 'Clear funding filters');
  clear.type = 'button';
  clear.className = 'subtle';
  clear.addEventListener('click', () => {
    Object.values(aid).forEach(field => { field.value = ''; });
    filterFunding();
  });
  byId('funding-filters').append(clear);
  filterPrograms();
  filterFunding();

  if (!dialog.showModal) return;
  function refresh() {
    const count = selected.size;
    byId('compare-bar').hidden = !count;
    byId('compare-count').textContent = count + ' of 3 selected, including filtered listings';
    byId('compare-open').disabled = count < 2;
    for (const card of programs) {
      const button = card.querySelector('.compare-toggle');
      const included = selected.has(card);
      button.setAttribute('aria-pressed', String(included));
      button.textContent = included ? '✓ Selected' : '＋ Compare';
      button.disabled = !included && count >= 3;
      card.querySelector('.view-comparison').hidden = !included || count < 2;
    }
  }

  function compare(event) {
    if (selected.size < 2) return;
    opener = event.currentTarget;
    const wrap = element('div');
    wrap.className = 'compare-table-wrap';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Program comparison. Scroll sideways for more columns.');
    const table = element('table');
    table.className = 'compare-table';
    const fields = [
      ['Program', 'title'], ['Provider', 'school'], ['Country', 'country'], ['State or region', 'region'],
      ['Credential', 'credential'], ['Provider type', 'provider'], ['Study mode', 'mode'],
      ['Subject tags', 'subject'], ['Duration', 'duration'], ['Cost context', 'cost'],
      ['Enrollment / intake', 'intake'], ['Provider page', 'link']
    ];
    const columns = [table.createTHead(), table.createTBody()];
    for (const [name, key] of fields) {
      const header = key === 'title';
      const row = columns[header ? 0 : 1].insertRow();
      const label = element('th', name);
      label.scope = header ? 'col' : 'row';
      row.append(label);
      for (const card of selected) {
        const cell = element(header ? 'th' : 'td');
        if (header) cell.scope = 'col';
        if (key === 'link') cell.append(card.querySelector('.source-link').cloneNode(true));
        else cell.textContent = card.dataset[key].replaceAll('|', ', ');
        row.append(cell);
      }
    }
    wrap.append(table);
    byId('compare-content').replaceChildren(wrap);
    dialog.showModal();
    byId('compare-close').focus();
  }

  for (const card of programs) {
    const button = card.querySelector('.compare-toggle');
    const view = element('button', 'Compare selected');
    view.type = 'button';
    view.className = 'primary view-comparison';
    view.setAttribute('aria-haspopup', 'dialog');
    view.addEventListener('click', compare);
    button.after(view);
    button.hidden = false;
    button.addEventListener('click', () => {
      if (selected.has(card)) selected.delete(card);
      else if (selected.size < 3) selected.add(card);
      refresh();
    });
  }
  byId('compare-clear').addEventListener('click', () => {
    selected.clear();
    refresh();
    query.focus();
  });
  byId('compare-open').addEventListener('click', compare);
  byId('compare-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());
  refresh();
})();
