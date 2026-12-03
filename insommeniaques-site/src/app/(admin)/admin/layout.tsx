import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "Back-office · Les Insommeniaques", icons: { icon: "/img/logo.png" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
