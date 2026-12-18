(() => {
  'use strict';
  const dialog = document.querySelector('.delay-interview');
  if (!dialog) return;
  const trigger = document.querySelector('.delay-interview-open');
  const after = document.querySelector('.delay-interview-after');
  const box = dialog.querySelector('.delay-interview-dialogue');
  const speaker = dialog.querySelector('.delay-interview-speaker');
  const text = dialog.querySelector('.delay-interview-text');
  const next = dialog.querySelector('.delay-interview-next');
  const back = dialog.querySelector('.delay-interview-back');
  const lines = [
    ['기자', '시간이 딜레이되면서 신경이 많이 쓰이는 것 같은데요?'],
    ['제작팀', '신경이 너무 쓰이죠.. 특히 보조출연자분들께는 너무 미안해요. 페이를 만 원밖에 못 드리고 촬영하는 건데 대기를 거의 1시간 정도 하셨으니까요.'],
    ['기자', '식사는 하셨어요?'],
    ['제작팀', '아니요. 근데 이건 어쩔 수 없는 건데, 일촬상 식사 시간을 한 시간 빼놨어요. 근데 오전 일정이 딜레이가 되면서 그걸 많이 찍어야 하니까 제작인 제가 책임지고 식사 시간을 빼고 그냥 찍자 이렇게 제안했어요. 계속 그게 이어져서 찍다 보니까 먹지 않게 되었습니다.']
  ];
  let index = 0, previousOverflow = '', lastWheel = -Infinity, lastAdvance = -Infinity, touchY = null;
  function render() {
    speaker.textContent = lines[index][0];
    text.textContent = lines[index][1];
    dialog.dataset.speaker = index % 2 === 0 ? 'reporter' : 'production';
    next.setAttribute('aria-label', index === lines.length - 1 ? '인터뷰 마치기' : '다음 대사');
    text.scrollTop = 0;
  }
  function advance() {
    if (!dialog.open) return;
    if (index === lines.length - 1) {
      after.hidden = false;
      dialog.close();
    } else {
      index++;
      render();
    }
  }
  function previous() {
    if (index > 0) { index--; render(); }
  }
  trigger.addEventListener('click', () => {
    index = 0;
    lastWheel = lastAdvance = -Infinity;
    previousOverflow = document.documentElement.style.overflow;
    render();
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    box.focus({preventScroll:true});
  });
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = previousOverflow;
    trigger.focus({preventScroll:true});
  });
  back.addEventListener('click', () => dialog.close());
  box.addEventListener('click', advance);
  dialog.addEventListener('keydown', event => {
    if ([' ', 'ArrowRight', 'ArrowDown'].includes(event.key)) {
      if (event.target === back) return;
      event.preventDefault();event.stopPropagation();
      if (!event.repeat) advance();
    } else if (['ArrowLeft', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();event.stopPropagation();
      if (!event.repeat) previous();
    }
  });
  // One wheel gesture advances one turn; momentum must not skip dialogue.
  dialog.addEventListener('wheel', event => {
    event.preventDefault();
    const now = performance.now(), gap = now-lastWheel;
    lastWheel = now;
    // On short screens, finish reading an overflowing answer before advancing.
    if (text.scrollHeight > text.clientHeight+2 && event.deltaY>0 && text.scrollTop+text.clientHeight<text.scrollHeight-2) {
      text.scrollTop += event.deltaY;
      return;
    }
    if (Math.abs(event.deltaY)<4 || gap<180 || now-lastAdvance<650) return;
    lastAdvance = now;
    event.deltaY>0 ? advance() : previous();
  }, {passive:false});
  dialog.addEventListener('touchstart', event => { touchY=event.touches[0]?.clientY ?? null; }, {passive:true});
  dialog.addEventListener('touchend', event => {
    if (touchY===null || event.target.closest('.delay-interview-text')) return;
    const distance=touchY-(event.changedTouches[0]?.clientY ?? touchY);
    touchY=null;
    if (Math.abs(distance)>50) distance>0 ? advance() : previous();
  }, {passive:true});
})();
