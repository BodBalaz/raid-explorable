/* Section wiring: each story beat gets its rig, album, metrics and guess gate. */
import { createRig, createPhotos, createMetrics } from './rig.js';

const CONFIGS = {
  hook:    { level: 'none', drives: 4, photos: 10, size: 4 },
  mirror:  { level: '1',    drives: 2, photos: 10, size: 4 },
  stripe:  { level: '0',    drives: 4, photos: 10, size: 4 },
  parity5: { level: '5',    drives: 4, photos: 10, size: 4 },
  parity6: { level: '6',    drives: 5, photos: 10, size: 4 },
  nested:  { level: '10',   drives: 4, photos: 10, size: 4 },
  spare:   { level: '5',    drives: 4, photos: 10, size: 4, hotSpare: true },
  rebuild: { level: '5',    drives: 4, photos: 10, size: 4, rebuildMs: 3200 },
  backup:  { level: '5',    drives: 4, photos: 10, size: 4 },
};

/* ---------- guess gates ---------- */

function revealWhy(gate, auto = false) {
  const why = gate.nextElementSibling;
  if (why && why.matches('[data-why]')) {
    why.hidden = false;
    why.classList.add('is-shown');
  }
  if (auto) gate.classList.add('is-auto');
}

function initGate(gate) {
  const buttons = [...gate.querySelectorAll('[data-guess]')];
  const correct = gate.dataset.correct;
  let answered = false;

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      gate.dataset.answered = 'true';
      const pick = btn.dataset.guess;
      buttons.forEach(b => {
        b.setAttribute('aria-pressed', String(b === btn));
        if (b.dataset.guess === correct) b.classList.add('is-correct');
      });
      if (pick !== correct) btn.classList.add('is-wrong');
      revealWhy(gate);
    });
  });

  return {
    onFirstKill() {
      if (!answered) revealWhy(gate, true);
    },
  };
}

/* ---------- XOR widget ---------- */

function initXor(root) {
  if (!root) return;
  const BITS = 8;
  const a = [1, 0, 1, 1, 0, 0, 1, 0];
  const b = [0, 1, 1, 0, 1, 0, 0, 1];
  let erased = false;
  let busy = false;

  const rowA = root.querySelector('[data-bits="a"]');
  const rowB = root.querySelector('[data-bits="b"]');
  const rowP = root.querySelector('[data-bits="p"]');
  const eq = root.querySelector('[data-xor-eq]');
  const btnErase = root.querySelector('[data-xor-erase]');
  const btnRecover = root.querySelector('[data-xor-recover]');
  const msg = root.querySelector('[data-xor-msg]');

  for (let i = 0; i < BITS; i++) {
    const mk = (letter, arr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bit';
      btn.dataset.bit = String(i);
      btn.setAttribute('aria-label', `${letter} bit ${i + 1}`);
      btn.addEventListener('click', () => {
        if (busy) return;
        arr[i] = arr[i] ? 0 : 1;
        if (letter === 'B' && erased) return;
        paint();
        if (msg.textContent) msg.textContent = 'P updates itself: flip any bit and watch the check bit follow.';
      });
      return btn;
    };
    rowA.appendChild(mk('A', a));
    rowB.appendChild(mk('B', b));
    const span = document.createElement('span');
    span.className = 'bit bit--out';
    span.dataset.bit = String(i);
    span.setAttribute('aria-label', `P bit ${i + 1}`);
    rowP.appendChild(span);
  }

  function paint() {
    const bitsA = [...rowA.children];
    const bitsB = [...rowB.children];
    const bitsP = [...rowP.children];
    for (let i = 0; i < BITS; i++) {
      bitsA[i].textContent = String(a[i]);
      bitsA[i].setAttribute('aria-pressed', String(a[i] === 1));
      bitsA[i].classList.toggle('is-on', a[i] === 1);

      bitsB[i].textContent = erased ? '?' : String(b[i]);
      bitsB[i].classList.toggle('is-on', !erased && b[i] === 1);
      bitsB[i].classList.toggle('is-erased', erased);
      bitsB[i].disabled = erased;

      const p = a[i] ^ b[i];
      bitsP[i].textContent = String(p);
      bitsP[i].classList.toggle('is-on', p === 1);
    }
    eq.innerHTML = erased
      ? 'B = A <span class="op">\u2295</span> P'
      : 'P = A <span class="op">\u2295</span> B';
    btnErase.hidden = erased;
    btnRecover.hidden = !erased;
  }

  btnErase.addEventListener('click', () => {
    erased = true;
    paint();
    msg.textContent = 'Block B is gone. A and P are still on the surviving drives. Press recover.';
  });

  btnRecover.addEventListener('click', async () => {
    if (busy || !erased) return;
    busy = true;
    const bitsB = [...rowB.children];
    msg.textContent = 'Recovering B bit by bit: B = A \u2295 P.';
    for (let i = 0; i < BITS; i++) {
      const p = a[i] ^ b[i];
      const bit = bitsB[i];
      bit.classList.remove('is-erased');
      bit.textContent = String(a[i] ^ p);
      bit.classList.add('is-on', (a[i] ^ p) === 1);
      bit.classList.add('is-recovered');
      await new Promise(r => setTimeout(r, 200));
      bit.classList.remove('is-recovered');
    }
    erased = false;
    busy = false;
    paint();
    msg.textContent = 'B is back, and it matches the original bit for bit. No copy was stored \u2014 just the check.';
  });

  paint();
}

/* ---------- bit rot widget ---------- */

function initRot(root) {
  if (!root) return;
  const BITS = 8;
  const ORIG_A = [1, 0, 1, 1, 0, 0, 1, 0];
  const B = [0, 1, 1, 0, 1, 0, 0, 1];
  const ORIG_P = ORIG_A.map((v, i) => v ^ B[i]);
  const ROT_BIT = 1;

  const rows = {
    a: root.querySelector('[data-rot-bits="a"]'),
    b: root.querySelector('[data-rot-bits="b"]'),
    p: root.querySelector('[data-rot-bits="p"]'),
  };
  const eq = root.querySelector('[data-rot-eq]');
  const msg = root.querySelector('[data-rot-msg]');
  const btnRotA = root.querySelector('[data-rot-a]');
  const btnRotP = root.querySelector('[data-rot-p]');
  const btnRepair = root.querySelector('[data-rot-repair]');
  const btnReset = root.querySelector('[data-rot-reset]');

  let a = ORIG_A.slice();
  let p = ORIG_P.slice();
  let scenario = null;   // 'a' | 'p' — which block rotted
  let repaired = false;

  const bits = { a: [], b: [], p: [] };
  Object.keys(rows).forEach(key => {
    for (let i = 0; i < BITS; i++) {
      const s = document.createElement('span');
      s.className = 'bit';
      s.setAttribute('aria-hidden', 'true');
      rows[key].appendChild(s);
      bits[key].push(s);
    }
  });

  function paint() {
    Object.keys(bits).forEach(key => {
      const vals = key === 'a' ? a : key === 'b' ? B : p;
      bits[key].forEach((el, i) => {
        el.textContent = String(vals[i]);
        el.classList.toggle('is-on', vals[i] === 1);
        // Mark the rotted bit red (or, after trusting a bad P, the
        // wrongly rebuilt bit in A).
        const rottenInA = key === 'a' && i === ROT_BIT && (
          (scenario === 'a' && !repaired) || (scenario === 'p' && repaired)
        );
        const rottenInP = key === 'p' && i === ROT_BIT && scenario === 'p' && !repaired;
        el.classList.toggle('is-rotten', rottenInA || rottenInP);
      });
    });

    const mismatchBit = a.findIndex((v, i) => (v ^ B[i]) !== p[i]);
    eq.innerHTML = mismatchBit >= 0
      ? `A <span class="op">\u2295</span> B <span class="op">\u2260</span> P &nbsp; mismatch at bit ${mismatchBit + 1}`
      : `P = A <span class="op">\u2295</span> B &nbsp; check passes \u2713`;

    btnRotA.hidden = scenario !== null;
    btnRotP.hidden = scenario !== null;
    btnRepair.hidden = !(scenario !== null && !repaired);
    btnReset.hidden = scenario === null;
  }

  function start(next) {
    a = ORIG_A.slice();
    p = ORIG_P.slice();
    scenario = next;
    repaired = false;
    if (next === 'a') a[ROT_BIT] ^= 1;
    else p[ROT_BIT] ^= 1;
    paint();
    msg.textContent = next === 'a'
      ? 'A bit rotted in A. The check fails \u2014 but a rotted bit in P would look exactly the same. Which block should the controller trust?'
      : 'A bit rotted in P. The check fails \u2014 but a rotted bit in A would look exactly the same. RAID 5 can see the mismatch, not who caused it.';
  }

  btnRotA.addEventListener('click', () => start('a'));
  btnRotP.addEventListener('click', () => start('p'));

  btnRepair.addEventListener('click', () => {
    if (scenario === null || repaired) return;
    // Trust P and recompute A = B XOR P, the same algebra RAID uses.
    a = B.map((v, i) => v ^ p[i]);
    repaired = true;
    paint();
    msg.textContent = scenario === 'a'
      ? 'Lucky: A was the rotted block, so B \u2295 P rebuilt it. Nothing told the controller that P was the good one \u2014 it guessed right.'
      : 'P was the rotted block. Trusting it wrote a wrong bit into A \u2014 and now the check passes again, hiding the damage.';
  });

  btnReset.addEventListener('click', () => {
    a = ORIG_A.slice();
    p = ORIG_P.slice();
    scenario = null;
    repaired = false;
    paint();
    msg.textContent = 'All three blocks agree. Nothing is wrong \u2014 yet.';
  });

  paint();
  msg.textContent = 'All three blocks agree. Nothing is wrong \u2014 yet.';
}

/* ---------- story beats ---------- */

export function initStory() {
  const gateObjects = new Map();
  document.querySelectorAll('[data-gate]').forEach(g => gateObjects.set(g, initGate(g)));
  initXor(document.querySelector('[data-xor]'));
  initRot(document.querySelector('[data-rot]'));

  for (const [name, cfg] of Object.entries(CONFIGS)) {
    const rigHost = document.querySelector(`[data-rig="${name}"]`);
    if (!rigHost) continue;
    const photosHost = document.querySelector(`[data-photos="${name}"]`);
    const metricsHost = document.querySelector(`[data-metrics="${name}"]`);

    const rig = createRig(rigHost, cfg);
    const photos = photosHost ? createPhotos(photosHost, { count: cfg.photos }) : null;
    const metrics = metricsHost ? createMetrics(metricsHost) : null;

    const section = rigHost.closest('section');
    const gate = section ? section.querySelector('[data-gate]') : null;
    const gateReady = gate ? gateObjects.get(gate) : null;

    let sawDead = false;
    rig.onChange((s, state) => {
      if (photos) photos.update(s.alive, state.deleted);
      if (metrics) metrics.update(s);
      if (s.deadCount > 0 && !sawDead) {
        sawDead = true;
        if (gateReady) gateReady.onFirstKill();
      }
    });

    if (name === 'backup') {
      const del = document.querySelector('[data-delete-photo]');
      if (del) {
        del.addEventListener('click', () => {
          rig.deletePhoto(2);
          rig.note('Photo 3 deleted. Now pull a drive and rebuild it \u2014 parity brings the drive back. It does not bring the photo back.', 'bad');
        });
      }
    }
  }
}
