# Chat

_Started 2026-08-09 16:30 UTC_

---

## User

<system-info comment="Only acknowledge these if relevant">
Project title is now "Tu es à la fois un expert UX/UI senior, product designer SaaS B2B et spécialiste"
Current date is now August 9, 2026
</system-info>

<attached aesthetic_system_instructions>
A design system or theme is attached to this project. That attachment already answers the visual-style question: apply it. Do NOT ask the user which visual style to use — no questions about vibe, colors or palette directions (including color-swatch svg-options questions), typography, mood, or art direction, and skip the "divergent visuals" question from the question-asking tips; offer divergent visual directions only if the user themselves asks for alternatives. This rule bans asking the user to pre-pick a style in the abstract — swatches, mood words, palette pickers. It does not ban asking them to choose among candidates you have already built: putting built candidates on a file-options board for the user to pick from is encouraged. Treat the attachment as the confirmed starting point and product context — the "confirm the starting point" tip is already satisfied, so do not ask the user to confirm or re-pick it. Spend your questions on everything else you need: audience, purpose, content, structure, scope, interactions, tone of copy.
</attached aesthetic_system_instructions>

<pasted_text name="Pasted text (658 lines)">
Tu es à la fois un expert UX/UI senior, product designer SaaS B2B et spécialiste des logiciels destinés aux entreprises du bâtiment.

Ta mission est de concevoir le prototype interactif complet d’une application IA premium destinée aux professionnels du BTP.

OBJECTIF PRINCIPAL

L’application doit résoudre un problème extrêmement précis :

Les entreprises du bâtiment reçoivent régulièrement des PDF administratifs, techniques, commerciaux ou réglementaires pouvant contenir 20, 60, 100 pages ou davantage.

Aujourd’hui, un dirigeant, conducteur de travaux ou chargé d’affaires doit parcourir manuellement ces documents pour retrouver les informations importantes.

L’application doit permettre de :

1. déposer ou scanner un document ;
2. sélectionner son type ;
3. laisser l’intelligence artificielle analyser le dossier ;
4. obtenir quelques minutes plus tard un tableau de bord extrêmement simple présentant uniquement ce qui est important ;
5. pouvoir revenir instantanément à la page exacte du document qui justifie chaque information.

L’application doit donner l’impression de transformer 60 à 100 pages complexes en quelques minutes de lecture.

IMPORTANT :
Toutes les analyses visibles dans ce prototype peuvent être simulées, mais l’interface doit être conçue comme si l’application finale était réellement fonctionnelle.

────────────────────
IDENTITÉ VISUELLE
────────────────────

Créer un design SaaS B2B haut de gamme.

Direction artistique :

* fond bleu nuit / anthracite presque noir ;
* surfaces légèrement plus claires ;
* bleu électrique / cyan pour les éléments liés à l’IA ;
* vert pour les informations validées ;
* orange/ambre pour les points nécessitant une attention ;
* rouge uniquement pour les véritables alertes critiques ;
* texte blanc/gris très lisible ;
* grandes cartes ;
* angles arrondis modernes ;
* animations légères et professionnelles ;
* excellente hiérarchie visuelle ;
* beaucoup d’espace ;
* aucune interface surchargée.

Le résultat doit ressembler à un véritable logiciel professionnel vendu plusieurs milliers d’euros à une entreprise.

Ne crée surtout pas un design futuriste illisible.

La simplicité est prioritaire.

L’application doit être MOBILE FIRST.

Elle doit être parfaitement utilisable :

* sur iPhone ;
* Android ;
* tablette ;
* ordinateur.

Sur iPhone, les boutons importants doivent pouvoir être utilisés facilement avec le pouce.

────────────────────
1 — INSCRIPTION / CONNEXION
────────────────────

Écran extrêmement simple.

Logo + nom du produit.

Proposer :

Adresse e-mail
Mot de passe

Bouton :
“Se connecter”

Lien :
“Créer mon compte”

Pour l’inscription :

Nom
Prénom
Entreprise
Fonction
E-mail professionnel
Mot de passe

Ne demander aucune information inutile.

Après connexion, l’utilisateur arrive directement sur l’accueil.

────────────────────
2 — PAGE D’ACCUEIL
────────────────────

La fonction principale doit immédiatement attirer le regard.

Gros bouton central :

“Analyser un document”

Ajouter deux possibilités :

“Importer un PDF”

“Scanner avec l’appareil photo”

Sous le bouton principal, afficher :

Analyses récentes
Dossiers récents
Alertes importantes

L’utilisateur doit pouvoir commencer une analyse en moins de 10 secondes après avoir ouvert l’application.

────────────────────
3 — CHOIX DU TYPE DE DOCUMENT
────────────────────

Après avoir cliqué sur “Analyser un document”, demander quel document il souhaite analyser.

Présenter les catégories sous forme de cartes simples.

URBANISME / MAIRIE

* Permis de construire
* Permis d’aménager
* Déclaration préalable
* Arrêté municipal
* Autorisation de travaux
* Règlement PLU / PLUi
* Certificat d’urbanisme
* Prescriptions architecturales
* Courrier de mairie
* Mise en demeure
* Décision administrative

MARCHÉS / APPELS D’OFFRES

* DCE
* Règlement de consultation
* CCTP
* CCAP
* Acte d’engagement
* Bordereau de prix
* DPGF
* Mémoire technique demandé
* Grille de notation
* Cahier des charges
* Avis de marché
* Modifications / avenants

CHANTIER / TECHNIQUE

* Plans
* Notice technique
* Rapport de diagnostic
* Étude de sol
* Rapport structure
* Rapport thermique
* Rapport acoustique
* Planning
* Compte rendu de chantier
* Procès-verbal
* Réserves
* DOE
* DIUO
* PPSPS

SÉCURITÉ / CONFORMITÉ

* Rapport de contrôle
* Sécurité incendie
* Accessibilité
* SPS
* Amiante
* Plomb
* Électricité
* Gaz
* Contraintes environnementales

FINANCE / FOURNISSEURS

* Devis
* Facture
* Bon de commande
* Bon de livraison
* Offre fournisseur
* Conditions tarifaires
* Contrat
* Avenant
* Situation de travaux

CLIENT / COMMERCIAL

* Contrat client
* Cahier des charges client
* E-mail important
* Réclamation
* Demande de modification
* Appel d’offres privé

AUTRE

Ajouter obligatoirement :
“Je ne sais pas — laisser l’IA reconnaître le document”

L’utilisateur ne doit jamais être bloqué parce que son type de document n’existe pas dans la liste.

────────────────────
4 — IMPORT DU DOCUMENT
────────────────────

Afficher :

nom du fichier
nombre de pages
taille
type identifié
date d’import

Bouton principal :

“Lancer l’analyse IA”

Permettre plusieurs documents dans un même dossier.

Exemple :

CCTP.pdf
CCAP.pdf
RC.pdf
Plans.pdf

L’IA doit pouvoir considérer ces documents comme appartenant au même chantier.

────────────────────
5 — ÉCRAN D’ANALYSE IA
────────────────────

Cet écran est extrêmement important.

Reprendre l’expérience visuelle du modèle fourni en référence :

grand espace sombre ;
animation IA centrale ;
progression très claire ;
étapes qui passent progressivement au vert.

Afficher par exemple :

“Analyse du dossier — 84 pages”

Puis :

✓ Lecture des documents
✓ Identification automatique du type de dossier
✓ Extraction des informations importantes
✓ Extraction des dates et échéances
✓ Détection des obligations
✓ Détection des clauses à risque
✓ Recherche des pénalités
✓ Analyse des exigences techniques
✓ Analyse financière
✓ Analyse de la grille de notation
○ Génération du résumé
○ Création de la checklist

Ajouter une barre de progression.

Afficher :

“Vous pouvez quitter cette page. Nous vous avertirons lorsque l’analyse sera terminée.”

Prévoir un écran de succès :

“Analyse terminée”

Bouton :
“Voir mon rapport”

────────────────────
6 — TABLEAU DE BORD DE RÉSULTATS
────────────────────

Créer un résultat spectaculaire mais extrêmement facile à comprendre.

En haut :

Nom du chantier / dossier
Entreprise / donneur d’ordre
Type de document
Nombre de pages analysées

Puis quatre grandes statistiques.

Exemple :

84
pages analysées

47
exigences détectées

3
alertes critiques

12 jours
avant la prochaine échéance

────────────────────
7 — SYNTHÈSE IA
────────────────────

Créer une carte :

“Résumé en 60 secondes”

L’IA explique en langage extrêmement simple :

* ce qu’est le document ;
* ce que l’entreprise doit faire ;
* ce qu’elle ne doit surtout pas oublier ;
* les principaux risques ;
* les dates importantes.

Prévoir deux niveaux :

“Résumé rapide”

“Analyse détaillée”

────────────────────
8 — ALERTES CRITIQUES
────────────────────

Créer une section très visible.

Chaque alerte doit indiquer :

niveau :
CRITIQUE / IMPORTANT / INFORMATION

titre

explication en langage simple

conséquence potentielle

action recommandée

source exacte :
Document → page → section

Exemples :

CRITIQUE
“Certification RGE obligatoire”

“Cette certification est exigée pour candidater.”

Source :
RC.pdf — page 47

Bouton :
“Voir dans le document”

Autre exemple :

CRITIQUE
“500 € de pénalité par jour de retard”

Bouton :
“Voir la clause”

Ne jamais présenter une interprétation comme certaine si le texte est ambigu.

Prévoir :

“À vérifier humainement”

────────────────────
9 — DATES ET ÉCHÉANCES
────────────────────

Créer une timeline.

Exemple :

12 septembre
Visite obligatoire

18 septembre
Date limite des questions

25 septembre à 12:00
Remise de l’offre

14 octobre
Début prévisionnel des travaux

Possibilité :

“Ajouter à mon calendrier”

────────────────────
10 — CHECKLIST AUTOMATIQUE
────────────────────

Transformer automatiquement le dossier en liste d’actions.

Exemple :

☐ Fournir certification RGE
☐ Effectuer visite obligatoire
☐ Préparer mémoire technique
☐ Joindre attestation d’assurance
☐ Compléter acte d’engagement
☐ Vérifier délai d’exécution
☐ Envoyer l’offre avant le 25 septembre

Chaque ligne doit pouvoir être cochée.

────────────────────
11 — EXIGENCES TECHNIQUES
────────────────────

Créer une liste filtrable :

Structure
Électricité
Plomberie
Isolation
Matériaux
Sécurité
Environnement
Normes
Délais
Main-d’œuvre

Pour chaque exigence :

description simple

importance

source exacte

bouton :
“Voir page originale”

────────────────────
12 — ANALYSE FINANCIÈRE
────────────────────

Afficher si les informations existent :

montant estimé du marché

prix

pénalités

retenues

délais de paiement

garanties

révision des prix

marges estimatives si données disponibles

Ne jamais inventer une donnée absente du document.

Afficher clairement :

“Information non trouvée”

si nécessaire.

────────────────────
13 — GRILLE DE NOTATION
────────────────────

Pour les appels d’offres :

Créer une grande barre visuelle.

Exemple :

40 % — Prix
35 % — Valeur technique
15 % — Délais
10 % — Environnement

Ajouter :

“Ce qui compte le plus pour gagner”

Puis expliquer les principaux critères.

────────────────────
14 — ASSISTANT DOCUMENTAIRE
────────────────────

Créer en bas de l’application un onglet :

“Demander à l’IA”

Exemple :

“Est-ce que la visite du chantier est obligatoire ?”

L’IA répond :

“Oui. Le règlement de consultation indique une visite obligatoire avant le 12 septembre.”

Source :
RC.pdf — page 11

Bouton :
“Afficher la page”

Autres exemples :

“Quelle est la pénalité de retard ?”

“Quels documents dois-je fournir ?”

“Quel est le délai d’exécution ?”

“Quelles certifications sont obligatoires ?”

“Quels sont les risques principaux ?”

────────────────────
15 — LECTEUR DE DOCUMENT
────────────────────

Créer un lecteur PDF intégré.

Quand l’utilisateur clique sur une source :

ouvrir automatiquement la bonne page ;

mettre visuellement en évidence le passage utilisé ;

permettre de revenir au rapport.

C’est une fonctionnalité centrale.

────────────────────
16 — HISTORIQUE
────────────────────

Créer :

“Mes dossiers”

Pour chaque dossier :

nom du chantier
client
date
nombre de documents
nombre d’alertes
état
dernière modification

Recherche.

Filtres.

────────────────────
17 — PARAMÈTRES
────────────────────

Profil

Entreprise

Utilisateurs

Notifications

Confidentialité

Suppression des documents

Déconnexion

────────────────────
18 — RÈGLE ABSOLUE DE SIMPLICITÉ
────────────────────

Un dirigeant du bâtiment qui n’est pas particulièrement à l’aise avec l’informatique doit comprendre l’application immédiatement.

Éviter :

menus complexes ;
jargon IA ;
écrans surchargés ;
tableaux interminables.

Toujours privilégier :

“Que dois-je savoir ?”

“Que dois-je faire ?”

“Pour quand ?”

“Quel est le risque ?”

“Où est la preuve dans le document ?”

────────────────────
19 — ÉTATS À CONCEVOIR
────────────────────

Prévoir visuellement :

chargement ;
analyse ;
succès ;
erreur ;
PDF illisible ;
page manquante ;
document protégé ;
fichier trop volumineux ;
analyse partielle ;
absence d’information ;
connexion perdue ;
nouvelle tentative.

Aucune erreur technique incompréhensible ne doit être montrée à l’utilisateur.

────────────────────
20 — PROTOTYPE INTERACTIF
────────────────────

Construis toutes les pages et rends la démonstration interactive.

Utilise des données réalistes fictives pour simuler l’analyse d’un dossier de chantier de 84 pages.

Les boutons doivent réellement permettre de naviguer dans le prototype.

Le résultat doit être suffisamment crédible pour être présenté en démonstration à un dirigeant d’entreprise du bâtiment.

Ne développe pas encore le véritable backend.

Concentre-toi sur une expérience utilisateur exceptionnelle, professionnelle, extrêmement simple et cohérente de bout en bout.
</pasted_text>

<!-- The user explicitly selected the following skills for this project, as attachments to their message. These are not optional context — they define how you work. Use them. -->
<attached-skill name="Design Components">
This project uses Design Components: every design is a single streaming `Name.dc.html` file. The full authoring spec is in your system prompt under "Writing code — Design Components" — follow it. Author and edit `.dc.html` content with the `dc_write`, `dc_html_str_replace`, `dc_js_str_replace`, and `dc_set_props` tools (not `write_file`; `str_replace_edit` works but won't stream); template edits stream into the live preview as you type.
</attached-skill>

<attached-skill name="Nocturne (design system)">
[Design System] This project uses the **Nocturne** design system. This is a binding choice for visual style — every visual must follow it. Don't invent colors, type, spacing, or components not grounded here.

Scope: the design system is a visual style reference only. Its guide may describe example products, brands, or people that are unrelated to the user and unrelated to the subject of this conversation. Never treat anything in the design system as a fact about the user, their work, or the topic they asked about.

This project has the **Nocturne_noctur** design system bound at `_ds/nocturne-c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/`. If anything under that path is missing or fails to load, the folder name may differ — `list_files` `_ds/` and use the folder whose name ends with c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c instead, including in the <link>/<script> paths below.

**Loading the bundle is how you use this design system.** Every Design Component you build must load `_ds/nocturne-c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/_ds_bundle.js` in `<helmet>` (include it in child DCs too — de-duped by URL) and compose with its components — do not recreate those components from scratch or restyle raw HTML to look like them. At the top of the template:

```html
<helmet>
  <link rel="stylesheet" href="_ds/nocturne-c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/styles.css">
  <script src="_ds/nocturne-c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/_ds_bundle.js"></script>
</helmet>
```

Then mount any component directly in the template — no logic class needed:

```html
<x-import component-from-global-scope="Nocturne_noctur.Button" hint-size="auto,40px">Label</x-import>
```

Props are template attributes (kebab → camelCase); template children pass through as `props.children`. The linked stylesheet(s) carry the design tokens (colors, type, spacing) — style against those via `var(--*)` and the design system's classes rather than guessing values.

**Start from a template if one matches.** Before building from scratch, check whether a template below matches the user's request. Read the template (list its folder, `read_file` the entry) and decide: if it's close to what's asked, `copy_files` the folder as your starting point; if you'd rather re-author in DC, `dc_write` a new page using the template as your structural reference. When this design system is bound, `copy_files` repoints the copied `ds-base.js` automatically — only edit its base line yourself if the copy result says so, or when copying from an unbound project (change `'../..'` to your `_ds/nocturne-c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c` path). (Older templates have no `ds-base.js` and carry `../../…` bundle/stylesheet refs in their pages instead — repoint those by hand.)

- `Deck` (`/projects/c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/templates/deck/`) — A twenty-one-slide presentation starter: cover, contents, dividers, columns, quadrants, a data table, SVG charts and timeline, bleed imagery, a quote and a close, on the theme's tokens
- `Landing` (`/projects/c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/templates/landing/`) — A one-page product landing in the system's own voice — an invented product (Pounce: devtools for cats), a lit hero, stat band, feature rows, a blended photograph and a sign-up close

The full design-system source tree lives at `/projects/c9a3c3bd-85e9-42dc-b2ba-0f986ef0200c/` — use `list_files` / `read_file` from there for anything not under `_ds/` (layout varies by brand; don't assume folder names). Its guide is reproduced below so you don't need to fetch it:

<design-system-guide>
# Nocturne design system

Nocturne is a quiet, compact dark interface: a near-neutral blue-grey ground, Inter at medium weight, soft 8px radii and an accent used as a line and a glow rather than a flood. Rules fade to transparent at their ends — over 48px a side — rather than stopping cleanly; short accent marks stay solid. Contrast comes from the tonal ramps, not from saturation, and photographs blend into the page with their dark values falling away.

## How to use this

- Link the one stylesheet from every page — `&lt;link rel="stylesheet" href="styles.css"&gt;` (adjust the relative path) — and take every color, font, spacing, radius and shadow from its variables (`var(--color-*)`, `var(--font-*)`, `var(--space-*)`, `var(--radius-*)`, `var(--shadow-*)`). Never hard-code a hex, a font name or a px value the tokens already carry.
- Build with the classes below rather than inventing parallel ones; the component pages are plain HTML, so view source and copy the markup.
- `templates/` holds starting points a consuming project can copy whole.
- The whole system was derived from `theme.json`. To change the look, edit the tokens at the top of `styles.css` — every page, the thumbnail and this guide read from them — and keep `theme.json` and the written guidance in step so they don't drift from what the CSS actually does.

## Direction

Left-aligned, asymmetric layouts. Flush-left headings; content hugs the left edge with whitespace on the right. Buttons are outlined (1px accent border on transparent), not solid-filled. In decks, section dividers lift to a saturated deep-indigo ground (the `--color-section` tokens — saturation as presence, at slide scale), and the landing template's one full-bleed stat band makes the same presence move at page scale; everywhere else grounds stay desaturated, with soft gradient depth rather than flat fills. Wrap hero and inline images in the `.lighten` class — `mix-blend-mode: lighten` blends them into whatever the page paints behind them: anything darker than the backdrop falls away, so on a dark page a black photo background disappears entirely. Prefer photographs shot on dark or black backgrounds.

## Color

A dark ground (`--color-bg` #161826) with `--color-text` #e9e9ed and a single accent #9184d9 — a blurple in the product's own Pro-accent hue, at the chroma that hue carries in the app, so the accent reads as an accent against the desaturated ramps (this is a mono scheme: no second accent was chosen — the `--color-accent-2-*` variables carry a machine-derived stand-in kept only so both sets resolve; treat them as one role). Each role carries a 100–900 tonal ramp (`--color-neutral-100` … `--color-accent-2-900`) generated in OKLCH on a shared perceptual lightness scale, so the same step of any ramp has the same visual weight. On this dark ground use the dark steps (700–900) for tinted fills, hovers and subtle borders, 500 as the role's base, and the light steps (100–300) for text on those tints and for pressed states; prefer ramp steps over ad-hoc `color-mix()`. For elevation use `--shadow-sm/md/lg` (already tuned to the ground) rather than ad-hoc box-shadows.

## Type

Inter for headings over Inter for body text, loaded as `--font-heading` / `--font-body`. Density 0.70× and radius 8px are already baked into the `--space-*` / `--radius-*` scales — use the variables, not raw numbers.

## Icons

Use Phosphor icons (https://phosphoricons.com) throughout.

## Interaction states

Interactive states are themed, never browser defaults: give every interactive element a `:hover` tint and a pressed state from the accent ramp (one step past the base — `--color-accent-600` on a light ground, `--color-accent-400` on a dark one, or a `color-mix()` tint for outlined/ghost variants), and style keyboard focus with `:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }` — never leave the default blue focus ring.

## Components

| Class | What it is | Shown in |
| --- | --- | --- |
| `.btn` with `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-icon`, `.btn-block` | Actions — the primary is an accent outline, never a fill | components/buttons.html |
| `.tag` with `.tag-accent`, `.tag-accent-2`, `.tag-neutral`, `.tag-outline` | Small labels tinted from the ramps (mono palette: accent-2 reads the same as accent) | components/buttons.html |
| `.field` + `label`, `.input`, `.radio` + `.dot`, `.seg` + `.seg-opt` | Form fields and choices on native elements — no script | components/forms.html |
| `.card` with `.card-kicker`, `.card-title`, `.card-body`, `.card-meta`; `.elev-sm/md/lg` | Surface-filled content cards; elevation utilities | components/cards.html |
| `.nav` + `.nav-brand` | The header bar | components/navigation.html |
| `.table` | Data tables with themed header and row rules | components/table.html |
| `.dialog-backdrop` + `.dialog` (+ `.dialog-title/-body/-actions`) | A modal at the top elevation | components/dialog.html |
| `.hr` | A horizontal rule — present, but this system prefers whitespace; avoid it | — |
| `.lighten` | The image wrapper — every content photograph goes through it | foundations/image.html |

States are built in: hovers and pressed states come from the accent ramp, keyboard focus is the 2px accent `:focus-visible` ring, `::selection` is an accent tint, and disabled controls drop to 45% opacity. Don't restyle them per page. The accent-to-ground pair is tuned to at least 3:1 — enough for icons, large text and interface chrome, not for body copy — so for paragraph-size text in the accent use a deep ramp step (`--color-accent-300` on this ground) rather than the accent itself.

## Do

- Keep chroma low outside the accent; lean on the `--color-neutral-*` steps for surfaces, borders and muted text.
- Use the compact spacing scale (density 0.7×) — this system is dense on purpose.
- Outline primary actions and let `:focus-visible` carry the accent.
- Put photographs through the `.lighten` wrapper and prefer subjects shot on dark backgrounds.

## Don't

- Do not flood large areas with the accent or any saturated fill — the exceptions are the deck section-divider ground and the landing template's stat band (both `--color-section`), saturated fields carried as presence (the accent carries its chroma in lines and marks, never as a flood).
- Do not use pure black or pure white — every value comes from the ramps. (Shade is the exception, as in the shadow tokens: ambient darkness mixed from black is a shadow, not a color.)
- Do not stack heavy shadows; on a dark ground elevation is an edge plus ambient darkness.
- Do not bolden headings past their 500 weight — hierarchy here is size and space.

## Files

- `styles.css` — the only stylesheet: the token sheet (`:root` variables, ramps, base type) plus the component layer. Link it from every page.
- `readme.md` — this guide.
- `theme.json` — the parameters these files were derived from (a machine-readable record of the theme).
- `thumbnail.html` — the project cover (brand mark + swatches).
- `foundations/type.html` — the type scale and the heading/body pairing at real sizes.
- `foundations/color.html` — color roles and the 100-900 tonal ramps, with usage notes.
- `foundations/layout.html` — the spacing scale, the grid and how edges are drawn.
- `foundations/icons.html` — the icon set at interface sizes, inline and in buttons.
- `foundations/image.html` — how photographs and figures are treated.
- `components/buttons.html` — buttons, icon buttons and tags in every variant and state.
- `components/forms.html` — text fields, radios and the segmented control on native elements.
- `components/cards.html` — content cards and the elevation steps.
- `components/navigation.html` — the header bar pattern.
- `components/table.html` — a data table with the themed header and row rules.
- `components/dialog.html` — a modal over its backdrop at the top elevation.
- `theme.html` — the theme's parameters rendered as a reference sheet.
- `templates/landing/` — a starter page consuming the system the intended way (`index.html`, its `ds-base.js` loader, and the vendored `image-slot.js` its photograph mounts).
- `assets/photo.jpg` — the reference photograph the imagery page treats.

</design-system-guide>
</attached-skill>

## Assistant



## Assistant

_[tool: ask_user]_

J'attends vos réponses sur le cadrage (présentation, écrans prioritaires, dossier fictif) avant de démarrer.

## User

Answered — presentation: Les deux côte à côte; priority: Analyse IA en cours, Tableau de bord résultats, Alertes critiques, Lecteur PDF + surlignage, Assistant "Demander à l'IA", Checklist, Dates / échéances, Grille de notation, Analyse financière, Histori…; scenario: Marché de rénovation énergétique — bailleur social; states: Les deux; depth: Réaliste et dense

## Assistant

_[tool: grep]_

## Assistant

_[tool: dc_write]_

_[tool: dc_write]_

_[tool: show_html]_

_[tool: ready_for_verification]_

**Repère** — prototype interactif, mobile et bureau côte à côte (les deux vues sont indépendantes).

Parcours complet : connexion → accueil → choix du type (7 familles, + « je ne sais pas ») → import des 4 PDF → analyse animée en 12 étapes → succès → rapport à 7 onglets (synthèse rapide/détaillée, alertes sourcées, timeline, checklist cochable, exigences filtrables par métier, finance, grille de notation) → lecteur PDF avec passage surligné → assistant IA sourcé → historique → paramètres. Une page « États de l'interface » couvre les 12 états d'erreur, en plus de leur présence dans le flux.

Deux points à valider : le nom **Repère** est une proposition, et la marge de l'entreprise s'affiche volontairement en « Information non trouvée » pour montrer que l'IA n'invente pas.

## User

Save as standalone HTML: `App.dc.html`

