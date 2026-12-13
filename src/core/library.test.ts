import { describe, expect, it } from "vitest";
import { mkNode, type MMap, type Workspace } from "./model";
import { createMap } from "./templates";
import {
  filterLibraryMaps,
  folderExists,
  folderName,
  normalizeSearchText,
  recentMaps,
  searchLibrary,
  sortLibraryMaps,
} from "./library";

function map(title: string, extra: Partial<MMap> = {}): MMap {
  return { ...createMap(title, "Livre"), nodes: [], edges: [], ...extra };
}

function workspace(): Workspace {
  const convergencias = mkNode("Convergências", "", 0, 0, 0);
  const planejamento = mkNode("Planejamento", "Revisar metas do trimestre", 0, 0, 0);
  const contato = mkNode("Contato", "", 0, 0, 0);
  contato.checklist = [{ text: "Ligar para o cliente", done: false }];
  const resumo = mkNode("Resumo", "", 0, 0, 0, "card", { markdown: "Aprendi sobre grafos e árvores" });

  return {
    active: "m1",
    folders: [
      { id: "f1", name: "Trabalho" },
      { id: "f2", name: "Estudos" },
    ],
    maps: [
      map("Trabalho", {
        id: "m1",
        ts: "2026-03-01T00:00:00.000Z",
        favorite: true,
        folderId: "f1",
        nodes: [planejamento, contato],
      }),
      map("Estudos", {
        id: "m2",
        ts: "2026-02-01T00:00:00.000Z",
        folderId: "f2",
        nodes: [convergencias, resumo],
      }),
      map("Pessoal", { id: "m3", ts: "2026-01-01T00:00:00.000Z", nodes: [] }),
      // Pasta inexistente conta como "sem pasta".
      map("Ideias", { id: "m4", ts: "2026-04-01T00:00:00.000Z", favorite: true, folderId: "ghost", nodes: [] }),
    ],
  };
}

const titles = (maps: MMap[]) => maps.map((entry) => entry.title);

describe("biblioteca: normalizacao e pastas", () => {
  it("compara sem acento e sem caixa", () => {
    expect(normalizeSearchText("Convergências")).toBe("convergencias");
    expect(normalizeSearchText("AÇÃO")).toBe("acao");
  });

  it("reconhece pasta existente e ignora referencia morta", () => {
    const ws = workspace();
    expect(folderExists(ws, "f1")).toBe(true);
    expect(folderExists(ws, "ghost")).toBe(false);
    expect(folderExists(ws, undefined)).toBe(false);
    expect(folderName(ws, "f1")).toBe("Trabalho");
    expect(folderName(ws, "ghost")).toBeNull();
  });
});

describe("biblioteca: filtros e ordem", () => {
  it("filtra todos, favoritos, sem pasta e por pasta", () => {
    const ws = workspace();
    expect(titles(filterLibraryMaps(ws, { kind: "all" }))).toEqual(["Trabalho", "Estudos", "Pessoal", "Ideias"]);
    expect(titles(filterLibraryMaps(ws, { kind: "favorites" }))).toEqual(["Trabalho", "Ideias"]);
    expect(titles(filterLibraryMaps(ws, { kind: "unfiled" }))).toEqual(["Pessoal", "Ideias"]);
    expect(titles(filterLibraryMaps(ws, { kind: "folder", folderId: "f1" }))).toEqual(["Trabalho"]);
    expect(titles(filterLibraryMaps(ws, { kind: "folder", folderId: "ghost" }))).toEqual([]);
  });

  it("ordena por titulo e por alteracao recente", () => {
    const ws = workspace();
    expect(titles(sortLibraryMaps(ws.maps, "title"))).toEqual(["Estudos", "Ideias", "Pessoal", "Trabalho"]);
    expect(titles(sortLibraryMaps(ws.maps, "recent"))).toEqual(["Ideias", "Trabalho", "Estudos", "Pessoal"]);
  });

  it("recentes respeitam o limite", () => {
    expect(titles(recentMaps(workspace(), 2))).toEqual(["Ideias", "Trabalho"]);
    expect(recentMaps(workspace(), 0)).toEqual([]);
  });
});

describe("biblioteca: busca global", () => {
  it("acha mapa pelo titulo, sem caixa", () => {
    const result = searchLibrary(workspace(), "TRABALHO");
    expect(titles(result.maps)).toEqual(["Trabalho"]);
    expect(result.nodes).toEqual([]);
  });

  it("acha no pelo titulo ignorando acento", () => {
    const result = searchLibrary(workspace(), "convergencias");
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0]).toMatchObject({ mapId: "m2", nodeTitle: "Convergências", kind: "title" });
  });

  it("acha na nota e devolve trecho", () => {
    const result = searchLibrary(workspace(), "metas");
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].kind).toBe("note");
    expect(result.nodes[0].snippet).toContain("metas");
    expect(result.nodes[0].nodeTitle).toBe("Planejamento");
  });

  it("acha no texto longo da nota", () => {
    const result = searchLibrary(workspace(), "grafos");
    expect(result.nodes[0]).toMatchObject({ nodeTitle: "Resumo", kind: "note" });
  });

  it("acha item de checklist e marca o estado", () => {
    const result = searchLibrary(workspace(), "cliente");
    expect(result.nodes[0]).toMatchObject({ nodeTitle: "Contato", kind: "checklist" });
    expect(result.nodes[0].snippet).toContain("☐");
    expect(result.nodes[0].snippet).toContain("Ligar para o cliente");
  });

  it("respeita limites e devolve vazio sem consulta", () => {
    const ws = workspace();
    // "a" aparece em varios nos; o limite corta.
    expect(searchLibrary(ws, "a", { nodes: 1 }).nodes).toHaveLength(1);
    expect(searchLibrary(ws, "").nodes).toEqual([]);
    expect(searchLibrary(ws, "   ").maps).toEqual([]);
    expect(searchLibrary(ws, "zzz")).toEqual({ maps: [], nodes: [] });
  });

  it("prioriza o no mais recente do mapa mais recente", () => {
    const hit = searchLibrary(workspace(), "metas").nodes[0];
    expect(hit.mapId).toBe("m1");
  });
});
