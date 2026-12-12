'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const DATA_FILE=process.env.DATA_FILE||path.join(__dirname,'data.json');
const SECRET=process.env.SESSION_SECRET||'dev-only-change-me';
const PLANS={essencial:{name:'Essencial',price:9.90},plus:{name:'Plus',price:19.90},completo:{name:'Completo',price:39.90},premium:{name:'Premium',price:59.90}};
const TRIAL_MS=3*24*60*60*1000; // teste gratis: 3 dias (72h) para novos usuarios
function load(){try{const d=JSON.parse(fs.readFileSync(DATA_FILE,'utf8'));d.users=d.users||[];d.payments=d.payments||[];d.billingNotices=d.billingNotices||[];return d}catch{return{users:[],payments:[],billingNotices:[]}}}
function save(d){fs.writeFileSync(DATA_FILE,JSON.stringify(d,null,2))}
let db=load();
const id=()=>crypto.randomUUID();
const now=()=>new Date().toISOString();
function hash(pw){const s=crypto.randomBytes(16).toString('hex');const h=crypto.scryptSync(pw,s,64).toString('hex');return s+':'+h}
function verify(pw,stored){const[s,h]=String(stored).split(':');if(!s||!h)return false;const c=crypto.scryptSync(pw,s,64);return crypto.timingSafeEqual(c,Buffer.from(h,'hex'))}
function sign(v){return v+'.'+crypto.createHmac('sha256',SECRET).update(v).digest('hex')}
function unsign(v){if(!v)return null;const i=v.lastIndexOf('.');if(i<0)return null;const raw=v.slice(0,i);return sign(raw)===v?raw:null}
function cookies(req){const o={};(req.headers.cookie||'').split(';').forEach(p=>{const[i,...r]=p.trim().split('=');if(i)o[i]=decodeURIComponent(r.join('='))});return o}
function setCookie(res,name,val){res.setHeader('Set-Cookie',`${name}=${encodeURIComponent(val)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60*60*24*30}`)}
function json(res,code,obj){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
function body(req){return new Promise((resolve,reject)=>{let d='';req.on('data',c=>{d+=c;if(d.length>1e6)req.destroy()});req.on('end',()=>{try{resolve(d?JSON.parse(d):{})}catch{resolve({})}});req.on('error',reject)})}
function trialActive(u){return !!(u.status==='teste_gratis'&&u.trialEndsAt&&Date.now()<Date.parse(u.trialEndsAt))}
function trialExpired(u){return !!(u.status!=='liberado'&&u.trialEndsAt&&Date.now()>=Date.parse(u.trialEndsAt))}
function hasAccess(u){return u.status==='liberado'||trialActive(u)}
function ensureBillingNotice(u){
  if(!trialExpired(u))return;
  db.billingNotices=db.billingNotices||[];
  if(db.billingNotices.some(n=>n.userId===u.id&&n.trialEndsAt===u.trialEndsAt))return;
  const plan=PLANS[u.plan];
  db.billingNotices.push({id:id(),userId:u.id,userName:u.name,userEmail:u.email,plan:u.plan,amount:plan.price,trialEndsAt:u.trialEndsAt,createdAt:now(),status:'aguardando_envio_manual',
    emailSubject:'Seu teste gratis do Aplicativo Financeiro PRO terminou',
    emailBody:`Ola, ${u.name}! Seu teste gratis de 3 dias do Aplicativo Financeiro PRO terminou. Para continuar usando o plano ${plan.name} (R$ ${plan.price.toFixed(2).replace('.',',')}/mes), entre no aplicativo, pague via Pix na tela de cobranca e envie o comprovante (nome de quem pagou, valor e data). Assim que o pagamento for confirmado, seu acesso e liberado. Nao ha cobranca automatica.`});
  save(db);
}
function publicUser(u){ensureBillingNotice(u);return{id:u.id,name:u.name,email:u.email,plan:u.plan,planInfo:PLANS[u.plan],status:u.status,createdAt:u.createdAt,trialStartedAt:u.trialStartedAt||null,trialEndsAt:u.trialEndsAt||null,trialActive:trialActive(u),trialExpired:trialExpired(u),hasAccess:hasAccess(u)}}
function currentUser(req){const uid=unsign(cookies(req).session);return db.users.find(u=>u.id===uid)||null}
function isOwner(req){return unsign(cookies(req).owner)==='owner'}
function pixInfo(){return{code:process.env.PIX_CODE||'',key:process.env.PIX_KEY||'',name:process.env.PIX_NAME||''}}
function ensureData(u){u.data=u.data||{entries:[],accounts:[{id:id(),name:'Carteira',balance:0}],bills:[],budgets:[],goals:[]};return u.data}
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp4':'video/mp4','.vtt':'text/vtt; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://x');const p=url.pathname;
 try{
  if(p.startsWith('/api/')){
   const b=req.method==='POST'?await body(req):{};
   if(p==='/api/plans')return json(res,200,{plans:PLANS});
   if(p==='/api/register'&&req.method==='POST'){
     const{name,email,password,plan}=b;
     if(!name||!email||!password||password.length<6)return json(res,400,{error:'Preencha nome, e-mail e senha com pelo menos 6 caracteres.'});
     if(!PLANS[plan])return json(res,400,{error:'Escolha um plano válido.'});
     if(db.users.some(u=>u.email===String(email).toLowerCase()))return json(res,409,{error:'Este e-mail já está cadastrado. Faça login.'});
     const started=new Date();const u={id:id(),name,email:String(email).toLowerCase(),passwordHash:hash(password),plan,status:'teste_gratis',createdAt:started.toISOString(),trialStartedAt:started.toISOString(),trialEndsAt:new Date(started.getTime()+TRIAL_MS).toISOString(),data:null};ensureData(u);
     db.users.push(u);save(db);setCookie(res,'session',sign(u.id));
     return json(res,201,{user:publicUser(u),pix:pixInfo()});
   }
   if(p==='/api/login'&&req.method==='POST'){
     const u=db.users.find(x=>x.email===String(b.email||'').toLowerCase());
     if(!u||!verify(String(b.password||''),u.passwordHash))return json(res,401,{error:'E-mail ou senha incorretos.'});
     setCookie(res,'session',sign(u.id));return json(res,200,{user:publicUser(u),pix:pixInfo()});
   }
   if(p==='/api/logout'){setCookie(res,'session','');setCookie(res,'owner','');return json(res,200,{ok:true})}
   if(p==='/api/owner/login'&&req.method==='POST'){
     if(!process.env.OWNER_CODE)return json(res,500,{error:'OWNER_CODE não configurado no servidor.'});
     if(String(b.code||'')!==process.env.OWNER_CODE)return json(res,401,{error:'Código do dono incorreto.'});
     setCookie(res,'owner',sign('owner'));return json(res,200,{ok:true});
   }
   if(p.startsWith('/api/owner/')){
     if(!isOwner(req))return json(res,401,{error:'Área do dono protegida. Informe o código.'});
     if(p==='/api/owner/overview'){db.users.forEach(ensureBillingNotice);return json(res,200,{users:db.users.map(publicUser),payments:db.payments.slice().reverse(),billingNotices:(db.billingNotices||[]).slice().reverse()})}
     if(p==='/api/owner/review'&&req.method==='POST'){
       const pay=db.payments.find(x=>x.id===b.paymentId);if(!pay)return json(res,404,{error:'Pagamento não encontrado.'});
       const u=db.users.find(x=>x.id===pay.userId);
       if(b.decision==='approve'){pay.status='aprovado';if(u){u.status='liberado';u.paidAt=now();}}
       else if(b.decision==='reject'){pay.status='recusado';pay.reason=b.reason||'Pagamento não confirmado. Envie novamente.';if(u&&u.status!=='liberado'&&!trialActive(u))u.status='aguardando_pagamento';}
       else return json(res,400,{error:'Decisão inválida.'});
       pay.reviewedAt=now();save(db);return json(res,200,{ok:true,payment:pay,user:u?publicUser(u):null});
     }
     if(p==='/api/owner/access'&&req.method==='POST'){
       const u=db.users.find(x=>x.id===b.userId);if(!u)return json(res,404,{error:'Cliente não encontrado.'});
       u.status=b.status==='liberado'?'liberado':'bloqueado';save(db);return json(res,200,{ok:true,user:publicUser(u)});
     }
   }
   const u=currentUser(req);
   if(p==='/api/me'){if(!u)return json(res,401,{error:'Não logado.'});return json(res,200,{user:publicUser(u),pix:pixInfo(),payments:db.payments.filter(x=>x.userId===u.id)})}
   if(!u)return json(res,401,{error:'Faça login.'});
   if(p==='/api/payment'&&req.method==='POST'){
     if(!b.payerName||!b.amount||!b.date)return json(res,400,{error:'Preencha nome de quem pagou, valor e data.'});
     const pay={id:id(),userId:u.id,userName:u.name,userEmail:u.email,plan:u.plan,planPrice:PLANS[u.plan].price,payerName:b.payerName,amount:Number(b.amount),date:b.date,code:b.code,status:'aguardando_aprovacao',createdAt:now()};
     db.payments.push(pay);if(!trialActive(u)&&u.status!=='liberado')u.status='aguardando_aprovacao';save(db);return json(res,201,{payment:pay,user:publicUser(u)});
   }
   if(!hasAccess(u)){ensureBillingNotice(u);return json(res,403,{error:trialExpired(u)?'Seu teste grátis de 3 dias terminou. Pague via Pix para continuar.':'Acesso aguardando aprovação do dono.',user:publicUser(u),pix:pixInfo()})}
   const d=ensureData(u);
   if(p==='/api/dashboard'){
     const income=d.entries.filter(e=>e.type==='receita').reduce((s,e)=>s+e.amount,0);
     const expense=d.entries.filter(e=>e.type==='despesa').reduce((s,e)=>s+e.amount,0);
     // Alerta de gastos do mes atual: despesas marcadas como investimento NAO contam
     // no alerta (continuam no extrato, nas despesas totais e no saldo).
     const month=now().slice(0,7);
     const inMonth=e=>String(e.date||'').slice(0,7)===month;
     const isInv=e=>e.type==='despesa'&&!!e.isInvestment;
     const mIncome=d.entries.filter(e=>e.type==='receita'&&inMonth(e)).reduce((s,e)=>s+e.amount,0);
     const mExpense=d.entries.filter(e=>e.type==='despesa'&&!isInv(e)&&inMonth(e)).reduce((s,e)=>s+e.amount,0);
     const mInvestment=d.entries.filter(e=>isInv(e)&&inMonth(e)).reduce((s,e)=>s+e.amount,0);
     const budgetsOver=(d.budgets||[]).map(b=>({category:b.category,limit:b.limit,spent:d.entries.filter(e=>e.type==='despesa'&&!isInv(e)&&inMonth(e)&&e.category===b.category).reduce((s,e)=>s+e.amount,0)})).filter(b=>b.limit>0&&b.spent>b.limit);
     const alert={month,income:mIncome,expense:mExpense,investment:mInvestment,difference:mExpense-mIncome,over:mExpense>mIncome,budgetsOver};
     return json(res,200,{user:publicUser(u),summary:{income,expense,balance:income-expense},alert,...d});
   }
   const add=(key,item)=>{d[key].unshift(item);save(db);return json(res,201,item)};
   if(p==='/api/entries'&&req.method==='POST'){
     if(!['receita','despesa'].includes(b.type)||!b.description||!(Number(b.amount)>0))return json(res,400,{error:'Informe tipo, descrição e valor.'});
     const isInvestment=b.type==='despesa'&&['true','on','1',true].includes(b.isInvestment);
     return add('entries',{id:id(),type:b.type,description:b.description,amount:Number(b.amount),category:b.category||(isInvestment?'Investimento':'Geral'),account:b.account||'Carteira',date:b.date||now().slice(0,10),isInvestment,createdAt:now()});
   }
   if(p==='/api/accounts'&&req.method==='POST')return add('accounts',{id:id(),name:b.name||'Conta',balance:Number(b.balance||0)});
   if(p==='/api/bills'&&req.method==='POST')return add('bills',{id:id(),description:b.description||'Conta',amount:Number(b.amount||0),dueDate:b.dueDate||'',paid:!!b.paid});
   if(p==='/api/budgets'&&req.method==='POST')return add('budgets',{id:id(),category:b.category||'Geral',limit:Number(b.limit||0)});
   if(p==='/api/goals'&&req.method==='POST')return add('goals',{id:id(),name:b.name||'Meta',target:Number(b.target||0),saved:Number(b.saved||0)});
   return json(res,404,{error:'Rota não encontrada.'});
  }
  let file=p==='/'?'index.html':p.slice(1);
  const full=path.join(__dirname,'public',file);
  if(!full.startsWith(path.join(__dirname,'public'))||!fs.existsSync(full)||fs.statSync(full).isDirectory()){res.writeHead(404);return res.end('Não encontrado')}
  const size=fs.statSync(full).size,type=MIME[path.extname(full)]||'application/octet-stream';
  const range=req.headers.range&&/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(range&&(range[1]||range[2])){
    let start=range[1]?parseInt(range[1],10):Math.max(0,size-parseInt(range[2],10));
    let end=range[1]&&range[2]?Math.min(parseInt(range[2],10),size-1):size-1;
    if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
    res.writeHead(206,{'Content-Type':type,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'});
    return fs.createReadStream(full,{start,end}).pipe(res);
  }
  const noCache=['sw.js','manifest.webmanifest','index.html'].includes(path.basename(full));res.writeHead(200,{'Content-Type':type,'Content-Length':size,'Accept-Ranges':'bytes',...(noCache?{'Cache-Control':'no-cache'}:{})});fs.createReadStream(full).pipe(res);
 }catch(e){console.error(e);json(res,500,{error:'Erro interno.'})}
});
server.listen(PORT,()=>console.log('Aplicativo Financeiro PRO em http://localhost:'+PORT));
