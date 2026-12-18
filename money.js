(() => {
  'use strict';
  const root = document.querySelector('.money-story');
  if (!root) return;
  const stage = root.querySelector('.money-stage');
  const stack = root.querySelector('.receipt-stack');
  const paper = root.querySelector('.receipt');
  const lines = [...root.querySelectorAll('[data-print]')];
  const costRows = [...paper.querySelectorAll('tbody tr')];
  const firstTotal = paper.querySelector('.receipt-total');
  const paragraphs = [...root.querySelectorAll('.money-explanation p')];
  const sheets = [root.querySelector('.receipt-back-two'), root.querySelector('.receipt-back-three')];
  const amount = root.querySelector('.receipt-amount');
  const staff = root.querySelector('.receipt-staff');
  const copyText = root.querySelector('.money-copy');
  const question = document.querySelector('.money-cost-question');
  if (question) question.classList.add('money-question-ready');
  const copies = sheets.map(sheet => {
    const copy = paper.cloneNode(true);
    copy.classList.add('receipt-copy');
    sheet.append(copy);
    return {
      paper: copy,
      amount: copy.querySelector('.receipt-amount'),
      staff: copy.querySelector('.receipt-staff'),
      title: copy.querySelector('h3')
    };
  });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  let pending = false;
  let height = 1;
  let paperHeight = 1;
  root.classList.add('money-ready');
  function measure() {
    height = window.innerHeight;
    root.style.height = `${height * 12}px`;
    paperHeight = paper.offsetHeight;
    render();
  }
  function render() {
    pending = false;
    const progress = Math.max(0, -root.getBoundingClientRect().top / height);
    if (question) {
      // Begin directly below the introduction, then hold at the reading center
      // as the receipt stage enters. Do not reserve half a screen of blank space.
      const questionHeight = question.offsetHeight || 40;
      const centerY = (height - questionHeight) / 2;
      const stageTop = root.getBoundingClientRect().top;
      const questionY = Math.max(48, Math.min(centerY, centerY - stageTop));
      question.style.top = `${questionY}px`;
      const reveal = smooth((height * .82 - question.getBoundingClientRect().top) / (height * .18));
      question.style.setProperty('--cost-question-opacity', String(reveal));
    }
    // A whole receipt lands over the question; no vertical printing mask.
    lines.forEach(line => line.style.setProperty('--ink-hidden', '0%'));
    paper.style.setProperty('--paper-hidden','0%');
    // Preserve the paper's dimensions while revealing each cost in order.
    const tallyStart = 1.8, rowInterval = .17;
    const visibleCosts = Math.min(costRows.length, Math.max(0, Math.floor((progress - tallyStart) / rowInterval) + 1));
    costRows.forEach((row, index) => {
      row.style.opacity = index < visibleCosts ? '1' : '0';
      row.style.visibility = index < visibleCosts ? 'visible' : 'hidden';
    });
    const totalVisible = progress >= tallyStart + costRows.length * rowInterval;
    firstTotal.style.opacity = totalVisible ? '1' : '0';
    firstTotal.style.visibility = totalVisible ? 'visible' : 'hidden';
    const tallying = !reduced && visibleCosts > 0 && progress < 3.15;
    paper.classList.toggle('is-tallying', tallying);
    const beat = visibleCosts + (totalVisible ? 1 : 0);
    paper.style.setProperty('--tally-shake', `${.6 + beat * .9}px`);
    paper.style.setProperty('--tally-angle', `${beat * .13}deg`);
    paper.style.setProperty('--tally-animation', beat % 2 ? 'receipt-tally-a' : 'receipt-tally-b');
    const landing=smooth((progress-.65)/1.1);
    stack.style.setProperty('--receipt-flight-x',`${(1-landing)*75}vw`);
    stack.style.setProperty('--receipt-flight-y',`${(1-landing)*-70}vh`);
    stack.style.setProperty('--receipt-flight-angle',`${(1-landing)*-24}deg`);
    stack.style.opacity=String(clamp(landing*5));
    if(question)question.style.opacity=String(smooth((height * .82 - question.getBoundingClientRect().top) / (height * .18))*(1-smooth(progress-3.2)));
    const split = smooth(progress - 3.2);
    const mobile = window.innerWidth <= 760;
    const current = progress < 4.2 ? -1 : progress < 5.3 ? 0 : progress < 7.5 ? 1 : progress < 10 ? 2 : 3;
    paragraphs.forEach((p, index) => {
      p.classList.toggle('is-current', index <= current);
      p.style.setProperty('--paragraph-opacity', String(smooth((progress - [4.2, 5.3, 7.5, 10][index]) / .25)));
    });
    const paragraphHeight = copyText.offsetHeight;
    const available = height * (mobile ? .45 : .84);
    copyText.style.setProperty('--copy-shift', `${paragraphHeight <= available ? (available - paragraphHeight) / 2 : available - paragraphHeight}px`);
    const baseScale = Math.min(1, window.innerWidth * .86 / 430, height * .83 / paperHeight);
    const splitScale = mobile
      ? Math.min(baseScale, height * .35 / (paperHeight + 30))
      : Math.min(baseScale, window.innerWidth * .36 / 430);
    const scale = baseScale + (splitScale - baseScale) * split;
    const targetY = mobile ? (height * .08 + paperHeight * scale / 2) / height * 100 : 50;
    stack.style.setProperty('--receipt-x', `${mobile ? 50 : 50 - 23 * split}%`);
    stack.style.setProperty('--receipt-y', `${50 + (targetY - 50) * split}%`);
    stack.style.setProperty('--receipt-scale', String(scale));
    let additionalDays = 0;
    sheets.forEach((sheet, index) => {
      const reveal = smooth((progress - (5.65 + index * .85)) / .5);
      additionalDays += reveal;
      copies[index].title.textContent = `촬영 ${index + 2}일차`;
      copies[index].paper.style.setProperty('--tally-shake', `${9 + index * 5}px`);
      copies[index].paper.style.setProperty('--tally-angle', `${1.2 + index * .7}deg`);
      copies[index].paper.classList.toggle('is-day-impact', !reduced && reveal > .5);
      copies[index].amount.textContent = `${Math.round(1190000 * (index + 1 + reveal)).toLocaleString('en-US')}원`;
      copies[index].amount.style.setProperty('--amount-scale', String(reduced ? 1 : 1 + Math.sin(reveal * Math.PI) * .18));
      const travel = reduced ? 0 : 1 - reveal;
      sheet.style.setProperty('--sheet-opacity', String(clamp(reveal * 4)));
      sheet.style.setProperty('--sheet-x', `${(index + 1) * 17 + 100 * travel}px`);
      sheet.style.setProperty('--sheet-y', `${(index + 1) * -15 - 130 * travel}px`);
      sheet.style.setProperty('--sheet-angle', `${(index + 1) * 2.5 + 11 * travel}deg`);
      sheet.style.setProperty('--sheet-scale', String(1 + .06 * travel));
    });
    // The displayed total rises continuously as each sheet lands, and reverses with scrolling.
    const total = Math.round(1190000 * (1 + additionalDays));
    stack.style.setProperty('--total-color', additionalDays > 0 ? '#bb1818' : '#111');
    amount.textContent = '1,190,000원';
    paper.setAttribute('aria-label', `학생 영화 촬영 비용 영수증, 누적 결제 금액 ${total.toLocaleString('en-US')}원`);
    const pulse = additionalDays % 1;
    amount.style.setProperty('--amount-scale', String(reduced ? 1 : 1 + Math.sin(pulse * Math.PI) * .04));
    const emphasis = current >= 2 ? smooth((progress - 7.5) / .35) : 0;
    [staff, ...copies.map(copy => copy.staff)].forEach(row => {
      row.style.setProperty('--staff-emphasis', String(emphasis));
      row.style.setProperty('--staff-color', emphasis > .5 ? '#fff' : '#111');
      row.style.setProperty('--staff-weight', emphasis > .5 ? '700' : '400');
    });
  }
  window.addEventListener('scroll', () => {
    if (!pending) { pending = true; window.requestAnimationFrame(render); }
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  measure();
})();

(() => {
  'use strict';
  const root = document.querySelector('.money-director');
  if (!root) return;
  const box = root.querySelector('.money-director-dialogue');
  const text = root.querySelector('.money-director-text');
  const lines = [
    '보통 돈은 연출 사비로 하거나, 3~4명 정도의 키 스태프 사비로 해요.. 지원받는 돈은 없어요, 전혀.',
    '돈은 어떻게 구하냐고요?',
    '다들 휴학을 하고 알바를 하고 다시 찍고를 반복하죠. 다들 악착같이 살아요. 돈 벌고 하면서',
    '여러분은 과제에 300을 쓸 수 있나요?'
  ];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = -1, active = false, timer = 0, letters = 0;
  box.tabIndex = 0;
  function type() {
    clearTimeout(timer);
    if (!active) return;
    letters = Math.min(lines[index].length, letters + 1);
    text.textContent = lines[index].slice(0, letters);
    if (letters < lines[index].length) timer = setTimeout(type, 32);
  }
  function render() {
    const height = window.innerHeight;
    const rect = root.getBoundingClientRect();
    const nextActive = rect.top <= height * .15 && rect.bottom > height;
    const next = Math.min(3, Math.max(0, Math.floor(-rect.top / height)));
    const changed = next !== index;
    const entered = nextActive && !active;
    active = nextActive;
    root.classList.toggle('is-speaking', active);
    if (!active) clearTimeout(timer);
    if (changed || entered) {
      index = next;
      box.classList.toggle('is-emphasis', index === 3);
      if (changed) {
        letters = reduced ? lines[index].length : 0;
        text.textContent = lines[index].slice(0, letters);
        box.querySelector('.field-dialogue-scroll').scrollTop = 0;
      }
      if (active && letters < lines[index].length) type();
    }
  }
  function advance(direction = 1) {
    if (!active) return;
    if (direction > 0 && letters < lines[index].length) {
      clearTimeout(timer);
      letters = lines[index].length;
      text.textContent = lines[index];
      return;
    }
    const top = window.scrollY + root.getBoundingClientRect().top;
    const destination = Math.max(0, Math.min(4, index + direction));
    window.scrollTo({top: top + destination * window.innerHeight + 2, behavior: 'instant'});
    render();
  }
  box.addEventListener('click', () => advance());
  window.addEventListener('keydown', event => {
    if (!active || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
    if ([' ', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) advance(['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1);
    }
  });
  window.addEventListener('scroll', render, {passive:true});
  window.addEventListener('resize', render);
  render();
})();
