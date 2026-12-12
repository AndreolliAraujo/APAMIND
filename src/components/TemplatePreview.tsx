import type { TemplateName } from "../core/model";
import { createMap } from "../core/templates";
import { edgePath } from "../core/geometry";
import { getTemplateLayout } from "../core/layout";
import { nodeBox } from "../core/nodeMetrics";
import { presetById, presetDecoration } from "../core/presets";
import { TONE_HEX } from "../ui/theme";

// Miniatura real do modelo, gerada a partir do próprio template.
//
// Antes o modal de criar mapa mostrava só o nome de treze modelos em botões de
// texto. A prévia usa as mesmas posições, tons e geometria de conexão que o mapa
// criado terá — inclusive o cotovelo dos organogramas —, então o card e o
// resultado não divergem (mesma ideia do PresetPreview dos layouts).
//
// A caixa de desenho é a união dos cartões (não só dos centros), então nada fica
// cortado na borda da miniatura.

interface SampleNode {
  x: number;
  y: number;
  width: number;
  height: number;
  tone: number;
  shape: string;
}

interface Sample {
  nodes: SampleNode[];
  edges: { source: number; target: number }[];
  decorations: { x1: number; y1: number; x2: number; y2: number }[];
  path: (x1: number, y1: number, x2: number, y2: number) => string;
  minX: number;
  minY: number;
  width: number;
  height: number;
}

const cache = new Map<TemplateName, Sample>();

function sampleFor(template: TemplateName): Sample {
  const cached = cache.get(template);
  if (cached) return cached;

  const map = createMap("Prévia", template);
  const index = new Map(map.nodes.map((node, i) => [node.id, i]));
  const nodes: SampleNode[] = map.nodes.map((n) => {
    const box = nodeBox(n);
    return { x: n.x, y: n.y, width: box.width, height: box.height, tone: n.tone, shape: n.shape ?? "card" };
  });

  // Caixa de desenho: união dos cartões, não apenas dos centros.
  const minX = Math.min(...nodes.map((n) => n.x - n.width / 2));
  const maxX = Math.max(...nodes.map((n) => n.x + n.width / 2));
  const minY = Math.min(...nodes.map((n) => n.y - n.height / 2));
  const maxY = Math.max(...nodes.map((n) => n.y + n.height / 2));

  // Geometria da conexão segundo o modelo: organograma e árvore desenham
  // cotovelo, fluxo desenha cotovelo, mapa mental desenha curva.
  const layout = getTemplateLayout(template);
  const preset = layout === "none" || layout === "minimal" ? undefined : presetById(layout);
  const routing = preset?.routing ?? "curve";
  const axisY = (minY + maxY) / 2;

  const sample: Sample = {
    nodes,
    edges: map.edges.flatMap((edge) => {
      const source = index.get(edge.source);
      const target = index.get(edge.target);
      return source === undefined || target === undefined ? [] : [{ source, target }];
    }),
    decorations: presetDecoration(preset, map.nodes),
    path: (x1, y1, x2, y2) => {
      if (preset?.edgeStyle === "fishbone") return `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`;
      if (preset?.edgeStyle === "timeline") return `M ${x1} ${y1} L ${x1} ${axisY} L ${x2} ${axisY} L ${x2} ${y2}`;
      return edgePath(x1, y1, x2, y2, routing);
    },
    minX,
    minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
  cache.set(template, sample);
  return sample;
}

const VIEW_WIDTH = 132;
const VIEW_HEIGHT = 60;
const PADDING = 6;

export function TemplatePreview({
  template,
  isDark,
  blank = false,
}: {
  template: TemplateName;
  isDark: boolean;
  blank?: boolean;
}) {
  const gridId = `tpl-grid-${template.replace(/[^a-z0-9]/gi, "")}`;
  const gridColor = isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.07)";
  const surface = isDark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.6)";
  const fallbackNode = isDark ? "#818cf8" : "#6366f1";

  if (blank) {
    return (
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="h-[60px] w-full" aria-hidden="true">
        <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill={surface} rx="8" />
        <rect
          x={VIEW_WIDTH / 2 - 20}
          y={VIEW_HEIGHT / 2 - 13}
          width="40"
          height="26"
          rx="8"
          fill="none"
          stroke={fallbackNode}
          strokeDasharray="4 3"
          strokeWidth="1.5"
        />
        <path
          d={`M ${VIEW_WIDTH / 2 - 5} ${VIEW_HEIGHT / 2} h10 M ${VIEW_WIDTH / 2} ${VIEW_HEIGHT / 2 - 5} v10`}
          stroke={fallbackNode}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const sample = sampleFor(template);
  const scale = Math.min((VIEW_WIDTH - PADDING * 2) / sample.width, (VIEW_HEIGHT - PADDING * 2) / sample.height);
  const centerX = sample.minX + sample.width / 2;
  const centerY = sample.minY + sample.height / 2;
  const toX = (x: number) => VIEW_WIDTH / 2 + (x - centerX) * scale;
  const toY = (y: number) => VIEW_HEIGHT / 2 + (y - centerY) * scale;
  const colorOf = (tone: number) => {
    const hex = TONE_HEX[tone];
    return !hex || hex === "transparent" ? fallbackNode : hex;
  };

  return (
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="h-[60px] w-full" aria-hidden="true">
      <defs>
        <pattern id={gridId} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M 8 0 L 0 0 0 8" fill="none" stroke={gridColor} strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="8" fill={surface} />
      <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="8" fill={`url(#${gridId})`} />
      {sample.decorations.map((line, i) => (
        <line
          key={`decoration-${i}`}
          x1={toX(line.x1)}
          y1={toY(line.y1)}
          x2={toX(line.x2)}
          y2={toY(line.y2)}
          stroke={fallbackNode}
          strokeOpacity="0.35"
          strokeWidth="1"
        />
      ))}
      {sample.edges.map((edge, i) => {
        const source = sample.nodes[edge.source];
        const target = sample.nodes[edge.target];
        return (
          <path
            key={`edge-${i}`}
            d={sample.path(toX(source.x), toY(source.y), toX(target.x), toY(target.y))}
            fill="none"
            stroke={colorOf(source.tone)}
            strokeOpacity="0.55"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {sample.nodes.map((node, i) => {
        const isRoot = i === 0;
        const w = Math.max(4, node.width * scale);
        const h = Math.max(2.5, node.height * scale);
        const cx = toX(node.x);
        const cy = toY(node.y);
        const fill = colorOf(node.tone);
        const opacity = isRoot ? 1 : 0.88;
        if (node.shape === "circle") {
          return <circle key={`node-${i}`} cx={cx} cy={cy} r={Math.max(w, h) / 2} fill={fill} fillOpacity={opacity} />;
        }
        if (node.shape === "hex") {
          const dx = w / 2;
          const inset = Math.min(dx, h / 2);
          return (
            <polygon
              key={`node-${i}`}
              points={`${cx - dx + inset},${cy - h / 2} ${cx + dx - inset},${cy - h / 2} ${cx + dx},${cy} ${cx + dx - inset},${cy + h / 2} ${cx - dx + inset},${cy + h / 2} ${cx - dx},${cy}`}
              fill={fill}
              fillOpacity={opacity}
            />
          );
        }
        const rx = node.shape === "capsule" || isRoot ? h / 2 : Math.min(2.5, h / 2);
        return (
          <rect
            key={`node-${i}`}
            x={cx - w / 2}
            y={cy - h / 2}
            width={w}
            height={h}
            rx={rx}
            fill={fill}
            fillOpacity={opacity}
          />
        );
      })}
    </svg>
  );
}
