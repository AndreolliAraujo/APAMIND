// Estrutura de leitura do mapa ("outline").
//
// A árvore do outline é a mesma do canvas: o pai de um nó é a origem da primeira
// conexão que aponta para ele. Conexões repetidas para o mesmo alvo (o canvas
// desenha todas) não criam linhas duplicadas aqui — a primeira vence.
//
// A ordem dos irmãos vem da ordem das conexões no mapa, que é a ordem de criação.
// Reordenar no outline, então, move a conexão dentro desse vetor: nada muda de
// posição no canvas e o mapa não ganha campo novo no formato.

import { mkEdge, type MEdge, type MMap, type MNode } from "./model";

export interface OutlineRow {
  node: MNode;
  depth: number;
  parentId: string | null;
}

interface OutlineIndex {
  /** Filhos por pai, na ordem das conexões. */
  children: Map<string, string[]>;
  /** Pai de cada nó (primeira conexão que aponta para ele). */
  parent: Map<string, string>;
  /** Raízes, na ordem dos nós do mapa. */
  roots: string[];
}

function indexOutline(map: MMap): OutlineIndex {
  const nodeIds = new Set(map.nodes.map((node) => node.id));
  const children = new Map<string, string[]>();
  const parent = new Map<string, string>();

  for (const edge of map.edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
    if (parent.has(edge.target)) continue;
    parent.set(edge.target, edge.source);
    const list = children.get(edge.source);
    if (list) list.push(edge.target);
    else children.set(edge.source, [edge.target]);
  }

  const roots = map.nodes.filter((node) => !parent.has(node.id)).map((node) => node.id);
  return { children, parent, roots };
}

/**
 * Linhas do outline em ordem de leitura (raiz, filhos, netos…).
 *
 * Nós presos em ciclo (sem raiz) entram no fim, uma única vez cada; sem essa
 * varredura eles sumiriam da leitura.
 */
export function outlineRows(map: MMap): OutlineRow[] {
  const { children, roots } = indexOutline(map);
  const byId = new Map(map.nodes.map((node) => [node.id, node]));
  const rows: OutlineRow[] = [];
  const visited = new Set<string>();

  const walk = (id: string, depth: number, parentId: string | null) => {
    if (visited.has(id)) return;
    const node = byId.get(id);
    if (!node) return;
    visited.add(id);
    rows.push({ node, depth, parentId });
    for (const child of children.get(id) ?? []) walk(child, depth + 1, id);
  };

  for (const id of roots) walk(id, 0, null);
  for (const node of map.nodes) walk(node.id, 0, null);
  return rows;
}

/** Caminho da raiz até o nó (títulos), usado na apresentação. */
export function outlinePath(map: MMap, nodeId: string): string[] {
  const { parent } = indexOutline(map);
  const byId = new Map(map.nodes.map((node) => [node.id, node]));
  const titles: string[] = [];
  let current: string | undefined = nodeId;
  const guard = new Set<string>();
  while (current && !guard.has(current)) {
    guard.add(current);
    const node = byId.get(current);
    if (!node) break;
    titles.unshift(node.title);
    current = parent.get(current);
  }
  return titles;
}

function hasNode(map: MMap, nodeId: string) {
  return map.nodes.some((node) => node.id === nodeId);
}

/** Irmãos do nó (incluindo ele), na ordem de leitura; null quando ele não está na lista. */
function siblingsOf(map: MMap, parentId: string | null, nodeId: string): string[] | null {
  const { children, roots } = indexOutline(map);
  if (parentId === null) return roots.includes(nodeId) ? roots : null;
  const list = children.get(parentId) ?? [];
  return list.includes(nodeId) ? list : null;
}

function edgeIndexFor(map: MMap, parentId: string, childId: string): number {
  return map.edges.findIndex((edge) => edge.source === parentId && edge.target === childId);
}

function withExpanded(map: MMap, nodeId: string): string[] | undefined {
  if (!map.collapsedIds?.includes(nodeId)) return map.collapsedIds;
  return map.collapsedIds.filter((id) => id !== nodeId);
}

/**
 * Impede que a conexão que define o pai deixe de ser a primeira que aponta para
 * o nó. Sem isso, mover essa conexão para depois de outra (um nó pode ter mais
 * de um pai no canvas) trocaria o pai na leitura e o nó "pularia" de lugar.
 */
function clampBeforeOtherIncoming(edges: MEdge[], insertAt: number, targetId: string, selfId: string): number {
  const barrier = edges.findIndex((edge) => edge.id !== selfId && edge.target === targetId);
  return barrier >= 0 ? Math.min(insertAt, barrier) : insertAt;
}

/**
 * Move o nó entre os irmãos (`delta` -1 sobe, +1 desce). Raiz não se move: a
 * ordem das raízes é a ordem de criação dos nós, fora do alcance da leitura.
 */
export function moveOutlineNode(map: MMap, nodeId: string, delta: -1 | 1): MMap | null {
  if (!hasNode(map, nodeId)) return null;
  const { parent } = indexOutline(map);
  const parentId = parent.get(nodeId) ?? null;
  if (!parentId) return null;
  const siblings = siblingsOf(map, parentId, nodeId);
  if (!siblings) return null;

  const position = siblings.indexOf(nodeId);
  const target = position + delta;
  if (target < 0 || target >= siblings.length) return null;

  const edgeA = edgeIndexFor(map, parentId, nodeId);
  const edgeB = edgeIndexFor(map, parentId, siblings[target]);
  if (edgeA < 0 || edgeB < 0) return null;

  const edges = [...map.edges];
  [edges[edgeA], edges[edgeB]] = [edges[edgeB], edges[edgeA]];
  return { ...map, edges };
}

/**
 * Rebaixa o nó para filho do irmão anterior (Tab). Ele vira o último filho, como
 * nos editores de outline. O primeiro filho não tem irmão anterior: sem mudança.
 */
export function indentOutlineNode(map: MMap, nodeId: string): MMap | null {
  if (!hasNode(map, nodeId)) return null;
  const { parent } = indexOutline(map);
  const parentId = parent.get(nodeId) ?? null;
  if (!parentId) return null;
  const siblings = siblingsOf(map, parentId, nodeId);
  if (!siblings) return null;

  const position = siblings.indexOf(nodeId);
  if (position <= 0) return null;
  const newParent = siblings[position - 1];

  const edgeIndex = edgeIndexFor(map, parentId, nodeId);
  if (edgeIndex < 0) return null;

  const edges = [...map.edges];
  const [edge] = edges.splice(edgeIndex, 1);
  const moved = { ...edge, source: newParent };
  const insertAt = clampBeforeOtherIncoming(edges, edges.length, nodeId, moved.id);
  edges.splice(insertAt, 0, moved);
  const collapsedIds = withExpanded(map, newParent);
  return { ...map, edges, ...(collapsedIds ? { collapsedIds } : {}) };
}

/**
 * Promove o nó para irmão do pai (Shift+Tab), logo depois dele. O primeiro nível
 * não sobe: um nó viraria uma raiz solta, sem conexão, e isso confunde mais do
 * que ajuda.
 */
export function outdentOutlineNode(map: MMap, nodeId: string): MMap | null {
  const { parent } = indexOutline(map);
  const parentId = parent.get(nodeId);
  if (!parentId) return null;
  const grandParentId = parent.get(parentId);
  if (!grandParentId) return null;

  const edgeIndex = edgeIndexFor(map, parentId, nodeId);
  const parentEdgeIndex = edgeIndexFor(map, grandParentId, parentId);
  if (edgeIndex < 0 || parentEdgeIndex < 0) return null;

  const edges = [...map.edges];
  const [edge] = edges.splice(edgeIndex, 1);
  // Depois da remoção, o índice do pai pode recuar uma posição.
  const insertAt = edgeIndex < parentEdgeIndex ? parentEdgeIndex : parentEdgeIndex + 1;
  const moved = { ...edge, source: grandParentId };
  edges.splice(clampBeforeOtherIncoming(edges, insertAt, nodeId, moved.id), 0, moved);
  const collapsedIds = withExpanded(map, grandParentId);
  return { ...map, edges, ...(collapsedIds ? { collapsedIds } : {}) };
}

/**
 * Insere um irmão logo depois do nó (Enter no outline). Sem pai (raiz), o nó
 * entra depois dele no vetor de nós — as raízes seguem essa ordem.
 */
export function insertOutlineSibling(map: MMap, nodeId: string, node: MNode): MMap | null {
  if (map.nodes.some((existing) => existing.id === node.id)) return null;
  const { parent } = indexOutline(map);
  const parentId = parent.get(nodeId);

  if (!parentId) {
    const position = map.nodes.findIndex((existing) => existing.id === nodeId);
    if (position < 0) return null;
    const nodes = [...map.nodes];
    nodes.splice(position + 1, 0, node);
    return { ...map, nodes };
  }

  const edgeIndex = edgeIndexFor(map, parentId, nodeId);
  if (edgeIndex < 0) return null;
  const edges = [...map.edges];
  edges.splice(edgeIndex + 1, 0, mkEdge(parentId, node.id));
  return { ...map, nodes: [...map.nodes, node], edges };
}
