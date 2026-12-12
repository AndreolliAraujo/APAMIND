// Impressão / PDF do mapa, sem biblioteca nova.
//
// A folha de impressão vive no documento (componente PrintSheet) e fica oculta
// na tela; o CSS de impressão esconde o app e mostra só ela. "Exportar PDF" é,
// então, uma chamada a `window.print()`: o diálogo do sistema oferece a
// impressora e "Salvar como PDF" — o WebView2 e o navegador usam o mesmo
// caminho, e o resultado é vetorial (texto selecionável no PDF).
//
// O mapa é reduzido para caber em uma página A4 deitada. Sem isso, um mapa
// largo sairia cortado entre páginas.

import type { MMap } from "../../core/model";
import { edgePath } from "../../core/geometry";
import { edgeAnchors, nodeBox } from "../../core/nodeMetrics";
import { MINIMAL_COLORS } from "../../core/minimal";
import { minimalMarkup, minimalMarkupCss } from "./minimalMarkup";
import { esc } from "./files";

/** Área útil de uma folha A4 deitada a 96 dpi, com margem de 10 mm. */
export const PRINT_PAGE = { width: 1047, height: 718, header: 64, padding: 60 } as const;

interface PrintWorld {
  left: number;
  top: number;
  width: number;
  height: number;
}

function worldBounds(map: MMap): PrintWorld {
  const pad = PRINT_PAGE.padding;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const node of map.nodes) {
    const box = nodeBox(node);
    left = Math.min(left, node.x - box.width / 2);
    right = Math.max(right, node.x + box.width / 2);
    top = Math.min(top, node.y - box.height / 2);
    bottom = Math.max(bottom, node.y + box.height / 2);
  }
  if (!Number.isFinite(left)) return { left: 0, top: 0, width: 1, height: 1 };
  return {
    left: left - pad,
    top: top - pad,
    width: Math.max(1, right - left + pad * 2),
    height: Math.max(1, bottom - top + pad * 2),
  };
}

/** Fator que faz o mapa caber na página. Nunca amplia demais (texto gigante). */
export function printScale(world: PrintWorld): number {
  const availableWidth = PRINT_PAGE.width;
  const availableHeight = PRINT_PAGE.height - PRINT_PAGE.header;
  const raw = Math.min(availableWidth / world.width, availableHeight / world.height);
  return Math.max(0.05, Math.min(raw, 1.6));
}

interface PrintColors {
  background: string;
  text: string;
  line: string;
  card: string;
  cardBorder: string;
  stroke: string;
  accent: string;
}

function printColors(themeDark: boolean): PrintColors {
  return themeDark
    ? {
        background: "#080a12",
        text: "#e2e8f0",
        line: "rgba(255,255,255,0.12)",
        card: "#0f172a",
        cardBorder: "rgba(255,255,255,0.15)",
        stroke: "rgba(165,180,252,0.5)",
        accent: "#818cf8",
      }
    : {
        background: "#f5f2ec",
        text: "#1e293b",
        line: "rgba(0,0,0,0.1)",
        card: "#ffffff",
        cardBorder: "rgba(0,0,0,0.1)",
        stroke: "rgba(79,70,229,0.4)",
        accent: "#4f46e5",
      };
}

function renderEdges(map: MMap, world: PrintWorld, stroke: string): string {
  const paths = map.edges
    .map((edge) => {
      const source = map.nodes.find((node) => node.id === edge.source);
      const target = map.nodes.find((node) => node.id === edge.target);
      if (!source || !target) return "";
      const anchors = edgeAnchors(source, target);
      const d = edgePath(
        anchors.sx - world.left,
        anchors.sy - world.top,
        anchors.tx - world.left,
        anchors.ty - world.top,
        edge.routing,
      );
      const dash =
        edge.style === "dashed" ? ' stroke-dasharray="8 5"' : edge.style === "dotted" ? ' stroke-dasharray="3 4"' : "";
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"${dash}/>`;
    })
    .join("");
  return `<svg class="apamind-print-edges" viewBox="0 0 ${world.width} ${world.height}">${paths}</svg>`;
}

function renderChecks(node: MMap["nodes"][number]): string {
  const items = node.checklist ?? [];
  const rows = items
    .slice(0, 2)
    .map((item) => `<span class="chk${item.done ? " done" : ""}">${item.done ? "☑" : "☐"} ${esc(item.text)}</span>`)
    .join("");
  const extra = items.length > 2 ? `<span class="chk">+${items.length - 2} itens</span>` : "";
  const attachments = node.attachments?.length ? `<span class="chk">📎 ${node.attachments.length}</span>` : "";
  return rows + extra + attachments;
}

function renderNodes(map: MMap, world: PrintWorld): string {
  return map.nodes
    .map((node) => {
      const box = nodeBox(node);
      const icon = node.icon ? `<span class="ic">${esc(node.icon)}</span>` : "";
      const note = node.note ? `<span class="d">${esc(node.note)}</span>` : "";
      return (
        `<div class="apamind-print-node" style="left:${node.x - world.left}px;top:${node.y - world.top}px;width:${box.width}px;min-height:${box.height}px">` +
        `<div class="row">` +
        icon +
        `<div class="body"><span class="t">${esc(node.title)}</span>${note}${renderChecks(node)}</div>` +
        `</div>` +
        `</div>`
      );
    })
    .join("");
}

function printCss(colors: PrintColors, scale: number, world: PrintWorld, minimal: boolean): string {
  return `
    .apamind-print-root *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .apamind-print-page{position:relative;display:flex;flex-direction:column;width:${PRINT_PAGE.width}px;height:${PRINT_PAGE.height}px;overflow:hidden;background:${colors.background};color:${colors.text};font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
    .apamind-print-head{flex:none;display:flex;align-items:baseline;justify-content:space-between;gap:18px;height:${PRINT_PAGE.header}px;padding:0 6px 10px;border-bottom:1px solid ${colors.line}}
    .apamind-print-title{font-size:22px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .apamind-print-sub{flex:none;font-size:11px;opacity:.62}
    .apamind-print-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
    .apamind-print-scaler{position:relative}
    .apamind-print-world{position:absolute;left:0;top:0;width:${world.width}px;height:${world.height}px;transform-origin:top left;transform:scale(${scale})}
    .apamind-print-world svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
    .apamind-print-node{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;padding:10px 14px;border-radius:14px;background:${colors.card};border:1px solid ${colors.cardBorder};font-size:13px;font-weight:600;line-height:1.35;text-align:left;overflow-wrap:break-word;white-space:normal}
    .apamind-print-node .row{display:flex;align-items:center;gap:10px;width:100%}
    .apamind-print-node .body{flex:1;min-width:0}
    .apamind-print-node .t{display:block}
    .apamind-print-node .d{display:-webkit-box;margin-top:2px;font-size:11px;font-weight:400;line-height:1.35;opacity:.72;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical}
    .apamind-print-node .ic{flex:none;font-size:16px;line-height:1}
    .apamind-print-node .chk{display:block;margin-top:3px;font-size:10px;font-weight:400;line-height:1.4;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .apamind-print-node .chk.done{opacity:.5;text-decoration:line-through}
    .apamind-print-empty{display:flex;align-items:center;justify-content:center;font-size:14px;opacity:.7}
    ${minimal ? minimalMarkupCss() : ""}
  `;
}

/**
 * HTML interno da folha de impressão (sem a casca do documento). O componente
 * `PrintSheet` injeta este conteúdo em uma raiz própria no `<body>`.
 */
export function printMarkup(map: MMap, themeDark = true): string {
  const minimal = map.template === "Minimalista";
  // O modelo minimalista tem fundo próprio claro: imprimir com o tema do app
  // deixaria texto escuro sobre fundo escuro.
  const colors = minimal ? { ...printColors(false), background: MINIMAL_COLORS.background } : printColors(themeDark);
  if (!map.nodes.length) {
    return (
      `<style>${printCss(colors, 1, { left: 0, top: 0, width: 1, height: 1 }, false)}</style>` +
      `<div class="apamind-print-page apamind-print-empty"><p>Este mapa não tem tópicos.</p></div>`
    );
  }

  const world = worldBounds(map);
  const scale = Number(printScale(world).toFixed(4));
  const stageWidth = Math.round(world.width * scale);
  const stageHeight = Math.round(world.height * scale);

  let inner: string;
  if (minimal) {
    const markup = minimalMarkup(map, world.left, world.top);
    inner = markup.svg + markup.nodes;
  } else {
    inner = renderEdges(map, world, colors.stroke) + renderNodes(map, world);
  }

  return (
    `<style>${printCss(colors, scale, world, minimal)}</style>` +
    `<div class="apamind-print-page">` +
    `<div class="apamind-print-head">` +
    `<div class="apamind-print-title">${esc(map.title)}</div>` +
    `<div class="apamind-print-sub">${esc(map.template)} · ${map.nodes.length} nós</div>` +
    `</div>` +
    `<div class="apamind-print-stage">` +
    `<div class="apamind-print-scaler" style="width:${stageWidth}px;height:${stageHeight}px">` +
    `<div class="apamind-print-world">${inner}</div>` +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

/** Abre o diálogo de impressão do sistema (imprimir ou salvar como PDF). */
export function printMap(): void {
  if (typeof window === "undefined" || typeof window.print !== "function") return;
  window.print();
}
