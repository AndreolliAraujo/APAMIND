import { beforeEach, describe, expect, it } from "vitest";
import { mkNode, type MMap, type Workspace } from "../core/model";
import { createMap } from "../core/templates";
import { validateWorkspaceIntegrity } from "../core/validation";
import { migrateWorkspace, parseStoredWorkspace } from "./recovery";
import { saveWs } from "./workspace";

// Campos opcionais da biblioteca (0.9.6): favorite, folderId e a lista de pastas.
// Mapa antigo não tem nenhum deles e continua abrindo e salvando igual.

function mapWith(title: string, extra: Partial<MMap> = {}): MMap {
  return {
    ...createMap(title, "Livre"),
    nodes: [mkNode(title, "", 0, 0, 0)],
    edges: [],
    ...extra,
  };
}

const folder = { id: "f1", name: "Trabalho" };

describe("workspace: campos da biblioteca", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("preserva favorito, pasta e lista de pastas na migracao", () => {
    const ws: Workspace = {
      active: "m1",
      maps: [mapWith("Mapa A", { id: "m1", favorite: true, folderId: folder.id })],
      folders: [folder],
    };

    const migrated = migrateWorkspace(ws);

    expect(migrated.folders).toEqual([folder]);
    expect(migrated.maps[0].favorite).toBe(true);
    expect(migrated.maps[0].folderId).toBe("f1");
  });

  it("nao inventa campos em mapa antigo", () => {
    const migrated = migrateWorkspace({ active: "m1", maps: [mapWith("Mapa A", { id: "m1" })] });

    expect("favorite" in migrated.maps[0]).toBe(false);
    expect("folderId" in migrated.maps[0]).toBe(false);
    expect(migrated.folders).toBeUndefined();
  });

  it("descarta pasta inexistente e pastas invalidas ou repetidas", () => {
    const migrated = migrateWorkspace({
      active: "m1",
      maps: [mapWith("Mapa A", { id: "m1", folderId: "f2" })],
      folders: [
        { id: "f1", name: "Um" },
        { id: "f1", name: "Duplicada" },
        { id: "f2", name: "   " },
        { id: "", name: "Sem id" },
        { id: "f3", name: "  Três  " },
      ],
    } as Workspace);

    expect(migrated.folders).toEqual([
      { id: "f1", name: "Um" },
      { id: "f3", name: "Três" },
    ]);
    // O mapa apontava para a pasta inválida "f2": volta para "sem pasta".
    expect(migrated.maps[0].folderId).toBeUndefined();
  });

  it("le e grava os campos pelo armazenamento", async () => {
    const ws: Workspace = {
      active: "m1",
      maps: [mapWith("Mapa A", { id: "m1", favorite: true, folderId: folder.id })],
      folders: [folder],
    };

    await saveWs(ws);
    const saved = JSON.parse(localStorage.getItem("apamind.v6")!);

    expect(saved.folders).toEqual([folder]);
    expect(saved.maps[0].favorite).toBe(true);
    expect(saved.maps[0].folderId).toBe("f1");

    const reread = parseStoredWorkspace(localStorage.getItem("apamind.v6")!, "teste");
    expect(reread.maps[0].favorite).toBe(true);
    expect(reread.maps[0].folderId).toBe("f1");
    expect(reread.folders).toEqual([folder]);
  });

  it("aponta problemas de integridade nas pastas e no favorito", () => {
    const issues = validateWorkspaceIntegrity({
      active: "m1",
      maps: [
        mapWith("Mapa A", {
          id: "m1",
          favorite: "sim" as unknown as boolean,
          folderId: "ghost",
        }),
      ],
      folders: [
        { id: "f1", name: "" },
        { id: "f1", name: "Repetida" },
      ],
    } as Workspace);

    const codes = issues.map((issue) => issue.code);
    expect(codes).toContain("bad-map-favorite");
    expect(codes).toContain("unknown-map-folder");
    expect(codes).toContain("bad-folder-name");
    expect(codes).toContain("duplicate-folder-id");
  });

  it("recusa folders que nao seja lista", () => {
    const issues = validateWorkspaceIntegrity({
      active: "m1",
      maps: [mapWith("Mapa A", { id: "m1" })],
      folders: "Trabalho" as unknown as Workspace["folders"],
    });

    expect(issues.map((issue) => issue.code)).toContain("bad-folders");
  });
});
