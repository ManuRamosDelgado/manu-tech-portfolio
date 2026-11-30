import{MorphEngine,brands}from './hero-organic-engine.js';
const stage=document.querySelector('#word-stage'),canvas=document.querySelector('#word'),pause=document.querySelector('#pause'),label=document.querySelector('#identity-name'),fallback=stage.querySelector('img');
const pref=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController(),signal=abort.signal;
const choices=[...document.querySelectorAll("[data-identity]")];for(const b of choices)b.disabled=true;
let engine,visible=false,paused=pref.matches,timer=0,disposed=false,ready=false,wide=null,rebuilding=false;
function clear(){clearTimeout(timer);timer=0;}
function update(n){label.textContent=brands[n][0];for(const b of choices)b.setAttribute("aria-pressed",String(Number(b.dataset.identity)===n));fallback.src='assets/'+brands[n][1];stage.dataset.brand=String(n);stage.setAttribute('aria-label','Identidad visual de '+brands[n][0]+' en partículas');}
function state(s){ready=s==='ready';stage.classList.toggle('ready',ready);stage.dataset.render=ready?'webgl2':'static';for(const b of choices)b.disabled=!ready;if(!ready)clear();else schedule();}
function schedule(){clear();if(!ready||!engine||disposed||paused||!visible||document.hidden||engine.lost)return;timer=setTimeout(()=>{if(engine.progress===1)engine.select((engine.target+1)%brands.length);schedule();},engine.progress===1?1900+Math.random()*1400:250);}
function sync(){pause.textContent=paused?'Reanudar':'Pausar';pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Reanudar animación':'Pausar animación');if(engine&&!engine.lost)engine.pause(paused);schedule();}
function dispose(){disposed=true;clear();abort.abort();observer.disconnect();resizeObserver.disconnect();engine?.dispose();}
function legacy(){dispose();const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);stage.dataset.render='canvas2d';const script=document.createElement('script');script.src='hero.js';document.head.append(script);}
const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.1});observer.observe(stage);
for(const b of choices)b.addEventListener('click',()=>{if(!engine||engine.lost||disposed)return;clear();engine.select(Number(b.dataset.identity));schedule();},{signal});
pause.addEventListener('click',()=>{paused=!paused;sync();},{signal});
pref.addEventListener('change',e=>{paused=e.matches;sync();},{signal});
document.addEventListener('visibilitychange',schedule,{signal});
window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();},{signal});
sync();
async function build(){
 if(disposed||rebuilding||engine?.lost)return;
 const nextWide=stage.clientWidth>=600;
 if(engine&&wide===nextWide)return;
 rebuilding=true;clear();const brand=engine?.target??0;
 try{
  engine?.dispose();engine=null;state('loading');
  const color=getComputedStyle(stage.closest('.hero')).backgroundColor.match(/[\d.]+/g).slice(0,3).map(v=>Number(v)/255);
  const next=await MorphEngine.create(canvas,{reduced:true,onState:state,onChange:update,wide:nextWide,background:color,art:1,organic:true});
  if(disposed){next.dispose();return;}
  engine=next;wide=nextWide;engine.select(brand);window.heroMotion=engine;stage.dataset.particles=String(engine.count);sync();state('ready');
 }catch(e){if(!disposed)legacy();}
 finally{rebuilding=false;if(!disposed&&wide!==(stage.clientWidth>=600))queueMicrotask(build);}
}
const resizeObserver=new ResizeObserver(()=>{if(engine&&wide!==(stage.clientWidth>=600))build();});
resizeObserver.observe(stage);await build();
