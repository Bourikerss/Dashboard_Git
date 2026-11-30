import type { Metadata } from "next";
import Link from "next/link";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashboard GitHub",
  description: "Vue d'ensemble locale de mes dépôts GitHub",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <header className="sticky top-0 z-10 border-b border-border bg-bg/85 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
              <Link href="/" className="font-semibold tracking-tight">
                Dashboard GitHub
              </Link>
              <ThemeToggle />
            </div>
          </header>
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6">
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
