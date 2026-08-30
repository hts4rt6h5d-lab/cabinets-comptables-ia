# Assistant Comptable IA

Application d'analyse documentaire IA pour les entreprises du BTP (Next.js, Supabase, Claude).

## Démarrage local

```bash
npm install
cp .env.example .env.local   # renseigner les variables (voir ci-dessous)
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

Voir `.env.example` pour la liste complète et où récupérer chaque valeur (Supabase, Anthropic). Ne jamais commiter `.env.local`.

## Scripts

- `npm run dev` — serveur de développement
- `npm run build` — build de production
- `npm run lint` — ESLint
- `npm run test` — suite de tests (Vitest)

## Base de données

Les migrations SQL vivent dans `../supabase/migrations/` (schéma, RLS) et les tests d'isolation multi-organisation dans `../supabase/tests/` — voir ces dossiers pour appliquer le schéma à un projet Supabase.
