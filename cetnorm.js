// Yeh wahi hisaab hai jo normalization.html ke andar chalta hai (student ko dikhne wala anumaan). Admin ka Analysis isi se banta hai,
// isliye dono jagah ke number hamesha ek jaise aate hain. Formula badalna ho to dono jagah badlein.
/* CET 12th Level 2026 — equipercentile normalization engine (shared by form + admin) */
const CETNorm = (() => {
  const TOTAL_Q = 120;
  const SHIFTS = [
    { code: 1, date: '1 Dec 2026', dateHi: '1 दिसंबर', slot: 'Morning', slotHi: 'सुबह', time: '10:00 AM – 12:30 PM', appeared: 310493 },
    { code: 2, date: '1 Dec 2026', dateHi: '1 दिसंबर', slot: 'Evening', slotHi: 'शाम',  time: '3:00 PM – 5:30 PM',  appeared: 317389 },
    { code: 3, date: '2 Dec 2026', dateHi: '2 दिसंबर', slot: 'Morning', slotHi: 'सुबह', time: '10:00 AM – 12:30 PM', appeared: 316073 },
    { code: 4, date: '2 Dec 2026', dateHi: '2 दिसंबर', slot: 'Evening', slotHi: 'शाम',  time: '3:00 PM – 5:30 PM',  appeared: 319968 },
    { code: 5, date: '3 Dec 2026', dateHi: '3 दिसंबर', slot: 'Morning', slotHi: 'सुबह', time: '10:00 AM – 12:30 PM', appeared: 319241 },
    { code: 6, date: '3 Dec 2026', dateHi: '3 दिसंबर', slot: 'Evening', slotHi: 'शाम',  time: '3:00 PM – 5:30 PM',  appeared: 323628 },
  ];
  const shiftLabel = (c) => { const s = SHIFTS[c - 1]; return s ? `S${c} · ${s.date.replace(' 2026', '')} ${s.slot}` : `S${c}`; };

  // +2 correct, −2/3 wrong, −2/3 fully blank (no bubble incl. E), 0 for E
  const rawScore = (c, w, b) => Math.round((2 * c - (2 / 3) * (w + b)) * 100) / 100;

  // pairs: [{s: score, n: count}] → table with distinct score points & cumulative percentile
  function buildTable(pairs) {
    const m = new Map();
    for (const p of pairs) { const s = +(+p.s).toFixed(2); m.set(s, (m.get(s) || 0) + (+p.n || 1)); }
    const scores = [...m.keys()].sort((a, b) => a - b);
    let N = 0; for (const s of scores) N += m.get(s);
    if (!N) return null;
    let cum = 0, sum = 0, sum2 = 0;
    const pts = scores.map((s) => { const n = m.get(s); cum += n; sum += s * n; sum2 += s * s * n; return { s, n, pct: (100 * cum) / N }; });
    const mean = sum / N;
    const sd = Math.sqrt(Math.max(0, sum2 / N - mean * mean));
    const t = { N, pts, mean, sd, min: scores[0], max: scores[scores.length - 1] };
    t.topAvg = (frac) => { // average of top `frac` share of candidates (rounded up)
      let need = Math.max(1, Math.ceil(N * frac)), got = 0, acc = 0;
      for (let i = pts.length - 1; i >= 0 && need > 0; i--) { const k = Math.min(need, pts[i].n); acc += k * pts[i].s; got += k; need -= k; }
      return acc / got;
    };
    return t;
  }

  // Official definition: % of candidates in the shift with score ≤ x.
  // Between two observed scores the percentile is linearly interpolated (so the calculator works for any x).
  function percentileOf(t, x) {
    const p = t.pts;
    if (x < p[0].s) return 0;
    if (x >= p[p.length - 1].s) return 100;
    let lo = 0, hi = p.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (p[mid].s <= x) lo = mid; else hi = mid - 1; }
    const a = p[lo], b = p[lo + 1];
    if (x === a.s) return a.pct;
    return a.pct + ((x - a.s) / (b.s - a.s)) * (b.pct - a.pct);
  }

  // Inverse: marks in shift t that correspond to percentile P (linear interpolation, like NTA/RRB/SSC docs)
  function marksAtPercentile(t, P) {
    const p = t.pts;
    if (P <= p[0].pct) return p[0].s;
    if (P >= p[p.length - 1].pct) return p[p.length - 1].s;
    let lo = 0, hi = p.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (p[mid].pct >= P) hi = mid; else lo = mid + 1; }
    const b = p[lo], a = p[lo - 1];
    if (b.pct === P) return b.s;
    return a.s + ((P - a.pct) / (b.pct - a.pct)) * (b.s - a.s);
  }

  // rows: [{shift_code, raw_score, difficulty?}]
  function buildModel(rows) {
    const by = {};
    for (const r of rows) {
      const c = +r.shift_code; if (!(c >= 1 && c <= 6)) continue;
      (by[c] ||= { pairs: [], diff: [] }).pairs.push({ s: +r.raw_score, n: +r.n || 1 });
      if (r.difficulty) by[c].diff.push(+r.difficulty);
    }
    const tables = {};
    for (const s of SHIFTS) {
      const g = by[s.code]; if (!g) continue;
      const t = buildTable(g.pairs); if (!t) continue;
      t.code = s.code;
      t.avgDifficulty = g.diff.length ? g.diff.reduce((a, b) => a + b, 0) / g.diff.length : null;
      tables[s.code] = t;
    }
    const present = Object.values(tables);
    const base = present.length ? present.reduce((a, b) => (b.mean > a.mean ? b : a)) : null; // base shift = highest mean
    const all = buildTable(rows.filter((r) => tables[+r.shift_code]).map((r) => ({ s: +r.raw_score, n: +r.n || 1 })));
    return { tables, present, base, all };
  }

  // method 'avg'  = SSC-2025 style: average, over all shifts, of the marks at the same percentile
  // method 'base' = RRB/CSIR style: marks at the same percentile in the base shift (highest mean)
  function normalize(model, shiftCode, x, method = 'avg') {
    const t = model.tables[shiftCode]; if (!t) return null;
    const P = percentileOf(t, x);
    let v;
    if (method === 'base') v = marksAtPercentile(model.base, P);
    else { const ms = model.present.map((tj) => marksAtPercentile(tj, P)); v = ms.reduce((a, b) => a + b, 0) / ms.length; }
    return { percentile: P, normalized: v, delta: v - x };
  }

  return { TOTAL_Q, SHIFTS, shiftLabel, rawScore, buildTable, percentileOf, marksAtPercentile, buildModel, normalize };
})();
if (typeof module !== 'undefined') module.exports = CETNorm;
