(() => {
  'use strict';
  const root=document.querySelector('.reader-reviews');
  if(!root)return;
  const $=s=>root.querySelector(s), NS='http://www.w3.org/2000/svg';
  const categories={
    article:{label:'기사 전체',page:1,lines:[]},
    schedule:{label:'일일촬영표 · 촬영·종료·수면 시간',page:1,lines:[[96,694,975],[96,871,870],[96,915,795],[96,962,742],[96,1174,700],[96,1240,900],[96,1275,715]]},
    meal:{label:'식사 제공 · 식사 시간',page:2,lines:[[100,398,1010],[100,432,1010],[128,465,290]]},
    night:{label:'새벽 촬영 · 휴식·간식',page:2,lines:[[100,645,1010],[100,679,860],[100,713,1000],[128,746,620]]},
    driver:{label:'운전자 안전',page:2,lines:[[100,878,940],[129,924,960],[129,969,760],[129,1013,870],[100,1125,890]]},
    weather:{label:'기상 · 폭염·한파',page:3,lines:[[100,392,850],[100,426,1010],[128,460,110],[100,494,1000],[100,528,1010],[128,562,35]]},
    location:{label:'로케이션 · 수중·산악·사다리·밀폐공간',page:3,lines:[[100,739,850],[100,872,825],[100,1009,1000],[128,1043,170],[100,1308,1010],[100,1342,930]]},
    road:{label:'도로 통제',page:4,lines:[[100,344,930],[100,378,1005],[128,411,110],[100,444,1010],[128,477,55],[100,511,800]]},
    expenses:{label:'사비 정산 · 교통비·정산 기한',page:4,lines:[[100,690,940],[100,724,1010],[128,757,300],[100,847,600]]},
    notice:{label:'지침 공지',page:4,lines:[[100,980,1010],[128,1013,970],[128,1046,590],[100,1183,940],[100,1216,990]]},
    violation:{label:'촬영 참여 거부 · 불이익 금지',page:5,lines:[[100,390,955],[100,423,1005],[128,456,85]]},
    revision:{label:'전체 지침 · 유지·수정·추가',page:5,lines:[[100,871,820],[100,904,700],[100,937,470]]},
    support:{label:'지침을 위한 조건·지원',page:5,lines:[[100,871,820],[100,904,700]]}
  };
  const roles=['director','production','art','sound','lighting','editor'];
  const wordsA=['느긋한','반짝이는','고요한','씩씩한','따뜻한','파란','졸린','작은','느린','다정한','둥근','맑은'];
  const wordsB=['필름','구름','달빛','고양이','우산','파도','산책','나무','별','바람','새벽','노트'];
  const random=a=>a[Math.floor(Math.random()*a.length)];
  const aliases=new Set();
  function nickname(){let name;do{name=`${random(wordsA)} ${random(wordsB)} ${Math.floor(Math.random()*900)+100}`;}while(aliases.has(name));aliases.add(name);return name;}
  const list=$('.reader-review-list'),form=$('.reader-review-form'),status=$('.reader-review-status');
  const image=$('.reader-guideline-image'),lines=$('.reader-guideline-lines'),pageLabel=$('.reader-page-label');
  const prev=$('.reader-page-prev'),next=$('.reader-page-next');
  const storageKey='journalism-reader-reviews-v1';
  let page=1,saved=[];
  function node(tag,className,text){const e=document.createElement(tag);e.className=className;if(text!==undefined)e.textContent=text;return e;}
  function showPage(number,marks=[]){
    page=Math.max(1,Math.min(5,number));
    image.setAttribute('href',`assets/guideline-${page}.png`);
    pageLabel.textContent=`${page} / 5`;
    $('.reader-guideline').setAttribute('aria-label',`국민대 촬영 지침 ${page}쪽`);
    prev.disabled=page===1;next.disabled=page===5;lines.replaceChildren();
    marks.forEach(([x,y,width])=>{const mark=document.createElementNS(NS,'rect');Object.entries({x,y:y-28,width,height:30,rx:3}).forEach(([k,v])=>mark.setAttribute(k,v));lines.append(mark);});
  }
  function target(review){
    let key=review.category;
    const text=review.text+' '+(review.detail||'');
    if(key==='night'&&/운전|졸음/.test(text))key='driver';
    if(['revision','support'].includes(key)){
      if(/교통비|택시비|정산/.test(text))key='expenses';
      else if(/새벽/.test(text))key='night';
      else if(/폭염|한파/.test(text))key='weather';
      else if(/휴식/.test(text))key='night';
      else if(/참여 거부|불이익/.test(text))key='violation';
    }
    const base=categories[key]||categories.article;
    let marks=base.lines;
    if(key==='schedule'){
      if(/수면|6시간|잘 수|잠|3시간 자/.test(text))marks=[[96,1174,700],[96,1240,900],[96,1275,715]];
      else if(/헤드|귀가/.test(text))marks=[[96,962,742],[96,1007,1000],[96,1041,740]];
    }
    if(key==='location'){
      if(/사다리/.test(text))marks=[[100,1009,1000],[128,1043,170]];
      else if(/수중|안전요원/.test(text))marks=[[100,739,850]];
      else if(/폐쇄|밀폐/.test(text))marks=[[100,1308,1010],[100,1342,930]];
    }
    if(key==='driver'&&/거부/.test(text))marks=[[100,1125,890]];
    if(key==='expenses'&&/정산|한 달/.test(text)&&!/교통|택시/.test(text))marks=[[100,847,600]];
    if(key==='violation'&&/불이익|평판|인상|기분/.test(text))marks=[[100,423,1005],[128,456,85]];
    return {...base,lines:marks};
  }
  function makeCard(review,own=false){
    const card=node('article','reader-review-card'+(own?' reader-review-own':''));card.tabIndex=0;
    const portraits={
      director:{face:[350,70,1300,1300],glasses:[630,626,750,0]},
      production:{face:[300,80,1350,1350],glasses:[620,682,700,-15]},
      art:{face:[430,100,1250,1250],glasses:[660,660,610,-4]},
      sound:{face:[80,100,1200,1200],glasses:[290,594,660,-10]},
      lighting:{face:[350,100,1300,1300],glasses:[655,817,700,-3]},
      editor:{face:[400,90,1150,1150],glasses:[630,692,705,-5]}
    };
    const portrait=portraits[review.role];
    const avatar=node('span','reader-review-avatar');
    if(portrait){
    const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',portrait.face.join(' '));svg.setAttribute('aria-hidden','true');
    const drawing=document.createElementNS(NS,'image');drawing.setAttribute('href',`assets/character-${review.role}.png`);drawing.setAttribute('width',2000);drawing.setAttribute('height',2000);
    const glasses=document.createElementNS(NS,'path'),[x,y,w,angle]=portrait.glasses;
    glasses.setAttribute('d','M0 4H4V0H28V4H36V0H60V4H64V20H60V24H36V20H32V12H28V20H24V24H4V20H0ZM6 6V18H22V6ZM42 6V18H58V6Z');
    glasses.setAttribute('fill-rule','evenodd');glasses.setAttribute('fill','#df2028');glasses.setAttribute('shape-rendering','crispEdges');
    glasses.setAttribute('transform',`translate(${x} ${y}) rotate(${angle} ${w/2} 0) scale(${w/64})`);
    svg.append(drawing,glasses);avatar.append(svg);
    }else{avatar.textContent='독자';avatar.setAttribute('aria-hidden','true');}
    const body=node('div','reader-review-copy');
    body.append(node('p','reader-review-nickname',review.nickname));
    const stars=node('div','reader-review-stars');stars.setAttribute('aria-label',`5점 만점에 ${review.rating}점`);
    const empty=node('span','reader-stars-empty','★★★★★'),fill=node('span','reader-stars-fill','★★★★★');empty.setAttribute('aria-hidden','true');fill.setAttribute('aria-hidden','true');fill.style.width=`${review.rating/5*100}%`;stars.append(empty,fill);body.append(stars);
    if(own)body.append(node('p','reader-review-topic',review.local?'이 브라우저에만 저장된 리뷰 · 비공개':'공개 독자 리뷰'));
    card.dataset.reviewId=review.key;
    body.append(node('p','reader-review-text',review.text));
    if(review.detail)body.append(node('p','reader-review-detail',review.detail));
    card.append(avatar,body);
    const highlight=()=>{const t=target(review);if(!own&&review.category!=='article')showPage(t.page,t.lines);else lines.replaceChildren();};
    const clear=()=>lines.replaceChildren();
    card.addEventListener('pointerenter',highlight);card.addEventListener('focus',highlight);
    card.addEventListener('pointerleave',clear);card.addEventListener('blur',clear);
    return card;
  }
  // Never upload, overwrite, or remove legacy browser-only reviews.
  function validLegacy(r){return r&&typeof r.nickname==='string'&&r.nickname.trim().length>0&&r.nickname.length<=24&&typeof r.text==='string'&&r.text.trim().length>0&&r.text.length<=2000&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&roles.includes(r.role)&&Object.hasOwn(categories,r.category);}
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(Array.isArray(stored))saved=stored.filter(validLegacy).slice(0,200).map(({nickname,text,rating,role,category},i)=>({nickname,text,rating,role,category,local:true,key:`local:${i}`}));
  }catch{status.textContent='이전에 이 브라우저에 저장한 리뷰를 읽을 수 없습니다.';}
  const legacyCards=saved.map(review=>makeCard(review,true));
  const reportingCards=(window.READER_REVIEWS||[]).map((review,i)=>makeCard({...review,nickname:nickname(),role:random(roles),key:`reporting:${i}`}));
  const api='https://cumydppihbqtzgzuolsu.supabase.co';
  const publishableKey='sb_publishable_o1dydnBnVt1R_iDEeLXkgA_S_kGAxJM';
  const queryStatus=$('.reader-query-status'),refresh=$('.reader-refresh'),submit=$('.reader-submit');
  const more=node('button','reader-load-more','공개 리뷰 20개 더 보기');more.type='button';
  let publicReviews=[],cursor=null,hasMore=false,loading=false,generation=0,submitting=false;
  const control=/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
  function validInput(r){return typeof r.nickname==='string'&&r.nickname.length>=1&&r.nickname.length<=24&&!control.test(r.nickname)&&typeof r.text==='string'&&r.text.length>=1&&r.text.length<=2000&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5;}
  function validReview(r){return r&&validInput(r)&&typeof r.id==='string'&&/^[1-9]\d*$/.test(r.id)&&typeof r.created_at==='string'&&/^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2})$/.test(r.created_at)&&Number.isFinite(Date.parse(r.created_at));}
  function normalize(r){return {id:r.id,nickname:r.nickname,rating:r.rating,text:r.text,created_at:r.created_at,key:`server:${r.id}`,category:'article'};}
  function render(){
    list.replaceChildren(...publicReviews.map(r=>makeCard(r,true)),...(hasMore?[more]:[]),...legacyCards,...reportingCards);
    more.disabled=loading;more.textContent=loading?'불러오는 중…':'공개 리뷰 20개 더 보기';
  }
  // No automatic retry: a timed-out write may already have committed.
  async function request(url,options={}){
    if(!publishableKey)throw new Error('missing-key');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(url,{...options,credentials:'omit',cache:'no-store',signal:controller.signal,headers:{apikey:publishableKey,...options.headers}});
      let data=null;try{data=await response.json();}catch(error){if(controller.signal.aborted)throw error;}
      return {response,data};
    }finally{clearTimeout(timer);}
  }
  function queryURL(after){
    const params=new URLSearchParams({select:'id::text,nickname,rating,text,created_at',status:'eq.published',order:'created_at.desc,id.desc',limit:'20'});
    if(after)params.set('or',`(created_at.lt.${after.created_at},and(created_at.eq.${after.created_at},id.lt.${after.id}))`);
    return `${api}/rest/v1/review?${params}`;
  }
  async function load(reset=false){
    if(!reset&&(loading||!hasMore))return;
    const token=reset?++generation:generation;
    if(reset){publicReviews=[];cursor=null;hasMore=false;}
    loading=true;render();queryStatus.textContent='공개 리뷰를 불러오는 중입니다.';
    try{
      const {response,data}=await request(queryURL(reset?null:cursor));
      if(token!==generation)return;
      if(!response.ok||!Array.isArray(data)||data.length>20||!data.every(validReview))throw new Error('read-failed');
      const seen=new Set(publicReviews.map(r=>r.id));
      data.forEach(r=>{if(!seen.has(r.id)){seen.add(r.id);publicReviews.push(normalize(r));}});
      if(data.length)cursor={id:data[data.length-1].id,created_at:data[data.length-1].created_at};
      hasMore=data.length===20;
      queryStatus.textContent=publicReviews.length?'공개 리뷰는 최신순으로 표시됩니다.':'아직 공개된 독자 리뷰가 없습니다.';
    }catch{
      if(token!==generation)return;
      queryStatus.textContent=publishableKey?'공개 리뷰를 불러오지 못했습니다. 새로고침 / 재시도를 눌러 주세요.':'공개 키가 없어 연결할 수 없습니다.';
    }finally{if(token===generation){loading=false;render();}}
  }
  more.addEventListener('click',()=>load());
  refresh.addEventListener('click',()=>load(true));
  prev.addEventListener('click',()=>showPage(page-1));next.addEventListener('click',()=>showPage(page+1));
  form.addEventListener('change',()=>{
    const rating=Number(form.querySelector('input[name="rating"]:checked')?.value||0);
    form.querySelectorAll('.reader-rating label').forEach((label,i)=>label.classList.toggle('is-filled',i<rating));
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(submitting||!form.reportValidity())return;
    const review={nickname:$('#reader-nickname').value.trim(),rating:Number(form.querySelector('input[name="rating"]:checked')?.value),text:$('#reader-content').value.trim()};
    if(!validInput(review)){status.textContent='닉네임은 줄바꿈·제어문자 없이 1~24자, 내용은 1~2000자, 별점은 정수 1~5점으로 입력해 주세요.';return;}
    submitting=true;submit.disabled=true;form.setAttribute('aria-busy','true');status.textContent='공개 리뷰를 등록하는 중입니다.';
    try{
      const {response,data}=await request(`${api}/functions/v1/create-review`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(review)});
      if(response.status===201&&validReview(data?.review)){
        // Invalidate any older GET before displaying the confirmed server result.
        ++generation;loading=false;
        publicReviews=[normalize(data.review),...publicReviews.filter(r=>r.id!==data.review.id)];render();list.scrollTop=0;
        form.reset();form.querySelectorAll('.reader-rating label').forEach(label=>label.classList.remove('is-filled'));
        status.textContent='리뷰가 공개 등록되었습니다. 다른 방문자도 볼 수 있습니다.';
        await load(true);
      }else{
        const messages={400:'입력 내용을 확인해 주세요.',409:'같은 리뷰가 이미 등록되었습니다. 공개 목록을 확인해 주세요.',429:'등록 제한에 도달했습니다. 잠시 후 다시 시도해 주세요.',401:'공개 키 또는 서버 접근 설정을 확인해야 합니다.',403:'이 접속 주소에서 등록이 허용되지 않았거나 서버 접근이 거절되었습니다.'};
        let message=messages[response.status]||'등록에 실패했습니다. 입력 내용은 유지됩니다.';
        if(response.status===429){
          const retry=response.headers.get('Retry-After');
          const seconds=retry&&/^\d+$/.test(retry)?Number(retry):retry?Math.ceil((Date.parse(retry)-Date.now())/1000):NaN;
          if(Number.isFinite(seconds)&&seconds>0)message+=` 약 ${seconds}초 후 재시도해 주세요.`;
        }
        if(response.status===503||response.status===201){message='저장 여부를 확인하지 못했습니다. 공개 목록을 확인한 뒤 필요하면 직접 다시 시도해 주세요.';await load(true);}
        if(response.status===409)await load(true);
        status.textContent=message;
      }
    }catch{
      status.textContent=publishableKey?'연결이 끊겼거나 시간이 초과되어 저장 여부를 확인하지 못했습니다. 공개 목록을 확인한 뒤 필요하면 직접 다시 시도해 주세요.':'공개 키가 없어 등록할 수 없습니다. 입력 내용은 유지됩니다.';
      await load(true);
    }finally{submitting=false;submit.disabled=false;form.setAttribute('aria-busy','false');}
  });
  showPage(1);render();load(true);
  // Refresh on re-entry and BFCache restoration, without polling or persisted server caches.
  if('IntersectionObserver' in window){
    let entered=false,wasVisible=false;
    const observer=new IntersectionObserver(entries=>{
      const visible=entries.some(entry=>entry.isIntersecting);
      if(visible&&!wasVisible){if(entered)load(true);else{entered=true;if(!loading)load(true);}}
      wasVisible=visible;
    });observer.observe(root);
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)load(true);});
})();
