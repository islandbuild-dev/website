import {readFileSync,readdirSync} from 'node:fs';
import {test} from 'node:test';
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
function build({w=1280,h=675,reduced=false,darkSystem=true,canvas=true,preference,lang='en',storedMotion=new Map(),sharedTheme=new Map(),contextThrows=false,blockedStorage=false}={}){
 let width=w,height=h,paint={arcs:0,background:'',fingerprint:0};
 const ctx={fillStyle:'',globalAlpha:1,setTransform(){},fillRect(){paint={arcs:0,background:this.fillStyle,fingerprint:0}},beginPath(){},moveTo(){},arc(x,y,r){assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(r)&&r>0);paint.arcs++;paint.fingerprint+=(x*.713+y*.219+r*.031)},fill(){}};
 const nodes={};for(const id of ['scene','hero','header','footer','skip','pause','speed','speed-text','speed-label','status','status-text','hero-copy','sections'])nodes['#'+id]=new Target();
 const ids=['en','es'];
 for(const id of ids)for(const kind of ['header','hero-copy','sections','footer'])nodes['#'+kind+'-'+id]={content:{cloneNode:()=>({variant:id,kind})}};
 nodes['#scene'].getContext=()=>{if(contextThrows)throw Error('unavailable');return canvas?ctx:null};
 nodes['#hero'].getBoundingClientRect=()=>({width,height,left:0,top:0});nodes['#speed'].value='100';
 const buttons=ids.map(lang=>new Target({lang})),themes=['light','dark','system'].map(themeChoice=>new Target({themeChoice}));
 nodes['meta[name="description"]']=new Target();for(const b of buttons){nodes['[data-lang="'+b.dataset.lang+'"]']=b;b.closest=x=>x==='[data-lang]'?b:null}for(const b of themes)b.closest=x=>x==='[data-theme-choice]'?b:null;
 const document=new Target();document.querySelector=s=>{assert.ok(nodes[s],s);return nodes[s]};document.querySelectorAll=s=>({'.tab':buttons,'.theme-btn':themes}[s]||[]);document.documentElement=new Target();document.documentElement.lang=lang;document.hidden=false;
 const window=new Target();window.scrollTo=()=>{};const raf=new Map();let rafID=0;
 const media=new Map([['(prefers-reduced-motion: reduce)',Object.assign(new Target(),{matches:reduced})],['(prefers-color-scheme: dark)',Object.assign(new Target(),{matches:darkSystem})]]);
 let observeResize,observeIntersection;const storage=sharedTheme;if(preference)storage.set('island-build-theme',preference);
 const sandbox={document,window,devicePixelRatio:1.5,localStorage:{getItem:k=>{if(blockedStorage)throw Error('blocked');return storage.get(k)??null},setItem:(k,v)=>{if(blockedStorage)throw Error('blocked');storage.set(k,v)}},sessionStorage:{getItem:k=>{if(blockedStorage)throw Error('blocked');return storedMotion.get(k)??null},setItem:(k,v)=>{if(blockedStorage)throw Error('blocked');storedMotion.set(k,v)}},matchMedia:n=>media.get(n),requestAnimationFrame:fn=>{const id=++rafID;raf.set(id,fn);return id},cancelAnimationFrame:id=>raf.delete(id),IntersectionObserver:class{constructor(fn){observeIntersection=fn}observe(){}disconnect(){}},ResizeObserver:class{constructor(fn){observeResize=fn}observe(){}disconnect(){}}};
 vm.runInNewContext(init,sandbox,{filename:'theme.js'});
 vm.runInNewContext(script,sandbox,{filename:'studio.js'});
 return {nodes,buttons,themes,document,window,media,storage,storedMotion,raf,paint:()=>paint,resize:(x,y)=>{width=x;height=y;observeResize()},intersect:isIntersecting=>observeIntersection([{isIntersecting}]),step:now=>{const [id,fn]=raf.entries().next().value;raf.delete(id);fn(now)}}
}
test('approved geometry animates at maximum speed and across mobile/desktop sizes',()=>{
 const lab=build();
 assert.equal(lab.document.documentElement.dataset.theme,'dark');
 assert.equal(lab.paint().background,'#080807');
 assert.equal(lab.nodes['#speed-text'].textContent,'100%');
 assert.equal(lab.raf.size,1);
 const old=lab.paint().fingerprint;
 lab.step(1000);lab.step(1016);assert.notEqual(lab.paint().fingerprint,old);
 for(const w of [320,390,768,1024,1440]){lab.resize(w,690);assert.ok(lab.paint().arcs>300,'particles at '+w)}
});
test('light, dark and system modes; language navigation retains persisted theme, speed and pause',()=>{
 const lab=build();
 lab.document.emit('click',{target:lab.themes[0],button:0});assert.equal(lab.paint().background,'#faf7f2');assert.equal(lab.storage.get('island-build-theme'),'light');
 lab.document.emit('click',{target:lab.themes[2],button:0});assert.equal(lab.document.documentElement.dataset.theme,'dark');
 const system=lab.media.get('(prefers-color-scheme: dark)');system.matches=false;system.emit('change',{matches:false});assert.equal(lab.document.documentElement.dataset.theme,'light');
 lab.nodes['#pause'].emit('click');lab.nodes['#speed'].value='35';lab.nodes['#speed'].emit('input');
 // Simulate full-page navigation to the Spanish static document.
 const es=build({lang:'es',darkSystem:false,sharedTheme:lab.storage,storedMotion:lab.storedMotion}); 
 assert.equal(es.document.documentElement.lang,'es');assert.equal(es.document.documentElement.dataset.theme,'light');
 assert.equal(es.nodes['#speed-text'].textContent,'35%');assert.match(es.nodes['#status-text'].textContent,/En pausa/);assert.match(es.nodes['#pause'].textContent,/Reproducir/);assert.equal(es.raf.size,0);
 es.nodes['#pause'].emit('click');assert.equal(es.raf.size,1);
 es.document.emit('click',{target:es.themes[1],button:0});assert.equal(es.paint().background,'#080807');
 lab.window.emit('pagehide');
 lab.window.emit('pageshow',{persisted:true});assert.equal(lab.document.documentElement.dataset.theme,'dark');assert.equal(lab.nodes['#speed-text'].textContent,'35%');assert.equal(lab.raf.size,1);
});
test('pause, zero speed, visibility and page lifecycle',()=>{
 const lab=build();
 lab.nodes['#pause'].emit('click');assert.equal(lab.raf.size,0);lab.nodes['#pause'].emit('click');assert.equal(lab.raf.size,1);
 lab.nodes['#speed'].value='0';lab.nodes['#speed'].emit('input');assert.equal(lab.raf.size,0);lab.nodes['#speed'].value='100';lab.nodes['#speed'].emit('input');assert.equal(lab.raf.size,1);
 lab.intersect(false);assert.equal(lab.raf.size,0);lab.intersect(true);assert.equal(lab.raf.size,1);
 lab.document.hidden=true;lab.document.emit('visibilitychange');assert.equal(lab.raf.size,0);lab.document.hidden=false;lab.document.emit('visibilitychange');assert.equal(lab.raf.size,1);
 lab.window.emit('pagehide');assert.equal(lab.raf.size,0);lab.window.emit('pageshow',{persisted:true});assert.equal(lab.raf.size,1);
});
test('reduced motion, no canvas, canvas exception, and storage unavailable',()=>{
 const reduced=build({reduced:true});assert.equal(reduced.raf.size,0);assert.match(reduced.nodes['#status-text'].textContent,/Paused/);
 for(const options of [{canvas:false},{contextThrows:true}]){const fallback=build(options);assert.equal(fallback.raf.size,0);assert.match(fallback.nodes['#status-text'].textContent,/Static fallback/);assert.equal(fallback.nodes['#pause'].disabled,true)}
 const blocked=build({blockedStorage:true});assert.equal(blocked.raf.size,1);blocked.document.emit('click',{target:blocked.themes[0]});assert.equal(blocked.paint().background,'#faf7f2');
});
