import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { access } from "@/lib/members";
import { can, ROLES } from "@/lib/roles";
import { Avatar, PageHead } from "../../ui";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default async function Members({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requireUser("annuaire");
  const edit = can(me.role, "membres");
  const { q = "", role = "" } = await searchParams;
  const all = await db.user.findMany({ include: { tokens: true }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] });
  const users = all.filter((u) => (!role || u.role === role) && plain(`${u.firstName} ${u.lastName} ${u.title}`).includes(plain(q)));
  const tab = (value: string, label: string) => <Link key={value} href={value ? `/admin/membres?role=${value}` : "/admin/membres"} aria-current={role === value ? "page" : undefined}>{label} ({value ? all.filter((u) => u.role === value).length : all.length})</Link>;
  return (
    <>
      <PageHead title="Membres" sub="L'annuaire de l'association.">{edit && <Link className="btn" href="/admin/membres/nouveau">Ajouter un membre</Link>}</PageHead>
      <nav className="tabs" aria-label="Filtrer par rôle">{tab("", "Tout le monde")}{Object.entries(ROLES).map(([k, v]) => tab(k, v))}</nav>
      <section className="card">
        <form className="row" style={{ marginBottom: 18 }}>
          {role && <input type="hidden" name="role" value={role} />}
          <label>Rechercher<input type="search" name="q" defaultValue={q} placeholder="Nom ou fonction" /></label>
          <button className="btn btn--ghost">Chercher</button>
        </form>
        {!users.length && <p className="muted">Personne ne correspond.</p>}
        <ul className="list">
          {users.map((u) => {
            const [state, cls] = access(u);
            const inner = (
              <>
                <span className="who"><Avatar u={u} /><span><b>{u.firstName} {u.lastName}</b><br /><span className="muted">{[u.title, edit && u.email].filter(Boolean).join(" · ") || "—"}</span></span></span>
                <span><span className="tag">{ROLES[u.role as keyof typeof ROLES]}</span> {edit && <span className={`tag ${cls}`}>{state}</span>} {u.showOnSite && <span className="tag tag--grey">Sur le site</span>}</span>
              </>
            );
            return <li key={u.id}>{edit ? <Link className="rowlink" href={`/admin/membres/${u.id}`}>{inner}</Link> : <div className="head">{inner}</div>}</li>;
          })}
        </ul>
      </section>
    </>
  );
}
