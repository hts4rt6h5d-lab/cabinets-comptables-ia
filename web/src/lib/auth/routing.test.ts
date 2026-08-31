import { describe, expect, it } from "vitest";
import { AUTHENTICATED_HOME, PUBLIC_ROUTES, resolveRoute, SIGN_IN_ROUTE } from "./routing";

describe("écran d'accueil", () => {
  // Régression : en production, "/" partait directement sur /login et
  // l'écran Bienvenue n'était jamais visible.
  it("laisse un visiteur non connecté voir l'écran Bienvenue sur /", () => {
    expect(resolveRoute("/", false)).toEqual({ type: "continue" });
  });

  it("compte « / » parmi les routes publiques", () => {
    expect(PUBLIC_ROUTES.has("/")).toBe(true);
  });

  it("envoie un utilisateur déjà connecté sur ses dossiers plutôt que sur Bienvenue", () => {
    expect(resolveRoute("/", true)).toEqual({ type: "redirect", to: AUTHENTICATED_HOME });
  });
});

describe("routes publiques", () => {
  it("laisse passer un visiteur non connecté sur chacune d'elles", () => {
    for (const route of PUBLIC_ROUTES) {
      expect(resolveRoute(route, false)).toEqual({ type: "continue" });
    }
  });

  it("renvoie un utilisateur connecté hors de chacune d'elles", () => {
    for (const route of PUBLIC_ROUTES) {
      expect(resolveRoute(route, true)).toEqual({ type: "redirect", to: AUTHENTICATED_HOME });
    }
  });
});

describe("routes privées", () => {
  it("renvoie un visiteur non connecté vers la connexion", () => {
    for (const route of ["/dossiers", "/dossiers/nouveau", "/dossiers/abc/rapport"]) {
      expect(resolveRoute(route, false)).toEqual({ type: "redirect", to: SIGN_IN_ROUTE });
    }
  });

  it("laisse passer un utilisateur connecté", () => {
    expect(resolveRoute("/dossiers", true)).toEqual({ type: "continue" });
  });
});
