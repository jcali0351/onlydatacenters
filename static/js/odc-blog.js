(() => {
  'use strict';
  const root = document.querySelector('main.journal');
  if (!root) return;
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
  const slider = root.querySelector('#j-load');
  if (!slider) return;
  function update() {
    const percent = slider.valueAsNumber;
    const mw = 180 * percent / 100;
    const fmt = value => value.toLocaleString('en-US', {maximumFractionDigits: 1});
    const energy = document.createElement('b');
    energy.textContent = fmt(mw * 24) + ' MWh';
    slider.setAttribute('aria-valuetext', percent + ' percent');
    root.querySelector('#j-percent').textContent = percent + '%';
    root.querySelector('output').replaceChildren(fmt(mw) + ' MW × 24 hours = ', energy);
  }
  slider.addEventListener('input', update);
  update();
  root.querySelector('.j-dial').hidden = false;
})();
