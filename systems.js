// Typographic systems: full compositions described as layers with eased keyframes.
// The canvas draws them and ae.js turns the same data into After Effects layers, so both show the same thing.
// Units are the pixels of the frame (S.w x S.h). A property is a number or a list of keys [time 0..1, value, easing to the next key].
// Colour: 0 = background, 1 = main, anything between is a shade, 'ac' = accent.
const EZ = { expo: [.87, 0, .13, 1], smooth: [.65, 0, .35, 1], out: [.16, 1, .3, 1], in: [.7, 0, .84, 0], lin: [0, 0, 1, 1] }, EZN = ['expo', 'smooth', 'out', 'lin'];
function bez([a, b, c, d], x) { if (x <= 0) return 0; if (x >= 1) return 1; if (a === b && c === d) return x; let lo = 0, hi = 1, s = x; for (let i = 0; i < 24; i++) { const q = 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * c + s * s * s; if (Math.abs(q - x) < 1e-6) break; q < x ? lo = s : hi = s; s = (lo + hi) / 2; } return 3 * (1 - s) * (1 - s) * s * b + 3 * (1 - s) * s * s * d + s * s * s; }
function ev(v, t) { if (!Array.isArray(v)) return v; if (t <= v[0][0]) return v[0][1]; for (let i = 0; i < v.length - 1; i++) { const a = v[i], b = v[i + 1]; if (t < b[0]) return a[2] === 'hold' || typeof a[1] !== 'number' ? a[1] : lerp(a[1], b[1], bez(EZ[a[2] || 'expo'], (t - a[0]) / (b[0] - a[0] || 1))); } return v[v.length - 1][1]; }

class Sheet {
  constructor(S, p) {
    this.S = S; this.p = p; this.w = S.w; this.h = S.h; this.k = Math.min(S.w, S.h); this.m = p.mg * this.k; this.L = []; this.cap = p.cap * this.k; this.ln = Math.max(.5, p.ln * this.k / 1000); this.e = EZN[p.ez]; this.cr = capR(S);
    this.H = lines(S); this.words = wordsOf(S); if (!this.words.length) this.words = [' ']; this.sub = (S.sub || '').trim(); this.body = (S.body || '').replace(/\s+/g, ' ').trim(); this.meta = cas(S, S.meta || '').split('\n').map(x => x.trim()).filter(Boolean); if (!this.meta.length) this.meta = ['—'];
    this.iw = this.w - 2 * this.m; this.ih = this.h - 2 * this.m; this.long = this.H.reduce((a, b) => this.wd(a, 1) > this.wd(b, 1) ? a : b);
  }
  M(i) { const n = this.meta.length; return this.meta[((i % n) + n) % n]; }
  st(o = {}) { return { font: o.font || (o.small && this.S.font2) || this.S.font, weight: o.w || this.S.weight, track: o.tr ?? (o.small ? 0 : this.S.track - .035) }; }
  wd(s, px, o) { const f = this.st(o); return Math.max(...String(s).split('\n').map(l => wid(f, l, px) - f.track * px)); }
  caps(o) { return o && (o.font || o.small || o.w) ? capR(this.st(o)) : this.cr; }
  fit(s, w, h = 1e9, o) { return Math.min(w / this.wd(s, 1, o), h / this.caps(o)); }
  wrap(s, w, px, o) { const out = []; let l = ''; for (const q of String(s).split(/\s+/)) { const n = l ? l + ' ' + q : q; if (l && this.wd(n, px, o) > w) { out.push(l); l = q; } else l = n; } if (l) out.push(l); return out; }
  add(o) { o.i = this.L.length; this.L.push(o); return o; }
  // text; y is the baseline of the first line, or the top of its capitals with top: true
  T(s, x, y, px, o = {}) { if (o.top) y += this.caps(o) * px; return this.add({ k: 't', s: String(s), px, al: 'l', lead: 1.22, col: 1, ...o, x: o.X || x, y: o.Y || y, y0: y, ...this.st(o) }); }
  s(s, x, y, o = {}) { return this.T(s, x, y, (o.q || 1) * this.cap, { small: 1, w: 400, top: 1, ...o }); } // running text
  R(x, y, w, h, o = {}) { const f = o.from || 'l', ax = /l/.test(f) ? 0 : /r/.test(f) ? w : w / 2, ay = /t/.test(f) ? 0 : /b/.test(f) ? h : h / 2; return this.add({ k: 'r', w, h, ax, ay, col: 1, ...o, x: o.X || x + ax, y: o.Y || y + ay }); }
  C(x, y, r, o = {}) { return this.add({ k: 'e', w: 2 * r, h: 2 * r, ax: r, ay: r, col: 1, ...o, x: o.X || x, y: o.Y || y }); }
  N(o = {}) { return this.add({ k: 'n', x: 0, y: 0, ...o }); }
  hl(y, o = {}) { return this.R(o.x0 ?? this.m, y - this.ln / 2, o.len ?? this.iw, this.ln, o); }
  vl(x, o = {}) { return this.R(x - this.ln / 2, o.y0 ?? this.m, this.ln, o.len ?? this.ih, { from: 'ct', ...o }); }
  // rests on each value in turn and returns to the first; d (0..1) places the move inside the stagger
  seq(v, d = 0, e = this.e) { const n = v.length; if (v.every(x => x === v[0])) return v[0]; const g = 1 / n, tl = g * this.p.tr * (1 - this.p.st * .6), sp = g * this.p.tr * this.p.st * .6, k = [[0, v[0], e]]; for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n]; if (a === b) continue; const s = (i + 1) * g - tl - sp + clamp(d) * sp; k.push([s, a, e], [s + tl, b, e]); } if (k[1][0] < 1e-6) k.shift(); return k; }
  // arrives, rests, leaves
  io(a, b, c = a, d = 0) { const q = .5 * this.p.tr, tl = q * (1 - this.p.st * .7), sp = q - tl, u = clamp(d) * sp; const ks = [[0, a], [u, a, this.e === 'expo' ? 'out' : this.e], [u + tl, b, 'expo'], [1 - q + u, b, this.e === 'expo' ? 'in' : this.e], [1 - q + u + tl, c], [1, c]]; return ks.filter((x, i) => !i || x[0] > ks[i - 1][0] + 1e-6 || (ks[i] = x, false)); }
  // item i of n in a rolling window: comes up from `dn`, rests, leaves to `up`, then jumps back unseen
  roll(i, n, mid, up, dn, d = 0) { if (n < 2) return mid; const g = 1 / n, tl = g * this.p.tr * (1 - this.p.st * .6), sp = g * this.p.tr * this.p.st * .6, st = k => (k + 1) * g - tl - sp + clamp(d) * sp, e = this.e, x = st(i); if (i === 0) { const a = st(n - 1); return [[0, mid, e], [x, mid, e], [x + tl, up, 'hold'], [Math.max(a - .004, x + tl + .001), dn, 'hold'], [a, dn, e], [a + tl, mid]]; } const a = st(i - 1); return [[0, dn, 'hold'], [a, dn, e], [a + tl, mid, e], [x, mid, e], [x + tl, up, 'hold'], ...(x + tl < .9995 ? [[1, dn]] : [])]; }
  run(a, b, e = 'lin') { return [[0, a, e], [1, b]]; }
  // one line of text rising through a fixed window
  rise(s, x, y, px, o = {}) { const top = y - px * .98 * (o.small ? .9 : 1), hh = px * 1.24; return this.T(s, x, y, px, { ...o, clip: [o.cx ?? -this.w, top, o.cw ?? this.w * 3, hh], Y: this.io(y + hh, y, y - hh, o.d || 0) }); }
}
const COMMON_P = [['tr', 'Move time', .1, 1, .01, .62], ['st', 'Stagger', 0, 1, .01, .55], ['sz', 'Headline size', .3, 2, .01, 1], ['cap', 'Small text', .008, .05, .0005, .0195], ['mg', 'Margin', 0, .16, .001, .052], ['ln', 'Line weight', 0, 12, .1, 1.6], ['ez', 'Easing', ['Expo', 'Smooth', 'Snap', 'Linear'], 0]];
const COMMON_PRE = [['Standard', {}], ['Quick cuts', { tr: .28, st: .8 }], ['Slow and smooth', { tr: 1, ez: 1, st: .3 }], ['Loud', { sz: 1.25, mg: .03, cap: .024 }], ['Quiet', { sz: .7, cap: .016, mg: .08 }]];
const scenes = new Map();
function scene(S) {
  const fx = byId[S.fx], p = {}; fx.params.forEach(d => p[d[0]] = valOf(S, d));
  const key = JSON.stringify([S.fx, S.text, S.sub, S.body, S.meta, S.font, S.font2, S.weight, S.track, S.caps, S.w, S.h, S.seed, p, fv(S)]); if (scenes.has(key)) return scenes.get(key);
  const q = new Sheet(S, p); fx.sys(q, p, S); const r = { L: q.L, w: S.w, h: S.h }; if (scenes.size > 90) scenes.delete(scenes.keys().next().value); scenes.set(key, r); return r;
}
const colOf = (S, v) => v === 'ac' ? S.ac : v >= 1 ? S.fg : v <= 0 ? S.bg : shade(S, v);
// plain 2D matrices [a,b,c,d,e,f]: no objects from the browser, so long compositions stay light
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function mat6(l, t, memo) { let e = memo && memo.get(l); if (e) return e; const r = ev(l.r || 0, t) * Math.PI / 180, sx = ev(l.sx ?? 1, t), sy = ev(l.sy ?? 1, t), c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, C = -s * sy, d = c * sy, ax = l.ax || 0, ay = l.ay || 0; e = [a, b, C, d, ev(l.x, t) - a * ax - C * ay, ev(l.y, t) - b * ax - d * ay]; if (l.p) e = mul(mat6(l.p, t, memo), e); if (memo) memo.set(l, e); return e; }
const opOf = (l, t) => ev(l.o ?? 1, t) * (l.p ? opOf(l.p, t) : 1);
function shapeOn(c, l) { c.beginPath(); if (l.k === 'e') c.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); else if (l.rad) c.roundRect(0, 0, l.w, l.h, Math.min(l.rad, l.w / 2, l.h / 2)); else c.rect(0, 0, l.w, l.h); }
// first and last letter of a long line that can be seen, so text far outside the frame costs nothing
function visible(l, s, M, fw) { if (Math.abs(M[1]) + Math.abs(M[2]) > 1e-6 || M[0] <= 0) return [0, s.length]; const one = wid(l, s, l.px) / s.length, x0 = (-fw * .3 - M[4]) / M[0], x1 = (fw * 1.3 - M[4]) / M[0], pad = 12; let a = 0, x = 0, b = s.length; const A = s; for (let i = 0; i < A.length; i++) { const w = wid(l, A[i], l.px); if (x + w < x0) a = i; if (x > x1) { b = i; break; } x += w; } return [Math.max(0, a - pad), Math.min(s.length, b + pad)]; }
function drawScene(c, S, sc, W, H, t) {
  const f = W / sc.w, g = H / sc.h, T0 = c.getTransform(), z = S.size, B = mul(mul([T0.a, T0.b, T0.c, T0.d, T0.e, T0.f], [f, 0, 0, g, 0, 0]), [z, 0, 0, z, sc.w * (1 - z) / 2, sc.h * (1 - z) / 2]), memo = new Map(), put = m => c.setTransform(...mul(B, m));
  for (const l of sc.L) {
    if (l.k === 'n' || l.ghost) continue; const o = opOf(l, t); if (o <= .002) continue; c.save();
    if (l.clip) { c.setTransform(...B); c.beginPath(); c.rect(...l.clip); c.clip(); } if (l.matte) { const mm = mat6(l.matte, t, memo); if (Math.abs(mm[0] * mm[3] - mm[1] * mm[2]) < 1e-7) { c.restore(); continue; } put(mm); shapeOn(c, l.matte); c.clip(); }
    const M = mat6(l, t, memo); if (Math.abs(M[0] * M[3] - M[1] * M[2]) < 1e-9) { c.restore(); continue; } put(M); c.globalAlpha = o; if (l.blend) c.globalCompositeOperation = l.blend; const col = colOf(S, ev(l.col, t)); c.fillStyle = c.strokeStyle = col;
    if (l.k === 't') { c.lineWidth = l.stroke || 0; c.lineJoin = 'round'; l.s.split('\n').forEach((s, i) => { const y = i * l.lead * l.px; if (s.length > 70 && l.al === 'l') { const [a, b] = visible(l, s, M, sc.w); if (a >= b) return; const o0 = wid(l, s.slice(0, a), l.px), z = s.slice(a, b); if (l.stroke && !l.track) { c.font = fnt(l, l.px); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.strokeText(z, o0, y); return; } if (!l.stroke) { str(c, l, z, o0, y, l.px); return; } s = z; c.translate(o0, 0); } const w = l.al === 'l' ? 0 : wid(l, s, l.px) - l.track * l.px, x = l.al === 'r' ? -w : l.al === 'c' ? -w / 2 : 0; if (l.stroke) { c.font = fnt(l, l.px); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; if (!l.track) c.strokeText(s, x, y); else { let pre = ''; Array.from(s).forEach((q, j) => { c.strokeText(q, x + c.measureText(pre).width + j * l.track * l.px, y); pre += q; }); } } else str(c, l, s, x, y, l.px); }); }
    else { shapeOn(c, l); if (l.stroke) { c.lineWidth = l.stroke; c.stroke(); } else c.fill(); }
    c.restore();
  }
}
const COPY = {
  form: { text: 'Open\nForm', sub: 'Five evenings on type, space and movement', body: 'Letters were never meant to stand still. They lean, they gather, they wait for the eye to pass. This programme follows them off the page and into the room, where scale and timing do the talking.', meta: 'Hall Four\n12 — 16 March\nDoors 19:00\nEntry free\nTalks, films, prints\nAll welcome' },
  quiet: { text: 'Quiet\nMachines', sub: 'Industrial design between noise and silence', body: 'A tool that works well disappears. The exhibition gathers sixty objects that ask for nothing: hinges, switches, lamps and scales, each drawn at full size beside the hand that made it.', meta: 'Gallery North\nUntil 30 June\nTuesday to Sunday\n10:00 — 18:00\nSixty objects\nFloor two' },
  city: { text: 'City\nIn Parts', sub: 'Notes on streets, corners and crossings', body: 'Every city is an index. Streets are its lines, corners its punctuation, crossings the place where one sentence interrupts another. Read slowly, it repeats itself. Read quickly, it never does.', meta: 'North\nHarbour\nMarket\nStation\nGardens\nOld Town' },
  sound: { text: 'Low\nFrequency', sub: 'Music for large rooms', body: 'Three nights of slow sound for loud spaces. No support, no interval, no talking over the quiet parts. Bring a coat, leave the phone, stand wherever the floor moves most.', meta: 'Friday\nSaturday\nSunday\nRoom One\n21:00 — late\nStanding only' },
  system: { text: 'Grid\nSystems', sub: 'Order is a kind of freedom', body: 'A grid decides nothing. It only makes the decisions visible. Twelve columns, eight rows, one margin: enough structure to notice the moment when something chooses to step outside it.', meta: 'Column\nMargin\nBaseline\nGutter\nModule\nField' },
  slow: { text: 'Slow\nReader', sub: 'A journal of long sentences', body: 'We print four times a year and never on time. Inside: essays that take an afternoon, photographs that take a season, and one page left empty on purpose for whatever you were thinking about.', meta: 'Issue 09\nWinter\n148 pages\nOne colour\nThread sewn\nMade by hand' },
  statement: { text: 'Less noise\nmore signal', sub: 'Say it once, say it large', body: 'Design is what remains when the explanation is removed. Begin with one idea. Give it all the room there is. Then take away the thing you were most proud of and look again.', meta: 'shape\nspace\nsound\ntime\nlight\nform' },
  prog: { text: 'Programme', sub: 'One room, one day, no slides', body: 'Speakers have twenty minutes and a single object. Lunch is long. Questions are encouraged, answers are optional.', meta: '09:30 Arrivals\n10:00 The first mark\n11:20 Paper has a grain\n12:40 Long lunch\n14:30 Weight and wait\n16:00 Margins\n17:10 Last orders' }
};
const Y = (id, name, cat, copy, fn, extra = [], d = {}) => { E(id, name, cat, { ...COPY[copy], dur: 10, weight: 700, ...d }, [...extra, ...COMMON_P], COMMON_PRE, { sys: fn, draw(c, S, W, H, t) { drawScene(c, S, scene(S), W, H, t); } }); };
const pad2 = n => String(n).padStart(2, '0');

/* ================= Posters ================= */
Y('s-grid', 'Grid poster', 'Posters', 'form', q => {
  const { w, h, m, iw, H, p, cap } = q, px = q.fit(q.long, iw * .74, h * .34 / Math.max(1, H.length - .5)) * p.sz, lh = px * .84, col = iw / 6, n = H.length, bh = (n - 1) * lh + q.cr * px;
  for (let i = 0; i <= 6; i++) q.vl(m + i * col, { col: .28, sy: q.seq([1, .5, 1, .5], i / 6), from: i % 2 ? 'cb' : 'ct', y0: m });
  H.forEach((s, i) => { const wi = q.wd(s, px), T = m + q.cr * px + i * lh, B = h - m - (n - 1 - i) * lh, L = m, R = w - m - wi; q.T(s, 0, 0, px, { X: q.seq([L, L, R, R], i / n), Y: q.seq([T, B, B, T], i / n) }); });
  const bw = col * 2.7, bl = q.wrap(q.body, bw, cap, { small: 1, w: 400 }), bt = bl.length * cap * 1.34, T = m, B = h - m - bt, up = m + bh + cap * 2.4, dn = h - m - bh - cap * 2.4 - bt;
  q.T(bl.join('\n'), 0, 0, cap, { small: 1, w: 400, lead: 1.34, X: m + 3 * col + cap * .6, Y: q.seq([B, T, T, B].map(y => y + q.cr * cap), .8) });
  q.meta.slice(0, 5).forEach((s, i) => { const y = i * cap * 1.34 + q.cr * cap, mh = 5 * cap * 1.34; q.T(s, 0, 0, cap, { small: 1, w: 700, X: m, Y: q.seq([h - m - mh, m, m, h - m - mh].map(v => v + y), i / 5) }); });
});
Y('s-split', 'Split screen', 'Posters', 'quiet', q => {
  const { w, h, m, iw, H, p, cap } = q, px = q.fit(q.long, iw, h * .5 / H.length) * p.sz, lh = px * .86, n = H.length;
  const pan = q.R(0, 0, w, h, { from: 'lt', X: q.seq([0, 0, w * .5, 0], 0), Y: q.seq([0, h * .5, 0, 0], .2), sx: q.seq([.5, 1, .5, 1], .1), sy: q.seq([1, .5, 1, .28], .4), ax: 0, ay: 0 });
  const put = (col, o) => { H.forEach((s, i) => q.T(s, m - px * .05, h / 2 - (n * lh) / 2 + q.cr * px + i * lh + (lh - q.cr * px) / 2, px, { col, ...o })); q.s(q.wrap(q.sub, iw * .4, cap, { small: 1 }).join('\n'), m, m, { col, w: 700, ...o }); q.s(q.meta.slice(0, 3).join('\n'), w - m, m, { col, al: 'r', ...o }); const b = q.wrap(q.body, iw * .44, cap, { small: 1 }); q.s(b.join('\n'), w / 2 + m * .5, h - m - b.length * cap * 1.22, { col, ...o }); q.s(q.M(4) + '\n' + q.M(5), m, h - m - 2 * cap * 1.22, { col, w: 700, ...o }); };
  put(1, {}); put(0, { matte: pan }); q.L.splice(0, 0, ...q.L.splice(0, 0));
  // white text first, then the panel, then the text cut out of it
  const texts = q.L.filter(l => l.k === 't' && !l.matte), cut = q.L.filter(l => l.matte); q.L = [...texts, pan, ...cut];
});
Y('s-diagonal', 'Diagonal', 'Posters', 'sound', q => {
  const { w, h, m, k, H, p, cap, iw } = q, g = q.N({ x: w / 2, y: h / 2, r: q.seq([-45, -45, 45, 45], 0) }), D = Math.hypot(w, h), px = q.fit(q.long, k * .92, k * .3) * p.sz, lh = px * .88, n = H.length;
  [[-.5, .055, 1], [-.36, .012, 1], [.36, .012, 1], [.5, .13, 1]].forEach(([y, t, c], i) => q.R(-D / 2, y * k * .92 - t * k / 2, D, t * k, { p: g, col: c, from: i % 2 ? 'r' : 'l', sx: q.seq([1, .34, 1, .62], i / 4) }));
  H.forEach((s, i) => { const y = -n * lh / 2 + q.cr * px + i * lh + (lh - q.cr * px) / 2; q.T(s, 0, y, px, { p: g, al: 'l', X: q.seq([-k * .46, k * .46 - q.wd(s, px), -k * .46, k * .46 - q.wd(s, px)].map((v, j) => (i % 2 ? -1 : 1) * v + (i % 2 ? -q.wd(s, px) : 0)), i / n) }); });
  q.T(q.sub, 0, -.36 * k * .92 - cap * .9, cap * 1.25, { p: g, small: 1, w: 700, X: q.seq([-k * .46, -k * .1, -k * .46, -k * .1], .5) }); q.T(q.meta.slice(0, 4).join('   '), 0, .36 * k * .92 + cap * 1.9, cap * 1.25, { p: g, small: 1, w: 400, X: q.seq([-k * .1, -k * .46, -k * .1, -k * .46], .7) });
});
Y('s-macro', 'Macro', 'Posters', 'form', q => {
  const { w, h, m, H, p, cap, iw } = q, px = q.fit(q.long, iw, h * .3) * p.sz, lh = px * .84, n = H.length, f = (z, x, y) => [z, w / 2 - x * z, h / 2 - y * z], V = [f(1, w / 2, h / 2), f(6.5, m + px * .36, h * .5 - lh * .1), f(1, w / 2, h / 2), f(4.4, m + iw * .62, h * .5 + lh * .72)];
  const c = q.N({ X: 0, x: q.seq(V.map(v => v[1]), .3), y: q.seq(V.map(v => v[2]), .3), sx: q.seq(V.map(v => v[0]), .3), sy: q.seq(V.map(v => v[0]), .3) });
  H.forEach((s, i) => q.T(s, m - px * .05, h / 2 - n * lh / 2 + q.cr * px + i * lh, px, { p: c })); q.hl(m, { p: c }); q.hl(h - m, { p: c });
  q.s(q.wrap(q.sub, iw * .4, cap, { small: 1 }).join('\n'), m, m + cap, { p: c, w: 700 }); q.meta.slice(0, 4).forEach((s, i) => q.s(s, m + iw * (i / 4), h - m - cap * 1.9, { p: c })); const b = q.wrap(q.body, iw * .46, cap, { small: 1 }); q.s(b.join('\n'), m + iw * .5, m + cap, { p: c });
}, [], { dur: 12 });
Y('s-overprint', 'Overprint', 'Posters', 'sound', q => {
  const { w, h, m, p, cap, iw, H } = q, L = H.slice(0, 3), n = L.length;
  L.forEach((s, i) => { const px = q.fit(s, iw * 1.02) * p.sz, sy = (h * .62) / (q.cr * px), y = h / 2 + q.cr * px * sy / 2; q.T(s, 0, 0, px, { blend: 'difference', X: q.seq([m, m + (i ? -1 : 1) * w * .13, m, m + (i ? 1 : -1) * w * .1], i / n), Y: q.seq([y + (i - (n - 1) / 2) * h * .3, y, y + ((n - 1) / 2 - i) * h * .3, y + (i - .5) * h * .1], i / n), sy, sx: 1 }); });
  q.C(0, 0, q.k * .3, { blend: 'difference', X: q.seq([w * .74, w * .26, w * .5, w * .74], .5), Y: q.seq([h * .3, h * .5, h * .76, h * .62], .5) });
  q.s(q.sub, m, m, { w: 700, blend: 'difference' }); q.s(q.meta.slice(0, 3).join(' / '), w - m, h - m - cap, { al: 'r', blend: 'difference' });
});
Y('s-circles', 'Circles', 'Posters', 'city', q => {
  const { w, h, m, k, p, cap } = q, W3 = [...q.words, ...q.meta].slice(0, 3), pos = [[[.3, .3], [.7, .28], [.5, .66], [.28, .7]], [[.72, .52], [.3, .58], [.26, .26], [.72, .3]], [[.34, .78], [.7, .78], [.76, .62], [.6, .74]]], r = [[.27, .16, .34, .2], [.2, .34, .16, .26], [.16, .2, .22, .3]];
  W3.forEach((s, i) => { const R = .34 * k; const c = q.N({ x: q.seq(pos[i].map(a => a[0] * w), i / 3), y: q.seq(pos[i].map(a => a[1] * h), i / 3), sx: q.seq(r[i].map(v => v / .34 * p.sz), i / 3), sy: q.seq(r[i].map(v => v / .34 * p.sz), i / 3) }); q.C(0, 0, R, { p: c, blend: 'difference' }); const px = q.fit(s, R * 1.56, R * .7); q.T(s, 0, q.cr * px / 2, px, { p: c, al: 'c', blend: 'difference' }); });
  q.s(q.wrap(q.sub, w * .36, cap, { small: 1 }).join('\n'), m, m, { w: 700, blend: 'difference' }); const b = q.wrap(q.body, w * .42, cap, { small: 1 }); q.s(b.slice(0, 7).join('\n'), w - m - w * .42, h - m - Math.min(7, b.length) * cap * 1.22, { blend: 'difference' });
});
Y('s-monogram', 'Monogram', 'Posters', 'slow', q => {
  const { w, h, m, p, cap, iw } = q, L = q.words.map(x => x[0]).slice(0, 2), px = h * .98 / q.cr * p.sz;
  L.forEach((g, i) => { const gw = q.wd(g, px); q.T(g, 0, 0, px, { col: 1, blend: 'difference', X: i ? q.seq([w + 20, w - gw * .74, w - gw * .84, -gw * .3], .2) : q.seq([-gw * .22, -gw * .3, -gw - 20, w - gw * .7], 0), Y: i ? q.seq([h * .9, h * .9, h * 1.2, h * 1.02], .4) : q.seq([h * 1.16, h * .9, h * .9, h * 1.1], .5) }); });
  const tx = w - m - iw * .34, b = q.wrap(q.body, iw * .34, cap, { small: 1 }); q.H.forEach((s, i) => q.T(s, 0, 0, cap * 2.6, { X: q.seq([tx, tx, m, m], i * .2), Y: q.seq([m, m, h - m - q.H.length * cap * 2.6, h - m - q.H.length * cap * 2.6].map(v => v + q.cr * cap * 2.6 + i * cap * 2.6), i * .2), blend: 'difference' }));
  q.T(b.join('\n'), 0, 0, cap, { small: 1, w: 400, blend: 'difference', X: q.seq([tx, tx, m, m], .7), Y: q.seq([h - m - b.length * cap * 1.22, h - m - b.length * cap * 1.22, m, m].map(v => v + q.cr * cap), .7) });
});
Y('s-behind', 'Pass behind', 'Posters', 'quiet', q => {
  const { w, h, m, p, cap, iw } = q, s = q.H.join(' '), px = h * .7 / q.cr * p.sz, tw = q.wd(s, px); q.T(s, 0, h / 2 + q.cr * px / 2, px, { X: [[0, w, 'lin'], [1, -tw]] });
  const b = q.wrap(q.body, iw * .52, cap * 1.5, { small: 1 }), y = h / 2 - b.length * cap * 1.5 * 1.24 / 2; b.forEach((l, i) => q.T(l, 0, y + q.cr * cap * 1.5 + i * cap * 1.5 * 1.24, cap * 1.5, { small: 1, w: 700, blend: 'difference', X: q.seq([m, m + iw * .48], i / b.length) }));
  q.s(q.sub, m, m, { w: 700, blend: 'difference' }); q.meta.slice(0, 4).forEach((t, i) => q.s(t, m + iw * i / 4, h - m - cap, { blend: 'difference' }));
}, [], { dur: 14 });
Y('s-interlock', 'Interlock', 'Posters', 'statement', q => {
  const { w, h, m, iw, p, cap } = q, R = [...q.H, ...q.H, ...q.H, ...q.H].slice(0, Math.max(4, Math.min(8, q.H.length * 4))), n = R.length, rh = (h - 2 * m - cap * 5) / n;
  R.forEach((s, i) => { const px = q.fit(s, iw) * p.sz, sy = rh * .92 / (q.cr * px), y = m + cap * 2.5 + (i + 1) * rh - rh * .04, d = i % 2 ? 1 : -1; q.T(s, 0, y, px, { sy, sx: 1, X: q.io(m + d * w * 1.05, m, m - d * w * 1.05, i / n), col: 1 }); });
  q.s(q.sub, m, m, { w: 700 }); q.s(q.meta.slice(0, 3).join(', '), w - m, h - m - cap, { al: 'r' });
}, [], { caps: 'upper' });
Y('s-manifesto', 'Manifesto', 'Posters', 'statement', q => {
  const { w, h, m, iw, p, cap } = q, W = q.body.toUpperCase().split(' '), n = clamp(Math.round(h / w * 7), 4, 12), L = []; const total = W.join(' ').length, per = total / n; let l = ''; W.forEach(x => { if (l && L.length < n - 1 && (l + ' ' + x).length > per) { L.push(l); l = x; } else l = l ? l + ' ' + x : x; }); if (l) L.push(l);
  const pxs = L.map(s => q.fit(s, iw)), hs = pxs.map(v => v * q.cr), gap = cap * .7, sum = hs.reduce((a, b) => a + b, 0), sc = (h - 2 * m - gap * (L.length - 1)) / sum * Math.min(1, p.sz); let y = m; L.forEach((s, i) => { const hh = hs[i] * sc, b = y + hh; q.T(s, m, b, pxs[i], { sx: 1, sy: q.io(0, sc, 0, i / L.length), clip: [0, y - 1, w, hh * 1.25] }); y += hh + gap; });
});
Y('s-monumental', 'Monumental', 'Posters', 'form', q => {
  const { w, h, m, p, cap, iw } = q, s = q.words, n = s.length;
  s.forEach((x, i) => { const px = q.fit(x, iw), sy = (h - 2 * m) / (q.cr * px) * p.sz, a = i / n, v = Array.from({ length: n }, (_, j) => j === i ? 0 : ((j - i + n) % n) <= n / 2 ? -1 : 1); q.T(x, 0, h - m, px, { sy, X: q.seq(v.map((d, j) => m + (n === 1 ? 0 : (j === i ? 0 : (j > i || (i === n - 1 && j === 0)) ? -1 : 1) * w * 1.02)), .1) }); });
  const bar = q.R(0, h * .44, w, h * .12, { col: 0, from: 'cc' }); q.hl(h * .44); q.hl(h * .56); q.s(q.sub, m, h * .5 - cap * .8, { w: 700, q: 1.2 }); q.s(q.M(0) + '\n' + q.M(1), w - m, h * .5 - cap * .9, { al: 'r' });
});
Y('s-wall', 'Poster wall', 'Posters', 'form', q => {
  const { w, h, H, cap, p } = q, g = q.k * .03, V = [[0, 0], [1, 0], [1, 1], [0, 1]], z = q.seq([1, 1, 1, 1]), f = [...V.map(v => [v[0], v[1], 1]), [.5, .5, .47]], c = q.N({ x: q.seq(f.map(v => w / 2 - (v[0] * (w + g) + w / 2) * v[2]), .2), y: q.seq(f.map(v => h / 2 - (v[1] * (h + g) + h / 2) * v[2]), .2), sx: q.seq(f.map(v => v[2]), .2), sy: q.seq(f.map(v => v[2]), .2) });
  V.forEach(([cx, cy], i) => { const X = cx * (w + g), Y0 = cy * (h + g), m = q.m, iw = q.iw, inv = i % 2, o = { p: c, col: inv ? 0 : 1 }; q.R(X, Y0, w, h, { p: c, col: inv ? 1 : .07 });
    if (i === 0) { const px = q.fit(q.long, iw) * Math.min(1, p.sz); H.forEach((s, j) => q.T(s, X + m, Y0 + m + q.cr * px + j * px * .86, px, o)); q.s(q.sub, X + m, Y0 + h - m - cap, { ...o, w: 700 }); }
    if (i === 1) { const px = h * .8 / q.cr; q.T(q.words[0][0], X + w / 2, Y0 + h * .9, px, { ...o, al: 'c' }); q.s(q.M(1), X + m, Y0 + m, { ...o, w: 700 }); q.s(q.M(2), X + w - m, Y0 + m, { ...o, al: 'r' }); }
    if (i === 2) { const b = q.wrap(q.body, iw, cap * 2.9, { small: 1, w: 700 }); q.T(b.join('\n'), X + m, Y0 + m, cap * 2.9, { ...o, small: 1, w: 700, top: 1, lead: 1.1 }); }
    if (i === 3) { q.meta.slice(0, 6).forEach((s, j) => { const y = Y0 + m + j * (h - 2 * m) / 6; q.R(X + m, y, iw, q.ln, o); q.T(s, X + m, y + cap * .9, cap * 3.4, { ...o, top: 1 }); }); } });
}, [], { dur: 14 });

/* ================= Systems ================= */
Y('s-corners', 'Corners', 'Systems', 'form', q => {
  const { w, h, m, H, p, cap, iw } = q, px = q.fit(q.long, iw, h * .5 / H.length) * p.sz, lh = px * .84, n = H.length, B = [q.sub, q.meta.slice(0, 3).join('\n'), q.body, q.meta.slice(3, 6).join('\n')], cw = iw * .3;
  B.forEach((s, i) => { const L = q.wrap(s.replace(/\n/g, ' \n '), cw, cap, { small: 1 }), txt = i % 2 ? s : q.wrap(s, cw, cap, { small: 1 }).slice(0, 8).join('\n'), nl = txt.split('\n').length, hh = nl * cap * 1.22, C = [[m, m], [w - m - cw, m], [w - m - cw, h - m - hh], [m, h - m - hh]], o = [0, 1, 2, 3].map(j => C[(i + j) % 4]); q.T(txt, 0, 0, cap, { small: 1, w: i % 2 ? 700 : 400, X: q.seq(o.map(a => a[0]), i / 4), Y: q.seq(o.map(a => a[1] + q.cr * cap), i / 4) }); });
  H.forEach((s, i) => { const y = h / 2 - (n - 1) * lh / 2 + q.cr * px / 2 + i * lh, sw = q.wd(s, px); q.T(s, 0, y, px, { X: q.seq([m, w - m - sw, w - m - sw, m], i / n) }); });
});
Y('s-spine', 'Spine', 'Systems', 'slow', q => {
  const { w, h, m, p, cap } = q, s = q.H.join(' '), px = q.fit(s, h - 2 * m) * p.sz, sw = q.cr * px, X = [m, (w - sw) / 2, w - m - sw], g = cap * 2; q.T(s, 0, h - m, px, { r: -90, X: q.seq([X[0] + sw, X[1] + sw, X[2] + sw, X[1] + sw], .1), Y: h - m });
  const bw = w - 2 * m - sw - 2 * g, a = q.wrap(q.body, Math.max(w * .2, (w - sw) / 2 - m - g), cap, { small: 1 }), lx = [X[0] + sw + g, m, m, m], rx = [X[0] + sw + g, X[1] + sw + g, m, X[1] + sw + g];
  q.T(a.join('\n'), 0, 0, cap, { small: 1, w: 400, X: q.seq(rx, .5), Y: m + q.cr * cap }); q.meta.forEach((t, i) => q.T(t, 0, 0, cap, { small: 1, w: 700, X: q.seq(lx, i / q.meta.length), Y: h - m - (q.meta.length - 1 - i) * cap * 1.3 }));
  q.vl(0, { X: q.seq([X[0] + sw + g / 2, X[1] - g / 2, X[2] - g / 2, X[1] - g / 2], .1), col: .4 });
});
Y('s-axis', 'Axis', 'Systems', 'city', q => {
  const { w, h, m, p, cap, H, iw } = q, V = [[.34, .3], [.46, .58], [.27, .72], [.42, .2]], X = q.seq(V.map(v => v[0] * w), .1), Yk = q.seq(V.map(v => v[1] * h), .5); q.R(0, 0, w, q.ln, { from: 'lc', x: 0, Y: Yk }); q.R(0, 0, q.ln, h, { from: 'ct', y: 0, X });
  const g = q.N({ x: X, y: Yk }), px = q.fit(q.long, iw * .54, h * .2) * p.sz, e = cap * 1.1; q.T(H[0], -e, -e, px, { p: g, al: 'r' }); q.T(H[1] || q.words[0], e, e + q.cr * px, px, { p: g, al: 'l' });
  q.s(q.wrap(q.sub, w * .26, cap, { small: 1 }).join('\n'), e, -e - q.wrap(q.sub, w * .26, cap, { small: 1 }).length * cap * 1.22, { p: g, w: 700 }); q.s(q.meta.slice(0, 4).join('\n'), -e, e, { p: g, al: 'r' }); const b = q.wrap(q.body, w * .5, cap, { small: 1 }); q.s(b.slice(0, 7).join('\n'), e, e * 2 + q.cr * px, { p: g });
});
Y('s-columns', 'Folding columns', 'Systems', 'city', (q, p) => {
  const { w, h, m, cap } = q, n = Math.round(p.n), open = w * .56, shut = (w - open) / (n - 1);
  for (let i = 0; i < n; i++) { const xs = Array.from({ length: n }, (_, a) => i * shut + (i > a ? open - shut : 0)), ws = Array.from({ length: n }, (_, a) => i === a ? open : shut), inv = i % 2, X = q.seq(xs, .5), r = q.R(0, 0, shut, h, { from: 'lt', X, sx: q.seq(ws.map(v => v / shut + .004), .5), col: inv ? 1 : 0 }), col = inv ? 0 : 1, s = q.M(i), px = Math.min(q.fit(s, h * .6), shut * .62 / q.cr) * p.sz, on = ws.map(v => v === open ? 1 : 0); const g = q.N({ x: X, y: 0 });
    q.T(s, shut / 2 + q.cr * px / 2, h - m, px, { p: g, r: -90, col, matte: r }); q.s(pad2(i + 1), m * .5, m, { p: g, col, w: 700, matte: r });
    const bp = cap * 1.3, b = q.wrap(q.body.split('. ')[i % q.body.split('. ').length].replace(/\.?$/, '.'), open - shut - m, bp, { small: 1 }); q.T(b.join('\n'), shut + m * .3, h * .5, bp, { p: g, col, small: 1, w: 400, matte: r, o: q.seq(on, .8) }); const big = String(i + 1), bpx = h * .34 / q.cr; q.T(big, shut + m * .2, m + q.cr * bpx, bpx, { p: g, col, matte: r, o: q.seq(on, .6) }); }
}, [['n', 'Columns', 3, 6, 1, 5]]);
Y('s-modules', 'Modules', 'Systems', 'system', (q, p) => {
  const { w, h, m, cap } = q, C = Math.round(p.c), R = Math.round(p.r), cw = w / C, rh = h / R, items = [...q.words, ...q.meta]; let id = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = id++, inv = (r + c) % 2, x = c * cw, y = r * rh, box = q.R(x, y, cw, rh, { col: inv ? 1 : 0 }), pad = Math.min(cw, rh) * .07, V = [0, 1, 2].map(j => { const kind = (i + j) % 3; return kind === 0 ? { big: String((i * 3 + j) % 10) } : kind === 1 ? { big: items[(i + j) % items.length] } : { txt: q.body.split('. ')[(i * 2 + j) % q.body.split('. ').length].replace(/\.?$/, '.') }; }), dir = (r + c) % 2 ? 1 : -1;
    V.forEach((v, j) => { const g = q.N({ x, y: q.roll(j, 3, y, y - rh * dir, y + rh * dir, hash(i, 3)) }), col = inv ? 0 : 1; if (v.big) { const px = q.fit(v.big, cw - 2 * pad, rh * .78) * Math.min(1, p.sz); q.T(v.big, pad - px * .04, rh - pad, px, { p: g, col, matte: box }); q.s(pad2(i + 1), pad, pad, { p: g, col, w: 700, matte: box, q: .9 }); } else q.s(q.wrap(v.txt, cw - 2 * pad, cap * 1.1, { small: 1 }).join('\n'), pad, pad, { p: g, col, matte: box, q: 1.1 }); }); }
}, [['c', 'Columns', 1, 4, 1, 2], ['r', 'Rows', 1, 5, 1, 3]], { dur: 9 });
Y('s-letters', 'Letter grid', 'Systems', 'system', (q, p) => {
  const { w, h, m, cap, iw, ih } = q, g = Array.from(q.H.join('').replace(/\s/g, '')).slice(0, 14), C = 4, R = Math.max(5, Math.ceil(g.length / 3) + 1), cw = iw / C, rh = ih / R, px = Math.min(cw / .8, rh * .92 / q.cr) * p.sz;
  for (let i = 0; i <= C; i++) q.vl(m + i * cw, { col: .3 }); for (let i = 0; i <= R; i++) q.hl(m + i * rh, { col: .3 });
  const home = g.map((_, i) => i), perm = s => { const a = Array.from({ length: C * R }, (_, i) => i).sort((x, y) => hash(x, s + q.S.seed) - hash(y, s + q.S.seed)); return a.slice(0, g.length); }, St = [home, perm(5), home.map(i => C * R - g.length + i), perm(9)];
  g.forEach((s, i) => { const P = St.map(a => [m + (a[i] % C + .5) * cw, m + (Math.floor(a[i] / C) + .5) * rh + q.cr * px / 2]); const sw = q.wd(s, px); q.T(s, 0, 0, px, { X: q.seq(P.map(v => v[0] - sw / 2), i / g.length), Y: q.seq(P.map(v => v[1]), i / g.length * .8 + .2) }); });
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) q.s('ABCD'[c] + (r + 1), m + c * cw + cap * .35, m + r * rh + cap * .35, { q: .62, col: .5 });
});
Y('s-shutter', 'Shutters', 'Systems', 'quiet', (q, p) => {
  const { w, h, m, H, cap, iw } = q, px = q.fit(q.long, iw, h * .5 / H.length) * p.sz, lh = px * .86, put = (o, y0) => { H.forEach((s, i) => q.T(s, m - px * .05, y0 + q.cr * px + i * lh, px, o)); }; put({ col: 1 }, m); q.s(q.wrap(q.body, iw * .5, cap, { small: 1 }).join('\n'), m, h - m - q.wrap(q.body, iw * .5, cap, { small: 1 }).length * cap * 1.22);
  const n = Math.round(p.n), sw = w / n; for (let i = 0; i < n; i++) { const r = q.R(Math.floor(i * sw), 0, Math.ceil(sw) + 5, h, { from: i % 2 ? 'lt' : 'lb', sy: q.seq([0, 1], i / n) }); H.forEach((s, j) => q.T(s, m - px * .05, h - m - (H.length - 1 - j) * lh, px, { col: 0, matte: r })); q.s(q.sub, m, m, { col: 0, w: 700, matte: r }); }
}, [['n', 'Shutters', 2, 16, 1, 8]], { dur: 8 });
Y('s-window', 'Window', 'Systems', 'city', q => {
  const { w, h, m, cap, p } = q, px = cap * 3.6 * p.sz, all = (q.body + ' ' + q.body + ' ' + q.body).split(' ').join(' '), L = q.wrap(all, q.iw, px, { w: 700, tr: -.03 }), n = Math.min(L.length, Math.floor((h - 2 * m) / (px * 1.02))); const V = [[.06, .08, .5, .22], [.4, .36, .56, .16], [.08, .62, .34, .3], [.3, .2, .64, .5]], win = q.R(0, 0, w, h, { from: 'lt', ghost: 1, X: q.seq(V.map(v => v[0] * w), .1), Y: q.seq(V.map(v => v[1] * h), .4), sx: q.seq(V.map(v => v[2]), .6), sy: q.seq(V.map(v => v[3]), .9) });
  for (let i = 0; i < n; i++) q.T(L[i], m, m + q.cr * px + i * px * 1.02, px, { col: .2, w: 700, tr: -.03 }); q.R(0, 0, w, h, { from: 'lt', x: win.x, y: win.y, sx: win.sx, sy: win.sy, X: win.x, Y: win.y }); for (let i = 0; i < n; i++) q.T(L[i], m, m + q.cr * px + i * px * 1.02, px, { col: 0, w: 700, tr: -.03, matte: win });
});
Y('s-swing', 'Quarter turns', 'Systems', 'statement', q => {
  const { w, h, m, p, cap, k } = q, a = k * .4, items = q.words.slice(0, 4), cx = w / 2, cy = h / 2; items.forEach((s, i) => { const g = q.N({ x: cx, y: cy, r: q.seq([0, 90, 180, 270, 360].map(v => v + i * 90).slice(0, 4).concat([360 + i * 90]), i / 4) }); }); q.L = [];
  for (let i = 0; i < 4; i++) { const s = items[i % items.length], base = i * 90, keys = []; const g = q.N({ x: cx, y: cy, r: [[0, base, q.e]] }); const n = 4; g.r = []; for (let j = 0; j < n; j++) { const tl = q.p.tr / n * (1 - q.p.st * .5), sp = q.p.tr / n - tl, st = (j + 1) / n - tl - sp + sp * i / 4; g.r.push([j ? st : 0, base + j * 90, q.e]); if (!j) g.r.push([st, base, q.e]); g.r.push([st + tl, base + (j + 1) * 90, q.e]); } g.r = g.r.filter((v, z, A) => !z || v[0] > A[z - 1][0] + 1e-6); const L = k * .5 - m, t = L * .42; q.R(k * .02, -t - k * .02, L, t, { p: g, col: i % 2 ? .16 : 1 }); const px = q.fit(s, L * .9, t * .62) * Math.min(1.05, p.sz); q.T(s, k * .02 + L * .05, -k * .02 - t / 2 + q.cr * px / 2, px, { p: g, col: i % 2 ? 1 : 0 }); }
  q.s(q.wrap(q.sub, w * .34, cap, { small: 1 }).join('\n'), m, m, { w: 700 }); q.s(q.meta.slice(0, 3).join('\n'), w - m, h - m - 3 * cap * 1.22, { al: 'r' });
}, [], { dur: 10 });
Y('s-nested', 'Nested frames', 'Systems', 'system', (q, p) => {
  const { w, h, m, cap } = q, n = Math.round(p.n), items = [q.H.join(' '), q.sub, ...q.meta];
  for (let i = 0; i < n; i++) { const V = [0, 1, 2, 3].map(j => { const f = 1 - Math.pow(i / n, [1, 1.7, .62, 1][j]) * .94, ox = [0, -.8, .8, 0][j] * (1 - f) * .5, oy = [.8, .2, .8, 0][j] * (1 - f) * .5; return [w / 2 + ox * w, h / 2 + oy * h, f]; }), g = q.N({ x: q.seq(V.map(v => v[0]), i / n), y: q.seq(V.map(v => v[1]), i / n), sx: q.seq(V.map(v => v[2]), i / n), sy: q.seq(V.map(v => v[2]), i / n) }); q.R(-w / 2, -h / 2, w, h, { p: g, col: i % 2 ? 1 : 0, from: 'cc' }); const s = items[i % items.length], px = Math.min(q.fit(s, w - 2 * m), h * .066 / q.cr) * p.sz; q.T(s, -w / 2 + m * .6, -h / 2 + m * .6 + q.cr * px, px, { p: g, col: i % 2 ? 0 : 1 }); }
}, [['n', 'Frames', 3, 9, 1, 6]]);
Y('s-perimeter', 'Perimeter', 'Systems', 'sound', (q, p) => {
  const { w, h, m, cap, H } = q, px = cap * 2.4, s = [...q.meta, q.sub].join(' — ') + ' — ', b = q.cr * px + m * .9, one = q.wd(s, px, { small: 1, w: 700 }), step = one + px * .28;
  [[0, w, 0, 0, b / 2], [90, h, 0, w - b / 2, 0], [180, w, 0, w, h - b / 2], [270, h, 0, b / 2, h]].forEach(([r, len, _, x, y]) => { const g = q.N({ x, y, r }), n = Math.ceil(len / step) + 1; for (let i = 0; i < n; i++) q.T(s, 0, q.cr * px / 2, px, { p: g, small: 1, w: 700, X: [[0, i * step - step, 'lin'], [1, i * step]], clip: r === 0 ? [b, 0, w - b, b] : r === 90 ? [w - b, b, b, h - b] : r === 180 ? [0, h - b, w - b, b] : [0, 0, b, h - b] }); });
  const hp = q.fit(q.long, w - 2 * b - m, (h - 2 * b) * .5 / H.length) * p.sz, lh = hp * .88; H.forEach((t, i) => q.rise(t, w / 2, h / 2 - (H.length - 1) * lh / 2 + q.cr * hp / 2 + i * lh, hp, { al: 'c', d: i / H.length, cx: b, cw: w - 2 * b })); q.R(b, b, w - 2 * b, h - 2 * b, { stroke: q.ln });
}, [], { dur: 12 });
Y('s-brackets', 'Brackets', 'Systems', 'statement', q => {
  const { w, h, m, p, cap, iw } = q, px = h * .46 / q.cr, bw = q.wd('(', px), L = [q.H.join(' '), q.sub, q.meta.slice(0, 3).join(', '), q.H[0]], V = L.map(s => { const lw = w - 2 * m - 2 * bw, a = q.wrap(s, lw, cap * 5.2 * p.sz, {}); return { a, w: Math.max(...a.map(l => q.wd(l, cap * 5.2 * p.sz))) }; }), gap = cap * 1.4, by = h / 2 + px * .27;
  const half = V.map(v => v.w / 2 + gap); q.T('(', 0, by, px, { al: 'r', X: q.seq(half.flatMap(v => [w / 2 - v, w / 2 - bw * .15]), .1) }); q.T(')', 0, by, px, { al: 'l', X: q.seq(half.flatMap(v => [w / 2 + v, w / 2 + bw * .15]), .1) });
  const T = cap * 5.2 * p.sz; V.forEach((v, i) => v.a.forEach((l, j) => { const on = Array.from({ length: 8 }, (_, z) => z === i * 2 ? 1 : 0); q.T(l, w / 2, h / 2 + (j - (v.a.length - 1) / 2) * T * .98 + q.cr * T / 2, T, { al: 'c', o: q.seq(on, .5), sx: q.seq(on.map(x => x ? 1 : .2), .3), sy: 1 }); }));
  q.s(q.M(0), m, m, { w: 700 }); q.s(q.M(1), w - m, m, { al: 'r', w: 700 }); q.s(q.M(2), m, h - m - cap, {}); q.s(q.M(3), w - m, h - m - cap, { al: 'r' });
}, [], { dur: 12 });
Y('s-arrows', 'Arrow field', 'Systems', 'city', (q, p) => {
  const { w, h, m, cap, H, iw, ih } = q, C = Math.round(p.c), R = Math.max(2, Math.round(C * ih / iw)), cw = iw / C, rh = ih / R, z = Math.min(cw, rh) * .56, hr = Math.max(1, Math.round(R * .3)), top = Math.floor((R - hr) / 2);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (r >= top && r < top + hr) continue; const d = (c / C + r / R) / 2, g = q.N({ x: m + (c + .5) * cw, y: m + (r + .5) * rh, r: q.seq([0, 90, 180, 90], d) }); q.R(-z / 2, -z * .055, z * .97, z * .11, { p: g }); const a = z * .42; for (const s of [-1, 1]) { const n = q.N({ p: g, x: z / 2, y: 0, r: s * 135 }); q.R(-z * .055, -z * .055, a, z * .11, { p: n }); } }
  const px = q.fit(H.join(' '), iw, hr * rh * .56) * p.sz; q.T(H.join(' '), w / 2, m + (top + hr / 2) * rh + q.cr * px / 2, px, { al: 'c' });
}, [['c', 'Columns', 3, 8, 1, 5]], { dur: 8 });
Y('s-field', 'Word field', 'Systems', 'statement', (q, p) => {
  const { w, h, m, iw, ih } = q, R = Math.round(p.r), items = [...q.words, ...q.meta], St = [0, 1, 2, 3], big = .32, small = (1 - big) / (R - 1);
  for (let r = 0; r < R; r++) { const act = St.map(s => Math.floor(hash(s, q.S.seed + 11) * R)), hs = act.map(a => (a === r ? big : small) * ih), ys = act.map((a, j) => m + (r > a ? (r - 1) * small + big : r * small) * ih), s = items[r % items.length], line = Array(4).fill(s).join(' '), px = small * ih * .8 / q.cr; const bp = q.fit(s, iw, big * ih * .9) * p.sz; q.T(line, 0, 0, px, { X: m, Y: q.seq(ys.map(y => y + q.cr * px), r / R), col: .3, clip: [m, 0, iw, h], o: q.seq(act.map(a => a === r ? 0 : 1), r / R) }); q.T(s, 0, 0, bp, { X: m, Y: q.seq(ys.map((y, j) => y + (act[j] === r ? big * ih * .06 + q.cr * bp : q.cr * px)), r / R), sx: q.seq(act.map(a => a === r ? 1 : px / bp), r / R), sy: q.seq(act.map(a => a === r ? 1 : px / bp), r / R), o: q.seq(act.map(a => a === r ? 1 : 0), r / R) }); }
}, [['r', 'Rows', 5, 16, 1, 10]]);
Y('s-scale', 'Step scale', 'Systems', 'statement', (q, p) => {
  const { w, h, m, iw, ih } = q, n = Math.round(p.n), s = q.words, ra = p.ratio, base = Array.from({ length: n }, (_, i) => Math.pow(ra, i)), sum = base.reduce((a, b) => a + b), gap = q.k * .008;
  for (let r = 0; r < n; r++) { const x = s[r % s.length], px = q.fit(x, iw), H0 = q.cr * px; const St = [0, 1, 2, 3].map(j => { const f = i => base[j === 0 ? i : j === 1 ? n - 1 - i : j === 2 ? Math.abs(Math.round((n - 1) / 2) - i) * 2 % n : (i * 3 + 1) % n], tot = Array.from({ length: n }, (_, i) => f(i)).reduce((a, b) => a + b); let y = 0; for (let i = 0; i <= r; i++) y += f(i) / tot; return [m + y * ih - gap / 2, f(r) / tot * ih - gap]; }); q.T(x, m, 0, px, { X: m, Y: q.seq(St.map(v => v[0]), r / n), sy: q.seq(St.map(v => Math.max(.01, v[1] / H0) * Math.min(1, p.sz)), r / n), sx: 1 }); }
}, [['n', 'Rows', 3, 12, 1, 7], ['ratio', 'Ratio', 1, 2, .01, 1.42]], { caps: 'upper' });
Y('s-banners', 'Banners', 'Systems', 'sound', (q, p) => {
  const { w, h, m, cap } = q, items = [...q.H, ...q.meta].slice(0, 6), n = items.length, St = [0, 1, 2, 3].map(j => { const v = items.map((_, i) => j === 0 ? 1 : i === (j * 2) % n ? 5 : i === (j * 2 + 1) % n ? 2.4 : .7), s = v.reduce((a, b) => a + b); return v.map(x => x / s * h); });
  items.forEach((s, i) => { const ys = St.map(v => v.slice(0, i).reduce((a, b) => a + b, 0)), hs = St.map(v => v[i]), H0 = h / n, inv = i % 2 === 0, Yk = q.seq(ys, i / n), r = q.R(0, 0, w, H0, { from: 'lt', X: 0, x: 0, Y: Yk, sy: q.seq(hs.map(v => v / H0 + .003), i / n), col: inv ? 1 : 0 }), px = q.fit(s, w - 2 * m), z = q.cr * px; q.T(s, m, 0, px, { X: m, Y: q.seq(ys.map((y, j) => y + hs[j] * .9), i / n), sy: q.seq(hs.map(v => v * .8 / z * Math.min(1, p.sz)), i / n), sx: 1, col: inv ? 0 : 1 }); });
}, [], { caps: 'upper' });

/* ================= Editorial ================= */
Y('s-read', 'Reading light', 'Editorial', 'slow', q => {
  const { w, h, m, iw, ih, p } = q; let px = q.k * .12 * p.sz, L; const o = { w: 700, tr: -.035 }; for (let i = 0; i < 40; i++) { L = q.wrap(q.body, iw, px, o); if (L.length * px * 1.03 <= ih) break; px *= .95; } const N = q.body.split(' ').length; let c = 0; L.forEach((l, i) => { let x = m; l.split(' ').forEach(s => { const a = c++ / N, u = .04 + a * .62; q.T(s, x, m + q.cr * px + i * px * 1.03, px, { ...o, col: [[0, .17, 'smooth'], [u, .17, 'smooth'], [u + .05, 1, 'smooth'], [Math.min(.9, u + .22), 1, 'smooth'], [Math.min(.99, u + .34), .17]] }); x += q.wd(s + ' ', px, o) + px * -.035; }); });
}, [], { dur: 14 });
Y('s-justify', 'Justified', 'Editorial', 'system', q => {
  const { w, h, m, iw, ih, p } = q, o = { w: 700, tr: -.03 }; let px = q.k * .105 * p.sz, L; for (let i = 0; i < 40; i++) { L = q.wrap(q.body, iw * .84, px, o); if (L.length * px * 1.08 <= ih) break; px *= .95; } const lh = Math.min(ih / L.length, px * 1.5);
  L.forEach((l, i) => { const W = l.split(' '), ws = W.map(s => q.wd(s, px, o)), sum = ws.reduce((a, b) => a + b, 0), sp = px * .24, tight = sum + sp * (W.length - 1), just = W.length > 1 ? (iw - sum) / (W.length - 1) : 0; let a = m, b = m, r = w - m - tight; W.forEach((s, j) => { q.T(s, 0, m + q.cr * px + i * lh, px, { ...o, X: q.seq([a, b, r, b], (i / L.length + j / W.length) / 2) }); a += ws[j] + sp; b += ws[j] + just; r += ws[j] + sp; }); });
});
Y('s-redact', 'Redaction', 'Editorial', 'quiet', q => {
  const { w, h, m, iw, ih, p } = q, o = { w: 400, tr: -.02 }; let px = q.k * .1 * p.sz, L; for (let i = 0; i < 40; i++) { L = q.wrap(q.body, iw, px, o); if (L.length * px * 1.2 <= ih - q.cap * 5) break; px *= .95; } const lh = px * 1.2, y0 = m + q.cap * 4; let id = 0;
  q.s(q.sub, m, m, { w: 700 }); q.s(q.M(0), w - m, m, { al: 'r', w: 700 }); q.hl(m + q.cap * 2.2);
  L.forEach((l, i) => { q.T(l, m, y0 + q.cr * px + i * lh, px, o); let x = m; const W = l.split(' '); let run = 0; while (run < W.length) { const n = 1 + Math.floor(hash(id, 3 + q.S.seed) * 3), seg = W.slice(run, run + n).join(' '), sw = q.wd(seg, px, o), hide = hash(id, 9 + q.S.seed) > .3; if (hide) { const k = i / L.length; const a = .04 + k * .3, z = .56 + k * .28; const bar = q.R(x - px * .03, y0 + i * lh - px * .1, sw + px * .06, q.cr * px + px * .2, { from: 'l', col: 1 }); bar.sx = [[0, 1, q.e], [a, 1, q.e], [a + .13, 0, 'hold'], [z, 0, q.e], [z + .13, 1]]; const ax = bar.x, far = ax + bar.w; bar.ax = 0; bar.x = [[0, ax, q.e], [a, ax, q.e], [a + .13, far, 'hold'], [z - .001, ax, q.e], [z + .13, ax]]; } x += q.wd(seg + ' ', px, o) - .02 * px; run += n; id++; } });
}, [], { dur: 11 });
Y('s-textcols', 'Text columns', 'Editorial', 'slow', (q, p) => {
  const { w, h, m, cap, H, iw } = q, n = Math.round(p.n), g = cap * 1.2, cw = (iw - g * (n - 1)) / n, long = [q.body, q.sub + '.', q.body].join(' '), L = q.wrap(long, cw, cap, { small: 1 }), lh = cap * 1.36, reps = Math.max(1, Math.ceil(h * 1.1 / (L.length * lh))), B = Array(reps).fill(L).flat(), bh = B.length * lh;
  for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; for (let j = 0; j < 2; j++) q.T(B.join('\n'), m + i * (cw + g), 0, cap, { small: 1, w: 400, lead: 1.36, col: .62, Y: d > 0 ? [[0, (j - 1) * bh, 'lin'], [1, j * bh]] : [[0, j * bh, 'lin'], [1, (j - 1) * bh]] }); }
  const px = q.fit(q.long, iw - cap * 2, h * .2) * p.sz, rh = q.cr * px + cap * 2; H.forEach((s, i) => { const sw = q.wd(s, px) + cap * 2, V = [[0, .12], [1, .4], [0, .68], [1, .2]].map(([a, b]) => [m + a * (iw - sw), b * h + i * (rh + cap * .3)]); const gN = q.N({ x: q.seq(V.map(v => v[0]), i / H.length), y: q.seq(V.map(v => v[1]), i / H.length) }); q.R(0, 0, sw, rh, { p: gN }); q.T(s, cap, cap + q.cr * px, px, { p: gN, col: 0 }); });
}, [['n', 'Columns', 1, 6, 1, 4]], { dur: 16 });
Y('s-credits', 'Credits', 'Editorial', 'prog', q => {
  const { w, h, m, cap, p } = q, px = cap * 2.1 * p.sz, lh = px * 1.36, A = [...q.meta, ...q.meta, ...q.meta], n = A.length, bh = q.meta.length * lh * 3, ax = w * .36, g = q.N({ x: 0, y: [[0, 0, 'lin'], [1, -bh]] }); for (let r = 0; r < Math.ceil(h / bh) + 1; r++) A.forEach((s, i) => { const [a, ...b] = s.split(' '), y = m + r * bh + i * lh + q.cr * px; q.T(a, ax - cap, y, px, { p: g, al: 'r', small: 1, w: 400, col: .55, clip: [0, m * 2 + cap * 4, w, h] }); q.T(b.join(' ') || a, ax, y, px, { p: g, small: 1, w: 700, clip: [0, m * 2 + cap * 4, w, h] }); });
  q.R(0, 0, w, m * 1.4 + cap * 4, { col: 0 }); q.T(q.H.join(' '), m, m + q.cr * cap * 3.2, cap * 3.2, {}); q.s(q.wrap(q.sub, w * .3, cap, { small: 1 }).join('\n'), w - m, m, { al: 'r', w: 700 }); q.hl(m * 1.4 + cap * 4);
}, [], { dur: 16 });
Y('s-swap', 'Swap word', 'Editorial', 'statement', q => {
  const { w, h, m, iw, p, cap } = q, O = q.meta.slice(0, 6), pre = q.sub.split(' ').slice(0, 2).join(' ') || 'We make', L = ['We give', '', 'the room', 'it needs'], long = [...O, ...L].reduce((a, b) => q.wd(a, 1) > q.wd(b, 1) ? a : b), px = q.fit(long, iw, h * .125) * p.sz, lh = px * .98, y0 = h / 2 - 4 * lh / 2 + q.cr * px;
  L.forEach((s, i) => { if (s) q.T(s, m - px * .04, y0 + i * lh, px, { col: .32 }); }); const by = y0 + lh, top = by - q.cr * px - px * .16, hh = px * 1.16, n = O.length; O.forEach((s, i) => { q.T(s, m - px * .04, 0, px, { X: m - px * .04, Y: q.roll(i, n, by, by - hh, by + hh, .4), clip: [0, top, w, hh] }); });
  q.R(m, by + px * .14, iw, px * .035, { from: 'l', sx: q.seq(O.map(s => q.wd(s, px) / iw), .4) }); q.s(q.H.join(' '), m, m, { w: 700 }); O.forEach((s, i) => q.s(pad2(i + 1), m + i * cap * 2.4, h - m - cap, { w: 700, col: q.seq(O.map((_, j) => j === i ? 1 : .3), .4) }));
}, [], { dur: 12 });
Y('s-quote', 'Statement', 'Editorial', 'statement', q => {
  const { w, h, m, iw, ih, p, cap } = q, S3 = q.body.split(/(?<=\.)\s+/).slice(0, 4), n = S3.length, o = { w: 700, tr: -.04 }; S3.forEach((s, a) => { let px = q.k * .15 * p.sz, L; for (let i = 0; i < 40; i++) { L = q.wrap(s, iw, px, o); if (L.length * px <= ih - cap * 5) break; px *= .95; } L.forEach((l, i) => { const y = h - m - (L.length - 1 - i) * px * .98, hh = px * 1.2; q.T(l, m - px * .04, 0, px, { ...o, X: m - px * .04, Y: q.roll(a, n, y, y - hh, y + hh, i / L.length), clip: [0, y - px * .94, w, px * 1.18] }); }); });
  q.s(q.H.join(' '), m, m, { w: 700 }); S3.forEach((_, i) => { q.R(w - m - (n - i) * cap * 2.6, m + cap * .3, cap * 2.2, cap * .16, { col: .28 }); q.R(w - m - (n - i) * cap * 2.6, m + cap * .3, cap * 2.2, cap * .16, { from: 'l', sx: q.seq(S3.map((_, j) => j >= i ? 1 : 0), .5) }); });
}, [], { dur: 12 });
Y('s-pages', 'Pages', 'Editorial', 'slow', q => {
  const { w, h, m, iw, p, cap, H } = q, g = q.N({ x: 0, y: q.seq([0, -h, -2 * h], .2) }), px = q.fit(q.long, iw, h * .3) * p.sz, far = [0, 1, 2].map(i => i * h);
  const pg = (y, col) => q.R(0, y, w, h + 1, { p: g, col }); pg(0, 0); H.forEach((s, i) => { const f = q.N({ p: g, x: 0, y: q.seq([0, h * .34, h * .34], i * .3) }); q.T(s, m - px * .05, h - m - (H.length - 1 - i) * px * .85, px, { p: f }); }); q.s(q.sub, m, m, { p: g, w: 700 });
  pg(h, 1); const bp = cap * 2.5, b = q.wrap(q.body, iw, bp, { small: 1, w: 700 }); b.forEach((l, i) => q.T(l, 0, h + m + q.cr * bp + i * bp * 1.16, bp, { p: g, col: 0, small: 1, w: 700, X: q.seq([w * .4 + m, m, m], i / b.length) })); q.s('2', w - m, 2 * h - m - cap, { p: g, col: 0, al: 'r', w: 700 });
  pg(2 * h, 0); q.meta.slice(0, 6).forEach((s, i) => { const y = 2 * h + m + i * (h - 2 * m) / 6; q.R(m, y, iw, q.ln, { p: g, from: 'l', sx: q.seq([0, 0, 1], i / 6) }); q.T(s, 0, y + cap * .8 + q.cr * cap * 3.4, cap * 3.4, { p: g, X: q.seq([m - w * .3, m - w * .3, m], i / 6) }); q.s(pad2(i + 1), w - m, y + cap * .8, { p: g, al: 'r' }); });
  // the first page again, so the scroll can loop
  g.y = [[0, 0, q.e], ...(() => { const n = 3, tl = q.p.tr / n; return [0, 1, 2].flatMap(i => [[(i + 1) / n - tl, -i * h, q.e], [(i + 1) / n, -(i + 1) * h, q.e]]); })()].filter((v, i, A) => !i || v[0] > A[i - 1][0]); pg(3 * h, 0); H.forEach((s, i) => q.T(s, m - px * .05, 4 * h - m - (H.length - 1 - i) * px * .85, px, { p: g })); q.s(q.sub, m, 3 * h + m, { p: g, w: 700 });
}, [], { dur: 12 });
Y('s-specimen', 'Specimen', 'Editorial', 'system', q => {
  const { w, h, m, iw, p, cap } = q, G = ['Aa', 'Gg', 'R&', 'Qk', '?!'], n = G.length, px = Math.min(q.fit('Gg', iw * .98), h * .42 / q.cr) * p.sz, by = h * .56, hh = px * 1.2; G.forEach((s, i) => { q.T(s, m - px * .04, 0, px, { X: m - px * .04, Y: q.roll(i, n, by, by - hh, by + hh, .2), clip: [0, by - px * .9, w, px * 1.12] }); });
  q.hl(by); q.hl(by - q.cr * px); q.hl(by - .52 * px, { col: .4 }); q.s('Cap height', w - m, by - q.cr * px + cap * .4, { al: 'r', q: .8 }); q.s('x-height', w - m, by - .52 * px + cap * .4, { al: 'r', q: .8, col: .6 }); q.s('Baseline', w - m, by + cap * .4, { al: 'r', q: .8 });
  q.s(q.S.font, m, m, { w: 700, q: 1.6 }); q.s(q.sub, w - m, m, { al: 'r' }); const R = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789 &?!@%/()—'], z = [3.1, 3.1, 3.1]; const gp = Math.min(...R.map(s => q.fit(s, iw, 1e9, { small: 1, w: 700 }))); R.forEach((s, i) => { q.T(s, 0, h - m - (2 - i) * gp * 1.3, gp, { small: 1, w: i === 1 ? 400 : 700, X: q.io(m + (i % 2 ? 1 : -1) * w, m, m + (i % 2 ? -1 : 1) * w, i / 3), al: 'l' }); });
}, [], { dur: 12 });
Y('s-lineshift', 'Half lines', 'Editorial', 'statement', q => {
  const { w, h, m, iw, p, cap } = q, L = Array(Math.max(1, Math.ceil(6 / q.H.length))).fill(q.H).flat().slice(0, 8), n = L.length, px = q.fit(q.long, iw, h * .7 / n) * p.sz, lh = Math.min(px * .98, h * .8 / n), y0 = h / 2 - (n - 1) * lh / 2 + q.cr * px / 2; L.forEach((s, i) => { const y = y0 + i * lh, c = y - q.cr * px / 2, d = iw * .16 * (i % 2 ? -1 : 1); q.T(s, 0, y, px, { X: q.seq([m, m + d, m, m - d * .6], i / n), clip: [0, c - px, w, px] }); q.T(s, 0, y, px, { X: q.seq([m, m - d, m, m + d * .6], i / n), clip: [0, c, w, px] }); q.hl(c, { x0: 0, len: w, sx: q.seq([0, 1, 0, 1], i / n), col: 1 }); });
  q.s(q.sub, m, m, { w: 700 }); q.s(q.meta.slice(0, 4).join('  '), m, h - m - cap);
});
Y('s-outline', 'Outline run', 'Editorial', 'form', (q, p) => {
  const { w, h, m, iw, ih } = q, s = q.H.join(' '), px = q.fit(s, iw) * p.sz, lh = px * .92, n = Math.max(3, Math.floor((ih + px * .2) / lh)), y0 = m + (ih - (n - 1) * lh - q.cr * px) / 2 + q.cr * px; for (let i = 0; i < n; i++) { q.T(s, m, y0 + i * lh, px, { stroke: q.ln * 1.25, col: .85 }); const r = q.R(m, y0 + i * lh - px * .98, iw * 1.04, px * 1.2, { ghost: 1, from: 'l' }), u = i / n * .5; r.sx = [[0, 0, q.e], [u + .001, 0, q.e], [u + .22, 1, q.e], [u + .28, 1, 'hold']]; const x0 = r.x; r.x = [[0, x0, q.e], [u + .28, x0, q.e], [u + .5, x0 + iw * 1.05]]; q.T(s, m, y0 + i * lh, px, { matte: r }); }
}, [], { dur: 7 });

/* ================= Data ================= */
Y('s-number', 'Numerals', 'Data', 'form', q => {
  const { w, h, m, iw, p, cap } = q, n = Math.min(6, q.meta.length), px = Math.min(q.fit('00', iw * 1.04), h * .74 / q.cr) * p.sz, by = h * .5 + q.cr * px / 2, st = q.cr * px * 1.12;
  for (let i = 0; i < n; i++) { const V = Array.from({ length: n }, (_, j) => j === i ? by : ((i - j + n) % n) === 1 ? by + h : by - h); [...pad2(i + 1)].forEach((d, z) => q.T(d, 0, 0, px, { X: m - px * .05 + z * (iw - q.wd('0', px)), Y: q.roll(i, n, by, by - h, by + h, z * .8) })); const lp = cap * 2.4; q.T(q.M(i), 0, 0, lp, { X: m, Y: q.roll(i, n, h - m, h - m - lp * 1.4, h - m + lp * 1.4, .6), clip: [0, h - m - lp * .95, w, lp * 1.25] }); }
  q.R(0, h - m - cap * 3.6, w, h, { col: 0, o: 0 }); q.s(q.H.join(' '), m, m, { w: 700 }); q.s(q.sub, w - m, m, { al: 'r' }); q.hl(m + cap * 1.8, { col: .3 }); q.R(m, m + cap * 1.8 - q.ln * 1.5, iw, q.ln * 3, { from: 'l', sx: q.seq(Array.from({ length: n }, (_, i) => (i + 1) / n), .5) });
}, [], { dur: 12 });
Y('s-index', 'Index', 'Data', 'city', q => {
  const { w, h, m, iw, p, cap } = q, it = [...q.meta, ...q.H].slice(0, 8), n = it.length, top = m + cap * 3.2, rh = (h - m - top) / n, px = Math.min(rh * .66 / q.cr, q.fit(it.reduce((a, b) => q.wd(a, 1) > q.wd(b, 1) ? a : b), iw * .72)) * Math.min(1.1, p.sz); q.s(q.H.join(' '), m, m, { w: 700 }); q.s(q.sub, w - m, m, { al: 'r' });
  const ord = [0, 3, 1, 5, 2, 6].map(i => i % n), bar = q.R(0, 0, w, rh, { from: 'lt', X: 0, x: 0, Y: q.seq(ord.map(i => top + i * rh), .3) }); q.L.pop(); const row = (o, c) => it.forEach((s, i) => { const y = top + i * rh + rh / 2 + q.cr * px / 2; q.T(s, 0, y, px, { X: q.seq(ord.map(a => a === i ? m + cap * 2 : m), .3), col: c, ...o }); q.s(pad2(i + 1), w - m, y - q.cr * px / 2 - q.cr * cap / 2, { al: 'r', w: 700, col: c, ...o }); }); it.forEach((_, i) => q.hl(top + i * rh, { col: .35, x0: 0, len: w })); row({}, 1); q.L.push(bar); row({ matte: bar }, 0);
}, [], { dur: 12 });
Y('s-programme', 'Programme', 'Data', 'prog', q => {
  const { w, h, m, iw, p, cap, H } = q, px = q.fit(H.join(' '), iw, h * .2) * p.sz, it = q.meta, n = it.length, top = m + q.cr * px + px * .2 + cap * 1.8, rh = (h - m - top) / n, tp = Math.min(rh * .42 / q.cr, cap * 2.8); q.rise(H.join(' '), m - px * .05, m + q.cr * px, px, { d: 0 });
  it.forEach((s, i) => { const [a, ...b] = s.split(' '), y = top + i * rh, d = (i + 1) / (n + 1); q.R(m, y, iw, q.ln, { from: 'l', sx: q.io(0, 1, 0, d) }); q.rise(/^\d/.test(a) ? a : pad2(i + 1), m, y + cap * .8 + q.cr * tp, tp, { d, small: 1, w: 400 }); q.rise(/^\d/.test(a) ? b.join(' ') : s, m + iw * .3, y + cap * .8 + q.cr * tp, tp, { d, small: 1, w: 700 }); });
});
Y('s-strip', 'Number strip', 'Data', 'quiet', q => {
  const { w, h, m, p, cap } = q, n = 6, px = h * .62 / q.cr * p.sz, gw = Math.max(w * .62, q.wd('8', px) * 1.16), ks = Array.from({ length: n + 1 }, (_, i) => -i * gw), tl = q.p.tr / n, g = q.N({ x: [[0, w * .3, q.e], ...Array.from({ length: n }, (_, i) => [[(i + 1) / n - tl, w * .3 + ks[i], q.e], [(i + 1) / n, w * .3 + ks[i + 1], q.e]]).flat()].filter((v, i, A) => !i || v[0] > A[i - 1][0]), y: 0 }); for (let i = -1; i < n + 3; i++) { const d = ((i % n) + n) % n, x = i * gw; q.T(String(d + 1), x, h * .5 + q.cr * px / 2, px, { p: g }); q.s(q.M(d), x + cap * .4, h * .5 + q.cr * px / 2 + cap * 1.4, { p: g, w: 700, q: 1.3 }); q.R(x - gw * .05, m, q.ln, h - 2 * m, { p: g, from: 'ct', col: .3 }); }
  q.s(q.H.join(' '), m, m, { w: 700 }); q.s(q.sub, w - m, m, { al: 'r' });
}, [], { dur: 12 });
Y('s-chart', 'Column chart', 'Data', 'city', q => {
  const { w, h, m, iw, p, cap } = q, it = q.meta.slice(0, 6), n = it.length, g = cap * .5, cw = (iw - g * (n - 1)) / n, mh = h - 2 * m - cap * 6, y1 = h - m - cap * 2; q.s(q.H.join(' '), m, m, { w: 700, q: 1.6 }); q.s(q.sub, w - m, m, { al: 'r' });
  it.forEach((s, i) => { const V = [0, 1, 2, 3].map(j => .16 + .84 * hash(i * 3 + j * 7, q.S.seed + 2)), x = m + i * (cw + g), px = Math.min(cw * .74 / q.cr, q.fit(s, mh * .5)) * Math.min(1.15, p.sz), top = q.N({ x, y: q.seq(V.map(v => y1 - v * mh), i / n) }), bar = q.R(x, y1 - mh, cw, mh, { from: 'lb', sy: q.seq(V, i / n) }); q.T(s, cw / 2 + q.cr * px / 2, cap * .8, px, { p: top, r: -90, al: 'r', col: 0, matte: bar }); q.s(String(Math.round(V[0] * 100)), 0, -cap * 1.5, { p: top, w: 700, o: q.seq([1, 0, 0, 0], i / n) }); [1, 2, 3].forEach(j => q.s(String(Math.round(V[j] * 100)), 0, -cap * 1.5, { p: top, w: 700, o: q.seq([0, 1, 2, 3].map(z => z === j ? 1 : 0), i / n) })); q.s(pad2(i + 1), x, y1 + cap * .7); }); q.hl(y1);
});
Y('s-timeline', 'Timeline', 'Data', 'form', q => {
  const { w, h, m, p, cap } = q, it = q.meta.slice(0, 5), n = it.length, gap = w * .8, y = h * .58, tl = q.p.tr / n, G = [[0, m, q.e], ...Array.from({ length: n }, (_, i) => [[(i + 1) / n - tl, m - i * gap, q.e], [(i + 1) / n, m - (i + 1) * gap, q.e]]).flat()].filter((v, i, A) => !i || v[0] > A[i - 1][0]), g = q.N({ x: G, y: 0 }); q.hl(y, { x0: 0, len: w }); for (let i = -1; i < n + 2; i++) { const d = ((i % n) + n) % n, x = i * gap, px = Math.min(q.fit(it[d], gap * .96), h * .22 / q.cr) * p.sz; for (let t = 0; t < 10; t++) q.R(x + t * gap / 10, y - cap * (t ? .5 : 5), q.ln, cap * (t ? .5 : 5), { p: g, from: 'cb' }); q.T(it[d], x + cap * .6, y - cap * 1.4, px, { p: g }); const b = q.wrap(q.body.split('. ')[d % q.body.split('. ').length].replace(/\.?$/, '.'), gap * .6, cap * 1.3, { small: 1 }); q.s(b.join('\n'), x + cap * .6, y + cap * 1.6, { p: g, q: 1.3 }); q.s(pad2(d + 1), x + cap * .6, y - cap * 5, { p: g, w: 700, o: 0 }); }
  q.s(q.H.join(' '), m, m, { w: 700, q: 1.6 }); q.s(q.sub, w - m, m, { al: 'r' }); q.C(m, y, cap * .5, {});
}, [], { dur: 12 });
Y('s-contents', 'Contents', 'Data', 'prog', q => {
  const { w, h, m, iw, ih, p, cap } = q, it = q.meta.slice(0, 7).map(s => s.replace(/^\d\d:\d\d\s*/, '')), n = it.length, sm = cap * 1.7, rows = ih - cap * 4, sh = Math.min(rows / (n + 3.4), sm * 1.9), big = rows - sh * (n - 1), St = [...Array(n).keys()]; q.s(q.H.join(' '), m, m, { w: 700 }); q.s(q.sub, w - m, m, { al: 'r' });
  it.forEach((s, i) => { const bp = Math.min(q.fit(s, iw * .86), big * .5 / q.cr) * p.sz, ys = St.map(a => m + cap * 4 + (i > a ? (i - 1) * sh + big : i * sh)); const Yk = q.seq(ys, i / n); q.R(m, 0, iw, q.ln, { from: 'lt', X: m, Y: Yk }); q.T(pad2(i + 1), w - m, 0, sm, { small: 1, w: 400, al: 'r', X: w - m, Y: q.seq(ys.map(y => y + sh * .5 + q.cr * sm / 2), i / n) }); q.T(s, m, 0, bp, { X: m, Y: q.seq(ys.map((y, a) => a === i ? y + big * .5 + q.cr * bp / 2 : y + sh * .5 + q.cr * sm / 2), i / n), sx: q.seq(St.map(a => a === i ? 1 : sm / bp), i / n), sy: q.seq(St.map(a => a === i ? 1 : sm / bp), i / n), col: q.seq(St.map(a => a === i ? 1 : .55), i / n) }); });
}, [], { dur: 14 });
Y('s-ledger', 'Ledger', 'Data', 'city', (q, p) => {
  const { w, h, m, iw, ih, cap } = q, C = 4, R = Math.round(p.r), cw = iw / C, rh = (ih - cap * 5) / R, y0 = m + cap * 5, it = [...q.words, ...q.meta]; q.s(q.H.join(' '), m, m, { w: 700, q: 2 }); q.s(q.sub, w - m, m, { al: 'r' }); for (let i = 0; i <= R; i++) q.hl(y0 + i * rh, { col: .32, sx: q.io(0, 1, 0, i / R), from: i % 2 ? 'r' : 'l' }); for (let i = 1; i < C; i++) q.vl(m + i * cw, { y0, len: R * rh, col: .32, sy: q.io(0, 1, 0, i / C) });
  const hot = [[0, 1, 1, 2], [2, 0, 2, 1], [1, 3, 1, 2], [0, Math.max(0, R - 2), 3, 1]], bar = q.R(0, 0, cw, rh, { from: 'lt', X: q.seq(hot.map(a => m + a[0] * cw), .2), Y: q.seq(hot.map(a => y0 + a[1] * rh), .5), sx: q.seq(hot.map(a => a[2]), .4), sy: q.seq(hot.map(a => Math.min(a[3], R - a[1])), .7) }); q.L.pop(); const cells = (o, col) => { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c, s = c === 0 ? it[r % it.length] : c === 3 ? (hash(i, 5) * 99).toFixed(1) : c === 1 ? pad2(1 + Math.floor(hash(i, 2) * 28)) + '.' + pad2(1 + Math.floor(hash(i, 3) * 12)) : ['Open', 'Held', 'Moved', 'New'][Math.floor(hash(i, 4) * 4)], px = Math.min(cap * 1.7, rh * .5 / q.cr, q.fit(s, cw * .86, 1e9, { small: 1, w: 700 })) * Math.min(1.2, p.sz); q.T(s, m + c * cw + (c === 3 ? cw - cap * .4 : cap * .4), y0 + r * rh + rh / 2 + q.cr * px / 2, px, { small: 1, w: c ? 400 : 700, al: c === 3 ? 'r' : 'l', col, ...o }); } }; cells({}, 1); q.L.push(bar); cells({ matte: bar }, 0);
}, [['r', 'Rows', 3, 14, 1, 9]]);
Y('s-barcode', 'Barcode', 'Data', 'system', (q, p) => {
  const { w, h, m, iw, cap, H } = q, n = Math.round(p.n), ws = Array.from({ length: n }, (_, i) => [1, 1, 2, 3, 5][Math.floor(hash(i, 3 + q.S.seed) * 5)] + (i % 2 ? .6 : 0)), sum = ws.reduce((a, b) => a + b), px = q.fit(H.join(' '), iw, h * .2) * p.sz, bh = h - 2 * m - q.cr * px - cap * 5; let x = m; ws.forEach((v, i) => { const bw = v / sum * iw; if (i % 2 === 0) q.R(x, m + cap * 2, bw, bh, { from: i % 4 ? 'ct' : 'cb', sy: q.seq([1, .12 + .88 * hash(i, 7), 1, .12 + .88 * hash(i, 8)], i / n), sx: q.seq([1, 1, .5 + hash(i, 9), 1], i / n) }); x += bw; }); q.s(q.sub, m, m, { w: 700 }); q.s(q.M(0), w - m, m, { al: 'r' }); q.T(H.join(' '), m - px * .05, h - m, px); q.s(q.meta.slice(0, 6).join('   '), m, m + cap * 2 + bh + cap * .8);
}, [['n', 'Bars', 9, 81, 2, 41]]);
Y('s-tickers', 'Tickers', 'Data', 'sound', (q, p) => {
  const { w, h, m, cap, H } = q, n = Math.round(p.n), items = [...q.H, q.sub, ...q.meta]; const bh = h * .062, px = bh * .5 / q.cr, mid = [n / 2 - .5]; let hh = (h - n * bh); for (let i = 0; i < n; i++) { const top = i < n / 2, y = top ? i * bh : h - (n - i) * bh, inv = i % 2 === 0, s = [items[i % items.length], q.M(i + 2), q.M(i + 4)].join('  •  ') + '  •  ', sw = q.wd(s, px, { small: 1, w: 700 }) + px * .28, c = Math.ceil(w / sw) + 1, d = i % 2 ? 1 : -1; q.R(0, y, w, bh + .5, { col: inv ? 1 : 0 }); for (let j = 0; j < c; j++) q.T(s, 0, y + bh / 2 + q.cr * px / 2, px, { small: 1, w: 700, col: inv ? 0 : 1, X: d < 0 ? [[0, j * sw, 'lin'], [1, (j - 1) * sw]] : [[0, (j - 1) * sw, 'lin'], [1, j * sw]] }); }
  const a = Math.ceil(n / 2) * bh, b = h - Math.floor(n / 2) * bh, hp = q.fit(q.long, w - 2 * m, (b - a) * .84 / H.length) * p.sz, lh = Math.min(hp * .9, (b - a) * .9 / H.length); H.forEach((s, i) => q.rise(s, m - hp * .05, (a + b) / 2 - (H.length - 1) * lh / 2 + q.cr * hp / 2 + i * lh, hp, { d: i / H.length }));
}, [['n', 'Tickers', 2, 10, 1, 6]], { dur: 12 });

/* ================= More systems ================= */
Y('s-cards', 'Card stack', 'Systems', 'quiet', q => {
  const { w, h, m, iw, p, cap } = q, it = q.meta.slice(0, 5), n = it.length, hd = cap * 3.4; it.forEach((s, i) => { const V = Array.from({ length: n + 1 }, (_, j) => j >= i ? i * hd : h + 10), col = i % 2 ? 0 : 1, g = q.N({ x: 0, y: i ? q.seq(V, .3) : 0 }), px = q.fit(s, iw, h * .3) * p.sz; q.R(0, 0, w, h, { p: g, col: i % 2 ? 1 : .07 }); q.R(0, 0, w, q.ln, { p: g, col }); q.s(pad2(i + 1), m, cap * 1.1, { p: g, col, w: 700, q: 1.2 }); q.s(s, w - m, cap * 1.1, { p: g, col, al: 'r', q: 1.2 }); q.T(s, m - px * .05, h - n * hd + (n - i) * 0 - m, px, { p: g, col }); const b = q.wrap(q.body, iw * .6, cap * 1.2, { small: 1 }); q.s(b.slice(0, 6).join('\n'), m, hd * 1.6, { p: g, col, q: 1.2 }); });
}, [], { dur: 12 });
Y('s-labels', 'Rails', 'Systems', 'prog', (q, p) => {
  const { w, h, m, iw, ih, cap } = q, it = [...q.meta, ...q.words, q.sub].map(s => s.replace(/^\d\d:\d\d\s*/, '')), R = Math.round(p.r), rh = ih / R; for (let r = 0; r < R; r++) { const y = m + (r + .5) * rh; q.hl(y, { col: .3 }); const s = it[r % it.length], px = Math.min(rh * .46 / q.cr, q.fit(s, iw * .7)) * Math.min(1.15, p.sz), bw = q.wd(s, px) + rh * .5, room = iw - bw, V = [hash(r, 1), hash(r, 2), hash(r, 3), hash(r, 4)].map(v => m + v * room), g = q.N({ x: q.seq(V, r / R), y: y - rh * .41 }), inv = r % 3 !== 1; q.R(0, 0, bw, rh * .82, { p: g, col: inv ? 1 : 0 }); if (!inv) q.R(0, 0, bw, rh * .82, { p: g, stroke: q.ln * 1.3 }); q.T(s, rh * .25, rh * .41 + q.cr * px / 2, px, { p: g, col: inv ? 0 : 1 }); }
}, [['r', 'Rails', 4, 16, 1, 9]]);
Y('s-stairs', 'Stairs', 'Systems', 'statement', (q, p) => {
  const { w, h, m, iw, ih } = q, n = Math.round(p.n), s = q.words, rh = ih / n, px = rh * .9 / q.cr * p.sz; for (let i = 0; i < n; i++) { const x = s[i % s.length], sw = Math.min(q.wd(x, px), iw), f = i / (n - 1), R = iw - sw, V = [f, 1 - f, Math.abs(f * 2 - 1), .5 + .5 * Math.sin(f * TAU)].map(v => m + v * R), z = Math.min(1, iw / q.wd(x, px)); q.T(x, 0, m + (i + 1) * rh - rh * .05, px, { X: q.seq(V, f), sx: z, sy: z, col: 1 }); }
}, [['n', 'Steps', 4, 22, 1, 11]]);
Y('s-table', 'Offset rows', 'Systems', 'form', (q, p) => {
  const { w, h, m } = q, n = Math.round(p.n), T = [q.H.join(' '), q.sub, ...q.meta], rh = h / n; for (let i = 0; i < n; i++) { const s = T[i % T.length], px = rh * .74 / q.cr * Math.min(1.2, p.sz), one = q.wd(s, px) + px * .7, c = Math.ceil(w / one) + 3, d = i % 2 ? 1 : -1, tl = q.p.tr / 2, u = i / n * q.p.st * .3, K = [[0, 0, q.e], [u + .001, 0, q.e], [u + tl, 1, q.e], [Math.min(.999 - tl * .98, .5 + u * .9), 1, q.e], [Math.min(1, .5 + u * .9 + tl), 2]]; for (let j = 0; j < c; j++) q.T(s, 0, i * rh + rh / 2 + q.cr * px / 2, px, { col: j % 2 ? .28 : 1, X: K.map(([t, v, e]) => [t, d > 0 ? (j - 2.5 + v) * one : (j - .2 - v) * one, e]) }); q.R(0, i * rh, w, q.ln, { col: .3 }); }
}, [['n', 'Rows', 3, 16, 1, 8]], { dur: 9 });
Y('s-tabs', 'Tabs', 'Systems', 'city', q => {
  const { w, h, m, p, cap, iw } = q, it = q.meta.slice(0, 5), n = it.length, tw = w / n, th = cap * 3.4, back = []; it.forEach((s, i) => { const on = it.map((_, j) => j === i ? 1 : 0), g = q.N({ x: 0, y: q.seq(it.map((_, j) => j === i ? 0 : ((i - j + n) % n) === 1 ? h : ((i - j + n) % n) === n - 1 ? -h * .0 : h), .2) }); back.push(g); }); q.L = [];
  it.forEach((s, i) => { const Vx = it.map((_, j) => (i - j) * w), g = q.N({ x: q.seq(Vx.map(v => clamp(v, -w, w)), .2), y: th }), px = q.fit(s, iw, h * .36) * p.sz; q.T(s, m - px * .05, h - th - m, px, { p: g }); const b = q.wrap(q.body, iw * .56, cap * 1.35, { small: 1 }); q.s(b.join('\n'), m, m, { p: g, q: 1.35 }); q.T(String(i + 1), w - m, m + q.cr * cap * 12, cap * 12, { p: g, al: 'r' }); });
  const row = (o, c) => it.forEach((s, i) => q.s(s, i * tw + cap * .7, th / 2 - q.cr * cap * .6, { q: 1.15, w: 700, col: c, ...o })); q.R(0, 0, w, th, { col: 0 }); row({}, 1); const bar = q.R(0, 0, tw, th, { from: 'lt', X: q.seq(it.map((_, i) => i * tw), 0), Y: 0, y: 0 }); row({ matte: bar }, 0); q.R(0, th, w, q.ln * 1.4);
}, [], { dur: 12 });
Y('s-focus', 'Scale focus', 'Systems', 'system', q => {
  const { w, h, m, p, cap } = q, it = [...q.words, ...q.meta].slice(0, 6), n = it.length, big = .52, V = it.map((_, a) => a); it.forEach((s, i) => { const rowH = a => a === i ? h * big : h * (1 - big) / (n - 1), y = a => { let t = 0; for (let j = 0; j < i; j++) t += j === a ? h * big : h * (1 - big) / (n - 1); return t; }, H0 = h / n, Yk = q.seq(V.map(y), .5), r = q.R(0, 0, w, H0, { from: 'lt', X: 0, x: 0, Y: Yk, sy: q.seq(V.map(a => rowH(a) / H0 + .002), .5), col: q.seq(V.map(a => a === i ? 1 : 0), .5) }), px = h * (1 - big) / (n - 1) * .58 / q.cr, bp = q.fit(s, w - 2 * m, h * big * .6) * p.sz; q.R(0, 0, w, q.ln, { from: 'lt', X: 0, x: 0, Y: Yk, col: .4 }); q.T(s, 0, 0, bp, { X: m, x: m, Y: q.seq(V.map(a => a === i ? y(a) + rowH(a) - m * .9 : y(a) + rowH(a) / 2 + q.cr * px / 2), .5), sx: q.seq(V.map(a => a === i ? 1 : px / bp), .5), sy: q.seq(V.map(a => a === i ? 1 : px / bp), .5), col: q.seq(V.map(a => a === i ? 0 : 1), .5) }); q.T(pad2(i + 1), w - m, 0, cap * 1.2, { al: 'r', small: 1, w: 700, X: w - m, Y: q.seq(V.map(a => y(a) + (a === i ? m * .7 + cap : rowH(a) / 2 + q.cr * cap * .6)), .5), col: q.seq(V.map(a => a === i ? 0 : 1), .5) }); });
}, [], { dur: 12 });
Y('s-curtain', 'Curtain', 'Posters', 'form', (q, p) => {
  const { w, h, m, iw, cap } = q, n = Math.round(p.n), wd = q.words, sh = h / n; [0, 1].forEach(a => { const s = a ? (wd[1] || q.H.join(' ')) : wd[0], px = q.fit(s, iw), sy = (h - 2 * m) / (q.cr * px) * p.sz; for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; q.T(s, 0, h - m, px, { sx: 1, sy, X: q.seq(a ? [m + d * w, m] : [m, m - d * w], i / n), clip: [0, i * sh - 2, w, sh + 4] }); } });
}, [['n', 'Bands', 2, 24, 1, 9]], { dur: 7, caps: 'upper' });
Y('s-orbitposter', 'Rotation', 'Posters', 'slow', q => {
  const { w, h, m, k, p, cap, H } = q, s = H.join(' ') + ' ', g = q.N({ x: w / 2, y: h / 2, r: [[0, 0, q.e], [.25 - q.p.tr * .22, 0, q.e], [.25, 90, q.e], [.5 - q.p.tr * .22, 90, q.e], [.5, 180, q.e], [.75 - q.p.tr * .22, 180, q.e], [.75, 270, q.e], [1 - q.p.tr * .22, 270, q.e], [1, 360]] }), px = q.fit(q.long, k * .9, k * .4) * p.sz; for (let i = 0; i < 4; i++) { const a = q.N({ p: g, x: 0, y: 0, r: i * 90 }); q.T(H[i % H.length], -k * .46, -k * .46 + q.cr * px * .62, px * .62, { p: a, col: i ? .24 + .1 * i : 1 }); q.s(q.M(i), -k * .46, -k * .46 + q.cr * px * .62 + px * .17, { p: a, w: 700 }); }
  const u = q.N({ x: w / 2, y: h / 2 }), b = q.wrap(q.body, k * .42, cap * 1.1, { small: 1 }); q.s(b.join('\n'), -k * .21, -b.length * cap * 1.1 * 1.22 / 2, { p: u, q: 1.1 });
}, [], { dur: 12 });
