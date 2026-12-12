import { describe, expect, it, vi } from "vitest";
import { mkEdge, mkNode, type MMap } from "../../core/model";
import { createMap } from "../../core/templates";
import { printMap, printMarkup, printScale } from "./print";

function sampleMap(overrides: Partial<MMap> = {}): MMap {
  const root = mkNode("Raiz do plano", "Objetivo geral", 400, 300, 0, "card", { icon: "🎯" });
  const a = mkNode("Ramo A", "", 640, 240, 1);
  const b = mkNode("Ramo B", "", 640, 360, 2);
  return {
    ...createMap("Mapa de teste", "Livre"),
    nodes: [root, a, b],
    edges: [mkEdge(root.id, a.id), mkEdge(root.id, b.id)],
    ...overrides,
  };
}

describe("impressao / PDF", () => {
  it("gera uma folha A4 deitada com titulo, nos e conexoes", () => {
    const html = printMarkup(sampleMap(), true);

    expect(html).toContain("apamind-print-page");
    expect(html).toContain("width:1047px");
    expect(html).toContain("height:718px");
    expect(html).toContain("Mapa de teste");
    expect(html).toContain("Raiz do plano");
    expect(html).toContain("Ramo A");
    expect(html).toContain("Objetivo geral");
    expect(html).toContain("<path d=");
    expect(html).toContain("transform:scale(");
    // Tema escuro é o padrão do app.
    expect(html).toContain("#080a12");
  });

  it("reduz o mapa para caber em uma unica pagina", () => {
    // A altura útil (página menos o cabeçalho) é o limite neste caso.
    expect(printScale({ left: 0, top: 0, width: 2094, height: 1436 })).toBeCloseTo(654 / 1436, 3);
    // A largura é o limite aqui, e a ampliação máxima também se aplica.
    expect(printScale({ left: 0, top: 0, width: 2094, height: 600 })).toBeCloseTo(0.5, 3);
    // Mapa pequeno não vira cartaz: a ampliação é limitada.
    expect(printScale({ left: 0, top: 0, width: 100, height: 100 })).toBe(1.6);
    // Mapa enorme continua cabendo.
    expect(printScale({ left: 0, top: 0, width: 10470, height: 7180 })).toBeCloseTo(654 / 7180, 3);
  });

  it("escapa o conteudo do usuario", () => {
    const map = sampleMap({ title: '<script>alert("x")</script>' });
    const html = printMarkup(map, false);
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("#f5f2ec");
  });

  it("serve o modelo minimalista com o fundo proprio", () => {
    const map = sampleMap({ template: "Minimalista" });
    const html = printMarkup(map, true);
    expect(html).toContain("#F8FAFC");
    expect(html).toContain(".n.root");
    expect(html).toContain("Raiz do plano");
  });

  it("mapa vazio avisa em vez de gerar uma folha em branco", () => {
    const html = printMarkup({ ...createMap("Vazio", "Livre"), nodes: [], edges: [] }, true);
    expect(html).toContain("Este mapa não tem tópicos.");
  });

  it("printMap abre o dialogo do sistema", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    printMap();
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });
});
