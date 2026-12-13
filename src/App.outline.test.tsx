import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { mkEdge, mkNode, type MMap } from "./core/model";
import { createMap } from "./core/templates";

// Visão de estrutura (outline) do editor: alternador, edição de texto e as
// operações de árvore por teclado.

function mapWithTree(): MMap {
  const root = mkNode("Raiz", "", 400, 300, 0);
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

const openOutline = async () => {
  render(<App />);
  await screen.findByTestId("canvas");
  fireEvent.click(screen.getByRole("button", { name: "Estrutura" }));
  return screen.findByTestId("outline");
};

const rowValues = (outline: HTMLElement) =>
  within(outline)
    .getAllByRole("textbox")
    .map((input) => (input as HTMLInputElement).value);

const rowLevels = (outline: HTMLElement) =>
  within(outline)
    .getAllByRole("treeitem")
    .map((row) => Number(row.getAttribute("aria-level")));

describe("App: visão de estrutura (outline)", () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as { __TAURI__?: unknown }).__TAURI__;
    vi.restoreAllMocks();
  });

  it("alterna para a estrutura, renomeia um tópico e volta ao mapa", async () => {
    mapWithTree();
    const outline = await openOutline();

    expect(screen.queryByTestId("canvas")).toBeNull();
    expect(rowValues(outline)).toEqual(["Raiz", "Ramo A", "Sub A1", "Ramo B"]);
    expect(rowLevels(outline)).toEqual([1, 2, 3, 2]);

    fireEvent.change(within(outline).getByDisplayValue("Ramo A"), { target: { value: "Ramo A editado" } });
    expect(rowValues(outline)).toContain("Ramo A editado");

    fireEvent.click(within(outline).getByRole("button", { name: "Voltar ao mapa" }));
    await screen.findByTestId("canvas");
    expect(screen.getByRole("button", { name: "No: Ramo A editado" })).toBeTruthy();
  });

  it("Enter cria irmão e Tab rebaixa o novo tópico", async () => {
    mapWithTree();
    const outline = await openOutline();

    fireEvent.keyDown(within(outline).getByDisplayValue("Ramo B"), { key: "Enter" });

    await waitFor(() => expect(rowValues(outline)).toHaveLength(5));
    // O irmão nasce logo depois do atual e já recebe o foco.
    expect(rowValues(outline)).toEqual(["Raiz", "Ramo A", "Sub A1", "Ramo B", "Nova ideia"]);
    expect(document.activeElement).toBe(within(outline).getByDisplayValue("Nova ideia"));

    fireEvent.keyDown(within(outline).getByDisplayValue("Nova ideia"), { key: "Tab" });

    await waitFor(() => expect(rowLevels(outline)).toEqual([1, 2, 3, 2, 3]));
    // Rebaixado, virou filho de "Ramo B": o mapa também ganhou essa conexão.
    await waitFor(
      () => {
        const savedMap = JSON.parse(localStorage.getItem("apamind.v6")!).maps[0];
        const novo = savedMap.nodes.find((node: { title: string }) => node.title === "Nova ideia");
        const ramoB = savedMap.nodes.find((node: { title: string }) => node.title === "Ramo B");
        expect(
          savedMap.edges.some(
            (edge: { source: string; target: string }) => edge.source === ramoB.id && edge.target === novo.id,
          ),
        ).toBe(true);
      },
      { timeout: 3000 },
    );
  });

  it("Ctrl+setas movem o tópico entre os irmãos", async () => {
    mapWithTree();
    const outline = await openOutline();

    fireEvent.keyDown(within(outline).getByDisplayValue("Ramo B"), { key: "Enter" });
    await waitFor(() => expect(rowValues(outline)).toHaveLength(5));

    fireEvent.keyDown(within(outline).getByDisplayValue("Nova ideia"), { key: "ArrowUp", ctrlKey: true });
    await waitFor(() => expect(rowValues(outline)).toEqual(["Raiz", "Ramo A", "Sub A1", "Nova ideia", "Ramo B"]));

    fireEvent.keyDown(within(outline).getByDisplayValue("Nova ideia"), { key: "ArrowDown", ctrlKey: true });
    await waitFor(() => expect(rowValues(outline)).toEqual(["Raiz", "Ramo A", "Sub A1", "Ramo B", "Nova ideia"]));
  });

  it("Shift+Tab promove o tópico para irmão do pai", async () => {
    mapWithTree();
    const outline = await openOutline();

    fireEvent.keyDown(within(outline).getByDisplayValue("Sub A1"), { key: "Tab", shiftKey: true });

    await waitFor(() => expect(rowValues(outline)).toEqual(["Raiz", "Ramo A", "Sub A1", "Ramo B"]));
    // "Sub A1" subiu ao nível de "Ramo A" e ficou logo depois dele.
    expect(rowLevels(outline)).toEqual([1, 2, 2, 2]);
  });

  it("Esc no campo volta ao mapa sem alterar o mapa", async () => {
    const map = mapWithTree();
    const outline = await openOutline();

    fireEvent.keyDown(within(outline).getByDisplayValue("Ramo A"), { key: "Escape" });

    await screen.findByTestId("canvas");
    expect(screen.getByRole("button", { name: "No: Ramo A" })).toBeTruthy();
    expect(document.querySelectorAll('[data-testid="outline"]')).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem("apamind.v6")!).maps[0].nodes).toHaveLength(map.nodes.length);
  });

  it("Ctrl+Shift+E alterna entre mapa e estrutura", async () => {
    mapWithTree();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.keyDown(window, { key: "e", ctrlKey: true, shiftKey: true });
    await screen.findByTestId("outline");
    expect(screen.queryByTestId("canvas")).toBeNull();

    fireEvent.keyDown(window, { key: "e", ctrlKey: true, shiftKey: true });
    await screen.findByTestId("canvas");
  });

  it("na estrutura, Tab não cria nó no canvas por trás", async () => {
    mapWithTree();
    const outline = await openOutline();
    const before = rowValues(outline).length;

    // Tab no primeiro tópico (que não tem irmão anterior) não muda a árvore.
    fireEvent.keyDown(within(outline).getByDisplayValue("Raiz"), { key: "Tab" });

    await waitFor(() => expect(rowValues(outline)).toHaveLength(before));
    expect(screen.queryByTestId("canvas")).toBeNull();
  });
});
