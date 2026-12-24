'use strict';
// Exposições por livro da Bíblia — bloco "Exposição do livro" ao final do
// capítulo (Bíblia livre) e das leituras dos planos (anual e alternativos).
// Mapa pela chave com o nome EXATO do livro como está em BOOKS (data.js);
// por isso "Cantares" da fonte entra aqui como "Cântico dos Cânticos".
// Nem tudo é série completa: onde não há série, entra uma exposição
// representativa do livro — daí o título honesto do bloco no site.
// Fonte de cada link indicada no comentário ao fim de cada entrada:
//  - Augustus Nicodemus: canal oficial Augustus Nicodemus / PIPR
//    (séries oficiais; o título é o nome da série). Malaquias ficou fora:
//    só havia URL de espelho, sem URL do YouTube confirmada.
//  - Hernandes Dias Lopes: IPP / Luz para o Caminho / EBD IPP
//    (playlists de série marcadas como série no comentário; as demais são
//    exposição representativa do livro). Ficaram fora, por fonte fraca,
//    não confirmada ou título em inglês: Levítico, Juízes, 2 Samuel, Ester,
//    Oseias, Marcos, Gálatas e 2 Tessalonicenses.
// Total: 71 entradas em 52 livros (23 de Nicodemus, 48 de Hernandes).
// Só entram os links acima; não acrescentar outros sem conferir a fonte.
const SERIES_EXPOSITIVAS={
  "Gênesis":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Gênesis", url:"https://www.youtube.com/playlist?list=PLQ__KBt7xtI9AEeeMu8gGLGDXcl7Qt4mh"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Uma família em crise (Gn 31)", url:"https://www.youtube.com/watch?v=6ysOe0Tko1c"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Êxodo":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Êxodo", url:"https://www.youtube.com/watch?v=lE6ds8_4oYs&list=PLQ__KBt7xtI88XQONmxO3lUJ0iGRPoVPE"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Como Deus usa as suas fraquezas (Êx 3–4)", url:"https://www.youtube.com/watch?v=BPNkk8swChU"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Josué":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Josué", url:"https://www.youtube.com/watch?v=xqkIkVHsa4A&list=PLQHFWORV6JIM"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Chegou a hora de cruzar o seu Jordão (Js 1)", url:"https://www.youtube.com/watch?v=XdylEj1RPZ0"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Rute":[
    {pregador:"Hernandes Dias Lopes", titulo:"Quando falta o pão (Rt 1)", url:"https://www.youtube.com/watch?v=NNZCZ2lVB8s"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Samuel":[
    {pregador:"Hernandes Dias Lopes", titulo:"Você vai conseguir, Deus é contigo (1Sm 1)", url:"https://www.youtube.com/watch?v=A5qFJjGJ_ok"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Reis":[
    {pregador:"Hernandes Dias Lopes", titulo:"Elias, boca de Deus (1Rs 17)", url:"https://www.youtube.com/watch?v=J8fa136ly9w"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "2 Reis":[
    {pregador:"Hernandes Dias Lopes", titulo:"Morte na panela (2Rs 4)", url:"https://www.youtube.com/watch?v=QYoEs6wa8lY"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Crônicas":[
    {pregador:"Hernandes Dias Lopes", titulo:"Os dramas de uma família (1Cr 7)", url:"https://www.youtube.com/watch?v=wtSHWv5hBA8"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "2 Crônicas":[
    {pregador:"Hernandes Dias Lopes", titulo:"Cuidado com suas escolhas (2Cr 21)", url:"https://www.youtube.com/watch?v=e-4ngst8taE"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Esdras":[
    {pregador:"Hernandes Dias Lopes", titulo:"Jejum (Ed 8)", url:"https://www.youtube.com/watch?v=4kKs4C2zJwI"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Neemias":[
    {pregador:"Hernandes Dias Lopes", titulo:"Neemias 1 (EBD)", url:"https://www.youtube.com/watch?v=Ey6fmb9hn2M"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Ester":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Ester", url:"https://www.youtube.com/watch?v=Hk_HIB1Wv4g&list=PLUcJADyGB0AE"} // fonte: canal oficial Augustus Nicodemus / PIPR
  ],
  "Jó":[
    {pregador:"Hernandes Dias Lopes", titulo:"A soberania de Deus na vida do crente (Jó 42)", url:"https://www.youtube.com/watch?v=7gUhrI7-4Xc"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Salmos":[
    {pregador:"Augustus Nicodemus", titulo:"Série nos Salmos de Romagem (120–134)", url:"https://www.youtube.com/watch?v=145gAajBtXw&list=PLQ__KBt7xtI8Tj3WHUkPNIbArRAVo9g2F"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Estudo sobre o Salmo 103", url:"https://www.youtube.com/watch?v=UEulgL3Y5ZI"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Provérbios":[
    {pregador:"Hernandes Dias Lopes", titulo:"Provérbios 31", url:"https://www.youtube.com/watch?v=Zo-CzW2uqoM"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Eclesiastes":[
    {pregador:"Hernandes Dias Lopes", titulo:"Estudo sobre Eclesiastes (EBD)", url:"https://www.youtube.com/playlist?list=PL2cc2c0UOqSEf2Hm0N9hluNoIYLkm8tb-"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "Cântico dos Cânticos":[
    {pregador:"Hernandes Dias Lopes", titulo:"5 princípios bíblicos para um casamento feliz (Ct 4)", url:"https://www.youtube.com/watch?v=nKOrNaUer7g"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Isaías":[
    {pregador:"Hernandes Dias Lopes", titulo:"A majestade e o poder do nosso Deus (Is 40)", url:"https://www.youtube.com/watch?v=lM7ErGoEZQk"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Jeremias":[
    {pregador:"Hernandes Dias Lopes", titulo:"Um vaso novo nas mãos do oleiro (Jr 18)", url:"https://www.youtube.com/watch?v=JyJgY4gBRDc"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Ezequiel":[
    {pregador:"Hernandes Dias Lopes", titulo:"Um povo com coração duro (Ez 1)", url:"https://www.youtube.com/watch?v=SqUV3Xr7i6E"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Daniel":[
    {pregador:"Hernandes Dias Lopes", titulo:"Como se manter íntegro em meio à corrupção (Dn 6)", url:"https://www.youtube.com/watch?v=x7oTUHs4pqg"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Oseias":[
    {pregador:"Augustus Nicodemus", titulo:"O Casamento de Oseias (Oseias 1–2)", url:"https://www.youtube.com/watch?v=3lR0xNm3zhA"} // fonte: canal oficial Augustus Nicodemus / PIPR
  ],
  "Joel":[
    {pregador:"Augustus Nicodemus", titulo:"Joel: Rasgai o coração", url:"https://www.youtube.com/watch?v=8KMkt2tOw-g"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Volte para Deus agora mesmo (Jl 2)", url:"https://www.youtube.com/watch?v=J_NRJSs28qQ"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Amós":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Amós — O Leão Rugirá", url:"https://www.youtube.com/watch?v=-t38hM5zL2U&list=PLQ__KBt7xtI-TWgCgJjeY0VqKAA1x9zSL"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Estudo sobre Amós — Introdução (EBD)", url:"https://www.youtube.com/watch?v=-W3bYwzl3d8"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Obadias":[
    {pregador:"Hernandes Dias Lopes", titulo:"Obadias: o erro que leva ao fracasso", url:"https://www.youtube.com/watch?v=BHl_JP9c1pI"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Jonas":[
    {pregador:"Hernandes Dias Lopes", titulo:"Perdi a fé, e agora? (Jn 3)", url:"https://www.youtube.com/watch?v=mXVIQCcltAg"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Miquéias":[
    {pregador:"Hernandes Dias Lopes", titulo:"A mensagem de Miquéias para o Brasil de hoje (Mq 6)", url:"https://www.youtube.com/watch?v=mCvIzDe1108"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Habacuque":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Habacuque", url:"https://www.youtube.com/watch?v=YEfXKRSSKVg"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Estudo sobre Habacuque — Introdução (EBD)", url:"https://www.youtube.com/watch?v=Hauu2zKmt0Q"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Zacarias":[
    {pregador:"Hernandes Dias Lopes", titulo:"Não por força nem por poder (Zc 4)", url:"https://www.youtube.com/watch?v=pZYX2Egbk44"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Malaquias":[
    {pregador:"Hernandes Dias Lopes", titulo:"As bênçãos de um dizimista fiel (Ml 3)", url:"https://www.youtube.com/watch?v=XCGBs_vq_40"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Mateus":[
    {pregador:"Hernandes Dias Lopes", titulo:"Passando pelo vale (Mt 26)", url:"https://www.youtube.com/watch?v=lmL-yuaC50Y"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Marcos":[
    {pregador:"Augustus Nicodemus", titulo:"Série no Evangelho de Marcos", url:"https://www.youtube.com/watch?v=ihDzT6sCGfM&list=PLdw2VTNvIVec"} // fonte: canal oficial Augustus Nicodemus / PIPR
  ],
  "Lucas":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Lucas", url:"https://www.youtube.com/watch?v=n2Ep-rVKomY&list=PLQ__KBt7xtI8iZtkhvGFWhYle-BQhsPpP"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Arrepender e viver (Lc 13)", url:"https://www.youtube.com/watch?v=GrZF2yr4fyM"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "João":[
    {pregador:"Hernandes Dias Lopes", titulo:"Ninguém entra no céu por procuração (Jo 1)", url:"https://www.youtube.com/watch?v=Zl6DKH_sJOE"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Atos":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Atos — Como Tudo Começou", url:"https://www.youtube.com/watch?v=GxsbOisLK-Y&list=PLQ__KBt7xtI8C0XaxuOL0YAh6QVolZ8q1"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Fortaleça sua fé com a verdadeira conversão (At 10)", url:"https://www.youtube.com/watch?v=LL4UbkqWWKY"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Romanos":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Romanos — O Evangelho de Deus", url:"https://www.youtube.com/playlist?list=PLQ__KBt7xtI-XkAaKZmLolb4VlGsMDex1"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Romanos 1 (EBD)", url:"https://www.youtube.com/watch?v=Tnd1n_w8Nh0"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Coríntios":[
    {pregador:"Augustus Nicodemus", titulo:"Expondo as Escrituras — 1 Coríntios", url:"https://www.youtube.com/watch?v=MOQkTpvl39o"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"1 Coríntios: visão panorâmica (EBD)", url:"https://www.youtube.com/watch?v=_WWWSC4BOZc"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "2 Coríntios":[
    {pregador:"Augustus Nicodemus", titulo:"2 Coríntios — Minha Graça Te Basta", url:"https://www.youtube.com/watch?v=6evkE3UT_zM&list=PLQ__KBt7xtI90Zeqdz5QfvkGF20TlHTm0"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"5 verdades que mudam sua relação com Deus (2Co 5)", url:"https://www.youtube.com/watch?v=0gbAKrWSY1I"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Gálatas":[
    {pregador:"Augustus Nicodemus", titulo:"Expondo as Escrituras — Gálatas", url:"https://www.youtube.com/watch?v=68xnHYK-sw0&list=PLQ__KBt7xtI_CCEmo3TS_Yrvo9rS_5lJV"} // fonte: canal oficial Augustus Nicodemus / PIPR
  ],
  "Efésios":[
    {pregador:"Augustus Nicodemus", titulo:"Efésios 1.3-14 (PIPR)", url:"https://www.youtube.com/watch?v=FHQuG724Kis"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Exposição em Efésios 2.1-10 (EBD)", url:"https://www.youtube.com/watch?v=VgcpzrfrEv8"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Filipenses":[
    {pregador:"Augustus Nicodemus", titulo:"Introdução em Filipenses", url:"https://www.youtube.com/watch?v=RU74tt7Caj8"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Todo crente tem que ser feliz (Fp 4)", url:"https://www.youtube.com/watch?v=EbTybBzS50I"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Colossenses":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Colossenses", url:"https://www.youtube.com/watch?v=yyupHyknLBU&list=PLQ__KBt7xtI-d5VSiJqPAKbtGB51krKtQ"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Ataque contra os cristãos (Cl 1)", url:"https://www.youtube.com/watch?v=vAxh8aOQ5fQ"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Tessalonicenses":[
    {pregador:"Hernandes Dias Lopes", titulo:"Jesus está voltando: não tenha medo (1Ts 4)", url:"https://www.youtube.com/watch?v=-L6ZMxR_-hc"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Timóteo":[
    {pregador:"Augustus Nicodemus", titulo:"Confrontando Falsos Mestres (1Tm 1)", url:"https://www.youtube.com/watch?v=_SdSTqMn0Ho"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"O dinheiro e a sua instabilidade (1Tm 6)", url:"https://www.youtube.com/watch?v=3NmNWDIEyAc"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "2 Timóteo":[
    {pregador:"Hernandes Dias Lopes", titulo:"2 Timóteo 4", url:"https://www.youtube.com/watch?v=y7IBeEVIpwk"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "Hebreus":[
    {pregador:"Augustus Nicodemus", titulo:"Série em Hebreus", url:"https://www.youtube.com/watch?v=jck_vztmJeg&list=PLQ__KBt7xtI9qKOIhsnWSHa96p8onzZwz"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Carta aos Hebreus (EBD)", url:"https://www.youtube.com/playlist?list=PLaa4wVsAXW35bTzngjaTWbGB-45yOKq_J"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "Tiago":[
    {pregador:"Hernandes Dias Lopes", titulo:"Panorama bíblico — Livro de Tiago", url:"https://www.youtube.com/watch?v=BzGOKbk6Uz4"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ],
  "1 Pedro":[
    {pregador:"Augustus Nicodemus", titulo:"O fim está próximo (1Pe 4)", url:"https://www.youtube.com/watch?v=Avgc52p0Mtk"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Cartas Gerais (EBD)", url:"https://www.youtube.com/playlist?list=PLwDYgSryNn1lwFHXy97iErAujTA2krZTi"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "2 Pedro":[
    {pregador:"Hernandes Dias Lopes", titulo:"Cartas Gerais (EBD)", url:"https://www.youtube.com/playlist?list=PLwDYgSryNn1lwFHXy97iErAujTA2krZTi"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "1 João":[
    {pregador:"Augustus Nicodemus", titulo:"Exposições em 1 João", url:"https://www.youtube.com/watch?v=2cPfAc9-Grk&list=PLQ__KBt7xtI9lgpK-4wYRZb8aeuXBCaF3"}, // fonte: canal oficial Augustus Nicodemus / PIPR
    {pregador:"Hernandes Dias Lopes", titulo:"Cartas Gerais (EBD)", url:"https://www.youtube.com/playlist?list=PLwDYgSryNn1lwFHXy97iErAujTA2krZTi"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "Judas":[
    {pregador:"Hernandes Dias Lopes", titulo:"Cartas Gerais (EBD)", url:"https://www.youtube.com/playlist?list=PLwDYgSryNn1lwFHXy97iErAujTA2krZTi"} // fonte: IPP / Luz para o Caminho / EBD IPP; playlist de série
  ],
  "Apocalipse":[
    {pregador:"Hernandes Dias Lopes", titulo:"Não há ninguém como Jesus (Ap 1)", url:"https://www.youtube.com/watch?v=0zHXeLirVcY"} // fonte: IPP / Luz para o Caminho / EBD IPP
  ]
};
