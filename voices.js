(() => {
  'use strict';
  const root=document.querySelector('.voices-section');
  if(!root)return;
  const track=root.querySelector('.voices-track');
  const cards=Array.from(root.querySelectorAll('.voices-card'));
  let current=1,drag=null,lastWheel=0,suppressClick=false;
  cards.forEach(card=>{
    if(card.textContent.trim().length<80)card.classList.add('voices-card-short');
  });
  function measure(){
    // Reserve enough space for every card so changing slides never moves the page.
    const height=Math.max(...cards.map(card=>card.offsetHeight));
    track.style.height=`${height+80}px`;
  }
  function render(){
    cards.forEach((card,i)=>{
      let offset=(i-current+cards.length)%cards.length;
      if(offset>cards.length/2)offset-=cards.length;
      const adjacent=Math.abs(offset)===1;
      const x=Math.sign(offset)*(cards[current].offsetWidth+card.offsetWidth)*.37;
      card.style.setProperty('--voice-x',`${x}px`);
      card.classList.toggle('is-current',offset===0);
      card.classList.toggle('is-neighbor',adjacent);
      card.setAttribute('aria-hidden',String(offset!==0));
    });
  }
  function go(index){current=(index+cards.length)%cards.length;render();}
  cards.forEach((card,i)=>card.addEventListener('click',()=>{if(!suppressClick&&i!==current)go(i);}));
  track.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));
  });
  track.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    suppressClick=false;drag={x:event.clientX,y:event.clientY,id:event.pointerId};
    track.setPointerCapture(event.pointerId);track.classList.add('is-dragging');
  });
  track.addEventListener('pointermove',event=>{
    if(drag&&Math.abs(event.clientX-drag.x)>10)suppressClick=true;
  });
  function release(event){
    if(!drag)return;
    const start=drag;drag=null;
    if(track.hasPointerCapture(start.id))track.releasePointerCapture(start.id);
    track.classList.remove('is-dragging');
    if(event.type==='pointerup'){
      const dx=event.clientX-start.x,dy=event.clientY-start.y;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))go(current+(dx<0?1:-1));
    }
  }
  track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);
  track.addEventListener('lostpointercapture',release);
  track.addEventListener('wheel',event=>{
    const delta=event.shiftKey?event.deltaY:event.deltaX;
    if(Math.abs(delta)<5||(!event.shiftKey&&Math.abs(delta)<=Math.abs(event.deltaY)))return;
    event.preventDefault();
    const now=Date.now();
    if(now-lastWheel>450){go(current+(delta>0?1:-1));lastWheel=now;}
  },{passive:false});
  window.addEventListener('resize',()=>{measure();render();});
  root.classList.add('voices-ready');measure();render();
  document.fonts.ready.then(()=>{measure();render();});
})();
