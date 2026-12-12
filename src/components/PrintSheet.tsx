import { useMemo } from "react";
import { createPortal } from "react-dom";
import type { MMap } from "../core/model";
import { printMarkup } from "../storage/export/print";

// Folha de impressão/PDF.
//
// Fica sempre montada e oculta na tela (CSS), como última camada do `<body>`:
// assim o `window.print()` do sistema imprime o mapa, e não a interface. Como o
// conteúdo é gerado e escapado em `printMarkup`, o HTML injetado é o mesmo do
// exportador X.

export function PrintSheet({ map, isDark }: { map: MMap; isDark: boolean }) {
  const markup = useMemo(() => printMarkup(map, isDark), [map, isDark]);
  const sheet = (
    <div
      className="apamind-print-root"
      data-testid="print-sheet"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
  return typeof document === "undefined" ? sheet : createPortal(sheet, document.body);
}
