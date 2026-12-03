export const STATUS = { EN_ATTENTE: "En attente", ACCEPTEE: "Acceptée", REFUSEE: "Refusée" } as const;
export const VOTES = { POUR: "Pour", CONTRE: "Contre", NEUTRE: "Sans avis tranché" } as const;
export const tally = (votes: { value: string }[]) => Object.entries(VOTES).map(([k, v]) => `${v} : ${votes.filter((x) => x.value === k).length}`).join(" · ");
