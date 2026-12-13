// Modelo de domínio do ApaMind: tipos, constantes e utilitários puros.
// Não importa storage, UI nem APIs do host.

export type NodeShape = "card" | "rect" | "circle" | "capsule" | "hex";
export type TemplateName =
  | "Modelo A"
  | "Radial"
  | "Hierarquico"
  | "Fluxograma"
  | "Arvore"
  | "Arvore Direita"
  | "Arvore Esquerda"
  | "Organograma"
  | "EAP"
  | "Fluxo Vertical"
  | "Espinha de Peixe"
  | "Livre"
  | "Kanban"
  | "Timeline"
  | "Minimalista";
export type AttachType = "url" | "image" | "video" | "audio" | "pdf" | "doc" | "xls" | "map";

export interface CheckItem {
  text: string;
  done: boolean;
}

export interface Attachment {
  id: string;
  type: AttachType;
  name: string;
  path: string; // URL web ou caminho local
}

export const ATTACH_ICONS: Record<AttachType, string> = {
  url: "🔗",
  image: "🖼️",
  video: "🎬",
  audio: "🎵",
  pdf: "📄",
  doc: "📝",
  xls: "📊",
  map: "🗺️",
};

export const ATTACH_TYPES: { type: AttachType; label: string; icon: string; accept?: string }[] = [
  { type: "url", label: "URL", icon: "🔗" },
  { type: "map", label: "Mapa", icon: "🗺️" },
  { type: "image", label: "Imagem", icon: "🖼️", accept: "image/*" },
  { type: "video", label: "Vídeo", icon: "🎬", accept: "video/*" },
  { type: "audio", label: "Áudio", icon: "🎵", accept: "audio/*" },
  { type: "pdf", label: "PDF", icon: "📄", accept: ".pdf" },
  { type: "doc", label: "Documento", icon: "📝", accept: ".doc,.docx,.txt,.odt" },
  { type: "xls", label: "Planilha", icon: "📊", accept: ".xls,.xlsx,.csv,.ods" },
];

export interface MNode {
  id: string;
  title: string;
  note: string;
  markdown?: string;
  checklist?: CheckItem[];
  icon?: string; // emoji
  attachments?: Attachment[];
  collapsed?: boolean; // @deprecated — estado gerenciado via MMap.collapsedIds
  x: number;
  y: number;
  tone: number;
  shape: NodeShape;
  scale?: number;
  borderColor?: string;
  /** Cor própria das conexões que saem deste nó; ausente = acompanha o tom. */
  lineColor?: string;
}

export type EdgeStyle = "solid" | "dashed" | "dotted";
// Geometria da conexão. `curve` é o padrão historico: ausência do campo
// significa curva, para os mapas antigos continuarem byte a byte iguais.
export type EdgeRouting = "curve" | "straight" | "ortho";

export const EDGE_ROUTINGS: EdgeRouting[] = ["curve", "straight", "ortho"];

// Modelos de organização do canvas (cards do "Organizar layout").
export const LAYOUT_PRESET_IDS = ["mindmap", "org", "tree", "radial", "flow", "fishbone", "timeline", "grid"] as const;
export type LayoutPresetId = (typeof LAYOUT_PRESET_IDS)[number];

export interface MEdge {
  id: string;
  source: string;
  target: string;
  style?: EdgeStyle;
  routing?: EdgeRouting;
}

export type BackgroundPattern = "none" | "grid" | "dots" | "hex" | "crosshatch";

/** Fundo do mapa, em formato puro (sem dependência de UI). */
export interface MapBackground {
  name: string;
  baseDark: string;
  baseLight: string;
  glowA: string;
  glowB: string;
  glowC?: string;
  glowD?: string;
  pattern?: BackgroundPattern;
  animated?: boolean;
}

/** Tema do mapa: claro/escuro + fundo. Persistido junto com o mapa. */
export interface MapTheme {
  dark: boolean;
  background: MapBackground;
}

const BACKGROUND_PATTERNS = new Set<string>(["none", "grid", "dots", "hex", "crosshatch"]);

function isNonEmpty(v: unknown): v is string {
  return typeof v === "string" && v.length > 0;
}

/**
 * Valida e normaliza um tema vindo do armazenamento/importação.
 * Devolve undefined quando o formato não é confiável (o chamador ignora).
 */
export function sanitizeMapTheme(raw: unknown): MapTheme | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.dark !== "boolean") return undefined;
  const bg = candidate.background;
  if (!bg || typeof bg !== "object") return undefined;
  const b = bg as Record<string, unknown>;
  if (!isNonEmpty(b.name) || !isNonEmpty(b.baseDark) || !isNonEmpty(b.baseLight)) return undefined;
  if (!isNonEmpty(b.glowA) || !isNonEmpty(b.glowB)) return undefined;
  return {
    dark: candidate.dark,
    background: {
      name: b.name,
      baseDark: b.baseDark,
      baseLight: b.baseLight,
      glowA: b.glowA,
      glowB: b.glowB,
      ...(isNonEmpty(b.glowC) ? { glowC: b.glowC } : {}),
      ...(isNonEmpty(b.glowD) ? { glowD: b.glowD } : {}),
      ...(typeof b.pattern === "string" && BACKGROUND_PATTERNS.has(b.pattern)
        ? { pattern: b.pattern as BackgroundPattern }
        : {}),
      ...(typeof b.animated === "boolean" ? { animated: b.animated } : {}),
    },
  };
}

export interface MMap {
  id: string;
  title: string;
  template: TemplateName;
  ts: string;
  schemaVersion?: number;
  // Último modelo de organização aplicado (define desenho das conexões e decoração).
  layoutPreset?: LayoutPresetId;
  // Tema próprio do mapa (claro/escuro + fundo); ausente = herda o atual.
  theme?: MapTheme;
  // Marcação da biblioteca (0.9.6). Opcionais: mapa antigo abre igual.
  favorite?: boolean;
  folderId?: string;
  nodes: MNode[];
  edges: MEdge[];
  collapsedIds?: string[];
}

/** Pasta simples da biblioteca (um nível, sem árvore). */
export interface MapFolder {
  id: string;
  name: string;
}

export interface Workspace {
  active: string;
  maps: MMap[];
  folders?: MapFolder[];
}

/** Normaliza a lista de pastas vinda do armazenamento/importação. */
export function sanitizeFolders(raw: unknown): MapFolder[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const folders: MapFolder[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as { id?: unknown; name?: unknown };
    const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
    const name = typeof candidate.name === "string" ? candidate.name.trim() : "";
    if (!id || !name || seen.has(id) || folders.length >= 200) continue;
    seen.add(id);
    folders.push({ id, name: name.slice(0, 80) });
  }
  return folders;
}

export const TEMPLATES: TemplateName[] = [
  "Modelo A",
  "Radial",
  "Hierarquico",
  "Fluxograma",
  "Arvore",
  "Arvore Direita",
  "Arvore Esquerda",
  "Organograma",
  "EAP",
  "Fluxo Vertical",
  "Espinha de Peixe",
  "Livre",
  "Kanban",
  "Timeline",
  "Minimalista",
];

export const SCHEMA_VERSION = 1;

// Geração de id unica global; usa crypto.randomUUID quando disponivel (alta entropia)
// Fallback para Math.random alongado em ambientes sem crypto (WebView antigo).
function uuidLike(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* opcional: alguns contextos sfillam em file:// */
  }
  // Fallback: 22 chars base36 + timestamp — ~80 bits de entropia
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function sanitizeLog(s: string): string {
  return s.replace(/[\r\n\t]/g, "_").slice(0, 80);
}

export const uid = (p = "x") => `${p}_${uuidLike()}`;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function mkNode(
  title: string,
  note: string,
  x: number,
  y: number,
  tone: number,
  shape: NodeShape = "card",
  extra?: Partial<MNode>,
): MNode {
  return { id: uid("n"), title, note, x, y, tone, shape, ...extra };
}
export function mkEdge(source: string, target: string, style?: EdgeStyle, routing?: EdgeRouting): MEdge {
  return { id: uid("e"), source, target, style, routing };
}

/**
 * Migra o campo legado `links` (descontinuado) para anexos do tipo `url`.
 * Entradas inválidas são ignoradas e um destino já anexado não é duplicado.
 * Sem links legados, devolve o valor original intacto (inclusive `undefined`),
 * para não alterar o formato de nós que nunca usaram o campo.
 */
export function legacyLinksToAttachments(
  attachments: Attachment[] | undefined,
  links: unknown,
): Attachment[] | undefined {
  const source = Array.isArray(attachments) ? attachments : undefined;
  if (!Array.isArray(links) || links.length === 0) return source;

  let merged = source ? source.map((item) => ({ ...item })) : undefined;
  for (const link of links) {
    if (!link || typeof link !== "object") continue;
    const candidate = link as { url?: unknown; label?: unknown };
    if (typeof candidate.url !== "string" || typeof candidate.label !== "string") continue;
    const url = candidate.url.trim();
    if (!/^https?:\/\//i.test(url)) continue;
    if (merged?.some((item) => item.type === "url" && item.path === url)) continue;
    if (!merged) merged = [];
    merged.push({ id: uid("att"), type: "url", name: candidate.label.trim() || url, path: url });
  }
  return merged;
}

// ── Hierarchy helpers ─────────────────────────────────────────────
export function childrenOf(nodeId: string, edges: MEdge[]) {
  return edges.filter((e) => e.source === nodeId).map((e) => e.target);
}
export function parentOf(nodeId: string, edges: MEdge[]) {
  const e = edges.find((e) => e.target === nodeId);
  return e?.source ?? null;
}
function descendantsRec(nodeId: string, edges: MEdge[], set: Set<string>) {
  for (const c of childrenOf(nodeId, edges)) {
    if (set.has(c)) {
      // ciclo detectado: ignora edge para evitar stack overflow
      console.warn(`APAMIND: ciclo detectado em descendants no no ${sanitizeLog(c)}`);
      continue;
    }
    set.add(c);
    descendantsRec(c, edges, set);
  }
}
export function descendants(nodeId: string, edges: MEdge[], set = new Set<string>()) {
  // Protecao contra ciclos: marca a raiz como visitada para evitar revisita-la
  // caso um ciclo volte para ela. Descendentes nao incluem a propria raiz.
  set.add(nodeId);
  descendantsRec(nodeId, edges, set);
  set.delete(nodeId);
  return set;
}
