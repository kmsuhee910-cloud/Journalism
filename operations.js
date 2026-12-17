(() => {
  'use strict';
  const clippingStory=document.querySelector('.operations-clippings-story');
  const loadStory=document.querySelector('.operations-load-story');
  if(!clippingStory||!loadStory)return;
  const clippings=Array.from(clippingStory.querySelectorAll('.operations-clipping'));
  const panels=Array.from(loadStory.querySelectorAll('.operations-panel')).map(node=>({
    area:node.querySelector('.operations-load-area'),worker:node.querySelector('.operations-worker'),
    tasks:Array.from(node.querySelectorAll('.operations-task')),layout:[]
  }));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
  let end=.35;
  const timings=panels[1].tasks.map((_,i)=>{
    const gap=.62*Math.pow(.955,i)+.12;
    const item={start:end,duration:gap*.85};end+=gap;return item;
  });
  const collage={node:clippingStory,time:0,end:2.3};
  const workload={node:loadStory,time:0,end:end+.6};
  let frame=0;
  function paint(){
    clippings.forEach((clip,i)=>{
      const fraction=clamp((collage.time-i*.58)/.48),entry=reduced.matches?1:smooth(fraction);
      clip.style.setProperty('--clip-opacity',String(fraction>0?1:0));
      clip.style.setProperty('--clip-x',`${(i%2?1:-1)*(1-entry)*65}px`);
      clip.style.setProperty('--clip-y',`${-(1-entry)*65}px`);
      clip.style.setProperty('--clip-angle',`${[-1.1,.8,-.5][i]+(1-entry)*6}deg`);
    });
    panels.forEach(panel=>{
      const phases=panel.tasks.map((_,i)=>clamp((workload.time-timings[i].start)/timings[i].duration));
      const weight=phases.reduce((sum,p)=>sum+smooth((p-.84)/.16),0);
      const scale=1-Math.min(14,weight)*.018-Math.max(0,weight-14)*.019;
      panel.worker.style.setProperty('--worker-scale',String(scale));
      const areaHeight=panel.area.clientHeight;
      const contact=areaHeight+12-panel.worker.offsetHeight*(.9*scale+.1)+28;
      const count=phases.filter(p=>p>0).length;
      const topHeight=count?panel.layout[count-1].height:0;
      const available=Math.max(0,contact-22-topHeight);
      const gaps=panel.layout.slice(0,Math.max(0,count-1)).map(item=>item.height+3);
      const natural=gaps.reduce((sum,gap)=>sum+gap,0);
      // Keep box widths and glyphs intact. Lower, older boxes take more pressure
      // by overlapping; newer boxes cover them instead of scaling the entire pile.
      if(natural>available){
        const weights=gaps.map((gap,i)=>gap*(.1+.9*Math.pow((i+1)/Math.max(1,gaps.length),2)));
        const total=weights.reduce((sum,value)=>sum+value,0);
        gaps.forEach((gap,i)=>{gaps[i]=Math.min(gap,weights[i]*available/total);});
      }
      let bottom=0;
      panel.tasks.forEach((task,i)=>{
        const p=phases[i],layout=panel.layout[i];
        const y=contact-bottom-layout.height;
        bottom+=gaps[i]??layout.height+3;
        const fall=reduced.matches?0:(1-p*p)*(areaHeight+layout.height);
        const x=(panel.area.clientWidth-layout.width)/2+layout.offset;
        task.style.visibility=p>0?'visible':'hidden';task.style.opacity=p>0?'1':'0';
        task.style.zIndex=String(i+1);
        task.style.transform=`translate(${x}px,${y-fall}px) rotate(${layout.angle+(1-p)*7}deg)`;
      });
    });
  }
  function render(){
    const height=window.innerHeight;
    // Keep the collage in normal flow, with progress determined only by its position.
    collage.time=clamp((height*.85-clippingStory.getBoundingClientRect().top)/(height*.55))*collage.end;
    workload.time=Math.max(0,Math.min(workload.end,-loadStory.getBoundingClientRect().top/height));
    paint();
  }
  function wake(){
    if(frame)return;
    frame=window.requestAnimationFrame(()=>{frame=0;render();});
  }
  function measure(){
    clippingStory.classList.add('operations-clippings-ready');loadStory.classList.add('operations-load-ready');
    // Clippings remain between the surrounding paragraphs in normal document flow.
    clippingStory.style.height='';loadStory.style.height=`${window.innerHeight*(workload.end+1.4)}px`;
    panels.forEach(panel=>{
      let bottom=0;
      panel.layout=panel.tasks.map((task,i)=>{
        const chars=Array.from(task.textContent.trim()).length;
        const words=task.textContent.trim().split(/\s+/).length;
        const width=Math.min(panel.area.clientWidth*.88,Math.max(76,38+Math.sqrt(chars)*37));
        task.style.width=`${width}px`;task.style.height='';
        task.style.paddingBlock=words===1?'16px':words>4?'13px':'10px';
        const height=task.offsetHeight;
        const layout={width,height,bottom,offset:[-18,14,-7,23,-22,6,16][i%7],angle:[-2,1.5,-.8,2.2,-1.6,.6][i%6]};
        bottom+=height+3;return layout;
      });
    });
    render();
  }
  window.addEventListener('scroll',wake,{passive:true});
  window.addEventListener('resize',measure);window.addEventListener('pageshow',measure);
  reduced.addEventListener('change',wake);document.fonts.ready.then(measure);measure();
})();

// Dialogue stays in normal document flow; controls only change its text.
(() => {
  'use strict';
  const story=document.querySelector('.operations-editor-story');
  if(!story)return;
  const pages=Array.from(story.querySelectorAll('.operations-editor-dialogue'));
  const next=story.querySelector('.operations-editor-next');
  const art=story.querySelector('.operations-art-character');
  let page=0,lastChange=0,lastScroll=window.scrollY,distance=0;
  let revealed=false,lastInput=0,armed=false;
  story.classList.add('operations-editor-pending');
  function active(){
    const rect=pages[page].getBoundingClientRect();
    return rect.top<window.innerHeight*.85&&rect.bottom>window.innerHeight*.15;
  }
  function render(){
    pages.forEach((node,i)=>{node.hidden=i!==page;});
    art.hidden=page<2;
    story.dataset.speaking=pages[page].dataset.speaker||'editor';
    story.classList.toggle('operations-duet',page>=2);
    story.classList.toggle('operations-shout',revealed&&page===2);
    next.hidden=!revealed;
    next.disabled=page===pages.length-1;
    next.setAttribute('aria-label',page===pages.length-1?'마지막 대사':'다음 대사');
  }
  function move(direction){
    const target=Math.max(0,Math.min(pages.length-1,page+direction));
    if(target===page)return;
    page=target;lastChange=Date.now();distance=0;armed=false;render();
  }
  pages.forEach(node=>node.addEventListener('click',()=>{if(revealed)move(1);}));
  next.addEventListener('click',()=>move(1));
  window.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.target.closest('input,textarea,select,[contenteditable="true"],button,a')||!revealed||!active())return;
    const forward=[' ','ArrowRight','ArrowDown'].includes(event.key);
    const back=['ArrowLeft','ArrowUp'].includes(event.key);
    if(!forward&&!back)return;
    if((forward&&page===pages.length-1)||(back&&page===0))return;
    event.preventDefault();move(forward?1:-1);
  });
  function scrollAdvance(delta){
    const now=Date.now(),idle=now-lastInput;
    lastInput=now;
    if(!active()){distance=0;return;}
    if(!revealed){
      revealed=true;lastChange=now;distance=0;armed=false;
      story.classList.remove('operations-editor-pending');render();return;
    }
    // Arrival/momentum cannot consume the first statement. Require reading
    // time and a fresh scroll gesture; clicks and keys remain immediate.
    if(now-lastChange<1800){distance=0;return;}
    if(!armed){
      if(idle<300)return;
      armed=true;distance=0;
    }
    if(Math.sign(delta)!==Math.sign(distance))distance=0;
    distance+=delta;
    if(Math.abs(distance)>=100)move(Math.sign(distance));
  }
  // Do not prevent normal page scrolling, including at the dialogue section.
  window.addEventListener('scroll',()=>{
    const delta=window.scrollY-lastScroll;lastScroll=window.scrollY;
    scrollAdvance(delta);
  },{passive:true});
  // Wheel input also works when the reader has reached the page bottom.
  window.addEventListener('wheel',event=>{
    const atBottom=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2;
    if(atBottom&&event.deltaY>0)scrollAdvance(event.deltaY);
  },{passive:true});
  render();
})();
