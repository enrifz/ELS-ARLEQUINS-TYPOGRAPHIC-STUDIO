// Effects drawn letter by letter on the 2D canvas.
// params: [key,label,min,max,step,default] for sliders, [key,label,[options],defaultIndex] for choices.
const FX = [], BW = { bg: '#080808', fg: '#f2f2f0', ac: '#6c6c6c', font: 'Helvetica', weight: 700 };
const E = (id, name, cat, d, params, pre, o) => FX.push({ id, name, cat, d: { ...BW, ...d }, params, pre, ...o });
// one centred glyph: a single font size plus a scale keeps the browser's glyph cache warm
const g1 = (c, S, g, x, y, px) => { const k = px / 100; c.font = fnt(S, 100); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.save(); c.translate(x, y); c.scale(k, k); c.fillText(g, 0, capR(S) * 50); c.restore(); };
const at = (c, x, y, r, f) => { c.save(); c.translate(x, y); if (r) c.rotate(r); f(); c.restore(); };
const shade = (S, k) => mixc(S.bg, S.fg, k); // from background to main colour
const hair = (c, k, w = 1.6) => { c.lineWidth = k * w / 1000; c.lineJoin = c.lineCap = 'round'; };

/* ================= Paths ================= */
E('helix', 'Helix', 'Paths', { text: 'every letter keeps turning', dur: 8, weight: 700, caps: 'upper' },
  [['n', 'Columns', 6, 60, 1, 30], ['rows', 'Helices', 1, 6, 1, 3], ['tw', 'Turns', .5, 5, .5, 1.5], ['amp', 'Height', .1, 1, .01, .8], ['r', 'Disc size', .2, 1.4, .01, .84], ['disc', 'Discs', 0, 1, 1, 1], ['rung', 'Rungs', 0, 1, .01, .35]],
  [['Triple', {}], ['Single strand', { rows: 1, n: 22, amp: .5, tw: 1 }], ['Bare letters', { disc: 0, rung: 0, r: 1.3 }], ['Dense', { rows: 5, n: 54, r: .95 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S), m = .1 * k, sp = (W - 2 * m) / (p.n - 1 || 1), rh = (H - 2 * m) / p.rows, A = rh / 2 * p.amp, R = Math.min(sp * .5, rh * .2) * p.r * 1.15 * S.size, o = [];
    for (let r = 0; r < p.rows; r++) for (let i = 0; i < p.n; i++) {
      const a = TAU * (i / p.n * p.tw + t * (r % 2 ? -1 : 1) + r * .17), x = m + i * sp, y = m + rh * (r + .5), s = Math.sin(a) * A, z = Math.cos(a);
      if (p.rung) { c.strokeStyle = shade(S, .3 * p.rung + .04); hair(c, k, 1.1); c.beginPath(); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke(); }
      o.push([z, x, y + s, i], [-z, x, y - s, i + 7]);
    }
    o.sort((a, b) => a[0] - b[0]).forEach(([z, x, y, i]) => { const f = (z + 1) / 2, col = shade(S, .16 + .84 * f * f), rr = R * (.72 + .28 * f); c.fillStyle = col; if (p.disc) { c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); c.fillStyle = S.bg; } g1(c, S, g[i % g.length], x, y, rr * (p.disc ? 1.15 : 2.1)); });
  } });
E('twist', 'Twist', 'Paths', { text: 'CONTINUUM', dur: 8 },
  [['n', 'Rows', 4, 50, 1, 22], ['rep', 'Words around', 1, 6, 1, 3], ['r', 'Radius', .15, .7, .01, .43], ['tw', 'Twist', -2, 2, .01, .34], ['wav', 'Sway', 0, 1, .01, .22], ['px', 'Text size', .2, 1.2, .01, .5], ['back', 'Far side', 0, 1, .01, .16]],
  [['Column', {}], ['Corkscrew', { tw: 1.2, wav: 0 }], ['Heavy', { n: 9, rep: 1, px: .82, tw: .3 }], ['Fine', { n: 44, px: .55, r: .36 }]], {
  draw(c, S, W, H, t, p, k) {
    const s = flat(S), A = Array.from(s), m = .13 * k, sp = (H - 2 * m) / p.n, px = sp * p.px / capR(S) * S.size, R = p.r * W, o = [];
    const w = wid(S, s, px), adv = w / (TAU * R / p.rep) * (TAU / p.rep), fit = Math.min(1, (TAU / p.rep * .82) / (w / R)); let pre = 0; const ps = A.map(g => { const q = wid(S, g, px), a = (pre + q / 2) / R * fit; pre += q; return a; });
    for (let r = 0; r < p.n; r++) { const y = m + (r + .5) * sp, base = TAU * (t / p.rep * 1 + (r / p.n) * p.tw + p.wav * .25 * Math.sin(TAU * (r / p.n - t))); for (let j = 0; j < p.rep; j++) A.forEach((g, i) => { if (g === ' ') return; const a = base + j * TAU / p.rep + ps[i] - w / R * fit / 2, z = Math.cos(a); if (z < 0 && !p.back) return; o.push([z, W / 2 + Math.sin(a) * R, y, g]); }); }
    o.sort((a, b) => a[0] - b[0]); c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const cy = capR(S) * px / 2;
    for (const [z, x, y, g] of o) { c.fillStyle = shade(S, z < 0 ? p.back * (.35 - z * .65) : .12 + .88 * Math.pow(z, .8)); c.save(); c.translate(x, y + cy); c.scale((z < 0 ? -1 : 1) * Math.max(.04, Math.abs(z)) * fit, 1); c.fillText(g, 0, 0); c.restore(); }
  } });
E('vinyl', 'Vinyl', 'Paths', { text: 'SIDE A • 33 RPM • ', dur: 8 },
  [['px', 'Text size', .04, .4, .005, .165], ['r', 'Radius', .1, .5, .005, .36], ['cut', 'Cuts', 1, 9, 1, 1], ['off', 'Slip', 0, 1, .01, .42], ['gap', 'Groove', 0, .02, .0005, .004], ['rings', 'Rings', 1, 4, 1, 1]],
  [['Split', {}], ['Two grooves', { cut: 2, off: .22 }], ['Finely cut', { cut: 7, off: .25 }], ['LP', { rings: 3, px: .1, r: .42, cut: 2 }]], {
  draw(c, S, W, H, t, p, k) {
    const s = flat(S) + ' ', A = Array.from(s); c.translate(W / 2, H / 2);
    for (let q = 0; q < p.rings; q++) {
      const px = p.px * k * S.size / capR(S), h = capR(S) * px, R = p.r * k - q * h * 1.35, rep = Math.max(1, Math.round(TAU * R / wid(S, s, px))), adv = A.map(g => wid(S, g, px)), sum = adv.reduce((a, b) => a + b) * rep, nb = p.cut + 1; if (R < h * .6) continue;
      for (let b = 0; b < nb; b++) {
        const r0 = R - h * .56 + h * 1.12 * b / nb + (b ? p.gap * k / 2 : 0), r1 = R - h * .56 + h * 1.12 * (b + 1) / nb - (b < nb - 1 ? p.gap * k / 2 : 0); if (r1 <= r0) continue;
        c.save(); c.beginPath(); c.arc(0, 0, r1, 0, TAU); c.arc(0, 0, Math.max(0, r0), 0, TAU, true); c.clip();
        let a = (q % 2 ? -1 : 1) * TAU * t + (b - (nb - 1) / 2) * p.off * 1.1 * Math.sin(TAU * t) * pong(t * 2, .35); c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        for (let j = 0; j < rep; j++) A.forEach((g, i) => { const da = adv[i] / sum * TAU; if (g !== ' ') { c.save(); c.rotate(a + da / 2); c.fillStyle = ink(S, i, A.length); c.fillText(g, 0, -R + h / 2); c.restore(); } a += da; }); c.restore();
      }
    }
  } });
E('rings', 'Dial', 'Paths', { text: 'Set the needle down and wait\nLet the line travel\nTurn it once, turn it twice\nThen the words\nwill meet', dur: 10 },
  [['px', 'Text size', .015, .14, .001, .046], ['r', 'Outer radius', .15, .55, .005, .44], ['gap', 'Line gap', .8, 3, .01, 1.82], ['band', 'Labels', 0, 1, 1, 1], ['sp', 'Spread', 0, 1, .01, .85], ['hold', 'Rest', 0, .8, .01, .3]],
  [['Labels', {}], ['Bare lines', { band: 0, px: .05 }], ['Large', { px: .075, gap: 1.4, r: .5 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, px = p.px * k * S.size / capR(S), h = capR(S) * px; c.translate(W / 2, H / 2);
    L.forEach((s, i) => { const R = p.r * k - i * h * p.gap; if (R < h) return; const w = wid(S, s, px), half = w / R / 2, tt = stp(t - i * .035 * p.sp + 1, p.hold), a0 = TAU * (tt - .02) + (i % 2 ? -1 : 1) * p.sp * .9 * Math.sin(TAU * (t + i * .09)) + i * .12; const col = ink(S, i, n);
      if (p.band) { c.strokeStyle = col; c.lineWidth = h * 1.62; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, R, a0 - half - h * .55 / R - Math.PI / 2, a0 + half + h * .55 / R - Math.PI / 2); c.stroke(); }
      c.fillStyle = p.band ? S.bg : col; c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let a = a0 - half; for (const g of s) { const da = wid(S, g, px) / R; c.save(); c.rotate(a + da / 2); c.fillText(g, 0, -R + h / 2); c.restore(); a += da; } });
  } });
E('lines', 'Flow lines', 'Paths', { text: 'direction', dur: 10, caps: 'lower' },
  [['r', 'Node size', .008, .08, .001, .024], ['ln', 'Line', .4, 8, .1, 1.5], ['mv', 'Movement', 0, 1, .01, .8], ['cur', 'Curve', 0, 1.4, .01, .8], ['arr', 'Arrows', 0, 4, 1, 1], ['ring', 'Hollow', 0, 1, 1, 0]],
  [['Map', {}], ['Taut', { cur: 0, arr: 2 }], ['Hollow', { ring: 1, r: .036, ln: 2.4 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S).slice(0, 40), n = g.length, R = p.r * k * S.size, P = g.map((_, i) => { const a = TAU * (t + hash(i, S.seed)); return [W * (.5 + (fract(i * .7549 + S.seed * .37) - .5) * .7 + p.mv * .12 * Math.cos(a) * (i % 3 ? 1 : -1)), H * (.5 + (fract(i * .5698 + S.seed * .61) - .5) * .74 + p.mv * .11 * Math.sin(a))]; });
    const seg = i => { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], e = P[(i + 2) % n], f = p.cur / 3; return [b, [b[0] + (d[0] - a[0]) * f, b[1] + (d[1] - a[1]) * f], [d[0] - (e[0] - b[0]) * f, d[1] - (e[1] - b[1]) * f], d]; };
    c.strokeStyle = c.fillStyle = S.fg; hair(c, k, p.ln); c.beginPath(); c.moveTo(...P[0]); for (let i = 0; i < n; i++) { const s = seg(i); c.bezierCurveTo(...s[1], ...s[2], ...s[3]); } c.stroke();
    for (let i = 0; i < n; i++) { const [a, b, d, e] = seg(i), B = q => [0, 1].map(j => (1 - q) ** 3 * a[j] + 3 * (1 - q) ** 2 * q * b[j] + 3 * (1 - q) * q * q * d[j] + q ** 3 * e[j]); for (let m = 0; m < p.arr; m++) { const q = .12 + .76 * fract((m + .5) / p.arr + t * 2), x = B(q), y = B(q + .01), z = k * .0062 * Math.sqrt(p.ln / 1.5); at(c, ...x, Math.atan2(y[1] - x[1], y[0] - x[0]), () => { c.beginPath(); c.moveTo(z * 1.5, 0); c.lineTo(-z, z); c.lineTo(-z, -z); c.closePath(); c.fill(); }); } }
    P.forEach((a, i) => { c.beginPath(); c.arc(...a, R, 0, TAU); c.fillStyle = p.ring ? S.bg : ink(S, i, n); c.fill(); if (p.ring) c.stroke(); c.fillStyle = p.ring ? S.fg : S.bg; g1(c, S, g[i], a[0], a[1] - (/[a-z]/.test(g[i]) && !/[bdfhklt]/.test(g[i]) ? R * .12 : 0), R * 1.3); });
  } });
E('sphere', 'Sphere', 'Paths', { text: 'ORBITAL', dur: 12 },
  [['n', 'Letters', 20, 600, 1, 170], ['r', 'Radius', .15, .6, .01, .42], ['px', 'Text size', .01, .12, .001, .04], ['tilt', 'Tilt', -80, 80, 1, 20], ['back', 'Far side', 0, 1, .01, .32], ['mode', 'Arrangement', ['Scattered', 'Rows'], 0]],
  [['Constellation', {}], ['Text globe', { mode: 1, n: 300, px: .036, back: .12 }], ['Dust', { n: 520, px: .02 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S), R = p.r * k * S.size, px = p.px * k * S.size / capR(S), ti = p.tilt * TAU / 360, o = [], n = p.n, rows = Math.round(Math.sqrt(n * .8));
    const put = (la, lo, ch) => { const cl = Math.cos(la), x = cl * Math.sin(lo), z0 = cl * Math.cos(lo), y0 = Math.sin(la), y = y0 * Math.cos(ti) - z0 * Math.sin(ti), z = y0 * Math.sin(ti) + z0 * Math.cos(ti); const nx = -y0 * Math.sin(lo), ny = cl * Math.cos(ti) + y0 * Math.cos(lo) * Math.sin(ti); o.push([z, x, y, ch, Math.cos(lo), -Math.sin(lo) * Math.sin(ti), nx, ny]); };
    if (p.mode) for (let r = 0; r < rows; r++) { const la = ((r + .5) / rows - .5) * Math.PI * .92, m = Math.max(1, Math.round(Math.cos(la) * rows * 2.4 / g.length)) * g.length; for (let i = 0; i < m; i++) put(la, i / m * TAU + TAU * t * (r % 2 ? 1 : -1), g[i % g.length]); }
    else for (let i = 0; i < n; i++) put(Math.asin(1 - 2 * (i + .5) / n), i * 2.39996 + TAU * t, g[Math.floor(hash(i, S.seed) * g.length)]);
    o.sort((a, b) => a[0] - b[0]); c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (const [z, x, y, ch, a, b, nx, ny] of o) { const f = (z + 1) / 2, al = z < 0 ? p.back * (.35 + .65 * f) : lerp(p.back, 1, Math.pow(z, .7)); if (al < .02) continue; c.save(); c.fillStyle = shade(S, al); c.transform(a * (.7 + .3 * f), b * (.7 + .3 * f), nx * (.7 + .3 * f), ny * (.7 + .3 * f), W / 2 + x * R, H / 2 + y * R); c.fillText(ch, 0, capR(S) * px / 2); c.restore(); }
  } });
E('orbitext', 'Vortex', 'Paths', { text: 'everything that moves leaves a line behind it and every line wants to become a letter so we keep turning until the page begins to read itself', dur: 12, weight: 700 },
  [['n', 'Rings', 2, 16, 1, 8], ['r0', 'Inner radius', .02, .4, .005, .13], ['r1', 'Outer radius', .2, .7, .005, .45], ['px', 'Text size', .01, .08, .001, .031], ['foc', 'Focus', .5, 8, .1, 2.6], ['sw', 'Sweep', -2, 2, .05, .75], ['dim', 'Quiet letters', 0, .6, .01, .13]],
  [['Sweep', {}], ['Spiral arms', { sw: 1.8, foc: 4, n: 12, px: .024 }], ['Even', { foc: .5, dim: .5 }]], {
  draw(c, S, W, H, t, p, k) {
    const A = Array.from(flat(S) + ' '), px = p.px * k * S.size / .72; let i = 0; c.translate(W / 2, H / 2); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (let r = 0; r < p.n; r++) { const q = p.n > 1 ? r / (p.n - 1) : 1, R = lerp(p.r0, p.r1, q) * k, m = Math.max(6, Math.floor(TAU * R / (px * .82))), d = r % 2 ? 1 : -1;
      for (let j = 0; j < m; j++) { const a = j / m * TAU + d * TAU * t * (r % 3 ? 0 : 1) * 0 + d * .35 * Math.sin(TAU * (t + q)), f = Math.pow(.5 + .5 * Math.cos(a - TAU * (t + q * p.sw)), p.foc), g = A[i++ % A.length]; if (g === ' ') continue; c.save(); c.rotate(a); c.translate(0, -R); const s = .42 + .72 * f; c.scale(s, s); c.fillStyle = shade(S, p.dim + (1 - p.dim) * f); c.font = fnt(S, px); c.fillText(g, 0, px * .25); c.restore(); } }
  } });
E('spiral', 'Spiral', 'Paths', { text: 'DOWN AND DOWN AND ', dur: 10 },
  [['tw', 'Letters per turn', 6, 40, 1, 17], ['gr', 'Growth', 1.2, 4, .01, 1.95], ['sz', 'Text size', .3, 1.6, .01, 1], ['skew', 'Squash', .3, 1, .01, 1], ['fade', 'Centre fade', 0, 1, .01, .5]],
  [['Descent', {}], ['Tight', { gr: 1.45, tw: 26 }], ['Tilted', { skew: .5, gr: 2.2 }]], {
  draw(c, S, W, H, t, p, k) {
    const A = Array.from(flat(S) + ' '), L = A.length, g = Math.pow(p.gr, 1 / p.tw), da = TAU / p.tw, D = Math.hypot(W, H) * .62 / p.skew; c.translate(W / 2, H / 2); c.scale(1, p.skew); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = fnt(S, 100);
    const lo = Math.floor(Math.log(.006) / Math.log(g)), hi = Math.ceil(Math.log(D / k * (p.gr)) / Math.log(g)), sh = t * L;
    for (let i = lo + Math.floor(sh) - 1; i < hi + sh + 1; i++) { const q = i - sh, R = k * Math.pow(g, q), ch = A[((i % L) + L) % L]; if (ch === ' ' || R > D * 1.2) continue; const px = R * da * 1.12 * p.sz * S.size, f = clamp(R / k * 7); c.save(); c.rotate(q * da); c.translate(0, -R); c.scale(px / 100, px / 100); c.fillStyle = S.mix === 'solid' ? shade(S, lerp(1, f, p.fade)) : ink(S, ((i % L) + L) % L, L); c.fillText(ch, 0, capR(S) * 50); c.restore(); }
  } });
E('orbit', 'Orbit', 'Paths', { text: 'PERIHELION\nAPHELION\nECLIPTIC', dur: 10, weight: 700 },
  [['r', 'Radius', .15, .6, .005, .43], ['px', 'Text size', .02, .2, .002, .056], ['tilt', 'Openness', .05, 1, .01, .3], ['fan', 'Fan', 0, 180, 1, 180], ['rep', 'Words per orbit', 1, 5, 1, 2], ['far', 'Far side', 0, 1, .01, .2], ['per', 'Perspective', 0, .8, .01, .42]],
  [['Atom', {}], ['Halo', { fan: 0, tilt: .28, r: .5 }], ['Fine', { px: .035, rep: 5, fan: 160 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, o = [], R = p.r * k * S.size, px = p.px * k * S.size / capR(S); c.translate(W / 2, H / 2);
    L.forEach((s, j) => { const th = (n > 1 ? j / n : 0) * p.fan * TAU / 360 - .35, d = j % 2 ? -1 : 1, A = Array.from(s), w = wid(S, s, px); for (let q = 0; q < p.rep; q++) { let x0 = -w / 2; for (const g of A) { const gw = wid(S, g, px), a = -(x0 + gw / 2) / R + TAU * (d * t / p.rep * 1 + q / p.rep + j * .21); x0 += gw; if (g === ' ') continue; const z = Math.cos(a), pr = 1 / (1 - p.per * z * .5), x = -Math.sin(a) * R * pr, y = z * R * p.tilt * pr; o.push([z, x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th), g, a, th, pr, j]); } } });
    o.sort((a, b) => a[0] - b[0]); c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (const [z, x, y, g, a, th, pr, j] of o) { c.save(); c.translate(x, y); c.rotate(th); c.transform(Math.cos(a) * pr, Math.sin(a) * p.tilt * pr, 0, pr, 0, 0); c.fillStyle = S.mix === 'solid' ? shade(S, lerp(p.far, 1, smooth((z + .55) / 1.2))) : ink(S, j, n); c.fillText(g, 0, capR(S) * px / 2); c.restore(); }
  } });

/* ================= Layout ================= */
E('stretch', 'Stretch', 'Layout', { text: 'GIVE\nWAY', margin: .035, dur: 6 },
  [['v', 'Row stretch', 0, .98, .01, .84], ['h', 'Letter stretch', 0, .98, .01, .74], ['gap', 'Gap', 0, .06, .001, .012], ['ph', 'Stagger', 0, 1, .01, .5], ['snap', 'Snap', 0, 1, .01, .65]],
  [['Elastic', {}], ['Rows only', { h: 0, v: .92 }], ['Letters only', { v: 0, h: .9 }], ['Calm', { snap: 0, v: .5, h: .4 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, m = S.margin * k, g = p.gap * k, f = (x, a) => { const s = .5 + .5 * Math.sin(TAU * x), e = pong(x + .25, .1); return Math.max(.05, 1 - a + 2 * a * lerp(s, e, p.snap)); };
    const hs = L.map((_, i) => n > 1 ? f(t + i * p.ph, p.v) : 1), hsum = hs.reduce((a, b) => a + b), ih = (H - 2 * m) * S.size - g * (n - 1); let y = H / 2 - (ih + g * (n - 1)) / 2, gi = 0; const tot = L.join('').length;
    L.forEach((s, i) => { const A = Array.from(s), h = hs[i] / hsum * ih, ws = A.map((q, j) => (q === ' ' ? .3 : clamp(wid({ ...S, track: 0 }, q, 1), .3, 1)) * f(t + j / A.length * .8 + i * p.ph, p.h)), w = ws.reduce((a, b) => a + b), iw = (W - 2 * m) * S.size - g * (A.length - 1); let x = W / 2 - (iw + g * (A.length - 1)) / 2;
      A.forEach((q, j) => { const cw = ws[j] / w * iw; if (q !== ' ') box(c, S, q, x, y, cw, h, ink(S, gi, tot)); gi++; x += cw + g; }); y += h + g; });
  } });
E('accordion', 'Spacing', 'Layout', { text: 'BREATHE', dur: 8 },
  [['n', 'Rows', 3, 60, 1, 34], ['min', 'Narrowest', 0, 1, .01, .02], ['w', 'Waves', .5, 4, .1, 1.5], ['al', 'Anchor', ['Centre', 'Left', 'Right', 'Alternate'], 1], ['px', 'Text size', .2, 1.4, .01, .6], ['wd', 'Widest', .3, 1, .01, .82]],
  [['Sail', {}], ['Hourglass', { al: 0, n: 26 }], ['Zipper', { al: 3, n: 18, w: 2 }], ['Loud', { n: 9, px: .92, w: 1, wd: 1 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = Array.from(flat(S)), m = .12 * k, sp = (H - 2 * m) / p.n, px = sp * p.px / capR(S) * S.size; c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const gw = g.map(q => c.measureText(q).width), sum = gw.reduce((a, b) => a + b, 0), full = (W - 2 * m) * p.wd;
    for (let i = 0; i < p.n; i++) { const e = .5 + .5 * Math.sin(TAU * (t + i / p.n * p.w)), extra = lerp(p.min, 1, smooth(e)) * Math.max(0, full - sum) / Math.max(1, g.length - 1), w = sum + extra * (g.length - 1), al = p.al === 3 ? 1 + i % 2 : p.al; let x = al === 1 ? m + (W - 2 * m) * (1 - p.wd) / 2 : al === 2 ? W - m - (W - 2 * m) * (1 - p.wd) / 2 - w : (W - w) / 2; const y = m + (i + .5) * sp + capR(S) * px / 2;
      g.forEach((q, j) => { c.fillStyle = ink(S, S.mix === 'grad' ? i : j, S.mix === 'grad' ? p.n : g.length); c.fillText(q, x + gw[j] / 2, y); x += gw[j] + extra; }); }
  } });
E('reflow', 'Reflow', 'Layout', { text: 'TYPE IS\nNEVER\nSTILL\nIT ONLY\nWAITS\nFOR ITS\nTURN', weight: 400, track: -.03, margin: .055, dur: 8 },
  [['st', 'Stagger', 0, 1, .01, .55], ['hold', 'Rest', 0, .8, .01, .25], ['lead', 'Line height', .7, 1.6, .01, 1.02], ['skew', 'Lean', 0, 1.2, .01, 1], ['alt', 'Alternate sides', 0, 1, 1, 1]],
  [['Cross', {}], ['Together', { alt: 0, st: .9 }], ['Upright', { skew: 0 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, m = S.margin * k, mw = Math.max(...L.map(s => wid(S, s, 1))), px = Math.min((W - 2 * m) * .74 / mw, (H - 2 * m) / ((n - 1) * p.lead + 1) / capR(S) * .92) * S.size, cap = capR(S) * px, lh = Math.min((H - 2 * m - cap) / Math.max(1, n - 1), cap * 1.4 * p.lead), y0 = H / 2 - (n - 1) * lh / 2; let gi = 0; const tot = L.join('').length;
    // a line crosses the page one letter at a time: letters behind the crossing point have arrived, the one crossing spans the whole gap
    L.forEach((s, i) => { const A = Array.from(s), w = wid(S, s, px), room = W - 2 * m - w, q = pong(t - i / n * p.st * .22 + (p.alt && i % 2 ? .5 : 0), p.hold), y = y0 + i * lh + cap / 2, pos = q * A.length; let x = m; c.font = fnt(S, px); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      A.forEach((g, j) => { const gw = wid(S, g, px), r = A.length - 1 - j, e = clamp(pos - r), l = r < pos - 1 ? 1 : r > pos ? 0 : e, xl = x + room * (l === 1 ? 1 : 0); c.fillStyle = ink(S, gi++, tot); x += gw;
        if (l <= 0 || l >= 1) { if (g !== ' ') c.fillText(g, x - gw + room * l, y); return; } if (g === ' ') return;
        const a = smooth(l), foot = x - gw + room * Math.max(0, a * 2 - 1), head = x - gw + room * Math.min(1, a * 2); c.save(); c.transform(1 + Math.abs(head - foot) / gw * (1 - p.skew) * .9, 0, -(head - foot) / cap * p.skew, 1, p.skew ? foot : Math.min(foot, head), y); c.fillText(g, 0, 0); c.restore(); }); });
  } });
E('boxes', 'Blocks', 'Layout', { text: 'SET THE TONE THEN CUT IT INTO SMALL EVEN PIECES', dur: 6 },
  [['px', 'Text size', .02, .16, .001, .056], ['pad', 'Padding', 0, .8, .01, .24], ['gap', 'Gap', 0, 1, .01, .12], ['st', 'Stagger', 0, 1, .01, .7], ['line', 'Outlined', 0, 1, 1, 0], ['al', 'Align', ['Centre', 'Left', 'Right'], 0]],
  [['Labels', {}], ['Left', { al: 1, px: .075 }], ['Outline', { line: 1, gap: .3 }]], {
  draw(c, S, W, H, t, p, k) {
    const w = wordsOf(S), n = w.length; let px = p.px * k * S.size / capR(S); const mw = Math.max(...w.map(s => wid(S, s, 1))); px = Math.min(px, W * .86 / (mw + p.pad * 2), H * .88 / n / (capR(S) + p.pad * 1.3 + p.gap)); const h = px * (capR(S) + p.pad * 1.3), sp = h + p.gap * px, y0 = H / 2 - (n - 1) * sp / 2, m = .09 * k;
    const lab = (s, x, y, bw, hh, col, full) => { if (bw < .5) return; c.fillStyle = col; if (p.line) { c.strokeStyle = col; hair(c, k, 2.4); c.strokeRect(x, y - hh / 2, bw, hh); } else c.fillRect(x, y - hh / 2, bw, hh); c.save(); c.beginPath(); c.rect(x, y - hh / 2, bw, hh); c.clip(); c.translate(x + bw / 2, y); c.scale(bw / full, 1); c.fillStyle = p.line ? col : S.bg; mid(c, S, s, 0, 0, px); c.restore(); };
    w.forEach((s, i) => { const full = wid(S, s, px) + p.pad * px * 2, q = expo((fract(t - i / n * p.st * .6 + 1) - .1) / .42), d = i % 2 ? -1 : 1, x = p.al === 1 ? m : p.al === 2 ? W - m - full : W / 2 - full / 2, y = y0 + i * sp, col = ink(S, i, n), g = q > 0 && q < 1 ? px * .045 : 0, a = (full - g) * q, dim = mixc(col, S.ac, Math.min(1, q * 1.6));
      if (q <= 0 || q >= 1) return lab(s, x, y, full, h, col, full); if (d > 0) { lab(s, x, y, a, h, col, full); lab(s, x + a + g, y, full - a - g, h, dim, full); } else { lab(s, x, y, full - a - g, h, dim, full); lab(s, x + full - a, y, a, h, col, full); } });
  } });
E('list', 'List', 'Layout', { text: 'Overture\nCadence\nInterval\nCrescendo\nTacet\nReprise\nFermata\nCoda', weight: 400, track: -.02, dur: 12 },
  [['px', 'Text size', .03, .3, .002, .118], ['arc', 'Curvature', .3, 2, .01, 1], ['hold', 'Rest', 0, .8, .01, .42], ['foc', 'Focus', .5, 8, .1, 2.6], ['al', 'Align', ['Centre', 'Left'], 0], ['mark', 'Marker', 0, 1, 1, 0]],
  [['Wheel', {}], ['Left with marker', { al: 1, mark: 1 }], ['Large', { px: .2 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, px = p.px * k * S.size / capR(S) * .72, da = .34 * p.arc, R = px * 1.12 / Math.sin(da), pos = stp(t * n, p.hold), m = .12 * k; const x0 = p.al ? m + (p.mark ? px * .5 : 0) : W / 2;
    for (let i = -6; i <= 6; i++) { const j = Math.floor(pos) + i, a = (j - pos) * da; if (Math.abs(a) > Math.PI / 2) continue; const z = Math.cos(a), f = Math.pow(z, p.foc) * (1 - .45 * smooth(Math.abs(j - pos))); c.save(); c.translate(x0, H / 2 + Math.sin(a) * R); c.scale(.88 + .12 * z, z); c.fillStyle = shade(S, f); const s = L[((j % n) + n) % n]; p.al ? str(c, S, s, 0, capR(S) * px / 2, px) : mid(c, S, s, 0, 0, px); c.restore(); }
    if (p.mark) { c.fillStyle = S.fg; c.beginPath(); c.arc(m, H / 2, px * .1, 0, TAU); c.fill(); }
  } });
E('cells', 'Cells', 'Layout', { text: 'Grid Margin Kerning Baseline Counter Gutter Rhythm Weight Column Contrast Measure Leading Colour Texture Axis Serif Stem Bowl', weight: 700, dur: 12 },
  [['grow', 'Growth', 0, 1, .01, .75], ['mv', 'Drift', 0, 1, .01, .3], ['gap', 'Gap', 0, .08, .001, .011], ['rad', 'Rounding', 0, .15, .001, .034], ['px', 'Text size', .01, .08, .001, .026], ['ln', 'Line', .4, 8, .1, 1.7], ['fill', 'Style', ['Outlined', 'Filled', 'Grown is filled'], 0]],
  [['Membrane', {}], ['Pebbles', { fill: 1, gap: .014 }], ['Spotlight', { fill: 2 }], ['Shards', { rad: 0, gap: 0, mv: .8 }]], {
  draw(c, S, W, H, t, p, k) {
    const w = wordsOf(S).slice(0, 48), n = Math.max(1, w.length), co = Math.max(1, Math.round(Math.sqrt(n * W / H * .8))), ro = Math.ceil(n / co), m = .035 * k, g = p.gap * k, IW = W - 2 * m, IH = H - 2 * m, tn = Math.min(n, 9), order = i => Math.floor(hash(i, S.seed + 30) * n), z0 = Math.min(IW / co, IH / ro);
    const G = Array.from({ length: n }, (_, i) => { let v = 0; for (let j = 0; j < tn; j++) if (order(j) === i) { let d = Math.abs(fract(t - j / tn + .5) - .5) * tn; v = Math.max(v, smooth(1.15 - d)); } return v; });
    const P = Array.from({ length: n }, (_, i) => { const r = Math.floor(i / co), cn = Math.min(co, n - r * co), sw = IW / cn, sh = IH / ro; return [m + ((i % co) + .5) * sw + sw * (p.mv * .16 * Math.sin(TAU * (t + hash(i, S.seed))) + (hash(i, S.seed + 1) - .5) * .42), m + (r + .5) * sh + sh * (p.mv * .16 * Math.cos(TAU * (t * (i % 2 ? 1 : -1) + hash(i, S.seed + 2))) + (hash(i, S.seed + 3) - .5) * .42), G[i] * p.grow * z0 * z0 * .95]; });
    P.forEach((a, i) => {
      let poly = [[m, m], [W - m, m], [W - m, H - m], [m, H - m]];
      P.forEach((b, j) => { if (i === j) return; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l, lim = (l * l + a[2] - b[2]) / (2 * l) - g / 2, o = []; poly.forEach((q, z) => { const r = poly[(z + 1) % poly.length], da = (q[0] - a[0]) * nx + (q[1] - a[1]) * ny - lim, db = (r[0] - a[0]) * nx + (r[1] - a[1]) * ny - lim; if (da <= 0) o.push(q); if ((da < 0) !== (db < 0)) { const f = da / (da - db); o.push([lerp(q[0], r[0], f), lerp(q[1], r[1], f)]); } }); poly = o; });
      if (poly.length < 3) return; let A = 0, X = 0, Y = 0; poly.forEach((q, z) => { const r = poly[(z + 1) % poly.length], f = q[0] * r[1] - r[0] * q[1]; A += f; X += (q[0] + r[0]) * f; Y += (q[1] + r[1]) * f; }); if (Math.abs(A) < 4) return; X /= 3 * A; Y /= 3 * A;
      c.beginPath(); const s0 = poly[0], e0 = poly[poly.length - 1]; c.moveTo((s0[0] + e0[0]) / 2, (s0[1] + e0[1]) / 2); poly.forEach((q, z) => { const r = poly[(z + 1) % poly.length], h = poly[(z + poly.length - 1) % poly.length]; c.arcTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2, Math.min(p.rad * k, Math.hypot(q[0] - r[0], q[1] - r[1]) * .49, Math.hypot(q[0] - h[0], q[1] - h[1]) * .49)); }); c.closePath();
      const col = ink(S, i, n), fl = p.fill === 1 ? 1 : p.fill === 2 ? G[i] : 0; if (fl > .01) { c.fillStyle = mixc(S.bg, col, fl); c.fill(); } if (fl < 1) { c.strokeStyle = col; hair(c, k, p.ln); c.stroke(); } c.fillStyle = fl > .5 ? S.bg : S.fg;
      const s = w[i] || '', xs = poly.map(q => q[0]), room = (Math.max(...xs) - Math.min(...xs)) * .7, px = Math.min(p.px * k * S.size / capR(S) * (1 + G[i] * .9), room / Math.max(.5, wid(S, s, 1))); mid(c, S, s, X, Y, px);
    });
  } });
const reelRec = { rec(c, S, W, H, t, p) { // the same reels as live text, for After Effects
  const L = lines(S), n = p.n, hs = p.h * H, rows = L.length, TH = hs * rows, D = p.ax ? H : W, ws = Array.from({ length: n }, (_, i) => Math.max(.12, 1 + p.var * (hash(i, S.seed) * 3.2 - .6))), sum = ws.reduce((a, b) => a + b); let q = 0;
  const row = (s, x, y) => { const cap = hs * .84 * Math.min(1, S.size), w = wid(S, s, 200) - S.track * 200; c.save(); c.translate(x + W * .008, y + (hs - cap) / 2 + cap); c.scale(W * .984 / w, cap / (capR(S) * 200)); str(c, S, s, 0, 0, 200); c.restore(); };
  ws.forEach((v, i) => { const a = q / sum * D, b = (q + v) / sum * D; q += v; const d = hash(i, S.seed + 5) > .5 ? 1 : -1, m = p.amt ? 1 + Math.floor(hash(i, S.seed + 8) * p.amt) : 0, e = expo((t - hash(i, S.seed + 2) * p.st * (1 - p.hold) * .6) / ((1 - p.hold) * (1 - p.st * .6))); c.save(); c.beginPath(); p.ax ? c.rect(0, a, W, b - a) : c.rect(a, 0, b - a, H); c.clip(); c.fillStyle = S.fg;
    if (p.ax) { const o = ((d * e * W * m) % W + W) % W; for (let y = Math.floor(a / hs) * hs; y < b; y += hs) { const s = L[Math.round(y / hs) % rows]; row(s, o, y); if (o > .5) row(s, o - W, y); } } else { const o = d * e * TH * m; for (let k = -m - 1; k * TH < H + m * TH; k++) L.forEach((s, j) => { const y = k * TH + j * hs + o; row(s, 0, y); }); } c.restore(); }); } };
E('glitch', 'Reels', 'Layout', { text: 'TRANSMISSION', dur: 6, lead: 1 },
  [['n', 'Reels', 2, 60, 1, 13], ['h', 'Row height', .03, .5, .005, .135], ['amt', 'Travel', 0, 6, 1, 2], ['st', 'Stagger', 0, 1, .01, .6], ['var', 'Uneven widths', 0, 1, .01, .75], ['ax', 'Direction', ['Vertical', 'Sideways'], 0], ['hold', 'Rest', 0, .9, .01, .2]],
  [['Reels', {}], ['Fine', { n: 44, amt: 1, var: .3 }], ['Sideways', { ax: 1, n: 22, h: .2 }], ['Three drums', { n: 3, h: .3, var: 0 }]], { ...reelRec,
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = p.n, hs = p.h * H, rows = L.length; if (c.rec) return this.rec(c, S, W, H, t, p); const tile = tmp('tile', W, hs * rows), x = tile.getContext('2d'); x.fillStyle = S.fg; L.forEach((s, i) => { const cap = hs * .84 * Math.min(1, S.size), w = wid(S, s, 200) - S.track * 200; x.fillStyle = ink(S, i, rows); x.save(); x.translate(W * .008, i * hs + (hs - cap) / 2); x.scale(W * .984 / w, cap / (capR(S) * 200)); str(x, S, s, 0, capR(S) * 200, 200); x.restore(); });
    const TH = tile.height, ws = Array.from({ length: n }, (_, i) => 1 + p.var * (hash(i, S.seed) * 3.2 - .6)).map(v => Math.max(.12, v)), sum = ws.reduce((a, b) => a + b); let q = 0; const D = p.ax ? H : W;
    ws.forEach((v, i) => { const a = Math.round(q / sum * D), b = Math.round((q + v) / sum * D); q += v; const d = hash(i, S.seed + 5) > .5 ? 1 : -1, m = 1 + Math.floor(hash(i, S.seed + 8) * p.amt), e = expo((t - hash(i, S.seed + 2) * p.st * (1 - p.hold) * .6) / ((1 - p.hold) * (1 - p.st * .6))); if (!p.amt) { for (let y = 0; y < H; y += TH) c.drawImage(tile, a, 0, b - a, TH, a, y, b - a, TH); return; }
      if (p.ax) { const o = ((d * e * W * m) % W + W) % W; c.save(); c.beginPath(); c.rect(0, a, W, b - a); c.clip(); for (let y = Math.floor(a / TH) * TH; y < b; y += TH) { c.drawImage(tile, o, y); c.drawImage(tile, o - W, y); } c.restore(); }
      else { const o = ((d * e * TH * m) % TH + TH) % TH; for (let y = o - TH; y < H; y += TH) c.drawImage(tile, a, 0, b - a, TH, a, y, b - a, TH); } });
  } });
E('marquee', 'Marquee', 'Layout', { text: 'NO PAUSE\nNO END\nNO STOP', dur: 8 },
  [['n', 'Rows', 1, 20, 1, 9], ['ang', 'Angle', -45, 45, 1, 0], ['bar', 'Inverted rows', 0, 1, 1, 1], ['alt', 'Opposite ways', 0, 1, 1, 1], ['out', 'Outline rows', 0, 1, 1, 0], ['fill', 'Row fill', .4, 1.3, .01, .8], ['ease', 'Pulse', 0, 1, .01, .55]],
  [['Bars', {}], ['Tilted', { ang: -12, n: 7 }], ['Outline', { bar: 0, out: 1, n: 6 }], ['Fine', { n: 20 }]], {
  draw(c, S, W, H, t, p, k) {
    const D = Math.hypot(W, H), a = p.ang * TAU / 360, HH = Math.abs(H * Math.cos(a)) + Math.abs(W * Math.sin(a)) + k * .002, h = HH / p.n, px = h / capR(S) * p.fill * S.size, L = lines(S); c.translate(W / 2, H / 2); c.rotate(a);
    for (let i = 0; i < p.n; i++) { const s = L[i % L.length], w = wid(S, s, px) + px * .34, d = p.alt && i % 2 ? -1 : 1, y = -HH / 2 + (i + .5) * h, inv = p.bar && i % 2, col = ink(S, i, p.n), tt = lerp(t, expo(t), p.ease) + i * .29; if (inv) { c.fillStyle = col; c.fillRect(-D, y - h / 2 - .3, 2 * D, h + .6); } c.fillStyle = inv ? S.bg : col; c.strokeStyle = col; hair(c, k, 2.2); c.font = fnt(S, px); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      for (let x = -D / 2 - w * 1.2 + fract(d * tt + 4) * w; x < D / 2 + w * .2; x += w) if (p.out && i % 2 && !p.bar) c.strokeText(s, x, y + capR(S) * px / 2); else str(c, S, s, x, y + capR(S) * px / 2, px); }
  } });
E('rise', 'Rise', 'Layout', { text: 'Quiet\nthings\nmove\nfirst', track: -.045, margin: .075, dur: 5, lead: .92 },
  [['st', 'Stagger', 0, 1, .01, .5], ['hold', 'Hold', 0, .7, .01, .34], ['by', 'Move', ['Letters', 'Words', 'Lines'], 0], ['rot', 'Turn', 0, 30, .5, 0], ['al', 'Align', ['Left', 'Centre'], 0], ['dir', 'From', ['Below', 'Above', 'Alternate'], 0]],
  [['Letters', {}], ['Lines', { by: 2, st: .7 }], ['Turned', { rot: 14, by: 1 }], ['Weave', { dir: 2 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, m = S.margin * k, mw = Math.max(...L.map(s => wid(S, s, 1))), px = Math.min((W - 2 * m) / mw, (H - 2 * m) / (n * S.lead)) * S.size, lh = px * S.lead, y0 = H / 2 - n * lh / 2, tot = Math.max(1, L.join('').length), wt = wordsOf(S).length; let gi = 0, wi = 0;
    const q = (1 - p.hold) / 2, d = q * p.st * .8, q1 = q - d; c.font = fnt(S, px); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    L.forEach((s, i) => { let x = p.al ? (W - wid(S, s, px)) / 2 : m - px * .06; const y = y0 + i * lh, base = y + lh / 2 + capR(S) * px / 2; c.save(); c.beginPath(); const top = base - px * .98, bot = base + px * .24, run = bot - top; c.rect(0, top, W, run); c.clip();
      Array.from(s).forEach((g, j) => { if (g === ' ') wi++; const u = p.by === 0 ? gi / tot : p.by === 1 ? wi / wt : i / n, a = outx((t - u * d) / q1 * 1.05), b = t > .5 ? Math.pow(clamp((t - (1 - q) - u * d) / q1), 5) : 0, dir = p.dir === 1 || (p.dir === 2 && gi % 2) ? -1 : 1, off = (1 - a) * dir - b * dir, gw = wid(S, g, px); c.fillStyle = ink(S, gi, tot); if (g !== ' ' && Math.abs(off) < .999) { c.save(); c.translate(x, base + off * run); c.rotate(off * p.rot * TAU / 360); c.fillText(g, 0, 0); c.restore(); } x += gw; gi++; }); wi++; c.restore(); });
  } });
E('counter', 'Odometer', 'Layout', { text: 'ZERO\nHOUR', dur: 6, margin: .06 },
  [['spin', 'Turns', 2, 24, 1, 9], ['st', 'Stagger', 0, 1, .01, .6], ['hold', 'Hold', 0, .8, .01, .3], ['near', 'Neighbours', 0, 1, .01, .2], ['set', 'Characters', ['Letters', 'Numbers', 'The text'], 0], ['fade', 'Edge fade', 0, 1, .01, 1]],
  [['Letters', {}], ['Numbers', { set: 1 }], ['Clean', { near: 0 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, m = S.margin * k, cols = Math.max(...L.map(s => Array.from(s).length)), cw = (W - 2 * m) / cols, rh = (H - 2 * m) / n, px = Math.min(cw / .72, rh / capR(S) * .5) * S.size, lh = capR(S) * px * 1.3, set = p.set === 1 ? '0123456789' : p.set === 2 ? glyphs(S).join('') : 'ABCDEFGHJKLMNOPQRSTUVWXYZ'; let gi = 0; const tot = L.join('').length;
    L.forEach((s, r) => { const A = Array.from(s), x0 = W / 2 - (A.length - 1) * cw / 2, cy = m + rh * (r + .5); A.forEach((g, j) => { const i = gi++; if (g === ' ') return; const u = i / tot * p.st * .4, q = expo((t - u * (1 - p.hold)) / ((1 - p.hold) * (1 - p.st * .4))), pos = q * p.spin * (j % 2 ? -1 : 1), b = Math.round(pos), x = x0 + j * cw; c.save(); c.beginPath(); c.rect(x - cw, cy - rh / 2, cw * 2, rh); c.clip();
      for (let e = -2; e <= 2; e++) { const id = b + e, N = p.spin, home = ((id % N) + N) % N === 0, ch = home ? g : set[Math.floor(hash(((id % N) + N) % N + i * 31, S.seed) * set.length)], dy = (id - pos) * lh, f = Math.abs(dy) / lh, moving = smooth(Math.min(q, 1 - q) * 14), al = lerp(1, clamp(1 - f * .9), p.fade) * lerp(f < .5 ? 1 : p.near, 1 - f * .35, moving * (1 - p.near) + p.near * 0); if (al < .01) continue; c.globalAlpha = al; c.fillStyle = ink(S, i, tot); g1(c, S, ch, x, cy + dy, px); } c.restore(); }); });
  } });
E('flap', 'Flap board', 'Layout', { text: 'GATE 04\nFINAL\nCALL\nDELAYED\nON TIME', dur: 7, margin: .05, weight: 700 },
  [['flips', 'Flips', 1, 14, 1, 6], ['st', 'Stagger', 0, 1, .01, .7], ['hold', 'Hold', 0, .8, .01, .3], ['gap', 'Gap', 0, .3, .01, .06], ['tile', 'Tile', 0, 1, .01, .13], ['rad', 'Rounding', 0, .3, .01, .05]],
  [['Departures', {}], ['White tiles', { tile: 1 }], ['No tiles', { tile: 0, gap: 0 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), cols = Math.max(...L.map(s => Array.from(s).length)), m = S.margin * k, cw = (W - 2 * m) / cols, asp = Math.min(1.75, (H - 2 * m) / L.length / cw), ch = cw * asp, rows = L.length, y0 = H / 2 - rows * ch / 2, px = Math.min(cw * .86 / .74, ch * .62 / capR(S)) * S.size, set = 'ABCDEFGHJKLMNOPRSTUVWXYZ0123456789', g = p.gap * cw / 2, tw = cw - 2 * g, th = ch - 2 * g, face = shade(S, p.tile), inkc = p.tile > .5 ? S.bg : S.fg;
    const half = (x, y, s, top, sy, dark) => { c.save(); c.translate(x, y); c.scale(1, sy); c.beginPath(); const r = p.rad * cw; top ? c.roundRect(-tw / 2, -th / 2, tw, th / 2 - cw * .006, [r, r, 0, 0]) : c.roundRect(-tw / 2, cw * .006, tw, th / 2 - cw * .006, [0, 0, r, r]); c.fillStyle = mixc(face, S.bg, dark); if (p.tile > 0) c.fill(); c.clip(); c.fillStyle = mixc(inkc, p.tile > .5 ? face : S.bg, dark * .8); if (s !== ' ') g1(c, S, s, 0, 0, px); c.restore(); };
    for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j++) { const goal = Array.from(L[r])[j] || ' ', id = r * cols + j, N = p.flips + (id % 3), u = (j / cols * .6 + r / rows * .4) * p.st * .5, q = clamp((t - u * (1 - p.hold)) / ((1 - p.hold) * (1 - p.st * .5))), pos = q * N, i = Math.floor(pos), f = smooth(pos - i), pick = z => { z = ((z % N) + N) % N; return z === 0 ? goal : goal === ' ' && z > N / 2 ? ' ' : set[Math.floor(hash(id * 13 + z, S.seed) * set.length)]; }, a = pick(i), b = pick(i + 1), x = m + (j + .5) * cw, y = y0 + (r + .5) * ch;
      if (q <= 0 || q >= 1 || f === 0) { half(x, y, a, 1, 1, 0); half(x, y, a, 0, 1, 0); continue; } half(x, y, b, 1, 1, .55 * (1 - f)); half(x, y, a, 0, 1, .55 * f); if (f < .5) half(x, y, a, 1, Math.cos(f * Math.PI), f * .9); else half(x, y, b, 0, -Math.cos(f * Math.PI), (1 - f) * .9); }
  } });
E('decode', 'Decode', 'Layout', { text: 'READ\nBETWEEN\nTHE LINES', dur: 7, margin: .06, caps: 'upper' },
  [['cols', 'Columns', 8, 48, 1, 17], ['hold', 'Hold', 0, .8, .01, .4], ['rate', 'Flicker', 4, 80, 1, 30], ['dim', 'Noise', 0, .6, .01, .17], ['set', 'Characters', ['Letters', 'Numbers', 'Dots', 'The text'], 0], ['foc', 'Text brightness', .3, 1, .01, 1]],
  [['Letters', {}], ['Dots', { set: 2, dim: .3 }], ['Ledger', { set: 1, cols: 26, dim: .24 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), m = S.margin * k, cols = Math.max(p.cols, Math.min(90, Math.max(...L.map(s => Array.from(s).length)))), cw = (W - 2 * m) / cols, rows = Math.max(L.length, Math.round((H - 2 * m) / (cw * 1.34))), ch = (H - 2 * m) / rows, px = Math.min(cw / .8, ch / capR(S) * .62) * S.size, r0 = Math.round((rows - L.length * 2) / 2), set = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789', '·', glyphs(S).join('') || '·'][p.set] || '·';
    for (let r = 0; r < rows; r++) { const li = (r - r0) / 2, line = Number.isInteger(li) && L[li] ? Array.from(L[li]) : null, off = line ? Math.floor((cols - line.length) / 2) : 0; for (let i = 0; i < cols; i++) { const T = line && line[i - off], id = r * cols + i, on = .06 + hash(id, S.seed) * .24, end = on + p.hold + .26 + hash(id, S.seed + 2) * .08, ok = T && T !== ' ' && t > on && t < end, tk = Math.floor(t * p.rate + hash(id, 9) * 4) % p.rate, tw = Math.pow(hash(id * 1.7 + tk * 3.1, 5), 5), g = ok ? T : set[Math.floor(hash(id * 3.7 + tk, S.seed) * set.length)], near = ok ? smooth(Math.min(t - on, end - t) * 30) : 0;
      c.fillStyle = shade(S, lerp(p.dim * (.45 + .55 * hash(id, 3)) + tw * p.dim * 1.6, p.foc, near)); g1(c, S, g, m + (i + .5) * cw, m + (r + .5) * ch, px); } }
  } });
E('bento', 'Bento', 'Layout', { text: 'ROOMFORMORE', dur: 8, margin: .03 },
  [['cols', 'Columns', 1, 6, 1, 3], ['rows', 'Rows', 1, 8, 1, 4], ['amt', 'Movement', 0, .95, .01, .78], ['gap', 'Gap', 0, .05, .001, .008], ['pad', 'Padding', 0, .3, .01, .09], ['inv', 'Tiles', ['Checker', 'All filled', 'None'], 0], ['rad', 'Rounding', 0, .2, .005, 0]],
  [['Checker', {}], ['Type only', { inv: 2, pad: 0, gap: .015 }], ['Soft', { rad: .05, inv: 1 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S), m = S.margin * k, gp = p.gap * k, IW = W - 2 * m - gp * (p.cols - 1), IH = H - 2 * m - gp * (p.rows - 1), wv = (i, n, s) => { const q = stp(t * 4 + s, .35), at = j => 1 - p.amt + p.amt * n * (Math.floor(hash(((j % 4) + 4) % 4 * 7 + s * 3, S.seed) * n) === i ? 1 : .12), b = Math.floor(q); return lerp(at(b), at(b + 1), q - b); };
    const hs = Array.from({ length: p.rows }, (_, r) => wv(r, p.rows, 0)), hsum = hs.reduce((a, b) => a + b); let y = m;
    for (let r = 0; r < p.rows; r++) { const h = hs[r] / hsum * IH, ws = Array.from({ length: p.cols }, (_, i) => wv(i, p.cols, r + 1)), sum = ws.reduce((a, b) => a + b); let x = m; for (let i = 0; i < p.cols; i++) { const w = ws[i] / sum * IW, id = r * p.cols + i, inv = p.inv === 1 || (p.inv === 0 && (r + i) % 2 === 0), col = ink(S, id, p.cols * p.rows); c.fillStyle = col; if (inv) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(p.rad * k, w / 2, h / 2)); c.fill(); } const pd = Math.min(w, h) * p.pad + (p.inv < 2 ? k * .006 : 0); box(c, S, g[id % g.length], x + pd, y + pd, w - 2 * pd, h - 2 * pd, inv ? S.bg : col); x += w + gp; } y += h + gp; }
  } });
E('slice', 'Slice', 'Layout', { text: 'CUT\nAWAY\nALL\nELSE', dur: 8, margin: .05, track: -.04 },
  [['n', 'Slices', 2, 40, 1, 7], ['st', 'Stagger', 0, 1, .01, .5], ['hold', 'Rest', 0, .8, .01, .3], ['dir', 'Direction', ['Alternate', 'One way', 'Vertical'], 0], ['fit', 'Fit', ['Fill', 'Natural'], 0]],
  [['Seven cuts', {}], ['Clean half', { n: 2, st: 0 }], ['Shredded', { n: 34, st: .8 }], ['Drop', { dir: 2, n: 9 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), N = L.length, m = S.margin * k, x = t * N, i = Math.floor(x), f = x - i, wd = (s) => { if (p.fit === 0) { const w = wid(S, s, 200) - S.track * 200; c.save(); c.translate(W / 2, H / 2); c.scale(S.size, S.size); c.translate(-W / 2 + m, -H / 2 + m); c.scale((W - 2 * m) / w, (H - 2 * m) / (capR(S) * 200)); str(c, S, s, 0, capR(S) * 200, 200); c.restore(); } else mid(c, S, s, W / 2, H / 2, (W - 2 * m) / wid(S, s, 1) * S.size); };
    for (let j = 0; j < p.n; j++) { const u = (p.dir === 1 ? j / p.n : hash(j, S.seed)) * p.st * .5, q = expo((f - p.hold / 2 - u * (1 - p.hold)) / ((1 - p.hold) * (1 - p.st * .5))), v = p.dir === 2, d = p.dir === 1 ? 1 : j % 2 ? -1 : 1, a = Math.round(j / p.n * (v ? W : H)), sz = Math.round((j + 1) / p.n * (v ? W : H)) - a; c.save(); c.beginPath(); v ? c.rect(a, 0, sz, H) : c.rect(0, a, W, sz); c.clip(); const D = v ? H : W;
      for (const [s, o] of [[L[i % N], q * d * D], [L[(i + 1) % N], (q - 1) * d * D]]) { if (Math.abs(o) >= D) continue; c.save(); c.fillStyle = ink(S, L.indexOf(s), N); v ? c.translate(0, o) : c.translate(o, 0); wd(s); c.restore(); } c.restore(); }
  } });
E('cut', 'Hard cut', 'Layout', { text: 'ONE\nBEAT\nPER\nWORD\nNO\nMORE', dur: 6, track: -.05, margin: .04 },
  [['inv', 'Invert', 0, 1, 1, 1], ['pop', 'Push', 0, .6, .01, .16], ['str', 'Stretch', 0, 1, .01, 1], ['tilt', 'Tilt', 0, 45, 1, 0], ['crop', 'Overscale', .5, 2.5, .01, 1]],
  [['Flash cards', {}], ['Natural', { str: 0, pop: .3 }], ['Cropped', { crop: 1.6 }], ['Restless', { tilt: 14, str: .3 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), N = L.length, x = t * N, i = Math.floor(x) % N, f = x - Math.floor(x), s = L[i], inv = p.inv && i % 2, m = S.margin * k, w = wid(S, s, 200) - S.track * 200, h = capR(S) * 200, a = Math.min((W - 2 * m) / w, (H - 2 * m) / h), sx = lerp(a, (W - 2 * m) / w, p.str), sy = lerp(a, (H - 2 * m) / h, p.str), z = (1 + p.pop * (1 - outx(f * 1.4)) - p.pop * .12 * f) * p.crop * S.size; if (inv) { c.fillStyle = S.fg; c.fillRect(-W, -H, 3 * W, 3 * H); }
    at(c, W / 2, H / 2, (hash(i, S.seed) - .5) * 2 * p.tilt * TAU / 360, () => { c.scale(sx * z, sy * z); c.fillStyle = inv ? S.bg : ink(S, i, N); mid(c, S, s, 0, 0, 200); });
  } });
E('typecraft', 'Typecraft', 'Layout', { text: 'A', dur: 8, margin: .1, fit: 'fill' },
  [['cols', 'Columns', 12, 60, 1, 40], ['sz', 'Letter size', .3, 1.6, .01, .92], ['wav', 'Wave', 0, 1, .01, .55], ['dim', 'Outside', 0, .6, .01, .14], ['src', 'Small letters', ['The word', 'Alphabet', 'Dots'], 1]],
  [['Alphabet', {}], ['Own letters', { src: 0 }], ['Dots', { src: 2, sz: 1.1, dim: .2 }], ['Fine', { cols: 74 }]], {
  draw(c, S, W, H, t, p, k) {
    const cols = p.cols, cw = W / cols, rows = Math.round(H / (cw * 1.25)), ch = H / rows, C = cover(S, cols, rows), g = p.src === 1 ? Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ') : glyphs(S), px = cw * p.sz / .78 * 1.02;
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const x = (i + .5) / cols, y = (r + .5) / rows, w = .5 + .5 * Math.sin(TAU * (Math.hypot((x - .5) * W, (y - .5) * H) / k * 1.6 - t + .15 * Math.sin(TAU * (x + t)))), v = C[r * cols + i], b = lerp(p.dim * (.4 + .6 * w), lerp(1, .28 + .72 * w, p.wav), smooth((v - .25) * 2)); if (b < .02) continue; const s = lerp(1, .62 + .5 * w, p.wav * .7) * lerp(.72, 1, clamp(v)); c.fillStyle = shade(S, b); if (p.src === 2) { c.beginPath(); c.arc(x * W, y * H, cw * .42 * p.sz * s, 0, TAU); c.fill(); } else g1(c, S, g[(r * cols + i + r * 5) % g.length], x * W, y * H, px * s * .78); }
  } });

/* ================= Distort ================= */
E('echo', 'Echo', 'Distort', { text: 'X', dur: 6, margin: .1 },
  [['n', 'Copies', 1, 24, 1, 9], ['dx', 'Sideways', 0, .5, .005, .17], ['dy', 'Up and down', 0, .5, .005, .22], ['sc', 'Grow', 0, 1.5, .01, .0], ['xor', 'Overlap', ['Cut out', 'Add up', 'Outlined'], 0], ['sz', 'Letter size', .1, 1.2, .01, .5], ['hold', 'Rest', 0, .8, .01, .25]],
  [['Bloom', {}], ['Concentric', { dx: 0, dy: 0, sc: .9, n: 7 }], ['Sideways', { dx: .3, dy: 0 }], ['Wire', { xor: 2, sc: .5, dy: .1, n: 14 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), mw = Math.max(...L.map(s => wid(S, s, 1))), px = Math.min(p.sz * k * 1.12 / (capR(S) * (1 + (L.length - 1) * 1.25)), W * .86 / mw) * S.size, lh = capR(S) * px * 1.25, e = pong(t, p.hold), o = c.rec ? c : tmp('echo', W, H), x = c.rec ? c : o.getContext('2d'); x.fillStyle = S.fg; const n = e < .004 && !c.rec ? 1 : Math.max(1, p.n);
    for (let i = 0; i < n; i++) { const q = n > 1 ? (i / (n - 1) - .5) * 2 : 0, a = TAU * t, X = W / 2 + q * e * p.dx * W * Math.cos(a * 0) , Y = H / 2 + q * e * p.dy * H, s = 1 + (i / n) * e * p.sc * 2.2; for (let b = 0; b < (p.dx && p.dy && p.xor === 0 ? 2 : 1); b++) { x.globalCompositeOperation = p.xor === 0 ? c.rec ? 'difference' : 'xor' : 'source-over'; const XX = b ? W / 2 - q * e * p.dx * W : X; if (b && Math.abs(q) < .001) continue; x.fillStyle = p.xor === 1 ? mixc(S.fg, S.bg, Math.abs(q) * .8) : S.fg;
      L.forEach((l, j) => { const y = Y + (j - (L.length - 1) / 2) * lh * s; if (p.xor === 2) { x.strokeStyle = S.fg; hair(x, k, 2); x.font = fnt(S, px * s); x.textAlign = 'center'; x.strokeText(l, XX, y + capR(S) * px * s / 2); } else mid(x, S, l, XX, y, px * s); }); } }
    if (!c.rec) c.drawImage(o, 0, 0);
  } });
E('vortex', 'Zoom', 'Distort', { text: 'GO', dur: 6, track: -.04 },
  [['n', 'Copies', 4, 40, 1, 18], ['sc', 'Step', 1.08, 2.4, .01, 1.42], ['rot', 'Rotation', -45, 45, 1, 0], ['sty', 'Style', ['Black and white', 'Outlined', 'Fade'], 0], ['x', 'Lean across', -.5, .5, .01, 0], ['y', 'Lean down', -.5, .5, .01, 0], ['wd', 'Contour', .02, .5, .01, .16]],
  [['Infinite', {}], ['Whirl', { rot: 14, sc: 1.3 }], ['Wire', { sty: 1, sc: 1.18, n: 30 }], ['Leaning', { x: .22, y: -.18, sty: 2, sc: 1.24 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), mw = Math.max(...L.map(s => wid(S, s, 1))), tt = p.sty === 0 ? t * 2 : t, base = k * .05 * S.size / mw; // every copy is outlined in the opposite colour, so the stack reads as nested letters
    c.lineJoin = 'miter'; c.miterLimit = 3; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (let i = p.n - 1; i >= -1; i--) { const z = i + tt - Math.floor(tt), par = (i - Math.floor(tt)) & 1, px = base * Math.pow(p.sc, z), q = z / p.n; if (px * mw > k * 60) continue; const a = p.rot * TAU / 360 * z, lean = q * 1.4; c.save(); c.translate(W / 2 + p.x * W * lean, H / 2 + p.y * H * lean); c.rotate(a); c.font = fnt(S, 200); c.scale(px / 200, px / 200); const lh = capR(S) * 200 * 1.2, d = (fn) => L.forEach((l, j) => fn(l, 0, (j - (L.length - 1) / 2) * lh + capR(S) * 100));
      if (p.sty === 0) { c.fillStyle = c.strokeStyle = par ? S.fg : S.bg; c.lineWidth = 200 * p.wd; d((...b) => { c.strokeText(...b); c.fillText(...b); }); } else if (p.sty === 1) { c.strokeStyle = S.fg; c.globalAlpha = clamp(z) * clamp((p.n - z) / 2); c.lineWidth = k * .0018 / (px / 200); d((...b) => c.strokeText(...b)); } else { c.fillStyle = shade(S, Math.pow(1 - q, 1.6)); c.strokeStyle = S.bg; c.lineWidth = 200 * .03; c.globalAlpha = clamp(p.n - z); d((...b) => { c.strokeText(...b); c.fillText(...b); }); } c.restore(); }
  } });
E('extrude', 'Extrude', 'Distort', { text: 'DEPTH', dur: 8, margin: .2 },
  [['n', 'Depth', 2, 120, 1, 64], ['len', 'Length', .02, .8, .01, .34], ['ang', 'Angle', 0, 360, 1, 45], ['sw', 'Swing', 0, 180, 1, 55], ['sty', 'Style', ['Lines', 'Solid', 'Graded'], 0], ['ln', 'Line', .4, 6, .1, 1.3]],
  [['Contour', {}], ['Solid', { sty: 1 }], ['Graded', { sty: 2, n: 110 }], ['Coarse', { n: 12, ln: 3 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), mw = Math.max(...L.map(s => wid(S, s, 1))), n = p.n, px = Math.min((W - 2 * S.margin * k) / mw, H * .62 / (L.length * capR(S) * 1.15)) * S.size, lh = capR(S) * px * 1.12, a = (p.ang + p.sw * Math.sin(TAU * t)) * TAU / 360, D = p.len * k, dx = Math.cos(a) * D, dy = Math.sin(a) * D; c.font = fnt(S, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; hair(c, k, p.ln); const y = i => H / 2 + (i - (L.length - 1) / 2) * lh + capR(S) * px / 2, d = (f, x, yy) => L.forEach((l, i) => S.track ? null : c[f](l, W / 2 + x, y(i) + yy)); if (S.track) c.letterSpacing = S.track * px + 'px'; const dd = (f, x, yy) => L.forEach((l, i) => c[f](l, W / 2 + x, y(i) + yy));
    const m = p.sty === 0 ? n : Math.max(n, Math.ceil(D / (k * .0022))); for (let i = m; i > 0; i--) { const q = i / m, x = dx * (q - .5), yy = dy * (q - .5); if (p.sty === 0) { c.fillStyle = S.bg; c.strokeStyle = shade(S, lerp(.95, .18, q)); dd('fillText', x, yy); dd('strokeText', x, yy); } else { c.fillStyle = p.sty === 1 ? S.ac : shade(S, .06 + .6 * Math.pow(1 - q, 1.5)); dd('fillText', x, yy); } }
    c.fillStyle = S.fg; dd('fillText', -dx / 2, -dy / 2); c.letterSpacing = '0px';
  } });
E('relief', 'Relief', 'Distort', { text: 'PULSE', dur: 8, margin: .15, fit: 'fill' },
  [['n', 'Lines', 20, 160, 1, 78], ['amp', 'Height', 0, .3, .002, .062], ['ln', 'Line', .3, 6, .1, 1.5], ['noise', 'Terrain', 0, 1, .01, .22], ['soft', 'Softness', 0, 6, 1, 2], ['fill', 'Hide behind', 0, 1, 1, 1]],
  [['Ridges', {}], ['Fine', { n: 140, ln: .8, amp: .04 }], ['Mountains', { amp: .13, noise: .8, n: 60 }]], {
  draw(c, S, W, H, t, p, k) {
    const cols = 260, rows = p.n, C0 = cover(S, cols, rows), m = .09 * k; let C = C0; // smooth the coverage along each line so slopes stay round
    const key = '_s' + p.soft; C = C0[key] || (() => { let a = C0; for (let q = 0; q < p.soft; q++) { const b = new Float32Array(a.length); for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { let s = 0; for (let e = -3; e <= 3; e++) s += a[r * cols + clamp(i + e, 0, cols - 1)]; b[r * cols + i] = s / 7; } a = b; } return C0[key] = a; })();
    c.strokeStyle = S.fg; hair(c, k, p.ln); c.fillStyle = S.bg;
    const S1 = [], S2 = [], S3 = [], ED = [], WX = []; for (let i = 0; i <= cols; i++) { const x = i / cols; S1.push(TAU * (x * 3 + t)); S2.push(TAU * (x * 7.3 - t)); S3.push(TAU * (x * 17 + 2 * t)); ED.push(smooth(Math.min(x, 1 - x) * 9)); WX.push(TAU * (x * 1.2 - t)); }
    for (let r = 0; r < rows; r++) { const y0 = m + (H - 2 * m) * (r + .5) / rows, L = new Path2D(); for (let i = 0; i <= cols; i++) { const v = C[r * cols + Math.min(i, cols - 1)], w = .75 + .25 * Math.sin(WX[i] + r / rows * 1.4 * TAU), nz = Math.sin(S1[i] + r * .195) * Math.sin(S2[i] - r * .295) + .5 * Math.sin(S3[i] + r * .69); L.lineTo(m + (W - 2 * m) * i / cols, y0 - k * (p.amp * v * w + p.noise * .009 * (nz + .6) * ED[i])); } if (p.fill) { const F = new Path2D(L); F.lineTo(W - m, y0 + k * .012); F.lineTo(m, y0 + k * .012); c.fill(F); } c.stroke(L); }
  } });

/* ================= Physics ================= */
E('tumble', 'Gravity', 'Physics', { text: 'ABCDEFGHJKLMNPRSTUVXYZ', weight: 400, dur: 10 },
  [['r', 'Letter size', .02, .2, .002, .072], ['box', 'Container', ['Drum', 'Frame'], 0], ['bn', 'Bounce', 0, .9, .01, .35], ['ln', 'Outline', 0, 10, .1, 2.4], ['disc', 'Discs', 0, 1, 1, 0]],
  [['Drum', {}], ['Ball pit', { disc: 1, r: .064 }], ['Whole frame', { box: 1, r: .105 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S).slice(0, 60), F = simulate(g.length, p.r * S.size, p.box, p.bn, W / k, H / k, S.seed), n = F.length, z = t * n, a = F[Math.floor(z) % n], b = F[(Math.floor(z) + 1) % n], q = z % 1, R = p.r * S.size * k;
    if (p.ln && !p.box) { hair(c, k, p.ln); c.beginPath(); c.arc(W / 2, H / 2, k * .44 + p.ln * k / 2000, 0, TAU); c.stroke(); }
    g.forEach((s, i) => { let d = b[i * 3 + 2] - a[i * 3 + 2]; d -= Math.round(d / TAU) * TAU; at(c, W / 2 + lerp(a[i * 3], b[i * 3], q) * k, H / 2 + lerp(a[i * 3 + 1], b[i * 3 + 1], q) * k, a[i * 3 + 2] + d * q, () => { c.fillStyle = ink(S, i, g.length); if (p.disc) { c.beginPath(); c.arc(0, 0, R * .97, 0, TAU); c.fill(); c.fillStyle = S.bg; } g1(c, S, s, 0, 0, R * (p.disc ? 1.15 : 1.72) / capR(S)); }); });
  } });
E('strips', 'Strips', 'Physics', { text: 'handle with care\nthis way up\nkeep dry\nedition of one\ndo not bend\nopen here\nfragile\nreturn to sender', dur: 8, caps: 'none' },
  [['n', 'Strips', 2, 24, 1, 9], ['th', 'Width', .02, .16, .001, .056], ['len', 'Length', .2, 1.4, .01, .62], ['spread', 'Scatter', 0, 1, .01, .8], ['hold', 'Rest', 0, .8, .01, .25], ['blank', 'Blank strips', 0, 1, .01, .3], ['al', 'Text', ['At one end', 'Centred', 'Repeated'], 0]],
  [['Pick up sticks', {}], ['Barrier tape', { al: 2, len: 1.4, blank: 0, th: .075 }], ['Slivers', { th: .024, n: 24 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), th = p.th * k * S.size, px = th * .5 / capR(S), n = p.n, x = t * 3, i0 = Math.floor(x), e = clamp((x - i0 - p.hold / 2) / (1 - p.hold)), pose = (s, i) => { s %= 3; if (s === 1) return [W / 2, H / 2, i / n * Math.PI + .2]; const v = s ? 40 : 0; return [W * (.5 + (hash(i, S.seed + v) - .5) * p.spread), H * (.5 + (((i * .618 + v * .013) % 1) - .5) * p.spread), (hash(i, S.seed + v + 9) - .5) * Math.PI * 1.9 + (s ? Math.PI : 0)]; };
    for (let i = 0; i < n; i++) { const q = expo((e - i / n * .25) / .75), a = pose(i0, i), b = pose(i0 + 1, i); let d = b[2] - a[2]; d -= Math.round(d / Math.PI / 2) * Math.PI * 2; const l = (p.len * (.72 + .4 * hash(i, 2))) * k, s = L[i % L.length], tw = wid(S, s, px); at(c, lerp(a[0], b[0], q), lerp(a[1], b[1], q), a[2] + d * q + .04 * Math.sin(TAU * (t + i / n)), () => { const ll = Math.max(l, tw + th); c.fillStyle = ink(S, i, n); c.fillRect(-ll / 2, -th / 2, ll, th); c.strokeStyle = S.bg; hair(c, k, 2); c.strokeRect(-ll / 2, -th / 2, ll, th); if (hash(i, 77) < p.blank) return; c.beginPath(); c.rect(-ll / 2, -th / 2, ll, th); c.clip(); c.fillStyle = S.bg; if (p.al === 0) str(c, S, s, -ll / 2 + th * .42, capR(S) * px / 2, px); else if (p.al === 1) mid(c, S, s, 0, 0, px); else for (let X = -ll / 2 - tw + fract((i % 2 ? -1 : 1) * t + 1) * (tw + th * .7); X < ll / 2; X += tw + th * .7) str(c, S, s, X, capR(S) * px / 2, px); }); }
  } });
E('assemble', 'Assemble', 'Physics', { text: 'STUDIO FOR LETTERS IN MOTION\nWORK 1994 — TODAY\nALL FORMATS, ALL SIZES', dur: 8, margin: .1, lead: 1.32 },
  [['px', 'Text size', .1, 2.6, .01, .74], ['sp', 'Scatter', 0, 1.6, .01, .85], ['rot', 'Spin', 0, 2, .05, .35], ['curl', 'Curl', 0, 2, .01, .9], ['st', 'Stagger', 0, 1, .01, .6], ['hold', 'Hold', 0, .8, .01, .36], ['al', 'Align', ['Centre', 'Left'], 0]],
  [['Lockup', {}], ['Big', { px: 1 }], ['Explosion', { curl: 0, rot: 1.4, sp: 1.4, st: .1 }]], {
  draw(c, S, W, H, t, p, k) {
    const L = lines(S), n = L.length, m = S.margin * k, mw = Math.max(...L.map(s => wid(S, s, 1))), px = Math.min((W - 2 * m) / mw, (H - 2 * m) / (n * S.lead)) * S.size * p.px, tot = L.join('').length, q0 = (1 - p.hold) / 2; let gi = 0; c.font = fnt(S, px);
    L.forEach((s, li) => { let x = p.al ? (W - mw * px) / 2 : (W - wid(S, s, px)) / 2; const y = H / 2 + (li - (n - 1) / 2) * px * S.lead; Array.from(s).forEach(g => { const w = wid(S, g, px), i = gi++; if (g !== ' ') { const d = p.st * .5, u = i / tot * d, a = t < .5 ? expo((t / q0 - u) / (1 - d)) : 1 - expo(((t - (1 - q0)) / q0 - u) / (1 - d)), z = 1 - a, X = x + w / 2, th = hash(i, S.seed) * TAU, R = (.3 + .7 * hash(i, S.seed + 3)) * p.sp * Math.max(W, H) * .5, ca = th + p.curl * a * 2.2 * (t < .5 ? 1 : -1) + .15 * Math.sin(TAU * (t + hash(i, 5))), tx = lerp(W / 2, X, a) + Math.cos(ca) * R * z, ty = lerp(H / 2, y, a) + Math.sin(ca) * R * z; at(c, tx, ty, p.rot * TAU * z * (hash(i, 8) - .5) * 2, () => { c.fillStyle = S.mix === 'solid' ? shade(S, lerp(.45 + .55 * hash(i, 12), 1, a)) : ink(S, i, tot); g1(c, S, g, 0, 0, px); }); } x += w; }); });
  } });
E('pendulum', 'Pendulum', 'Physics', { text: 'HARMONICS', dur: 16 },
  [['r', 'Weight size', .01, .08, .001, .04], ['a', 'Swing', 2, 60, 1, 25], ['k0', 'First rhythm', 1, 12, 1, 5], ['disc', 'Discs', 0, 1, 1, 1], ['ln', 'Strings', 0, 5, .1, 1.2], ['tr', 'Trail', 0, 14, 1, 7], ['depth', 'Lengths', 0, 1, .01, .62]],
  [['Wave', {}], ['Letters only', { disc: 0, r: .062, tr: 0 }], ['Long trails', { tr: 14, a: 44 }]], {
  draw(c, S, W, H, t, p, k) {
    const g = glyphs(S).slice(0, 26), n = g.length, R = p.r * k * S.size, oy = -H * .06; // each weight swings a whole number of times per loop, one more than its neighbour
    for (let i = n - 1; i >= 0; i--) { const len = H * lerp(.72, .4 + .46 * (1 - i / Math.max(1, n - 1)), p.depth) + H * .04, f = p.k0 + i, x0 = W / 2, th = q => p.a * TAU / 360 * Math.cos(TAU * f * q), P = q => [x0 + Math.sin(th(q)) * len, oy + Math.cos(th(q)) * len]; const a = P(t); for (let j = p.tr; j > 0; j--) { const b = P(t - j * .0052 / f); c.fillStyle = S.fg; c.globalAlpha = .09 * (1 - j / (p.tr + 1)); c.beginPath(); c.arc(...b, R * .96, 0, TAU); c.fill(); } c.globalAlpha = 1; if (p.ln) { c.strokeStyle = shade(S, .42); hair(c, k, p.ln); c.beginPath(); c.moveTo(x0, oy); c.lineTo(...a); c.stroke(); } at(c, ...a, -th(t), () => { c.fillStyle = ink(S, i, n); if (p.disc) { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.strokeStyle = S.bg; hair(c, k, 2); c.stroke(); c.fillStyle = S.bg; } g1(c, S, g[i], 0, 0, R * (p.disc ? 1.25 : 2)); }); }
  } });
E('dust', 'Dust', 'Physics', { text: 'ASH', dur: 9, margin: .07 },
  [['n', 'Particles', 1500, 26000, 500, 20000], ['sz', 'Grain size', .4, 5, .1, 2.1], ['sp', 'Scatter', 0, 1.5, .01, .55], ['curl', 'Swirl', 0, 2, .01, 1], ['hold', 'Hold', 0, .8, .01, .34], ['sweep', 'Sweep', 0, 1, .01, .7]],
  [['Blow away', {}], ['Boil', { sweep: 0, sp: .12, hold: 0 }], ['Coarse', { n: 5000, sz: 3 }]], {
  draw(c, S, W, H, t, p, k) {
    const cols = 420, rows = Math.round(420 * H / W), C = cover(S, cols, rows, 'dust'); let P = C._p; if (!P || C._n !== p.n || C._s !== S.seed) { const I = []; for (let i = 0; i < C.length; i++) if (C[i] > .5) I.push(i); P = new Float32Array(Math.ceil(p.n) * 5); if (I.length) for (let i = 0; i < p.n; i++) { const j = I[Math.floor(hash(i, S.seed) * I.length)]; P.set([(j % cols + hash(i, 1)) / cols, (Math.floor(j / cols) + hash(i, 2)) / rows, hash(i, 3), hash(i, 4), hash(i, 5)], i * 5); } C._p = P; C._n = p.n; C._s = S.seed; }
    const q = (1 - p.hold) / 2, z = p.sz * k / 1000; for (let b = 0; b < 4; b++) { c.fillStyle = shade(S, [.6, .78, .92, 1][b]); c.beginPath(); for (let i = b; i < p.n; i += 4) { const o = i * 5, x = P[o], y = P[o + 1], r1 = P[o + 2], r2 = P[o + 3], u = p.sweep * .55 * x + .12 * r1, a = t < .5 ? 1 - smooth((t / q - u) / (1 - u - .001) * 1.02) : smooth(((t - 1 + q) / q - u) / (1 - u - .001)), e = a * a, w1 = Math.sin(TAU * (y * 1.7 + x * .6 + a * .55 + r1 * .12)), w2 = Math.cos(TAU * (x * 1.9 - y * .8 + a * .5 + r1 * .12)); const X = (x + e * p.sp * (.55 * (r2 + .2) + p.curl * .32 * w1)) * W, Y = (y + e * p.sp * (-.42 * (P[o + 4] - .2) + p.curl * .26 * w2)) * H, s = z * (.5 + r2) * (1 - e * .45); if (s > .05) c.rect(X, Y, s, s); } c.fill(); }
  } });

// Letters as discs in a container whose gravity turns. The recording plays forwards, then backwards, so it loops without letters crossing.
const sims = new Map();
function simulate(n, r, frame, bounce, aw, ah, seed) {
  const key = [n, r, frame, bounce, aw.toFixed(3), ah.toFixed(3), seed].join(); if (sims.has(key)) return sims.get(key);
  const N = 240, sub = 4, dt = 1 / 60 / sub, B = Array.from({ length: n }, (_, i) => ({ x: (hash(i, seed) - .5) * .5, y: (hash(i, seed + 1) - .5) * .5, a: hash(i, 3) * 6, vx: 0, vy: 0, w: 0 })), C = .44, all = [];
  const wall = (b, nx, ny, d) => { if (d <= 0) return; b.x -= nx * d; b.y -= ny * d; const v = b.vx * nx + b.vy * ny; if (v > 0) { b.vx -= nx * v * (1 + bounce); b.vy -= ny * v * (1 + bounce); } const s = -b.vx * ny + b.vy * nx; b.w = lerp(b.w, s / r, .2); b.vx *= .998; b.vy *= .998; };
  for (let f = 0; f < N * 3; f++) {
    const g = f / N * TAU, gx = Math.sin(g) * 2.2, gy = Math.cos(g) * 2.2;
    for (let s = 0; s < sub; s++) {
      for (const b of B) { b.vx += gx * dt; b.vy += gy * dt; b.vx *= .9992; b.vy *= .9992; b.w *= .998; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * r * r) continue; const d = Math.sqrt(d2) || 1e-4, nx = dx / d, ny = dy / d, o = (2 * r - d) / 2 * .8; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const J = v * (1 + bounce) / 2; a.vx += J * nx; a.vy += J * ny; b.vx -= J * nx; b.vy -= J * ny; } }
      for (const b of B) if (frame) { wall(b, 1, 0, b.x + r - aw / 2); wall(b, -1, 0, -b.x + r - aw / 2); wall(b, 0, 1, b.y + r - ah / 2); wall(b, 0, -1, -b.y + r - ah / 2); } else { const d = Math.hypot(b.x, b.y) || 1e-4; wall(b, b.x / d, b.y / d, d + r - C); }
    }
    all.push(Float32Array.from(B.flatMap(b => [b.x, b.y, b.a])));
  }
  const F = []; for (let f = 0; f < N; f++) { const u = 2 * N + (.5 - .5 * Math.cos(f / N * TAU)) * (N - 1), i = Math.floor(u), q = u - i, a = all[i], b = all[Math.min(all.length - 1, i + 1)]; F.push(Float32Array.from(a, (v, j) => v + (b[j] - v) * q)); } if (sims.size > 12) sims.delete(sims.keys().next().value); sims.set(key, F); return F;
}

