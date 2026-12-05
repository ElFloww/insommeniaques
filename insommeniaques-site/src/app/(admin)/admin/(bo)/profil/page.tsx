import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/roles";
import { TOPICS, topicsFor } from "@/lib/topics";
import { ActionForm } from "../../ActionForm";
import { saveAccount, saveNotifications } from "../../actions";
import { Avatar, PageHead } from "../../ui";

export default async function Profile() {
  const me = await requireUser();
  return (
    <>
      <PageHead title="Mon profil" sub={`${ROLES[me.role as keyof typeof ROLES]}${me.title ? ` · ${me.title}` : ""} · ${me.email}`}><Avatar u={me} big /></PageHead>
      <ActionForm action={saveAccount} className="stack">
        <section className="card fields">
          <h2 className="wide">Mes informations</h2>
          <label>Prénom<input name="firstName" defaultValue={me.firstName} required maxLength={60} /></label>
          <label>Nom<input name="lastName" defaultValue={me.lastName} required maxLength={60} /></label>
          <label>Téléphone<input name="phone" type="tel" defaultValue={me.phone} maxLength={30} /></label>
          <label>Photo<input type="file" name="photo" accept="image/*" /></label>
          {me.photo && <label className="check wide"><input type="checkbox" name="removePhoto" />Retirer ma photo</label>}
          <label className="check wide"><input type="checkbox" name="showOnSite" defaultChecked={me.showOnSite} />M'afficher dans « L'équipe » sur le site public (nom, fonction et photo)</label>
        </section>
        <section className="card fields">
          <h2 className="wide">Changer mon mot de passe</h2>
          <label>Mot de passe actuel<input type="password" name="current" autoComplete="current-password" /></label>
          <label>Nouveau mot de passe <small>10 caractères minimum</small><input type="password" name="password" minLength={10} autoComplete="new-password" /></label>
        </section>
        <div><button className="btn">Enregistrer</button></div>
      </ActionForm>
      <section className="card" id="notifications" style={{ marginTop: 18 }}>
        <h2>Les notifications que je reçois</h2>
        <ActionForm action={saveNotifications} className="stack">
          {topicsFor(me.role).map((t) => <label className="check" key={t}><input type="checkbox" name="topic" value={t} defaultChecked={!me.muted.includes(t)} />{TOPICS[t].label}</label>)}
          <div><button className="btn">Enregistrer mes choix</button></div>
        </ActionForm>
        <p className="muted" style={{ margin: "12px 0 0" }}>Pour les activer sur un téléphone, passe par le <a href="/admin">tableau de bord</a>.</p>
      </section>
    </>
  );
}
