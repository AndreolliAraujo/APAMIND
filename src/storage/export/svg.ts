import type { MMap } from "../../core/model";
import { edgePath } from "../../core/geometry";
import { edgeAnchors, nodeBox } from "../../core/nodeMetrics";
import {
  MINIMAL_COLORS,
  MINIMAL_NODE_WIDTH,
  minimalEdgeFor,
  minimalEdgePath,
  minimalTextBlock,
} from "../../core/minimal";
import { saveFile, esc, safeName } from "./files";

const SVG_FILTERS = [{ name: "Imagem SVG", extensions: ["svg"] }];

// ── Export SVG ────────────────────────────────────────────────────
function exportMinimalSVG(map: MMap) {
  const pad = 100;
  const xs = map.nodes.map((n) => n.x);
  const ys = map.nodes.map((n) => n.y);
  const minX = Math.min(...xs) - pad;
  const maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad;
  const maxY = Math.max(...ys) + pad;
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const root = map.nodes[0];

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${minX} ${minY} ${w} ${h}">`;
  svg += `<rect width="100%" height="100%" fill="${MINIMAL_COLORS.background}"/>`;

  map.edges.forEach((edge) => {
    const shape = minimalEdgeFor(map, edge);
    if (!shape) return;
    svg += `<path d="${minimalEdgePath(shape)}" fill="none" stroke="${MINIMAL_COLORS.accent}" stroke-width="2" stroke-linecap="round"/>`;
    svg += `<circle cx="${shape.outer.x}" cy="${shape.outer.y}" r="8" fill="${MINIMAL_COLORS.background}" stroke="${MINIMAL_COLORS.accent}" stroke-width="2"/>`;
  });

  map.nodes.forEach((node) => {
    const isRoot = node.id === root.id;
    const block = minimalTextBlock(node);
    const x = isRoot ? node.x : node.x - MINIMAL_NODE_WIDTH / 2 + 8;
    const anchor = isRoot ? "middle" : "start";
    block.title.forEach((line, i) => {
      svg += `<text x="${x}" y="${block.titleBaseline + i * block.lineHeightTitle}" text-anchor="${anchor}" font-family="sans-serif" font-size="${isRoot ? 24 : 14}" font-weight="${isRoot ? 700 : 500}" fill="${isRoot ? MINIMAL_COLORS.accent : MINIMAL_COLORS.text}">${esc(line)}</text>`;
    });
    block.note.forEach((line, i) => {
      svg += `<text x="${x}" y="${block.noteBaseline + i * block.lineHeightNote}" text-anchor="${anchor}" font-family="sans-serif" font-size="12" fill="${MINIMAL_COLORS.note}">${esc(line)}</text>`;
    });
  });

  svg += `</svg>`;
  return saveFile(new Blob([svg], { type: "image/svg+xml" }), `${safeName(map.title)}.svg`, SVG_FILTERS);
}

export function exportSVG(map: MMap, themeDark = true) {
  if (!map.nodes.length) return Promise.resolve(null);
  if (map.template === "Minimalista") {
    return exportMinimalSVG(map);
  }
  const pad = 80;
  const xs = map.nodes.map((n) => n.x);
  const ys = map.nodes.map((n) => n.y);
  const minX = Math.min(...xs) - pad,
    maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad,
    maxY = Math.max(...ys) + pad;
  const w = maxX - minX || 1,
    h = maxY - minY || 1;
  const bg = themeDark ? "#080a12" : "#f5f2ec";
  const text = themeDark ? "#e2e8f0" : "#1e293b";
  const stroke = themeDark ? "rgba(165,180,252,0.5)" : "rgba(79,70,229,0.4)";

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${minX} ${minY} ${w} ${h}">`;
  svg += `<rect width="100%" height="100%" fill="${bg}"/>`;

  map.edges.forEach((e) => {
    const s = map.nodes.find((n) => n.id === e.source);
    const t = map.nodes.find((n) => n.id === e.target);
    if (!s || !t) return;
    const anchors = edgeAnchors(s, t);
    svg += `<path d="${edgePath(anchors.sx, anchors.sy, anchors.tx, anchors.ty, e.routing)}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>`;
  });

  map.nodes.forEach((n) => {
    const box = nodeBox(n);
    const rx = n.shape === "circle" ? box.width / 2 : 14;
    svg += `<rect x="${n.x - box.width / 2}" y="${n.y - box.height / 2}" width="${box.width}" height="${box.height}" rx="${rx}" fill="${themeDark ? "rgba(15,23,42,0.85)" : "rgba(255,255,255,0.9)"}" stroke="${themeDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)"}" stroke-width="1"/>`;
    svg += `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="${text}" font-size="13" font-family="sans-serif" font-weight="600">${esc(n.title)}</text>`;
  });

  svg += `</svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml" });
  return saveFile(blob, `${safeName(map.title)}.svg`, SVG_FILTERS);
}
