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

/* ---------- frase motivacional financeira do dia ---------- */
// DAILY_QUOTES_START
const DAILY_QUOTES=[
 "Quem cuida do pouco hoje, constrói tranquilidade amanhã. 🌱",
 "Pequenos gastos somados viram grandes valores: fique de olho neles. 👀",
 "Guardar um pouquinho todo mês vale mais que esperar sobrar muito. 🐷",
 "Antes de comprar, pergunte: eu preciso disso ou só quero agora? 🤔",
 "Seu orçamento é um mapa: ele mostra para onde seu dinheiro vai. 🗺️",
 "Conta paga em dia é juros que você não precisa pagar. ✅",
 "Anotar cada gasto é o primeiro passo para gastar melhor. ✍️",
 "Meta clara ajuda a dizer não para o gasto por impulso. 🎯",
 "Reserva de emergência é paz de espírito guardada. 🛟",
 "Quem compara preços antes de comprar, economiza sem perceber. 🔍",
 "Dinheiro organizado traz noites de sono mais tranquilas. 🌙",
 "Comece pequeno: o hábito de guardar importa mais que o valor. 🌱",
 "Evite parcelar o que você pode juntar e pagar à vista. 💳",
 "Seu futuro agradece cada real que você guarda hoje. 🙏",
 "Gasto consciente não é deixar de viver: é escolher bem. ⚖️",
 "Revise suas assinaturas: talvez você pague pelo que não usa. 📺",
 "Um mês no positivo já é uma vitória para comemorar. 🎉",
 "Planejar a semana de compras evita desperdício e gasto extra. 🛒",
 "Quem sabe quanto ganha, sabe quanto pode gastar. 📊",
 "Investir em conhecimento rende para a vida toda. 📚",
 "Não gaste para impressionar: gaste para viver bem. 💚",
 "A pressa é inimiga do bolso: respire antes de comprar. 🧘",
 "Cada meta alcançada prova que você consegue a próxima. 🏆",
 "Dinheiro parado na conta corrente pode virar reserva rendendo. 📈",
 "Organize hoje para não se apertar no fim do mês. 📅",
 "Trocar um gasto supérfluo por uma meta é uma troca inteligente. 🔄",
 "Seu salário merece um plano, não só um destino. 💼",
 "Economizar é pagar a si mesmo primeiro. 💰",
 "Olhe o extrato com carinho: ele conta a história do seu mês. 🧾",
 "Quem controla os gastos controla também as escolhas. 🕹️",
 "Um passo de cada vez: finanças saudáveis se constroem todo dia. 👣",
 "Valorize o que você já tem antes de comprar o próximo item. 🏠",
 "Guardar para um sonho torna o sonho mais perto. ✨",
 "Orçamento estourado não é fracasso: é sinal para ajustar a rota. 🧭",
 "Cuide do seu dinheiro como você cuida da sua saúde. ❤️",
 "Hoje é um ótimo dia para lançar seus gastos e ficar em dia. ☀️",
 "Levar marmita alguns dias da semana alivia o bolso e a rotina. 🍱",
 "Trocar a marca do produto uma vez pode revelar uma economia permanente.",
 "Apagar a luz ao sair do cômodo é cuidado com a casa e com a conta. 💡",
 "Uma lista de compras feita em casa evita decisões caras no mercado. 📝",
 "Consertar antes de substituir prolonga a vida do que você já tem. 🔧",
 "Reaproveitar sobras com criatividade transforma desperdício em refeição. 🍲",
 "Caminhar trajetos curtos economiza combustível e faz bem ao corpo. 🚶",
 "Comprar frutas da estação costuma sair mais em conta e mais saboroso. 🍊",
 "Um banho um pouco mais curto hoje vira conta de água menor depois. 🚿",
 "Desligar aparelhos da tomada corta aquele consumo silencioso da casa. 🔌",
 "Esperar a promoção certa vale mais que comprar na primeira vitrine.",
 "Dividir uma assinatura com a família pode reduzir o custo para todos.",
 "Vender o que está parado em casa libera espaço e gera uma graninha. 📦",
 "Preparar café em casa durante a semana soma uma economia surpreendente. ☕",
 "Usar a biblioteca ou trocar livros renova a leitura sem gastar. 📖",
 "Planejar o cardápio da semana diminui compras por impulso no mercado.",
 "Uma garrafinha de água na bolsa evita compras pequenas repetidas. 💧",
 "Revisar o plano do celular pode revelar um pacote mais barato para você. 📱",
 "Comprar a granel o que você usa sempre costuma compensar no preço. ⚖️",
 "Evitar o delivery por alguns dias mostra quanto ele pesa no mês. 🛵",
 "Trocar presentes caros por gestos pensados também demonstra carinho. 🎁",
 "Manutenção em dia no carro evita reparos bem mais caros depois. 🚗",
 "Usar cupom com critério é desconto, não desculpa para gastar mais. 🏷️",
 "Congelar alimentos antes de estragar protege seu dinheiro e sua comida. ❄️",
 "Uma feira no fim do dia pode render preços melhores para a semana.",
 "Reutilizar potes e embalagens reduz compras desnecessárias em casa. ♻️",
 "Negociar uma conta antiga pode abrir espaço no orçamento do mês. 🤝",
 "Comprar só o tamanho que você vai usar evita pagar por desperdício.",
 "Desligar notificações de lojas ajuda a resistir a ofertas por impulso. 🔕",
 "Pequenas economias diárias, somadas, pagam uma conta inteira. 🧮",
 "Orçamento bom é aquele que você consegue seguir sem sofrimento. 🗂️",
 "Separe o dinheiro das contas fixas logo que o salário cair. 📌",
 "Quem define limite por categoria decide antes de gastar. 🚦",
 "Revisar o orçamento no meio do mês permite corrigir a rota a tempo. 🔎",
 "Um orçamento realista vale mais que um plano perfeito no papel.",
 "Deixe uma margem para imprevistos dentro do próprio orçamento. 🛡️",
 "Categorias claras mostram onde o dinheiro realmente está indo. 🏷️",
 "Se uma categoria estourou, ajuste outra em vez de desistir do mês.",
 "Orçamento não é prisão: é liberdade com direção. 🧭",
 "Comece o mês sabendo quanto pode gastar em cada área da vida.",
 "Anotar o orçamento em lugar visível reforça o compromisso diário. 👀",
 "Gastos fixos sob controle dão fôlego para os gastos variáveis.",
 "Um teto para lazer protege o essencial sem acabar com a diversão. 🎉",
 "Replanejar depois de um imprevisto é sinal de maturidade financeira.",
 "Compare o planejado com o realizado e aprenda com a diferença. 📊",
 "Orçamento feito a dois evita surpresas e conflitos em casa. 💬",
 "Reserve primeiro, gaste depois: essa ordem muda o mês inteiro.",
 "Um orçamento enxuto revela prioridades que estavam escondidas.",
 "Não existe valor pequeno demais para entrar no planejamento. 🔬",
 "Ajustar o orçamento todo mês acompanha as mudanças da sua vida. 🔄",
 "Quem planeja o mês não depende da sorte no dia do vencimento.",
 "Limite definido com calma protege contra decisão tomada no cansaço.",
 "Orçamento é conversa honesta entre você e o seu dinheiro. 🪞",
 "Deixar o cartão em casa alguns dias ajuda a respeitar o limite. 💳",
 "Um plano para o décimo terceiro evita que ele suma sem destino.",
 "Planejar as férias com antecedência transforma sonho em meta pagável. 🏖️",
 "Orçamento semanal pode ser mais fácil de acompanhar que o mensal. 📆",
 "Se sobrou em uma categoria, direcione a sobra com intenção.",
 "Conhecer seus gastos fixos é o alicerce de qualquer planejamento. 🧱",
 "Um orçamento bem feito cabe na vida real, não só na planilha.",
 "Meta com prazo definido ganha força para sair do papel. ⏰",
 "Dividir uma meta grande em etapas pequenas torna o caminho leve. 🪜",
 "Visualizar a meta todos os dias renova a vontade de guardar. 👁️",
 "Celebrar cada etapa vencida alimenta a próxima conquista. 🎊",
 "Meta boa tem nome, valor e data para acontecer. 🏷️",
 "Guardar para a meta logo no início do mês evita desculpas depois.",
 "Quem escreve a meta leva o compromisso mais a sério. ✍️",
 "Uma meta de cada vez concentra energia e acelera o resultado. 🎯",
 "Revisar a meta quando a vida muda não é desistir, é adaptar.",
 "Pequenos aportes constantes vencem grandes aportes raros. 💧",
 "Meta compartilhada em família ganha torcida e responsabilidade. 👨‍👩‍👧",
 "Antes de gastar, lembre da meta que esse valor poderia aproximar.",
 "Um cofrinho visível transforma economia em ritual diário. 🐖",
 "Meta alcançada merece registro: ela prova sua capacidade. 📸",
 "Sonho sem plano é desejo; sonho com aportes vira projeto. 🏗️",
 "Escolha metas que combinem com a sua fase de vida atual.",
 "Ajustar o valor do aporte é melhor que abandonar a meta.",
 "Meta de curto prazo motiva; meta de longo prazo protege. 🌳",
 "Quem acompanha o progresso não desanima no meio do caminho. 📈",
 "Dar nome ao dinheiro guardado evita gastá-lo sem perceber.",
 "Uma meta clara ajuda a dizer não sem culpa. 🚫",
 "Guardar para estudar é investir na sua próxima oportunidade. 🎓",
 "Meta de viagem começa no primeiro real separado. ✈️",
 "Transforme vontade em meta colocando número e prazo nela.",
 "Cada aporte é um voto de confiança no seu futuro. 🗳️",
 "Meta sem acompanhamento vira apenas boa intenção esquecida.",
 "Recompensa planejada ao atingir a meta reforça o bom hábito. 🏅",
 "Se a meta parece distante, aproxime a primeira etapa dela.",
 "Guardar junto com alguém de confiança cria compromisso mútuo. 🤲",
 "O progresso lento ainda é progresso quando é constante. 🐢",
 "Sair das dívidas começa encarando os números sem medo. 🪞",
 "Listar todas as dívidas em um lugar só clareia o caminho. 📋",
 "Pagar primeiro a dívida mais cara reduz o peso dos juros. 🔥",
 "Negociar com o credor pode render condições bem melhores. 🤝",
 "Evitar nova dívida enquanto quita a antiga acelera a liberdade. 🕊️",
 "Cada parcela quitada é um pedaço de tranquilidade recuperado.",
 "Juros altos merecem atenção antes de qualquer gasto supérfluo. ⚠️",
 "Um acordo que cabe no bolso vale mais que promessa impossível.",
 "Trocar dívida cara por uma mais barata exige comparar o custo total.",
 "Quem paga o mínimo do cartão prolonga a dívida sem perceber. 💳",
 "Organizar vencimentos evita multa, juros e estresse desnecessário. 📅",
 "Sair do vermelho é processo: um pagamento de cada vez. 🪜",
 "Antes de parcelar, some o valor total que será pago no fim. 🧮",
 "Dívida negociada e paga devolve crédito e autoestima. 🌱",
 "Cortar um gasto temporariamente pode acelerar a quitação. ✂️",
 "Não esconda dívidas da família: juntos, o plano fica mais forte. 💬",
 "Reserva pequena evita voltar ao cartão no primeiro imprevisto. 🛟",
 "Quitar uma dívida libera renda para a próxima meta da lista.",
 "Cuidado com empréstimo fácil: facilidade hoje pode custar caro amanhã.",
 "Anotar cada pagamento da dívida mostra o progresso acontecendo. ✅",
 "Se a parcela não cabe, renegocie antes de atrasar de novo.",
 "Liberdade financeira começa quando o salário volta a ser seu. 🔓",
 "Evitar fiado informal protege amizades e o orçamento da casa.",
 "Pagar à vista com desconto costuma vencer o parcelamento sem juros.",
 "Dívida boa não existe quando ela rouba seu sono toda noite. 🌙",
 "Um plano de quitação escrito transforma ansiedade em ação. 📝",
 "Reduzir o limite do cartão pode ajudar quem perde o controle. 🚧",
 "Cada mês sem nova dívida é um mês de avanço silencioso.",
 "Buscar orientação gratuita sobre dívidas é atitude inteligente. 🧭",
 "O fim das dívidas merece celebração — sem gastar o que não tem. 🎉",
 "Lançar o gasto na hora evita esquecer os pequenos valores. ⚡",
 "Cinco minutos por dia de registro valem um mês organizado. ⏱️",
 "Quem anota, enxerga; quem enxerga, decide melhor. 👓",
 "Revisar o extrato toda semana mantém o controle nas suas mãos. 🧾",
 "Hábito financeiro se constrói na repetição, não na intensidade. 🔁",
 "Um dia de organização por mês poupa muitos dias de aperto.",
 "Guardar comprovantes importantes facilita qualquer conferência futura. 🗄️",
 "Conferir a fatura antes do vencimento evita cobrança indevida. 🔍",
 "Anotar também as entradas pequenas mostra sua renda real. 💵",
 "Rotina de domingo à noite pode incluir olhar as contas da semana. 🌆",
 "Quem registra gastos por impulso aprende a reconhecê-los. 🪤",
 "Um caderninho ou aplicativo: o melhor registro é o que você usa. 📓",
 "Fechar o mês conferindo tudo cria aprendizado para o próximo. 🔚",
 "Hábito de guardar nasce pequeno e cresce com o tempo. 🌿",
 "Não espere o mês perfeito para começar a se organizar.",
 "Olhar o saldo com frequência evita surpresa desagradável. 📱",
 "Registrar metas e gastos no mesmo lugar conecta esforço e resultado.",
 "Um lembrete no celular pode salvar o vencimento da conta. 🔔",
 "Organização financeira também é autocuidado. 💚",
 "Quem conhece os próprios números negocia melhor qualquer compra.",
 "Anotar o motivo da compra ajuda a entender seus impulsos. 💭",
 "Pequenos registros diários viram um mapa fiel do seu dinheiro. 🗺️",
 "Revisar assinaturas a cada trimestre mantém só o que vale a pena. 📺",
 "Hábito bom não depende de motivação: depende de rotina. ⚙️",
 "Separar contas pessoais e do trabalho clareia os dois lados. 🧺",
 "Conferir troco e notas é atenção que protege seu bolso. 🪙",
 "Um balanço mensal honesto vale mais que estimativas otimistas.",
 "Quem se organiza em tempos bons atravessa melhor os tempos difíceis. 🌦️",
 "Registrar hoje é presente para você mesmo no fim do mês. 🎁",
 "Constância no registro transforma números em decisões. 📊",
 "Comprar com calma quase sempre sai mais barato que comprar com pressa. 🧘",
 "Pesquisar em três lugares antes de fechar negócio protege seu bolso. 🔎",
 "Produto em promoção só é economia se você realmente precisa dele. 🏷️",
 "Esperar 24 horas antes de uma compra por impulso clareia a decisão. ⏳",
 "Qualidade que dura pode custar menos que barato que quebra logo. 🛠️",
 "Leia avaliações de quem comprou antes de confiar na propaganda. ⭐",
 "Frete grátis não compensa comprar o que não estava nos planos. 📦",
 "Comparar o preço por quilo ou litro revela a oferta de verdade. ⚖️",
 "Comprar fora de temporada pode render bons descontos planejados. 🧥",
 "Evitar compras quando está cansado ou triste protege o orçamento. 💭",
 "Um carrinho abandonado por um dia muitas vezes perde o encanto. 🛒",
 "Garantia e troca fácil também fazem parte do preço justo.",
 "Comprar usado em bom estado pode ser escolha inteligente e sustentável. ♻️",
 "Não confunda desejo do momento com necessidade de verdade.",
 "Lista de desejos com espera ajuda a filtrar o que importa. 📝",
 "Preço ancorado alto nem sempre significa desconto real depois.",
 "Comprar para impressionar os outros costuma decepcionar o bolso. 🎭",
 "Um item versátil vale mais que três itens de uso raro.",
 "Antes de assinar, entenda como cancelar depois sem dor de cabeça. 📄",
 "Compra planejada traz satisfação; compra por impulso traz fatura.",
 "Verifique se já não tem em casa algo que resolve o mesmo problema. 🏠",
 "Marcas próprias de mercado podem entregar qualidade por menos.",
 "Comprar em quantidade só compensa se houver uso e espaço. 📦",
 "O melhor desconto é não comprar o que não faz falta. 🚫",
 "Pedir desconto à vista é um hábito simples que funciona. 💬",
 "Evite lojas em dias de pagamento se o impulso falar alto.",
 "Produto durável e reparável respeita seu dinheiro e o planeta. 🌍",
 "Comparar especificações evita pagar por recurso que você não usa.",
 "Compra consciente considera preço, uso e tempo de vida do item.",
 "Quem compra com intenção raramente se arrepende depois. ✅",
 "Reserva de emergência é o colchão que amortece imprevistos. 🛏️",
 "Comece a reserva com o que der: o importante é começar. 🌱",
 "Guardar o equivalente a alguns meses de despesas traz segurança real.",
 "Reserva separada da conta do dia a dia evita gasto por engano. 🔐",
 "Imprevisto com reserva vira problema resolvido, não dívida nova.",
 "Repor a reserva depois de usá-la mantém a proteção ativa. 🔄",
 "Quem tem reserva negocia melhor e decide com calma. 🧘",
 "Seguro adequado protege conquistas que levaram anos para construir. 🛡️",
 "Manter documentos organizados facilita qualquer emergência. 🗂️",
 "Reserva não é dinheiro parado: é tranquilidade trabalhando por você.",
 "Um fundo para reparos da casa evita susto com encanamento e telhado. 🏠",
 "Guardar para o IPVA e o IPTU ao longo do ano suaviza janeiro. 📅",
 "Prever gastos anuais transforma susto em parcela planejada.",
 "Reserva para saúde é cuidado com você e com quem você ama. ❤️",
 "Antes de investir em risco, garanta a base da emergência.",
 "Dinheiro de emergência precisa estar acessível quando chamado. 🚪",
 "Pequenos aportes mensais constroem uma reserva respeitável. 🧱",
 "Quem se prepara para o imprevisto dorme mais tranquilo. 🌙",
 "Reserva cheia permite aproveitar oportunidades sem se endividar. 🔭",
 "Separar um valor para manutenção do carro evita dívida no conserto. 🚗",
 "Segurança financeira também é ter plano B para a renda.",
 "Guardar um pouco de cada entrada extra fortalece a reserva. 💵",
 "Emergência não avisa: por isso a reserva existe. ⏰",
 "Proteger a família financeiramente é um ato de amor prático. 👨‍👩‍👧",
 "Revisar beneficiários e senhas importantes também é organização. 🔑",
 "Uma reserva modesta já muda a forma de enfrentar um mês difícil.",
 "Não use a reserva para desejo: guarde-a para necessidade. 🚧",
 "Construir segurança leva tempo, mas cada aporte conta. ⏳",
 "Ter reserva é poder dizer não a condições ruins de trabalho. 💼",
 "Tranquilidade financeira nasce de preparação, não de sorte. 🍀",
 "Investir começa entendendo onde seu dinheiro vai ficar. 🔍",
 "Desconfie de promessa de ganho alto e rápido sem risco. 🚩",
 "Conhecer seu perfil de risco evita decisões que tiram o sono. 🪞",
 "Diversificar é não colocar todas as esperanças em um lugar só. 🧺",
 "Tempo no investimento costuma importar mais que tentar acertar o momento. ⏳",
 "Estudar antes de investir protege contra arrependimento caro. 📚",
 "Rendimento passado não garante resultado no futuro. ⚠️",
 "Começar com pouco para aprender é atitude prudente. 🌱",
 "Taxas e impostos também fazem parte da conta do investimento. 🧮",
 "Investimento bom combina com seu objetivo e seu prazo. 🎯",
 "Não invista o dinheiro da emergência em algo que pode oscilar.",
 "Quem entende o risco decide sem pânico nas oscilações. 🌊",
 "Reinvestir os rendimentos acelera o crescimento ao longo do tempo. 🔄",
 "Evite seguir dica quente de rede social sem verificar a fonte. 📱",
 "Investir em si mesmo — cursos e habilidades — também conta. 🎓",
 "Paciência é uma das ferramentas mais valiosas do investidor. 🐢",
 "Comparar opções com calma vence a pressa de entrar na moda.",
 "Reserva primeiro, investimento depois: essa ordem protege você. 🛟",
 "Anotar por que investiu ajuda a manter a estratégia nos dias difíceis. 📝",
 "Ganho consistente e modesto constrói patrimônio com segurança. 🧱",
 "Cuidado com esquemas que pedem indicar amigos para lucrar. 🚨",
 "Entender liquidez evita ficar sem acesso ao próprio dinheiro.",
 "Investir todo mês, mesmo pouco, cria disciplina e hábito. 📆",
 "Não coloque em risco o que você não pode perder.",
 "Buscar informação em fontes confiáveis é parte do investimento. 📰",
 "Objetivo de longo prazo pede escolhas pensadas para durar. 🌳",
 "Revisar a carteira de tempos em tempos mantém o rumo certo. 🧭",
 "Emoção e investimento raramente formam boa dupla. 💭",
 "Quem investe com plano não depende de palpite alheio.",
 "Aprender o básico de juros compostos muda sua relação com o tempo. 📈",
 "Valorizar seu trabalho começa conhecendo seus custos e seu preço. 💼",
 "Uma renda extra planejada pode acelerar metas importantes. 🚀",
 "Aprender uma habilidade nova abre portas para ganhar melhor. 🛠️",
 "Organizar as finanças do negócio separa lucro de ilusão. 📊",
 "Guardar parte de cada entrada extra evita que ela suma. 💵",
 "Negociar salário com preparo demonstra valor profissional. 🤝",
 "Portfólio atualizado ajuda a conquistar clientes e oportunidades. 🗂️",
 "Quem cuida da reputação colhe indicações ao longo do tempo. ⭐",
 "Precificar com margem saudável mantém o negócio de pé.",
 "Anotar horas e custos revela se o trabalho está compensando. ⏱️",
 "Investir em ferramentas certas aumenta sua produtividade. 🔧",
 "Uma reserva do negócio protege nos meses de pouco movimento. 🛟",
 "Diversificar fontes de renda reduz a dependência de uma só. 🧺",
 "Atender bem hoje constrói a renda de amanhã. 💬",
 "Estudar o mercado ajuda a cobrar o preço justo pelo serviço. 🔎",
 "Separar pró-labore do caixa da empresa traz clareza mensal.",
 "Quem planeja a renda irregular vive com menos sobressaltos. 🌦️",
 "Guardar para impostos ao longo do ano evita aperto depois. 🧾",
 "Parcerias boas multiplicam oportunidades sem multiplicar custos.",
 "Atualizar-se na profissão é proteger a renda futura. 📚",
 "Um orçamento para o negócio merece o mesmo cuidado que o pessoal.",
 "Vender com honestidade constrói clientes que voltam sempre. 🤲",
 "Conhecer seu público ajuda a oferecer o que ele valoriza. 🎯",
 "Automatizar tarefas repetitivas libera tempo para o essencial. ⚙️",
 "Renda maior pede orçamento maior de responsabilidade, não só de gastos.",
 "Quem registra recebimentos enxerga a sazonalidade do trabalho. 📅",
 "Um fundo para equipamentos evita parar por falta de ferramenta.",
 "Valorizar descanso também protege sua capacidade de produzir. 🌙",
 "Metas de renda com prazo organizam esforço e prioridades.",
 "Cada cliente satisfeito é uma semente de renda futura. 🌱",
 "Conversar sobre dinheiro em família evita mal-entendidos caros. 💬",
 "Ensinar crianças a guardar prepara adultos mais conscientes. 🧒",
 "Orçamento da casa feito junto gera compromisso de todos. 🏠",
 "Planejar as compras do mês em família reduz desperdício. 🛒",
 "Mesada com orientação ensina escolhas desde cedo. 🪙",
 "Reservar para imprevistos da casa protege o orçamento familiar. 🔧",
 "Dividir contas com transparência fortalece a confiança do casal. 🤝",
 "Um objetivo comum une a família em torno da economia. 🎯",
 "Evitar comparações com outras famílias protege o bolso e a paz. 🕊️",
 "Planejar festas com antecedência evita gasto de última hora. 🎂",
 "Guardar para a educação dos filhos é plantar futuro. 🎓",
 "Revisar contas de luz, água e internet pode revelar economias. 💡",
 "Um fundo para presentes ao longo do ano suaviza dezembro. 🎁",
 "Ensinar o valor do trabalho em casa forma caráter e noção de preço.",
 "Compras grandes decididas em família raramente geram arrependimento.",
 "Manter a casa organizada evita comprar o que já se tem. 🗄️",
 "Planejar férias em família com orçamento definido traz leveza. 🏖️",
 "Conversar sobre dívidas com honestidade abre caminho para o plano. 🪞",
 "Um cofrinho familiar transforma economia em brincadeira séria. 🐖",
 "Cuidar da saúde da família também é prevenção financeira. ❤️",
 "Reaproveitar roupas e objetos entre irmãos economiza com carinho. 👕",
 "Definir prioridades da casa ajuda a dizer não ao supérfluo.",
 "Guardar documentos da família em lugar seguro facilita emergências. 🗂️",
 "Um orçamento para lazer em família garante diversão sem culpa. 🎉",
 "Ensinar a esperar para comprar desenvolve paciência e valor. ⏳",
 "Planejar a feira da semana juntos reduz idas extras ao mercado.",
 "Reserva familiar é abraço financeiro para dias difíceis. 🤲",
 "Celebrar conquistas em família não precisa custar caro. 🎊",
 "Revisar planos e assinaturas da casa libera renda todo mês. 📺",
 "Dinheiro bem conversado em casa vira aliado, não motivo de briga.",
 "Finanças saudáveis são maratona, não corrida de cem metros. 🏃",
 "Comparar seu progresso com o de ontem motiva mais que olhar o vizinho.",
 "Errar um mês não apaga o aprendizado dos meses anteriores. 🌱",
 "Disciplina pequena e diária vence motivação passageira. ⚙️",
 "Seu eu do futuro agradece as escolhas calmas de hoje. 🙏",
 "Riqueza de verdade inclui tempo, saúde e tranquilidade. 🌿",
 "Quem aprende com cada fatura melhora a próxima decisão. 🧾",
 "Não existe idade errada para começar a se organizar. 📅",
 "Um passo financeiro por semana já muda o ano inteiro. 👣",
 "Paciência com o processo evita atalhos que custam caro.",
 "Valorizar o que já conquistou fortalece para conquistar mais. 🏆",
 "Dinheiro é ferramenta: quem decide o uso é você. 🔧",
 "Aprender um conceito financeiro por mês amplia sua autonomia. 📚",
 "Evitar decisões financeiras em dias de grande emoção protege você. 💭",
 "Constância discreta constrói resultados que impressionam depois. 🧱",
 "Revisar sonhos de tempos em tempos mantém o plano vivo. ✨",
 "Quem cuida do dinheiro com carinho cuida também dos planos.",
 "Um ano de bons hábitos vale mais que um mês de esforço extremo.",
 "Liberdade financeira se constrói com escolhas repetidas. 🕊️",
 "Não desanime com valor pequeno: todo patrimônio começou assim. 🪙",
 "Olhar para trás e ver progresso renova a coragem de continuar. 🔭",
 "Planejar a aposentadoria cedo alivia o futuro com pouco por mês. 🌳",
 "Equilíbrio entre aproveitar hoje e guardar para amanhã é sabedoria. ⚖️",
 "Cada decisão consciente de hoje é um tijolo do amanhã. 🧱",
 "Quem entende de dinheiro depende menos da sorte. 🍀",
 "Organização financeira é uma forma de respeito por si mesmo. 💚",
 "Um futuro tranquilo se prepara nas escolhas comuns do presente.",
 "Aprender com erros financeiros sem se culpar acelera a evolução. 🪞",
 "Guardar com propósito torna a economia mais leve e feliz. 🎯",
 "Hoje pode ser o dia em que sua relação com o dinheiro muda. ☀️"
];
// DAILY_QUOTES_END
function dailyQuoteFor(date=new Date()){
  // Uma frase para cada dia do ano (366 frases únicas, sem repetir dentro do ano).
  const start=new Date(date.getFullYear(),0,0);
  const dayOfYear=Math.floor((date-start)/86400000)-1; // 0 = 1º de janeiro
  return DAILY_QUOTES[((dayOfYear%DAILY_QUOTES.length)+DAILY_QUOTES.length)%DAILY_QUOTES.length];
}
function renderDailyQuote(){
  const el=$('#dailyQuote');if(!el)return;
  el.innerHTML=`<small>💡 Frase do dia</small><p>${dailyQuoteFor()}</p>`;
}

function route(d){
  sessionData=d;
  if(d.user.hasAccess){show('app');renderDailyQuote();renderTrialBanner(d.user);loadDashboard()}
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
function renderSpendingAlert(d){
 const el=$('#spendingAlert');const a=d.alert;
 if(!a||(!a.over&&!(a.budgetsOver||[]).length)){el.classList.add('hidden');el.innerHTML='';return}
 el.classList.remove('hidden');
 let h='<b>⚠️ Atenção aos gastos deste mês</b><br>';
 if(a.over)h+=`Você gastou <b>${money(a.expense)}</b> e recebeu <b>${money(a.income)}</b> — está <b>${money(a.difference)}</b> acima das receitas. Que tal rever alguns gastos para fechar o mês no positivo?<br>`;
 (a.budgetsOver||[]).forEach(b=>{h+=`Orçamento de <b>${b.category}</b> estourado: ${money(b.spent)} de ${money(b.limit)}.<br>`});
 if(a.investment>0)h+=`<small>📈 Investimentos do mês (${money(a.investment)}) já foram desconsiderados neste alerta.</small><br>`;
 h+='<small>Observação: se algum gasto for investimento, marque “É investimento” no lançamento que ele é desconsiderado neste alerta. 🙂</small>';
 el.innerHTML=h;
}
const entryType=document.querySelector('#view-entries select[name=type]');
function syncInvestmentField(){const l=$('#investmentLabel');if(l&&entryType)l.classList.toggle('hidden',entryType.value!=='despesa')}
if(entryType){entryType.onchange=syncInvestmentField;syncInvestmentField()}
async function loadDashboard(){const d=await api('/api/dashboard');renderSpendingAlert(d);$('#balance').textContent=money(d.summary.balance);$('#income').textContent=money(d.summary.income);$('#expense').textContent=money(d.summary.expense);
 $('#entriesList').innerHTML=d.entries.map(e=>`<li><span>${e.date} • ${e.description} <small>(${e.category} • ${e.account})${e.isInvestment?' • 📈 Investimento':''}</small></span><b class="${e.type==='receita'?'green':'red'}">${e.type==='receita'?'+':'-'} ${money(e.amount)}</b></li>`).join('')||'<li>Nenhum lançamento.</li>';
 $('#accountsList').innerHTML=d.accounts.map(a=>`<li><span>${a.name}</span><b>${money(a.balance)}</b></li>`).join('');
 $('#billsList').innerHTML=d.bills.map(b=>`<li><span>${b.description} ${b.dueDate?'• vence '+b.dueDate:''}</span><b>${money(b.amount)}</b></li>`).join('')||'<li>Nenhuma conta.</li>';
 $('#budgetsList').innerHTML=d.budgets.map(b=>{const spent=d.entries.filter(e=>e.type==='despesa'&&!e.isInvestment&&e.category===b.category).reduce((s,e)=>s+e.amount,0);return `<li><span>${b.category}</span><b>${money(spent)} de ${money(b.limit)}</b></li>`}).join('')||'<li>Nenhum orçamento.</li>';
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

/* ---------- PWA: aplicativo instalável ---------- */
(function(){
  // Service worker: só estáticos seguros; /api/ nunca é cacheado (ver sw.js).
  if('serviceWorker' in navigator){
    window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});});
  }
  const banner=document.getElementById('installBanner');
  if(!banner)return;
  const btn=document.getElementById('installBtn');
  const hint=document.getElementById('installHint');
  const close=document.getElementById('installClose');
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  if(standalone)return; // já está instalado/aberto como aplicativo
  try{if(sessionStorage.getItem('installBannerDismissed')==='1')return;}catch(e){}
  let deferredPrompt=null;
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  function showBanner(){
    if(isIOS&&!deferredPrompt){
      hint.textContent='No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.';
    }else if(!deferredPrompt){
      hint.textContent='No menu do navegador (⋮), toque em “Instalar app” ou “Adicionar à tela inicial”.';
    }else{
      hint.textContent='Grátis, direto da tela inicial, sem baixar da loja.';
    }
    banner.classList.remove('hidden');
  }
  window.addEventListener('beforeinstallprompt',(e)=>{
    e.preventDefault();
    deferredPrompt=e;
    btn.classList.remove('hidden');
    showBanner();
  });
  btn.addEventListener('click',async()=>{
    if(!deferredPrompt)return;
    deferredPrompt.prompt();
    try{await deferredPrompt.userChoice;}catch(e){}
    deferredPrompt=null;
    banner.classList.add('hidden');
  });
  window.addEventListener('appinstalled',()=>{banner.classList.add('hidden');});
  close.addEventListener('click',()=>{
    banner.classList.add('hidden');
    try{sessionStorage.setItem('installBannerDismissed','1');}catch(e){}
  });
  // Sem evento de instalação (ex.: iPhone/Safari): mostra a instrução simples.
  setTimeout(()=>{if(!standalone)showBanner();},1200);
})();
