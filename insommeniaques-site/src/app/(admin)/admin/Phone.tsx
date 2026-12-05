"use client";
import { useEffect, useState } from "react";
import { subscribePush, testPush, unsubscribePush } from "./push-actions";

type State = "load" | "insecure" | "ios" | "unsupported" | "denied" | "off" | "on";
type InstallEvent = Event & { prompt: () => Promise<unknown> };

/** Installer le back-office sur le téléphone et activer les notifications. */
export function Phone({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("load");
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const current = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();

  useEffect(() => {
    const keep = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", keep);
    (async () => {
      if (!window.isSecureContext) return setState("insecure");
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      if (!("serviceWorker" in navigator)) return setState("unsupported");
      await navigator.serviceWorker.register("/sw.js", { scope: "/admin" });
      if (!("PushManager" in window)) return setState(ios ? "ios" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const sub = await current();
      if (!sub || Notification.permission !== "granted") return setState("off");
      // après une reconnexion, l'appareil se rattache tout seul
      setState((await subscribePush(sub.toJSON())) ? "on" : "off");
    })().catch(() => setState("unsupported"));
    return () => window.removeEventListener("beforeinstallprompt", keep);
  }, []);

  async function run(work: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await work(); } catch { setMessage("Ça n'a pas marché. Réessaie dans un instant."); }
    setBusy(false);
  }

  const enable = () => run(async () => {
    if ((await Notification.requestPermission()) !== "granted") return setState(Notification.permission === "denied" ? "denied" : "off");
    const sub = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
    if (!(await subscribePush(sub.toJSON()))) { await sub.unsubscribe(); return setMessage("Ce navigateur utilise un service de notification non pris en charge."); }
    setState("on");
  });
  const disable = () => run(async () => {
    const sub = await current();
    if (sub) { await unsubscribePush(sub.endpoint); await sub.unsubscribe(); }
    setState("off");
  });
  const test = () => run(async () => {
    const sub = await current();
    setMessage(sub && (await testPush(sub.endpoint)) ? "Notification envoyée." : "L'envoi a échoué.");
  });

  if (state === "load") return null;
  return (
    <section className="card phone">
      <h2>Sur ton téléphone</h2>
      {state === "ios" && <p>Sur iPhone : ouvre cette page dans Safari, touche <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>. Ouvre ensuite l'icône « Bénévoles » pour activer les notifications.</p>}
      {state === "insecure" && <p className="muted">Les notifications demandent une adresse sécurisée (https). Préviens un administrateur.</p>}
      {state === "unsupported" && <p className="muted">Ce navigateur ne gère pas les notifications.</p>}
      {state === "denied" && <p>Les notifications sont bloquées. Autorise-les dans les réglages du téléphone ou du navigateur, puis recharge la page.</p>}
      {state === "off" && <p>Reçois une alerte dès qu'il se passe quelque chose au club.</p>}
      {state === "on" && <p>Les notifications sont activées sur cet appareil.</p>}
      {install && <button className="btn" type="button" onClick={() => { install.prompt(); setInstall(null); }}>Installer l'application</button>}
      {state === "off" && <button className="btn" type="button" disabled={busy} onClick={enable}>Activer les notifications</button>}
      {state === "on" && <><button className="btn" type="button" disabled={busy} onClick={test}>Envoyer un essai</button><button className="btn btn--danger" type="button" disabled={busy} onClick={disable}>Désactiver</button></>}
      <p role="status">{message}</p>
      {state === "on" && <p><a href="/admin/profil#notifications">Choisir ce que je reçois</a></p>}
    </section>
  );
}
