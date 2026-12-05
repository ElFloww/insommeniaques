import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { coverage, dayStart, pickRuns } from "@/lib/core.mjs";
import { eventName, ThemeIcon } from "@/lib/themes";
import { db } from "@/lib/db";
import { day, hour } from "@/lib/format";
import { can } from "@/lib/roles";
import { publicKey } from "@/lib/push";
import { Phone } from "../Phone";
import { PageHead } from "../ui";

export default async function Dashboard() {
  const me = await requireUser();
  const now = new Date();
  const see = { runs: can(me.role, "sorties"), media: can(me.role, "medias"), members: can(me.role, "annuaire"), apps: can(me.role, "candidatures") };
  const [runs, photos, members, onSite, pending] = await Promise.all([
    db.run.findMany({ where: { startsAt: { gte: dayStart(now) } }, orderBy: { startsAt: "asc" }, take: 20 }),
    db.media.count({ where: { slot: "parvis" } }),
    db.user.count(),
    db.user.count({ where: { showOnSite: true } }),
    see.apps ? db.application.findMany({ where: { status: "EN_ATTENTE" }, include: { votes: { select: { userId: true } } }, orderBy: { createdAt: "desc" } }) : [],
  ]);
  const { upcoming, next } = pickRuns(runs, now);
  const coaching = next && can(me.role, "encadrement") ? await db.coaching.findMany({ where: { runId: next.id } }) : null;
  const gaps = coaching ? coverage(coaching).filter((g) => g.missing).length : 0;
  const myPace = coaching?.find((c) => c.userId === me.id)?.pace;
  const polls = can(me.role, "sondages") ? await db.poll.count({ where: { closed: false, options: { none: { answers: { some: { userId: me.id } } } } } }) : 0;
  const toVote = pending.filter((a) => !a.votes.some((v) => v.userId === me.id)).length;
  const stat = (show: boolean, href: string, label: string, value: React.ReactNode, hint: string) =>
    show ? <Link className="stat" href={href}><span>{label}</span><b>{value}</b><small>{hint}</small></Link> : <div className="stat"><span>{label}</span><b>{value}</b><small>{hint}</small></div>;
  return (
    <>
      <PageHead title={`Bonjour ${me.firstName}`} sub="Ce qui se passe au club en ce moment.">
        {see.runs && <Link className="btn" href="/admin/sorties">Déclarer une sortie</Link>}
      </PageHead>
      <Phone publicKey={await publicKey()} />
      {polls > 0 && <Link className="notice" href="/admin/sondages">{polls} sondage(s) attend(ent) ta réponse. Voir →</Link>}
      <div className="stats">
        {coaching && stat(true, "/admin/encadrement", "Mon groupe", myPace ?? "—", gaps ? `${gaps} groupe(s) à compléter` : "Tous les groupes sont complets")}
        {stat(see.runs, "/admin/sorties", "Prochaine sortie", next ? day(next.startsAt).replace(/^\S+ /, "") : "—", next ? `${hour(next.startsAt)} · ${next.place}` : "Aucune sortie déclarée")}
        {see.apps && stat(true, "/admin/candidatures", "Candidatures en attente", pending.length, toVote ? `${toVote} attend(ent) ton avis` : "Tu es à jour")}
        {see.members && stat(true, "/admin/membres", "Membres", members, `${onSite} affiché(s) sur le site`)}
        {see.media && stat(true, "/admin/galerie", "Photos du parvis", photos, "Visibles sur le site")}
      </div>
      <div className="cols">
        <section className="card">
          <h2>Les prochaines dates</h2>
          {!upcoming.length && <p className="muted">Rien de prévu pour le moment.</p>}
          <ul className="list">
            {upcoming.slice(0, 5).map((r) => <li key={r.id} className="head"><div className="who"><ThemeIcon theme={r.theme} size={32} /><div><b>{day(r.startsAt)}</b><div className="muted">{[hour(r.startsAt), r.place, eventName(r)].filter(Boolean).join(" · ")}</div></div></div>{r.cancelled ? <span className="tag tag--off">Pas de run</span> : r.alert && <span className="tag tag--wait">Alerte</span>}</li>)}
          </ul>
        </section>
        {see.apps && (
          <section className="card">
            <h2>Candidatures à traiter</h2>
            {!pending.length && <p className="muted">Aucune candidature en attente.</p>}
            <ul className="list">
              {pending.slice(0, 5).map((a) => <li key={a.id}><Link className="rowlink" href={`/admin/candidatures/${a.id}`}><div><b>{a.firstName} {a.lastName}</b><div className="muted">Reçue le {day(a.createdAt).toLowerCase()}</div></div>{!a.votes.some((v) => v.userId === me.id) && <span className="tag tag--wait">À voter</span>}</Link></li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
