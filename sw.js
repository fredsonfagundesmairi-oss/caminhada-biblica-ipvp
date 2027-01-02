'use strict';
// Service worker da Caminhada Bíblica — versão 20270102-leitura-refinada3
// Ao publicar uma versão nova: troque a quebra de cache (?v=) nos arquivos E
// esta linha de versão. O navegador percebe o sw.js novo, instala em segundo
// plano, fica esperando, e o app avisa "Nova versão disponível" — ou
// aplica sozinho ao fechar/reabrir, sem prender ninguém na versão velha.
const VERSAO='20270102-leitura-refinada3';
const CACHE='caminhada-'+VERSAO;
const CACHE_CAPITULOS='caminhada-capitulos-v1'; // capítulos já lidos ficam guardados
const ESSENCIAIS=["./", "index.html", "styles.css?v=20270102-leitura-refinada3", "data.js?v=20270102-leitura-refinada3", "series-expositivas.js?v=20270102-leitura-refinada3", "hymn-videos.js?v=20270102-leitura-refinada3", "app.js?v=20270102-leitura-refinada3", "manifest.webmanifest", "app-icon-192.png", "app-icon-512.png", "app-icon-180.png", "foto-principal.jpg?v=20270102-leitura-refinada3", "fundo-areia.png", "fundo-cartao.png", "fundo-creme.png", "fundo-interno.png", "fundo-pagina.png", "fundo-verde.png", "fundo-vidro.png", "fundo-vidro-leve.png", "fundo-vidro-escuro.png", "fundo-escuro-pagina.png", "fundo-escuro-cartao.png", "fundo-escuro-interno.png", "fundo-escuro-destaque.png", "fundo-vidro-preto.png", "fundo-vidro-preto-leve.png", "icone-ampulheta.png", "icone-gmail.png", "icone-hotmail.png", "icone-instagram.png", "icone-localizacao.png", "icone-menu.png", "icone-oracao.png", "icone-seta-topo.png", "icone-whatsapp.png", "logo-ipvp-branca.png", "fotos/lideranca-ipvp-2027.jpg?v=20270102-leitura-refinada3", "fotos/saf-diretoria-2027.jpg?v=20270102-leitura-refinada3", "fotos/conselho-fredson.jpg?v=20270102-leitura-refinada3", "fotos/conselho-elique.jpg?v=20270102-leitura-refinada3", "fotos/conselho-adevaldo.jpg?v=20270102-leitura-refinada3"];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.allSettled(ESSENCIAIS.map(u=>cache.add(u)));
    // NÃO pula a espera sozinho: a versão nova fica "esperando" e o app
    // decide — avisa quem está usando e força ao fechar/reabrir
    // (pedido de Fredson 2026-12-24). Ver bloco atualizacao-pwa no app.js.
  })());
});

// o app pede para aplicar a versão nova (botão "Atualizar agora" ou
// abertura com atualização pendente)
self.addEventListener('message',e=>{
  if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const nomes=await caches.keys();
    await Promise.all(nomes.filter(n=>n!==CACHE&&n!==CACHE_CAPITULOS).map(n=>caches.delete(n)));
    await self.clients.claim();
  })());
});

async function redePrimeiro(req){
  const cache=await caches.open(CACHE);
  try{
    const r=await fetch(req);
    if(r.ok)cache.put('index.html',r.clone());
    return r;
  }catch(e){
    return (await cache.match('index.html'))||(await cache.match('./'))||
      new Response('Sem internet no momento. Abra de novo quando a conexão voltar.',
        {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
}

async function cachePrimeiro(req,cacheNome){
  const cache=await caches.open(cacheNome);
  const guardado=await cache.match(req);
  if(guardado)return guardado;
  const r=await fetch(req);
  if(r.ok||r.type==='opaque')cache.put(req,r.clone());
  return r;
}

async function cacheEAtualiza(req){
  const cache=await caches.open(CACHE);
  const guardado=await cache.match(req);
  const rede=fetch(req).then(r=>{if(r.ok)cache.put(req,r.clone());return r;}).catch(()=>null);
  return guardado||(await rede)||Response.error();
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(req.mode==='navigate'){e.respondWith(redePrimeiro(req));return;}
  // capítulos da Bíblia já lidos: ficam no aparelho para ler sem internet
  if(url.hostname==='api.getbible.net'){e.respondWith(cachePrimeiro(req,CACHE_CAPITULOS));return;}
  if(url.origin===self.location.origin){
    // arquivos com ?v= nunca mudam de conteúdo: cache direto (hinário e
    // confessionais entram aqui quando forem abertos pela primeira vez)
    if(url.searchParams.has('v'))e.respondWith(cachePrimeiro(req,CACHE));
    else e.respondWith(cacheEAtualiza(req));
    return;
  }
  if(url.hostname==='i.ytimg.com')e.respondWith(cacheEAtualiza(req));
});

// ---- Versículo do dia às 6h (opt-in no app) + clique abre a leitura ----
const VERSICULOS_DIA=['Salmos 118.24','Mateus 6.33','João 14.6','Filipenses 4.13','Romanos 8.28','Salmos 46.1','Isaías 41.10','Provérbios 3.5','João 3.16','Hebreus 11.1','Salmos 19.14','Mateus 11.28','Romanos 15.13','Salmos 121.1-2','Josué 1.9','2 Coríntios 4.16','Lamentações 3.22-23','Salmos 23.1','João 8.12','Gálatas 5.22-23','Efésios 2.8','Salmos 90.12','Mateus 5.16','Romanos 12.2','Salmos 37.5','Isaías 40.31','João 15.5','Filipenses 4.6-7','Salmos 34.8','1 Coríntios 16.14','Apocalipse 21.5'];
function versiculoDoDia(){
  const agora=new Date(); const ini=new Date(agora.getFullYear(),0,0);
  const dia=Math.floor((agora-ini)/86400000);
  return VERSICULOS_DIA[dia%VERSICULOS_DIA.length];
}
async function mostrarVersiculoDia(){
  const ref=versiculoDoDia();
  await self.registration.showNotification('📖 Versículo do dia — '+ref,{
    body:'Bom dia! Leia o versículo e continue seu plano de leitura na Caminhada Bíblica IPVP.',
    icon:'app-icon-192.png',badge:'app-icon-192.png',tag:'versiculo-dia',renotify:false,
    data:{url:'./#hoje'}
  });
}
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const destino=(e.notification.data&&e.notification.data.url)||'./#hoje';
  e.waitUntil((async()=>{
    const janelas=await clients.matchAll({type:'window',includeUncontrolled:true});
    for(const j of janelas){ if('focus' in j){ j.focus(); if('navigate' in j)try{await j.navigate(destino);}catch(_){} return; } }
    if(clients.openWindow)await clients.openWindow(destino);
  })());
});
self.addEventListener('push',e=>{
  let dados={}; try{dados=e.data?e.data.json():{};}catch(_){}
  e.waitUntil(self.registration.showNotification(dados.title||('📖 Versículo do dia — '+versiculoDoDia()),{
    body:dados.body||'Bom dia! Continue seu plano de leitura na Caminhada Bíblica IPVP.',
    icon:'app-icon-192.png',badge:'app-icon-192.png',tag:'versiculo-dia',data:{url:dados.url||'./#hoje'}
  }));
});
self.addEventListener('periodicsync',e=>{
  if(e.tag==='versiculo-dia')e.waitUntil((async()=>{
    const agora=new Date(); if(agora.getHours()<6)return;
    const cache=await caches.open('caminhada-notificacoes');
    const chave='mostrado-'+agora.toISOString().slice(0,10);
    if(await cache.match(chave))return;
    await mostrarVersiculoDia();
    await cache.put(chave,new Response('1'));
  })());
});
self.addEventListener('message',e=>{
  if(e.data&&e.data.type==='VERSICULO_DIA_AGORA')e.waitUntil(mostrarVersiculoDia());
});
