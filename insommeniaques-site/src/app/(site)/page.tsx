import { headers } from "next/headers";
import { db } from "@/lib/db";
import { distances } from "@/lib/activity";
import { dayStart, parisDay, pickRuns } from "@/lib/core.mjs";
import { eventName, ThemeIcon } from "@/lib/themes";
import { day, hour } from "@/lib/format";
import { siteMedia, type Slot } from "@/lib/media";
import { Gallery } from "./Gallery";
import { HeroVideo, Weather } from "./Live";

export const dynamic = "force-dynamic";

const PACES: [Slot, string, string, string, string][] = [
  ["allure-500", "Défi", "5'00", "Allure soutenue", "≈ 9,0 km en 45 min"],
  ["allure-530", "Ça envoie", "5'30", "Allure dynamique", "≈ 8,2 km en 45 min"],
  ["allure-600", "Le cœur du peloton", "6'00", "Allure intermédiaire", "≈ 7,5 km en 45 min"],
  ["allure-630", "On papote", "6'30", "Allure confort", "≈ 6,9 km en 45 min"],
  ["allure-700", "Premier jour", "7'00", "Allure découverte", "≈ 6,4 km en 45 min · idéal pour débuter"],
];
const GEAR: [Slot, string, string][] = [
  ["kit-shoe", "Chaussures de running", "Gros plan sur des chaussures de running."],
  ["kit-lamp", "Frontale", "Lampe frontale allumée de nuit."],
  ["kit-vest", "Gilet réfléchissant", "Veste réfléchissante portée de nuit."],
  ["kit-bottle", "Gourde", "Coureur qui boit à sa gourde."],
];

export default async function Home() {
  const now = new Date();
  const [rows, media, team, races] = await Promise.all([
    db.run.findMany({ where: { startsAt: { gte: dayStart(now) } }, orderBy: { startsAt: "asc" }, take: 40 }),
    siteMedia(),
    db.user.findMany({ where: { showOnSite: true }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true, title: true, photo: true } }),
    // les noms des participants restent dans le back-office : le site n'affiche qu'un nombre
    db.race.findMany({ where: { date: { gte: dayStart(now) } }, orderBy: { date: "asc" }, take: 12, include: { _count: { select: { entries: { where: { status: "PARTICIPE" } } } } } }),
  ]);
  const { upcoming, next, notices } = pickRuns(rows, now);
  const when = (d: Date) => (parisDay(d) === parisDay(now) ? "ce soir" : day(d).toLowerCase());
  // un même message sur plusieurs dates ne fait qu'un bandeau
  const banners = new Map<string, { id: string; cancelled: boolean; message: string; dates: string[] }>();
  for (const r of notices) {
    const message = r.cancelled ? r.note : r.alert, key = `${r.cancelled}|${message}`;
    const banner = banners.get(key) ?? { id: r.id, cancelled: r.cancelled, message, dates: [] };
    banner.dates.push(when(r.startsAt));
    banners.set(key, banner);
  }
  const dates = new Intl.ListFormat("fr-FR");
  const site = process.env.SITE_URL?.replace(/\/$/, "") || `http://${(await headers()).get("host")}`;
  const feed = `${site}/calendrier.ics`, webcal = feed.replace(/^https?:/, "webcal:");
  const month = Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Europe/Paris" }).format(next?.startsAt ?? now));
  const dark = month >= 10 || month <= 3, hot = month >= 6 && month <= 9;

  return (
<>
<main id="top">
  {notices.length > 0 && (
    <section className="alerts" aria-label="Informations importantes">
      {[...banners.values()].map((a) => (
        <div key={a.id} className={`alert${a.cancelled ? " alert--off" : ""}`}>
          <div className="wrap alert__in">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 2 20.500h20zM12 10v4.500M12 17.500v.01" /></svg>
            <p><strong className="h">{a.cancelled ? "Pas de run" : "Attention,"} {dates.format(a.dates)}</strong>{a.message && <span>{a.message}</span>}</p>
          </div>
        </div>
      ))}
    </section>
  )}
  <section className="hero" aria-labelledby="h1">
    <HeroVideo src={media.url("hero")} />
    <div className="hero__in">
      <h1 className="h hero__h" id="h1">Les<br />Insommeniaques</h1>
      <div className="hero__run" id="sortie">
        <h2 className="hero__k">Prochaine sortie</h2>
        {next ? (
          <>
            <p className="h hero__date">{day(next.startsAt)}, {hour(next.startsAt)}</p>
            {eventName(next) && <p className="event"><ThemeIcon theme={next.theme} size={40} />{eventName(next)}</p>}
            <dl className="hero__dl">
              <div><dt>Départ</dt><dd>{next.place}</dd></div>
              <div><dt>Météo à {hour(next.startsAt)}</dt><dd><Weather at={next.startsAt.toISOString()} /></dd></div>
              <div><dt>Éclairage</dt><dd>{dark ? "Frontale recommandée" : "Pas besoin de frontale"}</dd></div>
            </dl>
            <a className="btn btn--line" href={`/ics/${next.id}`}>Ajouter à mon agenda</a>
          </>
        ) : (
          <p className="h hero__date">Bientôt annoncée</p>
        )}
      </div>
    </div>
  </section>

  <section className="light" aria-labelledby="h-club">
    <div className="club__media"><img className="club__img" src={media.url("club")} alt="Le groupe des Insommeniaques devant la cathédrale d'Amiens." loading="lazy" /></div>
    <div className="club wrap">
      <div className="club__head">
        <p className="kicker">Le club</p>
        <h2 className="h big" id="h-club">Un grand groupe.<br />Une seule équipe.</h2>
      </div>
      <div className="club__txt">
        <p>Une association loi 1901, 22 encadrants bénévoles, et jusqu'à 300 coureurs les grands soirs. On se retrouve au parvis, on se répartit par allure, on court.</p>
        <p className="club__pitch">Débutant complet ou coureur confirmé : il y a un groupe pour toi.</p>
      </div>
    </div>
  </section>

  <section className="allures" id="allures" aria-labelledby="h-allures">
    <div className="wrap allures__head"><h2 className="h big" id="h-allures">Allures</h2></div>
    <ol className="strip wrap" aria-label="Les cinq groupes d'allure">
      <li className="strip__intro"><p>Cinq groupes, un seul rendez-vous. Quel que soit ton niveau, il y a un groupe pour toi. Tout le monde court 45 minutes, chacun à son allure. Dans le doute, prends le groupe en dessous.</p></li>
      {PACES.map(([slot, tag, pace, label, km]) => (
        <li key={slot} style={{ "--img": `url("${media.url(slot)}")` } as React.CSSProperties}><span className="strip__k">{tag}</span><b className="h">{pace}</b><span>{label}</span><i>{km}</i></li>
      ))}
    </ol>
  </section>

  <section className="split wrap" id="equipement" aria-labelledby="h-kit">
    <div className="split__txt">
      <h2 className="h big" id="h-kit">Équipement</h2>
      <ul className="kit">
        <li><b>Chaussures de running</b><span>Recommandées pour courir dans de bonnes conditions.</span></li>
        <li className={dark ? "is-key" : ""}><b>Frontale ou ventrale</b><span>Pour voir et être vu.</span><mark>Très recommandée d'octobre à mars</mark></li>
        <li><b>Gilet réfléchissant</b><span>Ou un brassard. Recommandé, sans obligation.</span></li>
        <li className={hot ? "is-key" : ""}><b>Gourde</b><span>Pense à t'hydrater, surtout quand il fait chaud.</span><mark>Très recommandée en été, quand il fait chaud</mark></li>
      </ul>
    </div>
    <ul className="gear" aria-label="L'équipement en images">
      {GEAR.map(([slot, name, alt]) => <li key={slot}><img src={media.url(slot)} alt={alt} loading="lazy" /><span>{name}</span></li>)}
    </ul>
  </section>

  <section className="light" id="agenda" aria-labelledby="h-agenda">
    <div className="wrap agenda__in">
      <div>
        <p className="kicker">Les prochaines dates</p>
        <h2 className="h big" id="h-agenda">Agenda</h2>
        <p className="muted">Les annulations sont annoncées ici et sur Instagram.</p>
        <div className="subscribe">
          <p className="muted">Abonne-toi : les sorties arrivent dans ton calendrier et se mettent à jour toutes seules.</p>
          <a className="btn btn--line" href={webcal}>S'abonner au calendrier</a>
          <a className="btn btn--line" href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noopener noreferrer">Google Agenda <span aria-hidden="true">↗</span></a>
          <p className="muted">Ou ajoute cette adresse dans ton agenda : <a href={feed}>{feed}</a></p>
        </div>
      </div>
      <ol className="runs">
        {upcoming.length === 0 && <li className="run"><span className="run__meta">Aucune sortie annoncée pour le moment.</span></li>}
        {upcoming.slice(0, 6).map((r) => {
          const state = r.cancelled ? "Pas de run" : r.id === next?.id ? "Prochaine sortie" : r.alert ? "Attention" : "";
          return (
            <li key={r.id} className={`run${r.id === next?.id ? " is-next" : ""}${r.cancelled ? " is-off" : ""}`}>
              <time dateTime={r.startsAt.toISOString()}>{day(r.startsAt)}</time>
              {!r.cancelled && eventName(r) && <span className="event event--row"><ThemeIcon theme={r.theme} size={32} />{eventName(r)}</span>}
              {state && <span className="run__state">{state}</span>}
              <span className="run__meta">{r.cancelled ? r.note || "Annulée" : [hour(r.startsAt), r.place, r.note, r.alert].filter(Boolean).join(" · ")}</span>
            </li>
          );
        })}
      </ol>
    </div>
  </section>

  <section className="races wrap" id="courses" aria-labelledby="h-races">
    <h2 className="h big" id="h-races">Courses<br />autour</h2>
    <p className="muted">Des courses près d'Amiens qui valent le détour.</p>
    {races.length === 0 && <p className="muted">Les prochaines courses arrivent bientôt.</p>}
    <ul>
      {races.map((r) => (
        <li key={r.id}>
          {r.image ? <img src={r.image} alt="" loading="lazy" /> : <div className="races__noimg h" aria-hidden="true">{distances(r.distances)[0]}</div>}
          <div className="races__body">
            <p className="races__date">{day(r.date)} · {r.place}</p>
            <h3 className="h">{r.name}</h3>
            {r.description && <p className="races__desc">{r.description}</p>}
            <ul className="races__dist" aria-label="Distances">{distances(r.distances).map((d) => <li key={d}>{d}</li>)}</ul>
            {r._count.entries > 0 && <p className="races__going">{r._count.entries} des Insommeniaques {r._count.entries > 1 ? "y vont" : "y va"}</p>}
            {r.link && <a className="btn btn--line" href={r.link} target="_blank" rel="noopener noreferrer">Voir la course <span aria-hidden="true">↗</span></a>}
          </div>
        </li>
      ))}
    </ul>
  </section>

  <section className="spotted" aria-labelledby="h-spot">
    <div className="wrap spotted__head">
      <h2 className="h big" id="h-spot">Vu sur le parvis</h2>
      <a className="btn btn--line" href="https://www.instagram.com/les.insommeniaques/" rel="noopener">Tague @les.insommeniaques</a>
    </div>
    <Gallery photos={media.parvis.map((m) => ({ id: m.id, url: m.url, alt: m.alt || "Les Insommeniaques en sortie." }))} />
  </section>

  <section className="team wrap" id="equipe" aria-labelledby="h-team">
      <h2 className="h big" id="h-team">L'équipe</h2>
      {team.length === 0 && <p className="muted">Les portraits arrivent bientôt.</p>}
      <ul>
        {team.map((u) => (
          <li key={u.id}>
            {u.photo ? <img src={u.photo} alt="" loading="lazy" /> : <div className="team__ini" aria-hidden="true">{u.firstName[0]}{u.lastName[0]}</div>}
            <b>{u.firstName} {u.lastName}</b><span>{u.title}</span>
          </li>
        ))}
      </ul>
    </section>

  <section className="light" id="faq" aria-labelledby="h-faq">
    <div className="faq wrap">
      <h2 className="h big" id="h-faq">Questions.<br />Réponses.</h2>
      <div className="faq__list">
        <details><summary>Il faut un niveau minimum ?</summary><p>Non. Du débutant complet au coureur confirmé, les 5 groupes d'allure (de 5'00 à 7'00/km) permettent à chacun de trouver sa place.</p></details>
        <details><summary>Ça coûte combien ?</summary><p>Rien. Aucune cotisation, aucune inscription. Tu viens le mercredi à 19:00, c'est tout.</p></details>
        <details><summary>Où et quand ?</summary><p>Chaque mercredi à 19:00, devant la cathédrale d'Amiens. C'est le seul rendez-vous hebdomadaire officiel.</p></details>
        <details><summary>Comment se passe ma première sortie ?</summary><p>Arrive 10 minutes avant 19:00, présente-toi à un encadrant et indique ton allure approximative. On t'oriente vers le bon groupe.</p></details>
        <details><summary>On court combien de temps ?</summary><p>Environ 45 minutes. Les parcours sont pensés pour garder l'esprit collectif.</p></details>
        <details><summary>Et s'il pleut ?</summary><p>On court, sauf conditions dangereuses (orage, verglas marqué, alerte officielle). Une annulation est annoncée ici et sur nos réseaux.</p></details>
        <details><summary>Je peux venir avec des amis ?</summary><p>Évidemment. Plus on est nombreux, meilleure est l'ambiance.</p></details>
        <details><summary>Il y a un vestiaire ?</summary><p>Non, pas de vestiaire ni de consigne au départ. Viens avec l'essentiel.</p></details>
      </div>
    </div>
  </section>

  <section className="merch" id="merch" aria-labelledby="h-merch">
    <div className="wrap"><h2 className="h big" id="h-merch">Merch</h2><p>Pas encore disponible. Patience.</p></div>
  </section>
</main>
<footer className="foot">
  <div className="wrap">
    <h2 className="h big">Rejoindre les bénévoles</h2>
    <p className="muted">Envie d'encadrer ou d'aider le club ? Remplis le formulaire.</p>
    <ul className="foot__links">
      <li><a className="btn" href="/rejoindre">Proposer ma candidature <span aria-hidden="true">→</span></a></li>
      <li><a href="/admin">Espace bénévole</a></li>
      <li><a href="mailto:lesinsommeniaques.asso@gmail.com">Nous écrire</a></li>
      <li><a href="https://www.instagram.com/les.insommeniaques/" rel="noopener">Instagram</a></li>
      <li><a href="https://www.strava.com/clubs/1923732" rel="noopener">Club Strava</a></li>
    </ul>
    <p className="foot__legal">© {now.getFullYear()} Les Insommeniaques · Association loi 1901 · <a href="/mentions-legales">Mentions légales</a> · <a href="/confidentialite">Confidentialité</a></p>
  </div>
</footer>
</>
  );
}
