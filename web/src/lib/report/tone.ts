// Principe 7 — une SEULE échelle de priorité dans tout le produit, à quatre
// crans, avec la même signification partout. Toute donnée qui doit être
// hiérarchisée visuellement (alerte, exigence, statistique, anomalie…) passe
// par `Priority` : il n'existe pas d'autre code couleur.
//
// Avant, trois échelles concurrentes se partageaient les mêmes couleurs —
// le niveau d'alerte, l'importance d'une exigence et la certitude de lecture
// — si bien que l'ambre voulait dire à la fois « important » et « à
// vérifier », et que le vert n'appartenait qu'à la certitude. C'est
// exactement ce que le principe interdit.
export type Priority = "critical" | "important" | "info" | "neutral";

export const PRIORITY_MEANING: Record<Priority, string> = {
  critical: "à traiter en priorité",
  important: "demande votre attention",
  info: "pour information",
  neutral: "rien à signaler",
};

interface PriorityClasses {
  text: string;
  border: string;
  bg: string;
}

const PRIORITY_CLASSES: Record<Priority, PriorityClasses> = {
  critical: { text: "text-crit", border: "border-crit-line", bg: "bg-crit/6" },
  important: { text: "text-warn", border: "border-warn-line", bg: "bg-warn/6" },
  info: { text: "text-info", border: "border-info-line", bg: "bg-info/6" },
  neutral: { text: "text-neutral-700", border: "border-line-strong", bg: "bg-neutral-500/6" },
};

export function priorityClasses(priority: Priority): PriorityClasses {
  return PRIORITY_CLASSES[priority];
}

export function alertLevelPriority(level: "critical" | "important" | "information"): Priority {
  if (level === "critical") return "critical";
  if (level === "important") return "important";
  return "info";
}

export function alertLevelLabel(level: "critical" | "important" | "information"): string {
  if (level === "critical") return "CRITIQUE";
  if (level === "important") return "IMPORTANT";
  return "INFORMATION";
}

export function importancePriority(importance: "essential" | "important" | "standard"): Priority {
  if (importance === "essential") return "critical";
  if (importance === "important") return "important";
  return "neutral";
}

export function importanceLabel(importance: "essential" | "important" | "standard"): string {
  if (importance === "essential") return "Essentiel";
  if (importance === "important") return "Important";
  return "Standard";
}

// Principe 2 — la certitude de lecture n'est pas une conclusion et n'est pas
// une priorité. « confirmé » dit seulement que la phrase a été lue telle
// quelle dans le document : il est rendu en gris neutre, jamais en vert, et
// surtout jamais avec un mot de verdict comme « Conforme ». Seul « à
// vérifier » emprunte l'ambre, parce qu'il demande littéralement l'attention
// de l'utilisateur.
export function confidencePriority(confidence: "confirmed" | "to_verify"): Priority {
  return confidence === "to_verify" ? "important" : "neutral";
}

export function confidenceLabel(confidence: "confirmed" | "to_verify"): string {
  return confidence === "to_verify" ? "À vérifier humainement" : "Lu dans le document";
}
