'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const API='https://api.getbible.net/v2/livre';
const ASSINATURA='Este é um projeto da IPVP de leitura bíblica anual.\nhttps://is.gd/ipvp2027app';
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const bookByName=n=>BOOKS.find(b=>b.name===n);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cache={};
async function chapter(nr,ch){
  const k=nr+'/'+ch;
  if(cache[k])return cache[k];
  const salvo=localStorage.getItem('cap:'+k);
  if(salvo){cache[k]=JSON.parse(salvo);return cache[k];}
  const r=await fetch(`${API}/${nr}/${ch}.json`);
  if(!r.ok)throw new Error('Não foi possível carregar o texto. Confira a internet e tente de novo.');
  const d=await r.json(); cache[k]=d.verses;
  try{localStorage.setItem('cap:'+k,JSON.stringify(d.verses));}catch(e){}
  return d.verses;
}
async function bookData(nr){
  const k='livro:'+nr;
  if(cache[k])return cache[k];
  const r=await fetch(`${API}/${nr}.json`);
  if(!r.ok)throw new Error('Não foi possível carregar o livro. Confira a internet.');
  const d=await r.json(); cache[k]=d; return d;
}
// Analisa referências como "Gênesis 5.22–7", "Mateus 5.1–19", "João 3", "João 3.16"
function parseRef(ref){
  ref=ref.replace(/\s+/g,' ').trim();
  const m=ref.match(/^(.+?)\s+(\d+)(?:[.:](\d+))?(?:\s*[–—-]\s*(?:(\d+)(?:[.:](\d+))?|(\d+)))?$/);
  if(!m)return null;
  const book=BOOKS.find(b=>norm(b.name)===norm(m[1]))||BOOKS.find(b=>norm(b.name).startsWith(norm(m[1])));
  if(!book)return null;
  const c1=+m[2], v1=m[3]?+m[3]:1;
  let c2=c1, v2=null;
  if(m[4]){ // depois do traço: capítulo[.versículo] ou só versículo
    if(m[5]){c2=+m[4];v2=+m[5];}
    else if(m[3]&&+m[4]>v1){v2=+m[4];} // "5.1–19": mesmo capítulo
    else if(m[3]){c2=+m[4];}       // "5.22–7": até o capítulo 7
    else{c2=+m[4];}                 // "1–2": capítulos
  }
  if(m[6])v2=+m[6];
  return {book,c1,v1,c2,v2,singleVerse:!!(m[3]&&!m[4]&&!m[6])};
}
async function renderRange(book,c1,v1,c2,v2){
  let html='';
  for(let c=c1;c<=c2;c++){
    const verses=await chapter(book.nr,c);
    const ini=c===c1?v1:1;
    const fim=c===c2&&v2?v2:verses.length;
    if(c2>c1)html+=`<h4>${esc(book.name)} ${c}</h4>`;
    for(const v of verses){
      if(v.verse<ini||v.verse>fim)continue;
      html+=`<span class="versiculo" data-ref="${esc(book.name)} ${c}.${v.verse}" data-texto="${esc(v.text.trim())}"><span class="n">${v.verse}</span>${esc(v.text.trim())} </span>`;
    }
  }
  return html;
}
async function portionHtml(ref){
  // referência que atravessa livros: "Gênesis 50.16 a Êxodo 2"
  const partes=ref.split(' a ');
  if(partes.length===2){
    const a=parseRef(partes[0]), b=parseRef(partes[1]);
    if(a&&b&&a.book.nr<b.book.nr){
      let html=`<div class="porcao"><h3>${esc(ref)}</h3>`;
      html+=await renderRange(a.book,a.c1,a.v1,a.book.chapters,null);
      for(let nr=a.book.nr+1;nr<b.book.nr;nr++){
        const livro=BOOKS.find(x=>x.nr===nr);
        html+=`<h4>${esc(livro.name)}</h4>`+await renderRange(livro,1,1,livro.chapters,null);
      }
      html+=await renderRange(b.book,1,1,b.c2,b.v2);
      return html+'</div>';
    }
  }
  const p=parseRef(ref);
  if(!p)return `<p>Referência não reconhecida: ${esc(ref)}</p>`;
  return `<div class="porcao"><h3>${esc(ref)}</h3>`+await renderRange(p.book,p.c1,p.v1,p.c2,p.v2)+'</div>';
}
function explanation(bookNames){
  const temas=[...new Set(bookNames)].map(n=>{const b=bookByName(n);return b?`<strong>${esc(n)}</strong> fala de ${esc(b.theme)}`:'';}).filter(Boolean).join('; ');
  return `<div class="explicacao"><h3>Explicação breve</h3><p>${temas}. Toda a Escritura aponta para Cristo: é nele que Deus cumpre suas promessas e nos dá vida nova pela graça. Guarde uma verdade desta leitura no coração e viva-a hoje com alguém: perdoe, agradeça, sirva ou compartilhe uma palavra de esperança.</p></div>`;
}

function explanationText(bookNames){
  const temas=[...new Set(bookNames)].map(n=>{const b=bookByName(n);return b?`${n} fala de ${b.theme}`:'';}).filter(Boolean).join('; ');
  return `${temas}. Toda a Escritura aponta para Cristo: é nele que Deus cumpre suas promessas e nos dá vida nova pela graça. Guarde uma verdade desta leitura no coração e viva-a hoje com alguém: perdoe, agradeça, sirva ou compartilhe uma palavra de esperança.`;
}
function prayerText(dateStr,bookNames){
  const b=bookByName(bookNames[0]);
  const linhas=[
    '1. Agradeça a Deus pela sua Palavra e pelo que ela revela de Cristo nesta leitura.',
    `2. Ore para viver hoje o que leu${b?`, lembrando de ${b.theme}`:''}.`,
    '3. Ore pela IPVP, pelas famílias da igreja e por quem ainda não conhece Jesus.'
  ];
  const [,mes,dia]=dateStr.split('-').map(Number);
  for(const a of BIRTHDAYS.filter(x=>x.day===dia&&x.month===mes)){
    linhas.push(`🎂 Ore por ${a.name}${a.pastor?', pastor da nossa igreja,':''} que faz aniversário hoje, agradeça a Deus pela vida ${a.pastor?'dele':'dessa pessoa'} e mande uma mensagem de parabéns.`);
  }
  for(const s of SPECIAL.filter(x=>x.date===dateStr))linhas.push(`📌 ${s.title} — ${s.text}`);
  return linhas.join('\n');
}
async function rangeText(book,c1,v1,c2,v2){
  let texto='';
  for(let c=c1;c<=c2;c++){
    const verses=await chapter(book.nr,c);
    const ini=c===c1?v1:1, fim=c===c2&&v2?v2:verses.length;
    if(c2>c1)texto+=`\n${book.name} ${c}\n`;
    for(const v of verses)if(v.verse>=ini&&v.verse<=fim)texto+=`${v.verse} ${v.text.trim()}\n`;
  }
  return texto.trim();
}
async function portionText(ref){
  const partes=ref.split(' a ');
  if(partes.length===2){
    const a=parseRef(partes[0]), b=parseRef(partes[1]);
    if(a&&b&&a.book.nr<b.book.nr){
      let texto=`${ref}\n`+await rangeText(a.book,a.c1,a.v1,a.book.chapters,null);
      for(let nr=a.book.nr+1;nr<b.book.nr;nr++){
        const livro=BOOKS.find(x=>x.nr===nr);
        texto+=`\n\n${livro.name}\n`+await rangeText(livro,1,1,livro.chapters,null);
      }
      texto+=`\n\n`+await rangeText(b.book,1,1,b.c2,b.v2);
      return texto;
    }
  }
  const p=parseRef(ref);
  return p?`${ref}\n`+await rangeText(p.book,p.c1,p.v1,p.c2,p.v2):ref;
}
async function mensagemLeituraDia(read,seq){
  const day=ANNUAL.find(d=>d.date===currentDate)||ANNUAL[0];
  const [ano,mes,dia]=currentDate.split('-').map(Number);
  const semana=new Date(ano,mes-1,dia).toLocaleDateString('pt-BR',{weekday:'long'});
  return `✅ Fiz a leitura bíblica de hoje na Caminhada Bíblica IPVP 2027! Já são ${read.length} dia(s) de leitura${seq>=2?` e ${seq} dias seguidos`:''}.\n\n📖 LEITURA DO DIA — ${semana}, ${dia} de ${MESES[mes-1]} de 2027\n${day.atReference} · ${day.ntReference}\n\n📝 RESUMO DA LEITURA\n${explanationText(day.bookNames)}\n\n🙏 MOTIVOS DE ORAÇÃO\n${prayerText(currentDate,day.bookNames)}\n\n📲 Baixe o aplicativo da IPVP e leia também. Venha caminhar conosco pela Bíblia em 2027!\nhttps://is.gd/ipvp2027app`;
}

function prayerHtml(dateStr,bookNames){
  const b=bookByName(bookNames[0]);
  let html=`<div class="motivos"><h3>3 motivos de oração</h3><ol>
  <li>Agradeça a Deus pela sua Palavra e pelo que ela revela de Cristo nesta leitura.</li>
  <li>Ore para viver hoje o que leu${b?`, lembrando de ${esc(b.theme)}`:''}.</li>
  <li>Ore pela IPVP, pelas famílias da igreja e por quem ainda não conhece Jesus.</li></ol></div>`;
  const [,mes,dia]=dateStr.split('-').map(Number);
  for(const a of BIRTHDAYS.filter(x=>x.day===dia&&x.month===mes)){
    html+=`<div class="especial"><p>🎂 Ore por <strong>${esc(a.name)}</strong>${a.pastor?', pastor da nossa igreja,':''} que faz aniversário hoje, agradeça a Deus pela vida ${a.pastor?'dele':'dessa pessoa'} e <strong>mande uma mensagem de parabéns</strong>.</p></div>`;
  }
  for(const s of SPECIAL.filter(x=>x.date===dateStr)){
    html+=`<div class="especial"><p>📌 <strong>${esc(s.title)}</strong> — ${esc(s.text)}</p></div>`;
  }
  return html;
}
function videoId(url){const m=url.match(/[?&]v=([\w-]{6,})/);return m?m[1]:null;}
function videoCard(v){
  const id=videoId(v.url);
  const thumb=id?`<span class="video-thumb"><img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt=""><span class="play"><i>▶</i></span></span>`:'';
  return `<a class="video-card" target="_blank" rel="noopener" href="${esc(v.url)}">${thumb}<span class="video-texto"><strong>Conheça o livro: ${esc(v.title)}</strong><small>Projeto Bíblico · assistir no YouTube</small></span></a>`;
}
function videosHtml(bookNames){
  const cards=[];
  for(const n of [...new Set(bookNames)]){
    const b=bookByName(n);
    if(b&&b.videos)for(const v of b.videos)cards.push(videoCard(v));
  }
  return cards.length?`<div class="explicacao"><h3>Conheça o livro</h3>${cards.join('')}</div>`:'';
}
function exposicaoCard(livro,v){
  const id=videoId(v.url);
  // com vídeo: miniatura oficial do YouTube; só playlist: cartão com ▶
  const thumb=id?`<span class="video-thumb"><img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt=""><span class="play"><i>▶</i></span></span>`
    :`<span class="video-thumb video-thumb-vazia" aria-hidden="true"><span class="play"><i>▶</i></span></span>`;
  return `<a class="video-card exposicao-card" target="_blank" rel="noopener" href="${esc(v.url)}">${thumb}<span class="video-texto"><strong>${esc(v.pregador)} — ${esc(v.titulo)}</strong><small>${esc(livro)} · assistir no YouTube</small></span></a>`;
}
// Irmã de videosHtml: exposição do(s) livro(s) da leitura, todo dia (sem o
// filtro de "livros novos" do Projeto Bíblico). Livro sem entrada: nada.
function exposicoesHtml(bookNames){
  if(typeof SERIES_EXPOSITIVAS==='undefined')return '';
  const cards=[];
  for(const n of [...new Set(bookNames)]){
    const lista=SERIES_EXPOSITIVAS[n];
    if(lista)for(const v of lista)cards.push(exposicaoCard(n,v));
  }
  return cards.length?`<div class="explicacao exposicoes"><h3>Exposição do livro</h3>${cards.join('')}</div>`:'';
}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch(e){return d;}},set(k,v){localStorage.setItem(k,JSON.stringify(v));}};

// ---------- Botão voltar do celular dentro do site ----------
// Cada coisa aberta (menu, leitura, bloco, foto) entra na pilha e ganha uma
// entrada no histórico: apertar "voltar" fecha o que está aberto, sem sair do site.
const _pilhaVoltar=[];
function _fecharPorVoltar(tipo){
  if(tipo==='menu'){const m=$('#menu-lateral');if(m)m.classList.remove('aberto');const f=$('#menu-fundo');if(f)f.hidden=true;}
  else if(tipo==='leitura'){
    $('#leitura-aberta').hidden=true;$('#leitura-fechada').hidden=false;atualizarResumoLeitura();}
  else if(tipo==='foto'){const c=$('.foto-ampliada');if(c)c.hidden=true;document.body.style.overflow='';}
  else if(tipo&&tipo.startsWith('bloco:')){
    const s=document.getElementById(tipo.slice(6));
    if(s&&s.classList.contains('aberto')){s.classList.remove('aberto');
      const corpo=s.querySelector('.bloco-corpo');if(corpo)corpo.hidden=true;
      const cab=s.querySelector('.bloco-cabeca');if(cab)cab.setAttribute('aria-expanded','false');}
  }
}
function registrarVoltar(tipo){
  const topo=_pilhaVoltar[_pilhaVoltar.length-1];
  if(topo===tipo)return;
  // trocar de bloco, ou sair do menu para um bloco/leitura, substitui a entrada
  if(topo&&(topo==='menu'||(topo.startsWith('bloco:')&&tipo.startsWith('bloco:')))){
    _pilhaVoltar[_pilhaVoltar.length-1]=tipo;
    try{history.replaceState({caminhada:tipo},'');}catch(e){}
    return;
  }
  _pilhaVoltar.push(tipo);
  try{history.pushState({caminhada:tipo},'');}catch(e){}
}
function voltarUm(tipo){
  if(_pilhaVoltar[_pilhaVoltar.length-1]===tipo){history.back();return;}
  const i=_pilhaVoltar.lastIndexOf(tipo); if(i>=0)_pilhaVoltar.splice(i,1);
  _fecharPorVoltar(tipo);
}
try{history.replaceState({caminhada:'inicio'},'');}catch(e){}
window.addEventListener('popstate',()=>{
  const tipo=_pilhaVoltar.pop();
  if(tipo)_fecharPorVoltar(tipo);
});


// ---------- Plano anual ----------
let currentDate=null;
function todayStr(){
  const t=new Date(); const y=t.getFullYear()===2027?t:new Date(2027,0,1);
  return y.toISOString().slice(0,10);
}
async function showDay(dateStr){
  if(typeof pararLeituraAudio==='function')pararLeituraAudio();
  currentDate=dateStr; $('#data').value=dateStr;
  const day=ANNUAL.find(d=>d.date===dateStr)||ANNUAL[0];
  const [ano,mes,dia]=dateStr.split('-').map(Number);
  const semana=new Date(ano,mes-1,dia).toLocaleDateString('pt-BR',{weekday:'long'});
  const _dc=$('#data-curta'); if(_dc)_dc.textContent=`${dia} de ${MESES[mes-1].slice(0,3)}.`;
  $('#titulo-dia').textContent=`${semana}, ${dia} de ${MESES[mes-1]} de 2027 — dia ${day.day} de 365`;
  $('#conteudo-dia').innerHTML='<p>Carregando a leitura…</p>';
  try{
    const at=await portionHtml(day.atReference), nt=await portionHtml(day.ntReference);
    const prevDay=ANNUAL[day.day-2], novos=day.bookNames.filter(n=>!prevDay||!prevDay.bookNames.includes(n));
    $('#conteudo-dia').innerHTML=at+nt+'<details class="reflexao"><summary>Reflexão e oração</summary>'+explanation(day.bookNames)+prayerHtml(dateStr,day.bookNames)+videosHtml(novos)+exposicoesHtml(day.bookNames)+'</details>';
  }catch(e){$('#conteudo-dia').innerHTML=`<p>${esc(e.message)}</p>`;}
  updateAnnualProgress(); bindVerses(); atualizarResumoLeitura(); if(window._leituraAbertaTipo==='anual')window._contextoAtual='anual'; if(typeof renderVisaoAnual==='function')renderVisaoAnual(); if(typeof renderFaixaDiasAnual==='function')renderFaixaDiasAnual(); if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();
  if(typeof renderReflexao==='function')renderReflexao();
  if(typeof renderMemorizar==='function')renderMemorizar();
}
function atualizarResumoLeitura(){
  if(typeof planoEscolhido==='function'&&planoEscolhido()!=='anual')return;
  const d=ANNUAL.find(x=>x.date===currentDate); if(!d)return;
  const [ano,mes,dia]=currentDate.split('-').map(Number);
  const semana=new Date(ano,mes-1,dia).toLocaleDateString('pt-BR',{weekday:'long'});
  const lido=store.get('lidos:anual',[]).includes(currentDate);
  $('#leitura-resumo').textContent=`${semana}, ${dia} de ${MESES[mes-1]} · ${d.atReference} · ${d.ntReference}${lido?' · ✓ lido':''}`;
  const lidos=store.get('lidos:anual',[]).length;
  $('#leitura-progresso-resumo').textContent=`${lidos} de 365 dias lidos (${Math.round(lidos/365*100)}%)`;
  if(typeof atualizarSequencia==='function')atualizarSequencia();
}
function abrirLeitura(){if(typeof _navAtivo==='function')_navAtivo('plano',true);const a=$('#leitura-aberta');a.hidden=false;$('#leitura-fechada').hidden=true;const v=$('#visao-anual'),l=$('#anual-leitura');if(v)v.hidden=false;if(l)l.hidden=true;window._leituraAbertaTipo=null;if(typeof renderVisaoAnual==='function')renderVisaoAnual();if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();registrarVoltar('leitura');}
function comecarLeituraAnual(){if(typeof _navAtivo==='function')_navAtivo('plano',true);const v=$('#visao-anual'),l=$('#anual-leitura');if(v)v.hidden=true;if(l)l.hidden=false;window._leituraAbertaTipo='anual';window._contextoAtual='anual';if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();const c=$('#conteudo-dia');if(c)c.scrollIntoView({behavior:'smooth',block:'start'});}
function recolherLeitura(){$('#leitura-aberta').hidden=true;$('#leitura-fechada').hidden=false;window._leituraAbertaTipo=null;atualizarResumoLeitura();if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();}
function updateAnnualProgress(){
  const read=store.get('lidos:anual',[]);
  $('#progresso-anual').textContent=`Progresso: ${read.length} de 365 dias lidos (${Math.round(read.length/365*100)}%)`;
  const btn=$('#li-hoje'), done=read.includes(currentDate);
  btn.textContent=done?'✓ Lido — tocar para desmarcar':'✓ Li hoje'; if(typeof renderFaixaDiasAnual==='function')renderFaixaDiasAnual();
}
$('#li-hoje').onclick=()=>{
  let read=store.get('lidos:anual',[]);
  const marcando=!read.includes(currentDate);
  read=marcando?[...read,currentDate]:read.filter(d=>d!==currentDate);
  store.set('lidos:anual',read); updateAnnualProgress();
  if(marcando){voltarUm('leitura');celebrarLeitura(read);$('#hoje').scrollIntoView({behavior:'smooth'});}
  else{$('#celebracao').hidden=true;atualizarResumoLeitura();}
};
function shiftDay(n){
  const d=new Date(currentDate+'T12:00:00'); d.setDate(d.getDate()+n);
  const s=d.toISOString().slice(0,10);
  if(s>='2027-01-01'&&s<='2027-12-31')showDay(s);
}
$('#dia-anterior').onclick=()=>shiftDay(-1);
$('#dia-seguinte').onclick=()=>shiftDay(1);
const _dataBtn=$('#data-btn'); if(_dataBtn)_dataBtn.onclick=()=>{const i=$('#data');try{i.showPicker();}catch(e){i.focus();i.click();}};
$('#data').onchange=e=>{if(e.target.value)showDay(e.target.value);};

// ---------- Ouvir a leitura (voz do aparelho) — player elegante flutuante ----------
// iOS Safari: a fala precisa nascer direto do toque (sem await antes), uma
// frase curta de cada vez (fila longa trava), voz escolhida sem bloquear o
// gesto e resume() periódico. Pausar = cancelar e retomar da frase atual
// (o pause() do iPhone é instável).
// Acompanhamento visual (pedido de Fredson 2026-12-24): o versículo que está
// sendo lido fica destacado e a página rola suavemente para acompanhá-lo
// (se a pessoa rolar na mão, a rolagem automática espera alguns segundos).
// Em uso, o player flutua fixo embaixo da tela; ao parar, volta ao lugar.
// Voz opcional: seletor com as vozes em português do aparelho, preferindo
// uma voz masculina natural quando houver; escolha e velocidade salvas.
const _ICONE_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const _ICONE_PAUSA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
const _playersAudio=[];
const _VELOCIDADES=[0.75,1,1.25,1.5,2];
let _velocidadeLeitura=_VELOCIDADES.includes(store.get('velocidade-leitura',1))?
  store.get('velocidade-leitura',1):1;
let _vozesPt=[],_vozEscolhida=null,_vozesProntas=false;
// nomes conhecidos: ajuda a preferir voz masculina e a rotular o seletor
const _NOMES_MASC=/\b(felipe|daniel|ricardo|carlos|paulo|ant[oô]nio|jorge|miguel|rafael|bruno|lucas|fernando|andr[eé]|jo[aã]o|pedro|thiago|eduardo|marcelo|rodrigo|francisco|manuel|joaquim|duarte|cristiano|vasco|tiago|nuno|gustavo|leandro|f[aá]bio|henrique|vin[ií]cius|diego|renato|s[eé]rgio|m[aá]rcio|cl[aá]udio|roberto|alexandre|leonardo|gabriel|matheus|samuel|davi|isaac|elias|jonas|osmar|valter|wagner|yuri)\b/i;
const _NOMES_FEM=/\b(luciana|joana|francisca|maria|camila|vit[oó]ria|fernanda|ana|juliana|beatriz|let[ií]cia|thalita|raquel|in[eê]s|catarina|filipa|marta|sofia|alice|laura|helena|clara|manuela|isabela|gabriela|amanda|bruna|carla|d[eé]bora|elisa|fabiana|gisele|iris|janaina|karina|larissa|marina|natalia|patr[ií]cia|renata|sandra|tatiane|vanessa|yasmin|zira|elzira)\b/i;
function _generoVoz(v){
  if(_NOMES_MASC.test(v.name))return'masculina';
  if(_NOMES_FEM.test(v.name))return'feminina';
  return'';
}
function _pontosVoz(v){
  let p=0;
  if(/^pt[-_]BR/i.test(v.lang))p+=40; else if(/^pt/i.test(v.lang))p+=15;
  const g=_generoVoz(v);
  if(g==='masculina')p+=30; else if(g==='feminina')p+=5;
  if(/natural|neural|premium|enhanced|aprimorad|siri|google|microsoft/i.test(v.name))p+=55;
  if(/compact|eloquence|espeak|festival|robot/i.test(v.name))p-=45;
  if(v.localService)p+=8;
  if(v.default)p+=2;
  return p;
}
function _atualizarVozes(){
  if(!('speechSynthesis' in window))return;
  const vs=speechSynthesis.getVoices();
  if(vs.length)_vozesProntas=true;
  _vozesPt=vs.filter(v=>/^pt/i.test(v.lang))
    .sort((a,b)=>_pontosVoz(b)-_pontosVoz(a));
  const salva=store.get('voz-leitura','');
  const vozSalva=_vozesPt.find(v=>v.voiceURI===salva);
  // se a voz guardada for das robóticas e houver uma bem mais natural, troca sozinho
  _vozEscolhida=(vozSalva&&(!_vozesPt[0]||_pontosVoz(_vozesPt[0])-_pontosVoz(vozSalva)<25))?
    vozSalva:(_vozesPt[0]||null);
  _playersAudio.forEach(p=>p.preencherVozes&&p.preencherVozes());
}
if('speechSynthesis' in window){
  _atualizarVozes();
  speechSynthesis.addEventListener('voiceschanged',_atualizarVozes);
}
// Rolagem automática x rolagem manual: se a pessoa rolar na mão enquanto
// ouve, o acompanhamento espera 6 segundos antes de voltar a rolar sozinho.
let _rolagemSuspensaAte=0,_rolagemAutomaticaAte=0;
function _suspenderRolagem(){_rolagemSuspensaAte=Date.now()+6000;}
window.addEventListener('wheel',()=>{if(_playersAudio.some(p=>p.tocando()))_suspenderRolagem();},{passive:true});
window.addEventListener('touchmove',()=>{if(_playersAudio.some(p=>p.tocando()))_suspenderRolagem();},{passive:true});
window.addEventListener('scroll',()=>{
  const agora=Date.now();
  if(agora<_rolagemAutomaticaAte){_rolagemAutomaticaAte=agora+500;return;}
  if(_playersAudio.some(p=>p.tocando()))_suspenderRolagem();
},{passive:true});
function _quebrarFrases(texto){
  const frases=[];
  for(const parte of String(texto).replace(/\s*[—–]\s*/g,', ').split(/(?<=[.!?;:])\s+/)){
    let resto=parte.trim();
    while(resto.length>180){
      let corte=resto.lastIndexOf(',',180);
      if(corte<80)corte=resto.lastIndexOf(' ',180);
      if(corte<40)corte=180;
      frases.push(resto.slice(0,corte+1).trim());
      resto=resto.slice(corte+1).trim();
    }
    if(resto)frases.push(resto);
  }
  return frases.filter(Boolean);
}
function _fmtTempo(seg){
  seg=Math.max(0,Math.round(seg));
  return Math.floor(seg/60)+':'+String(seg%60).padStart(2,'0');
}
function criarPlayerAudio(prefixo,seletorConteudo){
  const el=id=>document.getElementById(prefixo+id);
  const btnPlay=el('play'),btnAnt=el('anterior'),btnSeg=el('seguinte'),
        btnParar=el('parar'),btnVel=el('velocidade'),trilha=el('trilha'),
        feito=el('feito'),bolinha=el('bolinha'),tAtual=el('tempo'),
        tTotal=el('total'),msg=el('msg'),selVoz=el('voz'),notaVoz=el('voz-nota');
  if(!btnPlay)return{parar(){},tocando:()=>false,preencherVozes(){}};
  const caixa=btnPlay.closest('.player');
  const P={frases:[],antes:[],totalChars:0,idx:0,lendo:false,pausado:false,
           geracao:0,inicioFrase:0,timer:null,timerPausa:null,errosSeguidos:0,
           aguardandoPausa:false,destacado:null,espaco:null};
  const dizer=t=>{if(msg){msg.hidden=!t;msg.textContent=t||'';}};
  const segPorChar=()=>1/(13.5*_velocidadeLeitura); // ritmo confortável em pt-BR
  const rotuloVel=()=>String(_velocidadeLeitura).replace('.',',')+'×';
  function charsOuvidos(){
    if(!P.frases.length)return 0;
    let c=P.antes[Math.min(P.idx,P.frases.length-1)]||0;
    if(P.lendo&&!P.pausado&&P.frases[P.idx]&&!P.aguardandoPausa){
      const decorrido=(Date.now()-P.inicioFrase)/1000;
      c+=Math.min(P.frases[P.idx].texto.length,decorrido/segPorChar());
    }
    return Math.min(c,P.totalChars);
  }
  function desenhar(){
    const frac=P.totalChars?charsOuvidos()/P.totalChars:0;
    if(feito)feito.style.width=(frac*100)+'%';
    if(bolinha)bolinha.style.left=(frac*100)+'%';
    if(tAtual)tAtual.textContent=_fmtTempo(charsOuvidos()*segPorChar());
    if(tTotal)tTotal.textContent=_fmtTempo(P.totalChars*segPorChar());
    btnPlay.innerHTML=(P.lendo&&!P.pausado)?_ICONE_PAUSA:_ICONE_PLAY;
    btnPlay.setAttribute('aria-label',P.lendo&&!P.pausado?'Pausar a leitura':
      (P.pausado?'Continuar a leitura':'Ouvir a leitura'));
    if(trilha)trilha.setAttribute('aria-valuenow',Math.round(frac*100));
    if(btnVel)btnVel.textContent=rotuloVel();
  }
  // ---- destaque visual + rolagem que acompanha a leitura ----
  function limparDestaque(){
    if(P.destacado){P.destacado.classList.remove('lendo-agora');
      P.destacado.removeAttribute('aria-current');P.destacado=null;}
  }
  function destacar(idx,rolar){
    const frase=P.frases[idx], alvo=frase&&frase.el;
    if(alvo!==P.destacado){
      limparDestaque();
      if(alvo){alvo.classList.add('lendo-agora');
        alvo.setAttribute('aria-current','true');P.destacado=alvo;}
    }
    if(!alvo||!rolar||Date.now()<_rolagemSuspensaAte)return;
    const r=alvo.getBoundingClientRect();
    const alturaPlayer=caixa&&caixa.classList.contains('flutuante')?caixa.offsetHeight:0;
    const visivel=r.top>=64&&r.bottom<=window.innerHeight-alturaPlayer-28;
    if(visivel)return;
    _rolagemAutomaticaAte=Date.now()+1200;
    const calmo=window.matchMedia&&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    alvo.scrollIntoView({behavior:calmo?'auto':'smooth',block:'center'});
  }
  // ---- player flutuante enquanto está em uso ----
  function flutuar(){
    if(!caixa||caixa.classList.contains('flutuante'))return;
    const espaco=document.createElement('div');
    espaco.className='player-espaco';
    espaco.style.height=caixa.offsetHeight+'px';
    caixa.parentNode.insertBefore(espaco,caixa);
    P.espaco=espaco;
    document.body.appendChild(caixa); // fora da seção: fechar a leitura não esconde nem para o áudio
    caixa.classList.add('flutuante');
    document.body.classList.add('player-flutuando');
    const medir=()=>document.documentElement.style
      .setProperty('--altura-player',caixa.offsetHeight+'px');
    medir(); if(window.requestAnimationFrame)window.requestAnimationFrame(medir);
  }
  function desflutuar(){
    if(!caixa||!caixa.classList.contains('flutuante'))return;
    caixa.classList.remove('flutuante');
    if(P.espaco){P.espaco.parentNode.insertBefore(caixa,P.espaco);P.espaco.remove();P.espaco=null;}
    if(!_playersAudio.some(p=>p!==api&&p.emUso()))
      document.body.classList.remove('player-flutuando');
  }
  function coletar(){
    const frases=[];
    $$(seletorConteudo+' .porcao').forEach(p=>{
      p.querySelectorAll('h3,h4,.versiculo').forEach(elm=>{
        const titulo=elm.tagName==='H3'||elm.tagName==='H4';
        const texto=titulo?elm.textContent.trim()+'.':
          (elm.dataset.texto||elm.textContent).trim();
        const partes=_quebrarFrases(texto);
        partes.forEach((parte,i)=>{
          // pausa natural: maior ao trocar de versículo/título, menor entre frases
          const ultima=i===partes.length-1;
          frases.push({texto:parte,el:elm,
            pausa:ultima?(titulo?700:480):220});
        });
      });
    });
    P.frases=frases;P.antes=[];P.totalChars=0;
    for(const f of frases){P.antes.push(P.totalChars);P.totalChars+=f.texto.length+1;}
    return frases.length;
  }
  function limparTimers(){
    if(P.timer){clearInterval(P.timer);P.timer=null;}
    if(P.timerPausa){clearTimeout(P.timerPausa);P.timerPausa=null;}
    P.aguardandoPausa=false;
  }
  function falarFrase(){
    const geracao=++P.geracao;
    const frase=P.frases[P.idx];
    if(!frase){terminar();return;}
    destacar(P.idx,true);
    let texto=frase.texto
      .replace(/\bSr\./g,'Senhor').replace(/\bSra\./g,'Senhora')
      .replace(/\bDr\./g,'Doutor').replace(/\s*[—–]\s*/g,', ');
    const tituloCap=texto.match(/^(.+?)\s+(\d+)\.$/);
    if(tituloCap)texto=tituloCap[1]+', capítulo '+tituloCap[2]+'.';
    if(!/[.!?…:;]$/.test(texto))texto+='.'; // entonação de fim de frase
    const fala=new SpeechSynthesisUtterance(texto);
    fala.lang='pt-BR';fala.rate=.9*_velocidadeLeitura;fala.volume=1;fala.pitch=.98;
    if(_vozEscolhida)fala.voice=_vozEscolhida;
    P.inicioFrase=Date.now();P.aguardandoPausa=false;
    fala.onend=()=>{
      if(geracao!==P.geracao||!P.lendo||P.pausado)return;
      P.errosSeguidos=0;
      const proxima=P.idx+1;
      if(proxima>=P.frases.length){P.idx=proxima;terminar();return;}
      // respiro entre versículos, como uma pessoa lendo
      P.aguardandoPausa=true;desenhar();
      P.timerPausa=setTimeout(()=>{
        if(geracao!==P.geracao||!P.lendo||P.pausado)return;
        P.idx=proxima;falarFrase();
      },frase.pausa);
    };
    fala.onerror=e=>{
      if(geracao!==P.geracao||!P.lendo||P.pausado)return;
      if(e&&(e.error==='canceled'||e.error==='interrupted'))return;
      // erro de verdade: tenta a próxima frase, sem entrar em loop
      if(++P.errosSeguidos>3){parar();
        dizer('A leitura em voz alta não funcionou neste aparelho agora. Toque no ▶ para tentar de novo.');return;}
      P.idx++;falarFrase();
    };
    speechSynthesis.speak(fala);
    desenhar();
  }
  function vigiar(){
    if(P.timer)clearInterval(P.timer);
    P.timer=setInterval(()=>{
      if(!P.lendo||P.pausado)return;
      // Chrome/Android às vezes pausa sozinho; iOS às vezes perde o onend
      if(speechSynthesis.paused)speechSynthesis.resume();
      if(!P.aguardandoPausa){
        const esperado=(P.frases[P.idx]?P.frases[P.idx].texto.length:0)*segPorChar()+6;
        const decorrido=(Date.now()-P.inicioFrase)/1000;
        if(decorrido>esperado&&!speechSynthesis.speaking&&!speechSynthesis.pending){
          P.idx++;falarFrase();return;
        }
      }
      desenhar();
    },500);
  }
  function comecar(deIdx){
    // chamado direto do toque: nada de await antes de falar (exigência do iOS)
    if(!('speechSynthesis' in window)){
      dizer('Este aparelho não tem leitura em voz alta. Sem problema: a leitura continua aqui na tela, com a letra do tamanho que você escolher.');
      return;
    }
    if(!coletar()){
      dizer('Aguarde o texto carregar e toque de novo no ▶.');
      return;
    }
    _playersAudio.forEach(o=>{if(o!==api)o.parar();});
    speechSynthesis.cancel();
    P.idx=Math.min(Math.max(deIdx||0,0),P.frases.length-1);
    P.lendo=true;P.pausado=false;P.errosSeguidos=0;
    _rolagemSuspensaAte=0;
    dizer(_vozesProntas&&!_vozesPt.length?
      'Seu celular não tem uma voz em português instalada, então a leitura pode sair com sotaque. Se ficar difícil de entender, toque em ■ para parar.':'');
    flutuar();
    if(window._audioLeituraMudou)window._audioLeituraMudou(api);
    falarFrase();vigiar();
  }
  function pausar(){
    P.pausado=true;P.geracao++;
    speechSynthesis.cancel();limparTimers();desenhar();
    if(window._audioLeituraMudou)window._audioLeituraMudou(api);
  }
  function continuar(){
    P.pausado=false;_rolagemSuspensaAte=0;
    speechSynthesis.cancel();
    flutuar();
    if(window._audioLeituraMudou)window._audioLeituraMudou(api);
    falarFrase();vigiar();
  }
  function terminar(){
    P.lendo=false;P.pausado=false;limparTimers();
    desenhar();
    setTimeout(()=>{if(!P.lendo){P.idx=0;limparDestaque();desflutuar();desenhar();}},1200);
  }
  function parar(){
    P.geracao++;P.lendo=false;P.pausado=false;P.idx=0;
    limparTimers();limparDestaque();desflutuar();
    if('speechSynthesis' in window)speechSynthesis.cancel();
    desenhar();
  }
  function irPara(novo){
    novo=Math.min(Math.max(novo,0),P.frases.length-1);
    if(P.lendo&&!P.pausado){P.idx=novo;speechSynthesis.cancel();falarFrase();}
    else if(P.pausado){P.idx=novo;destacar(novo,true);desenhar();}
    else comecar(novo);
  }
  function pular(deltaFrases){
    if(!P.frases.length){comecar(0);return;}
    irPara(P.idx+deltaFrases);
  }
  // ---- seletor de voz (opcional, salvo no aparelho) ----
  function preencherVozes(){
    if(!selVoz)return;
    const atual=_vozEscolhida?_vozEscolhida.voiceURI:'';
    selVoz.innerHTML='';
    if(!_vozesPt.length){
      const o=document.createElement('option');
      o.value='';o.textContent='Voz do aparelho';
      selVoz.appendChild(o);selVoz.disabled=true;
      if(notaVoz){notaVoz.hidden=false;
        notaVoz.textContent='Este aparelho não tem voz em português instalada; a leitura usa a voz que houver e pode sair com sotaque.';}
      return;
    }
    for(const v of _vozesPt){
      const o=document.createElement('option');
      o.value=v.voiceURI;
      const g=_generoVoz(v);
      o.textContent=v.name.replace(/\s*\(.*?\)\s*/g,' ').trim()+
        (/natural|neural|premium|enhanced|aprimorad|siri|google|microsoft/i.test(v.name)?' · mais natural':'')+
        (g?' ('+g+')':'')+' · '+v.lang;
      selVoz.appendChild(o);
    }
    selVoz.value=atual;
    selVoz.disabled=_vozesPt.length<2;
    if(notaVoz){
      notaVoz.hidden=_vozesPt.length!==1;
      if(_vozesPt.length===1)
        notaVoz.textContent='Este aparelho tem só esta voz em português.';
    }
  }
  if(selVoz)selVoz.onchange=()=>{
    const v=_vozesPt.find(x=>x.voiceURI===selVoz.value);
    if(!v)return;
    _vozEscolhida=v;
    try{store.set('voz-leitura',v.voiceURI);}catch(e){}
    _playersAudio.forEach(p=>p.preencherVozes&&p.preencherVozes());
    // troca na hora, retomando a frase atual com a voz nova
    if(P.lendo&&!P.pausado){speechSynthesis.cancel();falarFrase();}
  };
  btnPlay.onclick=()=>{
    if(P.lendo&&!P.pausado)pausar();
    else if(P.pausado)continuar();
    else comecar(0);
  };
  if(btnAnt)btnAnt.onclick=()=>pular(-5);
  if(btnSeg)btnSeg.onclick=()=>pular(5);
  if(btnParar)btnParar.onclick=()=>{parar();dizer('');};
  if(btnVel)btnVel.onclick=()=>{
    const i=_VELOCIDADES.indexOf(_velocidadeLeitura);
    _velocidadeLeitura=_VELOCIDADES[(i+1)%_VELOCIDADES.length];
    try{store.set('velocidade-leitura',_velocidadeLeitura);}catch(e){}
    _playersAudio.forEach(p=>p.desenhar&&p.desenhar());
    if(P.lendo&&!P.pausado){speechSynthesis.cancel();falarFrase();}
  };
  if(trilha)trilha.onclick=e=>{
    const r=trilha.getBoundingClientRect();
    const frac=Math.min(Math.max((e.clientX-r.left)/r.width,0),1);
    if(!P.frases.length)coletar();
    if(!P.frases.length)return;
    const alvo=frac*P.totalChars;
    let i=P.antes.findIndex((c,j)=>alvo<c+P.frases[j].texto.length);
    if(i<0)i=P.frases.length-1;
    irPara(i);
  };
  preencherVozes();
  desenhar();
  const api={parar,preencherVozes,desenhar,pausar,continuar,
    tocando:()=>P.lendo&&!P.pausado,emUso:()=>P.lendo,pausado:()=>P.lendo&&P.pausado,
    alternar:()=>{if(P.lendo&&!P.pausado)pausar();else if(P.pausado)continuar();else comecar(0);},
    retomarSeCaiu:()=>{if(P.lendo&&!P.pausado&&'speechSynthesis' in window&&
      !speechSynthesis.speaking&&!speechSynthesis.pending&&!P.aguardandoPausa){
      speechSynthesis.cancel();falarFrase();}}};
  _playersAudio.push(api);
  return api;
}
const _playerDia=criarPlayerAudio('player-dia-','#conteudo-dia');
const _playerLivre=criarPlayerAudio('player-livre-','#conteudo-livre');
function pararLeituraAudio(){_playerDia.parar();}
function pararAudioLivre(){_playerLivre.parar();}



// ---------- Plano escolhido (card inicial) ----------
function planoEscolhido(){
  const escolhido=store.get('plano-escolhido',null);
  if(escolhido==='anual'||ALTPLANS.some(p=>p.id===escolhido))return escolhido;
  // quem já lia o plano anual antes desta mudança continua nele
  return store.get('lidos:anual',[]).length?'anual':null;
}
function planoConcluido(id){
  if(id==='anual')return store.get('lidos:anual',[]).length>=365;
  const plan=ALTPLANS.find(p=>p.id===id);
  return !!plan&&store.get('lidos:'+id,[]).length>=plan.days;
}
function abrirPlanos(){
  if(typeof _navAtivo==='function')_navAtivo('plano',true);
  renderPlans();
  if(typeof abrirBloco==='function')abrirBloco('planos',true);
  const el=document.getElementById('planos');
  if(el)el.scrollIntoView({behavior:'smooth'});
}
function atualizarCardInicial(){
  const eyebrow=$('#card-plano-eyebrow'), titulo=$('#card-plano-titulo'),
        resumo=$('#leitura-resumo'), progresso=$('#leitura-progresso-resumo'),
        acao=$('#card-plano-acao'), seq=$('#leitura-sequencia');
  if(!eyebrow||!titulo||!resumo||!acao)return;
  const escolhido=planoEscolhido();
  if(!escolhido){
    eyebrow.textContent='SEU PLANO DE LEITURA';
    titulo.textContent='SEU PLANO COMEÇA AQUI';
    resumo.textContent='Escolha como quer ler a Bíblia: em 1 ano ou outro plano';
    if(progresso)progresso.textContent='';
    if(seq)seq.textContent='';
    acao.textContent='Toque para escolher seu plano';
    return;
  }
  if(planoConcluido(escolhido)){
    eyebrow.textContent='PLANO CONCLUÍDO';
    titulo.textContent='PARABÉNS! ESCOLHA UM NOVO PLANO';
    resumo.textContent='Você terminou seu plano. Toque para escolher outro e recomeçar.';
    if(progresso)progresso.textContent='';
    if(seq)seq.textContent='';
    acao.textContent='Escolher novo plano';
    return;
  }
  if(escolhido==='anual'){
    eyebrow.textContent='LEITURA BÍBLICA EM 1 ANO';
    titulo.textContent='Leitura bíblica em 1 ano';
    acao.textContent='Toque para começar';
    atualizarResumoLeitura();
    return;
  }
  const plan=ALTPLANS.find(p=>p.id===escolhido);
  const dia=store.get('dia:'+plan.id,1), lidos=store.get('lidos:'+plan.id,[]).length;
  eyebrow.textContent='SEU PLANO ESCOLHIDO';
  titulo.textContent=plan.title.toUpperCase();
  resumo.textContent=`Dia ${dia} de ${plan.days}`;
  if(progresso)progresso.textContent=`${lidos} de ${plan.days} dias lidos (${Math.round(lidos/plan.days*100)}%)`;
  if(seq)seq.textContent='';
  acao.textContent='Toque para continuar sua leitura';
}
function escolherPlano(id){
  store.set('plano-escolhido',id);
  atualizarCardInicial(); renderPlans();
  if(id==='anual'){abrirLeitura();$('#hoje').scrollIntoView({behavior:'smooth'});}
  else{
    if(typeof abrirBloco==='function')abrirBloco('planos',true);
    showPlanDay(id,store.get('dia:'+id,1),false);
  }
}
function pararPlanoAtual(){
  // para o plano do card inicial; o progresso fica guardado no aparelho
  store.set('plano-escolhido',null);
  atualizarCardInicial();
  abrirPlanos();
}
function abrirCardInicial(){
  const escolhido=planoEscolhido();
  if(!escolhido||planoConcluido(escolhido)){abrirPlanos();return;}
  if(escolhido==='anual'){abrirLeitura();return;}
  if(typeof abrirBloco==='function')abrirBloco('planos',true);
  showPlanDay(escolhido,store.get('dia:'+escolhido,1),false);
}

// ---------- Outros planos ----------
const planCache={};
async function planPortions(plan){
  if(planCache[plan.id])return planCache[plan.id];
  // sequência de versículos dos livros do plano, dividida em dias de tamanho parecido
  const seq=[];
  const dadosLivros=await Promise.all(plan.books.map(name=>bookData(bookByName(name).nr)));
  plan.books.forEach((name,i)=>{
    const b=bookByName(name), data=dadosLivros[i];
    for(const ch of data.chapters)for(const v of ch.verses)seq.push({book:b,chapter:ch.chapter,verse:v.verse});
  });
  const portions=[], per=seq.length/plan.days;
  for(let d=0;d<plan.days;d++){
    const slice=seq.slice(Math.round(d*per),Math.round((d+1)*per));
    // agrupa em referências contínuas
    const refs=[]; let start=slice[0], prev=slice[0];
    const refOf=(a,z)=>{
      if(a.book!==z.book)return `${a.book.name} ${a.chapter}.${a.verse} – ${z.book.name} ${z.chapter}.${z.verse}`;
      if(a.chapter===z.chapter)return a.verse===z.verse?`${a.book.name} ${a.chapter}.${a.verse}`:`${a.book.name} ${a.chapter}.${a.verse}–${z.verse}`;
      return `${a.book.name} ${a.chapter}.${a.verse}–${z.chapter}.${z.verse}`;
    };
    for(const item of slice.slice(1)){
      const cont=item.book===prev.book&&((item.chapter===prev.chapter&&item.verse===prev.verse+1)||(item.chapter===prev.chapter+1&&item.verse===1));
      if(!cont){refs.push(refOf(start,prev));start=item;}
      prev=item;
    }
    if(slice.length)refs.push(refOf(start,prev));
    portions.push({refs,books:[...new Set(slice.map(x=>x.book.name))]});
  }
  planCache[plan.id]=portions; return portions;
}
function renderPlans(){
  const lidosAnual=store.get('lidos:anual',[]).length; const escolhido=planoEscolhido();
  const diaAtual=(ANNUAL.find(d=>d.date===currentDate)||ANNUAL[0]).day;
  const anual=`<button class="plano-cartao plano-anual" id="abrir-plano-anual" type="button" aria-label="Escolher leitura bíblica em 1 ano">
    <span class="plano-capa capa-anual" aria-hidden="true"><strong>Leitura bíblica</strong><small>EM 1 ANO</small></span>
    <span class="plano-info">
    <span class="plano-desc">Antigo e Novo Testamento todos os dias, do Gênesis ao Apocalipse.</span>
    ${_barraProgresso(lidosAnual,365)}
    <span class="plano-meta">Dia ${diaAtual} de 365 · ${lidosAnual} dias lidos (${Math.round(lidosAnual/365*100)}%)</span>
    <span class="plano-acao">${escolhido==='anual'?'Plano escolhido':'Escolher este plano'}</span></span></button>`;
  // planos em andamento sobem na lista, os demais mantêm a ordem
  const ordenados=[...ALTPLANS].sort((a,b)=>{
    const la=store.get('lidos:'+a.id,[]).length, lb=store.get('lidos:'+b.id,[]).length;
    const ea=la>0&&la<a.days?0:1, eb=lb>0&&lb<b.days?0:1;
    return ea-eb;
  });
  $('#lista-planos').innerHTML=anual+ordenados.map(p=>{
    const read=store.get('lidos:'+p.id,[]);
    const andamento=read.length>0&&read.length<p.days;
    return `<button class="plano-cartao plano" data-plano="${p.id}" type="button" aria-label="Escolher ${esc(p.title)}">
    <span class="plano-capa capa-${p.id}" aria-hidden="true"><strong>${esc(p.title)}</strong><small>${p.days} DIAS</small></span>
    <span class="plano-info">
    <span class="plano-desc">${esc(p.description)}</span>
    ${_barraProgresso(read.length,p.days)}
    <span class="plano-meta"><strong>${p.days} dias</strong> · ${esc(p.books[0])} a ${esc(p.books[p.books.length-1])} · ${read.length} dias lidos (${Math.round(read.length/p.days*100)}%)</span>
    <span class="plano-acao">${escolhido===p.id?'Plano escolhido':andamento?'Continuar este plano':'Escolher este plano'}</span></span></button>`;
  }).join('');
  $$('#lista-planos [data-plano]').forEach(b=>b.onclick=()=>escolherPlano(b.dataset.plano));
  const btnAnual=$('#abrir-plano-anual');
  if(btnAnual)btnAnual.onclick=()=>escolherPlano('anual');
}
async function showPlanDay(id,dayNum,aberto){
  if(typeof _navAtivo==='function')_navAtivo('plano',true);
  const plan=ALTPLANS.find(p=>p.id===id); window._planoAtual=id; window._planoDiaAtual=Math.min(Math.max(dayNum,1),plan.days); if(typeof pararAudioPlano==='function')pararAudioPlano();
  dayNum=Math.min(Math.max(dayNum,1),plan.days);
  store.set('dia:'+id,dayNum);
  const box=$('#conteudo-plano');
  let portions=null,portion=null;
  try{portions=await planPortions(plan);portion=portions[dayNum-1];}catch(e){}
  const refs=portion?portion.refs:[];
  const read=store.get('lidos:'+id,[]), done=read.includes(dayNum);
  if(!aberto){
    window._leituraAbertaTipo=null;
    box.innerHTML=visaoPlanoHtml({id,titulo:plan.title,subtitulo:'Caminhada Bíblica IPVP',dia:dayNum,total:plan.days,refs,lido:done,lidos:read.length,
      capaClasse:'capa-'+id,configId:'config-plano',faixaId:'faixa-dias-plano'});
    if(portions&&typeof renderFaixaDiasPlano==='function')renderFaixaDiasPlano(plan,dayNum,portions);
    ligarVisaoPlano(box,{config:{dia:dayNum,total:plan.days,lidos:read.length},aoComecar:()=>showPlanDay(id,dayNum,true),
      aoMarcar:()=>{let r=store.get('lidos:'+id,[]);r=r.includes(dayNum)?r.filter(d=>d!==dayNum):[...r,dayNum];store.set('lidos:'+id,r);renderPlans();atualizarCardInicial();showPlanDay(id,dayNum,false);},
      aoTrocar:()=>abrirPlanos(),aoParar:()=>pararPlanoAtual()});
    box.scrollIntoView({behavior:'smooth'});
    if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();
    return;
  }
  window._leituraAbertaTipo='plano'; window._contextoAtual='plano';
  box.innerHTML=`<div class="leitura-topo"><button class="topo-btn" id="plano-voltar" type="button" aria-label="Voltar à visão do plano">‹</button><span class="topo-dia">Dia ${dayNum}</span><span class="topo-ref">${esc(refs.join(' · '))}</span><span class="barra-icones"><button id="volume-plano" class="barra-volume" type="button" aria-label="Ouvir e opções de voz">${ICONE_VOLUME}</button><button class="topo-btn" id="plano-config-btn" type="button" aria-label="Configurações do plano">…</button></span></div><div id="config-plano-leitura"></div><p>Carregando a leitura…</p>`;
  box.scrollIntoView({behavior:'smooth'});
  try{
    if(!portion)throw new Error('Não foi possível carregar a leitura. Confira a internet.');
    let html=box.innerHTML.replace('<p>Carregando a leitura…</p>','');
    for(const ref of refs)html+=await portionHtml(ref);
    const date=new Date(2027,0,dayNum).toISOString().slice(0,10);
    const prevPortion=portions[dayNum-2], novos=portion.books.filter(n=>!prevPortion||!prevPortion.books.includes(n));
    html+='<details class="reflexao"><summary>Reflexão e oração</summary>'+explanation(portion.books)+prayerHtml(date,portion.books)+videosHtml(novos)+exposicoesHtml(portion.books)+'</details>';
    html+=`<div class="leitura-fim"><button id="plano-li" class="pilula-principal" type="button">${done?'✓ Lido — desmarcar':'✓ Li hoje'}</button></div>`;
    box.innerHTML=html; bindVerses();
    $('#plano-voltar').onclick=()=>showPlanDay(id,dayNum,false);
    const vb=$('#volume-plano'); if(vb)vb.onclick=()=>abrirPainelAudio('player-plano','Ouvir '+plan.title+' — dia '+dayNum);
    const cb=$('#plano-config-btn'); if(cb)cb.onclick=()=>{const c=$('#config-plano-leitura');c.innerHTML=c.innerHTML?'':configPlanoHtml({dia:dayNum,total:plan.days,lidos:read.length});ligarConfigPlano(c,{aoTrocar:()=>abrirPlanos(),aoParar:()=>pararPlanoAtual()});};
    $('#plano-li').onclick=()=>{
      let r=store.get('lidos:'+id,[]); const marcando=!r.includes(dayNum);
      r=marcando?[...r,dayNum]:r.filter(d=>d!==dayNum);
      store.set('lidos:'+id,r); renderPlans(); atualizarCardInicial();
      if(marcando&&planoConcluido(id)){alert('Parabéns! Você concluiu este plano. Escolha um novo plano para recomeçar.');pararPlanoAtual();return;}
      showPlanDay(id,dayNum,!marcando);
    };
    if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();
  }catch(e){box.innerHTML=`<p>${esc(e.message)}</p>`;}
}

// ---------- Bíblia livre ----------
function fillBooks(){
  $('#livro').innerHTML='<optgroup label="Antigo Testamento">'+BOOKS.filter(b=>b.testament==='AT').map(b=>`<option value="${b.nr}">${esc(b.name)}</option>`).join('')+'</optgroup>'+
  '<optgroup label="Novo Testamento">'+BOOKS.filter(b=>b.testament==='NT').map(b=>`<option value="${b.nr}">${esc(b.name)}</option>`).join('')+'</optgroup>';
  fillChapters();
}
function fillChapters(){
  const b=BOOKS.find(x=>x.nr===+$('#livro').value);
  $('#capitulo').innerHTML=Array.from({length:b.chapters},(_,i)=>`<option value="${i+1}">Capítulo ${i+1}</option>`).join('');
}
async function showChapter(nr,ch,highlightVerse){
  if(typeof pararAudioLivre==='function')pararAudioLivre();
  const b=BOOKS.find(x=>x.nr===nr);
  $('#livro').value=nr; fillChapters(); $('#capitulo').value=ch; const _lr=$('#livre-ref'); if(_lr)_lr.innerHTML=esc(b.name)+' '+ch+' <span>|</span> BLIVRE';
  store.set('livre',{nr,ch});
  $('#conteudo-livre').innerHTML='<p>Carregando…</p>';
  try{
    $('#conteudo-livre').innerHTML=await portionHtml(`${b.name} ${ch}`)+videosHtml([b.name])+exposicoesHtml([b.name]);
    if(window._livreAberta){window._contextoAtual='livre';window._leituraAbertaTipo='livre';} bindVerses(); if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();
    if(highlightVerse){
      const el=$(`.versiculo[data-ref="${b.name} ${ch}.${highlightVerse}"]`);
      if(el){el.classList.add('selecionado');el.scrollIntoView({behavior:'smooth',block:'center'});updateShareBar();}
    }
  }catch(e){$('#conteudo-livre').innerHTML=`<p>${esc(e.message)}</p>`;}
}
$('#livro').onchange=()=>{window._livreAberta=true;showChapter(+$('#livro').value,1);};
$('#capitulo').onchange=()=>{window._livreAberta=true;showChapter(+$('#livro').value,+$('#capitulo').value);};
function shiftChapter(n){window._livreAberta=true;window._leituraAbertaTipo='livre';window._contextoAtual='livre';
  let nr=+$('#livro').value, ch=+$('#capitulo').value+n;
  const b=BOOKS.find(x=>x.nr===nr);
  if(ch<1){if(nr===1)return;nr--;ch=BOOKS.find(x=>x.nr===nr).chapters;}
  if(ch>b.chapters){if(nr===66)return;nr++;ch=1;}
  showChapter(nr,ch);
}
$('#busca-form').onsubmit=e=>{
  e.preventDefault();
  const p=parseRef($('#busca').value);
  if(!p){$('#conteudo-livre').innerHTML='<p>Não encontrei essa referência. Tente, por exemplo: João 3.16</p>';return;}
  window._livreAberta=true; showChapter(p.book.nr,p.c1,p.singleVerse?p.v1:null);
  $('#livre').scrollIntoView({behavior:'smooth'});
};

// ---------- Destaque e compartilhamento ----------
function selected(){return $$('.versiculo.selecionado');}
function shareText(){
  const sel=selected();
  const refs=sel.map(el=>el.dataset.ref).join('; ');
  const texto=sel.map(el=>`“${el.dataset.texto}”`).join('\n');
  return `${texto}\n— ${refs} (Bíblia Livre)\n\n${ASSINATURA}`;
}
function updateShareBar(){
  const sel=selected(); const n=sel.length;
  const barra=$('#barra-compartilhar');
  // Barra fixa embaixo da tela (CSS .barra): aparece ao selecionar, some ao limpar
  barra.hidden=n===0;
  $('#selecionados').textContent=n?`${n} versículo(s) selecionado(s)`:'';
  if(n)$('#whatsapp').href='https://wa.me/?text='+encodeURIComponent(shareText());
}
function bindVerses(){
  $$('.versiculo').forEach(el=>{
    if(typeof aplicarDestaqueSalvo==='function')aplicarDestaqueSalvo(el);
    if(typeof adicionarSimboloRef==='function')adicionarSimboloRef(el);
    el.onclick=e=>{
      if(e.target.closest('.ref-simbolo'))return;
      el.classList.toggle('selecionado');updateShareBar();
    };
  });
  if(typeof adicionarParalelas==='function')adicionarParalelas();
  updateShareBar();
}
$('#limpar').onclick=()=>{selected().forEach(el=>el.classList.remove('selecionado'));updateShareBar();};
$('#copiar').onclick=async()=>{await navigator.clipboard.writeText(shareText());$('#copiar').textContent='Copiado ✓';setTimeout(()=>$('#copiar').textContent='Copiar texto',2000);};
$('#compartilhar').onclick=async()=>{
  if(navigator.share)await navigator.share({title:'Caminhada Bíblica IPVP 2027',text:shareText()});
  else{await navigator.clipboard.writeText(shareText());alert('Texto copiado. Cole onde quiser compartilhar.');}
};
$('#cartao').onclick=()=>{
  const sel=selected(); if(!sel.length)return;
  const c=document.createElement('canvas');c.width=1080;c.height=1350;
  const x=c.getContext('2d');
  x.fillStyle='#1E3A5F';x.fillRect(0,0,1080,1350);
  x.fillStyle='#F7F9FC';x.fillRect(50,50,980,1250);
  x.fillStyle='#22303F';x.textAlign='center';
  const wrap=(text,y,size,style)=>{x.font=`${style||''} ${size}px Georgia`;const words=text.split(' ');let line='';
    for(const w of words){if(x.measureText(line+' '+w).width>880){x.fillText(line,540,y);y+=size*1.35;line=w;}else line=line?line+' '+w:w;}
    if(line){x.fillText(line,540,y);y+=size*1.35;}return y;};
  let y=wrap('Caminhada Bíblica IPVP 2027',160,44,'bold');
  y=wrap(sel.map(el=>`“${el.dataset.texto}”`).join(' '),y+60,46);
  y=wrap('— '+sel.map(el=>el.dataset.ref).join('; ')+' (Bíblia Livre)',y+50,38,'italic');
  wrap('Este é um projeto da IPVP de leitura bíblica anual. is.gd/ipvp2027app',1210,34);
  const a=document.createElement('a');a.download='versiculo-ipvp.png';a.href=c.toDataURL('image/png');a.click();
};

// ---------- Aniversariantes ----------
function aniversariantesDaSemana(){
  const hoje=new Date(); const ini=new Date(hoje); ini.setDate(hoje.getDate()-hoje.getDay());
  const dias=Array.from({length:7},(_,i)=>{const d=new Date(ini);d.setDate(ini.getDate()+i);return d;});
  return dias.flatMap(d=>BIRTHDAYS.filter(a=>a.day===d.getDate()&&a.month===d.getMonth()+1).map(a=>({...a,data:d})));
}
function parabensLink(a){
  const primeiro=a.name.replace(/^Pr\.\s*/,'').split(' ')[0];
  const texto=`🎂 Feliz aniversário, ${primeiro}! Que Deus abençoe ricamente a sua vida, com saúde, paz e alegria. Parabéns pelo seu dia! 🙏\n\n${ASSINATURA}`;
  return `<a class="parabens" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto)}" aria-label="Mandar parabéns" title="Mandar parabéns">🎂 Parabéns</a>`;
}
function linhaAniversariante(a){
  const hoje=new Date(); const isHoje=hoje.getMonth()+1===a.month&&hoje.getDate()===a.day;
  return `<li class="${isHoje?'hoje-destaque':''}"><strong>${a.day} de ${MESES[a.month-1]}</strong> — ${esc(a.name)}${a.pastor?' (pastor da igreja)':''}${isHoje?' 🎂 hoje!':''} ${parabensLink(a)}</li>`;
}
function renderBirthdays(){
  const semana=aniversariantesDaSemana();
  $('#lista-semana').innerHTML=semana.length?'<ul>'+semana.map(linhaAniversariante).join('')+'</ul>':'<p>Nenhum aniversariante nesta semana.</p>';
  const hojeB=new Date();
  $('#aniversariantes-semana').innerHTML=semana.length?'<span class="cartao-rotulo">🎂 Aniversariantes da semana</span><ul class="semana-lista">'+semana.map(a=>{
    const isHoje=hojeB.getMonth()+1===a.month&&hojeB.getDate()===a.day;
    return `<li><span>${esc(a.name)}</span><span class="semana-data">${a.day}/${a.month}</span>${isHoje?'<span class="semana-hoje">🎂 hoje!</span>'+parabensLink(a):''}</li>`;
  }).join('')+'</ul>':'';
  const mes=+$('#mes-aniversariantes').value;
  const lista=BIRTHDAYS.filter(a=>a.month===mes);
  $('#lista-aniversariantes').innerHTML=lista.length?'<ul>'+lista.map(linhaAniversariante).join('')+'</ul>':'<p>Nenhum aniversariante neste mês.</p>';
}
$('#mes-aniversariantes').innerHTML=MESES.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');
$('#mes-aniversariantes').value=new Date().getMonth()+1;
$('#mes-aniversariantes').onchange=renderBirthdays;
$('#ver-mes').onclick=()=>{
  const box=$('#mes-todo'); box.hidden=!box.hidden;
  $('#ver-mes').textContent=box.hidden?'Ver o mês todo':'Fechar o mês';
};

// ---------- Lembrete, fonte, instalação, navegação ----------
function reminderLinks(){
  const hora=$('#hora-lembrete').value||'06:00', [h,m]=hora.split(':');
  const ini=`20270101T${h}${m}00`, fim=`20270101T${h}${String(+m+15).padStart(2,'0')}00`;
  $('#google-lembrete').href=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Ler a Bíblia — Caminhada Bíblica IPVP')}&dates=${ini}/${fim}&recur=${encodeURIComponent('RRULE:FREQ=DAILY')}&details=${encodeURIComponent('Leitura do dia: https://is.gd/ipvp2027app')}`;
}
$('#hora-lembrete').onchange=reminderLinks; reminderLinks();
$('#baixar-lembrete').onclick=()=>{
  const hora=$('#hora-lembrete').value||'06:00', [h,m]=hora.split(':');
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IPVP//Caminhada Biblica//PT-BR','BEGIN:VEVENT','UID:caminhada-ipvp@ipvp','DTSTAMP:20270101T000000Z',
  `DTSTART:20270101T${h}${m}00`,`DTEND:20270101T${h}${String(+m+15).padStart(2,'0')}00`,'RRULE:FREQ=DAILY',
  'SUMMARY:Ler a Bíblia — Caminhada Bíblica IPVP','DESCRIPTION:Leitura do dia: https://is.gd/ipvp2027app','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='lembrete-caminhada-biblica.ics';a.click();
};
// Tema claro/escuro: padrão sempre claro, escolha salva no aparelho,
// sem seguir o modo do celular sozinho. O script no <head> já aplicou o
// tema salvo antes da primeira pintura (sem piscar o tema errado).
const TEMA_CLARO='#e8f2fb';
function aplicarTema(tema,salvar){
  const escuro=tema==='escuro';
  document.documentElement.dataset.tema=escuro?'escuro':'claro';
  document.documentElement.style.colorScheme=escuro?'dark':'light';
  const mc=document.getElementById('meta-color-scheme'); if(mc)mc.content=escuro?'dark':'light';
  const mt=document.getElementById('meta-theme-color'); if(mt)mt.content=escuro?'#000000':TEMA_CLARO;
  const btn=document.getElementById('alternar-tema');
  if(btn){btn.setAttribute('aria-pressed',escuro?'true':'false');
    btn.setAttribute('aria-label',escuro?'Voltar ao modo claro':'Usar o modo escuro');}
  if(salvar){try{localStorage.setItem('tema',escuro?'escuro':'claro');}catch(e){}}
}
aplicarTema(document.documentElement.dataset.tema==='escuro'?'escuro':'claro',false);
const _btnTema=document.getElementById('alternar-tema');
if(_btnTema)_btnTema.onclick=()=>aplicarTema(
  document.documentElement.dataset.tema==='escuro'?'claro':'escuro',true);
let _fonteSalva=store.get('fonte',null); let fonte=_fonteSalva===null?26:+_fonteSalva||26; if(_fonteSalva===null)store.set('fonte-refinada',true); if(_fonteSalva!==null&&!store.get('fonte-refinada',false)){fonte=fonte<=18?26:fonte<=20?28:fonte<=22?30:fonte<=24?32:34;store.set('fonte-refinada',true);} fonte=Math.max(20,Math.min(34,fonte));
const aplicarFonte=()=>{document.documentElement.style.setProperty('--fonte',fonte+'px');store.set('fonte',fonte);};
$('#fonte-maior').onclick=()=>{fonte=Math.min(fonte+2,34);aplicarFonte();};
$('#fonte-menor').onclick=()=>{fonte=Math.max(fonte-2,20);aplicarFonte();};
aplicarFonte();
// ---------- Instalar como programa (PWA) + service worker ----------
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;
  const p=$('#instalar-passos');if(p){p.hidden=false;p.innerHTML='<p><strong>Pronto! 🎉</strong> O programa já está na tela inicial do seu celular.</p>';}});
$('#instalar').onclick=async()=>{
  const passos=$('#instalar-passos');
  if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone){
    passos.hidden=false;
    passos.innerHTML='<p><strong>Você já está usando como programa. 🎉</strong> É só abrir pelo ícone na tela inicial.</p>';
    return;
  }
  if(installPrompt){
    installPrompt.prompt();
    const escolha=await installPrompt.userChoice; installPrompt=null;
    if(escolha&&escolha.outcome==='accepted')return;
  }
  const iphone=/iphone|ipad|ipod/i.test(navigator.userAgent);
  passos.hidden=false;
  passos.querySelectorAll('[data-sistema]').forEach(el=>{
    el.classList.toggle('passos-destaque',(el.dataset.sistema==='iphone')===iphone);
  });
  passos.scrollIntoView({behavior:'smooth',block:'nearest'});
};
// [novidades-atualizacao-inicio]
// Telinha de novidades (pedido de Fredson 2026-12-26): ao receber uma
// atualização, o app mostra uma tela pequena com as novidades pontuadas.
// A CADA atualização publicada, troque "versao" e liste os itens novos —
// quem já usava o app vê a telinha uma vez, ao abrir a versão nova.
const NOVIDADES_ATUALIZACAO={
  versao:'20270102-leitura-refinada3',
  itens:[
    'Leitura mais limpa e elegante: sem player na tela inicial nem na visão do plano.',
    'Visão do plano com capa, dias compactos e botão Começar a leitura.',
    'Na leitura, só um botão discreto de play/pausa e setinhas; na Bíblia, setas e play como você pediu.',
    'Texto bíblico maior e mais espaçado; áudio só no painel do botão de volume.',
    'Capas dos planos com a foto da igreja bem visível e barra inferior marcando a aba na hora do toque.'
  ]
};
(function mostrarNovidadesAtualizacao(){
  try{
    const vista=localStorage.getItem('novidades-vista');
    if(vista===NOVIDADES_ATUALIZACAO.versao)return;
    // primeira abertura de quem nunca usou: não é atualização, só registra
    const jaUsava=!!vista||['lidos:anual','tema','livre','salvos','fonte'].some(k=>localStorage.getItem(k)!==null)
      ||!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
    if(!jaUsava){localStorage.setItem('novidades-vista',NOVIDADES_ATUALIZACAO.versao);return;}
    const fundo=document.createElement('div');
    fundo.className='novidades-fundo';
    const caixa=document.createElement('div');
    caixa.className='novidades-caixa'; caixa.setAttribute('role','dialog');
    caixa.setAttribute('aria-modal','true'); caixa.setAttribute('aria-labelledby','novidades-titulo');
    caixa.innerHTML='<button type="button" class="novidades-fechar" aria-label="Fechar novidades">×</button>'+
      '<span class="novidades-selo">✨ Atualização</span>'+
      '<h2 id="novidades-titulo">O aplicativo recebeu atualizações</h2>'+
      '<p>Veja o que há de novo:</p><ul>'+
      NOVIDADES_ATUALIZACAO.itens.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>';
    const btn=document.createElement('button');
    btn.type='button'; btn.className='primario novidades-entendi'; btn.textContent='Entendi';
    caixa.appendChild(btn); fundo.appendChild(caixa);
    const fechar=()=>{
      try{localStorage.setItem('novidades-vista',NOVIDADES_ATUALIZACAO.versao);}catch(e){}
      fundo.remove(); document.removeEventListener('keydown',aoTeclar);
    };
    const aoTeclar=e=>{if(e.key==='Escape')fechar();};
    btn.onclick=fechar;
    caixa.querySelector('.novidades-fechar').onclick=fechar;
    fundo.addEventListener('click',e=>{if(e.target===fundo)fechar();});
    document.addEventListener('keydown',aoTeclar);
    document.body.appendChild(fundo);
    btn.focus();
  }catch(e){/* se algo falhar, o app abre normalmente, sem a telinha */}
})();
// [novidades-atualizacao-fim]
// [atualizacao-pwa-inicio]
// Atualização do programa instalado (pedido de Fredson 2026-12-24): quem
// salvou como aplicativo não pode ficar preso na versão velha.
// - Ao abrir e ao voltar ao app (visibilitychange/focus/pageshow), procura
//   versão nova com registration.update().
// - Versão nova achada durante o uso: só avisa, em vidro discreto, sem
//   interromper leitura nem áudio. "Atualizar agora" aplica na hora;
//   "Depois" deixa pendente.
// - Fechou e reabriu com atualização pendente (versão esperando já na
//   abertura): aplica automaticamente ao reiniciar, como ele sugeriu.
// - Recarrega uma única vez (trava contra loop) e não mexe em nada salvo:
//   leitura, progresso, tema e salvos ficam no aparelho (localStorage).
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  let registroSW=null,aplicandoAtualizacao=false,recarregando=false,ultimaVerificacao=0;
  const tinhaControle=!!navigator.serviceWorker.controller;
  const ouvindoAudio=()=>{try{return _playersAudio.some(p=>p.tocando());}catch(e){return false;}};
  function recarregarUmaVez(){
    if(recarregando)return; recarregando=true;
    try{localStorage.removeItem('atualizacao-pendente');}catch(e){}
    location.reload();
  }
  function aplicarAtualizacao(worker){
    if(aplicandoAtualizacao||recarregando)return;
    aplicandoAtualizacao=true;
    const aviso=document.querySelector('.aviso-atualizacao');
    if(aviso)aviso.remove();
    if(worker){
      try{worker.postMessage({type:'SKIP_WAITING'});}catch(e){recarregarUmaVez();return;}
      // rede de segurança: se o controllerchange não vier, recarrega mesmo assim
      setTimeout(recarregarUmaVez,4000);
    }else recarregarUmaVez();
  }
  function mostrarAvisoAtualizacao(worker){
    if(!tinhaControle||aplicandoAtualizacao||recarregando)return;
    try{localStorage.setItem('atualizacao-pendente','1');}catch(e){}
    if(document.querySelector('.aviso-atualizacao'))return;
    const aviso=document.createElement('div');
    aviso.className='aviso-atualizacao'; aviso.setAttribute('role','status');
    aviso.innerHTML='<span>✨ Nova versão disponível.'+
      (ouvindoAudio()?' Quando terminar de ouvir, toque em atualizar.':'')+'</span>';
    const btn=document.createElement('button'); btn.type='button'; btn.className='primario';
    btn.textContent='Atualizar agora';
    btn.onclick=()=>aplicarAtualizacao(worker||(registroSW&&registroSW.waiting));
    const fechar=document.createElement('button'); fechar.type='button';
    fechar.textContent='Depois'; fechar.onclick=()=>aviso.remove();
    aviso.append(btn,fechar); document.body.appendChild(aviso);
  }
  async function verificarAtualizacao(forcar){
    if(!registroSW||aplicandoAtualizacao||recarregando)return;
    const agora=Date.now();
    if(!forcar&&agora-ultimaVerificacao<10000)return; // focus+visibility disparam juntos
    ultimaVerificacao=agora;
    try{await registroSW.update();}catch(e){/* sem internet: tenta na próxima volta */}
    // versão que já ficou esperando sem passar pelo updatefound: só avisa
    if(registroSW.waiting)mostrarAvisoAtualizacao(registroSW.waiting);
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(aplicandoAtualizacao){recarregarUmaVez();return;}
    // outra aba/janela aplicou: avisa sem interromper quem está lendo/ouvindo
    if(tinhaControle)mostrarAvisoAtualizacao(null);
  });
  window.addEventListener('load',async()=>{
    try{
      registroSW=await navigator.serviceWorker.register('sw.js');
      if(registroSW.waiting&&tinhaControle){
        // já estava esperando quando o app abriu = fechou/reabriu com
        // atualização pendente: força ao reiniciar (uma vez só, sem loop)
        let forcouAgora=false;
        try{
          const ultima=+sessionStorage.getItem('atualizacao-forcada-em')||0;
          forcouAgora=Date.now()-ultima<60000;
          if(!forcouAgora)sessionStorage.setItem('atualizacao-forcada-em',String(Date.now()));
        }catch(e){}
        if(forcouAgora||ouvindoAudio())mostrarAvisoAtualizacao(registroSW.waiting);
        else aplicarAtualizacao(registroSW.waiting);
      }
      registroSW.addEventListener('updatefound',()=>{
        const novo=registroSW.installing; if(!novo)return;
        novo.addEventListener('statechange',()=>{
          // achada durante o uso: avisa em vidro, nunca interrompe
          if(novo.state==='installed'&&tinhaControle)
            mostrarAvisoAtualizacao(registroSW.waiting||novo);
        });
      });
      verificarAtualizacao(true);
    }catch(e){/* sem service worker o site continua funcionando normalmente */}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')verificarAtualizacao(false);
  });
  window.addEventListener('focus',()=>verificarAtualizacao(false));
  window.addEventListener('pageshow',e=>{if(e.persisted)verificarAtualizacao(false);});
}
// [atualizacao-pwa-fim]
$$('[data-ir]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.ir).scrollIntoView({behavior:'smooth'}));

// ---------- Início ----------
fillBooks(); renderPlans(); renderBirthdays();
showDay(todayStr());
const livreSalvo=store.get('livre',{nr:43,ch:3});
showChapter(livreSalvo.nr,livreSalvo.ch);

// ---------- Menu lateral, fechar/abrir blocos, voltar ao topo ----------
const menuLateral=$('#menu-lateral'), menuFundo=$('#menu-fundo');
function abrirMenu(){menuLateral.classList.add('aberto');menuFundo.hidden=false;registrarVoltar('menu');}
function fecharMenu(){menuLateral.classList.remove('aberto');menuFundo.hidden=true;}
$('#abrir-menu').onclick=abrirMenu;
$('#fechar-menu').onclick=()=>voltarUm('menu');
menuFundo.onclick=()=>voltarUm('menu');
$$('[data-ir]').forEach(b=>b.onclick=()=>{fecharMenu();if(b.dataset.ir==='hoje')abrirLeitura();document.getElementById(b.dataset.ir).scrollIntoView({behavior:'smooth'});});
$('#atalho-leitura').onclick=e=>{e.preventDefault();abrirLeitura();$('#hoje').scrollIntoView({behavior:'smooth'});};
$$('[data-fechar]').forEach(b=>b.onclick=()=>{
  const alvo=b.dataset.fechar;
  if(alvo==='leitura'){voltarUm('leitura');return;}
  document.getElementById(alvo+'-aberto').hidden=true;
  document.getElementById(alvo+'-fechado').hidden=false;
});
$$('[data-abrir]').forEach(b=>b.onclick=()=>{
  const alvo=b.dataset.abrir;
  if(alvo==='leitura'){abrirCardInicial();return;}
  document.getElementById(alvo+'-aberto').hidden=false;
  document.getElementById(alvo+'-fechado').hidden=true;
});
window.addEventListener('scroll',()=>{
  const y=window.scrollY;
  const emLeitura=typeof _contextoLeitura==='function'&&!!_contextoLeitura();
  const emPlanoOuLeitura=emLeitura||document.getElementById('planos')?.classList.contains('aberto')||document.getElementById('livre')?.classList.contains('aberto')||!document.getElementById('leitura-aberta')?.hidden;
  $('#voltar-topo').hidden=y<500||emPlanoOuLeitura;
  $('#atalho-leitura').hidden=y<500||emLeitura;
},{passive:true});
$('#voltar-topo').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});

// ---------- Próximo culto ----------
(function proximoCulto(){
  const programa=[{dia:2,hora:19,min:30,nome:'Reunião de intercessão'},{dia:4,hora:19,min:30,nome:'Estudo bíblico'},{dia:0,hora:10,min:0,nome:'Escola Bíblica'},{dia:0,hora:19,min:30,nome:'Culto de louvor'}];
  // Datas especiais confirmadas pelo pastor (substituem a programação regular do dia)
  const especiais=[
    {data:'2026-12-27T10:00:00',nome:'Reunião Ordinária'},
    {data:'2026-12-27T19:30:00',nome:'Culto de Natal com cantata'},
    {data:'2026-12-31T20:00:00',nome:'Culto de Gratidão'}
  ];
  // Dias sem programação regular: 24/12 não tem estudo, 25/12 fechado,
  // 27/12 e 31/12 valem só os horários especiais acima
  const semRegular=new Set(['2026-12-24','2026-12-25','2026-12-27','2026-12-31']);
  const chave=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const agora=new Date(); let melhor=null;
  for(const e of especiais){
    const d=new Date(e.data);
    if(d>agora&&(!melhor||d<melhor.data))melhor={data:d,nome:e.nome};
  }
  for(let i=0;i<14;i++)for(const p of programa){
    const d=new Date(agora); d.setDate(agora.getDate()+i); d.setHours(p.hora,p.min,0,0);
    if(semRegular.has(chave(d)))continue;
    if(d.getDay()===p.dia&&d>agora&&(!melhor||d<melhor.data))melhor={data:d,nome:p.nome};
  }
  if(!melhor)return;
  const quando=melhor.data.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  const min=melhor.data.getMinutes();
  const hora=min?`${melhor.data.getHours()}h${String(min).padStart(2,'0')}`:`${melhor.data.getHours()}h`;
  const rotulo=/Reunião Ordinária/.test(melhor.nome)?'Próxima programação':'Próximo culto';
  $('#proximo-culto').innerHTML=`<span class="cartao-rotulo">⛪ ${rotulo}</span><span class="cartao-titulo">${esc(melhor.nome)} — ${esc(quando)}, ${hora}</span><span class="cartao-detalhe">Av. Durval Gama, 17</span><span class="cartao-acoes">
  <a class="acao-icone" href="https://www.google.com/maps/search/?api=1&query=Av.+Durval+Gama%2C+17%2C+V%C3%A1rzea+do+Po%C3%A7o-BA" target="_blank" rel="noopener" aria-label="Como chegar" title="Como chegar"><img src="icone-localizacao.png" alt=""></a>
  <a class="acao-icone" href="https://wa.me/5574999829797" target="_blank" rel="noopener" aria-label="Falar no WhatsApp" title="Falar no WhatsApp"><img src="icone-whatsapp.png" alt=""></a>
  <a class="acao-icone" href="https://wa.me/5574999829797?text=${encodeURIComponent('Olá, gostaria de fazer um pedido de oração.')}" target="_blank" rel="noopener" aria-label="Pedido de oração" title="Pedido de oração"><img src="icone-oracao.png" alt=""></a></span>`;
})();

// Nota de fim de ano some depois de 31/12/2026
if(new Date()>new Date('2026-12-31T23:59:59')){const n=$('#agenda-especial');if(n)n.hidden=true;}

// ---------- Versículo do mês, Pix, história ----------
$('#copiar-versiculo').onclick=async()=>{
  await navigator.clipboard.writeText('“E eis uma voz dos céus, dizendo: Este é o meu Filho amado, em quem me agrado.” — Mateus 3.17\n\n'+ASSINATURA);
  $('#copiar-versiculo').textContent='Copiado ✓'; setTimeout(()=>$('#copiar-versiculo').textContent='Copiar versículo',2000);
};
$('#copiar-pix').onclick=async()=>{
  await navigator.clipboard.writeText('03.507.028/0001-08');
  $('#copiar-pix').textContent='Chave copiada ✓'; setTimeout(()=>$('#copiar-pix').textContent='Copiar chave Pix (CNPJ)',2000);
};
$('#ler-mais-historia').onclick=()=>{
  const t=$('#historia-texto'); t.hidden=!t.hidden;
  $('#ler-mais-historia').textContent=t.hidden?'Leia mais':'Fechar';
};

// ---------- Galerias: miniaturas visíveis, toque amplia com baixar ----------
(function(){
  const caixa=document.createElement('div');
  caixa.className='foto-ampliada'; caixa.hidden=true;
  caixa.innerHTML=`<img alt=""><p class="foto-nome"></p>
    <div class="foto-acoes"><a class="foto-baixar" download>⬇️ Baixar foto</a>
    <button class="foto-fechar" type="button">Fechar</button></div>`;
  document.body.appendChild(caixa);
  const foto=caixa.querySelector('img'), nome=caixa.querySelector('.foto-nome'),
        baixar=caixa.querySelector('.foto-baixar');
  const fechar=()=>voltarUm('foto');
  caixa.querySelector('.foto-fechar').onclick=fechar;
  caixa.onclick=e=>{if(e.target===caixa)fechar();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!caixa.hidden)fechar();});
  $$('[data-galeria] img').forEach(img=>{
    img.onclick=()=>{
      foto.src=img.src; foto.alt=img.alt;
      nome.textContent=img.alt||'';
      baixar.href=img.src;
      baixar.setAttribute('download',(img.alt||'foto-ipvp').replace(/[^\wÀ-ÿ -]/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.jpg');
      caixa.hidden=false; document.body.style.overflow='hidden'; registrarVoltar('foto');
    };
  });
})();

// ---------- Hinário Novo Cântico ----------
let fonteHino=Math.max(15,Math.min(26,+store.get('fonte-hino',18)||18));
const aplicarFonteHino=()=>{document.documentElement.style.setProperty('--fonte-hino',fonteHino+'px');store.set('fonte-hino',fonteHino);};
aplicarFonteHino();
$('#tema-hino').innerHTML='<option value="">Todos os temas</option>';
// Hinário sob demanda (como os confessionais): só carrega ao abrir/buscar
let _hinosCarregando=null;
function preencherTemasHino(){
  const sel=$('#tema-hino');
  if(sel&&sel.options.length<=1&&typeof HYMN_THEMES!=='undefined')
    sel.innerHTML='<option value="">Todos os temas</option>'+HYMN_THEMES.map(t=>`<option>${esc(t)}</option>`).join('');
}
function carregarHinos(){
  if(typeof HYMNS!=='undefined'&&typeof HYMN_VIDEOS!=='undefined'){preencherTemasHino();return Promise.resolve();}
  if(!_hinosCarregando)_hinosCarregando=Promise.all([
    typeof HYMNS!=='undefined'?Promise.resolve():new Promise((res,rej)=>{
      const s=document.createElement('script');
      s.src='hymns.js?v=20261224-cartao-iniciar';
      s.onload=res; s.onerror=rej; document.head.appendChild(s);
    }),
    typeof HYMN_VIDEOS!=='undefined'?Promise.resolve():new Promise(res=>{
      const s=document.createElement('script');
      s.src='hymn-videos.js?v=20270102-leitura-refinada3';
      s.onload=res; s.onerror=res; document.head.appendChild(s);
    })
  ]).then(()=>{preencherTemasHino();})
    .catch(()=>{_hinosCarregando=null;throw new Error('Não foi possível carregar o hinário. Confira a internet e tente de novo.');});
  return _hinosCarregando;
}
// Vídeo do hino escolhido (canal Hinário Novo Cântico, o mesmo usado na
// cantata): miniatura oficial; tocar assiste aqui dentro (embed), ou abre
// o mesmo vídeo no YouTube. Sem vídeo mapeado, busca no canal.
function idVideoHino(h){
  if(typeof HYMN_VIDEOS!=='undefined'&&HYMN_VIDEOS[h.number])return HYMN_VIDEOS[h.number];
  try{return (JSON.parse(localStorage.getItem('hino-videos')||'{}'))[h.number]||'';}catch(e){return '';}
}
function hinoVideoHtml(h){
  const id=idVideoHino(h);
  const busca='https://www.youtube.com/channel/UCd4KKg2lFZIrik1Ie1jVKoQ/search?query='+
    encodeURIComponent('Hino '+String(h.number).padStart(3,'0')+' '+h.title);
  if(!id)return `<div class="hino-video" data-hino-video-busca="${h.number}"><button class="hino-video-thumb hino-video-sem" type="button" data-hino-youtube="${esc(busca)}" aria-label="Buscar o vídeo do hino ${h.number} no canal Hinário Novo Cântico"><span class="hino-video-numero">${h.number}</span><span class="play"><i>▶</i></span></button><div class="hino-video-texto"><strong>Assistir ao hino ${h.number}</strong><small data-hino-video-status>Procurando o vídeo no canal Hinário Novo Cântico…</small><span class="hino-video-acoes"><a class="botao primario" target="_blank" rel="noopener" href="${esc(busca)}">Buscar no canal</a></span></div></div>`;
  const yt='https://www.youtube.com/watch?v='+id;
  return `<div class="hino-video"><button class="hino-video-thumb" type="button" data-hino-assistir="${id}" aria-label="Assistir ao hino ${h.number} dentro do aplicativo"><img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="Miniatura do vídeo do hino ${h.number} — ${esc(h.title)}"><span class="play"><i>▶</i></span></button><div class="hino-video-texto"><strong>Assistir ao hino ${h.number}</strong><small>Canal Hinário Novo Cântico</small><span class="hino-video-acoes"><button class="primario" type="button" data-hino-assistir="${id}">Assistir aqui</button><a class="botao" target="_blank" rel="noopener" href="${yt}">Abrir no YouTube</a></span></div></div><div class="hino-video-player" hidden></div>`;
}
// Hino fora do mapa: procura o vídeo no canal (busca pública via
// instâncias Invidious com CORS), confere o número no título, guarda no
// aparelho e troca o cartão pela miniatura. Se nada responder, fica o
// botão de buscar no canal — nunca mostra vídeo de outro hino.
async function buscarVideoHino(h){
  const instancias=['https://invidious.f5.si','https://y.com.sb','https://invidious.flokinet.to',
    'https://invidious.darkness.services','https://inv.nadeko.net','https://invidious.nerdvpn.de'];
  const q=encodeURIComponent('Hino '+String(h.number).padStart(3,'0'));
  const re=new RegExp('^Hino\\s*0*'+h.number.replace(/[^0-9A]/g,'')+'\\s*-','i');
  for(const base of instancias){
    try{
      const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),6000);
      const r=await fetch(base+'/api/v1/channels/UCd4KKg2lFZIrik1Ie1jVKoQ/search?q='+q,{signal:ctl.signal});
      clearTimeout(t); if(!r.ok)continue;
      const lista=await r.json(); if(!Array.isArray(lista))continue;
      const achado=lista.find(v=>v&&v.type==='video'&&v.videoId&&re.test(v.title||'')&&!/PLAYBACK/i.test(v.title||''))
        ||lista.find(v=>v&&v.type==='video'&&v.videoId&&re.test(v.title||''));
      if(!achado)continue;
      try{const m=JSON.parse(localStorage.getItem('hino-videos')||'{}');m[h.number]=achado.videoId;
        localStorage.setItem('hino-videos',JSON.stringify(m));}catch(e){}
      const caixa=document.querySelector('[data-hino-video-busca="'+h.number+'"]');
      if(caixa){const tmp=document.createElement('div');tmp.innerHTML=hinoVideoHtml(h);
        caixa.replaceWith(tmp.firstElementChild);ligarHinoVideo(h);}
      return;
    }catch(e){/* tenta a próxima instância */}
  }
  const st=document.querySelector('[data-hino-video-status]');
  if(st)st.textContent='Canal Hinário Novo Cântico · YouTube';
}
function ligarHinoVideo(h){
  if(!idVideoHino(h))buscarVideoHino(h);
  $$('#conteudo-hino [data-hino-assistir]').forEach(b=>b.onclick=()=>{
    const caixa=$('#conteudo-hino .hino-video-player'); if(!caixa)return;
    caixa.hidden=false;
    caixa.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.hinoAssistir}?autoplay=1&playsinline=1&rel=0" title="Hino ${h.number} — ${esc(h.title)}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    caixa.scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  $$('#conteudo-hino [data-hino-youtube]').forEach(b=>b.onclick=()=>window.open(b.dataset.hinoYoutube,'_blank','noopener'));
}
const hinoTexto=h=>norm(h.number+' '+h.title+' '+h.theme+' '+h.blocks.flat().join(' '));
function buscarHinos(q,tema){
  if(typeof HYMNS==='undefined')return [];
  q=norm(q||'');
  return HYMNS.filter(h=>(!tema||h.theme===tema)&&(!q||hinoTexto(h).includes(q)||h.number.toLowerCase()===q));
}
function mostrarResultadosHinos(lista,q){
  $('#conteudo-hino').innerHTML='';
  $('#resultados-hinos').innerHTML=lista.length
    ?`<p>${lista.length} hino(s) encontrado(s)${q?` para “${esc(q)}”`:''}:</p>`+lista.slice(0,60).map(h=>`<button class="resultado-hino" data-hino="${h.number}" type="button"><strong>${h.number} — ${esc(h.title)}</strong><small>${esc(h.theme)} · ${esc(h.blocks[0][0])}</small></button>`).join('')+(lista.length>60?'<p>Mostrando os 60 primeiros. Refine a busca.</p>':'')
    :'<p>Nenhum hino encontrado. Tente o número, o nome ou uma palavra da letra.</p>';
  $$('#resultados-hinos [data-hino]').forEach(b=>b.onclick=()=>mostrarHino(b.dataset.hino));
}
function mostrarHino(numero){
  if(typeof HYMNS==='undefined')return;
  const i=HYMNS.findIndex(h=>h.number===numero); if(i<0)return;
  const h=HYMNS[i], ant=HYMNS[i-1], prox=HYMNS[i+1];
  $('#resultados-hinos').innerHTML='';
  $('#conteudo-hino').innerHTML=`
    <div class="controles"><button id="hino-voltar" type="button">← Voltar à busca</button>
    <span class="fonte"><button id="hino-fonte-menor" type="button" aria-label="Diminuir a letra do hino">A−</button><button id="hino-fonte-maior" type="button" aria-label="Aumentar a letra do hino">A+</button></span>
    <button data-fechar-hino type="button">Fechar hinário</button></div>
    <h3>${h.number} — ${esc(h.title)}</h3><p><small>${esc(h.theme)}</small></p>
    ${hinoVideoHtml(h)}
    <div class="hino-letra">${h.blocks.map(b=>`<div class="hino-bloco">${b.map(l=>`<p>${esc(l)}</p>`).join('')}</div>`).join('')}</div>
    <div class="controles">
      ${ant?`<button data-hino-nav="${ant.number}" type="button">← ${ant.number} ${esc(ant.title)}</button>`:''}
      <button id="hino-copiar" class="primario" type="button">Copiar a letra</button>
      ${prox?`<button data-hino-nav="${prox.number}" type="button">${prox.number} ${esc(prox.title)} →</button>`:''}
      <button data-fechar-hino type="button">Fechar hinário</button>
    </div>`;
  ligarHinoVideo(h);
  $('#hino-voltar').onclick=()=>{$('#conteudo-hino').innerHTML='';$('#busca-hino').focus();};
  $$('#conteudo-hino [data-hino-nav]').forEach(b=>b.onclick=()=>{mostrarHino(b.dataset.hinoNav);$('#hinario').scrollIntoView({behavior:'smooth'});});
  $$('#conteudo-hino [data-fechar-hino]').forEach(b=>b.onclick=()=>{voltarUm('bloco:hinario');$('#hinario').scrollIntoView({behavior:'smooth'});});
  $('#hino-fonte-maior').onclick=()=>{fonteHino=Math.min(fonteHino+2,26);aplicarFonteHino();};
  $('#hino-fonte-menor').onclick=()=>{fonteHino=Math.max(fonteHino-2,15);aplicarFonteHino();};
  $('#hino-copiar').onclick=async()=>{
    await navigator.clipboard.writeText(`${h.number} — ${h.title}\n\n`+h.blocks.map(b=>b.join('\n')).join('\n\n')+`\n\n(Hinário Novo Cântico)\n${ASSINATURA}`);
    $('#hino-copiar').textContent='Copiado ✓'; setTimeout(()=>$('#hino-copiar').textContent='Copiar a letra',2000);
  };
}
$('#busca-hino-form').onsubmit=async e=>{
  e.preventDefault();
  $('#resultados-hinos').innerHTML='<p>Carregando o hinário…</p>';
  try{await carregarHinos();}catch(err){$('#resultados-hinos').innerHTML='<p>'+esc(err.message)+'</p>';return;}
  mostrarResultadosHinos(buscarHinos($('#busca-hino').value,$('#tema-hino').value),$('#busca-hino').value);
};
$('#tema-hino').onchange=async ()=>{
  if(!$('#tema-hino').value)return;
  try{await carregarHinos();}catch(err){$('#resultados-hinos').innerHTML='<p>'+esc(err.message)+'</p>';return;}
  mostrarResultadosHinos(buscarHinos('', $('#tema-hino').value),'');
};
$('#busca-rapida-form').onsubmit=async e=>{
  e.preventDefault(); fecharMenu();
  $('#hinario-aberto').hidden=false; $('#hinario-fechado').hidden=true;
  $('#busca-hino').value=$('#busca-rapida').value;
  $('#resultados-hinos').innerHTML='<p>Carregando o hinário…</p>';
  $('#hinario').scrollIntoView({behavior:'smooth'});
  try{await carregarHinos();}catch(err){$('#resultados-hinos').innerHTML='<p>'+esc(err.message)+'</p>';return;}
  mostrarResultadosHinos(buscarHinos($('#busca-rapida').value,''),$('#busca-rapida').value);
};

// Cartão da abertura: contagem para o início da Caminhada (frame-03 do vídeo)
(function(){
  var el=document.getElementById('comeca-titulo'); if(!el) return;
  var hoje=new Date(); hoje.setHours(0,0,0,0);
  var inicio=new Date(2027,0,1);
  var dias=Math.round((inicio-hoje)/86400000);
  if(dias>1) el.innerHTML='Começa 1º de janeiro de 2027 · <img class="icone-inline" src="icone-ampulheta.png" alt=""> faltam '+dias+' dias';
  else if(dias===1) el.innerHTML='Começa 1º de janeiro de 2027 · <img class="icone-inline" src="icone-ampulheta.png" alt=""> falta 1 dia';
  else if(dias===0) el.textContent='Começa hoje, 1º de janeiro de 2027!';
  else el.textContent='Caminhada Bíblica 2027 · leitura de hoje';
})();

// ---------- Blocos recolhidos (ícone + texto curto) ----------
// A Agenda da semana NÃO é bloco recolhido: fica aberta, em cartão de destaque (ver .agenda-destaque no CSS).
const BLOCOS=[
  ['livre','📖','Bíblia para leitura'],
  ['planos','🗓️','Planos de leitura'],
  ['minha-caminhada','🏅','Minha caminhada'],
  ['salvos','🔖','Textos salvos'],
  ['hinario','🎵','Hinário Novo Cântico'],
  ['radio-louvores','🎧','Podcasts e Rádio IPB'],
  ['confessionais','📜','Documentos confessionais'],
  ['estudos','📚','Estudos'],
  ['memorizar','🧠','Versículo para memorizar'],
  ['reflexao','💬','Reflexão do dia'],
  ['aniversariantes','🎂','Aniversariantes do mês'],
  ['como-fazer','❓','Como fazer a leitura'],
  ['lembrete','🔔','Lembrete de leitura'],
  ['instalar-secao','📲','Baixar no celular'],
  ['dizimos','💛','Dízimos e ofertas'],
  ['historia','📜','Nossa história'],
  ['contato','✉️','Contatos']
];
function fecharBlocos(exceto){
  $$('.secao.bloco.aberto').forEach(s=>{
    if(s===exceto)return;
    s.classList.remove('aberto');
    s.querySelector('.bloco-corpo').hidden=true;
    s.querySelector('.bloco-cabeca').setAttribute('aria-expanded','false');
  });
}
function abrirBloco(id,rolar){
  const s=document.getElementById(id);
  if(!s||!s.classList.contains('bloco'))return false;
  registrarVoltar('bloco:'+id);
  fecharBlocos(s);
  s.classList.add('aberto');
  s.querySelector('.bloco-corpo').hidden=false;
  s.querySelector('.bloco-cabeca').setAttribute('aria-expanded','true');
  if(id==='hinario'){$('#hinario-aberto').hidden=false;$('#hinario-fechado').hidden=true;carregarHinos().catch(()=>{});}
  const _navDoBloco={planos:'plano',livre:'biblia',hinario:'hinario','radio-louvores':'radio'}[id];
  if(_navDoBloco&&typeof marcarNav==='function')marcarNav(_navDoBloco);
  if(rolar)s.scrollIntoView({behavior:'smooth'});
  return true;
}
(function montarBlocos(){
  const main=document.querySelector('main');
  // ordem enxuta: versículo do mês (visível compacto), leitura recolhida, blocos;
  // galerias (conselho, pastores, fotos) ficam VISÍVEIS, sem recolher, antes dos contatos
  const ids=BLOCOS.map(b=>b[0]);
  const ordem=['versiculo-mes','busca-unica',...ids.slice(0,ids.indexOf('aniversariantes')+1),'agenda',...ids.slice(ids.indexOf('aniversariantes')+1,-1),'conselho','sociedades-internas','pastores','fotos',ids[ids.length-1]];
  ordem.forEach(id=>{const s=document.getElementById(id);if(s)main.appendChild(s);});
  const CORES=['petroleo','dourado','azul'];
  BLOCOS.forEach(([id,icone,titulo],i)=>{
    const s=document.getElementById(id); if(!s)return;
    s.classList.add('bloco');
    const corpo=document.createElement('div');
    corpo.className='bloco-corpo'; corpo.hidden=true;
    while(s.firstChild)corpo.appendChild(s.firstChild);
    const cabeca=document.createElement('button');
    cabeca.type='button'; cabeca.className='bloco-cabeca';
    cabeca.setAttribute('aria-expanded','false');
    cabeca.innerHTML=`<span class="bloco-icone icone-${CORES[i%3]}">${icone}</span><span class="bloco-titulo">${titulo}</span><span class="bloco-seta">⌄</span>`;
    const fechar=document.createElement('button');
    fechar.type='button'; fechar.className='bloco-fechar'; fechar.textContent='Fechar';
    fechar.onclick=()=>{voltarUm('bloco:'+id);s.scrollIntoView({behavior:'smooth'});};
    corpo.appendChild(fechar);
    cabeca.onclick=()=>{
      if(s.classList.contains('aberto'))voltarUm('bloco:'+id);
      else abrirBloco(id,false);
    };
    s.appendChild(cabeca); s.appendChild(corpo);
  });
  // aniversariantes: dentro do bloco já mostra o mês todo
  const mesTodo=$('#mes-todo'), verMes=$('#ver-mes');
  if(mesTodo){mesTodo.hidden=false;}
  if(verMes)verMes.hidden=true;
})();
// Botões da abertura e menu lateral abrem o bloco já expandido
$$('[data-ir]').forEach(b=>b.onclick=()=>{
  fecharMenu();
  const id=b.dataset.ir;
  if(id==='hoje'){abrirLeitura();$('#hoje').scrollIntoView({behavior:'smooth'});return;}
  if(!abrirBloco(id,true))document.getElementById(id).scrollIntoView({behavior:'smooth'});
});
// Fechar hinário recolhe o bloco inteiro
$$('[data-fechar="hinario"]').forEach(b=>b.onclick=()=>{voltarUm('bloco:hinario');$('#hinario').scrollIntoView({behavior:'smooth'});});
const _buscaRapida=$('#busca-rapida-form').onsubmit;
$('#busca-rapida-form').onsubmit=e=>{abrirBloco('hinario',false);_buscaRapida(e);};

// ---------- Interatividade: celebração, sequência, marcos, retomada ----------
const ENCORAJAMENTOS=[
  'Muito bem! Um dia de cada vez, caminhando na Palavra. 📖',
  'Glória a Deus! A leitura de hoje está feita. Continue firme!',
  'Parabéns pela constância! “A tua palavra é lâmpada para os meus pés.”',
  'Que alegria! Mais um dia alimentado pela Escritura.',
  'Firmes na caminhada! Deus abençoe o seu dia.',
  'Leitura feita! Guarde no coração o que o Senhor falou hoje.',
  'Muito bem! Pequenos passos diários, grande caminhada.'
];
const MARCOS=[7,30,100,200,365];
function sequenciaAtual(read){
  const set=new Set(read); let n=0;
  const d=new Date(todayStr()+'T12:00:00');
  if(!set.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);
  while(set.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1);}
  return n;
}
function atualizarSequencia(){
  const read=store.get('lidos:anual',[]);
  const seq=sequenciaAtual(read);
  const prox=MARCOS.find(m=>read.length<m);
  let txt='';
  if(seq>=2)txt=`🔥 ${seq} dias seguidos de leitura`;
  else if(seq===1)txt='🔥 Sequência começando: 1 dia';
  if(prox&&read.length>0)txt+=(txt?' · ':'')+`faltam ${prox-read.length} dia(s) para o marco de ${prox} dias 🏅`;
  const el=$('#leitura-sequencia'); if(el)el.textContent=txt;
  // Retomada sem culpa: só em 2027, se houver dias passados não lidos
  const box=$('#retomada'); if(!box)return;
  const agora=new Date();
  if(agora.getFullYear()!==2027){box.hidden=true;return;}
  const hoje=todayStr();
  const pendentes=ANNUAL.filter(d=>d.date<hoje&&!read.includes(d.date));
  if(!pendentes.length||read.includes(hoje)&&pendentes.length===0){box.hidden=true;return;}
  if(!pendentes.length){box.hidden=true;return;}
  box.hidden=false;
  box.innerHTML=`<p>💛 Sem culpa e sem pressa: você pode retomar de onde parou, um dia de cada vez. ${pendentes.length} dia(s) esperando por você.</p>
    <button id="continuar-onde-parei" class="primario" type="button">Continuar de onde parei</button>`;
  $('#continuar-onde-parei').onclick=()=>{abrirLeitura();showDay(pendentes[0].date);$('#hoje').scrollIntoView({behavior:'smooth'});};
}
function celebrarLeitura(read){
  const seq=sequenciaAtual(read);
  const marco=MARCOS.includes(read.length)?read.length:null;
  const msg=marco?`🏅 Marco alcançado: ${marco} dias de leitura! Glória a Deus pela sua constância!`
                 :ENCORAJAMENTOS[read.length%ENCORAJAMENTOS.length];

  const box=$('#celebracao');
  box.hidden=false;
  box.innerHTML=`<p class="celebracao-msg">${esc(msg)}</p>
    <p class="celebracao-progresso">${read.length} de 365 dias lidos (${Math.round(read.length/365*100)}%)${seq>=2?` · 🔥 ${seq} dias seguidos`:''}</p>
    <div class="controles celebracao-acoes">
      <button id="celebracao-compartilhar" class="primario" type="button">Compartilhar leitura no WhatsApp</button>
      <button id="celebracao-fechar" type="button">Fechar</button>
    </div>`;
  box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  $('#celebracao-fechar').onclick=()=>{box.hidden=true;};
  $('#celebracao-compartilhar').onclick=async()=>{
    const btn=$('#celebracao-compartilhar'); btn.disabled=true; btn.textContent='Preparando mensagem…';
    try{
      const texto=await mensagemLeituraDia(read,seq);
      if(navigator.share){await navigator.share({title:'Caminhada Bíblica IPVP 2027',text:texto});}
      else window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener');
    }catch(e){
      if(!e||e.name!=='AbortError')alert('Não foi possível preparar o compartilhamento. Confira a internet e tente de novo.');
    }finally{btn.disabled=false;btn.textContent='Compartilhar leitura no WhatsApp';}
  };
  atualizarSequencia(); atualizarCardInicial();
  if(read.length>=365){
    const btn=document.createElement('button');btn.type='button';btn.className='primario';
    btn.textContent='🏅 Plano concluído — escolher novo plano';
    btn.onclick=()=>pararPlanoAtual();
    box.querySelector('.celebracao-acoes').appendChild(btn);
  }
}

// ---------- Versículo para memorizar da semana ----------
async function renderMemorizar(){
  const box=$('#conteudo-memorizar'); if(!box)return;
  const base=new Date((currentDate||todayStr())+'T12:00:00');
  const segunda=new Date(base); segunda.setDate(base.getDate()-((base.getDay()+6)%7));
  const chave=segunda.toISOString().slice(0,10);
  const diaSemana=ANNUAL.find(d=>d.date===chave)||ANNUAL[0];
  const p=parseRef(diaSemana.ntReference);
  if(!p){box.innerHTML='<p>Versículo da semana em breve.</p>';return;}
  let texto='';
  try{const vs=await chapter(p.book.nr,p.c1);const v=vs.find(x=>x.verse===p.v1);texto=v?v.text.trim():'';}catch(e){}
  const ref=`${p.book.name} ${p.c1}.${p.v1}`;
  if(!texto){box.innerHTML=`<p>Leia e memorize <strong>${esc(ref)}</strong> (abra a Bíblia para leitura).</p>`;return;}
  const palavras=texto.split(/\s+/);
  box.innerHTML=`<p class="memorizar-ref">Semana de ${segunda.getDate()} de ${MESES[segunda.getMonth()]} · <strong>${esc(ref)}</strong> (Bíblia Livre)</p>
    <p class="memorizar-texto">${palavras.map(w=>`<button type="button" class="palavra" data-palavra="${esc(w)}">${esc(w)}</button>`).join(' ')}</p>
    <p class="galeria-dica">Toque em “Esconder palavras” e tente recitar. Toque numa palavra escondida para revelá-la.</p>
    <div class="controles">
      <button id="mem-esconder" class="primario" type="button">Esconder palavras</button>
      <button id="mem-mostrar" type="button">Mostrar tudo</button>
      <a class="botao" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`🧠 Versículo para memorizar esta semana:\n“${texto}” — ${ref}\n\n${ASSINATURA}`)}">Compartilhar no WhatsApp</a>
    </div>`;
  const botoes=$$('#conteudo-memorizar .palavra');
  botoes.forEach(b=>b.onclick=()=>{if(b.classList.contains('oculta')){b.classList.remove('oculta');b.textContent=b.dataset.palavra;}});
  let nivel=0;
  $('#mem-esconder').onclick=()=>{
    nivel=Math.min(nivel+1,3);
    botoes.forEach((b,i)=>{
      const esconder=nivel===3||(nivel===1&&i%3===2)||(nivel===2&&i%2===1);
      if(esconder){b.classList.add('oculta');b.textContent='•••';}
    });
    $('#mem-esconder').textContent=nivel>=3?'Tudo escondido — tente recitar!':'Esconder mais palavras';
  };
  $('#mem-mostrar').onclick=()=>{nivel=0;botoes.forEach(b=>{b.classList.remove('oculta');b.textContent=b.dataset.palavra;});$('#mem-esconder').textContent='Esconder palavras';};
}

// ---------- Pergunta de reflexão do dia ----------
const REFLEXOES=[
  'O que esta leitura mostra sobre quem Deus é?',
  'Onde você vê Jesus apontado nesta leitura?',
  'Que verdade de hoje você quer guardar no coração?',
  'O que esta leitura pede para você mudar ou praticar hoje?',
  'Por quem você pode orar a partir do que leu hoje?',
  'Que motivo de gratidão esta leitura despertou em você?',
  'Com quem você pode compartilhar uma palavra desta leitura hoje?'
];
function renderReflexao(){
  const box=$('#conteudo-reflexao'); if(!box)return;
  const dia=ANNUAL.find(d=>d.date===(currentDate||todayStr()))||ANNUAL[0];
  const pergunta=REFLEXOES[(dia.day-1)%REFLEXOES.length];
  const b=bookByName(dia.bookNames[0]);
  const texto=`💬 Reflexão da leitura de hoje (${dia.atReference} · ${dia.ntReference}):\n${pergunta}\n\nConverse em família e ore juntos. 🙏\n\n${ASSINATURA}`;
  box.innerHTML=`<p class="reflexao-pergunta">${esc(pergunta)}</p>
    ${b?`<p>Lembre-se: <strong>${esc(b.name)}</strong> fala de ${esc(b.theme)}.</p>`:''}
    <div class="controles">
      <a class="botao primario" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto)}">Compartilhar em família no WhatsApp</a>
      <button id="reflexao-copiar" type="button">Copiar pergunta</button>
    </div>`;
  $('#reflexao-copiar').onclick=async()=>{
    await navigator.clipboard.writeText(texto);
    $('#reflexao-copiar').textContent='Copiado ✓';
    setTimeout(()=>$('#reflexao-copiar').textContent='Copiar pergunta',2000);
  };
}

// ---------- Busca rápida única: referência, hino ou aniversariante ----------
$('#busca-unica-form').onsubmit=async e=>{
  e.preventDefault();
  const q=$('#busca-unica-input').value.trim();
  const msg=$('#busca-unica-msg');
  const mostrarMsg=t=>{msg.hidden=!t;msg.textContent=t||'';};
  if(!q){mostrarMsg('Digite uma referência (João 3.16), um hino (243 ou Noite de Paz) ou o nome de um aniversariante.');return;}
  // 1) Referência bíblica
  const p=parseRef(q);
  if(p&&p.c1<=p.book.chapters){
    mostrarMsg('');
    abrirBloco('livre',true);
    showChapter(p.book.nr,p.c1,p.singleVerse?p.v1:null);
    return;
  }
  // 2) Hino por número ou nome exato (carrega o hinário sob demanda)
  const qn=norm(q);
  mostrarMsg('Buscando…');
  try{await carregarHinos();}catch(err){mostrarMsg(err.message);return;}
  mostrarMsg('');
  const hinoExato=HYMNS.find(h=>h.number.toLowerCase()===qn||norm(h.title)===qn);
  if(hinoExato){
    mostrarMsg('');
    abrirBloco('hinario',true);
    mostrarHino(hinoExato.number);
    return;
  }
  // 3) Aniversariante pelo nome
  const anivers=BIRTHDAYS.filter(a=>norm(a.name).includes(qn));
  if(anivers.length){
    mostrarMsg('');
    abrirBloco('aniversariantes',true);
    $('#mes-aniversariantes').value=anivers[0].month;
    renderBirthdays();
    $('#lista-aniversariantes').innerHTML='<ul>'+anivers.map(linhaAniversariante).join('')+'</ul>';
    return;
  }
  // 4) Hino por palavra da letra/tema
  const hinos=buscarHinos(q,'');
  if(hinos.length){
    mostrarMsg('');
    abrirBloco('hinario',true);
    $('#busca-hino').value=q;
    mostrarResultadosHinos(hinos,q);
    return;
  }
  mostrarMsg(`Não encontrei “${q}”. Tente: João 3.16 · 243 · Noite de Paz · nome do aniversariante.`);
};

// Atalho flutuante só quando útil: rolou, leitura fechada e ainda não leu hoje
window.addEventListener('scroll',()=>{
  const lidoHoje=store.get('lidos:anual',[]).includes(todayStr());
  if(lidoHoje||!$('#leitura-aberta').hidden)$('#atalho-leitura').hidden=true;
},{passive:true});

// Preenche memorizar/reflexão e sequência ao abrir
renderMemorizar();
renderReflexao();
atualizarSequencia();

// ---------- Documentos confessionais (carregamento leve, sob demanda) ----------
let _confCarregando=null, _confFonte=1;
function carregarConfessionais(){
  if(window.CONFESSIONAIS)return Promise.resolve(window.CONFESSIONAIS);
  if(!_confCarregando)_confCarregando=new Promise((res,rej)=>{
    const s=document.createElement('script');
    s.src='confessionais.js?v=20270102-leitura-refinada3';
    s.onload=()=>res(window.CONFESSIONAIS);
    s.onerror=()=>rej(new Error('Não foi possível carregar os documentos. Confira a internet e tente de novo.'));
    document.head.appendChild(s);
  });
  return _confCarregando;
}
function confTrecho(texto,termos){
  const n=norm(texto); let i=-1;
  for(const t of termos){i=n.indexOf(t); if(i>=0)break;}
  if(i<0)return esc(texto.slice(0,180))+'…';
  const ini=Math.max(0,i-70), fim=Math.min(texto.length,i+150);
  return (ini>0?'…':'')+esc(texto.slice(ini,fim))+(fim<texto.length?'…':'');
}
async function buscarConfessionais(q){
  const box=$('#resultados-conf'); if(!box)return;
  const termos=norm(q).split(/\s+/).filter(t=>t.length>1);
  if(!termos.length){box.innerHTML='';return;}
  box.innerHTML='<p>Buscando…</p>';
  let docs; try{docs=await carregarConfessionais();}catch(e){box.innerHTML='<p>'+esc(e.message)+'</p>';return;}
  const achados=[];
  docs.forEach((d,di)=>d.unidades.forEach((u,ui)=>{
    const alvo=norm(u[0]+' '+u[1]);
    if(termos.every(t=>alvo.includes(t)))achados.push({di,ui,score:termos.reduce((a,t)=>a+(norm(u[0]).includes(t)?3:0)+(norm(d.titulo).includes(t)?2:0),0)});
  }));
  achados.sort((a,b)=>b.score-a.score);
  if(!achados.length){box.innerHTML='<p>Nenhum resultado para “'+esc(q)+'”. Tente outra palavra, ex.: batismo, disciplina, sábado.</p>';return;}
  box.innerHTML='<p><strong>'+achados.length+' resultado(s)</strong> — toque para abrir no ponto:</p>'+achados.slice(0,60).map(a=>{
    const d=docs[a.di],u=d.unidades[a.ui];
    return '<button class="conf-resultado" type="button" data-conf-doc="'+a.di+'" data-conf-unidade="'+a.ui+'"><strong>'+esc(d.titulo)+'</strong><span>'+esc(u[0])+'</span><small>'+confTrecho(u[1],termos)+'</small></button>';
  }).join('')+(achados.length>60?'<p>Mostrando os 60 primeiros. Refine a busca com outra palavra.</p>':'');
  $$('#resultados-conf [data-conf-doc]').forEach(b=>b.onclick=()=>mostrarConf(+b.dataset.confDoc,+b.dataset.confUnidade));
}
async function mostrarListaConf(){
  const box=$('#lista-conf'); if(!box||box.dataset.pronto)return;
  let docs; try{docs=await carregarConfessionais();}catch(e){box.innerHTML='<p>'+esc(e.message)+'</p>';return;}
  box.dataset.pronto='1';
  box.innerHTML=docs.map((d,i)=>'<button class="conf-doc" type="button" data-conf-lista="'+i+'"><span>'+esc(d.titulo)+'</span><span>⟶</span></button>').join('');
  $$('#lista-conf [data-conf-lista]').forEach(b=>b.onclick=()=>mostrarConf(+b.dataset.confLista,0));
}
async function mostrarConf(di,ui){
  const docs=await carregarConfessionais();
  const d=docs[di]; if(!d)return;
  $('#resultados-conf').innerHTML='';
  const box=$('#conteudo-conf');
  const opcoes=d.unidades.map((u,i)=>'<option value="'+i+'"'+(i===ui?' selected':'')+'>'+esc(u[0].slice(0,90))+'</option>').join('');
  box.innerHTML='<div class="controles"><button type="button" data-conf-voltar>← Voltar à busca</button>'
    +'<button type="button" data-conf-fonte="-1" aria-label="Diminuir a fonte">A−</button>'
    +'<button type="button" data-conf-fonte="1" aria-label="Aumentar a fonte">A+</button>'
    +'<button type="button" data-conf-fechar>Fechar</button></div>'
    +'<h3>'+esc(d.titulo)+'</h3><p class="credito">'+esc(d.fonte)+'</p>'
    +'<div class="controles"><select id="conf-unidade" aria-label="Capítulo, pergunta ou artigo">'+opcoes+'</select></div>'
    +'<div id="conf-texto" style="font-size:'+_confFonte+'rem"></div>'
    +'<div class="controles"><button type="button" data-conf-nav="-1">← Anterior</button>'
    +'<button type="button" data-conf-copiar>Copiar trecho</button>'
    +'<button type="button" data-conf-nav="1">Seguinte →</button></div>';
  const render=i=>{
    ui=Math.max(0,Math.min(d.unidades.length-1,i));
    $('#conf-unidade').value=ui;
    $('#conf-texto').innerHTML='<h4>'+esc(d.unidades[ui][0])+'</h4>'+d.unidades[ui][1].split('\n\n').map(p=>'<p>'+esc(p)+'</p>').join('');
  };
  render(ui);
  $('#conf-unidade').onchange=e=>render(+e.target.value);
  box.querySelector('[data-conf-voltar]').onclick=()=>{box.innerHTML='';$('#confessionais').scrollIntoView({behavior:'smooth'});};
  box.querySelector('[data-conf-fechar]').onclick=()=>{box.innerHTML='';voltarUm('bloco:confessionais');$('#confessionais').scrollIntoView({behavior:'smooth'});};
  box.querySelectorAll('[data-conf-nav]').forEach(b=>b.onclick=()=>{render(ui+ +b.dataset.confNav);box.scrollIntoView({behavior:'smooth'});});
  box.querySelectorAll('[data-conf-fonte]').forEach(b=>b.onclick=()=>{_confFonte=Math.max(.85,Math.min(1.4,_confFonte+ +b.dataset.confFonte*.1));$('#conf-texto').style.fontSize=_confFonte+'rem';});
  box.querySelector('[data-conf-copiar]').onclick=async e=>{
    const txt=d.titulo+' — '+d.unidades[ui][0]+'\n\n'+d.unidades[ui][1];
    try{await navigator.clipboard.writeText(txt);e.target.textContent='Copiado!';}catch(_){e.target.textContent='Não foi possível copiar';}
    setTimeout(()=>e.target.textContent='Copiar trecho',2000);
  };
  box.scrollIntoView({behavior:'smooth'});
}
(function(){
  const form=$('#busca-conf-form'); if(!form)return;
  form.onsubmit=e=>{e.preventDefault();buscarConfessionais($('#busca-conf').value);};
  const sec=$('#confessionais');
  const cabeca=sec&&sec.querySelector('.bloco-cabeca');
  if(cabeca)cabeca.addEventListener('click',()=>mostrarListaConf());
  $$('[data-ir="confessionais"]').forEach(b=>b.addEventListener('click',()=>mostrarListaConf()));
})();

// ---------- Barra inferior, planos, minha caminhada e textos salvos ----------
// (pedido de Fredson 2026-12-24; tudo guardado no aparelho, sem conta)
function _barraProgresso(lidos,total){
  const pct=total?Math.min(100,Math.round(lidos/total*100)):0;
  return `<div class="barra-progresso" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${lidos}"><i style="width:${pct}%"></i></div>`;
}
function _melhorSequencia(read){
  const dias=[...new Set(read)].sort(); let melhor=0,atual=0,anterior=null;
  for(const d of dias){
    const t=new Date(d+'T12:00:00').getTime();
    atual=(anterior!==null&&t-anterior===86400000)?atual+1:1;
    if(atual>melhor)melhor=atual;
    anterior=t;
  }
  return melhor;
}
function _planosEmAndamento(){
  const lista=[];
  const anual=store.get('lidos:anual',[]);
  if(anual.length)lista.push({id:'anual',title:'Plano anual 2027',days:365,lidos:anual.length});
  for(const p of ALTPLANS){
    const lidos=store.get('lidos:'+p.id,[]).length;
    if(lidos)lista.push({id:p.id,title:p.title,days:p.days,lidos});
  }
  return lista;
}
function renderMinhaCaminhada(){
  const box=$('#conteudo-minha-caminhada'); if(!box)return;
  const read=store.get('lidos:anual',[]);
  const seq=sequenciaAtual(read), melhor=_melhorSequencia(read);
  const salvos=store.get('salvos',[]);
  const medalhas=MARCOS.map(m=>`<div class="medalha${read.length>=m?' conquistada':''}"><i>🏅</i>${m} dias</div>`).join('');
  const andamento=_planosEmAndamento();
  const planosHtml=andamento.length?andamento.map(p=>`
    <div class="plano"><h3>${esc(p.title)}</h3>
    ${_barraProgresso(p.lidos,p.days)}
    <p class="plano-meta">${p.lidos} de ${p.days} dias lidos (${Math.round(p.lidos/p.days*100)}%)</p>
    <button class="primario" data-abrir-plano="${p.id}" type="button">Continuar lendo</button></div>`).join('')
    :'<p>Quando você marcar “Li hoje”, o seu progresso aparece aqui. Um dia de cada vez. 📖</p>';
  box.innerHTML=`
    <div class="caminhada-numeros">
      <div class="caminhada-numero"><strong>${read.length}</strong><span>dias lidos no plano anual</span></div>
      <div class="caminhada-numero"><strong>${seq} 🔥</strong><span>dias seguidos agora</span></div>
      <div class="caminhada-numero"><strong>${melhor}</strong><span>melhor sequência</span></div>
      <div class="caminhada-numero"><strong>${salvos.length} 🔖</strong><span>textos salvos</span></div>
    </div>
    <h3>Medalhas da caminhada</h3>
    <div class="medalhas">${medalhas}</div>
    <h3>Planos em andamento</h3>
    ${planosHtml}`;
  $$('#conteudo-minha-caminhada [data-abrir-plano]').forEach(b=>b.onclick=()=>{
    if(b.dataset.abrirPlano==='anual'){abrirLeitura();$('#hoje').scrollIntoView({behavior:'smooth'});}
    else{abrirBloco('planos',true);showPlanDay(b.dataset.abrirPlano,store.get('dia:'+b.dataset.abrirPlano,1));}
  });
}
function _textoSalvo(s){return `“${s.texto}”\n— ${s.refs} (Bíblia Livre)`;}
function _todosSalvosTexto(){
  const salvos=store.get('salvos',[]);
  return salvos.map(_textoSalvo).join('\n\n')+'\n\n'+ASSINATURA;
}
function renderSalvos(){
  const box=$('#conteudo-salvos'); if(!box)return;
  const salvos=store.get('salvos',[]);
  if(!salvos.length){
    box.innerHTML='<p>Nenhum texto salvo ainda. Toque num versículo para selecionar e depois em <strong>🔖 Salvar</strong>.</p>';
    return;
  }
  box.innerHTML=`
    <div class="salvos-acoes">
      <button id="salvos-copiar-tudo" class="primario" type="button">Copiar tudo</button>
      <a class="botao" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(_todosSalvosTexto())}">WhatsApp</a>
      <button id="salvos-exportar" type="button">Exportar .txt</button>
    </div>`+
    salvos.map((s,i)=>{
      const data=new Date(s.data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
      return `<div class="salvo">
        <p class="salvo-ref">${esc(s.refs)}</p>
        <p>“${esc(s.texto)}”</p>
        <p class="salvo-data">Salvo em ${data}</p>
        <div class="salvo-acoes">
          <button type="button" data-salvo-copiar="${i}">Copiar</button>
          <a class="botao" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(_textoSalvo(s)+'\n\n'+ASSINATURA)}">WhatsApp</a>
          <button type="button" data-salvo-excluir="${i}">Excluir</button>
        </div></div>`;
    }).join('');
  $('#salvos-copiar-tudo').onclick=async e=>{
    await navigator.clipboard.writeText(_todosSalvosTexto());
    e.target.textContent='Copiado ✓'; setTimeout(()=>e.target.textContent='Copiar tudo',2000);
  };
  $('#salvos-exportar').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([_todosSalvosTexto()],{type:'text/plain;charset=utf-8'}));
    a.download='textos-salvos-caminhada-biblica.txt'; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  };
  $$('#conteudo-salvos [data-salvo-copiar]').forEach(b=>b.onclick=async()=>{
    await navigator.clipboard.writeText(_textoSalvo(store.get('salvos',[])[+b.dataset.salvoCopiar])+'\n\n'+ASSINATURA);
    b.textContent='Copiado ✓'; setTimeout(()=>b.textContent='Copiar',2000);
  });
  $$('#conteudo-salvos [data-salvo-excluir]').forEach(b=>b.onclick=()=>{
    const lista=store.get('salvos',[]); lista.splice(+b.dataset.salvoExcluir,1);
    store.set('salvos',lista); renderSalvos(); renderMinhaCaminhada();
  });
}
const _btnSalvar=$('#salvar');
if(_btnSalvar)_btnSalvar.onclick=()=>{
  const sel=selected(); if(!sel.length)return;
  const item={refs:sel.map(el=>el.dataset.ref).join('; '),
              texto:sel.map(el=>el.dataset.texto).join(' '),
              data:new Date().toISOString()};
  const salvos=store.get('salvos',[]);
  if(!salvos.some(s=>s.refs===item.refs&&s.texto===item.texto)){
    salvos.unshift(item); store.set('salvos',salvos);
  }
  renderSalvos(); renderMinhaCaminhada();
  _btnSalvar.textContent='Salvo ✓'; setTimeout(()=>_btnSalvar.textContent='🔖 Salvar',2000);
};
const _btnVerSalvos=$('#ver-salvos');
if(_btnVerSalvos)_btnVerSalvos.onclick=()=>{renderSalvos();abrirBloco('salvos',true);};
renderMinhaCaminhada(); renderSalvos(); atualizarCardInicial();
const _trocarAnual=$('#trocar-plano-anual'), _pararAnual=$('#parar-plano-anual');
if(_trocarAnual)_trocarAnual.onclick=()=>abrirPlanos();
if(_pararAnual)_pararAnual.onclick=()=>{voltarUm('leitura');pararPlanoAtual();};
// progresso muda ao marcar leitura: atualiza cartões sem recarregar
const _liHoje=$('#li-hoje');
if(_liHoje)_liHoje.addEventListener('click',()=>setTimeout(()=>{renderMinhaCaminhada();renderPlans();},60));
document.addEventListener('click',e=>{
  if(e.target.closest('#plano-li'))setTimeout(()=>{renderMinhaCaminhada();},60);
  const cab=e.target.closest('#minha-caminhada .bloco-cabeca');
  if(cab)renderMinhaCaminhada();
  const cabSalvos=e.target.closest('#salvos .bloco-cabeca');
  if(cabSalvos)renderSalvos();
});
// Barra flutuante inferior: Início · Plano · Bíblia · Hinário · Busca
function _navAtivo(nome,manual){
  // toque/função de abrir manda na marcação; o observador de rolagem não
  // pode reverter nos instantes seguintes (era o atraso Plano→Bíblia/Início)
  if(manual)window._navManualAte=Date.now()+1500;
  $$('#nav-inferior [data-nav]').forEach(b=>b.classList.toggle('ativo',b.dataset.nav===nome));
}
function marcarNav(nome){_navAtivo(nome,true);}
// Delegação no document: funciona mesmo se a barra for movida no HTML
// (a causa do defeito era a barra estar DEPOIS dos <script>: o onclick
// era ligado numa lista vazia e nenhum toque respondia).
document.addEventListener('click',e=>{
  const b=e.target.closest('#nav-inferior [data-nav]'); if(!b)return;
  const alvo=b.dataset.nav; marcarNav(alvo);
  if(alvo==='inicio')window.scrollTo({top:0,behavior:'smooth'});
  else if(alvo==='plano'){window._leituraAbertaTipo=null;renderPlans();abrirBloco('planos',true);if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();}
  else if(alvo==='biblia'){window._livreAberta=true;window._leituraAbertaTipo='livre';window._contextoAtual='livre';abrirBloco('livre',true);if(typeof atualizarControlesLeitura==='function')setTimeout(atualizarControlesLeitura,350);}
  else if(alvo==='hinario')abrirBloco('hinario',true);
  else if(alvo==='radio')abrirBloco('radio-louvores',true);
  else if(alvo==='busca'){
    const alvoBusca=$('#busca-unica'); if(!alvoBusca)return;
    alvoBusca.scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(()=>{const i=$('#busca-unica-input'); if(i)i.focus({preventScroll:true});},650);
  }
});
// item atual acompanha a rolagem
if('IntersectionObserver' in window){
  const mapa={hoje:'inicio',planos:'plano',livre:'biblia',hinario:'hinario','radio-louvores':'radio'};
  const obs=new IntersectionObserver(entradas=>{
    if(Date.now()<(window._navManualAte||0))return;
    for(const e of entradas)if(e.isIntersecting&&mapa[e.target.id]){
      if(document.getElementById('planos')?.classList.contains('aberto')||!document.getElementById('leitura-aberta')?.hidden)_navAtivo('plano');
      else if(document.getElementById('livre')?.classList.contains('aberto'))_navAtivo('biblia');
      else _navAtivo(mapa[e.target.id]);
    }
  },{rootMargin:'-35% 0px -55% 0px'});
  Object.keys(mapa).forEach(id=>{const s=document.getElementById(id); if(s)obs.observe(s);});
}


// ---------- Compartilhar o aplicativo (barras de cima e de baixo + menu) ----------
async function compartilharApp(){
  const dados={title:'Caminhada Bíblica IPVP 2027',
    text:'📖 Vamos ler a Bíblia juntos em 2027! Baixe o aplicativo da IPVP: Bíblia, Hinário Novo Cântico, documentos confessionais, agenda, aniversariantes, plano para ler a Bíblia em um ano, podcasts e Rádio IPB.',
    url:'https://is.gd/ipvp2027app'};
  try{
    if(navigator.share){await navigator.share(dados);return;}
    throw new Error('sem compartilhamento nativo');
  }catch(e){
    if(e&&e.name==='AbortError')return;
    try{await navigator.clipboard.writeText(dados.text+'\n'+dados.url);
      alert('Texto copiado. Cole onde quiser compartilhar.');}
    catch(_){window.open('https://wa.me/?text='+encodeURIComponent(dados.text+'\n'+dados.url),'_blank','noopener');}
  }
}
['compartilhar-app-topo','compartilhar-app-barra','compartilhar-app-menu'].forEach(id=>{
  const b=document.getElementById(id);
  if(b)b.onclick=()=>{fecharMenu();compartilharApp();};
});

// ---------- Podcasts + Nova Rádio IPB + mini player flutuante + tela bloqueada ----------
const _RADIO_IPB={nome:'Nova Rádio IPB',url:'https://sc4s.cdn.upx.com:9000/stream'};
let _atualTitulo='📻 Nova Rádio IPB ao vivo',_atualEhRadio=true;
const _radioAudio=$('#radio-audio'),_radioBtn=$('#radio-play'),
      _radioIcone=$('#radio-icone'),_radioStatus=$('#radio-status'),
      _radioSel=null,_mini=$('#mini-audio'),
      _miniRotulo=$('#mini-audio-rotulo'),_miniPlay=$('#mini-audio-play'),
      _miniParar=$('#mini-audio-parar');
let _radioTocando=false,_leituraAtiva=null,_episodioUrl='';
// áudio silencioso em loop: registra o app como reprodução de mídia para
// aparecerem play/pause na tela bloqueada enquanto a voz lê (melhor esforço:
// alguns celulares ainda pausam a voz com a tela apagada; ao voltar, retoma)
const _silencio=document.createElement('audio');
_silencio.loop=true;_silencio.preload='auto';_silencio.volume=.01;
(function(){
  const taxa=8000,amostras=taxa,buffer=new ArrayBuffer(44+amostras*2),v=new DataView(buffer);
  const txt=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
  txt(0,'RIFF');v.setUint32(4,36+amostras*2,true);txt(8,'WAVEfmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,taxa,true);v.setUint32(28,taxa*2,true);v.setUint16(32,2,true);
  v.setUint16(34,16,true);txt(36,'data');v.setUint32(40,amostras*2,true);
  for(let i=0;i<amostras;i++)v.setInt16(44+i*2,Math.round(Math.sin(i/40)*40),true);
  _silencio.src=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
})();
function _mediaSession(titulo,tocando,alternar,parar){
  try{
    if(!('mediaSession' in navigator))return;
    navigator.mediaSession.metadata=new MediaMetadata({title:titulo,
      artist:'Igreja Presbiteriana de Várzea do Poço-BA',album:'Caminhada Bíblica IPVP 2027',
      artwork:[{src:'app-icon-512.png',sizes:'512x512',type:'image/png'}]});
    navigator.mediaSession.playbackState=tocando?'playing':'paused';
    navigator.mediaSession.setActionHandler('play',alternar);
    navigator.mediaSession.setActionHandler('pause',alternar);
    navigator.mediaSession.setActionHandler('stop',parar);
  }catch(e){}
}
function _desenharMini(){
  if(!_mini)return;
  const leitura=_playersAudio.find(p=>p.emUso&&p.emUso());
  if(_radioTocando||(_radioAudio&&_radioAudio.dataset.ativo==='1'&&_radioAudio.paused&&_radioAudio.src)){
    _mini.hidden=false;_miniRotulo.textContent=_atualTitulo;
    _miniPlay.innerHTML=_radioTocando?_ICONE_PAUSA:_ICONE_PLAY;
  }else if(leitura&&!(typeof _contextoLeitura==='function'&&_contextoLeitura())){
    _mini.hidden=false;_miniRotulo.textContent='Leitura bíblica';
    _miniPlay.innerHTML=leitura.tocando()?_ICONE_PAUSA:_ICONE_PLAY;
  }else _mini.hidden=true;
}
window._audioLeituraMudou=api=>{
  _leituraAtiva=api;
  if(api.emUso()){
    if(_radioTocando)pararRadio(false);
    _silencio.play().catch(()=>{});
    _mediaSession('Leitura bíblica — Caminhada IPVP',api.tocando(),
      ()=>api.alternar(),()=>api.parar());
  }else{_silencio.pause();}
  _desenharMini();
};
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){
    const leitura=_playersAudio.find(p=>p.emUso&&p.emUso());
    if(leitura&&leitura.retomarSeCaiu)setTimeout(()=>leitura.retomarSeCaiu(),350);
    _desenharMini();
  }
});
function _desenharRadio(){
  const radioTocando=_radioTocando&&_atualEhRadio;
  if(_radioIcone)_radioIcone.innerHTML=radioTocando?_ICONE_PAUSA:_ICONE_PLAY;
  if(_radioBtn){
    _radioBtn.classList.toggle('tocando',radioTocando);
    _radioBtn.setAttribute('aria-label',radioTocando?'Pausar a Nova Rádio IPB':'Ouvir a Nova Rádio IPB ao vivo');
  }
  document.querySelectorAll('.pod-episodio').forEach(b=>{
    const atual=!_atualEhRadio&&b.dataset.url===_episodioUrl;
    const icone=b.querySelector('.pilula-icone');
    if(icone)icone.innerHTML=(atual&&_radioTocando)?_ICONE_PAUSA:_ICONE_PLAY;
    b.classList.toggle('tocando',atual&&_radioTocando);
    b.setAttribute('aria-label',(atual&&_radioTocando?'Pausar ':'Ouvir ')+(b.dataset.titulo||'episódio'));
  });
  _desenharMini();
}
async function tocarRadio(){
  if(!_radioAudio)return;
  _playersAudio.forEach(p=>p.parar&&p.parar());
  _silencio.pause();
  _atualEhRadio=true;_atualTitulo='📻 Nova Rádio IPB ao vivo';
  if(_radioStatus)_radioStatus.textContent='Conectando…';
  _radioAudio.dataset.ativo='1';
  _radioAudio.src=_RADIO_IPB.url+'?t='+Date.now();
  try{await _radioAudio.play();
    if(_radioStatus)_radioStatus.textContent='📻 Rádio IPB tocando · toque na pílula para pausar';
  }catch(e){
    if(_radioStatus)_radioStatus.textContent='Não conectou agora. Toque de novo daqui a pouco.';
  }
  _desenharRadio();
}
function pausarRadio(){
  if(_radioAudio)_radioAudio.pause();
  if(_radioStatus)_radioStatus.textContent='Pausado · toque na pílula para continuar';
  _desenharRadio();
}
function pararRadio(limpar=true){
  if(_radioAudio){_radioAudio.pause();if(limpar){_radioAudio.removeAttribute('src');_radioAudio.load();_radioAudio.dataset.ativo='';}}
  _radioTocando=false;
  if(_radioStatus)_radioStatus.textContent='';
  _desenharRadio();
}
if(_radioAudio){
  _radioAudio.addEventListener('playing',()=>{_radioTocando=true;
    _mediaSession(_atualTitulo,true,
      ()=>(_radioTocando&&_atualEhRadio)?pausarRadio():tocarRadio(),()=>pararRadio());
    _desenharRadio();});
  _radioAudio.addEventListener('pause',()=>{_radioTocando=false;_desenharRadio();});
  _radioAudio.addEventListener('error',()=>{
    if(_radioAudio.dataset.ativo!=='1')return;
    _radioTocando=false;
    if(_radioStatus)_radioStatus.textContent='O áudio não respondeu agora. Toque de novo para tentar.';
    _desenharRadio();
  });
  _radioAudio.addEventListener('ended',()=>{
    if(_atualEhRadio)return;
    _radioTocando=false;
    if(_radioStatus)_radioStatus.textContent='Episódio terminado · escolha outro na lista';
    _desenharRadio();
  });
}
if(_radioBtn)_radioBtn.onclick=()=>(_radioTocando&&_atualEhRadio)?pausarRadio():tocarRadio();
if(_miniPlay)_miniPlay.onclick=()=>{
  if(_radioTocando){pausarRadio();return;}
  const leitura=_playersAudio.find(p=>p.emUso&&p.emUso());
  if(leitura){leitura.alternar();setTimeout(_desenharMini,80);return;}
  if(_radioAudio&&_radioAudio.dataset.ativo==='1'&&_radioAudio.src){_radioAudio.play().catch(()=>{if(_atualEhRadio)tocarRadio();});}
};
if(_miniParar)_miniParar.onclick=()=>{
  pararRadio();_playersAudio.forEach(p=>p.parar&&p.parar());_silencio.pause();_desenharMini();
};
setInterval(_desenharMini,1500);


// ---------- Podcasts: Hernandes Dias Lopes + Augustus Nicodemus ----------
const _PODCASTS=[
  {id:'pod-hernandes',autor:'Hernandes Dias Lopes',feed:'https://anchor.fm/s/98306cc/podcast/rss'},
  {id:'pod-augustus',autor:'Augustus Nicodemus',feed:'https://anchor.fm/s/dc061b98/podcast/rss'}
];
async function tocarEpisodio(titulo,url,autor){
  if(!_radioAudio)return;
  if(!_atualEhRadio&&_episodioUrl===url&&_radioAudio.src){
    if(_radioTocando)pausarRadio();
    else{_radioAudio.play().catch(()=>{});_desenharRadio();}
    return;
  }
  _episodioUrl=url;
  _playersAudio.forEach(p=>p.parar&&p.parar());
  _silencio.pause();
  _atualEhRadio=false;_atualTitulo='🎙️ '+titulo;
  if(_radioStatus)_radioStatus.textContent=autor+' · conectando…';
  _radioAudio.dataset.ativo='1';_radioAudio.src=url;
  try{await _radioAudio.play();
    if(_radioStatus)_radioStatus.textContent='🎙️ '+autor+' tocando · toque no episódio para pausar';
  }catch(e){
    if(_radioStatus)_radioStatus.textContent='Não conectou agora. Toque no episódio de novo.';
  }
  _desenharRadio();
}
function _fmtDataPod(s){
  const d=new Date(s);if(isNaN(d))return'';
  return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});
}
async function carregarPodcast(cfg){
  const caixa=document.getElementById(cfg.id);if(!caixa)return;
  try{
    const r=await fetch(cfg.feed);if(!r.ok)throw new Error(r.status);
    const xml=new DOMParser().parseFromString(await r.text(),'text/xml');
    const itens=[...xml.querySelectorAll('item')].slice(0,8);
    if(!itens.length)throw new Error('sem episódios');
    caixa.innerHTML='';
    itens.forEach(it=>{
      const titulo=(it.querySelector('title')||{}).textContent||'Episódio';
      const enc=it.querySelector('enclosure');
      const url=enc?enc.getAttribute('url'):'';
      const data=_fmtDataPod((it.querySelector('pubDate')||{}).textContent||'');
      if(!url)return;
      const b=document.createElement('button');b.type='button';b.className='pilula-audio pod-episodio';
      b.dataset.url=url;b.dataset.titulo=titulo.trim();
      b.innerHTML='<span class="pilula-icone">'+_ICONE_PLAY+'</span><span class="pod-texto"><strong></strong><small></small></span>';
      b.querySelector('strong').textContent=titulo.trim();
      b.querySelector('small').textContent=data||cfg.autor;
      b.onclick=()=>tocarEpisodio(titulo.trim(),url,cfg.autor);
      caixa.appendChild(b);
    });
    if(!caixa.children.length)throw new Error('sem áudio');
  }catch(e){
    caixa.dataset.carregado='';
    caixa.innerHTML='';
    const b=document.createElement('button');b.type='button';b.className='pilula-audio pod-episodio';
    b.innerHTML='<span class="pilula-icone">'+_ICONE_PLAY+'</span><span class="pod-texto"><strong>Não carregou agora</strong><small>Toque para tentar de novo</small></span>';
    b.onclick=()=>carregarPodcast(cfg);
    caixa.appendChild(b);
  }
}
// Pílula do podcast: toque para entrar e escolher o episódio (aqui mesmo,
// sem abrir site). Episódios carregam na primeira abertura.
document.querySelectorAll('.pod-cabecalho').forEach(cab=>{
  cab.onclick=()=>{
    const caixa=document.getElementById(cab.dataset.pod);
    if(!caixa)return;
    const abrir=caixa.hidden;
    caixa.hidden=!abrir;
    cab.setAttribute('aria-expanded',abrir?'true':'false');
    cab.classList.toggle('aberto',abrir);
    if(abrir&&!caixa.dataset.carregado){
      caixa.dataset.carregado='1';
      caixa.innerHTML='<p class="radio-nota">Carregando episódios…</p>';
      const cfg=_PODCASTS.find(p=>p.id===cab.dataset.pod);
      if(cfg)carregarPodcast(cfg);
    }
  };
});

// ---------- Leitura completa (02/01/2027) ----------
// Planos visuais, faixa de dias, virar página, play flutuante, painel de
// voz, destaques coloridos salvos, referências em janelinha e versículo
// do dia às 6h (opt-in). Inspirado no funcionamento pedido por Fredson,
// sem copiar identidade/capas/textos de outro aplicativo.
const _playerPlano=criarPlayerAudio('player-plano-','#conteudo-plano');
function pararAudioPlano(){try{_playerPlano.parar();}catch(e){}}
window._planoAtual=window._planoAtual||null;
window._planoDiaAtual=window._planoDiaAtual||1;

const ICONE_VOLUME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zm-2-7.6v2.1a6 6 0 0 1 0 11v2.1a8 8 0 0 0 0-15.2z"/></svg>';
function _dataCurta(d){return d.getDate()+' de '+MESES[d.getMonth()].slice(0,3)+'.';}
function _chipDia(num,dataCurta,lido,atual,aoAbrir){
  const b=document.createElement('button');b.type='button';
  b.className='dia-chip'+(atual?' atual':'')+(lido?' lido':'');
  b.innerHTML=(lido?'<span class="dia-check" aria-hidden="true">✓</span>':'')+'<strong>'+num+'</strong><small>'+esc(dataCurta)+'</small>';
  b.setAttribute('aria-label','Dia '+num+', '+dataCurta+(lido?', lido':''));
  if(atual)b.setAttribute('aria-current','true');
  b.onclick=aoAbrir;
  return b;
}
function configPlanoHtml(o){
  const pct=o.total?Math.round(o.lidos/o.total*100):0;
  const inicio=new Date(2027,0,1), fim=new Date(2027,0,o.total);
  const fmt=d=>d.getDate()+' de '+MESES[d.getMonth()]+' de 2027';
  const lembrete=store.get('notificacao-6h',false);
  return `<div class="config-plano" role="group" aria-label="Configurações do plano">
    <button type="button" class="config-linha" data-config-lembrete><span>Lembrete</span><span class="toggle${lembrete?' ligado':''}" aria-hidden="true"><i></i></span></button>
    <div class="config-progresso"><strong>Dia ${o.dia} de ${o.total} (${pct}%)</strong>
    <div class="config-datas"><span>Data de início<br><b>${fmt(inicio)}</b></span><span>Data do término<br><b>${fmt(fim)}</b></span></div>
    <div class="barra-progresso-fina"><i style="width:${pct}%"></i></div><p>Você está no rumo certo!</p></div>
    <div class="config-acoes"><button type="button" data-config-trocar>Trocar de plano</button><button type="button" class="parar-plano" data-config-parar>Parar o plano</button></div></div>`;
}
function ligarConfigPlano(raiz,acoes){
  if(!raiz)return;
  const l=raiz.querySelector('[data-config-lembrete]');
  if(l)l.onclick=()=>{const b=$('#notificacao-btn');if(b){b.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>b.click(),450);}};
  const t=raiz.querySelector('[data-config-trocar]'); if(t&&acoes.aoTrocar)t.onclick=acoes.aoTrocar;
  const p=raiz.querySelector('[data-config-parar]'); if(p&&acoes.aoParar)p.onclick=acoes.aoParar;
}
function visaoPlanoHtml(o){
  const emDia=o.lidos>=o.dia-1;
  return `<div class="visao-plano">
    <div class="visao-topo"><span>Visão geral</span><button type="button" class="topo-btn" data-visao-config aria-label="Configurações do plano">…</button></div>
    <div class="visao-capa ${o.capaClasse||''}"><strong>${esc(o.titulo)}</strong><small>${esc(o.subtitulo||'')}</small></div>
    <div id="${o.faixaId}" class="faixa-dias" aria-label="Dias do plano"></div>
    <div class="visao-dia"><h3>Dia ${o.dia} de ${o.total}</h3>${emDia?'<span class="selo-em-dia">Em dia!</span>':''}</div>
    <ul class="visao-refs">${o.refs.map(r=>`<li><button type="button" class="ref-check${o.lido?' lido':''}" data-visao-marcar aria-label="${o.lido?'Desmarcar':'Marcar'} leitura como lida">${o.lido?'✓':''}</button><span>${esc(r)}</span></li>`).join('')}</ul>
    <div data-visao-config-caixa></div>
    <button type="button" class="pilula-principal visao-comecar" data-visao-comecar>${o.lido?'Continuar a leitura':'Começar a leitura'} <span aria-hidden="true">⌃</span></button>
  </div>`;
}
function ligarVisaoPlano(raiz,acoes){
  const c=raiz.querySelector('[data-visao-comecar]'); if(c)c.onclick=acoes.aoComecar;
  raiz.querySelectorAll('[data-visao-marcar]').forEach(b=>b.onclick=acoes.aoMarcar);
  const cfg=raiz.querySelector('[data-visao-config]');
  if(cfg)cfg.onclick=()=>{const caixa=raiz.querySelector('[data-visao-config-caixa]');
    caixa.innerHTML=caixa.innerHTML?'':configPlanoHtml(acoes.config||{dia:1,total:1,lidos:0});
    ligarConfigPlano(caixa,acoes);};
}
function renderVisaoAnual(){
  const caixa=$('#visao-anual'); if(!caixa||typeof ANNUAL==='undefined')return;
  const day=ANNUAL.find(d=>d.date===currentDate)||ANNUAL[0];
  const read=store.get('lidos:anual',[]), done=read.includes(day.date);
  caixa.innerHTML=visaoPlanoHtml({titulo:'Leitura bíblica em 1 ano',subtitulo:'Caminhada Bíblica IPVP',dia:day.day,total:365,
    refs:[day.atReference,day.ntReference],lido:done,lidos:read.length,capaClasse:'capa-anual',faixaId:'faixa-dias-visao'});
  renderFaixaDiasAnual();
  ligarVisaoPlano(caixa,{config:{dia:day.day,total:365,lidos:read.length},
    aoComecar:()=>comecarLeituraAnual(),
    aoMarcar:()=>{let r=store.get('lidos:anual',[]);r=r.includes(day.date)?r.filter(x=>x!==day.date):[...r,day.date];store.set('lidos:anual',r);updateAnnualProgress();atualizarResumoLeitura();renderPlans();atualizarCardInicial();renderVisaoAnual();},
    aoTrocar:()=>abrirPlanos(),aoParar:()=>{voltarUm('leitura');pararPlanoAtual();}});
}
function _rolarChipAtual(caixa){
  const atual=caixa&&caixa.querySelector('.dia-chip.atual');
  if(atual)requestAnimationFrame(()=>atual.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'}));
}
function renderFaixaDiasAnual(){
  const caixa=$('#faixa-dias-visao');if(!caixa||typeof ANNUAL==='undefined')return;
  const lidos=store.get('lidos:anual',[]);
  const atual=(ANNUAL.find(d=>d.date===currentDate)||ANNUAL[0]).day;
  caixa.innerHTML='';
  const frag=document.createDocumentFragment();
  for(const d of ANNUAL){
    const [a,m,dia]=d.date.split('-').map(Number);
    frag.appendChild(_chipDia(d.day,_dataCurta(new Date(a,m-1,dia)),lidos.includes(d.date),d.day===atual,()=>showDay(d.date)));
  }
  caixa.appendChild(frag);_rolarChipAtual(caixa);
}
function renderFaixaDiasPlano(plan,dayNum,portions){
  const caixa=$('#faixa-dias-plano');if(!caixa)return;
  const lidos=store.get('lidos:'+plan.id,[]);
  caixa.innerHTML='';
  const frag=document.createDocumentFragment();
  for(let n=1;n<=plan.days;n++){
    frag.appendChild(_chipDia(n,_dataCurta(new Date(2027,0,n)),lidos.includes(n),n===dayNum,()=>showPlanDay(plan.id,n,false)));
  }
  caixa.appendChild(frag);_rolarChipAtual(caixa);
}

// ----- Destaques coloridos salvos no aparelho -----
const _CORES_DESTAQUE={amarelo:'#fff176',verde:'#b9f6ca',azul:'#bbdefb',rosa:'#f8bbd0'};
function _destaques(){return store.get('destaques-versiculos',{});}
function aplicarDestaqueSalvo(el){
  const cor=_destaques()[el.dataset.ref];
  el.classList.remove('destaque-amarelo','destaque-verde','destaque-azul','destaque-rosa');
  if(cor&&_CORES_DESTAQUE[cor]){el.classList.add('destaque-'+cor);el.dataset.destaque=cor;}
  else delete el.dataset.destaque;
}
function _aplicarCorSelecionados(cor){
  const sel=selected();if(!sel.length)return;
  const mapa=_destaques();
  for(const el of sel){if(cor)mapa[el.dataset.ref]=cor;else delete mapa[el.dataset.ref];}
  store.set('destaques-versiculos',mapa);
  sel.forEach(aplicarDestaqueSalvo);
}
$$('.cor-destaque').forEach(b=>b.onclick=()=>_aplicarCorSelecionados(b.dataset.cor));
const _btnSemCor=$('#remover-destaque');if(_btnSemCor)_btnSemCor.onclick=()=>_aplicarCorSelecionados(null);

// ----- Referências paralelas/cruzadas (exemplos conferidos; estrutura p/ dataset aberto) -----
// Chave: referência do versículo. paralelas = mesmo relato; cruzadas = rodapé.
const _REFERENCIAS={
  'Mateus 5.3':{titulo:'A verdadeira felicidade',paralelas:['Lucas 6.20–23']},
  'Mateus 8.1':{titulo:'Jesus cura um homem com lepra',paralelas:['Marcos 1.40–45','Lucas 5.12–16']},
  'Mateus 8.4':{cruzadas:['Levítico 14.1–32']},
  'Mateus 8.5':{titulo:'Jesus cura o servo de um oficial romano',paralelas:['Lucas 7.1–10']},
  'Mateus 8.18':{titulo:'Pessoas que queriam seguir Jesus',paralelas:['Lucas 9.57–62']},
  'João 20.1':{titulo:'O túmulo vazio',paralelas:['Mateus 28.1–8','Marcos 16.1–8','Lucas 24.1–12']}
};
function adicionarSimboloRef(el){
  let dados;try{dados=_REFERENCIAS[el.dataset.ref];}catch(e){return;}
  if(!dados||el.querySelector('.ref-simbolo'))return;
  const b=document.createElement('button');
  b.type='button';b.className='ref-simbolo';b.textContent='ⓘ';
  b.setAttribute('aria-label','Ver referências de '+el.dataset.ref);
  b.onclick=e=>{e.stopPropagation();abrirReferencias(el.dataset.ref,el.dataset.texto);};
  el.appendChild(document.createTextNode(' '));el.appendChild(b);
}
function adicionarParalelas(){
  $$('.versiculo').forEach(el=>{
    let dados;try{dados=_REFERENCIAS[el.dataset.ref];}catch(e){return;}
    if(!dados||!dados.paralelas||el.previousElementSibling?.classList.contains('paralelas'))return;
    const div=document.createElement('div');div.className='paralelas';
    if(dados.titulo){const h=document.createElement('strong');h.textContent=dados.titulo;div.appendChild(h);}
    const linha=document.createElement('span');
    dados.paralelas.forEach((ref,i)=>{
      if(i)linha.appendChild(document.createTextNode('; '));
      const b=document.createElement('button');b.type='button';b.className='ref-link';b.textContent=ref;
      b.onclick=()=>abrirReferencias(el.dataset.ref,el.dataset.texto,ref);
      linha.appendChild(b);
    });
    div.appendChild(linha);
    el.parentNode.insertBefore(div,el);
  });
}
async function _textoRef(ref){
  const limpa=ref.replace('–','-');
  try{return await portionText(limpa);}catch(e){return 'Não foi possível carregar agora. Confira a internet e tente de novo.';}
}
async function abrirReferencias(ref,texto,abrirDireto){
  const fundo=$('#ref-fundo'),corpo=$('#ref-corpo'),titulo=$('#ref-titulo');
  if(!fundo)return;
  const dados=_REFERENCIAS[ref]||{};
  titulo.textContent=ref;
  fundo.hidden=false;document.body.classList.add('ref-aberta');
  const refs=[...(dados.paralelas||[]),...(dados.cruzadas||[])];
  corpo.innerHTML='<p class="ref-texto">“'+esc(texto||'')+'”</p>'+
    (dados.titulo?'<p class="ref-subtitulo">'+esc(dados.titulo)+'</p>':'')+
    (refs.length?'<p class="ref-rotulo">Referências relacionadas</p><div class="ref-lista">'+
      refs.map(r=>'<button type="button" class="ref-link" data-ref-alvo="'+esc(r)+'">'+esc(r)+'</button>').join('')+'</div>'
      :'<p>Ainda não há referências ligadas a este versículo nesta versão.</p>')+
    '<div id="ref-alvo" class="ref-alvo" hidden></div>'+
    '<p class="ref-credito">Texto aberto: Bíblia Livre. Referências: estrutura para dados abertos licenciados; exemplos conferidos.</p>';
  const mostrar=async alvoRef=>{
    const alvo=$('#ref-alvo');if(!alvo)return;
    alvo.hidden=false;alvo.innerHTML='<strong>'+esc(alvoRef)+'</strong><p>Carregando…</p>';
    const t=await _textoRef(alvoRef);
    alvo.innerHTML='<strong>'+esc(alvoRef)+' (Bíblia Livre)</strong><pre>'+esc(t)+'</pre>';
    alvo.scrollIntoView({behavior:'smooth',block:'nearest'});
  };
  corpo.querySelectorAll('[data-ref-alvo]').forEach(b=>b.onclick=()=>mostrar(b.dataset.refAlvo));
  if(abrirDireto)mostrar(abrirDireto);
  const fechar=$('#ref-fechar');if(fechar)fechar.focus();
}
function fecharReferencias(){
  const fundo=$('#ref-fundo');if(fundo)fundo.hidden=true;
  document.body.classList.remove('ref-aberta');
}
const _refFundo=$('#ref-fundo');
if(_refFundo)_refFundo.addEventListener('click',e=>{if(e.target===_refFundo)fecharReferencias();});
const _refFechar=$('#ref-fechar');if(_refFechar)_refFechar.onclick=fecharReferencias;
document.addEventListener('keydown',e=>{if(e.key==='Escape')fecharReferencias();});

// ----- Painel de áudio (volume) + temporizador -----
const _playersPorPrefixo={'player-dia':_playerDia,'player-livre':_playerLivre,'player-plano':_playerPlano};
function _playerEl(prefixo){const b=document.getElementById(prefixo+'-play');return b?b.closest('.player'):null;}
function abrirPainelAudio(prefixo,titulo){
  const caixa=_playerEl(prefixo);if(!caixa)return;
  const t=document.getElementById(prefixo+'-titulo');if(t&&titulo)t.textContent=titulo;
  caixa.classList.add('painel-aberto');
  document.body.classList.add('painel-audio-aberto');
  caixa.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function fecharPainelAudio(prefixo){
  const caixa=_playerEl(prefixo);if(caixa)caixa.classList.remove('painel-aberto');
  if(!document.querySelector('.player.painel-aberto'))document.body.classList.remove('painel-audio-aberto');
  if(typeof atualizarControlesLeitura==='function')atualizarControlesLeitura();
}
const _volDia=$('#volume-dia');if(_volDia)_volDia.onclick=()=>abrirPainelAudio('player-dia','Ouvir a leitura do dia');
const _volLivre=$('#volume-livre');if(_volLivre)_volLivre.onclick=()=>{
  const b=BOOKS.find(x=>x.nr===+$('#livro').value);
  abrirPainelAudio('player-livre','Ouvir '+(b?b.name+' '+$('#capitulo').value:'a Bíblia'));
};
const _volPlano=$('#volume-plano');if(_volPlano)_volPlano.onclick=()=>{
  const p=ALTPLANS.find(x=>x.id===window._planoAtual);
  abrirPainelAudio('player-plano',p?('Ouvir '+p.title+' — dia '+window._planoDiaAtual):'Ouvir a leitura do plano');
};
$$('[data-esconder-player]').forEach(b=>b.onclick=()=>fecharPainelAudio(b.dataset.esconderPlayer));
for(const [prefixo,player] of Object.entries(_playersPorPrefixo)){
  const sel=document.getElementById(prefixo+'-timer');if(!sel)continue;
  let timer=null;
  sel.onchange=()=>{
    if(timer)clearTimeout(timer);
    const min=+sel.value;
    if(min>0)timer=setTimeout(()=>{if(player.tocando&&player.tocando())player.pausar();sel.value='0';},min*60000);
  };
}

// ----- Controles flutuantes: ‹ play › + gesto lateral -----
function _contextoLeitura(){
  const visivel=el=>{if(!el)return false;const r=el.getBoundingClientRect();return r.bottom>90&&r.top<window.innerHeight-70;};
  if(window._leituraAbertaTipo==='livre'&&$('#conteudo-livre')?.querySelector('.porcao')&&visivel($('#livre')))
    return{tipo:'livre',player:_playerLivre,conteudo:$('#conteudo-livre')};
  if(window._leituraAbertaTipo==='plano'&&window._planoAtual&&$('#conteudo-plano')?.querySelector('.porcao')&&visivel($('#conteudo-plano')))
    return{tipo:'plano',player:_playerPlano,conteudo:$('#conteudo-plano')};
  const aberta=$('#leitura-aberta'),anual=$('#anual-leitura');
  if(window._leituraAbertaTipo==='anual'&&aberta&&!aberta.hidden&&anual&&!anual.hidden&&$('#conteudo-dia')?.querySelector('.porcao')&&visivel(aberta))
    return{tipo:'anual',player:_playerDia,conteudo:$('#conteudo-dia')};
  return null;
}
function atualizarControlesLeitura(){
  const barra=$('#controles-leitura');if(!barra)return;
  const ctx=_contextoLeitura();
  const tocando=ctx&&ctx.player.tocando&&ctx.player.tocando();
  const pausado=ctx&&ctx.player.pausado&&ctx.player.pausado();
  barra.hidden=!ctx; barra.dataset.tipo=ctx?ctx.tipo:'';
  document.body.classList.toggle('controles-leitura-visiveis',!!ctx);
  if(ctx){const vt=$('#voltar-topo'),at=$('#atalho-leitura');if(vt)vt.hidden=true;if(at)at.hidden=true;}
  const play=$('#leitura-play');
  if(play){play.innerHTML=tocando?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';play.setAttribute('aria-label',tocando?'Pausar a leitura':(pausado?'Continuar a leitura':'Ouvir a leitura'));}
}
function _virarPagina(direcao){
  const ctx=_contextoLeitura();if(!ctx)return;
  if(ctx.tipo==='livre'){shiftChapter(direcao);return;}
  // dentro do dia: avança/volta porção/capítulo; no fim, próximo dia
  const titulos=[...ctx.conteudo.querySelectorAll('.porcao > h3,.porcao > h4')];
  const y=window.scrollY+120;
  const pos=titulos.map(t=>t.getBoundingClientRect().top+window.scrollY);
  if(direcao>0){
    const prox=pos.find(p=>p>y+40);
    if(prox!==undefined){window.scrollTo({top:prox-70,behavior:'smooth'});return;}
  }else{
    const ant=[...pos].reverse().find(p=>p<y-40);
    if(ant!==undefined){window.scrollTo({top:ant-70,behavior:'smooth'});return;}
  }
  if(ctx.tipo==='anual')shiftDay(direcao);
  else if(window._planoAtual)showPlanDay(window._planoAtual,window._planoDiaAtual+direcao,true);
}
const _btnAnt=$('#leitura-anterior'),_btnSeg=$('#leitura-seguinte'),_btnPlayFlut=$('#leitura-play');
if(_btnAnt)_btnAnt.onclick=()=>_virarPagina(-1);
if(_btnSeg)_btnSeg.onclick=()=>_virarPagina(1);
if(_btnPlayFlut)_btnPlayFlut.onclick=()=>{
  const ctx=_contextoLeitura();if(!ctx)return;
  if(ctx.tipo==='plano'){const p=ALTPLANS.find(x=>x.id===window._planoAtual);
    const t=$('#player-plano-titulo');if(t&&p)t.textContent='Ouvir '+p.title+' — dia '+window._planoDiaAtual;}
  ctx.player.alternar();setTimeout(atualizarControlesLeitura,80);
};
window._audioLeituraMudou=(()=>{const anterior=window._audioLeituraMudou;return api=>{
  if(anterior)anterior(api);atualizarControlesLeitura();
};})();
let _toqueX=null,_toqueY=null;
document.addEventListener('touchstart',e=>{
  if(e.target.closest('.faixa-dias,.player,.barra,.nav-inferior,.ref-caixa,select,input,button')){_toqueX=null;return;}
  const t=e.changedTouches[0];_toqueX=t.clientX;_toqueY=t.clientY;
},{passive:true});
document.addEventListener('touchend',e=>{
  if(_toqueX===null)return;
  const t=e.changedTouches[0],dx=t.clientX-_toqueX,dy=t.clientY-_toqueY;
  _toqueX=null;
  if(Math.abs(dx)>80&&Math.abs(dy)<55&&_contextoLeitura())_virarPagina(dx<0?1:-1);
},{passive:true});
window.addEventListener('scroll',()=>atualizarControlesLeitura(),{passive:true});
setInterval(atualizarControlesLeitura,1500);
atualizarControlesLeitura();

// ----- Notificação: versículo do dia às 6h (opt-in) -----
const _VERSICULOS_DIA=['Salmos 118.24','Mateus 6.33','João 14.6','Filipenses 4.13','Romanos 8.28','Salmos 46.1','Isaías 41.10','Provérbios 3.5','João 3.16','Hebreus 11.1','Salmos 19.14','Mateus 11.28','Romanos 15.13','Salmos 121.1-2','Josué 1.9','2 Coríntios 4.16','Lamentações 3.22-23','Salmos 23.1','João 8.12','Gálatas 5.22-23','Efésios 2.8','Salmos 90.12','Mateus 5.16','Romanos 12.2','Salmos 37.5','Isaías 40.31','João 15.5','Filipenses 4.6-7','Salmos 34.8','1 Coríntios 16.14','Apocalipse 21.5'];
function versiculoDoDiaRef(){
  const agora=new Date(),ini=new Date(agora.getFullYear(),0,0);
  return _VERSICULOS_DIA[Math.floor((agora-ini)/86400000)%_VERSICULOS_DIA.length];
}
async function _registroSW(){
  if(!('serviceWorker' in navigator))return null;
  try{return await navigator.serviceWorker.ready;}catch(e){return null;}
}
async function _mostrarVersiculoDia(){
  const reg=await _registroSW();const ref=versiculoDoDiaRef();
  const opcoes={body:'Bom dia! Leia o versículo e continue seu plano de leitura na Caminhada Bíblica IPVP.',
    icon:'app-icon-192.png',badge:'app-icon-192.png',tag:'versiculo-dia',data:{url:'./#hoje'}};
  if(reg&&reg.showNotification)await reg.showNotification('📖 Versículo do dia — '+ref,opcoes);
  else if('Notification' in window&&Notification.permission==='granted')new Notification('📖 Versículo do dia — '+ref,opcoes);
  store.set('notificacao-ultimo-dia',new Date().toISOString().slice(0,10));
}
function _atualizarBotaoNotificacao(){
  const btn=$('#notificacao-btn'),st=$('#notificacao-status');if(!btn)return;
  const suportado='Notification' in window&&'serviceWorker' in navigator;
  const ligado=store.get('notificacao-6h',false);
  if(!suportado){btn.disabled=true;btn.textContent='🔔 Notificação não suportada neste aparelho';
    if(st)st.textContent='Use o lembrete da agenda abaixo: ele avisa todos os dias no horário escolhido.';return;}
  if(Notification.permission==='denied'){btn.textContent='🔔 Notificações bloqueadas no celular';
    if(st)st.textContent='Para ativar, permita notificações deste aplicativo nas configurações do celular. O lembrete da agenda abaixo continua valendo.';return;}
  btn.textContent=ligado&&Notification.permission==='granted'?'🔔 Versículo do dia às 6h: ativado — tocar para desligar':'🔔 Ativar versículo do dia às 6h';
  if(st)st.textContent=ligado&&Notification.permission==='granted'
    ?'Ativado neste aparelho. Amanhã às 6h chega o versículo do dia com convite para ler seu plano (onde o aparelho permite aviso com o app fechado).'
    :'Toque para ativar. O celular pede permissão uma vez; sem permissão, nenhum aplicativo pode avisar.';
}
async function _agendarNotificacaoLocal(){
  if(!store.get('notificacao-6h',false)||!('Notification' in window)||Notification.permission!=='granted')return;
  const reg=await _registroSW();
  // Periodic Background Sync onde o aparelho suporta (principalmente Android instalado)
  try{
    if(reg&&'periodicSync' in reg){
      const status=await navigator.permissions.query({name:'periodic-background-sync'});
      if(status.state==='granted')await reg.periodicSync.register('versiculo-dia',{minInterval:24*60*60*1000});
    }
  }catch(e){}
  // Com o app aberto/em segundo plano recente: confere e agenda as 6h
  const agora=new Date(),hoje=agora.toISOString().slice(0,10);
  if(agora.getHours()>=6&&store.get('notificacao-ultimo-dia','')!==hoje&&store.get('notificacao-ativada-em','')!==hoje){
    await _mostrarVersiculoDia();
  }
  const proxima=new Date(agora);proxima.setHours(6,0,0,0);
  if(proxima<=agora)proxima.setDate(proxima.getDate()+1);
  setTimeout(async()=>{await _mostrarVersiculoDia();_agendarNotificacaoLocal();},Math.min(proxima-agora,2147483647));
}
const _btnNotif=$('#notificacao-btn');
if(_btnNotif)_btnNotif.onclick=async()=>{
  if(!('Notification' in window))return;
  if(store.get('notificacao-6h',false)&&Notification.permission==='granted'){
    store.set('notificacao-6h',false);
    const reg=await _registroSW();
    try{if(reg&&'periodicSync' in reg)await reg.periodicSync.unregister('versiculo-dia');}catch(e){}
    _atualizarBotaoNotificacao();return;
  }
  const permissao=await Notification.requestPermission();
  if(permissao==='granted'){
    store.set('notificacao-6h',true);
    store.set('notificacao-ativada-em',new Date().toISOString().slice(0,10));
    await _agendarNotificacaoLocal();
  }
  _atualizarBotaoNotificacao();
};
_atualizarBotaoNotificacao();
_agendarNotificacaoLocal();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)_agendarNotificacaoLocal();});
if(location.hash==='#hoje'){setTimeout(()=>{abrirCardInicial();},600);}

const _ferrLivre=$('#livre-ferramentas');
function alternarFerramentasLivre(abrir,foco){if(!_ferrLivre)return;_ferrLivre.hidden=abrir===undefined?!_ferrLivre.hidden:!abrir;if(!_ferrLivre.hidden&&foco){const i=$('#busca');if(i)setTimeout(()=>i.focus({preventScroll:true}),80);}}
const _buscaLivreBtn=$('#busca-livre-btn');if(_buscaLivreBtn)_buscaLivreBtn.onclick=()=>alternarFerramentasLivre(true,true);
const _livreRefBtn=$('#livre-ref');if(_livreRefBtn)_livreRefBtn.onclick=()=>alternarFerramentasLivre();
const _livreMais=$('#livre-mais');if(_livreMais)_livreMais.onclick=()=>alternarFerramentasLivre();
const _fml=$('#fonte-menos-livre'),_fpl=$('#fonte-mais-livre');
if(_fml)_fml.onclick=()=>{const b=$('#fonte-menor');if(b)b.click();};
if(_fpl)_fpl.onclick=()=>{const b=$('#fonte-maior');if(b)b.click();};
