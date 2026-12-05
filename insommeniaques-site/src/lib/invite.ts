import "server-only";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import type { User } from "@prisma/client";
import type { Result } from "@/app/(admin)/admin/ActionForm";
import { digest } from "./auth";
import { db } from "./db";
import { mailReady, sendMail } from "./mail";

export const INVITE_DAYS = 7;

/** Lien à usage unique par lequel la personne choisit elle-même son mot de passe. */
export async function invite(user: User): Promise<Result> {
  if (!user.email) return { error: "Ajoute d'abord un e-mail à cette fiche." };
  // En production l'adresse du site ne doit pas venir de la requête.
  const base = process.env.SITE_URL?.replace(/\/$/, "") ?? (process.env.NODE_ENV === "production" ? null : `http://${(await headers()).get("host")}`);
  if (!base) return { error: "Définis la variable SITE_URL avant d'inviter quelqu'un." };
  const token = randomBytes(32).toString("base64url");
  await db.token.deleteMany({ where: { userId: user.id } });
  await db.token.create({ data: { id: digest(token), userId: user.id, expiresAt: new Date(Date.now() + INVITE_DAYS * 86400000) } });
  const link = `${base}/admin/invitation/${token}`;
  const subject = user.passwordHash ? "Choisis un nouveau mot de passe" : "Ton accès aux Insommeniaques";
  const body = `Salut ${user.firstName},\n\n${user.passwordHash ? "Voici le lien pour choisir un nouveau mot de passe" : "Un compte a été créé pour toi. Choisis ton mot de passe et complète tes informations ici"} :\n${link}\n\nCe lien est personnel et valable ${INVITE_DAYS} jours.\n\nLes Insommeniaques`;
  const manual = { link, mailto: `mailto:${user.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
  if (!mailReady()) return { ok: "L'envoi automatique d'e-mails n'est pas encore configuré : transmets ce lien à la personne.", ...manual };
  try {
    await sendMail(user.email, subject, body);
  } catch (e) {
    console.error("invitation non envoyée:", (e as Error).message);
    return { error: "L'e-mail n'est pas parti. Tu peux transmettre ce lien toi-même.", ...manual };
  }
  return { ok: `E-mail envoyé à ${user.email}.` };
}
