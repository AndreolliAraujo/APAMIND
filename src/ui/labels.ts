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
  EAP: "EAP do projeto",
  "Fluxo Vertical": "Fluxo vertical",
  "Espinha de Peixe": "Espinha de peixe",
  Livre: "Livre",
  Kanban: "Kanban",
  Timeline: "Linha do tempo",
  Minimalista: "Minimalista",
};

export function templateLabel(name: TemplateName): string {
  return TEMPLATE_LABELS[name] ?? name;
}

export interface TemplateGroup {
  title: string;
  hint: string;
  templates: TemplateName[];
}

// A galeria de criação agrupa pelo desenho da conexão, que é a diferença que o
// usuário percebe na hora de escolher: mapas mentais (curvas) e organogramas /
// fluxos (linhas retas em cotovelo).
//
// Hierárquico e Árvore à esquerda ficam de fora da galeria por serem variações
// diretas de Organograma e Árvore à direita; continuam válidos para mapas
// antigos (`TEMPLATES` em core/model.ts mantém a lista completa).
export const TEMPLATE_GROUPS: TemplateGroup[] = [
  {
    title: "Mapas mentais",
    hint: "conexões em curva",
    templates: ["Modelo A", "Radial", "Livre", "Minimalista", "Kanban", "Timeline", "Espinha de Peixe"],
  },
  {
    title: "Organogramas e fluxos",
    hint: "linhas retas em cotovelo",
    templates: ["Organograma", "EAP", "Fluxo Vertical", "Arvore", "Arvore Direita", "Fluxograma"],
  },
];
