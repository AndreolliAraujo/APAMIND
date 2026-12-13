import { memo } from "react";
import type { MMap } from "../core/model";
import { TONE_HEX } from "../ui/theme";

// Miniatura do mapa: um mapa de pontos e linhas, não uma captura de tela.
//
// Desenhar a partir dos mesmos `nodes`/`edges` é barato e não depende do canvas
// montado. O `memo` importa aqui: a biblioteca mostra dezenas de mapas e só
// re-renderiza a miniatura quando aquele mapa muda.

export const MapThumbnail = memo(function MapThumbnail({ map, isDark }: { map: MMap; isDark: boolean }) {
  const nodes = map.nodes;
  if (nodes.length === 0) {
    return (
      <div
        className={`flex h-full items-center justify-center text-[10px] ${isDark ? "text-slate-600" : "text-slate-400"}`}
      >
        Mapa vazio
      </div>
    );
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x);
    maxY = Math.max(maxY, node.y);
  }
  const pad = 40;
  const width = Math.max(1, maxX - minX + pad * 2);
  const height = Math.max(1, maxY - minY + pad * 2);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const line = isDark ? "rgba(165,180,252,0.35)" : "rgba(79,70,229,0.28)";
  const strokeWidth = Math.max(3, Math.min(width, height) / 90);
  const radius = Math.max(5, Math.min(width, height) / 60);

  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad} ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {map.edges.map((edge) => {
        const source = byId.get(edge.source);
        const target = byId.get(edge.target);
        if (!source || !target) return null;
        return (
          <line
            key={edge.id}
            x1={source.x}
            y1={source.y}
            x2={target.x}
            y2={target.y}
            stroke={line}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        );
      })}
      {nodes.map((node) => {
        const hex = TONE_HEX[node.tone] ?? "";
        const color = hex && hex !== "transparent" ? hex : isDark ? "#64748b" : "#94a3b8";
        return <circle key={node.id} cx={node.x} cy={node.y} r={radius} fill={color} opacity={0.9} />;
      })}
    </svg>
  );
});
