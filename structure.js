(() => {
  'use strict';
  const diagram=document.querySelector('.structure-network');
  if(diagram){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        diagram.classList.add('is-connected');observer.unobserve(diagram);
      }
    },{threshold:.35});
    observer.observe(diagram);
  }
  const story=document.querySelector('.structure-conversation');
  if(!story)return;
  const box=story.querySelector('.structure-dialogue');
  const speaker=story.querySelector('.field-speaker');
  const text=story.querySelector('.structure-dialogue-text');
  const next=story.querySelector('.structure-next');
  const lines=[
    ['senior','선배','나 진짜 너무너무너무 사람이 부족한데 한 번만 도와줄 수 있니..?'],
    ['director','연출','…….'],
    ['senior','선배','응..? 제발.. 맛있는 거 사줄게'],
    ['director','연출','………..'],
    ['senior','선배','아..알겠어… 바쁘지ㅠ'],
    ['director','연출','아! 할게요!ㅎㅎ..'],
    ['senior','선배','진짜 정말 고마워!! 내가 너 작품에는 꼭 간다!!']
  ];
  let index=0,changed=performance.now(),wheelAt=0,arrived=false;
  function visible(){const r=box.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}
  function render(){
    story.dataset.speaking=lines[index][0];
    speaker.textContent=lines[index][1];text.textContent=lines[index][2];
    next.disabled=index===lines.length-1;
    next.setAttribute('aria-label',next.disabled?'마지막 대사':'다음 대사');
  }
  function move(direction){
    const target=Math.max(0,Math.min(lines.length-1,index+direction));
    if(target===index)return;
    index=target;changed=performance.now();render();
  }
  box.addEventListener('click',event=>{if(!event.target.closest('button'))move(1);});
  next.addEventListener('click',()=>move(1));
  window.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.repeat||event.ctrlKey||event.metaKey||event.altKey||!visible())return;
    if(event.target.closest('input,textarea,select,a,[contenteditable="true"]'))return;
    if(event.target.closest('button')&&event.target!==next)return;
    if([' ','ArrowRight','ArrowDown'].includes(event.key)){
      if(index===lines.length-1)return;
      event.preventDefault();move(1);
    }else if(['ArrowLeft','ArrowUp'].includes(event.key)&&index>0){event.preventDefault();move(-1);}
  });
  // Keep the article in normal flow. Arrival and wheel momentum cannot skip a line.
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)&&!arrived){arrived=true;changed=performance.now();}
  },{threshold:1});observer.observe(box);
  story.addEventListener('wheel',event=>{
    const now=performance.now(),idle=now-wheelAt;wheelAt=now;
    if(!visible()||!arrived||now-changed<1400||idle<250||Math.abs(event.deltaY)<8)return;
    move(event.deltaY>0?1:-1);
  },{passive:true});
  render();
})();
