import type { MMap } from "../core/model";
import { Icon } from "./Icon";
import { buttonClass, panelClass } from "../ui/tokens";

// Barra lateral: lista de mapas do workspace.
//
// Extraída do `App.tsx` na 0.9.3 (pacote D1). Continua "burra": recebe os mapas
// e devolve a intenção (abrir, excluir, criar). Quem altera o workspace é o `App`.

export interface SidebarProps {
  isDark: boolean;
  maps: MMap[];
  activeMapId: string;
  onSelect: (mapId: string) => void;
  onDelete: (mapId: string) => void;
  onNewMap: () => void;
  onShortcuts: () => void;
}

export function Sidebar({ isDark, maps, activeMapId, onSelect, onDelete, onNewMap, onShortcuts }: SidebarProps) {
  const divider = isDark ? "bg-white/6" : "bg-black/6";

  return (
    <aside className={`hidden lg:flex w-72 shrink-0 flex-col border-r ${panelClass(isDark)}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-600 shadow-lg shadow-indigo-500/25 flex items-center justify-center text-lg font-bold text-white">
          A
        </div>
        <div>
          <p className="text-sm font-bold tracking-widest text-indigo-300">APAMIND</p>
          <p className="text-xs text-slate-500">Editor de mapas mentais</p>
        </div>
      </div>

      <div className={`mx-5 h-px ${divider}`} />

      {/* Novo mapa */}
      <div className="px-4 mt-4">
        <button
          type="button"
          onClick={onNewMap}
          className="w-full rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:opacity-90 transition"
        >
          + Novo mapa
        </button>
      </div>

      {/* Meus mapas: a lista ocupa a altura que sobra até os atalhos. Antes ela
          tinha `max-h-44` e, com poucos mapas, sobrava um vão morto embaixo; com
          muitos, a rolagem começava cedo demais. */}
      <div className="px-4 mt-5 flex-1 min-h-0 flex flex-col">
        <p
          className={`text-[11px] font-semibold uppercase tracking-widest mb-2 ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          Meus mapas ({maps.length})
        </p>
        <div className="space-y-0.5 flex-1 min-h-0 overflow-y-auto pr-1 custom-scroll">
          {maps.map((entry) => (
            <div
              key={entry.id}
              className={`group flex items-center rounded-xl px-3 py-2 text-sm cursor-pointer transition ${entry.id === activeMapId ? "bg-indigo-500/90 text-white shadow" : isDark ? "text-slate-300 hover:bg-white/5" : "text-slate-600 hover:bg-black/5"}`}
            >
              <button
                type="button"
                onClick={() => onSelect(entry.id)}
                className="flex-1 text-left truncate text-[13px]"
              >
                {entry.title}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete(entry.id);
                }}
                aria-label={`Excluir mapa ${entry.title}`}
                className="opacity-0 group-hover:opacity-50 hover:!opacity-100 ml-1 text-xs px-1"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className={`mx-5 mt-4 h-px ${divider}`} />

      {/* Atalhos */}
      <div className="px-4 mt-4 pb-5">
        <button
          type="button"
          onClick={onShortcuts}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${buttonClass(isDark)}`}
        >
          <Icon name="keyboard" size={14} />
          Atalhos (Ctrl+/)
        </button>
      </div>
    </aside>
  );
}
