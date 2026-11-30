// One-shot editorial reveal, scoped to written project evidence only.
(()=>{'use strict';
const root=document.documentElement,pref=matchMedia('(prefers-reduced-motion: reduce)');
if(pref.matches||!('IntersectionObserver' in window))return;
root.classList.add('engineering-reveal-armed');
const selector='.about-editorial h2,.skills h2,#capacidades > .kicker,#capacidades > h2,#capacidades > .case-note,#capacidades .engineering-row .kicker,#capacidades .engineering-row h3,#capacidades .engineering-row p,#capacidades .engineering-stack,#capacidades .engineering-evidence,#capacidades .engineering-link,#capacidades .engineering-method h3,#capacidades .engineering-method p,#capacidades > .plain';
let observer,nodes=[],ready=false;
const watchdog=setTimeout(()=>{if(!ready)root.classList.remove('engineering-reveal-armed')},2000);
function show(el,instant=false){
 if(instant)el.dataset.revealInstant='true';
 el.dataset.revealState='shown';observer?.unobserve(el);
}
function init(){
 if(!root.classList.contains('engineering-reveal-armed'))return;
 try{
  nodes=[...document.querySelectorAll(selector)];
  observer=new IntersectionObserver(entries=>{
   for(const e of entries){
    if(e.isIntersecting)show(e.target);
    else if(e.boundingClientRect.bottom<=0)show(e.target,true);
   }
  },{rootMargin:'0px 0px 4% 0px',threshold:0});
  for(const el of nodes){el.dataset.revealState='pending';observer.observe(el)}
  ready=true;clearTimeout(watchdog);
 }catch{root.classList.remove('engineering-reveal-armed')}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
document.addEventListener('focusin',e=>{const row=e.target.closest('#capacidades .engineering-row');for(const el of nodes)if(row?.contains(el)||el===e.target)show(el,true)});
pref.addEventListener('change',()=>{if(pref.matches){root.classList.remove('engineering-reveal-armed');observer?.disconnect();for(const el of nodes)show(el,true)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const el of nodes)if(el.dataset.revealState==='shown')show(el,true)});
})();
