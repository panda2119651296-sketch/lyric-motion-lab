'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  TAU, fps, length, mod, ease, cue, scores, flap, eye, offer, strip, angleAt
} = require('../src/motion.js');

function near(a, b, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) <= tolerance, a + ' is not close to ' + b);
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('four 4-second scores have unique IDs and in-range cues', () => {
  assert.equal(length / fps, 4);
  assert.equal(new Set(scores.map(s => s.id)).size, 4);
  for (const s of scores) {
    assert.ok(s.value >= 0 && s.value <= s.max);
    assert.ok(s.cues.includes(s.focus));
    assert.equal(new Set(s.cues).size, 4);
    s.cues.forEach((frame, i) => {
      assert.ok(Number.isInteger(frame) && frame >= 0 && frame < length);
      if (i) assert.ok(s.cues[i - 1] < frame);
    });
  }
});

test('forward and reverse scrubbing wrap to the same frame', () => {
  assert.equal(mod(-1), 239);
  assert.equal(mod(length), 0);
  assert.equal(mod(length + 0.25), 0.25);
  for (let f = 0; f < length; f++) assert.equal(mod(f - 3 * length), f);
});

test('the held part of a cue does not drift', () => {
  for (let i = 10; i <= 19; i++) assert.equal(cue(0, 10, 19, 30, i), 1);
  for (let i = 0; i <= 10; ++i) near(ease(0, 10, i) + ease(0, 10, 10 - i), 1);
  assert.equal(cue(0, 10, 19, 30, 30), 0);
});

test('Chicago reverses the order of its seven independent hinges', () => {
  const slots = Array.from({ length: 7 }, (_, i) => i);
  const sign = (frame, gap) => slots.map(i => {
    const p = flap(frame, gap, i);
    return p.fold < 0 ? p.next : p.first;
  }).join('');
  for (let gap = 0; gap <= scores[0].max; ++gap) {
    assert.equal(sign(0, gap), 'CHICAGO');
    assert.equal(sign(114, gap), 'REDLINE');
    assert.equal(sign(239, gap), 'CHICAGO');
    for (const slot of slots) {
      near(flap(52 + slot * gap, gap, slot).fold, 0);
      near(flap(163 + (6 - slot) * gap, gap, slot).fold, 0);
    }
  }
});

test('the side glance only carries the I after it has arrived', () => {
  for (const reach of [0, 108, 146]) {
    const glance = eye(111, reach);
    near(glance.u, 1);
    near(glance.dx, -reach);
    assert.equal(glance.closed, 0);
    assert.equal(eye(159, reach).closed, 1);
    assert.equal(eye(174, reach).u, 0);
    assert.deepEqual(eye(239, reach), eye(0, reach));
  }
});

test('the strip closes on the opposite edge after one lap', () => {
  for (const roll of [-0.2, 0, 0.2]) {
    const a = strip(0, roll), b = strip(TAU, roll), c = strip(2 * TAU, roll);
    near(distance(a.at(80), b.at(-80)), 0);
    near(dot(a.n, b.n), -1);
    near(dot(a.t, b.t), 1);
    near(distance(a.at(80), c.at(80)), 0);
  }
});

test('the road has an orthonormal frame through both turns', () => {
  for (let f = 0; f < length; ++f) {
    const { t, w, n } = strip(angleAt(f / length));
    for (const v of [t, w, n]) near(dot(v, v), 1);
    near(dot(t, w), 0);
    near(dot(t, n), 0);
    near(dot(w, n), 0);
  }
});

test('equal frame steps follow arc length even through the seam', () => {
  const points = Array.from({ length: length + 1 }, (_, i) => strip(angleAt(i / length)).p);
  const ds = points.slice(1).map((q, i) => distance(q, points[i]));
  assert.ok(Math.max(...ds) / Math.min(...ds) < 1.005);
  near(distance(points[0], points.at(-1)), 0);
});

test('the right fork answers seven frames later at the default setting', () => {
  const firstChange = delay => {
    let f = 98;
    while (f < length && offer(f, delay).space === 1) ++f;
    return f;
  };
  assert.equal(firstChange(0), 118);
  assert.equal(firstChange(scores[3].value) - firstChange(0), 7);
  assert.ok(offer(143).space < offer(143, 7).space);
  for (let d = 0; d <= scores[3].max; ++d) {
    assert.equal(firstChange(d) - firstChange(0), d);
    near(offer(239, d).space, offer(0, d).space);
    near(offer(239, d).tilt, offer(0, d).tilt);
  }
});
