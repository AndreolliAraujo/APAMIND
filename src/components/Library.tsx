import { useEffect, useMemo, useState } from "react";
import type { MMap, Workspace } from "../core/model";
import { filterLibraryMaps, recentMaps, searchLibrary, sortLibraryMaps, type LibraryFilter } from "../core/library";
import { templateLabel } from "../ui/labels";
import { buttonClass, fieldClass, mutedClass } from "../ui/tokens";
import { Icon } from "./Icon";
import { MapThumbnail } from "./MapThumbnail";
import { Modal } from "./Modal";

// Biblioteca de mapas (0.9.6).
//
// O componente é de apresentação: o workspace e as ações vêm do `App`. Ele só
// guarda o que é da própria tela (busca, filtro, grade/lista e os formulários de
// pasta). Buscar, filtrar e ordenar vivem em `src/core/library.ts`.

export interface LibraryProps {
  open: boolean;
  isDark: boolean;
  workspace: Workspace;
  activeMapId: string;
  onClose: () => void;
  onOpenMap: (mapId: string) => void;
  onOpenNode: (mapId: string, nodeId: string) => void;
  onToggleFavorite: (mapId: string) => void;
  onSetFolder: (mapId: string, folderId: string | null) => void;
  onCreateFolder: (name: string) => string | null;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
}

type LibraryMode = "grid" | "list";

const MODE_KEY = "apamind.library.view";

function readMode(): LibraryMode {
  try {
    return localStorage.getItem(MODE_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function MapCard({
  map,
  isDark,
  active,
  folders,
  mode,
  onOpen,
  onToggleFavorite,
  onSetFolder,
}: {
  map: MMap;
  isDark: boolean;
  active: boolean;
  folders: { id: string; name: string }[];
  mode: LibraryMode;
  onOpen: (mapId: string) => void;
  onToggleFavorite: (mapId: string) => void;
  onSetFolder: (mapId: string, folderId: string | null) => void;
}) {
  const favorite = map.favorite === true;
  const selectValue = map.folderId && folders.some((folder) => folder.id === map.folderId) ? map.folderId : "";

  const star = (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggleFavorite(map.id);
      }}
      aria-label={favorite ? `Remover ${map.title} dos favoritos` : `Favoritar ${map.title}`}
      aria-pressed={favorite}
      title={favorite ? "Remover dos favoritos" : "Favoritar"}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition ${
        favorite
          ? "border-amber-400/40 bg-amber-400/10 text-amber-400"
          : isDark
            ? "border-white/10 text-slate-500 hover:text-amber-300"
            : "border-black/10 text-slate-400 hover:text-amber-500"
      }`}
    >
      <Icon name="star" size={14} className={favorite ? "fill-current" : ""} />
    </button>
  );

  const folderSelect = (
    <select
      value={selectValue}
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onChange={(event) => onSetFolder(map.id, event.target.value || null)}
      aria-label={`Pasta de ${map.title}`}
      className={`w-full rounded-lg border px-2 py-1 text-[11px] outline-none ${fieldClass(isDark)}`}
    >
      <option value="">Sem pasta</option>
      {folders.map((folder) => (
        <option key={folder.id} value={folder.id}>
          {folder.name}
        </option>
      ))}
    </select>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Abrir mapa ${map.title}`}
      onClick={() => onOpen(map.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(map.id);
        }
      }}
      className={`group cursor-pointer overflow-hidden rounded-2xl border transition ${mode === "list" ? "flex items-stretch" : ""} ${
        active
          ? "border-indigo-400/60 ring-1 ring-indigo-400/30"
          : isDark
            ? "border-white/10 hover:border-white/25"
            : "border-black/10 hover:border-black/20"
      } ${isDark ? "bg-white/[.03]" : "bg-white"}`}
    >
      <div
        className={`relative overflow-hidden ${mode === "grid" ? "h-28 w-full" : "m-1.5 h-14 w-24 shrink-0 rounded-lg border"} ${mode === "list" ? (isDark ? "border-white/10" : "border-black/10") : ""}`}
        style={{ backgroundColor: isDark ? "rgba(255,255,255,0.02)" : "rgba(15,23,42,0.04)" }}
      >
        <MapThumbnail map={map} isDark={isDark} />
        {active && (
          <span className="absolute left-1.5 top-1.5 rounded bg-indigo-500/85 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            Aberto
          </span>
        )}
      </div>

      <div className={`flex min-w-0 flex-1 gap-2 ${mode === "grid" ? "flex-col p-3" : "items-center p-2"}`}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{map.title}</p>
          <p className={`truncate text-[11px] ${mutedClass(isDark)}`}>
            {templateLabel(map.template)} · {map.nodes.length === 1 ? "1 nó" : `${map.nodes.length} nós`}
          </p>
        </div>
        <div className={`flex items-center gap-1.5 ${mode === "grid" ? "mt-auto" : ""}`}>
          <div className={mode === "grid" ? "min-w-0 flex-1" : "w-28 shrink-0"}>{folderSelect}</div>
          {star}
        </div>
      </div>
    </div>
  );
}

export function Library({
  open,
  isDark,
  workspace,
  activeMapId,
  onClose,
  onOpenMap,
  onOpenNode,
  onToggleFavorite,
  onSetFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: LibraryProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>({ kind: "all" });
  const [mode, setMode] = useState<LibraryMode>(readMode);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingFolder, setRenamingFolder] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");

  const folders = workspace.folders ?? [];
  const activeFolder = filter.kind === "folder" ? folders.find((folder) => folder.id === filter.folderId) : undefined;

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setNewFolderOpen(false);
    setRenamingFolder(false);
  }, [open]);

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      /* preferência de tela; sem armazenamento, só não lembra */
    }
  }, [mode]);

  const search = useMemo(() => searchLibrary(workspace, query), [workspace, query]);
  const visibleMaps = useMemo(
    () => sortLibraryMaps(filterLibraryMaps(workspace, filter), "title"),
    [workspace, filter],
  );
  const recents = useMemo(
    () => (query.trim() === "" && filter.kind === "all" && workspace.maps.length > 4 ? recentMaps(workspace, 4) : []),
    [workspace, query, filter],
  );

  // Pasta excluída (por aqui ou em outra sessão) não deixa a tela vazia presa.
  const selectedFolderId = filter.kind === "folder" ? filter.folderId : null;
  useEffect(() => {
    if (!selectedFolderId) return;
    if (!(workspace.folders ?? []).some((folder) => folder.id === selectedFolderId)) setFilter({ kind: "all" });
  }, [selectedFolderId, workspace.folders]);

  const chipClass = (active: boolean) =>
    `rounded-lg border px-2.5 py-1 text-xs transition ${
      active
        ? "border-indigo-400/60 bg-indigo-500/15 text-indigo-300"
        : isDark
          ? "border-white/10 text-slate-300 hover:bg-white/5"
          : "border-black/10 text-slate-600 hover:bg-black/5"
    }`;

  const heading =
    filter.kind === "favorites"
      ? "Favoritos"
      : filter.kind === "unfiled"
        ? "Sem pasta"
        : filter.kind === "folder"
          ? (activeFolder?.name ?? "Pasta")
          : "Todos os mapas";

  const hasQuery = query.trim().length > 0;
  const emptySearch = hasQuery && search.maps.length === 0 && search.nodes.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      isDark={isDark}
      title="Biblioteca"
      description={`${workspace.maps.length} mapas · ${folders.length} pasta${folders.length === 1 ? "" : "s"}`}
      size="4xl"
      headerIcon={<Icon name="grid" size={18} className="mt-0.5 shrink-0 text-indigo-400" />}
      headerExtra={
        <div
          role="group"
          aria-label="Visualização da biblioteca"
          className={`flex items-center overflow-hidden rounded-lg border ${isDark ? "border-white/10" : "border-black/10"}`}
        >
          <button
            type="button"
            onClick={() => setMode("grid")}
            aria-pressed={mode === "grid"}
            aria-label="Ver em grade"
            className={`px-2 py-1.5 transition ${mode === "grid" ? "bg-indigo-500/20 text-indigo-300" : mutedClass(isDark)}`}
          >
            <Icon name="grid" size={14} />
          </button>
          <button
            type="button"
            onClick={() => setMode("list")}
            aria-pressed={mode === "list"}
            aria-label="Ver em lista"
            className={`border-l px-2 py-1.5 transition ${isDark ? "border-white/10" : "border-black/10"} ${mode === "list" ? "bg-indigo-500/20 text-indigo-300" : mutedClass(isDark)}`}
          >
            <Icon name="list" size={14} />
          </button>
        </div>
      }
      bodyClassName="overflow-hidden p-0"
      footer={
        <>
          <span className={`mr-auto text-[11px] ${mutedClass(isDark)}`}>
            Busque por título, nota ou checklist em todos os mapas.
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl border px-4 py-2 text-sm ${buttonClass(isDark)}`}
          >
            Fechar biblioteca
          </button>
        </>
      }
    >
      <div className="flex shrink-0 flex-col gap-3 border-b px-4 py-3 sm:px-5">
        <div className="relative">
          <span
            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            <Icon name="search" size={14} />
          </span>
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar em mapas, notas e checklists…"
            aria-label="Buscar na biblioteca"
            className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm outline-none ${fieldClass(isDark)}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setFilter({ kind: "all" })} className={chipClass(filter.kind === "all")}>
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilter({ kind: "favorites" })}
            className={chipClass(filter.kind === "favorites")}
          >
            Favoritos
          </button>
          <button
            type="button"
            onClick={() => setFilter({ kind: "unfiled" })}
            className={chipClass(filter.kind === "unfiled")}
          >
            Sem pasta
          </button>
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => setFilter({ kind: "folder", folderId: folder.id })}
              className={`${chipClass(filter.kind === "folder" && filter.folderId === folder.id)} max-w-[10rem] truncate`}
            >
              {folder.name}
            </button>
          ))}

          {newFolderOpen ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const id = onCreateFolder(newFolderName);
                if (id) setFilter({ kind: "folder", folderId: id });
                setNewFolderOpen(false);
                setNewFolderName("");
              }}
            >
              <input
                autoFocus
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    setNewFolderOpen(false);
                    setNewFolderName("");
                  }
                }}
                placeholder="Nome da pasta"
                aria-label="Nome da nova pasta"
                className={`w-36 rounded-lg border px-2 py-1 text-xs outline-none ${fieldClass(isDark)}`}
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNewFolderOpen(true);
                setRenamingFolder(false);
              }}
              className={`rounded-lg border border-dashed px-2.5 py-1 text-xs transition ${isDark ? "border-white/20 text-slate-400 hover:text-slate-200" : "border-black/20 text-slate-500 hover:text-slate-700"}`}
            >
              + Nova pasta
            </button>
          )}

          {activeFolder && !renamingFolder && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRenameDraft(activeFolder.name);
                  setRenamingFolder(true);
                }}
                className={`rounded-lg border px-2 py-1 text-[11px] ${buttonClass(isDark)}`}
              >
                Renomear pasta
              </button>
              <button
                type="button"
                onClick={() => onDeleteFolder(activeFolder.id)}
                className="rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] text-rose-400 transition hover:bg-rose-500/10"
              >
                Excluir pasta
              </button>
            </>
          )}
          {activeFolder && renamingFolder && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onRenameFolder(activeFolder.id, renameDraft);
                setRenamingFolder(false);
              }}
            >
              <input
                autoFocus
                value={renameDraft}
                onChange={(event) => setRenameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    setRenamingFolder(false);
                  }
                }}
                aria-label="Novo nome da pasta"
                className={`w-36 rounded-lg border px-2 py-1 text-xs outline-none ${fieldClass(isDark)}`}
              />
            </form>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto custom-scroll px-4 py-4 sm:px-5">
        {hasQuery ? (
          emptySearch ? (
            <p className={`py-10 text-center text-sm ${mutedClass(isDark)}`}>Nada encontrado para “{query.trim()}”.</p>
          ) : (
            <div className="space-y-5">
              {search.maps.length > 0 && (
                <section>
                  <p className={`mb-2 text-[11px] font-semibold uppercase tracking-widest ${mutedClass(isDark)}`}>
                    Mapas
                  </p>
                  <div className="space-y-1">
                    {search.maps.map((map) => (
                      <button
                        key={map.id}
                        type="button"
                        onClick={() => onOpenMap(map.id)}
                        className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${isDark ? "border-white/10 hover:bg-white/5" : "border-black/10 hover:bg-black/5"}`}
                      >
                        <Icon name="map" size={14} className="shrink-0 opacity-50" />
                        <span className="truncate font-medium">{map.title}</span>
                        <span className={`ml-auto shrink-0 text-[11px] ${mutedClass(isDark)}`}>
                          {templateLabel(map.template)} · {map.nodes.length} nós
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {search.nodes.length > 0 && (
                <section>
                  <p className={`mb-2 text-[11px] font-semibold uppercase tracking-widest ${mutedClass(isDark)}`}>
                    Tópicos
                  </p>
                  <div className="space-y-1">
                    {search.nodes.map((hit) => (
                      <button
                        key={`${hit.mapId}-${hit.nodeId}`}
                        type="button"
                        onClick={() => onOpenNode(hit.mapId, hit.nodeId)}
                        className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left transition ${isDark ? "border-white/10 hover:bg-white/5" : "border-black/10 hover:bg-black/5"}`}
                      >
                        <Icon name="search" size={14} className="mt-0.5 shrink-0 opacity-40" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{hit.nodeTitle}</span>
                          <span className={`block truncate text-[11px] ${mutedClass(isDark)}`}>
                            {hit.mapTitle}
                            {hit.snippet ? ` · ${hit.snippet}` : ""}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )
        ) : (
          <>
            {recents.length > 0 && (
              <section className="mb-5">
                <p className={`mb-2 text-[11px] font-semibold uppercase tracking-widest ${mutedClass(isDark)}`}>
                  Recentes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {recents.map((map) => (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => onOpenMap(map.id)}
                      className={`flex max-w-[15rem] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${buttonClass(isDark)}`}
                    >
                      <Icon name="map" size={12} className="shrink-0 opacity-60" />
                      <span className="truncate">{map.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className={`text-[11px] font-semibold uppercase tracking-widest ${mutedClass(isDark)}`}>
                {heading} ({visibleMaps.length})
              </p>
              {filter.kind === "favorites" && visibleMaps.length === 0 && (
                <p className={`text-[11px] ${mutedClass(isDark)}`}>Marque mapas com a estrela para achá-los aqui.</p>
              )}
            </div>

            {visibleMaps.length === 0 ? (
              <p className={`py-10 text-center text-sm ${mutedClass(isDark)}`}>
                {filter.kind === "favorites"
                  ? "Nenhum favorito ainda."
                  : filter.kind === "folder" || filter.kind === "unfiled"
                    ? "Nenhum mapa nesta pasta."
                    : "Nenhum mapa no workspace."}
              </p>
            ) : (
              <div className={mode === "grid" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-1.5"}>
                {visibleMaps.map((map) => (
                  <MapCard
                    key={map.id}
                    map={map}
                    isDark={isDark}
                    active={map.id === activeMapId}
                    folders={folders}
                    mode={mode}
                    onOpen={onOpenMap}
                    onToggleFavorite={onToggleFavorite}
                    onSetFolder={onSetFolder}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
