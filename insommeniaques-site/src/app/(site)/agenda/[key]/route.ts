import { calendar } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { can } from "@/lib/roles";
import { eventName } from "@/lib/themes";

export const dynamic = "force-dynamic";

/** Agenda personnel d'un encadrant. Les agendas ne savent pas se connecter : la clé secrète du lien fait foi. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const user = await db.user.findUnique({ where: { calendarKey: (await params).key } });
  if (!user || !can(user.role, "encadrement")) return new Response("Introuvable", { status: 404 });
  const slots = await db.coaching.findMany({ where: { userId: user.id, run: { startsAt: { gte: new Date(Date.now() - 90 * 86400000) } } }, include: { run: true }, orderBy: { run: { startsAt: "asc" } } });
  const events = slots.map(({ pace, run }) => ({ ...run, id: `encadrement-${run.id}`, title: [`Encadrement ${pace}`, eventName(run)].filter(Boolean).join(" · ") }));
  return new Response(calendar(events, new Date(), "Mes encadrements"), { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, no-store" } });
}
