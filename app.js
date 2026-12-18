/* The Crust of the Danube · r2. No libraries.
   1 stripe field and calendar readouts (pointer, touch, keyboard, date input)
   2 scene 4: one continuous transformation driven by scroll (or the step buttons / keyboard)
   3 photograph enlargement */
(() => {
  'use strict';
  /* ---------------------------------------------------------------- 4 ledger count, once, when it comes into view */
  const s7 = document.querySelector('.s7');
  if (s7 && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { s7.classList.add('on'); io.disconnect(); } }, { threshold: .35 });
    s7.querySelectorAll('.lg').forEach(x => io.observe(x));
  } else if (s7) s7.classList.add('on');
  const D4 = JSON.parse(document.getElementById('d4').textContent);
  const R = D4.r, N = R.length, C = D4.col;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November'];
  const fmt = v => String(v).replace('-', '−');
  const day = i => { const d = new Date(R[i][0] + 'T12:00'); return `${d.getDate()} ${MONTHS[d.getMonth()]} 2026`; };
  const bandName = v => v < 93 ? 'below both lines, 93 and 120 cm' : v < 120 ? 'below 120 cm, the drinking water threshold, but not below 93 cm' : v < 400 ? 'at or above 120 cm' : '400 cm or more';
  const bandCol = v => v < 93 ? C.low : v < 120 ? C.amb : v < 400 ? C.mid : C.high;
  const said = i => `${day(i)}: ${fmt(R[i][1])} cm, ${bandName(R[i][1])}. By my rule: ${R[i][2].toFixed(1)} g of water.`;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function keyStep(e, i, monthJump) {
    const k = e.key;
    if (k === 'ArrowRight') return i + 1; if (k === 'ArrowLeft') return i - 1;
    if (k === 'ArrowUp') return monthJump ? monthJump(i, -1) : i + 7; if (k === 'ArrowDown') return monthJump ? monthJump(i, 1) : i - 7;
    if (k === 'PageUp') return i + 30; if (k === 'PageDown') return i - 30; if (k === 'Home') return 0; if (k === 'End') return N - 1;
    return null;
  }

  /* ---------------------------------------------------------------- 1a opening stripe field */
  const probes = [...document.querySelectorAll('.probe[data-field]')];
  const responsive = matchMedia('(max-width: 999.98px)');
  const fieldread = document.getElementById('fieldread');
  let fieldCur = D4.i8;
  function fieldSet(i) {
    fieldCur = clamp(i, 0, N - 1);
    for (const probe of probes) {
      probe.setAttribute('aria-valuenow', fieldCur + 1);
      probe.setAttribute('aria-valuetext', said(fieldCur));
      probe.style.setProperty('--selected', (fieldCur + .5) / N * 100 + '%');
    }
    fieldread.textContent = `${day(fieldCur)} · ${fmt(R[fieldCur][1])} cm → ${R[fieldCur][2].toFixed(1)} g`;
  }
  function fieldAccess() {
    for (const probe of probes) {
      const active = (probe.dataset.field === 'v') === responsive.matches;
      probe.tabIndex = active ? 0 : -1;
      probe.setAttribute('aria-hidden', String(!active));
    }
  }
  for (const probe of probes) {
    const vertical = probe.dataset.field === 'v';
    const fromPointer = ev => {
      const r = probe.getBoundingClientRect();
      return Math.floor((vertical ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width) * N);
    };
    probe.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') fieldSet(fromPointer(ev)); });
    probe.addEventListener('pointerdown', ev => fieldSet(fromPointer(ev)));
    probe.addEventListener('keydown', ev => {
      const j = ev.key === 'ArrowUp' ? fieldCur - 1 : ev.key === 'ArrowDown' ? fieldCur + 1 : keyStep(ev, fieldCur);
      if (j !== null) { ev.preventDefault(); fieldSet(j); }
    });
  }
  if (probes.length) { fieldSet(fieldCur); fieldAccess(); responsive.addEventListener('change', fieldAccess); }

  /* ---------------------------------------------------------------- 1b calendar */
  const out = document.querySelector('.calread output'), inp = document.getElementById('day');
  const cals = [...document.querySelectorAll('svg.cal')];
  const ms = D4.ms;
  const monthOf = i => { let m = 0; while (m + 1 < ms.length && ms[m + 1] <= i) m++; return m; };
  const monthJump = (i, dm) => { const m = monthOf(i), d = i - ms[m], m2 = clamp(m + dm, 0, ms.length - 1); const len = (ms[m2 + 1] ?? N) - ms[m2]; return ms[m2] + Math.min(d, len - 1); };
  let calCur = D4.i8;
  function calSet(i, fromInput) {
    calCur = clamp(i, 0, N - 1);
    for (const s of cals) {
      const [gx, gy, cw, gp, hh, rg] = s.dataset.geo.split(',').map(Number);
      const m = monthOf(calCur), d = calCur - ms[m];
      const hl = s.querySelector('.hl'); hl.setAttribute('x', gx + d * (cw + gp) - 3); hl.setAttribute('y', gy + m * (2 * hh + 2 + rg) - 3);
      s.setAttribute('aria-valuenow', calCur + 1); s.setAttribute('aria-valuetext', said(calCur));
    }
    out.textContent = said(calCur);
    if (!fromInput) inp.value = R[calCur][0];
  }
  for (const s of cals) {
    s.setAttribute('tabindex', '0'); s.setAttribute('role', 'slider'); s.setAttribute('aria-label', 'Calendar of mornings; arrow keys move by day, up and down by month');
    s.setAttribute('aria-valuemin', '1'); s.setAttribute('aria-valuemax', String(N));
    s.addEventListener('pointerover', ev => { const g = ev.target.closest('.day'); if (g) calSet(+g.dataset.i); });
    s.addEventListener('pointerdown', ev => { const g = ev.target.closest('.day'); if (g) calSet(+g.dataset.i); });
    s.addEventListener('keydown', ev => { const j = keyStep(ev, calCur, monthJump); if (j !== null) { ev.preventDefault(); calSet(j); } });
  }
  if (inp) inp.addEventListener('change', () => { const i = R.findIndex(r => r[0] === inp.value); if (i >= 0) calSet(i, true); else out.textContent = 'Choose a morning between 1 January and 8 November 2026.'; });
  function calAccess() {
    for (const s of cals) {
      const active = s.getClientRects().length > 0;
      s.setAttribute('tabindex', active ? '0' : '-1');
      s.setAttribute('aria-hidden', String(!active));
    }
  }
  if (cals.length) { calSet(calCur); calAccess(); responsive.addEventListener('change', calAccess); }

  /* ---------------------------------------------------------------- 2 scene 4 */
  const sec = document.querySelector('.s4'), svg = document.getElementById('chart');
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  const tx = (s, a, p) => { const t = el('text', a, p); t.textContent = s; return t; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
  const sm = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const AN = D4.a;
  let L, lines = [], groups = {}, mobile = null, sel = D4.i8, P = 0;

  function layout(m) {
    if (!m) return { W: 1600, H: 900, sx: 640, gx: 1160, top: 140, bot: 820,
      mir: (i, v, g) => { const x = 200 + (i + .5) * (1336 / N); return [[x, 540 - (v + 1) * .52], [x, 540], [x, 543 + g * 1.15]]; },
      bw: 1336 / N - .5, band: [640, 40, 896, 34], fs: 13 };
    return { W: 390, H: 520, sx: 64, gx: 318, top: 20, bot: 505,
      mir: (i, v, g) => { const y = 20 + (i + .5) * (480 / N); return [[175 - (v + 1) * .27, y], [175, y], [178 + g * .72, y]]; },
      bw: 480 / N - .2, band: [64, 2, 254, 12], fs: 12 };
  }
  const yc = c => L.bot - (c + 60) * (L.bot - L.top) / 910;
  const yg = g => L.bot - (g - 95) * (L.bot - L.top) / 150;

  function build() {
    mobile = matchMedia('(max-width: 999.98px)').matches;
    L = layout(mobile); svg.innerHTML = ''; lines = [];
    svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
    const fs = L.fs, sx = L.sx, gx = L.gx;
    const G = k => (groups[k] = el('g', { class: 'g-' + k }));
    // stage 1: the stripe field from which one morning is taken
    G('band'); const [bx, by, bw, bh] = L.band;
    for (let i = 0; i < N; i++) el('rect', { x: bx + i * bw / N, y: by, width: bw / N + .3, height: bh, fill: i === D4.i8 ? bandCol(R[i][1]) : C.grey }, groups.band);
    tx('312 mornings; 8 October is taken out', { x: bx, y: by + bh + fs + 4, 'font-size': fs - 1, fill: C.ink2, class: 'fm' }, groups.band);
    // parallel axes
    G('par');
    for (let c = -60; c < 850; c += 10) el('rect', { x: sx, y: yc(c + 10), width: mobile ? 9 : 14, height: yc(c) - yc(c + 10), fill: ((c + 60) / 10) % 2 ? C.ink : C.paper }, groups.par);
    el('rect', { x: sx, y: yc(850), width: mobile ? 9 : 14, height: yc(-60) - yc(850), fill: 'none', stroke: C.ink }, groups.par);
    for (let c = 0; c <= 800; c += mobile ? 200 : 100) tx(String(c), { x: sx - 6, y: yc(c) + 4, 'font-size': fs - 1, 'text-anchor': 'end', fill: C.ink2, class: 'fm' }, groups.par);
    el('rect', { x: gx, y: yg(245), width: 2, height: yg(95) - yg(245), fill: C.gram }, groups.par);
    for (let g = 100; g <= 240; g += mobile ? 40 : 20) { el('rect', { x: gx, y: yg(g), width: 7, height: 1, fill: C.gram }, groups.par); tx(String(g), { x: gx + 12, y: yg(g) + 4, 'font-size': fs - 1, fill: C.gram, class: 'fm' }, groups.par); }
    tx(mobile ? 'river, cm' : 'river level, cm (observed)', { x: sx - (mobile ? 30 : 20), y: L.top - 14, 'font-size': fs, fill: C.ink, class: 'fm' }, groups.par);
    tx(mobile ? 'water, g' : 'water for 200 g flour, g (calculated)', { x: gx - (mobile ? 20 : 40), y: L.top - 14, 'font-size': fs, fill: C.gram, class: 'fm' }, groups.par);
    // stage 3: histogram of mornings in 25 cm bands
    G('hist'); const bins = {}; R.forEach(r => { const b = Math.floor((r[1] + 25) / 25); bins[b] = (bins[b] || 0) + 1; });
    const mx = Math.max(...Object.values(bins)), hw = mobile ? 0 : 110;
    if (!mobile) for (const b in bins) { const lo = b * 25 - 25, w = bins[b] / mx * hw; el('rect', { x: sx - 46 - w, y: yc(lo + 25), width: w, height: Math.max(yc(lo) - yc(lo + 25) - 1, 1), fill: bandCol(lo + 12) }, groups.hist); }
    if (!mobile) tx('mornings per 25 cm', { x: sx - 160, y: yc(-60) + 18, 'font-size': fs - 2, fill: C.ink2, class: 'fm' }, groups.hist);
    // the 312 mornings: each a two-part line, river part and water part
    G('mornings');
    for (let i = 0; i < N; i++) { const a = el('line', { 'stroke-linecap': 'butt' }, groups.mornings), b = el('line', { 'stroke-linecap': 'butt' }, groups.mornings); lines.push([a, b]); }
    // stage 2: anchors
    G('anch');
    const sl = ['0.28 g/cm', '0.12 g/cm', '0.17 g/cm', '0.17 g/cm'];
    AN.forEach(([id, cm, g], j) => {
      el('line', { x1: sx + 14, y1: yc(cm), x2: gx, y2: yg(g), stroke: C.ink, 'stroke-width': mobile ? 1.4 : 1.8 }, groups.anch);
      tx(mobile ? `${id} ${g} g` : `${g} g`, { x: gx + (mobile ? 5 : 50), y: yg(g) + 4, 'font-size': mobile ? 10 : fs, fill: C.gram, class: 'fm', 'font-weight': 500 }, groups.anch);
      if (!mobile) tx(`${id}  ${fmt(cm)} cm`, { x: sx + 24, y: yc(cm) - 7, 'font-size': fs, fill: C.ink, class: 'fm', 'font-weight': 500 }, groups.anch);
      if (!mobile && j < 4) tx(sl[j], { x: gx + 300, y: (yg(g) + yg(AN[j + 1][2])) / 2 + 4, 'font-size': fs - 2, fill: C.gram, class: 'fm' }, groups.anch);
    });
    el('circle', { cx: gx, cy: yg(D4.straight), r: 4, fill: 'none', stroke: C.gram, 'stroke-dasharray': '2 2' }, groups.anch);
    el('line', { x1: sx + 14, y1: yc(-1), x2: gx, y2: yg(237), stroke: C.ink2, 'stroke-dasharray': '4 4', 'stroke-width': 1 }, groups.anch);
    tx(mobile ? '123.2 g' : 'straight line B01–B05 at 120 cm: 123.2 g', { x: gx + (mobile ? 5 : 50), y: yg(D4.straight) + 5, 'font-size': fs - 2, fill: C.ink2, class: 'fm' }, groups.anch);
    // stage 3 worked example
    G('ex'); const g259 = 153.4;
    el('line', { x1: sx + 14, y1: yc(259), x2: gx, y2: yg(g259), stroke: C.gram, 'stroke-dasharray': '6 4', 'stroke-width': 1.6 }, groups.ex);
    if (!mobile) tx('259 cm → 153.4 g, calculated', { x: gx + 50, y: yg(g259) + 4, 'font-size': fs - 1, fill: C.gram, class: 'fm' }, groups.ex);
    // stage 1 labels
    G('one');
    tx('−1 cm', { x: mobile ? 5 : sx - 24, y: yc(-1) - (mobile ? 12 : 30), 'font-size': mobile ? 18 : 40, 'text-anchor': mobile ? 'start' : 'end', fill: C.ink, class: 'fm' }, groups.one);
    tx('103 g', { x: gx + (mobile ? -2 : 50), y: yg(103) - (mobile ? 14 : -14), 'font-size': mobile ? 22 : 40, 'text-anchor': mobile ? 'end' : 'start', fill: C.gram, class: 'fm' }, groups.one);
    groups.dot = el('circle', { r: mobile ? 4 : 6, fill: C.low, stroke: C.ink, 'stroke-width': 1.5 });
    // stage 4 labels
    G('mir');
    if (!mobile) {
      const base = 540, X0 = 200, XW = 1336;
      el('rect', { x: X0, y: base - 1, width: XW, height: 2, fill: C.ink }, groups.mir);
      [[93, C.low, '93 cm study reference'], [120, C.amb, '120 cm drinking water threshold']].forEach(([c, cl, t]) => { const y = base - (c + 1) * .52; el('line', { x1: X0, x2: X0 + XW, y1: y, y2: y, stroke: cl }, groups.mir); tx(t, { x: X0 + XW, y: y - 6, 'font-size': fs - 1, 'text-anchor': 'end', fill: C.ink, class: 'fm' }, groups.mir); });
      D4.ms.forEach((d, j) => tx(D4.mn[j], { x: X0 + d * XW / N + 3, y: base + 18, 'font-size': fs - 1, fill: C.ink, class: 'fm' }, groups.mir));
      tx('river, cm', { x: 64, y: base - 30, 'font-size': fs, fill: C.ink, class: 'fm' }, groups.mir);
      tx('observed', { x: 64, y: base - 12, 'font-size': fs - 1, fill: C.ink2, class: 'fm' }, groups.mir);
      tx('water, g', { x: 64, y: base + 26, 'font-size': fs, fill: C.gram, class: 'fm' }, groups.mir);
      tx('by the rule,', { x: 64, y: base + 44, 'font-size': fs - 1, fill: C.ink2, class: 'fm' }, groups.mir);
      tx('calculated', { x: 64, y: base + 60, 'font-size': fs - 1, fill: C.ink2, class: 'fm' }, groups.mir);
      for (const c of [200, 400]) {
        const y = base - (c + 1) * .52;
        el('line', {x1: X0-5, x2: X0, y1: y, y2: y, stroke: C.ink2}, groups.mir);
        tx(String(c), {x: X0-10, y: y+4, 'text-anchor':'end', 'font-size':fs-1, fill:C.ink2, class:'fm'}, groups.mir);
      }
      for (const g of [100, 180]) {
        const y = 543 + g * 1.15;
        el('line', {x1:X0-5, x2:X0, y1:y, y2:y, stroke:C.gram}, groups.mir);
        tx(String(g), {x:X0-10, y:y+4, 'text-anchor':'end', 'font-size':fs-1, fill:C.gram, class:'fm'}, groups.mir);
      }
      const call = (i, t, end) => { const [, , q] = L.mir(i, R[i][1], R[i][2]); el('line', { x1: q[0], x2: q[0], y1: q[1] + 4, y2: q[1] + 22, stroke: C.ink }, groups.mir); tx(t, { x: q[0] + (end ? -4 : 4), y: q[1] + 36, 'font-size': fs - 1, 'text-anchor': end ? 'end' : 'start', fill: C.ink, class: 'fm' }, groups.mir); };
      call(D4.imax, '27 Feb · 476 cm → 182.8 g · never baked'); call(D4.i8, '8 Oct · −1 cm → 103 g · baked as B01', true);
    } else {
      el('rect', { x: 174, y: 20, width: 2, height: 480, fill: C.ink }, groups.mir);
      D4.ms.forEach((d, j) => tx(D4.mn[j], { x: 4, y: 20 + d * 480 / N + 9, 'font-size': 11, fill: C.ink2, class: 'fm' }, groups.mir));
      tx('river, cm', { x: 170, y: 13, 'font-size': 11, 'text-anchor': 'end', fill: C.ink, class: 'fm' }, groups.mir);
      tx('water, g', { x: 180, y: 13, 'font-size': 11, fill: C.gram, class: 'fm' }, groups.mir);
      [[93, C.low], [120, C.amb]].forEach(([c, cl]) => { const x = 175 - (c + 1) * .27; el('line', { x1: x, x2: x, y1: 20, y2: 500, stroke: cl }, groups.mir); });
      for (const c of [200, 400]) {
        const x = 175-(c+1)*.27;
        tx(String(c), {x, y:514, 'text-anchor':'middle', 'font-size':10, fill:C.ink2, class:'fm'}, groups.mir);
      }
      for (const g of [100, 180]) {
        const x = 178+g*.72;
        tx(String(g), {x, y:514, 'text-anchor':'middle', 'font-size':10, fill:C.gram, class:'fm'}, groups.mir);
      }
      const [, , q] = L.mir(D4.i8, -1, 103); tx('8 Oct → B01', { x: q[0] + 6, y: q[1] + 4, 'font-size': 11, fill: C.ink, class: 'fm' }, groups.mir);
    }
    groups.sel = el('g', {}); groups.selA = el('line', { stroke: C.ink, 'stroke-width': 2 }, groups.sel); groups.selB = el('line', { stroke: C.ink, 'stroke-width': 2 }, groups.sel);
    draw(P);
  }

  function geom(i, m) {
    const v = R[i][1], g = R[i][2];
    const p = [L.sx + 14, yc(v)], q = [L.gx, yg(g)], mid = [lerp(p[0], q[0], .5), lerp(p[1], q[1], .5)];
    const [P2, M2, Q2] = L.mir(i, v, g);
    const e = m;
    return [[lerp(p[0], P2[0], e), lerp(p[1], P2[1], e)], [lerp(mid[0], M2[0], e), lerp(mid[1], M2[1], e)], [lerp(q[0], Q2[0], e), lerp(q[1], Q2[1], e)]];
  }

  const STAGE_P = [.12, .33, .55, 1];
  function stageOf(p) { return p < .2 ? 0 : p < .4 ? 1 : p < .66 ? 2 : 3; }

  function draw(p) {
    if (!L) return;
    if (RM.matches) p = STAGE_P[stageOf(p)];
    const t0 = sm(p, .02, .08), t1 = sm(p, .07, .15), a2 = sm(p, .2, .28), a3 = sm(p, .4, .5), m = sm(p, .62, .86), mL = sm(p, .8, .9);
    const op = (g, v) => g.setAttribute('opacity', v.toFixed(3));
    const fade = 1 - sm(p, .62, .7); op(groups.band, 1 - a2); op(groups.par, fade); op(groups.hist, a3 * fade); op(groups.anch, a2 * fade); op(groups.ex, a3 * (1 - a3 * 0) * (1 - m) * (p < .62 ? 1 : 0));
    op(groups.one, (1 - a2) * t1); op(groups.mir, mL);
    // the dot travels from the stripe to the staff
    const [bx, by, bw, bh] = L.band, sx8 = bx + (D4.i8 + .5) * bw / N;
    groups.dot.setAttribute('cx', lerp(sx8, L.sx + 14, t0)); groups.dot.setAttribute('cy', lerp(by + bh, yc(-1), t0));
    groups.dot.setAttribute('opacity', (1 - sm(p, .15, .2)).toFixed(2));
    const sw = lerp(mobile ? .7 : .9, L.bw, m), base = a3 * .42 + m * .58;
    for (let i = 0; i < N; i++) {
      const [A, B] = lines[i]; const v = R[i][1];
      let [pa, pm, pq] = geom(i, m);
      let o = base, w = sw;
      if (i === D4.i8) { o = Math.max(t1, base); w = lerp(mobile ? 2 : 3, L.bw, m); if (p < .2) { pq = [lerp(pa[0], pq[0], t1), lerp(pa[1], pq[1], t1)]; pm = [lerp(pa[0], pq[0], .5), lerp(pa[1], pq[1], .5)]; } }
      A.setAttribute('x1', pa[0].toFixed(1)); A.setAttribute('y1', pa[1].toFixed(1)); A.setAttribute('x2', pm[0].toFixed(1)); A.setAttribute('y2', pm[1].toFixed(1));
      B.setAttribute('x1', pm[0].toFixed(1)); B.setAttribute('y1', pm[1].toFixed(1)); B.setAttribute('x2', pq[0].toFixed(1)); B.setAttribute('y2', pq[1].toFixed(1));
      A.setAttribute('stroke', bandCol(v)); B.setAttribute('stroke', i === D4.i8 ? mix(bandCol(v), C.gram, m) : mix(bandCol(v), C.gramT, m));
      A.setAttribute('stroke-width', w.toFixed(2)); B.setAttribute('stroke-width', w.toFixed(2));
      A.setAttribute('stroke-opacity', o.toFixed(3)); B.setAttribute('stroke-opacity', o.toFixed(3));
    }
    const k = stageOf(p);
    document.querySelectorAll('.panel').forEach(n => { const active = +n.dataset.k === k; n.classList.toggle('on', active); n.setAttribute('aria-hidden', String(!active)); });
    document.querySelectorAll('.steps button').forEach(b => b.toggleAttribute('aria-current', false) || (+b.dataset.k === k && b.setAttribute('aria-current', 'step')));
    drawSel(p);
  }

  function drawSel(p) {
    const show = sel !== null && p >= .4;
    groups.sel.setAttribute('opacity', show ? 1 : 0);
    if (!show) return;
    const m = RM.matches ? (stageOf(p) === 3 ? 1 : 0) : sm(p, .62, .86);
    const [pa, pm, pq] = geom(sel, m);
    const set = (l, a, b) => { l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); };
    set(groups.selA, pa, pm); set(groups.selB, pm, pq);
    const w = Math.max(2, lerp(2, L.bw + 1, m)); groups.selA.setAttribute('stroke-width', w); groups.selB.setAttribute('stroke-width', w);
  }

  function setSel(i) {
    sel = clamp(i, 0, N - 1);
    document.querySelector('.fr4 .read').textContent = `${day(sel)} · ${fmt(R[sel][1])} cm → ${R[sel][2].toFixed(1)} g`;
    svg.setAttribute('aria-valuenow', sel + 1); svg.setAttribute('aria-valuetext', said(sel));
    drawSel(P);
  }

  function progress() {
    const r = sec.querySelector('.track').getBoundingClientRect(), h = r.height - innerHeight;
    return clamp(-r.top / h, 0, 1);
  }
  let raf = 0;
  const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; P = progress(); draw(P); }); };
  if (sec && svg) {
    build();
    addEventListener('scroll', onScroll, { passive: true });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const was = mobile; if (matchMedia('(max-width: 999.98px)').matches !== was) build(); onScroll(); }, 120); });
    RM.addEventListener('change', () => draw(P));
    const pick = ev => {
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse());
      const m = RM.matches ? (stageOf(P) === 3 ? 1 : 0) : sm(P, .62, .86);
      let best = 0, bd = 1e9;
      for (let i = 0; i < N; i++) { const [pa, , pq] = geom(i, m); const d = m > .5 ? (mobile ? Math.abs(pa[1] - q.y) : Math.abs(pa[0] - q.x)) : Math.abs(pa[1] - q.y) + (Math.abs(q.x - L.sx) < 60 ? 0 : Math.abs(pq[1] - q.y)); if (d < bd) { bd = d; best = i; } }
      setSel(best);
    };
    svg.addEventListener('pointermove', ev => { if (P > .4 && ev.pointerType === 'mouse') pick(ev); });
    svg.addEventListener('pointerdown', ev => { if (P > .4) pick(ev); });
    svg.addEventListener('keydown', ev => { const j = keyStep(ev, sel ?? D4.i8); if (j !== null) { ev.preventDefault(); if (P < .4) jump(2); setSel(j); } });
    const jump = k => {
      const tr = sec.querySelector('.track'), top = tr.getBoundingClientRect().top + scrollY, h = tr.offsetHeight - innerHeight;
      scrollTo({ top: top + STAGE_P[k] * h - (k === 3 ? 2 : 0), behavior: RM.matches ? 'auto' : 'smooth' });
    };
    document.querySelectorAll('.steps button').forEach(b => b.addEventListener('click', () => jump(+b.dataset.k)));
    setSel(D4.i8);
    P = progress(); draw(P);
  }

  /* review hooks (local screenshots only): ?y=<px> scrolls the page, ?p4=<0..1> places scene 4 */
  const qs = new URLSearchParams(location.search);
  if (qs.has('y') || qs.has('p4')) { document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); document.documentElement.classList.add('rv'); }
  if (qs.has('y') || qs.has('p4')) addEventListener('load', () => {
    let y = +qs.get('y') || 0;
    if (qs.has('p4')) { const tr = sec.querySelector('.track'); y = tr.getBoundingClientRect().top + scrollY + (+qs.get('p4')) * (tr.offsetHeight - innerHeight); }
    scrollTo(0, y); P = progress(); draw(P);
  });

  /* image audit (local review only): ?audit=1 writes, for every photograph, the file the browser chose, its natural size,
     its displayed size and the source pixels available per CSS pixel, into <pre id="audit"> for --dump-dom */
  if (qs.has('audit')) {
    document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; });
    addEventListener('load', async () => {
      const rows = [];
      const fileSize = u => new Promise(res => { const t = new Image(); t.onload = () => res([t.naturalWidth, t.naturalHeight]); t.onerror = () => res([0, 0]); t.src = u; });
      for (const im of document.querySelectorAll('img')) {
        if (!im.naturalWidth) continue;
        const r = im.getBoundingClientRect(); if (r.width < 2) continue;
        const u = im.currentSrc || im.src, nat = await fileSize(u);   // file pixels (naturalWidth is density-corrected for srcset)
        const fit = getComputedStyle(im).objectFit;
        const sx = r.width / nat[0], sy = r.height / nat[1];
        const sc = fit === 'cover' ? Math.max(sx, sy) : fit === 'contain' ? Math.min(sx, sy) : sx;
        rows.push({ src: u.split('/').pop(), nat, css: [Math.round(r.width), Math.round(r.height)], fit, density: +(1 / sc).toFixed(2), sec: im.closest('section,header')?.id || '' });
      }
      const imgs = [...document.querySelectorAll('svg image')];
      for (const el of imgs) {
        const r = el.getBoundingClientRect(); if (r.width < 2 || !el.closest('svg').getBoundingClientRect().width) continue;
        const href = el.getAttribute('href') || el.getAttribute('xlink:href');
        const n = await new Promise(res => { const t = new Image(); t.onload = () => res([t.naturalWidth, t.naturalHeight]); t.onerror = () => res([0, 0]); t.src = href; });
        rows.push({ src: href.split('/').pop(), nat: n, css: [Math.round(r.width), Math.round(r.height)], fit: 'svg', density: n[0] ? +(n[0] / r.width).toFixed(2) : 0, sec: el.closest('section,header')?.id || '' });
      }
      const pre = document.createElement('pre'); pre.id = 'audit'; pre.textContent = JSON.stringify({ vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio, rows });
      document.body.append(pre);
    });
  }

  /* ---------------------------------------------------------------- 3 enlarge */
  const dlg = document.getElementById('zoom');
  if (dlg && dlg.showModal) {
    const zim = dlg.querySelector('img'), zv = dlg.querySelector('.zv'), zpx = dlg.querySelector('.px');
    // Actual pixels: one file pixel per screen pixel, scrolled to the point chosen (or the centre)
    const setPx = (on, fx = .5, fy = .5) => {
      if (on && (!zim.complete || !zim.naturalWidth)) return;
      dlg.classList.toggle('actual', on); zpx.setAttribute('aria-pressed', on);
      zim.style.width = on ? zim.naturalWidth / devicePixelRatio + 'px' : '';
      if (on) requestAnimationFrame(() => { zv.scrollLeft = zim.offsetWidth * fx - zv.clientWidth / 2; zv.scrollTop = zim.offsetHeight * fy - zv.clientHeight / 2; });
    };
    document.querySelectorAll('.zoom').forEach(b => b.addEventListener('click', () => {
      setPx(false); zpx.disabled = true; zim.src = b.dataset.full; if (zim.complete && zim.naturalWidth) zpx.disabled = false; zim.alt = b.querySelector('img')?.alt || ''; dlg.querySelector('p').textContent = b.dataset.cap; dlg.showModal();
    }));
    zim.addEventListener('load', () => { zpx.disabled = false; });
    zpx.addEventListener('click', () => setPx(!dlg.classList.contains('actual')));
    zim.addEventListener('click', ev => { if (dlg.classList.contains('actual')) return setPx(false); const r = zim.getBoundingClientRect(); setPx(true, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); });
    dlg.querySelector('.close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
  }

})();
