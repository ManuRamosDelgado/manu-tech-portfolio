(()=>{'use strict';
const band=document.querySelector('.logo-band');if(!band)return;
const pref=matchMedia('(prefers-reduced-motion: reduce)');let visible=false;
function sync(){band.classList.toggle('is-paused',document.hidden||pref.matches);band.classList.toggle('in-view',visible)}
new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()},{threshold:.1}).observe(band);
document.addEventListener('visibilitychange',sync);pref.addEventListener('change',sync);sync();
})();