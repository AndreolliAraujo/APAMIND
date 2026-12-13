import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A ponte com o desktop precisa se comportar como "recurso opcional": sem Tauri,
// sem plugin ou com erro, tudo devolve caminho alternativo em vez de quebrar.

const fsWriteFile = vi.fn().mockResolvedValue(undefined);
vi.mock("@tauri-apps/plugin-fs", () => ({ writeFile: (...args: unknown[]) => fsWriteFile(...args) }));

function setTauri(value: unknown) {
  (window as Window & { __TAURI__?: unknown }).__TAURI__ = value;
}

async function load() {
  vi.resetModules();
  return import("./nativeFiles");
}

beforeEach(() => {
  delete (window as Window & { __TAURI__?: unknown }).__TAURI__;
  fsWriteFile.mockClear();
  fsWriteFile.mockResolvedValue(undefined);
});

afterEach(() => {
  delete (window as Window & { __TAURI__?: unknown }).__TAURI__;
});

// O jsdom não implementa `Blob.arrayBuffer`; um duplo com a mesma forma cobre o
// único trecho que a ponte usa do arquivo.
const blob = () =>
  ({
    size: 11,
    arrayBuffer: async () => new TextEncoder().encode('{"ok":true}').buffer as ArrayBuffer,
  }) as unknown as Blob;

describe("nativeFiles: detecção do desktop", () => {
  it("só é desktop quando existe invoke", async () => {
    const native = await load();
    expect(native.isDesktopApp()).toBe(false);

    setTauri({});
    expect((await load()).isDesktopApp()).toBe(false);

    setTauri({ core: { invoke: vi.fn() } });
    expect((await load()).isDesktopApp()).toBe(true);
  });
});

describe("nativeFiles: seletor de arquivo", () => {
  it("aceita as três formas de resposta do comando", async () => {
    const invoke = vi.fn().mockResolvedValue("C:\\a\\foto.png");
    setTauri({ core: { invoke } });
    expect(await (await load()).pickFilePath([])).toBe("C:\\a\\foto.png");

    invoke.mockResolvedValue(["C:\\b\\doc.pdf"]);
    expect(await (await load()).pickFilePath([])).toBe("C:\\b\\doc.pdf");

    invoke.mockResolvedValue({ path: "C:\\c\\planilha.xlsx" });
    expect(await (await load()).pickFilePath([])).toBe("C:\\c\\planilha.xlsx");
  });

  it("devolve null quando o usuário cancela ou o comando falha", async () => {
    const invoke = vi.fn().mockResolvedValue(null);
    setTauri({ core: { invoke } });
    expect(await (await load()).pickFilePath([])).toBeNull();

    invoke.mockRejectedValue(new Error("sem permissão"));
    expect(await (await load()).pickFilePath([])).toBeNull();
  });

  it("manda filtros e pasta inicial para o diálogo", async () => {
    const invoke = vi.fn().mockResolvedValue(null);
    setTauri({ core: { invoke } });
    const native = await load();
    await native.pickFilePath([{ name: "Imagens", extensions: ["png"] }], "C:\\Users\\Ana\\Documents");
    expect(invoke).toHaveBeenCalledWith("plugin:dialog|open", {
      options: {
        multiple: false,
        directory: false,
        title: "Escolher arquivo",
        filters: [{ name: "Imagens", extensions: ["png"] }],
        defaultPath: "C:\\Users\\Ana\\Documents",
      },
    });
  });
});

describe("nativeFiles: salvar como", () => {
  it("no navegador não tenta nada e pede o download padrão", async () => {
    const native = await load();
    expect(await native.saveBlobAs(blob(), "mapa.json")).toEqual({ kind: "browser" });
    expect(fsWriteFile).not.toHaveBeenCalled();
  });

  it("grava no caminho escolhido", async () => {
    const invoke = vi.fn().mockResolvedValue("C:\\Users\\Ana\\Desktop\\mapa.json");
    setTauri({ core: { invoke } });
    const native = await load();
    expect(await native.saveBlobAs(blob(), "mapa.json", [{ name: "JSON", extensions: ["json"] }])).toEqual({
      kind: "path",
      path: "C:\\Users\\Ana\\Desktop\\mapa.json",
    });
    expect(invoke).toHaveBeenCalledWith("plugin:dialog|save", {
      options: {
        title: "Salvar como",
        defaultPath: "mapa.json",
        filters: [{ name: "JSON", extensions: ["json"] }],
      },
    });
    const [path, bytes] = fsWriteFile.mock.calls[0] as [string, Uint8Array];
    expect(path).toBe("C:\\Users\\Ana\\Desktop\\mapa.json");
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBe(blob().size);
  });

  it("cancelar não grava nada", async () => {
    setTauri({ core: { invoke: vi.fn().mockResolvedValue(null) } });
    expect(await (await load()).saveBlobAs(blob(), "mapa.json")).toEqual({ kind: "cancelled" });
    expect(fsWriteFile).not.toHaveBeenCalled();
  });

  it("destino sem permissão vira 'failed' com o motivo", async () => {
    setTauri({ core: { invoke: vi.fn().mockResolvedValue("D:\\fora\\mapa.json") } });
    fsWriteFile.mockRejectedValueOnce(new Error("path not allowed"));
    const outcome = await (await load()).saveBlobAs(blob(), "mapa.json");
    expect(outcome.kind).toBe("failed");
    expect(outcome).toMatchObject({ error: expect.stringContaining("path not allowed") });
  });
});

describe("nativeFiles: prévia e arrastar-e-soltar", () => {
  it("monta a URL de asset com o convertFileSrc", async () => {
    setTauri({ core: { invoke: vi.fn(), convertFileSrc: (path: string) => `asset://localhost/${path}` } });
    const native = await load();
    expect(native.assetUrlFor("C:\\foto.png")).toBe("asset://localhost/C:\\foto.png");

    setTauri({ core: { invoke: vi.fn() } });
    expect((await load()).assetUrlFor("C:\\foto.png")).toBeNull();
  });

  it("escala a posição do evento pela densidade de pixels", async () => {
    const handlers: ((event: unknown) => void)[] = [];
    const unlisten = vi.fn();
    setTauri({
      core: { invoke: vi.fn() },
      webview: {
        getCurrentWebview: () => ({
          onDragDropEvent: (callback: (event: unknown) => void) => {
            handlers.push(callback);
            return Promise.resolve(unlisten);
          },
        }),
      },
    });
    const native = await load();
    const received: unknown[] = [];
    const dispose = await native.listenFileDrop((event) => received.push(event));
    expect(typeof dispose).toBe("function");

    // Contrato real da API: o callback recebe o Evento e os dados vêm em `payload`.
    const emitir = (payload: unknown) => handlers[0]?.({ event: "tauri://drag-drop", id: 1, payload });
    emitir({ type: "drop", paths: ["C:\\a\\foto.png"], position: { x: 200, y: 100 } });
    emitir({ type: "leave" });
    emitir({ type: "over", paths: [], position: { x: 10, y: 10 } });

    const ratio = window.devicePixelRatio || 1;
    expect(received[0]).toEqual({
      type: "drop",
      paths: ["C:\\a\\foto.png"],
      point: { x: 200 / ratio, y: 100 / ratio },
    });
    expect(received[1]).toEqual({ type: "leave", paths: [], point: null });
  });

  it("sem Tauri não registra nada", async () => {
    expect(await (await load()).listenFileDrop(() => {})).toBeNull();
  });

  it("reconhece caminhos dentro das pastas padrão", async () => {
    setTauri({
      core: { invoke: vi.fn() },
      path: {
        documentDir: async () => "C:\\Users\\Ana\\Documents\\",
        downloadDir: async () => "C:\\Users\\Ana\\Downloads",
      },
    });
    const native = await load();
    expect(await native.isPathReachable("c:\\users\\ana\\documents\\a.pdf")).toBe(true);
    expect(await native.isPathReachable("C:\\Users\\Ana\\Downloads\\b.png")).toBe(true);
    expect(await native.isPathReachable("D:\\projetos\\c.pdf")).toBe(false);
  });

  it("sem informação de pastas não avisa errado", async () => {
    setTauri({ core: { invoke: vi.fn() } });
    expect(await (await load()).isPathReachable("D:\\projetos\\c.pdf")).toBe(true);
  });
});
