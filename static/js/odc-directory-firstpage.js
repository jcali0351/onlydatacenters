// The native directory owns search, sorting, filters and Show more.
(() => {
  'use strict';
  const list = document.querySelector('#main .dh-grid + .df-first');
  const host = list?.previousElementSibling.querySelector('.dc-dir');
  if (!host) return;
  function adopt() {
    const table = host.querySelector('.dc-table tbody');
    if (!table?.rows.length && !host.querySelector('.dc-empty')) return;
    observer.disconnect();
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const byURL = new Map();
    for (const a of list.querySelectorAll('li > a')) {
      byURL.set(a.href, a);
      // The native code falls back to ID links when only the page map fails.
      const id = a.parentNode.dataset.record;
      byURL.set(new URL('site.html?id=' + encodeURIComponent(id), document.baseURI).href, a);
    }
    for (const link of table?.querySelectorAll('td:first-child a') || []) {
      const a = byURL.get(link.href);
      if (a && a.textContent === link.textContent) link.replaceWith(a);
    }
    list.remove();
    if (focused) {
      const target = focused.isConnected ? focused : host.querySelector('input[name=q]');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'center',behavior:'instant'});
    }
  }
  // A failed catalog fetch leaves the directly usable list in place.
  const observer = new MutationObserver(adopt);
  observer.observe(host, {childList:true,subtree:true});
  adopt();
})();
