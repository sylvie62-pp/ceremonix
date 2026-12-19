import type { Metadata, Viewport } from "next";
import { Inter, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "Ceremonix · Gestion des invités pour mariages, baptêmes et cérémonies",
  description:
    "Vos invités, leurs confirmations et l'accueil du jour J, gérés depuis votre téléphone. Invitations WhatsApp, confirmations en direct, contrôle à l'entrée.",
};

export const viewport: Viewport = { themeColor: "#4B2A7B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${body.variable} ${display.variable}`}>
      <body className="font-sans text-ink bg-white antialiased">{children}</body>
    </html>
  );
}
