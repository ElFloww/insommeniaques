// API du club (voir API.md). Les écritures passent par les mêmes actions que le back-office : mêmes droits, mêmes contrôles.
import type { User } from "@prisma/client";
import * as admin from "@/app/(admin)/admin/actions";
import * as activity from "@/app/(admin)/admin/activity-actions";
import type { Result } from "@/app/(admin)/admin/ActionForm";
import * as read from "@/lib/api-read";
import { bearer, createSession, currentUser, digest } from "@/lib/auth";
import { toForm } from "@/lib/core.mjs";
import { db } from "@/lib/db";
import { authenticate } from "@/lib/login";
import { can, type Right } from "@/lib/roles";

export const dynamic = "force-dynamic";

/** null : public · "compte" : toute personne connectée · sinon le droit exigé. */
type Access = Right | "compte" | null;
type Ctx = { me: User | null; params: Record<string, string>; query: URLSearchParams };
type Route = { method: string; path: string; access: Access } & (
  | { read: (c: Ctx) => unknown }
  | { action: (prev: Result, f: FormData) => Promise<Result>; set?: Record<string, string> }
);

const get = (path: string, access: Access, fn: (c: Ctx) => unknown): Route => ({ method: "GET", path, access, read: fn });
/** `set` ajoute des champs au formulaire ; une valeur « :nom » reprend cette partie de l'adresse. */
const write = (method: string, path: string, access: Access, action: (prev: Result, f: FormData) => Promise<Result>, set?: Record<string, string>): Route => ({ method, path, access, action, set });
const past = (c: Ctx) => c.query.has("past");
const ID = { id: ":id" };

const ROUTES: Route[] = [
  get("me", "compte", (c) => read.profile(c.me!)),
  write("PUT", "me", "compte", admin.saveAccount),

  get("runs", null, (c) => read.runs(c.me, past(c))),
  write("POST", "runs", "sorties", admin.addRuns),
  write("PUT", "runs/:id", "sorties", admin.updateRun, { ...ID, intent: "" }),
  write("DELETE", "runs/:id", "sorties", admin.updateRun, { ...ID, intent: "delete" }),
  write("POST", "runs/:id/toggle", "sorties", admin.updateRun, { ...ID, intent: "toggle" }),
  write("POST", "runs/:id/alert", "sorties", admin.updateRun, { ...ID, intent: "alert" }),
  write("PUT", "runs/:id/coaching", "encadrement", activity.saveCoaching, { runId: ":id" }),
  write("DELETE", "runs/:id/coaching", "encadrement", activity.saveCoaching, { runId: ":id", pace: "" }),

  get("races", null, (c) => read.races(past(c))),
  get("races/:id", null, (c) => read.race(c.params.id, c.me)),
  write("POST", "races", "courses", activity.saveRace, { id: "" }),
  write("PUT", "races/:id", "courses", activity.saveRace, ID),
  write("DELETE", "races/:id", "courses", activity.deleteRace, ID),
  write("PUT", "races/:id/entry", "compte", activity.saveEntry, { raceId: ":id" }),
  write("DELETE", "races/:id/entry", "compte", activity.saveEntry, { raceId: ":id", status: "RETIRER" }),
  write("POST", "races/:id/messages", "compte", activity.postMessage, { raceId: ":id" }),
  write("DELETE", "messages/:id", "compte", activity.deleteMessage, ID),

  get("polls", "sondages", () => read.polls()),
  write("POST", "polls", "sonder", activity.createPoll),
  write("PUT", "polls/:id/answer", "sondages", activity.answerPoll, ID),
  write("POST", "polls/:id/close", "sonder", activity.managePoll, { ...ID, intent: "close" }),
  write("POST", "polls/:id/reopen", "sonder", activity.managePoll, { ...ID, intent: "open" }),
  write("DELETE", "polls/:id", "sonder", activity.managePoll, { ...ID, intent: "delete" }),

  get("media", null, () => read.media()),
  write("POST", "media", "medias", admin.addMedia),
  write("PUT", "media/:id", "medias", admin.editMedia, { ...ID, intent: "" }),
  write("POST", "media/:id/top", "medias", admin.editMedia, { ...ID, intent: "top" }),
  write("DELETE", "media/:id", "medias", admin.editMedia, { ...ID, intent: "delete" }),
  write("DELETE", "media/slots/:slot", "medias", admin.editMedia, { slot: ":slot", intent: "reset" }),

  get("team", null, () => read.team()),
  get("members", "annuaire", () => read.members()),
  get("members/:id", "annuaire", (c) => read.member(c.params.id)),
  write("POST", "members", "membres", admin.saveMember, { id: "" }),
  write("PUT", "members/:id", "membres", admin.saveMember, ID),
  write("DELETE", "members/:id", "membres", admin.deleteMember, ID),
  write("POST", "members/:id/invite", "membres", admin.inviteMember, ID),

  get("applications", "candidatures", () => read.applications()),
  get("applications/:id", "candidatures", (c) => read.application(c.params.id)),
  write("PUT", "applications/:id/vote", "candidatures", admin.vote, ID),
  write("POST", "applications/:id/decision", "decider", admin.decide, ID),
  write("DELETE", "applications/:id", "decider", admin.decide, { ...ID, status: "SUPPRIMER" }),
];

function match(pattern: string, parts: string[]) {
  const wanted = pattern.split("/");
  if (wanted.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (const [i, w] of wanted.entries()) {
    if (w.startsWith(":")) params[w.slice(1)] = parts[i];
    else if (w !== parts[i]) return null;
  }
  return params;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status: number) => json({ error }, status);

async function readForm(request: Request) {
  if (request.headers.get("content-type")?.startsWith("multipart/form-data")) return request.formData();
  const raw = await request.text();
  const body: unknown = raw ? JSON.parse(raw) : {};
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("objet attendu");
  return toForm(body as Record<string, unknown>);
}

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path, path = parts.join("/"), method = request.method;

  if (method === "POST" && path === "auth/login") {
    const form = await readForm(request).catch(() => null);
    if (!form) return fail("Corps de requête illisible.", 400);
    const found = await authenticate(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
    if ("error" in found) return fail(found.error!, found.status!);
    return json({ ...(await createSession(found.user.id)), user: read.profile(found.user) });
  }
  const token = await bearer();
  if (method === "POST" && path === "auth/logout") {
    if (token) await db.session.deleteMany({ where: { id: digest(token) } });
    return json({ ok: "Déconnecté." });
  }

  let route: Route | undefined, found: Record<string, string> = {};
  for (const r of ROUTES) {
    const p = r.method === method ? match(r.path, parts) : null;
    if (p) { route = r; found = p; break; }
  }
  if (!route) return fail("Adresse inconnue.", 404);

  // Seul le jeton compte : un cookie du navigateur ne suffit pas, ce qui écarte les requêtes forgées par un autre site.
  const me = token ? await currentUser() : null;
  if (token && !me) return fail("Jeton invalide ou expiré.", 401);
  if (route.access && !me) return fail("Connexion nécessaire.", 401);
  if (route.access && route.access !== "compte" && !can(me!.role, route.access)) return fail("Ton rôle ne permet pas cette action.", 403);

  if ("read" in route) {
    const data = await route.read({ me, params: found, query: new URL(request.url).searchParams });
    return data === null ? fail("Introuvable.", 404) : json(data);
  }

  const form = await readForm(request).catch(() => null);
  if (!form) return fail("Corps de requête illisible.", 400);
  for (const [k, v] of Object.entries(route.set ?? {})) form.set(k, v.startsWith(":") ? found[v.slice(1)] : v);
  try {
    const result = await route.action({}, form);
    return json(result, result.error ? 400 : 200);
  } catch (e) {
    // après une suppression, l'action redirige le back-office : pour l'API, c'est une réussite
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) return json({ ok: "Fait." });
    if ((e as { code?: string }).code === "P2025") return fail("Introuvable.", 404);
    console.error(`API ${method} ${path}:`, e);
    return fail("Erreur du serveur.", 500);
  }
}

export { handle as DELETE, handle as GET, handle as POST, handle as PUT };
