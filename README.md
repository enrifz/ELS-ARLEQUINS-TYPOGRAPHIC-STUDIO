# Els Arlequins Typographic Studio

Animated typography in the browser: poster systems, letter effects, 3D and distortion. Exports video, GIF, images and After Effects scripts.

## Run it

There is no build step. Serve the folder with any static web server and open `index.html`:

    python3 -m http.server 8000

To publish it, upload the folder to any static host, for example GitHub Pages, Netlify or Cloudflare Pages.

## How it is organised

| File | What it holds |
| --- | --- |
| `engine.js` | Text layout, distance fields, WebGL passes, 3D surfaces, elements, final composite |
| `effects-type.js` | Effects drawn letter by letter on the 2D canvas |
| `effects-physics.js` | Rigid body and circle solvers, closed form mechanics |
| `effects-paths.js` | Text along paths, bands that weave over and under |
| `effects-variable.js` | Variable type (width and weight per letter) and modular type |
| `systems.js`, `systems-more.js`, `systems-studio.js` | Typographic systems: layouts described as layers with keyframes |
| `effects-gpu.js`, `effects-gpu-more.js` | Shader and 3D effects |
| `gallery.js` | Gallery order, sections, colour palettes |
| `fonts/flex.js`, `any.js`, `fraunit.js` | Letter outlines at several widths and weights, interpolated while drawing |
| `export.js` | MP4, GIF, PNG sequence and ZIP |
| `ae.js` | After Effects export |
| `app.js` | Gallery, editor, saving |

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

MIT, see `LICENSE.txt`. Third party notices are in `NOTICE.txt`.
