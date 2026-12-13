import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mkNode } from "../core/model";
import { NodeView, type NodeActions } from "./NodeView";

function actions(): NodeActions {
  return {
    onMouseDown: vi.fn(),
    onClick: vi.fn(),
    onDoubleClick: vi.fn(),
    onContextMenu: vi.fn(),
    onHandleDown: vi.fn(),
    onKeySelect: vi.fn(),
    onDelete: vi.fn(),
    onToggleCollapse: vi.fn(),
    onOpenAttachments: vi.fn(),
    onChangeTitle: vi.fn(),
    onEndEdit: vi.fn(),
    onInlineKeyDown: vi.fn(),
  };
}

function renderNode(node: ReturnType<typeof mkNode>, patch: { hasChildren?: boolean } = {}) {
  return render(
    <NodeView
      node={node}
      isSelected={false}
      isEditing={false}
      isRoot={false}
      minimal={false}
      isDark
      hasChildren={patch.hasChildren ?? false}
      isCollapsed={false}
      cursor="grab"
      actions={actions()}
    />,
  );
}

const attachment = { id: "a1", type: "url" as const, name: "site", path: "https://exemplo.com" };

// Alinhamento do conteúdo (0.9.7): sem ícone, o texto é centralizado; no
// círculo o bloco deixa de ocupar a altura toda para ser centralizado de
// verdade. Com ícone, o cartão continua em linha, com o texto à esquerda.
describe("NodeView: alinhamento", () => {
  it("centraliza o conteúdo do círculo sem ícone, inclusive o anexo", () => {
    renderNode(mkNode("APA", "", 0, 0, 4, "circle", { attachments: [attachment] }));
    const el = screen.getByRole("button", { name: "No: APA" });
    expect(el.className).toContain("flex-col");

    const text = el.querySelector(".min-w-0")!;
    expect(text.className).toContain("text-center");
    expect(text.className).not.toContain("flex-1");

    const chip = el.querySelector('button[title*="anexo"]')!;
    expect(chip.className).toContain("justify-center");
  });

  it("centraliza o cartão sem ícone, que antes ficava alinhado à esquerda", () => {
    renderNode(mkNode("APAMIND", "", 0, 0, 8, "hex", { attachments: [attachment] }));
    const el = screen.getByRole("button", { name: "No: APAMIND" });
    const text = el.querySelector(".min-w-0")!;
    expect(text.className).toContain("text-center");
    expect(text.className).toContain("flex-1");
    expect(el.querySelector('button[title*="anexo"]')!.className).toContain("justify-center");
  });

  it("mantém o cartão com ícone alinhado à esquerda", () => {
    renderNode(mkNode("Receber", "", 0, 0, 4, "card", { icon: "📥" }));
    const text = screen.getByRole("button", { name: "No: Receber" }).querySelector(".min-w-0")!;
    expect(text.className).not.toContain("text-center");
  });

  it("centraliza o círculo mesmo com ícone", () => {
    renderNode(mkNode("Web", "", 0, 0, 2, "circle", { icon: "⭐" }));
    const text = screen.getByRole("button", { name: "No: Web" }).querySelector(".min-w-0")!;
    expect(text.className).toContain("text-center");
    expect(text.className).not.toContain("flex-1");
  });

  it("continua selecionando e excluindo pelo teclado", () => {
    const handlers = actions();
    render(
      <NodeView
        node={mkNode("Nó", "", 0, 0, 0)}
        isSelected={false}
        isEditing={false}
        isRoot={false}
        minimal={false}
        isDark
        hasChildren={false}
        isCollapsed={false}
        cursor="grab"
        actions={handlers}
      />,
    );
    const el = screen.getByRole("button", { name: "No: Nó" });
    fireEvent.keyDown(el, { key: " " });
    fireEvent.keyDown(el, { key: "Delete" });
    expect(handlers.onKeySelect).toHaveBeenCalledWith(expect.any(String));
    expect(handlers.onDelete).toHaveBeenCalledTimes(1);
  });
});
