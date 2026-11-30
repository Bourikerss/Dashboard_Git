import type { NextConfig } from "next";

/**
 * Deux modes :
 * - serveur (défaut) : `npm run dev` en local ou hébergement Node (Vercel) — données en direct ;
 * - statique (STATIC_SITE=1) : export HTML pour GitHub Pages — dépôts publics, données figées au build.
 */
const isStatic = process.env.STATIC_SITE === "1";
// Chemin du site GitHub Pages : https://<user>.github.io/<repo>/
const basePath = isStatic ? (process.env.PAGES_BASE_PATH ?? "") : "";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_STATIC_SITE: isStatic ? "1" : "",
  },
  ...(isStatic
    ? {
        output: "export" as const,
        basePath,
        trailingSlash: true,
        // Les fichiers propres au mode serveur (proxy, Server Action) portent l'extension
        // `.server.ts` et ne sont reconnus qu'en mode serveur.
        pageExtensions: ["tsx", "ts"],
      }
    : {
        pageExtensions: ["tsx", "ts", "server.ts"],
        async headers() {
          return [
            {
              // Pas d'indexation par les moteurs de recherche.
              source: "/:path*",
              headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
            },
          ];
        },
      }),
  turbopack: {
    // Site statique : la Server Action est remplacée par un module vide.
    ...(isStatic ? { resolveAlias: { "@/app/actions": "./src/app/actions.static.ts" } } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Pas d'optimisation d'images distantes : le README utilise de simples <img>.
    unoptimized: true,
  },
};

export default nextConfig;
