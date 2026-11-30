// Original project motion: native scroll, reversible easing, no pinning or extra layout.
(()=>{'use strict';
const section=document.querySelector('#proyectos');
if(!section)return;
const pref=matchMedia('(prefers-reduced-motion: reduce)');
const items=[...section.querySelectorAll('.project')].map(card=>({card,visual:card.querySelector('.visual'),value:null}));
const clamp=v=>Math.min(1,Math.max(0,v)),smooth=v=>v*v*(3-2*v);
let raf=0,last=0;
function frame(now=performance.now()){
 raf=0;if(document.hidden)return;
 const h=window.innerHeight||1,dt=last?Math.min(48,Math.max(1,now-last)):16;
 last=now;let moving=false;
 for(const item of items){
  const {card,visual}=item;
  if(!visual)continue;
  // Stable geometry: use the untransformed card rather than the animated image.
  const box=card.getBoundingClientRect();
  const direct=card.matches(':target')||card.contains(document.activeElement);
  const visible=box.bottom>0&&box.top<h;
  const raw=clamp((h*.98-box.top)/(h*.43));
  const target=pref.matches||direct?1:smooth(raw);
  if(item.value===null||pref.matches||direct||!visible)item.value=target;
  else{item.value+=(target-item.value)*(1-Math.exp(-dt/145));if(Math.abs(target-item.value)<.0006)item.value=target;else moving=true}
  const v=item.value,rest=1-v;
  // Keep the actual images readable: modest scale and mask, never crop the resting evidence.
  const mobile=innerWidth<=720,travel=mobile?23:42;
  visual.style.setProperty('--project-y',(rest*travel).toFixed(2)+'px');
  visual.style.setProperty('--project-scale',(1-rest*(mobile?.045:.065)).toFixed(5));
  visual.style.setProperty('--project-inset',(rest*(mobile?3.5:5.5)).toFixed(3)+'%');
  visual.style.setProperty('--project-opacity',(1-rest*.12).toFixed(4));
  visual.style.setProperty('--project-inner-scale',(1-rest*.018).toFixed(5));
  visual.style.setProperty('--project-depth',(rest*(mobile?5:9)).toFixed(2)+'px');
  visual.dataset.motionProgress=v.toFixed(4);
 }
 section.classList.toggle('project-scroll-active',!pref.matches);
 if(moving)schedule();else last=0;
}
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function reset(){for(const i of items)i.value=null;last=0;schedule()}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',reset,{passive:true});
addEventListener('pageshow',reset);addEventListener('hashchange',schedule);
section.addEventListener('focusin',schedule);section.addEventListener('focusout',schedule);
pref.addEventListener('change',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0}else reset()});
frame();
})();
