import { describe, expect, it } from "vitest";
import { mkNode } from "./model";
import { NODE_MAX_WIDTH, NODE_MIN_WIDTH, edgeAnchors, nodeBox } from "./nodeMetrics";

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

    expect(anchors.sx).toBe(source.x + sourceBox.width / 2);
    expect(anchors.sy).toBe(source.y);
    expect(anchors.tx).toBeLessThan(target.x);
  });

  it("sai pelo topo/base quando o deslocamento é vertical", () => {
    const source = node("Origem", "", 1000, 100);
    const target = node("Destino", "", 1030, 500);
    const anchors = edgeAnchors(source, target);
    const sourceBox = nodeBox(source);

    expect(anchors.sx).toBe(source.x);
    expect(anchors.sy).toBe(source.y + sourceBox.height / 2);
  });

  it("não deixa a conexão atravessar o nó de origem", () => {
    const source = node("Origem", "", 1000, 400);
    const target = node("Destino", "", 1000, 400);
    const anchors = edgeAnchors(source, target);
    const box = nodeBox(source);

    expect(Math.abs(anchors.sx - source.x)).toBeGreaterThanOrEqual(box.width / 2);
    expect(anchors.sy).toBe(source.y);
  });
});
