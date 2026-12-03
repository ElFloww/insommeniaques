export const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", ...o }).format(d);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const day = (d: Date) => cap(fmt(d, { weekday: "long", day: "numeric", month: "long" }));
export const hour = (d: Date) => fmt(d, { hour: "2-digit", minute: "2-digit" });
export const DEFAULT_PLACE = "Parvis de la cathédrale";
