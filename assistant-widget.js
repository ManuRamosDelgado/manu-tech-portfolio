(()=>{
const config=window.PORTFOLIO_ASSISTANT_CONFIG||{};
const launcher=document.getElementById("assistantLauncher");
const panel=document.getElementById("assistantPanel");
const close=document.getElementById("assistantClose");
const input=document.getElementById("assistantInput");
const send=document.getElementById("assistantSend");
const messagesEl=document.getElementById("assistantMessages");
const starters=document.getElementById("starterPrompts");
const status=document.getElementById("assistantStatus");
const history=[];let ready=false,localMode=false,returnFocus=launcher;

if(!launcher||!panel||!input||!send||!messagesEl)return;
if(config.enabled===false)return;
launcher.hidden=false;

const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]));

function formatText(text){
  let safe=escapeHtml(text||"");
  safe=safe.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>");
  safe=safe.replace(/\n\n+/g,"</p><p>").replace(/\n/g,"<br>");
  return "<p>"+safe+"</p>";
}

function scrollBottom(){requestAnimationFrame(()=>messagesEl.scrollTop=messagesEl.scrollHeight)}

function setOpen(open){
  panel.classList.toggle("open",open);
  panel.setAttribute("aria-hidden",String(!open));
  launcher.setAttribute("aria-expanded",String(open));panel.inert=!open;if(open){close.focus()}else returnFocus.focus();
}

launcher.addEventListener("click",()=>{returnFocus=launcher;setOpen(!panel.classList.contains("open"))});
document.getElementById("assistantInvitation")?.addEventListener("click",e=>{returnFocus=e.currentTarget;setOpen(true)});
close.addEventListener("click",()=>setOpen(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("open"))setOpen(false)});

const records=[
 {label:"FARO",url:"project-faro.html",pattern:/faro|taskledger/,answer:"FARO es la marca de servicios de inteligencia artificial para pymes de Manu, para empresas de cualquier sector: empieza con un asesoramiento inicial gratuito y sin compromiso y, solo si encaja, sigue con un diagnóstico de 250 € + IVA, la implantación por 990 € + IVA y una revisión mensual opcional de 99 €/mes + IVA, sin permanencia. Todo el trabajo es en remoto y su web comercial está en faroia.app. Detrás hay tecnología propia de conexión entre agentes con mandatos firmados y registro verificable, probada entre plataformas, como diferenciador secundario de la oferta; ya no se vende como producto separado."},
 {label:"MANU OS",url:"project-manu-os.html",pattern:/manu os|manuos|checkpoints|federad|workers/,answer:"MANU OS es el ecosistema personal de Manu, en funcionamiento diario: un asistente de IA coordina sus ordenadores, su casa inteligente (Home Assistant y Casa Viva) y sus proyectos, con un núcleo que aplica los permisos y conserva el registro de encargos, que se cierran con evidencia. No es un producto comercial ni está a la venta."},
 {label:"UNDERYARD",url:"project-underyard.html",pattern:/underyard|hormig|unity|videojuego|colonia/,answer:"UNDERYARD es un prototipo jugable de estrategia y simulación de colonias de hormigas para móvil, desarrollado con Unity y C#. Explora recolección, feromonas, gestión del nido y colonias rivales. La versión web de prueba se está publicando en itch.io; quedan pendientes la validación en iPhone y la publicación comercial."},
 {label:"EDITORIAL MIL",url:"project-editorial-mil.html",pattern:/editorial|libros|kdp|amazon|cala lumbre|calalumbre|chatgpt sin limites|claude en accion|novela|terror|ensayo/,answer:"EDITORIAL MIL es el sello editorial independiente de Manu en Amazon KDP: 14 libros publicados y a la venta — guías prácticas de IA (ChatGPT SIN LÍMITES y CLAUDE EN ACCIÓN), la trilogía de misterio Misterios de Cala Lumbre, terror y ensayo. Es el proyecto del portfolio con ventas reales; el catálogo sigue en optimización."},
 {label:"Currículum",url:"cv.html",pattern:/curriculum|\bcv\b|experiencia|trayectoria|perfil|formacion|idiomas|habilidades|capacidades|tecnologias/,answer:"El perfil combina experiencia en operaciones y gestión empresarial con aprendizaje autodidacta y desarrollo tecnológico. Consulta el currículum web para revisar la trayectoria, formación y capacidades documentadas."}
];
function guideAnswer(text){
 const normalized=text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(/precio|cuanto cuesta|contratar|salario|licencia|fecha de lanzamiento|cuando sale|disponible en app store/.test(normalized))return {answer:"La guía local no dispone de precios, fechas comerciales ni condiciones de contratación confirmadas. Consulta la ficha correspondiente o contacta directamente.",evidence:records.filter(r=>r.pattern.test(normalized)).map(r=>({label:r.label,url:r.url})),contact_offer:true};
 if(/contact|correo|telefono|hablar con|colabor|entrevista/.test(normalized))return {answer:"Puedes contactar directamente por los canales del portfolio. Esta guía no envía mensajes ni datos personales.",contact_offer:true};
 const matches=records.filter(r=>r.pattern.test(normalized));
 if(matches.length)return {answer:matches.map(r=>r.answer).join("\n\n"),evidence:matches.map(r=>({label:r.label,url:r.url}))};
 if(/proyectos|portfolio|que construye|que hace/.test(normalized))return {answer:"El portfolio recoge cuatro proyectos: FARO, MANU OS, UNDERYARD y EDITORIAL MIL. Todos tienen una ficha con su alcance y estado de desarrollo.",evidence:records.slice(0,4).map(r=>({label:r.label,url:r.url}))};
 return {answer:"No tengo una respuesta documentada para esa pregunta. Esta guía local no genera respuestas de IA. Puedes consultar una ficha o abrir el asistente original.",evidence:records.map(r=>({label:r.label,url:r.url}))};
}
function activateGuide(){
 localMode=true;ready=true;input.disabled=false;send.disabled=false;
 status.textContent="Guía local · sin IA";
 document.getElementById("assistantFallback").hidden=false;
 if(new URLSearchParams(location.search).get("assistant")==="1")setOpen(true);
}
async function revealLauncherWhenReady(){
  if(location.hostname!=="manuramosdelgado.github.io"){activateGuide();return}
  if(config.requireReady){
    const endpoint=config.healthEndpoint||(config.endpoint?config.endpoint.replace(/\/v1\/chat(?:\?.*)?$/,"/health"):"");
    if(!endpoint)return;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),2500);
    try{
      const res=await fetch(endpoint,{headers:{"accept":"application/json"},signal:controller.signal});
      const health=await res.json().catch(()=>({}));
      if(!res.ok||health.readyForPublic!==true)throw new Error("not_ready");
    }catch{activateGuide();return}
    finally{clearTimeout(timer)}
  }
  ready=true;status.textContent="Disponible";input.disabled=false;send.disabled=false;launcher.hidden=false;
  if(new URLSearchParams(location.search).get("assistant")==="1")setOpen(true);
}
revealLauncherWhenReady();

function appendUser(text){
  const article=document.createElement("article");
  article.className="message user-message";
  article.innerHTML='<div class="message-body"><p>'+escapeHtml(text).replace(/\n/g,"<br>")+'</p></div>';
  messagesEl.appendChild(article);
  scrollBottom();
}

function appendTyping(){
  const article=document.createElement("article");
  article.className="message assistant-message typing-message";
  article.id="assistantTyping";
  article.innerHTML='<div class="message-body"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
  messagesEl.appendChild(article);
  scrollBottom();
}

function removeTyping(){document.getElementById("assistantTyping")?.remove()}

function conversationSummary(){
  return history.slice(-10).map(m=>(m.role==="user"?"Visitante":"Asistente")+": "+m.content).join("\n\n").slice(0,4800);
}

function appendContactOffer(){
  if(document.getElementById("assistantContactCard"))return;
  const card=document.createElement("section");
  card.className="assistant-contact-card";
  card.id="assistantContactCard";

  if(config.autoContact===false){
    const phone=String(config.publicPhone||"").replace(/\s+/g,"");
    card.innerHTML=
      '<span class="contact-card-kicker">CONTACTO</span>'+
      '<h3>¿Quieres hablar con Manu?</h3>'+
      '<p>Puedes escribirle o llamarle directamente. El asistente no enviará nada en tu nombre sin un canal de correo verificado.</p>'+
      '<div class="contact-card-actions">'+
      '<a class="contact-primary" href="mailto:'+escapeHtml(config.publicEmail||"")+'">Escribir a Manu</a>'+
      (phone?'<a class="contact-secondary" href="tel:'+escapeHtml(phone)+'">Llamar</a>':"")+
      '</div>';
    messagesEl.appendChild(card);
    scrollBottom();
    return;
  }

  card.innerHTML=
    '<span class="contact-card-kicker">CONTACTO</span>'+
    '<h3>¿Quieres que Manu reciba tus datos?</h3>'+
    '<p>Puedo enviarle un resumen de esta conversación junto con tus datos de contacto. Solo lo haré cuando tú lo confirmes.</p>'+
    '<div class="contact-card-actions">'+
    '<button type="button" class="contact-primary" id="assistantContactStart">Enviar mis datos a Manu</button>'+
    '<a class="contact-secondary" href="mailto:'+escapeHtml(config.publicEmail||"")+'">Escribir directamente</a>'+
    '</div>';
  messagesEl.appendChild(card);
  document.getElementById("assistantContactStart")?.addEventListener("click",showContactForm);
  scrollBottom();
}

function showContactForm(){
  const card=document.getElementById("assistantContactCard");
  if(!card)return;
  card.innerHTML=
    '<span class="contact-card-kicker">ENVIAR A MANU</span>'+
    '<h3>Déjale tus datos</h3>'+
    '<form class="assistant-contact-form" id="assistantContactForm">'+
    '<label>Nombre<input name="name" required maxlength="120" autocomplete="name"></label>'+
    '<label>Empresa <small>opcional</small><input name="company" maxlength="160" autocomplete="organization"></label>'+
    '<label>Email<input name="email" type="email" required maxlength="180" autocomplete="email"></label>'+
    '<label>Teléfono <small>opcional</small><input name="phone" maxlength="60" autocomplete="tel"></label>'+
    '<label>Mensaje<textarea name="message" required maxlength="4000" rows="3">Me gustaría hablar con Manu sobre una posible oportunidad.</textarea></label>'+
    '<label class="consent-row"><input name="consent" type="checkbox" required><span>Confirmo que quiero enviar estos datos y un resumen de esta conversación a Manu.</span></label>'+
    '<button type="submit" class="contact-primary">Enviar información</button>'+
    '<div class="contact-form-status" id="contactFormStatus"></div>'+
    '</form>';
  document.getElementById("assistantContactForm")?.addEventListener("submit",submitContact);
  scrollBottom();
}

async function submitContact(event){
  event.preventDefault();
  const form=event.currentTarget;
  const formStatus=document.getElementById("contactFormStatus");
  const button=form.querySelector('button[type="submit"]');
  const data=new FormData(form);
  const payload={
    name:String(data.get("name")||"").trim(),
    company:String(data.get("company")||"").trim(),
    email:String(data.get("email")||"").trim(),
    phone:String(data.get("phone")||"").trim(),
    message:String(data.get("message")||"").trim(),
    conversationSummary:conversationSummary(),
    consent:data.get("consent")==="on"
  };
  if(!payload.consent){formStatus.textContent="Necesito tu confirmación antes de enviar.";return}
  button.disabled=true;
  formStatus.textContent="Enviando…";
  try{
    const endpoint=config.contactEndpoint||(config.endpoint?config.endpoint.replace(/\/v1\/chat(?:\?.*)?$/,"/v1/contact"):"");
    if(!endpoint)throw new Error("contact_endpoint_missing");
    const res=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    const body=await res.json().catch(()=>({}));
    if(!res.ok)throw Object.assign(new Error(body.error||"contact_failed"),{body});
    form.innerHTML='<div class="contact-success"><b>Enviado.</b><p>Manu recibirá un correo con tus datos y el contexto de la conversación.</p></div>';
  }catch(err){
    const email=err?.body?.fallback?.email||config.publicEmail||"";
    const phone=err?.body?.fallback?.phone||config.publicPhone||"";
    formStatus.innerHTML='No he podido enviar el correo automáticamente. '+(email?'<a href="mailto:'+escapeHtml(email)+'">Escribir a Manu</a>':"")+(phone?' · <a href="tel:'+escapeHtml(phone.replace(/\s+/g,""))+'">Llamar</a>':"");
    button.disabled=false;
  }
  scrollBottom();
}

function appendAssistant(payload){
  const article=document.createElement("article");
  article.className="message assistant-message";
  const body=document.createElement("div");
  body.className="message-body";
  body.innerHTML=formatText(payload.answer||"");

  if(Array.isArray(payload.fit)&&payload.fit.length){
    const fit=document.createElement("div");
    fit.className="fit-list";
    payload.fit.forEach(item=>{
      const row=document.createElement("div");
      row.className="fit-item";
      row.innerHTML='<div class="fit-top"><b>'+escapeHtml(item.requirement)+'</b><span class="fit-status '+escapeHtml(item.status)+'">'+escapeHtml(item.status)+'</span></div><p>'+escapeHtml(item.reason)+'</p>';
      fit.appendChild(row);
    });
    body.appendChild(fit);
  }

  if(Array.isArray(payload.evidence)&&payload.evidence.length){
    const strip=document.createElement("div");
    strip.className="evidence-strip";
    payload.evidence.forEach(item=>{
      const el=item.url?document.createElement("a"):document.createElement("span");
      el.textContent=item.label;
      if(item.url){try{const u=new URL(item.url,"https://manuramosdelgado.github.io/");if(["https:","http:"].includes(u.protocol))el.href=localMode&&records.some(r=>r.url===item.url)?item.url:u.href}catch{}}
      strip.appendChild(el);
    });
    body.appendChild(strip);
  }

  if(payload.degraded){
    const note=document.createElement("div");
    note.className="degraded-note";
    note.textContent="Respuesta esencial: el motor conversacional completo no está disponible en este momento.";
    body.appendChild(note);
  }

  article.appendChild(body);
  messagesEl.appendChild(article);

  if(payload.contact_offer)appendContactOffer();
  scrollBottom();
}

function autoResize(){
  input.style.height="auto";
  input.style.height=Math.min(input.scrollHeight,150)+"px";
}

input.addEventListener("input",autoResize);
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}});
send.addEventListener("click",()=>submit());
starters?.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>submit(btn.textContent)));

async function submit(preset){
  const text=String(preset||input.value).trim();
  if(!ready||!text||send.disabled)return;
  starters?.remove();
  input.value="";
  autoResize();
  appendUser(text);
  history.push({role:"user",content:text});
  if(history.length>18)history.splice(0,history.length-18);
  if(localMode){const result=guideAnswer(text);appendAssistant(result);status.textContent="Guía local · sin IA";return;}
  send.disabled=true;
  status.textContent="Pensando";
  appendTyping();

  try{
    const res=await fetch(config.endpoint,{
      signal:AbortSignal.timeout(30000),
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({messages:history})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Object.assign(new Error(data.error||"assistant_failed"),{body:data});
    removeTyping();
    appendAssistant(data);
    history.push({role:"assistant",content:data.answer||""});
    if(history.length>18)history.splice(0,history.length-18);
    status.textContent=data.degraded?"Modo esencial":"Disponible";
  }catch(err){
    removeTyping();
    appendAssistant({
      answer:"Ahora mismo no puedo mantener una conversación fiable. Prefiero no improvisar. Puedes contactar directamente con Manu o volver a intentarlo en unos minutos.",
      evidence:[],
      suggestions:[],
      fit:null,
      degraded:true,
      contact_offer:true
    });
    status.textContent="No disponible";
  }finally{
    send.disabled=false;
    if(panel.classList.contains("open"))input.focus();
  }
}
})();
