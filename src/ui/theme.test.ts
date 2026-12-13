import { describe, expect, it } from "vitest";
import { branchStroke } from "./theme";

// Cor da conexão: `lineColor` própria vence o tom; o tom 16 é "transparente" e
// cai na cor padrão da interface, igual antes da cor de linha existir.
describe("branchStroke", () => {
  it("usa o tom do nó quando não há cor de linha", () => {
    expect(branchStroke({ tone: 0 }, true, false)).toBe("rgba(99,102,241,0.6)");
    expect(branchStroke({ tone: 0 }, false, false)).toBe("rgba(99,102,241,0.5)");
  });

  it("a cor própria da linha vence o tom e clareia no hover", () => {
    expect(branchStroke({ tone: 0, lineColor: "#22d3ee" }, true, false)).toBe("rgba(34,211,238,0.6)");
    expect(branchStroke({ tone: 0, lineColor: "#22d3ee" }, true, true)).toBe("rgba(34,211,238,0.95)");
  });

  it("mantém a cor padrão no tom transparente e em cor inválida", () => {
    expect(branchStroke({ tone: 16 }, true, false)).toBe("rgba(165,180,252,0.4)");
    expect(branchStroke({ tone: 0, lineColor: "vermelho" }, true, false)).toBe("rgba(99,102,241,0.6)");
  });
});
