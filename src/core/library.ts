// Biblioteca de mapas: filtros, ordenação e busca global.
//
// Tudo aqui é puro (sem DOM) para o componente da biblioteca ficar só com a
// apresentação e o `App` com o estado do workspace. A busca ignora acentos e
// caixa porque o uso é "achar rápido", não consulta exata.

import type { MMap, Workspace } from "./model";

export type LibraryFilter =
  { kind: "all" } | { kind: "favorites" } | { kind: "unfiled" } | { kind: "folder"; folderId: string };

export type LibrarySort = "recent" | "title";

export interface LibraryNodeHit {
  mapId: string;
  mapTitle: string;
  nodeId: string;
  nodeTitle: string;
  snippet: string;
  kind: "title" | "note" | "checklist";
}

export interface LibrarySearchResult {
  maps: MMap[];
  nodes: LibraryNodeHit[];
}

export const LIBRARY_FILTERS: { kind: LibraryFilter["kind"]; label: string }[] = [
  { kind: "all", label: "Todos" },
  { kind: "favorites", label: "Favoritos" },
  { kind: "unfiled", label: "Sem pasta" },
];

/** Minúsculas e sem acentos, para comparar "Convergências" com "convergencias". */
export function normalizeSearchText(text: string): string {
  return text
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function folderExists(workspace: Workspace, folderId: string | undefined): boolean {
  if (!folderId) return false;
  return (workspace.folders ?? []).some((folder) => folder.id === folderId);
}

export function folderName(workspace: Workspace, folderId: string | undefined): string | null {
  if (!folderId) return null;
  return (workspace.folders ?? []).find((folder) => folder.id === folderId)?.name ?? null;
}

/** Mapas que passam pelo filtro atual. Pasta inexistente conta como "sem pasta". */
export function filterLibraryMaps(workspace: Workspace, filter: LibraryFilter): MMap[] {
  switch (filter.kind) {
    case "favorites":
      return workspace.maps.filter((map) => map.favorite === true);
    case "unfiled":
      return workspace.maps.filter((map) => !folderExists(workspace, map.folderId));
    case "folder":
      // Referência morta não cria uma pasta fantasma na interface.
      return workspace.maps.filter(
        (map) => folderExists(workspace, filter.folderId) && map.folderId === filter.folderId,
      );
    default:
      return workspace.maps;
  }
}

export function sortLibraryMaps(maps: MMap[], sort: LibrarySort): MMap[] {
  const copy = [...maps];
  if (sort === "title") {
    copy.sort((a, b) => a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" }));
  } else {
    copy.sort((a, b) => String(b.ts ?? "").localeCompare(String(a.ts ?? "")));
  }
  return copy;
}

/** Mapas abertos/alterados recentemente (o `ts` do mapa é a última alteração). */
export function recentMaps(workspace: Workspace, limit = 4): MMap[] {
  return sortLibraryMaps(workspace.maps, "recent").slice(0, Math.max(0, limit));
}

function snippetAround(text: string, query: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const at = normalizeSearchText(flat).indexOf(query);
  if (at < 0) return flat.slice(0, 90) + (flat.length > 90 ? "…" : "");
  const start = Math.max(0, at - 30);
  const end = Math.min(flat.length, at + query.length + 50);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

/**
 * Busca em todos os mapas: título do mapa, título do nó, nota (inclusive o
 * texto longo em Markdown) e itens de checklist. Resultados de nós levam ao nó.
 */
export function searchLibrary(
  workspace: Workspace,
  rawQuery: string,
  limits: { nodes?: number } = {},
): LibrarySearchResult {
  const query = normalizeSearchText(rawQuery.trim());
  if (!query) return { maps: [], nodes: [] };

  const maxNodes = limits.nodes ?? 30;
  const maps = sortLibraryMaps(workspace.maps, "recent").filter((map) =>
    normalizeSearchText(map.title).includes(query),
  );

  const nodes: LibraryNodeHit[] = [];
  for (const map of sortLibraryMaps(workspace.maps, "recent")) {
    for (const node of map.nodes) {
      if (nodes.length >= maxNodes) break;
      const title = normalizeSearchText(node.title);
      if (title.includes(query)) {
        nodes.push({
          mapId: map.id,
          mapTitle: map.title,
          nodeId: node.id,
          nodeTitle: node.title,
          snippet: "",
          kind: "title",
        });
        continue;
      }
      const note = node.note ?? "";
      if (note && normalizeSearchText(note).includes(query)) {
        nodes.push({
          mapId: map.id,
          mapTitle: map.title,
          nodeId: node.id,
          nodeTitle: node.title,
          snippet: snippetAround(note, query),
          kind: "note",
        });
        continue;
      }
      if (node.markdown && normalizeSearchText(node.markdown).includes(query)) {
        nodes.push({
          mapId: map.id,
          mapTitle: map.title,
          nodeId: node.id,
          nodeTitle: node.title,
          snippet: snippetAround(node.markdown, query),
          kind: "note",
        });
        continue;
      }
      const item = (node.checklist ?? []).find((entry) => normalizeSearchText(entry.text).includes(query));
      if (item) {
        nodes.push({
          mapId: map.id,
          mapTitle: map.title,
          nodeId: node.id,
          nodeTitle: node.title,
          snippet: `${item.done ? "☑" : "☐"} ${item.text}`,
          kind: "checklist",
        });
      }
    }
    if (nodes.length >= maxNodes) break;
  }

  return { maps, nodes };
}
