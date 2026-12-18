(() => {
  'use strict';
  const pages=[
    {title:'일일촬영표 지침사항',items:[['총 촬영 시간은 16시간을 초과할 수 없다.'],['일촬표에는 정리와 철수 시간과 출퇴근 시간을 포함해야 한다.'],['최소 6시간의 수면 시간을 보장해야 한다.']]},
    {title:'식사 지침사항',items:[['식사를 반드시 제공한다.'],['식사 시간은 최소 30분으로 보장한다.']]},
    {title:'새벽촬영 지침사항',items:[['03:00를 넘어가는 경우 새벽 촬영이다.'],['새벽 촬영 시 모든 스태프에게 최소 30분 이상의 휴식과 간식 시간을 보장한다.']]},
    {title:'운전자 안전',items:[['다음 세 가지 중 하나를 적용한다.',['운행 전 1시간 휴식','운전자 업무 시간은 12시간 초과 불가','대체 운전자 배치']],['운전자는 안전 운행이 어렵다고 판단되면 운행을 거부할 수 있다.'],['촬영 종료 후 운전자는 PD에게 귀가 보고를 한다.']]},
    {title:'기상 지침사항',items:[['기온이 33도 이상인 경우 3시간마다 최소 10분 수분 섭취 시간을 가진다.'],['기온이 너무 낮거나 높을 때 3시간마다 최소 10분 실내 휴식을 해야 한다.'],['폭염 상황에서 촬영을 지속하는 경우 스태프를 교대해 휴식 시간을 보장한다.'],['기상 조건으로 촬영이 어렵다고 판단되면 중단하거나 일정을 변경한다.']]},
    {title:'사비정산 지침사항',items:[['교통비를 제작비로 정산한다.'],['사비 정산은 촬영 종료 후 15일 이내에 완료해야 한다.']]},
    {title:'공지사항',items:[['키 스태프의 단톡이 개설되면 본 지침을 1회 공지한다.'],['촬영 스태프 전체 단톡이 개설되면 본 지침을 1회 공지한다.']]},
    {title:'지침 위반 시 조치',items:[['지침을 준수하지 않는 경우 해당 촬영 출근 및 참여를 거부할 수 있다.'],['거부한 스태프에게 불이익을 주어서는 안 된다.']]},
    {title:'시행 및 개정',items:[['본 지침은 시행일로부터 3개월간 시범 운영한다.'],['이후 개선 사항을 받아 검토하여 개정한다.']]}
  ];
  const sources={schedule:{page:1,rows:[0,2]},weather:{page:5,rows:[2]},stop:{page:5,rows:[3]},driver:{page:4,rows:[0]},travel:{page:6,rows:[0]},refusal:{page:4,rows:[1]},violation:{page:8,rows:[0,1]},penalty:{page:8,rows:[1]}};
  const NS='http://www.w3.org/2000/svg';
  function node(tag,attrs={},text){const n=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!==undefined)n.textContent=text;return n;}
  // Deterministic line layout keeps the summary and highlight coordinates identical in every section.
  function wrap(text,max=22){const lines=[];let line='';for(const word of text.split(' ')){const next=line?line+' '+word:word;if(next.length>max&&line){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
  function build(number){
    const page=pages[number-1],g=node('g',{'class':'summary-page'}),rows=[];
    const bodyHeight = page.items.reduce((height, [body, details]) => height + wrap(body).length * 58 + (details || []).reduce((n, detail) => n + wrap('· ' + detail, 26).length * 46, 0) + 26, 0);
    const offsetY = Math.max(0, (960 - (350 + bodyHeight)) / 2);
    g.append(node('rect',{width:1206,height:1030,fill:'#fff'}));
    g.append(node('text',{x:603,y:82+offsetY,'text-anchor':'middle','class':'summary-kicker'},'국민대학교 영화전공'));
    g.append(node('text',{x:603,y:152+offsetY,'text-anchor':'middle','class':'summary-heading'},'촬영현장 필수지침'));
    g.append(node('text',{x:76,y:270+offsetY,'class':'summary-section'},page.title));
    let y=350+offsetY;
    page.items.forEach(([body,details],index)=>{
      const top=y-44,lines=[];
      g.append(node('text',{x:96,y,'class':'summary-number'},String(index+1).padStart(2,'0')));
      wrap(body).forEach(line=>{const text=node('text',{x:186,y,'class':'summary-body'},line);g.append(text);const mark=[183,y-36,0,48];mark.textNode=text;lines.push(mark);y+=58;});
      if(details)details.forEach(detail=>{wrap('· '+detail,26).forEach(line=>{const text=node('text',{x:194,y,'class':'summary-detail'},line);g.append(text);const mark=[191,y-32,0,43];mark.textNode=text;lines.push(mark);y+=46;});});
      rows.push({area:[76,top,1050,y-top],marks:lines});y+=26;
    });
    g.append(node('text',{x:1110,y:990,'text-anchor':'end','class':'summary-footer'},`${String(number).padStart(2,'0')} / 09`));
    return {group:g,rows};
  }
  function target(source){const spec=sources[source],sheet=build(spec.page),selected=spec.rows.map(i=>sheet.rows[i]);const y=Math.min(...selected.map(r=>r.area[1])),bottom=Math.max(...selected.map(r=>r.area[1]+r.area[3]));return {page:spec.page,group:sheet.group,area:[76,y,1050,bottom-y],marks:selected.flatMap(r=>r.marks)};}
  function measureMark(mark){
    const box=mark.textNode.getBBox();
    mark[0]=box.x-3;mark[1]=box.y+box.height*.18;mark[2]=box.width+6;mark[3]=box.height*.82;
    return mark;
  }
  window.GuidelineSummary={pages,build,target,measureMark};
  const carousel=document.querySelector('.guidelines-carousel'),dots=document.querySelector('.carousel-dots');
  if(!carousel||!dots)return;
  carousel.replaceChildren();dots.replaceChildren();
  pages.forEach((page,i)=>{
    const slide=document.createElement('div');slide.className='guideline-slide';slide.setAttribute('role','group');slide.setAttribute('aria-label',`${page.title} · ${i+1} / 9`);
    const sheet=document.createElement('div');sheet.className='guideline-document';
    const svg=node('svg',{viewBox:'0 0 1206 1030',role:'img','aria-label':page.title});const built=build(i+1);svg.append(built.group);
    const triggers=i===0?[[0,2],[2,3]]:i===1?[[0,4],[1,4]]:[];
    sheet.append(svg);sheet.summaryRows=built.rows;slide.append(sheet);carousel.append(slide);
    const highlights=[];
    triggers.forEach(([row,step])=>built.rows[row].marks.forEach(mark=>{
      const rect=node('rect',{'class':'marker summary-marker','data-step':step});svg.append(rect);highlights.push({rect,mark});
    }));
    const measure=()=>highlights.forEach(({rect,mark})=>{
      const [x,y,width,height]=measureMark(mark);Object.entries({x,y,width,height}).forEach(([k,v])=>rect.setAttribute(k,v));
    });
    measure();document.fonts.ready.then(measure);
    const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label',`${i+1}쪽 ${page.title}`);if(!i)dot.setAttribute('aria-current','true');dots.append(dot);
  });
  const likes=document.querySelector('.like-animation');likes.replaceChildren();
  for(let i=0;i<9;i++){
    const heart=node('svg',{viewBox:'0 0 24 24','aria-hidden':'true','class':i===0?'like-button-heart':'like-burst-heart'});
    const streamIndex=i-1;
    heart.style.setProperty('--heart-delay',`${Math.max(0,streamIndex)*.19}s`);
    heart.style.setProperty('--heart-drift',`${(streamIndex%2?-1:1)*(18+streamIndex*7)}px`);
    heart.append(node('path',{d:'M12 21s-9-5.8-9-12.2C3 3.4 9.5 2.1 12 6c2.5-3.9 9-2.6 9 2.8C21 15.2 12 21 12 21Z'}));likes.append(heart);
  }
})();
