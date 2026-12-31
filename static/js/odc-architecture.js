(initialize => {
  'use strict';
  // The page-local script runs before the drawings are parsed. Paint the correct
  // layout immediately. A missing or blocked script leaves all legends in flow.
  const root = document.currentScript.closest('.ar-studio');
  if (!root) return;
  root.dataset.starting = '';
  document.addEventListener('DOMContentLoaded', () => {
    try {
      initialize(root);
    } finally {
      delete root.dataset.starting;
    }
  }, {once: true});
})(function (root) {
  'use strict';
  const studies = [...root.querySelectorAll('.ar-study')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => !reduce.matches && document.documentElement.dataset.motion !== 'off';

  function play(study) {
    if (!enabled() || study.hidden) return;
    study.classList.remove('ar-play');
    void study.offsetWidth;
    study.classList.add('ar-play');
  }

  function updateMotion() {
    for (const study of studies) {
      const replay = study.querySelector('.ar-replay');
      if (!enabled()) {
        study.classList.remove('ar-play');
        if (document.activeElement === replay) study.querySelector('[aria-pressed=true]').focus();
      }
      replay.hidden = !enabled();
    }
  }

  function controls(group, select) {
    const buttons = [...group.querySelectorAll('button')];
    function choose(button) {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      select(button);
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => choose(button));
      button.addEventListener('keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const keys = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1};
        if (!Object.hasOwn(keys, e.key)) return;
        e.preventDefault();
        const target = buttons[(keys[e.key] + buttons.length) % buttons.length];
        target.focus();
        choose(target);
      });
    });
    group.hidden = false;
  }

  // Unenhanced HTML presents all three keys and every destination.
  for (const study of studies) {
    const panels = [...study.querySelectorAll('[data-panel]')];
    function layer(name) {
      study.dataset.layer = name;
      panels.forEach(panel => panel.hidden = panel.dataset.panel !== name);
    }
    layer('program');
    controls(study.querySelector('.ar-switch'), button => {
      layer(button.dataset.show);
      play(study);
    });
    study.querySelector('.ar-replay').addEventListener('click', () => play(study));
    study.querySelector('.ar-model').addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') play(study);
    });
  }
  controls(root.querySelector('.ar-filter'), button => {
    const type = button.dataset.filter;
    for (const study of studies) {
      study.hidden = type !== 'all' && study.dataset.type !== type;
      if (!study.hidden && type !== 'all') play(study);
    }
    root.querySelector('.ar-tally').textContent = type === 'all' ? studies.length + ' studies' : '1 study';
  });

  updateMotion();
  reduce.addEventListener('change', updateMotion);
  new MutationObserver(updateMotion).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-motion']
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        play(entry.target.closest('.ar-study'));
        observer.unobserve(entry.target);
      }
    }, {threshold: .28});
    studies.forEach(study => observer.observe(study.querySelector('figure')));
  }
});
