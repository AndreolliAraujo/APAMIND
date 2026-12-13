import { beforeEach, describe, expect, it } from "vitest";
import { mkNode, type MMap, type Workspace } from "../core/model";
import { createMap } from "../core/templates";
import { validateMMap, validateWorkspaceIntegrity } from "../core/validation";
import { migrateWorkspace, parseStoredWorkspace } from "./recovery";
import { saveWs } from "./workspace";

// Cor própria da linha (0.9.7): campo opcional do nó. Mapa antigo continua
// abrindo e salvando igual; quem tem o campo não pode perdê-lo na migração.

function mapWith(nodes: MMap["nodes"]): MMap {
  return { ...createMap("Mapa A", "Livre"), nodes, edges: [] };
}

describe("nó: cor própria da linha", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("preserva lineColor na migração e não inventa no nó antigo", () => {
    const ws: Workspace = {
      active: "m1",
      maps: [
        mapWith([
          mkNode("Com cor", "", 0, 0, 0, "card", { lineColor: "#22d3ee", borderColor: "#facc15" }),
          mkNode("Sem cor", "", 200, 0, 0),
        ]),
      ],
    };
    ws.maps[0].id = "m1";

    const migrated = migrateWorkspace(ws);
    expect(migrated.maps[0].nodes[0].lineColor).toBe("#22d3ee");
    expect(migrated.maps[0].nodes[0].borderColor).toBe("#facc15");
    expect(migrated.maps[0].nodes[1].lineColor).toBeUndefined();
  });

  it("grava e relê o campo pelo armazenamento", async () => {
    const ws: Workspace = {
      active: "m1",
      maps: [{ ...mapWith([mkNode("Com cor", "", 0, 0, 0, "card", { lineColor: "#f472b6" })]), id: "m1" }],
    };

    await saveWs(ws);
    const saved = JSON.parse(localStorage.getItem("apamind.v6")!);
    expect(saved.maps[0].nodes[0].lineColor).toBe("#f472b6");

    const reread = parseStoredWorkspace(localStorage.getItem("apamind.v6")!, "teste");
    expect(reread.maps[0].nodes[0].lineColor).toBe("#f472b6");
  });

  it("recusa lineColor que não seja texto na integridade", () => {
    const ws = {
      active: "m1",
      maps: [
        {
          ...mapWith([mkNode("A", "", 0, 0, 0, "card", { lineColor: 3 as unknown as string })]),
          id: "m1",
        },
      ],
    } as Workspace;

    expect(validateWorkspaceIntegrity(ws).map((issue) => issue.code)).toContain("bad-node-line-color");
  });

  it("aceita e mantém a cor na importação de mapa", () => {
    const raw = mapWith([mkNode("A", "", 0, 0, 0, "card", { lineColor: "#a3e635" })]);
    const result = validateMMap(raw);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.map.nodes[0].lineColor).toBe("#a3e635");

    const invalid = mapWith([mkNode("A", "", 0, 0, 0, "card", { lineColor: 3 as unknown as string })]);
    expect(validateMMap(invalid).ok).toBe(false);
  });
});
