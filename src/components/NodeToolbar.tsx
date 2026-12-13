import { Icon, type IconName } from "./Icon";

// Barra flutuante do nó selecionado.
//
// Antes as ações do nó só existiam no botão direito (ou no inspetor, escondido em
// telas menores). A barra deixa as seis ações mais usadas a um clique e some
// quando não há seleção, sem ocupar espaço fixo na tela.

export interface NodeToolbarProps {
  /** Posição em coordenadas de tela (o App já aplica o zoom). */
  x: number;
  y: number;
  isDark: boolean;
  onAddChild: () => void;
  onAddSibling: () => void;
  onNotes: () => void;
  onStyle: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

interface ToolbarAction {
  key: string;
  icon: IconName;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

export function NodeToolbar({
  x,
  y,
  isDark,
  onAddChild,
  onAddSibling,
  onNotes,
  onStyle,
  onDuplicate,
  onDelete,
}: NodeToolbarProps) {
  const actions: ToolbarAction[] = [
    { key: "child", icon: "child", label: "Adicionar nó filho (Tab)", onClick: onAddChild },
    { key: "sibling", icon: "plus", label: "Adicionar nó irmão (Enter)", onClick: onAddSibling },
    { key: "notes", icon: "note", label: "Notas (Ctrl+N)", onClick: onNotes },
    { key: "style", icon: "sliders", label: "Estilo no inspetor (Ctrl+I)", onClick: onStyle },
    { key: "duplicate", icon: "copy", label: "Duplicar (Ctrl+D)", onClick: onDuplicate },
    { key: "delete", icon: "trash", label: "Excluir nó", onClick: onDelete, danger: true },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Ações do nó selecionado"
      className={`absolute z-40 flex items-center gap-0.5 rounded-xl border p-1 shadow-2xl ${
        isDark ? "border-white/12 bg-slate-900/95 backdrop-blur-xl" : "border-black/10 bg-white/95 backdrop-blur-xl"
      }`}
      style={{ left: x, top: y, transform: "translate(-50%, -100%)" }}
      onMouseDown={(ev) => {
        // Não deixa o clique no fundo do canvas limpar a seleção.
        ev.preventDefault();
        ev.stopPropagation();
      }}
    >
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          title={action.label}
          aria-label={action.label}
          onClick={action.onClick}
          className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
            action.danger
              ? "text-rose-400 hover:bg-rose-500/15"
              : isDark
                ? "text-slate-300 hover:bg-white/10 hover:text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Icon name={action.icon} size={15} />
        </button>
      ))}
    </div>
  );
}
