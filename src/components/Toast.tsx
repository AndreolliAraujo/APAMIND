import { useSyncExternalStore } from "react";
import { Icon } from "./Icon";

// Avisos rápidos do app, no lugar de `window.alert`.
//
// O estado vive fora do React (store de módulo) porque os avisos também nascem
// em código assíncrono, fora de componentes. `useSyncExternalStore` mantém a
// viewport em sincronia sem Context nem provider.

export type ToastKind = "info" | "success" | "error";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

const DURATIONS: Record<ToastKind, number> = { info: 4000, success: 3500, error: 6500 };

let items: ToastItem[] = [];
let sequence = 0;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return items;
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return;
  items = next;
  emit();
}

export function dismissAllToasts() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  if (items.length === 0) return;
  items = [];
  emit();
}

export function toast(message: string, kind: ToastKind = "info", duration = DURATIONS[kind]): number {
  const id = ++sequence;
  items = [...items, { id, kind, message }];
  emit();
  if (duration > 0) {
    timers.set(
      id,
      setTimeout(() => dismissToast(id), duration),
    );
  }
  return id;
}

export const toastInfo = (message: string) => toast(message, "info");
export const toastSuccess = (message: string) => toast(message, "success");
export const toastError = (message: string) => toast(message, "error");

const STYLES: Record<ToastKind, { icon: "check" | "close" | "sparkles"; accent: string }> = {
  info: { icon: "sparkles", accent: "text-indigo-300" },
  success: { icon: "check", accent: "text-emerald-300" },
  error: { icon: "close", accent: "text-rose-300" },
};

export function ToastViewport({ isDark }: { isDark: boolean }) {
  const list = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  if (list.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
    >
      {list.map((item) => {
        const style = STYLES[item.kind];
        return (
          <div
            key={item.id}
            role={item.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl ${
              isDark ? "border-white/10 bg-[#0e111d] text-slate-100" : "border-black/10 bg-white text-slate-800"
            }`}
          >
            <span className={`mt-0.5 shrink-0 ${style.accent}`}>
              <Icon name={style.icon} size={18} />
            </span>
            <p className="min-w-0 flex-1 whitespace-pre-line leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dispensar aviso"
              className={`shrink-0 rounded-md p-1 transition ${isDark ? "text-slate-500 hover:text-slate-200" : "text-slate-400 hover:text-slate-700"}`}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
