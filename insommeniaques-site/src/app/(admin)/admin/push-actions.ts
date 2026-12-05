"use server";
import { requireUser, sessionId } from "@/lib/auth";
import { pushEndpoint } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { send } from "@/lib/push";

type Sub = { endpoint?: string; keys?: Record<string, string> };

/** Rattache cet appareil à la connexion en cours. */
export async function subscribePush(sub: Sub) {
  await requireUser();
  const endpoint = pushEndpoint(String(sub?.endpoint ?? "")), { p256dh, auth } = sub?.keys ?? {};
  const key = (k: unknown): k is string => typeof k === "string" && /^[\w+/=-]{16,200}$/.test(k);
  if (!endpoint || !key(p256dh) || !key(auth)) return false;
  const data = { sessionId: (await sessionId())!, p256dh, auth };
  await db.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
  return true;
}

export async function unsubscribePush(endpoint: string) {
  const me = await requireUser();
  await db.pushSubscription.deleteMany({ where: { endpoint: String(endpoint), session: { userId: me.id } } });
}

export async function testPush(endpoint: string) {
  const me = await requireUser();
  const mine = await db.pushSubscription.findMany({ where: { endpoint: String(endpoint), session: { userId: me.id } } });
  return (await send(mine, { title: "Les Insommeniaques", body: "Les notifications fonctionnent.", url: "/admin" })) > 0;
}
