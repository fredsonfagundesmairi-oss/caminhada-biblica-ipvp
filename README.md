# Caminhada Bíblica IPVP 2027 — site independente

Versão do site **fora do Muse, sem a barra do Muse**, pronta para publicar.
É um site estático (HTML, CSS e JavaScript, sem build): basta enviar esta pasta.

## O que tem no site

- Plano anual 2027 dia a dia (Antigo + Novo Testamento), com as mesmas referências do site atual
- Outros planos: Bíblia cronológica em 1 ano, Antigo Testamento cronológico em 9 meses,
  Novo Testamento cronológico em 3 meses, Novo Testamento em 3 meses, Livros Proféticos,
  Salmos e Provérbios em 2 meses, Evangelhos em 1 mês e Pentateuco
- Bíblia para leitura livre (66 livros, capítulos e busca por referência, ex.: João 3.16)
- Texto versículo por versículo da **Bíblia Livre (BLIVRE)**, com crédito no rodapé.
  O texto é carregado da fonte pública getBible (api.getbible.net) e fica guardado
  no aparelho depois da primeira leitura de cada capítulo
- Explicação breve apontando para Cristo, 3 motivos de oração, aniversariantes
  (73, incluindo o Pr. Fredson em 10/02) e datas importantes da IPB nos motivos
- Destaque e compartilhamento de versículos (texto, WhatsApp e cartão em imagem),
  sempre com a assinatura do projeto e o link is.gd/ipvp2027app
- Progresso e "Li hoje" guardados no aparelho de cada pessoa, lembrete de leitura
  para a agenda do celular, letra ajustável e modo escuro
- Visual atual aprovado em 24/12/2026: logo oficial da IPVP em branco sobre faixa
  azul marinho acima da foto principal, paleta azul marinho/areia, botões elegantes
  em pílula, menu lateral de 3 traços com busca rápida de hino, botão flutuante de
  voltar ao início e atalho "Leitura de hoje"
- Hinário Novo Cântico completo (409 hinos, 1 a 403 com variantes A), bloco compacto
  com busca por número, nome, tema ou palavra da letra, letra em blocos como se canta,
  A-/A+, anterior/próximo, copiar letra e fechar hinário
- Leitura do dia que fecha e reabre, próximo culto, aniversariantes da semana com
  "Ver o mês todo", agenda compacta, contatos só com ícones, miniaturas dos vídeos do
  Projeto Bíblico, versículo do mês, dízimos e ofertas (Pix), nossa história,
  conselho, galeria dos pastores e galeria de fotos

## Publicar no Vercel (mais simples)

1. Entre em vercel.com com a conta da igreja (ou a sua).
2. Clique em **Add New → Project**.
3. Arraste esta pasta inteira (`site-independente`) para a área de upload,
   ou conecte o repositório do GitHub (abaixo).
4. Não mude nada nas configurações: não há comando de build.
   Se pedir "Framework Preset", escolha **Other**.
5. Clique em **Deploy**. Em poucos segundos o site ganha um endereço
   (ex.: caminhada-biblica-ipvp.vercel.app).
6. Depois, se quiser, em **Settings → Domains** dá para ligar um domínio próprio.

## Publicar pelo GitHub + Vercel (recomendado para atualizar depois)

1. Crie um repositório novo no GitHub, ex.: `caminhada-biblica-ipvp`.
2. Envie todos os arquivos desta pasta para o repositório
   (pelo site do GitHub: **Add file → Upload files**, arraste os arquivos).
3. No Vercel: **Add New → Project → Import** o repositório e clique em **Deploy**.
4. Daí em diante, cada atualização enviada ao GitHub publica sozinha no Vercel.

## Depois de publicar

1. Troque o link da bio do Instagram @ipbvarzeapoco para o novo endereço
   (ou aponte o is.gd/ipvp2027 para ele, se preferir manter o link curto).
2. Avise a igreja no grupo do WhatsApp com o novo link.
3. O site antigo no Muse pode continuar no ar como reserva, sem problema.

## Arquivos

- `index.html` — página principal
- `styles.css` — visual (azul marinho e areia)
- `hymns.js` — Hinário Novo Cântico completo (409 hinos com temas)
- `logo-ipvp-branca.png` — logo oficial da IPVP em branco, fundo transparente
- `foto-principal.jpg` — foto principal da abertura
- `fotos/` — conselho e galeria dos pastores
- `app.js` — funcionamento do site
- `data.js` — livros, plano anual, aniversariantes, datas especiais e planos
- `series-expositivas.js` — exposições por livro (Augustus Nicodemus/PIPR e
  Hernandes Dias Lopes/IPP), bloco "Exposição do livro" ao final do capítulo
  e das leituras dos planos, só por link para o YouTube
- `igreja.jpg` — foto da congregação
- `manifest.webmanifest` e `icone.svg` — para instalar como programa no celular

## Créditos e licenças

- Texto bíblico: Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio e
  Marco Teles, fevereiro de 2018. Licença Creative Commons Atribuição 4.0 Brasil.
  Não usa NAA, ARA nem NVI.
- Vídeos de introdução dos livros: Projeto Bíblico, apenas por link para o YouTube
  (miniaturas oficiais do YouTube).
- Hinário Novo Cântico: direitos de publicação da editora Cultura Cristã; letras
  conforme a edição em e-book de novocantico.com.br, publicada com permissão do
  Conselho de Hinologia, Hinódia e Música da IPB. Os hinos 378 e 401–403, ausentes
  nessa edição, vieram do site atual da IPVP.

## Leitura completa (02/01/2027, versão 20270102-leitura-completa)

- Planos em cartões visuais com capa própria em CSS (sem copiar capas de outro
  aplicativo), descrição, barrinha de progresso e toque no cartão inteiro.
  Plano anual em 1 ano primeiro; escolha salva, trocar/parar e novo plano ao
  concluir preservados.
- Faixa de dias 1, 2, 3… rolável, com referências do dia e bolinha ✓/○ para
  marcar/desmarcar lido sem apagar o restante do progresso.
- Dia aberto com todos os textos/capítulos em sequência contínua; setas
  flutuantes ‹ ▶ › e gesto lateral viram porção/capítulo e, no fim, o dia;
  na Bíblia livre, capítulo anterior/próximo.
- Áudio com um play/pausa; botão 🔊 abre painel inferior translúcido com
  título, voltar/avançar trecho, progresso/tempo estimado, velocidades
  0,75/1/1,25/1,5/2, voz em português do aparelho (salva), temporizador e
  esconder controles. A voz é a do aparelho: sem voz natural instalada, o
  site não promete voz humana.
- Destaques coloridos (amarelo/verde/azul/rosa) salvos no próprio aparelho
  (`destaques-versiculos` no localStorage), reaplicados ao reabrir, com
  remover/trocar cor; selecionar/compartilhar/salvar preservados.
- Referências paralelas sob título e símbolo de referência cruzada abrem
  janelinha inferior com o versículo e referências clicáveis; tocar numa
  referência abre o texto dela (Bíblia Livre) sem sair da leitura; tocar
  fora ou no × fecha. Estrutura preparada para dataset aberto licenciado
  (OpenBible.info CC BY; UBS Parallel Passage Database CC BY-SA 4.0, com
  crédito no rodapé). Nesta rodada, o download direto dos datasets completos
  falhou na ferramenta de leitura e o conteúdo clonado foi barrado por
  verificação de segurança de execução; por isso só exemplos conferidos das
  capturas de Fredson estão exibidos — importar o dataset completo por livro
  continua pendente, sem inventar referências.
- Palavras de Jesus em vermelho: estrutura CSS pronta (`.palavras-jesus`),
  mas NÃO ativada sem marcação licenciada confiável compatível com a Bíblia
  Livre (ex.: USFM `\wj` da BLIVRE). Não pintar por adivinhação.
- Notificação do versículo do dia às 6h: opt-in com botão grande, permissão
  do aparelho obrigatória, `notificationclick` abre a leitura, versículo
  determinístico por dia, Periodic Background Sync onde suportado e
  conferência/agendamento local com o app aberto. Push diário confiável com
  o app fechado em todos os aparelhos (especialmente iPhone) exige servidor
  de push com assinaturas/VAPID e agendamento — não criado nesta rodada, sem
  conta nova e sem coletar dados. Não afirmar que todos os instalados
  receberão automaticamente; o lembrete da agenda continua como alternativa.
