import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Inspector } from "./Inspector";
import { Sidebar } from "./Sidebar";
import { mkNode } from "../core/model";

function inspectorProps(overrides: Partial<Parameters<typeof Inspector>[0]> = {}) {
  return {
    node: mkNode("Raiz", "nota curta", 0, 0, 2, "card", {
      checklist: [{ text: "Primeiro", done: false }],
      attachments: [{ id: "a1", type: "pdf", name: "contrato.pdf", path: "C:\\docs\\contrato.pdf" }],
    }),
    isDark: true,
    onUndo: vi.fn(),
    onPatch: vi.fn(),
    onOpenNotes: vi.fn(),
    onAddAttachment: vi.fn(),
    onOpenAttachment: vi.fn(),
    onRemoveAttachment: vi.fn(),
    onAddChild: vi.fn(),
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
    ...overrides,
  };
}

describe("Inspector", () => {
  it("mostra os dados do nó e registra o histórico antes de cada mudança", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);

    expect(screen.getByDisplayValue("Raiz")).toBeTruthy();
    expect(screen.getByDisplayValue("nota curta")).toBeTruthy();

    // Tom: o clique passa pelo histórico e só depois altera o nó.
    fireEvent.click(screen.getByRole("button", { name: "Tom #22d3ee" }));
    expect(props.onUndo).toHaveBeenCalledTimes(1);
    expect(props.onPatch).toHaveBeenCalledWith({ tone: 2 });

    // Título e nota usam o foco como ponto de retorno, sem empilhar por tecla.
    const titulo = screen.getByDisplayValue("Raiz");
    fireEvent.focus(titulo);
    fireEvent.change(titulo, { target: { value: "Raiz 2" } });
    expect(props.onUndo).toHaveBeenCalledTimes(2);
    expect(props.onPatch).toHaveBeenLastCalledWith({ title: "Raiz 2" });
  });

  it("usa a mesma paleta para icone, linha e borda, sem misturar os alvos", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);

    // Padrão: ícone (comportamento antigo, inclusive o rótulo dos tons).
    fireEvent.click(screen.getByRole("button", { name: "Tom #22d3ee" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ tone: 2 });

    fireEvent.click(screen.getByRole("button", { name: "Linha" }));
    fireEvent.click(screen.getByRole("button", { name: "Tom #a3e635" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ lineColor: "#a3e635" });

    fireEvent.click(screen.getByRole("button", { name: "Borda" }));
    fireEvent.click(screen.getByRole("button", { name: "Tom #34d399" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ borderColor: "#34d399" });
  });

  it("volta a linha e a borda ao padrao", () => {
    const props = inspectorProps({
      node: mkNode("Raiz", "", 0, 0, 0, "card", { lineColor: "#22d3ee", borderColor: "#facc15" }),
    });
    render(<Inspector {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Linha" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao padrão" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ lineColor: undefined });

    fireEvent.click(screen.getByRole("button", { name: "Borda" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao padrão" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ borderColor: undefined });
  });

  it("ajusta o tamanho pelos botões, com piso e teto", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);
    expect(screen.getByText("100%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Diminuir nó" }));
    expect(props.onPatch).toHaveBeenCalledWith({ scale: 0.9 });

    fireEvent.click(screen.getByRole("button", { name: "Aumentar nó" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ scale: 1.1 });
  });

  it("edita, marca e remove itens do checklist", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);

    fireEvent.change(screen.getByDisplayValue("Primeiro"), { target: { value: "Renomeado" } });
    expect(props.onPatch).toHaveBeenCalledWith({ checklist: [{ text: "Renomeado", done: false }] });

    fireEvent.click(screen.getByRole("button", { name: "Marcar item" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ checklist: [{ text: "Primeiro", done: true }] });

    fireEvent.click(screen.getByRole("button", { name: "Remover item" }));
    expect(props.onPatch).toHaveBeenLastCalledWith({ checklist: [] });

    fireEvent.click(screen.getByRole("button", { name: "+ Adicionar item" }));
    // Componente controlado: a lista vem das props, então o novo item se soma ao
    // estado recebido (o App re-renderiza com a lista já alterada).
    expect(props.onPatch).toHaveBeenLastCalledWith({
      checklist: [
        { text: "Primeiro", done: false },
        { text: "Novo item", done: false },
      ],
    });
  });

  it("abre, insere e remove anexos", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "+ Inserir" }));
    expect(props.onAddAttachment).toHaveBeenCalledWith("url");

    fireEvent.click(screen.getByTitle("Abrir"));
    expect(props.onOpenAttachment).toHaveBeenCalledWith(expect.objectContaining({ id: "a1" }));

    fireEvent.click(screen.getByTitle("Remover"));
    expect(props.onRemoveAttachment).toHaveBeenCalledWith("a1");
  });

  it("encaminha as ações do rodapé", () => {
    const props = inspectorProps();
    render(<Inspector {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Adicionar nó filho" }));
    fireEvent.click(screen.getByRole("button", { name: "Duplicar nó" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir nó" }));
    expect(props.onAddChild).toHaveBeenCalledTimes(1);
    expect(props.onDuplicate).toHaveBeenCalledTimes(1);
    expect(props.onDelete).toHaveBeenCalledTimes(1);
  });

  it("mostra a prévia da nota quando o nó tem markdown", () => {
    const props = inspectorProps({ notePreview: <p>Prévia da nota</p> });
    const { rerender } = render(
      <Inspector {...props} node={mkNode("Raiz", "", 0, 0, 0, "card", { markdown: "**a**" })} />,
    );
    expect(screen.getByText("Prévia da nota")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Ver Notas/ })).toBeTruthy();

    rerender(<Inspector {...props} node={mkNode("Sem nota", "", 0, 0, 0)} />);
    expect(screen.getByRole("button", { name: /Adicionar Nota/ })).toBeTruthy();
    expect(screen.queryByText("Prévia da nota")).toBeNull();
  });
});

describe("Sidebar", () => {
  const maps = [
    { id: "m1", title: "Primeiro" },
    { id: "m2", title: "Segundo" },
  ] as never;

  it("lista os mapas, marca o ativo e troca ao clicar", () => {
    const onSelect = vi.fn();
    render(
      <Sidebar
        isDark
        maps={maps}
        activeMapId="m2"
        onSelect={onSelect}
        onDelete={() => {}}
        onNewMap={() => {}}
        onShortcuts={() => {}}
      />,
    );
    expect(screen.getByText("Meus mapas (2)")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Primeiro" }));
    expect(onSelect).toHaveBeenCalledWith("m1");
  });

  it("exclui sem abrir o mapa", () => {
    const onSelect = vi.fn();
    const onDelete = vi.fn();
    render(
      <Sidebar
        isDark
        maps={maps}
        activeMapId="m1"
        onSelect={onSelect}
        onDelete={onDelete}
        onNewMap={() => {}}
        onShortcuts={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir mapa Segundo" }));
    expect(onDelete).toHaveBeenCalledWith("m2");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("cria mapa e abre os atalhos", () => {
    const onNewMap = vi.fn();
    const onShortcuts = vi.fn();
    render(
      <Sidebar
        isDark
        maps={maps}
        activeMapId="m1"
        onSelect={() => {}}
        onDelete={() => {}}
        onNewMap={onNewMap}
        onShortcuts={onShortcuts}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "+ Novo mapa" }));
    fireEvent.click(screen.getByRole("button", { name: /Atalhos/ }));
    expect(onNewMap).toHaveBeenCalledTimes(1);
    expect(onShortcuts).toHaveBeenCalledTimes(1);
  });
});
