(() => {
  'use strict';
  const root = document.querySelector('.money-story');
  if (!root) return;
  const stage = root.querySelector('.money-stage');
  const stack = root.querySelector('.receipt-stack');
  const paper = root.querySelector('.receipt');
  const lines = [...root.querySelectorAll('[data-print]')];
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
      amount: copy.querySelector('.receipt-amount'),
      staff: copy.querySelector('.receipt-staff')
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
      const reveal = smooth((height * .62 - question.getBoundingClientRect().top) / (height * .2));
      question.style.setProperty('--cost-question-opacity', String(reveal));
    }
    // Reveal the paper vertically, so each line emerges at the advancing print edge.
    // Copies are already printed; only the first sheet feeds out during this stage.
    lines.forEach(line => line.style.setProperty('--ink-hidden', '0%'));
    paper.style.setProperty('--paper-hidden', `${(1 - clamp(progress / 3)) * 88}%`);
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
      copies[index].amount.textContent = `${Math.round(1090000 * (index + 1 + reveal)).toLocaleString('en-US')}원`;
      copies[index].amount.style.setProperty('--amount-scale', String(reduced ? 1 : 1 + Math.sin(reveal * Math.PI) * .04));
      const travel = reduced ? 0 : 1 - reveal;
      sheet.style.setProperty('--sheet-opacity', String(clamp(reveal * 4)));
      sheet.style.setProperty('--sheet-x', `${(index + 1) * 17 + 100 * travel}px`);
      sheet.style.setProperty('--sheet-y', `${(index + 1) * -15 - 130 * travel}px`);
      sheet.style.setProperty('--sheet-angle', `${(index + 1) * 2.5 + 11 * travel}deg`);
      sheet.style.setProperty('--sheet-scale', String(1 + .06 * travel));
    });
    // The displayed total rises continuously as each sheet lands, and reverses with scrolling.
    const total = Math.round(1090000 * (1 + additionalDays));
    stack.style.setProperty('--total-color', additionalDays > 0 ? '#bb1818' : '#111');
    amount.textContent = '1,090,000원';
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
