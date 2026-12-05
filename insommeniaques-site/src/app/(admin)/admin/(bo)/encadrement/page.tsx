import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { COACHES_PER_GROUP, coverage, dayStart } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { day, hour } from "@/lib/format";
import { eventName, ThemeIcon } from "@/lib/themes";
import { ActionForm } from "../../ActionForm";
import { renewCalendar, saveCoaching } from "../../activity-actions";
import { Avatar, PageHead } from "../../ui";

/** Lien d'abonnement : l'agenda du téléphone affiche les créneaux et suit les changements. */
async function MyCalendar({ id }: { id: string }) {
  await db.user.updateMany({ where: { id, calendarKey: null }, data: { calendarKey: randomBytes(24).toString("base64url") } });
  const { calendarKey } = await db.user.findUniqueOrThrow({ where: { id }, select: { calendarKey: true } });
  const site = process.env.SITE_URL?.replace(/\/$/, "") || `http://${(await headers()).get("host")}`;
  const url = `${site}/agenda/${calendarKey}`;
  return (
    <section className="card">
      <h2>Mes créneaux dans mon agenda</h2>
      <p><a className="btn" href={url.replace(/^https?:/, "webcal:")}>Ajouter à mon agenda</a></p>
      <label>Pour Google Agenda, copie cette adresse dans « Ajouter un agenda à partir de l'URL »<input readOnly value={url} /></label>
      <p className="muted" style={{ marginTop: 10 }}>Ce lien est personnel : ne le partage pas.</p>
      <ActionForm action={renewCalendar} confirm="L'ancien lien ne fonctionnera plus. Continuer ?"><button className="btn btn--ghost">Changer de lien</button></ActionForm>
    </section>
  );
}

export default async function Coaching({ searchParams }: { searchParams: Promise<{ sortie?: string }> }) {
  const me = await requireUser("encadrement");
  const asked = (await searchParams).sortie;
  const runs = await db.run.findMany({ where: { cancelled: false, startsAt: { gte: dayStart() } }, orderBy: { startsAt: "asc" }, take: 8 });
  const run = runs.find((r) => r.id === asked) ?? runs[0];
  if (!run) return <><PageHead title="Encadrement" /><section className="card"><p className="muted">Aucune sortie à venir. L'encadrement s'ouvre dès qu'une sortie est déclarée.</p></section><MyCalendar id={me.id} /></>;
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
      <MyCalendar id={me.id} />
    </>
  );
}
