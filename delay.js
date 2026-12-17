(() => {
  'use strict';
  const story = document.querySelector('.delay-chat-story');
  if (!story) return;
  const viewport = story.querySelector('.delay-chat-viewport');
  const list = story.querySelector('.delay-messages');
  const messages = Array.from(list.children);
  const draft = story.querySelector('.delay-draft-text');
  const cursor = story.querySelector('.delay-draft-cursor');
  const send = story.querySelector('.delay-send-decoration');
  const arrival = [.2, 1.2, 2.2, 3.2, 4.2, 6.35, 8.35];
  const drafts = [
    {start:5, end:6.35, message:messages[5]},
    {start:7, end:8.35, message:messages[6]}
  ];
  let queued = false;
  function render() {
    const distance = -story.getBoundingClientRect().top;
    const interval = Math.max(360, window.innerHeight * .65);
    const progress = distance / interval;
    const count = arrival.filter(time => progress >= time).length;
    const current = drafts.find(item => progress >= item.start && progress < item.end);
    const copy = current ? Array.from(current.message.querySelector('.delay-bubble').textContent) : [];
    const typed = current ? Math.min(1, Math.max(0, (progress-current.start)/1.05)) : 0;
    draft.textContent = copy.slice(0, Math.floor(copy.length*typed)).join('');
    cursor.hidden = !current;
    send.classList.toggle('is-ready', !!current && typed===1);
    send.classList.toggle('is-sending', drafts.some(item => progress >= item.end-.08 && progress < item.end+.12));
    messages.forEach((message, i) => {
      message.classList.toggle('is-visible', i < count);
      message.setAttribute('aria-hidden', String(i >= count));
    });
    const last = messages[count - 1];
    const bottom = last ? last.offsetTop + last.offsetHeight : 0;
    const available = viewport.clientHeight - 30;
    const shift = Math.max(0, bottom - available);
    list.style.transform = `translateY(${-shift}px)`;
  }
  function measure() {
    story.classList.add('delay-chat-ready');
    const interval = Math.max(360, window.innerHeight * .65);
    story.style.height = `${window.innerHeight + interval * 9}px`;
    render();
  }
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; render(); });
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  document.fonts.ready.then(measure);
  measure();
})();
