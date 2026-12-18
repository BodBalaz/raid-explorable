/* The RAID model. Pure functions, no DOM — every section and the sandbox
   render from this, and test/sim.test.mjs checks it.
   A "row" is one stripe; a "cell" is one block on one drive. */

export const LEVELS = {
  none: {
    id: 'none', name: 'No RAID', min: 1, step: 1,
    capacity: n => n,
    tolerance: () => 0,
    read: n => n,
    write: n => n,
  },
  '0': {
    id: '0', name: 'RAID 0', min: 2, step: 1,
    capacity: n => n,
    tolerance: () => 0,
    read: n => n,
    write: n => n,
  },
  '1': {
    id: '1', name: 'RAID 1', min: 2, step: 1,
    capacity: () => 1,
    tolerance: n => n - 1,
    read: n => n,
    write: () => 1,
  },
  '5': {
    id: '5', name: 'RAID 5', min: 3, step: 1,
    capacity: n => n - 1,
    tolerance: () => 1,
    read: n => n - 1,
    write: n => (n - 1) / 4,
  },
  '6': {
    id: '6', name: 'RAID 6', min: 4, step: 1,
    capacity: n => n - 2,
    tolerance: () => 2,
    read: n => n - 2,
    write: n => (n - 2) / 6,
  },
  '10': {
    id: '10', name: 'RAID 10', min: 4, step: 2,
    capacity: n => n / 2,
    tolerance: n => n / 2,
    read: n => n,
    write: n => n / 2,
  },
};

export const MIN_DRIVES = 2;
export const MAX_DRIVES = 12;

export function normalizeDrives(level, n) {
  const spec = LEVELS[level] || LEVELS['5'];
  let v = Math.round(Number(n) || spec.min);
  v = Math.min(MAX_DRIVES, Math.max(MIN_DRIVES, v));
  if (spec.step === 2 && v % 2 !== 0) v -= 1;
  if (v < spec.min) v = spec.min;
  return v;
}

/* Rows of cells. cell = { type, photo, chunk } or null (no block there).
   Parity position rotates so no single drive is the hot spot. */
export function layout(level, n, photos) {
  const rows = [];
  for (let p = 0; p < photos; p++) {
    const row = new Array(n).fill(null);
    if (level === 'none') {
      row[p % n] = { type: 'data', photo: p, chunk: 0 };
    } else if (level === '0') {
      for (let c = 0; c < n; c++) row[c] = { type: 'data', photo: p, chunk: c };
    } else if (level === '1') {
      for (let c = 0; c < n; c++) {
        row[c] = { type: c === 0 ? 'data' : 'mirror', photo: p, chunk: 0 };
      }
    } else if (level === '5') {
      const parity = ((n - 1 - (p % n)) % n + n) % n;
      let chunk = 0;
      for (let c = 0; c < n; c++) {
        row[c] = c === parity
          ? { type: 'parity', photo: p, chunk: null }
          : { type: 'data', photo: p, chunk: chunk++ };
      }
    } else if (level === '6') {
      const p1 = ((n - 2 - (p % n)) % n + n) % n;
      const p2 = ((n - 1 - (p % n)) % n + n) % n;
      let chunk = 0;
      for (let c = 0; c < n; c++) {
        if (c === p1) row[c] = { type: 'parity', photo: p, chunk: null };
        else if (c === p2) row[c] = { type: 'parity2', photo: p, chunk: null };
        else row[c] = { type: 'data', photo: p, chunk: chunk++ };
      }
    } else if (level === '10') {
      const pairs = n / 2;
      for (let c = 0; c < pairs; c++) {
        row[c * 2] = { type: 'data', photo: p, chunk: c, pair: c };
        row[c * 2 + 1] = { type: 'mirror', photo: p, chunk: c, pair: c };
      }
    }
    rows.push(row);
  }
  return rows;
}

/* Which photos can still be read, given the set of dead drive indices. */
export function photoStatus(level, n, photos, dead) {
  const rows = layout(level, n, photos);
  const alive = rows.map(row => {
    const members = [];
    for (let i = 0; i < row.length; i++) if (row[i]) members.push(i);
    const lost = members.filter(i => dead.has(i)).length;
    switch (level) {
      case 'none':
      case '0':
        return lost === 0;
      case '1':
        return lost < members.length;
      case '5':
        return lost <= 1;
      case '6':
        return lost <= 2;
      case '10': {
        for (let c = 0; c < n / 2; c++) {
          if (dead.has(c * 2) && dead.has(c * 2 + 1)) return false;
        }
        return true;
      }
      default:
        return lost === 0;
    }
  });
  return { rows, alive };
}

export function toleranceLabel(level, n) {
  if (level === '10') return '1 per mirror pair';
  if (level === '1') return n === 2 ? '1 drive' : `${n - 1} drives (n-way mirror)`;
  const t = LEVELS[level].tolerance(n);
  return t === 0 ? 'none' : `${t} drive${t === 1 ? '' : 's'}`;
}

export function summary({ level, n, size, photos, dead }) {
  const spec = LEVELS[level];
  const { rows, alive } = photoStatus(level, n, photos, dead);
  const lostPhotos = alive.filter(a => !a).length;
  const raw = n * size;
  const usable = spec.capacity(n) * size;
  const status = lostPhotos > 0 ? 'failed' : dead.size > 0 ? 'degraded' : 'healthy';
  return {
    level, n, size, rows, alive,
    lostPhotos,
    raw, usable,
    efficiency: raw > 0 ? usable / raw : 0,
    tolerance: spec.tolerance(n),
    toleranceText: toleranceLabel(level, n),
    status,
    deadCount: dead.size,
    read: spec.read(n),
    write: spec.write(n),
  };
}
