import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type Right } from "@/lib/roles";
import { logout } from "../actions";
import { NavLink } from "../NavLink";

export const dynamic = "force-dynamic";

const GROUPS: [string, [string, string, Right?][]][] = [
  ["Activité", [["/admin", "Tableau de bord"], ["/admin/sorties", "Sorties", "sorties"], ["/admin/encadrement", "Encadrement", "encadrement"], ["/admin/courses", "Courses"], ["/admin/sondages", "Sondages", "sondages"]]],
  ["Contenu du site", [["/admin/galerie", "Galerie du parvis", "medias"], ["/admin/medias", "Images et vidéo", "medias"]]],
  ["Association", [["/admin/membres", "Membres", "annuaire"], ["/admin/candidatures", "Candidatures", "candidatures"]]],
];

export default async function BackOffice({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const toVote = can(me.role, "candidatures") ? await db.application.count({ where: { status: "EN_ATTENTE", votes: { none: { userId: me.id } } } }) : 0;
  return (
    <div className="shell">
      <nav className="side" aria-label="Back-office">
        <Link href="/admin" className="side__brand"><img src="/img/logo.png" alt="Accueil du back-office" /><span>Insommeniaques</span></Link>
        {GROUPS.map(([title, links]) => {
          const visible = links.filter(([, , r]) => !r || can(me.role, r));
          return visible.length > 0 && (
            <div className="side__group" key={title}>
              <span className="side__title">{title}</span>
              {visible.map(([h, t]) => <NavLink key={h} href={h}>{t}{h === "/admin/candidatures" && toVote > 0 && ` (${toVote})`}</NavLink>)}
            </div>
          );
        })}
        <div className="side__group side__group--end">
          <NavLink href="/admin/profil">Mon profil</NavLink>
          <a href="/">Voir le site</a>
          <form action={logout}><button>Déconnexion</button></form>
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}
