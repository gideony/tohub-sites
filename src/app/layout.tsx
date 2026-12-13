import type { Metadata } from "next";
import { Inter, Sora } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ToHub Sites — Criador de sites white-label",
    template: "%s | ToHub Sites",
  },
  description:
    "Crie e gerencie sites de clientes com editor visual, subdominio proprio, leads e planos — plataforma white-label da ToHub.",
};

/**
 * Aplica o tema salvo (ou o do sistema) antes da primeira pintura,
 * evitando flash de tema errado. A classe `dark` vive no <html>.
 */
const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem("tohub-theme");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (stored === "dark" || (!stored && prefersDark)) {
      document.documentElement.classList.add("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${sora.variable} ${inter.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
