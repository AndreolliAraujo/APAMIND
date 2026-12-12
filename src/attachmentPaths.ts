// Caminhos de arquivo: nome visível, extensão e tipo do anexo.
//
// Fica fora de `core/` porque é uma convenção do sistema de arquivos (barras,
// extensões), não uma regra do modelo. `attachmentSecurity` continua sendo o
// lugar da validação; aqui só se descobre "o que é" o caminho.

import type { AttachType } from "./core/model";

/** Extensões reconhecidas por tipo. A ordem define o desempate da inferência. */
const EXTENSIONS: { type: AttachType; extensions: string[] }[] = [
  { type: "image", extensions: ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif", "ico"] },
  { type: "pdf", extensions: ["pdf"] },
  { type: "video", extensions: ["mp4", "webm", "mov", "mkv", "avi", "ogv"] },
  { type: "audio", extensions: ["mp3", "wav", "ogg", "flac", "aac", "m4a", "opus"] },
  { type: "xls", extensions: ["xls", "xlsx", "csv", "ods", "tsv"] },
  { type: "doc", extensions: ["doc", "docx", "txt", "odt", "rtf", "md"] },
];

/** Extensão em minúsculas, sem o ponto (`""` quando não existe). */
export function extensionOf(path: string): string {
  const clean = path.trim().split(/[?#]/)[0];
  const name = clean.split(/[/\\]/).pop() ?? "";
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

/** Último segmento do caminho (ou da URL), para usar como nome do anexo. */
export function baseName(path: string): string {
  const clean = path.trim().split(/[?#]/)[0];
  const name = clean.split(/[/\\]/).pop() ?? "";
  try {
    return decodeURIComponent(name) || path.trim();
  } catch {
    return name || path.trim();
  }
}

/**
 * Tipo do anexo deduzido da extensão. `null` quando é endereço web sem extensão
 * conhecida — nesse caso o tipo escolhido pelo usuário é preservado.
 */
export function inferAttachType(path: string): AttachType | null {
  const target = path.trim();
  if (/^https?:\/\//i.test(target) && !extensionOf(target)) return null;
  const ext = extensionOf(target);
  if (!ext) return null;
  for (const group of EXTENSIONS) {
    if (group.extensions.includes(ext)) return group.type;
  }
  return null;
}

/** Caminho absoluto vindo de um `File` solto na janela (desktop). */
export function droppedFilePath(file: File): string | null {
  const candidate = (file as File & { path?: unknown }).path;
  return typeof candidate === "string" && candidate.trim() ? candidate : null;
}
