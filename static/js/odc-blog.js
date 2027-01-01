(() => {
  'use strict';
  const root = document.querySelector('main.journal');
  if (!root) return;
  const fmt = (value, digits=1) => Number(value).toLocaleString('en-US', {maximumFractionDigits: digits});
  function choices(selector, change) {
    const group = root.querySelector(selector);
    if (!group) return;
    const buttons = [...group.querySelectorAll('button')];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        change(button);
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      });
    }
    group.hidden = false;
  }
  choices('.j-slides', button => {
    const image = button.querySelector('img').cloneNode(false);
    image.loading = 'eager';
    image.classList.add('j-change');
    root.querySelector('.j-art').replaceChildren(image);
    root.querySelector('#j-caption').textContent = button.getAttribute('aria-label');
  });
  choices('.j-choices', button => {
    const {count, total, label} = button.dataset;
    const percent = Number(count) / Number(total) * 100;
    const value = document.createElement('b');
    value.textContent = Number(count).toLocaleString('en-US');
    root.querySelector('#j-ratio').replaceChildren(value, ' ' + label);
    root.querySelector('#j-arc').setAttribute('stroke-dasharray', percent + ' 100');
    root.querySelector('.j-meter text').textContent = percent.toFixed(1) + '%';
  });

  const search = root.querySelector('#j-search');
  const cards = [...root.querySelectorAll('.j-card')];
  const count = root.querySelector('#j-count');
  const empty = root.querySelector('#j-empty');
  let category = 'All';
  let series = '';
  function applyFilters() {
    if (!cards.length) return;
    const q = (search && search.value || '').trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const matchCategory = category === 'All' || card.dataset.category === category || (category === 'Analysis' && card.dataset.kind === 'analysis');
      const matchSeries = !series || card.dataset.series === series;
      const matchQuery = !q || (card.dataset.search || '').includes(q);
      const visible = matchCategory && matchSeries && matchQuery;
      card.hidden = !visible;
      if (visible) shown++;
    }
    if (count) count.textContent = shown + (shown === 1 ? ' entry' : ' entries');
    if (empty) empty.hidden = shown !== 0;
  }
  if (search) search.addEventListener('input', applyFilters);
  const filterGroup = root.querySelector('.j-filters[aria-label="Filter by category"]');
  if (filterGroup) {
    filterGroup.addEventListener('click', event => {
      const button = event.target.closest('button[data-filter]');
      if (!button) return;
      category = button.dataset.filter;
      [...filterGroup.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      applyFilters();
    });
  }
  const seriesGroup = root.querySelector('.j-series-filters');
  if (seriesGroup) {
    seriesGroup.addEventListener('click', event => {
      const button = event.target.closest('button[data-series]');
      if (!button) return;
      series = button.dataset.series;
      [...seriesGroup.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      applyFilters();
    });
  }
  applyFilters();

  const model = root.querySelector('.j-model');
  const slider = root.querySelector('#j-load');
  if (slider && model) {
    const capacity = Number(model.dataset.capacity);
    let hours = Number(model.dataset.hoursDay);
    const period = model.querySelector('.j-period');
    function update() {
      const percent = slider.valueAsNumber;
      const mw = capacity * percent / 100;
      const energy = document.createElement('b');
      energy.textContent = fmt(mw * hours) + ' MWh';
      slider.setAttribute('aria-valuetext', percent + ' percent');
      root.querySelector('#j-percent').textContent = percent + '%';
      root.querySelector('.j-dial output').replaceChildren(fmt(mw) + ' MW × ' + fmt(hours, 0) + ' hours = ', energy);
    }
    slider.addEventListener('input', update);
    if (period) {
      period.addEventListener('click', event => {
        const button = event.target.closest('button[data-hours]');
        if (!button) return;
        hours = Number(button.dataset.hours);
        [...period.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        update();
      });
    }
    update();
    root.querySelector('.j-dial').hidden = false;
  }

  const news = root.querySelector('.j-news');
  if (news && news.dataset.newsFeed) {
    fetch(news.dataset.newsFeed).then(r => r.ok ? r.json() : Promise.reject()).then(feed => {
      const items = (feed.items || []).slice(0, Number(news.dataset.signalCount) || 8);
      if (!items.length) return;
      const list = root.querySelector('#j-signal-list');
      const stamp = root.querySelector('#j-signal-stamp');
      list.replaceChildren(...items.map(item => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = item.url;
        a.rel = 'noopener noreferrer';
        const meta = document.createElement('span');
        meta.className = 'j-signal-meta';
        const source = document.createElement('span');
        source.textContent = item.source || '';
        source.insertAdjacentHTML('beforeend', ' <svg class="j-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>');
        const time = document.createElement('time');
        if (item.date) {
          time.dateTime = item.date;
          time.textContent = new Date(item.date + 'T00:00:00Z').toLocaleDateString('en-US', {timeZone:'UTC', month:'short', day:'numeric', year:'numeric'});
        }
        meta.append(source, time);
        const title = document.createElement('strong');
        title.textContent = item.title || '';
        a.append(meta, title);
        if (item.kind) {
          const kind = document.createElement('span');
          kind.className = 'j-kind';
          kind.textContent = item.kind;
          a.append(kind);
        }
        li.append(a);
        return li;
      }));
      if (stamp && feed.updated) stamp.textContent = 'Live news · ' + feed.updated;
    }).catch(() => {});
  }

  const copy = root.querySelector('.j-copy');
  if (copy) {
    copy.addEventListener('click', async () => {
      const box = copy.closest('.j-share');
      const status = root.querySelector('.j-copy-status');
      try {
        await navigator.clipboard.writeText(box.dataset.shareUrl);
        if (status) status.textContent = 'Link copied';
      } catch {
        if (status) status.textContent = box.dataset.shareUrl;
      }
    });
  }
})();
