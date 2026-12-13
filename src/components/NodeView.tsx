import { memo } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { ATTACH_ICONS, type MNode } from "../core/model";
import { nodeBox } from "../core/nodeMetrics";
import { iconBg, shapeClass } from "../ui/theme";
import { MINIMAL_NODE_WIDTH, minimalNodeClass, minimalNodeColor } from "../ui/minimal";
import { MinimalNodeBody } from "./MinimalNodeBody";

// Um nó do canvas.
//
// Antes este bloco vivia dentro do `return` do App e era recriado a cada tecla
// digitada em qualquer nó, porque não havia fronteira de renderização. Extraído e
// memorizado, ele só re-renderiza quando algo dele muda (posição, título, seleção,
// tema). As ações chegam por um objeto estável (`actions`), então a identidade
// delas não invalida o memo.

export type NodeCursor = "grab" | "grabbing" | "crosshair" | "default";

export interface NodeActions {
  onMouseDown(event: ReactMouseEvent<HTMLDivElement>, id: string): void;
  onClick(event: ReactMouseEvent<HTMLDivElement>, id: string): void;
  onDoubleClick(event: ReactMouseEvent<HTMLDivElement>, id: string): void;
  onContextMenu(event: ReactMouseEvent<HTMLDivElement>, id: string): void;
  onHandleDown(event: ReactMouseEvent<HTMLDivElement>, id: string): void;
  onKeySelect(id: string): void;
  onDelete(id: string): void;
  onToggleCollapse(id: string): void;
  onOpenAttachments(id: string): void;
  onChangeTitle(id: string, value: string): void;
  onEndEdit(): void;
  onInlineKeyDown(event: ReactKeyboardEvent<HTMLInputElement>, id: string): void;
}

export interface NodeViewProps {
  node: MNode;
  isSelected: boolean;
  isEditing: boolean;
  isRoot: boolean;
  minimal: boolean;
  isDark: boolean;
  hasChildren: boolean;
  isCollapsed: boolean;
  cursor: NodeCursor;
  actions: NodeActions;
}

function NodeViewImpl({
  node,
  isSelected,
  isEditing,
  isRoot,
  minimal,
  isDark,
  hasChildren,
  isCollapsed,
  cursor,
  actions,
}: NodeViewProps) {
  const box = nodeBox(node);
  const isCircle = node.shape === "circle";
  // Sem ícone, o conteúdo é centralizado na caixa. Antes o título começava na
  // borda esquerda e, em cartões largos (largura mínima fixa), sobrava um vão à
  // direita que parecia desalinhamento. No círculo o texto também deixa de
  // ocupar a altura toda: assim o bloco é centralizado de verdade, com ou sem
  // ícone.
  const centered = isCircle || !node.icon;
  return (
    <div
      className={
        minimal
          ? minimalNodeClass(isRoot, isSelected)
          : `group absolute flex items-center gap-3 border p-3 shadow-xl transition-shadow select-none
        ${shapeClass(node.shape)}
        ${isCircle ? "w-36 h-36 flex-col justify-center text-center !gap-1.5 !p-3" : ""}
        ${
          isSelected
            ? `border-indigo-400 shadow-indigo-500/25 ring-2 ring-indigo-400/25 z-10 ${isDark ? "bg-slate-900/90" : "bg-white/95"}`
            : isDark
              ? "border-white/12 bg-slate-900/80 shadow-black/20 hover:border-white/25 hover:shadow-lg"
              : "border-slate-200 bg-white/90 shadow-slate-200/60 hover:border-slate-300 hover:shadow-lg"
        }`
      }
      style={{
        left: node.x,
        top: node.y,
        // Largura determinística (a mesma usada pela exportação e pela ancoragem
        // das conexões); a altura cresce com o texto, sem truncar. O `minHeight`
        // garante que o cartão nunca fique menor que a caixa prevista — sem ele,
        // títulos curtos encolhem e a conexão passa a terminar no vazio.
        ...(node.shape === "circle" ? {} : { width: box.width, minHeight: box.height }),
        transform: `translate(-50%, -50%) scale(${node.scale ?? 1})`,
        cursor: cursor === "grabbing" ? "grabbing" : "grab",
        ...(minimal ? { color: minimalNodeColor(isRoot) } : {}),
        ...(minimal && !isRoot ? { width: MINIMAL_NODE_WIDTH } : {}),
        ...(!minimal && node.borderColor ? { borderColor: node.borderColor } : {}),
      }}
      tabIndex={0}
      role="button"
      aria-label={`No: ${node.title}`}
      onMouseDown={(ev) => actions.onMouseDown(ev, node.id)}
      onClick={(ev) => actions.onClick(ev, node.id)}
      onDoubleClick={(ev) => actions.onDoubleClick(ev, node.id)}
      onContextMenu={(ev) => actions.onContextMenu(ev, node.id)}
      onKeyDown={(ev) => {
        // Enter é tratado no atalho global (cria um irmão), como nos editores de
        // mapa mental. Aqui ficam só as teclas que não colidem com os atalhos.
        if (ev.key === " ") {
          ev.preventDefault();
          ev.stopPropagation();
          actions.onKeySelect(node.id);
        } else if (ev.key === "Delete" || ev.key === "Backspace") {
          ev.preventDefault();
          ev.stopPropagation();
          actions.onDelete(node.id);
        }
      }}
    >
      {minimal ? (
        <MinimalNodeBody
          node={node}
          isRoot={isRoot}
          editing={isEditing}
          onChangeTitle={(value) => actions.onChangeTitle(node.id, value)}
          onEndEdit={actions.onEndEdit}
        />
      ) : (
        <>
          {/* Sem ícone não há medalha: o espaço vazio que sobrava aparecia como
              um quadrado cinza sem significado no cartão. */}
          {node.icon ? (
            <div
              className={`${node.shape === "circle" ? "h-8 w-8" : "h-10 w-10"} shrink-0 rounded-xl ${iconBg(node.tone, isDark)} shadow-md flex items-center justify-center text-lg emoji`}
            >
              {node.icon}
            </div>
          ) : null}
          <div className={`min-w-0 ${isCircle ? "" : "flex-1"} ${centered ? "text-center" : ""}`}>
            {isEditing ? (
              <input
                autoFocus
                value={node.title}
                onChange={(ev) => actions.onChangeTitle(node.id, ev.target.value)}
                onFocus={(ev) => ev.currentTarget.select()}
                onBlur={actions.onEndEdit}
                onKeyDown={(ev) => actions.onInlineKeyDown(ev, node.id)}
                onClick={(ev) => ev.stopPropagation()}
                className={`w-full rounded-lg border px-2 py-1 text-sm font-semibold outline-none ${isDark ? "border-indigo-400/60 bg-slate-800/80 text-white" : "border-indigo-500/50 bg-white text-slate-900"}`}
              />
            ) : (
              <div className="text-sm font-semibold leading-snug break-words">{node.title}</div>
            )}
            {node.note && !isEditing && (
              <div
                className={`mt-0.5 line-clamp-2 text-xs leading-snug break-words ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                {node.note}
              </div>
            )}
            {node.checklist && node.checklist.length > 0 && !isEditing && (
              <div className="mt-1 space-y-0.5">
                {node.checklist.slice(0, 2).map((item, i) => (
                  <div key={i} className={`flex items-center gap-1 text-[10px] ${centered ? "justify-center" : ""}`}>
                    <span className={item.done ? "text-emerald-400" : "text-slate-500"}>{item.done ? "☑" : "☐"}</span>
                    <span className={`truncate ${item.done ? "line-through opacity-50" : ""}`}>{item.text}</span>
                  </div>
                ))}
                {node.checklist.length > 2 && (
                  <span className="text-[10px] text-slate-500">+{node.checklist.length - 2} itens</span>
                )}
              </div>
            )}
            {node.attachments && node.attachments.length > 0 && !isEditing && (
              <button
                onClick={(ev) => {
                  ev.stopPropagation();
                  actions.onOpenAttachments(node.id);
                }}
                className={`mt-1 flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition ${centered ? "justify-center mx-auto" : ""} ${isDark ? "border-white/10 bg-white/5 hover:bg-white/10" : "border-black/5 bg-slate-50 hover:bg-slate-100"}`}
                title={`${node.attachments.length} anexo(s). Clique para ver/abrir.`}
              >
                <span className="emoji">{ATTACH_ICONS[node.attachments[0].type]}</span>
                {node.attachments.length > 1 && <span className="opacity-70">+{node.attachments.length - 1}</span>}
              </button>
            )}
          </div>

          {/* Colapsar/expandir: fica sobre a borda direita, fora do fluxo do
              texto. Dentro do flex ele roubava ~32px do título e palavras como
              "Operações" quebravam no meio. */}
          {hasChildren && (
            <button
              onClick={(ev) => {
                ev.stopPropagation();
                actions.onToggleCollapse(node.id);
              }}
              className={`absolute -right-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 rounded-full border text-[12px] font-bold z-20 transition-colors
            ${isDark ? "border-white/10 bg-slate-800 hover:bg-slate-700 text-white" : "border-black/10 bg-white hover:bg-slate-100 text-slate-700"}`}
              aria-label="Colapsar ou expandir ramo"
            >
              {isCollapsed ? "+" : "−"}
            </button>
          )}
        </>
      )}

      {/* Connection handles */}
      {(["top", "right", "bottom", "left"] as const).map((pos) => (
        <div
          key={pos}
          className={`absolute w-3.5 h-3.5 rounded-full border-2 opacity-0 group-hover:opacity-100 hover:!opacity-100 hover:scale-125 transition-all cursor-crosshair z-20
            ${isDark ? "border-indigo-400 bg-slate-800" : "border-indigo-500 bg-white"}
            ${pos === "top" ? "-top-[7px] left-1/2 -translate-x-1/2" : ""}
            ${pos === "bottom" ? "-bottom-[7px] left-1/2 -translate-x-1/2" : ""}
            ${pos === "left" ? "-left-[7px] top-1/2 -translate-y-1/2" : ""}
            ${pos === "right" ? "-right-[7px] top-1/2 -translate-y-1/2" : ""}
          `}
          onMouseDown={(ev) => actions.onHandleDown(ev, node.id)}
        />
      ))}
    </div>
  );
}

export const NodeView = memo(NodeViewImpl);
