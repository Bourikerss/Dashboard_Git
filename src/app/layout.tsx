import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import Link from "next/link";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

// Polices auto-hébergées au build : aucune requête vers Google côté navigateur.
const title = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-title",
  display: "swap",
});
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Mes projets GitHub",
  description: "Les sites et dépôts GitHub de mes projets",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className={`h-full antialiased ${title.variable} ${body.variable}`}>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 pt-5 sm:px-6">
            <Link href="/" className="font-display text-lg font-bold">
              Mes projets
            </Link>
            <ThemeToggle />
          </header>
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
