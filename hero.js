(()=>{'use strict';
const stage=document.querySelector('#word-stage'),canvas=document.querySelector('#word'),ctx=canvas.getContext('2d'),pause=document.querySelector('#pause'),label=document.querySelector('#identity-name'),pref=matchMedia('(prefers-reduced-motion: reduce)');
if(!ctx)return;
const names=['faro','manu-os','underyard','editorial-mil'],paths=['faro-monochrome-master.svg','manu-os-monochrome.svg','underyard-particle-mask.png','editorial-mil-particle-mask.png'],TAU=Math.PI*2;
let touchField={x:0,y:0,amp:0};let shapes={},sources=[],points=[],w=0,h=0,dpr=1,visible=false,paused=pref.matches,raf=0,timer=0,resizeTimer=0,last=0,elapsed=0,phase='idle',shape='faro',sequence=false,seqIndex=0,held=false,activePointer=null,prev={x:-999,y:-999},ready=false,duration=2350,flowAngle=0;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
function rand(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function allowed(){return visible&&!paused&&!document.hidden}
function stop(){cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=last=0}
function load(path){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='assets/'+path})}
function mask(name){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const m=c.getContext('2d',{willReadFrequently:true});
const im=sources[names.indexOf(name)],s=Math.min(w*(name==='underyard'||name==='faro'?.94:.9)/im.width,h*(name==='manu-os'?.98:.82)/im.height);m.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s);
const a=m.getImageData(0,0,c.width,c.height).data,valid=[];for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4,r=a[i],g=a[i+1],b=a[i+2],v=Math.max(r,g,b);if(a[i+3]>(name==='faro'?48:165)){let color=name==='faro'?(r>155&&g>155&&b>155?4:r>140&&r>g*1.02&&g>b*1.15?5:0):name==='manu-os'&&v>85?5:name==='underyard'?(v>185?2:v>100?1:0):0;valid.push([x,y,color])}};return valid}
function sample(valid,count,seed,detail=false){if(!valid.length)throw Error('Empty identity mask');const rng=rand(seed),out=[];if(detail){const white=valid.filter(p=>p[2]===4);if(white.length){const n=Math.min(Math.round(count*.08),white.length);out.push(...sample(white,n,seed+91));}}let radius=Math.sqrt(valid.length/count)*.66;
for(let pass=0;pass<5&&out.length<count;pass++){const cell=radius,grid=new Map(),key=(x,y)=>x+','+y;for(const p of out){const k=key(Math.floor(p.x/cell),Math.floor(p.y/cell));if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}for(let tries=0;tries<count*35&&out.length<count;tries++){const pos=valid[Math.floor(rng()*valid.length)],x=pos[0]+rng()-.5,y=pos[1]+rng()-.5,gx=Math.floor(x/cell),gy=Math.floor(y/cell);let ok=true;for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++)for(const p of grid.get(key(gx+i,gy+j))||[]){if((x-p.x)**2+(y-p.y)**2<radius*radius){ok=false;break}}if(ok){const p={x,y,ink:pos[2]};out.push(p);const k=key(gx,gy);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}}radius*=.72}
while(out.length<count){const p=valid[Math.floor(rng()*valid.length)];out.push({x:p[0]+rng()-.5,y:p[1]+rng()-.5,ink:p[2]})}
const morton=p=>{let x=Math.floor(p.x/w*1023),y=Math.floor(p.y/h*1023),v=0;for(let i=0;i<10;i++)v|=((x>>i)&1)<<(i*2)|((y>>i)&1)<<(i*2+1);return v};out.sort((a,b)=>morton(a)-morton(b));return out}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const palette=['#202020','#3c3c3c','#595959','#777777','#ffffff','#626262'];const moving=phase==='morph'||phase==='touch';if(phase==='morph'){drawTransition();return}let maxShift=0;for(let k=0;k<6;k++){ctx.fillStyle=palette[k];ctx.globalAlpha=[.93,.78,.63,.45,.82,.82][k];ctx.beginPath();for(const p of points)if((p.ink||p.color)===k){let x=p.x,y=p.y,dist=Math.hypot(x-p.tx,y-p.ty);if(phase==='touch')maxShift=Math.max(maxShift,dist);if(moving&&phase!=='touch'){const f=Math.min(1,dist/35);x+=Math.sin(elapsed*.007+p.seed)*p.lift*f;y+=Math.cos(elapsed*.005+p.seed)*p.lift*f}let r=p.r*(shape==='underyard'?(moving?1.12:1.32):shape==='manu-os'?(moving?1:1.12):(moving?1:1.13));ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU)}ctx.fill()}ctx.globalAlpha=1;stage.dataset.phase=phase;stage.dataset.shape=shape;stage.dataset.touchShift=maxShift.toFixed(2)}
// Keep the source ink until each particle is already travelling.
const tones=[32,60,89,119,255,98],opacity=[.93,.78,.63,.45,.82,.82];
function drawTransition(){
 const buckets=new Map();let retainedWhite=0,sourceWhite=0,mixed=0;
 for(const p of points){
  const from=p.ink||p.color,to=p.nextInk||p.color;
  const f=clamp((elapsed/duration-p.delay)/(1-p.delay));
  const blend=smooth(clamp((f-.22)/.64));
  if(from===4){sourceWhite++;if(blend===0)retainedWhite++}
  if(from!==to&&blend>0&&blend<1)mixed++;
  const shade=Math.round((tones[from]+(tones[to]-tones[from])*blend)/4)*4;
  const gray=Math.min(255,shade),alpha=Math.round((opacity[from]+(opacity[to]-opacity[from])*blend)*32)/32;
  const key=gray+':'+alpha;let group=buckets.get(key);
  if(!group){group={gray,alpha,points:[]};buckets.set(key,group)}group.points.push(p);
 }
 for(const group of buckets.values()){
  ctx.fillStyle='rgb('+group.gray+','+group.gray+','+group.gray+')';ctx.globalAlpha=group.alpha;ctx.beginPath();
  for(const p of group.points){
   const dist=Math.hypot(p.x-p.tx,p.y-p.ty),f=Math.min(1,dist/35);
   const x=p.x+Math.sin(elapsed*.007+p.seed)*p.lift*f,y=p.y+Math.cos(elapsed*.005+p.seed)*p.lift*f;
   const r=p.r*(shape==='underyard'?1.12:1);ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);
  }ctx.fill()
 }
 ctx.globalAlpha=1;stage.dataset.phase=phase;stage.dataset.shape=shape;stage.dataset.touchShift=points.reduce((peak,p)=>Math.max(peak,Math.hypot(p.mx||0,p.my||0)),0).toFixed(2);
 stage.dataset.sourceWhite=String(sourceWhite);stage.dataset.retainedWhite=String(retainedWhite);stage.dataset.mixedInk=String(mixed);
}
function select(name){shape=name;label.textContent={'faro':'FARO','manu-os':'MANU OS','underyard':'UNDERYARD','editorial-mil':'EDITORIAL MIL'}[name];stage.dataset.shape=name}
function settle(){stop();held=false;activePointer=null;touchField.amp=0;phase='idle';for(const p of points){p.x=p.tx;p.y=p.ty;p.vx=p.vy=p.mx=p.my=0;if(p.nextInk!==undefined){p.ink=p.nextInk;delete p.nextInk}}draw();scheduleIdle()}
function scheduleIdle(){if(allowed())timer=setTimeout(()=>morph(names[(names.indexOf(shape)+1)%names.length]),1900+Math.random()*1100)}
function morph(name){if(!ready)return;stop();select(name);const t=shapes[name];duration=2100+Math.random()*1000;flowAngle=Math.random()*TAU;for(let i=0;i<points.length;i++){const p=points[i];p.ox=p.x;p.oy=p.y;p.tx=t[i].x;p.ty=t[i].y;p.nextInk=t[i].ink;p.vx=p.vy=0;p.mx=p.my=0;p.delay=Math.random()*.29;p.bend=(Math.random()-.5)*.65;p.seed=Math.random()*TAU;p.wind=Math.random()}elapsed=0;phase='morph';stage.dataset.phase=phase;if(paused||!allowed()){settle();return}schedule()}
function runSequence(){if(!ready||paused)return;sequence=true;seqIndex=0;morph(names[0])}
function size(){if(!sources.length)return;stop();const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
const n=w<600?4400:7200,rng=rand(778);for(let i=0;i<names.length;i++){
 const name=names[i],target=sample(mask(name),n,1209+i*531,name==='faro'),spark=rand(45671+i*1597);
 // A stable, evenly scattered set of fine white highlights in each identity.
 for(const q of target){const v=spark();if(q.ink!==4&&v<(name==='faro'?.018:.07))q.ink=4;}
 shapes[name]=target;
}
const base=shapes[shape];points=base.map(p=>({x:p.x,y:p.y,tx:p.x,ty:p.y,vx:0,vy:0,r:(w<600?.32:.42)+rng()*(w<600?.66:.85),color:rng()<.84?0:1+Math.floor(rng()*3),ink:p.ink,delay:rng()*.29,bend:(rng()-.5)*.65,seed:rng()*TAU,wind:rng(),lift:.6+rng()*1.4}));ready=true;sequence=false;select(shape);stage.classList.add('ready');stage.dataset.particles=String(n);stage.dataset.brandSources=paths.join(',');settle()}
function schedule(){if(!raf&&allowed())raf=requestAnimationFrame(tick)}
function tick(t){raf=0;if(!allowed())return;const dt=last?Math.min(45,t-last):16;last=t;elapsed+=dt;if(phase==='morph'){
 if(!held)touchField.amp*=Math.exp(-dt/850);
 const radius=Math.min(w*.36,145),maxOffset=w<600?32:46;let peak=0;const outwardK=1-Math.exp(-dt/210),inwardK=1-Math.exp(-dt/430);
 for(const p of points){
  const f=clamp((elapsed/duration-p.delay)/(1-p.delay)),q=smooth(f),dx=p.tx-p.ox,dy=p.ty-p.oy,b=Math.sin(Math.PI*f)*p.bend,air=Math.sin(Math.PI*f),gust=Math.min(w*.22,95)*p.wind*air;
  const bx=p.ox+dx*q-dy*b+Math.sin(p.seed+flowAngle+f*TAU*.7)*gust,by=p.oy+dy*q+dx*b+Math.cos(p.seed+flowAngle+f*TAU*.7)*gust*.66;
  // No interaction: bypass the local field calculations entirely.
  if(touchField.amp>.0001||p.mx!==0||p.my!==0){
   let gx=0,gy=0;
   if(touchField.amp>.0001){
    const ux=bx-touchField.x,uy=by-touchField.y,dd=ux*ux+uy*uy;
    if(dd<radius*radius){
     const d=Math.sqrt(dd),weight=Math.pow(1-d/radius,1.35)*touchField.amp;
     const angle=(d>.01?Math.atan2(uy,ux):p.seed)+.22*Math.sin(p.seed);
     gx=Math.cos(angle)*maxOffset*weight;gy=Math.sin(angle)*maxOffset*weight;
    }
   }
   const k=gx*gx+gy*gy>p.mx*p.mx+p.my*p.my?outwardK:inwardK;
   p.mx+=(gx-p.mx)*k;p.my+=(gy-p.my)*k;
  }
  p.x=bx+p.mx;p.y=by+p.my;
  peak=Math.max(peak,Math.hypot(p.mx,p.my));
 }
 if(elapsed>=duration+50){
  if(peak<.35&&touchField.amp<.008){settle();return}
  // Keep the residual displacement after the morph, never snap to the target.
  for(const p of points){p.ink=p.nextInk;delete p.nextInk;p.x=p.tx+p.mx;p.y=p.ty+p.my}
  phase='touch';elapsed=0;
 }
}else if(phase==='touch'){
 if(!held)touchField.amp*=Math.exp(-dt/850);
 let peak=0;const radius=Math.min(w*.36,145),maxOffset=w<600?32:46;
 for(const p of points){
 const dx=p.tx-touchField.x,dy=p.ty-touchField.y,d=Math.hypot(dx,dy),f=d<radius?Math.pow(1-d/radius,1.35)*touchField.amp:0;
 const a=(d>.01?Math.atan2(dy,dx):p.seed)+.22*Math.sin(p.seed);
 const gx=p.tx+Math.cos(a)*maxOffset*f,gy=p.ty+Math.sin(a)*maxOffset*f;
 const outward=Math.hypot(gx-p.tx,gy-p.ty)>Math.hypot(p.x-p.tx,p.y-p.ty);
 const k=1-Math.exp(-dt/(outward?210:430));
 p.x+=(gx-p.x)*k;p.y+=(gy-p.y)*k;peak=Math.max(peak,Math.hypot(p.x-p.tx,p.y-p.ty));
 }
 if(!held&&touchField.amp<.008&&peak<.35){settle();return}
}draw();schedule()}
function scatter(x,y,strength){if(!ready||!allowed())return;if(phase==='morph'){touchField.x=x;touchField.y=y;touchField.amp=Math.max(touchField.amp,strength);schedule();return}clearTimeout(timer);timer=0;if(phase!=='touch'){phase='touch';elapsed=0;stage.dataset.phase=phase;touchField.amp=0}touchField.x=x;touchField.y=y;touchField.amp=Math.max(touchField.amp,strength);schedule()}
function pos(e){const r=stage.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
// Track one pointer; retain native vertical page scrolling and honor cancel.
stage.addEventListener('pointerdown',e=>{
 if(activePointer!==null||e.isPrimary===false||e.button!==0)return;
 activePointer=e.pointerId;held=true;prev=pos(e);
 try{stage.setPointerCapture(e.pointerId)}catch{}
 scatter(prev.x,prev.y,1)
});
stage.addEventListener('pointermove',e=>{
 if(activePointer!==null&&e.pointerId!==activePointer)return;
 if(e.pointerType!=='mouse'&&!held)return;
 const p=pos(e);
 if(Math.hypot(p.x-prev.x,p.y-prev.y)>2){prev=p;scatter(p.x,p.y,held?1:.70)}
});
function releasePointer(e){
 if(activePointer!==null&&e.pointerId!==activePointer)return;
 held=false;activePointer=null;
}
for(const n of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(n,releasePointer);
stage.addEventListener('pointerleave',e=>{if(activePointer===null)releasePointer(e)});
window.addEventListener('blur',()=>{held=false;activePointer=null});
function setPaused(v){paused=v;pause.setAttribute('aria-pressed',String(v));pause.textContent=v?'Reanudar':'Pausar';pause.setAttribute('aria-label',v?'Reanudar animación':'Pausar animación');sequence=false;if(ready)settle()}
pause.addEventListener('click',()=>setPaused(!paused));pref.addEventListener('change',e=>setPaused(e.matches));
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(ready){sequence=false;settle()}},{threshold:.1}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(ready){sequence=false;settle()}});
new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(size,140)}).observe(stage);
pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Reanudar':'Pausar';pause.setAttribute('aria-label',paused?'Reanudar animación':'Pausar animación');
Promise.all([Promise.all(paths.map(load)),document.fonts?document.fonts.load('700 40px "Space Grotesk"'):Promise.resolve()]).then(([imgs])=>{sources=imgs;size()}).catch(()=>{stage.dataset.phase='fallback';pause.disabled=true});
})();
