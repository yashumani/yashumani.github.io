(() => {
  'use strict';
  const map = document.querySelector('[data-pf-map]');
  if (!map) return;
  const actions = map.querySelector('.pf-map-actions');
  const buttons = [...actions.querySelectorAll('button')];
  const outcome = map.querySelector('[data-map-outcome]');
  const detail = map.querySelector('[data-map-detail]');
  const choose = button => {
    const variant = button.dataset.trace;
    const proof = map.querySelector('[data-proof="' + variant + '"]');
    map.dataset.trace = variant;
    buttons.forEach(candidate => candidate.setAttribute('aria-pressed', String(candidate === button)));
    outcome.textContent = proof.querySelector('strong').textContent;
    detail.textContent = proof.querySelector('span').textContent;
  };
  buttons.forEach(button => button.addEventListener('click', () => choose(button)));
  choose(buttons[0]);
  map.querySelector('.pf-map-outcome').hidden = false;
  map.querySelector('.pf-map-static').hidden = true;
  actions.hidden = false;
})();
