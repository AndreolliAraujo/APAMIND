import { useMemo } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { MMap } from "../core/model";
import { outlineRows } from "../core/outline";
import { TONE_HEX } from "../ui/theme";
import { Icon } from "./Icon";
import { buttonClass } from "../ui/tokens";

// Visão de estrutura (outline) do mapa.
//
// A leitura é a mesma árvore do canvas e a edição é só de texto e de posição:
// o componente devolve intenções (renomear, criar irmão, rebaixar, promover,
// mover) e quem altera o mapa é o `App`. Assim o outline não tem estado de mapa
// próprio e o desfazer continua sendo o histórico do editor.

export interface OutlineViewProps {
  map: MMap;
  isDark: boolean;
  activeId: string | null;
  onActive: (nodeId: string) => void;
  onRename: (nodeId: string, title: string) => void;
  onAddSibling: (nodeId: string) => void;
  onIndent: (nodeId: string) => void;
  onOutdent: (nodeId: string) => void;
  onMove: (nodeId: string, delta: -1 | 1) => void;
  onExit: () => void;
}

const HINTS: { keys: string; action: string }[] = [
  { keys: "Enter", action: "novo irmão" },
  { keys: "Tab", action: "rebaixar" },
  { keys: "Shift+Tab", action: "promover" },
  { keys: "Ctrl+↑/↓", action: "mover" },
  { keys: "Esc", action: "voltar ao mapa" },
];

export function OutlineView({
  map,
  isDark,
  activeId,
  onActive,
  onRename,
  onAddSibling,
  onIndent,
  onOutdent,
  onMove,
  onExit,
}: OutlineViewProps) {
  const rows = useMemo(() => outlineRows(map), [map]);

  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>, nodeId: string) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onAddSibling(nodeId);
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) onOutdent(nodeId);
      else onIndent(nodeId);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      onExit();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      onMove(nodeId, event.key === "ArrowUp" ? -1 : 1);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0" data-testid="outline">
      <div className="flex-1 overflow-y-auto custom-scroll px-4 py-5 md:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <p
              className={`text-[11px] font-semibold uppercase tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              Estrutura do mapa
            </p>
            <p className={`text-[11px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>
              {rows.length} {rows.length === 1 ? "tópico" : "tópicos"}
            </p>
          </div>

          {rows.length === 0 ? (
            <div
              role="status"
              className={`rounded-2xl border border-dashed px-6 py-10 text-center text-sm ${isDark ? "border-white/10 text-slate-400" : "border-black/10 text-slate-500"}`}
            >
              Este mapa ainda não tem tópicos. Volte ao mapa e crie o primeiro nó.
            </div>
          ) : (
            <div role="tree" aria-label="Estrutura do mapa" className="space-y-0.5">
              {rows.map((row, index) => {
                const hex = TONE_HEX[row.node.tone] ?? "";
                const isActive = row.node.id === activeId;
                return (
                  <div
                    key={row.node.id}
                    role="treeitem"
                    aria-level={row.depth + 1}
                    aria-selected={isActive}
                    className={`group flex items-center gap-2 rounded-lg pr-2 transition-colors ${
                      isActive
                        ? isDark
                          ? "bg-indigo-500/15 ring-1 ring-indigo-400/30"
                          : "bg-indigo-50 ring-1 ring-indigo-300/60"
                        : isDark
                          ? "hover:bg-white/5"
                          : "hover:bg-black/5"
                    }`}
                    style={{ paddingLeft: 8 + row.depth * 20 }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: hex && hex !== "transparent" ? hex : "#818cf8" }}
                    />
                    <input
                      value={row.node.title}
                      onChange={(event) => onRename(row.node.id, event.target.value)}
                      onFocus={() => onActive(row.node.id)}
                      onKeyDown={(event) => handleKey(event, row.node.id)}
                      onMouseDown={(event) => event.stopPropagation()}
                      autoFocus={isActive || (!activeId && index === 0)}
                      aria-label={`Título do tópico ${index + 1}`}
                      className={`min-w-0 flex-1 bg-transparent px-1 py-1.5 text-sm outline-none ${isDark ? "text-slate-200 placeholder:text-slate-600" : "text-slate-800 placeholder:text-slate-400"}`}
                      placeholder="Sem título"
                    />
                    <div className="flex shrink-0 items-center gap-2 text-[10px] opacity-60">
                      {row.node.note ? (
                        <span title="Tem nota" aria-label="Tem nota">
                          <Icon name="note" size={12} />
                        </span>
                      ) : null}
                      {row.node.checklist?.length ? (
                        <span
                          title={`${row.node.checklist.filter((item) => item.done).length} de ${row.node.checklist.length} itens concluídos`}
                          aria-label="Tem checklist"
                          className="flex items-center gap-0.5 tabular-nums"
                        >
                          <Icon name="list" size={12} />
                          {row.node.checklist.filter((item) => item.done).length}/{row.node.checklist.length}
                        </span>
                      ) : null}
                      {row.node.attachments?.length ? (
                        <span
                          title="Tem anexos"
                          aria-label="Tem anexos"
                          className="flex items-center gap-0.5 tabular-nums"
                        >
                          <Icon name="paperclip" size={12} />
                          {row.node.attachments.length}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        className={`shrink-0 border-t px-4 py-2 md:px-8 ${isDark ? "border-white/8 bg-black/10" : "border-black/8 bg-white/40"}`}
      >
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
          {HINTS.map((hint) => (
            <span key={hint.keys} className={`flex items-center gap-1 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
              <kbd
                className={`rounded border px-1 py-0.5 font-mono text-[10px] ${isDark ? "border-white/10 bg-white/5 text-slate-300" : "border-black/10 bg-white text-slate-600"}`}
              >
                {hint.keys}
              </kbd>
              {hint.action}
            </span>
          ))}
          <button
            type="button"
            onClick={onExit}
            className={`ml-auto rounded-lg border px-2.5 py-1 text-[11px] ${buttonClass(isDark)}`}
          >
            Voltar ao mapa
          </button>
        </div>
      </div>
    </div>
  );
}
