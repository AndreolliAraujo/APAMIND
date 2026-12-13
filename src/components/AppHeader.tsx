import type { MNode, TemplateName } from "../core/model";
import type { SaveStatus } from "../storage/workspace";
import { buttonClass, fieldClass, panelClass } from "../ui/tokens";
import { templateLabel } from "../ui/labels";
import { Icon } from "./Icon";

// Barra superior do editor (extraída do `App.tsx` no pacote D2 da 0.9.6).
//
// Continua "burra": recebe o que mostrar e devolve a intenção. A edição do
// título, a busca de nós, o zoom e os diálogos continuam no `App`, que é o dono
// do estado. Extrair a barra reduziu o `App.tsx` sem mover uma linha de estado.

export interface AppHeaderProps {
  isDark: boolean;
  view: "map" | "outline";
  mapTitle: string;
  template: TemplateName;
  nodeCount: number;
  saveStatus: SaveStatus;
  saveError: string | null;
  storageFull: boolean;
  brokenLinks: number;
  editingTitle: boolean;
  titleDraft: string;
  sidebarOpen: boolean;
  searchOpen: boolean;
  searchQuery: string;
  searchResults: MNode[];
  searchIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  hasSelection: boolean;
  canPresent: boolean;
  onToggleSidebar(): void;
  onNewMap(): void;
  onStartTitleEdit(): void;
  onTitleDraftChange(value: string): void;
  onTitleCommit(): void;
  onTitleCancel(): void;
  onToggleView(): void;
  onOpenLibrary(): void;
  onFocusMode(): void;
  onPresent(): void;
  onOrganize(): void;
  onFocusSelected(): void;
  onToggleSearch(): void;
  onSearchQueryChange(value: string): void;
  onSearchNext(): void;
  onSearchPick(nodeId: string): void;
  onCloseSearch(): void;
  onUndo(): void;
  onRedo(): void;
  onZoomIn(): void;
  onZoomOut(): void;
  onFit(): void;
  onImport(): void;
  onExport(): void;
  onBackground(): void;
  onShortcuts(): void;
  onTheme(): void;
}

export function AppHeader({
  isDark,
  view,
  mapTitle,
  template,
  nodeCount,
  saveStatus,
  saveError,
  storageFull,
  brokenLinks,
  editingTitle,
  titleDraft,
  sidebarOpen,
  searchOpen,
  searchQuery,
  searchResults,
  searchIndex,
  canUndo,
  canRedo,
  zoom,
  hasSelection,
  canPresent,
  onToggleSidebar,
  onNewMap,
  onStartTitleEdit,
  onTitleDraftChange,
  onTitleCommit,
  onTitleCancel,
  onToggleView,
  onOpenLibrary,
  onFocusMode,
  onPresent,
  onOrganize,
  onFocusSelected,
  onToggleSearch,
  onSearchQueryChange,
  onSearchNext,
  onSearchPick,
  onCloseSearch,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onFit,
  onImport,
  onExport,
  onBackground,
  onShortcuts,
  onTheme,
}: AppHeaderProps) {
  const panel = panelClass(isDark);
  const btn = buttonClass(isDark);
  const inp = fieldClass(isDark);
  // Único controle do menu lateral desde a 0.9.8: o antigo botão "Painel"
  // repetia a função e ficava cortado na borda direita. Sem ele, o botão de
  // três linhas precisa se anunciar, então usa a cor da marca — mais forte
  // quando o painel está aberto.
  const menuButtonClass = isDark
    ? sidebarOpen
      ? "border-indigo-400 bg-indigo-500/25 text-indigo-100 shadow shadow-indigo-500/20"
      : "border-indigo-400/40 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
    : sidebarOpen
      ? "border-indigo-300 bg-indigo-100 text-indigo-700 shadow-sm"
      : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100";

  return (
    <header
      data-testid="app-header"
      className={`relative z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 md:px-5 ${panel}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onToggleSidebar}
          aria-pressed={sidebarOpen}
          className={`hidden lg:flex items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs transition ${menuButtonClass}`}
          title={sidebarOpen ? "Recolher menu lateral" : "Mostrar menu lateral"}
          aria-label="Alternar barra lateral"
        >
          <Icon name="menu" size={16} />
        </button>
        <button onClick={onNewMap} className={`lg:hidden rounded-xl border px-3 py-1.5 text-xs ${btn}`}>
          + Novo
        </button>
        <div className="hidden md:block min-w-0">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(ev) => onTitleDraftChange(ev.target.value)}
              onBlur={onTitleCommit}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") onTitleCommit();
                if (ev.key === "Escape") onTitleCancel();
              }}
              className={`w-full rounded-lg border px-2 py-1 text-sm font-semibold outline-none ${inp}`}
            />
          ) : (
            <h1
              className="flex items-center gap-1.5 text-sm font-semibold truncate cursor-pointer hover:opacity-70"
              onClick={onStartTitleEdit}
              title="Clique para renomear"
            >
              <span className="truncate">{mapTitle}</span>
            </h1>
          )}
          <p aria-live="polite" className="text-xs text-slate-500">
            {templateLabel(template)} · {nodeCount === 1 ? "1 nó" : `${nodeCount} nós`} ·{" "}
            <span
              className={
                saveStatus === "error"
                  ? "text-red-400"
                  : saveStatus === "saving"
                    ? "text-amber-400"
                    : "text-emerald-500"
              }
            >
              {saveStatus === "saving" ? "Salvando…" : saveStatus === "error" ? "Erro ao salvar" : "Salvo"}
            </span>
          </p>
          {saveError && (
            <p role="alert" className="text-xs text-red-400 mt-1">
              {saveError}
            </p>
          )}
          {storageFull && (
            <p className="text-xs text-red-500 mt-1">
              Armazenamento local cheio! Algumas mudanças podem não ter sido salvas. Exporte um backup e remova mapas
              antigos.
            </p>
          )}
          {brokenLinks > 0 && (
            <p role="status" className="text-xs text-amber-400 mt-1">
              {brokenLinks === 1
                ? "1 link para outro mapa está quebrado (o mapa foi excluído ou não foi importado)."
                : `${brokenLinks} links para outros mapas estão quebrados.`}
            </p>
          )}
        </div>
        {/* Alternador Mapa / Estrutura (Ctrl+Shift+E). Um botão só: o rótulo diz
            para onde vai, e o cabeçalho não fica apertado. */}
        <button
          onClick={onToggleView}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${btn} ${view === "outline" ? "border-indigo-400 bg-indigo-500/15 text-indigo-300" : ""}`}
          title={view === "map" ? "Ler e editar a estrutura (Ctrl+Shift+E)" : "Voltar ao mapa (Ctrl+Shift+E)"}
        >
          <Icon name={view === "map" ? "list" : "map"} size={14} />
          {view === "map" ? "Estrutura" : "Mapa"}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          onClick={onOpenLibrary}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs ${btn}`}
          title="Biblioteca de mapas (Ctrl+Shift+B)"
          aria-label="Biblioteca"
        >
          <Icon name="grid" size={14} />
          <span className="hidden 2xl:inline">Biblioteca</span>
        </button>
        <button
          onClick={onFocusMode}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${btn}`}
          title="Modo foco (Ctrl+.)"
          aria-label="Modo foco (Ctrl+.)"
        >
          <Icon name="focus" size={14} />
          <span className="hidden 2xl:inline">Foco</span>
        </button>
        <button
          onClick={onPresent}
          disabled={!canPresent}
          className={`hidden md:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs disabled:opacity-30 ${btn}`}
          title="Apresentar (Ctrl+Shift+A)"
          aria-label="Apresentar"
        >
          <Icon name="play" size={14} />
        </button>
        {view === "map" && (
          <button
            onClick={onOrganize}
            className={`hidden md:flex items-center gap-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 px-2.5 py-1.5 text-xs transition`}
            title="Auto-organizar"
          >
            <Icon name="sparkles" size={14} />
            Organizar
          </button>
        )}
        <span className={`hidden sm:block w-px h-6 mx-1 ${isDark ? "bg-white/10" : "bg-black/10"}`} />
        {view === "map" && (
          <button
            onClick={onFocusSelected}
            disabled={!hasSelection}
            className={`rounded-lg border px-2 py-1.5 text-xs disabled:opacity-30 ${btn}`}
            title="Focar nó selecionado (selecione um nó primeiro)"
            aria-label="Focar nó selecionado (selecione um nó primeiro)"
          >
            <Icon name="focus" />
          </button>
        )}
        {view === "map" && (
          <div className="relative">
            <button
              onClick={onToggleSearch}
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs ${btn} ${searchOpen ? "border-indigo-400 bg-indigo-500/15 text-indigo-300" : ""}`}
              title="Buscar nós (Ctrl+F)"
              aria-label="Buscar"
            >
              <Icon name="search" size={14} />
              <span className="hidden 2xl:inline">Buscar</span>
            </button>
            {searchOpen && (
              <div
                role="dialog"
                aria-label="Busca de nós"
                className={`absolute right-0 top-full mt-1 z-50 rounded-2xl border shadow-2xl p-3 flex flex-col gap-2 ${isDark ? "border-white/10 bg-slate-900/95 backdrop-blur-xl" : "border-black/10 bg-white/95 backdrop-blur-xl"}`}
                style={{ width: 280 }}
                onMouseDown={(ev) => ev.stopPropagation()}
              >
                <div className="flex items-center gap-2">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(ev) => onSearchQueryChange(ev.target.value)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Escape") onCloseSearch();
                      if (ev.key === "Enter" && searchResults.length > 0) onSearchNext();
                    }}
                    placeholder="Buscar nos nós…"
                    className={`flex-1 rounded-xl border px-3 py-1.5 text-sm outline-none ${inp}`}
                  />
                  <button
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      ev.stopPropagation();
                    }}
                    onClick={onCloseSearch}
                    className={`rounded-lg border px-2 py-1.5 text-xs ${btn}`}
                    aria-label="Fechar busca"
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
                {searchQuery.trim() && (
                  <div className="max-h-52 overflow-y-auto custom-scroll space-y-0.5">
                    {searchResults.length === 0 ? (
                      <p className="text-xs text-slate-500 px-2 py-1">Nenhum resultado</p>
                    ) : (
                      searchResults.map((node, index) => (
                        <button
                          key={node.id}
                          onMouseDown={(ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                          }}
                          onClick={() => onSearchPick(node.id)}
                          className={`w-full text-left rounded-xl px-3 py-2 text-sm transition ${
                            index === searchIndex
                              ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                              : isDark
                                ? "hover:bg-white/5 text-slate-300"
                                : "hover:bg-slate-100 text-slate-700"
                          }`}
                        >
                          <span className="font-medium truncate block">
                            {node.icon && <span className="mr-1">{node.icon}</span>}
                            {node.title}
                          </span>
                          {node.note && <span className="text-xs opacity-60 truncate block">{node.note}</span>}
                        </button>
                      ))
                    )}
                  </div>
                )}
                {searchResults.length > 1 && (
                  <p className="text-[11px] text-slate-500 text-center">
                    {searchIndex + 1} de {searchResults.length} — Enter para próximo
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`rounded-lg border px-2 py-1.5 text-xs disabled:opacity-30 ${btn}`}
          title="Desfazer"
          aria-label="Desfazer"
        >
          <Icon name="undo" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`rounded-lg border px-2 py-1.5 text-xs disabled:opacity-30 ${btn}`}
          title="Refazer"
          aria-label="Refazer"
        >
          <Icon name="redo" />
        </button>
        <span className={`hidden sm:block w-px h-6 ${isDark ? "bg-white/10" : "bg-black/10"}`} />
        {view === "map" && (
          <>
            <button
              onClick={onZoomOut}
              className={`rounded-lg border px-2 py-1.5 text-xs ${btn}`}
              aria-label="Diminuir zoom"
            >
              <Icon name="zoomOut" />
            </button>
            <span data-testid="zoom-level" className="text-xs w-12 text-center tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={onZoomIn}
              className={`rounded-lg border px-2 py-1.5 text-xs ${btn}`}
              aria-label="Aumentar zoom"
            >
              <Icon name="zoomIn" />
            </button>
            <button
              onClick={onFit}
              className={`rounded-lg border px-2 py-1.5 text-xs ${btn}`}
              title="Ajustar (F)"
              aria-label="Ajustar (F)"
            >
              <Icon name="fit" />
            </button>
          </>
        )}
        <span className={`hidden sm:block w-px h-6 ${isDark ? "bg-white/10" : "bg-black/10"}`} />
        <button
          onClick={onImport}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${btn}`}
          aria-label="Importar"
        >
          <Icon name="upload" size={14} />
          Importar
        </button>
        <button
          onClick={onExport}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${btn}`}
          aria-label="Exportar"
        >
          <Icon name="download" size={14} />
          Exportar
        </button>
        <button
          onClick={onBackground}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${btn}`}
          aria-label="Painel de fundo"
        >
          <Icon name="palette" size={14} />
          Fundo
        </button>
        <button
          onClick={onShortcuts}
          className={`rounded-lg border px-2 py-1.5 text-xs ${btn}`}
          title="Atalhos (Ctrl+/)"
          aria-label="Atalhos de teclado"
        >
          <Icon name="keyboard" />
        </button>
        <button
          onClick={onTheme}
          className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-1.5 text-xs font-medium text-white shadow shadow-indigo-500/20"
          aria-label="Alternar tema claro/escuro"
        >
          <Icon name={isDark ? "sun" : "moon"} size={15} />
        </button>
      </div>
    </header>
  );
}
