"use client";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { shrink } from "@/lib/shrink";

export type Result = { ok?: string; error?: string; id?: string; link?: string; mailto?: string };
type Action = (prev: Result, data: FormData) => Promise<Result>;

const LIMIT = 50 * 1024 * 1024;

/** Formulaire relié à une action serveur : compresse les photos, les envoie une par une, garde la saisie en cas d'erreur. */
export function ActionForm({ action, children, className = "row", confirm, reset }: { action: Action; children: React.ReactNode; className?: string; confirm?: string; reset?: boolean }) {
  const [progress, setProgress] = useState("");
  const [state, run, pending] = useActionState(async (prev: Result, data: FormData): Promise<Result> => {
    const batch = (data.getAll("files") as File[]).filter((f) => f.size);
    const portrait = data.get("photo");
    if (portrait instanceof File && portrait.size) data.set("photo", await shrink(portrait, 1000));
    if (batch.length <= 1) {
      if (batch[0]) data.set("files", await shrink(batch[0]));
      if ([...data.values()].some((v) => v instanceof File && v.size > LIMIT)) return { error: "Fichier trop lourd : 50 Mo au maximum pour une vidéo." };
      try {
        return await action(prev, data);
      } catch (e) {
        unstable_rethrow(e); // les redirections passent par là
        return { error: "Le serveur n'a pas répondu. Ta saisie est conservée : réessaie." };
      }
    }
    let sent = 0;
    const errors: string[] = [];
    for (const [i, file] of batch.entries()) {
      setProgress(`Envoi de la photo ${i + 1} sur ${batch.length}…`);
      data.set("files", await shrink(file));
      try {
        const r = await action(prev, data);
        if (r.error) errors.push(r.error); else sent++;
      } catch (e) {
        unstable_rethrow(e);
        errors.push(`« ${file.name} » : envoi interrompu.`);
      }
    }
    setProgress("");
    return { ok: sent ? `${sent} photo(s) ajoutée(s).` : undefined, error: errors.join(" ") || undefined };
  }, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (reset && state.ok) ref.current?.reset(); }, [state, reset]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => run(data));
    }}>
      <fieldset disabled={pending} style={{ display: "contents" }}>{children}</fieldset>
      {pending && <p className="msg" role="status">{progress || "Envoi…"}</p>}
      {!pending && state.error && <p className="msg msg--err" role="alert">{state.error}</p>}
      {!pending && state.ok && <p className="msg" role="status">{state.ok}</p>}
      {!pending && state.link && (
        <div className="invite">
          <input readOnly value={state.link} aria-label="Lien d'invitation" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="btn btn--ghost" onClick={() => navigator.clipboard.writeText(state.link!)}>Copier</button>
          {state.mailto && <a className="btn btn--ghost" href={state.mailto}>Écrire l'e-mail</a>}
        </div>
      )}
    </form>
  );
}
