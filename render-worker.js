// The background thread: loads the same drawing code as the page and answers its requests.
self.window = self;
const ver = new URLSearchParams(location.search).get('v'); importScripts(...['fonts/index.js', 'engine.js', 'effects-type.js', 'effects-physics.js', 'effects-paths.js', 'effects-variable.js', 'systems.js', 'systems-more.js', 'systems-studio.js', 'effects-gpu.js', 'effects-gpu-more.js', 'effects-glass.js', 'systems-arlequins.js', 'gallery.js', 'export.js', 'ae.js', 'renderer.js'].map(f => ver ? f + '?v=' + ver : f));
const handle = makeRenderer((m, move) => postMessage(m, move));
onmessage = e => { try { handle(e.data); } catch (x) { console.error(x); if (e.data.t === 'stage') postMessage({ t: 'stage', n: e.data.n, ok: false, err: String(x?.message || x) }); else if (e.data.t === 'cards') postMessage({ t: 'cards', out: e.data.list.map(c => ({ k: c.k, v: c.v, to: c.to, err: 'x' })) }); } }; // one failing picture never stops the rest
addEventListener('unhandledrejection', e => { console.error(e.reason); e.preventDefault(); });
postMessage({ t: 'ready', gl: !!bootGL(), video: !!self.VideoEncoder });
