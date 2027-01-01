/* 01 · Chicago. Stationary display, moving city. */
'use strict';
(() => {
  const { fill, stroke, rect, disc, poly, line, round, at, clip, rng, dots, letter, mod, flap } = Motion;
  const ink = '#171723', red = '#e62625', cream = '#f7e8c8', steel = '#39313a';
  const bolted = (c, x, y) => {
    disc(c, cream, x, y, 4.2);
    line(c, ink, 1.5, [[x-2, y+1], [x+2, y-1]]);
  };
  function station(c, f, delay) {
    // Each tile has a separate hinge and a small shadow on the receiving leaf.
    at(c, 500, 201, -0.039, 1, 1, () => {
      fill(c, red, round(-443, -110, 914, 250, 18));
      fill(c, ink, round(-457, -125, 914, 250, 18));
      stroke(c, cream, 4, round(-446, -114, 892, 228, 11));
      for (const x of [-433, 433]) for (const y of [-101, 101]) bolted(c, x, y);
      for (let i = 0; i < 7; i++) {
        const x = -372 + 102 * i, fold = flap(f, delay, i);
        at(c, x, 0, 0, 1, 1, () => {
          const panel = (ch, top, h) => {
            if (h < 0.001) return;
            c.save();
            c.scale(1, h);
            clip(c, round(-50, top ? -92 : 0, 100, 92, 5), () => {
              rect(c, top ? '#26232d' : '#211e28', -50, -93, 100, 186);
              letter(c, cream, ch, 0, 0, ch === 'I' ? 80 : 92, 163);
              c.globalAlpha = (1 - h) * 0.8;
              rect(c, top ? ink : red, -50, -93, 100, 186);
            });
            c.restore();
          };
          panel(fold.next, true, 1);
          panel(fold.first, false, 1);
          if (fold.fold >= 0) panel(fold.first, true, fold.fold);
          else panel(fold.next, false, -fold.fold);
          rect(c, ink, -50, -1.7, 100, 3.4);
          rect(c, steel, -51, -6, 4, 12); rect(c, steel, 47, -6, 4, 12);
        });
      }
      at(c, 369 + 5 * Math.sin(4 * Math.PI * f / 240), 0, 0, 1, 1, () => {
        fill(c, red, 'M-55 -19H-13V-63L48 0L-13 63V19H-55Z');
      });
    });
  }
  function buildings(c) {
    const random = rng(46);
    function tower(x, y, w, cap = 0) {
      rect(c, ink, x, y, w, 715-y);
      if (cap) {
        rect(c, ink, x+6, y-cap, w-12, cap+1);
        rect(c, ink, x+w*.47, y-cap-26, 3, 27);
      }
      for (let i=0; i<3; i++) {
        if (random() < 0.52) continue;
        rect(c, red, x+5+i*6, y+9, 2.8, (8+random()*36));
      }
      if (w > 26) {
        for (let j = 0; j < 9; j++) {
          if (random() > 0.36) continue;
          rect(c, cream, x+w-9, y+9+j*10, 3, 4);
        }
      }
    }
    for (let x = -20; x < 1000;) {
      const w = 20 + 41 * random();
      tower(x, 570 + random()*94 - 80*Math.sin(x/342), w, random() > 0.7 ? 10 : 0);
      x += w-1;
    }
    // Distinct stepped silhouettes of the two towers.
    tower(396, 425, 57); tower(378, 468, 20); tower(440, 456, 29);
    rect(c, ink, 406, 403, 39, 24);
    for (const x of [410, 439]) {
      rect(c, ink, x, 357, 3.4, 61); rect(c, red, x, 357, 3.4, 9);
      rect(c, ink, x-1.6, 381, 6.6, 25);
    }
    poly(c, ink, [[584, 567],[596,444],[639,444],[651,567]]);
    for (const x of [599, 634]) rect(c, ink, x, 409, 2.8, 36);
    for (let k=0; k<3; k++) {
      const y=451 + k*33;
      line(c, red, 2, [[601-k*2,y],[632+k*2,y+29]]);
      line(c, red, 2, [[632+k*2,y],[601-k*2,y+29]]);
    }
    for (const x of [215, 284, 502, 707, 756]) tower(x, 526+random()*70, 38, 15);
  }
  function elevated(c, f) {
    const x0 = mod(f / 240 * 1792 + 1425, 1792) - 784;
    for (let i=0; i<4; i++) {
      const x = x0+i*196;
      if (x > 1000 || x < -200) continue;
      at(c, x, 622, 0, 1, 1, () => {
        fill(c, ink, round(0, 0, 192, 70, 10));
        fill(c, cream, round(3, 3, 186, 60, 8));
        rect(c, red, 3, 45, 186, 12);
        for (let j=0; j<9; j++) {
          const win = 9+j*19.9;
          fill(c, ink, round(win, 14, 15.3, 22, 2));
          if (j===1 || j===6) {
            stroke(c, ink, 2, round(win-2, 9, 19, 53, 1));
            rect(c, ink, win+6, 26, 2, 36);
          }
        }
        rect(c, ink, 115, 0, 37, -4);
        if (i < 3) rect(c, ink, 191, 36, 7, 14);
        for (const x of [26,52,136,162]) disc(c, ink, x,70,9);
      });
    }
    rect(c, ink, -1, 692, 1002, 46);
    rect(c, cream, 0, 697, 1000, 4);
    rect(c, red, 0, 732, 1000, 3);
    for (let i=0; i<18; i++) {
      const x = i*56;
      line(c, cream, 2.7, [[x+5,706],[x+30,726],[x+54,706]]);
    }
  }
  function street(c, f) {
    rect(c, ink, 0, 737, 1000, 264);
    for (const k of [-1,1]) {
      at(c, 500, 0, 0, k, 1, () => {
        poly(c, cream, [[21,737],[31,737],[400,1001],[351,1001]]);
        poly(c, steel, [[48,738],[57,738],[545,1001],[489,1001]]);
        for (let i=1; i<=4; i++) {
          const d=(i/4)**2, x=60+d*337;
          rect(c, ink, x, 737, 10+d*20, 12+126*d);
        }
      });
    }
    const project = u => 737 + 375 * u * u;
    for (let i=0; i<5; i++) {
      const u=(i+mod(f/30,1))/5, a=project(u), b=project(u+.095);
      const r=2+18*u*u, s=2+18*(u+.095)**2;
      poly(c, red, [[-r+500,a],[r+500,a],[s+500,b],[500-s,b]]);
    }
  }
  Motion.scenes.set('sign', (c, f, delay) => {
    rect(c, cream, 0, 0, 1000, 1000);
    disc(c, red, 497, 583, 317);
    disc(c, dots(c, '#8b161b4a', 6, 1.9), 497, 583, 317);
    for (const side of [1,-1]) {
      at(c, 500, 0, 0, side, 1, () => {
        stroke(c, ink, 4, 'M150 551Q227 607 296 539Q377 596 435 497Q490 529 528 506');
        stroke(c, ink, 2.5, 'M150 562Q227 627 296 549Q370 603 435 520Q490 549 528 537');
        for (const [x,y,w] of [[435,476,11],[296,520,8],[150,548,5]]) {
          rect(c, ink, x-w/2, y, w, 682-y);
          rect(c, ink, x-2.3*w, y+19, 4.6*w, 0.65*w);
          for (const dx of [-1,1]) rect(c, ink, x+dx*w*1.7-2, y+11, 4, 9);
        }
      });
    }
    buildings(c); street(c,f); elevated(c,f);
    for (const [x, y] of [[139,314],[842,291]]) {
      rect(c, ink, x, y, 18, 704-y); rect(c, cream, x+4, y, 2.6, 692-y);
      rect(c, ink, x-6, y+41, 30, 13);
    }
    station(c, f, delay);
  });
})();
