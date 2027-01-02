'use strict';
// Service worker da Caminhada Bíblica — versão 20270102-compartilhar-leitura
// Ao publicar uma versão nova: troque a quebra de cache (?v=) nos arquivos E
// esta linha de versão. O navegador percebe o sw.js novo, instala em segundo
// plano, fica esperando, e o app avisa "Nova versão disponível" — ou
// aplica sozinho ao fechar/reabrir, sem prender ninguém na versão velha.
const VERSAO='20270102-compartilhar-leitura';
const CACHE='caminhada-'+VERSAO;
const CACHE_CAPITULOS='caminhada-capitulos-v1'; // capítulos já lidos ficam guardados
const ESSENCIAIS=["./", "index.html", "styles.css?v=20270102-compartilhar-leitura", "data.js?v=20270102-compartilhar-leitura", "series-expositivas.js?v=20270102-compartilhar-leitura", "hymn-videos.js?v=20270102-compartilhar-leitura", "app.js?v=20270102-compartilhar-leitura", "manifest.webmanifest", "app-icon-192.png", "app-icon-512.png", "app-icon-180.png", "foto-principal.jpg", "fundo-areia.png", "fundo-cartao.png", "fundo-creme.png", "fundo-interno.png", "fundo-pagina.png", "fundo-verde.png", "fundo-vidro.png", "fundo-vidro-leve.png", "fundo-vidro-escuro.png", "fundo-escuro-pagina.png", "fundo-escuro-cartao.png", "fundo-escuro-interno.png", "fundo-escuro-destaque.png", "fundo-vidro-preto.png", "fundo-vidro-preto-leve.png", "icone-ampulheta.png", "icone-gmail.png", "icone-hotmail.png", "icone-instagram.png", "icone-localizacao.png", "icone-menu.png", "icone-oracao.png", "icone-seta-topo.png", "icone-whatsapp.png", "logo-ipvp-branca.png", "fotos/lideranca-ipvp-2027.jpg?v=20270102-compartilhar-leitura"];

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
