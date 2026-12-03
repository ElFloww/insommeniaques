import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { COACHES_PER_GROUP, coverage, dayStart } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { day, hour } from "@/lib/format";
import { eventName, ThemeIcon } from "@/lib/themes";
import { ActionForm } from "../../ActionForm";
import { saveCoaching } from "../../activity-actions";
import { Avatar, PageHead } from "../../ui";

export default async function Coaching({ searchParams }: { searchParams: Promise<{ sortie?: string }> }) {
  const me = await requireUser("encadrement");
  const asked = (await searchParams).sortie;
  const runs = await db.run.findMany({ where: { cancelled: false, startsAt: { gte: dayStart() } }, orderBy: { startsAt: "asc" }, take: 8 });
  const run = runs.find((r) => r.id === asked) ?? runs[0];
  if (!run) return <><PageHead title="Encadrement" /><section className="card"><p className="muted">Aucune sortie à venir. L'encadrement s'ouvre dès qu'une sortie est déclarée.</p></section></>;
  const answers = await db.coaching.findMany({ where: { runId: run.id }, include: { user: { select: { firstName: true, lastName: true, photo: true } } } });
  const mine = answers.find((a) => a.userId === me.id);

  return (
    <>
      <PageHead title="Encadrement" sub="Choisis ton groupe d'allure. Chacun ne s'inscrit que pour soi." />
      <nav className="tabs" aria-label="Choisir la sortie">
        {runs.map((r) => <Link key={r.id} href={`/admin/encadrement?sortie=${r.id}`} aria-current={r.id === run.id ? "page" : undefined}>{day(r.startsAt)}</Link>)}
      </nav>
      <section className="card">
        <div className="who"><ThemeIcon theme={run.theme} /><div><h2 style={{ margin: 0 }}>{day(run.startsAt)}, {hour(run.startsAt)}</h2><span className="muted">{[run.place, eventName(run), mine ? `tu es inscrit dans le groupe ${mine.pace}` : "tu n'es pas inscrit"].filter(Boolean).join(" · ")}</span></div></div>
      </section>
      <div className="paces">
        {coverage(answers).map((g) => {
          const here = mine?.pace === g.pace;
          return (
            <section className={`card pace${here ? " pace--mine" : ""}`} key={g.pace}>
              <h2>{g.pace} <span className={`tag ${g.missing ? "tag--wait" : "tag--ok"}`}>{g.people.length} / {COACHES_PER_GROUP}</span></h2>
              <ul className="pace__people">
                {!g.people.length && <li className="muted">Personne</li>}
                {g.people.map((a) => <li className="who" key={a.userId}><Avatar u={a.user} /><span>{a.user.firstName} {a.user.lastName}</span></li>)}
              </ul>
              <ActionForm key={`${run.id}-${mine?.pace}`} action={saveCoaching} className="stack">
                <input type="hidden" name="runId" value={run.id} />
                <button className={`btn${here ? " btn--danger" : ""}`} name="pace" value={here ? "" : g.pace}>{here ? "Me retirer" : mine ? "Passer dans ce groupe" : "Je m'inscris"}</button>
              </ActionForm>
            </section>
          );
        })}
      </div>
    </>
  );
}
