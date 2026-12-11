const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
async function api(path,opts={}){const r=await fetch(path,{headers:{'Content-Type':'application/json'},...opts});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Erro');return d}
const post=(p,b)=>api(p,{method:'POST',body:JSON.stringify(b)});
function formObj(f){return Object.fromEntries(new FormData(f).entries())}
function show(id){['auth','pending','app','owner'].forEach(x=>$('#'+x).classList.toggle('hidden',x!==id));$('#logout').classList.toggle('hidden',id==='auth')}
async function loadPlans(){const{plans}=await api('/api/plans');$('#plans').innerHTML=Object.entries(plans).map(([k,p],i)=>`<label class="plan"><input type="radio" name="plan" value="${k}" ${i===2?'checked':''}> <b>${p.name}</b><br>${money(p.price)}/mês</label>`).join('')}
$$('#auth .tabs button').forEach(b=>b.onclick=()=>{$$('#auth .tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');['register','login','owner'].forEach(t=>$('#'+t+'Form').classList.toggle('hidden',t!==b.dataset.tab))});
$('#registerForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/register',formObj(e.target));showPending(d)}catch(err){$('#authMsg').textContent=err.message}};
$('#loginForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/login',formObj(e.target));route(d)}catch(err){$('#authMsg').textContent=err.message}};
$('#ownerForm').onsubmit=async e=>{e.preventDefault();try{await post('/api/owner/login',formObj(e.target));show('owner');loadOwner()}catch(err){$('#authMsg').textContent=err.message}};
$('#logout').onclick=async()=>{await post('/api/logout',{});show('auth')};
function route(d){if(d.user.status==='liberado'){show('app');loadDashboard()}else showPending(d)}
function showPending(d){show('pending');const u=d.user;$('#pendingText').textContent=`Olá, ${u.name}! Plano ${u.planInfo.name}: ${money(u.planInfo.price)}. Status: ${u.status.replaceAll('_',' ')}.`;$('#pixName').textContent=d.pix.name||'Confira no seu banco';$('#pixKey').textContent=d.pix.key||'Não configurada';$('#pixCode').value=d.pix.code||'';if(d.payments)$('#myPayments').innerHTML=d.payments.map(p=>`<div class="row">Comprovante ${money(p.amount)} — <b>${p.status}</b>${p.reason?'<br>'+p.reason:''}</div>`).join('')}
$('#paymentForm').onsubmit=async e=>{e.preventDefault();try{const d=await post('/api/payment',formObj(e.target));$('#pendingMsg').style.color='#078047';$('#pendingMsg').textContent='Comprovante enviado! Aguarde a aprovação do dono.';e.target.reset()}catch(err){$('#pendingMsg').textContent=err.message}};
function copyText(id){const el=document.getElementById(id);navigator.clipboard.writeText(el.value||el.textContent);alert('Copiado!')}
$$('.appTabs button').forEach(b=>b.onclick=()=>{$$('.appTabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');$$('.view').forEach(v=>v.classList.toggle('hidden',v.id!=='view-'+b.dataset.view))});
$$('form[data-api]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();await post(f.dataset.api,formObj(f));f.reset();loadDashboard()});
async function loadDashboard(){const d=await api('/api/dashboard');$('#balance').textContent=money(d.summary.balance);$('#income').textContent=money(d.summary.income);$('#expense').textContent=money(d.summary.expense);
 $('#entriesList').innerHTML=d.entries.map(e=>`<li><span>${e.date} • ${e.description} <small>(${e.category} • ${e.account})</small></span><b class="${e.type==='receita'?'green':'red'}">${e.type==='receita'?'+':'-'} ${money(e.amount)}</b></li>`).join('')||'<li>Nenhum lançamento.</li>';
 $('#accountsList').innerHTML=d.accounts.map(a=>`<li><span>${a.name}</span><b>${money(a.balance)}</b></li>`).join('');
 $('#billsList').innerHTML=d.bills.map(b=>`<li><span>${b.description} ${b.dueDate?'• vence '+b.dueDate:''}</span><b>${money(b.amount)}</b></li>`).join('')||'<li>Nenhuma conta.</li>';
 $('#budgetsList').innerHTML=d.budgets.map(b=>{const spent=d.entries.filter(e=>e.type==='despesa'&&e.category===b.category).reduce((s,e)=>s+e.amount,0);return `<li><span>${b.category}</span><b>${money(spent)} de ${money(b.limit)}</b></li>`}).join('')||'<li>Nenhum orçamento.</li>';
 $('#goalsList').innerHTML=d.goals.map(g=>`<li><span>${g.name}</span><b>${money(g.saved)} de ${money(g.target)} (${g.target?Math.round(g.saved/g.target*100):0}%)</b></li>`).join('')||'<li>Nenhuma meta.</li>';}
async function loadOwner(){const d=await api('/api/owner/overview');
 $('#ownerPayments').innerHTML=d.payments.map(p=>`<div class="row"><b>${p.userName}</b> (${p.userEmail})<br>Plano ${p.plan} • Pagou ${money(p.amount)} em ${p.date}<br>Pagador: ${p.payerName} • Código: ${p.code}<br>Status: <b>${p.status}</b>${p.status==='aguardando_aprovacao'?`<br><button class="approve" onclick="review('${p.id}','approve')">Aprovar e liberar</button><button class="reject" onclick="review('${p.id}','reject')">Recusar</button>`:''}</div>`).join('')||'<p>Nenhum pagamento.</p>';
 $('#ownerUsers').innerHTML=d.users.map(u=>`<div class="row"><b>${u.name}</b> (${u.email})<br>Plano ${u.planInfo.name} ${money(u.planInfo.price)} • Status: <b>${u.status}</b><br><button class="approve" onclick="access('${u.id}','liberado')">Liberar</button><button class="reject" onclick="access('${u.id}','bloqueado')">Bloquear</button></div>`).join('')||'<p>Nenhum cliente.</p>';}
async function review(id,decision){await post('/api/owner/review',{paymentId:id,decision});loadOwner()}
async function access(id,status){await post('/api/owner/access',{userId:id,status});loadOwner()}
loadPlans();api('/api/me').then(route).catch(()=>show('auth'));
// QR Code Pix escaneável gerado do código oficial configurado
const _showPending = showPending;
showPending = function(d){ _showPending(d); const el=document.getElementById('pixQr'); if(el){ el.innerHTML=''; if(d.pix && d.pix.code && window.QRCode){ new QRCode(el,{text:d.pix.code,width:220,height:220,correctLevel:QRCode.CorrectLevel.M}); } else { el.textContent='QR Code indisponível — use a chave ou o copia e cola abaixo.'; } } };

// Área do dono oculta: acessível só pelo endereço secreto com #dono
if(location.hash==='#dono'){const b=document.createElement('button');b.textContent='Área do dono';b.onclick=()=>{['register','login','owner'].forEach(t=>document.getElementById(t+'Form').classList.toggle('hidden',t!=='owner'))};document.querySelector('#auth .tabs').appendChild(b);b.click();}
