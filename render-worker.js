// The background thread: loads the same drawing code as the page and answers its requests.
self.window = self;
importScripts('fonts/index.js', 'engine.js', 'effects-type.js', 'effects-physics.js', 'effects-paths.js', 'effects-variable.js', 'systems.js', 'systems-more.js', 'systems-studio.js', 'effects-gpu.js', 'effects-gpu-more.js', 'effects-glass.js', 'systems-arlequins.js', 'gallery.js', 'export.js', 'ae.js', 'renderer.js');
const handle = makeRenderer((m, move) => postMessage(m, move)); onmessage = e => handle(e.data);
postMessage({ t: 'ready', gl: !!bootGL(), video: !!self.VideoEncoder });
