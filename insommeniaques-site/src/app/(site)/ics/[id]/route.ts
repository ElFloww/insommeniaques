import { db } from "@/lib/db";
import { eventName } from "@/lib/themes";
import { RUN_MINUTES } from "@/lib/core.mjs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const run = await db.run.findUnique({ where: { id: (await params).id } });
  if (!run || run.cancelled) return new Response("Introuvable", { status: 404 });
  const t = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const esc = (s: string) => s.replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Les Insommeniaques//Sorties//FR", "BEGIN:VEVENT", `UID:${run.id}@insommeniaques`, `DTSTAMP:${t(new Date())}`,
    `DTSTART:${t(run.startsAt)}`, `DTEND:${t(new Date(run.startsAt.getTime() + RUN_MINUTES * 60000))}`, `SUMMARY:${esc(["Sortie Les Insommeniaques", eventName(run)].filter(Boolean).join(" · "))}`, `LOCATION:${esc(run.place)}\\, Amiens`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new Response(ics, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="sortie-insommeniaques.ics"' } });
}
