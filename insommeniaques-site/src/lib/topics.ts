import { can, type Right } from "./roles";

/** Sujets de notification : chacun choisit ceux qu'il reçoit, parmi ceux que son rôle permet. */
export const TOPICS = {
  sorties: { label: "Sorties : ajout, modification, annulation, alerte", right: "encadrement" },
  encadrement: { label: "Inscriptions et retraits des encadrants", right: "encadrement" },
  courses: { label: "Courses : nouvelles courses, participations, messages", right: null },
  sondages: { label: "Nouveaux sondages", right: "sondages" },
  candidatures: { label: "Candidatures de bénévoles", right: "candidatures" },
} as const satisfies Record<string, { label: string; right: Right | null }>;
export type Topic = keyof typeof TOPICS;

export const topicsFor = (role: string) => (Object.keys(TOPICS) as Topic[]).filter((t) => { const { right } = TOPICS[t]; return !right || can(role, right); });
