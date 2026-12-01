(() => {
  'use strict';
  const figure = document.querySelector('[data-pf]');
  if (!figure) return;
  const states = [
  {
    "value": "$3,300",
    "state": "Original release served",
    "detail": "The chatbot, dashboard and workflow all read the same approved net revenue. Each consumer is checked separately.",
    "gate": "Active release"
  },
  {
    "value": "Withheld",
    "state": "Source changed",
    "detail": "The order source fingerprint no longer matches the active release. Delivery fails closed with stale_source.",
    "gate": "Stale source · blocked"
  },
  {
    "value": "Withheld",
    "state": "Four affected records revised",
    "detail": "Data, Metric, Ontology and Interpretation get new versions. Preparing a replacement does not make it servable.",
    "gate": "New draft · blocked"
  },
  {
    "value": "Withheld",
    "state": "Reviewed, not published",
    "detail": "The reviewer approves each exact version. Delivery still returns stale_source because the active release has not changed.",
    "gate": "Approved · still blocked"
  },
  {
    "value": "$3,400",
    "state": "Release owner publishes",
    "detail": "The owner activates release r3. Checked delivery can now serve corrected context; native query access remains a separate decision.",
    "gate": "Release r3 active"
  },
  {
    "value": "$3,400",
    "state": "Three consumers agree",
    "detail": "The pilot’s final replay shows all three consumers on the corrected value. The demo also checks the resulting state after restart.",
    "gate": "Release r3 verified"
  }
];
  const query = selector => figure.querySelector(selector);
  const steps = [...figure.querySelectorAll('[data-pf-step]')];
  const back = query('[data-pf-prev]');
  const play = query('[data-pf-play]');
  const next = query('[data-pf-next]');
  const fields = Object.fromEntries(['value', 'state', 'detail', 'gate'].map(key => [key, query('[data-pf-' + key + ']')]));
  let current = 0;
  let timer = null;
  const holdMs = 3300;
  function render(index) {
    current = index;
    figure.dataset.step = String(index);
    for (const [key, field] of Object.entries(fields)) field.textContent = states[index][key];
    steps.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    back.disabled = index === 0;
    next.disabled = index === states.length - 1;
  }
  function stop() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    play.textContent = current === states.length - 1 ? 'Replay walkthrough' : 'Play walkthrough';
  }
  function seek(index) {
    render(index);
    stop();
  }
  function tick() {
    render(current + 1);
    if (current === states.length - 1) stop();
    else timer = window.setTimeout(tick, holdMs);
  }
  steps.forEach((button, i) => button.addEventListener('click', () => seek(i)));
  back.addEventListener('click', () => seek(current - 1));
  next.addEventListener('click', () => seek(current + 1));
  play.addEventListener('click', () => {
    if (timer !== null) return stop();
    if (current === states.length - 1) render(0);
    play.textContent = 'Pause walkthrough';
    timer = window.setTimeout(tick, holdMs);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer !== null) stop(); });
  render(0);
  figure.closest('.pf-feature').querySelector('.pf-transcript').open = false;
  query('[data-pf-controls]').hidden = false;
})();
