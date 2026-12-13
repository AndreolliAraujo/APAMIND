// Tokens visuais: paletas, formas e classes Tailwind.

import { hexToRgba } from "../backgrounds";
import type { MNode, NodeShape } from "../core/model";

export const TONES = [
  // Row 1 — Cool
  "from-indigo-500 to-violet-500",
  "from-sky-400 to-cyan-500",
  "from-cyan-400 to-blue-500",
  "from-blue-500 to-violet-600",
  // Row 2 — Nature
  "from-emerald-400 to-teal-500",
  "from-lime-400 to-green-500",
  "from-teal-400 to-cyan-600",
  "from-green-500 to-emerald-700",
  // Row 3 — Warm
  "from-amber-400 to-orange-500",
  "from-orange-400 to-red-500",
  "from-yellow-300 to-amber-500",
  "from-red-500 to-rose-600",
  // Row 4 — Vivid
  "from-rose-400 to-fuchsia-500",
  "from-purple-400 to-pink-500",
  "from-fuchsia-500 to-pink-500",
  "from-slate-500 to-slate-700",
  // Transparent sentinel
  "",
];
export const TONE_HEX = [
  "#6366f1",
  "#38bdf8",
  "#22d3ee",
  "#60a5fa",
  "#34d399",
  "#a3e635",
  "#2dd4bf",
  "#22c55e",
  "#fb923c",
  "#f97316",
  "#facc15",
  "#f87171",
  "#f472b6",
  "#a78bfa",
  "#e879f9",
  "#94a3b8",
  "transparent",
];

export const SHAPES: { id: NodeShape; label: string }[] = [
  { id: "card", label: "Cartão" },
  { id: "rect", label: "Retângulo" },
  { id: "circle", label: "Círculo" },
  { id: "capsule", label: "Cápsula" },
  { id: "hex", label: "Hexágono" },
];

export function shapeClass(s: NodeShape) {
  switch (s) {
    case "circle":
      return "rounded-full";
    case "capsule":
      return "rounded-full";
    case "rect":
      return "rounded-xl";
    case "hex":
      return "rounded-2xl hex-clip";
    default:
      return "rounded-2xl";
  }
}

/** Fundo do bloco de ícone do nó (gradiente por tom; transparente = sem fundo). */
export function iconBg(tone: number, isDark: boolean) {
  const t = TONES[tone % TONES.length];
  if (!t) return isDark ? "bg-white/8 border border-white/20 backdrop-blur-sm" : "bg-black/5 border border-black/12";
  return `bg-gradient-to-br ${t}`;
}

/** Cor hexadecimal vinda da paleta ou do seletor nativo. */
export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Cor da conexão que sai do nó. A ordem é: cor de linha própria (válida), tom do
 * nó, cor padrão da interface. O tom 16 é o sentinel "transparente": sem cor.
 */
export function branchStroke(node: Pick<MNode, "tone" | "lineColor">, isDark: boolean, hover: boolean): string {
  const explicit = node.lineColor;
  const custom = explicit && HEX_COLOR.test(explicit) ? explicit : undefined;
  const hex = custom ?? TONE_HEX[node.tone];
  if (!hex || hex === "transparent" || !HEX_COLOR.test(hex)) {
    if (hover) return isDark ? "rgba(165,180,252,0.85)" : "rgba(79,70,229,0.75)";
    return isDark ? "rgba(165,180,252,0.4)" : "rgba(79,70,229,0.3)";
  }
  return hexToRgba(hex, hover ? 0.95 : isDark ? 0.6 : 0.5);
}
