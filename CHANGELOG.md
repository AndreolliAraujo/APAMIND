# Changelog

## 0.9.8 — 2026-12-13

Ajuste de interface a partir do teste da 0.9.7: o cabeçalho tinha dois controles para a mesma ação.

### Cabeçalho

- **Um controle só para o menu lateral**: o botão `Painel` / `Ocultar` do canto direito saiu. Ele
  repetia exatamente o que o botão de três linhas já fazia e, com o Inspetor aberto, aparecia cortado
  pela borda da janela.
- **Botão de três linhas destacado**: passou a usar o ícone `menu` (no lugar do glifo `☰`), veste a
  cor da marca e fica mais forte quando o painel está aberto. Ganhou `aria-pressed` e um `title` que
  diz o que vai acontecer; o rótulo acessível continua "Alternar barra lateral".
- Nada de estado mudou: o menu continua abrindo e fechando por `sidebarOpen`, e o espaço que o botão
  removido ocupava ficou livre no cabeçalho.

### Verificação

- Dois testes novos no `AppHeader` (um único controle, estado pressionado e ausência do botão
  `Painel`); 391 testes em 40 arquivos.
- No Edge headless a 1440 × 900, com a barra lateral aberta e fechada, em tema claro e escuro: um só
  botão com o rótulo "Alternar barra lateral", `aria-pressed` acompanhando o estado, nenhum botão
  `Painel`/`Ocultar` e nenhuma rolagem vertical da janela.

## 0.9.7 — 2026-12-13

Polimento a partir do teste da 0.9.6: cores do nó em uma paleta só (ícone, linha e borda),
alinhamento dos nós sem ícone, lista de mapas com a altura disponível e a tela presa à janela, com
os painéis rolando por dentro. Os campos novos são opcionais e mapas antigos abrem e salvam
exatamente como antes; nenhuma permissão Tauri foi ampliada e nenhuma dependência entrou.

### Cores do nó

- **Uma paleta, três alvos**: o Inspetor ganhou o seletor **Ícone / Linha / Borda**, e a mesma
  paleta edita o alvo escolhido. Antes havia uma paleta só para o ícone e outra só para a borda.
- **Cor própria da linha**: `node.lineColor` opcional. Sem ele, as conexões continuam seguindo o tom
  do ícone (comportamento anterior); com ele, o ícone e a borda não mudam. É o caso que confundia
  nos nós sem ícone, em que "cor do ícone" só alterava a conexão.
- O alvo **Borda** mantém o seletor nativo de cor; **Linha** ganhou o mesmo seletor. O botão `↺`
  volta a linha a seguir o ícone e a borda ao padrão. A migração, a importação, o contrato
  (`docs/contracts/workspace.schema.json`) e o validador de integridade conhecem o campo novo; no
  mapa sem ele, nada é inventado (o valor é omitido).
- A cor de linha vale para o canvas. As exportações SVG, PNG, HTML e impressão continuam com as
  conexões neutras, como já acontecia com o tom — o formato exportado não mudou.

### Alinhamento dos nós

- Nós **sem ícone** passam a centralizar o conteúdo no cartão. Antes o título começava na borda
  esquerda e, com a largura mínima fixa, sobrava um vão à direita que parecia desalinhamento.
- No **círculo**, o bloco inteiro (ícone, título, nota e chip de anexo) é centralizado na vertical.
  Antes o texto ocupava a altura toda e ficava colado no topo; o chip de anexo também fica centrado.
- Cartões **com ícone** continuam com o ícone à esquerda e o texto ao lado, sem mudança.

### Barra lateral e altura da janela

- A lista de mapas perdeu o `max-h-44`: ocupa a altura que sobra até o botão de atalhos. Com 12
  mapas, todos aparecem sem rolagem; com mais, a rolagem fica na lista.
- A tela passou a ter a **altura da janela**. Abrir o Inspetor esticava o documento (1.208 px numa
  janela de 808 px) e empurrava o rodapé da barra lateral para fora da tela; agora cabeçalho, canvas
  e painéis dividem a altura e cada painel rola por dentro.

### Dependências e CI

- `dompurify` 3.4.17 → 3.5.1: correção de segurança das duas advisories de `SAFE_FOR_TEMPLATES`
  que o `npm audit --omit=dev` do CI passou a acusar. Nenhuma dependência nova.
- O lockfile tinha uma entrada aninhada de `rrweb-cssom` com versão 0.9.0 apontando para o tarball
  0.8.0; o `npm ci` do runner recusava o arquivo inteiro. A versão agora bate com o `resolved` e com
  o `^0.8.0` de `cssstyle`.

### Verificação

- 389 testes verdes em 40 arquivos: 14 novos (3 da cor de conexão, 4 do `lineColor` na migração,
  importação e integridade, 5 do alinhamento no `NodeView` e 2 do Inspetor), além dos 375 anteriores.
- Edge headless em 1440 × 900: a paleta mostra 17 tons no alvo Ícone e 16 em Linha/Borda; trocar a
  linha para laranja manteve o ícone verde e salvou `lineColor`; a borda vermelha ficou só na borda;
  depois de recarregar as duas cores continuaram. A lista com 12 mapas mediu 624 px sem rolagem e o
  documento ficou em 808 px (a altura da janela) com o Inspetor aberto. Nó sem ícone com
  deslocamento horizontal zero do texto e círculo com o bloco centralizado.
- Bundle: 456,10 kB (gzip 141,84 kB).

## 0.9.6 — 2026-12-12

Biblioteca de mapas: favoritos, pastas simples, miniaturas, grade/lista e busca global por título,
nota e checklist, levando direto ao nó. Os campos novos do workspace são opcionais e mapas antigos
abrem e salvam exatamente como antes; nenhuma permissão Tauri foi ampliada e nenhuma dependência
entrou.

### Biblioteca

- **Abrir**: botão no cabeçalho (ícone de grade) e `Ctrl+Shift+B`. A tela lista todos os mapas e
  lembra se a última visualização foi grade ou lista.
- **Busca global**: procura no título do mapa, título do nó, nota (inclusive o texto longo em
  Markdown) e itens de checklist, ignorando acentos e caixa. Resultados de tópicos mostram mapa e
  trecho; clicar abre o mapa certo, centraliza o nó e o seleciona. Medido com 24 mapas: ~50 ms do
  texto digitado até o resultado.
- **Favoritos**: estrela em cada cartão (sem abrir o mapa) e filtro "Favoritos".
- **Pastas**: um nível, com criar, renomear e excluir. Excluir pede confirmação e devolve os mapas
  para "Sem pasta" (nada é apagado). Cada cartão tem um seletor de pasta.
- **Recentes**: os quatro mapas alterados por último, pelo `ts` do próprio mapa.
- **Miniaturas**: desenhadas na hora a partir dos nós e conexões (pontos e linhas), sem captura de
  tela e sem depender do canvas montado; o componente é memoizado.
- **Grade/lista**: alternância no cabeçalho da biblioteca, com a escolha guardada no armazenamento
  local (é preferência de tela, não do workspace).

### Workspace (campos opcionais)

- `map.favorite` (booleano) e `map.folderId` (texto) opcionais; `workspace.folders` é a lista de
  pastas `{ id, name }`.
- A migração preserva os campos e **descarta** `folderId` que aponte para pasta inexistente, além
  de pastas repetidas, sem id ou sem nome. O validador de integridade passou a acusar esses casos.
- `docs/contracts/workspace.schema.json` atualizado (inclui as pastas, os dois campos e os modelos
  que faltavam na enumeração). Nenhum `schemaVersion` novo: tudo é opcional.

### D2 (extração)

- `App.tsx` caiu de 3.983 para 3.557 linhas com a extração da barra superior para
  `src/components/AppHeader.tsx`; título, busca de nós, zoom e diálogos continuam no `App`.
- A extração do `Canvas` ficou **cortada** nesta versão: exigiria mover os handlers de arrasto,
  conexão, laço e minimapa sem ganho medido, com risco alto para o editor. Fica registrada como
  dívida, junto de `EdgeLayer`.

### Verificação

- 375 testes verdes em 37 arquivos: 6 dos campos novos, 12 do núcleo da biblioteca, 9 do componente
  da biblioteca, 4 da integração no editor, 9 da barra superior e os 335 anteriores.
- Conferência no navegador (Edge headless via CDP) com 24 mapas: 24 cartões, 5 favoritos, 8 mapas na
  pasta "Clientes", busca "orcamento" encontrando "Orçamento confidencial" em ~51 ms, abertura do nó
  no mapa certo com zoom 120% e seleção, lista/grade alternando. Cabeçalho em 1440 px: uma linha,
  55 px de altura, sem transbordo horizontal.
- Bundle: 453,33 kB (gzip 140,70 kB).

## 0.9.5 — 2026-12-12

Ler e apresentar: a mesma árvore do mapa agora tem uma visão de estrutura editável, modo foco,
apresentação nó a nó e exportação em PDF pela impressão do sistema. Nenhuma biblioteca nova e
nenhuma mudança no formato do workspace — os mapas antigos abrem e salvam exatamente como antes.

### Visão de estrutura (outline)

- Alternador **Mapa / Estrutura** no cabeçalho e atalho `Ctrl+Shift+E`. A leitura segue a ordem de
  árvore (raiz, filhos, netos), com o título editável em cada linha e marcas de nota, checklist e
  anexos.
- Teclado: `Enter` cria irmão logo abaixo (já com o foco), `Tab` rebaixa para filho do irmão
  anterior, `Shift+Tab` promove para irmão do pai, `Ctrl+↑/↓` move entre os irmãos e `Esc` volta ao
  mapa. Tudo passa pelo desfazer do editor.
- A ordem dos irmãos vem da ordem das conexões e as operações só mudam a árvore: posições no canvas
  não são tocadas. A raiz não se move nem se rebaixa (a ordem das raízes é a ordem de criação) e o
  primeiro nível não sobe, para não criar raiz solta sem conexão.
- Correção de um caso real dos mapas do usuário: quando um nó tem mais de uma conexão de entrada, a
  conexão que define o pai passa a ficar sempre antes das demais. Antes, rebaixar/promover podia
  trocar o pai na leitura e o nó "pular" de lugar.

### Modo foco

- `Ctrl+.` esconde cabeçalho, barra lateral, inspetor e minimapa; o mapa (ou a estrutura) ocupa a
  tela. Um botão "Sair do foco · Esc" fica no canto e `Esc` também encerra. A seleção e o inspetor
  voltam como estavam.

### Apresentação nó a nó

- `Ctrl+Shift+A` (ou o botão **Apresentar**) abre a leitura em tela cheia a partir do nó
  selecionado, na ordem do outline. Mostra caminho até o nó, título grande, nota, progresso do
  checklist e contagem de anexos.
- Navegação: setas, `PageUp`/`PageDown`, espaço, `Home`/`End`, botões Anterior/Próximo e `Esc` para
  sair. No fim da sequência as setas param (sem laço). Slides ficaram fora, como combinado.

### PDF pela impressão do sistema

- **Exportar → PDF (Imprimir)** (ou `Ctrl+P`) abre o diálogo de impressão do sistema, onde "Salvar
  como PDF" gera um PDF vetorial (texto selecionável). Sem biblioteca nova.
- Uma folha própria fica montada no `<body>` e o CSS de impressão esconde o aplicativo: o mesmo
  caminho vale para o botão e para a impressão nativa. O mapa é reduzido para caber em **uma página
  A4 deitada**, com título e o conteúdo do cartão (nota, dois itens do checklist e contagem de
  anexos). O modelo Minimalista imprime com o fundo e as medidas dele.
- Mapa vazio avisa em vez de imprimir uma folha em branco.
- Limite conhecido: o diálogo de impressão é o do WebView2 (Windows). Em macOS/Linux o
  `window.print()` do WebKit pode não abrir diálogo — o PDF está garantido no alvo Windows desta
  entrega.

### Verificação

- 334 testes verdes (40 novos): 18 do núcleo do outline, 7 do alternador/edição no editor, 3 do modo
  foco, 3 da apresentação, 3 do PDF na interface e 6 da folha de impressão.
- Conferência no navegador (CDP, headless) com o mapa real `APAservices`: 14 tópicos na estrutura com
  profundidades corretas, `Enter`/`Tab` funcionando em DOM real, apresentação abrindo no nó
  selecionado com caminho e progresso, foco escondendo o cabeçalho e o PDF gerando **1 página A4
  deitada** (841,92 × 594,96 pt).

## 0.9.4 — 2026-12-12

Correção do arrastar-e-soltar entregue na 0.9.3. Nada mais mudou: o formato do workspace continua o
mesmo e nenhuma permissão foi ampliada.

### Correção

- **Arrastar arquivo não fazia nada** (nem no canvas, nem no diálogo de anexo). A causa: em
  `@tauri-apps/api`, o callback de `onDragDropEvent` recebe o **Evento** (`{ event, id, payload }`) e
  os dados do arrasto ficam em `event.payload` — `{ type, paths, position }`. O código lia `type`,
  `paths` e `position` na raiz do callback, então `type` era sempre `undefined`, todo evento era
  descartado e o soltar morria em silêncio (o Tauri já intercepta o arquivo, então nem o navegador
  reagia).
- O teste da 0.9.3 usava a mesma suposição errada e por isso passou. Ele agora reproduz o contrato
  real: emite o envelope com `payload` e confere `type`, caminhos e posição convertida para pixels
  CSS.
- Verificação no navegador, com um Tauri simulado no boot: soltar dois arquivos sobre um cartão
  anexou os dois **naquele** cartão ("2 anexos adicionados a …", selo atualizado) e soltar com o
  diálogo aberto preencheu caminho, nome e tipo (planilha).

## 0.9.3 — 2026-12-12

> O arrastar-e-soltar desta versão não funcionava; corrigido na 0.9.4. O resto da entrega vale.

Anexar arquivos deixou de exigir digitar caminho. O formato do workspace não mudou (nenhum campo
novo); mapas existentes abrem e salvam exatamente como antes.

### Anexos sem digitar caminho

- **Seletor do sistema (desktop)**: o diálogo de anexo ganhou "Escolher…", que abre o seletor nativo
  de arquivos já filtrado pelo tipo (imagem, PDF, vídeo, áudio, documento, planilha). O caminho, o
  tipo e o nome do anexo são preenchidos a partir do arquivo escolhido — trocar de arquivo troca o
  nome junto, e só um nome digitado à mão é preservado. URL digitada ou colada mantém o tipo
  escolhido.
- **Arrastar-e-soltar**: soltar arquivos sobre um cartão anexa ao nó (vários de uma vez, com
  duplicados ignorados); com o diálogo de anexo aberto, o arquivo preenche os campos dele. No
  desktop os caminhos vêm do evento nativo da janela; no navegador, onde o caminho não existe, a
  interface explica a limitação em vez de abrir o arquivo e sair do app.
- **Prévia**: imagens aparecem em miniatura na lista de anexos do nó e no diálogo de inserção
  (arquivo local via protocolo de asset, ou endereço http(s)); PDF e demais tipos mostram o ícone,
  porque renderizar PDF exigiria um motor próprio ou afrouxar a CSP.
- **Aviso de pasta**: se o arquivo escolhido estiver fora de Documentos, Downloads, Área de
  Trabalho, Imagens, Vídeos e Músicas, o diálogo avisa antes de anexar — o app só consegue abrir
  arquivos dessas pastas.

### Exportação

- **"Salvar como" nativo**: JSON, Backup Total, Markdown, SVG, PNG e HTML passam pelo diálogo do
  sistema e gravam onde o usuário escolher. Sem desktop (ou se o diálogo não existir), continua o
  download do navegador. O resultado vira um aviso: caminho salvo, download iniciado, destino
  negado ou nada (cancelado).
- **Cópias de recuperação** seguem o mesmo caminho.

### Técnico

- `Inspector` e `Sidebar` saíram do `App.tsx` (pacote D1): 651 linhas removidas do arquivo, estado
  continua no `App` e os componentes recebem nó, mapa e ações por props.
- Diálogos de anexo e a miniatura também viraram componentes (`AttachmentDialogs`,
  `AttachmentPreview`), para o `App.tsx` não crescer com a funcionalidade nova.
- `src/nativeFiles.ts` concentra o acesso ao sistema (seletor, salvar, arrastar-e-soltar, asset).
  Sem Tauri, cada função devolve um caminho alternativo — nada quebra no navegador.
- **Permissões**: plugin `dialog` apenas com `allow-open`/`allow-save`; `fs:allow-write-file`
  restrito a quatro pastas pessoais; protocolo de asset no mesmo escopo. Justificativa no README.
- 294 testes verdes (42 novos), incluindo os de permissão que travam esse escopo.

## 0.9.2 — 2026-12-12

Correções do acabamento entregue na 0.9.1 e modelos novos de linha reta.
O formato do workspace não mudou; mapas existentes abrem normalmente.

### Correções

- **Conexão que "se perdia"**: nós com `scale` (os círculos de Ideias, Ações e
  Objetivo) tinham a âncora calculada na caixa cheia, então a linha parava ~20%
  antes da borda. A conta agora considera a escala do nó e recua alguns pixels
  para dentro do cartão, o que cobre arredondamento e diferença de fonte.
- **Cartão nunca menor que a caixa prevista**: o cartão passa a ter altura mínima
  igual à caixa usada pela ancoragem (`nodeBox`), então um título curto não
  encolhe o nó e deixa a conexão terminando no vazio.
- **Estimativa de conteúdo mais fiel**: altura de título, nota (cortada em duas
  linhas), checklist e anexos agora espelham as medidas reais do cartão, e o
  espaço do ícone só é reservado quando existe ícone.
- **Quadro cinza vazio** nos nós sem ícone: a medalha deixou de ser desenhada
  quando não há ícone, e o texto ganha o espaço de volta.
- **Palavras quebrando no meio** ("Operaçõ es"): o botão de colapsar saiu do
  fluxo do cartão e passou a flutuar na borda direita, sem roubar largura do
  título.

### Novidades

- **Galeria de modelos reorganizada** em dois grupos pelo desenho da conexão:
  "Mapas mentais" (curvas) e "Organogramas e fluxos" (linhas retas em cotovelo).
  Cada card mostra o nome e uma prévia fiel do mapa — mesmas posições, tons,
  formas e geometria de conexão, inclusive a espinha da espinha de peixe e o eixo
  da linha do tempo.
- **Dois modelos novos**: **EAP do projeto** (estrutura analítica numerada, 3
  níveis) e **Fluxo vertical** (processo com decisão em losango e dois desfechos).
- **O mapa criado já nasce com o arranjo do modelo**: organograma, árvore, fluxo,
  kanban, espinha de peixe e linha do tempo gravam o modelo de organização na
  criação. Antes, escolher "Organograma" na galeria entregava um mapa todo em
  curvas até pedir "Organizar".
- Hierárquico e Árvore à esquerda saíram da galeria por serem variações diretas de
  Organograma e Árvore à direita; continuam válidos em mapas antigos.

### Interno

- `nodeBox` estima altura pelo conteúdo real do cartão e expõe `nodeScale`;
  `edgeAnchors` aplica a escala e o recuo `EDGE_OVERLAP` (8px).
- `createMap` grava `layoutPreset` nos modelos cujo desenho depende do arranjo.
- `TemplatePreview` desenha a prévia a partir do próprio template, com a caixa de
  desenho união dos cartões (nada fica cortado).
- Teste novo garante que nenhum template posiciona dois cartões sobrepostos.
  Suíte com 252 testes.

## 0.9.1 — 2026-12-12

Segunda entrega do plano 0.9 (pacote A2): refinamento visual das conexões e galeria de modelos.
O formato do workspace não mudou; mapas existentes abrem normalmente.

### Novidades

- **Conexões ancoradas na borda**: as linhas entre nós agora partem e chegam na borda do nó
  (lado dominante do deslocamento), em vez de ligarem os centros. Vale no canvas, SVG, PNG, HTML
  e impressão.
- **Cor do ramo pela origem**: a cor da conexão acompanha o tom do nó de origem, com variante para
  hover; o tema claro/escuro ajusta o contraste automaticamente.
- **Nós com largura determinística e quebra de linha**: a largura é calculada pelo conteúdo
  (mínimo 168, máximo 256), a altura acompanha o texto e títulos/notas quebram em vez de cortar.
- **Guias de alinhamento**: ao arrastar um nó, linhas-guia aparecem quando o centro dele alinha ao
  centro de outro nó (limiar de 6 px sensível ao zoom), com leve encaixe.
- **Galeria de modelos** na criação de mapa, com miniaturas SVG de cada modelo e a opção
  **Mapa em branco** para começar do zero.

### Interno

- `src/core/nodeMetrics.ts` centraliza as métricas de nó (`nodeBox`) e a ancoragem de arestas
  (`edgeAnchors`), compartilhadas entre canvas e exportadores.
- Novo componente `TemplatePreview` para as miniaturas da galeria.
- Filhos herdam o tom do pai ao nascer.
- Testes novos para métricas de nó e criação de mapa em branco. Suíte com 245 testes.

## 0.9.0 — 2026-12-12

Primeira entrega do plano 0.9: base visual (pacote D0) e edição por teclado (pacote A1).
O formato do workspace não mudou; mapas existentes abrem normalmente.

### Novidades

- **Edição por teclado**, no padrão dos editores de mapa mental: `Tab` cria um nó filho já em
  edição, `Enter` cria um irmão, `Shift+Tab` sobe para o pai, `F2` renomeia e `Esc` cancela.
  Dentro do editor de título, `Tab` confirma e cria o filho seguinte, então é possível montar um
  ramo inteiro sem tocar no mouse.
- **Barra flutuante do nó selecionado** com seis ações: filho, irmão, nota, estilo, duplicar e
  excluir. Ela some quando não há seleção e fica fora do caminho durante a edição.
- **Painel de atalhos** em `Ctrl+/` (e botão na barra superior), com a lista completa de teclas.
- **Ícones SVG próprios** no lugar dos emojis de interface (menu, desfazer/refazer, zoom, ajustar,
  buscar, organizar, fundo, tema, painel). Emojis continuam valendo para o ícone do nó.
- **Diálogos unificados**: todos os modais do editor passam por um único primitivo, com foco preso
  dentro do diálogo, `Esc` para fechar e devolução do foco ao elemento de origem.
- **Confirmações e avisos próprios** no lugar de `window.confirm` e `window.alert`: excluir mapa,
  importar backup, abrir arquivo com extensão divergente e falhas de importação usam o diálogo ou o
  aviso do app.
- **Rótulos de modelos corrigidos** na interface ("Hierárquico", "Árvore", "Linha do tempo"). O valor
  gravado no mapa continua o histórico, sem acento, para não invalidar dados.

### Interno

- `src/ui/tokens.ts` centraliza superfícies, campos, botões e diálogos; os mesmos valores estavam
  repetidos em dezenas de pontos.
- Novos componentes: `Modal`, `ConfirmDialog`, `AlertDialog`, `Toast`, `Icon`, `NodeView` e
  `NodeToolbar`.
- `NodeView` é memorizado e recebe um objeto de ações de identidade estável: digitar no título de um
  nó deixa de re-renderizar todos os nós do mapa.
- Nós filhos passam a nascer em posição determinística (à direita do pai, alternando acima e abaixo),
  em vez de um ângulo aleatório.
- `attachmentActions` aceita `confirm` assíncrono, para usar o diálogo do app sem bloquear a thread.
- Testes novos para `Modal`, `Toast` e edição por teclado. Suíte com 237 testes.

## 0.8.0 — 2026-11-21

Primeira versão com o template **Minimalista** e com os modelos de organização refeitos.
O formato persistido continua compatível: temas e o modelo aplicado são campos novos e
opcionais, e mapas antigos abrem normalmente.

### Novidades

- **Template "Minimalista"**: mapa de texto puro, sem caixas, ícones ou sombras. Raiz central
  em tipografia maior e ramos em blocos transparentes de largura fixa, com arranjo bilateral
  (ramos alternados entre esquerda e direita) e espaçamento vertical proporcional ao texto.
- **Conexões desenhadas por modelo**: o Minimalista usa uma curva curta que termina numa
  reta sublinhando o texto, com lado e altura calculados pela posição real de cada nó e pelo
  número de linhas do título/nota.
- **Círculo interativo na ponta da linha**: recolhe e expande o ramo e mostra quantos
  sub-itens ficaram ocultos, substituindo o botão `−` no template Minimalista.
- **Conexões reta e ortogonal** em qualquer modelo, pelo menu da aresta, com opção de aplicar
  a todas as conexões. A curva continua sendo o padrão e nada muda visualmente para quem não
  mexe nessa opção.
- **Modelos de organização fiéis à figura do card**: radial em anéis por profundidade, fluxo
  em colunas por etapa, espinha de peixe com espinha e braços alternados, linha do tempo com
  eixo e marcos alternados, grade com passo igual ao cartão. A miniatura de cada card é gerada
  a partir do próprio modelo, então figura e resultado não divergem.
- **Tema por mapa**: claro/escuro e fundo agora são gravados junto do mapa
  (`theme`), sobrevivem a fechar e reabrir o aplicativo e não vazam de um mapa para outro.
  Ajustes feitos no botão de tema e no painel de fundo são salvos no mapa ativo.
- **Modelo de organização persistido** por mapa (`layoutPreset`), mantendo o desenho das
  conexões e a decoração ao reabrir.

### Correções

- **Auto-organizar sem sobreposição**: a hierarquia passou a usar árvore tidy com caixa
  conservadora dos nós, pai centralizado sobre os filhos e ordem dos ramos preservada.
- **Espinha de Peixe lida ao contrário**: o template grava as causas apontando para o
  problema, e os layouts tratavam isso como "nós soltos". A hierarquia agora é lida na
  direção que sai da raiz.
- **Mapa mental**: espaçamento corrigido (havia sobreposição de nós) e ramos além do
  terceiro nível deixaram de ficar na posição antiga.
- **Exportações** SVG, HTML, impressão e PNG desenham o visual do Minimalista sem caixas,
  usando a mesma geometria do canvas.
- **Watcher do dev server** não cai mais com `EBUSY` quando o editor grava arquivos de
  forma atômica.

## 0.7.4 — 2026-11-16

### Correções

- **A roda do mouse não fazia zoom.** O listener de `wheel` era registrado uma única vez, no primeiro
  render do aplicativo — que é a tela "Preparando proteção de fechamento…". Quando o canvas montava,
  depois do boot, a referência já era `null` e o listener nunca era ligado. Agora o elemento do canvas
  é guardado em estado (callback ref) e o listener é adicionado e removido conforme ele aparece e
  desaparece. Os botões de zoom e a tecla `F` nunca foram afetados.
- Teste de regressão cobre a roda para baixo e para cima usando o indicador de zoom.

## 0.7.3 — 2026-11-16

Correção do empacotamento Windows. Sem mudança de código, de formato persistido ou de comportamento
do aplicativo: os dados de 0.7.2 são lidos normalmente.

### Instalador

- **Correção:** o MSI não substituía a versão anterior. O template WiX do Tauri 2.11 declara
  `AllowDowngrades="yes"` e a tabela `Upgrade` gerada marca a versão anterior apenas como detectada
  (`OnlyDetect`). Sem versão a remover, o `RemoveExistingProducts` não fazia nada e a instalação nova
  se registrava como um segundo produto na mesma pasta — duas entradas (`0.7.1` e `0.7.2`) apontando
  para `C:\Program Files\APAMIND`, com o `apamind.exe` já na versão nova.
- O bundle Windows passa a ser **somente NSIS**, definido em `src-tauri/tauri.windows.conf.json`
  (configuração por plataforma) com `installMode: currentUser`: instala em `%LOCALAPPDATA%\APAMIND`,
  sem exigir administrador. O NSIS detecta a instalação MSI anterior e a desinstala antes de instalar —
  nesse caso é preciso executar o instalador **como administrador**, porque o MSI é por máquina e o
  NSIS pede nível `user`; sem elevação o `msiexec` falha com erro 1601. Entre versões NSIS, oferece
  desinstalar antes (padrão) ou reinstalar por cima. Nos dois casos resta **uma única** entrada em
  Aplicativos instalados.
- `README.md`, `INSTALL_CHECKLIST.md` e `docs/CONTEXTO_DO_PROJETO.md` documentam o fluxo de
  instalação/atualização e o motivo de o MSI ter sido descontinuado.

## 0.7.2 — 2026-11-15

Consolidação de repositório, arquitetura, recuperação de dados, links e qualidade.
Sem mudança no formato persistido que exija ação do usuário: os dados de 0.7.1 são
lidos normalmente.

### Repositório e build

- Histórico reiniciado a partir da linha publicada (decisão consciente): um único
  commit raiz, sem os artefatos de build que inflavam o `.git` para ~969 MB.
- Caches e arquivos gerados (`.tmp/`, `.vs/`, `src-tauri/gen/`) deixaram de ser
  versionados; o `.gitignore` passou a cobrir `.tmp/` inteiro, `*.bundle` e
  `*.tsbuildinfo`.
- `.gitattributes` fixa a normalização de fim de linha (texto em LF, scripts
  Windows em CRLF), eliminando diffs fantasma.
- `npm run build` passou a usar `vite-build.cjs`, que redireciona `TEMP`/`TMP` para
  `.tmp/vite-build-temp` (o esbuild falhava ao limpar temporários na pasta padrão).
- Ferramental de homologação movido para `tools/homologacao/`; logs de build
  removidos; Prettier aplicado a todo o `src` e passou a ser portão de CI.
- CI em GitHub Actions: typecheck, lint, formatação, testes, build e
  `npm audit --omit=dev`. Build desktop roda sob demanda (`cargo check`).

### Arquitetura

- `src/mind.ts` e `src/io.ts` foram desmontados em `src/core/` (domínio puro),
  `src/storage/` (workspace, recuperação, importação e exportação) e `src/ui/theme.ts`.
- Teste de arquitetura impede que `core/` importe `storage`/`ui`/APIs do host e que
  `storage/` importe `ui`; também falha se os antigos arquivos únicos reaparecerem.
- Contrato do formato documentado em `docs/contracts/workspace.schema.json`.

### Recuperação de dados

- A carga agora **valida a integridade estrutural** (nó sem id/título/posição, ids
  duplicados, arestas órfãs, anexos malformados) e recusa dados inválidos
  preservando o arquivo.
- Arquivo criado por versão **mais recente** é recusado (`WorkspaceFutureVersionError`)
  em vez de ter o `schemaVersion` rebaixado em silêncio.
- Divergência entre `workspace.json` e a cópia local deixou de bloquear o aplicativo:
  abre o `RecoveryDialog`, onde o usuário pode usar o arquivo, usar a cópia local
  (o arquivo é preservado em `workspace.json.tmp-recovery-*` antes de ser
  substituído), exportar as duas cópias brutas ou sair sem alterar.

### Links e anexos

- **Correção crítica:** ao restaurar um Backup Total, referências internas
  `map://<id>` eram perdidas porque os mapas recebem ids novos na importação. Agora
  são remapeadas.
- Referências internas quebradas ficam visíveis na barra superior.
- Campo legado `links[]` descontinuado: convertido para anexos do tipo `url` na
  carga e na importação (apenas `http(s)`, sem duplicar destinos).
- Anexo repetido no mesmo nó é recusado; excluir um mapa referenciado pede
  confirmação informando quantos links ficarão quebrados.
- Links em notas Markdown não navegam mais o WebView: o clique é delegado ao mesmo
  caminho validado dos anexos (Opener do Tauri), restrito a `http(s)`.
- Detecção de extensões bloqueadas endurecida contra convenções do Windows
  (`arquivo.exe.`, `arquivo.exe::$DATA`).

### Interface

- Atalhos de teclado passaram a usar o estado atual: `Ctrl+Z`/`Ctrl+Shift+Z`,
  `Ctrl+C/V/D`, `Ctrl+N`, `Ctrl+A` e `Esc` funcionavam sobre o estado do primeiro
  render (ou não funcionavam).
- Exclusão de mapa sempre pede confirmação, com o título e o aviso de referências.
- `ErrorBoundary` global substitui a tela em branco em caso de exceção de render.
- Animações de modal migraram de `framer-motion` para CSS, respeitando
  `prefers-reduced-motion`.
- Dependências de produção reduzidas de 8 para 5 (`clsx`, `tailwind-merge` e
  `framer-motion` removidos; os dois primeiros só serviam a um helper não utilizado).
- CSP endurecida com `base-uri`, `object-src`, `frame-ancestors` e `form-action`.

### Testes

- Novos testes: referências internas, remapeamento em backup, migração de `links`,
  integridade na carga, versão futura, resolução de fontes no boot e um teste de
  componente com Testing Library cobrindo o fluxo `Ctrl+A` → `Delete` → `Ctrl+Z`.
