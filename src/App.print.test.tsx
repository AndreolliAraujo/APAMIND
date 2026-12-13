import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { mkEdge, mkNode, type MMap } from "./core/model";
import { createMap } from "./core/templates";

// Exportação em PDF pelo diálogo de impressão do sistema.

function mapWithTree(): MMap {
  const root = mkNode("Raiz", "", 400, 300, 0);
  const a = mkNode("Ramo A", "", 640, 240, 1);
  const b = mkNode("Ramo B", "", 640, 360, 2);
  const map: MMap = {
    ...createMap("Mapa de teste", "Livre"),
    nodes: [root, a, b],
    edges: [mkEdge(root.id, a.id), mkEdge(root.id, b.id)],
  };
  localStorage.setItem("apamind.v6", JSON.stringify({ active: map.id, maps: [map] }));
  return map;
}

describe("App: PDF por impressão do sistema", () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as { __TAURI__?: unknown }).__TAURI__;
    vi.restoreAllMocks();
  });

  it("mantém a folha de impressão pronta e acompanha o mapa", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    expect(screen.getByTestId("print-sheet").innerHTML).toContain("Ramo A");

    fireEvent.click(screen.getAllByRole("button", { name: /^No: /i })[0]);
    fireEvent.keyDown(window, { key: "Tab" });

    await waitFor(() => expect(screen.getByTestId("print-sheet").innerHTML).toContain("Nova ideia"));
  });

  it("o botão PDF fecha a exportação e chama a impressão do sistema", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");
    const print = vi.spyOn(window, "print").mockImplementation(() => {});

    fireEvent.click(screen.getByRole("button", { name: "Exportar" }));
    const dialog = await screen.findByRole("dialog", { name: "Exportar mapa" });
    fireEvent.click(within(dialog).getByRole("button", { name: /PDF \(Imprimir\)/ }));

    expect(print).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Exportar mapa" })).toBeNull());
    print.mockRestore();
  });

  it("mapa vazio avisa em vez de imprimir uma folha vazia", async () => {
    const empty = { ...createMap("Vazio", "Livre"), nodes: [], edges: [] };
    localStorage.setItem("apamind.v6", JSON.stringify({ active: empty.id, maps: [empty] }));
    render(<App />);
    await screen.findByTestId("canvas");
    const print = vi.spyOn(window, "print").mockImplementation(() => {});

    fireEvent.click(screen.getByRole("button", { name: "Exportar" }));
    const dialog = await screen.findByRole("dialog", { name: "Exportar mapa" });
    fireEvent.click(within(dialog).getByRole("button", { name: /PDF \(Imprimir\)/ }));

    await screen.findByText("Este mapa não tem tópicos para imprimir.");
    expect(print).not.toHaveBeenCalled();
    print.mockRestore();
  });
});
