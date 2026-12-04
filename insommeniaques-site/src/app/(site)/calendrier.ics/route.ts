import { db } from "@/lib/db";
import { eventName } from "@/lib/themes";
import { calendar } from "@/lib/core.mjs";

export const dynamic = "force-dynamic";

/** Calendrier auquel on s'abonne : l'agenda le relit régulièrement. Les 90 derniers jours restent visibles. */
export async function GET() {
  const runs = await db.run.findMany({ where: { startsAt: { gte: new Date(Date.now() - 90 * 86400000) } }, orderBy: { startsAt: "asc" } });
  return new Response(calendar(runs.map((r) => ({ ...r, title: eventName(r) }))), { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "no-cache" } });
}
