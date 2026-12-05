"use client";
import { startTransition, useActionState } from "react";
import { apply } from "./actions";

export default function Join() {
  const [state, action, pending] = useActionState(apply, {});
  return (
    <main className="wrap page">
      <h1 className="h big">Rejoindre les bénévoles</h1>
      {state.ok ? (
        <p className="form__msg" role="status">C'est envoyé. Le bureau étudie ta candidature et te recontacte par e-mail.</p>
      ) : (
        // onSubmit plutôt que action= : la saisie reste en place si une erreur est renvoyée
        <form className="form" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }}>
          {state.error && <p className="form__msg" role="alert">{state.error}</p>}
          <label>Prénom<input name="firstName" required maxLength={60} autoComplete="given-name" /></label>
          <label>Nom<input name="lastName" required maxLength={60} autoComplete="family-name" /></label>
          <label>E-mail<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
          <label>Téléphone (facultatif)<input name="phone" type="tel" maxLength={30} autoComplete="tel" /></label>
          <label>Pourquoi veux-tu nous rejoindre ?<textarea name="message" required rows={6} maxLength={2000} /></label>
          <label className="hp" aria-hidden="true">Ne pas remplir<input name="site" tabIndex={-1} autoComplete="off" /></label>
          <label className="check"><input type="checkbox" name="consent" required />J'accepte que ces informations soient enregistrées et lues par les responsables du club pour étudier ma candidature. Je peux demander leur suppression.</label>
          <p><a href="/confidentialite">En savoir plus sur tes données</a></p>
          <button className="btn" disabled={pending}>{pending ? "Envoi…" : "Envoyer ma candidature"}</button>
        </form>
      )}
    </main>
  );
}
