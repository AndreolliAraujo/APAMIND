// Classes semânticas do ApaMind.
//
// Toda decisão de superfície, campo, botão e diálogo passa por aqui. Antes destes
// tokens as mesmas combinações de Tailwind apareciam dezenas de vezes em App.tsx
// e nos componentes, e um ajuste visual exigia "procurar e substituir" em 3.900
// linhas. As strings são idênticas às que já existiam: a extração não muda nada
// visualmente.

export type VisualMode = boolean; // true = escuro

/** Painel de vidro da sidebar, do cabeçalho e do inspetor. */
export function panelClass(dark: VisualMode): string {
  return dark ? "border-white/10 bg-white/[.04] backdrop-blur-2xl" : "border-black/8 bg-white/70 backdrop-blur-2xl";
}

/** Campo de formulário (input/textarea) sobre painel ou diálogo. */
export function fieldClass(dark: VisualMode): string {
  return dark ? "border-white/10 bg-white/5 text-white" : "border-black/10 bg-white text-slate-900";
}

/** Botão neutro com borda (ações secundárias). */
export function buttonClass(dark: VisualMode): string {
  return dark
    ? "border-white/10 bg-white/5 hover:bg-white/10 text-slate-200"
    : "border-black/10 bg-white hover:bg-slate-50 text-slate-700";
}

/** Superfície de diálogo modal. */
export function dialogClass(dark: VisualMode): string {
  return dark ? "border-white/10 bg-[#0e111d] text-slate-100" : "border-black/10 bg-white text-slate-900";
}

/** Texto auxiliar/legenda. */
export function mutedClass(dark: VisualMode): string {
  return dark ? "text-slate-400" : "text-slate-500";
}

/** Texto muito discreto (contadores, rodapés). */
export function faintClass(dark: VisualMode): string {
  return dark ? "text-slate-600" : "text-slate-400";
}

export function dividerClass(dark: VisualMode): string {
  return dark ? "bg-white/10" : "bg-black/10";
}

/** Fundo do overlay atrás de um diálogo. */
export const modalBackdropClass =
  "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4";

/** Botão primário (gradiente da marca). */
export const primaryButtonClass =
  "rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 font-semibold text-white shadow shadow-indigo-500/25 transition hover:opacity-90";

/** Botão de perigo (excluir). */
export const dangerButtonClass =
  "rounded-xl border border-rose-500/30 text-rose-400 transition hover:bg-rose-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40";
