import "server-only";
import { holidayDays } from "./core.mjs";

/** Vacances scolaires de l'académie d'Amiens (zone B), source officielle data.education.gouv.fr. `null` si injoignable. */
export async function schoolHolidays(from: string): Promise<Record<string, string> | null> {
  const query = new URLSearchParams({ where: `location="Amiens" and end_date>=date'${from}'`, order_by: "start_date", limit: "60", select: "description,start_date,end_date,population" });
  try {
    const res = await fetch(`https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?${query}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) });
    return res.ok ? holidayDays((await res.json()).results) : null;
  } catch {
    return null;
  }
}
