import { LEVELS, normalizeDrives } from './sim.js';
import { createRig, createMetrics, fmtTB } from './rig.js';
import { initStory } from './story.js';

function verdict(s) {
  const spec = LEVELS[s.level];
  const pct = Math.round(s.efficiency * 100);
  if (s.status === 'failed') {
    return `<strong>${spec.name} has failed.</strong> More drives are gone than this layout can rebuild from. Reset, or try fewer failures.`;
  }
  if (s.status === 'degraded') {
    return `<strong>Degraded but readable.</strong> ${fmtTB(s.usable)} of your ${fmtTB(s.raw)} is still there \u2014 rebuild before another drive dies.`;
  }
  const share = s.efficiency === 1
    ? 'all of it is usable'
    : `${pct}% of the raw space is usable`;
  return `<strong>${spec.name}:</strong> ${fmtTB(s.usable)} usable out of ${fmtTB(s.raw)} \u2014 ${share}. Survives ${s.toleranceText}.`;
}

function initSandbox() {
  const host = document.querySelector('[data-rig="sandbox"]');
  if (!host) return;

  const metricsHost = document.querySelector('[data-metrics="sandbox"]');
  const verdictEl = document.querySelector('[data-verdict]');
  const chips = [...document.querySelectorAll('.chip[data-level]')];
  const range = document.querySelector('[data-drives]');
  const drivesOut = document.querySelector('[data-drives-out]');
  const sizeSel = document.querySelector('[data-size]');
  const resetBtn = document.querySelector('[data-sandbox-reset]');

  const state = { level: '5', drives: 4, size: 4 };
  const metrics = metricsHost ? createMetrics(metricsHost) : null;
  let rig = null;

  function syncControls() {
    const spec = LEVELS[state.level];
    chips.forEach(c => {
      const on = c.dataset.level === state.level;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    range.min = String(spec.min);
    range.max = '8';
    range.step = String(spec.step);
    range.value = String(state.drives);
    drivesOut.textContent = String(state.drives);
    sizeSel.value = String(state.size);
  }

  function mount() {
    rig = createRig(host, {
      level: state.level,
      drives: state.drives,
      size: state.size,
      photos: 8,
      interactive: true,
    });
    rig.onChange(s => {
      if (metrics) metrics.update(s);
      if (verdictEl) verdictEl.innerHTML = verdict(s);
    });
  }

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      state.level = chip.dataset.level;
      state.drives = normalizeDrives(state.level, state.drives);
      syncControls();
      mount();
    });
  });

  range.addEventListener('input', () => {
    const next = normalizeDrives(state.level, Number(range.value));
    drivesOut.textContent = String(next);
    if (next === state.drives) { range.value = String(next); return; }
    state.drives = next;
    range.value = String(next);
    mount();
  });

  sizeSel.addEventListener('change', () => {
    state.size = Number(sizeSel.value);
    mount();
  });

  resetBtn.addEventListener('click', () => {
    if (rig) rig.reset();
  });

  syncControls();
  mount();
}

function initYear() {
  const y = document.querySelector('[data-year]');
  if (y) y.textContent = String(new Date().getFullYear());
}

initStory();
initSandbox();
initYear();
