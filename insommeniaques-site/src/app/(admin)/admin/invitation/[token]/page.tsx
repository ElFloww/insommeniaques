import { digest } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm } from "../../ActionForm";
import { acceptInvite } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Invitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await db.token.findFirst({ where: { id: digest(token), expiresAt: { gt: new Date() } }, include: { user: true } });
  const u = found?.user;
  return (
    <div className="auth">
      <main className="narrow">
        <img className="auth__logo" src="/img/logo.png" alt="Les Insommeniaques" />
        {!u ? (
          <>
            <h1>Lien expiré</h1>
            <div className="card"><p>Ce lien n'est plus valable : il a déjà servi ou a dépassé sa durée. Demande une nouvelle invitation à un administrateur du club.</p><a href="/">Retour au site</a></div>
          </>
        ) : (
          <>
            <h1>{u.passwordHash ? "Nouveau mot de passe" : `Bienvenue ${u.firstName}`}</h1>
            <div className="card">
              <p className="muted">Compte : {u.email}</p>
              <ActionForm action={acceptInvite} className="stack">
                <input type="hidden" name="token" value={token} />
                <label>Prénom<input name="firstName" defaultValue={u.firstName} required maxLength={60} autoComplete="given-name" /></label>
                <label>Nom<input name="lastName" defaultValue={u.lastName} required maxLength={60} autoComplete="family-name" /></label>
                <label>Téléphone (facultatif)<input name="phone" type="tel" defaultValue={u.phone} maxLength={30} autoComplete="tel" /></label>
                <label>Photo (facultative)<input type="file" name="photo" accept="image/*" /></label>
                <label className="check"><input type="checkbox" name="showOnSite" defaultChecked={u.showOnSite} />M'afficher dans « L'équipe » sur le site</label>
                <label>Mon mot de passe <small>10 caractères minimum</small><input type="password" name="password" required minLength={10} autoComplete="new-password" /></label>
                <label>Le même, pour vérifier<input type="password" name="password2" required minLength={10} autoComplete="new-password" /></label>
                <button className="btn">Valider mon compte</button>
              </ActionForm>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
