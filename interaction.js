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
const r=popup.getBoundingClientRect(),pad=Math.max(24,Math.min(56,innerWidth*.035)),topSafe=90;
if(mode==='touch'){leader.style.display='none';return}
if(!dock){
const boxes=[];home.querySelectorAll('h1 a,h2 a').forEach(el=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const range=document.createRange();range.selectNodeContents(walk.currentNode);for(const q of range.getClientRects()){if(q.bottom>0&&q.top<innerHeight&&q.width>0)boxes.push(q)}}});
const badge=document.querySelector('#wpcom-preview-site-badge');if(badge)boxes.push(badge.getBoundingClientRect());
const section=active.closest('.v2-opening,.v2-work'),sr=section.getBoundingClientRect(),preferred=section.matches('.v2-soom,.v2-secret')?'left':'right';
const ys=[sr.top+32,(innerHeight-r.height)*.46,innerHeight-r.height-pad,topSafe];
let best=null;
for(const side of ['left','right'])for(const rawY of ys){
const left=side==='right'?innerWidth-pad-r.width:pad,top=Math.max(topSafe,Math.min(innerHeight-r.height-pad,rawY));
let overlap=0;for(const q of boxes){overlap+=Math.max(0,Math.min(left+r.width+20,q.right)-Math.max(left-20,q.left))*Math.max(0,Math.min(top+r.height+20,q.bottom)-Math.max(top-20,q.top))}
const distance=Math.hypot(x-Math.max(left,Math.min(left+r.width,x)),y-Math.max(top,Math.min(top+r.height,y)));
const score=overlap*100+Math.abs(distance-189)+(side===preferred?0:1000);
if(!best||score<best.score)best={left,top,score};
}dock=best;
}
popup.style.left=dock.left+'px';popup.style.top=dock.top+'px';
const left=dock.left,top=dock.top,right=left+r.width,bottom=top+r.height;
let endX=Math.max(left,Math.min(right,x)),endY=Math.max(top+14,Math.min(bottom-14,y));
if(x>=left&&x<=right){endY=y<top?top:bottom}
leader.setAttribute('viewBox','0 0 '+innerWidth+' '+innerHeight);leader.querySelector('path').setAttribute('d','M '+x+' '+y+' L '+endX+' '+endY);leader.querySelector('circle').setAttribute('cx',x);leader.querySelector('circle').setAttribute('cy',y);leader.style.display='block';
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

}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

// Accessible language selection without WordPress page restrictions
(function(){const links=document.querySelectorAll('.home-language a');function setLang(){const code=location.hash==='#home-de'?'de':location.hash==='#home-ko'?'ko':'en';document.documentElement.lang=code;links.forEach(x=>{x.classList.toggle('active',x.id==='home-'+code);x.setAttribute('aria-current',x.id==='home-'+code?'true':'false')});}window.addEventListener('hashchange',setLang);setLang()})();

// GitHub project Pages uses /LL/; a future custom domain uses the root.
(function(){const prefix=location.hostname.endsWith('.github.io')?'/LL':'';if(!prefix)return;for(const a of document.querySelectorAll('a[href^="/"]')){const href=a.getAttribute('href');if(href&&!href.startsWith('//'))a.setAttribute('href',prefix+href)}})();

// Keep legacy #lang-ko selectors while presenting the requested KR label.
(function(){for(const a of document.querySelectorAll('.language-switch a#lang-ko'))a.textContent='KR';})();
