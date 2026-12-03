import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { dayStart, parisDay, publicHolidays } from "@/lib/core.mjs";
import { schoolHolidays } from "@/lib/holidays";
import { eventName, ThemeIcon } from "@/lib/themes";
import { Calendar } from "./Calendar";
import { EventFields } from "./EventFields";
import { db } from "@/lib/db";
import { day, DEFAULT_PLACE, hour } from "@/lib/format";
import { ActionForm } from "../../ActionForm";
import { addRuns, updateRun } from "../../actions";
import { PageHead } from "../../ui";

const OFF = "Pas de run";

export default async function Runs({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await requireUser("sorties");
  const past = (await searchParams).vue === "passees";
  const limit = dayStart();
  const runs = await db.run.findMany({ where: { startsAt: past ? { lt: limit } : { gte: limit } }, orderBy: { startsAt: past ? "desc" : "asc" }, take: 100 });
  const today = parisDay(new Date()), year = Number(today.slice(0, 4));
  const holidays = past ? {} : await schoolHolidays(`${today.slice(0, 7)}-01`);
  const declared = past ? {} : Object.fromEntries((await db.run.findMany({ where: { startsAt: { gte: new Date(`${today.slice(0, 7)}-01T00:00:00Z`) } } })).map((r) => [parisDay(r.startsAt), r.cancelled ? OFF : hour(r.startsAt)]));
  return (
    <>
      <PageHead title="Sorties" sub="Ce qui est déclaré ici s'affiche sur le site." />
      <nav className="tabs" aria-label="Filtrer">
        <Link href="/admin/sorties" aria-current={past ? undefined : "page"}>À venir</Link>
        <Link href="/admin/sorties?vue=passees" aria-current={past ? "page" : undefined}>Passées</Link>
      </nav>
      {!past && (
      <section className="card">
        <h2>Déclarer une sortie</h2>
        {holidays === null && <p className="msg msg--err">Le calendrier des vacances scolaires est injoignable pour le moment : les cases ne les montrent pas.</p>}
        <ActionForm action={addRuns} className="runform" reset>
          <Calendar today={today} holidays={holidays ?? {}} publics={{ ...publicHolidays(year), ...publicHolidays(year + 1) }} runs={declared} />
          <div className="stack">
            <div className="fields">
              <label>Heure<input type="time" name="time" defaultValue="19:00" required /></label>
              <label>Lieu de départ<input name="place" defaultValue={DEFAULT_PLACE} /></label>
              <label className="wide">Précision ou motif <small>facultatif, ex. « Fêtes de fin d'année »</small><input name="note" maxLength={200} /></label>
            </div>
            <EventFields />
            <div className="btns"><button className="btn" name="kind" value="run">Déclarer les sorties choisies</button><button className="btn btn--stop" name="kind" value="off">Annoncer : pas de run ces jours-là</button></div>
            <p className="muted">« Pas de run » s'affiche en rouge en haut du site jusqu'au soir de la date, à partir d'un mois avant.</p>
          </div>
        </ActionForm>
      </section>
      )}
      <section className="card">
        <h2>{past ? "Sorties passées" : "À venir"} ({runs.length})</h2>
        {!runs.length && <p className="muted">{past ? "Aucune sortie passée." : "Aucune sortie déclarée : le site affiche « Bientôt annoncée »."}</p>}
        <ul className="list">
          {runs.map((r) => (
            <li key={r.id}>
              <div className="head">
                <div className="who"><ThemeIcon theme={r.theme} /><div><b>{day(r.startsAt)}, {hour(r.startsAt)}</b> · {r.place} {r.cancelled ? <span className="tag tag--off">Pas de run</span> : r.alert && <span className="tag tag--wait">Alerte : {r.alert}</span>}{(eventName(r) || r.note) && <div className="muted">{[eventName(r), r.note].filter(Boolean).join(" · ")}</div>}</div></div>
                {!past && <ActionForm action={updateRun}>
                  <input type="hidden" name="id" value={r.id} />
                  {!r.cancelled && <input name="note" placeholder="Motif (facultatif)" aria-label="Motif d'annulation" style={{ width: 190 }} />}
                  <button className="btn btn--ghost" name="intent" value="toggle">{r.cancelled ? "Rétablir" : "Annuler ce run"}</button>
                </ActionForm>}
              </div>
              {!past && !r.cancelled && (
                <details>
                  <summary>{r.alert ? "Modifier l'alerte" : "Signaler un problème"}</summary>
                  <ActionForm key={r.alert} action={updateRun}>
                    <input type="hidden" name="id" value={r.id} />
                    <label>Message affiché en haut du site <small>vide pour retirer l'alerte</small><input name="alert" defaultValue={r.alert} maxLength={200} placeholder="Verglas : départ maintenu, soyez prudents" /></label>
                    <button className="btn" name="intent" value="alert">Publier</button>
                  </ActionForm>
                </details>
              )}
              <details>
                <summary>{past ? "Gérer" : "Modifier"}</summary>
                {!past && <ActionForm action={updateRun}>
                  <input type="hidden" name="id" value={r.id} />
                  <label>Date<input type="date" name="date" defaultValue={parisDay(r.startsAt)} required /></label>
                  <label>Heure<input type="time" name="time" defaultValue={hour(r.startsAt)} required /></label>
                  <label>Lieu<input name="place" defaultValue={r.place} /></label>
                  <label>Précision<input name="note" defaultValue={r.note} /></label>
                  <EventFields theme={r.theme} title={r.eventTitle} />
                  <button className="btn" name="intent" value="save">Enregistrer</button>
                </ActionForm>}
                <ActionForm action={updateRun} confirm="Supprimer définitivement cette sortie ?">
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="intent" value="delete" />
                  <button className="btn btn--danger">Supprimer</button>
                </ActionForm>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
