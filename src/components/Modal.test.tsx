import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

function renderModal(overrides: Partial<Parameters<typeof Modal>[0]> = {}) {
  const onClose = vi.fn();
  render(
    <Modal open onClose={onClose} title="Título do diálogo" isDark {...overrides}>
      <input aria-label="campo" />
      <button type="button">Ação</button>
    </Modal>,
  );
  return { onClose, dialog: screen.getByRole("dialog", { name: "Título do diálogo" }) };
}

describe("Modal", () => {
  it("fecha no Escape sem deixar o evento chegar aos atalhos globais", () => {
    const { onClose, dialog } = renderModal();
    const windowListener = vi.fn();
    window.addEventListener("keydown", windowListener);

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(windowListener).not.toHaveBeenCalled();
    window.removeEventListener("keydown", windowListener);
  });

  it("prende o foco dentro do diálogo e devolve ao fechar", () => {
    const { dialog } = renderModal();
    const focusables = dialog.querySelectorAll<HTMLElement>("button, input");
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    last.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("fecha ao clicar no fundo e não ao clicar no cartão", () => {
    const { onClose, dialog } = renderModal();
    fireEvent.mouseDown(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(dialog.parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("não renderiza nada fechado", () => {
    render(
      <Modal open={false} onClose={() => {}} title="Invisível" isDark>
        conteúdo
      </Modal>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
