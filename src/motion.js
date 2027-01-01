/* The scene functions are pure functions of frame and a single art-direction
   parameter. The player, PNG export and offline film renderer share this clock. */
'use strict';
(() => {
  const TAU = Math.PI * 2;
  const fps = 60;
  const length = 240;
  const mod = (x, period = length) => ((x % period) + period) % period;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, f) => {
    const u = clamp((f - a) / (b - a));
    return u * u * u * (10 + u * (6 * u - 15));
  };
  // A cue has a finite wind-up, a readable plateau and a finite release.
  const cue = (a, b, c, d, f) => ease(a, b, f) - ease(c, d, f);

  const scores = [
    { id: 'sign',  value: 3,   max: 6,   focus: 61,  cues: [0, 61, 114, 172] },
    { id: 'blink', value: 108, max: 146, focus: 111, cues: [0, 68, 111, 159] },
    { id: 'loop',  value: 18,  max: 36,  focus: 8,   cues: [8, 62, 122, 182] },
    { id: 'share', value: 7,   max: 24,  focus: 143, cues: [0, 98, 143, 187] }
  ];

  // Two hinged leaves meet at the split. A negative cosine reveals the back.
  function flap(f, delay, slot) {
    const returning = f >= 137;
    const start = returning ? 154 + (6 - slot) * delay : 43 + slot * delay;
    const t = clamp((f - start) / 18);
    return {
      first: (returning ? 'REDLINE' : 'CHICAGO')[slot],
      next: (returning ? 'CHICAGO' : 'REDLINE')[slot],
      fold: Math.cos(Math.PI * (0.15 * t + 0.85 * ease(0, 1, t)))
    };
  }

  function eye(f, reach) {
    const u = ease(44, 77, f) - ease(142, 174, f);
    const dx = (cue(3, 20, 27, 40, f) - cue(87, 102, 116, 135, f)
             + 0.58 * cue(188, 201, 212, 230, f)) * reach;
    const dy = 46 * cue(26, 43, 54, 72, f) + 28 * cue(130, 142, 165, 186, f);
    const closed = cue(145, 156, 161, 180, f);
    return { dx, dy, closed, u };
  }

  function offer(f, delay = 0) {
    // Start both takes in contact. Move apart, wait, and let one hand reply.
    const pull = ease(24, 84, f);
    const meet = ease(117 + delay, 178 + 0.4 * delay, f);
    const give = cue(164 + 0.4 * delay, 184 + 0.4 * delay, 185 + 0.4 * delay, 218 + 0.4 * delay, f);
    const space = pull - meet - 0.037 * give;
    return { space, tilt: 0.13 * space + 0.095 * Math.sin(Math.PI * meet) };
  }

  const add = (p, q) => p.map((v, i) => v + q[i]);
  const mul = (p, k) => p.map(v => v * k);
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const unit = p => mul(p, 1 / Math.hypot(...p));
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

  function strip(u, roll = 0) {
    const s = Math.sin(u), c = Math.cos(u);
    const p = [395 * s, 58 * c - 150 * Math.sin(2 * u), 225 * c];
    const t = unit([395 * c, -58 * s - 300 * Math.cos(2 * u), -225 * s]);
    const radial = unit(cross(t, [0, 1, 0]));
    const up = cross(radial, t);
    const twist = u * 0.5 + 0.73 + roll;
    const w = add(mul(radial, Math.cos(twist)), mul(up, Math.sin(twist)));
    const n = cross(t, w);
    return { p, t, w, n, at: (width, height = 0) => add(p, add(mul(w, width), mul(n, height))) };
  }

  // One excursion around the projected road. A lookup table replaces equal
  // angular increments with equal travel distances along its centre curve.
  const segments = 960;
  const lengths = [0];
  let prev = strip(0).p;
  for (let i = 1; i <= segments; ++i) {
    const next = strip(TAU * i / segments).p;
    lengths.push(lengths.at(-1) + Math.hypot(...add(next, mul(prev, -1))));
    prev = next;
  }
  function angleAt(lap) {
    const target = mod(lap, 1) * lengths.at(-1);
    let lo = 0, hi = segments;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (lengths[m] > target) hi = m;
      else lo = m;
    }
    return TAU * (lo + (target - lengths[lo]) / (lengths[hi] - lengths[lo])) / segments;
  }

  globalThis.Motion = { TAU, fps, length, mod, clamp, mix, ease, cue, scores, flap, eye, offer, strip, angleAt };
  if (typeof module !== 'undefined') module.exports = globalThis.Motion;
})();
