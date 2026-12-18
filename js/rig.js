/* DOM components: drive-bay rig, photo album strip, metric tiles. */
import { LEVELS, normalizeDrives, summary } from './sim.js';

const CELL_TEXT = { data: 'D', mirror: 'M', parity: 'P', parity2: 'Q' };
const CELL_TIP = {
  data: 'data block', mirror: 'mirror copy', parity: 'parity P', parity2: 'parity Q',
};

export function fmtTB(x) {
  return `${Number.isInteger(x) ? x : x.toFixed(1)} TB`;
}

export function fmtX(x) {
  if (Math.abs(x - Math.round(x)) < 0.001) return `${Math.round(x)}\u00d7`;
  return `${x.toFixed(2).replace(/0$/, '')}\u00d7`;
}

/* ---------- photo album (drawn in SVG, no images to load) ---------- */

function photoSvg(i) {
  const h = (i * 47 + 205) % 360;
  const sunX = 20 + (i % 3) * 24;
  return `<svg viewBox="0 0 96 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id="sky${i}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${h} 58% 58%)"/>
      <stop offset="1" stop-color="hsl(${(h + 28) % 360} 60% 84%)"/>
    </linearGradient></defs>
    <rect width="96" height="64" fill="url(#sky${i})"/>
    <circle cx="${sunX}" cy="17" r="7" fill="hsl(${(h + 55) % 360} 85% 90%)" opacity=".9"/>
    <path d="M0 46 L22 28 L40 44 L58 26 L78 46 L96 36 L96 64 L0 64 Z" fill="hsl(${(h + 150) % 360} 28% 34%)" opacity=".9"/>
    <path d="M0 54 L20 44 L44 54 L70 42 L96 52 L96 64 L0 64 Z" fill="hsl(${(h + 162) % 360} 26% 24%)"/>
  </svg>`;
}

export function createPhotos(host, { count }) {
  host.classList.add('photos');
  host.innerHTML = '';
  const tiles = [];
  for (let i = 0; i < count; i++) {
    const t = document.createElement('figure');
    t.className = 'photo';
    t.innerHTML = `${photoSvg(i)}<figcaption>IMG_${String(i + 1).padStart(2, '0')}</figcaption><span class="photo-flag" aria-hidden="true">lost</span>`;
    host.appendChild(t);
    tiles.push(t);
  }
  return {
    update(alive, deleted = new Set()) {
      tiles.forEach((t, i) => {
        const del = deleted.has(i);
        const lost = !alive[i];
        t.classList.toggle('is-lost', lost || del);
        t.classList.toggle('is-deleted', del);
        const flag = t.querySelector('.photo-flag');
        if (del) flag.textContent = 'deleted';
        else if (lost) flag.textContent = 'lost';
        t.setAttribute('aria-label', `Photo ${i + 1}: ${del ? 'deleted' : lost ? 'lost' : 'safe'}`);
      });
    },
  };
}

/* ---------- metric tiles ---------- */

export function createMetrics(host) {
  host.classList.add('metrics');
  host.innerHTML = '';
  const defs = [
    ['raw', 'Raw capacity'], ['usable', 'Usable'], ['eff', 'Efficiency'],
    ['tol', 'Survives'], ['read', 'Read speed'], ['write', 'Write speed'],
  ];
  const cells = {};
  for (const [key, label] of defs) {
    const d = document.createElement('div');
    d.className = 'metric';
    d.innerHTML = `<dt>${label}</dt><dd data-metric="${key}">\u2013</dd>`;
    host.appendChild(d);
    cells[key] = d.querySelector('dd');
  }
  return {
    update(s) {
      cells.raw.textContent = fmtTB(s.raw);
      cells.usable.textContent = fmtTB(s.usable);
      cells.eff.textContent = `${Math.round(s.efficiency * 100)}%`;
      cells.tol.textContent = s.toleranceText;
      cells.read.textContent = fmtX(s.read);
      cells.write.textContent = fmtX(s.write);
    },
  };
}

/* ---------- the rig ---------- */

export function createRig(host, options = {}) {
  const opts = Object.assign({
    level: '5', drives: 4, photos: 10, size: 4,
    interactive: true, noteOnKill: true,
    hotSpare: false, rebuildMs: 950,
  }, options);

  const state = {
    level: opts.level,
    n: normalizeDrives(opts.level, opts.drives),
    photos: Math.max(2, opts.photos),
    size: opts.size,
    dead: new Set(),
    deleted: new Set(),
    rebuilding: false,
    rebuildTarget: null,
    rebuildFromSpare: false,
  };
  const listeners = [];
  let rebuildTimer = null;

  host.classList.add('rig');
  host.innerHTML = `
    <div class="rig-top">
      <span class="rig-status" data-status="healthy"><span class="dot"></span><span data-status-text>HEALTHY</span></span>
      <span class="rig-spare" data-spare hidden></span>
      <span class="rig-actions" data-actions></span>
    </div>
    <div class="rig-bays" data-bays></div>
    <p class="rig-note" data-note aria-live="polite"></p>`;
  const baysEl = host.querySelector('[data-bays]');
  const statusEl = host.querySelector('[data-status]');
  const statusText = host.querySelector('[data-status-text]');
  const spareEl = host.querySelector('[data-spare]');
  const actionsEl = host.querySelector('[data-actions]');
  const noteEl = host.querySelector('[data-note]');

  function compute() {
    return summary({
      level: state.level, n: state.n, size: state.size,
      photos: state.photos, dead: state.dead,
    });
  }

  function note(text, kind = '') {
    noteEl.textContent = text;
    noteEl.dataset.kind = kind;
  }

  function emit() {
    const s = compute();
    for (const fn of listeners) fn(s, state);
  }

  function cancelRebuild() {
    if (rebuildTimer) {
      window.clearTimeout(rebuildTimer);
      rebuildTimer = null;
    }
    state.rebuilding = false;
    state.rebuildTarget = null;
    state.rebuildFromSpare = false;
  }

  function toggleDrive(d) {
    if (!opts.interactive) return;

    if (state.dead.has(d)) {
      // The drive currently being rebuilt: ignore clicks until it finishes.
      if (state.rebuilding && state.rebuildTarget === d) return;
      const s = compute();
      if (s.status === 'failed') {
        note(`Drive ${d + 1} is dead and the array has no surviving copy left to rebuild from. Reset to try again.`, 'bad');
        const bay = baysEl.children[d];
        if (bay) {
          bay.classList.remove('shake');
          void bay.offsetWidth;
          bay.classList.add('shake');
        }
        return;
      }
      if (state.rebuilding) return;
      rebuildDrive(d);
      return;
    }

    // Pull a healthy drive. This is allowed during a rebuild too: that is
    // exactly the risk window a degraded array lives in.
    state.dead.add(d);
    if (opts.noteOnKill) note(`Drive ${d + 1} removed.`);

    if (state.rebuilding && compute().status === 'failed') {
      cancelRebuild();
      render();
      emit();
      note(`Drive ${d + 1} died during the rebuild. The array has failed \u2014 reset to try again.`, 'bad');
      return;
    }

    render();
    emit();

    if (opts.hotSpare) {
      window.setTimeout(() => {
        if (state.dead.has(d) && !state.rebuilding && compute().status !== 'failed') {
          rebuildDrive(d, true);
        }
      }, 500);
    }
  }

  function rebuildDrive(d, fromSpare = false) {
    if (state.rebuilding) return;
    state.rebuilding = true;
    state.rebuildTarget = d;
    state.rebuildFromSpare = fromSpare;
    render();
    note(fromSpare
      ? `Hot spare taking over: rebuilding drive ${d + 1}\u2026`
      : `Rebuilding drive ${d + 1} from the surviving blocks\u2026`);
    rebuildTimer = window.setTimeout(() => {
      rebuildTimer = null;
      if (!state.rebuilding || state.rebuildTarget !== d) return;
      state.rebuilding = false;
      state.rebuildTarget = null;
      state.rebuildFromSpare = false;
      state.dead.delete(d);
      render();
      emit();
      note(fromSpare
        ? `Drive ${d + 1} rebuilt from the hot spare. Array healthy again.`
        : `Drive ${d + 1} rebuilt. Array healthy again.`, 'good');
    }, opts.rebuildMs);
  }

  function render() {
    const s = compute();
    baysEl.innerHTML = '';
    for (let d = 0; d < state.n; d++) {
      const deadDrive = state.dead.has(d);
      const rebuildingThis = state.rebuilding && state.rebuildTarget === d;
      const bay = document.createElement('div');
      bay.className = 'bay' + (deadDrive ? ' is-dead' : '') + (rebuildingThis ? ' is-rebuilding' : '');
      if (rebuildingThis) {
        // Pace the cell animation across the configured rebuild time.
        const step = Math.max(15, (opts.rebuildMs * 0.85) / Math.max(1, state.photos));
        bay.style.setProperty('--rebuild-step', `${step.toFixed(0)}ms`);
      }

      const face = document.createElement('button');
      face.type = 'button';
      face.className = 'bay-face';
      face.disabled = !opts.interactive;
      face.setAttribute('aria-pressed', String(deadDrive));
      face.setAttribute('aria-label',
        `Drive ${d + 1}, ${state.size} terabytes, ${deadDrive ? 'dead' : 'healthy'}. ` +
        (deadDrive ? 'Activate to rebuild it.' : 'Activate to remove it.'));
      face.innerHTML = `
        <span class="led" aria-hidden="true"></span>
        <span class="bay-name">Drive ${d + 1}</span>
        <span class="bay-size">${opts.labelFor ? opts.labelFor(d) : `${state.size} TB`}</span>
        <span class="bay-flag">${deadDrive ? 'dead' : 'ok'}</span>`;
      face.addEventListener('click', () => toggleDrive(d));
      bay.appendChild(face);

      const cells = document.createElement('div');
      cells.className = 'bay-cells';
      s.rows.forEach((row, r) => {
        const cell = row[d];
        const c = document.createElement('span');
        c.className = 'cell';
        if (rebuildingThis) c.style.setProperty('--i', r);
        if (!cell) {
          c.classList.add('cell--empty');
          c.textContent = '\u00b7';
        } else {
          c.classList.add('cell--' + cell.type);
          c.textContent = CELL_TEXT[cell.type];
          let tip = `Photo ${cell.photo + 1} \u00b7 ${CELL_TIP[cell.type]}`;
          if (deadDrive) {
            c.classList.add('cell--lost');
            tip += deadDrive ? ' \u00b7 unavailable' : '';
          }
          if (state.deleted.has(cell.photo)) {
            c.classList.add('cell--deleted');
            tip = `Photo ${cell.photo + 1} \u00b7 deleted`;
          }
          c.title = tip;
        }
        cells.appendChild(c);
      });
      bay.appendChild(cells);
      baysEl.appendChild(bay);
    }

    statusEl.dataset.status = s.status;
    statusText.textContent = s.status.toUpperCase();
    host.dataset.status = s.status;

    spareEl.hidden = !opts.hotSpare;
    spareEl.dataset.active = String(state.rebuildFromSpare);
    spareEl.textContent = state.rebuildFromSpare ? 'HOT SPARE ACTIVE' : 'HOT SPARE READY';

    actionsEl.innerHTML = '';
    if (opts.interactive) {
      if (s.status === 'degraded' && !state.rebuilding) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn--small';
        b.textContent = 'Rebuild';
        b.addEventListener('click', () => {
          const first = [...state.dead][0];
          if (first !== undefined) rebuildDrive(first);
        });
        actionsEl.appendChild(b);
      }
      if (state.dead.size || state.deleted.size) {
        const r = document.createElement('button');
        r.type = 'button';
        r.className = 'btn btn--ghost btn--small';
        r.textContent = 'Reset';
        r.addEventListener('click', () => reset());
        actionsEl.appendChild(r);
      }
    }
  }

  function reset() {
    cancelRebuild();
    state.dead.clear();
    state.deleted.clear();
    note('');
    render();
    emit();
  }

  const api = {
    getState: () => state,
    getSummary: compute,
    onChange(fn) { listeners.push(fn); fn(compute(), state); return api; },
    refresh() { render(); emit(); },
    reset,
    kill(d) { if (!state.dead.has(d)) toggleDrive(d); },
    revive(d) { if (state.dead.has(d)) toggleDrive(d); },
    async rebuild() {
      const targets = [...state.dead];
      for (const d of targets) {
        if (state.rebuilding) break;
        if (state.dead.has(d)) {
          rebuildDrive(d);
          await new Promise(r => window.setTimeout(r, opts.rebuildMs + 100));
        }
      }
    },
    deletePhoto(p) {
      state.deleted.add(p);
      render();
      emit();
      note(`Photo ${p + 1} deleted.`);
    },
    note,
  };

  render();
  emit();
  return api;
}

export { LEVELS };
