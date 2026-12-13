import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastViewport, dismissAllToasts, dismissToast, toast, toastError } from "./Toast";

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    dismissAllToasts();
  });

  afterEach(() => {
    dismissAllToasts();
    vi.useRealTimers();
  });

  it("mostra o aviso e o remove sozinho depois do tempo", () => {
    render(<ToastViewport isDark />);
    act(() => {
      toast("Arquivo anexado", "success");
    });
    expect(screen.getByText("Arquivo anexado")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3600);
    });
    expect(screen.queryByText("Arquivo anexado")).toBeNull();
  });

  it("erro usa role alert e permanece mais tempo", () => {
    render(<ToastViewport isDark />);
    act(() => {
      toastError("Falha ao importar");
    });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Falha ao importar");

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByRole("alert")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(2600);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("permite dispensar manualmente", () => {
    render(<ToastViewport isDark />);
    let id = 0;
    act(() => {
      id = toast("Aviso qualquer");
    });
    act(() => {
      dismissToast(id);
    });
    expect(screen.queryByText("Aviso qualquer")).toBeNull();
  });
});
