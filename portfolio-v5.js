(()=>{'use strict';
const toggle=document.querySelector('.v5-nav-toggle'),nav=document.getElementById('primaryNav');if(!toggle||!nav)return;
function setOpen(open,restore=false){nav.classList.toggle('v5-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');if(restore)toggle.focus()}
toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){setOpen(false,true);e.stopPropagation()}});
document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))setOpen(false)});
const mq=matchMedia('(min-width:901px)');if(mq.addEventListener)mq.addEventListener('change',()=>setOpen(false));
})();