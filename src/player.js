/* Offline transport. The rendering clock can skip a presentation on a slow
   display, but the requested frame always resolves to the same scene. */
'use strict';
(() => {
  const { scores, render, length, fps, mod, surface } = Motion;
  const $ = id => document.getElementById(id);
  const z = (n, width = 2) => String(n).padStart(width, '0');
  const deck = [
    {
      color:'#c42720', title:'Chicago', short:'Chicago',
      zh:['翻牌上的城市', '站牌把城市名换成线路名，列车从下方穿过。去程从左往右翻，返程换另一端先动。',
          '相邻翻牌间隔', '设为 0，七格同时换字。向右拖，观察变化如何穿过整块站牌。',
          ['进站','翻面','红线','返程'], '奶油色站牌翻字，列车横穿红日下的城市。'],
      en:['A city, one flap at a time', 'A train threads through the skyline while the sign trades a city for a route. The letters flip on individual hinges, then return in reverse order.',
          'Delay between flaps', 'At zero the sign changes all at once. Drag right to send the change across the board.',
          ['Arrival','Flip','Red Line','Return'], 'A split-flap sign and an elevated train against a red sun.']
    },
    {
      color:'#203ac8', title:'StillWater Echo II', short:'StillWater',
      zh:['藏进瞳孔的 I', '从 BLINK 里借出一个 I。它跟着眼神移动，眨眼时回到原位。其余四个字母守住字距，给视线留一个落点。',
          '视线横移幅度', '把视线移回正中，再慢放一次。注意瞳孔和字母是否同时停下。',
          ['读字','借走 I','侧看','眨眼'], '蓝色眼睛里的字母 I 在眨眼时落回单词 BLINK。'],
      en:['The eye borrows an I', 'The I leaves BLINK to follow the pupil. One blink puts it back. The other four letters keep their positions so the eye knows where to land.',
          'Horizontal gaze travel', 'Centre the gaze, then play at half speed. Watch where the pupil and the letter come to rest.',
          ['Read','Borrow','Glance','Blink'], 'A cobalt eye borrows the I from BLINK and gives it back.']
    },
    {
      color:'#9e371c', title:'Borderline', short:'Borderline',
      zh:['同一条路上的两个人', '两个人在交叉处伸出手。近处的路盖住了远处的人，一条半扭转的环带把两人分到了不同的高度。',
          '第二个人的提前量', '在交叉处拖动。越过彼此之前，他们能同时看见对方多久？',
          ['伸手','弯道','错身','回转'], '夕阳前扭转的环形步道上，两位旅人在不同高度经过彼此。'],
      en:['Two people on one road', 'Both reach out. At the crossing, the near lane hides the figure on the far lane. A half twist puts the two travellers on different levels of the same road.',
          'Second runner’s lead', 'Drag at the crossing. How long do the two figures share a line of sight?',
          ['Reach','Bend','Pass','Turn'], 'Two travellers pass at different heights on a continuous twisted road.']
    },
    {
      color:'#00624f', title:'Flavor', short:'Flavor',
      zh:['两把叉子的七帧', '两半番茄像两张小唱片。左叉先动，右叉晚七帧回应。最后仍留着一道窄缝。',
          '右叉回应延迟', '先试 0 帧，再试 7 帧。同一个动作，什么时候开始像两个人？',
          ['停留','分开','回应','靠近'], '两把餐叉各托一片番茄，先后往中间靠近。'],
      en:['A seven-frame reply', 'Two slices spin like miniature records. The left fork moves first. Seven frames later the other one answers, leaving a sliver of green in between.',
          'Right fork delay', 'Compare zero with seven frames. When does a single movement start to feel like two people?',
          ['Rest','Apart','Reply','Near'], 'Two tomato slices on opposite forks approach with a slight delay.']
    }
  ];
  const texts = {
    zh: {play:'播放',pause:'暂停',prev:'上一帧',next:'下一帧',last:'上一张海报',more:'下一张海报',
         save:'导出 1080 像素 PNG',speed:'切换速度',seek:'定位帧',reset:'恢复本张的默认值',poster:'选择海报',
         mark:'跳至关键帧',lang:'Switch to English',key:'空格 播放或暂停　← → 逐帧　1–4 切换海报',
         meta:'4 张动效海报　/　4 秒循环　/　60 FPS',unit:' 帧',digits:'作品',gallery:'动效海报与播放控制'},
    en: {play:'Play',pause:'Pause',prev:'Previous frame',next:'Next frame',last:'Previous poster',more:'Next poster',
         save:'Save a 1080 px PNG',speed:'Playback speed',seek:'Seek frame',reset:'Reset this parameter',poster:'Choose poster',
         mark:'Jump to a keyframe',lang:'切换到中文',key:'Space  Play / pause   ·   ← →  Step   ·   1–4  Switch posters',
         meta:'4 POSTERS  /  4 SEC LOOPS  /  60 FPS',unit:' fr',digits:'Study',gallery:'Poster and playback controls'}
  };
  const slow = matchMedia('(prefers-reduced-motion: reduce)');
  const values = scores.map(s=>s.value);
  const speeds = [1, .5, .25];
  let lang = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  let index = Math.max(0, scores.findIndex(s => '#'+s.id === location.hash));
  let frame = 0, playing = !slow.matches, rate = 0;
  let last = null, pending = 0, running = null;

  function describe(el, str) {
    el.setAttribute('aria-label',str);
    el.title = str;
  }
  function progress(el) {
    el.style.setProperty('--pct', (100*el.value/el.max)+'%');
  }
  function paint() {
    const s=scores[index];
    render($('poster'),s.id,frame,values[index]);
    $('frame').textContent='F'+z(frame,3);
    $('seek').value=frame;
    $('seek').setAttribute('aria-valuetext','F'+z(frame,3));
    progress($('seek'));
    Array.from($('cues').children).forEach((el,i)=>{
      el.setAttribute('aria-current',String(frame===s.cues[i]));
    });
  }
  function transport() {
    const t = texts[lang], id=playing?'pause':'play';
    $('playToggle').querySelector('use').setAttribute('href','#'+id);
    describe($('playToggle'),t[id]);
    $('speed').textContent=speeds[rate]+'×';
    describe($('speed'),t.speed+' · '+speeds[rate]+'×');
  }
  function tick(now) {
    running=null;
    if (!playing || document.hidden) return;
    if (last !== null) {
      pending+=(now-last)*fps*speeds[rate]/1000;
      const step = Math.floor(pending+1e-7);
      if (step>0) {
        frame=mod(frame+step);
        pending-=step;
        paint();
      }
    }
    last=now;
    running=requestAnimationFrame(tick);
  }
  function refreshClock() {
    if (running !== null) cancelAnimationFrame(running);
    last=null; pending=0;
    running=playing && !document.hidden ? requestAnimationFrame(tick) : null;
    transport();
  }
  function toggle() { playing=!playing; refreshClock(); }
  function seek(n) {
    playing=false; frame=mod(n); refreshClock(); paint();
  }
  function parameter() {
    const unit=index===1?' px':texts[lang].unit;
    const value=values[index]+unit;
    $('knob').max=scores[index].max;
    $('knob').value=values[index];
    $('knob').setAttribute('aria-valuetext',value);
    $('value').textContent=value;
    progress($('knob'));
  }
  function name(i) {
    return lang==='zh' && i===3?'味道':deck[i].title;
  }

  // Static thumbnails do not compete with the main animation.
  const thumbs=scores.map((sheet,i)=>{
    const button=document.createElement('button');
    button.type='button'; button.className='thumb';
    const preview=surface(300);
    preview.setAttribute('aria-hidden','true');
    render(preview,sheet.id,[0,111,6,0][i]);
    const span=document.createElement('span');
    span.className='caption';
    button.append(preview,span);
    button.addEventListener('click',()=>choose(i));
    $('posters').append(button);
    return button;
  });
  function label() {
    const s=scores[index], scene=deck[index], t=texts[lang];
    const [subtitle,copy,knob,hint,cues,alt]=scene[lang];
    document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
    document.documentElement.style.setProperty('--accent',scene.color);
    document.title=name(index)+' · Lyric Motion Lab';
    $('lang').textContent=lang==='zh'?'EN':'中文';
    $('keys').textContent=t.key; $('meta').textContent=t.meta;
    $('counter').textContent=t.digits+'  '+z(index+1)+' / 04';
    $('title').textContent=name(index);
    $('title').dataset.id=s.id;
    $('technique').textContent=subtitle; $('summary').textContent=copy;
    $('knobLabel').textContent=knob; $('hint').textContent=hint;
    $('poster').setAttribute('aria-label',alt);
    $('screen').setAttribute('aria-label',t.gallery);
    $('posters').setAttribute('aria-label',t.poster);
    $('cues').setAttribute('aria-label',t.mark);
    for (const [id,what] of Object.entries({lang:'lang',prevScene:'last',nextScene:'more',
      stepBack:'prev',stepNext:'next',resetParam:'reset',seek:'seek',save:'save'})) describe($(id),t[what]);
    thumbs.forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(index===i));
      describe(el,name(i));
      const order=document.createElement('span'); order.className='caption-num'; order.textContent=z(i+1);
      el.lastChild.replaceChildren(order, lang==='zh' && i===3?'味道':deck[i].short);
    });
    $('marks').replaceChildren(); $('cues').replaceChildren();
    s.cues.forEach((n,i)=>{
      const button=document.createElement('button');
      const txt=document.createElement('span');
      txt.className='cue-frame'; txt.textContent='F'+z(n,3);
      button.type='button'; button.append(txt,cues[i]);
      button.addEventListener('click',()=>seek(n)); $('cues').append(button);
      const mark=document.createElement('i');
      mark.style.left=(n*100/(length-1))+'%';
      $('marks').append(mark);
    });
    parameter(); paint(); transport();
  }

  function choose(i,writeHash=true) {
    index=mod(i,deck.length); frame=0;
    if(writeHash) location.hash=scores[index].id;
    label(); refreshClock();
  }
  function tune(v) {
    values[index]=v;
    parameter();
    seek(scores[index].focus);
  }
  $('playToggle').onclick=toggle;
  $('stepBack').onclick=()=>seek(frame-1);
  $('stepNext').onclick=()=>seek(frame+1);
  $('prevScene').onclick=()=>choose(index-1);
  $('nextScene').onclick=()=>choose(index+1);
  $('lang').onclick=()=>{lang=lang==='zh'?'en':'zh';label()};
  $('speed').onclick=()=>{rate=(rate+1)%speeds.length; refreshClock()};
  $('knob').oninput=e=>tune(Number(e.target.value));
  $('resetParam').onclick=()=>tune(scores[index].value);
  $('seek').oninput=e=>seek(Number(e.target.value));
  $('save').onclick=()=>{
    const a=document.createElement('a');
    a.download='poster-'+scores[index].id+'-f'+z(frame,3)+'-p'+values[index]+'.png';
    a.href=$('poster').toDataURL('image/png'); a.click();
  };
  addEventListener('hashchange',()=>{
    const next=scores.findIndex(s=>'#'+s.id===location.hash);
    if (next>=0 && next!==index) choose(next,false);
  });
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey) return;
    if (e.code==='Space' && e.target.matches('input')) {
      toggle(); e.preventDefault(); return;
    }
    if (e.target.matches('input') && !/^[1-4]$/.test(e.key)) return;
    if (e.code==='Space' && e.target.matches('body,main,canvas,.thumb,#cues button')) toggle();
    else if(e.key==='ArrowLeft') seek(frame-1);
    else if(e.key==='ArrowRight') seek(frame+1);
    else if(/^[1-4]$/.test(e.key)) choose(Number(e.key)-1);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange',refreshClock);
  slow.addEventListener('change',()=>{ if(slow.matches) seek(frame); });
  label(); refreshClock();
})();
