import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

describe("App: apresentação nó a nó", () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as { __TAURI__?: unknown }).__TAURI__;
    vi.restoreAllMocks();
  });

  it("Ctrl+Shift+A começa no nó selecionado e as setas navegam", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.click(screen.getByRole("button", { name: "No: Ramo A" }));
    fireEvent.keyDown(window, { key: "a", ctrlKey: true, shiftKey: true });

    const dialog = await screen.findByRole("dialog", { name: "Apresentação" });
    expect(within(dialog).getByRole("heading", { name: "Ramo A" })).toBeTruthy();
    expect(within(dialog).getByText("2 / 4")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Sub A1" })).toBeTruthy());
    expect(within(dialog).getByText("3 / 4")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Ramo A" })).toBeTruthy());

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Apresentação" })).toBeNull());
  });

  it("a sequência segue o outline, para no fim e Home/End pulam para as pontas", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.keyDown(window, { key: "a", ctrlKey: true, shiftKey: true });
    const dialog = await screen.findByRole("dialog", { name: "Apresentação" });
    expect(within(dialog).getByRole("heading", { name: "Raiz" })).toBeTruthy();
    expect(within(dialog).getByText("Objetivo do projeto")).toBeTruthy();
    expect((within(dialog).getByRole("button", { name: "Tópico anterior" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(window, { key: "End" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Ramo B" })).toBeTruthy());
    expect((within(dialog).getByRole("button", { name: "Próximo tópico" }) as HTMLButtonElement).disabled).toBe(true);

    // No fim, ArrowRight não sai da sequência.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(within(dialog).getByRole("heading", { name: "Ramo B" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Home" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Raiz" })).toBeTruthy());

    fireEvent.click(within(dialog).getByRole("button", { name: "Próximo tópico" }));
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Ramo A" })).toBeTruthy());

    fireEvent.click(within(dialog).getByRole("button", { name: "Sair (Esc)" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Apresentação" })).toBeNull());
  });

  it("mapa vazio avisa em vez de abrir a apresentação", async () => {
    const empty = { ...createMap("Vazio", "Livre"), nodes: [], edges: [] };
    localStorage.setItem("apamind.v6", JSON.stringify({ active: empty.id, maps: [empty] }));

    render(<App />);
    await screen.findByTestId("canvas");
    expect((screen.getByRole("button", { name: "Apresentar" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(window, { key: "a", ctrlKey: true, shiftKey: true });

    await screen.findByText("Este mapa não tem tópicos para apresentar.");
    expect(screen.queryByRole("dialog", { name: "Apresentação" })).toBeNull();
  });
});
