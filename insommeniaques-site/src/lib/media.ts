import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { db } from "./db";
import { sniff } from "./core.mjs";

export const UPLOADS = path.join(process.cwd(), "data", "uploads");
const MB = 1024 * 1024;

const pexels = (p: string, w: number) => `https://images.pexels.com/photos/${p}?auto=compress&cs=tinysrgb&w=${w}`;
const run = (id: string, name: string) => pexels(`${id}/pexels-photo-${id}/free-photo-of-${name}.jpeg`, 900);

/** Emplacements du site. `parvis` est une galerie ; les autres ont un seul fichier, avec un fichier d'origine. */
export const SLOTS = {
  parvis: { label: "Vu sur le parvis (galerie)", video: false, fallback: "" },
  hero: { label: "Vidéo d'ouverture", video: true, fallback: "/video/hero.mp4" },
  club: { label: "Grande photo du club", video: false, fallback: "/img/groupe.webp" },
  "allure-500": { label: "Allure 5'00", video: false, fallback: run("38693209", "nighttime-urban-marathon-runner-in-colorful-gear") },
  "allure-530": { label: "Allure 5'30", video: false, fallback: run("38693127", "night-marathon-runner-in-urban-setting") },
  "allure-600": { label: "Allure 6'00", video: false, fallback: run("38693226", "night-marathon-race-with-athlete-running") },
  "allure-630": { label: "Allure 6'30", video: false, fallback: run("38693184", "night-marathon-runners-in-urban-setting") },
  "allure-700": { label: "Allure 7'00", video: false, fallback: run("38693138", "night-marathon-runners-in-urban-scene") },
  "kit-shoe": { label: "Équipement : chaussures", video: false, fallback: pexels("260044/pexels-photo-260044.jpeg", 700) },
  "kit-lamp": { label: "Équipement : frontale", video: false, fallback: pexels("34720620/pexels-photo-34720620/free-photo-of-mysterious-night-walk-with-headlamp-in-fog.jpeg", 700) },
  "kit-vest": { label: "Équipement : gilet", video: false, fallback: pexels("10378627/pexels-photo-10378627.jpeg", 700) },
  "kit-bottle": { label: "Équipement : gourde", video: false, fallback: pexels("4148942/pexels-photo-4148942.jpeg", 700) },
} as const;
export type Slot = keyof typeof SLOTS;

export async function siteMedia() {
  const all = await db.media.findMany({ orderBy: { createdAt: "desc" } });
  return {
    parvis: all.filter((m) => m.slot === "parvis"),
    url: (slot: Slot) => all.find((m) => m.slot === slot)?.url ?? SLOTS[slot].fallback,
  };
}

export async function saveFile(file: File, video: boolean) {
  const max = video ? 50 * MB : 25 * MB; // les photos arrivent déjà compressées par le navigateur
  if (file.size > max) throw new Error(`« ${file.name} » dépasse ${max / MB} Mo.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext || (ext === "mp4") !== video) throw new Error(`« ${file.name} » : format refusé (${video ? "MP4" : "JPG, PNG ou WebP"} attendu).`);
  // photos : redressées, réduites et débarrassées des métadonnées (position GPS comprise)
  const out = video ? buf : await sharp(buf).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer().catch(() => { throw new Error(`« ${file.name} » : image illisible.`); });
  const name = `${randomUUID()}.${video ? "mp4" : "webp"}`;
  await mkdir(UPLOADS, { recursive: true });
  await writeFile(path.join(UPLOADS, name), out);
  return `/media/${name}`;
}

export async function removeFile(url: string | null) {
  if (url?.startsWith("/media/")) await unlink(path.join(UPLOADS, path.basename(url))).catch(() => {});
}
