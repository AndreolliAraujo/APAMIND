import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { mkNode, type MMap } from "./core/model";
import { createMap } from "./core/templates";

// Biblioteca dentro do App: atalho, abertura de mapa/nó, favorito e pastas.

function mapWith(title: string, id: string, nodes: MMap["nodes"] = []): MMap {
  return { ...createMap(title, "Livre"), id, nodes, edges: [] };
}

function seedWorkspace() {
  const trabalho = mapWith("Trabalho", "m1", [mkNode("Planejamento", "revisar metas do trimestre", 400, 300, 0)]);
  const estudos = mapWith("Estudos", "m2", [mkNode("Convergências", "", 400, 300, 1)]);
  const pessoal = mapWith("Pessoal", "m3");
  localStorage.setItem(
    "apamind.v6",
    JSON.stringify({
      active: "m1",
      maps: [trabalho, estudos, pessoal],
      folders: [{ id: "f1", name: "Trabalho" }],
    }),
  );
}

const openLibrary = async () => {
  render(<App />);
  await screen.findByTestId("canvas");
  fireEvent.keyDown(window, { key: "b", ctrlKey: true, shiftKey: true });
  return screen.findByRole("dialog", { name: "Biblioteca" });
};

describe("App: biblioteca de mapas", () => {
  beforeEach(() => {
    localStorage.clear();
    delete (window as { __TAURI__?: unknown }).__TAURI__;
    vi.restoreAllMocks();
  });

  it("abre pelo atalho e pelo botão do cabeçalho, e o cartão troca o mapa", async () => {
    seedWorkspace();
    render(<App />);
    await screen.findByTestId("canvas");

    fireEvent.click(screen.getByRole("button", { name: "Biblioteca" }));
    const dialog = await screen.findByRole("dialog", { name: "Biblioteca" });
    expect(within(dialog).getByText("Aberto")).toBeTruthy();

    fireEvent.keyDown(document.activeElement ?? window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Biblioteca" })).toBeNull());

    fireEvent.keyDown(window, { key: "b", ctrlKey: true, shiftKey: true });
    const reopened = await screen.findByRole("dialog", { name: "Biblioteca" });
    fireEvent.click(within(reopened).getByRole("button", { name: "Abrir mapa Estudos" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Biblioteca" })).toBeNull());
    expect(screen.getByRole("heading", { name: "Estudos" })).toBeTruthy();
    await waitFor(() => expect(JSON.parse(localStorage.getItem("apamind.v6")!).active).toBe("m2"), { timeout: 3000 });
  });

  it("a busca global abre o nó no mapa certo e seleciona", async () => {
    seedWorkspace();
    const dialog = await openLibrary();

    fireEvent.change(within(dialog).getByRole("textbox", { name: "Buscar na biblioteca" }), {
      target: { value: "convergencias" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Convergências/ }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Biblioteca" })).toBeNull());
    expect(screen.getByRole("heading", { name: "Estudos" })).toBeTruthy();
    // O foco no nó aplica zoom e seleção depois que o mapa novo renderiza.
    await waitFor(() => expect(screen.getByTestId("zoom-level").textContent?.replace(/\D/g, "")).toBe("120"));
    expect(screen.getByRole("button", { name: "No: Convergências" }).className).toContain("border-indigo-400");
  });

  it("favorita e o favorito fica gravado e no filtro", async () => {
    seedWorkspace();
    const dialog = await openLibrary();

    fireEvent.click(within(dialog).getByRole("button", { name: "Favoritar Estudos" }));
    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem("apamind.v6")!);
        expect(saved.maps.find((entry: { id: string }) => entry.id === "m2").favorite).toBe(true);
      },
      { timeout: 3000 },
    );

    fireEvent.click(within(dialog).getByRole("button", { name: "Favoritos" }));
    const cards = within(dialog).getAllByRole("button", { name: /^Abrir mapa/ });
    expect(cards).toHaveLength(1);
    expect(within(dialog).getByRole("button", { name: "Abrir mapa Estudos" })).toBeTruthy();
  });

  it("cria pasta, move um mapa e excluir a pasta devolve para sem pasta", async () => {
    seedWorkspace();
    const dialog = await openLibrary();

    fireEvent.click(within(dialog).getByRole("button", { name: "+ Nova pasta" }));
    const name = within(dialog).getByRole("textbox", { name: "Nome da nova pasta" });
    fireEvent.change(name, { target: { value: "Projetos" } });
    fireEvent.submit(name.closest("form")!);

    // A pasta nova vira o filtro atual e aparece no seletor de cada cartão.
    fireEvent.click(within(dialog).getByRole("button", { name: "Todos" }));
    const select = within(dialog).getByRole("combobox", { name: "Pasta de Estudos" }) as HTMLSelectElement;
    const option = within(select).getByRole("option", { name: "Projetos" });
    fireEvent.change(select, { target: { value: option.getAttribute("value") } });

    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem("apamind.v6")!);
        const projetos = saved.folders.find((folder: { name: string }) => folder.name === "Projetos");
        expect(projetos).toBeTruthy();
        expect(saved.maps.find((entry: { id: string }) => entry.id === "m2").folderId).toBe(projetos.id);
      },
      { timeout: 3000 },
    );

    fireEvent.click(within(dialog).getByRole("button", { name: "Projetos" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Excluir pasta" }));

    const confirm = await screen.findByRole("alertdialog", { name: "Excluir pasta" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Excluir pasta" }));

    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem("apamind.v6")!);
        expect(saved.folders).toEqual([{ id: "f1", name: "Trabalho" }]);
        expect(saved.maps.find((entry: { id: string }) => entry.id === "m2").folderId).toBeUndefined();
      },
      { timeout: 3000 },
    );
    // A biblioteca continuou aberta e o filtro voltou para "Todos".
    expect(screen.getByRole("dialog", { name: "Biblioteca" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Abrir mapa Pessoal" })).toBeTruthy();
  });
});
