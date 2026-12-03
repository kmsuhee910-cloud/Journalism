(() => {
  'use strict';
  const section = document.querySelector('.guidelines');
  if (!section) return;
  const copy = section.querySelector('.guidelines-copy');
  const copyWindow = section.querySelector('.guidelines-copy-window');
  const paragraphs = Array.from(copy.querySelectorAll('p'));
  const carousel = section.querySelector('.guidelines-carousel');
  const dots = Array.from(section.querySelectorAll('.carousel-dots button'));
  const markers = Array.from(section.querySelectorAll('.marker'));
  const documents = Array.from(section.querySelectorAll('.guideline-document'));
  const likeAnimation = section.querySelector('.like-animation');
  const stage = section.querySelector('.guidelines-stage');
  const postStack = section.querySelector('.post-stack');
  const comments = section.querySelector('.post-comments');
  const reactionsIntro = section.querySelector('.reactions-intro');
  const commentCards = Array.from(section.querySelectorAll('.comment-card'));
  const commentPress = section.querySelector('.comment-press');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let top = 0;
  let unit = 1;
  let offsets = [];
  let previousStep = -1;
  let page = 0;
  let queued = false;
  let manualBrowsing = false;
  let centerShift = 0;
  let commentLift = 0;
  let introLift = 0;
  const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

  function renderComments(progress) {
    const center = motion.matches ? Number(progress >= 7) : ease((progress - 7) / .65);
    const introMove = motion.matches ? Number(progress >= 7.75) : ease((progress - 7.65) / .4);
    const lift = motion.matches ? Number(progress >= 8.9) : ease((progress - 8.75) / 1.55);
    reactionsIntro.style.opacity = String(motion.matches ? Number(progress >= 7.75) : clamp((progress - 7.75) / .25));
    copyWindow.style.opacity = String(1 - center);
    postStack.style.transform = `translate(${centerShift * center}px, ${-introLift * introMove - (commentLift - introLift) * lift}px)`;
    const pressPhase = clamp((progress - 8.4) / .35);
    const pressing = progress >= 8.4;
    commentPress.style.opacity = pressing ? '1' : '0';
    let pressScale;
    if (pressPhase < .35) pressScale = 1 - .45 * ease(pressPhase / .35);
    else if (pressPhase < .7) pressScale = .55 + 1.65 * ease((pressPhase - .35) / .35);
    else pressScale = 2.2 - 1.2 * ease((pressPhase - .7) / .3);
    commentPress.style.setProperty('--press-scale', String(motion.matches ? 1 : pressScale));
    commentPress.style.setProperty('--press-fill', String(motion.matches ? Number(pressing) : ease(pressPhase / .3)));
    commentCards.forEach((card, index) => {
      const visible = motion.matches ? Number(progress >= 8.9 + index) : clamp((progress - 8.9 - index) / .4);
      card.style.opacity = String(visible);
      card.style.transform = `translateY(${motion.matches ? 0 : (1 - visible) * 24}px)`;
    });
  }

  function focusDocuments(step) {
    documents.forEach((document, index) => {
      let scale = 1.12;
      let x = .5;
      let y = .5;
      if (!manualBrowsing) {
        if (index === 0 && step === 2) { scale = 3; x = .72; y = .452; }
        if (index === 0 && step === 3) { scale = 2.8; x = .45; y = .769; }
        if (index === 1 && step === 4) { scale = 2.7; x = .57; y = .277; }
      }
      // Keep the image inside its own slide; move image and underline together.
      const width = document.clientWidth || carousel.clientWidth * .8;
      const horizontalLimit = Math.max(0, (scale - carousel.clientWidth / width) / 2);
      const verticalLimit = (scale - 1) / 2;
      const shiftX = Math.max(-horizontalLimit, Math.min(horizontalLimit, (.5 - x) * scale));
      const shiftY = Math.max(-verticalLimit, Math.min(verticalLimit, (.5 - y) * scale));
      document.style.transform = `translate(${shiftX * 100}%, ${shiftY * 100}%) scale(${scale})`;
    });
  }

  function browseManually() {
    manualBrowsing = true;
    focusDocuments(previousStep);
  }

  function goToPage(index, animate = true) {
    page = Math.max(0, Math.min(dots.length - 1, index));
    carousel.scrollTo({ left: page * carousel.clientWidth, behavior: animate && !motion.matches ? 'smooth' : 'instant' });
  }

  function updateDots() {
    const visible = Math.round(carousel.scrollLeft / Math.max(1, carousel.clientWidth));
    dots.forEach((dot, i) => {
      if (i === visible) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    page = visible;
  }

  function render() {
    const progress = Math.max(0, (window.scrollY - top) / unit);
    const step = Math.min(paragraphs.length - 1, Math.floor(progress));
    const phase = progress - step;
    likeAnimation.classList.toggle('is-active', progress > 6.08 && progress < 7);
    renderComments(progress);
    paragraphs.forEach((p, i) => {
      const opacity = i === 0 || i < step ? 1 : i === step ? (motion.matches ? 1 : clamp(phase / .35)) : 0;
      p.style.opacity = String(opacity);
    });
    const from = offsets[Math.max(0, step - 1)] || 0;
    const to = offsets[step] || 0;
    const move = motion.matches ? 1 : clamp(phase / .35);
    copy.style.transform = `translateY(${-from - (to - from) * move * move * (3 - 2 * move)}px)`;

    // Change pages only when the narrative crosses a step, preserving manual browsing in between.
    if (step !== previousStep) {
      manualBrowsing = false;
      if (step <= 3) goToPage(0, previousStep !== -1);
      else goToPage(1, previousStep !== -1);
      previousStep = step;
    }
    focusDocuments(step);
    markers.forEach(marker => {
      const trigger = Number(marker.dataset.step);
      // Delay the meal underline within this scroll step so the slide can arrive first.
      const delay = trigger === 4 ? .22 : .04;
      const amount = motion.matches ? (progress >= trigger ? 1 : 0) : clamp((progress - trigger - delay) / .42);
      marker.style.transform = `scaleX(${amount})`;
    });
  }

  function measure() {
    const retainedPage = page;
    unit = Math.max(480, window.innerHeight);
    section.classList.add('guidelines-ready');
    section.style.setProperty('--guidelines-viewport', `${unit}px`);
    section.style.setProperty('--guidelines-height', `${unit * (paragraphs.length + 5)}px`);
    top = section.getBoundingClientRect().top + window.scrollY;
    const start = paragraphs[0].getBoundingClientRect().top;
    offsets = paragraphs.map(p => Math.max(0, p.getBoundingClientRect().bottom - start - copyWindow.clientHeight + 24));
    postStack.style.transform = 'none';
    const stageRect = stage.getBoundingClientRect();
    const postRect = postStack.getBoundingClientRect();
    centerShift = stageRect.left + stageRect.width / 2 - postRect.left - postRect.width / 2;
    commentLift = Math.max(0, postRect.bottom + comments.offsetHeight + 24 - (stageRect.bottom - 32));
    introLift = Math.min(commentLift, Math.max(0, postRect.bottom + reactionsIntro.offsetHeight + 24 - (stageRect.bottom - 32)));
    goToPage(retainedPage, false);
    render();
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => { browseManually(); goToPage(i); }));
  carousel.addEventListener('scroll', updateDots, { passive: true });
  carousel.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    browseManually();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? dots.length - 1 : page + (event.key === 'ArrowRight' ? 1 : -1);
    goToPage(next);
  });
  // Native touch/trackpad scrolling remains intact; mouse dragging adds desktop swiping.
  let drag = null;
  carousel.addEventListener('pointerdown', event => {
    browseManually();
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { x: event.clientX, left: carousel.scrollLeft };
    carousel.setPointerCapture(event.pointerId);
    carousel.style.scrollSnapType = 'none';
  });
  carousel.addEventListener('pointermove', event => {
    if (drag) carousel.scrollLeft = drag.left + drag.x - event.clientX;
  });
  function endDrag(event) {
    if (!drag) return;
    const startPage = Math.round(drag.left / carousel.clientWidth);
    const distance = drag.x - event.clientX;
    drag = null;
    carousel.style.scrollSnapType = '';
    goToPage(startPage + (Math.abs(distance) > 35 ? Math.sign(distance) : 0));
  }
  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);
  carousel.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) browseManually();
  }, { passive: true });
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(() => { queued = false; render(); });
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  motion.addEventListener('change', render);
  measure();
  document.fonts.ready.then(measure);
})();
