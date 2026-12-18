(() => {
  'use strict';
  const sequences = Array.from(document.querySelectorAll('.sequence'), section => ({
    section,
    stage: section.querySelector('.stage'),
    paragraphs: Array.from(section.querySelectorAll('p')),
    top: 0,
    unit: 1,
    cumulative: section.classList.contains('dark'),
    copy: section.querySelector('.dark-copy'),
    offsets: [],
  }));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));

  const intro=sequences.find(sequence=>sequence.section.classList.contains('intro-sequence'));
  const title=intro?.section.querySelector('.intro-title');
  const canvas=intro?.section.querySelector('.intro-title-particles');
  const context=canvas?.getContext('2d');
  let cloud=null;
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const random=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};

  const crewData=(window.INTRO_CREW_POINTS || []).filter(entry=>entry.role!=='sound');
  const crewFigures=[];
  if(intro){
    const layer=document.createElement('div');layer.className='intro-solid-crew';layer.setAttribute('aria-hidden','true');
    intro.section.querySelector('.intro-title-layer').prepend(layer);
    crewData.forEach(entry=>{
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox',entry.bounds.join(' '));
      const image=document.createElementNS('http://www.w3.org/2000/svg','image');
      image.setAttribute('href',`assets/character-${entry.role}.png`);
      image.setAttribute('width',entry.sourceSize[0]);image.setAttribute('height',entry.sourceSize[1]);
      svg.append(image);layer.append(svg);crewFigures.push(svg);
    });
  }
  function sample(surface,step=3,colored=false){
    const pixels=surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data,points=[];
    for(let y=0;y<surface.height;y+=step)for(let x=0;x<surface.width;x+=step){
      const k=(y*surface.width+x)*4;
      const gray=(pixels[k]+pixels[k+1]+pixels[k+2])/3;
      if(pixels[k+3]>90&&gray>24)points.push({x,y,gray:colored?Math.max(90,Math.round(gray)):255});
    }
    return points;
  }
  function textCloud(text,style,size,width){
    const surface=document.createElement('canvas');
    surface.width=Math.ceil(Math.max(width,window.innerWidth)+80);surface.height=Math.ceil(Math.max(600,size*3));
    const ctx=surface.getContext('2d');
    ctx.font=`${style.fontWeight} ${size}px ${style.fontFamily}`;
    ctx.fillStyle='#fff';ctx.textBaseline='middle';
    const tracked=(parseFloat(style.letterSpacing)||0)*(size/parseFloat(style.fontSize));
    const textWidth=line=>ctx.measureText(line).width+Math.max(0,[...line].length-1)*tracked;
    const rows=[];
    for(const paragraph of text.split('\n')){
      let line='';
      for(const word of paragraph.split(' ')){
        const next=line?`${line} ${word}`:word;
        if(line&&textWidth(next)>width){rows.push(line);line=word;}else line=next;
      }
      rows.push(line);
    }
    const leading=(parseFloat(style.lineHeight)/parseFloat(style.fontSize)||1.15)*size;
    rows.forEach((row,index)=>{
      let x=(surface.width-textWidth(row))/2;
      const y=surface.height/2+(index-(rows.length-1)/2)*leading;
      for(const char of row){ctx.fillText(char,x,y);x+=ctx.measureText(char).width+tracked;}
    });
    const points=sample(surface).map(p=>({...p,x:p.x-surface.width/2,y:p.y-surface.height/2}));
    return {surface,points};
  }
  function crewCloud(width,height){
    if(crewData.length!==5)return [];
    const cell=width*.94/crewData.length,maxHeight=height*.38,bottom=height*.49;
    return crewData.flatMap((entry,i)=>{
      const h=Math.min(maxHeight,cell*.94/entry.ratio),w=h*entry.ratio;
      const left=width*.03+i*cell+(cell-w)/2,top=bottom-h;
      const figure=crewFigures[i];
      Object.assign(figure.style,{left:`${left}px`,top:`${top}px`,width:`${w}px`,height:`${h}px`});
      figure.crewTop=top;figure.crewHeight=h;
      return entry.points.map(([x,y,gray])=>({x:left+x*w/1000,y:top+y*h/1000,gray}));
    });
  }
  function measureCloud(){
    if(!context)return;
    const quote=intro.paragraphs[intro.paragraphs.length-1];
    const style=getComputedStyle(quote),titleStyle=getComputedStyle(title);
    const width=intro.stage.clientWidth,height=intro.stageHeight,dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    context.setTransform(dpr,0,0,dpr,0,0);
    const source=textCloud(quote.textContent,style,parseFloat(style.fontSize)*2.2,Math.min(width*.94,quote.clientWidth*2.2));
    const destination=textCloud('학생영화,\n갈려 나가는 사람들',titleStyle,parseFloat(titleStyle.fontSize),width*.94);
    const crew=crewCloud(width,height);
    const bounds=title.getBoundingClientRect(),stageBounds=intro.stage.getBoundingClientRect();
    cloud={width,height,source,destination,crew,titleX:bounds.left-stageBounds.left+bounds.width/2,titleY:bounds.top-stageBounds.top+bounds.height/2};
  }
  function renderTitle(progress){
    if(!intro)return;
    const last=intro.paragraphs.length-1;
    const t=clamp((progress-last-.8)/6.4);
    title.style.opacity='0';
    crewFigures.forEach(figure=>figure.style.opacity='0');
    if(context&&cloud)context.clearRect(0,0,cloud.width,cloud.height);
    if(t<=0)return;
    const quote=intro.paragraphs[last];
    intro.paragraphs.forEach(p=>p.style.opacity=String(1-ease(t/.12)));
    if(reducedMotion.matches||!context||!cloud||!cloud.crew.length){
      quote.style.opacity=String(1-ease(t/.15));title.style.opacity=String(ease((t-.3)/.3));return;
    }
    quote.style.opacity='0';
    if(t>=1){title.style.opacity='1';return;}
    const {width,height,source,destination,crew,titleX,titleY}=cloud;
    const rect=quote.getBoundingClientRect(),stageRect=intro.stage.getBoundingClientRect();
    const zoom=ease(t/.12),scale=mix(1/2.2,1,zoom);
    const cx=mix(rect.left-stageRect.left+rect.width/2,width/2,zoom);
    const cy=mix(rect.top-stageRect.top+rect.height/2,height*.35,zoom);
    const dissolve=ease((t-.06)/.07),scatter=ease((t-.12)/.12),gather=ease((t-.25)/.18),solid=ease((t-.95)/.05);
    const assembled=ease((t-.41)/.04);
    const cutY=height*(.11+.38*clamp((t-.57)/.2));
    crewFigures.forEach((figure,index)=>{
      figure.style.opacity=String(assembled);
      const cut=clamp((cutY-figure.crewTop)/figure.crewHeight)*100;
      const edge=Array.from({length:13},(_,i)=>`${i*100/12}% ${Math.max(0,Math.min(100,cut+(cut>0&&cut<100?(random(index*30+i)-.5)*3:0)))}%`);
      figure.style.clipPath=`polygon(${edge.join(',')},100% 100%,0 100%)`;
    });
    if(dissolve<1){
      context.globalAlpha=1-dissolve;
      context.drawImage(source.surface,cx-source.surface.width*scale/2,cy-source.surface.height*scale/2,source.surface.width*scale,source.surface.height*scale);
    }
    const count=Math.min(16000,Math.max(source.points.length,destination.points.length,crew.length));
    for(let i=0;i<count;i++){
      const a=source.points[Math.floor(i*source.points.length/count)],c=crew[Math.floor(i*crew.length/count)],b=destination.points[Math.floor(i*destination.points.length/count)];
      if(!a||!b||!c)continue;
      const looseX=(random(i+1)-.5)*width*1.1+width/2;
      const looseY=(random(i+5001)-.5)*height*.65+height*.38;
      let x=mix(mix(cx+a.x*scale,looseX,scatter),c.x,gather);
      let y=mix(mix(cy+a.y*scale,looseY,scatter),c.y,gather);
      // Higher pixels break away first. Every released pixel falls downward.
      const rank=clamp((c.y-height*.11)/(height*.38));
      const fall=clamp((t-(.57+rank*.2))/.18);
      if(fall>0){
        const travel=fall*fall;
        x=mix(c.x,titleX+b.x,ease(fall))+Math.sin(fall*Math.PI)*(random(i+9001)-.5)*26;
        y=mix(c.y,Math.max(c.y,titleY+b.y),travel);
      }
      const gray=Math.round(mix(255,c.gray,gather)*(1-fall)+255*fall);
      context.fillStyle=`rgb(${gray},${gray},${gray})`;context.globalAlpha=dissolve*(1-solid)*(fall>0?ease(fall/.045):1-assembled);
      context.beginPath();context.arc(x,y,width<600?.8:1.15,0,Math.PI*2);context.fill();
    }
    context.globalAlpha=1;title.style.opacity=String(solid);
  }


  function render() {
    const scroll = window.scrollY;
    for (const sequence of sequences) {
      const progress = Math.max(0, (scroll - sequence.top) / sequence.unit);
      const last = sequence.paragraphs.length - 1;
      const active = Math.min(last, Math.floor(progress));
      const phase = progress - active;
      if (sequence.cumulative) {
        const previous = sequence.offsets[Math.max(0, active - 1)] || 0;
        const current = sequence.offsets[active] || 0;
        const move = clamp(phase / 0.35);
        const eased = move * move * (3 - 2 * move);
        const offset = previous + (current - previous) * eased;
        sequence.copy.style.transform = `translateY(${-offset}px)`;
      }
      sequence.paragraphs.forEach((paragraph, index) => {
        let opacity = 0;
        if (sequence.cumulative) {
          if (index < active || index === 0) opacity = 1;
          else if (index === active) opacity = reducedMotion.matches ? 1 : clamp(phase / 0.35);
        } else if (index === active) {
          const enter = index === 0 ? 1 : clamp(phase / 0.18);
          const leave = index === last ? 1 : clamp((1 - phase) / 0.18);
          opacity = reducedMotion.matches ? 1 : Math.min(enter, leave);
        }
        paragraph.style.opacity = String(opacity);
        paragraph.style.pointerEvents = opacity > 0 ? 'auto' : 'none';
      });
      if(sequence===intro)renderTitle(progress);
    }
  }

  function measure() {
    document.documentElement.classList.add('enhanced');
    for (const sequence of sequences) {
      // Expand a scene for large text / short landscape screens so copy is never clipped.
      const textHeight = Math.max(...sequence.paragraphs.map(p => p.getBoundingClientRect().height));
      sequence.stageHeight = Math.max(window.innerHeight, textHeight + 96);
      sequence.unit = sequence.stageHeight * .65;
      sequence.section.style.setProperty('--stage-height', `${sequence.stageHeight}px`);
      const scrollSteps=sequence.paragraphs.length-1+(sequence===intro?8:1);
      sequence.section.style.setProperty('--sequence-height', `${sequence.stageHeight+sequence.unit*scrollSteps}px`);
      if (sequence.cumulative) {
        const firstTop = sequence.paragraphs[0].getBoundingClientRect().top;
        sequence.offsets = sequence.paragraphs.map(paragraph => {
          const bottom = paragraph.getBoundingClientRect().bottom - firstTop;
          return Math.max(0, bottom - (sequence.stageHeight * 0.78 - window.innerHeight * 0.26));
        });
      }
    }
    for (const sequence of sequences) {
      sequence.top = sequence.section.getBoundingClientRect().top + window.scrollY;
    }
    measureCloud();
    render();
  }

  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      render();
    });
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  reducedMotion.addEventListener('change', render);
  measure();
  document.fonts.ready.then(measure);
})();
