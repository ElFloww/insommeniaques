import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { can, type Right } from "./roles";

const COOKIE = "ins_session";
const DAYS = 90; // les bénévoles restent connectés sur leur téléphone
export const digest = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 86400000);
  await db.session.create({ data: { id: digest(token), userId, expiresAt } });
  return { token, expiresAt };
}

/** Jeton envoyé par un client de l'API dans l'en-tête « Authorization: Bearer … ». */
export const bearer = async () => (await headers()).get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? null;

export async function openSession(userId: string) {
  const { token, expiresAt } = await createSession(userId);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.SITE_URL?.startsWith("http://"), path: "/", expires: expiresAt });
}

export async function closeSession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: digest(token) } });
  jar.delete(COOKIE);
}

/** Identifiant en base de la connexion en cours. */
export async function sessionId() {
  const token = (await bearer()) ?? (await cookies()).get(COOKIE)?.value;
  return token ? digest(token) : null;
}

export async function currentUser() {
  const id = await sessionId();
  if (!id) return null;
  const s = await db.session.findUnique({ where: { id }, include: { user: true } });
  return s && s.expiresAt > new Date() ? s.user : null;
}

/** À appeler dans chaque page et chaque action du back-office. */
export async function requireUser(right?: Right) {
  const user = await currentUser();
  if (!user) redirect("/admin/connexion");
  if (right && !can(user.role, right)) redirect("/admin");
  return user;
}
