// Gallery: order, sections, colour palettes. Loaded after every file that adds effects.
FX.forEach(f => { byId[f.id] = f; f.vf = /^v-/.test(f.id); f.sim = !!f.draw && /simOf|vfont/.test(String(f.draw)); });
// the gallery opens on a mix, then alternates between the groups
{
  const lead = ['v-focus', 'p-sequence', 'knot3', 'v-giveway', 'e-front', 'chrome', 'v-exchange', 'tracing', 'v-emph', 'flipbook', 's-columns', 'v-ink', 'infinity', 'm-quarter', 'crumple', 'v-tug', 'e-issue', 'mercury', 'v-anchor', 'collapse', 'truchet', 'p-ticket', 'v-blocks', 'torus', 'e-dropcap', 'm-shift', 'peel', 's-treemap', 'v-serif', 'slit', 'v-table', 'pipes', 'longshadow', 'p-through', 'v-wave', 'skyline', 's-split', 'e-chapters', 'flag', 'm-inside', 'hilbert', 'v-drum', 'd-calendar', 'vortex', 'v-under', 'photocopy', 's-banners', 'tower', 'm-pills', 'sphere', 'e-interview', 'pileup', 'v-cols', 'corridor', 's-overprint', 'moire', 'v-globe', 's-route', 'stroke', 'crystal', 'e-title', 'p-letterpress', 'blast', 'm-module', 'logpolar', 's-crossword', 'v-weight', 'shatter', 'vase', 's-read', 'lissajous', 'v-sound', 'p-puzzle', 'hourglass', 'e-subs', 'lenticular'];
  const rest = FX.filter(f => !lead.includes(f.id)), by = {}; rest.forEach(f => (by[f.cat] = by[f.cat] || []).push(f)); const mix = []; while (mix.length < rest.length) for (const k in by) { const f = by[k].shift(); if (f) mix.push(f); }
  FX.splice(0, FX.length, ...lead.map(id => byId[id]), ...mix);
}
const CATS = ['Arlequins', 'Posters', 'Systems', 'Editorial', 'Data', 'Layout', 'Paths', 'Distort', 'Objects', 'Physics'];
// designs saved with the first version open in the closest current effect
const RENAMED = { aura: 'rays', heat: 'contour', ribbon: 'carousel' };
const PALS = [['#080808', '#f2f2f0', '#6c6c6c'], ['#f2f2f0', '#080808', '#8c8c8a'], ['#1b1b1b', '#d9d9d6', '#7a7a78'], ['#e10600', '#fff7f0', '#3d0200'], ['#fff7f0', '#e10600', '#ff9d94'], ['#0a24ff', '#f4f3ff', '#00093f'], ['#f4f3ff', '#0a24ff', '#a7b0ff'], ['#d7ff3e', '#0b0d05', '#6b8016'], ['#ff5a00', '#160700', '#ffd2b5'], ['#ffc9dc', '#5a0024', '#ff4f8b'], ['#002d24', '#c8ffe6', '#0f8f6c'], ['#dcd6c8', '#1c1a16', '#8a8270'], ['#1a0b3b', '#e8dcff', '#7d4dff'], ['#ffd400', '#0c0c0c', '#a88a00'], ['#071a2b', '#bfe4ff', '#2f82bd'], ['#3a0d0d', '#ffd9c9', '#d1553a']];
