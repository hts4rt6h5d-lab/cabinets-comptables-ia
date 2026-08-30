# cabinets-comptables-ia

Produit d'analyse documentaire par IA destiné aux cabinets comptables.
Application Next.js + Supabase dans `web/`, migrations et tests SQL dans
`supabase/`.

## À lire avant toute modification

**[`docs/principes-produit.md`](docs/principes-produit.md)** — les dix
principes qui gouvernent le produit. Ils priment sur toute autre
considération d'implémentation. Les plus structurants :

- l'IA n'est jamais présentée comme infaillible ;
- un fait détecté n'est pas une conclusion : l'interface dit ce qui a été lu,
  jamais ce qu'il faut en conclure comptablement ;
- toute réponse importante cite sa source en monospace ;
- un seul violet (IA + action principale), quatre couleurs de priorité au
  sens identique partout, jamais plus ;
- ce qui n'est pas conçu l'affiche, plutôt que de montrer du faux contenu.

## État du produit

Le socle applicatif (authentification, dossiers, import multi-format,
pipeline d'analyse, rapport sourcé, lecteur, assistant) a été construit pour
un usage **BTP** et n'a pas encore été porté sur le métier comptable. Le
vocabulaire, les catégories de documents (`web/src/lib/documents/categories.ts`)
et les schémas d'extraction (`web/src/lib/ai/schemas.ts`) sont encore ceux
des marchés publics et du chantier.

Les quatre fonctionnalités du produit comptable — factures, rapprochement
bancaire, détection d'anomalies, documents manquants — **ne sont pas
implémentées**. Ne pas les simuler : voir le principe 10.

## Commandes

```
cd web
npm ci
npm run dev
npm test -- --run     # vitest
npx eslint .
npm run build
```
