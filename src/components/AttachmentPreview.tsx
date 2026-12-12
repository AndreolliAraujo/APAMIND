import { useState } from "react";
import { ATTACH_TYPES, type Attachment } from "../core/model";
import { assetUrlFor } from "../nativeFiles";

// Miniatura de um anexo.
//
// Só imagem tem prévia de verdade: no desktop o arquivo local é servido pelo
// protocolo de asset (escopo das pastas do usuário) e endereços http(s) vão
// direto para o `<img>`. Se a imagem não carregar — pasta fora do escopo, arquivo
// movido, CSP — cai no ícone do tipo. PDF e demais formatos mostram o ícone,
// porque renderizar PDF exigiria um motor de renderização ou afrouxar a CSP;
// o botão "Abrir" entrega o arquivo ao visualizador do sistema.

const SIZES = {
  sm: "h-10 w-14",
  md: "h-16 w-24",
  lg: "h-28 w-full",
} as const;

export type PreviewSize = keyof typeof SIZES;

function previewSource(att: Attachment): string | null {
  if (att.type !== "image" || !att.path) return null;
  if (/^(https?:|data:|blob:)/i.test(att.path)) return att.path;
  return assetUrlFor(att.path);
}

export function AttachmentPreview({
  attachment,
  isDark,
  size = "sm",
  className = "",
}: {
  attachment: Attachment;
  isDark: boolean;
  size?: PreviewSize;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const source = broken ? null : previewSource(attachment);
  const category = ATTACH_TYPES.find((item) => item.type === attachment.type);
  const frame = isDark ? "border-white/10 bg-white/5" : "border-black/10 bg-slate-100";

  if (source) {
    return (
      <div className={`${SIZES[size]} shrink-0 overflow-hidden rounded-lg border ${frame} ${className}`}>
        <img
          src={source}
          alt={attachment.name}
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZES[size]} shrink-0 flex items-center justify-center rounded-lg border ${frame} ${className}`}
      aria-hidden="true"
      title={attachment.name}
    >
      <span className="emoji text-lg">{category?.icon ?? "📎"}</span>
    </div>
  );
}
