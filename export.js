// Export: every frame is rendered offline at full size, so output never depends on how fast the preview plays.
let saver = null; const hosted = !!window.claude?.use;
if (hosted) claude.use('downloads').then(d => { saver = d; });
const chan = new MessageChannel(), waits = []; chan.port1.onmessage = () => waits.shift()?.(); const nap = () => new Promise(r => { waits.push(r); chan.port2.postMessage(0); }); // keeps going when the tab is in the background
let muxLib; const needMux = () => window.Mp4Muxer ? Promise.resolve() : muxLib || (muxLib = loadJS('lib/mp4-muxer.js').catch(() => { muxLib = null; throw new Error('The video encoder could not be loaded. Check your connection and try again.'); }));
// collects a file as it is written; finished parts become Blobs, which the browser may keep on disk
class Sink { constructor() { this.parts = []; this.buf = []; this.size = 0; this.head = null; this.pos = 0; } write(d, at) { d = d.slice(); if (at < this.pos) { this.head.set(d, at); return; } if (!this.head) { this.head = new Uint8Array(1024); this.hn = 0; } if (at < 1024) { const n = Math.min(1024 - at, d.length); this.head.set(d.subarray(0, n), at); this.hn = Math.max(this.hn, at + n); if (n < d.length) this.push(d.subarray(n)); } else this.push(d); this.pos = at + d.length; } push(d) { this.buf.push(d); this.size += d.length; if (this.size > 16e6) this.flush(); } flush() { if (this.buf.length) this.parts.push(new Blob(this.buf)); this.buf = []; this.size = 0; } done(type) { this.flush(); return new Blob([this.head.subarray(0, this.hn), ...this.parts], { type }); } }
const toBlob = (c, type, q) => c.convertToBlob ? c.convertToBlob({ type, quality: q }) : new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('The image is too large for this browser.')), type, q));
// draws one export frame; if the graphics chip restarts part way, waits for it instead of saving an empty picture
async function shot(...a) { for (let i = 0; i < 60; i++) { if (render(...a) !== false) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('The graphics chip stopped responding, so the export was not finished. Try again, or use a smaller size.'); }
function outSize(S, size, video) {
  let w = S.w, h = S.h;
  if (size) { const k = size / Math.min(w, h); w *= k; h *= k; }
  const cap = Math.min(video ? 4096 : 8192, MAXR), m = Math.max(w, h); if (m > cap) { w *= cap / m; h *= cap / m; } const area = LITE ? 14e6 : video ? 18e6 : 40e6; if (w * h > area) { const q = Math.sqrt(area / w / h); w *= q; h *= q; }
  return [Math.round(w / 2) * 2, Math.round(h / 2) * 2];
}
async function pickCodec(w, h, fps, bitrate) {
  if (!window.VideoEncoder) return null;
  for (const [codec, mux] of [['avc1.640034', 'avc'], ['avc1.640033', 'avc'], ['avc1.640028', 'avc'], ['avc1.4d0034', 'avc'], ['avc1.42003e', 'avc'], ['avc1.42001f', 'avc'], ['vp09.00.51.08', 'vp9'], ['av01.0.12M.08', 'av1']]) {
    const cfg = { codec, width: w, height: h, framerate: fps, bitrate, latencyMode: 'quality', ...(mux === 'avc' ? { avc: { format: 'avc' } } : {}) };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return { cfg, mux }; } catch { }
  }
  return null;
}
async function exportVideo(S, o, tick) {
  await needMux(); const [w, h] = outSize(S, o.size, true), fps = o.fps, n = Math.max(1, Math.round(S.dur * fps));
  const bitrate = Math.min(120e6, w * h * fps * (S.post.grain > 0 || S.post.half > 0 ? .26 : .15) * o.quality), pick = await pickCodec(w, h, fps, bitrate);
  if (!pick) throw new Error('This browser cannot encode video at this size. Try a smaller size, a GIF, or the PNG sequence.');
  if (bitrate / 8 * S.dur * o.loops > 1.9e9) throw new Error('This film would be larger than 2 GB. Use fewer loops, a smaller size or lower quality.');
  const sink = new Sink(), target = new Mp4Muxer.StreamTarget({ onData: (d, at) => sink.write(d, at) }), mux = new Mp4Muxer.Muxer({ target, video: { codec: pick.mux, width: w, height: h, frameRate: fps }, fastStart: false }), kept = [];
  let err; const enc = new VideoEncoder({ output: (c, m) => { mux.addVideoChunk(c, m); if (o.loops > 1) { const d = new Uint8Array(c.byteLength); c.copyTo(d); kept.push([d, c.type, c.timestamp, c.duration]); } }, error: e => { err = e; } }); enc.configure(pick.cfg);
  const cv = mk(w, h), V = { ...S, clear: false };
  try {
    for (let i = 0; i < n; i++) {
      if (o.stop()) { enc.close(); return null; } if (err) throw err;
      await shot(cv, V, i / n, w, h, 900, o.blur);
      const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      while (enc.encodeQueueSize > 4 && !err) await new Promise(r => setTimeout(r, 4));
      if (i % 2 === 0) { tick(i / n, cv); await nap(); }
    }
    await enc.flush(); if (err) throw err; // every loop is the same film, so further loops reuse the encoded frames
    const span = Math.round(n * 1e6 / fps); for (let l = 1; l < o.loops; l++) for (const [d, ty, ts, du] of kept) mux.addVideoChunkRaw(d, ty, ts + l * span, du ?? Math.round(1e6 / fps));
  } finally { if (enc.state !== 'closed') enc.close(); }
  cv.width = cv.height = 0; mux.finalize(); return sink.done('video/mp4');
}
async function exportGif(S, o, tick) {
  const { GIFEncoder, quantize, applyPalette } = await import('./lib/gifenc.esm.js');
  let [w, h] = outSize(S, Math.min(o.size || 1080, 1080)); const fps = Math.min(25, o.fps), n = Math.max(1, Math.round(S.dur * fps)); const big = w * h * n / 3.2e8; if (big > 1) { w = Math.round(w / Math.sqrt(big) / 2) * 2; h = Math.round(h / Math.sqrt(big) / 2) * 2; } const g = GIFEncoder(), cv = mk(w, h);
  for (let i = 0; i < n; i++) {
    if (o.stop()) return null; await shot(cv, S, i / n, w, h, 700, o.blur);
    const d = cv.getContext('2d').getImageData(0, 0, w, h).data, fmt = S.clear ? 'rgba4444' : 'rgb565', p = quantize(d, 256, { format: fmt, oneBitAlpha: S.clear }), ix = applyPalette(d, p, fmt), tr = S.clear ? p.findIndex(c => c[3] === 0) : -1;
    g.writeFrame(ix, w, h, { palette: p, delay: Math.round(1000 / fps), transparent: tr >= 0, transparentIndex: Math.max(0, tr), dispose: tr >= 0 ? 2 : -1 }); tick(i / n, cv); await nap();
  }
  g.finish(); return new Blob([g.bytes()], { type: 'image/gif' });
}
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crcF = (b, c) => { for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) { // stored, no compression: PNG is already compressed
  const parts = [], dir = []; let at = 0;
  for (const [name, b, sum] of files) {
    const nm = new TextEncoder().encode(name), len = b.size ?? b.length, k = sum ?? crc(b), head = (sig, extra) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let p = 0; const s = (x, z) => { z === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += z; }; s(sig, 4); if (extra) s(20, 2); s(20, 2); s(0, 2); s(0, 2); s(0, 2); s(0x21, 2); s(k, 4); s(len, 4); s(len, 4); s(nm.length, 2); s(0, 2); if (extra) { s(0, 2); s(0, 2); s(0, 2); s(0, 4); s(at, 4); } return v.buffer; };
    dir.push(head(0x02014b50, 1), nm); parts.push(head(0x04034b50), nm, b); at += 30 + nm.length + len;
  }
  const ds = dir.reduce((a, b) => a + b.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ds, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
}
async function exportSeq(S, o, tick) {
  const [w, h] = outSize(S, o.size), n = Math.max(1, Math.round(S.dur * o.fps)), cv = mk(w, h), files = []; let bytes = 0;
  for (let i = 0; i < n; i++) { if (o.stop()) return null; await shot(cv, S, i / n, w, h, 900, o.blur); const b = await toBlob(cv, 'image/png'); bytes += b.size; if (bytes > 3.5e9) throw new Error('These frames would be larger than 3.5 GB. Use a smaller size or a shorter loop.'); files.push([`frame_${String(i).padStart(4, '0')}.png`, b, crc(new Uint8Array(await b.arrayBuffer()))]); tick(i / n, cv); await nap(); }
  return zip(files);
}
async function exportStill(S, o, u) {
  const [w, h] = outSize(S, o.size), cv = mk(w, h), type = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }[o.format];
  await shot(cv, o.format === 'jpg' ? { ...S, clear: false } : S, u, w, h, 1100, o.blur); return toBlob(cv, type, .95);
}
async function saveFile(blob, filename) {
  if (saver) { await saver.save({ filename, data: blob }); return true; }
  if (hosted) throw { code: 'unavailable' };
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
