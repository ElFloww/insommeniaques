"use server";
import { db } from "@/lib/db";
import { notify } from "@/lib/push";

export type State = { ok?: boolean; error?: string };

export async function apply(_: State, form: FormData): Promise<State> {
  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  if (get("site", 10)) return { ok: true }; // champ piège rempli par les robots
  const data = { firstName: get("firstName", 60), lastName: get("lastName", 60), email: get("email", 120).toLowerCase(), phone: get("phone", 30), message: get("message", 2000) };
  if (!data.firstName || !data.lastName || !data.message || !/^\S+@\S+\.\S+$/.test(data.email)) return { error: "Remplis ton prénom, ton nom, un e-mail valide et ton message." };
  if (!form.get("consent")) return { error: "Coche la case pour que le club puisse étudier ta candidature." };
  // shortcut: plafond global anti-inondation ; passer à une limite par adresse IP derrière un proxy en production.
  if ((await db.application.count({ where: { createdAt: { gt: new Date(Date.now() - 3600000) } } })) >= 30) return { error: "Beaucoup de demandes en ce moment. Réessaie dans une heure." };
  const { id } = await db.application.create({ data });
  notify("candidatures", { title: "Nouvelle candidature", body: `${data.firstName} ${data.lastName}`, url: `/admin/candidatures/${id}` });
  return { ok: true };
}
