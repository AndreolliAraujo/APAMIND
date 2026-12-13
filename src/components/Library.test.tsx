import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mkNode, type MMap, type Workspace } from "../core/model";
import { createMap } from "../core/templates";
import { Library } from "./Library";

// Biblioteca: grade/lista, favorito, pasta, filtros e busca global.

function map(title: string, extra: Partial<MMap> = {}): MMap {
  return { ...createMap(title, "Livre"), nodes: [], edges: [], ...extra };
}

function workspace(): Workspace {
  return {
    active: "m1",
    folders: [{ id: "f1", name: "Trabalho" }],
    maps: [
      map("Trabalho", {
        id: "m1",
        favorite: true,
        folderId: "f1",
        nodes: [mkNode("Planejamento", "revisar metas", 0, 0, 0)],
      }),
      map("Estudos", { id: "m2", nodes: [mkNode("Convergências", "", 0, 0, 0)] }),
      map("Pessoal", { id: "m3", nodes: [] }),
    ],
  };
}

function setup() {
  const handlers = {
    onClose: vi.fn(),
    onOpenMap: vi.fn(),
    onOpenNode: vi.fn(),
    onToggleFavorite: vi.fn(),
    onSetFolder: vi.fn(),
    onCreateFolder: vi.fn(() => null as string | null),
    onRenameFolder: vi.fn(),
    onDeleteFolder: vi.fn(),
  };
  render(<Library open isDark workspace={workspace()} activeMapId="m1" {...handlers} />);
  return handlers;
}

const cardButtons = () => screen.getAllByRole("button", { name: /^Abrir mapa/ });

describe("componente Biblioteca", () => {
  it("mostra os mapas em grade e marca o mapa aberto", () => {
    setup();
    expect(screen.getByRole("dialog", { name: "Biblioteca" })).toBeTruthy();
    expect(cardButtons()).toHaveLength(3);
    expect(screen.getByText("Aberto")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver em grade" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("favorita sem abrir o mapa", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("button", { name: "Favoritar Estudos" }));
    expect(handlers.onToggleFavorite).toHaveBeenCalledWith("m2");
    expect(handlers.onOpenMap).not.toHaveBeenCalled();
  });

  it("move o mapa de pasta pelo seletor", () => {
    const handlers = setup();
    const select = screen.getByRole("combobox", { name: "Pasta de Estudos" }) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "f1" } });
    expect(handlers.onSetFolder).toHaveBeenCalledWith("m2", "f1");
    expect(handlers.onOpenMap).not.toHaveBeenCalled();
  });

  it("filtra por favoritos, sem pasta e por pasta", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Favoritos" }));
    expect(cardButtons()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Abrir mapa Trabalho" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Sem pasta" }));
    expect(cardButtons()).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Abrir mapa Estudos" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Abrir mapa Pessoal" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Trabalho" }));
    expect(cardButtons()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Abrir mapa Trabalho" })).toBeTruthy();
  });

  it("busca global leva ao nó e mostra trecho da nota", () => {
    const handlers = setup();
    const input = screen.getByRole("textbox", { name: "Buscar na biblioteca" });

    fireEvent.change(input, { target: { value: "convergencias" } });
    fireEvent.click(screen.getByRole("button", { name: /Convergências/ }));
    expect(handlers.onOpenNode).toHaveBeenCalledWith("m2", expect.any(String));

    fireEvent.change(input, { target: { value: "metas" } });
    expect(screen.getByText(/revisar metas/)).toBeTruthy();

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText(/Nada encontrado/)).toBeTruthy();
  });

  it("cria e renomeia pasta pela barra de filtros", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("button", { name: "+ Nova pasta" }));
    const name = screen.getByRole("textbox", { name: "Nome da nova pasta" });
    fireEvent.change(name, { target: { value: "Projetos" } });
    fireEvent.submit(name.closest("form")!);
    expect(handlers.onCreateFolder).toHaveBeenCalledWith("Projetos");

    fireEvent.click(screen.getByRole("button", { name: "Trabalho" }));
    fireEvent.click(screen.getByRole("button", { name: "Renomear pasta" }));
    const rename = screen.getByRole("textbox", { name: "Novo nome da pasta" });
    fireEvent.change(rename, { target: { value: "Trabalho 2" } });
    fireEvent.submit(rename.closest("form")!);
    expect(handlers.onRenameFolder).toHaveBeenCalledWith("f1", "Trabalho 2");
  });

  it("pede a exclusão da pasta ativa", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("button", { name: "Trabalho" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir pasta" }));
    expect(handlers.onDeleteFolder).toHaveBeenCalledWith("f1");
  });

  it("alterna para lista e fecha pelo botão", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("button", { name: "Ver em lista" }));
    expect(screen.getByRole("button", { name: "Ver em lista" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Fechar biblioteca" }));
    expect(handlers.onClose).toHaveBeenCalled();
  });

  it("mostra o estado vazio de cada filtro", () => {
    render(
      <Library
        open
        isDark
        workspace={{ active: "m1", folders: [], maps: [map("Único", { id: "m1" })] }}
        activeMapId="m1"
        onClose={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenNode={vi.fn()}
        onToggleFavorite={vi.fn()}
        onSetFolder={vi.fn()}
        onCreateFolder={vi.fn()}
        onRenameFolder={vi.fn()}
        onDeleteFolder={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Favoritos" }));
    expect(screen.getByText(/Nenhum favorito ainda/)).toBeTruthy();
    expect(screen.getByText(/Marque mapas com a estrela/)).toBeTruthy();
    expect(within(screen.getByRole("dialog", { name: "Biblioteca" })).getByText("Favoritos (0)")).toBeTruthy();
  });
});
