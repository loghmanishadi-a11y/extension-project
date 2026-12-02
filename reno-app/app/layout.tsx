import type { Metadata } from "next";
import Link from "next/link";
import { DbBanner } from "@/components/DbBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Réno salle de bain",
  description: "Liste de souhaits et catalogue de produits pour la rénovation de la salle de bain",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-CA">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand__logo">🛁</span> Réno salle de bain
          </Link>
          <nav>
            <Link href="/">Liste de souhaits</Link>
            <Link href="/catalogue">Catalogue</Link>
          </nav>
        </header>
        <main className="container">
          <DbBanner />
          {children}
        </main>
      </body>
    </html>
  );
}
