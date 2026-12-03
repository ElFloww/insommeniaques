import "server-only";
import type { User } from "@prisma/client";
import { distances } from "./activity";
import { dayStart } from "./core.mjs";
import { db } from "./db";
import { can } from "./roles";

// Les champs sont toujours choisis un à un : ni mot de passe ni jeton ne doivent sortir d'ici.
const NAME = { select: { id: true, firstName: true, lastName: true } };
const MEMBER = { id: true, firstName: true, lastName: true, email: true, phone: true, role: true, title: true, photo: true, showOnSite: true, createdAt: true };
export const profile = (u: User) => Object.fromEntries(Object.keys(MEMBER).map((k) => [k, u[k as keyof User]]));
const period = (past: boolean) => (past ? { lt: dayStart() } : { gte: dayStart() });

export const runs = (me: User | null, past: boolean) =>
  db.run.findMany({
    where: { startsAt: period(past) }, orderBy: { startsAt: past ? "desc" : "asc" }, take: 200,
    include: me && can(me.role, "encadrement") ? { coachings: { select: { pace: true, user: NAME } } } : undefined,
  });

export async function races(past: boolean) {
  const list = await db.race.findMany({ where: { date: period(past) }, orderBy: { date: past ? "desc" : "asc" }, take: 200, include: { _count: { select: { entries: { where: { status: "PARTICIPE" } } } } } });
  return list.map(({ _count, ...r }) => ({ ...r, distances: distances(r.distances), participants: _count.entries }));
}

export async function race(id: string, me: User | null) {
  const found = await db.race.findUnique({ where: { id } });
  if (!found) return null;
  const base = { ...found, distances: distances(found.distances) };
  if (!me) return base; // sans compte : aucun nom ni message
  const entries = await db.raceEntry.findMany({ where: { raceId: id }, select: { status: true, distance: true, user: NAME } });
  const messages = await db.raceMessage.findMany({ where: { raceId: id }, orderBy: { createdAt: "asc" }, select: { id: true, text: true, createdAt: true, user: NAME } });
  return { ...base, entries, messages };
}

export const team = () => db.user.findMany({ where: { showOnSite: true }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true, title: true, photo: true } });
export const media = () => db.media.findMany({ orderBy: { createdAt: "desc" } });
export const members = () => db.user.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: MEMBER });
export const member = (id: string) => db.user.findUnique({ where: { id }, select: MEMBER });
export const polls = () => db.poll.findMany({ orderBy: [{ closed: "asc" }, { createdAt: "desc" }], include: { options: { orderBy: { rank: "asc" }, include: { answers: { select: { user: NAME } } } } } });

const VOTES = { votes: { select: { value: true, comment: true, updatedAt: true, user: NAME } } };
export const applications = () => db.application.findMany({ orderBy: { createdAt: "desc" }, include: VOTES });
export const application = (id: string) => db.application.findUnique({ where: { id }, include: VOTES });
