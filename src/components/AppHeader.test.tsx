import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mkNode } from "../core/model";
import { AppHeader, type AppHeaderProps } from "./AppHeader";

// Fronteira da barra superior extraída no D2: ela só mostra e devolve intenção.

function setup(overrides: Partial<AppHeaderProps> = {}) {
  const handlers = {
    onToggleSidebar: vi.fn(),
    onNewMap: vi.fn(),
    onStartTitleEdit: vi.fn(),
    onTitleDraftChange: vi.fn(),
    onTitleCommit: vi.fn(),
    onTitleCancel: vi.fn(),
    onToggleView: vi.fn(),
    onOpenLibrary: vi.fn(),
    onFocusMode: vi.fn(),
    onPresent: vi.fn(),
    onOrganize: vi.fn(),
    onFocusSelected: vi.fn(),
    onToggleSearch: vi.fn(),
    onSearchQueryChange: vi.fn(),
    onSearchNext: vi.fn(),
    onSearchPick: vi.fn(),
    onCloseSearch: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    onFit: vi.fn(),
    onImport: vi.fn(),
    onExport: vi.fn(),
    onBackground: vi.fn(),
    onShortcuts: vi.fn(),
    onTheme: vi.fn(),
  };
  const props: AppHeaderProps = {
    isDark: true,
    view: "map",
    mapTitle: "Meu mapa",
    template: "Livre",
    nodeCount: 4,
    saveStatus: "saved",
    saveError: null,
    storageFull: false,
    brokenLinks: 0,
    editingTitle: false,
    titleDraft: "",
    sidebarOpen: false,
    searchOpen: false,
    searchQuery: "",
    searchResults: [],
    searchIndex: 0,
    canUndo: false,
    canRedo: false,
    zoom: 1,
    hasSelection: false,
    canPresent: true,
    ...handlers,
    ...overrides,
  };
  render(<AppHeader {...props} />);
  return handlers;
}

describe("componente AppHeader", () => {
  it("mostra titulo, modelo, nos e estado de gravacao", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Meu mapa" })).toBeTruthy();
    expect(screen.getByText(/Livre · 4 nós/)).toBeTruthy();
    expect(screen.getByText("Salvo")).toBeTruthy();
    expect(screen.getByTestId("zoom-level").textContent).toBe("100%");
  });

  it("usa singular quando o mapa tem um no", () => {
    setup({ nodeCount: 1 });
    expect(screen.getByText(/Livre · 1 nó/)).toBeTruthy();
  });

  it("avisa erro de gravacao e links quebrados", () => {
    setup({ saveStatus: "error", saveError: "disco cheio", brokenLinks: 2 });

    expect(screen.getByRole("alert").textContent).toBe("disco cheio");
    expect(screen.getByRole("status").textContent).toContain("2 links para outros mapas");
  });

  it("devolve edicao do titulo", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("heading", { name: "Meu mapa" }));
    expect(handlers.onStartTitleEdit).toHaveBeenCalled();
  });

  it("edita o titulo no campo e confirma ou cancela", () => {
    const handlers = setup({ editingTitle: true, titleDraft: "Rascunho" });
    const input = screen.getByDisplayValue("Rascunho");
    fireEvent.change(input, { target: { value: "Novo" } });
    expect(handlers.onTitleDraftChange).toHaveBeenCalledWith("Novo");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(handlers.onTitleCommit).toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(handlers.onTitleCancel).toHaveBeenCalled();
  });

  it("alterna a visao pelo rotulo do destino", () => {
    const handlers = setup();
    fireEvent.click(screen.getByRole("button", { name: "Estrutura" }));
    expect(handlers.onToggleView).toHaveBeenCalled();
  });

  it("na estrutura o botao aponta de volta ao mapa", () => {
    setup({ view: "outline" });
    expect(screen.getByRole("button", { name: "Mapa" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Organizar" })).toBeNull();
    expect(screen.queryByTestId("zoom-level")).toBeNull();
  });

  it("desabilita apresentar, focar e desfazer quando nao ha o que fazer", () => {
    setup({ canPresent: false, hasSelection: false, canUndo: false, canRedo: false });
    expect((screen.getByRole("button", { name: "Apresentar" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /Focar nó selecionado/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Desfazer" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Refazer" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("abre a busca, navega e escolhe um resultado", () => {
    const alpha = mkNode("Alpha", "", 0, 0, 0);
    const beta = mkNode("Beta", "nota", 0, 0, 1);
    const handlers = setup({
      searchOpen: true,
      searchQuery: "a",
      searchResults: [alpha, beta],
      searchIndex: 0,
    });

    fireEvent.keyDown(screen.getByPlaceholderText("Buscar nos nós…"), { key: "Enter" });
    expect(handlers.onSearchNext).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Beta/ }));
    expect(handlers.onSearchPick).toHaveBeenCalledWith(beta.id);

    fireEvent.click(screen.getByRole("button", { name: "Fechar busca" }));
    expect(handlers.onCloseSearch).toHaveBeenCalled();
  });

  it("usa um unico controle para o menu lateral, com estado pressionado", () => {
    const handlers = setup({ sidebarOpen: true });
    const toggles = screen.getAllByRole("button", { name: "Alternar barra lateral" });

    expect(toggles).toHaveLength(1);
    expect(toggles[0].getAttribute("aria-pressed")).toBe("true");
    expect(toggles[0].getAttribute("title")).toBe("Recolher menu lateral");

    fireEvent.click(toggles[0]);
    expect(handlers.onToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it("nao repete o menu em um botao Painel no canto direito", () => {
    setup();

    expect(screen.queryByRole("button", { name: "Painel" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ocultar" })).toBeNull();
    expect(screen.getByRole("button", { name: "Alternar barra lateral" }).getAttribute("title")).toBe(
      "Mostrar menu lateral",
    );
  });

  it("devolve as acoes do grupo da direita", () => {
    const handlers = setup({ canUndo: true, canRedo: true, hasSelection: true });
    fireEvent.click(screen.getByRole("button", { name: "Biblioteca" }));
    fireEvent.click(screen.getByRole("button", { name: "Modo foco (Ctrl+.)" }));
    fireEvent.click(screen.getByRole("button", { name: "Apresentar" }));
    fireEvent.click(screen.getByRole("button", { name: /Focar nó selecionado/ }));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    fireEvent.click(screen.getByRole("button", { name: "Refazer" }));
    fireEvent.click(screen.getByRole("button", { name: "Aumentar zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Diminuir zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajustar (F)" }));
    fireEvent.click(screen.getByRole("button", { name: "Importar" }));
    fireEvent.click(screen.getByRole("button", { name: "Exportar" }));
    fireEvent.click(screen.getByRole("button", { name: "Painel de fundo" }));
    fireEvent.click(screen.getByRole("button", { name: "Atalhos de teclado" }));
    fireEvent.click(screen.getByRole("button", { name: "Alternar tema claro/escuro" }));

    expect(handlers.onOpenLibrary).toHaveBeenCalled();
    expect(handlers.onFocusMode).toHaveBeenCalled();
    expect(handlers.onPresent).toHaveBeenCalled();
    expect(handlers.onFocusSelected).toHaveBeenCalled();
    expect(handlers.onUndo).toHaveBeenCalled();
    expect(handlers.onRedo).toHaveBeenCalled();
    expect(handlers.onZoomIn).toHaveBeenCalled();
    expect(handlers.onZoomOut).toHaveBeenCalled();
    expect(handlers.onFit).toHaveBeenCalled();
    expect(handlers.onImport).toHaveBeenCalled();
    expect(handlers.onExport).toHaveBeenCalled();
    expect(handlers.onBackground).toHaveBeenCalled();
    expect(handlers.onShortcuts).toHaveBeenCalled();
    expect(handlers.onTheme).toHaveBeenCalled();
  });
});
