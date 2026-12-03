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
    }
  }

  function measure() {
    document.documentElement.classList.add('enhanced');
    for (const sequence of sequences) {
      // Expand a scene for large text / short landscape screens so copy is never clipped.
      const textHeight = Math.max(...sequence.paragraphs.map(p => p.getBoundingClientRect().height));
      sequence.unit = Math.max(window.innerHeight, textHeight + 96);
      sequence.section.style.setProperty('--stage-height', `${sequence.unit}px`);
      sequence.section.style.setProperty('--sequence-height', `${sequence.unit * (sequence.paragraphs.length + 1)}px`);
      if (sequence.cumulative) {
        const firstTop = sequence.paragraphs[0].getBoundingClientRect().top;
        sequence.offsets = sequence.paragraphs.map(paragraph => {
          const bottom = paragraph.getBoundingClientRect().bottom - firstTop;
          return Math.max(0, bottom - (sequence.unit * 0.78 - window.innerHeight * 0.26));
        });
      }
    }
    for (const sequence of sequences) {
      sequence.top = sequence.section.getBoundingClientRect().top + window.scrollY;
    }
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
