import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { can } from "@/lib/roles";
import { ActionForm } from "../../ActionForm";
import { answerPoll, createPoll, managePoll } from "../../activity-actions";
import { PageHead } from "../../ui";

export default async function Polls() {
  const me = await requireUser("sondages");
  const manage = can(me.role, "sonder");
  const polls = await db.poll.findMany({ include: { options: { orderBy: { rank: "asc" }, include: { answers: { include: { user: { select: { firstName: true, lastName: true } } } } } } }, orderBy: [{ closed: "asc" }, { createdAt: "desc" }] });
  return (
    <>
      <PageHead title="Sondages" sub="Les réponses sont nominatives : tout le monde voit qui a répondu quoi." />
      {manage && (
        <section className="card">
          <details>
            <summary>Nouveau sondage</summary>
            <ActionForm action={createPoll} className="stack" reset>
              <label>Question<input name="question" required maxLength={200} placeholder="Qui vient au pot de fin d'année ?" /></label>
              <label>Réponses possibles <small>une par ligne</small><textarea name="options" rows={4} required placeholder={"Oui\nNon\nPeut-être"} /></label>
              <label className="check"><input type="checkbox" name="multiple" />Plusieurs réponses possibles</label>
              <div><button className="btn">Ouvrir le sondage</button></div>
            </ActionForm>
          </details>
        </section>
      )}
      {!polls.length && <section className="card"><p className="muted">Aucun sondage pour le moment. Pour savoir qui encadre, va dans « Encadrement ».</p></section>}
      {polls.map((p) => {
        const voters = new Set(p.options.flatMap((o) => o.answers.map((a) => a.userId)));
        return (
          <section className="card" key={p.id}>
            <div className="head"><h2 style={{ margin: 0 }}>{p.question}</h2><span className={`tag ${p.closed ? "tag--grey" : voters.has(me.id) ? "tag--ok" : "tag--wait"}`}>{p.closed ? "Clos" : voters.has(me.id) ? "Tu as répondu" : "À répondre"}</span></div>
            <p className="muted">Ouvert le {day(p.createdAt).toLowerCase()} · {voters.size} réponse(s){p.multiple && " · plusieurs choix possibles"}</p>
            <ActionForm key={[...voters].join()} action={answerPoll} className="stack">
              <input type="hidden" name="id" value={p.id} />
              {p.options.map((o) => (
                <div className="option" key={o.id}>
                  <label className="check"><input type={p.multiple ? "checkbox" : "radio"} name="option" value={o.id} defaultChecked={o.answers.some((a) => a.userId === me.id)} disabled={p.closed} />{o.label}<b>{o.answers.length}</b></label>
                  <span className="bar" aria-hidden="true"><i style={{ width: `${voters.size ? (o.answers.length / voters.size) * 100 : 0}%` }} /></span>
                  {o.answers.length > 0 && <span className="muted">{o.answers.map((a) => `${a.user.firstName} ${a.user.lastName}`).join(", ")}</span>}
                </div>
              ))}
              {!p.closed && <div><button className="btn">Répondre</button></div>}
            </ActionForm>
            {manage && (
              <div className="btns" style={{ marginTop: 12 }}>
                <ActionForm action={managePoll}><input type="hidden" name="id" value={p.id} /><button className="btn btn--ghost btn--small" name="intent" value={p.closed ? "open" : "close"}>{p.closed ? "Rouvrir" : "Clore"}</button></ActionForm>
                <ActionForm action={managePoll} confirm="Supprimer définitivement ce sondage et ses réponses ?"><input type="hidden" name="id" value={p.id} /><button className="btn btn--danger btn--small" name="intent" value="delete">Supprimer</button></ActionForm>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
