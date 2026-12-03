import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { access } from "@/lib/members";
import { ActionForm } from "../../../ActionForm";
import { deleteMember, inviteMember, saveMember } from "../../../actions";
import { Avatar, PageHead } from "../../../ui";
import { MemberFields } from "../MemberFields";

export default async function Member({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("membres");
  const u = await db.user.findUnique({ where: { id: (await params).id }, include: { tokens: true } });
  if (!u) notFound();
  const [state, cls] = access(u);
  return (
    <>
      <p><Link href="/admin/membres">← Tous les membres</Link></p>
      <PageHead title={`${u.firstName} ${u.lastName}`} sub={u.title || undefined}><Avatar u={u} big /></PageHead>
      <section className="card">
        <h2>Fiche</h2>
        <ActionForm action={saveMember} className="fields"><MemberFields u={u} /><div className="wide"><button className="btn">Enregistrer</button></div></ActionForm>
      </section>
      <section className="card">
        <h2>Accès <span className={`tag ${cls}`}>{state}</span></h2>
        <p className="muted">Personne d'autre ne choisit son mot de passe : le lien est valable 7 jours et ne sert qu'une fois.</p>
        {u.id === me.id ? <p className="muted">Pour ton mot de passe, passe par <Link href="/admin/profil">Mon profil</Link>.</p> : (
          <ActionForm action={inviteMember}>
            <input type="hidden" name="id" value={u.id} />
            <button className="btn btn--ghost">{u.passwordHash ? "Envoyer un lien de nouveau mot de passe" : u.tokens.length ? "Renvoyer l'invitation" : "Envoyer l'invitation"}</button>
          </ActionForm>
        )}
      </section>
      {u.id !== me.id && (
        <section className="card">
          <h2>Supprimer</h2>
          <ActionForm action={deleteMember} confirm={`Supprimer définitivement la fiche de ${u.firstName} ${u.lastName} ?`}>
            <input type="hidden" name="id" value={u.id} /><button className="btn btn--danger">Supprimer ce membre</button>
          </ActionForm>
        </section>
      )}
    </>
  );
}
