import { db } from "@/lib/db";
import { eventName } from "@/lib/themes";
import { calendar } from "@/lib/core.mjs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const run = await db.run.findUnique({ where: { id: (await params).id } });
  if (!run || run.cancelled) return new Response("Introuvable", { status: 404 });
  const ics = calendar([{ ...run, title: eventName(run) }]);
  return new Response(ics, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="sortie-insommeniaques.ics"' } });
}
