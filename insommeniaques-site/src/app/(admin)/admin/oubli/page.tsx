import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { mailReady } from "@/lib/mail";
import { ActionForm } from "../ActionForm";
import { forgotPassword } from "../actions";

export const dynamic = "force-dynamic";

export default async function Forgot() {
  if (await currentUser()) redirect("/admin/profil");
  return (
    <div className="auth">
      <main className="narrow">
        <img className="auth__logo" src="/img/logo.png" alt="Les Insommeniaques" />
        <h1>Mot de passe oublié</h1>
        <div className="card">
          {mailReady() ? (
            <ActionForm action={forgotPassword} className="stack">
              <label>Ton e-mail<input name="email" type="email" required autoComplete="username" /></label>
              <button className="btn">Recevoir un lien</button>
            </ActionForm>
          ) : <p>L'envoi d'e-mails n'est pas configuré : demande un nouveau lien à un administrateur du club.</p>}
        </div>
        <p><a href="/admin/connexion">← Retour à la connexion</a></p>
      </main>
    </div>
  );
}
