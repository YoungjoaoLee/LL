(function(){
function init(){
const home=document.querySelector('.v2-home');if(!home||home.classList.contains('hover-ready'))return;
const popup=document.createElement('aside');popup.className='on-record';popup.id='on-record';popup.setAttribute('aria-label','Work record');popup.hidden=true;
const close=document.createElement('button');close.type='button';close.className='on-record-close';close.textContent='Close ×';close.setAttribute('aria-label','Close work record');
const content=document.createElement('div');popup.append(close,content);document.body.append(popup);
const ns='http://www.w3.org/2000/svg';const leader=document.createElementNS(ns,'svg');leader.classList.add('on-record-leader');leader.setAttribute('aria-hidden','true');leader.innerHTML='<path fill="none" stroke="currentColor" stroke-width="0.6"/><circle r="1.5" fill="currentColor"/>';document.body.append(leader);leader.style.display='none';
function halftone(sourceImage){const image=new Image();image.crossOrigin='anonymous';image.alt=sourceImage.alt;const canvas=document.createElement('canvas');canvas.className='on-record-image';canvas.width=552;canvas.height=310;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',image.alt+' — monochrome dot print');const ctx=canvas.getContext('2d');const draw=()=>{try{const sample=document.createElement('canvas');sample.width=552;sample.height=310;const s=sample.getContext('2d',{willReadFrequently:true});s.fillStyle='#fff';s.fillRect(0,0,552,310);const scale=Math.min(552/image.naturalWidth,310/image.naturalHeight),w=image.naturalWidth*scale,ht=image.naturalHeight*scale;s.drawImage(image,(552-w)/2,(310-ht)/2,w,ht);const data=s.getImageData(0,0,552,310).data;ctx.fillStyle='#fafafa';ctx.fillRect(0,0,552,310);ctx.fillStyle='#181818';for(let y=2;y<310;y+=4){for(let x=2;x<552;x+=4){const i=(y*552+x)*4,l=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;const r=Math.sqrt(Math.max(0,1-Math.pow(l,.8)))*2.7;if(r>.2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}}}}catch(error){ctx.filter='grayscale(1)';ctx.drawImage(image,0,0,552,310)}};image.addEventListener('load',draw,{once:true});image.src=sourceImage.currentSrc||sourceImage.src;return canvas;}
let active=null, mode='pointer',dock=null;
function hide(){popup.hidden=true;leader.style.display='none';active=null;home.querySelectorAll('.on-record-toggle').forEach(b=>b.setAttribute('aria-expanded','false'));}
function position(x,y){
 if(mode==='touch'){popup.style.removeProperty('max-height');leader.style.display='none';return}
 const vw=innerWidth,vh=innerHeight,pad=Math.max(16,Math.min(34,vw*.026));
 const header=document.querySelector('.sitehead'),headerBottom=header?header.getBoundingClientRect().bottom:0;
 const topSafe=Math.max(pad,Math.min(vh*.22,headerBottom+12));
 popup.style.setProperty('max-height',Math.max(120,vh-topSafe-pad)+'px','important');
 const {width:w,height:h}=popup.getBoundingClientRect();
 const openingRecord=vw>=960&&!!active?.closest('.v2-opening');
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),v));
 const nearest=(box)=>({x:clamp(x,box.left,box.left+w),y:clamp(y,box.top,box.top+h)});
 const distance=(box)=>{const p=nearest(box);return Math.hypot(x-p.x,y-p.y)};
 // Keep the record steady for ordinary cursor movement; redock only if the
 // cursor has moved far enough that the leader becomes disproportionate.
 if(!dock||(!openingRecord&&(distance(dock)>164||distance(dock)<28))||(openingRecord&&(y<dock.top-40||y>dock.top+h+40))){
  const boxes=[];
  const addText=(el)=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const node=walk.currentNode;if(!node.nodeValue.trim())continue;const range=document.createRange();range.selectNodeContents(node);for(const q of range.getClientRects()){if(q.bottom>topSafe&&q.top<vh&&q.width>0&&q.height>0)boxes.push({left:q.left,right:q.right,top:q.top,bottom:q.bottom,active:el===active})}}};
  home.querySelectorAll('h1 a,h2 a,.v2-end a,.v2-topline p,.home-language a,.home-scroll-cue').forEach(addText);
  const badge=document.querySelector('#wpcom-preview-site-badge');if(badge){const q=badge.getBoundingClientRect();boxes.push({left:q.left,right:q.right,top:q.top,bottom:q.bottom,active:false})}
  const gap=clamp(vw*.05,48,78),ideal=82;
  const xs=[x+gap,x+ideal,x-w-gap,x-w-ideal,x-w*.5,x-w*.25,x-w*.75,pad,vw-pad-w];
  const activeRight=Math.max(0,...boxes.filter(q=>q.active).map(q=>q.right));
  const openingLeft=clamp(Math.max(vw*.52,activeRight+clamp(vw*.07,64,100)),pad,vw-pad-w);
  if(openingRecord)xs.push(openingLeft);
  const ys=[y-h*.48,y-h*.28,y-h*.7,y+gap,y-h-gap,topSafe,vh-pad-h];
  for(const q of boxes){const gap=q.active?16:6;xs.push(q.right+gap,q.left-w-gap);ys.push(q.bottom+gap,q.top-h-gap)}
  const X=[...new Set(xs.map(v=>Math.round(clamp(v,pad,vw-pad-w))))],Y=[...new Set(ys.map(v=>Math.round(clamp(v,topSafe,vh-pad-h))))];
  let best=null;
  for(const left of X)for(const top of Y){
   const candidate={left,top};let activeArea=0,otherArea=0;
   for(const q of boxes){
    const inset=q.active?10:0;
    const area=Math.max(0,Math.min(left+w+inset,q.right)-Math.max(left-inset,q.left))*Math.max(0,Math.min(top+h+inset,q.bottom)-Math.max(top-inset,q.top));
    if(q.active)activeArea+=area;else otherArea+=area;
   }
   const d=distance(candidate),p=nearest(candidate);
   // Never cover the active title; prefer a near-title location over
   // distant whitespace, while penalizing intrusion into other titles.
   const score=activeArea*25+otherArea*.15+(openingRecord?Math.abs(left-openingLeft)*8+d*.08+Math.abs(p.y-y)*.4:Math.abs(d-ideal)*1.4+Math.max(0,d-128)*1.8+Math.abs(p.y-y)*.22);
   if(!best||score<best.score)best={left,top,score};
  }
  if(best)dock=best;
 }
 if(!dock)return;
 popup.style.left=dock.left+'px';popup.style.top=dock.top+'px';
 const left=dock.left,top=dock.top,right=left+w,bottom=top+h;
 let endX=clamp(x,left,right),endY=clamp(y,top,bottom);
 if(x>=left&&x<=right&&y>=top&&y<=bottom){
  const edges=[[x,top,y-top],[x,bottom,bottom-y],[left,y,x-left],[right,y,right-x]].sort((a,b)=>a[2]-b[2]);[endX,endY]=edges[0];
 }
 leader.setAttribute('viewBox','0 0 '+vw+' '+vh);
 leader.querySelector('path').setAttribute('d','M '+x+' '+y+' L '+endX+' '+endY);leader.querySelector('circle').setAttribute('cx',x);leader.querySelector('circle').setAttribute('cy',y);leader.style.display='block';
}
const specs=[[".v2-opening",".v3-first-image img",[["REF","01"],["YEAR","2023"],["MEDIUM","Single-channel video, 4K"],["DURATION","21:04"],["WITH","Sound / Artist book"]]],[".v2-soom",".v2-soom img",[["REF","08"],["YEAR","2020"],["MEDIUM","Single-channel video, HD"],["DURATION","2:27"]]],[".v2-camouflage",".v2-camouflage img",[["REF","09"],["YEAR","2020"],["MEDIUM","Single-channel video, 4K"],["DURATION","2:26"]]],[".v2-fetal",".v2-fetal img",[["REF","11"],["YEAR","2019"],["MEDIUM","Performance, installation"],["MATERIAL","Incense sticks made from human hair"],["DOCUMENTATION","HD video, 5:57"]]],[".v2-ecdysis",".v2-ecdysis img",[["REF","07"],["YEAR","2021"],["MEDIUM","Sound, storyboard"],["DURATION","Sound 9:38 / Storyboard 0:37"]]],[".v2-secret",".v2-secret img",[["REF","13"],["YEAR","2017"],["MEDIUM","Participatory performance, drawing"],["DURATION","10 hours"]]]];
specs.forEach(([sel,imgsel,rows])=>{
const section=home.querySelector(sel),heading=section&&section.querySelector('h1,h2'),link=heading&&heading.querySelector('a'),source=home.querySelector(imgsel);if(!link||!source)return;
const thumb=source.cloneNode();thumb.removeAttribute('loading');thumb.removeAttribute('sizes');thumb.removeAttribute('srcset');thumb.className='on-record-image';const print=halftone(source);
function show(e,touch){dock=null;active=link;mode=touch?'touch':'pointer';content.replaceChildren();const cap=document.createElement('p');cap.className='on-record-id';cap.textContent='ON LEE / WORK RECORD '+rows[0][1];const title=document.createElement('p');title.className='on-record-title';title.textContent=link.innerText.replace(/\s+/g,' ');const table=document.createElement('table');const body=document.createElement('tbody');rows.forEach(([label,value])=>{const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.scope='row';th.textContent=label;td.textContent=value;tr.append(th,td);body.append(tr)});table.append(body);content.append(cap,print,title,table);popup.dataset.mode=mode;popup.hidden=false;const r=link.getBoundingClientRect();position(e&&e.clientX||r.left+Math.min(r.width/2,120),e&&e.clientY||r.bottom);if(touch){popup.style.left='16px';popup.style.top='auto';}}
link.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show(e,false)});
link.addEventListener('pointermove',e=>{if(active===link&&mode==='pointer')position(e.clientX,e.clientY)});
link.addEventListener('pointerleave',()=>{if(mode==='pointer')hide()});
link.addEventListener('focus',()=>show(null,false));link.addEventListener('blur',hide);
const button=document.createElement('button');button.type='button';button.className='on-record-toggle';button.textContent='View record +';button.setAttribute('aria-controls','on-record');button.setAttribute('aria-expanded','false');heading.after(button);
button.addEventListener('click',()=>{if(active===link&&!popup.hidden){hide()}else{show(null,true);button.setAttribute('aria-expanded','true')}});
});
close.addEventListener('click',hide);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});window.addEventListener('scroll',()=>{if(mode==='pointer')hide()},{passive:true});window.addEventListener('resize',hide);
home.classList.add('hover-ready');
const opening=home.querySelector('.v2-opening');
if(opening&&home.querySelector('.home-scroll-cue')){
 const measureOpening=()=>opening.style.setProperty('--opening-top',Math.round(opening.getBoundingClientRect().top+scrollY)+'px');
 measureOpening();
 window.addEventListener('resize',measureOpening,{passive:true});
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(measureOpening);
  [document.querySelector('.sitehead'),home.querySelector('.home-language'),home.querySelector('.v2-topline')].filter(Boolean).forEach(el=>observer.observe(el));
 }
 if(document.fonts)document.fonts.ready.then(measureOpening);
}

}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

// Shared language register: one selector on every page, persistent preference.
(function(){
 const languages=['en','de','ko'], labels={en:'EN',de:'DE',ko:'KR'};
 const root=document.documentElement;
 const main=document.querySelector('main');
 if(!main)return;
 const path=location.pathname.replace(/\/index\.html$/,'').replace(/\/$/,'');
 const isInfo=path.endsWith('/about-2'), isContact=path.endsWith('/contact');
 const home=main.classList.contains('v2-home');
 const existing=Array.from(document.querySelectorAll('.home-language,.language-switch'));
 let bar=existing.shift();
 if(!bar){
   bar=document.createElement('div');
   bar.className='language-switch';
   main.prepend(bar);
 }
 existing.forEach(el=>el.remove());
 bar.classList.add('site-language-register');
 bar.setAttribute('role','group');
 bar.setAttribute('aria-label','Language');
 bar.replaceChildren();
 const style=document.createElement('style');
 style.textContent=`
 .site-language-register{display:flex!important;justify-content:flex-end!important;align-items:baseline!important;gap:12px!important;font:400 16px/1.55 Arial,Helvetica,sans-serif!important;color:#171717!important;white-space:nowrap!important}
 .site-language-register a{font:inherit!important;color:inherit!important;text-decoration:none!important;display:inline-block!important}
 .site-language-register a[aria-current="true"]{text-decoration:underline!important;text-underline-offset:4px}
 .site-language-register .lang-divider{font:inherit!important}
 @media(max-width:700px){body main .site-language-register,body main .site-language-register a,body main .site-language-register .lang-divider,body #main .site-language-register,body #main .site-language-register a,body #main .site-language-register .lang-divider,body main.v2-home .site-language-register,body main.v2-home .site-language-register a{font:400 clamp(12px,3.2vw,15px)/1.55 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}body main .site-language-register{gap:9px!important}}

 @media(max-width:700px){
 html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
 body.archive-page .layout{padding-inline:clamp(12px,4vw,28px)!important}
 body.archive-page #main .record-strip,body.archive-page #main .record-strip :is(p,span,a){font:400 11px/1.55 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .record-strip a{text-decoration:none!important}
 body.archive-page #main .site-language-register,body.archive-page #main .site-language-register a,body.archive-page #main .site-language-register .lang-divider{font:400 12px/1.55 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .site-language-register a{text-decoration:none!important}
 body.archive-page #main .site-language-register a[aria-current="true"]{text-decoration:underline!important;text-underline-offset:4px}
 body.archive-page #main h1.catalogue-title,body.archive-page #main .on-info h1{font:400 26px/1.2 Arial,Helvetica,sans-serif!important;letter-spacing:-.035em!important}
 body.archive-page #main:has(h1.catalogue-title) h2{font:400 13px/1.55 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .on-info .info-identity p{font:400 13px/1.55 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .on-info .info-bio p,body.archive-page #main .on-info .info-bio p a{font:400 13px/1.7 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .on-info .info-grid{grid-template-columns:1fr!important;margin-left:0!important;gap:18px!important}
 body.archive-page #main h1.page-title{font:400 clamp(25px,7vw,38px)/1.08 Arial,Helvetica,sans-serif!important;letter-spacing:-.045em!important}
 body.archive-page #main figcaption{font-size:11px!important;line-height:1.55!important}
 body.archive-page #main .ad-meta,body.archive-page #main .ad-meta :is(dt,dd,dl,p,span){font-size:11px!important;line-height:1.6!important}
 body.archive-page #main .ad-meta dl{grid-template-columns:minmax(65px,27%) minmax(0,1fr)!important}
 body.archive-page #main .ad-intro p,body.archive-page #main .language-copy p{font:400 13px/1.7 Arial,Helvetica,sans-serif!important;letter-spacing:0!important}
 body.archive-page #main .ad-meta a.film-link,body.archive-page #main a.film-link{font-size:13px!important;line-height:1.55!important}
 body.archive-page #main .record-navigation,body.archive-page #main .related-records:not(.lineage-graph){font-size:12px!important}
 }
 `;
 document.head.append(style);
 const elements={};
 languages.forEach((lang,i)=>{
   if(i){const sep=document.createElement('span');sep.className='lang-divider';sep.textContent='/';sep.setAttribute('aria-hidden','true');bar.append(sep);}
   const a=document.createElement('a');a.textContent=labels[lang];a.href='#'+(home?'home':'lang')+'-'+lang;a.id=(home?'home':'lang')+'-'+lang;a.setAttribute('hreflang',lang);
   a.addEventListener('click',e=>{e.preventDefault();select(lang,true)});
   bar.append(a);elements[lang]=a;
 });
 const translations={
 'Selected works':['Selected works','Ausgewählte Arbeiten','주요 작품'],
 'Language':['Language','Sprache','언어'],
 'CATALOGUE':['CATALOGUE','KATALOG','카탈로그'],
 'Work index.':['Work index.','Werkverzeichnis.','작품 인덱스.'],
 'Exhibition index.':['Exhibition index.','Ausstellungsverzeichnis.','전시 인덱스.'],
 'Artworks':['Artworks','Kunstwerke','예술 작품'],
 'Film':['Film','Film','영화'],
 'Acting':['Acting','Schauspiel','연기'],
 'Theatre':['Theatre','Theater','연극'],
 'Info.':['Info.','Info.','소개.'],
 'Contact.':['Contact.','Kontakt.','연락처.'],
 'Email':['Email','E-Mail','이메일'],
 'No.':['No.','Nr.','번호'],
 'Work':['Work','Werk','작품'],
 'Year':['Year','Jahr','연도'],
 'Form':['Form','Medium','형식'],
 'Exhibition':['Exhibition','Ausstellung','전시'],
 'Venue / Location':['Venue / Location','Ort / Institution','장소 / 기관'],
 'Back to index ↗':['Back to index ↗','Zum Verzeichnis ↗','인덱스로 돌아가기 ↗'],
 'Work index +':['Work index +','Werkverzeichnis +','작품 인덱스 +'],
 'On Lee / Information +':['On Lee / Information +','On Lee / Information +','On Lee / 소개 +'],
 'View record +':['View record +','Eintrag ansehen +','작품 정보 +']
 };

 Object.assign(translations,{"Media Wall Exhibition":["Media Wall Exhibition","Medienwand-Ausstellung","미디어월 전시"],"Live Performance":["Live Performance","Live-Performance","라이브 퍼포먼스"],"Curated Group Exhibition":["Curated Group Exhibition","Kuratierte Gruppenausstellung","기획 단체전"],"Curated Screening":["Curated Screening","Kuratiertes Screening","기획 상영"],"Collaborative Video Mapping":["Collaborative Video Mapping","Gemeinschaftliches Videomapping","공동 비디오 매핑"]});
 Object.assign(translations,{"Performance Exhibition":["Performance Exhibition","Performance-Ausstellung","퍼포먼스 전시"],"Public Art Exhibition":["Public Art Exhibition","Ausstellung im öffentlichen Raum","공공예술 전시"]});
 Object.assign(translations,{"Performance":["Performance","Performance","퍼포먼스"],"Video":["Video","Video","영상"],"Video · sound":["Video · sound","Video · Ton","영상 · 사운드"],"Video · sound · artist book":["Video · sound · artist book","Video · Ton · Künstlerbuch","영상 · 사운드 · 아티스트 북"],"Video · Full HD":["Video · Full HD","Video · Full HD","영상 · Full HD"],"Participatory performance":["Participatory performance","Partizipative Performance","참여형 퍼포먼스"],"Sound · storyboard":["Sound · storyboard","Ton · Storyboard","사운드 · 스토리보드"],"Simulation":["Simulation","Simulation","시뮬레이션"],"Performance · installation":["Performance · installation","Performance · Installation","퍼포먼스 · 설치"],"Installation":["Installation","Installation","설치"],"Performance · video":["Performance · video","Performance · Video","퍼포먼스 · 영상"],"Film · performance":["Film · performance","Film · Performance","영화 · 퍼포먼스"],"Screening":["Screening","Screening","상영"],"Group Exhibition":["Group Exhibition","Gruppenausstellung","단체전"],"Group exhibition":["Group exhibition","Gruppenausstellung","단체전"],"Solo Exhibition":["Solo Exhibition","Einzelausstellung","개인전"],"Special Exhibition":["Special Exhibition","Sonderausstellung","특별전"],"Cologne Bonn Airport":["Cologne Bonn Airport","Flughafen Köln/Bonn","쾰른 본 공항"],"Cologne, Germany":["Cologne, Germany","Köln, Deutschland","쾰른, 독일"],"Denver, Colorado, USA":["Denver, Colorado, USA","Denver, Colorado, USA","덴버, 콜로라도, 미국"],"Seoul, South Korea":["Seoul, South Korea","Seoul, Südkorea","서울, 대한민국"],"New York, USA":["New York, USA","New York, USA","뉴욕, 미국"],"Nashville, USA":["Nashville, USA","Nashville, USA","내슈빌, 미국"],"LA, USA":["LA, USA","Los Angeles, USA","로스앤젤레스, 미국"],"Monheim am Rhein, Germany":["Monheim am Rhein, Germany","Monheim am Rhein, Deutschland","몬하임 암 라인, 독일"],"Lille, France":["Lille, France","Lille, Frankreich","릴, 프랑스"],"Tampere, Finland":["Tampere, Finland","Tampere, Finnland","탐페레, 핀란드"],"AI Art Gallery":["AI Art Gallery","AI Art Gallery","AI 아트 갤러리"],"AI Art Gellery":["AI Art Gellery","AI Art Gallery","AI 아트 갤러리"]});
 const catalogueNodes=[];
 main.querySelectorAll('figure.catalogue tbody td:nth-child(4),figure.catalogue tbody td:nth-child(2) small').forEach(el=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const node=walk.currentNode,key=node.nodeValue.trim();if(Object.hasOwn(translations,key))catalogueNodes.push([node,key,node.nodeValue]);}});

 const officialTitles={'Absolute Dating':'절대연대측정법','Requiem of Geepnae':'지프내 레퀴엠','Ecdysis':'탈피','ECDYSIS':'탈피'};
 const titleNodes=[];
 main.querySelectorAll('figure.catalogue tbody td:nth-child(2),h1.page-title,h2.page-title,.v2-ecdysis h1 a,.v2-ecdysis h2 a').forEach(el=>{
   const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){
     const node=walk.currentNode,original=node.nodeValue;
     const key=original.trim().replace(/\s*↗$/,'');
     if(Object.hasOwn(officialTitles,key))titleNodes.push([node,key,original]);
   }
 });
 const homeTitle=home?main.querySelector('.v2-opening .v2-display a'):null;
 const homeTitleFirst=homeTitle?Array.from((homeTitle.querySelector('.v2-title-hit')||homeTitle).childNodes).find(n=>n.nodeType===3&&n.nodeValue.trim()==='Absolute'):null;
 const homeTitleSecond=homeTitle?homeTitle.querySelector('.v2-indent'):null;
 const bio={
  "en": "Based in Germany and South Korea, On Lee investigates gender and diaspora, displacement and embodiment, and the performativity of existence. On Lee explores the expansive possibilities of the body through a range of approaches, including performance and virtual environments.",
  "de": "On Lee lebt und arbeitet in Deutschland und Südkorea und untersucht Gender und Diaspora, Vertreibung und Verkörperung sowie die Performativität des Seins. In Performances und virtuellen Umgebungen sowie weiteren Formaten lotet On Lee die Erweiterungsmöglichkeiten des Körpers aus.",
  "ko": "독일과 한국을 기반으로 활동하는 이온은 젠더와 디아스포라, 변위와 체화, 존재의 수행성을 탐구한다. 퍼포먼스와 가상 환경을 비롯한 다양한 방식으로 몸의 확장 가능성을 탐색한다."
};
 const targets=Array.from(main.querySelectorAll('.record-strip p,.record-strip a,.catalogue-title,.catalogue th mark,.catalogue th,.on-info h1,.info-identity p,h2,.v2-topline span,.v2-end a,.on-record-toggle')).filter(el=>el.children.length===0&&translations[el.textContent.trim()]&&!el.matches('.home-en,.home-de,.home-ko')).map(el=>[el,el.textContent.trim()]);
 const originalBio=isInfo?main.querySelector('.info-bio p'):null;
 if(originalBio)bio.en=originalBio.textContent.replace(/\s+/g,' ').trim();
 function readStored(){try{return localStorage.getItem('onlee-language')}catch(e){return null}}
 function hashLang(){const m=location.hash.match(/^#(?:home|lang)-(en|de|ko)$/);return m&&m[1]}
 function select(lang,save){
   if(!languages.includes(lang))lang='en';
   root.lang=lang;root.dataset.siteLanguage=lang;
   const navLabels={en:['Index','Exhibitions','Info','Contact'],de:['Index','Ausstellungen','Info','Kontakt'],ko:['작품','전시','소개','연락처']};
   document.querySelectorAll('.sitehead .topnav a').forEach((el,i)=>{if(navLabels[lang][i])el.textContent=navLabels[lang][i];});
   document.querySelectorAll('.sitehead .wordmark').forEach(el=>{el.textContent=lang==='ko'?'이온':'ON LEE';});
   main.querySelectorAll('.info-identity p').forEach(el=>{if(['On Lee','이온'].includes(el.textContent.trim()))el.textContent=lang==='ko'?'이온':'On Lee';});
   if(save){
     try{localStorage.setItem('onlee-language',lang)}catch(e){}
     try{const u=new URL(location.href);u.searchParams.set('lang',lang);if(hashLang())u.hash='';history.replaceState(null,'',u)}catch(e){}
   }
   for(const key of languages){elements[key].setAttribute('aria-current',key===lang?'true':'false');elements[key].classList.toggle('active',key===lang);}
   const groups=new Set(Array.from(main.querySelectorAll('.copy-en,.copy-de,.copy-ko')).map(el=>el.parentElement));
   groups.forEach(parent=>{
     const items=Array.from(parent.children).filter(el=>el.matches('.copy-en,.copy-de,.copy-ko'));
     const chosen=items.some(el=>el.classList.contains('copy-'+lang))?lang:items.some(el=>el.classList.contains('copy-en'))?'en':null;
     if(!chosen)return;
     items.forEach(el=>el.style.setProperty('display',el.classList.contains('copy-'+chosen)?(el.tagName==='SPAN'?'inline':'block'):'none','important'));
   });
   main.querySelectorAll('.home-en,.home-de,.home-ko').forEach(el=>el.style.setProperty('display',el.classList.contains('home-'+lang)?'inline':'none','important'));
   const n=languages.indexOf(lang);
   targets.forEach(([el,key])=>{el.textContent=translations[key][n]});
   catalogueNodes.forEach(([node,key,original])=>{node.nodeValue=original.replace(key,translations[key][n]);});
   titleNodes.forEach(([node,key,original])=>{node.nodeValue=lang==='ko'?original.replace(key,officialTitles[key]):original;});
   if(homeTitleFirst&&homeTitleSecond){homeTitleFirst.nodeValue=lang==='ko'?'절대':'Absolute';homeTitleSecond.textContent=lang==='ko'?'연대측정법':'Dating';}
   if(originalBio){originalBio.textContent=bio[lang];if(lang==='en'){const split=bio[lang].indexOf('On Lee explores');if(split>=0){originalBio.textContent=bio[lang].slice(0,split).trimEnd();const second=document.createElement('span');second.style.display='block';second.style.marginTop='1em';second.textContent=bio[lang].slice(split);originalBio.appendChild(second);}}}
 }
 const urlLang=new URLSearchParams(location.search).get('lang');
 select(hashLang()||urlLang||readStored()||'en',!!(hashLang()||urlLang));
 window.addEventListener('hashchange',()=>{const lang=hashLang();if(lang)select(lang,true)});
})();

// GitHub project Pages uses /LL/; a future custom domain uses the root.
(function(){const prefix=location.hostname.endsWith('.github.io')?'/LL':'';if(!prefix)return;for(const a of document.querySelectorAll('a[href^="/"]')){const href=a.getAttribute('href');if(href&&!href.startsWith('//'))a.setAttribute('href',prefix+href)}})();

// Keep legacy #lang-ko selectors while presenting the requested KR label.
(function(){for(const a of document.querySelectorAll('.language-switch a#lang-ko'))a.textContent='KR';})();

