/* 03 · Borderline. Project a continuous half-twist strip. The two long edges
   exchange places at 2π. No image is scaled into the shape of the road. */
'use strict';
(() => {
  const { TAU, mod, clamp, mix, strip, angleAt, rect, disc, arc, line, poly, fill,
    stroke, trace, at, dots, word } = Motion;
  const paper = '#ffedca', sun = '#f95a24', dark = '#301338', wine = '#762746';
  const width = 74, thick = 14, steps = 200;
  const project = ([x,y,z]) => {
    const k = 1510/(1510-z);
    return [500+x*k, 575+(y+z*0.075)*k];
  };
  function sample(u, roll) {
    const s=strip(u,roll);
    const [x,y,z]=s.p;
    const facing=([a,b,c]) => Math.sign(c*(1510-z)-a*x-b*(y+113.25));
    // Each corner is computed before the perspective divide.
    const point=(w,h) => project(s.at(w,h));
    return {
      z, n:facing(s.n), w:facing(s.w), light:s.n[1], point,
      corners:[point(-width,-thick),point(width,-thick),point(width,thick),point(-width,thick)]
    };
  }
  function ribbon(c,f) {
    const roll = 0.14*Math.sin(TAU*f/240);
    const sections=Array.from({length:steps+1},(_,i)=>sample(TAU*i/steps,roll));
    const list=[];
    for (let i=0;i<steps;i++) {
      const a=sections[i], b=sections[i+1], mid=sample(TAU*(i+.5)/steps,roll);
      const n=mid.n, w=mid.w, j=n>0?2:0, k=w>0?1:3;
      const run=(s,t)=>[a.corners[s],b.corners[s],b.corners[t],a.corners[t]];
      const side=run(k,(k+1)%4), face=run(j,j+1);
      const lift=clamp(.56-mid.light*n*.86 + mid.z/610, .05, 1);
      const tint=(d,l)=>Math.round(mix(d,l,lift));
      const color='rgb('+[tint(107,255),tint(36,226),tint(67,183)].join(',')+')';
      const rail=v=>[a.point(v,n*thick),b.point(v,n*thick)];
      list.push({z:mid.z,render(){
        // A small overprint between adjacent faces prevents hairline cracks.
        for (const [pts,col] of [[side,dark],[face,color]]) {
          const path=trace(pts,true);
          fill(c,col,path); stroke(c,col,2.25,path);
        }
        line(c, dark, 2.9, rail(width));
        line(c, dark, 2.9, rail(-width));
        line(c, lift>.38 ? sun : '#ff9758', 4, rail(0));
        if (i%4===0) {
          for (const v of [-width+10,width-10]) line(c,wine,1.8,rail(v));
        }
      }});
    }
    return {list,roll};
  }

  function pose(clock,roll) {
    const u=angleAt(clock/240);
    const s=strip(u,roll);
    const atop=t=>-t/Math.hypot(t,0.12);
    const ankle=s.at(29*atop(s.w[1]),thick*atop(s.n[1]));
    const [x,y]=project(ankle);
    return {u,x,y,z:s.p[2], scale:1510/(1510-s.p[2]), heading:clamp(s.t[0]*1.9,-1,1)};
  }
  function coat(c,color,d,reach,phase) {
    const swing = Math.cos(phase);
    const side = Math.sqrt(Math.max(0,1-d*d));
    const head = d*5;
    at(c,0,0,0.09*d,1,1,()=>{
      // Shoulder width replaces the side-on silhouette at the bends. Keep
      // the head full size while the nose crosses to the other profile.
      line(c,color,10,[[-13*side,-38],[-22*side-21*d*swing,-21],
        [-20*side+d*(12-31*swing),-11+8*swing]]);
      fill(c,color,'M-10 -49Q0 -55 12 -48Q18 -42 16 -24L20 5Q2 10 -21 3L-16 -14L-17 -36Q-17 -46 -10 -49Z');
      line(c,color,13,[[head,-63],[0,-45]]);
      disc(c,color,head,-65,12.5,14.5);
      disc(c,color,head-d*2,-72,14.6,9.6,-d*.21);
      poly(c,color,[[head+8*d,-74],[head+d*16,-61],[head,-60]]);
      poly(c,color,[[head-13*d,-67],[head-17*d,-75],[head-9*d,-72]]);
      const elbow=[side*23+d*mix(18*swing,25,reach),mix(-19,-49,reach)];
      const hand=[side*19+d*mix(12+35*swing,54,reach),mix(-21-10*swing,-72,reach)];
      line(c,color,11.5, [[13*side-7*d,-40],elbow]);
      line(c,color,8.2,[elbow,hand]);
      disc(c,color,hand[0],hand[1],4.8,5.7);
      const bagX=-17*d-9*side;
      line(c,'#e57a45',1.8,[[9*d+13*side,-44],[bagX,-13]]);
      at(c,bagX,-12,.17*d,1,1,()=>{
        rect(c,color,-9,-11,17,22);
        line(c,'#c36249',1.6,[[-7,-7],[5,-7]]);
      });
    });
  }
  function runner(c, clock, roll, color, reach) {
    const s=pose(clock,roll), k=s.scale, phase=TAU*clock/20;
    const foot = offset => {
      const q=mod(clock+offset,20);
      const strike=clock-q+3.7;
      const a=pose(strike,roll), b=pose(strike+20,roll);
      const t=clamp((q-7.4)/12.6);
      const ease=t*t*(3-2*t);
      const stance=(offset?7:-7)*Math.sqrt(Math.max(0,1-s.heading**2));
      return [(mix(a.x,b.x,ease)-s.x)/k+stance,(mix(a.y,b.y,ease)-s.y)/k-22*Math.sin(Math.PI*t)];
    };
    const feet=[foot(0),foot(10)], d=s.heading;
    const hip=-73+4*Math.cos(phase*2);
    // Keep the knee reachable on the steep far turn.
    const hy=Math.max(hip,Math.max(...feet.map(([x,y])=>y-Math.sqrt(Math.max(3600,98*98-x*x)))));
    at(c,s.x,s.y,0,k,k,() => {
      disc(c,'#54133d42',0,1,35,6);
      for (const [x,y] of feet) {
        const dy=y-hy;
        const bend=d*Math.sqrt(Math.max(0,38**2-(x*x+dy*dy)/4));
        const mx=x/2+bend*dy/Math.hypot(x,dy);
        const my=hy+dy/2-bend*x/Math.hypot(x,dy);
        line(c,color,14.6, [[0,hy-2],[mx,my]]);
        line(c,color,11.5,[[mx,my],[x,y-5]]);
        line(c,color,7.7,[[x-3*d,y-3],[x+12*d,y-3]]);
      }
      at(c,0,hy,0,1,1,()=>coat(c,color,d,reach,phase));
    });
  }
  Motion.scenes.set('loop',(c,f,lead)=>{
    rect(c,paper,0,0,1000,1000);
    disc(c,sun,500,540,326);
    disc(c,dots(c,'#9a213821',7,2.3),500,540,326);
    for (let i=0;i<3;i++) {
      arc(c,sun,2,500,540,338+i*9,-2.71,-2.16);
      arc(c,sun,2,500,540,338+i*9,-.98,-0.43);
    }
    word(c, dark, 'LOOP', 500, 125, 596, 146, 6);
    disc(c,wine,500,919,342,13);
    disc(c,dark,500,917,198,8);
    const {list,roll}=ribbon(c,f);
    const clocks=[f-16,f-16+110+lead];
    const [a,b]=clocks.map(t=>pose(t,roll));
    const reach=clamp((255-Math.abs(a.x-b.x))/175);
    clocks.forEach((t,i)=>{
      const s=i?b:a;
      // Sort the actor with the corresponding depth band. A nearer lane may
      // legitimately cover a traveller on the far side of the crossing.
      list.push({z:s.z+37+120*clamp((Math.abs(s.x-500)-210)/140),render:()=>runner(c,t,roll,i?'#571635':dark,reach)});
    });
    list.sort((a,b)=>a.z-b.z).forEach(item=>item.render());
  });
})();
