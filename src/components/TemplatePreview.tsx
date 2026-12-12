import { createMap } from "../core/templates";
import type { TemplateName } from "../core/model";
import { TONE_HEX } from "../ui/theme";

// Miniatura real do modelo, gerada a partir do próprio template.
//
// Antes o modal de criar mapa mostrava só o nome de treze modelos em botões de
// texto. A prévia usa as mesmas posições e tons que o mapa criado terá, então o
// card e o resultado não divergem (mesma ideia do PresetPreview dos layouts).

interface Sample {
  nodes: { x: number; y: number; tone: number }[];
  edges: { source: number; target: number }[];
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
  const xs = map.nodes.map((n) => n.x);
  const ys = map.nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const sample: Sample = {
    nodes: map.nodes.map((n) => ({ x: n.x, y: n.y, tone: n.tone })),
    edges: map.edges.flatMap((edge) => {
      const source = index.get(edge.source);
      const target = index.get(edge.target);
      return source === undefined || target === undefined ? [] : [{ source, target }];
    }),
    minX,
    minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
  cache.set(template, sample);
  return sample;
}

const VIEW_WIDTH = 132;
const VIEW_HEIGHT = 80;
const PADDING = 10;
const NODE_WIDTH = 13;
const NODE_HEIGHT = 7;

export function TemplatePreview({
  template,
  isDark,
  blank = false,
}: {
  template: TemplateName;
  isDark: boolean;
  blank?: boolean;
}) {
  const background = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)";
  const fallbackNode = isDark ? "#818cf8" : "#6366f1";

  if (blank) {
    return (
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="h-[80px] w-full" aria-hidden="true">
        <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill={background} rx="8" />
        <rect
          x={VIEW_WIDTH / 2 - 22}
          y={VIEW_HEIGHT / 2 - 14}
          width="44"
          height="28"
          rx="7"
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
  const scale = Math.min(
    (VIEW_WIDTH - PADDING * 2) / Math.max(1, sample.width),
    (VIEW_HEIGHT - PADDING * 2) / Math.max(1, sample.height),
  );
  const centerX = sample.minX + sample.width / 2;
  const centerY = sample.minY + sample.height / 2;
  const toX = (x: number) => VIEW_WIDTH / 2 + (x - centerX) * scale;
  const toY = (y: number) => VIEW_HEIGHT / 2 + (y - centerY) * scale;

  return (
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} className="h-[80px] w-full" aria-hidden="true">
      <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill={background} rx="8" />
      {sample.edges.map((edge, i) => {
        const source = sample.nodes[edge.source];
        const target = sample.nodes[edge.target];
        return (
          <line
            key={`edge-${i}`}
            x1={toX(source.x)}
            y1={toY(source.y)}
            x2={toX(target.x)}
            y2={toY(target.y)}
            stroke={fallbackNode}
            strokeOpacity="0.5"
            strokeWidth="1"
          />
        );
      })}
      {sample.nodes.map((node, i) => {
        const hex = TONE_HEX[node.tone];
        const fill = !hex || hex === "transparent" ? fallbackNode : hex;
        return (
          <rect
            key={`node-${i}`}
            x={toX(node.x) - NODE_WIDTH / 2}
            y={toY(node.y) - NODE_HEIGHT / 2}
            width={NODE_WIDTH}
            height={NODE_HEIGHT}
            rx="3"
            fill={fill}
            fillOpacity={i === 0 ? 1 : 0.8}
          />
        );
      })}
    </svg>
  );
}
