// Logique pure, testée par scripts/test.mjs.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const RUN_MINUTES = 45;

export function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function checkPassword(password, stored) {
  const [salt, hash] = (stored || "").split(":");
  if (!salt || !hash) return false;
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, "hex"), 64), Buffer.from(hash, "hex"));
}

/** Corps JSON de l'API → champs de formulaire, pour passer par les mêmes contrôles que le back-office. */
export function toForm(body) {
  const f = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value === null || value === undefined || value === false) continue; // case non cochée
    if (key === "options" && Array.isArray(value)) f.append(key, value.join("\n")); // réponses d'un sondage : une par ligne
    else for (const v of [value].flat()) f.append(key, v === true ? "on" : String(v));
  }
  return f;
}

/** Type réel d'un fichier d'après ses premiers octets (on ne croit pas le navigateur). */
export function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (buf.toString("latin1", 4, 8) === "ftyp" && !/^(heic|heix|mif1|avif)/.test(buf.toString("latin1", 8, 12))) return "mp4";
  return null;
}

/** Décalage de Paris appliqué à une date/heure saisie "à l'heure d'Amiens". */
export function parisDate(date, time) {
  const guess = new Date(`${date}T${time}:00Z`);
  if (Number.isNaN(guess.getTime())) return null;
  const wall = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "medium" }).format(guess);
  return new Date(guess.getTime() - (new Date(wall.replace(" ", "T") + "Z").getTime() - guess.getTime()));
}

const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Date AAAA-MM-JJ vue d'Amiens. */
export const parisDay = (d) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d);

/** Jours de vacances { date: libellé } d'après le calendrier officiel (début inclus, jour de reprise exclu). */
export function holidayDays(records) {
  const days = {};
  for (const r of records) {
    if (r.population === "Enseignants") continue;
    const start = parisDay(new Date(r.start_date)), end = parisDay(new Date(r.end_date));
    let d = start;
    do { days[d] = r.description; d = addDays(d, 1); } while (d < end);
  }
  return days;
}

/** Jours fériés français d'une année { date: libellé }. */
export function publicHolidays(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const easter = `${y}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
  const fixed = { "01-01": "Jour de l'an", "05-01": "Fête du travail", "05-08": "Victoire 1945", "07-14": "Fête nationale", "08-15": "Assomption", "11-01": "Toussaint", "11-11": "Armistice", "12-25": "Noël" };
  return { ...Object.fromEntries(Object.entries(fixed).map(([k, v]) => [`${y}-${k}`, v])), [addDays(easter, 1)]: "Lundi de Pâques", [addDays(easter, 39)]: "Ascension", [addDays(easter, 50)]: "Lundi de Pentecôte" };
}

export const PACES = ["5'00", "5'30", "6'00", "6'30", "7'00"];
export const COACHES_PER_GROUP = 2;
/** Encadrants inscrits dans chaque groupe d'allure, et combien il en manque. */
export function coverage(coachings) {
  return PACES.map((pace) => {
    const people = coachings.filter((c) => c.pace === pace);
    return { pace, people, missing: Math.max(0, COACHES_PER_GROUP - people.length) };
  });
}

/** Lien externe saisi à la main : seulement http(s), sinon null. */
export function webLink(value) {
  if (!value) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return ["http:", "https:"].includes(u.protocol) && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

/** Minuit (heure d'Amiens) du jour courant : une sortie reste affichée jusqu'à 23:59 le jour même. */
export const dayStart = (now = new Date()) => parisDate(parisDay(now), "00:00");

/** Sorties du jour et à venir, prochaine sortie maintenue, et annonces à mettre en évidence. */
export function pickRuns(runs, now = new Date()) {
  const from = dayStart(now);
  const upcoming = runs.filter((r) => r.startsAt >= from).sort((a, b) => a.startsAt - b.startsAt);
  const next = upcoming.find((r) => !r.cancelled) || null;
  const within = (r, days) => r.startsAt - from < days * 86400000;
  // annulations annoncées un mois à l'avance, alertes deux semaines
  const notices = upcoming.filter((r) => (r.cancelled && within(r, 31)) || (!r.cancelled && r.alert && within(r, 15)));
  return { upcoming, next, notices };
}

const icsTime = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
const icsText = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");
// RFC 5545 : 75 octets par ligne au plus, sans couper un caractère
const icsFold = (line) => {
  let out = "", size = 0;
  for (const c of line) {
    const n = Buffer.byteLength(c);
    if (size + n > 75) { out += "\r\n "; size = 1; }
    out += c;
    size += n;
  }
  return out;
};

/** Fichier iCalendar des sorties. `title` : nom d'événement ou vide. */
export function calendar(runs, now = new Date(), name = "Les Insommeniaques") {
  const events = runs.flatMap((r) => [
    "BEGIN:VEVENT", `UID:${r.id}@insommeniaques`, `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(r.startsAt)}`, `DTEND:${icsTime(new Date(r.startsAt.getTime() + RUN_MINUTES * 60000))}`,
    `SUMMARY:${icsText([r.cancelled ? "ANNULÉE" : "", "Sortie Les Insommeniaques", r.title].filter(Boolean).join(" · "))}`,
    `LOCATION:${icsText(`${r.place}, Amiens`)}`,
    ...(r.note || r.alert ? [`DESCRIPTION:${icsText([r.alert, r.note].filter(Boolean).join("\n"))}`] : []),
    ...(r.cancelled ? ["TRANSP:TRANSPARENT"] : []),
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Les Insommeniaques//Sorties//FR", `X-WR-CALNAME:${icsText(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H", ...events, "END:VCALENDAR", ""].map(icsFold).join("\r\n");
}

/** Le serveur écrit à cette adresse : seuls les services de notification des navigateurs sont acceptés. */
export function pushEndpoint(value) {
  try {
    const u = new URL(value);
    const known = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
    return u.protocol === "https:" && !u.port && !u.username && known.test(u.hostname) && value.length <= 1000 ? u.href : null;
  } catch { return null; }
}
