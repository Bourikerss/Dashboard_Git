import { NextResponse, type NextRequest } from "next/server";
import { AUTH_REALM, checkAuth } from "@/lib/basic-auth";

/** Protège tout le site (pages, données RSC, Server Actions) par identifiant + mot de passe. */
export async function proxy(request: NextRequest) {
  const decision = await checkAuth(request.headers.get("authorization"));

  if (decision === "allow") return NextResponse.next();

  if (decision === "misconfigured") {
    return new NextResponse("Site non configuré : définis DASHBOARD_PASSWORD dans les variables d'environnement.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  return new NextResponse("Authentification requise.", {
    status: 401,
    headers: {
      "www-authenticate": `Basic realm="${AUTH_REALM}", charset="UTF-8"`,
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export const config = {
  // Tout sauf les fichiers statiques du build (code JS/CSS déjà public dans le dépôt).
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
