// Ponte com o sistema operacional no app desktop (Tauri).
//
// Tudo aqui é opcional por construção: cada função devolve `null` (ou um resultado
// neutro) quando o recurso não existe, está sem permissão ou falhou. A versão web
// continua funcionando exatamente como antes, e nenhuma chamada pode derrubar a
// interface — o erro vira um caminho alternativo.
//
// Decisão: não importamos `@tauri-apps/api`; usamos o global `__TAURI__`
// (`withGlobalTauri`) e chamamos os comandos do plugin `dialog` pelo `invoke`,
// que é o mesmo caminho usado pela API oficial. Assim não entra dependência nova
// no bundle e o `fs` (já dependência) segue sendo o único acesso a arquivos.

export type SaveOutcome =
  { kind: "path"; path: string } | { kind: "browser" } | { kind: "cancelled" } | { kind: "failed"; error: string };

export interface FileFilter {
  name: string;
  extensions: string[];
}

export interface DropEvent {
  type: "enter" | "over" | "drop" | "leave";
  paths: string[];
  /** Posição em pixels CSS, relativa à janela. */
  point: { x: number; y: number } | null;
}

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

interface TauriGlobal {
  core?: { invoke?: Invoke; convertFileSrc?: (path: string) => string };
  invoke?: Invoke;
  path?: Record<string, () => Promise<string>>;
  webview?: {
    getCurrentWebview?: () => { onDragDropEvent?: (handler: (event: unknown) => void) => Promise<() => void> };
  };
  event?: {
    listen?: (name: string, handler: (event: { payload: unknown }) => void) => Promise<() => void>;
  };
}

function tauri(): TauriGlobal | null {
  if (typeof window === "undefined") return null;
  const bridge = (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;
  return bridge ?? null;
}

function invoker(): Invoke | null {
  const bridge = tauri();
  const fn = bridge?.core?.invoke ?? bridge?.invoke;
  return typeof fn === "function" ? fn : null;
}

/** `true` quando o app está rodando dentro do Tauri (desktop). */
export function isDesktopApp(): boolean {
  return invoker() !== null;
}

function normalizePathResponse(response: unknown): string | null {
  if (typeof response === "string") return response.trim() || null;
  if (Array.isArray(response)) {
    const first = response.find((item) => typeof item === "string" && item.trim());
    return typeof first === "string" ? first : null;
  }
  if (response && typeof response === "object") {
    const path = (response as { path?: unknown }).path;
    if (typeof path === "string" && path.trim()) return path;
  }
  return null;
}

const DIALOG_TIMEOUT_MS = 10 * 60 * 1000;

function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(fallback);
    }, DIALOG_TIMEOUT_MS);
    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

/**
 * Abre o seletor de arquivos do sistema e devolve o caminho absoluto.
 * `null` = cancelado, indisponível (web) ou sem permissão.
 */
export async function pickFilePath(filters: FileFilter[], defaultPath?: string): Promise<string | null> {
  const invoke = invoker();
  if (!invoke) return null;
  const options: Record<string, unknown> = { multiple: false, directory: false, title: "Escolher arquivo" };
  if (filters.length) options.filters = filters;
  if (defaultPath) options.defaultPath = defaultPath;
  const response = await withTimeout(
    invoke("plugin:dialog|open", { options }).catch(() => null),
    null,
  );
  return normalizePathResponse(response);
}

/** Pasta inicial sugerida no seletor (a mesma área em que o app abre arquivos). */
export async function defaultPickFolder(): Promise<string | undefined> {
  const bridge = tauri();
  const dir = bridge?.path?.documentDir ?? bridge?.path?.downloadDir;
  if (!dir) return undefined;
  try {
    return await dir();
  } catch {
    return undefined;
  }
}

async function pickSavePath(suggestedName: string, filters: FileFilter[]): Promise<string | null> {
  const invoke = invoker();
  if (!invoke) return null;
  const options: Record<string, unknown> = {
    title: "Salvar como",
    defaultPath: suggestedName,
  };
  if (filters.length) options.filters = filters;
  const response = await withTimeout(
    invoke("plugin:dialog|save", { options }).catch(() => null),
    null,
  );
  return normalizePathResponse(response);
}

/**
 * "Salvar como" nativo. Escreve o arquivo no caminho escolhido.
 *
 * - `path`: gravou no destino escolhido;
 * - `cancelled`: o usuário fechou o diálogo (nada foi gravado);
 * - `browser`: não é desktop ou o diálogo não respondeu — quem chamou deve usar
 *   o download do navegador;
 * - `failed`: o destino não pôde ser gravado (fora das pastas permitidas, disco
 *   cheio, permissão negada).
 */
export async function saveBlobAs(blob: Blob, suggestedName: string, filters: FileFilter[] = []): Promise<SaveOutcome> {
  if (!isDesktopApp()) return { kind: "browser" };
  let path: string | null;
  try {
    path = await pickSavePath(suggestedName, filters);
  } catch {
    return { kind: "browser" };
  }
  if (!path) {
    // Sem resposta pode ser cancelamento ou falta do plugin: cancelar é o caso
    // comum e não deve disparar um download surpresa.
    return { kind: "cancelled" };
  }
  try {
    const fs = await import("@tauri-apps/plugin-fs");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await fs.writeFile(path, bytes);
    return { kind: "path", path };
  } catch (error) {
    return { kind: "failed", error: String((error as { message?: unknown })?.message ?? error).slice(0, 200) };
  }
}

/** URL servível no webview para um arquivo local (só imagens/mídia dentro do escopo). */
export function assetUrlFor(path: string): string | null {
  const convert = tauri()?.core?.convertFileSrc;
  if (typeof convert !== "function") return null;
  if (!path) return null;
  try {
    return convert(path);
  } catch {
    return null;
  }
}

/**
 * Escuta o arrastar-e-soltar nativo da janela (o webview do Tauri entrega os
 * caminhos reais; o evento HTML5 equivalente não traz caminho nenhum).
 *
 * Contrato da API (`@tauri-apps/api/webview`, `onDragDropEvent`): o callback
 * recebe o **Evento** (`{ event, id, payload }`) e os dados do arrasto ficam em
 * `event.payload` (`{ type, paths, position }`). Ler `type`/`paths` na raiz do
 * callback — como era na 0.9.3 — devolvia sempre `undefined` e o soltar não fazia
 * nada. O `position` chega como `PhysicalPosition`, em pixels físicos.
 */
export async function listenFileDrop(handler: (event: DropEvent) => void): Promise<(() => void) | null> {
  const bridge = tauri();
  if (!bridge) return null;

  const toPoint = (position: unknown) => {
    if (!position || typeof position !== "object") return null;
    const { x, y } = position as { x?: unknown; y?: unknown };
    if (typeof x !== "number" || typeof y !== "number") return null;
    const ratio = typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : 1;
    return { x: x / ratio, y: y / ratio };
  };

  const normalize = (raw: unknown): DropEvent | null => {
    if (!raw || typeof raw !== "object") return null;
    const event = raw as { type?: unknown; paths?: unknown; position?: unknown };
    const type = event.type;
    if (type !== "enter" && type !== "over" && type !== "drop" && type !== "leave") return null;
    const paths = Array.isArray(event.paths) ? event.paths.filter((p): p is string => typeof p === "string") : [];
    return { type, paths, point: toPoint(event.position) };
  };

  try {
    const webview = bridge.webview?.getCurrentWebview?.();
    if (webview?.onDragDropEvent) {
      return await webview.onDragDropEvent((raw) => {
        // `payload` é o que interessa; a raiz (e o caso de um callback sem
        // envelope) ficam como reserva para versões que mudem o formato.
        const envelope = raw as { payload?: unknown };
        const normalized = normalize(envelope?.payload) ?? normalize(raw);
        if (normalized) handler(normalized);
      });
    }
    // Sem a API de webview (versões antigas): os mesmos eventos crus da janela.
    const listen = bridge.event?.listen;
    if (!listen) return null;
    return await listen("tauri://drag-drop", (event) => {
      const payload = (event.payload ?? {}) as { paths?: unknown; position?: unknown };
      const normalized = normalize({ type: "drop", paths: payload.paths, position: payload.position });
      if (normalized) handler(normalized);
    });
  } catch {
    return null;
  }
}

let allowedRootsPromise: Promise<string[]> | null = null;

/**
 * Pastas em que o app consegue abrir/salvar arquivos (as mesmas do capabilities).
 * Usado só para avisar cedo quando o arquivo escolhido está fora da área coberta.
 */
export async function allowedFolderRoots(): Promise<string[]> {
  if (allowedRootsPromise) return allowedRootsPromise;
  allowedRootsPromise = (async () => {
    const paths = tauri()?.path;
    if (!paths) return [];
    const names = ["documentDir", "downloadDir", "desktopDir", "pictureDir", "videoDir", "audioDir"];
    const roots: string[] = [];
    for (const name of names) {
      const getter = paths[name];
      if (typeof getter !== "function") continue;
      try {
        const dir = await getter();
        if (typeof dir === "string" && dir) roots.push(dir.replace(/[\\/]+$/, ""));
      } catch {
        // Pasta inexistente/redirecionada: simplesmente não entra na lista.
      }
    }
    return roots;
  })();
  return allowedRootsPromise;
}

/** `true` quando o caminho está numa pasta que o app pode abrir. */
export async function isPathReachable(path: string): Promise<boolean> {
  const roots = await allowedFolderRoots();
  if (roots.length === 0) return true; // sem informação: não avisa errado
  const target = path.replace(/\\/g, "/").toLowerCase();
  return roots.some((root) => {
    const base = root.replace(/\\/g, "/").toLowerCase();
    return target === base || target.startsWith(`${base}/`);
  });
}
