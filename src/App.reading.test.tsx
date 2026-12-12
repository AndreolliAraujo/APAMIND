import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { mkEdge, mkNode, type MMap } from "./core/model";
import { createMap } from "./core/templates";

// Leitura do mapa: modo foco (Ctrl+.) e apresentação nó a nó.

function mapWithTree(): MMap {
  const root = mkNode("Raiz", "Objetivo do projeto", 400, 300, 0);
  const a = mkNode("Ramo A", "", 640, 240, 1);
  const b = mkNode("Ramo B", "", 640, 360, 2);
  const a1 = mkNode("Sub A1", "", 880, 240, 1);
  const map: MMap = {
    ...createMap("Mapa de teste", "Livre"),
    nodes: [root, a, b, a1],
    edges: [mkEdge(root.id, a.id), mkEdge(root.id, b.id), mkEdge(a.id, a1.id)],
  };
  localStorage.setItem("apamind.v6", JSON.stringify({ active: map.id, maps: [map] }));
  return map;
}

const nodeButtons = () => screen.queryAllByRole("button", { name: /^No: /i });

describe("App: modo foco", () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as { __TAURI__?: unknown }).__TAURI__;
    vi.restoreAllMocks();
  });

  it("Ctrl+. esconde o cabeçalho e Esc devolve", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");
    expect(screen.getByTestId("app-header")).toBeTruthy();

    fireEvent.keyDown(window, { key: ".", ctrlKey: true });

    await waitFor(() => expect(screen.queryByTestId("app-header")).toBeNull());
    expect(screen.getByTestId("canvas")).toBeTruthy();
    expect(screen.getByTestId("focus-exit")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => expect(screen.getByTestId("app-header")).toBeTruthy());
    expect(screen.queryByTestId("focus-exit")).toBeNull();
    expect(nodeButtons()).toHaveLength(4);
  });

  it("o botão de saída devolve o cabeçalho", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.keyDown(window, { key: ".", ctrlKey: true });
    await waitFor(() => expect(screen.queryByTestId("app-header")).toBeNull());

    fireEvent.click(screen.getByTestId("focus-exit"));
    await waitFor(() => expect(screen.getByTestId("app-header")).toBeTruthy());
  });

  it("esconde barra lateral e inspetor sem perder a seleção", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.click(screen.getAllByRole("button", { name: "Alternar barra lateral" })[0]);
    fireEvent.click(nodeButtons()[0]);
    fireEvent.keyDown(window, { key: "i", ctrlKey: true });

    await waitFor(() => expect(screen.getAllByRole("complementary")).toHaveLength(2));
    expect(screen.getByText("Inspetor")).toBeTruthy();

    fireEvent.keyDown(window, { key: ".", ctrlKey: true });

    await waitFor(() => expect(screen.queryAllByRole("complementary")).toHaveLength(0));
    expect(screen.queryByText("Inspetor")).toBeNull();
    expect(screen.getByTestId("canvas")).toBeTruthy();

    // Sair do foco devolve a seleção e o inspetor como estavam.
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.getAllByRole("complementary")).toHaveLength(2));
  });
});
