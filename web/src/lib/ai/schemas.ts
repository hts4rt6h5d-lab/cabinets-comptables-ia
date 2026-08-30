import { z } from "zod";

// The three-tier trust model the brief requires on every extracted fact.
// Mirrors the Postgres enum `confidence_level` in the migrations.
export const confidenceLevel = z
  .enum(["confirmed", "to_verify", "not_found"])
  .describe(
    "'confirmed' si le texte source l'affirme sans ambiguïté. 'to_verify' si l'information existe mais l'interprétation est incertaine ou ambiguë. 'not_found' si l'information n'apparaît nulle part dans les documents fournis — ne jamais deviner ou compléter par supposition dans ce cas.",
  );

const sourceFields = {
  source_document: z
    .string()
    .describe("Nom exact du fichier source tel que fourni, ex: 'RC.pdf'. Chaîne vide si confidence est 'not_found'."),
  source_page: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe("Numéro de page exact où l'information a été trouvée, ou null si confidence est 'not_found'."),
  source_section: z
    .string()
    .nullable()
    .describe("Référence de l'article ou section citée si elle est identifiable, ex: 'Article 4.2', sinon null."),
};

export const classificationSchema = z.object({
  document_family: z
    .string()
    .describe(
      "Famille du dossier parmi: Urbanisme / Mairie, Marchés / Appels d'offres, Chantier / Technique, Sécurité / Conformité, Finance / Fournisseurs, Client / Commercial, Autre.",
    ),
  document_type: z.string().describe("Type précis identifié, ex: 'Appel d'offres public — DCE'."),
  client_name: z.string().describe("Nom du client ou donneur d'ordre s'il est identifiable, sinon chaîne vide."),
  reasoning: z.string().describe("Justification courte, une phrase, citant les indices trouvés dans les documents."),
});
export type Classification = z.infer<typeof classificationSchema>;

export const summarySchema = z.object({
  quick: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .describe(
      "Exactement 5 paires question/réponse: 'De quoi s'agit-il', 'Ce que vous devez faire', 'À ne surtout pas oublier', 'Les principaux risques', 'Les dates importantes'. Réponses en langage simple, 2 à 3 phrases maximum chacune.",
    ),
  detailed: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .describe(
      "Exactement 5 paires question/réponse plus approfondies couvrant: objet et périmètre, conditions de candidature ou d'exécution, contraintes, risques financiers, stratégie de réponse. 2 à 3 phrases chacune, jamais davantage.",
    ),
});
export type Summary = z.infer<typeof summarySchema>;

export const alertsSchema = z.object({
  alerts: z.array(
    z.object({
      level: z
        .enum(["critical", "important", "information"])
        .describe("critical = bloquant ou coûteux si ignoré; important = à traiter mais pas éliminatoire; information = utile à savoir."),
      title: z.string().describe("Titre court et concret, ex: 'Certification RGE Qualibat 7131 obligatoire'."),
      explanation: z.string().describe("Explication en langage simple, sans jargon, 2 à 3 phrases maximum."),
      consequence: z.string().describe("Conséquence concrète si l'entreprise ignore ce point."),
      recommended_action: z.string().describe("Action recommandée, concrète et actionnable."),
      confidence: confidenceLevel,
      ...sourceFields,
    }),
  ),
});
export type AlertsResult = z.infer<typeof alertsSchema>;

export const deadlinesSchema = z.object({
  deadlines: z.array(
    z.object({
      title: z.string().describe("Nom de l'échéance, ex: 'Remise de l'offre'."),
      event_date: z
        .string()
        .describe("Date ISO 8601 (YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss) déduite du texte source. Ne jamais inventer une date absente."),
      note: z.string().describe("Précision utile sur cette échéance, une phrase."),
      confidence: confidenceLevel,
      ...sourceFields,
    }),
  ),
});
export type DeadlinesResult = z.infer<typeof deadlinesSchema>;

export const requirementsSchema = z.object({
  requirements: z.array(
    z.object({
      category: z
        .string()
        .describe("Une catégorie parmi: Structure, Électricité, Plomberie, Isolation, Matériaux, Sécurité, Environnement, Normes, Délais, Main-d'œuvre."),
      importance: z.enum(["essential", "important", "standard"]),
      description: z.string().describe("Description précise et vérifiable de l'exigence technique, avec chiffres si présents dans le texte."),
      confidence: confidenceLevel,
      ...sourceFields,
    }),
  ),
});
export type RequirementsResult = z.infer<typeof requirementsSchema>;

export const financialSchema = z.object({
  items: z.array(
    z.object({
      label: z
        .string()
        .describe("Une rubrique parmi: Prix, Pénalités, Retenue de garantie, Délai de paiement, Avance, Garanties, Révision des prix, Marge estimative."),
      value_text: z
        .string()
        .nullable()
        .describe("Valeur telle qu'exprimée dans le document, en texte. Null si confidence est 'not_found' — ne jamais inventer un montant."),
      confidence: confidenceLevel,
      ...sourceFields,
    }),
  ),
});
export type FinancialResult = z.infer<typeof financialSchema>;

export const scoringSchema = z.object({
  applicable: z
    .boolean()
    .describe("false si ce dossier n'est pas un appel d'offres avec grille de notation — dans ce cas criteria doit être un tableau vide."),
  criteria: z.array(
    z.object({
      label: z.string().describe("Nom du critère, ex: 'Prix', 'Valeur technique', 'Délais', 'Environnement'."),
      weight_percent: z.number().min(0).max(100),
      note: z.string().describe("Explication de ce qui compte dans ce critère et comment le maximiser."),
      ...sourceFields,
    }),
  ),
});
export type ScoringResult = z.infer<typeof scoringSchema>;

export const checklistSchema = z.object({
  items: z.array(
    z.object({
      label: z.string().describe("Action concrète à cocher, à l'impératif, ex: 'Fournir la certification RGE Qualibat 7131'."),
      ...sourceFields,
    }),
  ),
});
export type ChecklistResult = z.infer<typeof checklistSchema>;

export const qaAnswerSchema = z.object({
  answer: z.string().describe("Réponse directe et courte, 1 à 3 phrases."),
  confidence: confidenceLevel,
  ...sourceFields,
  insufficient_evidence: z
    .boolean()
    .describe("true si aucune preuve suffisante n'a été trouvée dans les documents pour répondre — dans ce cas answer doit être 'Je ne trouve pas cette information avec suffisamment de certitude.'"),
});
export type QaAnswer = z.infer<typeof qaAnswerSchema>;
