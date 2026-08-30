# Principes produit

Ces dix principes gouvernent le produit. Ils priment sur toute autre
considération d'implémentation : si une fonctionnalité ne peut pas être
construite sans en violer un, c'est la fonctionnalité qui change.

Chaque principe indique où il est appliqué dans le code, pour qu'une
violation se repère au moment de la revue et pas trois écrans plus loin.

---

## 1. L'IA n'est jamais présentée comme infaillible

Formulation de référence, à reprendre telle quelle :

> L'IA vérifie les informations disponibles et signale les éléments
> nécessitant votre attention.

Elle est centralisée dans `web/src/lib/report/copy.ts` (`AI_DISCLAIMER`) et
affichée partout où l'utilisateur pourrait prendre un résultat pour une
vérité établie : accueil, lancement d'analyse, en-tête de rapport,
assistant. Ne la reformulez pas au cas par cas — une promesse qui varie d'un
écran à l'autre est une promesse à laquelle on ne peut pas se fier.

## 2. Fait détecté ≠ conclusion

Chaque anomalie dit **ce qui a été lu**, jamais ce qu'il faut en conclure
comptablement. Concrètement :

- pas de vocabulaire de verdict (« conforme », « validé », « correct ») sur
  une donnée que l'IA n'a fait que lire ;
- la certitude de lecture (`confirmed` / `to_verify` / `not_found`) mesure la
  qualité de l'extraction, pas la régularité de l'écriture. Elle s'affiche
  « Lu dans le document », jamais « Conforme » ;
- une conséquence ou une action proposée est explicitement présentée comme
  une piste à valider, pas comme une instruction.

Voir `confidenceLabel` / `confidencePriority` dans
`web/src/lib/report/tone.ts`, et le composant `ConfidenceBadge`.

## 3. Toute réponse importante cite sa source, en monospace

Nom de fichier, page, numéro de ligne ou d'écriture — rendus par le composant
`Source` (`web/src/components/report/Source.tsx`), en `font-mono`. Une
référence vérifiable n'est pas de la prose : elle doit se repérer d'un coup
d'œil et s'aligner avec les autres.

Une source n'est cliquable que si le document **et** la page sont connus
(`isCitable`, `web/src/lib/report/source.ts`) — sinon elle s'affiche en texte
simple plutôt que de pointer vers un lien inventé.

## 4. Hors périmètre, l'IA refuse plutôt que de deviner

Sans preuve suffisante dans les documents, la réponse est une phrase de refus
constante, pas une réponse plausible :

> Je ne trouve pas cette information avec suffisamment de certitude.

Voir `INSUFFICIENT_EVIDENCE_ANSWER` dans `web/src/lib/ai/qa.ts` et le flag
`insufficient_evidence` du schéma de réponse.

## 5. Aucune action externe sans confirmation humaine explicite

Relance d'un client, envoi d'un document, écriture dans un outil tiers,
export : rien ne part sans un geste de confirmation de l'utilisateur, qui
énonce ce qui va se passer et vers qui. Une action externe déclenchée par
l'IA seule est un bug, pas une optimisation.

## 6. Un seul violet

`--color-accent` est réservé à **l'IA et à l'action principale**. Tout le
reste de l'interface est blanc, gris, ou une couleur de priorité. Le violet
n'est pas une couleur de décoration : un onglet actif, une bordure de carte
ou une pastille de catégorie ne le prennent pas.

Le fond est clair (`--color-bg: #f5f6f8`), les cartes sont blanches : la
hiérarchie vient du contraste papier/fond, pas de la couleur.

## 7. Quatre couleurs de priorité, jamais plus

Une seule échelle, la même signification partout dans le produit :

| Cran | Couleur | Signification |
|---|---|---|
| `critical` | rouge | à traiter en priorité |
| `important` | ambre | demande votre attention |
| `info` | bleu | pour information |
| `neutral` | gris | rien à signaler |

Définie une fois dans `web/src/lib/report/tone.ts` (`Priority`,
`priorityClasses`). Toute donnée hiérarchisée visuellement passe par elle ;
il n'existe pas de second code couleur.

Il n'y a volontairement **pas de vert** : « tout va bien » serait une
conclusion, et l'IA n'en tire jamais (principe 2).

## 8. Un écran = une action évidente

Le bouton d'analyse est toujours le plus visible de sa page : violet plein,
libellé blanc, pleine largeur. Une page qui propose trois actions de même
poids visuel n'a pas d'action évidente — elle est à redécouper.

## 9. Pas de gros blocs de texte

Des cartes courtes, deux ou trois phrases maximum. Le plafond se pose dans
les schémas d'extraction (`web/src/lib/ai/schemas.ts`), pas seulement en CSS :
un modèle à qui l'on demande six phrases en produira six.

## 10. Jamais de donnée inventée

Ce qui n'est pas conçu affiche « Écran de résultat à concevoir »
(`ScreenToDesign`, `web/src/components/report/ScreenToDesign.tsx`) — jamais
du faux contenu, des chiffres de démonstration ou un squelette qui laisserait
croire qu'une analyse a eu lieu.
