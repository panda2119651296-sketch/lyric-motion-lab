/* 04 · Flavor. Two forks move as rigid assemblies. On the return trip the
   second fork waits for the first. Only the flesh turns inside the rind. */
'use strict';
(() => {
  const { TAU, offer, fill, stroke, rect, disc, arc, clip, line, at, radial, dots, word, rng } = Motion;
  const cream = '#fff0c1', gold = '#ffb927', green = '#003932', black = '#062624';
  const prongs = 'M-670 -28L-343 -18Q-321 -19 -298 -48Q-277 -83 -233 -84L-46 -73L-46 -56L-241 -50Q-259 -49 -259 -39Q-259 -29 -238 -28L-37 -24L-37 -8L-235 -8Q-258 -8 -258 3Q-258 14 -237 14L-37 16L-37 32L-234 35Q-257 35 -257 46Q-257 55 -235 56L-48 61L-48 75L-232 85Q-278 86 -302 47Q-322 17 -352 18L-670 29Z';
  function fork(c) {
    at(c,0,9,0,1,1,()=>fill(c,'#ce925a',prongs));
    fill(c,cream,prongs);
    clip(c,prongs,()=>{
      fill(c,dots(c,'#915c3e88',5,2.05),
        'M-667 1Q-264 8 -277 -72L-192 -72L-219 91L-667 57Z');
      line(c,'#ffffff',3,[[-614,-14],[-358,-10]]);
    });
    line(c,green,3.8,[[-384,1],[-330,1]]);
    disc(c,green,-313,1,4);
  }
  const leaf = 'M-3 14C-28 -28 -2 -58 -8 -85C14 -68 24 -30 6 4Z';
  function stem(c,theta) {
    at(c,-126,-145,-0.59+theta,1,1,()=>{
      for (let i=0; i<5; i++) {
        at(c,0,0,TAU*i/5,(i%2)?1:1.2, i===1?1.4:1,()=>{
          fill(c,i%2?'#8fab25':'#aec32d',leaf);
          fill(c,dots(c,'#123722cc',5,2.5),leaf);
          fill(c,'#537b2c','M2 7Q17 -37 -7 -82Q1 -50 2 7Z');
        });
      }
      stroke(c,'#657420',14,'M-4 9Q14 -41 -4 -99');
      stroke(c,'#b4b62b',5,'M-7 9Q8 -38 -7 -98');
    });
  }
  // Asymmetry is fixed by specimen. Seeds are not re-rolled between frames.
  function flesh(c,index) {
    const random = rng(170+index);
    const outer = index === 0 ? '#f33721' : '#ff4426';
    disc(c,outer,0,0,201);
    disc(c,radial(c,8,-28,226,[[0,'#fc9c33'],[.44,'#fb5823'],[.91,'#e72919'],[1,'#c31815']]),0,0,190);
    const count=5;
    for (let i=0; i<count; i++) {
      const yaw=TAU*i/count+0.1*random();
      at(c,0,0,yaw,.93+.13*random(),.94+.07*random(),()=>{
        const chamber = 'M0 -27 C-17 -29 -48 -46 -76 -101 C-103 -157 -41 -171 -6 -174 C34 -178 107 -153 77 -96 C55 -56 18 -25 0 -27Z';
        fill(c,'#ff7931',chamber);
        at(c,0,2,0,.956,.955,()=> {
          fill(c,'#a51b17',chamber);
          clip(c,chamber,()=>{
            disc(c,'#cd2115',-8,-91,85,65);
            fill(c,dots(c,'#601c18b5',5,1.65),chamber);
          });
        });
        for (let j=-1;j<=1;j++) {
          const x=j*44+random()*10-4, y=-103-26*random();
          stroke(c,'#ee6925',2.2,`M0 -13Q${x*.3} -70 ${x} ${y}`);
          at(c,x,y,Math.atan2(x,-y)+.26*(random()-.5),.88+random()*.27,.84+random()*.4,()=>{
            fill(c,'#851d19','M0 25Q-19 -6 -7 -14Q18 -26 6 12Z');
            fill(c,gold,'M0 24C-9 9 -15 -9 -8 -17C4 -29 23 -15 0 24Z');
            disc(c,cream,-3,-12,3,5,.65);
          });
        }
        fill(c,'#ff9b38','M-6 -5Q-11 -40 -42 -69Q-12 -48 0 -80Q11 -48 38 -69Q6 -37 6 -4Z');
      });
    }
    disc(c,'#ffc45a',0,0,24,21);
    disc(c, dots(c,'#fff1bc7c',5,1.8),0,0,53);
    arc(c, '#ffaf4b', 7, 0,0,185);
    arc(c, '#ffdda2', 4, 0,0,196, 2.72, 5.39);
    arc(c, cream, 6.2, 0,0,189, 3.6, 4.02);
  }
  function half(c, f, index, wait) {
    const {space,tilt}=offer(f,index?wait:0);
    const side=index?-1:1;
    const x=500-side*(180+90*space), y=619-side*(62-32*space);
    const swing=Math.sin(f*TAU/240);
    const a=0.22+tilt*side+.021*swing;
    at(c,x,y,a,.925,.925,()=>{
      at(c,0,0,0,side,1,()=>fork(c));
      if (!index) stem(c,space * -.19);
      // The dark sidewall, offset cut plane and tines rotate about one pivot.
      at(c,0,0,0,.91,1,()=>{
        disc(c,'#881512',-side*32,12,205,204);
        disc(c,dots(c,'#250c15aa',5,2.1),-side*32,12,205,204);
        disc(c,'#e42316',-side*14,6,205);
        disc(c,'#852516',0,0,204);
        at(c,0,0,TAU*f/240*(index?-1:1)+index*.58,1,1,()=>flesh(c,index));
        const rim = index ? 0.08 : Math.PI;
        for (let i=0; i<3; i++) {
          const sweep = .84+i*.085;
          const phase = .28*swing + 0.38*space;
          for (const d of [-1,1]) {
            const t=rim+d*1.07+phase;
            arc(c,gold,3.6-i*.32,0,0,216+i*10,t-sweep/2,t+sweep/2);
          }
        }
      });
    });
  }
  Motion.scenes.set('share',(c,f,wait)=>{
    rect(c,green,0,0,1000,1000);
    // A few variations in the ink make a deep green field without a vignette.
    rect(c,dots(c,'#07282430',7,1.6),0,0,1000,1000);
    at(c,493,149,-.049,1,1,()=>{
      const tracking=10+offer(f).space*7;
      word(c,black,'SHARE',13,19,724,163,tracking);
      word(c,'#e94723','SHARE',7,9,724,163,tracking);
      word(c,cream,'SHARE',0,0,724,163,tracking);
    });
    half(c,f,0,wait); half(c,f,1,wait);
  });
})();
