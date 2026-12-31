/* Progressive enhancement only: all eight roles are readable with JS disabled. */
(() => {
  'use strict';
  const root = document.getElementById('odc-career-explorer');
  if (!root) return;
  const controls = root.querySelector('.role-controls');
  const status = root.querySelector('.role-status');
  const filters = [...root.querySelectorAll('.role-filter')];
  const cards = [...root.querySelectorAll('.role-card[data-role-group]')];
  if (!controls || !status || filters.length !== 4 || cards.length !== 8) return;
  const groups = new Set(cards.map(card => card.dataset.roleGroup));
  if (!filters.every(button => button.dataset.roleFilter === 'all' || groups.has(button.dataset.roleFilter))) return;
  const select = button => {
    const group = button.dataset.roleFilter;
    let visible = 0;
    cards.forEach(card => {
      card.hidden = group !== 'all' && card.dataset.roleGroup !== group;
      if (!card.hidden) visible++;
    });
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    status.textContent = visible + ' of ' + cards.length + ' roles';
  };
  filters.forEach(button => button.addEventListener('click', () => select(button)));
  controls.hidden = false;
})();
