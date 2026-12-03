import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// en local l'adresse de la base est dans .env ; sur le serveur, Docker Compose la fournit
if (existsSync(".env")) process.loadEnvFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" }, // vide pendant la construction de l'image
});
