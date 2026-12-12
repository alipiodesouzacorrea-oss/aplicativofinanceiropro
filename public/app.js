const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
async function api(path,opts={}){const r=await fetch(path,{headers:{'Content-Type':'application/json'},...opts});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Erro');return d}
const post=(p,b)=>api(p,{method:'POST',body:JSON.stringify(b)});
function formObj(f){return Object.fromEntries(new FormData(f).entries())}

/* ---------- telas: landing pública x app logado ---------- */
function show(id){
  ['auth','pending','app','owner'].forEach(x=>$('#'+x).classList.toggle('hidden',x!==id));
  const pub=id==='auth';
  $('#landing').classList.toggle('hidden',!pub);
  $('#landing-bottom').classList.toggle('hidden',!pub);
  $$('.topnav,[data-goto-login],[data-goto-register].small-cta').forEach(el=>el.classList.toggle('hidden',!pub));
  $('#logout').classList.toggle('hidden',pub);
  if(!pub)window.scrollTo({top:0});
}

/* ---------- planos e cadastro ---------- */
let selectedPlan='completo';
async function loadPlans(){
  const{plans}=await api('/api/plans');
  $('#plans').innerHTML=Object.entries(plans).map(([k,p])=>`<label class="plan"><input type="radio" name="plan" value="${k}" ${k===selectedPlan?'checked':''}> <b>${p.name}</b><br>${money(p.price)}/mês</label>`).join('');
  $$('#plans input[name=plan]').forEach(r=>r.onchange=()=>selectPlan(r.value,false));
}
function selectPlan(key,scroll=true){
  selectedPlan=key;
  const radio=$(`#plans input[name=plan][value="${key}"]`);
  if(radio)radio.checked=true;
  $$('[data-plan-card]').forEach(c=>c.classList.toggle('selected',c.dataset.planCard===key));
  const btn=$(`.plan-btn[data-plan="${key}"]`);
  if(btn)$('#selectedPlanMsg').textContent=`Plano ${btn.dataset.planName} selecionado — complete o cadastro abaixo.`;
  if(scroll){switchAuthTab('register');$('#auth').scrollIntoView({behavior:'smooth'});}
}
$$('.plan-btn').forEach(b=>b.onclick=()=>selectPlan(b.dataset.plan));
$$('[data-goto-register]').forEach(b=>b.onclick=()=>{switchAuthTab('register');$('#auth').scrollIntoView({behavior:'smooth'});});
$$('[data-goto-login]').forEach(b=>b.onclick=()=>{switchAuthTab('login');$('#auth').scrollIntoView({behavior:'smooth'});});

/* ---------- abas de cadastro/login ---------- */
function switchAuthTab(tab){
  $$('#auth .tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
  ['register','login'].forEach(t=>$('#'+t+'Form').classList.toggle('hidden',t!==tab));
  const ownerForm=$('#ownerForm');
  if(ownerForm)ownerForm.classList.toggle('hidden',tab!=='owner');
}
$$('#auth .tabs button').forEach(b=>b.onclick=()=>switchAuthTab(b.dataset.tab));

$('#registerForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/register',formObj(e.target));route(d)}catch(err){$('#authMsg').textContent=err.message}};
$('#loginForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/login',formObj(e.target));route(d)}catch(err){$('#authMsg').textContent=err.message}};
$('#logout').onclick=async()=>{await post('/api/logout',{});show('auth')};
let sessionData=null;
function fmtDate(iso){return iso?new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):''}
function trialRemaining(u){
  if(!u.trialEndsAt)return'';
  const ms=Date.parse(u.trialEndsAt)-Date.now();
  if(ms<=0)return'teste encerrado';
  const h=Math.floor(ms/3600000),d=Math.floor(h/24),rh=h%24,m=Math.floor((ms%3600000)/60000);
  return d>0?`${d} dia(s) e ${rh}h restantes`:`${h}h ${m}min restantes`;
}
function renderTrialBanner(u){
  const el=$('#trialBanner');
  if(u.trialActive){
    el.classList.remove('hidden');
    el.innerHTML=`<b>🎁 Teste grátis ativo — ${trialRemaining(u)}</b><br>Seu teste de 3 dias termina em ${fmtDate(u.trialEndsAt)}. Depois disso, pague via Pix aqui no site para continuar. Sem cobrança automática.<br><button type="button" class="primary" id="subscribeNow">Assinar agora via Pix</button>`;
    $('#subscribeNow').onclick=()=>{if(sessionData)showPending(sessionData)};
  }else el.classList.add('hidden');
}
function route(d){
  sessionData=d;
  if(d.user.hasAccess){show('app');renderTrialBanner(d.user);loadDashboard()}
  else showPending(d);
}
function showPending(d){
  sessionData=d;
  show('pending');const u=d.user;
  $('#pendingTitle').textContent=u.trialExpired?'Seu teste grátis terminou — pague via Pix para continuar':'Pagamento via Pix';
  $('#pendingText').textContent=u.trialExpired
    ?`Olá, ${u.name}! Seu teste grátis de 3 dias terminou em ${fmtDate(u.trialEndsAt)}. Para continuar no plano ${u.planInfo.name} (${money(u.planInfo.price)}/mês), pague via Pix abaixo e envie o comprovante. Não há cobrança automática.`
    :u.trialActive
    ?`Olá, ${u.name}! Você está no teste grátis (${trialRemaining(u)}, até ${fmtDate(u.trialEndsAt)}). Se quiser, já pode assinar o plano ${u.planInfo.name} (${money(u.planInfo.price)}/mês) via Pix abaixo.`
    :`Olá, ${u.name}! Plano ${u.planInfo.name}: ${money(u.planInfo.price)}. Status: ${u.status.replaceAll('_',' ')}.`;
  $('#backToApp').classList.toggle('hidden',!u.trialActive);
  $('#pixName').textContent=d.pix.name||'Confira no seu banco';
  $('#pixKey').textContent=d.pix.key||'Não configurada';
  $('#pixCode').value=d.pix.code||'';
  if(d.payments)$('#myPayments').innerHTML=d.payments.map(p=>`<div class="row">Comprovante ${money(p.amount)} — <b>${p.status}</b>${p.reason?'<br>'+p.reason:''}</div>`).join('');
  const el=$('#pixQr');
  if(el){el.innerHTML='';if(d.pix&&d.pix.code&&window.QRCode){new QRCode(el,{text:d.pix.code,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});}else{el.textContent='QR Code indisponível — use a chave ou o copia e cola abaixo.';}}
}
$('#paymentForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/payment',formObj(e.target));if(sessionData)sessionData.user=d.user;$('#pendingMsg').style.color='#078047';$('#pendingMsg').textContent='Comprovante enviado! Aguarde a aprovação do dono.';e.target.reset()}catch(err){$('#pendingMsg').textContent=err.message}};
$('#backToApp').onclick=()=>{if(sessionData)route(sessionData)};
function copyText(id){const el=document.getElementById(id);navigator.clipboard.writeText(el.value||el.textContent);alert('Copiado!')}

/* ---------- app do cliente ---------- */
$$('.appTabs button').forEach(b=>b.onclick=()=>{$$('.appTabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');$$('.view').forEach(v=>v.classList.toggle('hidden',v.id!=='view-'+b.dataset.view))});
$$('form[data-api]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();await post(f.dataset.api,formObj(f));f.reset();loadDashboard()});
async function loadDashboard(){const d=await api('/api/dashboard');$('#balance').textContent=money(d.summary.balance);$('#income').textContent=money(d.summary.income);$('#expense').textContent=money(d.summary.expense);
 $('#entriesList').innerHTML=d.entries.map(e=>`<li><span>${e.date} • ${e.description} <small>(${e.category} • ${e.account})</small></span><b class="${e.type==='receita'?'green':'red'}">${e.type==='receita'?'+':'-'} ${money(e.amount)}</b></li>`).join('')||'<li>Nenhum lançamento.</li>';
 $('#accountsList').innerHTML=d.accounts.map(a=>`<li><span>${a.name}</span><b>${money(a.balance)}</b></li>`).join('');
 $('#billsList').innerHTML=d.bills.map(b=>`<li><span>${b.description} ${b.dueDate?'• vence '+b.dueDate:''}</span><b>${money(b.amount)}</b></li>`).join('')||'<li>Nenhuma conta.</li>';
 $('#budgetsList').innerHTML=d.budgets.map(b=>{const spent=d.entries.filter(e=>e.type==='despesa'&&e.category===b.category).reduce((s,e)=>s+e.amount,0);return `<li><span>${b.category}</span><b>${money(spent)} de ${money(b.limit)}</b></li>`}).join('')||'<li>Nenhum orçamento.</li>';
 $('#goalsList').innerHTML=d.goals.map(g=>`<li><span>${g.name}</span><b>${money(g.saved)} de ${money(g.target)} (${g.target?Math.round(g.saved/g.target*100):0}%)</b></li>`).join('')||'<li>Nenhuma meta.</li>';}

/* ---------- área do dono: só existe com #dono no endereço ---------- */
async function loadOwner(){const d=await api('/api/owner/overview');
 $('#ownerPayments').innerHTML=d.payments.map(p=>`<div class="row"><b>${p.userName}</b> (${p.userEmail})<br>Plano ${p.plan} • Pagou ${money(p.amount)} em ${p.date}<br>Pagador: ${p.payerName}<br>Status: <b>${p.status}</b>${p.status==='aguardando_aprovacao'?`<br><button class="approve" onclick="review('${p.id}','approve')">Aprovar e liberar</button><button class="reject" onclick="review('${p.id}','reject')">Recusar</button>`:''}</div>`).join('')||'<p>Nenhum pagamento.</p>';
 const trialInfo=u=>u.trialActive?`<br>🎁 Em teste grátis até ${fmtDate(u.trialEndsAt)} (${trialRemaining(u)})`:u.trialExpired?`<br>⏰ Teste grátis vencido em ${fmtDate(u.trialEndsAt)} — aguardando pagamento`:'';
 $('#ownerNotices').innerHTML=(d.billingNotices||[]).map(n=>`<div class="row"><b>${n.userName}</b> (${n.userEmail})<br>Plano ${n.plan} • ${money(n.amount)} • Teste terminou em ${fmtDate(n.trialEndsAt)}<br>Status: <b>${n.status.replaceAll('_',' ')}</b> (sem envio automático de e-mail)<br><b>Assunto:</b> ${n.emailSubject}<br>${n.emailBody}</div>`).join('')||'<p>Nenhuma cobrança de teste vencido.</p>';
 $('#ownerUsers').innerHTML=d.users.map(u=>`<div class="row"><b>${u.name}</b> (${u.email})<br>Plano ${u.planInfo.name} ${money(u.planInfo.price)} • Status: <b>${u.status}</b>${trialInfo(u)}<br><button class="approve" onclick="access('${u.id}','liberado')">Liberar</button><button class="reject" onclick="access('${u.id}','bloqueado')">Bloquear</button></div>`).join('')||'<p>Nenhum cliente.</p>';}
async function review(id,decision){await post('/api/owner/review',{paymentId:id,decision});loadOwner()}
async function access(id,status){await post('/api/owner/access',{userId:id,status});loadOwner()}
if(location.hash==='#dono'){
  const b=document.createElement('button');b.type='button';b.dataset.tab='owner';b.textContent='Área do dono';
  b.onclick=()=>switchAuthTab('owner');
  document.querySelector('#auth .tabs').appendChild(b);
  $('#ownerSlot').innerHTML='<form id="ownerForm" class="hidden"><h3>Área do dono</h3><label>Código do dono<input name="code" type="password" required></label><button class="primary">Abrir área do dono</button></form>';
  $('#ownerForm').onsubmit=async e=>{e.preventDefault();try{await post('/api/owner/login',formObj(e.target));$('#ownerTitle').textContent='Área do dono — cadastros e pagamentos';show('owner');loadOwner()}catch(err){$('#authMsg').textContent=err.message}};
  switchAuthTab('owner');
}

/* ---------- landing: ticker, vídeo, slides, simulador ---------- */
const ticker=$('.ticker span');if(ticker)ticker.innerHTML+=ticker.innerHTML;

const video=$('#demo-video'),chapters=$$('#chapter-list .chapter');
if(video){
  chapters.forEach(ch=>ch.onclick=()=>{video.currentTime=parseFloat(ch.dataset.time)+0.05;video.play();});
  video.addEventListener('timeupdate',()=>{
    let current=null;
    chapters.forEach(ch=>{if(video.currentTime>=parseFloat(ch.dataset.time))current=ch;});
    chapters.forEach(ch=>ch.classList.toggle('on',ch===current));
  });
}

const SLIDES=[
 ['01.jpg','Aplicativo Financeiro PRO','Conheça todas as funções do aplicativo em pouco mais de um minuto.'],
 ['02.jpg','Receitas','Lance tudo o que entra: salário, comissões da Shopee e do Mercado Livre e outras rendas.'],
 ['03.jpg','Despesas','Registre cada gasto por categoria e veja para onde o dinheiro vai.'],
 ['04.jpg','Contas e carteiras','Organize o saldo do banco, do Pix e do dinheiro em espécie, tudo separado.'],
 ['05.jpg','Extrato','O histórico completo de entradas e saídas, com data, categoria e valor.'],
 ['06.jpg','Contas a pagar','Cadastre os vencimentos e receba alerta para nunca pagar juros por esquecimento.'],
 ['07.jpg','Orçamento','Um limite para cada categoria, acompanhado em tempo real durante o mês.'],
 ['08.jpg','Metas de economia','Guarde para a reserva de emergência, uma viagem ou um celular novo e veja o progresso.'],
 ['09.jpg','Planos','Essencial, Plus, Completo e Premium: de R$ 9,90 a R$ 59,90 por mês, via Pix.'],
 ['10.jpg','Cadastro e login','Crie sua conta com nome, e-mail e senha, e entre com seu login quando quiser.'],
 ['11.jpg','Pagamento via Pix','O app mostra o QR Code e a chave Pix; você paga no banco e envia o comprovante.'],
 ['12.jpg','Liberação de acesso','Pagamento confirmado, acesso liberado e plano ativado na sua conta.'],
 ['13.jpg','Suas finanças sob controle','Sem planilha e sem complicação. Crie sua conta e comece hoje.']
];
let slideIdx=0,slideTimer=null;
const slideImg=$('#slide-img'),thumbsBox=$('#slide-thumbs');
function showSlide(i){
  slideIdx=(i+SLIDES.length)%SLIDES.length;
  slideImg.src='slides/'+SLIDES[slideIdx][0];
  slideImg.alt='Slide '+(slideIdx+1)+' da apresentação: '+SLIDES[slideIdx][1];
  $('#slide-title').textContent=SLIDES[slideIdx][1];
  $('#slide-desc').textContent=SLIDES[slideIdx][2];
  $('#slide-count').textContent=(slideIdx+1)+' de '+SLIDES.length;
  $$('#slide-thumbs button').forEach((t,j)=>t.classList.toggle('on',j===slideIdx));
}
function stopSlides(){if(slideTimer){clearInterval(slideTimer);slideTimer=null;const b=$('#slides-auto');b.setAttribute('aria-pressed','false');b.querySelector('span').textContent=' Reproduzir apresentação';}}
if(slideImg){
  SLIDES.forEach((s,i)=>{
    const b=document.createElement('button');b.type='button';
    b.setAttribute('aria-label','Ir para o slide '+(i+1)+': '+s[1]);
    b.innerHTML=`<img src="slides/${s[0]}" alt="" loading="lazy">`;
    b.onclick=()=>{stopSlides();showSlide(i);};
    thumbsBox.appendChild(b);
  });
  $('#slide-prev').onclick=()=>{stopSlides();showSlide(slideIdx-1);};
  $('#slide-next').onclick=()=>{stopSlides();showSlide(slideIdx+1);};
  $('#slide-stage').addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){stopSlides();showSlide(slideIdx-1);}
    if(e.key==='ArrowRight'){stopSlides();showSlide(slideIdx+1);}
  });
  $('#slides-auto').onclick=function(){
    if(slideTimer){stopSlides();return;}
    this.setAttribute('aria-pressed','true');
    this.querySelector('span').textContent=' Pausar apresentação';
    slideTimer=setInterval(()=>{if(slideIdx===SLIDES.length-1){stopSlides();return;}showSlide(slideIdx+1);},4500);
  };
  showSlide(0);
}

const fmt0=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
function sim(){
  const r=+$('#renda').value,g=+$('#gastos').value,m=+$('#meta').value;
  $('#renda-out').textContent=fmt0.format(r);
  $('#gastos-out').textContent=fmt0.format(g);
  $('#meta-out').textContent=fmt0.format(m);
  const sobra=r-g,big=$('#sobra');
  big.textContent=(sobra<0?'− ':'')+fmt0.format(Math.abs(sobra));
  big.classList.toggle('neg',sobra<0);
  const pct=r>0?Math.round(sobra/r*100):0;
  $('#sobra-sub').textContent=sobra>0?`Isso é ${pct}% da sua renda guardado todo mês.`:sobra===0?'Você fecha o mês no zero a zero. Que tal rever alguns gastos?':`Você está gastando ${fmt0.format(-sobra)} a mais do que ganha. O orçamento por categoria ajuda a virar esse jogo.`;
  $('#tempo').textContent=sobra>0?(Math.ceil(m/sobra)===1?'1 mês':Math.ceil(m/sobra)+' meses'):'—';
  $('#sugestao').textContent='guardar '+fmt0.format(Math.round(r*0.2))+'/mês';
}
['renda','gastos','meta'].forEach(id=>$('#'+id).addEventListener('input',sim));
sim();

/* ---------- início ---------- */
selectPlan(selectedPlan,false);
loadPlans();
api('/api/me').then(route).catch(()=>show('auth'));
