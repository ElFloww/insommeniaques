export const ROLES = {
  ADMIN: "Administrateur",
  BUREAU: "Bureau",
  BENEVOLE: "Bénévole",
  MEMBRE: "Membre",
} as const;
const RIGHTS = {
  sorties: ["ADMIN", "BUREAU"],
  courses: ["ADMIN", "BUREAU"], // déclarer les courses ; tous les comptes peuvent y répondre
  encadrement: ["ADMIN", "BUREAU", "BENEVOLE"],
  sondages: ["ADMIN", "BUREAU", "BENEVOLE"], // répondre
  sonder: ["ADMIN", "BUREAU"], // créer, clore, supprimer
  medias: ["ADMIN", "BUREAU"],
  membres: ["ADMIN"], // créer, modifier, inviter
  annuaire: ["ADMIN", "BUREAU", "BENEVOLE"],
  candidatures: ["ADMIN", "BUREAU", "BENEVOLE"], // consulter et voter
  decider: ["ADMIN", "BUREAU"], // accepter, refuser, supprimer
} as const;
export type Right = keyof typeof RIGHTS;
export const can = (role: string, right: Right) => (RIGHTS[right] as readonly string[]).includes(role);
