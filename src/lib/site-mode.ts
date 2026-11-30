/**
 * Mode « site statique » (GitHub Pages) : activé uniquement au build par STATIC_SITE=1
 * (voir next.config.ts et .github/workflows/pages.yml).
 *
 * Dans ce mode, le site est public : seules les données des dépôts PUBLICS sont lues,
 * pour l'utilisateur DASHBOARD_LOGIN, et figées au moment du build.
 */
export const IS_STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
