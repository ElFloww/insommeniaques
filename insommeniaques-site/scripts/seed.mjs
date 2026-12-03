// Première installation seulement : la galerie du parvis démarre avec les photos de la vitrine.
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
if (existsSync(".env")) process.loadEnvFile();
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
if (!(await db.user.count()) && !(await db.media.count())) {
  await db.media.createMany({ data: ["groupe", "coureurs-1", "coureurs-2", "coureurs-3", "coureurs-4"].map((n, i) => ({ slot: "parvis", url: `/img/${n}.webp`, createdAt: new Date(Date.now() - i * 1000) })) });
}
await db.$disconnect();
