export type AttachmentTarget =
  { kind: "url"; value: string } | { kind: "path"; value: string } | { kind: "invalid"; reason: string };

const WINDOWS_ABSOLUTE_PATH = /^[a-z]:[\\/]/i;
const WINDOWS_UNC_PATH = /^(?:\\\\|\/\/)/;
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
// Aspas de envolvimento vêm do "Copiar como caminho" do Explorer ("C:\...\a.docx")
// e de colagens de chats/editores. Nenhum caminho válido começa ou termina com elas.
const WRAPPING_QUOTES = new Set(['"', "'", "`", "\u201C", "\u201D", "\u2018", "\u2019"]);
const SCHEMELESS_WEB_ADDRESS =
  /^(?:localhost|(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3}|\[[\da-f:]+\])(?::\d{1,5})?(?:[/?#]|$)/i;
const BLOCKED_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".psm1",
  ".vbs",
  ".vba",
  ".jar",
  ".msi",
  ".scr",
  ".com",
  ".wsf",
  ".hta",
  ".lnk",
  ".url",
  ".reg",
  ".cpl",
  ".pif",
  ".app",
  ".command",
  ".desktop",
  ".scf",
]);

// Extrai a extensão considerando as convenções do Windows: pontos e espaços
// finais são ignorados pelo sistema de arquivos (`evil.exe.` abre `evil.exe`) e
// fluxos alternativos (`evil.exe::$DATA`) também resolvem para o executável.
function extensionOf(value: string): string {
  const withoutQuery = value.split(/[?#]/, 1)[0];
  const fileName = withoutQuery.split(/[\\/]/).pop() ?? "";
  const decoded = (() => {
    try {
      return decodeURIComponent(fileName);
    } catch {
      return fileName;
    }
  })();
  const normalized = decoded
    .split(":")[0]
    .replace(/[. ]+$/, "")
    .toLowerCase();
  return normalized.match(/\.[^.]+$/)?.[0] ?? "";
}

function hasBlockedExtension(value: string): boolean {
  const extension = extensionOf(value);
  return extension !== "" && BLOCKED_EXTENSIONS.has(extension);
}

function hasParentTraversal(path: string): boolean {
  return path.split(/[\\/]+/).some((segment) => segment === "..");
}

/**
 * Normaliza o texto colado pelo usuário sem afrouxar a validação: remove
 * espaços das pontas e aspas de envolvimento (simples, duplas ou tipográficas).
 * `"C:\Users\Ana\a.docx"` vira `C:\Users\Ana\a.docx`; caminhos relativos
 * continuam inválidos.
 */
function splitAttachmentInput(raw: string): { value: string; quoted: boolean } {
  let value = raw.trim();
  let quoted = false;
  for (let pass = 0; pass < 2; pass += 1) {
    if (value.length < 2) break;
    const first = value[0];
    const last = value[value.length - 1];
    if (!WRAPPING_QUOTES.has(first) || !WRAPPING_QUOTES.has(last)) break;
    value = value.slice(1, -1).trim();
    quoted = true;
  }
  return { value, quoted };
}

export function normalizeAttachmentInput(raw: string): string {
  return splitAttachmentInput(raw).value;
}

function shortPreview(value: string): string {
  const flat = value.replace(/\s+/g, " ").trim();
  return flat.length > 80 ? `${flat.slice(0, 77)}...` : flat;
}

// Mensagem acionável: explica o formato esperado sem repetir a validação.
function notAbsoluteReason(value: string): string {
  const completePath = "C:\\Users\\voce\\Documents\\arquivo.docx";
  if (value.startsWith("~") || /^%[^%\\/]+%/.test(value)) {
    return `Atalhos como ~ e %VARIAVEL% não são expandidos. Informe o caminho completo, como ${completePath}.`;
  }
  return `O caminho do arquivo precisa ser absoluto (ex.: ${completePath}). Recebido: ${shortPreview(value)}`;
}

export function normalizeSchemeLessWebAddress(raw: string): string | null {
  const value = normalizeAttachmentInput(raw);
  if (!SCHEMELESS_WEB_ADDRESS.test(value)) return null;
  try {
    const url = new URL(`https://${value}`);
    if (!url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Accepts only web URLs explicitly allowed by the caller or absolute local paths. */
export function validateAttachmentTarget(raw: string, allowWebUrl: boolean): AttachmentTarget {
  // Texto entre aspas vem do "Copiar como caminho" do Explorer: é sempre caminho,
  // nunca endereço web sem esquema ("relatorio.docx" não vira https://relatorio.docx).
  const { value, quoted } = splitAttachmentInput(raw);
  if (!value || value.includes("\0")) return { kind: "invalid", reason: "Caminho vazio ou inválido." };
  if (WINDOWS_UNC_PATH.test(value)) return { kind: "invalid", reason: "Caminhos de rede não são permitidos." };
  const webAddress = /^https?:\/\//i.test(value)
    ? value
    : allowWebUrl && !quoted
      ? normalizeSchemeLessWebAddress(value)
      : null;
  if (/^https?:\/\//i.test(value) && !allowWebUrl) {
    return { kind: "invalid", reason: "URLs só são permitidas em anexos do tipo URL." };
  }
  if (webAddress) {
    try {
      const url = new URL(webAddress);
      if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname || url.username || url.password) {
        return { kind: "invalid", reason: "URL inválida." };
      }
      return { kind: "url", value: url.href };
    } catch {
      return { kind: "invalid", reason: "URL inválida." };
    }
  }

  if (hasBlockedExtension(value))
    return { kind: "invalid", reason: "Abertura de arquivos executáveis ou de atalho não é permitida." };

  if (/^file:/i.test(value)) {
    try {
      if (hasParentTraversal(decodeURIComponent(value.slice(5)))) {
        return { kind: "invalid", reason: "O caminho contém navegação para diretórios superiores." };
      }
      const url = new URL(value);
      if (
        url.protocol !== "file:" ||
        (url.hostname && url.hostname.toLowerCase() !== "localhost") ||
        url.search ||
        url.hash
      ) {
        return { kind: "invalid", reason: "URL de arquivo inválida." };
      }
      let path = decodeURIComponent(url.pathname);
      if (/^\/[a-z]:\//i.test(path)) path = path.slice(1);
      if (!path.startsWith("/") && !WINDOWS_ABSOLUTE_PATH.test(path)) {
        return { kind: "invalid", reason: notAbsoluteReason(path) };
      }
      if (hasParentTraversal(path))
        return { kind: "invalid", reason: "O caminho contém navegação para diretórios superiores." };
      if (WINDOWS_ABSOLUTE_PATH.test(path)) path = path.replace(/\//g, "\\");
      return { kind: "path", value: path };
    } catch {
      return { kind: "invalid", reason: "URL de arquivo inválida." };
    }
  }

  if (SCHEME.test(value) && !WINDOWS_ABSOLUTE_PATH.test(value)) {
    return { kind: "invalid", reason: "Esquema de URL não permitido." };
  }
  if (!WINDOWS_ABSOLUTE_PATH.test(value) && !value.startsWith("/")) {
    return { kind: "invalid", reason: notAbsoluteReason(value) };
  }
  if (hasParentTraversal(value))
    return { kind: "invalid", reason: "O caminho contém navegação para diretórios superiores." };
  return { kind: "path", value };
}
