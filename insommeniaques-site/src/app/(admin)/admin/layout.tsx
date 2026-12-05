import type { Metadata, Viewport } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "Back-office · Les Insommeniaques", icons: { icon: "/img/logo.png", apple: "/img/app-180.png" }, robots: { index: false, follow: false }, manifest: "/admin.webmanifest", appleWebApp: { capable: true, title: "Bénévoles" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1120" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
