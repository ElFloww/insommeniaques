import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { can } from "@/lib/roles";
import { STATUS, tally, VOTES } from "@/lib/votes";
import { ActionForm } from "../../../ActionForm";
import { decide, vote } from "../../../actions";

export default async function One({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("candidatures");
  const a = await db.application.findUnique({ where: { id: (await params).id }, include: { votes: { include: { user: { select: { firstName: true, lastName: true } } }, orderBy: { updatedAt: "desc" } } } });
  if (!a) notFound();
  const mine = a.votes.find((v) => v.userId === me.id);
  const open = a.status === "EN_ATTENTE";
  return (
    <>
      <p><Link href="/admin/candidatures">← Toutes les candidatures</Link></p>
      <h1>{a.firstName} {a.lastName}</h1>
      <section className="card">
        <p><span className="tag">{STATUS[a.status as keyof typeof STATUS]}</span> <span className="muted">Reçue le {day(a.createdAt).toLowerCase()}</span></p>
        <p><a href={`mailto:${a.email}`}>{a.email}</a>{a.phone && ` · ${a.phone}`}</p>
        <p className="pre">{a.message}</p>
      </section>
      <section className="card">
        <h2>Avis</h2>
        <p className="muted">{tally(a.votes)}</p>
        {open ? (
          <ActionForm action={vote}>
            <input type="hidden" name="id" value={a.id} />
            <label>Mon avis<select name="value" defaultValue={mine?.value ?? ""} required><option value="" disabled>Choisir…</option>{Object.entries(VOTES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label style={{ flexBasis: 320 }}>Commentaire (facultatif)<input name="comment" defaultValue={mine?.comment} maxLength={1000} /></label>
            <button className="btn">{mine ? "Modifier mon avis" : "Voter"}</button>
          </ActionForm>
        ) : <p className="muted">Le vote est clos.</p>}
        <ul className="list">
          {a.votes.map((v) => (
            <li key={v.userId}><b>{v.user.firstName} {v.user.lastName}</b> · {VOTES[v.value as keyof typeof VOTES]}{v.comment && <div className="pre">{v.comment}</div>}</li>
          ))}
        </ul>
      </section>
      {can(me.role, "decider") && (
        <section className="card">
          <h2>Décision</h2>
          <p className="muted">La décision n'envoie aucun message : préviens la personne par e-mail.</p>
          <ActionForm action={decide}>
            <input type="hidden" name="id" value={a.id} />
            {open ? (
              <>
                <button className="btn" name="status" value="ACCEPTEE">Accepter</button>
                <button className="btn btn--ghost" name="status" value="REFUSEE">Refuser</button>
              </>
            ) : <button className="btn btn--ghost" name="status" value="EN_ATTENTE">Rouvrir le vote</button>}
          </ActionForm>
          <ActionForm action={decide} confirm="Supprimer définitivement cette candidature et ses votes ?">
            <input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value="SUPPRIMER" />
            <button className="btn btn--danger">Supprimer la candidature</button>
          </ActionForm>
        </section>
      )}
    </>
  );
}
