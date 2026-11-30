// Decorative original SVG ribbon, synchronized with the real project ledger.
(()=>{'use strict';
const section=document.querySelector('.engineering-index'),svg=section?.querySelector('.project-scroll-ribbon'),path=svg?.querySelector('.ribbon-ink');
if(!path)return;
const gradient=svg.querySelector('linearGradient'),mask=svg.querySelector('mask'),rect=mask.querySelector('rect'),core=mask.querySelector('.ribbon-core');
const pref=matchMedia('(prefers-reduced-motion: reduce)');
let length=0,queued=0,dirty=true,top=0,bottom=0,current=0,previous=0,initialized=false;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function layout(){
 const box=section.getBoundingClientRect(),w=box.width,h=box.height;
 if(!w||!h)return;
 const head=section.querySelector('h2'),ledger=section.querySelector('.engineering-ledger');
 // Offset geometry is independent of the text reveal's translated paint position.
 top=Math.max(20,head.offsetTop+head.offsetHeight*.12);
 bottom=Math.min(h-22,ledger.offsetTop+ledger.offsetHeight-22);
 const narrow=w<680,margin=narrow?14:24;
 const lead=Math.max(76,ledger.offsetTop-top),span=Math.max(120,bottom-ledger.offsetTop);
 const safe=x=>clamp(x,margin,w-margin);
 // One broad shoulder, followed by long, alternating S-curves; no 90-degree joints.
 const knots=[[safe(w*.06),top],[safe(w*.49),top+lead*.19],[safe(w*.86),top+lead*.72],
 [safe(w*.88),ledger.offsetTop+span*.10],[safe(w*.66),ledger.offsetTop+span*.43],
 [safe(w*.86),ledger.offsetTop+span*.73],[safe(w*.63),bottom]];
 // Monotone cubic Hermite spline in y. Shared tangent at every join, no overshoot.
 const slopes=knots.slice(1).map((k,i)=>(k[0]-knots[i][0])/(k[1]-knots[i][1]));
 const m=knots.map((k,i)=>{if(i===0)return slopes[0]*1.25;if(i===knots.length-1)return slopes.at(-1)*.65;
  const a=slopes[i-1],b=slopes[i];return a*b<=0?0:2*a*b/(a+b)});
 let d='M '+knots[0].join(' ');
 for(let i=0;i<knots.length-1;i++){
  const [x,y]=knots[i],[nx,ny]=knots[i+1],dy=ny-y;
  const c1=safe(x+m[i]*dy/3),c2=safe(nx-m[i+1]*dy/3);
  d+=' C '+c1+' '+(y+dy/3)+' '+c2+' '+(ny-dy/3)+' '+nx+' '+ny;
 }
 svg.dataset.curve='continuous-s';
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 for(const el of [mask,rect]){el.setAttribute('x','0');el.setAttribute('y','0');el.setAttribute('width',w);el.setAttribute('height',h)}
 path.setAttribute('d',d);core.setAttribute('d',d);
 length=path.getTotalLength();
 path.setAttribute('stroke-dasharray',length+' '+length);core.setAttribute('stroke-dasharray',length+' '+length);
 dirty=false;
}
function render(now=performance.now()){
 queued=0;if(document.hidden)return;
 if(dirty)layout();
 if(!length)return;
 const target=innerHeight*.70-section.getBoundingClientRect().top;
 // A uniform arc-length reveal avoids rushing across nearly horizontal curves.
 let raw=clamp((target-top)/Math.max(1,bottom-top),0,1);
 const eased=raw<.12?.12*(raw/.12)**2*(2-raw/.12):raw;
 const goal=pref.matches?1:eased;
 const dt=previous?clamp(now-previous,1,50):16;previous=now;
 if(!initialized||pref.matches){current=goal;initialized=true}
 else current+=(goal-current)*(1-Math.exp(-dt/165));
 if(Math.abs(goal-current)<.0006)current=goal;
 const drawn=current*length;
 path.setAttribute('stroke-dashoffset',String(Math.max(0,length-drawn)));
 // Fade the last part of the stroke in the direction of its own tangent.
 const feather=svg.clientWidth<680?65:105,coreLength=Math.max(0,drawn-feather);
 core.setAttribute('stroke-dashoffset',length-coreLength);core.setAttribute('visibility',coreLength>0?'visible':'hidden');
 const tip=path.getPointAtLength(drawn),tail=path.getPointAtLength(coreLength);
 gradient.setAttribute('x1',tail.x);gradient.setAttribute('y1',tail.y);
 gradient.setAttribute('x2',tip.x+.01);gradient.setAttribute('y2',tip.y+.01);
 // A zero-length start must not show even the rounded cap.
 path.setAttribute('visibility',current<.0005?'hidden':'visible');
 svg.dataset.progress=current.toFixed(4);svg.dataset.target=goal.toFixed(4);
 svg.dataset.ready='true';
 if(current!==goal&&!pref.matches)schedule();else previous=0;
}
function schedule(){if(!queued&&!document.hidden)queued=requestAnimationFrame(render)}
function resize(){dirty=true;schedule()}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});
addEventListener('pageshow',resize);pref.addEventListener('change',schedule);
new ResizeObserver(resize).observe(section);
document.fonts?.ready.then(resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(queued);queued=0;previous=0;initialized=false}else resize()});
render();
})();
