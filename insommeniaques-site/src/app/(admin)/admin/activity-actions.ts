"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { distances, ENTRY } from "@/lib/activity";
import { dayStart, PACES, parisDate, webLink } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { day as dayName } from "@/lib/format";
import { notify } from "@/lib/push";
import { done, files, isDay, text } from "@/lib/form";
import { removeFile, saveFile } from "@/lib/media";
import { can } from "@/lib/roles";
import type { Result } from "./ActionForm";

/* ── Encadrement ── */

/** Chacun ne s'inscrit, ne change de groupe ou ne se retire que pour soi. Un groupe vide retire l'inscription. */
export async function saveCoaching(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("encadrement");
  const runId = text(f, "runId", 40), pace = text(f, "pace", 5);
  const run = await db.run.findUnique({ where: { id: runId } });
  if (!run || run.cancelled || run.startsAt < dayStart()) return { error: "Cette sortie n'est plus ouverte." };
  const tell = (body: string) => notify("encadrement", { title: `Encadrement · ${dayName(run.startsAt)}`, body, url: `/admin/encadrement?sortie=${runId}` }, me.id);
  if (!pace) {
    if ((await db.coaching.deleteMany({ where: { runId, userId: me.id } })).count) tell(`${me.firstName} se retire.`);
    return done("Tu n'es plus inscrit.");
  }
  if (!PACES.includes(pace)) return { error: "Groupe inconnu." };
  await db.coaching.upsert({ where: { runId_userId: { runId, userId: me.id } }, create: { runId, userId: me.id, pace }, update: { pace } });
  tell(`${me.firstName} s'inscrit dans le groupe ${pace}.`);
  return done(`Tu es inscrit dans le groupe ${pace}.`);
}

/** Pour qui répond-on à une course : soi-même, ou une autre personne si on en a le droit. */
function target(f: FormData, me: { id: string }, allowed: boolean) {
  const other = text(f, "userId", 40);
  return other && allowed ? other : me.id;
}

/** Nouvelle clé d'agenda : l'ancien lien cesse de fonctionner. */
export async function renewCalendar(): Promise<Result> {
  const me = await requireUser("encadrement");
  await db.user.update({ where: { id: me.id }, data: { calendarKey: randomBytes(24).toString("base64url") } });
  return done("Nouveau lien créé : ajoute-le à nouveau à ton agenda.");
}

/* ── Courses ── */

export async function saveRace(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("courses");
  const id = text(f, "id", 40);
  const current = id ? await db.race.findUnique({ where: { id } }) : null;
  if (id && !current) return { error: "Course introuvable." };
  const name = text(f, "name", 100), place = text(f, "place", 100), day = text(f, "date", 10);
  const date = isDay(day) ? parisDate(day, "12:00") : null;
  if (!name || !place || !date) return { error: "Nom, date et lieu sont obligatoires." };
  const link = webLink(text(f, "link", 500));
  if (link === null) return { error: "Le lien doit être une adresse web (https://…)." };
  const list = [...new Set(f.getAll("distance").flatMap((d) => distances(String(d))).map((d) => d.slice(0, 60)))];
  if (!list.length) return { error: "Indique au moins une distance." };
  if (list.length > 12) return { error: "12 distances au maximum." };
  let image: string | null | undefined;
  const [file] = files(f, "photo");
  try {
    if (file) image = await saveFile(file, false);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (file || f.get("removePhoto")) { await removeFile(current?.image ?? null); image ??= null; }
  const data = { name, place, date, link, image, description: text(f, "description", 1000), distances: list.join(";") };
  const saved = current ? await db.race.update({ where: { id }, data }) : await db.race.create({ data });
  if (!current) notify("courses", { title: "Nouvelle course", body: `${name}, ${dayName(date)}`, url: `/admin/courses/${saved.id}` }, me.id);
  const result = done(current ? "Course enregistrée." : "Course ajoutée : elle est visible sur le site.");
  if (f.get("then") === "voir") redirect(`/admin/courses/${saved.id}`);
  return { ...result, id: saved.id };
}

export async function deleteRace(_: Result, f: FormData): Promise<Result> {
  await requireUser("courses");
  const race = await db.race.findUnique({ where: { id: text(f, "id", 40) } });
  if (!race) return { error: "Course introuvable." };
  await db.race.delete({ where: { id: race.id } });
  await removeFile(race.image);
  revalidatePath("/", "layout");
  redirect("/admin/courses");
}

export async function saveEntry(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser();
  const raceId = text(f, "raceId", 40), userId = target(f, me, can(me.role, "courses"));
  const status = text(f, "status", 12), distance = text(f, "distance", 60);
  const race = await db.race.findUnique({ where: { id: raceId } });
  if (!race || !(await db.user.findUnique({ where: { id: userId } }))) return { error: "Course ou personne introuvable." };
  if (status === "RETIRER") { await db.raceEntry.deleteMany({ where: { raceId, userId } }); return done("Retiré de la liste."); }
  if (!Object.hasOwn(ENTRY, status)) return { error: "Choisis « Participe » ou « Intéressé »." };
  if (distance && !distances(race.distances).includes(distance)) return { error: "Distance inconnue." };
  await db.raceEntry.upsert({ where: { raceId_userId: { raceId, userId } }, create: { raceId, userId, status, distance }, update: { status, distance } });
  if (userId === me.id) notify("courses", { title: race.name, body: `${me.firstName} ${status === "PARTICIPE" ? "participe" : "est intéressé"}${distance && ` (${distance})`}.`, url: `/admin/courses/${raceId}` }, me.id);
  return done("Enregistré.");
}

export async function postMessage(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser();
  const raceId = text(f, "raceId", 40), message = text(f, "text", 800);
  if (!message) return { error: "Écris un message." };
  const race = await db.race.findUnique({ where: { id: raceId } });
  if (!race) return { error: "Course introuvable." };
  await db.raceMessage.create({ data: { raceId, userId: me.id, text: message } });
  notify("courses", { title: race.name, body: `${me.firstName} : ${message.slice(0, 120)}`, url: `/admin/courses/${raceId}` }, me.id);
  return done("Message envoyé.");
}

export async function deleteMessage(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser();
  await db.raceMessage.deleteMany({ where: { id: text(f, "id", 40), ...(can(me.role, "courses") ? {} : { userId: me.id }) } });
  return done("Message supprimé.");
}

/* ── Sondages ── */

export async function createPoll(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("sonder");
  const question = text(f, "question", 200);
  const labels = [...new Set(text(f, "options", 1500).split("\n").map((l) => l.trim().slice(0, 100)).filter(Boolean))];
  if (!question || labels.length < 2 || labels.length > 12) return { error: "Une question et entre 2 et 12 réponses (une par ligne)." };
  const poll = await db.poll.create({ data: { question, multiple: !!f.get("multiple"), options: { create: labels.map((label, rank) => ({ label, rank })) } } });
  notify("sondages", { title: "Nouveau sondage", body: question, url: "/admin/sondages" }, me.id);
  return { ...done("Sondage ouvert."), id: poll.id };
}

export async function answerPoll(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("sondages");
  const poll = await db.poll.findUnique({ where: { id: text(f, "id", 40) }, include: { options: true } });
  if (!poll || poll.closed) return { error: "Ce sondage est clos." };
  const ids = poll.options.map((o) => o.id);
  const chosen = f.getAll("option").map(String).filter((o) => ids.includes(o)).slice(0, poll.multiple ? ids.length : 1);
  if (!chosen.length) return { error: "Choisis une réponse." };
  await db.$transaction([
    db.pollAnswer.deleteMany({ where: { userId: me.id, optionId: { in: ids } } }),
    ...chosen.map((optionId) => db.pollAnswer.create({ data: { optionId, userId: me.id } })),
  ]);
  return done("Réponse enregistrée.");
}

export async function managePoll(_: Result, f: FormData): Promise<Result> {
  await requireUser("sonder");
  const id = text(f, "id", 40), intent = f.get("intent");
  if (intent === "delete") { await db.poll.deleteMany({ where: { id } }); return done("Sondage supprimé."); }
  await db.poll.updateMany({ where: { id }, data: { closed: intent === "close" } });
  return done(intent === "close" ? "Sondage clos." : "Sondage rouvert.");
}
