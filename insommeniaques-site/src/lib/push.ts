import "server-only";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { after } from "next/server";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { db } from "./db";
import { topicsFor, type Topic } from "./topics";

const FILE = path.join(process.cwd(), "data", "vapid.json");
type Keys = { publicKey: string; privateKey: string };

/** Clés d'envoi : créées au premier besoin et gardées avec les données, rien à configurer. */
async function keys(): Promise<Keys> {
  const read = async () => JSON.parse(await readFile(FILE, "utf8")) as Keys;
  try {
    return await read();
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(generateVAPIDKeys()), { flag: "wx", mode: 0o600 }).catch((e) => { if (e.code !== "EEXIST") throw e; });
  return read();
}

export const publicKey = async () => (await keys()).publicKey;

export type Message = { title: string; body: string; url: string };

export async function send(targets: { endpoint: string; p256dh: string; auth: string }[], message: Message) {
  if (!targets.length) return 0;
  const site = process.env.SITE_URL;
  const subject = process.env.MAIL_FROM ? `mailto:${process.env.MAIL_FROM}` : site?.startsWith("https://") ? site : "mailto:lesinsommeniaques.asso@gmail.com";
  const vapidDetails = { subject, ...(await keys()) };
  const results = await Promise.all(targets.map(async ({ endpoint, p256dh, auth }) => {
    try {
      await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), { vapidDetails, timeout: 10000, TTL: 86400 });
      return 1;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      // appareil désabonné : on l'oublie
      if (status === 404 || status === 410) await db.pushSubscription.deleteMany({ where: { endpoint } });
      else console.error("notification non envoyée:", status ?? (e as Error).message);
      return 0;
    }
  }));
  return results.filter(Boolean).length;
}

/** Prévient les appareils des comptes concernés par le sujet et qui ne l'ont pas coupé, après la réponse pour ne rien ralentir. */
export function notify(topic: Topic, message: Message, except?: string) {
  after(async () => {
    try {
      const subs = await db.pushSubscription.findMany({ where: { session: { expiresAt: { gt: new Date() }, ...(except && { userId: { not: except } }) } }, include: { session: { select: { user: { select: { role: true, muted: true } } } } } });
      await send(subs.filter(({ session: { user } }) => topicsFor(user.role).includes(topic) && !user.muted.includes(topic)), message);
    } catch (e) {
      console.error("notifications:", (e as Error).message);
    }
  });
}
