// Draws pictures on request. Normally this runs in a background thread (render-worker.js), so the interface never waits for a drawing.
// Where a browser cannot draw in the background, the page runs the same code itself.
function makeRenderer(send) {
  const now = () => performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), CARD = new Map(), Q = {};
  let cur = null, job = 0, halt = false, big = null, soft = null, small = null;
  const opts = (o, fn) => { const keep = [block, urgent, texSize, aaCap, SYNC]; block = !!o.block; urgent = !!o.urgent; texSize = o.tex || null; aaCap = o.aa || 8; SYNC = !PAGE; try { return fn(); } finally { [block, urgent, texSize, aaCap, SYNC] = keep; } };
  const grab = cv => { if (!PAGE) return cv.transferToImageBitmap(); const c = mk(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0); return c; };
  const reply = (m, pics) => send(m, PAGE ? [] : (pics || []).filter(Boolean));

  /* a picture is only drawn once its typefaces have arrived, so letters never flash in the wrong font */
  const jobs = new Map(), needs = new WeakMap();
  function fontsReady(S) {
    let n = needs.get(S);
    if (!n) {
      const rare = [...new Set([S.text, S.sub, S.body, S.meta, ...S.els.map(e => e.text)].join('').replace(/[\u0000-\u00ff]/g, ''))].sort().join(''), L = [[S.font, S.weight], ...(S.font2 ? [[S.font2, 400], [S.font2, 700]] : []), ...S.els.filter(e => e.type === 'text').map(e => [e.font, e.weight])];
      n = { t: now(), k: [...new Set(L.map(([f, w]) => { const k = f + '|' + w + '|' + rare; if (!jobs.has(k)) { jobs.set(k, 0); fontLoad(f, w, 'Aa' + rare).catch(() => { }).then(() => jobs.set(k, 1)); } return k; }))] }; needs.set(S, n);
    }
    return n.ok || (n.ok = n.k.every(k => jobs.get(k)) || now() - n.t > 5000);
  }

  /* the live preview keeps to its time: the picture gets coarser before it gets slower, and is drawn again in full when it rests */
  const GOAL = 12, gov = id => { if (Q[id]) return Q[id]; const f = byId[id], k = COST[id] || 1; return Q[id] = { q: !(f.frag || f.s3) ? 1 : k >= 4 ? .5 : k > 1.4 ? .7 : .85, ms: [], calm: 0 }; };
  function learn(g, ms, late, heavy) {
    g.ms.push(late ? Math.max(ms, GOAL * 1.6) : ms); if (g.ms.length < 7) return; const m = [...g.ms].sort((a, b) => a - b)[3]; g.ms.length = 0; g.med = m;
    if (g.was && m > g.was.m * .88) { g.q = g.was.q; g.was = null; g.lock = 1; return; } g.was = null; // a coarser picture did not help, so go back to the sharp one
    if (m > GOAL * 1.35 && g.q > (heavy ? .35 : .5) && !g.lock) { const q = g.q; g.q = Math.max(heavy ? .35 : .5, Math.round(q * clamp(Math.sqrt(GOAL / m), .55, .92) * 20) / 20); if (!heavy) g.was = { q, m }; g.calm = 0; }
    else if (m < GOAL * .5 && g.q < 1 && ++g.calm > 4) { g.q = Math.min(1, g.q + .05); g.calm = 0; }
  }
  const box = (w, h, m) => { const k = Math.min(1, m / Math.max(w, h)); return [w * k, h * k]; };
  function stage(m) {
    const n = ++job; if (m.S) cur = m.S; const S = cur; if (!S || !fontsReady(S)) return reply({ t: 'stage', n: m.n, ok: false }); if (m.rest) return rest(m, n, S);
    const fx = byId[S.fx], heavy = !!(fx.frag || fx.s3), g = gov(S.fx), t0 = now(); big = big || mk(8, 8); let ok = false, err;
    try { ok = opts({ urgent: true, tex: box(m.w, m.h, m.live ? 1100 : 1700), aa: g.q < .6 ? 2 : 4 }, () => render(big, S, m.u, m.w * g.q, m.h * g.q, m.live ? 300 : 640, 1)) !== false; } catch (e) { err = String(e?.message || e); console.error(S.fx, e); }
    const pic = ok ? grab(big) : null, ms = now() - t0; if (ok && !m.live) learn(g, ms, m.late, heavy); reply({ t: 'stage', n: m.n, ok, err, pic, ms, q: g.q }, [pic]);
  }
  async function rest(m, n, S) {
    const alive = () => n === job, g = gov(S.fx), slow = (g.med || 0) / g.q / g.q > 60; soft = soft || mk(8, 8); let ok = false, err;
    try { ok = await renderSoft(soft, S, m.u, m.w, m.h, 640, slow ? 4 : 8, alive, fn => opts({ urgent: true }, fn)); } catch (e) { err = String(e?.message || e); console.error(S.fx, e); }
    if (alive()) { const pic = ok ? grab(soft) : null; reply({ t: 'stage', n: m.n, rest: true, ok, err, pic }, [pic]); }
  }
  // small pictures, as many as fit in the time given
  function cards(m) {
    const out = [], t0 = now(); small = small || mk(8, 8);
    for (const c of m.list) {
      if (c.S) CARD.set(c.k, c.S); const S = CARD.get(c.k); if (!S) { out.push({ k: c.k, v: c.v, lost: true }); continue; } if (!fontsReady(S)) { out.push({ k: c.k, v: c.v, ok: false }); continue; }
      let ok = false, err; try { ok = opts({ aa: 4 }, () => render(small, S, c.u, m.w, m.h, m.q || 300, 1)) !== false; } catch (e) { err = String(e?.message || e); console.error(S.fx, e); }
      out.push({ k: c.k, v: c.v, ok, err, pic: ok ? grab(small) : null }); if (now() - t0 > m.ms) break;
    }
    reply({ t: 'cards', out, ms: now() - t0 }, out.map(o => o.pic));
  }
  async function snap(m) {
    const c = mk(8, 8); let ok = false; for (let i = 0; i < 240 && !fontsReady(m.S); i++) await sleep(25);
    for (let i = 0; i < 100 && !ok; i++) { try { ok = opts({ block: true }, () => render(c, m.S, m.u, m.w, m.h, m.q || 400, 1)) !== false; } catch (e) { console.error(m.S.fx, e); break; } if (!ok) await sleep(50); }
    const pic = ok ? grab(c) : null; reply({ t: 'snap', n: m.n, pic }, [pic]);
  }
  async function make(m) {
    halt = false; for (let i = 0; i < 400 && !fontsReady(m.S); i++) await sleep(25); let at = 0; const S = m.S, o = { ...m.o, stop: () => halt };
    const tick = (p, c) => { if (now() - at < 120) return; at = now(); let pic = null; if (c && c.width > 1) { const [w, h] = box(c.width, c.height, 400), v = mk(w, h); v.getContext('2d').drawImage(c, 0, 0, v.width, v.height); pic = PAGE ? v : v.transferToImageBitmap(); } reply({ t: 'tick', p, pic }, [pic]); };
    try { const f = o.format, blob = f === 'mp4' ? await exportVideo(S, o, tick) : f === 'ae' ? await exportAE(S, o, tick) : f === 'gif' ? await exportGif(S, o, tick) : f === 'zip' ? await exportSeq(S, o, tick) : await exportStill(S, o, m.u); reply({ t: 'made', blob }); }
    catch (e) { console.error(e); reply({ t: 'made', err: String(e?.message || e || 'The export did not finish. Try a smaller size.') }); }
  }
  addEventListener('type-gl-restored', () => reply({ t: 'reset' }));
  return m => {
    if (m.t === 'stage') stage(m); else if (m.t === 'cards') cards(m); else if (m.t === 'snap') snap(m); else if (m.t === 'make') make(m); else if (m.t === 'stop') halt = true;
    else if (m.t === 'release') { job++; release(); big = soft = small = null; }
    else if (m.t === 'asset' && !PAGE) { m.a.img.naturalWidth = m.a.img.width; m.a.img.naturalHeight = m.a.img.height; assets.set(m.id, m.a); assetV++; }
    else if (m.t === 'font' && !PAGE) { const f = new FontFace(m.name, m.data, { weight: '100 900' }); faces[m.name] = [f]; FSET.add(f); f.load().catch(() => { }).then(() => { FV[m.name] = (FV[m.name] || 0) + 1; reply({ t: 'font' }); }); }
  };
}
