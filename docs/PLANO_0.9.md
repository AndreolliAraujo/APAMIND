# Plano 0.9 — evolução do ApaMind em quatro pacotes

Aprovado em 2026-12-12. Este documento é a referência de escopo e ordem das entregas entre a
0.8.0 e a 0.10.0. Ele não substitui os testes, o `CHANGELOG.md` nem `docs/CONTEXTO_DO_PROJETO.md`.

## Princípios

1. **Valor visível por entrega.** Cada versão é instalável, testável pelo usuário e reversível.
2. **Risco crescente.** Mudanças de formato de dados ficam para o fim; o gosto visual é validado antes.
3. **Pacote D em fatias.** Nada de refactor geral antes de tudo: extrair só o que a feature da vez
   exige (padrão "strangler"). Refatorar as 3.900 linhas de `App.tsx` de uma vez foi descartado.
4. **Corte em vez de empurrar.** Se uma entrega estourar 50% da estimativa, o escopo é cortado.
5. **Nada de complexidade decorativa.** Recurso que não resolve dor real não entra.

## Pacotes

- **A — Editor.** Edição por teclado, toolbar contextual, acabamento do canvas, cara do app.
- **B — Arquivos e biblioteca.** Anexos sem digitar caminho, biblioteca de mapas.
- **C — Leitura e saída.** Outline, foco, apresentação, PDF.
- **D — Técnico.** Tokens, ícones, primitivos de UI, extração de componentes, memoização.

## Ordem de implementação

| Versão | Pacote | Entrega | Estimativa | Risco |
| --- | --- | --- | --- | --- |
| 0.9.0 | D0 + A1 | Base visual + edição por teclado e toolbar flutuante | 4 + 6 dias | Baixo |
| 0.9.1 | A2 | Acabamento do canvas + cabeçalho/sidebar reorganizados | 6 dias | Baixo |
| 0.9.2 | A2.1 | Correções do teste + galeria com organogramas de linha reta | 2 dias | Baixo |
| 0.9.3 | B1 + D1 | Arquivos sem digitar caminho + `Inspector` extraído | 5 dias | Médio |
| 0.9.4 | A2.2 | Correção do arrastar-e-soltar da 0.9.3 | 1 dia | Baixo |
| 0.9.5 | C | Outline, foco, apresentação, PDF | 6 dias | Baixo |
| 0.9.6 | B2 + D2 | Biblioteca de mapas + componentes finais | 8 dias | Baixo |
| 0.10.0 | B3 (condicional) | Anexos gerenciados (cópia + backup com arquivos) | 6 dias | Alto |

Justificativa da ordem:

1. teclado e visual mudam a percepção do app na primeira semana;
2. D0 só faz o que A1 precisa; D1 e D2 só o que B1 e B2 exigem;
3. uma dor por versão (edição, arquivos, leitura, biblioteca);
4. campos novos no workspace são opcionais, então mapas antigos abrem iguais.

## 0.9.0 — "Editar sem mouse" (D0 + A1)

**Experiência esperada:** selecionar um nó e teclar `Tab` cria um filho já em edição; `Enter` cria
irmão; `F2` renomeia; `Esc` cancela. Ao selecionar, aparece uma barra flutuante com seis ações
(filho, irmão, nota, ícone, cor, excluir). `Ctrl+/` abre o painel de atalhos. Nenhuma ação essencial
depende do botão direito.

**D0 — fundação (4 dias):**

- `src/ui/tokens.ts` com classes semânticas (painel, campo, botão, superfície de diálogo, texto
  secundário), substituindo as strings repetidas de `App.tsx` e dos componentes.
- `src/components/Icon.tsx` com conjunto próprio de ícones SVG (sem dependência nova), no lugar dos
  emojis de interface.
- Primitivos `Modal`, `ConfirmDialog` e `Toast` (acessíveis: `Esc`, foco preso, `aria`), substituindo
  os 10 diálogos duplicados e os `window.alert`/`window.confirm`.
- Extrair `NodeView` (memoizado) e `EdgeLayer`; handlers estáveis por ref para o memo funcionar.
- Testes de componente para `Modal`, `ConfirmDialog` e `Toast`.

**A1 — teclado e toolbar (6 dias):**

- `Tab` filho, `Enter` irmão, `Shift+Tab` pai, `F2`/duplo clique edição in-line, `Esc` cancela.
- Nó novo entra em edição imediata.
- Toolbar flutuante contextual sobre o nó selecionado (6 ações + "···").
- Painel de atalhos (`Ctrl+/`).
- Rótulos em português ("Search" → "Buscar"; "Hierarquico" → "Hierárquico").

**Aceite:** criar e editar 10 nós sem tocar no mouse e sem abrir o inspetor.

**Fora de escopo:** command palette (`Ctrl+K`).

## 0.9.1 — "Acabamento do canvas" (A2)

- Nó com quebra de texto e auto-tamanho; fim do truncamento.
- Conexão ancorada na borda do nó, com a mesma geometria nos exportadores.
- Cor do ramo herdada do pai, com sobrescrita por nó.
- Guias de alinhamento e snap suave ao arrastar.
- Cabeçalho reorganizado; avisos (gravação, links quebrados) vão para `Toast`.
- Sidebar: a folha de atalhos fixa sai; o cheat sheet vira o modal do `Ctrl+/`.
- Galeria de templates com miniatura (reaproveitando `PresetPreview`) + "mapa em branco".
- Cortável se estourar: seta/rótulo na conexão.

## 0.9.3 — "Arquivos sem digitar caminho" (B1 + D1)

- Plugin `dialog` do Tauri com escopo mínimo em `src-tauri/capabilities/default.json` (revisão de
  segurança obrigatória; sem shell, sem curinga de filesystem).
- Arrastar-e-soltar arquivos no canvas e no modal de anexo (desktop e web).
- Pré-visualização de imagem/PDF no modal de anexos.
- Diálogo nativo de "salvar como" para exportações.
- D1: extrair `Inspector` e `Sidebar` do `App.tsx`; estado continua no `App`.
- **Aceite:** anexar, abrir e visualizar um arquivo sem nunca digitar `C:\`.

## 0.9.5 — "Ler e apresentar" (C)

- Alternador **Mapa / Outline**; outline editável com `Tab`/`Shift+Tab` e `Ctrl+↑/↓`.
- Modo foco (`Ctrl+.`).
- Apresentação sequencial nó a nó (setas, `Esc`); slides ficam fora de escopo.
- Exportar PDF via impressão do sistema ("Imprimir → Salvar como PDF"), sem biblioteca nova.
- **Aceite:** abrir mapa, ir ao outline, voltar, apresentar e gerar PDF.

## 0.9.6 — "Biblioteca" (B2 + D2)

- Campos opcionais no workspace: `favorite`, `folderId` e lista de pastas; atualizar
  `docs/contracts/workspace.schema.json` e os testes de integridade.
- Busca global por título, nota e checklist, levando ao nó.
- Recentes, favoritos, pastas simples, miniaturas e alternância grade/lista.
- D2: extrair `Canvas` e barra superior; manter estado no `App`; `React.memo` onde houver ganho
  medido. Sem reescrever o estado.
- **Aceite:** com 20+ mapas, encontrar qualquer um em menos de 5 segundos.

## 0.10.0 — condicional

**Anexos gerenciados:** copiar o arquivo para um cofre dentro dos dados do app e incluí-lo no Backup
Total. Resolve a limitação "anexo é caminho, mover quebra o vínculo", mas mexe em formato de backup,
espaço em disco e limpeza de órfãos. Só entra se o uso real mostrar necessidade.

## Cortado por baixo retorno

| Item | Motivo |
| --- | --- |
| Colaboração em tempo real, contas, assinatura | fora do posicionamento local-first |
| Whiteboard completo (formas, post-its, frames) | produto novo, não melhoria |
| Exportação DOCX/PPTX | dependência pesada, uso raro; PDF cobre |
| Histórico de versões com comparação | caro e pouco usado; já existe backup |
| Dezenas de temas prontos | 4–6 temas bons bastam |
| Command palette (`Ctrl+K`) | superfície nova sem dor demonstrada |
| Virtualização de canvas e store global | só se a medição mostrar necessidade |
| Migração total para `@tauri-apps/api` | risco no fechamento protegido, ganho nulo ao usuário |
| Tags além de pastas | pastas + busca resolvem |
| Boundary/grupos, ícones de conexão | enfeite caro no primeiro ciclo |

## Regras de execução

1. Uma branch e um PR por versão, com `npm run ci` verde.
2. Tag de rollback antes de cada versão (`rollback/pre-0.9.x`).
3. `CHANGELOG.md` e *version bump* em cada entrega; instalador gerado.
4. Campos novos de dados são opcionais; `workspace.json` antigo abre e salva sem perda.
5. Nenhuma permissão Tauri ampliada sem justificativa escrita em `docs/`.
6. Ao fim de cada versão: o que mudou, o que testar manualmente e o que foi cortado.

## Estado de execução

- **2026-12-12** — tag `rollback/pre-0.9.0` criada em `b226e1c`; branch `feat/0.9.0`.
- Antes de iniciar: correção pendente em anexos (aspas em caminho colado) foi concluída e commitada.
- **0.9.0 concluída**: tokens, ícones, `Modal`/`ConfirmDialog`/`Toast`, `NodeView` memoizado,
  edição por teclado (`Tab`/`Enter`/`Shift+Tab`/`F2`/`Esc`), barra flutuante e painel de atalhos.
  237 testes verdes; nenhuma mudança no formato do workspace.
- **Desvios registrados**: `EdgeLayer` ficou para a 0.9.1 (a geometria de aresta muda lá de qualquer
  forma) e o botão "cor" da barra flutuante virou "estilo", que abre o inspetor — evita um popover
  novo só para escolher tom.
- **Instalador da 0.9.0** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.0_x64-setup.exe`,
  2.394.554 bytes, SHA-256 `CF9F057D801B50CE025D94A892B9163A7F024B248BBF82AAA2D1F86A29C4BAB7`.
- Branch `feat/0.9.0` publicada; PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.0`.

## 0.9.1 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.1` criada; branch `feat/0.9.1`.
- **0.9.1 (A2) concluída**: conexões ancoradas na borda (`edgeAnchors`), cor do ramo pelo tom da
  origem (com variante de hover e tema), nós com largura determinística e quebra de linha
  (`nodeBox`), guias de alinhamento com encaixe (centro-a-centro, limiar 6 px sensível ao zoom) e
  galeria de modelos com miniaturas SVG + "Mapa em branco". 245 testes verdes; nenhuma mudança no
  formato do workspace.
- **Desvios registrados**: `EdgeLayer` (extração da camada de arestas), seta/rótulo na aresta e o
  redesenho completo da sidebar ficaram fora desta entrega (baixo valor vs. risco). A sidebar
  recebeu apenas ajustes leves; o overflow do cabeçalho ficou para uma entrega futura.
- **Instalador da 0.9.1** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.1_x64-setup.exe`,
  2.395.834 bytes, SHA-256 `8DE92A2EC0E274893893CE98A41E853D211B450D2D6C541E30AB4B0B42F952B8`.
- Branch `feat/0.9.1` publicada; PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.1`.

## 0.9.2 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.2` criada; branch `feat/0.9.2` (empilhada na 0.9.1).
- **Origem**: teste do usuário na 0.9.1. Feedback: conexões "se perdendo" em alguns nós, tom do filho
  herdado corretamente, galeria funcionando mas com prévia fraca e sem modelos de linha reta.
- **Correções**: `edgeAnchors` passa a considerar `nodeScale` (a âncora dos círculos em 0.8 parava
  ~20% antes da borda), o cartão recebe `minHeight: nodeBox(...)` (nunca menor que a caixa prevista),
  a estimativa de altura espelha as medidas reais do cartão, a medalha do ícone só existe quando há
  ícone (o quadro cinza vazio saiu) e o botão de colapsar flutua na borda direita — antes ele roubava
  32px do título e "Operações" quebrava no meio da palavra.
- **Galeria**: agrupada por desenho de conexão ("Mapas mentais" / "Organogramas e fluxos"), com nome
  visível em cada card, prévia fiel (mesmas posições, formas e geometria do mapa criado, incluindo
  espinha de peixe e eixo da linha do tempo) e dois modelos novos: **EAP do projeto** e **Fluxo
  vertical**. Hierárquico e Árvore à esquerda saíram da galeria (variações diretas de Organograma e
  Árvore à direita); continuam válidos para mapas antigos.
- **Arranjo na criação**: `createMap` grava `layoutPreset` para organograma, árvore, fluxo, kanban,
  espinha de peixe e linha do tempo — antes escolher "Organograma" entregava um mapa em curvas até
  pedir "Organizar".
- **Verificação**: 252 testes verdes; nova checagem garante que nenhum template posiciona cartões
  sobrepostos. Medição no navegador (CDP) confirmou distância 0 entre as 13 conexões do mapa real do
  usuário e a borda dos cartões, incluindo os nós com `scale`.
- **Instalador da 0.9.2** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.2_x64-setup.exe`,
  2.394.292 bytes, SHA-256 `0C2FED6470F239C0A43C82B598FC27D2E6A3EC292025F427FA9AEE150FD4B295`.
- Branch `feat/0.9.2` publicada (empilhada na `feat/0.9.1`); PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.2`.

## 0.9.3 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.3` criada; branch `feat/0.9.3` (empilhada na 0.9.2).
- **B1 (arquivos sem digitar caminho)**: plugin `dialog` do Tauri registrado em `lib.rs` e liberado
  apenas com `dialog:allow-open` e `dialog:allow-save`; `fs:allow-write-file` restrito a
  `$DOCUMENT`, `$DOWNLOAD`, `$DESKTOP` e `$PICTURE`; protocolo de asset habilitado no mesmo escopo
  (com `protocol-asset` no `Cargo.toml`) só para `img-src` da CSP. O diálogo de anexo ganhou
  "Escolher…" filtrado por tipo, arrastar-e-soltar (nativo no desktop, com explicação no navegador)
  e miniatura de imagem; exportações passaram pelo "salvar como" do sistema, com o download do
  navegador como reserva e aviso do resultado em `Toast`.
- **D1 (extração)**: `Inspector` e `Sidebar` viraram componentes; `App.tsx` caiu de 3.949 para
  3.620 linhas mesmo com a funcionalidade nova dentro. `AttachmentDialogs` e `AttachmentPreview`
  receberam o que era exclusivo de anexo, e `src/nativeFiles.ts` concentrou o acesso ao sistema.
- **Desvios registrados**: prévia embutida de **PDF** ficou de fora. Renderizar PDF exigiria um
  motor próprio (biblioteca nova, peso no bundle) ou liberar `frame-src` na CSP — e o WebView2 não
  renderiza PDF dentro de frame de forma confiável. A lista de anexos mostra o ícone do tipo e o
  botão "Abrir" entrega o arquivo ao visualizador do sistema. Ficou registrado como corte, não como
  pendência.
- **Verificação**: 294 testes verdes (42 novos: `nativeFiles`, `attachmentPaths`, `Inspector`,
  `Sidebar`, `AttachmentDialogs` e três fluxos de anexo no `App`). `securityConfig.test.ts` agora
  trava o escopo novo (diálogo sem `default`, gravação só nas quatro pastas, asset só em `img-src`).
  `cargo check` validou a configuração e as permissões. No navegador, com um Tauri falso, conferiu-se
  o contrato real dos comandos (`plugin:dialog|open` e `plugin:dialog|save` com o payload esperado),
  o preenchimento de caminho/tipo/nome, o aviso de pasta fora do escopo e o recado do `Toast` quando
  a gravação falha. Duas correções nasceram dessa conferência: o nome do anexo não acompanhava um
  segundo arquivo escolhido, e arrastar arquivo no navegador fazia o WebView sair do app.
- **Instalador da 0.9.3** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.3_x64-setup.exe`,
  2.517.426 bytes, SHA-256 `907E2F604F7371ECCFD4BCDD611967652F3494A58EE7FDF0F33B47C6E629471A`.
  Cresceu ~123 KB sobre a 0.9.2 por causa do plugin de diálogo (`rfd`) e do `protocol-asset`.
- Branch `feat/0.9.3` publicada (empilhada na `feat/0.9.2`); PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.3`.
- **Falha encontrada no teste do usuário**: o arrastar-e-soltar não funcionava (itens 2 e 3 do
  roteiro). O resto da entrega passou. Corrigido na 0.9.4.

## 0.9.4 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.4` criada em `463ba7a`; branch `feat/0.9.4` (empilhada na
  0.9.3).
- **Causa**: o callback de `onDragDropEvent` recebe o **Evento** e os dados vêm em `event.payload`
  (`{ type, paths, position }`); o código lia tudo na raiz, então `type` era `undefined` e cada
  evento era descartado. Como o Tauri já intercepta o arquivo solto, o resultado era silêncio total.
- **Correção**: `listenFileDrop` normaliza a partir de `event.payload` (com a raiz como reserva). O
  teste passou a reproduzir o contrato real — o da 0.9.3 repetia a suposição errada e por isso
  passou verde com a funcionalidade quebrada.
- **Verificação**: 294 testes verdes e, no navegador, um Tauri simulado instalado **antes** do boot
  (para o listener registrar como no desktop): dois arquivos soltos no centro de um cartão foram
  anexados àquele cartão (aviso "2 anexos adicionados a …" e selo atualizado) e, com o diálogo
  aberto, o soltar preencheu caminho, nome e tipo. Sem justificativa para nova permissão: nenhuma
  foi tocada.
- **Instalador da 0.9.4** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.4_x64-setup.exe`,
  2.514.655 bytes, SHA-256 `74AC0A62C3A2955BC158EC9254A7BD6C931B9F7263DA7674114ACA80EDF0256C`.
  Substitui a 0.9.3, cujo arrastar-e-soltar não funcionava.
- Branch `feat/0.9.4` publicada (empilhada na `feat/0.9.3`); PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.4`.
- Próxima: **0.9.5 (C — ler e apresentar)**.

## 0.9.5 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.5` criada em `a102209`; branch `feat/0.9.5` (empilhada na
  0.9.4).
- **C (ler e apresentar)** entregue em quatro blocos, cada um com `npm run ci` verde:
  1. **Alternador Mapa / Estrutura** (`Ctrl+Shift+E`), com leitura em ordem de árvore, título
     editável por linha, marcas de nota/checklist/anexo e teclado de outline: `Enter` cria irmão,
     `Tab` rebaixa, `Shift+Tab` promove, `Ctrl+↑/↓` move e `Esc` volta ao mapa. Operações puras em
     `src/core/outline.ts` (a ordem dos irmãos vem da ordem das conexões; o canvas não se move) e
     todas passam pelo histórico (`Ctrl+Z` desfaz).
  2. **Modo foco** (`Ctrl+.`): sem cabeçalho, painel, inspetor e minimapa; saída pelo botão no canto
     ou por `Esc`, com seleção e inspetor preservados.
  3. **Apresentação nó a nó** (`Ctrl+Shift+A` ou botão): começa no nó selecionado, segue a ordem do
     outline, mostra caminho, título, nota, checklist e anexos; setas/`PageUp`/`PageDown`/espaço/
     `Home`/`End` e `Esc`. Slides ficaram fora, como previsto.
  4. **PDF pela impressão do sistema**: uma folha própria fica montada no `<body>` e esconde o app no
     CSS de impressão; o botão "PDF (Imprimir)" chama `window.print()` e o usuário escolhe "Salvar
     como PDF". Sem biblioteca nova. O mapa é reduzido para uma página A4 deitada e imprime título,
     nota, dois itens do checklist e contagem de anexos; o Minimalista usa o fundo e as medidas dele.
     O diálogo lembra de desmarcar "Cabeçalhos e rodapés" (o WebView2 os inclui por padrão).
- **Correção nascida da conferência**: em mapas reais, um nó pode ter duas ou três conexões de
  entrada. Ao rebaixar/promover, a conexão que define o pai podia ir para depois de outra e o nó
  trocava de pai na leitura. Agora essa conexão fica sempre antes das demais que apontam para o nó.
- **Desvios/cortes registrados**: raiz não se move nem se rebaixa (ordem das raízes = ordem de
  criação) e o primeiro nível não sobe, para não criar raiz solta. O PDF não é gravado pelo app:
  depende do "Salvar como PDF" do diálogo do sistema (é o que mantém o custo zero de dependência).
  A apresentação não tem slides nem transições — cada tópico é uma tela.
- **Verificação**: 334 testes verdes (40 novos: 18 do núcleo do outline, 7 do alternador/edição no
  editor, 3 do foco, 3 da apresentação, 6 da folha de impressão e 3 do PDF na interface). Bundle:
  434,75 kB (gzip 135,71 kB). No navegador (Edge headless via CDP, mapa real `APAservices`):
  estrutura com 14 tópicos e profundidades corretas, `Enter`/`Tab` em DOM real, apresentação com
  caminho e progresso, foco escondendo o cabeçalho e PDF de **1 página A4 deitada** (841,92 ×
  594,96 pt). Nenhuma permissão Tauri foi tocada.
- **Cabeçalho**: com os controles novos (foco, apresentar e alternador), o título era espremido em
  1440 px. O alternador virou um botão único (o rótulo diz o destino), "Foco" e "Buscar" ficam só
  com ícone no tamanho padrão da janela (o texto volta em telas ≥1536 px) e o cabeçalho quebra linha
  em vez de cortar o título: uma linha em 1440 px, três em 1024 px.
- **Instalador da 0.9.5** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.5_x64-setup.exe`,
  2.520.313 bytes, SHA-256 `E78583E1A8105A3083C25A443D0D0F290841A912415C52D4A7AF8572C8E06C7A`.
- Branch `feat/0.9.5` publicada (empilhada na `feat/0.9.4`); PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.5`.
- Próxima: **0.9.6 (B2 + D2 — biblioteca de mapas)**, depois de validar a 0.9.5 instalada.

## 0.9.6 — registros de execução

- **2026-12-12** — tag `rollback/pre-0.9.6` criada em `b65373e`; branch `feat/0.9.6` (empilhada na
  0.9.5).
- **B2 (biblioteca)** entregue em dois blocos, cada um com `npm run ci` verde:
  1. **Campos opcionais no workspace** (`0e0628c`): `map.favorite`, `map.folderId` e
     `workspace.folders` (`{ id, name }`). O contrato em `docs/contracts/workspace.schema.json` foi
     atualizado (inclusive os modelos que faltavam na enumeração) e a integridade passou a recusar
     pastas repetidas/sem id/sem nome, `favorite` não booleano e `folderId` apontando para pasta
     inexistente. A migração preserva os campos e **descarta** o `folderId` morto: `migrateWorkspace`
     reconstrói os mapas campo a campo, então o que não fosse explicitamente copiado sumiria no
     próximo salvamento — daí os testes de ida e volta.
  2. **Tela da biblioteca** (`3573641`): modal com grade/lista (preferência no `localStorage`, não no
     workspace), busca global no título do mapa, título do nó, nota, Markdown e itens de checklist,
     com normalização de acentos; resultados de tópicos mostram mapa e trecho e abrem o mapa já no nó
     (centraliza, seleciona e aplica zoom 120%). Favoritos sem abrir o mapa, pastas de um nível com
     criar/renomear/excluir (excluir pede confirmação e devolve os mapas para "Sem pasta"), filtros e
     faixa de recentes. `src/core/library.ts` é puro (filtro, ordenação, recentes, busca) e
     `MapThumbnail` desenha a miniatura a partir de nós e conexões, sem captura de tela.
- **D2 (extração, parcial)** (`bcc36c1` + `44e055f`): a barra superior saiu do `App` para
  `src/components/AppHeader.tsx` (interface explícita de props e callbacks, testada); o `App` caiu de
  3.983 para 3.557 linhas e o `MapThumbnail` ficou memoizado. A extração do `Canvas` foi **cortada**:
  levaria arrasto, conexão, laço e minimapa para um componente novo sem ganho medido, com risco
  alto no editor; fica como dívida junto de `EdgeLayer`.
- **Decisões de escopo**: recentes usam o `ts` do mapa (última alteração), sem campo novo de "última
  abertura"; pastas têm um nível; a busca limita os tópicos a 30 resultados; favorito/pasta são
  metadados do workspace e não entram no desfazer por mapa; excluir pasta nunca apaga mapa.
- **Verificação**: 375 testes verdes em 37 arquivos (41 novos: 6 dos campos novos, 12 do núcleo da
  biblioteca, 9 do componente, 4 da integração no editor, 10 da barra superior). Bundle: 453,33 kB
  (gzip 140,70 kB). No navegador (Edge headless via CDP, 24 mapas reais): 24 cartões, 5 favoritos,
  8 mapas na pasta "Clientes", busca "orcamento" achando "Orçamento confidencial" em ~51 ms, abertura
  do nó no mapa certo (zoom 120%, selecionado), alternância grade/lista lembrada, exclusão de pasta
  devolvendo o mapa para "Sem pasta". Cabeçalho em 1440 px: uma linha, 55 px, sem transbordo; em
  1024 px quebra em três linhas em vez de cortar o título. Nenhuma permissão Tauri foi tocada e
  nenhuma dependência entrou.
- **Instalador da 0.9.6** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.6_x64-setup.exe`,
  2.526.509 bytes, SHA-256 `B1FA79CA844D877C6EF6F1823B7092E0D596268C04FC1BDFDE40BFB08D590FC2`.
- Branch `feat/0.9.6` publicada (empilhada na `feat/0.9.5`); PR a abrir em
  `https://github.com/AndreolliAraujo/APAMIND/pull/new/feat/0.9.6`.
- Próxima: **0.10.0 é condicional** (anexos gerenciados) — só entra se o uso real da biblioteca e da
  apresentação mostrar necessidade; caso contrário, a série 0.9 fecha na 0.9.6 e o próximo passo é
  validar os instaladores e abrir/mergear a pilha de PRs.

## 0.9.7 — registros de execução

- **2026-12-13** — tag `rollback/pre-0.9.7` criada em `750b527`; branch `feat/0.9.7` (empilhada na
  0.9.6), com o commit de código (`c084f86`), o de release (`96a7804`) e os ajustes de documentação
  seguintes.
- **Origem**: teste do usuário na 0.9.6. Três pontos: (1) em nós sem ícone, mudar a "cor do ícone" só
  alterava a conexão; (2) título de nós sem ícone não centralizado; (3) lista de mapas com
  `max-h-44` e espaço sobrando. O usuário sugeriu uma paleta única com destinos (ícone, linha, borda).
- **Cores**: `node.lineColor` opcional separa a cor da conexão do tom do ícone. `branchStroke` virou
  função pura em `src/ui/theme.ts` (testada) e a ordem é cor própria → tom → cor padrão, com o tom 16
  (transparente) mantendo a cor padrão. A migração e a importação copiam o campo; a integridade
  acusa tipo inválido (`bad-node-line-color`). O Inspetor tem **uma paleta e três alvos** — Ícone
  (17 tons, com transparente), Linha e Borda (16 tons) — mais seletor nativo e `↺` para linha/borda.
  A borda continua sendo um override; as três cores entram no desfazer pelo snapshot normal do nó.
- **Decisão**: a cor de linha vale só para o canvas; SVG, PNG, HTML e impressão já saíam com conexões
  neutras e continuam iguais, então o contrato de exportação não mudou. Não foi criado `iconColor`
  separado: o ícone continua no tom (a paleta `TONE_HEX`), a novidade é a linha própria.
- **Alinhamento**: nós sem ícone com `text-center` e chip de anexo centralizado; no círculo o bloco de
  texto perdeu o `flex-1`, então o `justify-center` do container centraliza o grupo inteiro. Nó com
  ícone continua com o ícone à esquerda e o texto ao lado.
- **Barra lateral e altura**: lista sem `max-h-44` (`flex-1 min-h-0`); raiz do app em `h-screen` +
  linha `h-full min-h-0` + `section min-h-0`. Achado na conferência: com o Inspetor aberto o
  documento ia a 1.208 px numa janela de 808 px (o painel crescia em vez de rolar) e o rodapé da
  barra lateral saía da tela. A verificação passou a medir `documentElement.scrollHeight ==
  innerHeight` (808) e `Inspector.clientHeight` 808 com `scrollHeight` 1.206.
- **Verificação**: 389 testes verdes em 40 arquivos (14 novos: 3 de `branchStroke`, 4 de `lineColor`
  na migração/importação/integridade, 5 do `NodeView` e 2 do Inspetor). Bundle: 456,10 kB (gzip
  141,84 kB). Edge headless 1440 × 900 (`.tmp/check-097.mjs`): alvos pressionados corretamente,
  17 tons no ícone e 16 em linha/borda, linha laranja só nas conexões (ícone verde preservado),
  borda vermelha, as duas cores persistindo após recarregar, lista de 12 mapas com 624 px sem rolagem
  e atalhos visíveis, altura da janela respeitada e deslocamento horizontal zero nos nós sem ícone.
- **Dependências/CI**: `dompurify` 3.4.17 → 3.5.1 (duas advisories de `SAFE_FOR_TEMPLATES` que o
  `npm audit --omit=dev` passou a acusar; zero dependências novas). O lockfile também foi corrigido:
  a entrada aninhada `cssstyle/node_modules/rrweb-cssom` dizia 0.9.0 apontando para o tarball 0.8.0,
  e o `npm ci` do runner recusava o arquivo inteiro — o problema existia desde antes e só apareceu
  quando o primeiro PR da série finalmente rodou o CI de verdade.
- **Instalador da 0.9.7** (não assinado, regerado após o ajuste de dependências):
  `src-tauri/target/release/bundle/nsis/APAMIND_0.9.7_x64-setup.exe`, 2.524.240 bytes, SHA-256
  `B53E7D89E3010EAC5CA241D87535DAC7A2A00F6DFA660B5A551A0627DC6A0239`.
- **PR #7**: a pilha inteira (0.9.0 → 0.9.7) foi consolidada em um único PR, já que as branches
  anteriores nunca chegaram a abrir PR — `https://github.com/AndreolliAraujo/APAMIND/pull/7`.
  O CI do PR ficou verde depois de duas correções de dependências (ver acima) e o PR foi **mesclado
  em 2026-12-13** no merge commit `0194f9e`; o push em `main` rodou o CI de novo e passou.
- Próxima: validar o teste da 0.9.7 instalada. A 0.10.0 (anexos gerenciados) segue condicional ao uso
  real; qualquer pacote novo nasce de `main`, não de branch empilhada.

## 0.9.8 — registros de execução

- **2026-12-13** — tag `rollback/pre-0.9.8` criada em `c4a8651`; branch `feat/0.9.8` aberta direto de
  `main` (a série 0.9 já estava mesclada, então não houve empilhamento).
- **Origem**: teste do usuário na 0.9.7. O botão `Painel`/`Ocultar` do canto direito repetia a função do
  botão de três linhas e aparecia cortado pela borda quando o Inspetor abria. Pedido: remover o botão e
  destacar o de três linhas.
- **Ajuste**: o `AppHeader` perdeu o botão com rótulo `Painel`/`Ocultar` (e o par de chevrons que só ele
  usava). O botão de menu passou a usar o ícone `menu`, ganhou `aria-pressed` e o `title`
  "Recolher/Mostrar menu lateral", e veste a cor da marca — mais forte com o painel aberto. O estado
  (`sidebarOpen`), os atalhos e o layout não mudaram; o espaço do botão removido ficou livre.
- **Testes**: 391 em 40 arquivos (2 novos: um único controle com `aria-pressed`, e ausência de
  `Painel`/`Ocultar` no cabeçalho).
- **Verificação**: Edge headless 1440 × 900 (`.tmp/check-098.mjs` e `.tmp/crop-098.mjs`): um só botão
  "Alternar barra lateral", `aria-pressed` acompanhando o estado, nenhum botão `Painel`/`Ocultar`,
  janela sem rolagem (900 = 900), cabeçalho de 56 px com a barra fechada e destaque legível nos dois
  temas.
- **Instalador** (não assinado): `src-tauri/target/release/bundle/nsis/APAMIND_0.9.8_x64-setup.exe`,
  2.525.890 bytes, SHA-256 `48C070553D7D6EA1375E059BED35EFF6D836F5C2946963495B12F0DE54B6904A`.
- **Housekeeping**: as branches remotas já contidas em `main` (0.9.0 → 0.9.7, `fix/*`, `docs/*`)
  foram apagadas depois do merge — `git push origin --delete` nas 12 que existiam, mais as locais;
  ficaram `main` e as tags. A 0.9.8 ganhou a primeira Release publicada desde a v0.7.4, com o
  instalador anexado e o SHA-256 nas notas.
- **PR #9** (`feat/0.9.8` → `main`): commit de código `8fc1f9b`, de release `67acea7`; CI verde no PR e
  **mesclado em 2026-12-13** no merge commit `6d50abe`, com o push em `main` também verde.
- **Release v0.9.8**: `https://github.com/AndreolliAraujo/APAMIND/releases/tag/v0.9.8`, com
  `APAMIND_0.9.8_x64-setup.exe` anexado. O download foi conferido: 2.525.890 bytes e o mesmo SHA-256
  do arquivo local.
- Próxima: o teste da 0.9.8 instalada e, depois, a decisão sobre a 0.10.0 (anexos gerenciados), que segue
  condicional ao uso real.


