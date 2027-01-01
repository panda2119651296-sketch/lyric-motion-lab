/* A 1000-unit print bed. Every mark inside the four artworks is drawn here
   or in the scene modules. No font files, scanned textures or image fetches. */
'use strict';
(() => {
  const { TAU, clamp, scores, mod } = Motion;
  const paths = new Map();
  function path(d) {
    if (typeof d !== 'string') return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function fill(c, color, d) {
    c.fillStyle = color; c.fill(path(d), 'evenodd');
  }
  function stroke(c, color, width, d) {
    c.lineWidth = width; c.strokeStyle = color; c.stroke(path(d));
  }
  function rect(c, color, x, y, w, h) {
    c.fillStyle = color; c.fillRect(x, y, w, h);
  }
  function disc(c, color, x, y, r, ry = r, turn = 0) {
    c.beginPath(); c.ellipse(x, y, r, ry, turn, 0, TAU); c.fillStyle = color; c.fill();
  }
  function arc(c, color, w, x, y, r, a = 0, b = TAU) {
    c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = w; c.strokeStyle = color; c.stroke();
  }
  function trace(points, closed = false) {
    const p = new Path2D();
    p.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) p.lineTo(...points[i]);
    if (closed) p.closePath();
    return p;
  }
  const poly = (c, color, pts) => fill(c, color, trace(pts, true));
  const line = (c, color, w, pts) => stroke(c, color, w, trace(pts));
  const round = (x, y, w, h, r) => {
    const p = new Path2D(); p.roundRect(x, y, w, h, r); return p;
  };
  function radial(c, x, y, r, stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    return g;
  }
  function at(c, x, y, rot, sx, sy, draw) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); draw(); c.restore();
  }
  function clip(c, shape, draw) {
    c.save(); c.clip(path(shape), 'evenodd'); draw(); c.restore();
  }
  function opacity(c, a, draw) {
    c.save(); c.globalAlpha *= clamp(a); draw(); c.restore();
  }
  function rng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function surface(w, h = w) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h; return canvas;
  }
  const screens = new Map();
  function dots(c, ink, pitch = 8, size = 1.7) {
    const id = [ink, pitch, size].join('/');
    if (!screens.has(id)) {
      const tile = surface(pitch * 4), t = tile.getContext('2d');
      t.scale(2, 2);
      disc(t, ink, pitch / 2, pitch / 2, size);
      disc(t, ink, pitch * 1.5, pitch * 1.5, size);
      const pat = c.createPattern(tile, 'repeat');
      pat.setTransform(new DOMMatrix().scale(0.5));
      screens.set(id, pat);
    }
    return screens.get(id);
  }
  let paper;
  function print(c) {
    // The grain is seeded once, pinned to the frame, and never crawls on a hold.
    if (!paper) {
      const s = surface(512), t = s.getContext('2d'), rand = rng(29831);
      const img = t.createImageData(512, 512);
      for (let i = 0; i < img.data.length; i += 4) {
        const shade = rand() > 0.57 ? 254 : 25;
        img.data[i] = shade; img.data[i + 1] = shade; img.data[i + 2] = shade;
        img.data[i + 3] = Math.floor(16 * rand() ** 1.6);
      }
      t.putImageData(img, 0, 0);
      for (let i = 0; i < 230; i++) {
        const x = 512 * rand(), y = 512 * rand();
        line(t, i % 3 ? '#ffe8c93c' : '#180d1920', 0.65 + rand(), [[x,y],[x+rand()*3,y+rand()*2]]);
      }
      paper = c.createPattern(s, 'repeat');
    }
    rect(c, paper, 0, 0, 1000, 1000);
  }

  // Hand-plotted block letters on a 64 × 100 grid. The counters use even-odd fill.
  const faces = {
    A:'M0 100L16 0H48L64 100H41L39 82H24L22 100ZM26 63H37L32 18Z',
    B:'M2 0H35Q61 0 61 21V32Q61 46 48 49Q63 52 63 69V77Q63 100 37 100H2ZM25 17V41H31Q39 41 39 33V25Q39 17 31 17ZM25 58V83H32Q40 83 40 75V66Q40 58 32 58Z',
    C:'M62 36H39V25Q39 17 32 17Q24 17 24 26V74Q24 83 32 83Q39 83 39 75V61H62V73Q62 101 32 101T2 73V27Q2 -1 32 -1T62 27Z',
    D:'M2 0H31Q62 0 62 30V70Q62 100 31 100H2ZM25 18V82H31Q39 82 39 72V28Q39 18 31 18Z',
    E:'M3 0H61V20H26V39H56V58H26V80H62V100H3Z',
    G:'M62 33H39V26Q39 17 32 17Q24 17 24 26V74Q24 83 32 83Q40 83 40 74V61H31V44H62V100H48L45 92Q41 101 27 101Q2 101 2 73V27Q2 -1 32 -1T62 27Z',
    H:'M2 0H25V39H39V0H62V100H39V59H25V100H2Z',
    I:'M5 0H59V17H44V83H59V100H5V83H20V17H5Z',
    K:'M2 0H25V39L40 0H64L45 44L65 100H40L29 64L25 72V100H2Z',
    L:'M4 0H28V79H62V100H4Z',
    N:'M2 0H26L42 55L40 0H62V100H39L22 47L24 100H2Z',
    O:'M1 28Q1 -1 32 -1T63 28V72Q63 101 32 101T1 72ZM25 26V74Q25 83 32 83T39 74V26Q39 17 32 17T25 26Z',
    P:'M2 0H33Q62 0 62 26V42Q62 66 33 66H26V100H2ZM26 18V48H32Q40 48 40 39V27Q40 18 32 18Z',
    R:'M2 0H33Q62 0 62 25V36Q62 54 49 58L64 100H39L28 63H25V100H2ZM25 18V45H32Q40 45 40 35V27Q40 18 32 18Z',
    S:'M61 31H39V25Q39 17 32 17T25 24Q25 32 39 40Q63 54 63 74Q63 101 32 101Q1 101 1 76V67H24V74Q24 83 32 83T40 76Q40 67 24 59Q2 47 2 26Q2 -1 32 -1Q61 -1 61 24Z'
  };
  function letter(c, ink, ch, cx, cy, w, h) {
    at(c, cx - w/2, cy - h/2, 0, w/64, h/100, () => fill(c, ink, faces[ch]));
  }
  function word(c, ink, text, cx, cy, width, height, gap = 7) {
    const w = (width - (text.length - 1) * gap) / text.length;
    [...text].forEach((ch, i) => {
      if (ch !== ' ') letter(c, ink, ch, cx - width/2 + w/2 + i*(w+gap), cy, w, height);
    });
  }

  const scenes = new Map();
  function render(canvas, id, frame, value, grain = true) {
    const score = scores.find(s => s.id === id);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.save();
    try {
      ctx.setTransform(canvas.width/1000, 0, 0, canvas.height/1000, 0, 0);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      scenes.get(id)(ctx, mod(frame), clamp(value ?? score.value, 0, score.max));
      if (grain) print(ctx);
    } finally { ctx.restore(); }
  }
  Object.assign(Motion, { fill, stroke, rect, disc, arc, trace, poly, line, round, radial, at,
    clip, opacity, rng, surface, dots, letter, word, scenes, render });
})();
