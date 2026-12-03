export const ENTRY = { PARTICIPE: "Participe", INTERESSE: "Intéressé" } as const;
export const DISTANCES = ["5 km", "10 km", "Semi-marathon", "Marathon", "Trail"];
export const distances = (s: string) => s.split(";").map((d) => d.trim()).filter(Boolean);
