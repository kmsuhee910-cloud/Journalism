(() => {
  'use strict';
  document.querySelectorAll('.clause-reviews').forEach((root, sectionIndex) => {
  const isStructure = root.dataset.reviewGroup === 'structure';
  const clipId = `review-source-clip-${sectionIndex}`;
  const $ = selector => root.querySelector(selector);
  const NS = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs = {}) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => n.setAttribute(key, value));
    return n;
  };
  const element = (tag, className, text) => {
    const n = document.createElement(tag); n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const sources = {
    refusal: {src:'assets/clause-night.jpg', height:804, crop:[70,325,1065,435], marks:[[100,621,1020,30]]},
    violation: {src:'assets/clause-violation.jpg', height:345, crop:[0,0,1206,345], marks:[[96,140,952,29],[96,175,1000,29],[124,209,85,27]]},
    penalty: {src:'assets/clause-violation.jpg', height:345, crop:[0,0,1206,345], marks:[[96,175,1000,29],[124,209,85,27]]},
    schedule: {src: 'assets/clause-schedule.jpg', height: 777, crop: [0, 0, 1206, 777], marks: [[94,120,980,29],[94,601,705,30]]},
    weather: {src: 'assets/clause-weather.jpg', height: 370, crop: [0,0,1206,370], marks: [[98,237,1010,30]]},
    stop: {src: 'assets/clause-weather.jpg', height: 370, crop: [0,0,1206,370], marks: [[98,273,1014,30],[124,307,35,27]]},
    driver: {src: 'assets/clause-night.jpg', height: 804, crop: [70,325,1065,435], marks: [[126,507,930,30]]},
    travel: {src: 'assets/clause-expenses.jpg', height: 326, crop: [70,65,1065,155], marks: [[96,123,950,30],[98,157,1010,30],[125,190,310,28]]}
  };
  const reviews = isStructure ? window.STRUCTURE_REVIEWS : [
    {role:'art', team:'미술팀', nickname:'불고기', rating:2, summary:'부르주아적 마인드.', preview:{page:1, area:[70,560,1060,740], marks:[[94,665,980,30],[94,1143,705,30]]}, glasses:[660,660,610,-4], face:[430,100,1250,1250], pages:[
      {source:'schedule', text:'산업 현장에서 어떤 최소한의 기준이 마련된다는 것은 구조적으로 바뀔 여지가 있으니 괜찮다 생각하는데 이거는 학생들의 작품이다 보니 돈이 없어서 이렇게 하는 경우가 많은데, 이건 그냥 돈 쓰라는 말과 다름없어요.'},
      {source:'schedule', text:'‘돈 더 쓰고 안전하게 해봐~’ 하는 어떤 부르주아적인 마인드가 묻어 느껴지는군요.'}
    ]},
    {role:'sound', team:'음향팀', nickname:'말차', rating:1.5, summary:'스태프 교대가 되겠어? 밥값이 두 배로 든다.', preview:{page:3, area:[70,265,1060,305], marks:[[98,464,1010,30]]}, glasses:[290,594,660,-10], face:[80,100,1200,1200], pages:[
      {source:'weather', text:'교대가 될 수 없죠. 밥값이 두 배로 들어요. 요즘 밥값도 많이 올라서 한 사람당 8천 원에서 만 원 잡고 하루 촬영한다고 하면 두 끼나 세 끼 정도 줘야 하니 지출이 크네요.'},
      {source:'driver', text:'로드매니저를 쓴다? 인건비가 들죠. 그런 거 못 해요.'}
    ]},
    {role:'lighting', team:'조명팀', nickname:'흐르는 강물처럼', rating:3, summary:'사람보다 장비 때문에 휴식할 듯', preview:{page:3, area:[70,265,1060,305], marks:[[98,499,1014,30],[124,532,35,27]]}, glasses:[655,817,700,-3], face:[350,100,1300,1300], pages:[
      {source:'stop', text:'더운 건 신경 안 쓰지만, 비가 오면 장비가 젖으니까 취소하긴 할 겁니다. 무조건 사람보다 장비가 중요하죠.'}
    ]},
    {role:'editor', team:'편집팀', nickname:'두더지', rating:3, summary:'교통비 줬으면 좋겠당.. 근데 내가 연출이면…..', preview:{page:4, area:[70,565,1060,210], marks:[[96,662,950,30],[98,696,1010,30],[125,730,310,28]]}, glasses:[630,692,705,-5], face:[400,90,1150,1150], pages:[
      {source:'travel', text:'솔직히 스태프 귀가 시 택시비까지 제작비로 부담하는 것은 연출 사비로 제작하는 학생영화에서는 많은 부담이 될 것 같다.'},
      {source:'travel', text:'그래도 학교 기준 시외버스를 이용하여 출근해야 하는 곳이라면 교통비를 모두 지급해 주면 좋겠다.'},
      {source:'travel', text:'내가 연출이면 이 조항 싫어지겠지만..'}
    ]}
  ];
  const list = $('.review-list'), detail = $('.review-detail');
  const footnote = $('.review-footnote');
  const doc = $('.review-doc'), content = $('.review-doc-content'), docImage = $('.review-doc-image'), marks = $('.review-marks');
  const defs = svgNode('defs'), clip = svgNode('clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'}), clipRect = svgNode('rect');
  clip.append(clipRect);defs.append(clip);doc.append(defs);
  const pageLabel = $('.review-doc-page'), prevDoc = $('.review-doc-prev'), nextDoc = $('.review-doc-next');
  const speaker = $('.review-speaker'), dialogue = $('.review-dialogue-text');
  const nextDialogue = $('.review-dialogue-next');
  let page = 1, selected = -1, part = 0;
  const cards = [];
  function character(review, portrait = false) {
    const svg = svgNode('svg', {viewBox: portrait ? '250 0 1500 1800' : review.face.join(' '), 'aria-hidden':'true'});
    svg.append(svgNode('image', {href:`assets/character-${review.role}.png`, width:2000, height:2000}));
    const [x,y,w,angle] = review.glasses;
    const glasses = svgNode('g', {transform:`translate(${x} ${y}) rotate(${angle} ${w/2} 0) scale(${w/64})`, fill:'#df2028', 'shape-rendering':'crispEdges'});
    // Stepped rims and square lenses are a separate UI layer; source art stays unchanged.
    glasses.append(svgNode('path', {d:'M0 4H4V0H28V4H36V0H60V4H64V20H60V24H36V20H32V12H28V20H24V24H4V20H0ZM6 6V18H22V6ZM42 6V18H58V6Z', 'fill-rule':'evenodd'}));
    svg.append(glasses); return svg;
  }
  function markLines(lines, offsetY = 0) {
    marks.replaceChildren();
    lines.forEach(([x,y,width,height], index) => {
      const rect = svgNode('rect',{x,y:y+offsetY,width,height,class:'review-mark'});
      rect.style.animationDelay = `${index * 130}ms`; marks.append(rect);
    });
  }
  function focus(area) {
    const [x,y,w,h] = area;
    const scale = Math.min(1206 / w, 1370 / h, 3);
    content.style.transform = `matrix(${scale},0,0,${scale},${603-(x+w/2)*scale},${755-(y+h/2)*scale})`;
  }
  function showPage(number, preview = null) {
    page = Math.max(1,Math.min(isStructure ? 2 : 5,number));
    if (isStructure) {
      const key = preview ? preview.source : page === 1 ? 'violation' : 'refusal';
      drawSource(sources[key], Boolean(preview));
      doc.setAttribute('aria-label',page === 1 ? '지침 위반 시 조치' : '운전자 안전 지침');
      pageLabel.textContent = `${page === 1 ? '지침 위반 시 조치' : '운전자 안전'} · ${page} / 2`;
      prevDoc.disabled = page === 1; nextDoc.disabled = page === 2;
      return;
    }
    docImage.setAttribute('href',`assets/guideline-${page}.png`);
    docImage.setAttribute('height',1510); docImage.setAttribute('y',0);
    docImage.removeAttribute('clip-path');
    doc.setAttribute('aria-label',`국민대 촬영현장 필수 지침 ${page}`);
    pageLabel.textContent = `${page} / 5`;
    prevDoc.disabled = page === 1; nextDoc.disabled = page === 5;
    if(preview) { focus(preview.area); markLines(preview.marks); }
    else { content.style.transform = 'matrix(1,0,0,1,0,0)'; markLines([]); }
  }
  function drawSource(source, highlight) {
    docImage.style.clipPath = '';
    const offsetY = (1510-source.height)/2;
    docImage.setAttribute('href',source.src); docImage.setAttribute('height',source.height); docImage.setAttribute('y',offsetY);
    const [x,y,w,h] = source.crop;
    focus([x,y+offsetY,w,h]); markLines(highlight ? source.marks : [],offsetY);
    // Clip away unrelated clauses in the supplied detail photo.
    Object.entries({x,y:y+offsetY,width:w,height:h}).forEach(([key,value])=>clipRect.setAttribute(key,value));
    docImage.setAttribute('clip-path',`url(#${clipId})`);
  }
  function showDialogue() {
    const review = reviews[selected], item = review.pages[part], source = sources[item.source];
    drawSource(source, true);
    doc.setAttribute('aria-label',`${review.team} 발언 관련 조항`);
    pageLabel.textContent = ({schedule:'일일촬영표',weather:'기상 · 스태프 교대',stop:'기상 · 촬영 중단',driver:'운전자 안전',travel:'교통비 정산',refusal:'운전자 안전 · 운행 거부',violation:'지침 위반 시 · 참여 거부',penalty:'지침 위반 시 · 불이익 금지'})[item.source];
    speaker.textContent = review.team; dialogue.textContent = item.text;
    nextDialogue.disabled = false;
    prevDoc.disabled = true; nextDoc.disabled = true;
  }
  const makeRoute = first => Array.from({length: reviews.length}, (_, offset) => (first + offset) % reviews.length)
    .flatMap(index => reviews[index].pages.map((_, part) => ({index, part})));
  let route = makeRoute(0), activeStep = -1, viewport = window.innerHeight, queued = false;
  function renderScroll() {
    queued = false;
    const position = -root.getBoundingClientRect().top / viewport;
    const step = Math.floor(position) - 1;
    const state = step < 0 ? -1 : step >= route.length ? route.length : step;
    if (state === activeStep) return;
    activeStep = state;
    if (state < 0 || state >= route.length) {
      selected = -1; detail.hidden = true; list.hidden = false;
      if (footnote) footnote.hidden = false;
      showPage(1);
      return;
    }
    const entry = route[state], changed = selected !== entry.index;
    selected = entry.index; part = entry.part; list.hidden = true; detail.hidden = false;
    if (footnote) footnote.hidden = reviews[selected].role !== 'production';
    if (changed) $('.review-character').replaceChildren(character(reviews[selected], true));
    showDialogue();
  }
  function goToStep(step) {
    const top = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({top: top + (step + 1.05) * viewport, behavior: 'instant'});
    renderScroll();
  }
  function openReview(index) {
    // A click chooses the first speaker; scrolling still visits all reviews.
    route = makeRoute(index); activeStep = -2;
    goToStep(0);
  }
  function measure() {
    viewport = window.innerHeight;
    root.style.height = `${(route.length + 3) * viewport}px`;
    root.style.setProperty('--review-viewport', `${viewport}px`);
    renderScroll();
  }
  reviews.forEach((review,index) => {
    const card=element('button','review-card');card.type='button';
    card.setAttribute('aria-label',`${review.nickname}, 별점 ${review.rating}점. ${review.summary} 자세히 읽기`);
    const avatar=element('span','review-avatar');avatar.append(character(review));
    const copy=element('span','review-card-copy');
    const stars=element('span','review-stars','★★★★★');stars.setAttribute('aria-hidden','true');
    const filled=element('span','review-stars-fill','★★★★★');filled.style.setProperty('--rating',`${review.rating/5*100}%`);stars.append(filled);
    copy.append(element('span','review-nickname',review.nickname),stars,element('span','review-summary',review.summary));card.append(avatar,copy);
    const preview=()=>{if(selected<0){docImage.style.clipPath='none';showPage(review.preview.page,review.preview)}};
    card.addEventListener('pointerenter',preview);card.addEventListener('focus',preview);
    card.addEventListener('pointerleave',()=>{if(selected<0)showPage(page)});
    card.addEventListener('click',()=>openReview(index));list.append(card);cards.push(card);
  });
  prevDoc.addEventListener('click',()=>showPage(page-1));nextDoc.addEventListener('click',()=>showPage(page+1));
  nextDialogue.addEventListener('click',()=>goToStep(Math.min(route.length, activeStep + 1)));
  window.addEventListener('scroll',()=>{
    if (!queued) { queued = true; window.requestAnimationFrame(renderScroll); }
  },{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('load',measure);
  root.classList.add('reviews-scroll-ready');
  showPage(1);
  measure();
  });
})();
