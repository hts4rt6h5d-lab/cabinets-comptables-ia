import { describe, expect, it } from "vitest";
import {
  alertLevelLabel,
  alertLevelPriority,
  confidenceLabel,
  confidencePriority,
  importanceLabel,
  importancePriority,
  PRIORITY_MEANING,
  priorityClasses,
  type Priority,
} from "./tone";

const ALL: Priority[] = ["critical", "important", "info", "neutral"];

describe("échelle de priorité unique (principe 7)", () => {
  it("compte exactement quatre crans, jamais plus", () => {
    expect(Object.keys(PRIORITY_MEANING)).toHaveLength(4);
    expect(Object.keys(PRIORITY_MEANING).sort()).toEqual([...ALL].sort());
  });

  it("donne à chaque cran des classes distinctes, donc une couleur distincte", () => {
    const texts = ALL.map((p) => priorityClasses(p).text);
    expect(new Set(texts).size).toBe(ALL.length);
  });

  it("n'utilise aucun vert : « tout va bien » serait une conclusion (principe 2)", () => {
    for (const p of ALL) {
      const c = priorityClasses(p);
      expect(`${c.text} ${c.border} ${c.bg}`).not.toMatch(/(^|[\s-])(ok|green|emerald)/);
    }
  });
});

describe("alertLevelPriority / alertLevelLabel", () => {
  it("fait correspondre chaque niveau d'alerte à un cran de la même échelle", () => {
    expect(alertLevelPriority("critical")).toBe("critical");
    expect(alertLevelPriority("important")).toBe("important");
    expect(alertLevelPriority("information")).toBe("info");
    expect(alertLevelLabel("critical")).toBe("CRITIQUE");
  });
});

describe("importancePriority / importanceLabel", () => {
  it("réutilise la même échelle que les alertes, sans en inventer une seconde", () => {
    expect(importancePriority("essential")).toBe("critical");
    expect(importancePriority("important")).toBe("important");
    expect(importancePriority("standard")).toBe("neutral");
    expect(importanceLabel("essential")).toBe("Essentiel");
  });
});

describe("certitude de lecture (principe 2)", () => {
  it("ne présente jamais une lecture certaine comme un verdict de conformité", () => {
    expect(confidenceLabel("confirmed")).toBe("Lu dans le document");
    expect(confidenceLabel("confirmed")).not.toMatch(/conforme/i);
  });

  it("laisse une lecture certaine en gris neutre — ce n'est pas une priorité", () => {
    expect(confidencePriority("confirmed")).toBe("neutral");
  });

  it("emprunte l'ambre pour « à vérifier », qui demande littéralement l'attention", () => {
    expect(confidencePriority("to_verify")).toBe("important");
    expect(confidenceLabel("to_verify")).toBe("À vérifier humainement");
  });
});
