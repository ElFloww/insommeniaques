import type { Metadata, Viewport } from "next";
import "./site.css";
import { Header } from "./Header";

export const metadata: Metadata = {
  title: "Les Insommeniaques · Running club Amiens",
  description: "Running club à Amiens. Départ du parvis de la cathédrale, gratuit, sans inscription, 5 groupes d'allure.",
  icons: { icon: "/img/logo.png" },
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700..900&family=Archivo:wght@400..800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
