import { useEffect, useMemo, useState } from "react";
import type { MMap } from "../core/model";
import { outlinePath, outlineRows } from "../core/outline";
import { TONE_HEX } from "../ui/theme";
import { Icon } from "./Icon";

// Apresentação nó a nó, na ordem de leitura do outline.
//
// É uma camada de leitura pura: não altera o mapa, não grava nada e não conhece
// o editor. A sequência sai de `outlineRows` (a mesma árvore do outline), o que
// mantém apresentação e estrutura contando a mesma história.

export interface PresentationViewProps {
  map: MMap;
  isDark: boolean;
  startId: string | null;
  onClose: () => void;
}

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown", " ", "PageDown"]);
const PREV_KEYS = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

export function PresentationView({ map, isDark, startId, onClose }: PresentationViewProps) {
  const rows = useMemo(() => outlineRows(map), [map]);
  const [index, setIndex] = useState(() => {
    const found = startId ? rows.findIndex((row) => row.node.id === startId) : -1;
    return found >= 0 ? found : 0;
  });

  useEffect(() => {
    setIndex((current) => Math.min(current, Math.max(0, rows.length - 1)));
  }, [rows.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (NEXT_KEYS.has(event.key)) {
        event.preventDefault();
        setIndex((current) => Math.min(current + 1, rows.length - 1));
        return;
      }
      if (PREV_KEYS.has(event.key)) {
        event.preventDefault();
        setIndex((current) => Math.max(current - 1, 0));
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        setIndex(0);
      }
      if (event.key === "End") {
        event.preventDefault();
        setIndex(Math.max(0, rows.length - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows.length, onClose]);

  const total = rows.length;
  const row = total > 0 ? rows[Math.min(index, total - 1)] : null;
  const accent = row ? TONE_HEX[row.node.tone] : "";
  const breadcrumb = row ? outlinePath(map, row.node.id).slice(0, -1) : [];
  const checklist = row?.node.checklist ?? [];
  const doneItems = checklist.filter((item) => item.done).length;
  const progress = total > 0 ? Math.round(((Math.min(index, total - 1) + 1) / total) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Apresentação"
      data-testid="presentation"
      className={`fixed inset-0 z-[60] flex flex-col ${isDark ? "bg-[#080a12]/97 text-slate-100" : "bg-[#f8f7f4]/97 text-slate-900"}`}
      style={{ backdropFilter: "blur(6px)" }}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-10">
        <p
          className={`truncate text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
          title={breadcrumb.join(" › ")}
        >
          {breadcrumb.length > 0 ? breadcrumb.join(" › ") : map.title}
        </p>
        <p className={`shrink-0 text-xs tabular-nums ${isDark ? "text-slate-500" : "text-slate-400"}`}>
          {total > 0 ? `${Math.min(index, total - 1) + 1} / ${total}` : "0 / 0"}
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center overflow-y-auto custom-scroll px-6 py-4 md:px-16">
        {row ? (
          <div className="w-full max-w-3xl">
            <div
              aria-hidden="true"
              className="mb-5 h-1 w-16 rounded-full"
              style={{ backgroundColor: accent && accent !== "transparent" ? accent : "#818cf8" }}
            />
            <p
              className={`mb-3 text-[11px] font-semibold uppercase tracking-[.2em] ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              Tópico {Math.min(index, total - 1) + 1}
            </p>
            <h2
              aria-live="polite"
              className="mb-5 break-words text-3xl font-semibold leading-tight md:text-5xl md:leading-tight"
            >
              {row.node.title}
            </h2>
            {row.node.note ? (
              <p
                className={`max-w-2xl whitespace-pre-wrap break-words text-base leading-relaxed md:text-lg ${isDark ? "text-slate-300" : "text-slate-600"}`}
              >
                {row.node.note}
              </p>
            ) : null}
            {(checklist.length > 0 || row.node.attachments?.length) && (
              <div
                className={`mt-6 flex flex-wrap items-center gap-4 text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                {checklist.length > 0 && (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Icon name="list" size={14} />
                    {doneItems} de {checklist.length} itens concluídos
                  </span>
                )}
                {row.node.attachments?.length ? (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Icon name="paperclip" size={14} />
                    {row.node.attachments.length} anexo{row.node.attachments.length === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        ) : (
          <p className={`text-sm ${isDark ? "text-slate-400" : "text-slate-500"}`}>Este mapa não tem tópicos.</p>
        )}
      </div>

      <div className={`px-5 pb-5 md:px-10 ${isDark ? "border-white/8" : "border-black/8"}`}>
        <div className={`mb-4 h-1 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-black/10"}`}>
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className={`hidden text-[11px] sm:block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
            Setas para navegar · Esc para sair
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((current) => Math.max(current - 1, 0))}
              disabled={index <= 0}
              aria-label="Tópico anterior"
              className={`rounded-xl border px-3 py-1.5 text-xs transition disabled:opacity-30 ${isDark ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10" : "border-black/10 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              ‹ Anterior
            </button>
            <button
              type="button"
              onClick={() => setIndex((current) => Math.min(current + 1, total - 1))}
              disabled={index >= total - 1}
              aria-label="Próximo tópico"
              className={`rounded-xl border px-3 py-1.5 text-xs transition disabled:opacity-30 ${isDark ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10" : "border-black/10 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              Próximo ›
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-1.5 text-xs font-semibold text-white shadow"
            >
              Sair (Esc)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
