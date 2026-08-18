// The fixed category list the user can pick from at upload time. Purely a
// hint stored on documents.doc_type — automatic classification (Étape 7's
// document_classifier task) always runs regardless and is what actually
// drives the report, so a wrong or skipped category here never blocks
// anything.
export const DOCUMENT_CATEGORIES = [
  "Dossier de mairie",
  "Permis de construire",
  "Autorisation de travaux",
  "Appel d'offres",
  "CCTP",
  "CCAP",
  "DPGF",
  "BPU",
  "DQE",
  "Acte d'engagement",
  "Règlement de consultation",
  "Cahier des charges",
  "Plans",
  "Documents techniques",
  "Documents administratifs",
  "Documents environnementaux",
  "Documents de sécurité",
  "Documents réglementaires",
  "Assurances",
  "Certifications",
  "Documents RGE",
  "Devis",
  "Factures",
  "Bons de commande",
  "Contrats",
  "Marchés publics",
  "Documents fournisseurs",
  "Documents sous-traitants",
  "Documents de chantier",
  "Documents de réception",
  "Procès-verbaux",
  "Documents de conformité",
  "Diagnostics",
  "Études techniques",
  "Documents liés aux normes",
  "Autre",
] as const;

// The sentinel value the upload form submits for "Je ne sais pas quel type
// de document j'ai" — never stored, just means "leave doc_type null".
export const UNKNOWN_CATEGORY = "unknown";
