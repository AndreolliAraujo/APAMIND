import type { TemplateName } from "../core/model";

// Nomes de exibição dos modelos. O valor gravado no mapa continua sendo o nome
// histórico (sem acento) para não invalidar dados; só a interface fica correta.
export const TEMPLATE_LABELS: Record<TemplateName, string> = {
  "Modelo A": "Modelo A",
  Radial: "Radial",
  Hierarquico: "Hierárquico",
  Fluxograma: "Fluxograma",
  Arvore: "Árvore",
  "Arvore Direita": "Árvore à direita",
  "Arvore Esquerda": "Árvore à esquerda",
  Organograma: "Organograma",
  "Espinha de Peixe": "Espinha de peixe",
  Livre: "Livre",
  Kanban: "Kanban",
  Timeline: "Linha do tempo",
  Minimalista: "Minimalista",
};

export function templateLabel(name: TemplateName): string {
  return TEMPLATE_LABELS[name] ?? name;
}
