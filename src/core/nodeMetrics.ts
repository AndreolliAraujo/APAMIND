// Métricas do nó usadas pelo canvas e pelos exportadores.
//
// Antes o desenho do nó era livre no DOM (largura entre 10 e 16 rem) e as
// conexões iam de centro a centro, então a linha passava por baixo do cartão e a
// mesma conexão era desenhada em lugares diferentes na tela e no arquivo.
//
// Aqui a caixa do nó é determinística e pura: o canvas usa a mesma largura que a
// exportação, e a conexão sai da borda real (regra do lado dominante), o que
// mantém tela, SVG, PNG, HTML e impressão coerentes.

import type { MNode } from "./model";

export const NODE_MIN_WIDTH = 168;
export const NODE_MAX_WIDTH = 256;
export const NODE_MIN_HEIGHT = 56;
export const NODE_MAX_HEIGHT = 140;
export const NODE_CIRCLE_SIZE = 144;

// Padding horizontal do cartão (p-3 = 12px de cada lado) e espaço do ícone
// (40px do bloco + 12px de gap).
const PADDING_X = 12;
const ICON_SPACE = 52;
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

/** Caixa estimada do nó em pixels de mundo. Igual no canvas e na exportação. */
export function nodeBox(node: MNode): NodeBox {
  if (node.shape === "circle") return { width: NODE_CIRCLE_SIZE, height: NODE_CIRCLE_SIZE };

  const title = node.title?.trim() ?? "";
  const note = node.note?.trim() ?? "";
  const contentWidth = Math.max(textWidth(title, TITLE_FONT), textWidth(note, NOTE_FONT));
  const width = Math.min(
    NODE_MAX_WIDTH,
    Math.max(NODE_MIN_WIDTH, Math.round(ICON_SPACE + contentWidth + PADDING_X * 2)),
  );

  const available = Math.max(40, width - ICON_SPACE - PADDING_X * 2);
  // A quebra considera o texto inteiro; a largura considera o maior "pedaço".
  const titleLines = Math.max(1, Math.ceil((title.length * TITLE_FONT) / available));
  const noteLines = note ? Math.ceil((note.length * NOTE_FONT) / available) : 0;
  const checklistLines = Math.min(2, node.checklist?.length ?? 0);
  const attachmentLines = node.attachments?.length ? 1 : 0;

  const textHeight = titleLines * 20 + noteLines * 16 + checklistLines * 14 + attachmentLines * 18;
  const height = Math.max(NODE_MIN_HEIGHT, Math.min(NODE_MAX_HEIGHT, Math.round(textHeight + PADDING_X * 2)));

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
 */
export function edgeAnchors(source: MNode, target: MNode): EdgeAnchors {
  const a = nodeBox(source);
  const b = nodeBox(target);
  const dx = target.x - source.x;
  const dy = target.y - source.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const direction = dx === 0 ? 1 : Math.sign(dx);
    return {
      sx: source.x + (direction * a.width) / 2,
      sy: source.y,
      tx: target.x - (direction * b.width) / 2,
      ty: target.y,
    };
  }

  const direction = dy === 0 ? 1 : Math.sign(dy);
  return {
    sx: source.x,
    sy: source.y + (direction * a.height) / 2,
    tx: target.x,
    ty: target.y - (direction * b.height) / 2,
  };
}
