import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { UPLOADS } from "@/lib/media";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4" };

// Next ne sert pas les fichiers ajoutés à public/ après le build. Les requêtes partielles sont requises par Safari pour la vidéo.
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = /^[0-9a-f-]{36}\.(jpg|png|webp|mp4)$/.exec(name);
  const file = path.join(UPLOADS, name);
  const info = m && (await stat(file).catch(() => null));
  if (!m || !info) return new Response("Introuvable", { status: 404 });
  const headers: Record<string, string> = { "content-type": TYPES[m[1]], "accept-ranges": "bytes", "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, immutable" };
  let start = 0, end = info.size - 1, status = 200;
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (r && (r[1] || r[2])) {
    if (r[1]) { start = +r[1]; if (r[2]) end = Math.min(+r[2], end); }
    else start = Math.max(0, info.size - +r[2]);
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${info.size}` } });
    status = 206;
    headers["content-range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["content-length"] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, { status, headers });
}
