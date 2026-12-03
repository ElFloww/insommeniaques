import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { distances } from "@/lib/activity";
import { parisDate, parisDay } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { can } from "@/lib/roles";
import { PageHead } from "../../ui";

export default async function Races({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const me = await requireUser();
  const past = (await searchParams).vue === "passees";
  const today = parisDate(parisDay(new Date()), "00:00")!;
  const races = await db.race.findMany({ where: { date: past ? { lt: today } : { gte: today } }, include: { entries: true, _count: { select: { messages: true } } }, orderBy: { date: past ? "desc" : "asc" } });
  return (
    <>
      <PageHead title="Courses" sub="Les courses des environs. Dis si tu y vas, et organisez-vous.">
        {can(me.role, "courses") && <Link className="btn" href="/admin/courses/nouvelle">+ Ajouter une course</Link>}
      </PageHead>
      <nav className="tabs" aria-label="Filtrer"><Link href="/admin/courses" aria-current={past ? undefined : "page"}>À venir</Link><Link href="/admin/courses?vue=passees" aria-current={past ? "page" : undefined}>Passées</Link></nav>
      {!races.length && <section className="card"><p className="muted">Aucune course dans cette liste.</p></section>}
      <ul className="grid">
        {races.map((r) => {
          const going = r.entries.filter((e) => e.status === "PARTICIPE").length;
          const mine = r.entries.find((e) => e.userId === me.id);
          return (
            <li className="tile" key={r.id}>
              <Link className="racelink" href={`/admin/courses/${r.id}`}>
                {r.image ? <img className="thumb" src={r.image} alt="" loading="lazy" /> : <span className="thumb thumb--empty">{distances(r.distances)[0]}</span>}
                <b>{r.name}</b>
                <span className="muted">{day(r.date)} · {r.place}</span>
              </Link>
              <div className="btns">{distances(r.distances).map((d) => <span className="tag tag--grey" key={d}>{d}</span>)}</div>
              <div className="muted">{going} participe(nt) · {r.entries.length - going} intéressé(s) · {r._count.messages} message(s)</div>
              {mine && <span className="tag tag--ok" style={{ justifySelf: "start" }}>{mine.status === "PARTICIPE" ? "Tu participes" : "Tu es intéressé"}</span>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
