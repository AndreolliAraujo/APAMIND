import { describe, expect, it } from "vitest";
import { mkEdge, mkNode, type MMap, type MNode } from "./model";
import {
  indentOutlineNode,
  insertOutlineSibling,
  moveOutlineNode,
  outdentOutlineNode,
  outlinePath,
  outlineRows,
} from "./outline";

interface Sample {
  map: MMap;
  root: MNode;
  a: MNode;
  b: MNode;
  a1: MNode;
  a2: MNode;
  b1: MNode;
}

function sample(): Sample {
  const root = mkNode("Raiz", "", 0, 0, 0);
  const a = mkNode("A", "", 200, 0, 1);
  const b = mkNode("B", "", 200, 200, 2);
  const a1 = mkNode("A1", "", 400, 0, 1);
  const a2 = mkNode("A2", "", 400, 100, 1);
  const b1 = mkNode("B1", "", 400, 200, 2);
  const map: MMap = {
    id: "m1",
    title: "Teste",
    template: "Livre",
    ts: "2026-01-01T00:00:00.000Z",
    nodes: [root, a, b, a1, a2, b1],
    edges: [
      mkEdge(root.id, a.id),
      mkEdge(root.id, b.id),
      mkEdge(a.id, a1.id),
      mkEdge(a.id, a2.id),
      mkEdge(b.id, b1.id),
    ],
  };
  return { map, root, a, b, a1, a2, b1 };
}

const titles = (map: MMap) => outlineRows(map).map((row) => row.node.title);
const depths = (map: MMap) => outlineRows(map).map((row) => row.depth);

describe("outline: leitura da arvore", () => {
  it("flatten em ordem de leitura com profundidade", () => {
    const { map } = sample();
    expect(titles(map)).toEqual(["Raiz", "A", "A1", "A2", "B", "B1"]);
    expect(depths(map)).toEqual([0, 1, 2, 2, 1, 2]);
  });

  it("nao repete no alvo de duas conexoes (o primeiro pai vence)", () => {
    const { map, a, b, a1 } = sample();
    const withExtra = { ...map, edges: [...map.edges, mkEdge(b.id, a1.id)] };
    expect(titles(withExtra)).toEqual(["Raiz", "A", "A1", "A2", "B", "B1"]);
    expect(outlineRows(withExtra).find((row) => row.node.id === a1.id)?.parentId).toBe(a.id);
  });

  it("nao entra em loop com ciclo e mostra cada no uma vez", () => {
    const { map, root, a2 } = sample();
    const cyclic = { ...map, edges: [...map.edges, mkEdge(a2.id, root.id)] };
    expect(outlineRows(cyclic)).toHaveLength(map.nodes.length);
    expect(new Set(titles(cyclic)).size).toBe(map.nodes.length);
  });

  it("traz o caminho da raiz ate o no", () => {
    const { map, b1 } = sample();
    expect(outlinePath(map, b1.id)).toEqual(["Raiz", "B", "B1"]);
    expect(outlinePath(map, "inexistente")).toEqual([]);
  });
});

describe("outline: mover entre irmaos (Ctrl+setas)", () => {
  it("desce e sobe trocando a ordem das conexoes, sem mexer nas posicoes", () => {
    const { map, a1 } = sample();
    const down = moveOutlineNode(map, a1.id, 1)!;
    expect(titles(down)).toEqual(["Raiz", "A", "A2", "A1", "B", "B1"]);
    expect(down.nodes).toEqual(map.nodes);

    const up = moveOutlineNode(down, a1.id, -1)!;
    expect(titles(up)).toEqual(titles(map));
  });

  it("nao move o primeiro nem o ultimo da lista", () => {
    const { map, a, a2 } = sample();
    expect(moveOutlineNode(map, a.id, -1)).toBeNull();
    expect(moveOutlineNode(map, a2.id, 1)).toBeNull();
  });

  it("raiz nao se move", () => {
    const { map, root } = sample();
    expect(moveOutlineNode(map, root.id, 1)).toBeNull();
  });
});

describe("outline: Tab rebaixa", () => {
  it("vira o ultimo filho do irmao anterior", () => {
    const { map, a1, a2 } = sample();
    const next = indentOutlineNode(map, a2.id)!;
    expect(titles(next)).toEqual(["Raiz", "A", "A1", "A2", "B", "B1"]);
    expect(depths(next)).toEqual([0, 1, 2, 3, 1, 2]);
    expect(outlineRows(next).find((row) => row.node.id === a2.id)?.parentId).toBe(a1.id);
  });

  it("o primeiro filho nao tem irmao anterior para virar pai", () => {
    const { map, a } = sample();
    expect(indentOutlineNode(map, a.id)).toBeNull();
  });

  it("reabre o ramo do novo pai se ele estava recolhido", () => {
    const { map, a1, a2 } = sample();
    const next = indentOutlineNode({ ...map, collapsedIds: [a1.id] }, a2.id)!;
    expect(next.collapsedIds).not.toContain(a1.id);
  });

  it("mantem o pai quando o no tem mais de uma conexao de entrada", () => {
    // No canvas um no pode ter dois pais; a leitura usa a primeira conexao.
    const { map, b, a1, a2 } = sample();
    const shared = { ...map, edges: [...map.edges, mkEdge(b.id, a2.id)] };
    const row = outlineRows(indentOutlineNode(shared, a2.id)!).find((entry) => entry.node.id === a2.id)!;
    expect(row.parentId).toBe(a1.id);
    expect(row.depth).toBe(3);
  });
});

describe("outline: Shift+Tab promove", () => {
  it("vira irmao do pai, logo depois dele", () => {
    const { map, a1 } = sample();
    const next = outdentOutlineNode(map, a1.id)!;
    expect(titles(next)).toEqual(["Raiz", "A", "A2", "A1", "B", "B1"]);
    expect(depths(next)).toEqual([0, 1, 2, 1, 1, 2]);
  });

  it("o primeiro nivel nao vira raiz solta", () => {
    const { map, a } = sample();
    expect(outdentOutlineNode(map, a.id)).toBeNull();
  });

  it("reabre o ramo do avo se ele estava recolhido", () => {
    const { map, root, a1 } = sample();
    const next = outdentOutlineNode({ ...map, collapsedIds: [root.id] }, a1.id)!;
    expect(next.collapsedIds).not.toContain(root.id);
  });

  it("mantem o pai quando o no tem mais de uma conexao de entrada", () => {
    const { map, root, b, a1 } = sample();
    const shared = { ...map, edges: [...map.edges, mkEdge(b.id, a1.id)] };
    const row = outlineRows(outdentOutlineNode(shared, a1.id)!).find((entry) => entry.node.id === a1.id)!;
    expect(row.parentId).toBe(root.id);
    expect(row.depth).toBe(1);
  });
});

describe("outline: Enter cria irmao", () => {
  it("insere logo depois do no atual", () => {
    const { map, a2 } = sample();
    const created = mkNode("A3", "", 400, 160, 1);
    const next = insertOutlineSibling(map, a2.id, created)!;
    expect(titles(next)).toEqual(["Raiz", "A", "A1", "A2", "A3", "B", "B1"]);
    const edgeIndex = next.edges.findIndex((edge) => edge.target === created.id);
    expect(edgeIndex).toBe(map.edges.findIndex((edge) => edge.target === a2.id) + 1);
  });

  it("na raiz, o novo no entra como outra raiz", () => {
    const { map, root } = sample();
    const created = mkNode("Outra raiz", "", 0, 200, 0);
    const next = insertOutlineSibling(map, root.id, created)!;
    expect(next.nodes[1].id).toBe(created.id);
    expect(next.edges).toHaveLength(map.edges.length);
    expect(outlineRows(next).find((row) => row.node.id === created.id)?.depth).toBe(0);
  });

  it("recusa no que ja existe no mapa", () => {
    const { map, root, a1 } = sample();
    expect(insertOutlineSibling(map, root.id, a1)).toBeNull();
  });
});
