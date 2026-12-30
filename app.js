{
const VER = (document.currentScript?.src || '').split('?v=')[1] || '', ver = VER ? '?v=' + VER : ''; // set when the site is put online, so a browser never mixes files of two versions
const $ = s => document.querySelector(s);
function h(tag, a = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) k in e && !k.includes('-') && k !== 'list' ? e[k] = v : e.setAttribute(k, v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; }
const ico = (d) => { const t = document.createElement('template'); t.innerHTML = `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`; return t.content.firstChild; };
const I = { play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', x: 'M6 6l12 12M18 6 6 18', up: 'M12 19V5m-6 6 6-6 6 6', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', off: 'M4 4l16 16M2 12s4-7 10-7m10 7s-4 7-10 7', dup: 'M9 9h11v11H9zM5 15H4V4h11v1' };
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- fonts ---------- */
const STATIC = { 'Bebas Neue': '', 'Archivo Black': '', Anton: '', 'Bowlby One': '', 'Dela Gothic One': '', 'Rubik Mono One': '', Bungee: '', Righteous: '', Monoton: '', 'Instrument Serif': '', 'Abril Fatface': '', 'DM Mono': '300;400;500', 'Space Mono': '400;700', 'Caveat Brush': '', Pacifico: '', UnifrakturCook: '700' };
// the page itself only needs a typeface for its labels and for measuring text elements; pictures load their own
const needFont = (name, weight = 400, text = 'Aa') => fontLoad(name, weight, text).then(n => n && S && select());
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 60);

/* ---------- state ---------- */
const FRAMES = [['4:5', 1080, 1350], ['9:16', 1080, 1920], ['1:1', 1080, 1080], ['16:9', 1920, 1080], ['3:2', 1620, 1080], ['3:1', 2400, 800], ['A4', 1240, 1754]];
const BASE = { v: 2, name: '', fx: 'chrome', frame: '4:5', w: 1080, h: 1350, dur: 6, fps: 30, mb: .5, text: '', sub: '', body: '', meta: '', font2: '', font: 'Helvetica', weight: 700, size: 1, lead: 1, track: 0, caps: 'none', align: 'center', fit: 'fit', margin: .1, tx: 0, ty: 0, mix: 'solid', bg: '#080808', fg: '#f2f2f0', ac: '#6c6c6c', bgt: 'solid', bg2: '#2746ff', bgi: null, bgo: 1, clear: false, blend: 'source-over', els: [], post: {}, params: {}, seed: 1, speed: 1, ut: 0, uc: 0, uf: 0, uk: 0, raw: '' };
const fresh = (id, over = {}) => { const f = byId[id]; return { ...structuredClone(BASE), name: f.name, fx: id, ...f.d, ...over }; };
const val = valOf;
let S = null, sel = null, tab = 'Effect', U = 0, typed = -1e9, playing = !still, dirty = true, hist = [], hi = -1, docId = null;
const DB = new Promise(r => { try { const q = indexedDB.open('type-motion', 1); q.onupgradeneeded = () => q.result.createObjectStore('d', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const idb = async (mode, fn) => { const db = await DB; if (!db) return null; return new Promise(r => { try { const q = fn(db.transaction('d', mode).objectStore('d')); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } }); };
const pack = () => { const ids = new Set([...S.els.map(e => e.src), S.bgi]), A = []; assets.forEach((a, id) => { if (ids.has(id) || (a.kind === 'font' && (S.font === a.name || S.els.some(e => e.font === a.name)))) A.push({ id, kind: a.kind, name: a.name, url: a.url }); }); return { app: 'type-motion', S: structuredClone(S), A }; };
async function unpack(p) { // project data may come from a file, so every field is checked against a known shape
  if (RENAMED[p?.S?.fx]) p.S.fx = RENAMED[p.S.fx]; if (!p?.S || !byId[p.S.fx]) throw new Error('not a project'); const o = structuredClone(BASE), hex = v => /^#[0-9a-f]{6}$/i.test(v);
  for (const k in BASE) { const v = p.S[k]; if (v === undefined) continue; if (typeof BASE[k] === 'number') { if (Number.isFinite(v)) o[k] = v; } else if (/^(bg|fg|ac|bg2)$/.test(k)) { if (hex(v)) o[k] = v; } else if (k === 'post' || (k === 'params' && p.S.v > 1)) { for (const q in v) if (Number.isFinite(v[q])) o[k][q] = v[q]; } else if (k === 'params') continue; else if (k === 'els') o.els = (Array.isArray(v) ? v : []).slice(0, 200).map(mkEl); else if (typeof v === typeof BASE[k] || k === 'bgi') o[k] = typeof v === 'string' ? v.slice(0, k === 'body' ? 2400 : 700) : v; }
  o.v = 2; o.w = clamp(o.w, 64, 8000); o.h = clamp(o.h, 64, 8000); o.dur = clamp(o.dur, 1, 60); o.fps = clamp(o.fps, 1, 60); o.speed = Math.round(clamp(o.speed, -8, 8));
  for (const a of Array.isArray(p.A) ? p.A : []) if (/^data:/.test(a.url)) try { await (a.kind === 'font' ? addFont(a.name, a.url, a.id) : addImg(a.name, a.url, a.id)); } catch { }
  return o;
}
let saveT, filed = null; function autosave() { clearTimeout(saveT); saveT = setTimeout(() => idle(draft), 700); }
function draft() { if (!S) return; const { A, ...rest } = pack(), k = A.map(a => a.id).join(); if (k !== filed) { filed = k; idb('readwrite', s => s.put({ id: 'draft-files', A })); } idb('readwrite', s => s.put({ id: 'draft', docId, ...rest, split: 1 })); } // pictures are stored apart and only when they change
function commit() { broken.delete(S.fx); const j = JSON.stringify(S); if (hist[hi] === j) return; hist = hist.slice(Math.max(0, hi - 79), hi + 1); hist.push(j); hi = hist.length - 1; dirty = true; bar(); autosave(); }
function step(d) { if (!hist[hi + d]) return; hi += d; S = JSON.parse(hist[hi]); if (!S.els.some(e => e.id === sel)) sel = null; needFont(S.font, S.weight, S.text); layout(); panel(); bar(); autosave(); }
function bar() { $('#undo').disabled = hi <= 0; $('#redo').disabled = hi >= hist.length - 1; if (document.activeElement !== $('#name')) $('#name').value = S.name; }

/* ---------- gallery ---------- */
const cards = []; let cat = 'All', tryT = '', view = 'rows'; const REMEMBER = 'els-arlequins';
const kept = (() => { try { return JSON.parse(localStorage.getItem(REMEMBER)) || {}; } catch { return {}; } })(), keep = o => { Object.assign(kept, o); try { localStorage.setItem(REMEMBER, JSON.stringify(kept)); } catch { } };
// shape someone's words to what an effect needs: repeated rows, one long run, or one word per line
const RUN = /^(helix|vinyl|sphere|orbitext|spiral|twist|accordion|globes|drums|ribbons|plates|cubes|network|blobs|tumble|pendulum|bento|lines|torus|mobius|bulge|corridor|boxes|cells|glitch)$/, FEW = { cells: 18, tumble: 3, boxes: 2, helix: 2, sphere: 1, orbitext: 6, spiral: 1, vinyl: 1 }, ROWS = { slit: 5, swirl: 5, lens: 10 };
const fit = (id, t) => { if (byId[id].sys) { const w = t.trim().split(/\s+/); return t.includes('\n') ? t : w.length > 4 ? Array.from({ length: Math.ceil(w.length / 2) }, (_, i) => w.slice(i * 2, i * 2 + 2).join(' ')).join('\n') : w.join('\n'); } if (ROWS[id]) return Array(ROWS[id]).fill(t.replace(/\s+/g, ' ').trim()).join('\n'); if (RUN.test(id)) { t = t.replace(/\s+/g, ' ').trim(); const w = t.split(' ').length, n = id === 'cells' ? Math.ceil(18 / w) : t.length < 14 ? FEW[id] || 1 : 1; return Array(n).fill(t).join(' '); } return t.includes('\n') || t.split(/\s+/).length > 6 ? t : t.trim().replace(/\s+/g, '\n'); };
// every card shows a still picture straight away; cards on screen then come alive one after another
const POST_N = {}, momentOf = id => POSTER_AT[id] ?? .3; POSTERS.forEach((id, i) => POST_N[id] = i);
function poster(el, id) { const i = POST_N[id]; if (i === undefined || el.dataset.p === id) return; el.dataset.p = id; const n = i % 12, x = ((n % 4) * 324 + 2) / 976, y = (Math.floor(n / 4) * 404 + 2) / 812; el.style.background = `url(posters/${Math.floor(i / 12)}.webp${ver}) ${x * 100}% ${y * 100}%/405% 303%`; }
// sections rise once, the first time they are reached
const seen1 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('pre'); seen1.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
const onView = new Set(), near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); const own = e.target.card; (own ? [own] : cards.filter(c => c.sec === e.target)).forEach(c => poster(c.pic, c.f.id)); }), { rootMargin: '900px' });
const rest = c => { onView.delete(c); free(c); };
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? onView.add(e.target.card) : rest(e.target.card)), { rootMargin: '60px' });
const ref = n => 'R. ' + String(n).padStart(2, '0');
function card(f, i, num) { const pic = h('i'), el = h('button', { className: 'card', 'aria-label': 'Open ' + f.name, 'data-id': f.id, onclick: () => morph(pic, () => openFx(f.id, tryT)) }, pic, h('span', {}, h('b', {}, num), f.name)), c = { f, k: 'c' + i, pic, cv: null, el, S: fresh(f.id), live: false, stale: 1, v: 0, sent: -1 }; el.card = c; return c; }
// one board per section: pictures scattered over six columns with their reference in the next one, the way the brandbook lays out its moodboard. A minus puts the reference on the left.
const BOARD = [[1, 5], [1, 3, 5], [2, 4], [3, -5], [1, 3, 5], [2, -5]], SHOWN = 7;
CATS.filter(name => FX.some(f => f.cat === name)).forEach((name, n) => {
  const list = FX.filter(f => f.cat === name), more = list.length > SHOWN && h('button', { className: 'txt more', 'aria-expanded': 'false' }), strip = h('div', { className: 'strip', role: 'group', 'aria-label': name }), say = o => { more.textContent = o ? 'Close' : `Show all ${list.length}`; more.setAttribute('aria-expanded', String(o)); more.setAttribute('aria-label', (o ? 'Show fewer of ' : `Show all ${list.length} of `) + name); };
  const sec = h('section', { className: 'sec', 'data-c': name }, h('div', { className: 'meta' }, h('h2', {}, h('b', {}, String(n + 1)), h('span', {}, name, h('em', {}, list.length + ' pieces'))), h('p', {}, ABOUT[name] || ''), more), strip); let at = 0, row = 0;
  const own = list.map((f, i) => { const line = BOARD[(n * 2 + row) % BOARD.length], p = line[at], c = card(f, cards.length + i, ref(cards.length + i + 1)); c.sec = sec; c.el.style.cssText = `--c:${Math.abs(p)};--r:${row + 1}`; if (p < 0) c.el.classList.add('flip'); if (++at === line.length) { at = 0; row++; } return c; }); cards.push(...own); strip.append(...own.map(c => c.el));
  if (more) { say(false); more.onclick = () => soft(() => say(sec.classList.toggle('open'))); } $('#work').append(sec); near.observe(sec); if (!still) { sec.classList.add('pre'); seen1.observe(sec); }
});
cards.forEach(c => { near.observe(c.el); io.observe(c.el); });
// changes of view cross-fade, and a picture grows from its place in the gallery into the editor
const soft = fn => { if (!document.startViewTransition || still || document.hidden) return fn(); const t = document.startViewTransition(fn); t.ready.catch(() => { }); t.finished.catch(() => { }); };
function morph(from, fn, to = () => wrap) { if (!document.startViewTransition || still || document.hidden || !from) return fn(); from.style.viewTransitionName = 'piece'; let b; const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; fn(); b = to(); if (b) b.style.viewTransitionName = 'piece'; }), end = () => { if (b) b.style.viewTransitionName = ''; from.style.viewTransitionName = ''; }; t.ready.catch(() => { }); t.finished.then(end, end); }
// the list: names only, with one large picture that follows the pointer or the keyboard
let look = null; function peek(f) { if (!look || look.f === f) return; look.f = f; look.S = fresh(f.id, tryT ? { text: fit(f.id, tryT) } : {}); look.v++; look.stale = 1; look.bad = 0; look.live = false; { const l = look.el.querySelector('span'); l.firstChild.textContent = ref(FX.indexOf(f) + 1); l.lastChild.textContent = f.name; } look.pic.dataset.p = ''; poster(look.pic, f.id); free(look); picked = 0; }
function listing() { if (!look) { look = card(FX[0], 'look', ref(1)); look.k = 'look'; look.el.tabIndex = -1; look.el.setAttribute('aria-hidden', 'true'); ASK.set('look', look); $('#look').append(look.el); poster(look.pic, FX[0].id); $('#rows').append(...FX.map((f, i) => { const b = h('button', { 'data-c': f.cat, onclick: () => morph(look.pic, () => openFx(f.id, tryT)) }, h('span', {}, ref(i + 1)), h('strong', {}, f.name), h('span', {}, f.cat), h('span', {}, f.vf ? 'Variable' : f.d.font || 'Helvetica'), h('em', {}, (f.d.dur || 6) + ' s')); b.onpointerenter = b.onfocus = () => peek(f); return b; })); } onView.add(look); picked = 0; }
function arrange() { // rows, grid or list; all or one section
  const list = view === 'list'; $('#work').hidden = list; $('#index').hidden = !list; $('#work').className = view === 'grid' || cat !== 'All' ? 'grid' : 'rows'; document.querySelectorAll('#work .sec').forEach(s => s.hidden = cat !== 'All' && s.dataset.c !== cat); $('#work').classList.toggle('own', !!tryT); if (list) { listing(); document.querySelectorAll('#rows button').forEach(b => b.hidden = cat !== 'All' && b.dataset.c !== cat); const f = FX.find(f => cat === 'All' || f.cat === cat); if (cat !== 'All') peek(f); } else if (look) rest(look);
  $('#chips').replaceChildren(...['All', ...CATS].map(c => h('button', { 'aria-pressed': String(c === cat), onclick: () => { if (c === cat) return; const y = $('#work').offsetTop - 54; cat = c; soft(() => { arrange(); if ($('#gal').scrollTop > y) $('#gal').scrollTop = y; }); } }, c)));
  $('#views').replaceChildren(...[['rows', 'Board'], ['grid', 'Grid'], ['list', 'List']].map(([k, t]) => h('button', { className: 'txt', 'aria-pressed': String(k === view), style: k === view ? 'text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px' : 'color:var(--dim)', onclick: () => { if (k === view) return; view = k; keep({ view }); const y = $('#work').offsetTop - 54, y2 = $('.bar').offsetTop; soft(() => { if (view === 'rows') cat = 'All'; arrange(); if ($('#gal').scrollTop > y2) $('#gal').scrollTop = Math.min($('#gal').scrollTop, y2); }); } }, t)));
}
$('#toWork').textContent = `Work (${FX.length})`; $('#lede').setAttribute('aria-label', `Els Arlequins keep a studio for letters that refuse to stand still. ${FX.length} pieces to fill with your own words, bend, pour into metal and take away as film.`); $('#lede').append(h('i', { className: 'print', 'aria-hidden': 'true' }), 'ls Arlequins keep a studio for letters that refuse to stand still. ', h('span', {}, `${FX.length} pieces to fill with your own words, bend, pour into metal and take away as film.`));
new IntersectionObserver(([e]) => $('.bar').classList.toggle('stuck', !e.isIntersecting)).observe($('.head')); // the logo joins the bar once the masthead has gone
if (['grid', 'list'].includes(kept.view)) view = kept.view;
$('#home').onclick = e => { e.preventDefault(); $('#gal').scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); }; const glideTo = q => $('#gal').scrollTo({ top: $(q).offsetTop - 54, behavior: still ? 'auto' : 'smooth' });
$('#toWork').onclick = () => glideTo(view === 'list' ? '#index' : '#work'); $('#toInfo').onclick = () => glideTo('#info');
const shade1 = d => { document.documentElement.dataset.look = d ? 'dark' : ''; document.querySelector('meta[name=theme-color]').content = d ? '#2b2d2b' : '#c9c9c8'; }; shade1(kept.dark); $('#look2').onclick = () => { keep({ dark: !kept.dark }); soft(() => shade1(kept.dark)); };
let tryTimer; $('#try').oninput = e => { clearTimeout(tryTimer); tryTimer = setTimeout(() => { tryT = e.target.value.trim(); $('#work').classList.toggle('own', !!tryT); if (look) { const f = look.f; look.f = null; peek(f); } cards.forEach(c => { c.S.text = tryT ? fit(c.f.id, tryT) : c.f.d.text; c.stale = 1; c.v++; if (!onView.has(c) || !tryT) free(c); }); }, 160); };
async function mine() {
  const db = await DB, all = []; if (db) await new Promise(done => { try { const q = db.transaction('d').objectStore('d').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return done(); const d = c.value; if (!/^draft/.test(d.id)) all.push({ id: d.id, ts: d.ts, thumb: d.thumb, S: { name: d.S.name } }); c.continue(); }; q.onerror = done; } catch { done(); } }); // one at a time, so large designs never hold up the page
  all.sort((a, b) => b.ts - a.ts); $('#mine').hidden = !all.length;
  $('#mine .grid').replaceChildren(...all.map(d => { const c = h('button', { className: 'card', 'aria-label': 'Open ' + d.S.name, onclick: async () => { try { start(await unpack(await idb('readonly', s => s.get(d.id))), d.id); } catch { toast('This design could not be opened.'); } } }, h('img', { src: d.thumb, alt: '' }), h('span', {}, d.S.name || 'Untitled')); 
    const del = h('button', { className: 'ico del', 'aria-label': 'Delete ' + d.S.name, onclick: async () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.style.width = 'auto'; del.style.padding = '0 12px'; del.textContent = 'Delete?'; return; } await idb('readwrite', s => s.delete(d.id)); mine(); } }, ico(I.x)); return h('div', { className: 'it' }, c, del); }));
}
function openFx(id, text, over) { start(fresh(id, { ...(text ? { text: fit(id, text), raw: text, ut: 1 } : {}), ...over }), null); }
function surprise() { const f = FX[Math.floor(Math.random() * FX.length)], p = f.pre[Math.floor(Math.random() * f.pre.length)][1]; const [bg, fg, ac] = PALS[Math.floor(Math.random() * PALS.length)]; openFx(f.id, tryT, { params: { ...p }, bg, fg, ac, uc: 1, seed: Math.floor(Math.random() * 999) }); }
$('#lucky').onclick = surprise;
$('#openFile').onclick = () => $('#pfile').click();
$('#pfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { start(await unpack(JSON.parse(await f.text())), null); } catch { toast('That file is not a project from this studio.'); } };

let scrollAt = 0;
function start(state, id) { S = state; docId = id; sel = null; hist = []; hi = -1; tab = 'Effect'; U = 0; hold(); if (!$('#gal').hidden) { onTop.clear(); onView.forEach(c => onTop.add(c)); scrollAt = $('#gal').scrollTop; } $('#gal').hidden = true; $('#ed').hidden = false; needFont(S.font, S.weight, S.text); extraFonts(S.fx).forEach(f => needFont(...f)); S.els.forEach(e => e.type === 'text' && needFont(e.font, e.weight)); layout(); panel(); commit(); if (location.hash.slice(1) !== S.fx) location.hash = S.fx; }
function toGallery() { draft(); clearTimeout(saveT); S = null; stageJob = 0; $('#ed').hidden = true; $('#gal').hidden = false; $('#gal').scrollTop = scrollAt; mine(); if (location.hash) location.hash = ''; }
$('#back').onclick = () => { const c = cards.find(c => c.f.id === S?.fx), near1 = c && onTop.has(c); if (S && !still && near1) { wrap.style.viewTransitionName = 'piece'; morphBack(c); } else soft(toGallery); };
const onTop = new Set(); // cards that were on screen when the editor opened
function morphBack(c) { if (!document.startViewTransition || document.hidden) { wrap.style.viewTransitionName = ''; return toGallery(); } const t = document.startViewTransition(() => { wrap.style.viewTransitionName = ''; toGallery(); c.pic.style.viewTransitionName = 'piece'; }), end = () => { c.pic.style.viewTransitionName = ''; wrap.style.viewTransitionName = ''; }; t.ready.catch(() => { }); t.finished.then(end, end); }
async function route() { const id = location.hash.slice(1); if (!byId[id]) { if (S) toGallery(); return; } if (S?.fx === id) return; if (!S) { const d = await idb('readonly', s => s.get('draft')); if (d?.split) d.A = (await idb('readonly', s => s.get('draft-files')))?.A; if (d?.S?.fx === id) try { return start(await unpack(d), d.docId); } catch { } } openFx(id); }
addEventListener('hashchange', route);

/* ---------- controls ---------- */
const pct = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
let uid = 0;
function slide(label, get, set, min, max, st, after) {
  const id = 'c' + uid++, r = h('input', { type: 'range', min, max, step: st, value: get(), id }), n = h('input', { type: 'number', className: 'num', min, max, step: st, value: +(+get()).toFixed(3), 'aria-label': label });
  const put = v => { v = clamp(+v || 0, min, max); set(v); typed = performance.now(); broken.delete(S.fx); r.value = v; pct(r); dirty = true; return v; };
  r.oninput = () => { n.value = put(r.value); after?.(); }; r.onchange = commit; n.onchange = () => { n.value = put(n.value); after?.(); commit(); }; pct(r);
  return h('div', { className: 'row' }, h('label', { htmlFor: id }, label), r, n);
}
function seg(label, opts, get, set, re = true) { const b = h('div', { className: 'seg', role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { 'aria-pressed': String(get() === v), onclick: e => { set(v); commit(); if (re) panel(); else [...b.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } }, t))); return label ? h('div', { className: 'row two' }, h('span', { className: 'l' }, label), b) : b; }
const flip = (label, get, set) => seg(label, [[true, 'On'], [false, 'Off']], get, set);
function colour(label, get, set) { const c = h('input', { type: 'color', value: get(), 'aria-label': label }), t = h('input', { className: 'hex', value: get(), maxLength: 7, spellcheck: false, 'aria-label': label + ' hex' }); c.oninput = () => { set(c.value); t.value = c.value; dirty = true; }; c.onchange = commit; t.onchange = () => { let v = t.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(x => x + x).join(''); if (/^#[0-9a-f]{6}$/i.test(v)) { set(v.toLowerCase()); c.value = v; commit(); } t.value = get(); }; return h('div', { className: 'row two' }, h('span', { className: 'l' }, label), h('div', { className: 'col' }, c, t)); }
const H3 = (t, b) => h('h3', {}, t, b); const btn = (t, f, cls = '') => h('button', { onclick: f, className: cls }, t);
function fontPick(o, done) {
  const cur = FONTS.find(f => f[0] === o.font) || FONTS[0], open = h('button', { style: `width:100%;text-align:left;font:400 20px "${o.font}"`, 'aria-expanded': 'false' }, o.font), list = h('div', { className: 'fonts', hidden: true });
  open.onclick = () => { list.hidden = !list.hidden; open.setAttribute('aria-expanded', String(!list.hidden)); if (!list.hidden && !list.children.length) { list.append(...FONTS.map(f => { needFont(f[0], Math.min(f[2], Math.max(f[1], 700))); return h('button', { style: `font-family:"${f[0]}";font-weight:${Math.min(f[2], 700)}`, 'aria-pressed': String(f[0] === o.font), onclick: () => { o.font = f[0]; if (o === S) S.uf = 1; o.weight = clamp(o.weight, f[1], f[2]); needFont(o.font, o.weight, o.text); commit(); done(); } }, f[0]); })); } };
  const w = cur[2] > cur[1] && (!STATIC[cur[0]]) ? slide('Weight', () => o.weight, v => { o.weight = v; needFont(o.font, v, o.text); }, cur[1], cur[2], 100) : STATIC[cur[0]]?.includes(';') ? seg('Weight', STATIC[cur[0]].split(';').map(x => [+x, x]), () => o.weight, v => { o.weight = v; needFont(o.font, v, o.text); }) : null;
  return [open, list, w];
}
const pickFile = (accept, then) => { const f = $('#file'); f.accept = accept; f.onchange = () => { const l = [...f.files]; f.value = ''; then(l); }; f.click(); };
const IMG = 'image/png,image/svg+xml,image/jpeg,image/webp,image/gif,.svg,.png';

/* ---------- panel ---------- */
let strip = null, pickCat = 'All';
function panel() {
  const top = $('#body').scrollTop, same = $('#body').dataset.t === tab;
  $('#tabs').replaceChildren(...['Effect', 'Text', 'Colour', 'Elements', 'Finish', 'Frame'].map(t => h('button', { role: 'tab', 'aria-selected': String(t === tab), onclick: () => { tab = t; panel(); } }, t)));
  $('#body').replaceChildren(...TABS[tab]().flat().filter(Boolean)); $('#body').dataset.t = tab; $('#body').scrollTop = same ? top : 0; select();
}
const TABS = {
  Effect() {
    const f = byId[S.fx], cats = h('div', { className: 'chips2' }, ['All', ...CATS].map(k => h('button', { 'aria-pressed': String(k === pickCat), onclick: () => { pickCat = k; panel(); } }, k)));
    return [H3('Presets', btn('Shuffle', shuffle)), h('div', { className: 'seg' }, f.pre.map(([n, p]) => btn(n, () => { S.params = { ...p }; commit(); panel(); }))),
      H3(f.name, btn('Reset', () => { S.params = {}; S.speed = 1; S.seed = 1; commit(); panel(); })),
      f.params.map(d => Array.isArray(d[2]) ? seg(d[1], d[2].map((t, i) => [i, t]), () => val(S, d), v => S.params[d[0]] = v) : d[2] === 0 && d[3] === 1 && d[4] === 1 ? seg(d[1], [[1, 'On'], [0, 'Off']], () => val(S, d), v => S.params[d[0]] = v) : slide(d[1], () => val(S, d), v => S.params[d[0]] = v, d[2], d[3], d[4])),
      slide('Speed', () => S.speed, v => S.speed = Math.round(v), -6, 6, 1), h('p', { className: 'note' }, 'Turns per loop. Negative runs backwards, 0 is still.'),
      slide('Variation', () => S.seed, v => S.seed = Math.round(v), 1, 200, 1), H3('Switch effect'), cats, effectList()];
  },
  Text() {
    const t = h('textarea', { className: 'ta', id: 'words', value: S.text, maxLength: 600, 'aria-label': 'Your text', spellcheck: false }); t.oninput = () => { S.text = S.raw = t.value; S.ut = 1; typed = performance.now(); broken.delete(S.fx); dirty = true; }; t.onchange = () => { needFont(S.font, S.weight, S.text); commit(); };
    const f = byId[S.fx], frag = (f.frag && !f.tex) || /^(flag|fold|louver|horizon|roll|typecraft|relief|dust)$/.test(S.fx);
    const f2 = byId[S.fx], area = (k, label, hh) => { const a = h('textarea', { className: 'ta', id: 'copy-' + k, value: S[k], maxLength: k === 'body' ? 2400 : 700, style: `height:${hh}px;font-size:15px`, spellcheck: false }); a.oninput = () => { S[k] = a.value; S.uk = 1; typed = performance.now(); dirty = true; }; a.onchange = commit; return h('div', {}, h('label', { htmlFor: 'copy-' + k, className: 'lab' }, label), a); };
    return [H3(f2.sys ? 'Headline' : 'Text', btn('Upload font', () => pickFile('.ttf,.otf,.woff,.woff2', addFiles))), t, f2.sys && [area('sub', 'Subheading', 58), area('body', 'Body text', 128), area('meta', 'Details, one per line', 128)], h('div', { style: 'height:8px' }), fontPick(S, panel), f2.sys && h('div', { className: 'row two' }, h('span', { className: 'l' }, 'Small text'), h('select', { className: 'sl', 'aria-label': 'Typeface for small text', onchange: e => { S.font2 = e.target.value; S.uf = 1; commit(); } }, [['', 'Same as headline'], ...FONTS.map(f => [f[0], f[0]])].map(([v, t]) => h('option', { value: v, selected: v === S.font2 }, t)))), byId[S.fx].vf && h('p', { className: 'note' }, 'This effect uses its own variable typeface. Choose it under Effect.'), slide('Size', () => S.size, v => S.size = v, .1, 3, .01), slide('Tracking', () => S.track, v => S.track = v, -.2, 1, .005), !f2.sys && slide('Line height', () => S.lead, v => S.lead = v, .5, 2.5, .01),
      seg('Case', [['none', 'As typed'], ['upper', 'AA'], ['lower', 'aa']], () => S.caps, v => S.caps = v),
      frag && seg('Fit', [['fit', 'Natural'], ['fill', 'Fill frame']], () => S.fit, v => S.fit = v), frag && S.fit === 'fit' && seg('Align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], () => S.align, v => S.align = v), !f2.sys && slide('Margin', () => S.margin, v => S.margin = v, -.2, .4, .005),
      H3('Position', btn('Centre', () => { S.tx = S.ty = 0; commit(); panel(); })), slide('Across', () => S.tx, v => S.tx = v, -1, 1, .005), slide('Down', () => S.ty, v => S.ty = v, -1, 1, .005)];
  },
  Colour() {
    const c = k => [() => S[k], v => { S[k] = v; S.uc = 1; }];
    return [H3('Colours', btn('Shuffle', () => { let p; do p = PALS[Math.floor(Math.random() * PALS.length)]; while (p[0] === S.bg && p[1] === S.fg); [S.bg, S.fg, S.ac] = p; if (Math.random() < .3) [S.bg, S.fg] = [S.fg, S.bg]; S.uc = 1; commit(); panel(); })),
      colour('Background', ...c('bg')), colour('Main', ...c('fg')), colour('Accent', ...c('ac')), h('div', { style: 'height:8px' }), h('div', { className: 'pals' }, PALS.map(p => h('button', { 'aria-label': 'Palette ' + p.join(' '), onclick: () => { [S.bg, S.fg, S.ac] = p; S.uc = 1; commit(); panel(); } }, p.map(x => h('b', { style: 'background:' + x }))))),
      h('div', { style: 'height:8px' }), seg('Colour by', [['solid', 'Single'], ['alt', 'Alternate'], ['grad', 'Gradient'], ['rand', 'Random']], () => S.mix, v => S.mix = v),
      H3('Background', S.bgi && btn('Remove image', () => { S.bgi = null; commit(); panel(); })), flip('Transparent', () => S.clear, v => S.clear = v),
      !S.clear && [seg('Fill', [['solid', 'Flat'], ['linear', 'Linear'], ['radial', 'Radial']], () => S.bgt, v => S.bgt = v), S.bgt !== 'solid' && colour('Second', ...c('bg2')), S.bgi ? slide('Image opacity', () => S.bgo, v => S.bgo = v, 0, 1, .01) : h('button', { style: 'width:100%;margin-top:6px', onclick: () => pickFile(IMG, async l => { if (l[0]) try { S.bgi = await addImg(l[0].name, await asUrl(l[0])); commit(); panel(); } catch { toast('That image could not be read.'); } }) }, 'Add background image')],
      H3('Type blending'), h('select', { className: 'sl', 'aria-label': 'Blend mode', onchange: e => { S.blend = e.target.value; commit(); } }, BLEND.map(([v, t]) => h('option', { value: v, selected: v === S.blend }, t)))].flat();
  },
  Elements() {
    const e = S.els.find(x => x.id === sel), frag = !!byId[S.fx].frag && !byId[S.fx].tex, up = k => v => { e[k] = v; };
    const out = [H3('Add'), h('div', { className: 'adds' }, h('button', { className: 'main', onclick: () => pickFile(IMG, addFiles) }, 'Upload PNG or SVG'), btn('Text line', () => { add({ type: 'text', text: 'Caption', font: 'Helvetica', weight: 700, s: .35, y: .92 }); })), h('p', { className: 'note' }, 'You can also drop or paste files onto the canvas.'), H3('3D objects'), h('div', { className: 'seg' }, SOLID_N.map(n => btn(n, () => add({ type: 'solid', src: n, s: .55, spd: 1, dep: .5, y: .5 })))), h('p', { className: 'note' }, 'Glass bends the letters behind it. Pictures, shapes and text can be glass or metal too.'), H3('Shapes'),
      h('div', { className: 'shapes' }, Object.keys(SHAPES).map(n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 100 100'); p.setAttribute('d', SHAPES[n]); s.append(p); return h('button', { title: n, 'aria-label': 'Add ' + n, onclick: () => add({ type: 'shape', src: n, s: .25 }) }, s); }))];
    if (S.els.length) out.push(H3('Layers'), ...[...S.els].reverse().map(x => h('div', { className: 'lay' + (x.id === sel ? ' on' : '') }, h('button', { onclick: () => { sel = x.id; panel(); } }, label(x)), h('button', { className: 'ico', 'aria-label': 'Move up', onclick: () => { const i = S.els.indexOf(x); if (i < S.els.length - 1) { S.els.splice(i, 1); S.els.splice(i + 1, 0, x); commit(); panel(); } } }, ico(I.up)), h('button', { className: 'ico', 'aria-label': x.hide ? 'Show' : 'Hide', onclick: () => { x.hide = !x.hide; commit(); panel(); } }, ico(x.hide ? I.off : I.eye)), h('button', { className: 'ico', 'aria-label': 'Delete', onclick: () => remove(x.id) }, ico(I.x)))));
    if (e) {
      out.push(H3(label(e), btn('Duplicate', dup)));
      if (e.type === 'text') { const t = h('textarea', { className: 'ta', style: 'height:64px', value: e.text, 'aria-label': 'Element text' }); t.oninput = () => { e.text = t.value; dirty = true; select(); }; t.onchange = commit; out.push(t, h('div', { style: 'height:6px' }), ...fontPick(e, panel).filter(Boolean), slide('Tracking', () => e.track || 0, up('track'), -.1, .6, .005, select)); }
      out.push(seg('Place', [['front', 'In front'], ['back', 'Behind'], ...(frag ? [['fx', 'In the effect']] : [])], () => e.place, up('place')), slide('Size', () => e.s, up('s'), .02, 3, .005, select), slide('Rotate', () => e.r, up('r'), -180, 180, 1, select), slide('Opacity', () => e.o, up('o'), 0, 1, .01));
      if (e.type === 'solid') out.push(h('div', { className: 'seg' }, SOLID_N.map(n => h('button', { 'aria-pressed': String(e.src === n), onclick: () => { e.src = n; commit(); panel(); } }, n))), h('div', { style: 'height:6px' }), seg('Material', [[0, 'Glass'], [1, 'Chrome'], [2, 'Matte']], () => Math.min(2, e.mat), up('mat')), !e.mat && slide('Refraction', () => e.dep, up('dep'), 0, 1, .01), !e.mat && slide('Colour fringe', () => e.fringe, up('fringe'), 0, 1, .01), slide('Turns', () => e.spd, v => e.spd = Math.round(v), 1, 12, 1));
      else if (e.place !== 'fx') out.push(H3('Material'), h('div', { className: 'seg' }, MATS.map((n, i) => h('button', { 'aria-pressed': String((e.mat || 0) === i), onclick: () => { e.mat = i; commit(); panel(); } }, n))), h('div', { style: 'height:6px' }), e.mat > 0 && slide(['', 'Thickness', 'Frost', 'Bevel', 'Waves', 'Dot size'][e.mat], () => e.dep, up('dep'), 0, 1, .01), (e.mat === 1 || e.mat === 4) && slide('Colour fringe', () => e.fringe, up('fringe'), 0, 1, .01), H3('Look'));
      if (e.type === 'img') out.push(flip('Recolour', () => !!e.tint, up('tint'))); if (e.type !== 'solid' ? e.type !== 'img' || e.tint : e.mat === 2) out.push(colour('Colour', () => e.col, up('col')));
      out.push(flip('Flip', () => !!e.flip, up('flip')), h('div', { className: 'row two' }, h('span', { className: 'l' }, 'Blend'), h('select', { className: 'sl', 'aria-label': 'Element blend mode', onchange: q => { e.blend = q.target.value; commit(); } }, BLEND.map(([v, t]) => h('option', { value: v, selected: v === e.blend }, t)))),
        h('div', { className: 'row two' }, h('span', { className: 'l' }, 'Motion'), h('select', { className: 'sl', 'aria-label': 'Element motion', onchange: q => { e.anim = q.target.value; commit(); panel(); } }, [['none', 'Still'], ['float', 'Float'], ['spin', 'Spin'], ['swing', 'Swing'], ['pulse', 'Pulse'], ['orbit', 'Orbit'], ['turn', 'Card turn'], ['blink', 'Blink']].map(([v, t]) => h('option', { value: v, selected: v === e.anim }, t)))), e.anim !== 'none' && slide('Repeats', () => e.spd, v => e.spd = Math.round(v), 1, 12, 1));
    }
    return out;
  },
  Finish() { return [H3('Finish', btn('Clear', () => { S.post = {}; commit(); panel(); })), ...[['grain', 'Grain'], ['glow', 'Glow'], ['split', 'Colour fringe'], ['lens', 'Lens bulge'], ['half', 'Print dots'], ['scan', 'Scanlines'], ['vig', 'Vignette']].map(([k, t]) => slide(t, () => S.post[k] || 0, v => S.post[k] = v, 0, 1, .01)), slide('Motion blur', () => S.mb, v => S.mb = v, 0, 1, .01), h('p', { className: 'note' }, 'Motion blur shows when you pause and in every export.'), H3('Looks'), h('div', { className: 'seg' }, [['Film', { grain: .45, vig: .35, glow: .15 }], ['Screen', { scan: .6, split: .5, lens: .5, glow: .4 }], ['Newsprint', { half: .5, grain: .3 }], ['Dream', { glow: .7, grain: .15 }], ['Misprint', { split: 1, grain: .25 }]].map(([n, p]) => btn(n, () => { S.post = { ...p }; commit(); panel(); })))]; },
  Frame() {
    const n = k => h('input', { type: 'number', className: 'num', min: 64, max: 8000, value: S[k], 'aria-label': k === 'w' ? 'Width' : 'Height', onchange: e => { S[k] = Math.round(clamp(+e.target.value || 1080, 64, 8000)); S.frame = 'custom'; layout(); commit(); panel(); } });
    return [H3('Frame'), h('div', { className: 'seg' }, FRAMES.map(([t, w, hh]) => h('button', { 'aria-pressed': String(S.frame === t), onclick: () => { S.frame = t; S.w = w; S.h = hh; layout(); commit(); panel(); } }, t))), h('div', { className: 'row two' }, h('span', { className: 'l' }, 'Pixels'), h('div', { className: 'col' }, n('w'), '×', n('h'))), h('p', { className: 'note' }, 'Exports scale up from this shape to Full HD, 2K or 4K.'), H3('Loop'), slide('Seconds', () => S.dur, v => S.dur = v, 1, 20, .5), seg('Frames per second', [[24, '24'], [30, '30'], [60, '60']], () => S.fps, v => S.fps = v)];
  }
};
// the list of effects is built once and kept; only the chosen one changes
function effectList() {
  const words = S.ut ? (S.raw || S.text).slice(0, 40) : '', key = pickCat + '|' + words;
  if (strip?.key !== key) {
    strip?.eye.disconnect(); const list = FX.filter(g => pickCat === 'All' || g.cat === pickCat), items = new Map(), wait = new Set();
    const eye = new IntersectionObserver(es => es.forEach(e => { const m = items.get(e.target.dataset.id); if (e.isIntersecting) { if (words) { if (!m.cv) wait.add(m); } else { poster(m.pic, m.id); eye.unobserve(e.target); } } else wait.delete(m); }), { rootMargin: '150px' });
    const el = h('div', { className: 'fx' }, list.map(g => { const pic = h('i'), b = h('button', { title: g.name, 'data-c': g.cat, 'data-id': g.id, 'aria-pressed': 'false', onclick: () => swap(g.id) }, pic, h('small', {}, g.name)), m = { id: g.id, k: 'm' + g.id, b, pic, cv: null, v: words }; if (words) m.S = fresh(g.id, { text: fit(g.id, words) }); items.set(g.id, m); eye.observe(b); return b; }));
    strip = { key, el, items, eye, wait };
  }
  if (strip.on) strip.on.setAttribute('aria-pressed', 'false'); strip.on = strip.items.get(S.fx)?.b; strip.on?.setAttribute('aria-pressed', 'true'); return strip.el;
}
const BLEND = [['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['lighten', 'Lighten'], ['darken', 'Darken'], ['color-dodge', 'Dodge'], ['hard-light', 'Hard light']];
const label = e => e.type === 'solid' ? e.src + ', 3D' : e.type === 'text' ? (e.text || 'Text').split('\n')[0] : e.type === 'shape' ? e.src : assets.get(e.src)?.name || 'Image';
function swap(id) { const f = byId[id], n = fresh(id); const keep = { ...S, fx: id, params: {} }; if (!S.ut) keep.text = f.d.text; else keep.text = fit(id, S.raw || S.text); if (!S.ut || S.fx !== id) { keep.fit = n.fit; keep.margin = n.margin; keep.lead = n.lead; keep.track = n.track; keep.size = n.size; keep.dur = n.dur; } if (!S.uf) keep.font2 = n.font2; if (!S.uf && !S.ut) { keep.font = n.font; keep.weight = n.weight; keep.caps = n.caps; } if (!S.uc) { keep.bg = n.bg; keep.fg = n.fg; keep.ac = n.ac; keep.mix = n.mix; } if (f.sys && (!S.uk || !byId[S.fx].sys && !S.sub)) { keep.sub = f.d.sub; keep.body = f.d.body; keep.meta = f.d.meta; } if (S.name === byId[S.fx].name) keep.name = f.name; S = keep; needFont(S.font, S.weight, S.text); commit(); panel(); history.replaceState(null, '', '#' + id); }
function shuffle() { const f = byId[S.fx]; f.params.forEach(d => { if (Array.isArray(d[2])) S.params[d[0]] = Math.floor(Math.random() * d[2].length); else { const v = val(S, d), z = d[3] - d[2]; S.params[d[0]] = +(d[4] === 1 && z === 1 ? Math.round(Math.random()) : clamp(d[5] + (Math.random() - .5) * z * .7, d[2], d[3])).toFixed(3); if (d[4] === 1) S.params[d[0]] = Math.round(S.params[d[0]]); } }); S.seed = 1 + Math.floor(Math.random() * 199); commit(); panel(); }

/* ---------- elements ---------- */
const ANIM = ['none', 'float', 'spin', 'swing', 'pulse', 'orbit', 'turn', 'blink'], num = (v, d, a, b) => Number.isFinite(v) ? clamp(v, a, b) : d;
const mkEl = o => ({ id: String(o.id || Math.random().toString(36).slice(2)), type: ['img', 'shape', 'text', 'solid'].includes(o.type) ? o.type : 'shape', mat: Math.round(num(o.mat, 0, 0, MATS.length - 1)), dep: num(o.dep, .5, 0, 1), fringe: num(o.fringe, .2, 0, 1), src: String(o.src || ''), text: String(o.text || ''), font: String(o.font || 'Hanken Grotesk'), weight: num(o.weight, 600, 100, 900), track: num(o.track, 0, -.2, 1), x: num(o.x, .5, -2, 3), y: num(o.y, .5, -2, 3), s: num(o.s, .3, .01, 5), r: num(o.r, 0, -360, 360), o: num(o.o, 1, 0, 1), col: /^#[0-9a-f]{6}$/i.test(o.col) ? o.col : S?.fg || '#ff3b1f', tint: !!o.tint, flip: !!o.flip, hide: !!o.hide, place: ['front', 'back', 'fx'].includes(o.place) ? o.place : 'front', blend: BLEND.some(b => b[0] === o.blend) ? o.blend : 'source-over', anim: ANIM.includes(o.anim) ? o.anim : 'none', spd: Math.round(num(o.spd, 1, 1, 12)) });
function add(o) { const e = mkEl(o); if (e.font) needFont(e.font, e.weight); S.els.push(e); sel = e.id; tab = 'Elements'; commit(); panel(); }
function remove(id) { S.els = S.els.filter(e => e.id !== id); if (sel === id) sel = null; commit(); panel(); }
function dup() { const e = S.els.find(x => x.id === sel); if (e) add({ ...e, id: '', x: e.x + .05, y: e.y + .05 }); }
const asUrl = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
// a copy of a picture no larger than `top` pixels; the browser scales it in the background where it can
async function scaled(img, top) { const k = Math.min(1, top / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), hh = Math.max(1, Math.round(img.naturalHeight * k)), c = mk(w, hh), x = c.getContext('2d'); let b = img; try { b = await createImageBitmap(img, { resizeWidth: w, resizeHeight: hh, resizeQuality: 'high' }); } catch { } x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, w, hh); b.close?.(); return c; }
async function addImg(name, url, id = Math.random().toString(36).slice(2)) {
  if (assets.has(id)) return id;
  if (/^data:image\/svg|\.svg$/i.test(url.slice(0, 40)) || (/\.svg$/i.test(name))) { // many SVGs carry no size: give them one from the viewBox, large enough to stay sharp in 4K
    const txt = new TextDecoder().decode(Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0))), d = new DOMParser().parseFromString(txt, 'image/svg+xml'), s = d.documentElement; if (s.nodeName.toLowerCase() !== 'svg') throw new Error('svg');
    const vb = (s.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number); let w = vb[2] || parseFloat(s.getAttribute('width')) || 300, hh = vb[3] || parseFloat(s.getAttribute('height')) || 300; if (!vb[2]) s.setAttribute('viewBox', `0 0 ${w} ${hh}`); const k = 2000 / Math.max(w, hh); s.setAttribute('width', w * k); s.setAttribute('height', hh * k);
    const b = new TextEncoder().encode(new XMLSerializer().serializeToString(s)); let q = ''; for (let i = 0; i < b.length; i += 8192) q += String.fromCharCode(...b.subarray(i, i + 8192)); url = 'data:image/svg+xml;base64,' + btoa(q);
  }
  let img = new Image(); img.src = url; await img.decode(); { const w = img.naturalWidth, hh = img.naturalHeight, m = Math.max(w, hh), top = LITE ? 2048 : 4096; if (m > top && !/^data:image\/svg/.test(url)) { const c = await scaled(img, top); url = await asUrl(await toBlob(c, /^data:image\/jpe?g/.test(url) ? 'image/jpeg' : 'image/webp', .94)); c.width = c.height = 0; img = new Image(); img.src = url; await img.decode(); } } assets.set(id, { kind: 'img', name: String(name).slice(0, 80), url, img }); assetV++; await lend(draw?.w, id, 2048); dirty = true; return id;
}
async function addFont(name, url, id = Math.random().toString(36).slice(2)) { const n = String(name).replace(/\.\w+$/, '').replace(/["\\]/g, '').slice(0, 60); if (FONTS.some(f => f[0] === n)) return n; const data = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)), f = new FontFace(n, data, { weight: '100 900' }); await f.load(); document.fonts.add(f); FONTS.unshift([n, 400, 400, 1]); assets.set(id, { kind: 'font', name: n, url, data }); FV[n] = (FV[n] || 0) + 1; await lend(draw?.w, id); return n; }
async function addFiles(l) { for (const f of l) try { if (f.size > 60e6) { toast(f.name + ' is over 60 MB. Use a smaller file.'); continue; } const url = await asUrl(f); if (/\.(ttf|otf|woff2?)$/i.test(f.name)) { S.font = await addFont(f.name, url); S.uf = 1; S.weight = 400; tab = 'Text'; commit(); panel(); toast(S.font + ' is ready to use.'); } else if (/^image\//.test(f.type) || /\.svg$/i.test(f.name)) add({ type: 'img', src: await addImg(f.name, url), s: .4 }); else toast(f.name + ' is not a picture or a font.'); } catch { toast(f.name + ' could not be read.'); } }
let depth = 0; addEventListener('dragenter', e => { if (S && e.dataTransfer?.types.includes('Files')) { depth++; $('#drop').hidden = false; } }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('#drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); depth = 0; $('#drop').hidden = true; if (S) addFiles([...e.dataTransfer.files]); });
addEventListener('paste', e => { if (S && e.clipboardData.files.length) { e.preventDefault(); addFiles([...e.clipboardData.files]); } });

/* ---------- stage ---------- */
let vw = 1, vh = 1; const wrap = $('#wrap'), selB = $('#sel');
function layout() { if (!S) return; const st = $('#stage'), pad = innerWidth < 760 ? 12 : 36, k = Math.min((st.clientWidth - pad * 2) / S.w, (st.clientHeight - pad * 1.5) / S.h); vw = Math.max(20, S.w * k); vh = Math.max(20, S.h * k); wrap.style.width = vw + 'px'; wrap.style.height = vh + 'px'; dirty = true; select(); }
new ResizeObserver(layout).observe($('#stage'));
function select() { const e = S?.els.find(x => x.id === sel); selB.hidden = !e || tab !== 'Elements'; wrap.classList.toggle('clear', !!S?.clear); if (!e) return; const b = elBox(e, vw, vh); selB.style.cssText = `width:${b.w}px;height:${b.h}px;left:${b.x - b.w / 2}px;top:${b.y - b.h / 2}px;transform:rotate(${e.r}deg)`; selB.querySelector('u').textContent = `X:${Math.round(e.x * S.w)} Y:${Math.round(e.y * S.h)}`; }
const hit = (x, y) => [...S.els].reverse().find(e => { if (e.hide) return false; const b = elBox(e, vw, vh), a = -e.r * TAU / 360, dx = x - b.x, dy = y - b.y; return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < Math.max(b.w / 2, 14) && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < Math.max(b.h / 2, 14); });
wrap.onpointerdown = ev => {
  const R = wrap.getBoundingClientRect(), P = e => [e.clientX - R.left, e.clientY - R.top], [x0, y0] = P(ev), mode = ev.target.className === 's' ? 's' : ev.target.className === 'r' ? 'r' : 'm'; let e = S.els.find(q => q.id === sel);
  if (mode === 'm') { const g = hit(x0, y0); if (g?.id !== sel || (g && tab !== 'Elements')) { sel = g?.id || null; if (g) tab = 'Elements'; if (g || tab === 'Elements') panel(); } e = g; }
  const o = e ? { ...e } : { tx: S.tx, ty: S.ty }; let moved = false; wrap.setPointerCapture(ev.pointerId); ev.preventDefault(); document.activeElement?.blur?.();
  const snap = v => Math.abs(v - .5) < .012 ? .5 : v;
  wrap.onpointermove = m => { const [x, y] = P(m); if (!moved && Math.hypot(x - x0, y - y0) < 4) return; moved = true; dirty = true;
    if (!e) { S.tx = clamp(o.tx + (x - x0) / vw, -1, 1); S.ty = clamp(o.ty + (y - y0) / vh, -1, 1); if (Math.abs(S.tx) < .012) S.tx = 0; if (Math.abs(S.ty) < .012) S.ty = 0; return; }
    const cx = o.x * vw, cy = o.y * vh; if (mode === 'm') { e.x = snap(o.x + (x - x0) / vw); e.y = snap(o.y + (y - y0) / vh); } else if (mode === 's') e.s = clamp(o.s * Math.hypot(x - cx, y - cy) / Math.max(4, Math.hypot(x0 - cx, y0 - cy)), .02, 5); else { let a = Math.atan2(y - cy, x - cx) * 360 / TAU + 90; a = ((a + 540) % 360) - 180; const q = Math.round(a / 45) * 45; e.r = Math.round(Math.abs(a - q) < 4 ? q : a); } select(); };
  wrap.onpointerup = wrap.onpointercancel = () => { wrap.onpointermove = wrap.onpointerup = wrap.onpointercancel = null; if (moved) { commit(); panel(); } };
};
function setPlay(p) { playing = p; $('#play').replaceChildren(ico(p ? I.pause : I.play)); }
$('#play').onclick = () => setPlay(!playing); setPlay(playing);
$('#scrub').oninput = e => { U = +e.target.value % 1; setPlay(false); dirty = true; };
$('#name').onchange = e => { S.name = e.target.value.trim() || 'Untitled'; commit(); };
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);
$('#save').onclick = async () => { const D = S, t = mk(320, 320 * S.h / S.w), pic = await snap(S, .3, t.width, t.height); if (S !== D && !S) return; if (pic) t.getContext('2d').drawImage(pic, 0, 0, t.width, t.height); docId = docId || 'd' + Date.now(); const ok = await idb('readwrite', s => s.put({ id: docId, ts: Date.now(), thumb: t.toDataURL(S.clear ? 'image/png' : 'image/jpeg', .85), ...pack() })); toast(ok ? 'Saved in this browser. Find it at the top of the gallery.' : 'This browser blocked saving. Export the project file instead.'); };
addEventListener('keydown', e => {
  if (!S || $('#dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), el = S.els.find(x => x.id === sel);
  if (c && k === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); } else if (c && k === 'y') { e.preventDefault(); step(1); } else if (c && k === 's') { e.preventDefault(); $('#save').click(); } else if (c && k === 'd' && el) { e.preventDefault(); dup(); } else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!playing); } else if (el && (k === 'delete' || k === 'backspace')) { e.preventDefault(); remove(sel); } else if (el && k.startsWith('arrow') && e.target.type !== 'range') { e.preventDefault(); const d = e.shiftKey ? .05 : .005; e.key === 'ArrowLeft' ? el.x -= d : e.key === 'ArrowRight' ? el.x += d : e.key === 'ArrowUp' ? el.y -= d : el.y += d; select(); commit(); } else if (k === 'escape') { sel = null; panel(); }
});

/* ---------- drawing ---------- */
// Pictures are drawn by a background thread (render-worker.js) straight onto the canvases of the page. The page only asks, one request at a time,
// so typing, dragging and scrolling stay smooth however heavy an effect is. A stalled thread is replaced. Where the thread has no 3D, the page draws
// the 3D pictures and the thread everything else; where there are no threads at all, the page draws.
let mode = 'wait', draw = null, busy = false, last = performance.now(), stageJob = 0, cardJob = 0, again = false, restAt = 0, late = 16, pace = 16, jobN = 0, restJob = null, faults = 0, liveMax = LITE ? 3 : 6;
const broken = new Map(), seen = { frames: 0, q: 1, ms: 0, restarts: 0, cards: 0 }, snaps = new Map(), sent = { w: null, l: null }, stages = {}, pool = { w: [], l: [] };
// if the last visit in this tab ended without a goodbye, this one starts in a lighter mode: still pictures in the gallery and a smaller preview
let gentle = false; try { gentle = !!sessionStorage.getItem('els-run'); sessionStorage.setItem('els-run', '1'); } catch { }
const lane = S => draw.w && (draw.gl || !usesGL(S)) ? 'w' : 'l', post = (l, m, move) => l === 'w' ? draw.w.postMessage(m, move || []) : draw.local(m);
function give(l, id, cls) { const c = h('canvas', { className: cls || '' }); if (l === 'w') { const o = c.transferControlToOffscreen(); draw.w.postMessage({ t: 'canvas', id, c: o }, [o]); } else draw.local({ t: 'canvas', id, c }); return c; } // a canvas the drawing thread can reach
function thread(got) { // starts a drawing thread and resolves when it is ready
  return new Promise((ok, no) => { let w; try { if (!window.OffscreenCanvas || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen || !OffscreenCanvas.prototype.transferToImageBitmap) throw 0; w = new Worker('render-worker.js?v=' + VER + (LITE ? '&lite' : '')); } catch { return no(new Error('no thread')); }
    const T = { w, got }, t = setTimeout(() => { w.terminate(); no(new Error('no thread')); }, 20000); w.onerror = e => { e.preventDefault?.(); console.error(e.message || 'The drawing thread stopped.'); clearTimeout(t); if (T.ready) T.fail?.(); else { w.terminate(); no(new Error('no thread')); } };
    w.onmessage = e => { if (e.data.t === 'ready') { clearTimeout(t); T.ready = e.data; ok(T); } else T.got(e.data); }; });
}
// hands an uploaded picture or font over to a drawing thread
async function lend(w, id, top, full) { const a = assets.get(id); if (!w || !a) return; if (a.kind === 'font') { const data = a.data || Uint8Array.from(atob(a.url.split(',')[1]), c => c.charCodeAt(0)); w.postMessage({ t: 'font', name: a.name, data }); return; } const c = await scaled(a.img, /^data:image\/svg/.test(a.url) ? top : Math.min(top, 4096)), img = await createImageBitmap(c); c.width = c.height = 0; w.postMessage({ t: 'asset', id, a: { kind: 'img', name: a.name, url: full ? a.url : '', img } }, [img]); }
async function boot() {
  let T = null; try { T = await thread(got); } catch { }
  draw = {}; if (T) { draw.w = T.w; draw.gl = T.ready.gl; T.fail = restart; for (const id of assets.keys()) await lend(T.w, id, 2048); } if (!T || !T.ready.gl) { draw.local = makeRenderer(got); if (!bootGL()) { draw.gl = !!T; no3d(); } }
  if (gentle) { post(T ? 'w' : 'l', { t: 'gentle' }); liveMax = 0; } mode = !T ? 'page' : draw.local && !draw.gl ? 'both' : 'thread'; stageJob = cardJob = 0; sent.w = sent.l = null; dirty = true; cards.forEach(c => { c.sent = -1; }); metal.sent = -1;
}
const no3d = () => toast('This browser has 3D graphics switched off, so the distortion and 3D effects show plain type.');
function restart() { // a stuck or crashed thread is replaced; an effect that does it twice is left alone until its settings change
  if (!draw?.w) return; draw.w.terminate(); draw = null; mode = 'wait'; seen.restarts++; snaps.forEach(f => f(null)); snaps.clear(); onView.forEach(rest); pool.w = []; pool.l = []; for (const k in stages) { stages[k].remove(); delete stages[k]; } liveMax = Math.max(2, liveMax - 2);
  if (S) { const n = (broken.get(S.fx) || 0) + 1; broken.set(S.fx, n); if (n >= 2) { broken.set(S.fx, 9); toast('These settings are too heavy for this device. Press Reset or undo the last change.'); } } if (++faults > 6) return toast('Drawing stopped working. Reload the page to carry on; your design is saved.'); boot();
}
function fault(id) { const n = (broken.get(id) || 0) + 1; broken.set(id, n); if (n === 3 && S?.fx === id) toast('This effect ran into a problem with these settings. Press Reset or undo the last change.'); }
function got(m) {
  if (m.t === 'stage') {
    const job = m.rest ? restJob : stageJob; if (!job || m.n !== job.n) return; if (m.rest) restJob = null; else stageJob = 0; if (!S) return; if (m.err) fault(S.fx);
    if (m.ok) { for (const k in stages) stages[k].classList.toggle('on', k === job.l); $('#ph').hidden = true; if (!m.rest) { seen.frames++; seen.q = m.q; seen.ms = m.ms; } } else if (!m.err) dirty = true;
    if (!m.rest) restAt = performance.now() + 170; if (again && !busy) { again = false; if (playing || dirty) askStage(); }
  } else if (m.t === 'cards') {
    cardJob = 0; seen.cards += m.out.length; for (const o of m.out) { const c = ASK.get(o.k); if (!c || (o.to && c.slot?.id !== o.to)) { o.pic?.close?.(); continue; } if (o.lost) { c.sent = -1; continue; } if (o.err) { c.bad = (c.bad || 0) + 1; if (c.bad > 2) rest(c); continue; } if (!o.ok) continue; if (o.v !== c.v) { o.pic?.close?.(); continue; }
      if (o.to) { if (!c.live) { c.live = true; c.t0 = gt; c.slot.el.classList.add('on'); } c.stale = 0; } else { const cv = c.cv || (c.cv = mk(o.pic.width, o.pic.height)); cv.getContext('2d').drawImage(o.pic, 0, 0); o.pic.close?.(); if (!cv.parentNode) c.pic.append(cv); strip?.wait.delete(c); } }
  } else if (m.t === 'snap') { snaps.get(m.n)?.(m.pic); snaps.delete(m.n); } else if (m.t === 'font') { dirty = true; sent.w = null; cards.forEach(c => c.stale = 1); }
  else if (m.t === 'reset') { stageJob = cardJob = 0; dirty = true; cards.forEach(c => c.stale = 1); liveMax = Math.max(2, liveMax - 2); if (S) toast('Graphics were restarted. Everything is still here.'); }
}
const snap = (S, u, w, h) => mode === 'wait' ? Promise.resolve(null) : new Promise(ok => { const n = ++jobN; snaps.set(n, ok); post(lane(S), { t: 'snap', n, S: structuredClone(S), u, w, h }); setTimeout(() => { if (snaps.delete(n)) ok(null); }, 9000); });
const stageSize = () => { const d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, (gentle ? 800 : LITE ? 1000 : 1440) / (Math.max(vw, vh) * d)) * d; return [vw * k, vh * k]; };
function onStage(l) { if (!stages[l]) { stages[l] = give(l, 'stage', 'cv'); wrap.insertBefore(stages[l], selB); } return l; }
function askStage() {
  if (stageJob) { again = true; return; } if (broken.get(S.fx) > 2) return; const l = onStage(lane(S)), [w, hh] = stageSize(), m = { t: 'stage', n: ++jobN, u: U, w, h: hh, live: performance.now() - typed < 260, late: late > pace * 1.6 };
  if (dirty || sent[l] !== S) { m.S = l === 'l' ? structuredClone(S) : S; sent[l] = S; } dirty = false; restAt = 0; restJob = null; stageJob = { n: m.n, l, t: performance.now() }; post(l, m);
}
function askRest() { restAt = 0; if (broken.get(S.fx) > 2) return; const l = onStage(lane(S)), [w, hh] = stageSize(); restJob = { n: ++jobN, l }; post(l, { t: 'stage', n: jobN, rest: true, u: U, w, h: hh }); }
// the picture from the gallery stands in until the first frame is ready
function hold() { const ph = $('#ph'), f = byId[S.fx], own = S.text !== f.d.text || S.els.length || S.clear || S.bg !== (f.d.bg || BASE.bg) || Object.keys(S.params).length; wrap.style.backgroundColor = S.clear ? '' : S.bg; ph.hidden = !!own; if (!own) { poster(ph, S.fx); U = momentOf(S.fx); } for (const k in stages) stages[k].classList.remove('on'); sent.w = sent.l = null; restAt = 0; again = false; stageJob = 0; restJob = null; }

// the monogram on the carbon sheet: a construction drawing that fills with liquid metal while it is on screen
const metal = { k: 'metal', f: byId['g-metal'], el: $('#metal'), pic: $('#metal'), cv: null, S: null, live: false, stale: 1, v: 0, sent: -1 };
async function pour() {
  if (metal.S || still || gentle) return; const img = new Image(); img.src = 'brand/ea.svg' + ver; try { await img.decode(); } catch { return; } assets.set('brand-ea', { kind: 'img', name: 'Monogram', url: img.src, img }); assetV++; await lend(draw?.w, 'brand-ea', 1400);
  metal.S = fresh('g-metal', { text: '', clear: true, w: 1920, h: 955, params: { bev: .03, k: .8 }, els: [mkEl({ type: 'img', src: 'brand-ea', place: 'fx', s: 1.995 })] }); if (metal.near) onView.add(metal);
}
$('#metal').onclick = () => openFx('g-metal');
new IntersectionObserver(([e]) => { metal.near = e.isIntersecting; if (!e.isIntersecting) return rest(metal); if (metal.S) onView.add(metal); else pour(); }, { rootMargin: '120px' }).observe($('#metal'));

// tracking: from the pointer to the pictures around it, with their coordinates
const trail = { x: 0, y: 0, at: 0, new: false, on: false, el: $('#track') }, NS = 'http://www.w3.org/2000/svg', mark = (t, p) => { const e = document.createElementNS(NS, t); if (p) trail.el.append(e); return e; };
trail.box = mark('rect', 1); trail.own = mark('text', 1); trail.set = Array.from({ length: 4 }, () => ({ line: mark('line', 1), rect: mark('rect', 1), text: mark('text', 1) }));
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) { $('#gal').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; trail.x = e.clientX; trail.y = e.clientY; trail.at = performance.now(); trail.new = true; trail.off = !e.target.closest?.('#work'); }, { passive: true }); $('#gal').addEventListener('pointerleave', () => { trail.off = true; trail.new = true; }); }
function follow(now) {
  const show = trail.at && !trail.off && now - trail.at < 1600 && view !== 'list'; if (show !== trail.on) { trail.on = show; trail.el.classList.toggle('on', show); } if (!show || (!trail.new && now - scrolled > 60)) return; trail.new = false;
  const put = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); }, { x, y } = trail, L = []; let hit = null; onView.forEach(c => { if (c === metal || c === look) return; const b = c.pic.getBoundingClientRect(); if (!b.width) return; if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) { hit = b; return; } const px = Math.abs(x - b.left) < Math.abs(x - b.right) ? b.left : b.right, py = Math.abs(y - b.top) < Math.abs(y - b.bottom) ? b.top : b.bottom; L.push([Math.hypot(px - x, py - y), px, py, b]); }); L.sort((a, b) => a[0] - b[0]);
  const b = hit || { left: x - 9, top: y - 9, width: 18, height: 18 }, m = hit ? 5 : 0; put(trail.box, { x: b.left - m + .5, y: b.top - m + .5, width: b.width + 2 * m, height: b.height + 2 * m }); put(trail.own, { x: b.left - m, y: b.top - m - 5 }); trail.own.textContent = `X:${Math.round(x)} Y:${Math.round(y)}`;
  trail.set.forEach((t, i) => { const q = L[i]; for (const k in t) t[k].style.display = q ? '' : 'none'; if (!q) return; const [, px, py, r] = q; put(t.line, { x1: x, y1: y, x2: px, y2: py }); put(t.rect, { x: px - 4.5, y: py - 4.5, width: 9, height: 9 }); put(t.text, { x: px === r.left ? px + 9 : px - 9, y: py === r.top ? py - 8 : py + 17, 'text-anchor': px === r.left ? 'start' : 'end' }); t.text.textContent = `X:${Math.round(px)} Y:${Math.round(py)}`; });
}

/* ---------- loop ---------- */
let gt = 0, turn = 0, clock = 0, scrolled = 0, cardMs = 9, picked = 0, over = null; const ASK = new Map([...cards, metal].map(c => [c.k, c]));
$('#gal').addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true, capture: true });
$('#gal').addEventListener('pointerover', e => { over = e.target.closest?.('.card')?.card || null; }, { passive: true });
// which cards move: the one under the pointer, then the ones nearest to the middle of the window. The rest show their still picture.
function pick(now) {
  picked = now; const max = still ? 0 : liveMax, own = !!tryT, mx = innerWidth / 2, my = innerHeight / 2, all = [...onView].filter(c => !c.el.hidden && !(c.bad > 2) && !(broken.get(c.f.id) > 2)).map(c => { const r = c.pic.getBoundingClientRect(), dx = r.left + r.width / 2 - mx, dy = r.top + r.height / 2 - my; return [c, c === metal ? -2 : c === over || c === look ? -1 : r.width ? Math.hypot(dx * .7, dy) * (c.live ? .85 : 1) : 1e9]; }).sort((a, b) => a[1] - b[1]);
  const room = own ? Math.max(max, 24) : gentle ? (over ? 1 : 0) + (look && onView.has(look) ? 1 : 0) : max && max + (onView.has(metal) ? 1 : 0), on = new Set(all.slice(0, room).map(a => a[0])); onView.forEach(c => { if (!on.has(c) && c.slot) free(c); }); for (const c of on) if (!c.slot) { const l = lane(c.S); let s = pool[l].find(s => !s.c); if (!s) { if (pool[l].length > 26) continue; s = { id: l + pool[l].length, l }; s.el = give(l, s.id); pool[l].push(s); } s.c = c; c.slot = s; c.live = false; c.stale = 1; s.el.classList.remove('on'); c.pic.append(s.el); }
}
function free(c) { if (c.slot) { c.slot.el.remove(); c.slot.el.classList.remove('on'); c.slot.c = null; c.slot = null; } c.live = false; c.stale = 1; }
function frame(now) {
  requestAnimationFrame(frame); const gap = now - last, dt = Math.min(.1, gap / 1000); last = now; if (gap < 250) { late = late * .9 + gap * .1; if (gap > 5) pace = Math.min(pace * 1.003, Math.max(gap, 6)); } if (busy || document.hidden || mode === 'wait') return;
  if (S) {
    if (playing) U = (U + dt / S.dur) % 1;
    if (playing || dirty) askStage(); else if (restAt && now > restAt) askRest();
    if (tab === 'Effect' && strip?.wait.size && !cardJob && (!playing || late < pace * 1.4)) { const m = strip.wait.values().next().value; if (m.bad > 2) strip.wait.delete(m); else { ASK.set(m.k, m); cardJob = { t: now }; post(lane(m.S), { t: 'cards', w: 156, h: 195, q: 200, ms: 8, list: [{ k: m.k, v: m.v, S: m.S, u: momentOf(m.id) }] }); } }
    const s = $('#scrub'); if (s.at !== U) { s.at = U; if (document.activeElement !== s || playing) s.value = U; pct(s); $('#tt').textContent = `${(U * S.dur).toFixed(2)} / ${S.dur} s`; }
  } else {
    follow(now); if (!still) gt += dt; clock += dt; if (cardJob || clock < 1 / 40 || !onView.size) return; const moving = now - scrolled < 140; if (!moving && now - picked > 220) pick(now); // while scrolling, only cards that already move keep moving
    const vis = [...onView].filter(c => c.slot && !(c.bad > 2) && (c.live ? !still || c.stale : !moving)); if (!vis.length) return; if (metal.slot && vis.includes(metal) && (metal.even = !metal.even || vis.length < 2)) { const w = Math.min(LITE ? 700 : 1100, Math.round(metal.el.clientWidth * Math.min(devicePixelRatio || 1, 2))), o = { k: 'metal', v: metal.v, to: metal.slot.id, u: fract(momentOf('g-metal') + (metal.live ? (gt - metal.t0) / metal.S.dur : 0)) }, l = metal.slot.l; if (metal.sent !== metal.v || l === 'l') { o.S = metal.S; metal.sent = metal.v; } clock = 0; cardJob = { t: now }; return post(l, { t: 'cards', w, h: Math.round(w * 955 / 1920), q: 760, ms: 12, list: [o] }); } if (metal.slot) vis.splice(vis.indexOf(metal) >>> 0, 1); if (!vis.length) return; clock = 0; cardMs = clamp(cardMs + (late > pace * 1.4 ? -1 : .1), 3, LITE ? 6 : 11);
    const l = vis.some(c => c.slot.l === 'l') && (turn & 1 || !vis.some(c => c.slot.l === 'w')) ? 'l' : 'w', mine = vis.filter(c => c.slot.l === l), list = mine.filter(c => c.stale).slice(0, 2), live = mine.filter(c => !c.stale); for (let i = 0; i < Math.min(live.length, 9); i++) list.push(live[(turn + i) % live.length]); turn += Math.max(1, Math.min(live.length, 9));
    if (!list.length) return; const w = Math.min(LITE ? 300 : list.includes(look) ? 560 : 400, Math.round((list[0].pic.clientWidth || 240) * Math.min(devicePixelRatio || 1, 1.5))); cardJob = { t: now };
    post(l, { t: 'cards', w, h: w * 1.25, ms: l === 'l' ? 5 : moving ? cardMs / 2 : cardMs, list: list.map(c => { const o = { k: c.k, v: c.v, to: c.slot.id, u: fract(momentOf(c.f.id) + (c.live ? (gt - c.t0) / c.S.dur : 0)) }; if (c.sent !== c.v || l === 'l') { o.S = c.S; c.sent = c.v; } return o; }) });
  }
}
// more cards move when there is time to spare, fewer when there is not
setInterval(() => { if (S || still || gentle || document.hidden || mode === 'wait' || !onView.size) return; const n = seen.cards - (seen.last || 0), on = [...onView].filter(c => c.live).length; seen.last = seen.cards; if (on && late < pace * 1.25 && n / 2 / on > 20) liveMax = Math.min(LITE ? 5 : 14, liveMax + 1); else if (on && (late > pace * 1.7 || n / 2 / on < 9)) liveMax = Math.max(2, liveMax - 1); }, 2000);
// a request that is not answered means the thread is stuck
let woke = performance.now(); setInterval(() => { const n = performance.now(); if (document.hidden || busy || mode === 'wait') { woke = n; return; } for (const j of [stageJob, cardJob]) if (j && n - Math.max(j.t, woke) > 15000) { restart(); break; } }, 1000);
const tidy = () => { if (!busy && mode !== 'wait') { stageJob = cardJob = 0; if (draw.w) post('w', { t: 'release' }); if (draw.local) post('l', { t: 'release' }); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { draft(); tidy(); } else { woke = last = performance.now(); dirty = true; } });
addEventListener('pagehide', () => { draft(); try { sessionStorage.removeItem('els-run'); } catch { } }); addEventListener('pageshow', () => { try { sessionStorage.setItem('els-run', '1'); } catch { } });
addEventListener('unhandledrejection', e => { console.error(e.reason); e.preventDefault(); });

/* ---------- export dialog ---------- */
const X = { format: 'mp4', size: 1080, fps: 0, loops: 1, quality: 1 }; let halt = null, result = null;
const FMT = [['mp4', 'MP4 video'], ['ae', 'After Effects'], ['gif', 'GIF'], ['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP'], ['zip', 'PNG frames'], ['json', 'Project file']];
const pvC = mk(8, 8); // the small picture in the export window
const mb = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
function dialog(state = 'idle', msg) {
  const move = ['mp4', 'gif', 'zip'].includes(X.format), pic = !/json|ae/.test(X.format), [w, hh] = X.format === 'gif' ? outSize(S, Math.min(X.size || 1080, 1080)) : outSize(S, X.size, X.format === 'mp4'), pick = (l, o, k) => h('div', { className: 'row' }, h('span', { className: 'l' }, l), h('div', { className: 'seg' }, o.map(([v, t]) => h('button', { 'aria-pressed': String(X[k] === v), disabled: state === 'run', onclick: () => { X[k] = v; result = null; dialog(); } }, t))));
  const pv = h('div', { className: 'pv' }), left = h('div', {}, h('h2', {}, 'Export'), pick('Format', FMT, 'format'), pic && pick('Size', [[720, 'HD'], [1080, 'Full HD'], [1440, '2K'], [2160, '4K'], ...(S.frame === 'custom' ? [[0, 'Exact']] : [])], 'size'), move && pick('Frames', [[24, '24'], [30, '30'], [60, '60']], 'fps'), X.format === 'mp4' && pick('Loops', [[1, '1×'], [2, '2×'], [4, '4×'], [8, '8×']], 'loops'), X.format === 'mp4' && pick('Quality', [[.6, 'Small'], [1, 'High'], [2, 'Best']], 'quality'),
    pic && h('p', { className: 'big' }, `${w} × ${hh} px${move ? `, ${+(S.dur * (X.format === 'mp4' ? X.loops : 1)).toFixed(1)} s` : ''}`), h('p', { className: 'note' }, X.format === 'ae' ? aeNote() : X.format === 'json' ? 'Keeps every setting and picture, so you can open the design again on any computer.' : S.clear && /mp4|jpg/.test(X.format) ? 'This format has no transparency, so the background colour is used. PNG, WebP and PNG frames keep it.' : X.format === 'gif' ? 'GIF is limited to 256 colours, 25 frames per second and Full HD.' : X.format === 'zip' ? 'A numbered PNG for every frame, for video editors. Keeps transparency.' : move ? 'The loop closes without a jump.' : 'Saves the moment shown on the canvas.'),
    h('div', { className: 'go' }, state === 'run' ? btn('Cancel', () => halt?.()) : state === 'done' ? h('button', { className: 'main', onclick: save }, `Save ${/zip|ae/.test(X.format) ? 'ZIP' : X.format.toUpperCase()}, ${mb(result.size)}`) : h('button', { className: 'main', onclick: run }, X.format === 'mp4' ? 'Render video' : X.format === 'ae' ? 'Build script' : move ? 'Render' : 'Create file'), state !== 'run' && btn('Close', () => $('#dlg').close())), msg && h('p', { className: 'note', role: 'alert' }, msg));
  if (state === 'done' && X.format === 'mp4') pv.append(h('video', { src: result.url, controls: true, loop: true, muted: true, autoplay: true, playsInline: true })); else if (state === 'done' && /png|jpg|webp|gif/.test(X.format)) pv.append(h('img', { src: result.url, alt: 'Exported picture' }));
  else { pv.append(pvC); if (state === 'run') pv.append(h('progress', { id: 'bar', max: 1, value: 0 }), h('span', { id: 'eta' }, 'Starting')); }
  $('#xp').replaceChildren(left, pv);
}
const aeNote = () => { const f = byId[S.fx]; return f.sys ? `A script that builds ${scene(S).L.filter(l => !l.ghost).length + 2} live layers in After Effects: editable text, shapes, eased keyframes, masks and colour controls. Run it with File > Scripts > Run Script File.` : f.draw && !NOREC[f.id] ? 'A script that builds every letter and shape as a live After Effects layer with keyframes and colour controls. Run it with File > Scripts > Run Script File.' : 'After Effects has no direct match for this effect. You get the finished clip plus the words as live text' + (RIG[f.id] ? ', with the closest built-in effects already set up.' : '.'); };
// Every export gets a drawing thread of its own. When it is done, or cancelled, the thread is closed and all of its memory comes back at once.
async function make(D, o, tick) {
  if (!OWN) return new Promise((ok, no) => { const f = makeRenderer(m => { if (m.t === 'tick') tick(m.p, m.pic); else if (m.t === 'made') m.err ? no(new Error(m.err)) : ok(m.blob); }); halt = () => f({ t: 'stop' }); f({ t: 'make', S: D, o, u: U }); });
  let T, stop, off = false; const cancelled = new Promise(r => stop = r); halt = () => { off = true; stop(null); };
  try {
    const out = new Promise((ok, no) => { thread(m => { if (m.t === 'tick') { if (!off) tick(m.p, m.pic); m.pic?.close?.(); } else if (m.t === 'made') m.err ? no(new Error(m.err)) : ok(m.blob); }).then(async t => { T = t; if (off) return ok(null); if (o.format === 'mp4' && !T.ready.video && window.VideoEncoder) { OWN = false; return make(D, o, tick).then(ok, no); } T.fail = () => no(new Error('This device ran out of memory. Try Full HD, or a shorter loop.')); if (!T.ready.gl && usesGL(D) && bootGL()) { OWN = false; return make(D, o, tick).then(ok, no); } const used = new Set([...D.els.map(e => e.src), D.bgi]); for (const [id, a] of assets) if (used.has(id) || a.kind === 'font') await lend(T.w, id, 4096, o.format === 'ae'); T.w.postMessage({ t: 'make', S: D, o, u: U }); }, () => { OWN = false; make(D, o, tick).then(ok, no); }); });
    return await Promise.race([out, cancelled]);
  } finally { T?.w.terminate(); }
}
let OWN = true;
async function run() {
  tidy(); busy = true; halt = null; OWN = mode === 'thread' || mode === 'both'; restJob = null; stageJob = cardJob = 0; if (result) URL.revokeObjectURL(result.url); result = null; dialog('run'); const t0 = performance.now(), D = structuredClone(S), o = { ...X, blur: X.format === 'gif' ? 4 : X.format !== 'mp4' || X.quality === 1 ? 10 : X.quality > 1 ? 20 : 5 };
  const tick = (p, c) => { const b = $('#bar'); if (!b) return; b.value = p; const s = (performance.now() - t0) / 1000, r = p > .03 ? Math.ceil(s / p - s) : 0; $('#eta').textContent = `${Math.round(p * 100)}%` + (r ? `, about ${r > 90 ? Math.round(r / 60) + ' min' : r + ' s'} left` : ''); if (c) pvC.getContext('2d').drawImage(c, 0, 0, pvC.width, pvC.height); };
  await new Promise(r => setTimeout(r, 40));
  try { const blob = X.format === 'json' ? new Blob([JSON.stringify(pack())], { type: 'application/json' }) : await make(D, o, tick); if (blob) { result = blob; result.url = URL.createObjectURL(blob); dialog('done'); } else dialog('idle', 'Export cancelled.'); }
  catch (e) { console.error(e); dialog('idle', /memory|allocation|array length|too large/i.test(e.message) ? 'This device ran out of memory. Try Full HD, or a shorter loop.' : e.message || 'The export did not finish. Try a smaller size.'); } finally { busy = false; halt = null; dirty = true; sent.w = sent.l = null; if (draw?.local) release(); }
}
async function save() { const n = (S.name || 'design').normalize('NFKD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'design'; try { await saveFile(result, X.format === 'ae' ? `${n}-after-effects.zip` : `${n}.${X.format}`); toast('Saved.'); } catch (e) { if (e.code === 'declined') return; dialog('done', { host_unavailable: 'This app cannot save files. Open the studio in a browser.', rate_limited: 'A save is already open. Try again in a moment.', too_large: 'This file is too large to save here. Pick a smaller size.' }[e.code] || 'Saving is not available in this view. You can right-click or long-press the preview to save it.'); } }
$('#export').onclick = () => { X.fps = S.fps; setPlay(false); const [w, hh] = [400 * Math.min(1, S.w / S.h), 400 * Math.min(1, S.h / S.w)]; pvC.width = w; pvC.height = hh; snap(S, U, w, hh).then(p => { if (p && !busy) pvC.getContext('2d').drawImage(p, 0, 0, pvC.width, pvC.height); }); dialog(); $('#dlg').showModal(); };
$('#dlg').addEventListener('close', () => halt?.());

boot(); arrange(); mine(); route(); requestAnimationFrame(frame);
window.__t = { get S() { return S; }, get mode() { return mode; }, get log() { return seen; }, test: m => post('w', m), stop: () => { mode = 'wait'; draw?.w?.terminate(); }, set gentle(v) { gentle = v; }, openFx, add, addFiles, X, run, get result() { return result; } }; // handles for checks
}
