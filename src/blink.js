/* 02 · StillWater Echo II. One I travels between two masks. */
'use strict';
(() => {
  const { eye, TAU, mix, fill, disc, arc, stroke, rect, line, clip, at, dots, rng,
    letter, word, opacity, cue } = Motion;
  const black = '#10121c', paper = '#f0ede7', blue = '#1839da', white = '#fffdf4';
  function aperture(a) {
    // Both outlines converge to the very same pair of cubics on a blink.
    const left = [50, 369], right = [956, 351], mid = [501, mix(106,493,a)];
    const outer = [[723, mix(126,487,a)], [865, mix(233,411,a)], right];
    const top = new Path2D();
    top.moveTo(...left);
    top.bezierCurveTo(165,mix(288,365,a),236,mix(62,491,a),...mid);
    top.bezierCurveTo(...outer[0], ...outer[1], ...right);
    const lens = new Path2D(top);
    lens.bezierCurveTo(865,mix(489,411,a),723,mix(641,487,a),501,mix(633,493,a));
    lens.bezierCurveTo(236,mix(624,491,a),165,mix(441,365,a),...left);
    lens.closePath();
    return { sclera:lens, edge:top, mid, outer };
  }

  function iris(c, x, y) {
    at(c, x, y, 0, 1, 1, () => {
      disc(c, black, 0, 0, 230);
      disc(c, blue, 0, 0, 210);
      const rand = rng(73);
      for (let i=0; i<146; i++) {
        const a = i / 146 * TAU;
        const edge = 168+41*rand(), start = 106+54*rand();
        const bend = 0.04*(rand()-0.5);
        const ink = i%4 === 0 ? '#bfddffaf' : '#07165fbd';
        line(c, ink, 1+rand()*4.9, [[Math.cos(a)*start, Math.sin(a)*start],
          [Math.cos(a+bend)*edge, Math.sin(a+bend)*edge]]);
      }
      disc(c, dots(c, '#03074466', 5, 2), 0, 0, 209);
      arc(c, white, 2.7, 0, 0, 208, 0.45, 2.49);
      arc(c, black, 8, 0, 0, 137);
      disc(c, black, 0, 0, 126);
      disc(c, white, -99, -100, 26);
      disc(c, white, -59, -128, 8.5);
      arc(c, white, 6, 0, 0, 181, 0.24, 0.74);
    });
  }
  function lids(c, closed) {
    const {edge, mid, outer:[p,q,r]} = aperture(closed);
    stroke(c, black, 10, edge);
    const wing = new Path2D(edge);
    wing.bezierCurveTo(q[0]-17,q[1]-35,p[0]-24,p[1]-48,mid[0],mid[1]-29);
    wing.bezierCurveTo(221,mix(14,453,closed),153,mix(281,331,closed),22,361);
    wing.closePath();
    fill(c,black,wing);
    for (let i=0; i<12; i++) {
      const t = 0.08+i*0.078, a = 1-t;
      const [x,y] = [0,1].map(k => a**3*mid[k]+3*a*a*t*p[k]+3*a*t*t*q[k]+t**3*r[k]);
      const d = mix(-1,1,closed);
      const lash = new Path2D();
      lash.moveTo(x,y-5);
      lash.quadraticCurveTo(x+18+t*21,y+37*d,x+38+t*32,y+(72-12*t)*d);
      lash.quadraticCurveTo(x+2+t*15,y+37*d,x-15,y-4);
      fill(c,black,lash);
    }
  }

  Motion.scenes.set('blink', (c, frame, reach) => {
    const { dx, dy, closed, u } = eye(frame, reach);
    const cx=500+dx, cy=355+dy;
    rect(c, paper, 0, 0, 1000, 1000);
    // Printed crescents have different spatial frequencies. The paper stays quiet.
    fill(c, dots(c,'#2a2c3885', 7,2.6),
      'M20 300Q174 30 424 23Q152 103 20 300ZM142 520Q461 828 867 501Q509 771 142 520Z');
    fill(c,blue,'M62 233Q174 24 477 32Q225 64 62 233Z');
    fill(c,black,'M561 51Q785 42 939 244Q750 75 561 51Z');
    fill(c,black,'M106 486Q219 611 315 640Q221 626 106 486Z');
    stroke(c,blue,5,'M669 637Q791 604 896 482');
    const lid=aperture(closed);
    if (closed < 0.985) {
      fill(c,white,lid.sclera);
      clip(c,lid.sclera,() => {
        fill(c,dots(c,'#0f111aaa', 6,2.45),'M42 378Q286 156 459 211T961 372V-30H40Z');
        fill(c,dots(c,'#24253870', 7,2.2),'M74 385Q487 786 933 356V655H74Z');
        iris(c,cx,cy);
      });
      stroke(c,black,10,lid.sclera);
    }
    lids(c,closed);
    // The headline never changes width. Only its middle sort leaves the forme.
    const rowY = 822;
    word(c,blue,'BL NK',500,rowY,879,223,10);
    opacity(c,u,() => rect(c,blue,441,924,118,9));
    const ix=mix(500,cx,u), iy=mix(rowY,cy,u);
    const w=mix(165,111,u), h=mix(223,151,u);
    at(c,ix,iy,-0.11*Math.sin(Math.PI*u),1,1,() => {
      letter(c, blue, 'I', 0, 0, w,h);
      // Negative ink is confined to the iris, including the incoming I.
      if (closed < 0.985) {
        c.save();
        c.rotate(0.11*Math.sin(Math.PI*u)); c.translate(-ix,-iy);
        c.clip(lid.sclera);
        c.beginPath(); c.arc(cx,cy,191,0,TAU); c.clip();
        c.translate(ix,iy); c.rotate(-0.11*Math.sin(Math.PI*u));
        letter(c,white,'I',0,0,w,h);
        c.restore();
      }
    });
    const wink = cue(146,156,162,178,frame);
    opacity(c,wink,() => {
      for (let k=-1; k<=1; k++) {
        const x = 495+120*k;
        line(c,blue,13,[[x,330],[x+32*k,330-79*wink]]);
      }
    });
  });
})();
