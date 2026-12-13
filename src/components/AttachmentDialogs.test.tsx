import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AttachmentInsertDialog, NodeAttachmentsDialog } from "./AttachmentDialogs";
import { mkNode } from "../core/model";

function baseProps(overrides: Partial<Parameters<typeof AttachmentInsertDialog>[0]> = {}) {
  return {
    isDark: true,
    type: "image" as const,
    maps: [],
    activeMapId: "m1",
    path: "",
    name: "",
    canPickFile: true,
    outsideScope: false,
    onTypeChange: vi.fn(),
    onPathChange: vi.fn(),
    onNameChange: vi.fn(),
    onPickFile: vi.fn(),
    onDropFiles: vi.fn(),
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };
}

describe("AttachmentInsertDialog", () => {
  it("mostra o seletor do sistema e a área de soltar quando é desktop", () => {
    render(<AttachmentInsertDialog {...baseProps()} />);
    const dialog = screen.getByRole("dialog", { name: "Inserir Imagem" });
    expect(within(dialog).getByRole("button", { name: /Escolher/ })).toBeTruthy();
    expect(within(dialog).getByText(/Arraste um arquivo para a janela/)).toBeTruthy();
  });

  it("sem seletor nativo explica que a escolha é do app desktop", () => {
    render(<AttachmentInsertDialog {...baseProps({ canPickFile: false })} />);
    expect(screen.queryByRole("button", { name: /Escolher/ })).toBeNull();
    expect(screen.getByText(/Use o app desktop/)).toBeTruthy();
  });

  it("pede o arquivo, altera o caminho e confirma com o caminho inteiro", () => {
    const props = baseProps({ path: "C:\\fotos\\praia.jpg", name: "Praia" });
    render(<AttachmentInsertDialog {...props} />);

    fireEvent.click(screen.getByRole("button", { name: /Escolher/ }));
    expect(props.onPickFile).toHaveBeenCalledTimes(1);

    const pathInput = screen.getByDisplayValue("C:\\fotos\\praia.jpg");
    fireEvent.change(pathInput, { target: { value: "C:\\fotos\\outra.jpg" } });
    expect(props.onPathChange).toHaveBeenCalledWith("C:\\fotos\\outra.jpg");

    fireEvent.click(screen.getByRole("button", { name: "Inserir" }));
    expect(props.onConfirm).toHaveBeenCalledWith("C:\\fotos\\praia.jpg", "Praia");

    fireEvent.keyDown(pathInput, { key: "Enter" });
    expect(props.onConfirm).toHaveBeenCalledTimes(2);
  });

  it("não confirma com caminho vazio", () => {
    const props = baseProps();
    render(<AttachmentInsertDialog {...props} />);
    const confirm = screen.getByRole("button", { name: "Inserir" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(confirm);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("avisa quando o arquivo está fora das pastas que o app abre", () => {
    render(<AttachmentInsertDialog {...baseProps({ path: "D:\\projetos\\a.pdf", outsideScope: true })} />);
    expect(screen.getByText(/fora de Documentos, Downloads/)).toBeTruthy();
  });

  it("entrega os arquivos soltos na área de soltar", () => {
    const props = baseProps();
    render(<AttachmentInsertDialog {...props} />);
    const zone = screen.getByText(/Arraste um arquivo para a janela/).closest("div")!.parentElement!;
    fireEvent.drop(zone, { dataTransfer: { files: [new File(["x"], "a.png")], types: ["Files"] } });
    expect(props.onDropFiles).toHaveBeenCalledTimes(1);
  });

  it("lista os outros mapas para vincular", () => {
    const props = baseProps({
      type: "map",
      maps: [
        { id: "m1", title: "Atual", template: "Livre", nodes: [] },
        { id: "m2", title: "Outro mapa", template: "Livre", nodes: [] },
      ] as never,
    });
    render(<AttachmentInsertDialog {...props} />);
    const dialog = screen.getByRole("dialog", { name: "Inserir Mapa" });
    expect(within(dialog).queryByText("Atual")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: /Outro mapa/ }));
    expect(props.onConfirm).toHaveBeenCalledWith("map://m2", "Outro mapa");
  });

  it("troca o tipo pelo chip", () => {
    const props = baseProps();
    render(<AttachmentInsertDialog {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /PDF/ }));
    expect(props.onTypeChange).toHaveBeenCalledWith("pdf");
  });
});

describe("NodeAttachmentsDialog", () => {
  const node = mkNode("Raiz", "", 0, 0, 0, "card", {
    attachments: [
      { id: "a1", type: "image", name: "foto.png", path: "C:\\fotos\\foto.png" },
      { id: "a2", type: "pdf", name: "contrato.pdf", path: "C:\\docs\\contrato.pdf" },
    ],
  });

  it("agrupa por tipo, abre e remove", () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    render(<NodeAttachmentsDialog isDark node={node} onClose={() => {}} onOpen={onOpen} onRemove={onRemove} />);

    const dialog = screen.getByRole("dialog", { name: 'Anexos de "Raiz"' });
    expect(within(dialog).getByText("foto.png")).toBeTruthy();
    expect(within(dialog).getByText("contrato.pdf")).toBeTruthy();

    const abre = within(dialog).getAllByRole("button", { name: /Abrir/ });
    fireEvent.click(abre[1]);
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ path: "C:\\docs\\contrato.pdf" }));

    fireEvent.click(within(dialog).getByRole("button", { name: /Remover foto.png/ }));
    expect(onRemove).toHaveBeenCalledWith("a1");
  });

  it("explica quando o nó não tem anexos", () => {
    render(
      <NodeAttachmentsDialog
        isDark
        node={mkNode("Vazio", "", 0, 0, 0)}
        onClose={() => {}}
        onOpen={() => {}}
        onRemove={() => {}}
      />,
    );
    expect(screen.getByText(/não tem anexos/)).toBeTruthy();
  });
});
