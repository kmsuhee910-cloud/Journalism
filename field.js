(() => {
  'use strict';
  const root = document.querySelector('#field-story');
  const data = window.FIELD_STORY;
  if (!root || !data) return;
  const stage = root.querySelector('.field-stage');
  const dialogue = root.querySelector('.field-dialogue');
  const speaker = root.querySelector('.field-speaker');
  const text = root.querySelector('.field-dialogue-text');
  const clock = root.querySelector('.field-clock');
  const face = root.querySelector('.clock-face');
  const heading = root.querySelector('.field-day');
  const eventText = root.querySelector('.clock-event');
  const transcript = root.querySelector('.field-accessible');
  const portrait = root.querySelector('.field-portrait');
  const portraitImage = portrait.querySelector('img');
  const pixelText = root.querySelector('.field-pixel-text');
  const dialogueScroll = root.querySelector('.field-dialogue-scroll');
  const skipStaff = document.createElement('button');
  skipStaff.type = 'button';
  skipStaff.className = 'field-skip-staff';
  skipStaff.textContent = '건너뛰기';
  skipStaff.hidden = true;
  stage.append(skipStaff);
  skipStaff.addEventListener('click', event => {
    event.stopPropagation();
    if (!['art','editor'].includes(activeEpisode)) return;
    const role = activeEpisode;
    finishEpisode();
    characters.find(character => character.dataset.role === role)?.focus?.({preventScroll:true});
  });
  const footnote = document.createElement('p');
  footnote.className = 'field-pre-note';
  footnote.textContent = '*영화 촬영 전 준비 작업';
  footnote.hidden = true;
  stage.append(footnote);
  const continuationNote=document.createElement('p');
  continuationNote.className='field-continuation-note';continuationNote.hidden=true;
  const quoteLayer=document.createElement('div');
  quoteLayer.className='field-quote-layer';quoteLayer.hidden=true;quoteLayer.setAttribute('aria-hidden','true');
  // Shuffle once per visit: scrolling back retains the same collage and order.
  const quoteOrder=data.quotes.map((_,i)=>i);
  for(let i=quoteOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[quoteOrder[i],quoteOrder[j]]=[quoteOrder[j],quoteOrder[i]];}
  const quoteLayout=data.quotes.map((quote,i)=>({
    u:Math.random(),v:Math.random(),size:Math.random(),angle:(Math.random()-.5)*19,
    order:quoteOrder.indexOf(i),length:quote.length
  }));
  const quoteCards=data.quotes.map((quote,i)=>{
    const card=document.createElement('blockquote');card.className='field-quote-card';
    card.style.zIndex=String(quoteLayout[i].order+1);
    card.textContent=quote;quoteLayer.append(card);return card;
  });
  function arrangeQuoteCards(){
    const mobile=window.innerWidth<=700;
    quoteCards.forEach((card,i)=>{
      const item=quoteLayout[i];
      const width=mobile?Math.min(68,28+item.length*.32+item.size*12):Math.min(32,10+Math.sqrt(item.length)*1.5+item.size*8);
      card.style.left=`${2+item.u*(96-width)}%`;
      card.style.setProperty('--card-width',`${width}%`);
      const layerHeight=window.innerHeight*.58;
      const cardWidth=window.innerWidth*width/100;
      const cardHeight=card.offsetHeight||Math.ceil(item.length/Math.max(10,cardWidth/(mobile?11:17)))*(mobile?18:28)+40;
      const rotationMargin=Math.sin(Math.abs(item.angle)*Math.PI/180)*cardWidth/2+12;
      const available=Math.max(0,layerHeight-cardHeight-rotationMargin*2);
      card.style.top=`${rotationMargin+item.v*available}px`;
    });
  }
  arrangeQuoteCards();
  const report=document.createElement('div');report.className='field-report';report.hidden=true;
  const closingCopy=document.createElement('div');closingCopy.className='field-closing-copy';
  const reportParagraphs=data.closing.map(copy=>{const p=document.createElement('p');p.textContent=copy;closingCopy.append(p);return p;});
  const reportQuestion=document.createElement('p');reportQuestion.className='field-report-question';
  const reportQuestionMark=document.createElement('span');reportQuestionMark.textContent=data.question;reportQuestion.append(reportQuestionMark);
  const reportLead=document.createElement('p');reportLead.className='field-report-lead';
  reportLead.textContent='학생들은 영화 제작을 위해 자신을 갈아 넣는다.';
  report.append(reportLead,closingCopy,reportQuestion);
  const finalQuestion=document.createElement('h2');finalQuestion.className='field-final-question';finalQuestion.hidden=true;
  const questionMark=document.createElement('span');questionMark.textContent=data.question;finalQuestion.append(questionMark);
  const questionCursor=document.createElement('i');questionCursor.className='field-question-cursor';
  questionCursor.setAttribute('aria-hidden','true');questionCursor.hidden=true;finalQuestion.append(questionCursor);
  stage.append(continuationNote,quoteLayer,finalQuestion);
  stage.append(report);
  const characters = Array.from(root.querySelectorAll('.field-character'));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const sceneNote=document.createElementNS(NS,'foreignObject');
  sceneNote.setAttribute('class','field-scene-note');
  sceneNote.style.visibility='hidden';
  const sceneNoteText=document.createElement('p');
  sceneNoteText.className='field-scene-note-text';
  sceneNote.append(sceneNoteText);
  root.querySelector('.field-world').append(sceneNote);
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
  const names = { art: '미술팀', editor: '편집팀' };

  // Each sentence gets its own dialogue page, with no carried-over blank lines.
  function dialoguePages(source) {
    const sentences = source.trim().match(/[^.!?…]+(?:[.!?…]+[”’]?|$)\s*/g) || [];
    return sentences.map(sentence => sentence.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean);
  }
  // Keep dates and event boundaries; add scroll intervals for long dialogue pages.
  const allSteps = data.steps.flatMap(step => {
    if (step.kind === 'dialogue' && !step.emphasis) return dialoguePages(step.text).map(text => ({...step,text}));
    if (step.kind !== 'clock') return [step];
    const pages = dialoguePages(step.text);
    const from = Math.max(step.from, data.schedules[step.schedule].startTime);
    const cuts = [];
    for (let t = 24; t < step.to; t += 24) if (t > from) cuts.push(t);
    if (step.schedule === 'edit') for (const t of [82,84,86,88,93+50/60,94]) if (t > from && t < step.to) cuts.push(t);
    const times = [from, ...new Set(cuts.sort((a,b)=>a-b)), step.to];
    while (times.length - 1 < pages.length) {
      let longest = 0;
      for (let i = 1; i < times.length - 1; i++) if (times[i+1]-times[i] > times[longest+1]-times[longest]) longest = i;
      times.splice(longest + 1, 0, (times[longest] + times[longest+1]) / 2);
    }
    const count = times.length - 1;
    const timedPages=times.slice(1).map((to,i)=>{
      let page = Math.min(pages.length-1,Math.floor(i*pages.length/count));
      if (step.schedule==='edit' && step.from===75) {
        const changed = pages.findIndex(line=>line.includes('수업을 빠지고'));
        if (changed>=0) page=times[i]<82?0:times[i]<88?changed:pages.length-1;
      }
      return {...step,from:times[i],to,text:pages[page]};
    });
    // Calendar/event boundaries belong to the clock, not additional dialogue pages.
    // Keep the full time span while showing each consecutive sentence only once.
    return timedPages.reduce((result,current)=>{
      const previous=result[result.length-1];
      if(previous && previous.text===current.text && previous.to===current.from){
        previous.to=current.to;
      }else result.push({...current});
      return result;
    },[]);
  });
  const visited = new Set();
  function updateVisitedCharacters(){
    characters.forEach(character=>{character.dataset.visited=String(visited.has(character.dataset.role));});
  }
  updateVisitedCharacters();
  const overview = {kind:'overview',focus:'',text:''};
  const episodes = {
    art: allSteps.filter(s=>s.focus==='art' && s.kind!=='focus'),
    editor: allSteps.filter(s=>s.focus==='editor' && s.kind!=='focus'),
    sound: allSteps.filter(s=>s.kind==='risk' && s.focus==='sound'),
    lighting: allSteps.filter(s=>s.kind==='risk' && s.focus==='lighting'),
    production: allSteps.filter(s=>s.kind==='risk' && s.focus==='production'),
    director: allSteps.filter(s=>s.kind==='risk' && s.focus==='duet'),
    commute: allSteps.filter(s=>s.kind==='risk' && s.focus==='commute')
  };
  const continuation = allSteps.slice(allSteps.findIndex(s=>s.kind==='field-note')).filter(s=>s.kind!=='risk');
  let steps = [overview], activeEpisode = '', returnProgress = 0;
  const unlocked = () => visited.has('art') && visited.has('editor');
  function mainSteps() { return unlocked() ? continuation : [overview]; }
  function moveTo(progress) {
    top=root.getBoundingClientRect().top+window.scrollY;
    // scrollY may be rounded to CSS/device pixels. Landing exactly on a step
    // boundary can leave floor(progress) on the previous (hidden) dialogue.
    const target=Math.ceil(top+progress*unit)+1;
    window.scrollTo({top:target,behavior:'instant'});
    if(typingClock)typingScrollY=window.scrollY;
    render(true);
  }
  function openEpisode(role) {
    render(true);
    if(activeEpisode || !episodes[role] || !['overview','field-note'].includes(steps[index]?.kind))return;
    typingClock=false;typingScrollY=null;
    returnProgress=Math.max(0,(window.scrollY-top)/unit);
    activeEpisode=role;
    steps=[overview,...episodes[role],overview];
    index=-1;
    root.style.height=`${(steps.length+1)*unit}px`;
    moveTo(1);
    dialogue.setAttribute('tabindex','-1');
    dialogue.focus({preventScroll:true});
  }
  function finishEpisode(markComplete=true) {
    typingClock=false;typingScrollY=null;
    const wasUnlocked=unlocked();
    if(markComplete)visited.add(activeEpisode);
    updateVisitedCharacters();
    activeEpisode='';steps=mainSteps();index=-1;
    root.style.height=`${(steps.length+1)*unit}px`;
    moveTo(!wasUnlocked ? 0 : Math.min(returnProgress,1.8));
  }
  let typingClock = false, typingScrollY = null;
  function advanceDialogue() {
    if(!activeEpisode || dialogue.hidden)return;
    typingClock=true;
    typingScrollY=window.scrollY;
    if(!completed) {
      text.textContent=fullText;shown=fullText;completed=true;paintDialogue();
      updateClock(steps[index]);return;
    }
    typingScrollY=top+(index+1)*unit;
    moveTo(index+1);
  }
  let unit = 1, top = 0, index = -1, frame = 0, started = 0;
  let fullText = '', shown = '', completed = false, phase = 0;
  function paintDialogue() {
    // Keep Korean glyph strokes intact; the frame and arrow retain the pixel style.
    pixelText.hidden = true;
    text.classList.remove('pixel-source');
  }
  const element = (tag, attrs = {}, content = '') => {
    const node = document.createElementNS(NS, tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (content) node.textContent = content;
    return node;
  };
  const point = (hour, radius) => {
    const angle = hour / 24 * Math.PI * 2 - Math.PI / 2;
    return [300 + Math.cos(angle)*radius,300 + Math.sin(angle)*radius];
  };
  function arc(from,to,outer=218,inner=100) {
    if (to - from < .000001) return '';
    // Two arcs avoid the coincident endpoints of a complete circle.
    if (to - from >= 24 - .000001) return arc(from,from+12,outer,inner)+' '+arc(from+12,to,outer,inner);
    const a=point(from,outer), b=point(to,outer), c=point(to,inner), d=point(from,inner);
    const large=to-from>12?1:0;
    return `M${a} A${outer} ${outer} 0 ${large} 1 ${b} L${c} A${inner} ${inner} 0 ${large} 0 ${d} Z`;
  }
  function timeLabel(hour) {
    const minutes = Math.round(hour*60)%1440;
    return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
  }
  const dayTone = (day, kind) => {
    const value = kind==='work' ? Math.max(55,255-day*50)
      : kind==='rest' ? [80,62,46,30,18][Math.min(day,4)] : [52,40,28,18,10][Math.min(day,4)];
    return `rgb(${value}, ${value}, ${value})`;
  };
  const historyVisibility = age => 1-smooth(age/24);
  const hatchId = day => day===0?'field-lunch-hatch':`field-lunch-hatch-${day}`;
  function dayPieces(from,to) {
    const pieces=[];
    for(let a=from;a<to;){const day=Math.floor(a/24),b=Math.min(to,(day+1)*24);pieces.push([a,b,day]);a=b;}
    return pieces;
  }
  function drawClock(step,t) {
    const schedule=data.schedules[step.schedule];
    const day=Math.min(schedule.days.length-1, Math.floor((t + .000001)/24));
    const deadline=step.schedule==='edit' && day>=3;
    const deadlineOpacity=deadline?smooth((t-72)/8)*(1-smooth((t-96)/10)):0;
    const deadlineStrike=deadline?smooth((t-94)/.5):0;
    // Keep the latest twenty-four hours; older intervals fade as scrolling advances time.
    const start=Math.max(schedule.startTime,t-24);
    heading.textContent=schedule.days[day];
    // A continuous day/night background, driven by the same scroll time as the schedule.
    const hourOfDay=t%24;
    const sun=hourOfDay>6&&hourOfDay<18?smooth(Math.sin((hourOfDay-6)/12*Math.PI)):0;
    const daylight=sun*smooth((t-schedule.startTime)/1.5);
    const gray=value=>`rgb(${value}, ${value}, ${value})`;
    stage.style.setProperty('--clock-sky-top',gray(Math.round(daylight*230)));
    stage.style.setProperty('--clock-sky-middle',gray(Math.round(daylight*97)));
    stage.style.setProperty('--clock-sky-bottom',gray(Math.round(daylight*24)));
    stage.style.setProperty('--clock-grain-opacity',String(daylight*.35));

    clock.style.opacity = step.schedule==='pre' ? 1-smooth((t-24.5)/.5)
      : step.schedule==='edit' ? smooth((t-schedule.startTime)/.6) : 1;
    const nodes=[];
    const markersByAngle=new Map();
    for (const marker of schedule.markers) {
      if(marker[0]>=start-.000001 && marker[0]<=t+.000001) markersByAngle.set(marker[0]%24,marker);
    }
    const importantHours=new Set(markersByAngle.keys());
    const defs=element('defs');
    for(let d=0;d<schedule.days.length;d++) {
      const pattern=element('pattern',{id:hatchId(d),width:9,height:9,patternUnits:'userSpaceOnUse',patternTransform:'rotate(40)'});
      pattern.append(element('rect',{width:9,height:9,fill:dayTone(d,'work')}),element('path',{d:'M0 0V9',stroke:d>=3?'#e5e5e5':'#292929','stroke-width':3}));
      defs.append(pattern);
    }
    for(const [filterId,seed] of [['clock-dither',37],['clock-tone-dither',71]]) {
    const dither=element('filter',{id:filterId,filterUnits:'userSpaceOnUse',x:0,y:0,width:600,height:600,'color-interpolation-filters':'sRGB'});
    dither.append(element('feTurbulence',{type:'fractalNoise',baseFrequency:.92,numOctaves:1,seed,result:'noise'}),element('feColorMatrix',{in:'noise',type:'saturate',values:0}));
    const spreadNoise=element('feComponentTransfer');
    for(const channel of ['R','G','B'])spreadNoise.append(element(`feFunc${channel}`,{type:'linear',slope:2.6,intercept:-.8}));
    spreadNoise.append(element('feFuncA',{type:'linear',slope:0,intercept:1}));dither.append(spreadNoise);
    const boundedNoise=element('feComponentTransfer',{result:'threshold'});
    for(const channel of ['R','G','B'])boundedNoise.append(element(`feFunc${channel}`,{type:'linear',slope:.98,intercept:.01}));
    dither.append(boundedNoise,element('feComposite',{in:'SourceGraphic',in2:'threshold',operator:'arithmetic',k1:0,k2:1,k3:-1,k4:.5}));
    const dots=element('feComponentTransfer');
    for(const channel of ['R','G','B'])dots.append(element(`feFunc${channel}`,{type:'discrete',tableValues:'0 1'}));
    dots.append(element('feFuncA',{type:'linear',slope:0,intercept:1}));dither.append(dots);defs.append(dither);
    }
    const historyMask=element('mask',{id:'clock-history-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:600,height:600,'mask-type':'luminance',filter:'url(#clock-dither)'});
    for(let i=0;i<288;i++) {
      const age=i/12, value=Math.round(255*historyVisibility(age+1/24));
      historyMask.append(element('path',{d:arc(t-age-1/12,t-age+.001,220,98),fill:`rgb(${value}, ${value}, ${value})`}));
    }
    defs.append(historyMask);
    nodes.push(defs);
    const history=element('g',{mask:'url(#clock-history-mask)','class':'clock-history'});
    nodes.push(history);
    // Each slice retains its original day's tone while it fades into the past.
    for(const [a,b,d] of dayPieces(start,t)) history.append(element('path',{d:arc(a,b,148),fill:dayTone(d,'gap'),'data-kind':'gap','data-day':d}));
    const continuousSegments=[];
    for(const segment of schedule.segments) {
      const previous=continuousSegments.at(-1);
      if(previous&&previous[1]===segment[0]&&previous[2]===segment[2]&&previous[3]===segment[3]) previous[1]=segment[1];
      else continuousSegments.push([...segment]);
    }
    for(const [from,to,label,type] of continuousSegments) {
      const a=Math.max(from,start), b=Math.min(to,t);
      if(b<=a)continue;
      const work=['work','class','hatch','cancel-class'].includes(type);
      const changed=type==='hatch'||type==='cancel-class';
      const outer=work?218:148, kind=work?'work':'rest';
      let cursor=a;
      const fillPiece=(left,right,fill,attrs={})=>{
        if(right<=left)return;
        history.append(element('path',{d:arc(left,right,outer),fill,'data-kind':type,'data-from':left,'data-to':right,...attrs}));
      };
      const fillDays=(left,right)=>{
        for(const [l,r,d] of dayPieces(left,right)) fillPiece(l,r,changed?`url(#${hatchId(d)})`:dayTone(d,kind),{'data-day':d});
      };
      for(let midnight=(Math.floor(from/24)+1)*24;midnight<to;midnight+=24) {
        const spread=Math.min(1,(midnight-from)/2,(to-midnight)/2);
        const left=Math.max(a,midnight-spread), right=Math.min(b,midnight+spread);
        if(right<=left)continue;
        fillDays(cursor,left);
        const id=`clock-midnight-${from}-${midnight}`;
        // Use inner-rim endpoints so both edges meet the solid tones without seams.
        const p1=point(midnight-spread,100),p2=point(midnight+spread,100);
        const gradient=element('linearGradient',{id,gradientUnits:'userSpaceOnUse',x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1]});
        gradient.append(element('stop',{offset:'0%','stop-color':'#000'}),element('stop',{offset:'100%','stop-color':'#fff'}));
        const mix=element('mask',{id:`${id}-dots`,maskUnits:'userSpaceOnUse',x:0,y:0,width:600,height:600,'mask-type':'luminance',filter:'url(#clock-tone-dither)'});
        mix.append(element('rect',{x:0,y:0,width:600,height:600,fill:`url(#${id})`}));
        defs.append(gradient,mix);
        // Mix the two actual day tones point by point; do not add a noise-colored layer.
        fillPiece(left,right,dayTone(midnight/24-1,kind),{'data-midnight':midnight});
        history.append(element('path',{d:arc(left,right,outer),fill:dayTone(midnight/24,kind),mask:`url(#${id}-dots)`,'class':'clock-tone-dots'}));
        if(changed){
          const pattern=element('pattern',{id:`${id}-hatch`,width:9,height:9,patternUnits:'userSpaceOnUse',patternTransform:'rotate(40)'});
          pattern.append(element('path',{d:'M0 0V9',stroke:'#777','stroke-width':3}));defs.append(pattern);
          history.append(element('path',{d:arc(left,right,outer),fill:`url(#${id}-hatch)`}));
        }
        cursor=right;
      }
      fillDays(cursor,b);
      // Dividers mark actual activity changes, never an arbitrary date boundary.
      for(const edge of [from,to]) if(edge>=start&&edge<=t){
        const p1=point(edge,100),p2=point(edge,outer);
        history.append(element('line',{x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1],stroke:'#000','stroke-width':1,'class':'clock-activity-divider','data-hour':edge}));
      }
      if (b-a >= (work?1:1.5)) {
        const displayedLabel=step.schedule==='art'&&from===5.5&&to===12&&(step.from??t)>=10?'미술 세팅 후 촬영':label;
        const p=point((a+b)/2,work?162:124);
        const short=type==='cancel-class'?'편집':type==='hatch'?'소품 작업':displayedLabel==='피드백 후 편집'?'편집':displayedLabel;
        const lines=type==='cancel-class'?['수업','편집']:short==='미술 세팅 후 촬영'?['미술 세팅','후 촬영']:short.split('\n');
        const fontSize=lines.length>1?16:18;
        const lineHeight=22;
        const width=Math.max(...lines.map(line=>line.length))*fontSize, height=lineHeight*lines.length, outer=work?218:148;
        const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,y])=>[p[0]+x*width/2,p[1]+y*height/2]);
        const fits=corners.every(([x,y])=>{
          const r=Math.hypot(x-300,y-300);
          let hour=(Math.atan2(y-300,x-300)+Math.PI/2)*12/Math.PI;
          hour+=Math.round(((a+b)/2-hour)/24)*24;
          return r>=104&&r<=outer-4&&hour>=a+.05&&hour<=b-.05;
        });
        const touchesTick=[...importantHours].some(hour=>{
          for(let r=100;r<=237;r+=4){const q=point(hour,r);if(Math.abs(q[0]-p[0])<width/2+4&&Math.abs(q[1]-p[1])<height/2+4)return true;}
          return false;
        });
        if(fits&&!touchesTick) {
          const labelNode=element('text',{x:p[0],y:p[1],fill:work&&Math.floor((a+b)/2/24)<3?'#111':'#fff','font-size':fontSize,'text-anchor':'middle','class':'clock-segment-label'});
          if(lines.length===1)labelNode.textContent=short;
          else lines.forEach((line,i)=>labelNode.append(element('tspan',{x:p[0],y:p[1]+(i-(lines.length-1)/2)*lineHeight,opacity:type==='cancel-class'&&i===1?smooth((t-from)/.5):1},line)));
          if(type==='cancel-class') {
            const amount=smooth((t-from)/.5), y=p[1]-lineHeight/2-5;
            history.append(element('line',{x1:p[0]-fontSize,y1:y,x2:p[0]-fontSize+fontSize*2*amount,y2:y,stroke:'#111','stroke-width':2,'class':'clock-segment-strike','data-progress':amount}));
          }
          history.append(labelNode);
        }
      }
    }
    // Extend important ticks when their time is reached; reverse on upward scroll.
    for(let h=0;h<24;h+=.5) {
      const whole=Number.isInteger(h), reached=markersByAngle.get(h);
      const isDeadline=deadline&&h===22;
      const growth=reached?(motion.matches?1:smooth((t-reached[0])/.25)):0;
      const a=point(h,226-126*growth), b=point(h,whole||reached?237:231);
      nodes.push(element('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:reached?'#888':'#aaa','stroke-width':reached?1:whole?3:1,'class':reached?'clock-important-line':'clock-tick','data-hour':h,'data-growth':growth}));
      if(isDeadline){
        const start=point(h,100),end=point(h,237);
        nodes.push(element('line',{x1:start[0],y1:start[1],x2:end[0],y2:end[1],stroke:'#ff5353','stroke-width':1,opacity:deadlineOpacity,'class':'clock-deadline-line','data-hour':h}));
      }
      if(whole && h%2===0){const p=point(h,260);nodes.push(element('text',{x:p[0],y:p[1],fill:'#ccc','font-size':22,'class':'clock-number','text-anchor':'middle'},h===0?'24':String(h)));}
    }
    // Keep labels on the same radius as their tick, never on bent leader lines.
    for(const [hour,label,cancelled] of markersByAngle.values()) {
      const p=point(hour,298);
      const angle=(hour%24)*15-90;
      const flip=angle>90;
      const group=element('g',{transform:`translate(${p}) rotate(${flip?angle-180:angle})`,'class':'clock-marker','data-hour':hour,opacity:historyVisibility(t-hour)});
      const anchor=flip?'end':'start';
      const lines=label.split(' ');
      const entries=cancelled?[cancelled,...lines]:lines;
      const firstY=-(entries.length-1)*12;
      const amount=cancelled?(motion.matches?1:smooth((t-hour)/.5)):1;
      entries.forEach((line,i)=>{
        const y=firstY+i*24;
        const old=cancelled&&i===0;
        group.append(element('text',{x:0,y,fill:'#eee','font-size':20,'text-anchor':anchor,'class':'clock-marker-label',opacity:!old&&cancelled?amount:1},line));
        if(old) {
          const width=line.length*20;
          const x=flip?-width:0;
          group.append(element('line',{x1:x,y1:y,x2:x+width*amount,y2:y,stroke:'#eee','stroke-width':2.5,'class':'clock-cancel-strike','data-progress':amount}));
        }
      });
      nodes.push(group);
    }
    if(deadline) {
      const p=point(22,298);
      const marker=element('g',{transform:`translate(${p}) rotate(60)`,'class':'clock-deadline-marker','data-hour':94,opacity:deadlineOpacity});
      // Deadline stays at 22:00; submission has its separate 10:00 position.
      marker.append(element('text',{x:0,y:0,fill:'#ff5353','font-size':20,'text-anchor':'end','class':'clock-marker-label'},'데드라인'));
      marker.append(element('line',{x1:-80,y1:-6,x2:-80+80*deadlineStrike,y2:-6,stroke:'#ff5353','stroke-width':2.5,'class':'clock-deadline-strike','data-progress':deadlineStrike}));
      nodes.push(marker);
    }
    eventText.hidden=!deadline;
    eventText.style.opacity=deadlineOpacity;
    eventText.textContent=deadline?'오후 10시: 데드라인':'';
    eventText.style.setProperty('--deadline-strike',String(deadlineStrike));
    face.replaceChildren(...nodes);
    face.setAttribute('aria-label',`${schedule.days[day]} ${timeLabel(t)}. ${schedule.segments.filter(s=>s[0]<=t&&s[1]>t).map(s=>s[2]).join(', ')}`);
  }
  // Keep every supplied line available for assistive technology and printing.
  for (const step of [...data.steps,...data.closing.map(text=>({text}))]) if(step.text) {
    const h=document.createElement('h3');h.textContent=names[step.focus] || '학생 영화 현장의 팀';
    const p=document.createElement('p');p.textContent=step.text;
    transcript.append(h,p);
  }
  for(const [id,schedule] of Object.entries(data.schedules)) {
    const h=document.createElement('h3');h.textContent=id==='art'?'미술 일과':id==='pre'?'편집팀 프리 프로덕션 일과':'편집팀 촬영·편집 일과';transcript.append(h);
    for(const [hour,label] of schedule.events) {
      const p=document.createElement('p');p.textContent=`${schedule.days[Math.min(schedule.days.length-1,Math.floor(hour/24))]} ${timeLabel(hour)} ${label}`;transcript.append(p);
    }
  }
  dialogue.setAttribute('aria-hidden','true');
  function type(now) {
    frame=0;
    if(!fullText || completed)return;
    const count=motion.matches||(!typingClock && phase>=.18) ? fullText.length : Math.floor((now-started)/28);
    const next=Array.from(fullText).slice(0,count).join('');
    if(next!==shown){text.textContent=next;shown=next;paintDialogue();}
    completed=next===fullText;
    if(typingClock)updateClock(steps[index]);
    if(!completed)frame=window.requestAnimationFrame(type);
  }
  function updateClock(step) {
    if(!step || step.kind!=='clock')return;
    const fraction=typingClock
      ? (fullText ? Array.from(shown).length/Array.from(fullText).length : 0)
      : clamp((phase-.06)/.82);
    drawClock(step,step.beforeStart?step.from-.00001:step.from+(step.to-step.from)*fraction);
    positionDayHeading();
  }
  function render(force = false) {
    // Earlier scroll scenes can change height after fonts or images finish loading.
    top = root.getBoundingClientRect().top + window.scrollY;
    if (!force && window.scrollY < top - window.innerHeight * .2) return;
    let progress=Math.max(0,(window.scrollY-top)/unit);
    if(activeEpisode && progress<.9){finishEpisode(false);return;}
    if(activeEpisode && progress>=steps.length-1){finishEpisode();return;}
    if(!activeEpisode && !unlocked() && progress>.5){
      window.scrollTo({top:top+unit*.5,behavior:'instant'});progress=.5;
    }
    const next=Math.min(steps.length-1,Math.floor(progress));phase=progress-next;
    const step=steps[next];
    if(next!==index) {
      const backwards=next<index;
      index=next;
      root.dataset.focus=step.focus || '';
      root.dataset.chapter=step.kind;
      root.dataset.speaking=step.focus==='duet'?(step.speaker==='미술팀'?'art':'director'):'';
      root.dataset.mode=step.kind==='clock'?'clock':step.kind==='intro'?'intro':'scene';
      portrait.hidden = step.kind !== 'clock';
      if (!portrait.hidden) portraitImage.src = `assets/character-${step.focus}.png`;
      clock.hidden=step.kind!=='clock';
      dialogue.hidden=!step.text || !['dialogue','clock','risk'].includes(step.kind);
      skipStaff.hidden=dialogue.hidden || !['art','editor'].includes(activeEpisode);
      if(!skipStaff.hidden)skipStaff.setAttribute('aria-label',`${names[activeEpisode]} 파트 전체 건너뛰기`);
      dialogue.setAttribute('aria-hidden',String(dialogue.hidden));
      footnote.hidden=!(step.focus==='art' && step.text.includes('프리*'));
      speaker.textContent=step.speaker||names[step.focus]||'';
      text.classList.toggle('is-emphasis',!!step.emphasis);
      const line = dialogue.hidden ? '' : step.text || '';
      if(fullText!==line || typingClock) {
        fullText=line;completed=false;shown='';started=performance.now();
        text.textContent='';
        pixelText.hidden = true;
        dialogueScroll.scrollTop = 0;
        if(backwards || motion.matches){text.textContent=fullText;shown=fullText;completed=true;}
        if (!dialogue.hidden) paintDialogue();
      }
    }
    if(fullText&&!completed&&!frame)frame=window.requestAnimationFrame(type);
    updateClock(step);
    renderContinuation(step);
    const selectable=!activeEpisode && ['overview','field-note'].includes(step.kind);
    root.dataset.selectable=String(selectable);
    for(const character of selectableCharacters) {
      character.setAttribute('tabindex',selectable?'0':'-1');
      character.setAttribute('aria-disabled',String(!selectable));
    }
  }
  function renderContinuation(step) {
    const rewriting=['question-unhighlight','question-erase','question-retype','question-finish'].includes(step.kind);
    root.dataset.rewriting=String(rewriting);
    questionCursor.hidden=!rewriting||step.kind==='question-unhighlight';
    questionMark.textContent=data.question;
    finalQuestion.style.color='';
    const questionPhase=['question-highlight','question-hold','question-grow'].includes(step.kind);
    const inReport=step.kind==='quote-intro'||step.kind==='quote-flow'||step.kind==='report-scroll'||questionPhase;
    report.hidden=!inReport;
    continuationNote.hidden=true;
    if(inReport)continuationNote.textContent='학생들은 영화 제작을 위해 자신을 갈아 넣는다.';
    const returning=false;
    sceneNote.style.visibility=step.kind==='field-note'||returning?'visible':'hidden';
    if(step.kind==='field-note'||returning)sceneNoteText.textContent=returning?data.steps.find(s=>s.kind==='field-note').text:step.text;
    const flow=step.kind==='quote-flow'?step.quoteIndex+clamp(phase)*4:step.kind==='report-scroll'||questionPhase?data.quotes.length:0;
    quoteLayer.hidden=!(step.kind==='quote-flow'||step.kind==='report-scroll'||questionPhase);
    if(!quoteLayer.hidden)quoteCards.forEach((card,i)=>{
      const appear=clamp((flow-quoteLayout[i].order)/.16);
      card.style.transform=`rotate(${quoteLayout[i].angle}deg) scale(${1.18-.18*smooth(appear)})`;
      card.style.opacity=String(appear);
      card.style.visibility=appear>0?'visible':'hidden';
    });
    const grow=step.kind==='question-grow'?smooth((phase-.3)/.55):0;
    const fade=step.kind==='question-grow'?1-smooth(phase/.3):1;
    const reveal=clamp((flow-(data.quotes.length-1.5))/.8);
    const reportVisible=inReport&&reveal>0;
    const returningFromCommute=false;
    if(returningFromCommute||(inReport&&!reportVisible)){
      sceneNote.style.visibility='visible';
      sceneNoteText.textContent='학생들은 영화 제작을 위해 자신을 갈아 넣는다.';
    }
    report.hidden=!reportVisible;
    closingCopy.hidden=!reportVisible;
    closingCopy.style.opacity=String(fade*reveal);
    continuationNote.style.opacity=String(fade);
    continuationNote.style.visibility=inReport&&!reportVisible?'visible':'hidden';
    root.style.setProperty('--panorama-scroll-y','0px');
    if(reportVisible){
      const startY=window.innerHeight*(window.innerWidth<=700?.54:.66);
      const questionOffset=reportQuestion.offsetTop||report.offsetHeight||window.innerHeight*.8;
      const distance=Math.max(0,startY+questionOffset+(reportQuestion.offsetHeight||0)/2-window.innerHeight*.5);
      const scrollProgress=step.kind==='report-scroll'?clamp((step.reportIndex+clamp(phase))/2):questionPhase?1:0;
      const shift=distance*scrollProgress;
      // Use the sticky stage's coordinates: no document-scroll compensation,
      // which otherwise briefly fights the browser's native scrolling.
      report.style.top=`${startY}px`;
      report.style.transform=`translate3d(-50%,${-shift}px,0)`;
      root.style.setProperty('--panorama-scroll-y',`${-shift}px`);
      reportLead.style.visibility='visible';
      reportLead.style.opacity=String(fade);
    }
    reportParagraphs.forEach(p=>{
      p.style.opacity='1';p.style.visibility=reportVisible?'visible':'hidden';
    });
    reportQuestion.style.opacity=String(reveal);
    reportQuestion.style.visibility=step.kind==='question-grow'||!reportVisible?'hidden':'visible';
    const highlight=step.kind==='question-highlight'?clamp(phase/.65):['question-hold','question-grow'].includes(step.kind)?1:0;
    reportQuestion.style.setProperty('--question-highlight',String(highlight));
    finalQuestion.hidden=step.kind!=='question-grow';
    if(!finalQuestion.hidden){
      const rect=reportQuestion.getBoundingClientRect();
      const origin=rect.height?rect.top-stage.getBoundingClientRect().top+rect.height/2:window.innerHeight*.5;
      finalQuestion.style.setProperty('--question-highlight','1');
      finalQuestion.style.top=`${origin+(window.innerHeight*.5-origin)*grow}px`;
      const small=window.innerWidth<=700?16:Math.min(24,Math.max(18,window.innerWidth*.016));
      const large=Math.min(52,Math.max(28,window.innerWidth*.033));
      finalQuestion.style.fontSize=`${small+(large-small)*grow}px`;
    }
    if(rewriting){
      finalQuestion.hidden=false;
      finalQuestion.style.top='50%';
      finalQuestion.style.fontSize=`${Math.min(52,Math.max(28,window.innerWidth*.033))}px`;
      const erasing=step.kind==='question-erase';
      const erased=erasing?clamp((phase-.05)/.83):['question-retype','question-finish'].includes(step.kind)?1:0;
      const shade=Math.round(255*smooth(erased));
      root.style.setProperty('--rewrite-shade',String(shade));
      finalQuestion.style.color=shade>=118?'#111':'#fff';
      finalQuestion.style.setProperty('--question-highlight',String(step.kind==='question-unhighlight'?1-smooth(phase/.65):0));
      if(erasing){
        const letters=Array.from(data.question);
        const remaining=letters.length-Math.floor((letters.length-3)*erased);
        questionMark.textContent=letters.slice(0,remaining).join('');
      } else if(step.kind==='question-retype'){
        const suffix=Array.from(data.rewrittenQuestion.slice(3));
        questionMark.textContent='무엇이'+suffix.slice(0,Math.floor(suffix.length*clamp((phase-.08)/.77))).join('');
      } else if(step.kind==='question-finish')questionMark.textContent=data.rewrittenQuestion;
    }
    if(step.kind==='risk'){
      const positions={sound:[280,330,2.8],lighting:[500,330,2.8],production:[1310,330,2.8],duet:[780,330,2.6],commute:[1310,330,2.8]};
      const [x,y,scale]=positions[step.focus];
      const panoramaHeight=window.innerHeight*(window.innerWidth<=700?.4:.58);
      const sceneScale=Math.min((stage.clientWidth||window.innerWidth)/1600,panoramaHeight/650);
      const insetY=(panoramaHeight-650*sceneScale)/2;
      const center=(window.innerHeight*.46-window.innerHeight*.08-insetY)/sceneScale;
      root.style.setProperty('--risk-x',`${800-x*scale}px`);
      root.style.setProperty('--risk-y',`${center-y*scale}px`);
      root.style.setProperty('--risk-scale',String(scale));
    }
  }
  function positionDayHeading() {
    if(clock.hidden)return;
    const box=face.getBoundingClientRect(), title=heading.getBoundingClientRect();
    if(!box.width||!box.height||!title.height)return;
    const size=Math.min(box.width,box.height);
    const graphTop=box.top+(box.height-size)/2+size*(192/820);
    const naturalBottom=clock.getBoundingClientRect().top+heading.offsetTop+heading.offsetHeight;
    heading.style.transform=`translateY(${Math.max(0,(graphTop-naturalBottom)/2-32)}px)`;
  }
  function measure() {
    arrangeQuoteCards();
    unit=Math.max(window.innerHeight,window.innerWidth<=700?780:720);
    root.classList.add('field-ready');
    root.style.height=`${(steps.length+1)*unit}px`;
    root.style.setProperty('--field-height',`${window.innerHeight}px`);
    // Center the character itself in the viewport; the dialogue may overlap its legs.
    const panoramaHeight=window.innerHeight*(window.innerWidth<=700?.4:.58);
    const sceneScale=Math.min((stage.clientWidth||window.innerWidth)/1600,panoramaHeight/650);
    const insetY=(panoramaHeight-650*sceneScale)/2;
    const characterCenter=(window.innerHeight*.5-window.innerHeight*.08-insetY)/sceneScale;
    root.style.setProperty('--field-focus-y',`${characterCenter-318*2.8}px`);
    // Anchor the explanation inside the same world as the characters, so it
    // scales and moves with the camera instead of following the viewport.
    const mobile=window.innerWidth<=700;
    const noteWidth=Math.min(900,window.innerWidth*.88)/sceneScale;
    sceneNote.setAttribute('x',String(800-noteWidth/2));
    sceneNote.setAttribute('y',String((window.innerHeight*(mobile?.54:.66)-window.innerHeight*.08-insetY)/sceneScale));
    sceneNote.setAttribute('width',String(noteWidth));
    sceneNote.setAttribute('height',String(window.innerHeight*.5/sceneScale));
    sceneNoteText.style.fontSize=`${(mobile?16:Math.min(24,Math.max(18,window.innerWidth*.016)))/sceneScale}px`;

    top=root.getBoundingClientRect().top+window.scrollY;
    render();
    if (!dialogue.hidden) paintDialogue();
    positionDayHeading();
  }
  const commute=root.querySelector('.field-commute');
  if(commute)commute.dataset.role='commute';
  const selectableCharacters=commute?[...characters,commute]:characters;
  const labels={art:'미술팀',editor:'편집팀',director:'연출팀',sound:'음향팀',lighting:'조명팀',production:'제작팀',commute:'퇴근길 운전'};
  for(const character of selectableCharacters) {
    character.setAttribute('role','button');
    character.setAttribute('aria-label',`${labels[character.dataset.role]} 이야기 보기`);
    character.addEventListener('click',event=>{
      event.stopPropagation();
      if(activeEpisode)advanceDialogue();else openEpisode(character.dataset.role);
    });
    character.addEventListener('keydown',event=>{
      if(activeEpisode)return;
      if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openEpisode(character.dataset.role);}
    });
  }
  // Some browsers miss filtered SVG hit areas. Also resolve scene clicks from
  // the visible character bounds, without adding a layer over the dialogue.
  stage.addEventListener('click', event => {
    if(event.target.closest?.('button,a,input,textarea,.field-dialogue'))return;
    if(activeEpisode){advanceDialogue();return;}
    render(true);
    if(root.dataset.selectable!=='true')return;
    let nearest=null, distance=Infinity;
    for(const character of characters) {
      const image=character.querySelector('image');
      const box=image.getBoundingClientRect();
      if(!box.width || !box.height || event.clientX<box.left || event.clientX>box.right ||
         event.clientY<box.top || event.clientY>box.bottom)continue;
      const dx=Math.abs(event.clientX-(box.left+box.width/2));
      if(dx<distance){nearest=character;distance=dx;}
    }
    if(nearest)openEpisode(nearest.dataset.role);
  });
  dialogue.addEventListener('click',advanceDialogue);
  window.addEventListener('keydown',event=>{
    if(!activeEpisode || window.scrollY<top || window.scrollY>top+steps.length*unit)return;
    if(event.target?.closest?.('input,textarea,select,button,a,[contenteditable="true"]'))return;
    if([' ','ArrowRight','ArrowDown'].includes(event.key)){
      event.preventDefault();if(!event.repeat)advanceDialogue();
    }
  });
  let queued=false;
  window.addEventListener('scroll',()=>{
    if(typingClock && Math.abs(window.scrollY-typingScrollY)>1){typingClock=false;typingScrollY=null;}
    if(!queued){queued=true;window.requestAnimationFrame(()=>{queued=false;render();});}},{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('pageshow',measure);
  motion.addEventListener('change',render);
  measure();
  document.fonts.ready.then(measure);
})();
