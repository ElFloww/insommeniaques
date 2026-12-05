import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm } from "../ActionForm";
import { login, setup } from "../actions";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (await currentUser()) redirect("/admin");
  const first = (await db.user.count()) === 0;
  return (
    <div className="auth">
    <main className="narrow">
      <img className="auth__logo" src="/img/logo.png" alt="Les Insommeniaques" />
      <h1>{first ? "Créer le compte administrateur" : "Espace bénévole"}</h1>
      <div className="card">
        <ActionForm action={first ? setup : login} className="stack">
          {first && <label>Prénom<input name="firstName" required autoComplete="given-name" /></label>}
          {first && <label>Nom<input name="lastName" required autoComplete="family-name" /></label>}
          <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
          <label>Mot de passe{first && " (10 caractères minimum)"}<input name="password" type="password" required minLength={first ? 10 : undefined} autoComplete={first ? "new-password" : "current-password"} /></label>
          {first && process.env.NODE_ENV === "production" && <label>Code d'installation<input name="code" type="password" required autoComplete="off" /></label>}
          <button className="btn">{first ? "Créer le compte" : "Se connecter"}</button>
        </ActionForm>
      </div>
      {!first && <p className="muted">Première fois ? Ouvre le lien reçu dans ton e-mail d'invitation pour choisir ton mot de passe. Ensuite, tu restes connecté 3 mois sur cet appareil.</p>}
      {!first && <p><a href="/admin/oubli">Mot de passe oublié ?</a></p>}
      <p><a href="/">← Retour au site</a></p>
    </main>
    </div>
  );
}
