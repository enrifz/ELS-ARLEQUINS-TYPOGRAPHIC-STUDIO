![Els Arlequins Creative Circus](posters/share.jpg)

# ELS ARLEQUINS CREATIVE CIRCUS, Typographic Studio

An open studio for typography in motion. 291 looping pieces: poster systems, glass and metal letters, physics, paths, 3D. Put in your own words, change everything, and export video, GIF, stills, frames or an After Effects script.

**Open it:** https://enrifz.github.io/ELS-ARLEQUINS-TYPOGRAPHIC-STUDIO/

Everything runs in the browser. There is no server and no account, and the files you add never leave your computer.

## Run it yourself

There is no build step. Serve the folder with any static web server and open `index.html`:

    python3 -m http.server 8000

To publish your own copy, fork the repository and set **Settings > Pages > Source** to **GitHub Actions**. Every push to `main` puts the site online.

## How it is organised

| File | What it holds |
| --- | --- |
| `app.js` | The page: gallery, editor, elements, saving, export window |
| `renderer.js`, `render-worker.js` | Draws pictures on request in a background thread, so the interface never waits |
| `engine.js` | Text layout, distance fields, WebGL passes, 3D surfaces, elements, final composite |
| `effects-type.js` | Effects drawn letter by letter on the 2D canvas |
| `effects-physics.js` | Rigid body and circle solvers, closed form mechanics |
| `effects-paths.js` | Text along paths, bands that weave over and under |
| `effects-variable.js` | Variable type (width and weight per letter) and modular type |
| `effects-gpu.js`, `effects-gpu-more.js` | Shader and 3D effects |
| `effects-glass.js` | Glass, steel and light, and the materials for pictures, shapes, text and 3D objects |
| `systems.js`, `systems-more.js`, `systems-studio.js`, `systems-arlequins.js` | Typographic systems: layouts described as layers with keyframes |
| `gallery.js` | Sections, their order, colour palettes |
| `brand/` | The Els Arlequins logo, monogram and serif mark, and the paper, carbon and ink textures |
| `posters/` | Still pictures for the gallery, 12 to a sheet |
| `fonts/` | Typefaces, and letter outlines at several widths and weights that are interpolated while drawing |
| `export.js`, `ae.js` | MP4, GIF, PNG sequence and ZIP; After Effects export |

## Add a typographic system

Add a call to `Y(id, name, category, copy, build)` in `systems.js`. The builder gets a sheet `q`:

```js
Y('s-hello', 'Hello', 'Posters', 'form', q => {
  const px = q.fit(q.long, q.iw) * q.p.sz;            // size that fills the width
  q.H.forEach((line, i) => q.T(line, 0, 0, px, {      // one text layer per headline line
    X: q.seq([q.m, q.w - q.m - q.wd(line, px)], i / q.H.length),   // rests at each value, then moves on
    Y: q.h / 2 + i * px * 0.86
  }));
  q.s(q.sub, q.m, q.m, { w: 700 });                   // small text
});
```

`q.T` text, `q.R` rectangle, `q.C` circle, `q.N` group. `q.seq` moves between states and loops, `q.io` arrives, rests and leaves, `q.roll` cycles items through a window. Everything written this way exports to After Effects as live layers without extra work.

## Use variable type in an effect

```js
const F = vfont(0);                      // 0 grotesk, 1 wide, 2 serif italic
if (!F) return false;                    // still loading: the frame is drawn again later
vfill(c, S.fg, () => {
  vcell(c, F, 'A', x, y, width, height, weight);              // one letter that fills a cell
  vline(c, F, 'whole line', x, baseline, width, capHeight, weight);  // a line set to an exact width
});
```

## Licence

The code is MIT, see `LICENSE`. The Els Arlequins name, logo, monogram and serif mark (`brand/*.svg`) identify the studio and are not part of that licence: use your own if you publish a changed copy. Third party notices are in `NOTICE.txt`.
