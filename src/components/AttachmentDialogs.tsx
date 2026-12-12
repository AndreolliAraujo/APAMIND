import { useState, type DragEvent } from "react";
import { ATTACH_TYPES, type AttachType, type Attachment, type MMap, type MNode } from "../core/model";
import { baseName } from "../attachmentPaths";
import { AttachmentPreview } from "./AttachmentPreview";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import { buttonClass, fieldClass, mutedClass } from "../ui/tokens";

// Diálogos de anexo.
//
// `AttachmentInsertDialog` é o "Inserir anexo": arrastar um arquivo, escolher no
// sistema (desktop) ou colar o caminho. O estado (tipo, caminho, nome) continua
// no `App`; aqui só se desenha e se devolve a escolha.
// `NodeAttachmentsDialog` lista os anexos de um nó com miniatura.

function acceptsFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

const CHIP_ACTIVE = "border-indigo-400 bg-indigo-500/15 text-indigo-200";
const CHIP_IDLE_DARK = "border-white/10 bg-white/5 hover:bg-white/10";
const CHIP_IDLE_LIGHT = "border-black/10 bg-white hover:bg-slate-50";

export interface AttachmentInsertDialogProps {
  isDark: boolean;
  type: AttachType;
  maps: MMap[];
  activeMapId: string;
  path: string;
  name: string;
  /** Seletor do sistema disponível (app desktop). */
  canPickFile: boolean;
  /** Arquivo fora das pastas que o app consegue abrir. */
  outsideScope: boolean;
  onTypeChange: (type: AttachType) => void;
  onPathChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onPickFile: () => void;
  onDropFiles: (files: FileList) => void;
  onConfirm: (path: string, name: string) => void;
  onCancel: () => void;
}

export function AttachmentInsertDialog({
  isDark,
  type,
  maps,
  activeMapId,
  path,
  name,
  canPickFile,
  outsideScope,
  onTypeChange,
  onPathChange,
  onNameChange,
  onPickFile,
  onDropFiles,
  onConfirm,
  onCancel,
}: AttachmentInsertDialogProps) {
  const [hovering, setHovering] = useState(false);
  const category = ATTACH_TYPES.find((item) => item.type === type)!;
  const isMapType = type === "map";
  const otherMaps = maps.filter((map) => map.id !== activeMapId);
  const trimmed = path.trim();
  const preview: Attachment = {
    id: "preview",
    type,
    name: name || baseName(trimmed) || category.label,
    path: trimmed,
  };

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    if (!acceptsFiles(event)) return;
    event.preventDefault();
    setHovering(false);
    if (event.dataTransfer?.files?.length) onDropFiles(event.dataTransfer.files);
  }

  return (
    <Modal
      open
      onClose={onCancel}
      title={`Inserir ${category.label}`}
      description={
        isMapType
          ? "Selecione um mapa do workspace para vincular"
          : type === "url"
            ? "Escolha o arquivo no computador, arraste para cá ou cole o endereço"
            : "Escolha o arquivo no computador, arraste para cá ou cole o caminho"
      }
      isDark={isDark}
      size="lg"
      headerIcon={<span className="emoji text-lg">{category.icon}</span>}
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className={`rounded-xl border px-4 py-2 text-sm ${buttonClass(isDark)}`}
          >
            Cancelar
          </button>
          {!isMapType && (
            <button
              type="button"
              onClick={() => onConfirm(trimmed, name)}
              disabled={!trimmed}
              className="rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white shadow disabled:opacity-40"
            >
              Inserir
            </button>
          )}
        </>
      }
    >
      {isMapType ? (
        <div className="mt-5 space-y-1.5 max-h-52 overflow-y-auto custom-scroll">
          {otherMaps.length === 0 ? (
            <p className={`text-sm italic ${mutedClass(isDark)}`}>Nenhum outro mapa disponível.</p>
          ) : (
            otherMaps.map((map) => (
              <button
                key={map.id}
                type="button"
                onClick={() => onConfirm(`map://${map.id}`, map.title)}
                className={`w-full text-left rounded-xl border px-4 py-2.5 text-sm transition ${
                  isDark
                    ? "border-white/10 bg-white/5 hover:bg-indigo-500/15 hover:border-indigo-400/50"
                    : "border-black/10 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300"
                }`}
              >
                <span className="font-medium">{map.title}</span>
                <span className={`block text-xs mt-0.5 ${mutedClass(isDark)}`}>
                  {map.template} · {map.nodes.length} nós
                </span>
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          <div
            onDragOver={(event) => {
              if (!acceptsFiles(event)) return;
              event.preventDefault();
              setHovering(true);
            }}
            onDragLeave={() => setHovering(false)}
            onDrop={handleDrop}
            className={`mt-4 flex items-center gap-3 rounded-2xl border-2 border-dashed p-3 transition ${
              hovering
                ? "border-indigo-400 bg-indigo-500/10"
                : isDark
                  ? "border-white/12 bg-white/[.03]"
                  : "border-black/10 bg-slate-50"
            }`}
          >
            <AttachmentPreview attachment={preview} isDark={isDark} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{trimmed ? preview.name : "Nenhum arquivo escolhido"}</p>
              <p className={`truncate text-[11px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                {trimmed || "Arraste um arquivo para a janela"}
              </p>
            </div>
            {canPickFile ? (
              <button
                type="button"
                onClick={onPickFile}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${buttonClass(isDark)}`}
              >
                <Icon name="upload" size={14} />
                Escolher…
              </button>
            ) : (
              <span className={`shrink-0 text-[11px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                Use o app desktop
                <br />
                para escolher
              </span>
            )}
          </div>

          <label className="mt-4 block text-xs text-slate-500">Caminho / URL</label>
          <input
            autoFocus
            value={path}
            onChange={(event) => onPathChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && trimmed) onConfirm(trimmed, name);
              if (event.key === "Escape") onCancel();
            }}
            placeholder={type === "url" ? "https://exemplo.com ou C:\\arquivo.txt" : "C:\\arquivos\\foto.png"}
            className={`mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${fieldClass(isDark)}`}
          />
          {outsideScope && (
            <p className="mt-1.5 text-[11px] text-amber-400">
              Este arquivo está fora de Documentos, Downloads, Área de Trabalho, Imagens, Vídeos e Músicas — o APAMIND
              pode não conseguir abri-lo depois. Mover o arquivo para uma dessas pastas resolve.
            </p>
          )}
          <label className="mt-3 block text-xs text-slate-500">Nome (opcional)</label>
          <input
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Meu arquivo"
            className={`mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${fieldClass(isDark)}`}
          />
        </>
      )}

      <div className="mt-5">
        <label className="text-xs text-slate-500 block mb-2">Tipo</label>
        <div className="flex gap-2 flex-wrap">
          {ATTACH_TYPES.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => onTypeChange(item.type)}
              className={`flex flex-col items-center rounded-xl border p-3 w-16 transition ${
                type === item.type ? CHIP_ACTIVE : isDark ? CHIP_IDLE_DARK : CHIP_IDLE_LIGHT
              }`}
            >
              <span className="emoji text-2xl">{item.icon}</span>
              <span className="text-[10px] mt-1">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export interface NodeAttachmentsDialogProps {
  isDark: boolean;
  node: MNode;
  onClose: () => void;
  onOpen: (attachment: Attachment) => void;
  onRemove: (attachmentId: string) => void;
}

export function NodeAttachmentsDialog({ isDark, node, onClose, onOpen, onRemove }: NodeAttachmentsDialogProps) {
  const items = node.attachments ?? [];
  const rowFrame = isDark ? "border-white/8 bg-white/[.03]" : "border-black/5 bg-slate-50";

  return (
    <Modal
      open
      onClose={onClose}
      title={`Anexos de "${node.title}"`}
      isDark={isDark}
      size="md"
      headerIcon={<span className="emoji text-lg">📎</span>}
      footer={
        <button
          type="button"
          onClick={onClose}
          className={`rounded-xl border px-4 py-2 text-sm ${buttonClass(isDark)}`}
        >
          Fechar
        </button>
      }
    >
      <div className="space-y-3">
        {items.length === 0 && <p className={`text-sm italic ${mutedClass(isDark)}`}>Este nó não tem anexos.</p>}
        {ATTACH_TYPES.map((category) => {
          const group = items.filter((item) => item.type === category.type);
          if (group.length === 0) return null;
          return (
            <div key={category.type}>
              <p className="text-[10px] uppercase tracking-[.15em] text-slate-500 mb-1">
                {category.icon} {category.label}
              </p>
              <div className="space-y-1">
                {group.map((attachment) => (
                  <div
                    key={attachment.id}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-2 text-sm ${rowFrame}`}
                  >
                    <AttachmentPreview attachment={attachment} isDark={isDark} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{attachment.name}</p>
                      <p className={`text-[10px] truncate font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        {attachment.path}
                      </p>
                    </div>
                    <div className="flex gap-1 ml-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpen(attachment)}
                        className="rounded-lg px-2 py-1 text-xs bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30"
                      >
                        ▶ Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(attachment.id)}
                        aria-label={`Remover ${attachment.name}`}
                        className="rounded-lg px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
