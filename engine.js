// Engine: text layout, distance fields, WebGL passes, elements and the final composite.
// Everything is a pure function of (state, u) with u in [0,1), so every loop closes and exports are frame exact.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const fract = x => x - Math.floor(x);
const expo = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : 1 - Math.pow(2, 10 - 20 * x) / 2;
const outx = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const stp = (x, hold = .3) => { const i = Math.floor(x); return i + expo((x - i - hold / 2) / (1 - hold)); }; // steps with an eased move and a rest
const pong = (t, hold = .2) => { const q = fract(t) * 2; return q < 1 ? expo((q - hold / 2) / (1 - hold)) : 1 - expo((q - 1 - hold / 2) / (1 - hold)); };
const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const hash = (i, s = 0) => fract(Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453);
const rgb = h => { h = (h || '#000000').replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255 || 0); };
const mixc = (a, b, k) => { a = rgb(a); b = rgb(b); return '#' + a.map((x, i) => Math.round(lerp(x, b[i], clamp(k)) * 255).toString(16).padStart(2, '0')).join(''); };
const PAGE = typeof document !== 'undefined'; // false inside render-worker.js, where canvases have no page
const mk = (w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (!PAGE) return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// a canvas that is reused every frame, so drawing takes no new memory
const TMP = {}, tmp = (name, w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); let c = TMP[name]; if (!c) { c = TMP[name] = mk(8, 8); c.getContext('2d', PAGE ? undefined : { willReadFrequently: true }); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); } return c; };
const loadJS = src => new Promise((ok, no) => { if (!PAGE) { try { importScripts(src); ok(); } catch (e) { no(e); } return; } const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

const FONTS = [ // name, lightest, heaviest
  ['Helvetica', 300, 700, 1], ['Helvetica Condensed', 400, 700, 1],
  ['Archivo', 100, 900], ['Archivo Black', 400, 400], ['Anton', 400, 400], ['Unbounded', 200, 900], ['Syne', 400, 800],
  ['Space Grotesk', 300, 700], ['Hanken Grotesk', 100, 900], ['Oswald', 200, 700], ['Bebas Neue', 400, 400], ['Bowlby One', 400, 400],
  ['Dela Gothic One', 400, 400], ['Rubik Mono One', 400, 400], ['Bungee', 400, 400], ['Righteous', 400, 400], ['Monoton', 400, 400],
  ['Playfair Display', 400, 900], ['Instrument Serif', 400, 400], ['Abril Fatface', 400, 400], ['DM Mono', 300, 500], ['Space Mono', 400, 700],
  ['Caveat Brush', 400, 400], ['Pacifico', 400, 400], ['UnifrakturCook', 700, 700]
];

/* ---------- text ---------- */
const scratch = mk(8, 8).getContext('2d', { willReadFrequently: true });
// each font has a version that goes up when it finishes loading, so only what was drawn with that font is rebuilt
const FV = {}, FSET = PAGE ? document.fonts : self.fonts, faces = {}; const fv = S => (FV[S.font] || 0) + (S.font2 ? '/' + (FV[S.font2] || 0) : '');
const HEROS = { Helvetica: ['TeX Gyre Heros', 'heros'], 'Helvetica Condensed': ['TeX Gyre Heros Cn', 'heroscn'] };
async function fontLoad(name, weight = 400, text = 'Aa') { // resolves to true when new letters became available
  const H = HEROS[name], fam = H ? H[0] : name, list = H ? (PAGE ? [] : [[`fonts/${H[1]}-400.woff2`, '400'], [`fonts/${H[1]}-700.woff2`, '700']]) : (FONT_FILES[name] || []).map(f => [`fonts/web/${f[0]}.woff2`, f[1], FONT_RANGES[f[2]]]);
  if (!faces[name]) { faces[name] = list.map(([u, w, range]) => { const f = new FontFace(fam, `url(${u}) format("woff2")`, { weight: w, ...(range ? { unicodeRange: range } : {}) }); FSET.add(f); return f; }); }
  const spec = `${weight} 40px "${fam}"`, n = () => faces[name].reduce((a, f) => a + (f.status === 'loaded'), 0), a = n(); let had = true; try { had = FSET.check(spec, text || 'Aa'); await FSET.load(spec, text || 'Aa'); } catch { } if (n() === a && (had || !H)) return false; FV[name] = (FV[name] || 0) + 1; return true;
}
// The installed Helvetica Neue when the computer has it, otherwise TeX Gyre Heros, its free metric twin, which ships with the page.
const APPLE = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent); // elsewhere the name is often aliased to another face
if (PAGE) document.documentElement.classList.toggle('apple', APPLE);
const FAM = { Helvetica: (APPLE ? '"Helvetica Neue",' : '') + '"TeX Gyre Heros"', 'Helvetica Condensed': '"TeX Gyre Heros Cn"' };
const fnt = (S, px) => `${S.weight} ${px}px ${FAM[S.font] || `"${S.font}"`}, "TeX Gyre Heros", Arial, sans-serif${FV[S.font] ? `, "v${FV[S.font]}"` : ''}`; // the version at the end makes canvases look the font up again after it has loaded
const cas = (S, s) => S.caps === 'upper' ? s.toUpperCase() : S.caps === 'lower' ? s.toLowerCase() : s;
const lines = S => { const l = cas(S, S.text).split('\n').map(x => x.trim()).filter(Boolean); return l.length ? l : [' ']; };
const flat = S => lines(S).join(' ');
const glyphs = S => { const g = Array.from(flat(S).replace(/\s+/g, '')); return g.length ? g : [' ']; };
const wordsOf = S => flat(S).split(/\s+/).filter(Boolean);
const capCache = {};
function capR(S) { // cap height / em
  const k = S.font + S.weight + '.' + (FV[S.font] || 0);
  if (!capCache[k]) { scratch.font = fnt(S, 200); capCache[k] = (scratch.measureText('H').actualBoundingBoxAscent || 140) / 200; }
  return capCache[k];
}
const widC = new Map(); // widths are asked for thousands of times a frame, so each is measured once
function wid(S, s, px) {
  const k = S.font + (FV[S.font] || 0) + S.weight + '|' + s; let e = widC.get(k);
  if (!e) { scratch.font = fnt(S, 100); e = [scratch.measureText(s).width / 100, Array.from(s).length]; if (widC.size > 8000) widC.clear(); widC.set(k, e); } return (e[0] + S.track * e[1]) * px;
}
// colour of item i of n, following the "colour by" setting
function ink(S, i, n) {
  if (S.mix === 'alt') return i % 2 ? S.ac : S.fg;
  if (S.mix === 'grad') return mixc(S.fg, S.ac, n > 1 ? i / (n - 1) : 0);
  if (S.mix === 'rand') return hash(i, S.seed) > .6 ? S.ac : S.fg;
  return S.fg;
}
// draws a string with tracking; x is the left edge, y the baseline
function str(c, S, s, x, y, px, col) {
  if (c.rec && (!col || S.mix === 'solid')) return c.run(s, x, y, px, S.track, c.font = fnt(S, px)); // recording for After Effects keeps whole words together
  c.font = fnt(S, px); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if (!S.track && !col) { c.fillText(s, x, y); return; }
  const a = Array.from(s); let pre = '';
  a.forEach((g, i) => { if (col) c.fillStyle = col(i, a.length); c.fillText(g, x + c.measureText(pre).width + i * S.track * px, y); pre += g; });
}
const mid = (c, S, s, x, y, px, col) => str(c, S, s, x - wid(S, s, px) / 2 + S.track * px / 2, y + capR(S) * px / 2, px, col);
// one glyph stretched to fill a box
function box(c, S, g, x, y, w, h, col) {
  c.font = fnt(S, 200); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const m = c.measureText(g), bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, bh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (bw < 1 || bh < 1 || w <= 0 || h <= 0) return;
  c.save(); c.translate(x, y); c.scale(w / bw, h / bh); if (col) c.fillStyle = col; c.fillText(g, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); c.restore();
}
function drawType(c, S, W, H) {
  const L = lines(S), n = L.length, k = Math.min(W, H), m = S.margin * k, iw = W - 2 * m, ih = H - 2 * m, cap = capR(S);
  const total = L.join('').length; let gi = 0;
  c.save(); c.translate(S.tx * W, S.ty * H);
  const col = () => ink(S, gi++, total);
  if (S.fit === 'fill') {
    const lh = ih / n, gap = clamp(S.lead - .85, 0, 1) * lh * .45;
    c.translate(W / 2, H / 2); c.scale(S.size, S.size); c.translate(-W / 2, -H / 2);
    L.forEach((s, i) => {
      const w = wid(S, s, 200) - S.track * 200; scratch.font = fnt(S, 200);
      const b = scratch.measureText(s), bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent;
      if (!bh || !w) return;
      c.save(); c.translate(m, m + i * lh + gap / 2); c.scale(iw / w, (lh - gap) / bh);
      str(c, S, s, 0, b.actualBoundingBoxAscent, 200, col); c.restore();
    });
  } else {
    const mw = Math.max(...L.map(s => wid(S, s, 1) - S.track)), px = Math.min(iw / mw, ih / ((n - 1) * S.lead + cap)) * S.size;
    const th = (n - 1) * S.lead * px + cap * px;
    L.forEach((s, i) => {
      const w = wid(S, s, px) - S.track * px;
      const x = S.align === 'left' ? m : S.align === 'right' ? W - m - w : (W - w) / 2;
      str(c, S, s, x, H / 2 - th / 2 + cap * px + i * S.lead * px, px, col);
    });
  }
  c.restore();
}
// half the height of the laid-out text block, as a share of the frame
function typeHalf(S, W, H) {
  const L = lines(S), m = S.margin * Math.min(W, H), cap = capR(S); if (S.fit === 'fill') return (.5 - m / H) * S.size;
  const mw = Math.max(...L.map(s => wid(S, s, 1) - S.track), .01); return ((L.length - 1) * S.lead + cap) * Math.min((W - 2 * m) / mw, (H - 2 * m) / ((L.length - 1) * S.lead + cap)) * S.size / 2 / H;
}
// letters laid out in a grid, one per cell
function drawAtlas(c, S, W, H, cols, rows, list, k = .74) {
  const g = list || glyphs(S), cw = W / cols, ch = H / rows;
  for (let i = 0; i < cols * rows; i++) {
    const s = g[i % g.length], px = Math.min(cw / Math.max(.62, wid({ ...S, track: 0 }, s, 1)), ch / capR(S)) * k;
    c.fillStyle = ink(S, i, cols * rows); mid(c, { ...S, track: 0 }, s, (i % cols + .5) * cw, (Math.floor(i / cols) + .5) * ch, px);
  }
}

/* ---------- distance field ---------- */
function edt1(f, o, st, n, d, v, z) {
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 0; q < n; q++) d[q] = f[o + q * st];
  for (let q = 1, k = 0; q < n; q++) {
    let s;
    do { const r = v[k]; s = (d[q] - d[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[o + q * st] = d[r] + (q - r) * (q - r); }
}
function edt(g, w, h) {
  const n = Math.max(w, h), d = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) edt1(g, x, w, h, d, v, z);
  for (let y = 0; y < h; y++) edt1(g, y * w, 1, w, d, v, z);
}
function sdf(src, max, puff) {
  const k = Math.min(1, max / Math.max(src.width, src.height)), w = Math.max(2, Math.round(src.width * k)), h = Math.max(2, Math.round(src.height * k));
  const c = scratch; c.canvas.width = w; c.canvas.height = h; c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, w, h);
  const a = c.getImageData(0, 0, w, h).data, n = w * h, O = new Float64Array(n), I = new Float64Array(n), INF = 1e10;
  for (let i = 0; i < n; i++) {
    const v = a[i * 4 + 3] / 255;
    if (v >= .996) { O[i] = 0; I[i] = INF; } else if (v <= .004) { O[i] = INF; I[i] = 0; }
    else { const e = .5 - v; O[i] = e > 0 ? e * e : 0; I[i] = e < 0 ? e * e : 0; }
  }
  edt(O, w, h); edt(I, w, h);
  let r = new Float32Array(n), m = Math.min(w, h);
  for (let i = 0; i < n; i++) r[i] = clamp((Math.sqrt(O[i]) - Math.sqrt(I[i])) / m, -2, 2);
  for (let p = 0; p < 2; p++) { // light blur removes pixel stairs from the contours
    const q = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, l = x ? 1 : 0, R = x < w - 1 ? 1 : 0, u = y ? w : 0, b = y < h - 1 ? w : 0;
      q[i] = r[i] * .25 + (r[i - l] + r[i + R] + r[i - u] + r[i + b]) * .125 + (r[i - l - u] + r[i + R - u] + r[i - l + b] + r[i + R + b]) * .0625;
    }
    r = q;
  }
  if (!puff) return { w, h, r };
  // rounded volume: solving laplacian(u) = -1 inside the letters gives sqrt(2u) a circular cross-section with no creases
  const u = new Float32Array(n); let mx = 1; for (let i = 0; i < n; i++) mx = Math.max(mx, -r[i] * m); const it = clamp(Math.ceil(mx * 2.4) + 12, 24, 170), om = 2 / (1 + Math.sin(Math.PI / (2 * mx + 2)));
  const I0 = [[], []]; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (r[y * w + x] < 0) I0[(x + y) & 1].push(y * w + x); const RB = I0.map(a => Int32Array.from(a));
  // the outline runs between pixels, so each edge pixel gets a ghost neighbour that puts zero exactly on the contour
  const dg = new Float32Array(n); for (const L of RB) for (const i of L) { let c = 0; for (const j of [i - 1, i + 1, i - w, i + w]) if (r[j] >= 0) c += Math.max(-3, r[j] / Math.min(r[i], -1e-5)); dg[i] = 1 / (4 - c); }
  for (let q = 0; q < it; q++) for (const L of RB) for (let j = 0; j < L.length; j++) { const i = L[j]; u[i] += om * ((u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 1) * dg[i] - u[i]); }
  const gh = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (r[i] < 0) continue; let s = 0, k = 0; for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) if (r[j] < 0) { s += u[j] * Math.max(-3, r[i] / Math.min(r[j], -1e-5)); k++; } if (k) gh[i] = s / k; } for (let i = 0; i < n; i++) if (gh[i]) u[i] = gh[i];
  const o = new Float32Array(n * 2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = y > 0 && y < h - 1 && x > 0 && x < w - 1; o[i * 2] = r[i]; o[i * 2 + 1] = (a ? (u[i] * 4 + (u[i - 1] + u[i + 1] + u[i - w] + u[i + w]) * 2 + u[i - w - 1] + u[i - w + 1] + u[i + w - 1] + u[i + w + 1]) / 16 : 0) / m / m * 64; }
  return { w, h, r: o, two: 1 };
}

/* ---------- WebGL ---------- */
// The 3D context is made the first time something needs it. If the graphics chip resets, everything is rebuilt; if it keeps failing, quality steps down.
let glc = null, gl = null, glTried = false, ANI, PAR, MAXT = 4096, MAXR = 8192, lost = false, resets = 0, block = true; // block = false: a shader still compiling is skipped for now instead of waited for
const LITE = !PAGE ? /lite/.test(location.search) : (navigator.deviceMemory || 8) <= 4 || /iPhone|iPad|Android/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let TEXMAX = LITE ? 50e6 : 96e6, aaCap = 8, texSize = null, SYNC = false; // aaCap: most samples per pixel; texSize: keeps letter textures at one size while the picture around them is drawn smaller
function bootGL() {
  if (glTried) return gl; glTried = true; const c = mk(16, 16); let g = null; try { g = c.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'high-performance' }); } catch { } if (!g) return null; glc = c; gl = g;
  MAXT = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), LITE ? 4096 : 8192); MAXR = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE); const ext = () => { ANI = gl.getExtension('EXT_texture_filter_anisotropic'); PAR = gl.getExtension('KHR_parallel_shader_compile'); }; ext();
  const forget = () => { for (const k in progs) delete progs[k]; cache.clear(); texBytes = 0; ms = null; postTex = null; compiling = null; };
  c.addEventListener('webglcontextlost', e => { if (c !== glc) return; e.preventDefault(); lost = true; if (++resets > 1) { TEXMAX *= .6; } setTimeout(() => { if (lost && c === glc) { forget(); gl = glc = null; glTried = resets > 5; lost = false; dispatchEvent(new Event('type-gl-restored')); } }, 2500); });
  c.addEventListener('webglcontextrestored', () => { if (c !== glc) return; lost = false; forget(); ext(); dispatchEvent(new Event('type-gl-restored')); }); return gl;
}
const onePx = new Uint8Array(4), settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePx); // waits until the graphics chip has finished, so work never piles up
const COMMON = `#version 300 es
precision highp float;
uniform sampler2D T, D; uniform vec2 R; uniform float t; uniform vec3 A, B, C; uniform float P[12]; uniform vec3 N[24]; uniform float NN, Z;
#define TAU 6.28318530718
#define PI 3.14159265359
float M(){ return min(R.x,R.y); }
float h1(float n){ return fract(sin(n*127.1+17.3)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec4 pm(vec3 c,float a){ a=clamp(a,0.,1.); return vec4(clamp(c,0.,1.)*a,a); }
float expo(float x){ x=clamp(x,0.,1.); return x<=0.?0.:x>=1.?1.:x<.5?pow(2.,20.*x-10.)*.5:1.-pow(2.,10.-20.*x)*.5; }
float stp(float x,float h){ float i=floor(x); return i+expo((x-i-h*.5)/(1.-h)); }
float pong(float x,float h){ float q=fract(x)*2.; return q<1.?expo((q-h*.5)/(1.-h)):1.-expo((q-1.-h*.5)/(1.-h)); }
`;
const HEAD = COMMON + `
in vec2 vv; out vec4 o; uniform float AA;
vec4 tx(vec2 p){ if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) return vec4(0.); return texture(T,p); }
vec2 bic(vec2 p){ vec2 s=vec2(textureSize(D,0)); p=p*s-.5; vec2 f=fract(p); p-=f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w3=f*f*f/6., w2=1.-w0-w1-w3;
  vec2 g0=w0+w1, g1=w2+w3, a=(p+w1/g0-.5)/s, b=(p+w3/g1+1.5)/s;
  return mix(mix(texture(D,b).rg,texture(D,vec2(a.x,b.y)).rg,g0.x), mix(texture(D,vec2(b.x,a.y)).rg,texture(D,a).rg,g0.x), g0.y); }
float vol(vec2 p){ return max(bic(clamp(p,0.,1.)).g/64.,0.); }
float sd(vec2 p){ vec2 c=clamp(p,0.,1.); return bic(c).r+length((p-c)*R)/M(); }
vec2 gd(vec2 p){ vec2 e=vec2(.004,0.)*M()/R.x, f=vec2(0.,.004)*M()/R.y; return vec2(sd(p+e)-sd(p-e),sd(p+f)-sd(p-f))/.008; }
vec2 fl(vec2 p,float s){ return vec2(sin(TAU*(p.y*s+t)+1.3*sin(TAU*(p.x*s*.7-t))), cos(TAU*(p.x*s*.9-t)+1.7*sin(TAU*(p.y*s*1.1+t)))); }
`;
const FOOT = `
void main(){ vec4 s=vec4(0.); int n=int(AA); for(int i=0;i<n;i++){ vec2 j=n==1?vec2(0.):fract(vec2(.7548777,.5698403)*float(i)+.25)-.5; s+=fx(vv+j/R); } o=s/float(n); }`;
const VERT = `#version 300 es
out vec2 vv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); vv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
// 3D surfaces: S3(q,id) places a point of a grid, F3 shades it. Units: half the short side of the frame = 1, y up, camera on +z.
const ROT3 = `
mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
uniform float CZ;
`;
const V3 = `
uniform ivec2 G; out vec2 q; out vec3 wp, nn; flat out float id;
void main(){ int n=gl_VertexID/6,k=gl_VertexID%6; ivec2 c=ivec2(n%G.x,n/G.x)+ivec2((k==1||k==2||k==4)?1:0,(k==2||k==4||k==5)?1:0); q=vec2(c)/vec2(G); id=float(gl_InstanceID);
  vec3 p=S3(q,id)*Z; float e=1e-3; vec3 du=S3(q+vec2(e,0.),id)*Z-p, dv=S3(q+vec2(0.,e),id)*Z-p; vec3 x=cross(dv,du); nn=length(x)>0.?normalize(x):vec3(0.,0.,1.); wp=p;
  float w=CZ-p.z, nr=.05, fr=CZ+60.; vec2 a=R/M(); gl_Position=vec4(p.xy*CZ/a,(fr+nr)/(fr-nr)*w-2.*fr*nr/(fr-nr),w); }`;
const F3H = `
in vec2 q; in vec3 wp, nn; flat in float id; out vec4 o; uniform int PS;
float li(vec3 n){ return clamp(dot(n,normalize(vec3(-.45,.6,.66))),0.,1.); }
float sp(vec3 n,float k){ vec3 v=normalize(vec3(0.,0.,CZ)-wp); return pow(clamp(dot(n,normalize(normalize(vec3(-.45,.6,.66))+v)),0.,1.),k); }
`;
const F3F = `
void main(){ vec3 n=normalize(nn); bool f=dot(n,vec3(0.,0.,CZ)-wp)>0.; if((PS==1&&f)||(PS==2&&!f)) discard; if(!f) n=-n; o=F3(q,wp,n,id,f); if(o.a<.004) discard; }`;
const progs = {}; let compiling = null, urgent = false, progAt = 0;
function prog(id, vs, fs) {
  let e = progs[id]; if (!e && !block && !urgent && compiling && progs[compiling] && !progs[compiling].U) return null; // in the background one shader is compiled at a time
  if (!e) { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([ty, src]) => { const x = gl.createShader(ty); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); e = progs[id] = { p, sh, U: null }; compiling = id; const old = Object.keys(progs); if (old.length > 18) { const k = old.sort((a, b) => (progs[a].at || 0) - (progs[b].at || 0)).find(k => k !== id && k !== 'post'); gl.deleteProgram(progs[k].p); delete progs[k]; } } e.at = ++progAt; // only the shaders used last stay on the graphics chip
  if (!e.U) {
    if (!block && PAR && !gl.getProgramParameter(e.p, PAR.COMPLETION_STATUS_KHR)) return null;
    if (!gl.getProgramParameter(e.p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(id, gl.getProgramInfoLog(e.p), ...e.sh.map(x => gl.getShaderInfoLog(x)));
    e.sh.forEach(x => gl.deleteShader(x)); e.U = {}; for (const n of ['T', 'D', 'R', 't', 'A', 'B', 'C', 'P', 'N', 'NN', 'Z', 'AA', 'G', 'CZ', 'PS']) e.U[n] = gl.getUniformLocation(e.p, n);
  }
  return e;
}
function texOf(old, rep, mip) {
  const x = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  return x;
}
function upCanvas(c, old, rep, mip) {
  const x = texOf(old, rep, mip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return x;
}
function upSdf(d) {
  const x = texOf(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, d.two ? gl.RG16F : gl.R16F, d.w, d.h, 0, d.two ? gl.RG : gl.RED, gl.FLOAT, d.r); return x;
}
function uniforms({ p, U }, W, H, { T, D, t = 0, S, P = [], N, NN = 0, Z = 1, AA = 1 }) {
  gl.useProgram(p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, D || T); gl.uniform1i(U.D, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(U.T, 0);
  gl.uniform2f(U.R, W, H); gl.uniform1f(U.t, t); gl.uniform1f(U.Z, Z); gl.uniform1f(U.AA, AA);
  gl.uniform3fv(U.A, rgb(S.bg)); gl.uniform3fv(U.B, rgb(S.fg)); gl.uniform3fv(U.C, rgb(S.ac));
  const a = new Float32Array(12); P.forEach((x, i) => a[i] = x); gl.uniform1fv(U.P, a); if (N) gl.uniform3fv(U.N, N); gl.uniform1f(U.NN, NN);
}
// how heavy a shader is per pixel; large pictures are drawn in bands so that no single step keeps the graphics chip busy for long
const COST = { solid: 9, longshadow: 5, focus: 4, rays: 4, smear: 4, network: 2.5, blobs: 2, melt: 1.5, mercury: 2, engrave: 1.6, inflate: 1.6, voronoi: 2, flute: 1.4, mosaic: 1.6, post: 2 };
const fit2 = (W, H) => { if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; } };
function glRun(id, src, W, H, o) { const pr = prog(id, VERT, HEAD + src + FOOT); if (!pr) return false; fit2(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); uniforms(pr, W, H, o); const n = Math.min(64, Math.ceil(W * H * (o.AA || 1) * (COST[id] || 1) / 4e6)); if (n < 2) gl.drawArrays(gl.TRIANGLES, 0, 3); else { gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < n; i++) { const y = Math.floor(i * H / n); gl.scissor(0, y, W, Math.floor((i + 1) * H / n) - y); gl.drawArrays(gl.TRIANGLES, 0, 3); settle(); } gl.disable(gl.SCISSOR_TEST); } if (SYNC && n < 2) settle(); return true; }
let ms = null;
function msaa(W, H) {
  if (ms && ms.W === W && ms.H === H) return ms; ms = ms || { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; ms.W = W; ms.H = H; const n = Math.min(W * H > 5e6 ? 2 : W * H > 4e5 ? 4 : 8, gl.getParameter(gl.MAX_SAMPLES));
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c);
  gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d); return ms;
}
function run3(fx, W, H, o) {
  const pr = prog(fx.id, COMMON + ROT3 + fx.s3 + V3, COMMON + ROT3 + F3H + fx.f3 + F3F); if (!pr) return false; fit2(W, H); const m = msaa(W, H), g = o.grid || fx.grid, cz = o.cz || fx.cz || 5;
  gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  uniforms(pr, W, H, o); gl.uniform2i(pr.U.G, g[0], g[1]); gl.uniform1f(pr.U.CZ, cz); const n = o.count || 1, vs = g[0] * g[1] * 6;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (fx.glass) { gl.disable(gl.DEPTH_TEST); for (const s of [1, 2]) { gl.uniform1i(pr.U.PS, s); gl.drawArraysInstanced(gl.TRIANGLES, 0, vs, n); } }
  else { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.uniform1i(pr.U.PS, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, vs, n); }
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (SYNC) settle(); return true;
}
// A texture holding one repeatable run of text; its proportions go to the shader as N[0] = (width / height, 0, 0).
function strip(S, s, k = 1.35, max = 384) { s = s.trim(); const line = capR(S) * k, a = Math.max(.2, wid(S, s, 1) + wid(S, ' ', 1) * 1.2) / line; let h = max, w = h * a; if (w > MAXT) { h *= MAXT / w; w = MAXT; }
  return { w, h, a, draw: c => { const px = h / line; mid(c, S, s, w / 2, h / 2, px); } }; }
const nv = (...a) => { const n = new Float32Array(72); n.set(a); return n; };
const cache = new Map(); let texBytes = 0;
function dropTex(k) { const o = cache.get(k); gl.deleteTexture(o.T); if (o.D) gl.deleteTexture(o.D); texBytes -= o.b; cache.delete(k); }
function trimTex(max = TEXMAX) { while (texBytes > max && cache.size > 1) dropTex(cache.keys().next().value); }
function typeTex(S, W, H, fx, u, q, p) {
  const live = fx.tex ? [] : S.els.filter(e => e.place === 'fx' && !e.hide), moving = live.some(e => e.anim !== 'none'), cu = fx.tex && fx.tex(S, W, H, p), sq = Math.min(texSize ? Math.min(2, 1700 / Math.max(W, H)) : W * H < (LITE ? 4e5 : 9e5) ? 2 : W * H < 4.2e6 ? 1.5 : 1, MAXT / W, MAXT / H), ss = sq, fq = cu ? Math.min(1, MAXT / cu.w, MAXT / cu.h) : 1, tw = cu ? cu.w * fq : W * ss, th = cu ? cu.h * fq : H * ss;
  const key = JSON.stringify([S.text, S.font, S.weight, S.size, S.lead, S.track, S.caps, S.align, S.fit, S.margin, S.fg, S.ac, S.mix, S.seed, S.tx, S.ty, Math.round(tw), Math.round(th), fx.sdf ? q : 0, live, moving ? Math.round(u * 1e4) : 0, cu ? fx.id + JSON.stringify(p) : 0, !!fx.sdf, !!fx.s3, fv(S), assetV]);
  let e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); return e; }
  const c = mk(tw, th), x = c.getContext('2d'); x.fillStyle = x.strokeStyle = S.fg;
  if (cu) { if (fq < 1) x.scale(fq, fq); cu.draw(x); } else drawType(x, S, c.width, c.height);
  live.forEach(el => drawEl(x, el, c.width, c.height, u));
  e = { T: upCanvas(c, null, !!fx.s3, !!fx.s3) }; if (fx.sdf) e.D = upSdf(sdf(c, q, fx.sdf === 2));
  e.b = c.width * c.height * 4 * (fx.s3 ? 1.33 : 1) + (fx.sdf ? q * q * 8 : 0); texBytes += e.b; cache.set(key, e); c.width = c.height = 0; trimTex();
  return e;
}
// coarse coverage map of the laid-out text, for effects that place many small marks
const covC = new Map();
function cover(S, cols, rows, key = '') {
  const k = JSON.stringify([S.text, S.font, S.weight, S.size, S.lead, S.track, S.caps, S.align, S.fit, S.margin, S.w / S.h, cols, rows, fv(S), key]); if (covC.has(k)) return covC.get(k);
  const f = 4, c = mk(cols * f, rows * f), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; const vh = 1000 * S.h / S.w; x.scale(c.width / 1000, c.height / vh); drawType(x, { ...S, mix: 'solid', fg: '#fff', tx: 0, ty: 0 }, 1000, vh);
  const d = x.getImageData(0, 0, c.width, c.height).data, o = new Float32Array(cols * rows); for (let y = 0; y < rows * f; y++) for (let X = 0; X < cols * f; X++) o[Math.floor(y / f) * cols + Math.floor(X / f)] += d[(y * c.width + X) * 4 + 3] / 255 / f / f;
  if (covC.size > 30) covC.delete(covC.keys().next().value); covC.set(k, o); return o;
}

/* ---------- elements ---------- */
const assets = new Map(); let assetV = 0; // id -> {kind,name,url,img}
const poly = (n, r1, r2, off = -90) => { let s = ''; for (let i = 0; i < n * 2; i++) { const a = (off + i * 180 / n) * Math.PI / 180, r = i % 2 ? r2 : r1; s += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2); } return s + 'Z'; };
const petals = (n, d, r) => { let s = ''; for (let i = 0; i < n; i++) { const a = i * TAU / n, x = 50 + d * Math.cos(a), y = 50 + d * Math.sin(a); s += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; } return s; };
const SHAPES = {
  Circle: 'M2 50a48 48 0 1 0 96 0a48 48 0 1 0 -96 0Z', Ring: 'M2 50a48 48 0 1 0 96 0a48 48 0 1 0 -96 0ZM16 50a34 34 0 1 1 68 0a34 34 0 1 1 -68 0Z',
  Square: 'M4 4H96V96H4Z', Pill: 'M26 26H74A24 24 0 0 1 74 74H26A24 24 0 0 1 26 26Z', Triangle: 'M50 6L98 92H2Z', Half: 'M2 74A48 48 0 0 1 98 74Z',
  Star: poly(5, 50, 20), Burst: poly(16, 50, 38), Spikes: poly(12, 50, 16), Spark: 'M50 0C53 36 64 47 100 50C64 53 53 64 50 100C47 64 36 53 0 50C36 47 47 36 50 0Z',
  Flower: petals(6, 28, 21) + 'M30 50a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z', Clover: petals(4, 25, 25) + 'M25 25H75V75H25Z', Cross: 'M36 4H64V36H96V64H64V96H36V64H4V36H36Z',
  Arrow: 'M4 40H56V14L98 50L56 86V60H4Z', Corner: 'M10 10H90V78H70V44L24 90L10 76L56 30H10Z', Bolt: 'M60 0L14 58H46L36 100L86 38H54Z',
  Heart: 'M50 92C-14 48 10 6 34 10C44 12 50 24 50 24C50 24 56 12 66 10C90 6 114 48 50 92Z', Drop: 'M50 2C62 26 84 44 84 66A34 34 0 0 1 16 66C16 44 38 26 50 2Z',
  Stairs: 'M4 96V72H28V48H52V24H76V4H96V96Z', Wave: 'M0 40C17 14 33 14 50 40S83 66 100 40V62C83 88 67 88 50 62S17 36 0 62Z',
  Dots: [10, 30, 50, 70, 90].flatMap(x => [10, 30, 50, 70, 90].map(y => `M${x - 5} ${y}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`)).join(''), Bars: [0, 14, 22, 38, 46, 62, 72, 90].map((x, i) => `M${x} 10h${[9, 3, 11, 4, 11, 5, 13, 8][i]}v80h${-[9, 3, 11, 4, 11, 5, 13, 8][i]}Z`).join(''),
  Frame: 'M2 2H98V98H2ZM8 8V92H92V8Z', Eye: 'M0 50C24 12 76 12 100 50C76 88 24 88 0 50ZM32 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z'
};
const p2d = {}; const shapePath = n => p2d[n] || (p2d[n] = new Path2D(SHAPES[n] || SHAPES.Circle));
const textEl = e => ({ text: e.text || ' ', font: e.font, weight: e.weight, track: e.track || 0 });
function elAspect(e) { // height / width
  if (e.type === 'shape' || e.type === 'solid') return 1;
  if (e.type === 'text') { const s = textEl(e), L = s.text.split('\n'); return L.length * 1.15 / Math.max(.2, ...L.map(l => wid(s, l, 1))); }
  const a = assets.get(e.src); return a?.img ? a.img.naturalHeight / a.img.naturalWidth || 1 : 1;
}
function elBox(e, W, H) { const w = e.s * Math.min(W, H); return { x: e.x * W, y: e.y * H, w, h: w * elAspect(e) }; }
function drawEl(c, e, W, H, u) {
  const b = elBox(e, W, H), k = Math.min(W, H), a = u * TAU * (e.spd || 1); let { x, y } = b, r = e.r * TAU / 360, sc = 1, op = e.o, sx = 1;
  if (e.anim === 'float') y += Math.sin(a) * k * .03; if (e.anim === 'spin') r += a; if (e.anim === 'pulse') sc = 1 + .14 * Math.sin(a);
  if (e.anim === 'orbit') { x += Math.cos(a) * k * .12; y += Math.sin(a) * k * .12; } if (e.anim === 'swing') r += Math.sin(a) * .35; if (e.anim === 'turn') sx = Math.cos(a) || .001;
  if (e.anim === 'blink') op *= fract(u * (e.spd || 1)) < .5 ? 1 : 0;
  c.save(); c.globalAlpha = op; if (e.place !== 'fx') c.globalCompositeOperation = e.blend || 'source-over';
  c.translate(x, y); c.rotate(r); c.scale(sc * sx * (e.flip ? -1 : 1), sc);
  if (e.place !== 'fx' && !c.rec && hasMat(e) && drawMat(c, e, b, W, H, u)) { c.restore(); return; }
  elShape(c, e, b); c.restore();
}
function elShape(c, e, b) { // the element on its own, centred
  if (e.type === 'solid') { c.fillStyle = e.col; c.beginPath(); c.arc(0, 0, b.w * .4, 0, TAU); c.fill(); }
  else if (e.type === 'shape') { c.save(); c.scale(b.w / 100, b.w / 100); c.translate(-50, -50); c.fillStyle = e.col; c.fill(shapePath(e.src), 'evenodd'); c.restore(); }
  else if (e.type === 'text') { const s = textEl(e), L = s.text.split('\n'), px = b.h / L.length / 1.15; c.fillStyle = e.col; L.forEach((l, i) => mid(c, s, l, 0, -b.h / 2 + (i + .5) * px * 1.15, px)); }
  else { const im = assets.get(e.src)?.img; if (im) {
    if (e.tint) { const t = tmp('tint', b.w, b.h), x = t.getContext('2d'); x.drawImage(im, 0, 0, t.width, t.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = e.col; x.fillRect(0, 0, t.width, t.height); c.drawImage(t, -b.w / 2, -b.h / 2, b.w, b.h); }
    else c.drawImage(im, -b.w / 2, -b.h / 2, b.w, b.h); } }
}

/* ---------- finish pass ---------- */
const POST = `
vec4 g(vec2 p){ return texture(T,clamp(p,0.,1.)); }
vec4 fx(vec2 v){ vec2 p=v; float m=M();
  if(P[6]>0.){ vec2 q=(p-.5)*(1.+P[6]*.35*dot(p-.5,p-.5)*4.)/(1.+P[6]*.12); p=q+.5; }
  vec4 c=g(p);
  if(P[1]>0.){ vec2 d=(p-.5)*P[1]*.05+vec2(P[1]*.006,0.); vec4 a=g(p+d), b=g(p-d); c=vec4(a.r,c.g,b.b,max(c.a,max(a.a,b.a))); }
  if(P[0]>0.){ vec4 s=vec4(0.); float w=0.; for(int i=0;i<48;i++){ float f=float(i)+.5, r=sqrt(f/48.), a=f*2.39996; float k=1.-r*.8; s+=g(p+vec2(cos(a),sin(a))*r*.09*m/R)*k; w+=k; } s/=w; c=c+(1.-c)*s*P[0]; }
  if(P[5]>0.){ float n=mix(260.,60.,P[5]); vec2 q=rot(.5)*(v*R/m)*n; float l=dot(c.rgb,vec3(.3,.59,.11)); float d=length(fract(q)-.5); float w=fwidth(q.x)+.02; float k=smoothstep(d-w,d+w,sqrt(l)*.72); c.rgb=mix(c.rgb,c.rgb*k*1.25+c.rgb*.06,min(1.,P[5]*3.)); }
  if(P[2]>0.){ float n=h2(floor(v*R/max(1.,m/900.))+floor(t*48.)*vec2(17.,59.))-.5; c.rgb+=n*P[2]*.55*c.a; }
  if(P[3]>0.) c.rgb*=1.-P[3]*.65*(.5+.5*cos(v.y*TAU*170.));
  if(P[4]>0.) { vec2 q=v-.5; c.rgb*=1.-P[4]*smoothstep(.15,.75,length(q)); }
  vec4 r=vec4(clamp(c.rgb,0.,1.),clamp(c.a,0.,1.)); r.rgb=min(r.rgb,vec3(r.a)); return r; }`;
const POSTK = ['glow', 'split', 'grain', 'scan', 'vig', 'half', 'lens'];
let postTex;

/* ---------- composite ---------- */
const byId = {};
const valOf = (S, d) => S.params[d[0]] ?? (Array.isArray(d[2]) ? d[3] : d[5]);
function core(out, S, u, W, H, q) {
  if (out.width !== W || out.height !== H) { out.width = W; out.height = H; }
  const c = out.getContext('2d'), fx = byId[S.fx], els = S.els.filter(e => !e.hide), t = fract(u * S.speed); matWait = false; drawMat.S = S;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high';
  if (!S.clear) {
    let f = S.bg;
    if (S.bgt === 'linear') { f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, S.bg); f.addColorStop(1, S.bg2); }
    if (S.bgt === 'radial') { f = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2); f.addColorStop(0, S.bg2); f.addColorStop(1, S.bg); }
    c.fillStyle = f; c.fillRect(0, 0, W, H);
    const im = S.bgi && assets.get(S.bgi)?.img;
    if (im) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.globalAlpha = S.bgo; c.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); c.globalAlpha = 1; }
  }
  els.forEach(e => e.place === 'back' && drawEl(c, e, W, H, u));
  const p = {}; fx.params.forEach(d => p[d[0]] = valOf(S, d));
  c.save(); c.globalCompositeOperation = S.blend || 'source-over';
  let ok = true; if ((fx.frag || fx.s3) && bootGL() && !lost) {
    const x = texSize ? typeTex(S, texSize[0], texSize[1], fx, u, q, p) : typeTex(S, W, H, fx, u, q, p), ex = fx.uni ? fx.uni(S, W, H, t, p) : {}, o = { T: x.T, D: x.D, t, S, P: fx.params.map(d => p[d[0]]), Z: S.size, AA: Math.min(fx.aa || 8, aaCap, W * H < 2.2e5 ? 3 : W * H < 1.3e6 ? 4 : 6), ...ex };
    ok = fx.s3 ? run3(fx, W, H, o) : glRun(fx.id, fx.frag, W, H, o);
    if (ok) {    fx.tex ? c.drawImage(glc, S.tx * W, S.ty * H) : c.drawImage(glc, 0, 0); if (fx.after) { c.fillStyle = c.strokeStyle = S.fg; fx.after(c, S, W, H, t, p, Math.min(W, H)); } }
  } else if (fx.frag || fx.s3) { ok = !lost; c.fillStyle = S.fg; drawType(c, S, W, H); } else if (fx.draw) { c.translate(S.tx * W, S.ty * H); c.fillStyle = c.strokeStyle = S.fg; if (fx.draw(c, S, W, H, t, p, Math.min(W, H)) === false) ok = false; }
  c.restore();
  els.forEach(e => (e.place === 'front' || (e.place === 'fx' && (!fx.frag || fx.tex))) && drawEl(c, e, W, H, u)); return ok && !matWait;
}
// `blur` = sub-frames averaged per frame. The shutter (S.mb) is the share of a frame it stays open.
let acc = null;
let wait = null, inner = false; // effects that may still be loading or simulating draw aside first, so the last finished picture stays on screen
function render(out, S, u, W, H, q = 420, blur = 1) {
  if (PAGE && !block && !inner && byId[S.fx].sim) { wait = wait || mk(8, 8); inner = true; let ok; try { ok = render(wait, S, u, W, H, q, blur); } finally { inner = false; } if (!ok) return false; if (out.width !== wait.width || out.height !== wait.height) { out.width = wait.width; out.height = wait.height; } const c = out.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'copy'; c.drawImage(wait, 0, 0); c.globalCompositeOperation = 'source-over'; return true; }
  W = Math.max(2, Math.round(W)); H = Math.max(2, Math.round(H)); let ok = true;
  if (blur > 1 && S.mb > 0) {
    acc = acc || mk(8, 8); const dt = S.mb / (S.dur * S.fps); if (out.width !== W || out.height !== H) { out.width = W; out.height = H; } const c = out.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    for (let i = 0; i < blur; i++) { ok = core(acc, S, fract(u + dt * ((i + .5) / blur - .5) + 1), W, H, q); if (S.clear) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 / blur; } else c.globalAlpha = 1 / (i + 1); c.drawImage(acc, 0, 0); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  } else ok = core(out, S, u, W, H, q); if (!ok) return false;
  return finish(out, S, u, W, H);
}
function finish(out, S, u, W, H) {
  if (POSTK.some(k => S.post[k] > 0) && bootGL()) { if (lost) return false;
    const c = out.getContext('2d'); postTex = upCanvas(out, postTex); if (!glRun('post', POST, W, H, { T: postTex, t: u, S, P: POSTK.map(k => S.post[k] || 0) })) return false;
    c.globalCompositeOperation = 'copy'; c.drawImage(glc, 0, 0); c.globalCompositeOperation = 'source-over';
  }
  return true;
}
// the same picture as render() with motion blur, one sub-frame at a time; alive() is asked in between, so newer work can take over
async function renderSoft(out, S, u, W, H, q, blur, alive, run) {
  W = Math.max(2, Math.round(W)); H = Math.max(2, Math.round(H)); if (!(S.mb > 0)) blur = 1; const one = tmp('one', W, H), dt = S.mb / (S.dur * S.fps), c = out.getContext('2d'), idle = ms => new Promise(r => setTimeout(r, ms)); if (out.width !== W || out.height !== H) { out.width = W; out.height = H; } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  for (let i = 0; i < blur; i++) { const v = blur > 1 ? fract(u + dt * ((i + .5) / blur - .5) + 1) : u; for (let k = 0; !run(() => core(one, S, v, W, H, q)); k++) { await idle(16); if (!alive() || k > 400) return false; } if (S.clear) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 / blur; } else c.globalAlpha = 1 / (i + 1); c.drawImage(one, 0, 0); await idle(0); if (!alive()) return false; }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; for (let k = 0; !run(() => finish(out, S, u, W, H)); k++) { await idle(16); if (!alive() || k > 400) return false; } return true;
}
// hand memory back after an export or when the tab goes to the background
function release() { if (acc) { acc.width = acc.height = 1; } if (wait) { wait.width = wait.height = 1; } if (gl && !lost) { trimTex(TEXMAX * .25); if (ms && ms.W * ms.H > 2e6) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); ms = null; } if (postTex) { gl.deleteTexture(postTex); postTex = null; } if (glc.width * glc.height > 2e6) glc.width = glc.height = 16; } covC.clear(); for (const k in TMP) { TMP[k].width = TMP[k].height = 1; delete TMP[k]; } }
