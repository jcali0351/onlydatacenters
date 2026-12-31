// Native popovers handle touch, light dismissal and script-free use.
(() => {
  'use strict';
  const panel = document.getElementById('odc-community-panel');
  const buttons = [...document.querySelectorAll('button.oc-trigger[popovertarget="odc-community-panel"]')];
  if (!panel?.showPopover || buttons.length !== 2) return;

  const desktop = matchMedia('(min-width:921px)');
  const hover = matchMedia('(any-hover:hover) and (any-pointer:fine)');
  const links = [...panel.querySelectorAll('a[href]')];
  const open = () => panel.matches(':popover-open');
  let source, floating = false, showTimer, hideTimer, moveFocus = false;
  const cancel = () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  function close(restore = false) {
    cancel();
    floating = false;
    moveFocus = false;
    if (open()) panel.hidePopover();
    if (restore) source?.focus({preventScroll: true});
  }
  function leave() {
    cancel();
    if (floating) hideTimer = setTimeout(() => {
      if (floating && !panel.matches(':focus-within')) close();
    }, 300);
  }
  function first() {
    return panel.querySelector('[aria-current="page"]') || links[0];
  }
  for (const button of buttons) {
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || event.buttons || !desktop.matches || !hover.matches) return;
      cancel();
      if (open()) return;
      showTimer = setTimeout(() => {
        if (open() || !button.matches(':hover') || document.querySelector('dialog[open]:not([data-arcade=page]),.odc-switchboard:focus-within')) return;
        source = button;
        floating = true;
        panel.showPopover({source: button});
      }, 100);
    });
    button.addEventListener('pointerleave', leave);
    button.addEventListener('click', event => {
      cancel();
      source = button;
      moveFocus = event.detail === 0;
      if (floating && open()) {
        event.preventDefault();
        if (moveFocus) first().focus();
        moveFocus = false;
      }
      floating = false;
    });
    button.addEventListener('keydown', event => {
      cancel();
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      source = button;
      floating = false;
      if (!open()) panel.showPopover({source: button});
      (event.key === 'ArrowUp' ? links.at(-1) : first()).focus();
    });
  }
  panel.addEventListener('toggle', () => {
    const visible = open();
    buttons.forEach(button => button.setAttribute('aria-expanded', String(visible)));
    if (visible && moveFocus) first().focus();
    if (!visible) floating = false;
    moveFocus = false;
  });
  panel.addEventListener('pointerenter', cancel);
  panel.addEventListener('pointerleave', leave);
  panel.addEventListener('focusin', () => { cancel(); floating = false; });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    const i = links.indexOf(event.target);
    if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
    const actions = {ArrowDown: (i+1)%links.length, ArrowUp: (i+links.length-1)%links.length, Home: 0, End: links.length-1};
    if (Object.hasOwn(actions, event.key)) {
      event.preventDefault();
      links[actions[event.key]].focus();
    }
  });
  panel.querySelector('button').addEventListener('click', event => {
    event.preventDefault();
    close(true);
  });
  document.addEventListener('focusin', event => {
    if (open() && !panel.contains(event.target) && !buttons.includes(event.target)) close();
  });
  document.addEventListener('keydown', () => clearTimeout(showTimer), true);
  document.addEventListener('pointerdown', () => clearTimeout(showTimer), true);
  desktop.addEventListener('change', () => close());
  window.addEventListener('blur', () => { cancel(); if (floating) close(); });
})();
