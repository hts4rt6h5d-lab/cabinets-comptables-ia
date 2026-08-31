// La décision de routage du proxy, isolée en fonction pure pour être
// testable. Elle vivait en ligne dans src/proxy.ts, où rien ne garantissait
// qu'une route publique le reste : c'est exactement le défaut qui a fait
// sauter l'écran d'accueil directement sur /login en production.
//
// « Public » veut dire : visible sans être connecté. "/" en fait partie —
// c'est l'écran Bienvenue, la première chose que voit un nouvel
// utilisateur.
export const PUBLIC_ROUTES = new Set([
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
]);

// Où atterrit un utilisateur déjà connecté qui demande une route publique :
// il n'a rien à faire sur l'écran de bienvenue ni sur le formulaire de
// connexion.
export const AUTHENTICATED_HOME = "/dossiers";
export const SIGN_IN_ROUTE = "/login";

export type RouteDecision = { type: "continue" } | { type: "redirect"; to: string };

export function resolveRoute(path: string, isAuthenticated: boolean): RouteDecision {
  const isPublic = PUBLIC_ROUTES.has(path);
  if (!isAuthenticated && !isPublic) return { type: "redirect", to: SIGN_IN_ROUTE };
  if (isAuthenticated && isPublic) return { type: "redirect", to: AUTHENTICATED_HOME };
  return { type: "continue" };
}
