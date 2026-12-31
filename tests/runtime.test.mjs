import {readFileSync,readdirSync} from 'node:fs';
import {test} from 'bun:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const assetDir = new URL('../dist/assets/', import.meta.url);
const script = readFileSync(new URL(readdirSync(assetDir).find(n=>/^studio\..+\.js$/.test(n)),assetDir),'utf8');
const init = readFileSync(new URL(readdirSync(assetDir).find(n=>/^theme\..+\.js$/.test(n)),assetDir),'utf8');
class Target{
 constructor(dataset={}){this.dataset=dataset;this.listeners=new Map();this.attributes={};this.textContent='';this.disabled=false;this.tabIndex=0;this.classes=new Set();this.closest=()=>null;this.classList={add:n=>this.classes.add(n)}}
 addEventListener(n,fn){if(!this.listeners.has(n))this.listeners.set(n,new Set());this.listeners.get(n).add(fn)}
 removeEventListener(n,fn){this.listeners.get(n)?.delete(fn)}
 emit(n,fields={}){let prevented=false;for(const fn of this.listeners.get(n)||[])fn({type:n,target:this,preventDefault(){prevented=true},...fields});return prevented}
 setAttribute(k,v){this.attributes[k]=v} focus(){this.focused=true}
 replaceChildren(child){this.child=child}
}
function build({w=1280,h=675,reduced=false,darkSystem=true,canvas=true,lang='en',contextThrows=false}={}){
 let width=w,height=h,paint={arcs:0,background:'',fingerprint:0};
 const ctx={fillStyle:'',globalAlpha:1,setTransform(){},fillRect(){paint={arcs:0,background:this.fillStyle,fingerprint:0}},beginPath(){},moveTo(){},arc(x,y,r){assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(r)&&r>0);paint.arcs++;paint.fingerprint+=(x*.713+y*.219+r*.031)},fill(){}};
 const nodes={'#scene':new Target(),'#hero':new Target()};
 nodes['#scene'].getContext=()=>{if(contextThrows)throw Error('unavailable');return canvas?ctx:null};
 nodes['#hero'].getBoundingClientRect=()=>({width,height,left:0,top:0});
 const menus=[new Target(),new Target()];
 for(const m of menus){
   m.open=false;m.summary=new Target();m.link=new Target();
   m.link.closest=selector=>selector==='a'?m.link:null;
   m.contains=target=>[m,m.summary,m.link].includes(target);
   m.querySelector=selector=>selector==='summary'?m.summary:null;
 }
 const document=new Target();document.querySelector=s=>{assert.ok(nodes[s],s);return nodes[s]};
 document.querySelectorAll=s=>s==='.lang-picker,.mobile-menu'?menus:[];
 document.documentElement=new Target();document.documentElement.lang=lang;document.hidden=false;
 const window=new Target();const raf=new Map();let rafID=0;
 const media=new Map([['(prefers-reduced-motion: reduce)',Object.assign(new Target(),{matches:reduced})],['(prefers-color-scheme: dark)',Object.assign(new Target(),{matches:darkSystem})]]);
 let observeResize,observeIntersection,storageReads=0;
 // A prior release could save conflicting preferences. Neither storage should be consulted now.
 const oldStorage={getItem(){storageReads++;return 'dark'},setItem(){storageReads++}};
 const sandbox={document,window,devicePixelRatio:1.5,localStorage:oldStorage,sessionStorage:oldStorage,matchMedia:n=>media.get(n),requestAnimationFrame:fn=>{const id=++rafID;raf.set(id,fn);return id},cancelAnimationFrame:id=>raf.delete(id),IntersectionObserver:class{constructor(fn){observeIntersection=fn}observe(){}disconnect(){}},ResizeObserver:class{constructor(fn){observeResize=fn}observe(){}disconnect(){}}};
 vm.runInNewContext(init,sandbox,{filename:'theme.js'});
 const initialTheme=document.documentElement.dataset.theme;
 vm.runInNewContext(script,sandbox,{filename:'studio.js'});
 return {nodes,menus,document,window,media,initialTheme,storageReads:()=>storageReads,raf,paint:()=>paint,resize:(x,y)=>{width=x;height=y;observeResize()},intersect:isIntersecting=>observeIntersection([{isIntersecting}]),step:now=>{const [id,fn]=raf.entries().next().value;raf.delete(id);fn(now)}};
}
test('approved geometry animates at maximum speed and across mobile/desktop sizes',()=>{
 const lab=build();
 assert.equal(lab.document.documentElement.dataset.theme,'dark');
 assert.equal(lab.paint().background,'#080807');
 assert.equal(lab.raf.size,1);
 const old=lab.paint().fingerprint;
 lab.step(1000);lab.step(1016);assert.notEqual(lab.paint().fingerprint,old);
 for(const w of [320,390,768,1024,1440]){lab.resize(w,690);assert.ok(lab.paint().arcs>300,'particles at '+w)}
});
test('system theme applies before first paint, changes live, and follows both language pages',()=>{
 const lab=build({darkSystem:false});
 assert.equal(lab.initialTheme,'light');assert.equal(lab.document.documentElement.dataset.theme,'light');
 assert.equal(lab.paint().background,'#faf7f2');assert.equal(lab.storageReads(),0);
 const system=lab.media.get('(prefers-color-scheme: dark)');
 system.matches=true;system.emit('change',{matches:true});
 assert.equal(lab.document.documentElement.dataset.theme,'dark');assert.equal(lab.paint().background,'#080807');
 const es=build({lang:'es',darkSystem:true});
 assert.equal(es.document.documentElement.lang,'es');assert.equal(es.initialTheme,'dark');assert.equal(es.paint().background,'#080807');assert.equal(es.storageReads(),0);
 lab.window.emit('pagehide');system.matches=false;
 lab.window.emit('pageshow',{persisted:true});
 assert.equal(lab.document.documentElement.dataset.theme,'light');assert.equal(lab.paint().background,'#faf7f2');assert.equal(lab.raf.size,1);
});
test('visibility, lifecycle and reduced-motion changes suspend and resume the animation',()=>{
 const lab=build();
 lab.intersect(false);assert.equal(lab.raf.size,0);lab.intersect(true);assert.equal(lab.raf.size,1);
 lab.document.hidden=true;lab.document.emit('visibilitychange');assert.equal(lab.raf.size,0);lab.document.hidden=false;lab.document.emit('visibilitychange');assert.equal(lab.raf.size,1);
 const motion=lab.media.get('(prefers-reduced-motion: reduce)');
 motion.matches=true;motion.emit('change',{matches:true});assert.equal(lab.raf.size,0);
 motion.matches=false;motion.emit('change',{matches:false});assert.equal(lab.raf.size,1);
 lab.window.emit('pagehide');assert.equal(lab.raf.size,0);
 lab.intersect(true);assert.equal(lab.raf.size,0);
 lab.window.emit('pageshow',{persisted:true});assert.equal(lab.raf.size,1);
});
test('reduced motion has a still frame; unavailable canvas uses the CSS fallback',()=>{
 const reduced=build({reduced:true});assert.equal(reduced.raf.size,0);assert.ok(reduced.paint().arcs>0);
 for(const options of [{canvas:false},{contextThrows:true}]){const fallback=build(options);assert.equal(fallback.raf.size,0);assert.equal(fallback.nodes['#hero'].classes.has('has-canvas'),false)}
});
test('language and mobile disclosures dismiss on outside click, link selection and Escape',()=>{
 const lab=build();const [language,mobile]=lab.menus;
 language.open=true;
 lab.document.emit('click',{target:language.summary});assert.equal(language.open,true);
 lab.document.emit('click',{target:mobile.summary});assert.equal(language.open,false);
 language.open=true;
 lab.document.emit('click',{target:language.link});assert.equal(language.open,false);
 language.open=true;
 assert.equal(lab.document.emit('keydown',{key:'Escape'}),true);assert.equal(language.open,false);assert.equal(language.summary.focused,true);
 mobile.open=true;
 lab.document.emit('click',{target:new Target()});assert.equal(mobile.open,false);
});
