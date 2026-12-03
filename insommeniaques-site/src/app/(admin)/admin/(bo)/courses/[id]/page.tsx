import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { distances, ENTRY } from "@/lib/activity";
import { db } from "@/lib/db";
import { day, fmt } from "@/lib/format";
import { can } from "@/lib/roles";
import { ActionForm } from "../../../ActionForm";
import { deleteMessage, deleteRace, postMessage, saveEntry, saveRace } from "../../../activity-actions";
import { Avatar, PageHead } from "../../../ui";
import { RaceFields } from "../RaceFields";

export default async function RacePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const person = { select: { firstName: true, lastName: true, photo: true } };
  const race = await db.race.findUnique({ where: { id: (await params).id }, include: { entries: { include: { user: person } }, messages: { include: { user: person }, orderBy: { createdAt: "asc" } } } });
  if (!race) notFound();
  const manage = can(me.role, "courses");
  const people = manage ? await db.user.findMany({ orderBy: { firstName: "asc" } }) : [];
  const mine = race.entries.find((e) => e.userId === me.id);
  const list = distances(race.distances);
  const fields = (current?: typeof mine) => (
    <>
      <input type="hidden" name="raceId" value={race.id} />
      <label>Réponse<select name="status" defaultValue={current?.status ?? ""} required><option value="" disabled>Choisir…</option>{Object.entries(ENTRY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}{current && <option value="RETIRER">Retirer de la liste</option>}</select></label>
      <label>Distance<select name="distance" defaultValue={current?.distance ?? ""}><option value="">Pas encore décidé</option>{list.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
      <button className="btn">Enregistrer</button>
    </>
  );
  return (
    <>
      <p><Link href="/admin/courses">← Toutes les courses</Link></p>
      <PageHead title={race.name} sub={`${day(race.date)} · ${race.place} · ${list.join(", ")}`}>{race.link && <a className="btn btn--ghost" href={race.link} target="_blank" rel="noopener noreferrer">Site de la course ↗</a>}</PageHead>
      {(race.image || race.description) && <section className="card">{race.image && <img className="banner" src={race.image} alt="" />}{race.description && <p className="pre" style={{ marginBottom: 0 }}>{race.description}</p>}</section>}
      <section className="card">
        <h2>J'y vais ?</h2>
        <ActionForm key={`${mine?.status}-${mine?.distance}`} action={saveEntry}>{fields(mine)}</ActionForm>
        {manage && (
          <details>
            <summary>Inscrire quelqu'un d'autre</summary>
            <ActionForm action={saveEntry} reset><label>Personne<select name="userId" required defaultValue=""><option value="" disabled>Choisir…</option>{people.filter((p) => p.id !== me.id).map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}</select></label>{fields()}</ActionForm>
          </details>
        )}
      </section>
      <div className="cols">
        <section className="card">
          <h2>Qui y va ({race.entries.length})</h2>
          {!race.entries.length && <p className="muted">Personne pour le moment.</p>}
          <ul className="list">
            {[...race.entries].sort((a, b) => b.status.localeCompare(a.status)).map((e) => (
              <li className="head" key={e.userId}><span className="who"><Avatar u={e.user} /><b>{e.user.firstName} {e.user.lastName}</b></span><span><span className={`tag ${e.status === "PARTICIPE" ? "tag--ok" : "tag--wait"}`}>{ENTRY[e.status as keyof typeof ENTRY]}</span> {e.distance && <span className="tag tag--grey">{e.distance}</span>}</span></li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Échanges</h2>
          {!race.messages.length && <p className="muted">Covoiturage, objectif, inscription groupée : lance la discussion.</p>}
          <ul className="list" style={{ marginBottom: 14 }}>
            {race.messages.map((m) => (
              <li key={m.id}>
                <div className="head"><b>{m.user.firstName} {m.user.lastName}</b><span className="muted">{fmt(m.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
                <div className="pre">{m.text}</div>
                {(manage || m.userId === me.id) && <ActionForm action={deleteMessage} confirm="Supprimer ce message ?"><input type="hidden" name="id" value={m.id} /><button className="linkbtn">Supprimer</button></ActionForm>}
              </li>
            ))}
          </ul>
          <ActionForm action={postMessage} className="stack" reset><input type="hidden" name="raceId" value={race.id} /><textarea name="text" rows={3} required maxLength={800} aria-label="Ton message" placeholder="Ton message…" /><div><button className="btn">Envoyer</button></div></ActionForm>
        </section>
      </div>
      {manage && (
        <section className="card" style={{ marginTop: 18 }}>
          <details>
            <summary>Modifier ou supprimer la course</summary>
            <ActionForm action={saveRace} className="fields"><RaceFields race={race} /><div className="wide actions"><button className="btn">Enregistrer</button></div></ActionForm>
            <ActionForm action={deleteRace} confirm="Supprimer définitivement cette course, les réponses et les messages ?"><input type="hidden" name="id" value={race.id} /><button className="btn btn--danger">Supprimer la course</button></ActionForm>
          </details>
        </section>
      )}
    </>
  );
}
