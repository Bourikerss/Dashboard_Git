/**
 * Remplace `./actions.ts` dans le build du site statique (alias dans next.config.ts) :
 * l'export statique n'accepte pas les Server Actions, et le bouton Rafraîchir n'y est pas affiché.
 */
export async function refreshData(): Promise<void> {}
