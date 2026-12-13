import { useState } from "react";
import type { ReactNode } from "react";
import { ATTACH_TYPES, type AttachType, type Attachment, type MNode } from "../core/model";
import { HEX_COLOR, SHAPES, TONE_HEX } from "../ui/theme";
import { buttonClass, fieldClass, panelClass } from "../ui/tokens";
import { EmojiPicker } from "./AppControls";

// Inspetor do nó selecionado.
//
// Extraído do `App.tsx` na 0.9.3 (pacote D1). É apresentação pura: o estado
// continua no `App`, que passa o nó e as ações. Cada mudança avisa antes
// (`onUndo`) para o histórico registrar o estado anterior — o mesmo contrato
// que existia quando este bloco vivia dentro do `App`.
//
// `notePreview` já vem renderizado (o markdown é sanitizado no `App`, que é quem
// conhece o conversor de links).

// Uma paleta, três destinos. Antes havia uma paleta só para o ícone e outra só
// para a borda; a cor do ícone também pintava as conexões, o que confundia em
// nós sem ícone (mudava "a cor do ícone" e só a linha mudava). Agora o destino
// escolhe o que a paleta edita, e a linha ganhou cor própria opcional.
const COLOR_TARGETS = [
  { id: "icon", label: "Ícone" },
  { id: "line", label: "Linha" },
  { id: "border", label: "Borda" },
] as const;

type ColorTarget = (typeof COLOR_TARGETS)[number]["id"];

export interface InspectorProps {
  node: MNode;
  isDark: boolean;
  /** Markdown da nota já convertido em ReactNode. */
  notePreview?: ReactNode;
  onUndo: () => void;
  onPatch: (patch: Partial<MNode>) => void;
  onOpenNotes: () => void;
  onAddAttachment: (type: AttachType) => void;
  onOpenAttachment: (attachment: Attachment) => void;
  onRemoveAttachment: (attachmentId: string) => void;
  onAddChild: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function Inspector({
  node,
  isDark,
  notePreview,
  onUndo,
  onPatch,
  onOpenNotes,
  onAddAttachment,
  onOpenAttachment,
  onRemoveAttachment,
  onAddChild,
  onDuplicate,
  onDelete,
}: InspectorProps) {
  const field = fieldClass(isDark);
  const card = buttonClass(isDark);
  const attachments = node.attachments ?? [];
  const checklist = node.checklist ?? [];
  const scale = node.scale ?? 1;
  const [colorTarget, setColorTarget] = useState<ColorTarget>("icon");
  const lineColor = typeof node.lineColor === "string" && HEX_COLOR.test(node.lineColor) ? node.lineColor : undefined;
  const toneHex = TONE_HEX[node.tone] ?? "";
  const lineHex = lineColor ?? (HEX_COLOR.test(toneHex) ? toneHex : "");

  const change = (patch: Partial<MNode>) => {
    onUndo();
    onPatch(patch);
  };

  return (
    <aside
      className={`hidden xl:flex w-80 shrink-0 flex-col border-l p-5 gap-4 overflow-y-auto custom-scroll ${panelClass(isDark)}`}
    >
      <p className="text-xs uppercase tracking-[.2em] text-slate-500">Inspetor</p>

      <div>
        <label className="text-xs text-slate-500 block mb-1">Título</label>
        <input
          value={node.title ?? ""}
          onFocus={onUndo}
          onChange={(event) => onPatch({ title: event.target.value })}
          className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${field}`}
        />
      </div>
      <div>
        <label className="text-xs text-slate-500 block mb-1">Nota curta</label>
        <input
          value={node.note ?? ""}
          onFocus={onUndo}
          onChange={(event) => onPatch({ note: event.target.value })}
          className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${field}`}
        />
      </div>
      <div>
        <label className="text-xs text-slate-500 block mb-1">Ícone (emoji)</label>
        <input
          value={node.icon || ""}
          onFocus={onUndo}
          onChange={(event) => onPatch({ icon: event.target.value.slice(0, 2) })}
          placeholder="💡"
          className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${field}`}
        />
        <EmojiPicker value={node.icon || ""} onPick={(icon) => onPatch({ icon })} isDark={isDark} />
      </div>

      <div>
        <button
          type="button"
          onClick={onOpenNotes}
          className={`w-full rounded-xl border px-3 py-2.5 text-sm font-medium transition flex items-center justify-center gap-2 ${card}`}
        >
          <span>📝</span> {node.markdown ? "Ver Notas" : "Adicionar Nota"}
        </button>
        {node.markdown && (
          <div
            className={`mt-2 p-2 rounded-lg border max-h-24 overflow-y-auto custom-scroll ${isDark ? "border-white/5 bg-white/[.03]" : "border-black/5 bg-slate-50"}`}
          >
            {notePreview}
          </div>
        )}
      </div>

      <div>
        <label className="text-xs text-slate-500 block mb-1">Checklist</label>
        <div className="space-y-1">
          {checklist.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = [...checklist];
                  next[index] = { ...next[index], done: !next[index].done };
                  change({ checklist: next });
                }}
                className="text-sm"
                aria-label={item.done ? "Desmarcar item" : "Marcar item"}
              >
                {item.done ? "☑" : "☐"}
              </button>
              <input
                value={item.text}
                onChange={(event) => {
                  const next = [...checklist];
                  next[index] = { ...next[index], text: event.target.value };
                  change({ checklist: next });
                }}
                className={`flex-1 rounded-lg border px-2 py-1 text-xs outline-none ${field}`}
              />
              <button
                type="button"
                onClick={() => change({ checklist: checklist.filter((_, position) => position !== index) })}
                className="text-xs text-rose-400"
                aria-label="Remover item"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => change({ checklist: [...checklist, { text: "Novo item", done: false }] })}
            className={`text-xs w-full rounded-lg border px-2 py-1 ${card}`}
          >
            + Adicionar item
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs text-slate-500">📎 Links e Anexos</label>
          <button
            type="button"
            onClick={() => onAddAttachment("url")}
            className={`rounded-lg border px-2 py-1 text-[10px] ${card}`}
          >
            + Inserir
          </button>
        </div>
        <div className="space-y-1.5">
          {ATTACH_TYPES.map((category) => {
            const items = attachments.filter((item) => item.type === category.type);
            if (items.length === 0) return null;
            return (
              <div key={category.type}>
                <p className="text-[10px] uppercase tracking-[.15em] text-slate-500 mb-1">
                  {category.icon} {category.label} ({items.length})
                </p>
                <div className="space-y-1">
                  {items.map((attachment) => (
                    <div
                      key={attachment.id}
                      className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs ${isDark ? "border-white/8 bg-white/[.03]" : "border-black/5 bg-slate-50"}`}
                    >
                      <span className="truncate flex-1 font-mono" title={attachment.path}>
                        {attachment.name}
                      </span>
                      <div className="flex gap-1 ml-2">
                        <button
                          type="button"
                          onClick={() => onOpenAttachment(attachment)}
                          className="text-indigo-400 hover:text-indigo-300"
                          title="Abrir"
                        >
                          ▶
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveAttachment(attachment.id)}
                          className="text-rose-400 hover:text-rose-300"
                          title="Remover"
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
          {attachments.length === 0 && (
            <p className="text-xs text-slate-500 italic">Sem anexos. Use Ctrl+L ou botão direito no nó.</p>
          )}
        </div>
      </div>

      <div>
        <label className="text-xs text-slate-500 block mb-2">Cor do nó</label>
        <div className="grid grid-cols-3 gap-1.5 mb-2" role="group" aria-label="Onde aplicar a cor">
          {COLOR_TARGETS.map((target) => (
            <button
              key={target.id}
              type="button"
              onClick={() => setColorTarget(target.id)}
              aria-pressed={colorTarget === target.id}
              className={`rounded-lg border px-2 py-1.5 text-xs transition ${colorTarget === target.id ? "border-indigo-400 bg-indigo-500/15 text-indigo-200" : card}`}
            >
              {target.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-6 gap-1">
          {(colorTarget === "icon" ? TONE_HEX : TONE_HEX.slice(0, -1)).map((hex, index) => {
            const isTransparent = hex === "transparent";
            const isSelected =
              colorTarget === "icon"
                ? node.tone === index
                : colorTarget === "line"
                  ? lineHex === hex
                  : node.borderColor === hex;
            return (
              <button
                key={hex || index}
                type="button"
                title={isTransparent ? "Transparente" : hex}
                onClick={() => {
                  if (colorTarget === "icon") change({ tone: index });
                  else if (colorTarget === "line") change({ lineColor: hex });
                  else change({ borderColor: hex });
                }}
                className={`relative w-full aspect-square rounded-xl transition-transform ${isSelected ? "ring-2 ring-indigo-400 ring-offset-2 scale-105" : "hover:scale-105"} ${isDark ? "ring-offset-slate-900" : "ring-offset-white"}`}
                style={isTransparent ? {} : { backgroundColor: hex }}
                aria-label={isTransparent ? "Tom transparente" : `Tom ${hex}`}
              >
                {isTransparent && (
                  <span
                    className={`absolute inset-0 rounded-xl overflow-hidden flex items-center justify-center border-2 ${isDark ? "border-white/20 bg-white/5" : "border-black/15 bg-black/4"}`}
                  >
                    <svg width="100%" height="100%" className="absolute inset-0 opacity-30">
                      <line x1="0" y1="100%" x2="100%" y2="0" stroke={isDark ? "#fff" : "#000"} strokeWidth="1.5" />
                    </svg>
                    <span className="text-base relative z-10">🚫</span>
                  </span>
                )}
                {isSelected && !isTransparent && (
                  <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-bold drop-shadow">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {colorTarget === "icon" ? (
          <p className={`text-[11px] mt-1.5 ${isDark ? "text-slate-600" : "text-slate-400"}`}>
            {node.icon
              ? "Fundo do ícone. A linha acompanha, salvo cor de linha própria."
              : "Sem ícone, esta cor aparece nas conexões."}{" "}
            Transparente destaca o emoji sem fundo.
          </p>
        ) : (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              value={colorTarget === "line" ? lineHex || "#6366f1" : node.borderColor || "#6366f1"}
              onFocus={onUndo}
              onChange={(event) =>
                onPatch(
                  colorTarget === "line" ? { lineColor: event.target.value } : { borderColor: event.target.value },
                )
              }
              aria-label={colorTarget === "line" ? "Cor personalizada da linha" : "Cor personalizada da borda"}
              className="h-7 w-9 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            />
            <p className={`text-[11px] flex-1 ${isDark ? "text-slate-600" : "text-slate-400"}`}>
              {colorTarget === "line"
                ? lineColor
                  ? "Cor própria das conexões que saem deste nó."
                  : "As conexões seguem o ícone até você escolher uma cor própria."
                : "Só a borda do cartão."}
            </p>
            <button
              type="button"
              onClick={() => change(colorTarget === "line" ? { lineColor: undefined } : { borderColor: undefined })}
              disabled={colorTarget === "line" ? !lineColor : !node.borderColor}
              aria-label="Voltar ao padrão"
              title="Voltar ao padrão"
              className={`rounded-lg border w-6 h-6 text-[10px] flex items-center justify-center disabled:opacity-30 ${card}`}
            >
              ↺
            </button>
          </div>
        )}
      </div>

      <div>
        <div className="grid grid-cols-3 gap-1.5">
          {SHAPES.map((shape) => (
            <button
              key={shape.id}
              type="button"
              onClick={() => change({ shape: shape.id })}
              className={`rounded-lg border px-2 py-1.5 text-xs transition ${node.shape === shape.id ? "border-indigo-400 bg-indigo-500/15 text-indigo-200" : card}`}
            >
              {shape.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs text-slate-500">Tamanho do nó</label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => change({ scale: Math.max(0.4, +(scale - 0.1).toFixed(1)) })}
              className={`rounded-lg border w-6 h-6 text-xs flex items-center justify-center ${card}`}
              aria-label="Diminuir nó"
            >
              −
            </button>
            <span className="text-xs w-9 text-center tabular-nums">{Math.round(scale * 100)}%</span>
            <button
              type="button"
              onClick={() => change({ scale: Math.min(2.5, +(scale + 0.1).toFixed(1)) })}
              className={`rounded-lg border w-6 h-6 text-xs flex items-center justify-center ${card}`}
              aria-label="Aumentar nó"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => change({ scale: 1 })}
              title="Resetar tamanho"
              className={`rounded-lg border px-1.5 h-6 text-[10px] ${card}`}
            >
              ↺
            </button>
          </div>
        </div>
      </div>

      <div className="mt-auto space-y-2 pt-4">
        <button
          type="button"
          onClick={onAddChild}
          className="w-full rounded-xl bg-indigo-500 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-600 transition"
        >
          + Adicionar nó filho
        </button>
        <button type="button" onClick={onDuplicate} className={`w-full rounded-xl border px-3 py-2 text-sm ${card}`}>
          Duplicar nó
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="w-full rounded-xl border border-rose-500/30 px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 transition"
        >
          Excluir nó
        </button>
      </div>
    </aside>
  );
}
