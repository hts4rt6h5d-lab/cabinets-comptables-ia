import { describe, expect, it } from "vitest";
import { alertLevelLabel, alertLevelTone, confidenceTone, importanceLabel, importanceTone } from "./tone";

describe("alertLevelTone / alertLevelLabel", () => {
  it("maps critical to the crit tone and CRITIQUE label", () => {
    expect(alertLevelTone("critical")).toBe("crit");
    expect(alertLevelLabel("critical")).toBe("CRITIQUE");
  });

  it("maps important to the warn tone", () => {
    expect(alertLevelTone("important")).toBe("warn");
  });

  it("maps information to the info tone", () => {
    expect(alertLevelTone("information")).toBe("info");
  });
});

describe("importanceTone / importanceLabel", () => {
  it("maps essential to crit — the highest-stakes requirements read as such", () => {
    expect(importanceTone("essential")).toBe("crit");
    expect(importanceLabel("essential")).toBe("Essentiel");
  });

  it("maps standard to info", () => {
    expect(importanceTone("standard")).toBe("info");
  });
});

describe("confidenceTone", () => {
  it("never presents a not_found fact with a reassuring (ok/warn) tone", () => {
    expect(confidenceTone("not_found")).not.toBe("ok");
    expect(confidenceTone("not_found")).not.toBe("warn");
  });

  it("maps confirmed to ok and to_verify to warn", () => {
    expect(confidenceTone("confirmed")).toBe("ok");
    expect(confidenceTone("to_verify")).toBe("warn");
  });
});
