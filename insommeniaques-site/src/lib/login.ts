import "server-only";
import { checkPassword, hashPassword } from "./core.mjs";
import { db } from "./db";

// shortcut: compteur en mémoire, remis à zéro au redémarrage ; passer en base si plusieurs instances.
const failures = new Map<string, { n: number; until: number }>();
const DUMMY = hashPassword("compte inexistant");

/** Vérifie e-mail et mot de passe, avec blocage après 5 échecs. Sert au back-office et à l'API. */
export async function authenticate(address: string, password: string) {
  const email = address.trim().toLowerCase().slice(0, 200), now = Date.now();
  const fail = failures.get(email);
  if (fail && fail.until > now && fail.n >= 5) return { error: "Trop d'essais. Réessaie dans 15 minutes.", status: 429 };
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  const good = checkPassword(password, user?.passwordHash ?? DUMMY);
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  if (!user?.passwordHash || !good) {
    if (failures.size > 1000) failures.clear();
    failures.set(email, { n: fail && fail.until > now ? fail.n + 1 : 1, until: now + 15 * 60000 });
    return { error: "E-mail ou mot de passe incorrect.", status: 401 };
  }
  failures.delete(email);
  return { user };
}
