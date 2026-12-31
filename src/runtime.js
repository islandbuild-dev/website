(() => {
const lang = document.documentElement.lang === "es" ? "es" : "en";
'use strict';
const root=document;
const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const canvas=$('#scene'),ctx=(()=>{try{return canvas.getContext('2d',{alpha:false})}catch{return null}})(),preview=$('#hero');
const pauseBtn=$('#pause'),range=$('#speed'),speedText=$('#speed-text'),status=$('#status'),statusText=$('#status-text');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),systemTheme=matchMedia('(prefers-color-scheme: dark)');
const palettes={
 dark:{background:'#080807',colors:['#262421','#3b3530','#544b43','#777069','#a19a91','#c7beb0','#512511','#88401c','#b85523','#db692c','#ff8a43','#ffc18b'],swatches:['#080807','#292720','#a7a19a','#ff6b2a'],description:'Warm near-black, mineral gray and focused orange.'},
 light:{background:'#faf7f2',colors:['#d8d0c6','#bfb4a7','#a09588','#80766b','#625950','#413a34','#dcc0a9','#c58c6a','#c16a3b','#b44b1d','#d95219','#ae350d'],swatches:['#faf7f2','#d3cec6','#625e57','#cc4b12'],description:'Warm ivory, soft mineral gray and deep ember orange.'}
};
let themeChoice='dark',palette=palettes.dark;
try{const saved=localStorage.getItem('island-build-theme');if(['dark','light','system'].includes(saved))themeChoice=saved}catch{}
const ui=/* MOTION_LABELS */{};
let W=0,H=0,dpr=1,points=[],frame=0,t=0,last=0,paused=reduce.matches,visible=true,energy=1,pointer={x:0,y:0,tx:0,ty:0};
try{const savedSpeed=sessionStorage.getItem('island-build-motion-speed');if(savedSpeed!==null){energy=Math.max(0,Math.min(1,Number(savedSpeed)/100));if(!Number.isFinite(energy))energy=1;}paused=reduce.matches||sessionStorage.getItem('island-build-motion-paused')==='true';}catch{}range.value=String(Math.round(energy*100));
const rememberMotion=()=>{try{sessionStorage.setItem('island-build-motion-speed',String(Math.round(energy*100)));sessionStorage.setItem('island-build-motion-paused',String(paused))}catch{}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)},TAU=Math.PI*2;
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function makePoints(){const rand=rng(137+6*89),mobile=W<700;points=[];const lanes=mobile?37:62,n=mobile?105:160;for(let l=0;l<lanes;l++)for(let i=0;i<n;i++)points.push({u:i/(n-1)+(rand()-.5)*.004,v:l/(lanes-1),r:rand(),q:rand()})}
const bins=Array.from({length:palettes.dark.colors.length*5},()=>[]);
function dot(x,y,size,col,alpha=1){if(x<-5||x>W+5||y<-5||y>H+5||!Number.isFinite(x+y+size))return;const a=clamp(alpha,0,1);if(a<.09)return;const band=clamp(Math.round(a*5),1,5)-1;bins[col*5+band].push(x,y,Math.max(.45,size))}
function signal(time){
 const mobile=W<700,cx=mobile?W*.49:W*.68,cy=mobile?H*.75:H*.58;
 const sx=mobile?W*.72:W*.53,sy=mobile?H*.20:H*.40;
 for(const p of points){
  const u=p.u,v=p.v,b=(v-.5)*2,flow=u*TAU*1.1-time*.35;
  const curve=Math.sin(u*3.8-1.5)*.63+Math.sin(u*7.3+1)*.16;
  const squeeze=.20+.63*(1-Math.exp(-Math.pow((u-.56)*3.8,2)));
  const x=cx+(u-.52)*sx*1.85+b*squeeze*sx*.14+Math.sin(flow+b*4)*sx*.028+pointer.x*7;
  const y=cy-(u-.5)*sy*.75+curve*sy+b*squeeze*sy*.7+Math.sin(flow+b*6)*sy*.065+pointer.y*8;
  const core=Math.exp(-Math.pow((v-.56)*8,2)),pulse=Math.pow(Math.max(0,Math.sin(u*18-time*1.35+v*3)),4);
  const col=(core>.54|| (core>.2&&pulse>.7))?clamp(7+Math.floor(core*2.5+pulse*2),7,11):clamp(Math.floor(1.4+core*2+p.r*2+Math.abs(b)),0,5);
  const fade=smooth(0,.14,u)*smooth(1,.87,u);
  dot(x,y,(mobile?.8:1.05)+p.r*.95+core*.45,col,fade*(.35+p.q*.58));
 }
}
function paint(){
 if(!ctx||!W||!H)return;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.fillStyle=palette.background;ctx.fillRect(0,0,W,H);
 for(const bin of bins)bin.length=0;
 // Selected original Signal Flow geometry.
 signal(t);
 for(let j=0;j<bins.length;j++){
   const arr=bins[j];
   if(!arr.length)continue;
   // Bucket by hue and opacity in one pass. CPU cost stays bounded at high density.
   ctx.fillStyle=palette.colors[Math.floor(j/5)];ctx.globalAlpha=(j%5+1)/5;ctx.beginPath();
   for(let i=0;i<arr.length;i+=3){
     const x=arr[i],y=arr[i+1],s=arr[i+2];
     ctx.moveTo(x+s*.5,y);ctx.arc(x,y,s*.5,0,TAU);
   }
   ctx.fill();
 }
 ctx.globalAlpha=1;
}
function applyTheme(){const actual=themeChoice==='system'?(systemTheme.matches?'dark':'light'):themeChoice;document.documentElement.dataset.theme=actual;palette=palettes[actual];for(const b of $$('.theme-btn'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===themeChoice));paint()}
function resize(){if(!ctx)return;const rect=preview.getBoundingClientRect();W=Math.round(rect.width);H=Math.round(rect.height);dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));makePoints();paint();preview.classList.add('has-canvas')}
function updateStatus(){const u=ui[lang],stopped=!ctx||paused||energy===0||!visible||document.hidden;status.dataset.paused=String(stopped);const state=!ctx?u.fallback:paused?u.paused:energy===0?u.still:!visible||document.hidden?u.suspended:"";statusText.textContent=u.animation+(state?' · '+state:'');pauseBtn.textContent=(paused?'▶ '+u.play:'Ⅱ '+u.pause);pauseBtn.setAttribute('aria-label',paused?u.play:u.pause);pauseBtn.setAttribute('aria-pressed',String(paused));speedText.textContent=Math.round(energy*100)+'%';range.setAttribute('aria-label',u.speed);$('#speed-label').textContent=u.speed}
function tick(now){frame=0;if(paused||!visible||document.hidden||energy===0||!ctx)return;if(!last)last=now;const dt=Math.min((now-last)/1000,.05);last=now;t+=dt*(.25+energy*1.36);pointer.x=mix(pointer.x,pointer.tx,.035);pointer.y=mix(pointer.y,pointer.ty,.035);paint();frame=requestAnimationFrame(tick)}
function start(){if(!frame&&!paused&&visible&&!document.hidden&&energy>0&&ctx){last=0;frame=requestAnimationFrame(tick)}updateStatus()}
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;updateStatus()}
const onClick=e=>{
 if(typeof e.target?.closest!=='function')return;
 const theme=e.target.closest('[data-theme-choice]');if(theme){themeChoice=theme.dataset.themeChoice;try{localStorage.setItem('island-build-theme',themeChoice)}catch{}applyTheme();return}
 const menu=e.target.closest('.mobile-menu nav a');if(menu)menu.closest('details').open=false;
};
root.addEventListener('click',onClick);
pauseBtn.addEventListener('click',()=>{paused=!paused;rememberMotion();if(paused)stop();else start()});range.addEventListener('input',()=>{energy=Number(range.value)/100;rememberMotion();if(energy===0)stop();else start()});
preview.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||paused)return;const r=preview.getBoundingClientRect();pointer.tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);pointer.ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1)},{passive:true});preview.addEventListener('pointerleave',()=>{pointer.tx=pointer.ty=0});
const onReduce=e=>{if(e.matches){paused=true;rememberMotion();stop()}};const onVisibility=()=>{if(document.hidden)stop();else start()};const onSystemTheme=()=>{if(themeChoice==='system')applyTheme()};
document.addEventListener('visibilitychange',onVisibility);reduce.addEventListener('change',onReduce);systemTheme.addEventListener('change',onSystemTheme);
const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start();else stop()},{threshold:.03}):null;observer?.observe(preview);
const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(preview);if(!ro)window.addEventListener('resize',resize);
applyTheme();if(ctx){resize();start()}else{updateStatus();pauseBtn.disabled=true;range.disabled=true}
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(!e.persisted)return;try{const saved=localStorage.getItem('island-build-theme');if(['dark','light','system'].includes(saved))themeChoice=saved;const savedSpeed=sessionStorage.getItem('island-build-motion-speed');if(savedSpeed!==null&&Number.isFinite(Number(savedSpeed)))energy=clamp(Number(savedSpeed)/100,0,1);paused=reduce.matches||sessionStorage.getItem('island-build-motion-paused')==='true'}catch{}range.value=String(Math.round(energy*100));applyTheme();resize();start()});
window.addEventListener('storage',e=>{if(e.key==='island-build-theme'){themeChoice=['dark','light','system'].includes(e.newValue)?e.newValue:'dark';applyTheme()}});
})();
