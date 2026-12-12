import { describe, expect, it } from "vitest";
import { mkNode } from "./model";
import {
  EDGE_OVERLAP,
  NODE_MAX_WIDTH,
  NODE_MIN_HEIGHT,
  NODE_MIN_WIDTH,
  edgeAnchors,
  nodeBox,
  nodeScale,
} from "./nodeMetrics";

const node = (title: string, note = "", x = 0, y = 0) => mkNode(title, note, x, y, 0);

describe("nodeBox", () => {
  it("cresce com o texto e para no limite máximo", () => {
    const small = nodeBox(node("Oi"));
    const medium = nodeBox(node("Um título de tamanho médio para o cartão"));
    const huge = nodeBox(node("x".repeat(200)));

    expect(small.width).toBe(NODE_MIN_WIDTH);
    expect(medium.width).toBeGreaterThan(small.width);
    expect(huge.width).toBe(NODE_MAX_WIDTH);
    expect(huge.height).toBeGreaterThan(medium.height);
  });

  it("trata nota e checklist como conteúdo adicional", () => {
    const plain = nodeBox(node("Tarefa"));
    const withNote = nodeBox(node("Tarefa", "Uma nota de apoio razoavelmente longa para ocupar linha"));
    const withChecklist = nodeBox({ ...node("Tarefa"), checklist: [{ text: "a", done: false }] });

    expect(withNote.height).toBeGreaterThan(plain.height);
    expect(withChecklist.height).toBeGreaterThan(plain.height);
  });

  it("devolve espaço ao texto quando o nó não tem ícone", () => {
    const title = "Um título médio de teste";
    const withoutIcon = nodeBox(node(title));
    const withIcon = nodeBox({ ...node(title), icon: "💡" });

    // Sem medalha sobram 52px (40 do bloco + 12 do gap) para o texto.
    expect(withoutIcon.width).toBe(withIcon.width - 52);
    expect(withIcon.width).toBeLessThanOrEqual(NODE_MAX_WIDTH);
    expect(withoutIcon.height).toBeLessThan(withIcon.height);
  });

  it("não estima mais linhas de nota do que o cartão mostra", () => {
    const short = nodeBox(node("Nota", "curta"));
    const long = nodeBox(node("Nota", "uma nota muito longa ".repeat(6)));

    // A nota é cortada em duas linhas no cartão (line-clamp-2).
    expect(long.height - short.height).toBeLessThanOrEqual(2 * 16);
  });

  it("respeita o mínimo de altura mesmo sem conteúdo extra", () => {
    const box = nodeBox(node("Oi"));
    expect(box.height).toBe(NODE_MIN_HEIGHT);
  });

  it("mantém o círculo quadrado", () => {
    const box = nodeBox({ ...node("Círculo"), shape: "circle" });
    expect(box.width).toBe(box.height);
  });
});

describe("edgeAnchors", () => {
  it("sai pelas laterais quando o deslocamento é horizontal", () => {
    const source = node("Origem", "", 1000, 400);
    const target = node("Destino", "", 1400, 460);
    const anchors = edgeAnchors(source, target);
    const sourceBox = nodeBox(source);

    expect(anchors.sx).toBe(source.x + sourceBox.width / 2 - EDGE_OVERLAP);
    expect(anchors.sy).toBe(source.y);
    expect(anchors.tx).toBeLessThan(target.x);
  });

  it("sai pelo topo/base quando o deslocamento é vertical", () => {
    const source = node("Origem", "", 1000, 100);
    const target = node("Destino", "", 1030, 500);
    const anchors = edgeAnchors(source, target);
    const sourceBox = nodeBox(source);

    expect(anchors.sx).toBe(source.x);
    expect(anchors.sy).toBe(source.y + sourceBox.height / 2 - EDGE_OVERLAP);
  });

  it("não deixa a conexão atravessar o nó de origem", () => {
    const source = node("Origem", "", 1000, 400);
    const target = node("Origem", "", 1000, 400);
    const anchors = edgeAnchors(source, target);
    const box = nodeBox(source);

    // O ponto fica na borda ou um pouco dentro dela, nunca no centro.
    expect(anchors.sx).toBeLessThanOrEqual(source.x + box.width / 2);
    expect(anchors.sx).toBeGreaterThan(source.x);
    expect(anchors.sy).toBe(source.y);
  });

  it("acompanha o scale do nó, sem deixar vão na borda", () => {
    const source = { ...node("Ideias", "", 0, 0), shape: "circle" as const, scale: 0.8 };
    const target = node("Terapia", "", 0, 400);
    const anchors = edgeAnchors(source, target);
    const rendered = (nodeBox(source).height * nodeScale(source)) / 2;

    expect(anchors.sy).toBeCloseTo(source.y + rendered - EDGE_OVERLAP, 5);
    // O ponto precisa cair dentro do círculo desenhado (que é 20% menor).
    expect(anchors.sy).toBeLessThanOrEqual(source.y + rendered);
  });

  it("ignora scale inválido em vez de criar ponto não numérico", () => {
    const source = { ...node("Origem"), scale: 0 };
    expect(nodeScale(source)).toBe(1);
    const anchors = edgeAnchors(source, node("Destino", "", 400, 0));
    expect(Number.isFinite(anchors.sx)).toBe(true);
    expect(Number.isFinite(anchors.tx)).toBe(true);
  });
});
