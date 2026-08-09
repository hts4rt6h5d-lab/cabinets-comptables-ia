// Maps the report's semantic levels (alert level, requirement importance,
// confidence) to the Tailwind classes generated from the Nocturne design
// tokens in globals.css — kept centralized so every report card reads the
// same visual language as the rest of the app.
export type Tone = "crit" | "warn" | "ok" | "accent" | "info";

interface ToneClasses {
  text: string;
  border: string;
  bg: string;
}

const TONE_CLASSES: Record<Tone, ToneClasses> = {
  crit: { text: "text-crit", border: "border-crit-line", bg: "bg-crit/10" },
  warn: { text: "text-warn", border: "border-warn-line", bg: "bg-warn/10" },
  ok: { text: "text-ok", border: "border-ok-line", bg: "bg-ok/10" },
  accent: { text: "text-accent-400", border: "border-accent-800", bg: "bg-accent/12" },
  info: { text: "text-neutral-400", border: "border-line-strong", bg: "bg-neutral-500/8" },
};

export function toneClasses(tone: Tone): ToneClasses {
  return TONE_CLASSES[tone];
}

export function alertLevelTone(level: "critical" | "important" | "information"): Tone {
  if (level === "critical") return "crit";
  if (level === "important") return "warn";
  return "info";
}

export function alertLevelLabel(level: "critical" | "important" | "information"): string {
  if (level === "critical") return "CRITIQUE";
  if (level === "important") return "IMPORTANT";
  return "INFORMATION";
}

export function importanceTone(importance: "essential" | "important" | "standard"): Tone {
  if (importance === "essential") return "crit";
  if (importance === "important") return "warn";
  return "info";
}

export function importanceLabel(importance: "essential" | "important" | "standard"): string {
  if (importance === "essential") return "Essentiel";
  if (importance === "important") return "Important";
  return "Standard";
}

export function confidenceTone(confidence: "confirmed" | "to_verify" | "not_found"): Tone {
  if (confidence === "confirmed") return "ok";
  if (confidence === "to_verify") return "warn";
  return "info";
}
