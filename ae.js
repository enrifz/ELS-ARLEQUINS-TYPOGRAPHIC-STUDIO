// After Effects export. A design becomes a list of plain layers, and that list is written into a .jsx script that builds them.
// Typographic systems convert key for key. Letter effects are recorded frame by frame and thinned to the keys that matter.
// Effects that run on the graphics card have no After Effects equivalent, so they travel as editable type, the closest built-in effects and a finished clip.

/* ---------- recording the 2D effects ---------- */
class Recorder {
  constructor(S) { this.S = S; this.items = []; this.stack = []; this.st = { m: new DOMMatrix(), o: 1, fill: S.fg, stroke: S.fg, lw: 1, font: '', al: 'left', gco: 'source-over', clip: null }; this.path = []; this.canvas = { width: S.w, height: S.h }; this.rec = true; this.imageSmoothingQuality = 'high'; this.lineJoin = this.lineCap = 'round'; this.miterLimit = 10; this.letterSpacing = '0px'; }
  no(w) { throw new Error('norec ' + w); }
  save() { this.stack.push({ ...this.st }); } restore() { this.st = this.stack.pop() || this.st; }
  translate(x, y) { this.st.m = this.st.m.translate(x, y); } rotate(a) { this.st.m = this.st.m.rotate(a * 360 / TAU); } scale(x, y) { this.st.m = this.st.m.scale(x, y); } transform(...a) { this.st.m = this.st.m.multiply(new DOMMatrix(a)); }
  get fillStyle() { return this.st.fill; } set fillStyle(v) { this.st.fill = v; } get strokeStyle() { return this.st.stroke; } set strokeStyle(v) { this.st.stroke = v; } get lineWidth() { return this.st.lw; } set lineWidth(v) { this.st.lw = v; } get globalAlpha() { return this.st.o; } set globalAlpha(v) { this.st.o = v; } get font() { return this.st.font; } set font(v) { this.st.font = v; } get textAlign() { return this.st.al; } set textAlign(v) { this.st.al = v; } set textBaseline(v) { } get globalCompositeOperation() { return this.st.gco; } set globalCompositeOperation(v) { if (v !== 'source-over' && v !== 'difference') this.no(v); this.st.gco = v; }
  measureText(s) { scratch.font = this.st.font; return scratch.measureText(s); }
  put(o) { if (this.st.o <= .004) return; this.items.push({ o: this.st.o, clip: this.st.clip, bl: this.st.gco === 'difference' ? 'difference' : undefined, cap: this.lineCap === 'butt' ? 1 : 2, ...o }); if (this.items.length > 1400) this.no('many'); }
  txt(s, x, y, stroke, track = 0, px, al) { if (!s.trim()) return; px = px || parseFloat(this.st.font.match(/([\d.]+)px/)[1]); const w = +this.st.font.match(/^(\d+)/)[1], m = this.st.m.translate(x, y); this.put({ k: 't', s, px, w, al: al || { left: 'l', center: 'c', right: 'r' }[this.st.al] || 'l', trk: track, m, col: stroke ? this.st.stroke : this.st.fill, lw: stroke ? this.st.lw : 0 }); }
  fillText(s, x, y) { this.txt(s, x, y, false); } strokeText(s, x, y) { this.txt(s, x, y, true); } run(s, x, y, px, track) { // text drawn as one piece
    this.txt(s, x, y, false, track, px, 'l'); }
  fillRect(x, y, w, h) { if (typeof this.st.fill !== 'string') this.no('gradient'); this.put({ k: 'r', w, h, m: this.st.m.translate(x, y), col: this.st.fill }); } strokeRect(x, y, w, h) { this.put({ k: 'r', w, h, m: this.st.m.translate(x, y), col: this.st.stroke, lw: this.st.lw }); }
  drawImage() { this.no('image'); } createLinearGradient() { this.no('gradient'); } createRadialGradient() { this.no('gradient'); } getImageData() { this.no('pixels'); }
  beginPath() { this.path = []; } P(x, y) { const p = this.st.m.transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }
  quadraticCurveTo() { this.no('variable type'); } moveTo(x, y) { this.path.push(['M', this.P(x, y)]); this.last = [x, y]; } lineTo(x, y) { this.path.push([this.path.length ? 'L' : 'M', this.P(x, y)]); this.last = [x, y]; } bezierCurveTo(a, b, c, d, x, y) { this.path.push(['C', this.P(a, b), this.P(c, d), this.P(x, y)]); this.last = [x, y]; } closePath() { this.path.push(['Z']); }
  rect(x, y, w, h) { this.path.push(['R', x, y, w, h, 0, this.st.m]); } roundRect(x, y, w, h, r) { this.path.push(['R', x, y, w, h, Array.isArray(r) ? Math.max(...r) : r || 0, this.st.m]); }
  arc(x, y, r, a, b, ccw) { if (Math.abs(b - a) > TAU - 1e-6) { this.path.push(['E', x, y, r, this.st.m]); return; } if (ccw) this.no('arc'); const n = Math.max(1, Math.ceil((b - a) / (Math.PI / 4))), d = (b - a) / n, k = 4 / 3 * Math.tan(d / 4) * r; for (let i = 0; i < n; i++) { const p = a + i * d, q = p + d, c1 = Math.cos(p), s1 = Math.sin(p), c2 = Math.cos(q), s2 = Math.sin(q); if (!i) this.path.push([this.path.length ? 'L' : 'M', this.P(x + c1 * r, y + s1 * r)]); this.path.push(['C', this.P(x + c1 * r - s1 * k, y + s1 * r + c1 * k), this.P(x + c2 * r + s2 * k, y + s2 * r - c2 * k), this.P(x + c2 * r, y + s2 * r)]); } }
  arcTo(x1, y1, x2, y2, r) { const [x0, y0] = this.last, a = [x0 - x1, y0 - y1], b = [x2 - x1, y2 - y1], la = Math.hypot(...a) || 1, lb = Math.hypot(...b) || 1, cs = clamp((a[0] * b[0] + a[1] * b[1]) / la / lb, -1, 1), t = Math.min(r / Math.tan(Math.acos(cs) / 2) || 0, la, lb), p = [x1 + a[0] / la * t, y1 + a[1] / la * t], q = [x1 + b[0] / lb * t, y1 + b[1] / lb * t], k = .5523; this.lineTo(...p); this.bezierCurveTo(lerp(p[0], x1, k), lerp(p[1], y1, k), lerp(q[0], x1, k), lerp(q[1], y1, k), ...q); }
  emit(col, lw) { if (typeof col !== 'string') this.no('gradient'); const g = this.path; if (g.length && g.every(c => c[0] === 'R' || c[0] === 'E')) { for (const c of g) if (c[0] === 'R') this.put({ k: 'r', w: c[3], h: c[4], rad: c[5], m: c[6].translate(c[1], c[2]), col, lw }); else this.put({ k: 'e', w: 2 * c[3], h: 2 * c[3], m: c[4].translate(c[1] - c[3], c[2] - c[3]), col, lw }); return; } if (!g.length || g.some(c => c[0] === 'R' || c[0] === 'E')) this.no('path'); const v = [], ti = [], to = []; let closed = false; for (const c of g) { if (c[0] === 'M') { if (v.length) this.no('subpaths'); v.push(c[1]); ti.push([0, 0]); to.push([0, 0]); } else if (c[0] === 'L') { v.push(c[1]); ti.push([0, 0]); to.push([0, 0]); } else if (c[0] === 'C') { const p = v[v.length - 1]; to[to.length - 1] = [c[1][0] - p[0], c[1][1] - p[1]]; v.push(c[3]); ti.push([c[2][0] - c[3][0], c[2][1] - c[3][1]]); to.push([0, 0]); } else closed = true; } if (v.length > 90) this.no('long path'); this.put({ k: 'p', v, ti, to, closed, col, lw, m: new DOMMatrix() }); }
  fill(p) { if (p) this.no('path2d'); this.emit(this.st.fill, 0); } stroke(p) { if (p) this.no('path2d'); this.emit(this.st.stroke, this.st.lw); }
  clip() { const c = this.path[0]; if (this.path.length !== 1 || c[0] !== 'R') this.no('clip'); const m = c[6]; if (Math.abs(m.b) + Math.abs(m.c) > 1e-6) { this.st.clip = null; return; } this.st.clip = [m.a * c[1] + m.e, m.d * c[2] + m.f, m.a * c[3], m.d * c[4]]; }
}
// effects whose drawing has no live equivalent in After Effects: they travel as a finished clip with editable text
const NOREC = { flap: 1, relief: 1, dust: 1, typecraft: 1, vinyl: 1, drums: 1, decode: 1, 'v-focus': 1, 'v-giveway': 1, 'v-exchange': 1, 'v-emph': 1, 'v-ink': 1, 'v-tug': 1, 'v-anchor': 1, 'v-blocks': 1, 'v-serif': 1, 'v-table': 1, 'v-wave': 1, 'v-drum': 1, 'v-under': 1, 'v-cols': 1, 'v-globe': 1, 'v-weight': 1, 'v-sound': 1, 'v-range': 1, 'v-rings': 1, 'squash': 1, 'tracing': 1, 'infinity': 1, 'm-quarter': 1, 'pipes': 1, 'm-inside': 1, 'hilbert': 1, 'm-pills': 1, 'stroke': 1, 'm-module': 1, 'shatter': 1, 'lissajous': 1, 'm-res': 1, 'serpentine': 1, 'coaster': 1, 'stadium': 1, 'net': 1, 'knot': 1, 'compass': 1, 'sandfall': 1, 'links': 1, 'foldrib': 1, 'morph': 1, 'pendulum': 1 };
async function recordFx(S, fx, p, N, tick) {
  const frames = []; for (let i = 0; i <= N; i++) { if (i % 6 === 0) { if (tick && tick(i / N * .6) === false) return null; await nap(); } const r = new Recorder(S), t = i === N ? .99999 : i / N; r.translate(S.tx * S.w, S.ty * S.h); fx.draw(r, S, S.w, S.h, t, p, Math.min(S.w, S.h)); r.items.forEach((q, z) => q.z = z / r.items.length); frames.push(r.items); }
  // follow every mark from frame to frame: same content, nearest place
  const tracks = [], lim = Math.min(S.w, S.h) * .3; let live = new Map();
  frames.forEach((items, f) => { const by = new Map(); items.forEach(q => { q.key = q.k + (q.s || '') + (q.w && q.k === 't' ? q.w : '') + (q.lw ? 's' : '') + q.al + (q.k === 'p' ? q.closed : '') + (q.clip && fx.id !== 'boxes' ? q.clip.map(v => Math.round(v)).join() : ''); q.x = q.k === 'p' ? 0 : q.m.e; q.y = q.k === 'p' ? 0 : q.m.f; (by.get(q.key) || by.set(q.key, []).get(q.key)).push(q); }); const next = new Map();
    by.forEach((L, key) => { const T = live.get(key) || [], pairs = []; T.forEach((t, a) => L.forEach((q, b) => { const l = t.q[t.q.length - 1], l2 = t.q[t.q.length - 2] || l, d = Math.hypot(q.x - (2 * l.x - l2.x), q.y - (2 * l.y - l2.y)) + Math.abs(a - b) * .01 + (l.col === q.col ? 0 : 1) + Math.abs(l.o - q.o) * lim * .8; if (d < lim) pairs.push([d, a, b]); })); pairs.sort((u, v) => u[0] - v[0]); const ua = new Set(), ub = new Set(), out = []; for (const [, a, b] of pairs) { if (ua.has(a) || ub.has(b)) continue; ua.add(a); ub.add(b); T[a].q.push(L[b]); out[b] = T[a]; } L.forEach((q, b) => { if (!out[b]) { const t = { f0: f, q: [q] }; tracks.push(t); out[b] = t; } }); next.set(key, out); }); live = next; });
  return tracks;
}
let TOL = 1; // loosened for designs with very many layers
function thin(ts, vs, tol) { // keep only the keys a straight line cannot replace
  const dp = tol >= .1 ? 100 : 1e4, rd = v => Math.round(v * dp) / dp; tol *= TOL;
  const n = ts.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs(vs[i] - lerp(vs[a], vs[b], (ts[i] - ts[a]) / (ts[b] - ts[a]))); if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } } const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push([ts[i], rd(vs[i]), 3]); return o.length === 2 && Math.abs(o[0][1] - o[1][1]) <= tol ? o[0][1] : o;
}
function shadeOf(S, c) { if (typeof c !== 'string' || c[0] !== '#') return 1; const a = rgb(S.bg), b = rgb(S.fg), x = rgb(c), d = b.map((v, i) => v - a[i]), L = d.reduce((s, v) => s + v * v, 0) || 1, k = x.reduce((s, v, i) => s + (v - a[i]) * d[i], 0) / L, off = x.reduce((s, v, i) => s + Math.abs(v - a[i] - k * d[i]), 0); if (off < .03) return clamp(k); if (c.toLowerCase() === S.ac.toLowerCase()) return 'ac'; return c; }
function tracksToLayers(S, tracks, N, T) {
  const L = [], num = v => +v.toFixed(3); TOL = tracks.length > 250 ? 2.2 : tracks.length > 100 ? 1.4 : 1; tracks.forEach(t => t.z = t.q.reduce((s, q) => s + q.z, 0) / t.q.length); tracks.sort((a, b) => a.z - b.z);
  for (const t of tracks) {
    const q0 = t.q[0], ts = t.q.map((_, i) => num((t.f0 + i) / N * T)), len = t.q.length, io = { ...(t.f0 > 0 ? { i: ts[0] } : {}), ...(t.f0 + len - 1 < N ? { u: num(Math.min(T, ts[len - 1] + T / N)) } : {}) }; if (len < 2) continue;
    const cols = t.q.map(q => shadeOf(S, q.col)), col = cols.every(c => typeof c === 'number') ? thin(ts, cols, .012) : cols[0], o = thin(ts, t.q.map(q => q.o), .012), base = { col, o, bl: q0.bl, cp: q0.lw ? q0.cap : undefined, ...io };
    if (q0.k === 'p') { const pts = t.q.map(q => [q.v, q.ti, q.to]), same = pts.every(p => p[0].length === pts[0][0].length), step = Math.max(1, Math.round(len / 150)), R = a => a.map(p => p.map(v => Math.round(v * 10) / 10)), K = []; pts.forEach((p, i) => { if (i % step === 0 || i === len - 1) K.push([ts[i], R(p[0]), R(p[1]), R(p[2])]); }); L.push({ t: 'p', n: 'Line', ...base, pk: K, hold: same ? 0 : 1, cl: q0.closed ? 1 : 0, lw: num(q0.lw || 0), x: 0, y: 0 }); continue; }
    const pxs = t.q.map(q => q.px || 1).sort((a, b) => a - b), px = pxs[pxs.length >> 1], ws = q0.k === 't' ? [px] : [Math.max(...t.q.map(q => q.w)), Math.max(...t.q.map(q => q.h))]; let pr = 0, pf = 1; const D = t.q.map(q => { let { a, b, c, d, e, f } = q.m; if (q0.k === 't') { const s = q.px / px; a *= s; b *= s; c *= s; d *= s; } else { const u = q.w / (ws[0] || 1), v = q.h / (ws[1] || 1); a *= u; b *= u; c *= v; d *= v; } return { a, b, c, d, e, f }; });
    const skew = D.some(m => { const x = Math.hypot(m.a, m.b), y = Math.hypot(m.c, m.d); return x > .02 && y > .02 && Math.abs(m.a * m.c + m.b * m.d) / (x * y) > .02; }), txt = q0.k === 't' ? { t: 't', n: q0.s.slice(0, 40), s: q0.s, px: num(px), al: q0.al, trk: num(q0.trk || 0), fw: q0.w, lw: num((q0.lw || 0) * px / q0.px) } : { t: q0.k, n: q0.k === 'r' ? 'Box' : 'Disc', w: num(ws[0]), h: num(ws[1]), rad: num(q0.rad || 0), lw: num(q0.lw || 0) }, clip = q0.clip && t.q.every(q => q.clip && q.clip.every((v, i) => Math.abs(v - q0.clip[i]) < 1)) ? q0.clip.map(num) : undefined;
    const X = thin(ts, D.map(m => m.e), .3), Yk = thin(ts, D.map(m => m.f), .3), sg = v => v < 0 ? -1 : 1;
    if (!skew) { const rs = [], sx = [], sy = []; D.forEach(m => { const x = Math.hypot(m.a, m.b), det = m.a * m.d - m.b * m.c, y = x > 1e-6 ? det / x : Math.hypot(m.c, m.d); let r = Math.atan2(m.b, m.a) * 360 / TAU, X1 = x, Y1 = y; if (x < 1e-6) r = pr; let k = Math.round((pr - r) / 360); r += 360 * k; const r2 = r + (r < pr ? 180 : -180); if (Math.abs(r2 - pr) < Math.abs(r - pr) - 1 && rs.length) { r = r2; X1 = -x; Y1 = -y; } pr = r; rs.push(r); sx.push(X1); sy.push(Y1); }); L.push({ ...txt, ...base, x: X, y: Yk, r: thin(ts, rs, .12), sx: thin(ts, sx, .003), sy: thin(ts, sy, .003), clip }); }
    else { // a sheared letter: a scaled, turned parent and a turned child give exactly the same matrix
      const A = [], B = [], s1 = [], s2 = []; let pa = 0, pb = 0; D.forEach((m, i) => { const E = (m.a + m.d) / 2, F = (m.a - m.d) / 2, G = (m.b + m.c) / 2, H = (m.b - m.c) / 2, Q = Math.hypot(E, H), R = Math.hypot(F, G), a1 = Math.atan2(G, F), a2 = Math.atan2(H, E); let u = (a2 + a1) / 2 * 360 / TAU, v = (a2 - a1) / 2 * 360 / TAU, x = Q + R, y = Q - R; if (i) { let best = null; for (let k = -4; k <= 4; k++) for (let j = -4; j <= 4; j++) { const s = (k + j) % 2 === 0 ? 1 : -1; const uu = u + 180 * k, vv = v + 180 * j, d = Math.abs(uu - pa) + Math.abs(vv - pb) + (s < 0 ? 400 : 0); if (!best || d < best[0]) best = [d, uu, vv, s]; } u = best[1]; v = best[2]; if (best[3] < 0) { x = -x; y = -y; } } pa = u; pb = v; A.push(u); B.push(v); s1.push(x); s2.push(y); });
      L.push({ t: 'n', n: 'Slant ' + txt.n, x: X, y: Yk, r: thin(ts, A, .15), sx: thin(ts, s1, .004), sy: thin(ts, s2, .004), ...io }); L.push({ ...txt, ...base, x: 0, y: 0, r: thin(ts, B, .15), par: L.length - 1 }); }
  }
  return L;
}

/* ---------- systems: key for key ---------- */
const EI = { expo: 0, smooth: 1, out: 2, lin: 3, in: 4, hold: 'h' };
function sceneToLayers(S, sc, T) {
  const map = new Map(), L = [], K = v => Array.isArray(v) ? v.map(k => [+(k[0] * T).toFixed(4), typeof k[1] === 'number' ? +k[1].toFixed(4) : k[1], EI[k[2] || 'expo']]) : typeof v === 'number' ? +v.toFixed(4) : v, nz = v => Array.isArray(v) ? v.map(k => [k[0], Math.abs(k[1]) < .001 ? .001 : k[1], k[2]]) : v, need = new Set(sc.L.flatMap(l => [l.p, l.matte].filter(Boolean)));
  for (const l of sc.L) { if (l.k === 'n' && !need.has(l)) continue; const c = { t: l.k, n: l.k === 't' ? l.s.replace(/\s+/g, ' ').slice(0, 42) : { r: 'Block', e: 'Circle', n: 'Group' }[l.k], x: K(l.x), y: K(l.y), r: K(l.r || 0), sx: K(l.sx ?? 1), sy: K(l.sy ?? 1), o: K(l.o ?? 1), ax: +(l.ax || 0).toFixed(3), ay: +(l.ay || 0).toFixed(3), col: K(l.col ?? 1), par: l.p ? map.get(l.p) : undefined, mat: l.matte ? map.get(l.matte) : undefined, bl: l.blend, clip: l.clip && l.clip.map(v => +v.toFixed(2)), off: l.ghost ? 1 : undefined };
    if (l.k === 't') Object.assign(c, { s: l.s, px: +l.px.toFixed(3), al: l.al, trk: +l.track.toFixed(4), fw: l.weight, ff: l.font === S.font ? undefined : l.font, lead: l.lead, lw: l.stroke ? +l.stroke.toFixed(2) : 0 }); else if (l.k !== 'n') Object.assign(c, { w: +l.w.toFixed(2), h: +l.h.toFixed(2), rad: l.rad || 0, lw: l.stroke ? +l.stroke.toFixed(2) : 0 }); if (l.clip) { c.sx = nz(c.sx); c.sy = nz(c.sy); } map.set(l, L.length); L.push(c); }
  return L;
}

/* ---------- graphics card effects: type plus the closest built-in effects ---------- */
const kf = (T, ...v) => v.map(([t, x]) => [t * T, x, 1]), sinK = (T, a, c = 0) => [[0, c, 1], [T * .25, c + a, 1], [T * .75, c - a, 1], [T, c, 1]];
const RIG = {
  ripple: (S, p, T) => [['ADBE Ripple', { 1: 100, 2: [p.x * S.w, p.y * S.h], 4: 1 / T * 1, 5: S.w / p.f, 6: p.amp * S.w * 1.6 }]],
  swirl: (S, p, T) => [['ADBE Twirl', { 1: sinK(T, p.amt * 57.3), 2: p.r * 70, 3: [p.x * S.w, p.y * S.h] }]],
  bulge: (S, p, T) => [['ADBE Bulge', { 1: S.w * p.r * .6, 2: S.w * p.r * .6, 3: [S.w / 2, S.h / 2], 4: p.amp * 2 }]],
  lens: (S, p, T) => [['ADBE Bulge', { 1: S.w * p.r, 2: S.w * p.r, 3: [S.w / 2, S.h / 2], 4: p.mag * 2.4 }]],
  melt: (S, p, T) => [['ADBE Turbulent Displace', { 2: p.wob * 1600, 3: 120 / p.sc, 6: [[0, 0, 3], [T, 360, 3]] }], ['ADBE Gaussian Blur 2', { 1: S.w * .014 }], ['ADBE Simple Choker', { 2: 6 }]],
  weight: (S, p, T) => [['ADBE Simple Choker', { 2: [[0, -p.hi * S.w, 1], [T / 2, p.lo * S.w, 1], [T, -p.hi * S.w, 1]] }]],
  focus: (S, p, T) => [['ADBE Gaussian Blur 2', { 1: [[0, 0, 1], [T / 2, p.b * S.w, 1], [T, 0, 1]] }]],
  smear: (S, p, T) => [['ADBE Motion Blur', { 1: p.ang + 90, 2: [[0, p.len * 120, 1], [T / 2, p.len * 260, 1], [T, p.len * 120, 1]] }]],
  mosaic: (S, p, T) => [['ADBE Mosaic', { 1: [[0, p.n * 3, 'h'], [T / 4, p.n * 6, 'h'], [T / 2, p.n * 12, 'h'], [T * .75, p.n * 5, 'h']], 2: [[0, p.n * 4, 'h'], [T / 4, p.n * 8, 'h'], [T / 2, p.n * 15, 'h'], [T * .75, p.n * 6, 'h']], 3: 1 }]],
  mirror: (S, p, T) => [['CC Kaleida', { 1: [S.w / 2, S.h / 2], 2: 40 / p.z, 4: [[0, 0, 3], [T, 360, 3]] }]],
  rays: (S, p, T) => [['CC Light Rays', { 1: p.st * 60, 2: [[0, [S.w * .1, S.h / 2], 1], [T / 2, [S.w * .9, S.h / 2], 1], [T, [S.w * .1, S.h / 2], 1]], 3: 60 }]],
  mercury: () => [['ADBE Bevel Alpha', { 1: 18, 2: -45, 4: .9 }], ['CC Plastic', {}]], inflate: () => [['ADBE Bevel Alpha', { 1: 22, 2: -45, 4: .7 }], ['CC Plastic', {}]],
  flag: (S, p, T) => [['ADBE Wave Warp', { 2: p.amp * S.w * .16, 3: S.w / p.f / 1.6, 4: 90 + p.ang, 5: 1 / T }], ['ADBE Turbulent Displace', { 2: 30, 3: 160, 6: [[0, 0, 3], [T, 360, 3]] }]],
  carousel: (S, p, T) => [['CC Cylinder', { 1: 100 }]], globes: () => [['CC Sphere', {}]], slit: (S, p, T) => [['ADBE Twirl', { 1: 0 }]], flute: (S, p) => [['ADBE Wave Warp', { 1: 6, 2: 14, 3: S.w / p.n, 4: 90, 5: 0 }]]
};
delete RIG.slit;
function typeLayers(S) { // the headline as the effect lays it out
  const L = lines(S), n = L.length, W = S.w, H = S.h, k = Math.min(W, H), m = S.margin * k, iw = W - 2 * m, ih = H - 2 * m, cap = capR(S), mk1 = (s, o) => ({ t: 't', n: s, s, trk: S.track, fw: S.weight, col: 1, o: 1, r: 0, al: 'l', ...o });
  if (S.fit === 'fill') { const lh = ih / n, gap = clamp(S.lead - .85, 0, 1) * lh * .45; return L.map((s, i) => { const w = wid(S, s, 200) - S.track * 200; scratch.font = fnt(S, 200); const b = scratch.measureText(s), bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent; const sx = iw / w * S.size, sy = (lh - gap) / bh * S.size; return mk1(s, { px: 200, sx, sy, x: W / 2 + (m - W / 2) * S.size + S.tx * W, y: H / 2 + (m + i * lh + gap / 2 - H / 2) * S.size + b.actualBoundingBoxAscent * sy + S.ty * H }); }); }
  const mw = Math.max(...L.map(s => wid(S, s, 1) - S.track)), px = Math.min(iw / mw, ih / ((n - 1) * S.lead + cap)) * S.size, th = ((n - 1) * S.lead + cap) * px; return L.map((s, i) => mk1(s, { px, sx: 1, sy: 1, al: S.align === 'left' ? 'l' : S.align === 'right' ? 'r' : 'c', x: S.align === 'left' ? m : S.align === 'right' ? W - m : W / 2, y: H / 2 - th / 2 + cap * px + i * S.lead * px + S.ty * H }));
}

/* ---------- elements the person added ---------- */
function svgShape(d) { // path text -> list of {v,i,o,closed}
  const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0; const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g); let i = 0, cmd = ''; const nx = () => parseFloat(tk[i++]); const add = (px, py) => { cur.v.push([px, py]); cur.i.push([0, 0]); cur.o.push([0, 0]); x = px; y = py; }, curve = (a, b, c, e, px, py) => { cur.o[cur.o.length - 1] = [a - x, b - y]; add(px, py); cur.i[cur.i.length - 1] = [c - px, e - py]; };
  while (i < tk.length) { if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++]; const R = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = R ? x : 0, oy = R ? y : 0;
    if (C === 'M') { x = ox + nx(); y = oy + nx(); cur = { v: [], i: [], o: [], c: 0 }; out.push(cur); sx = x; sy = y; add(x, y); cmd = R ? 'l' : 'L'; } else if (C === 'L') add(ox + nx(), oy + nx()); else if (C === 'H') add(ox + nx(), y); else if (C === 'V') add(x, oy + nx()); else if (C === 'C') { const a = [ox + nx(), oy + nx(), ox + nx(), oy + nx(), ox + nx(), oy + nx()]; curve(...a); } else if (C === 'S') { const p = cur.i[cur.i.length - 1], a = [x - p[0], y - p[1], ox + nx(), oy + nx(), ox + nx(), oy + nx()]; curve(...a); }
    else if (C === 'A') { const rx = nx(); nx(); nx(); const la = nx(), sw = nx(), X = ox + nx(), Yy = oy + nx(), dx = (x - X) / 2, dy = (y - Yy) / 2, r = Math.max(rx, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)) / (Math.hypot(dx, dy) || 1), sg = la === sw ? -1 : 1, cx = (x + X) / 2 + sg * dy * h, cy = (y + Yy) / 2 - sg * dx * h; let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(Yy - cy, X - cx); if (sw && a1 <= a0 + 1e-9) a1 += TAU; if (!sw && a1 >= a0 - 1e-9) a1 -= TAU; const n = Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-6), D = (a1 - a0) / n, k = 4 / 3 * Math.tan(D / 4) * r; for (let q = 0; q < n; q++) { const p = a0 + q * D, z = p + D; curve(cx + r * Math.cos(p) - k * Math.sin(p), cy + r * Math.sin(p) + k * Math.cos(p), cx + r * Math.cos(z) + k * Math.sin(z), cy + r * Math.sin(z) - k * Math.cos(z), cx + r * Math.cos(z), cy + r * Math.sin(z)); } }
    else if (C === 'Z') { cur.c = 1; x = sx; y = sy; } else break; }
  return out;
}
function elLayers(S, files, native) {
  const k = Math.min(S.w, S.h), out = { back: [], front: [] }; if (S.els.some(e => !e.hide && hasMat(e))) return out; S.els.filter(e => !e.hide && (native || e.place !== 'fx')).forEach((e, z) => { const b = elBox(e, S.w, S.h), A = `2*Math.PI*time*${e.spd}/${S.dur}`, X = {}; if (e.anim === 'float') X.py = `value+Math.sin(${A})*${(k * .03).toFixed(1)}`; if (e.anim === 'spin') X.r = `value+time*360*${e.spd}/${S.dur}`; if (e.anim === 'swing') X.r = `value+Math.sin(${A})*20`; if (e.anim === 'pulse') X.s = `value*(1+0.14*Math.sin(${A}))`; if (e.anim === 'turn') X.s = `[value[0]*Math.cos(${A}),value[1]]`; if (e.anim === 'blink') X.o = `(time*${e.spd}/${S.dur})%1<0.5?value:0`; if (e.anim === 'orbit') { X.px = `value+Math.cos(${A})*${(k * .12).toFixed(1)}`; X.py = `value+Math.sin(${A})*${(k * .12).toFixed(1)}`; }
    const base = { x: b.x, y: b.y, r: e.r, o: e.o, col: shadeOf(S, e.col), bl: e.blend === 'source-over' ? undefined : e.blend, ex: X }, fl = e.flip ? -1 : 1; let l;
    if (e.type === 'shape') l = { ...base, t: 's', n: e.src, sh: svgShape(SHAPES[e.src] || SHAPES.Circle).map(p => ({ v: p.v, i: p.i, o: p.o, c: p.c })), ax: 50, ay: 50, sx: b.w / 100 * fl, sy: b.w / 100 }; else if (e.type === 'text') { const n = e.text.split('\n').length, px = b.h / n / 1.15; l = { ...base, t: 't', n: e.text.slice(0, 40), s: e.text, px, al: 'c', lead: 1.15, trk: e.track, fw: e.weight, ff: e.font, sx: fl, sy: 1, ax: 0, ay: (n - 1) * px * 1.15 / 2 - capR(textEl(e)) * px / 2 }; }
    else { const a = assets.get(e.src); if (!a) return; const w = Math.min(4096, Math.max(b.w * 2, 400)), c = mk(w, w * b.h / b.w), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a.img, 0, 0, c.width, c.height); const name = `element-${z + 1}.png`; files.push([name, c]); l = { ...base, col: e.tint ? base.col : undefined, t: 'i', n: a.name, file: name, ax: c.width / 2, ay: c.height / 2, sx: b.w / c.width * fl, sy: b.h / c.height }; }
    out[e.place === 'back' ? 'back' : 'front'].push(l); }); return out;
}

/* ---------- putting it together ---------- */
const PSW = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
function psNames(font, w) { const n = font.replace(/ /g, ''), h = { 300: 'Light', 400: '', 500: 'Medium', 600: 'Bold', 700: 'Bold' }, W = PSW[Math.round(w / 100) * 100] || 'Regular'; if (font === 'Helvetica') { const b = w >= 600; return ['HelveticaNeue' + (w < 350 ? '-Light' : w < 450 ? '' : w < 600 ? '-Medium' : '-Bold'), 'HelveticaNeueLTStd-' + (b ? 'Bd' : 'Roman'), 'Helvetica' + (b ? '-Bold' : ''), 'TeXGyreHeros-' + (b ? 'Bold' : 'Regular'), 'Arial-BoldMT', 'ArialMT'].filter(x => b || x !== 'Arial-BoldMT'); } if (font === 'Helvetica Condensed') return ['HelveticaNeue-CondensedBold', 'TeXGyreHerosCn-' + (w >= 600 ? 'Bold' : 'Regular'), 'ArialNarrow-Bold', 'Arial-BoldMT']; return [n + '-' + W, n + '-Regular', n, 'HelveticaNeue-Bold', 'ArialMT']; }
// 'native': every mark is a live layer. 'mixed': type and built-in effects, with a finished clip on top.
async function aePlan(S, tick) {
  const fx = byId[S.fx], T = S.dur / Math.max(1, Math.abs(S.speed)); let L = null, why = '';
  if (S.els.some(e => !e.hide && hasMat(e))) why = 'material'; // glass and metal bend what is behind them, so the whole design becomes a finished clip
  else if (fx.sys) L = sceneToLayers(S, scene(S), T);
  else if (fx.draw && !NOREC[fx.id]) { try { const p = {}; fx.params.forEach(d => p[d[0]] = valOf(S, d)); const N = Math.min(300, Math.max(24, Math.round(T * Math.min(30, S.fps)))); const tr = await recordFx(S, fx, p, N, tick); if (!tr) return null; L = tr.length > 900 ? null : tracksToLayers(S, tr, N, T); } catch (e) { if (!/^norec/.test(e.message)) throw e; why = e.message; } }
  if (L && S.speed < 0) L = L.map(l => { const o = { ...l }; for (const k of ['x', 'y', 'r', 'sx', 'sy', 'o', 'col']) if (Array.isArray(o[k])) o[k] = o[k].map((q, i, A) => [+(T - q[0]).toFixed(4), q[1], i ? A[i - 1][2] === 2 ? 4 : A[i - 1][2] === 4 ? 2 : A[i - 1][2] : 3]).reverse(); return o; });
  if (L) span(L, T); return { L, T, mode: L ? 'native' : 'mixed', why };
}
// every animated property is keyed from the first to the last moment, so repeating it repeats the whole loop
const span = (L, T) => { for (const l of L) for (const k of ['x', 'y', 'r', 'sx', 'sy', 'o', 'col']) { const v = l[k]; if (!Array.isArray(v)) continue; if (v[0][0] > 1e-4) v.unshift([0, v[0][1], 3]); const e = v[v.length - 1]; if (e[0] < T - 1e-4) { e[2] = 3; v.push([T, e[1], 3]); } else e[0] = T; } return L; };
function aeScript(S, plan, files, clip) {
  const fx = byId[S.fx], els = elLayers(S, files, !!plan.L), T = plan.T, hex = c => rgb(c).map(v => +v.toFixed(4)), p = {}; fx.params.forEach(d => p[d[0]] = valOf(S, d)); let L = plan.L || typeLayers(S);
  if (plan.L && fx.sys && (S.size !== 1 || S.tx || S.ty)) { const z = S.size, dx = S.w * (1 - z) / 2 + S.tx * S.w, dy = S.h * (1 - z) / 2 + S.ty * S.h; L = [{ t: 'n', n: 'Whole composition', x: dx, y: dy, sx: z, sy: z, r: 0, o: 1 }, ...L.map(l => ({ ...l, par: l.par == null ? 0 : l.par + 1, mat: l.mat == null ? undefined : l.mat + 1, clip: l.clip && [l.clip[0] * z + dx, l.clip[1] * z + dy, l.clip[2] * z, l.clip[3] * z] }))]; }
  const fonts = {}; [...L, ...els.back, ...els.front].forEach(l => { if (l.t === 't') { const k = (l.ff || S.font) + '|' + (l.fw || 700); fonts[k] = psNames(l.ff || S.font, l.fw || 700); l.fk = k; delete l.ff; } });
  const D = { name: S.name || fx.name, w: S.w, h: S.h, fps: S.fps, dur: S.dur, cyc: T, blur: S.mb, bg: hex(S.bg), fg: hex(S.fg), ac: hex(S.ac), clear: S.clear ? 1 : 0, grad: S.bgt === 'solid' ? 0 : S.bgt === 'linear' ? 1 : 2, bg2: hex(S.bg2), fonts, back: els.back, layers: L, front: els.front, rig: plan.L ? 0 : (RIG[fx.id] ? RIG[fx.id](S, p, T) : []), clip: clip || 0, grain: S.post.grain || 0, vig: S.post.vig || 0 };
  const js = JSON.stringify(D, (k, v) => v === undefined ? undefined : v).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return JSX.replace('/*DATA*/', () => js);
}
const JSX = `// Els Arlequins Typographic Studio, After Effects export
// How to use: unzip the folder, then in After Effects choose File > Scripts > Run Script File and pick this file.
// Everything below builds normal layers. Change the three colours on the CONTROLS layer to recolour the whole design.
(function () {
  var D = /*DATA*/;
  var LOOP = true;          // true: every animation repeats for as long as you make the composition
  var LINK_COLOURS = true;  // true: colours follow the CONTROLS layer
  var EASE = [[0.87, 0, 0.13, 1], [0.65, 0, 0.35, 1], [0.16, 1, 0.3, 1], [0, 0, 1, 1], [0.7, 0, 0.84, 0]];
  var notes = [], made = [], mattes = {}, fontFor = {}, comp, i;
  function note(s) { for (var n = 0; n < notes.length; n++) { if (notes[n] === s) { return; } } notes.push(s); }
  function isKeys(v) { return v instanceof Array && v.length > 0 && v[0] instanceof Array; }

  // keyframes: [time, value, easing to the next key]
  function setKeys(prop, keys, mul, dims, loop) {
    var ts = [], vs = [], n = keys.length, a, k, v, one;
    for (k = 0; k < n; k++) { v = keys[k][1]; ts.push(keys[k][0]); if (v instanceof Array) { one = []; for (a = 0; a < v.length; a++) { one.push(v[a] * mul); } vs.push(one); } else { vs.push(v * mul); } }
    prop.setValuesAtTimes(ts, vs);
    var cnt = prop.numKeys;
    function speed(k0, k1, ratio, d) { var x = vs[k1], y = vs[k0], dt = ts[k1] - ts[k0]; if (dt <= 0) { return 0; } return ((x instanceof Array ? x[d] : x) - (y instanceof Array ? y[d] : y)) / dt * ratio; }
    for (k = 0; k < n && k < cnt; k++) {
      var pe = k > 0 ? keys[k - 1][2] : 3, ne = k < n - 1 ? keys[k][2] : 3, inE = [], outE = [], d, e;
      for (d = 0; d < dims; d++) {
        if (k > 0 && typeof pe === "number") { e = EASE[pe]; inE.push(new KeyframeEase(speed(k - 1, k, (1 - e[3]) / Math.max(0.001, 1 - e[2]), d), Math.max(0.1, Math.min(100, (1 - e[2]) * 100)))); } else { inE.push(new KeyframeEase(0, 33)); }
        if (k < n - 1 && typeof ne === "number") { e = EASE[ne]; outE.push(new KeyframeEase(speed(k, k + 1, e[1] / Math.max(0.001, e[0]), d), Math.max(0.1, Math.min(100, e[0] * 100)))); } else { outE.push(new KeyframeEase(0, 33)); }
      }
      var B = KeyframeInterpolationType.BEZIER, Li = KeyframeInterpolationType.LINEAR, H = KeyframeInterpolationType.HOLD;
      var it = pe === "h" ? H : pe === 3 ? Li : B, ot = ne === "h" ? H : ne === 3 ? Li : B;
      if (it === B || ot === B) { prop.setTemporalEaseAtKey(k + 1, inE, outE); }
      prop.setInterpolationTypeAtKey(k + 1, it, ot);
    }
    if (loop && LOOP && n > 1 && prop.canSetExpression) { prop.expression = 'loopOut("cycle")'; }
  }
  function setProp(prop, v, mul, loop) { if (isKeys(v)) { setKeys(prop, v, mul, 1, loop); } else { prop.setValue(v * mul); } }
  function sameTimes(a, b) { if (a.length !== b.length) { return false; } for (var k = 0; k < a.length; k++) { if (Math.abs(a[k][0] - b[k][0]) > 0.0005 || a[k][2] !== b[k][2]) { return false; } } return true; }

  function pickFont(list) {
    var k, t, sp, td, f;
    for (k = 0; k < list.length; k++) {
      try { if (app.fonts && app.fonts.getFontsByPostScriptName) { f = app.fonts.getFontsByPostScriptName(list[k]); if (f && f.length) { return list[k]; } continue; } } catch (e1) { }
      try { t = comp.layers.addText("a"); sp = t.property("ADBE Text Properties").property("ADBE Text Document"); td = sp.value; td.font = list[k]; sp.setValue(td); f = sp.value.font; t.remove(); if (f === list[k]) { return list[k]; } } catch (e2) { try { t.remove(); } catch (e3) { } }
    }
    return list[0];
  }

  function control(layer, name, matchName, value) { var fx = layer.property("ADBE Effect Parade").addProperty(matchName); fx.name = name; fx.property(1).setValue(value); return layer.property("ADBE Effect Parade").property(name); }
  function shade(k) { var o = [], c; for (c = 0; c < 3; c++) { o.push(D.bg[c] + (D.fg[c] - D.bg[c]) * k); } return o; }
  function hex(s) { return [parseInt(s.substr(1, 2), 16) / 255, parseInt(s.substr(3, 2), 16) / 255, parseInt(s.substr(5, 2), 16) / 255]; }
  function plain(col) { if (col === "ac") { return D.ac; } if (typeof col === "string") { return hex(col); } if (isKeys(col)) { return shade(typeof col[0][1] === "number" ? col[0][1] : 1); } return shade(typeof col === "number" ? col : 1); }
  function colour(layer, col) {
    if (col === undefined || col === null) { return; }
    var fx = layer.property("ADBE Effect Parade").addProperty("ADBE Fill"), p = null, k, c = plain(col), head = 'var c = thisComp.layer("CONTROLS"); ';
    fx.name = "Colour"; for (k = 1; k <= fx.numProperties; k++) { if (fx.property(k).propertyValueType === PropertyValueType.COLOR) { p = fx.property(k); break; } }
    if (!p) { note("Fill effect not available"); return; }
    p.setValue([c[0], c[1], c[2], 1]);
    if (typeof col === "string" && col !== "ac") { return; }
    if (isKeys(col)) {
      control(layer, "Shade", "ADBE Slider Control", 100); setKeys(layer.property("ADBE Effect Parade").property("Shade").property(1), col, 100, 1, true);
      p = layer.property("ADBE Effect Parade").property("Colour"); for (k = 1; k <= p.numProperties; k++) { if (p.property(k).propertyValueType === PropertyValueType.COLOR) { p = p.property(k); break; } }
      p.expression = head + 'linear(effect("Shade")(1), 0, 100, c.effect("Background")(1), c.effect("Main")(1))'; return;
    }
    if (!LINK_COLOURS) { return; }
    if (col === "ac") { p.expression = head + 'c.effect("Accent")(1)'; } else if (col >= 1) { p.expression = head + 'c.effect("Main")(1)'; } else if (col <= 0) { p.expression = head + 'c.effect("Background")(1)'; } else { p.expression = head + 'linear(' + col + ', 0, 1, c.effect("Background")(1), c.effect("Main")(1))'; }
  }

  function transform(layer, L, grow) {
    var g = layer.property("ADBE Transform Group"), pos = g.property("ADBE Position"), sc = g.property("ADBE Scale"), sx = L.sx === undefined ? 1 : L.sx, sy = L.sy === undefined ? 1 : L.sy, m = 100 * grow, k, v;
    g.property("ADBE Anchor Point").setValue([(L.ax || 0) / grow, (L.ay || 0) / grow]);
    if (isKeys(L.x) || isKeys(L.y)) { pos.dimensionsSeparated = true; setProp(g.property("ADBE Position_0"), L.x, 1, true); setProp(g.property("ADBE Position_1"), L.y, 1, true); } else { pos.setValue([L.x, L.y]); }
    if (!isKeys(sx) && !isKeys(sy)) { sc.setValue([sx * m, sy * m]); }
    else if (isKeys(sx) && isKeys(sy) && !sameTimes(sx, sy)) {
      control(layer, "Scale X", "ADBE Slider Control", 100); setKeys(layer.property("ADBE Effect Parade").property("Scale X").property(1), sx, m, 1, true);
      control(layer, "Scale Y", "ADBE Slider Control", 100); setKeys(layer.property("ADBE Effect Parade").property("Scale Y").property(1), sy, m, 1, true);
      sc.expression = '[effect("Scale X")(1), effect("Scale Y")(1)]';
    } else { var base = isKeys(sx) ? sx : sy, both = []; for (k = 0; k < base.length; k++) { v = [isKeys(sx) ? sx[k][1] : sx, isKeys(sy) ? sy[k][1] : sy, 1 / grow]; both.push([base[k][0], v, base[k][2]]); } setKeys(sc, both, m, sc.propertyValueType === PropertyValueType.TwoD ? 2 : 3, true); }
    if (L.r) { setProp(g.property("ADBE Rotate Z"), L.r, 1, false); if (isKeys(L.r) && LOOP) { g.property("ADBE Rotate Z").expression = 'loopOut("offset")'; } }
    if (L.o !== undefined && L.o !== 1) { setProp(g.property("ADBE Opacity"), L.o, 100, true); }
    if (L.ex) { if (L.ex.px || L.ex.py) { pos.dimensionsSeparated = true; if (L.ex.px) { g.property("ADBE Position_0").expression = L.ex.px; } if (L.ex.py) { g.property("ADBE Position_1").expression = L.ex.py; } } if (L.ex.r) { g.property("ADBE Rotate Z").expression = L.ex.r; } if (L.ex.s) { sc.expression = L.ex.s; } if (L.ex.o) { g.property("ADBE Opacity").expression = L.ex.o; } }
  }
  // a window fixed to the frame: the mask is redrawn from composition space, whatever the layer does
  function windowMask(layer, c) {
    var m = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), s = new Shape(), p = m.property("ADBE Mask Shape"); m.name = "Window";
    s.vertices = [[c[0], c[1]], [c[0] + c[2], c[1]], [c[0] + c[2], c[1] + c[3]], [c[0], c[1] + c[3]]]; s.closed = true; p.setValue(s);
    p.expression = "var x = " + c[0] + ", y = " + c[1] + ", w = " + c[2] + ", h = " + c[3] + ";\\nvar a = fromComp([x, y]), b = fromComp([x + w, y]), c = fromComp([x + w, y + h]), d = fromComp([x, y + h]);\\ncreatePath([[a[0], a[1]], [b[0], b[1]], [c[0], c[1]], [d[0], d[1]]], [], [], true);";
  }
  function paint(vec, L) { var f; if (L.lw) { f = vec.addProperty("ADBE Vector Graphic - Stroke"); f.property("ADBE Vector Stroke Width").setValue(L.lw); f.property("ADBE Vector Stroke Color").setValue([1, 1, 1, 1]); try { f.property("ADBE Vector Stroke Line Cap").setValue(L.cp || 1); f.property("ADBE Vector Stroke Line Join").setValue(L.cp || 1); } catch (e12) { } } else { f = vec.addProperty("ADBE Vector Graphic - Fill"); f.property("ADBE Vector Fill Color").setValue([1, 1, 1, 1]); } }
  function group(layer) { return layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group"); }

  function build(L) {
    var layer, grow = 1, sp, td, vec, p, k, s, q;
    if (L.t === "n") { layer = comp.layers.addNull(D.dur); }
    else if (L.t === "t") {
      grow = L.px > 1200 ? Math.ceil(L.px / 1200) : 1; layer = comp.layers.addText("x"); sp = layer.property("ADBE Text Properties").property("ADBE Text Document"); td = sp.value; try { td.resetCharStyle(); } catch (e) { }
      td.text = L.s.split("\\n").join("\\r"); td.font = fontFor[L.fk]; td.fontSize = L.px / grow; td.tracking = Math.round((L.trk || 0) * 1000); td.justification = L.al === "c" ? ParagraphJustification.CENTER_JUSTIFY : L.al === "r" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
      if (L.lw) { td.applyFill = false; td.applyStroke = true; td.strokeColor = plain(L.col); td.strokeWidth = L.lw / grow; } else { td.applyStroke = false; td.applyFill = true; td.fillColor = plain(L.col); }
      try { td.leading = L.px / grow * (L.lead || 1.2); } catch (e4) { } sp.setValue(td);
    } else if (L.t === "i") { try { layer = comp.layers.add(app.project.importFile(new ImportOptions(new File(folder.fsName + "/footage/" + L.file)))); } catch (e5) { note("Could not find footage/" + L.file + ". Keep the script inside its unzipped folder."); return null; } }
    else {
      layer = comp.layers.addShape(); vec = group(layer);
      if (L.t === "r") { p = vec.addProperty("ADBE Vector Shape - Rect"); p.property("ADBE Vector Rect Size").setValue([L.w, L.h]); p.property("ADBE Vector Rect Position").setValue([L.w / 2, L.h / 2]); if (L.rad) { p.property("ADBE Vector Rect Roundness").setValue(L.rad); } paint(vec, L); }
      else if (L.t === "e") { p = vec.addProperty("ADBE Vector Shape - Ellipse"); p.property("ADBE Vector Ellipse Size").setValue([L.w, L.h]); p.property("ADBE Vector Ellipse Position").setValue([L.w / 2, L.h / 2]); paint(vec, L); }
      else if (L.t === "s") { for (k = 0; k < L.sh.length; k++) { p = vec.addProperty("ADBE Vector Shape - Group"); s = new Shape(); s.vertices = L.sh[k].v; s.inTangents = L.sh[k].i; s.outTangents = L.sh[k].o; s.closed = true; p.property("ADBE Vector Shape").setValue(s); } p = vec.addProperty("ADBE Vector Graphic - Fill"); p.property("ADBE Vector Fill Color").setValue([1, 1, 1, 1]); try { p.property("ADBE Vector Fill Rule").setValue(2); } catch (e6) { } }
      else if (L.t === "p") { p = vec.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape"); var ts = [], ss = []; for (k = 0; k < L.pk.length; k++) { q = L.pk[k]; s = new Shape(); s.vertices = q[1]; s.inTangents = q[2]; s.outTangents = q[3]; s.closed = !!L.cl; ts.push(q[0]); ss.push(s); } p.setValuesAtTimes(ts, ss); for (k = 1; k <= p.numKeys; k++) { p.setInterpolationTypeAtKey(k, L.hold ? KeyframeInterpolationType.HOLD : KeyframeInterpolationType.LINEAR, L.hold ? KeyframeInterpolationType.HOLD : KeyframeInterpolationType.LINEAR); } if (LOOP) { p.expression = 'loopOut("cycle")'; } paint(vec, L); }
    }
    try { layer.name = L.n || "Layer"; } catch (e7) { }
    if (L.i !== undefined) { layer.inPoint = L.i; } if (L.u !== undefined) { layer.outPoint = L.u; }
    if (L.par !== undefined && L.par !== null && made[L.par]) { layer.setParentWithJump(made[L.par]); }
    transform(layer, L, grow); if (L.t !== "n") { colour(layer, L.col); }
    if (L.clip) { windowMask(layer, L.clip); }
    if (L.bl) { var bm = { difference: BlendingMode.DIFFERENCE, multiply: BlendingMode.MULTIPLY, screen: BlendingMode.SCREEN, overlay: BlendingMode.OVERLAY, exclusion: BlendingMode.EXCLUSION, lighten: BlendingMode.LIGHTEN, darken: BlendingMode.DARKEN, "color-dodge": BlendingMode.COLOR_DODGE, "hard-light": BlendingMode.HARD_LIGHT }[L.bl]; if (bm !== undefined) { layer.blendingMode = bm; } }
    if (L.off) { layer.enabled = false; } if (L.t !== "n" && D.blur > 0) { layer.motionBlur = true; }
    return layer;
  }
  // text cut out by a moving block: a hidden copy of the block is the track matte
  function matte(layer, idx) {
    var src = made[idx], m; if (!src) { return; }
    if (layer.setTrackMatte) { if (!mattes[idx]) { m = src.duplicate(); m.name = src.name + " (matte)"; m.enabled = false; mattes[idx] = m; } layer.setTrackMatte(mattes[idx], TrackMatteType.ALPHA); }
    else { m = src.duplicate(); m.name = src.name + " (matte)"; m.enabled = true; m.moveBefore(layer); layer.trackMatteType = TrackMatteType.ALPHA; }
  }
  function applyRig(layer) {
    var r, fx, key, p, v; for (r = 0; r < D.rig.length; r++) { try { fx = layer.property("ADBE Effect Parade").addProperty(D.rig[r][0]); for (key in D.rig[r][1]) { if (D.rig[r][1].hasOwnProperty(key)) { try { p = fx.property(parseInt(key, 10)); v = D.rig[r][1][key]; if (isKeys(v)) { setKeys(p, v, 1, 1, true); } else { p.setValue(v); } } catch (e) { note(D.rig[r][0] + ": setting " + key + " was left at its default"); } } } } catch (e2) { note("The effect " + D.rig[r][0] + " is not available in this version"); } }
  }

  var folder = null; try { folder = new File($.fileName).parent; } catch (e8) { }
  app.beginUndoGroup("Els Arlequins: " + D.name);
  try {
    if (!app.project) { app.newProject(); }
    comp = app.project.items.addComp(D.name, D.w, D.h, 1, D.dur, D.fps); comp.bgColor = D.bg;
    if (D.blur > 0) { comp.motionBlur = true; comp.shutterAngle = Math.round(360 * D.blur); comp.shutterPhase = -Math.round(180 * D.blur); }
    var ctl = comp.layers.addNull(D.dur); ctl.name = "CONTROLS"; ctl.enabled = false;
    control(ctl, "Background", "ADBE Color Control", [D.bg[0], D.bg[1], D.bg[2], 1]); control(ctl, "Main", "ADBE Color Control", [D.fg[0], D.fg[1], D.fg[2], 1]); control(ctl, "Accent", "ADBE Color Control", [D.ac[0], D.ac[1], D.ac[2], 1]);
    for (i in D.fonts) { if (D.fonts.hasOwnProperty(i)) { fontFor[i] = pickFont(D.fonts[i]); if (fontFor[i] !== D.fonts[i][0]) { note("Font: " + D.fonts[i][0] + " is not installed, used " + fontFor[i]); } } }
    if (!D.clear) { var bg = comp.layers.addSolid(D.bg, "BACKGROUND", D.w, D.h, 1, D.dur); if (D.grad) { try { var rp = bg.property("ADBE Effect Parade").addProperty("ADBE Ramp"); rp.property(1).setValue(D.grad === 1 ? [D.w / 2, 0] : [D.w / 2, D.h / 2]); rp.property(2).setValue([D[D.grad === 1 ? "bg" : "bg2"][0], D[D.grad === 1 ? "bg" : "bg2"][1], D[D.grad === 1 ? "bg" : "bg2"][2], 1]); rp.property(3).setValue([D.w / 2, D.h]); rp.property(4).setValue([D[D.grad === 1 ? "bg2" : "bg"][0], D[D.grad === 1 ? "bg2" : "bg"][1], D[D.grad === 1 ? "bg2" : "bg"][2], 1]); rp.property(5).setValue(D.grad); } catch (e9) { } } else { colour(bg, 0); } }
    for (i = 0; i < D.back.length; i++) { build(D.back[i]); }
    if (D.rig) {
      var main = comp, inner = app.project.items.addComp(D.name + " TYPE (edit me)", D.w, D.h, 1, D.dur, D.fps); comp = inner; var c2 = ctl; LINK_COLOURS = false;
      for (i = 0; i < D.layers.length; i++) { made[i] = build(D.layers[i]); } comp = main; LINK_COLOURS = true;
      var tl = comp.layers.add(inner); tl.name = "TYPE with effects"; colour(tl, 1); applyRig(tl);
      if (D.clip && folder) { try { var ft = app.project.importFile(new ImportOptions(new File(folder.fsName + "/footage/" + D.clip))); var cl = comp.layers.add(ft); cl.name = "FINISHED RENDER"; cl.property("ADBE Transform Group").property("ADBE Scale").setValue([100 * D.w / ft.width, 100 * D.h / ft.height]); tl.enabled = false; note("After Effects has no direct equivalent of this effect. FINISHED RENDER is the exact look. TYPE with effects holds the words as live text: switch its eye on to work with it."); } catch (e10) { note("Could not find footage/" + D.clip + ". Keep the script inside its unzipped folder."); } }
    } else {
      for (i = 0; i < D.layers.length; i++) { made[i] = build(D.layers[i]); }
      for (i = 0; i < D.layers.length; i++) { if (D.layers[i].mat !== undefined && D.layers[i].mat !== null && made[i]) { matte(made[i], D.layers[i].mat); } }
    }
    for (i = 0; i < D.front.length; i++) { build(D.front[i]); }
    ctl.moveToBeginning();
    if (D.grain > 0) { var gr = comp.layers.addSolid([0.5, 0.5, 0.5], "GRAIN", D.w, D.h, 1, D.dur); gr.adjustmentLayer = true; try { gr.property("ADBE Effect Parade").addProperty("ADBE Noise").property(1).setValue(D.grain * 22); } catch (e11) { note("Noise effect not available"); } ctl.moveToBeginning(); }
    comp.openInViewer();
  } catch (err) { note("Stopped at: " + err.toString() + (err.line ? " (line " + err.line + ")" : "")); }
  app.endUndoGroup();
  if (notes.length) { alert(D.name + "\\n\\n" + notes.join("\\n")); }
})();
`;
const README = (S, plan, clip) => `${S.name || 'Design'}\nMade with Els Arlequins Typographic Studio\n\n1. Unzip this folder and keep its contents together.\n2. In After Effects choose File > Scripts > Run Script File.\n3. Pick the .jsx file. A new composition appears.\n\nWhat you get\n${plan.L ? `- ${plan.L.length} live layers: text you can retype, shapes, eased keyframes.\n- CONTROLS holds the three colours of the design. Change one and everything follows.\n- Animations loop for as long as you make the composition. To switch that off, set LOOP to false at the top of the script.` : `- TYPE (edit me): the words as live text.\n- TYPE with effects: the same words${RIG[S.fx] ? ", with After Effects' closest built-in effects" : ', ready for your own effects'}.\n- FINISHED RENDER: the exact look, as video.`}\n\nFont\nThe script looks for ${Object.values({ a: psNames(S.font, S.weight) })[0].slice(0, 3).join(', ')}. If it uses another font it tells you which.\n\nRequires After Effects CC 2018 or later.\n`;
async function exportAE(S, o, tick) {
  const plan = await aePlan(S, v => { tick(v); return !o.stop(); }); if (!plan) return null; const files = [], enc = new TextEncoder(), base = (S.name || 'design').normalize('NFKD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'design', out = []; let clip = '';
  if (!plan.L) { const b = S.clear ? null : await exportVideo(plan.why === 'material' ? S : { ...S, els: S.els.filter(e => e.place === 'fx'), bgi: null }, { ...o, size: 1080, loops: 1, quality: 2, fps: S.fps }, tick).catch(() => null); if (o.stop()) return null; if (b) { clip = base + '.mp4'; out.push([`${base}/footage/${clip}`, new Uint8Array(await b.arrayBuffer())]); } else { const n = Math.round(S.dur * S.fps), cv = mk(...outSize(S, 1080)); render(cv, S, .3, cv.width, cv.height, 900); clip = base + '.png'; out.push([`${base}/footage/${clip}`, new Uint8Array(await (await toBlob(cv, 'image/png')).arrayBuffer())]); } }
  const js = aeScript(S, plan, files, clip); for (const [n, c] of files) out.push([`${base}/footage/${n}`, new Uint8Array(await (await toBlob(c, 'image/png')).arrayBuffer())]);
  out.unshift([`${base}/${base}.jsx`, enc.encode(js)], [`${base}/READ ME.txt`, enc.encode(README(S, plan, clip))]); return zip(out);
}
