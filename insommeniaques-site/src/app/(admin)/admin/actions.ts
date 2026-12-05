"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { done, files, isDay, text } from "@/lib/form";
import { THEMES } from "@/lib/themes";
import { redirect } from "next/navigation";
import { closeSession, digest, openSession, requireUser } from "@/lib/auth";
import { checkPassword, hashPassword, parisDate } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { day, DEFAULT_PLACE } from "@/lib/format";
import { invite, INVITE_DAYS } from "@/lib/invite";
import { authenticate } from "@/lib/login";
import { mailReady } from "@/lib/mail";
import { removeFile, saveFile, SLOTS, type Slot } from "@/lib/media";
import { notify } from "@/lib/push";
import { can, ROLES } from "@/lib/roles";
import { topicsFor } from "@/lib/topics";
import type { Result } from "./ActionForm";

const MIN_PASSWORD = 10;
const emailOk = (e: string) => /^\S+@\S+\.\S+$/.test(e);

/* ── Connexion ── */

export async function login(_: Result, f: FormData): Promise<Result> {
  const found = await authenticate(text(f, "email"), String(f.get("password") ?? ""));
  if ("error" in found) return { error: found.error };
  await openSession(found.user.id);
  redirect("/admin");
}

/** Envoie un lien de nouveau mot de passe. La réponse est la même que le compte existe ou non. */
export async function forgotPassword(_: Result, f: FormData): Promise<Result> {
  if (!mailReady()) return { error: "L'envoi d'e-mails n'est pas configuré : demande un nouveau lien à un administrateur." };
  const email = text(f, "email").toLowerCase();
  if (!emailOk(email)) return { error: "E-mail invalide." };
  after(async () => {
    const user = await db.user.findUnique({ where: { email }, include: { tokens: true } });
    // seulement les personnes déjà invitées, et pas plus d'un e-mail par quart d'heure
    if (!user || (!user.passwordHash && !user.tokens.length)) return;
    if (user.tokens.some((t) => t.expiresAt.getTime() > Date.now() + INVITE_DAYS * 86400000 - 15 * 60000)) return;
    const sent = await invite(user);
    if (sent.error) console.error("mot de passe oublié:", sent.error);
  });
  return { ok: "Si un compte existe avec cet e-mail, un lien vient de partir. Pense à regarder dans les indésirables. Rien reçu ? Réessaie dans 15 minutes." };
}

/** Premier lancement : crée l'administrateur. En production, exige la variable SETUP_CODE. */
export async function setup(_: Result, f: FormData): Promise<Result> {
  if (await db.user.count()) return { error: "Le back-office est déjà configuré." };
  if (process.env.NODE_ENV === "production" && (!process.env.SETUP_CODE || f.get("code") !== process.env.SETUP_CODE)) return { error: "Code d'installation incorrect." };
  const firstName = text(f, "firstName", 60), lastName = text(f, "lastName", 60), email = text(f, "email").toLowerCase(), password = String(f.get("password") ?? "");
  if (!firstName || !lastName || !emailOk(email)) return { error: "Prénom, nom et e-mail sont obligatoires." };
  if (password.length < MIN_PASSWORD) return { error: `Mot de passe : ${MIN_PASSWORD} caractères au minimum.` };
  const user = await db.user.create({ data: { firstName, lastName, email, passwordHash: hashPassword(password), role: "ADMIN" } });
  await openSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await closeSession();
  redirect("/admin/connexion");
}

/* ── Sorties ── */

const eventData = (f: FormData) => {
  const theme = text(f, "theme", 20);
  return { theme: Object.hasOwn(THEMES, theme) ? theme : "", eventTitle: text(f, "eventTitle", 60) };
};

const tellRuns = (title: string, body: string, except: string) => notify("sorties", { title, body, url: "/admin/encadrement" }, except);

export async function addRuns(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("sorties");
  const days = f.getAll("dates").map(String);
  if (!days.length) return { error: "Choisis au moins un jour dans le calendrier." };
  if (days.length > 60) return { error: "60 jours au maximum à la fois." };
  const dates = days.map((d) => (isDay(d) ? parisDate(d, text(f, "time", 5)) : null));
  if (dates.some((d) => !d)) return { error: "Date ou heure invalide." };
  const data = { place: text(f, "place") || DEFAULT_PLACE, note: text(f, "note"), ...eventData(f) };
  if (f.get("kind") === "off") {
    for (const [i, startsAt] of (dates as Date[]).entries()) {
      // les sorties déjà déclarées ce jour-là passent en « pas de run », sinon on en crée une annulée
      const from = parisDate(days[i], "00:00")!, to = parisDate(days[i], "23:59")!;
      const { count } = await db.run.updateMany({ where: { startsAt: { gte: from, lte: to } }, data: { cancelled: true, note: data.note, alert: "" } });
      if (!count) await db.run.create({ data: { startsAt, place: data.place, note: data.note, cancelled: true } });
    }
    tellRuns("Pas de run", (dates as Date[]).map(day).join(", "), me.id);
    return done(`« Pas de run » annoncé pour ${days.length} jour(s).`);
  }
  let added = 0;
  for (const startsAt of dates as Date[]) {
    if (await db.run.findUnique({ where: { startsAt } })) continue;
    await db.run.create({ data: { startsAt, ...data } });
    added++;
  }
  if (added) tellRuns("Nouvelles sorties", (dates as Date[]).map(day).join(", "), me.id);
  return added ? done(`${added} sortie(s) ajoutée(s).${added < days.length ? " Les dates déjà prises ont été ignorées." : ""}`) : { error: "Une sortie existe déjà à ces dates." };
}

export async function updateRun(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("sorties");
  const id = text(f, "id"), intent = f.get("intent");
  const before = await db.run.findUnique({ where: { id } });
  const tell = (title: string, extra = "") => before && tellRuns(title, [day(before.startsAt), extra].filter(Boolean).join(" · "), me.id);
  if (intent === "delete") { await db.run.deleteMany({ where: { id } }); tell("Sortie supprimée"); return done("Sortie supprimée."); }
  if (intent === "alert") {
    const alert = text(f, "alert");
    await db.run.updateMany({ where: { id }, data: { alert } });
    if (alert) tell("Alerte sur une sortie", alert);
    return done(alert ? "Alerte publiée sur le site." : "Alerte retirée.");
  }
  if (intent === "toggle") {
    const run = before;
    if (!run) return { error: "Sortie introuvable." };
    await db.run.update({ where: { id }, data: { cancelled: !run.cancelled, note: text(f, "note"), alert: "" } });
    tell(run.cancelled ? "Sortie rétablie" : "Sortie annulée", text(f, "note"));
    return done(run.cancelled ? "Sortie rétablie." : "Sortie annulée.");
  }
  const startsAt = parisDate(text(f, "date", 10), text(f, "time", 5));
  if (!startsAt) return { error: "Date ou heure invalide." };
  if (await db.run.findFirst({ where: { startsAt, NOT: { id } } })) return { error: "Une autre sortie existe déjà à cette date." };
  await db.run.update({ where: { id }, data: { startsAt, place: text(f, "place") || DEFAULT_PLACE, note: text(f, "note"), ...eventData(f) } });
  tellRuns("Sortie modifiée", day(startsAt), me.id);
  return done("Sortie modifiée.");
}

/* ── Photos et vidéos ── */

export async function addMedia(_: Result, f: FormData): Promise<Result> {
  await requireUser("medias");
  const slot = text(f, "slot", 20) as Slot;
  if (!Object.hasOwn(SLOTS, slot)) return { error: "Emplacement inconnu." };
  const list = files(f, "files");
  if (!list.length) return { error: "Choisis un fichier." };
  let added = 0;
  try {
    for (const file of slot === "parvis" ? list : list.slice(0, 1)) {
      const url = await saveFile(file, SLOTS[slot].video);
      if (slot !== "parvis") await clearSlot(slot);
      await db.media.create({ data: { slot, url, alt: text(f, "alt") } });
      added++;
    }
  } catch (e) {
    revalidatePath("/", "layout");
    return { error: `${(e as Error).message}${added ? ` (${added} fichier(s) déjà ajouté(s))` : ""}` };
  }
  return done(slot === "parvis" ? `${added} photo(s) ajoutée(s).` : "Remplacé sur le site.");
}

async function clearSlot(slot: string) {
  for (const m of await db.media.findMany({ where: { slot } })) await removeFile(m.url);
  await db.media.deleteMany({ where: { slot } });
}

export async function editMedia(_: Result, f: FormData): Promise<Result> {
  await requireUser("medias");
  const intent = f.get("intent");
  if (intent === "reset") {
    const slot = text(f, "slot", 20);
    if (slot === "parvis") return { error: "Supprime les photos une par une." };
    await clearSlot(slot);
    return done("Fichier d'origine rétabli.");
  }
  const m = await db.media.findUnique({ where: { id: text(f, "id") } });
  if (!m) return { error: "Photo introuvable." };
  if (intent === "top") {
    await db.media.update({ where: { id: m.id }, data: { createdAt: new Date() } });
    return done("Photo mise en premier.");
  }
  if (intent === "delete") {
    await db.media.delete({ where: { id: m.id } });
    await removeFile(m.url);
    return done("Photo supprimée.");
  }
  await db.media.update({ where: { id: m.id }, data: { alt: text(f, "alt") } });
  return done("Description enregistrée.");
}

/* ── Membres ── */

/** Photo envoyée avec un formulaire de profil : `undefined` = inchangée. */
async function newPhoto(f: FormData, old: string | null) {
  const [file] = files(f, "photo");
  if (!file && !f.get("removePhoto")) return undefined;
  const url = file ? await saveFile(file, false) : null;
  await removeFile(old);
  return url;
}

export async function saveMember(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("membres");
  const id = text(f, "id");
  const current = id ? await db.user.findUnique({ where: { id } }) : null;
  if (id && !current) return { error: "Membre introuvable." };
  const firstName = text(f, "firstName", 60), lastName = text(f, "lastName", 60), email = text(f, "email").toLowerCase() || null;
  const role = text(f, "role", 10), sendInvite = !current && !!f.get("invite");
  if (!firstName || !lastName) return { error: "Prénom et nom sont obligatoires." };
  if (!Object.hasOwn(ROLES, role)) return { error: "Rôle inconnu." };
  if (email && !emailOk(email)) return { error: "E-mail invalide." };
  if (sendInvite && !email) return { error: "Il faut un e-mail pour envoyer l'invitation (ou décoche la case)." };
  if (email && (await db.user.findFirst({ where: { email, NOT: { id } } }))) return { error: "Cet e-mail est déjà utilisé." };
  if (current?.id === me.id && (role !== "ADMIN" || !email)) return { error: "Tu ne peux retirer ni ton rôle d'administrateur ni ton e-mail." };
  let photo;
  try { photo = await newPhoto(f, current?.photo ?? null); } catch (e) { return { error: (e as Error).message }; }
  const data = { firstName, lastName, email, role, title: text(f, "title", 60), phone: text(f, "phone", 30), showOnSite: !!f.get("showOnSite"), photo };
  if (current) {
    await db.user.update({ where: { id }, data });
    // une invitation partie à l'ancienne adresse ne doit plus fonctionner
    if (email !== current.email) await db.token.deleteMany({ where: { userId: id } });
    return done("Fiche enregistrée.");
  }
  const user = await db.user.create({ data });
  if (!sendInvite) return { ...done(`${firstName} ${lastName} a été ajouté.`), id: user.id };
  const sent = await invite(user);
  revalidatePath("/", "layout");
  return { ...sent, id: user.id, ok: sent.ok && `${firstName} ${lastName} a été ajouté. ${sent.ok}` };
}

export async function inviteMember(_: Result, f: FormData): Promise<Result> {
  await requireUser("membres");
  const user = await db.user.findUnique({ where: { id: text(f, "id") } });
  if (!user) return { error: "Membre introuvable." };
  const sent = await invite(user);
  revalidatePath("/admin", "layout");
  return sent;
}

/** La personne invitée choisit son mot de passe et complète sa fiche. */
export async function acceptInvite(_: Result, f: FormData): Promise<Result> {
  const id = digest(text(f, "token", 100));
  const token = await db.token.findFirst({ where: { id, expiresAt: { gt: new Date() } }, include: { user: true } });
  if (!token) return { error: "Ce lien n'est plus valable. Demande une nouvelle invitation." };
  const firstName = text(f, "firstName", 60), lastName = text(f, "lastName", 60), password = String(f.get("password") ?? "");
  if (!firstName || !lastName) return { error: "Prénom et nom sont obligatoires." };
  if (password.length < MIN_PASSWORD) return { error: `Mot de passe : ${MIN_PASSWORD} caractères au minimum.` };
  if (password !== String(f.get("password2") ?? "")) return { error: "Les deux mots de passe sont différents." };
  let photo;
  try { photo = await newPhoto(f, token.user.photo); } catch (e) { return { error: (e as Error).message }; }
  // usage unique, même en cas de double envoi
  if (!(await db.token.deleteMany({ where: { id } })).count) return { error: "Ce lien a déjà été utilisé." };
  await db.session.deleteMany({ where: { userId: token.userId } });
  await db.user.update({ where: { id: token.userId }, data: { firstName, lastName, phone: text(f, "phone", 30), showOnSite: !!f.get("showOnSite"), photo, passwordHash: hashPassword(password) } });
  await openSession(token.userId);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function deleteMember(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("membres");
  const id = text(f, "id");
  if (id === me.id) return { error: "Tu ne peux pas supprimer ton propre compte." };
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return { error: "Membre introuvable." };
  await db.user.delete({ where: { id } });
  await removeFile(user.photo);
  revalidatePath("/", "layout");
  redirect("/admin/membres");
}

export async function saveAccount(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser();
  const firstName = text(f, "firstName", 60), lastName = text(f, "lastName", 60), password = String(f.get("password") ?? "");
  if (!firstName || !lastName) return { error: "Prénom et nom sont obligatoires." };
  if (password) {
    if (!checkPassword(String(f.get("current") ?? ""), me.passwordHash)) return { error: "Mot de passe actuel incorrect." };
    if (password.length < MIN_PASSWORD) return { error: `Nouveau mot de passe : ${MIN_PASSWORD} caractères au minimum.` };
  }
  let photo;
  try { photo = await newPhoto(f, me.photo); } catch (e) { return { error: (e as Error).message }; }
  await db.user.update({ where: { id: me.id }, data: { firstName, lastName, phone: text(f, "phone", 30), showOnSite: !!f.get("showOnSite"), photo, ...(password && { passwordHash: hashPassword(password) }) } });
  if (password) { await db.session.deleteMany({ where: { userId: me.id } }); await db.token.deleteMany({ where: { userId: me.id } }); await openSession(me.id); }
  return done("Profil enregistré.");
}

export async function saveNotifications(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser();
  const wanted = f.getAll("topic").map(String);
  await db.user.update({ where: { id: me.id }, data: { muted: topicsFor(me.role).filter((t) => !wanted.includes(t)) } });
  return done("Choix enregistrés.");
}

/* ── Candidatures ── */

export async function vote(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("candidatures");
  const applicationId = text(f, "id"), value = text(f, "value", 10), comment = text(f, "comment", 1000);
  if (!["POUR", "CONTRE", "NEUTRE"].includes(value)) return { error: "Choisis un avis." };
  const a = await db.application.findUnique({ where: { id: applicationId } });
  if (a?.status !== "EN_ATTENTE") return { error: "Cette candidature n'est plus ouverte au vote." };
  await db.vote.upsert({ where: { applicationId_userId: { applicationId, userId: me.id } }, create: { applicationId, userId: me.id, value, comment }, update: { value, comment } });
  return done("Avis enregistré.");
}

export async function decide(_: Result, f: FormData): Promise<Result> {
  const me = await requireUser("candidatures");
  if (!can(me.role, "decider")) return { error: "Réservé au bureau." };
  const id = text(f, "id"), status = text(f, "status", 12);
  if (status === "SUPPRIMER") {
    await db.application.deleteMany({ where: { id } });
    revalidatePath("/", "layout");
    redirect("/admin/candidatures");
  }
  if (!["EN_ATTENTE", "ACCEPTEE", "REFUSEE"].includes(status)) return { error: "Décision inconnue." };
  const a = await db.application.update({ where: { id }, data: { status } });
  if (status !== "EN_ATTENTE") notify("candidatures", { title: status === "ACCEPTEE" ? "Candidature acceptée" : "Candidature refusée", body: `${a.firstName} ${a.lastName}`, url: `/admin/candidatures/${id}` }, me.id);
  return done("Décision enregistrée.");
}
