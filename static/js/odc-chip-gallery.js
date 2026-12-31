/* Progressive controls for the single server-rendered chip table. */
(() => {
  const root = document.querySelector('#chip-gallery');
  if (!root) return;
  const el = id => root.querySelector(id);
  const table = el('table'), body = table.tBodies[0], query = el('#cg-find'), maker = el('#cg-filter');
  const sort = el('#cg-sort'), order = el('#cg-order'), toggle = el('#cg-switch'), frame = el('.cg-scroll');
  const dialog = el('#cg-dialog'), layers = el('#cg-layers'), spec = el('.cg-spec');
  const items = [...body.rows].map(row => {
    const name = row.querySelector('strong').textContent;
    const vendor = row.querySelector('.cg-maker').textContent;
    const words = [name, vendor, row.querySelector('.cg-art span').textContent].join(' ').toLowerCase();
    const fields = {name, maker: vendor};
    for (const {dataset:{field, value}} of row.querySelectorAll('td[data-field]')) {
      fields[field] = value === '' ? null : field === 'date' ? value : Number(value);
    }
    return {row, words, fields};
  });
  let descending = true;
  const count = el('#cg-count');
  function filter() {
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    let n = 0;
    for (const {row, words, fields} of items) {
      row.hidden = !!(maker.value && fields.maker !== maker.value) || terms.some(t => !words.includes(t));
      if (!row.hidden) n++;
    }
    count.textContent = n ? n + ' of ' + items.length + ' chips' : 'No matches. Try another chip or reset the filters.';
  }
  const collator = new Intl.Collator('en', {numeric: true, sensitivity:'base'});
  function arrange(reorder = true) {
    const k = sort.value;
    if (reorder) {
      const sorted = items.slice().sort((a,b) => {
        const l = a.fields[k], r = b.fields[k];
        if (l == null || r == null) return Number(l == null)-Number(r == null);
        return (descending ? -1 : 1) * (typeof l === 'number' ? l-r : collator.compare(l,r));
      });
      const fragment = document.createDocumentFragment();
      for (const {row} of sorted) fragment.append(row);
      body.append(fragment);
    }
    for (const b of table.tHead.querySelectorAll('button')) {
      if (b.dataset.sort === k) b.parentElement.setAttribute('aria-sort', descending ? 'descending':'ascending');
      else b.parentElement.removeAttribute('aria-sort');
    }
    order.setAttribute('aria-label', descending ? 'Sort ascending' : 'Sort descending');
    order.textContent = descending ? '↓' : '↑';
  }
  query.addEventListener('input',filter);
  maker.addEventListener('change',filter);
  order.addEventListener('click', () => { descending = !descending; arrange(); });
  const defaultDescending = k => !['name','maker'].includes(k);
  sort.addEventListener('change', () => { descending = defaultDescending(sort.value); arrange(); });
  table.tHead.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.sort;
    if (!k) return;
    descending = k === sort.value ? !descending : defaultDescending(k);
    sort.value = k;
    arrange();
  });
  el('#cg-reset').addEventListener('click', () => {
    query.value = maker.value = '';
    sort.value = 'date'; descending = true;
    filter(); arrange(); frame.scrollLeft = 0; query.focus({preventScroll:true});
  });
  toggle.addEventListener('click', () => {
    const compare = root.classList.toggle('cg-compare');
    toggle.setAttribute('aria-pressed', String(compare));
    if (compare) frame.setAttribute('tabindex','0');
    else { frame.removeAttribute('tabindex'); frame.scrollLeft = 0; }
  });
  const tip = el('.cg-tip'), hint = tip.textContent;
  el('.cg-plot').addEventListener('pointerover', e => {
    tip.textContent = e.target.closest('circle')?.querySelector('title')?.textContent || hint;
  });
  el('.cg-plot').addEventListener('pointerleave', () => {tip.textContent = hint;});
  function explode(value) {
    layers.textContent = value ? 'Assemble layers' : 'Separate layers';
    dialog.classList.toggle('cg-open',value);
  }
  if (typeof dialog.showModal === 'function') {
    for (const link of body.querySelectorAll('.cg-art')) link.setAttribute('aria-haspopup','dialog');
    body.addEventListener('click', e => {
      const link = e.target.closest('.cg-art');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      const row = link.closest('tr');
      const name = row.querySelector('strong').textContent;
      el('#cg-name').textContent = name;
      spec.querySelector('p').textContent = row.querySelector('.cg-maker').textContent;
      const list = spec.querySelector('dl');
      list.replaceChildren();
      for (const cell of row.querySelectorAll('[data-field]')) {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = cell.querySelector('span').textContent;
        dd.textContent = cell.querySelector('b').textContent;
        list.append(dt,dd);
      }
      const parts = ['substrate','carrier','silicon'];
      el('.cg-stage svg').setAttribute('aria-label', name+' · conceptual assembly');
      el('.cg-stage').querySelectorAll('use').forEach((part,i) =>
        part.setAttribute('href',link.href+'#'+parts[i]));
      explode(true);
      dialog.showModal(); dialog.scrollTop = 0;
      dialog.addEventListener('close', () => link.focus({preventScroll:true}), {once:true});
    });
    layers.addEventListener('click', () => explode(!dialog.classList.contains('cg-open')));
  }
  root.classList.add('cg-active');
  el('.cg-tools').hidden = el('.cg-match').hidden = false;
  arrange(false); filter();
})();
