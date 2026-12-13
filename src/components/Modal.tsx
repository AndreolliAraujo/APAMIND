import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Icon } from "./Icon";
import { buttonClass, dialogClass, modalBackdropClass, mutedClass } from "../ui/tokens";

// Primitivo único de diálogo modal do ApaMind.
//
// Antes cada um dos dez diálogos repetia o mesmo overlay, o mesmo cartão e o mesmo
// tratamento de clique; nenhum prendia o foco nem devolvia o foco ao fechar. Aqui
// ficam estas garantias em um só lugar:
// - Escape fecha (e não deixa o evento vazar para atalhos globais);
// - o foco entra no diálogo e fica preso nele (Tab/Shift+Tab em ciclo);
// - ao fechar, o foco volta para o elemento que abriu;
// - clique no fundo fecha; clique no cartão não.

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const WIDTHS: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  "2xl": "max-w-3xl",
  "3xl": "max-w-4xl",
  "4xl": "max-w-5xl",
};

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  isDark: boolean;
  size?: ModalSize;
  role?: "dialog" | "alertdialog";
  headerIcon?: ReactNode;
  headerExtra?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  hideCloseButton?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  isDark,
  size = "md",
  role = "dialog",
  headerIcon,
  headerExtra,
  children,
  footer,
  bodyClassName = "overflow-y-auto custom-scroll p-6",
  hideCloseButton = false,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const sectionRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement;
    const section = sectionRef.current;
    if (section) {
      // Se um filho já pediu o foco (autoFocus), não rouba: só garante que ele
      // está dentro do diálogo.
      const active = document.activeElement;
      if (!active || active === document.body || !section.contains(active)) {
        const first = section.querySelector<HTMLElement>(FOCUSABLE);
        (first ?? section).focus();
      }
    }
    return () => {
      const previous = restoreFocusRef.current;
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  function onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      // Impede que o mesmo Escape chegue ao listener global de atalhos.
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const section = sectionRef.current;
    if (!section) return;
    const focusable = Array.from(section.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) {
      event.preventDefault();
      section.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className={modalBackdropClass}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={sectionRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`flex w-full flex-col overflow-hidden rounded-3xl border shadow-2xl outline-none ${dialogClass(isDark)} ${WIDTHS[size]}`}
        style={{ maxHeight: "85vh" }}
      >
        <header className={`flex items-start gap-3 border-b px-5 py-4 ${isDark ? "border-white/8" : "border-black/8"}`}>
          {headerIcon}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-base font-semibold">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className={`mt-0.5 text-sm ${mutedClass(isDark)}`}>
                {description}
              </p>
            )}
          </div>
          {headerExtra}
          {!hideCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${buttonClass(isDark)}`}
            >
              <Icon name="close" />
            </button>
          )}
        </header>
        <div className={`flex min-h-0 flex-1 flex-col ${bodyClassName}`}>{children}</div>
        {footer && (
          <div
            className={`flex items-center justify-end gap-2 border-t px-5 py-3 ${isDark ? "border-white/8" : "border-black/8"}`}
          >
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  isDark: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmação com a cara do app, no lugar de `window.confirm`. */
export function ConfirmDialog({
  open,
  title,
  message,
  isDark,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      isDark={isDark}
      size="md"
      role="alertdialog"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className={`rounded-xl border px-4 py-2 text-sm ${buttonClass(isDark)}`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              danger
                ? `rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400`
                : "rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
            }
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className={`whitespace-pre-line px-5 py-4 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
        {message}
      </p>
    </Modal>
  );
}

/** Diálogo simples de aviso (substitui `window.alert` quando o texto é longo). */
export function AlertDialog({
  open,
  title,
  message,
  isDark,
  onClose,
  closeLabel = "Entendi",
}: {
  open: boolean;
  title: string;
  message: string;
  isDark: boolean;
  onClose: () => void;
  closeLabel?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      isDark={isDark}
      size="md"
      role="alertdialog"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
        >
          {closeLabel}
        </button>
      }
    >
      <p className={`whitespace-pre-line px-5 py-4 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
        {message}
      </p>
    </Modal>
  );
}
