import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { mailReady } from "@/lib/mail";
import { ActionForm } from "../../../ActionForm";
import { saveMember } from "../../../actions";
import { PageHead } from "../../../ui";
import { MemberFields } from "../MemberFields";

export default async function NewMember() {
  await requireUser("membres");
  return (
    <>
      <p><Link href="/admin/membres">← Tous les membres</Link></p>
      <PageHead title="Ajouter un membre" sub="La personne choisit elle-même son mot de passe grâce au lien qu'elle reçoit." />
      <section className="card">
        <ActionForm action={saveMember} className="fields" reset>
          <MemberFields />
          <label className="check wide"><input type="checkbox" name="invite" defaultChecked />Envoyer l'invitation à son e-mail</label>
          {!mailReady() && <p className="muted wide">L'envoi automatique n'est pas encore configuré : après l'ajout, un lien s'affiche pour que tu le transmettes.</p>}
          <div className="wide"><button className="btn">Ajouter</button></div>
        </ActionForm>
      </section>
    </>
  );
}
