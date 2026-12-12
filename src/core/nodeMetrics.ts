// Métricas do nó usadas pelo canvas e pelos exportadores.
//
// Antes o desenho do nó era livre no DOM (largura entre 10 e 16 rem) e as
// conexões iam de centro a centro, então a linha passava por baixo do cartão e a
// mesma conexão era desenhada em lugares diferentes na tela e no arquivo.
//
// Aqui a caixa do nó é determinística e pura: o canvas usa a mesma largura que a
// exportação, e a conexão sai da borda real (regra do lado dominante), o que
// mantém tela, SVG, PNG, HTML e impressão coerentes.
//
// Duas garantias sustentam a ancoragem:
// 1. o cartão nunca fica menor que `nodeBox` (o canvas aplica `minHeight`), então
//    a borda real está sempre em cima do ponto calculado — nunca há vão;
// 2. o `EDGE_OVERLAP` enterra alguns pixels da conexão embaixo do cartão, o que
//    cobre arredondamento e diferença de fonte sem afetar o desenho.
//
// O `scale` do nó entra na conta: um círculo em 0.8 ocupa 80% da caixa, e antes
// a conexão parava 20% antes da borda (era a "conexão que se perde").

import type { MNode } from "./model";

export const NODE_MIN_WIDTH = 168;
export const NODE_MAX_WIDTH = 256;
export const NODE_MIN_HEIGHT = 56;
export const NODE_MAX_HEIGHT = 140;
export const NODE_CIRCLE_SIZE = 144;

/** Quanto a conexão avança para dentro do cartão (some embaixo dele). */
export const EDGE_OVERLAP = 8;

// Medalha do ícone (h-10 = 40px) + gap-3 (12px).
const ICON_SPACE = 52;
const ICON_MIN_HEIGHT = 40;

// Moldura do cartão: p-3 (12px de cada lado) + 1px de borda.
const FRAME = 12 + 1;

// Alturas reais do conteúdo no cartão (espelham as classes Tailwind do NodeView).
const TITLE_LINE = 20; // text-sm (14px) com leading-snug
const NOTE_GAP = 2; // mt-0.5
const NOTE_LINE = 16; // text-xs (12px) com leading-snug
const CHECK_GAP = 4; // mt-1
const CHECK_LINE = 15; // text-[10px] com line-height normal
const CHECK_SPACING = 2; // space-y-0.5
const ATTACH_GAP = 4; // mt-1
const ATTACH_LINE = 21; // chip com px-1.5 py-0.5

const TITLE_FONT = 7.4; // largura média de um caractere a 14px/600
const NOTE_FONT = 6.4; // idem a 12px/400

function textWidth(text: string, perChar: number) {
  // Palavras longas quebram; a estimativa usa o maior "pedaço" como piso.
  const longestWord = text.split(/\s+/).reduce((max, word) => Math.max(max, word.length), 0);
  return Math.max(longestWord, Math.min(text.length, 90)) * perChar;
}

export interface NodeBox {
  width: number;
  height: number;
}

/** Fator de escala do nó (1 quando não informado). */
export function nodeScale(node: MNode): number {
  const scale = node.scale ?? 1;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/**
 * Caixa do nó em pixels de mundo, sem o `scale`. Igual no canvas e na exportação.
 *
 * A largura é fixa (o cartão recebe `width`), então o texto sempre quebra dentro
 * dela. A altura é o mínimo garantido: o cartão pode crescer se o conteúdo real
 * precisar, mas nunca fica menor que isto — é o que impede vão na conexão.
 */
export function nodeBox(node: MNode): NodeBox {
  if (node.shape === "circle") return { width: NODE_CIRCLE_SIZE, height: NODE_CIRCLE_SIZE };

  const hasIcon = Boolean(node.icon);
  const iconSpace = hasIcon ? ICON_SPACE : 0;

  const title = node.title?.trim() ?? "";
  const note = node.note?.trim() ?? "";
  const contentWidth = Math.max(textWidth(title, TITLE_FONT), textWidth(note, NOTE_FONT));
  const width = Math.min(NODE_MAX_WIDTH, Math.max(NODE_MIN_WIDTH, Math.round(iconSpace + contentWidth + FRAME * 2)));

  const available = Math.max(40, width - iconSpace - FRAME * 2);
  // A quebra considera o texto inteiro; a largura considera o maior "pedaço".
  const titleLines = Math.max(1, Math.ceil((title.length * TITLE_FONT) / available));
  // O cartão corta a nota em duas linhas (line-clamp-2); estimar além disso
  // alargava o nó sem motivo e abria vão na conexão.
  const noteLines = note ? Math.min(2, Math.ceil((note.length * NOTE_FONT) / available)) : 0;
  const checklistRows = Math.min(2, node.checklist?.length ?? 0) + ((node.checklist?.length ?? 0) > 2 ? 1 : 0);
  const hasAttachments = Boolean(node.attachments?.length);

  const textHeight =
    titleLines * TITLE_LINE +
    (noteLines ? NOTE_GAP + noteLines * NOTE_LINE : 0) +
    (checklistRows ? CHECK_GAP + checklistRows * CHECK_LINE + (checklistRows - 1) * CHECK_SPACING : 0) +
    (hasAttachments ? ATTACH_GAP + ATTACH_LINE : 0);

  const contentHeight = Math.max(hasIcon ? ICON_MIN_HEIGHT : 0, textHeight);
  const height = Math.min(NODE_MAX_HEIGHT, Math.max(NODE_MIN_HEIGHT, Math.round(FRAME * 2 + contentHeight)));

  return { width, height };
}

export interface EdgeAnchors {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
}

/**
 * Pontos em que a conexão toca a borda de cada nó.
 *
 * A regra é o eixo dominante: se o deslocamento horizontal é maior, a linha sai
 * pelas laterais (esquerda/direita) na altura do centro; caso contrário, sai pelo
 * topo/base. Assim o ponto cai sempre sobre o retângulo do nó, sem atravessá-lo,
 * e não é preciso medir o DOM.
 *
 * O `scale` de cada nó entra na conta, e os dois pontos recuam `EDGE_OVERLAP`
 * para dentro do cartão.
 */
export function edgeAnchors(source: MNode, target: MNode): EdgeAnchors {
  const a = nodeBox(source);
  const b = nodeBox(target);
  const sa = nodeScale(source);
  const sb = nodeScale(target);
  const halfWSource = Math.max(0, (a.width * sa) / 2 - EDGE_OVERLAP);
  const halfHSource = Math.max(0, (a.height * sa) / 2 - EDGE_OVERLAP);
  const halfWTarget = Math.max(0, (b.width * sb) / 2 - EDGE_OVERLAP);
  const halfHTarget = Math.max(0, (b.height * sb) / 2 - EDGE_OVERLAP);

  const dx = target.x - source.x;
  const dy = target.y - source.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const direction = dx === 0 ? 1 : Math.sign(dx);
    return {
      sx: source.x + direction * halfWSource,
      sy: source.y,
      tx: target.x - direction * halfWTarget,
      ty: target.y,
    };
  }

  const direction = dy === 0 ? 1 : Math.sign(dy);
  return {
    sx: source.x,
    sy: source.y + direction * halfHSource,
    tx: target.x,
    ty: target.y - direction * halfHTarget,
  };
}
